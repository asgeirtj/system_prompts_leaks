"""HTTP bindings for this skill: cBioPortal studies, a gene's mutations and
discrete copy-number calls in them, and a study's clinical attributes, over
its keyless REST API. Standard library only. Every request goes through CBIO,
made from the skill's own copy of client.py, which kernel.py loads by its path
before this file: it paces, retries and sends only to the site that client.json
and the egress folder beside it declare. kernel.py imports the six public
operations (cbioportal_list_studies, cbioportal_get_study,
cbioportal_mutations_in_gene, cbioportal_mutation_frequency,
cbioportal_cna_in_gene, cbioportal_clinical_attributes); every other name here
is internal."""

from cbioportal_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
CBIO = Client("cBioPortal")
# What every request hands CBIO.send: JSON is asked for; a 404 comes back for cbio_answer to read.
# Every POST here only reads, so each says repeatable=True: it may be sent again when it fails.
CBIO_SEND = {"headers": {"Accept": "application/json"}, "ok": (200, 404)}
CBIO_PAGE_ALL = 10000000  # the API's default and maximum pageSize: one page is a whole collection
CBIO_DESCRIPTION_MAX = 240
CBIO_MAX_FREQUENCY_STUDIES = 12
CBIO_TOP_PROTEIN_CHANGES = 25
# Why a cbioportal_mutation_frequency row has no frequency. A gene that a study's panel left out has no
# mutation rows, exactly like a gene that was sequenced and never mutated, so finding none does not show 0%.
CBIO_NONE_FOUND = ("No mutation was found. Where every sample's sequencing covered this gene (whole-exome or whole-genome, "
                   "or a panel that has always held it), report 0 of the sequenced samples (0%). If you are not sure of "
                   "that, say that the gene may not have been sequenced, and do not report 0%: this call cannot tell a "
                   "gene that is never mutated from one that the sequencing did not cover.")
CBIO_NONE_SEQUENCED = "cBioPortal counts no sequenced samples for this study, so there is no rate to give."
CBIO_CNA_EVENT_TYPES = ("ALL", "AMP", "DIPLOID", "GAIN", "HETLOSS", "HOMDEL", "HOMDEL_AND_AMP")
CBIO_CNA_LABELS = {-2: "deep_deletion", -1: "shallow_deletion", 0: "diploid", 1: "gain",
                   2: "amplification"}
CBIO_SURVIVAL_PREFIXES = ("OS_", "DFS_", "PFS_", "DSS_")
# Output key -> cBioPortal JSON key, per record kind.
CBIO_FIELDS = {
    "study": (("study_id", "studyId"), ("name", "name"), ("description", "description"),
              ("cancer_type_id", "cancerTypeId"), ("cancer_type", "cancerType"),
              ("reference_genome", "referenceGenome"), ("pmid", "pmid"), ("citation", "citation"),
              ("sequenced_sample_count", "sequencedSampleCount"),
              ("cna_sample_count", "cnaSampleCount"),
              ("structural_variant_count", "structuralVariantCount")),
    "detail": (("public", "publicStudy"), ("groups", "groups"), ("import_date", "importDate"),
               ("mrna_rnaseq_v2_sample_count", "mrnaRnaSeqV2SampleCount"),
               ("methylation_hm27_sample_count", "methylationHm27SampleCount"),
               ("rppa_sample_count", "rppaSampleCount"),
               ("mass_spectrometry_sample_count", "massSpectrometrySampleCount"),
               ("treatment_count", "treatmentCount")),
    "profile": (("molecular_profile_id", "molecularProfileId"),
                ("alteration_type", "molecularAlterationType"), ("datatype", "datatype"),
                ("name", "name"), ("description", "description")),
    "mutation": (("sample_id", "sampleId"), ("patient_id", "patientId"),
                 ("protein_change", "proteinChange"), ("mutation_type", "mutationType"),
                 ("mutation_status", "mutationStatus"), ("chromosome", "chr"),
                 ("start_position", "startPosition"), ("end_position", "endPosition"),
                 ("reference_allele", "referenceAllele"), ("variant_allele", "variantAllele"),
                 ("variant_type", "variantType"), ("ncbi_build", "ncbiBuild"),
                 ("protein_pos_start", "proteinPosStart"), ("protein_pos_end", "proteinPosEnd"),
                 ("tumor_alt_count", "tumorAltCount"), ("tumor_ref_count", "tumorRefCount"),
                 ("refseq_mrna_id", "refseqMrnaId")),
    "cna": (("sample_id", "sampleId"), ("patient_id", "patientId"), ("alteration", "alteration")),
    "attribute": (("attribute_id", "clinicalAttributeId"), ("display_name", "displayName"),
                  ("description", "description"), ("datatype", "datatype")),
}


def cbio_answer(response):
    """What one answer holds: (parsed JSON, or None for an empty body;
    total-count header as int, or None). LookupError, with the API's own
    message cut and quoted, for the 404 that CBIO_SEND lets through."""
    if response.status == 404:
        message = "no message in the body"
        try:
            payload = response.json()
            if isinstance(payload, dict) and payload.get("message"):
                message = payload["message"]
        except RuntimeError:
            pass
        raise LookupError(f"cBioPortal has no such record (404 for {response.shown}): "
                          f"{str(message)[:300]!r}")
    total = (response.headers.get("total-count") or "").strip()
    return response.json(empty_ok=True), int(total) if total.isdigit() else None


def cbio_count(response):
    """A collection's size: a request with projection=META is answered with an
    empty body and the count in the total-count header."""
    parsed, total = cbio_answer(response)
    if total is None:
        raise RuntimeError(f"no total-count header on META request to {response.shown}")
    return total


def cbio_check_blank(**named):
    """The blank-input guard: a blank string, or a blank string in a
    list, never reaches cBioPortal."""
    bad = []
    for name, value in named.items():
        if isinstance(value, str) and not value.strip():
            bad.append(name)
        elif isinstance(value, (list, tuple)):
            bad.extend(f"{name}[{i}]" for i, v in enumerate(value)
                       if isinstance(v, str) and not v.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


def cbio_cap(max_records):
    if not isinstance(max_records, int) or isinstance(max_records, bool) or max_records < 1:
        raise ValueError(f"max_records must be a positive integer (got {max_records!r})")
    return max_records


def cbio_trim(text):
    if text is None or len(text) <= CBIO_DESCRIPTION_MAX:
        return text
    return text[:CBIO_DESCRIPTION_MAX - 1].rstrip() + "\u2026"


def cbio_shape(raw, kind):
    return {out: raw.get(src) for out, src in CBIO_FIELDS[kind]}


def cbio_study_row(raw):
    """A DETAILED /studies row as a listing record; allSampleCount is left out
    because the API reports a constant 1 for it."""
    row = cbio_shape(raw, "study")
    row["description"] = cbio_trim(row["description"])
    row["cancer_type"] = (raw.get("cancerType") or {}).get("name")
    return row


def cbio_gene(gene_symbol):
    """Resolve a HUGO symbol (or an Entrez id string) at GET /genes/{SYMBOL}."""
    raw, total = cbio_answer(CBIO.send("GET", "/api/genes/{gene_id}",
                                       path={"gene_id": gene_symbol.strip().upper()}, **CBIO_SEND))
    raw = raw or {}
    return {"symbol": raw.get("hugoGeneSymbol"), "entrez_gene_id": raw.get("entrezGeneId")}


def cbio_profile(study_id, alteration_type, datatype=None):
    """Id of the study's first molecular profile of that alteration type (and
    datatype, when given); LookupError names the types the study has."""
    profiles, total = cbio_answer(CBIO.send("GET", "/api/studies/{study_id}/molecular-profiles",
                                            path={"study_id": study_id},
                                            query={"projection": "SUMMARY"}, **CBIO_SEND))
    for p in profiles or []:
        if p.get("molecularAlterationType") == alteration_type and (
                datatype is None or p.get("datatype") == datatype):
            return p.get("molecularProfileId")
    # The site's own words, in a message Claude may repeat: each cut to 60 characters, 20 at most; the
    # list's repr escapes what is left.
    available = sorted({str(p.get("molecularAlterationType"))[:60] for p in profiles or []})[:20]
    kind = alteration_type + ("/" + datatype if datatype else "")
    raise LookupError(f"study {study_id!r} has no {kind} molecular profile "
                      f"(available alteration types: {available})")


def cbio_sample_list(study_id):
    """The study's all-samples list id, "{study_id}_all", once POST
    /sample-lists/fetch confirms it exists: the API drops unknown ids without
    an error, which would otherwise read as zero alterations."""
    list_id = f"{study_id}_all"
    found, total = cbio_answer(CBIO.send("POST", "/api/sample-lists/fetch", repeatable=True,
                                         query={"projection": "SUMMARY"}, body=[list_id],
                                         **CBIO_SEND))
    if not any(sl.get("sampleListId") == list_id for sl in found or []):
        raise LookupError(f"study {study_id!r} has no '{list_id}' sample list; "
                          "cannot scope an all-samples query")
    return list_id


def cbio_fetch_mutations(profile_id, sample_list_id, entrez_gene_id):
    """Every mutation row for one gene in one profile, as one full-size page."""
    rows, total = cbio_answer(CBIO.send(
        "POST", "/api/molecular-profiles/{molecular_profile_id}/mutations/fetch", repeatable=True,
        path={"molecular_profile_id": profile_id},
        query={"projection": "SUMMARY", "pageSize": CBIO_PAGE_ALL, "pageNumber": 0},
        body={"sampleListId": sample_list_id, "entrezGeneIds": [entrez_gene_id]}, **CBIO_SEND))
    return rows or []


def cbioportal_list_studies(keyword=None, cancer_type_id=None, max_records=500):
    """Public studies matching keyword (token-based match on name,
    description and cancer type; None lists every study), narrowed
    client-side to an exact cancer_type_id. Two requests. Returns {keyword,
    cancer_type_id, api_total_for_keyword, count (after the cancer_type_id
    filter), truncated (count > max_records), studies (sorted by study_id)}."""
    max_records = cbio_cap(max_records)
    cbio_check_blank(keyword=keyword, cancer_type_id=cancer_type_id)
    api_total = cbio_count(CBIO.send("GET", "/api/studies",
                                     query={"keyword": keyword or None, "projection": "META"},
                                     **CBIO_SEND))
    rows, total = cbio_answer(CBIO.send("GET", "/api/studies",
                                        query={"projection": "DETAILED", "pageSize": CBIO_PAGE_ALL,
                                               "pageNumber": 0, "keyword": keyword or None},
                                        **CBIO_SEND))
    rows = rows or []
    if len(rows) != api_total:
        raise RuntimeError(f"retrieval incomplete: {len(rows)} studies vs total-count={api_total}")
    shaped = [cbio_study_row(r) for r in rows]
    if cancer_type_id:
        want = cancer_type_id.strip().lower()
        shaped = [s for s in shaped if (s["cancer_type_id"] or "").lower() == want]
    shaped.sort(key=lambda s: s["study_id"] or "")
    return {"keyword": keyword, "cancer_type_id": cancer_type_id,
            "api_total_for_keyword": api_total, "count": len(shaped),
            "truncated": len(shaped) > max_records, "studies": shaped[:max_records]}


def cbioportal_get_study(study_id):
    """One study's full record, its sample_count and patient_count (the API's
    own totals) and its molecular_profiles, in four requests."""
    cbio_check_blank(study_id=study_id)
    sid = study_id.strip()
    raw, total = cbio_answer(CBIO.send("GET", "/api/studies/{study_id}", path={"study_id": sid},
                                       query={"projection": "DETAILED"}, **CBIO_SEND))
    raw = raw or {}
    n_samples = cbio_count(CBIO.send("GET", "/api/studies/{study_id}/samples",
                                     path={"study_id": sid}, query={"projection": "META"},
                                     **CBIO_SEND))
    n_patients = cbio_count(CBIO.send("GET", "/api/studies/{study_id}/patients",
                                      path={"study_id": sid}, query={"projection": "META"},
                                      **CBIO_SEND))
    profiles, total = cbio_answer(CBIO.send("GET", "/api/studies/{study_id}/molecular-profiles",
                                            path={"study_id": sid},
                                            query={"projection": "SUMMARY"}, **CBIO_SEND))
    rec = cbio_study_row(raw)
    rec["description"] = raw.get("description")
    rec.update(cbio_shape(raw, "detail"))
    rec["sample_count"], rec["patient_count"] = n_samples, n_patients
    rec["molecular_profiles"] = sorted(
        ({**cbio_shape(p, "profile"), "description": cbio_trim(p.get("description"))}
         for p in profiles or []), key=lambda p: p["molecular_profile_id"] or "")
    return rec


def cbioportal_mutations_in_gene(gene_symbol, study_id, max_records=100):
    """Every mutation in one gene across one study's samples, in five
    requests. The counts (total_mutations, mutated_sample_count,
    mutation_type_counts, distinct_protein_changes, top_protein_changes)
    cover every row; the mutations list, sorted by position, is capped at
    max_records and truncated says so."""
    max_records = cbio_cap(max_records)
    cbio_check_blank(gene_symbol=gene_symbol, study_id=study_id)
    gene = cbio_gene(gene_symbol)
    sid = study_id.strip()
    profile_id = cbio_profile(sid, "MUTATION_EXTENDED")
    list_id = cbio_sample_list(sid)
    total = cbio_count(CBIO.send(
        "POST", "/api/molecular-profiles/{molecular_profile_id}/mutations/fetch", repeatable=True,
        path={"molecular_profile_id": profile_id}, query={"projection": "META"},
        body={"sampleListId": list_id, "entrezGeneIds": [gene["entrez_gene_id"]]}, **CBIO_SEND))
    raw = cbio_fetch_mutations(profile_id, list_id, gene["entrez_gene_id"])
    if len(raw) != total:
        raise RuntimeError(f"retrieval incomplete: {len(raw)} mutation rows "
                           f"vs total-count={total}")
    shaped = sorted((cbio_shape(r, "mutation") for r in raw),
                    key=lambda m: (m["start_position"] or 0, m["protein_change"] or "",
                                   m["sample_id"] or ""))
    changes, types = {}, {}
    for m in shaped:
        if m["protein_change"]:
            changes[m["protein_change"]] = changes.get(m["protein_change"], 0) + 1
        if m["mutation_type"]:
            types[m["mutation_type"]] = types.get(m["mutation_type"], 0) + 1
    ranked = sorted(changes.items(), key=lambda kv: -kv[1])
    return {"gene": gene, "study_id": sid, "molecular_profile_id": profile_id,
            "total_mutations": total,
            "mutated_sample_count": len({m["sample_id"] for m in shaped}),
            "mutation_type_counts": dict(sorted(types.items(), key=lambda kv: -kv[1])),
            "distinct_protein_changes": len(changes),
            "top_protein_changes": dict(ranked[:CBIO_TOP_PROTEIN_CHANGES]),
            "truncated": total > max_records, "mutations": shaped[:max_records]}


def cbioportal_mutation_frequency(gene_symbol, study_ids):
    """Fraction of sequenced samples with at least one mutation in the gene,
    per study, for 1 to 12 study ids: four requests plus one per study.
    mutated_samples counts distinct samples, not patients; sequenced_samples
    is the study's sequencedSampleCount. frequency is None when that is 0 or
    when no mutation was found, and frequency_note then says why (else None).
    Ids the API does not know go to unknown_studies; studies without a
    MUTATION_EXTENDED profile or a "{study}_all" list go to no_mutation_data."""
    if isinstance(study_ids, str):
        study_ids = [study_ids]
    ids = [str(s) for s in study_ids]
    cbio_check_blank(gene_symbol=gene_symbol, study_ids=ids)
    ids = [s.strip() for s in ids]
    if not ids or len(ids) > CBIO_MAX_FREQUENCY_STUDIES:
        raise ValueError(f"study_ids must list 1..{CBIO_MAX_FREQUENCY_STUDIES} study ids "
                         f"(got {len(ids)}); call repeatedly to cover more studies")
    gene = cbio_gene(gene_symbol)
    studies, total = cbio_answer(CBIO.send("POST", "/api/studies/fetch", repeatable=True,
                                           query={"projection": "DETAILED"}, body=ids, **CBIO_SEND))
    by_id = {s.get("studyId"): s for s in studies or [] if s.get("studyId")}
    known = sorted(by_id)
    if not known:  # every id unknown: nothing to fetch profiles or sample lists for
        return {"gene": gene, "count": 0, "frequencies": [], "unknown_studies": sorted(set(ids)),
                "no_mutation_data": []}
    profiles, total = cbio_answer(CBIO.send("POST", "/api/molecular-profiles/fetch",
                                            repeatable=True, query={"projection": "SUMMARY"},
                                            body={"studyIds": known}, **CBIO_SEND))
    mut_profile = {p.get("studyId"): p.get("molecularProfileId") for p in profiles or []
                   if p.get("molecularAlterationType") == "MUTATION_EXTENDED"}
    found, total = cbio_answer(CBIO.send("POST", "/api/sample-lists/fetch", repeatable=True,
                                         query={"projection": "SUMMARY"},
                                         body=[f"{s}_all" for s in known], **CBIO_SEND))
    have_list = {sl.get("sampleListId") for sl in found or []}
    rows, no_data = [], []
    for sid in known:
        if sid not in mut_profile or f"{sid}_all" not in have_list:
            no_data.append(sid)
            continue
        raw = cbio_fetch_mutations(mut_profile[sid], f"{sid}_all", gene["entrez_gene_id"])
        mutated = len({r.get("sampleId") for r in raw})
        sequenced = by_id[sid].get("sequencedSampleCount") or 0
        note = None
        if not sequenced:
            note = CBIO_NONE_SEQUENCED
        elif not mutated:
            note = CBIO_NONE_FOUND
        share = mutated / sequenced if sequenced else 0
        rows.append({"study_id": sid, "study_name": by_id[sid].get("name"),
                     "molecular_profile_id": mut_profile[sid], "mutation_count": len(raw),
                     "mutated_samples": mutated, "sequenced_samples": sequenced,
                     # One sample in 25,000 would round to 0.0, so a share that small stays unrounded.
                     "frequency": None if note else round(share, 4) or share,
                     "frequency_note": note})
    rows.sort(key=lambda r: (-(r["frequency"] or 0.0), r["study_id"]))
    return {"gene": gene, "count": len(rows), "frequencies": rows,
            "unknown_studies": sorted(set(ids) - set(known)), "no_mutation_data": no_data}


def cbioportal_cna_in_gene(gene_symbol, study_id, event_type="HOMDEL_AND_AMP", max_records=100):
    """Discrete copy-number calls for one gene in one study, in five
    requests. event_type: HOMDEL_AND_AMP (deep deletions and
    amplifications), HOMDEL, AMP, GAIN, HETLOSS, DIPLOID or ALL; ALL and
    DIPLOID return about one row per profiled sample. alteration_counts
    covers every row; events, sorted by sample_id, is capped at max_records."""
    max_records = cbio_cap(max_records)
    cbio_check_blank(gene_symbol=gene_symbol, study_id=study_id, event_type=event_type)
    ev = event_type.strip().upper()
    if ev not in CBIO_CNA_EVENT_TYPES:
        raise ValueError(f"event_type must be one of {list(CBIO_CNA_EVENT_TYPES)} "
                         f"(got {event_type!r})")
    gene = cbio_gene(gene_symbol)
    sid = study_id.strip()
    profile_id = cbio_profile(sid, "COPY_NUMBER_ALTERATION", "DISCRETE")
    body = {"sampleListId": cbio_sample_list(sid), "entrezGeneIds": [gene["entrez_gene_id"]]}
    total = cbio_count(CBIO.send(
        "POST", "/api/molecular-profiles/{molecular_profile_id}/discrete-copy-number/fetch",
        repeatable=True, path={"molecular_profile_id": profile_id},
        query={"discreteCopyNumberEventType": ev, "projection": "META"}, body=body, **CBIO_SEND))
    raw, unused = cbio_answer(CBIO.send(
        "POST", "/api/molecular-profiles/{molecular_profile_id}/discrete-copy-number/fetch",
        repeatable=True, path={"molecular_profile_id": profile_id},
        query={"discreteCopyNumberEventType": ev, "projection": "SUMMARY",
               "pageSize": CBIO_PAGE_ALL, "pageNumber": 0}, body=body, **CBIO_SEND))
    raw = raw or []
    if len(raw) != total:
        raise RuntimeError(f"retrieval incomplete: {len(raw)} CNA rows vs total-count={total}")
    shaped = sorted(({**cbio_shape(r, "cna"),
                      "alteration_label": CBIO_CNA_LABELS.get(r.get("alteration"))} for r in raw),
                    key=lambda c: c["sample_id"] or "")
    counts = {}
    for c in shaped:
        label = c["alteration_label"] or str(c["alteration"])
        counts[label] = counts.get(label, 0) + 1
    return {"gene": gene, "study_id": sid, "molecular_profile_id": profile_id, "event_type": ev,
            "total_events": total, "altered_sample_count": len({c["sample_id"] for c in shaped}),
            "alteration_counts": dict(sorted(counts.items(), key=lambda kv: -kv[1])),
            "truncated": total > max_records, "events": shaped[:max_records]}


def cbioportal_clinical_attributes(study_id, max_records=200):
    """Which clinical attributes a study records (a data dictionary, not the
    values), in two requests. survival_attributes lists the ids beginning
    OS_, DFS_, PFS_ or DSS_; has_overall_survival means OS_STATUS and
    OS_MONTHS both exist; attributes, sorted by attribute_id, is capped at
    max_records while the counts cover every attribute."""
    max_records = cbio_cap(max_records)
    cbio_check_blank(study_id=study_id)
    sid = study_id.strip()
    total = cbio_count(CBIO.send("GET", "/api/studies/{study_id}/clinical-attributes",
                                 path={"study_id": sid}, query={"projection": "META"}, **CBIO_SEND))
    raw, unused = cbio_answer(CBIO.send("GET", "/api/studies/{study_id}/clinical-attributes",
                                        path={"study_id": sid},
                                        query={"projection": "SUMMARY", "pageSize": CBIO_PAGE_ALL,
                                               "pageNumber": 0}, **CBIO_SEND))
    raw = raw or []
    if len(raw) != total:
        raise RuntimeError(f"retrieval incomplete: {len(raw)} attributes vs total-count={total}")
    shaped = sorted(({**cbio_shape(a, "attribute"), "description": cbio_trim(a.get("description")),
                      "level": "patient" if a.get("patientAttribute") else "sample",
                      "priority": a.get("priority")} for a in raw),
                    key=lambda a: a["attribute_id"] or "")
    ids = {a["attribute_id"] for a in shaped}
    survival = sorted(i for i in ids if i and i.startswith(CBIO_SURVIVAL_PREFIXES))
    return {"study_id": sid, "total_attributes": total,
            "patient_level_count": sum(1 for a in shaped if a["level"] == "patient"),
            "sample_level_count": sum(1 for a in shaped if a["level"] == "sample"),
            "survival_attributes": survival,
            "has_overall_survival": "OS_STATUS" in ids and "OS_MONTHS" in ids,
            "truncated": total > max_records, "attributes": shaped[:max_records]}

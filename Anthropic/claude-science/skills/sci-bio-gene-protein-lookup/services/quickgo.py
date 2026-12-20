"""HTTP bindings for this skill: GO annotations at QuickGO. Standard
library only. Every request goes through QUICKGO, made from the skill's own
copy of client.py, which kernel.py loads by its path before this file: it
paces, retries and sends only to the site that client.json and the egress
folder beside it declare. kernel.py imports the one public operation
(get_go_annotations); every other name here is internal."""

from quickgo_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
QUICKGO = Client("QuickGO")


# ------------------------------------------------------------------- QuickGO

GO_ASPECTS = ("biological_process", "molecular_function", "cellular_component")
GO_EVIDENCE_PRESETS = {
    "experimental_manual": {"evidenceCode": "ECO:0000269", "evidenceCodeUsage": "descendants"},
    "automatic_iea": {"evidenceCode": "ECO:0000501", "evidenceCodeUsage": "descendants"},
}
QUICKGO_DOWNLOAD_LIMIT = 50000
QUICKGO_PAGE_LIMIT = 200
QUICKGO_TERMS_CHUNK = 50
QUICKGO_TSV_COLUMNS = ["GENE PRODUCT DB", "GENE PRODUCT ID", "SYMBOL", "QUALIFIER", "GO TERM",
                       "GO ASPECT", "ECO ID", "GO EVIDENCE CODE", "REFERENCE", "WITH/FROM",
                       "TAXON ID", "ASSIGNED BY", "ANNOTATION EXTENSION", "DATE"]
GO_RECORD_FIELDS = ("gene_product_db", "gene_product_id", "symbol", "qualifier", "go_id",
                    "go_aspect", "eco_id", "go_evidence", "reference", "with_from",
                    "taxon_id", "assigned_by", "annotation_extension", "date")
_ASPECT_NAMES = {"P": "biological_process", "F": "molecular_function", "C": "cellular_component"}


def _go_params(accession, aspect, evidence, taxon_id):
    params = {"geneProductId": f"UniProtKB:{accession}"}
    if aspect is not None:
        params["aspect"] = aspect
    if evidence is not None:
        if evidence in GO_EVIDENCE_PRESETS:
            params.update(GO_EVIDENCE_PRESETS[evidence])
        else:
            params["evidenceCode"] = evidence
            params["evidenceCodeUsage"] = "descendants"
    if taxon_id is not None:
        params["taxonId"] = str(taxon_id)
        params["taxonUsage"] = "exact"
    return params


def _go_tsv_records(text):
    lines = text.splitlines()
    if not lines:
        return []
    header = lines[0].split("\t")
    if header != QUICKGO_TSV_COLUMNS:
        raise RuntimeError("unexpected downloadSearch TSV header: "
                           f"{[h[:40] for h in header[:20]]}")
    records = []
    for line in lines[1:]:
        if not line:
            continue
        row = line.split("\t")
        if len(row) != len(QUICKGO_TSV_COLUMNS):
            raise RuntimeError(f"malformed TSV row ({len(row)} fields): {line[:200]!r}")
        rec = dict(zip(GO_RECORD_FIELDS, row))
        rec["go_aspect"] = _ASPECT_NAMES.get(row[5], row[5])
        rec["taxon_id"] = int(row[10]) if row[10] else None
        records.append(rec)
    return records


def _go_xrefs(groups, with_relation):
    out = []
    for grp in groups or []:
        xrefs = grp.get("connectedXrefs") or []
        if with_relation:
            out.append(",".join(f"{x.get('relation', '')}({x['db']}:{x['id']})" for x in xrefs))
        else:
            out.append(",".join(f"{x['db']}:{x['id']}" for x in xrefs))
    return "|".join(out)


def _go_paged_records(params, total):
    records, page = [], 1
    while len(records) < total:
        payload = QUICKGO.get_json("/QuickGO/services/annotation/search",
                                   query=dict(params, limit=str(QUICKGO_PAGE_LIMIT),
                                              page=str(page)))
        results = payload.get("results") or []
        if not results:
            break
        for r in results:
            db, _, pid = r["geneProductId"].partition(":")
            records.append({
                "gene_product_db": db, "gene_product_id": pid or db,
                "symbol": r.get("symbol") or "", "qualifier": r.get("qualifier") or "",
                "go_id": r["goId"], "go_aspect": r.get("goAspect") or "",
                "eco_id": r.get("evidenceCode") or "", "go_evidence": r.get("goEvidence") or "",
                "reference": r.get("reference") or "",
                "with_from": _go_xrefs(r.get("withFrom"), False),
                "taxon_id": r.get("taxonId"), "assigned_by": r.get("assignedBy") or "",
                "annotation_extension": _go_xrefs(r.get("extensions"), True),
                "date": r.get("date") or ""})
        page += 1
    return records


def _go_term_names(go_ids):
    ids = sorted({i for i in go_ids if i})
    out = {}
    for start in range(0, len(ids), QUICKGO_TERMS_CHUNK):
        # One path value: the client leaves its "," and ":" as they are.
        chunk = ",".join(str(i) for i in ids[start:start + QUICKGO_TERMS_CHUNK])
        payload = QUICKGO.get_json("/QuickGO/services/ontology/go/terms/{ids}",
                                   path={"ids": chunk})
        for r in payload.get("results") or []:
            out[r["id"]] = {"name": r.get("name"), "is_obsolete": r.get("isObsolete", False)}
    return out


def get_go_annotations(uniprot_accession, aspect=None, evidence=None, taxon_id=None,
                       include_term_names=True, max_records=500):
    """GO annotations for one UniProt gene product from QuickGO, complete and
    count-verified. aspect is None or one of GO_ASPECTS. evidence is None, a
    preset ("experimental_manual": manually assigned experimental evidence,
    ECO:0000269 and descendants; "automatic_iea": electronic annotation,
    ECO:0000501) or an ECO code such as "ECO:0000314"; three-letter GO
    evidence codes (IDA, IEA) are refused because QuickGO ignores its
    goEvidence parameter. taxon_id restricts to one NCBI taxon. The whole
    set is fetched (TSV download up to 50 000 rows, paged search beyond);
    max_records caps records, and include_term_names adds go_name and
    go_is_obsolete to them from one batched term lookup. Returns
    {gene_product, aspect, evidence, taxon_id, total_annotations (QuickGO's
    numberOfHits), complete (the fetched count equals it), n_records,
    truncated, distinct_go_ids (over all annotations fetched whose qualifier
    does not begin with NOT), negated_go_ids (the same for those that do), records:
    [{gene_product_db, gene_product_id, symbol, qualifier, go_id, go_aspect,
    eco_id, go_evidence, reference, with_from, taxon_id, assigned_by,
    annotation_extension, date, go_name, go_is_obsolete}]}."""
    if not isinstance(uniprot_accession, str) or not uniprot_accession.strip():
        raise ValueError("uniprot_accession must be non-empty")
    if aspect is not None and aspect not in GO_ASPECTS:
        raise ValueError(f"aspect must be one of {GO_ASPECTS} or None, got {aspect!r}")
    if evidence is not None and evidence not in GO_EVIDENCE_PRESETS \
            and not str(evidence).startswith("ECO:"):
        raise ValueError(
            f"evidence must be a preset {sorted(GO_EVIDENCE_PRESETS)}, an ECO code "
            f"('ECO:...'), or None; got {evidence!r}. (Three-letter GO evidence codes like "
            "'IDA' are NOT accepted because the QuickGO API silently ignores its goEvidence "
            "parameter.)")
    accession = uniprot_accession.split(":", 1)[-1]
    params = _go_params(accession, aspect, evidence, taxon_id)
    count = QUICKGO.get_json("/QuickGO/services/annotation/search",
                             query=dict(params, limit="1"))
    total = int(count["numberOfHits"])
    if total > QUICKGO_DOWNLOAD_LIMIT:
        records = _go_paged_records(params, total)
    else:
        tsv = QUICKGO.send("GET", "/QuickGO/services/annotation/downloadSearch",
                           query=dict(params, downloadLimit=str(QUICKGO_DOWNLOAD_LIMIT)),
                           headers={"Accept": "text/tsv"})
        records = _go_tsv_records(tsv.text())
    records.sort(key=lambda r: tuple("" if r[f] is None else str(r[f]) for f in GO_RECORD_FIELDS))
    out = records[:max(int(max_records), 0)]
    if include_term_names and out:
        names = _go_term_names(r["go_id"] for r in out)
        for rec in out:
            meta = names.get(rec["go_id"])
            rec["go_name"] = meta["name"] if meta else None
            rec["go_is_obsolete"] = meta["is_obsolete"] if meta else None
    go_ids = {True: set(), False: set()}
    for r in records:
        go_ids[r["qualifier"].startswith("NOT")].add(r["go_id"])
    return {"gene_product": accession, "aspect": aspect, "evidence": evidence,
            "taxon_id": taxon_id, "total_annotations": total,
            "complete": len(records) == total, "n_records": len(out),
            "truncated": len(records) > len(out),
            "distinct_go_ids": sorted(go_ids[False]), "negated_go_ids": sorted(go_ids[True]),
            "records": out}

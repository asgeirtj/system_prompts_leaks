"""HTTP bindings for this skill: ClinGen gene-disease validity, dosage
sensitivity, clinical actionability and Evidence Repository variant
classifications (three sites, plain JSON GETs). Standard library only. Every
request goes through SEARCH, ACTIONABILITY or EREPO, one client for each site,
made from the skill's own copy of client.py, which kernel.py loads by its path
before this file: it paces each site on a clock of its own, retries and sends
only to the sites that client.json and the egress folder beside it declare.
kernel.py imports the four public operations (clingen_gene_validity,
clingen_dosage_sensitivity, clingen_actionability,
clingen_variant_classifications); every other name here is internal."""

import copy

from clingen_skill_client import Client

# Each site's host, pace, timeout and tries are data: client.json, beside client.py.
SEARCH = Client("ClinGen Gene Validity and Dosage Sensitivity")
ACTIONABILITY = Client("ClinGen Clinical Actionability")
EREPO = Client("ClinGen Evidence Repository")

_CACHE = {"validity": None, "dosage": None, "actionability": {}, "erepo": {}}


# ----------------------------------------------------------------- arguments

def _reject_blank(**named):
    """The blank-input guard: a provided but
    blank string criterion never reaches an upstream."""
    bad = sorted(k for k, v in named.items() if isinstance(v, str) and not v.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


# ------------------------------------------------------------------- ClinGen

# Codes in /api/dosage haplo_assertion / triplo_assertion, with the labels
# the ClinGen gene-dosage download CSVs give them.
DOSAGE_ASSERTION_LABELS = {
    "0": "No Evidence",
    "1": "Little Evidence",
    "2": "Emerging Evidence",
    "3": "Sufficient Evidence",
    "30": "Gene Associated with Autosomal Recessive Phenotype",
    "40": "Dosage Sensitivity Unlikely",
    "-5": "Not yet evaluated",
}
ACTIONABILITY_CONTEXTS = {"adult": ["Adult"], "pediatric": ["Pediatric"],
                          "both": ["Adult", "Pediatric"]}


def _normalize_dosage_assertion(value):
    """Raw values observed: int (3), digit string ("0"), "40: Dosage
    sensitivity unlikely", "Not yet evaluated", None -> {code, label} | None."""
    if value is None:
        return None
    s = str(value).strip()
    if not s:
        return None
    code = "-5" if s == "Not yet evaluated" else s.split(":")[0].strip()
    label = DOSAGE_ASSERTION_LABELS.get(code)
    if label is None:
        return {"code": code, "label": s}  # unknown code: keep the raw text
    return {"code": code, "label": label}


def _validity_record(row):
    return {
        "gene_symbol": row["symbol"],
        "hgnc_id": row["hgnc_id"],
        "disease_label": (row.get("disease_name") or "").strip(),
        "mondo_id": row.get("mondo"),
        "moi": row.get("moi"),
        "sop": row.get("sop"),
        "classification": (row.get("classification") or "").strip(),
        "expert_panel": (row.get("ep") or "").strip(),
        "affiliate_id": row.get("affiliate_id"),
        "animal_model_only": bool(row.get("animal_model_only")),
        "assertion_id": row.get("perm_id"),
    }


def _dosage_record(row):
    is_region = row.get("type") == 1
    return {
        "record_type": "region" if is_region else "gene",
        "symbol": (row.get("symbol") or "").strip(),
        "id": row.get("hgnc_id"),  # HGNC:n for genes, ISCA-n for regions
        "cytoband": row.get("location"),
        "grch37": row.get("grch37"),
        "grch38": row.get("grch38"),
        "haploinsufficiency": _normalize_dosage_assertion(row.get("haplo_assertion")),
        "triplosensitivity": _normalize_dosage_assertion(row.get("triplo_assertion")),
        "haplo_disease": row.get("haplo_disease"),
        "haplo_mondo": row.get("haplo_mondo"),
        "triplo_disease": row.get("triplo_disease"),
        "triplo_mondo": row.get("triplo_mondo"),
        "omim": row.get("omim"),
        "morbid": row.get("morbid"),
    }


def _actionability_record(columns, row):
    d = dict(zip(columns, row))
    genes = [g.strip() for g in str(d.get("geneOrVariant") or "").split(",") if g.strip()]
    return {
        "doc_id": d.get("docId"),
        "curation_type": d.get("curationType"),
        "context": d.get("context"),
        "release": d.get("release"),
        "release_date": d.get("releaseDate"),
        "genes": genes,
        "gene_omim": d.get("geneOmim"),
        "disease": d.get("disease"),
        "disease_omim": d.get("omim"),
        "status_overall": d.get("status-overall"),
        "outcome": d.get("outcome"),
        "outcome_scoring_group": d.get("outcomeScoringGroup"),
        "intervention": d.get("intervention"),
        "intervention_scoring_group": d.get("interventionScoringGroup"),
        "severity": d.get("severity"),
        "likelihood": d.get("likelihood"),
        "nature_of_intervention": d.get("natureOfIntervention"),
        "effectiveness": d.get("effectiveness"),
        "overall_score": d.get("overall"),
    }


def _erepo_record(interp):
    guidelines = []
    for g in interp.get("guidelines") or []:
        agents = []
        for a in g.get("agents") or []:
            met, not_met = [], []
            for ec in a.get("evidenceCodes") or []:
                (met if ec.get("status") == "Met" else not_met).append(ec.get("label"))
            agents.append({
                "agent_id": a.get("@id"),
                "affiliation": a.get("affiliation"),
                "outcome": (a.get("outcome") or {}).get("label"),
                "evidence_codes_met": sorted(met),
                "evidence_codes_not_met": sorted(not_met),
            })
        agents.sort(key=lambda x: x["agent_id"] or "")
        guidelines.append({
            "guideline": g.get("label"),
            "guideline_id": g.get("@id"),
            "outcome": (g.get("outcome") or {}).get("label"),
            "agents": agents,
        })
    guidelines.sort(key=lambda x: x["guideline_id"] or "")
    cond = interp.get("condition") or {}
    gene = interp.get("gene") or {}
    return {
        "interpretation_id": interp.get("@id"),
        "uuid": interp.get("uuid"),
        "caid": interp.get("caid"),
        "clinvar_variation_id": interp.get("variationId"),
        "gene_symbol": gene.get("label"),
        "gene_ncbi_id": gene.get("NCBI_id"),
        "condition_id": cond.get("@id"),
        "condition_label": cond.get("label"),
        "hgvs": sorted(interp.get("hgvs") or []),
        "evidence_links": sorted((e.get("@id") or "") for e in interp.get("evidenceLinks") or []),
        "published_date": interp.get("publishedDate"),
        "guidelines": guidelines,
    }


def _validity_table():
    if _CACHE["validity"] is None:
        d = SEARCH.get_json("/api/validity")
        if d["total"] != len(d["rows"]):
            raise RuntimeError(
                f"validity count mismatch: total={repr(d['total'])[:200]} rows={len(d['rows'])}")
        _CACHE["validity"] = [_validity_record(r) for r in d["rows"]]
    return _CACHE["validity"]


def _dosage_table():
    if _CACHE["dosage"] is None:
        d = SEARCH.get_json("/api/dosage")
        if d["total"] != len(d["rows"]):
            raise RuntimeError(
                f"dosage count mismatch: total={repr(d['total'])[:200]} rows={len(d['rows'])}")
        _CACHE["dosage"] = [_dosage_record(r) for r in d["rows"]]
    return _CACHE["dosage"]


def _actionability_table(context):
    tables = _CACHE["actionability"]
    if context not in tables:
        d = ACTIONABILITY.get_json("/ac/{context}/api/summ", path={"context": context},
                                   query={"flavor": "flat"})
        if not isinstance(d, dict) or "columns" not in d or "rows" not in d:
            keys = [str(k)[:200] for k in list(d)[:5]] if isinstance(d, dict) else "n/a"
            raise RuntimeError(f"unexpected actionability payload shape for {context}: "
                               f"{type(d).__name__} with keys {keys}")
        tables[context] = d
    return tables[context]


def clingen_gene_validity(gene=None):
    """ClinGen gene-disease validity curations: GET /api/validity on SEARCH's
    site (the whole table, fetched once per process), filtered to an exact,
    case-insensitive HGNC symbol when gene is given.
    Returns {total, records: [{gene_symbol, hgnc_id, disease_label, mondo_id,
    moi, sop, classification (Definitive, Strong, Moderate, Limited,
    Disputed, Refuted, No Known Disease Relationship), expert_panel,
    affiliate_id, animal_model_only, assertion_id}], source}, records sorted
    by (gene_symbol, assertion_id)."""
    _reject_blank(gene=gene)
    records = _validity_table()
    if gene:
        g = gene.strip().upper()
        records = [r for r in records if r["gene_symbol"].upper() == g]
    records = sorted(records, key=lambda r: (r["gene_symbol"], r["assertion_id"] or ""))
    # Deep copies, so a caller that edits a record cannot change the cached table or what later calls return.
    return {"total": len(records), "records": copy.deepcopy(records),
            "source": "ClinGen Gene-Disease Validity (/api/validity)"}


def clingen_dosage_sensitivity(gene=None, include_regions=False):
    """ClinGen dosage-sensitivity curations: GET /api/dosage on SEARCH's site
    (the whole table, fetched once per process).
    gene is an exact, case-insensitive HGNC symbol or record id (HGNC:n for
    genes, ISCA-n for regions); without gene the bulk listing is genes only
    unless include_regions. Returns {total, records: [{record_type (gene |
    region), symbol, id, cytoband, grch37, grch38, haploinsufficiency and
    triplosensitivity as {code, label} or None (codes 0 No Evidence, 1 Little
    Evidence, 2 Emerging Evidence, 3 Sufficient Evidence, 30 Gene Associated
    with Autosomal Recessive Phenotype, 40 Dosage Sensitivity Unlikely,
    -5 Not yet evaluated), haplo_disease, haplo_mondo, triplo_disease,
    triplo_mondo, omim, morbid}], source}."""
    _reject_blank(gene=gene)
    records = _dosage_table()
    if not include_regions and gene is None:
        records = [r for r in records if r["record_type"] == "gene"]
    if gene:
        g = gene.strip().upper()
        records = [r for r in records
                   if r["symbol"].upper() == g or (r["id"] or "").upper() == g]
    records = sorted(records, key=lambda r: (r["record_type"], r["symbol"], r["id"] or ""))
    return {"total": len(records), "records": copy.deepcopy(records),
            "source": "ClinGen Dosage Sensitivity (/api/dosage)"}


def clingen_actionability(gene=None, context="both"):
    """ClinGen clinical-actionability curations: GET
    /ac/{Adult|Pediatric}/api/summ?flavor=flat on ACTIONABILITY's site (one
    table per context, fetched once per process). context is "adult", "pediatric" or "both"; gene is an exact,
    case-insensitive HGNC symbol matched against any member of a multi-gene
    topic. Returns {adult?: {total, records}, pediatric?: {total, records},
    source}; a record is {doc_id, curation_type, context, release,
    release_date, genes, gene_omim, disease, disease_omim, status_overall,
    outcome, outcome_scoring_group, intervention, intervention_scoring_group,
    severity, likelihood, nature_of_intervention, effectiveness,
    overall_score}, sorted by (doc_id, outcome, intervention)."""
    _reject_blank(gene=gene)
    if context not in ACTIONABILITY_CONTEXTS:
        raise ValueError("context must be 'adult', 'pediatric' or 'both'")
    out = {}
    for ctx in ACTIONABILITY_CONTEXTS[context]:
        d = _actionability_table(ctx)
        records = [_actionability_record(d["columns"], row) for row in d["rows"]]
        if gene:
            g = gene.strip().upper()
            records = [r for r in records if g in [x.upper() for x in r["genes"]]]
        records.sort(key=lambda r: (r["doc_id"] or "", r["outcome"] or "",
                                    r["intervention"] or ""))
        out[ctx.lower()] = {"total": len(records), "records": records}
    out["source"] = "ClinGen Clinical Actionability (flat summaries)"
    return out


def clingen_variant_classifications(gene=None, caid=None, hgvs=None):
    """ClinGen Evidence Repository expert-panel variant classifications: GET
    /evrepo/api/classifications?{gene|caid|hgvs}=...&matchMode=exact&
    matchLimit=none on EREPO's site (complete; cached per query).
    Exactly one of gene (HGNC symbol), caid (ClinGen allele id, "CA114360") or
    hgvs ("NM_000277.2:c.1222C>T"). Returns {total, records:
    [{interpretation_id, uuid, caid, clinvar_variation_id, gene_symbol,
    gene_ncbi_id, condition_id, condition_label, hgvs: [...], evidence_links:
    [...], published_date, guidelines: [{guideline, guideline_id, outcome (the
    classification, e.g. Pathogenic), agents: [{agent_id, affiliation (the
    expert panel), outcome, evidence_codes_met, evidence_codes_not_met}]}]}]
    sorted by interpretation_id, query: {param: value}, source}."""
    _reject_blank(gene=gene, caid=caid, hgvs=hgvs)
    given = [(k, v) for k, v in (("gene", gene), ("caid", caid), ("hgvs", hgvs)) if v]
    if len(given) != 1:
        raise ValueError("provide exactly one of gene=, caid=, hgvs=")
    param, value = given[0]
    key = (param, value)
    cache = _CACHE["erepo"]
    if key not in cache:
        d = EREPO.get_json("/evrepo/api/classifications",
                           query={param: value, "matchMode": "exact", "matchLimit": "none"})
        interps = (d.get("variantInterpretations") if isinstance(d, dict) else None) or []
        records = [_erepo_record(i) for i in interps]
        records.sort(key=lambda r: r["interpretation_id"] or "")
        cache[key] = records
    records = cache[key]
    return {"total": len(records), "records": copy.deepcopy(records), "query": {param: value},
            "source": "ClinGen Evidence Repository (/evrepo/api)"}

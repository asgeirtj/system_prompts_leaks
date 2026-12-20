"""HTTP bindings for this skill: MGnify metagenomics studies. Standard
library only. Every request goes through MGNIFY, made from the skill's own copy
of client.py, which kernel.py loads by its path before this file: it paces,
retries and sends only to the site that client.json and the egress folder
beside it declare. kernel.py imports the three public operations
(mgnify_search_studies, mgnify_get_studies, mgnify_get_study_analyses); every
other name here is internal. Every operation returns a dictionary and writes no
file."""

from mgnify_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
MGNIFY = Client("MGnify")
# JSON is asked for on every request: the site's declared requests carry that header.
MGNIFY_JSON = {"Accept": "application/json"}


def _reject_blank(**named):
    """The blank-input guard: a provided but blank string,
    a blank entry in a list, or a blank key or value in a dict never reaches
    an upstream, where it would widen the query to the whole archive."""
    bad = []
    for name, value in named.items():
        if isinstance(value, str) and not value.strip():
            bad.append(name)
        elif isinstance(value, (list, tuple)):
            bad.extend(f"{name}[{i}]" for i, v in enumerate(value)
                       if isinstance(v, str) and not v.strip())
        elif isinstance(value, dict):
            for k, v in value.items():
                if (isinstance(k, str) and not k.strip()) or (isinstance(v, str) and not v.strip()):
                    bad.append(f"{name}[{k!r}]")
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


def _as_list(value):
    return [] if value is None else [value] if isinstance(value, str) else list(value)


# -------------------------------------------------------------------- MGnify

MGNIFY_PAGE_SIZE = 250


def _mg_get_all(resp, path):
    """Every record of a paginated JSON:API collection, from its first page's
    answer: follow links.next to the end and check the unique count against
    meta.pagination.count, stopping early if the pages outrun that count.
    Returns {records, count, pages_fetched}. path names the route in the
    messages: the caller's own words for it, never a piece of an address that
    answered."""
    page = resp.json(empty_ok=True) or {}
    declared = ((page.get("meta") or {}).get("pagination") or {}).get("count", 0)
    try:  # the count is the site's own value: quoted and cut when it is not a number
        count = int(declared)
    except (TypeError, ValueError):
        raise RuntimeError(f"pagination count on {path} is not a number: "
                           f"{repr(declared)[:60]}") from None
    records = list(page.get("data") or [])
    pages, per_page = 1, max(len(records), 1)
    next_url = (page.get("links") or {}).get("next")
    while next_url:
        if pages + 1 > count // per_page + 2:
            raise RuntimeError(f"pagination walk of {path} is still going at page {pages + 1} for "
                               f"{repr(count)[:60]} declared records at {per_page} a page; stopping")
        # The next page's address is the site's own: follow() joins it to the address that
        # answered and checks it as it checks a redirect's target.
        resp = MGNIFY.follow(next_url, base=resp.url, headers=MGNIFY_JSON)
        page = resp.json(empty_ok=True) or {}
        pages += 1
        records.extend(page.get("data") or [])
        next_url = (page.get("links") or {}).get("next")
    unique = {r.get("id") for r in records if isinstance(r, dict)}
    if len(records) != count or len(unique) != count:
        raise RuntimeError(f"pagination mismatch on {path}: "
                           f"meta.pagination.count={repr(count)[:60]}, "
                           f"retrieved={len(records)}, unique={len(unique)}")
    return {"records": records, "count": count, "pages_fetched": pages}


def _mg_rel_ids(obj, name):
    data = ((obj.get("relationships") or {}).get(name) or {}).get("data")
    if data is None:
        return []
    if isinstance(data, dict):
        return [data.get("id")]
    return sorted(d.get("id") for d in data if isinstance(d, dict))


def _mg_rel_id(obj, name):
    ids = _mg_rel_ids(obj, name)
    return ids[0] if ids else None


def _mg_study(obj):
    a = obj.get("attributes") or {}
    return {"accession": obj.get("id") or a.get("accession"),
            "secondary_accession": a.get("secondary-accession"), "bioproject": a.get("bioproject"),
            "study_name": a.get("study-name"), "biome_lineages": _mg_rel_ids(obj, "biomes"),
            "samples_count": a.get("samples-count"), "centre_name": a.get("centre-name"),
            "data_origination": a.get("data-origination"), "is_private": a.get("is-private"),
            "last_update": a.get("last-update")}


def _mg_analysis(obj, study_accession=None):
    a = obj.get("attributes") or {}
    pv = a.get("pipeline-version")
    return {"analysis_accession": obj.get("id") or a.get("accession"),
            "study_accession": study_accession or _mg_rel_id(obj, "study"),
            "pipeline_version": str(pv) if pv is not None else None,
            "experiment_type": a.get("experiment-type"),
            "analysis_status": a.get("analysis-status"), "run_accession": _mg_rel_id(obj, "run"),
            "assembly_accession": _mg_rel_id(obj, "assembly"),
            "sample_accession": _mg_rel_id(obj, "sample"),
            "instrument_platform": a.get("instrument-platform")}


def _mg_counts(records, key):
    out = {}
    for r in records:
        k = r[key] or "unknown"
        out[k] = out.get(k, 0) + 1
    return dict(sorted(out.items()))


def mgnify_search_studies(query=None, biome_lineage=None):
    """MGnify studies by exactly one of query (free text: GET
    /studies?search=) or biome_lineage (a GOLD-style lineage such as
    'root:Host-associated:Human:Digestive system', sub-lineages included:
    GET /biomes/{lineage}/studies); a blank value counts as absent. The
    listing is paged to the end (250 a page) and checked against the API's
    count. Returns {spec, count, pages_fetched, records: [{accession,
    secondary_accession, bioproject, study_name, biome_lineages,
    samples_count, centre_name, data_origination, is_private, last_update}]
    sorted by accession}."""
    query = query if isinstance(query, str) and query.strip() else None
    biome_lineage = biome_lineage if isinstance(biome_lineage, str) and biome_lineage.strip() else None
    if (query is None) == (biome_lineage is None):
        raise ValueError("provide exactly one of 'query' or 'biome_lineage'")
    if query is not None:
        spec, route = {"type": "search", "query": query}, "studies"
        first = MGNIFY.send("GET", "/metagenomics/api/v1/studies", headers=MGNIFY_JSON,
                            query={"search": query, "page_size": MGNIFY_PAGE_SIZE})
    else:
        spec, route = {"type": "biome", "lineage": biome_lineage}, "biomes/{lineage}/studies"
        first = MGNIFY.send("GET", "/metagenomics/api/v1/biomes/{lineage}/studies",
                            headers=MGNIFY_JSON, path={"lineage": biome_lineage},
                            query={"page_size": MGNIFY_PAGE_SIZE})
    res = _mg_get_all(first, route)
    records = sorted((_mg_study(o) for o in res["records"]), key=lambda r: r["accession"] or "")
    return {"spec": spec, "count": res["count"], "pages_fetched": res["pages_fetched"],
            "records": records}


def mgnify_get_study_analyses(accession):
    """Every analysis of one MGYS study from GET /studies/{MGYS}/analyses,
    paged to the end: {study_accession, analyses_count (the API's count),
    analyses: [{analysis_accession, study_accession, pipeline_version,
    experiment_type, analysis_status, run_accession, assembly_accession,
    sample_accession, instrument_platform}] sorted by MGYA accession}."""
    _reject_blank(accession=accession)
    first = MGNIFY.send("GET", "/metagenomics/api/v1/studies/{accession}/analyses",
                        headers=MGNIFY_JSON, path={"accession": accession},
                        query={"page_size": MGNIFY_PAGE_SIZE})
    res = _mg_get_all(first, "studies/{accession}/analyses")
    analyses = sorted((_mg_analysis(o, accession) for o in res["records"]),
                      key=lambda r: r["analysis_accession"] or "")
    return {"study_accession": accession, "analyses_count": res["count"], "analyses": analyses}


def mgnify_get_studies(accessions, include_analyses=False):
    """Study records for MGYS accessions, one GET /studies/{MGYS} each (sorted,
    de-duplicated); unknown accessions, and any that cannot go in a URL path,
    are listed under missing. When none can be sent, raises ValueError for one
    of them. Returns {studies: [the mgnify_search_studies record shape], missing};
    with include_analyses each study also carries analyses_total,
    analyses_by_pipeline_version and analyses_by_experiment_type, and the
    result gains analyses: {MGYS: [analysis records]} (one paged sweep per
    study)."""
    accessions = _as_list(accessions)
    _reject_blank(accessions=accessions)
    studies, analyses, missing, refused = [], {}, [], []
    for acc in sorted(set(accessions)):
        try:
            resp = MGNIFY.send("GET", "/metagenomics/api/v1/studies/{accession}", headers=MGNIFY_JSON,
                               path={"accession": acc}, ok=(200, 404))
        except ValueError as refusal:  # client.py refuses an ID that cannot go in a URL path, before sending
            missing.append(acc)
            refused.append(refusal)
            continue
        doc = None if resp.status == 404 else resp.json(empty_ok=True)
        if doc is None:
            missing.append(acc)
            continue
        rec = _mg_study(doc.get("data") or {})
        if include_analyses:
            ana = mgnify_get_study_analyses(acc)
            rec["analyses_total"] = ana["analyses_count"]
            rec["analyses_by_pipeline_version"] = _mg_counts(ana["analyses"], "pipeline_version")
            rec["analyses_by_experiment_type"] = _mg_counts(ana["analyses"], "experiment_type")
            analyses[acc] = ana["analyses"]
        studies.append(rec)
    if refused and len(refused) == len(studies) + len(missing):
        raise refused[0]
    out = {"studies": studies, "missing": sorted(missing)}
    if include_analyses:
        out["analyses"] = analyses
    return out

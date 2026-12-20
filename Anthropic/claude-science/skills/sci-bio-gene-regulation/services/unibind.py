"""HTTP bindings for the unibind skill: UniBind's ChIP-seq dataset catalogue,
and UniBind binding sites in a genomic region read from UniBind's public track
hub through the UCSC Genome Browser API. Standard library only. Every request
goes through UNIBIND or UCSC, each made from the skill's own copy of client.py,
which kernel.py loads by its path before this file: it paces, retries and sends
only to the sites that client.json and the egress folder beside it declare.
kernel.py imports the three public operations (unibind_search_tfbs,
unibind_get_dataset, unibind_tfbs_in_region); every other name here is
internal."""

import time

from unibind_skill_client import Client

# Each site's host, pace, timeout and tries are data: client.json, beside client.py.
UNIBIND = Client("UniBind")
UCSC = Client("UCSC Genome Browser (UniBind's track hub)")
# Every request: ask for JSON; take a 206 as an answer (UCSC sends one, with a whole body, when
# maxItemsOutput cut a listing short); hand a 404 back for _unibind_answer to raise.
UNIBIND_SEND = {"headers": {"Accept": "application/json"}, "ok": (200, 206, 404)}


# ------------------------------------------------------------------- helpers

def _reject_blank(**named):
    """The connector's dispatch guard: a provided but blank string or a blank
    list entry never reaches an upstream, where it would widen the query to
    an unfiltered walk."""
    bad = []
    for name, value in named.items():
        if isinstance(value, str) and not value.strip():
            bad.append(name)
        elif isinstance(value, (list, tuple)):
            bad.extend(f"{name}[{i}]" for i, v in enumerate(value)
                       if isinstance(v, str) and not v.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


def _max_rows(name, value):
    if isinstance(value, bool) or not isinstance(value, int) or value < 0:
        raise ValueError(f"{name} must be an integer >= 0, got {value!r}")
    return value


# ------------------------------------------------------------------- UniBind

UNIBIND_PAGE_SIZE = 500
UNIBIND_WALK_DEADLINE_S = 40.0
REGION_FETCH_CAP = 20000
MAX_REGION_SPAN = 1000000
HUB_GENOMES = {
    "Robust": ("hg38", "mm10", "ce11", "dm6", "danRer11", "sacCer3", "rn6", "araTha1"),
    "Permissive": ("hg38", "mm10", "ce11", "dm6", "danRer11", "sacCer3", "rn6",
                   "araTha1", "spo2"),
}


def _unibind_answer(site, response):
    """One answer's parsed JSON, which must be site's own: an answer that a
    next link or a redirect fetched from the skill's other site is refused, so
    that it is not read as a record. LookupError for the 404 that UNIBIND_SEND
    lets through."""
    if not response.url.startswith("https://" + site.host + "/"):
        raise RuntimeError(f"{site.title} sent the request on to another site ({response.shown}): "
                           "its answer is not read")
    if response.status == 404:
        raise LookupError(f"UniBind has no such resource: 404 Not Found: {response.shown}")
    return response.json()


def _parse_tf_id(tf_id):
    """Split '<identifier>.<cell_line>.<tf>' (the cell line may hold dots)."""
    parts = tf_id.split(".")
    if len(parts) < 3:
        return {"identifier": None, "cell_line": None}
    return {"identifier": parts[0], "cell_line": ".".join(parts[1:-1])}


def unibind_search_tfbs(tf_name=None, cell_line=None, species=None, collection=None,
                        jaspar_id=None, search=None, max_rows=200):
    """Search UniBind's ChIP-seq dataset catalogue: GET /api/v1/datasets/
    (page_size 500), following next pages until max_rows rows are held or
    40 s have passed. Filters, all exact except search: tf_name ('CTCF'),
    cell_line (UniBind's verbose title), species ('Homo sapiens'),
    collection ('Robust' or 'Permissive'), jaspar_id ('MA0139.1'), search
    (free text). Returns {total (the API's count), returned, truncated,
    datasets: [{tf_id, tf_name, total_peaks (ChIP-seq peaks, not binding
    sites), identifier, cell_line}]}."""
    _reject_blank(tf_name=tf_name, cell_line=cell_line, species=species,
                  collection=collection, jaspar_id=jaspar_id, search=search)
    max_rows = _max_rows("max_rows", max_rows)
    params = {k: v for k, v in {"tf_name": tf_name, "cell_line": cell_line,
                                "species": species, "collection": collection,
                                "jaspar_id": jaspar_id, "search": search}.items()
              if v is not None}
    params["page_size"] = UNIBIND_PAGE_SIZE
    deadline = time.monotonic() + UNIBIND_WALK_DEADLINE_S
    response = UNIBIND.send("GET", "/api/v1/datasets/", query=params, **UNIBIND_SEND)
    payload = _unibind_answer(UNIBIND, response)
    total = payload["count"]
    raw = list(payload["results"])
    next_url = payload.get("next")
    while next_url and len(raw) < max_rows:
        if time.monotonic() > deadline:
            raise RuntimeError("dataset walk exceeded the per-call time budget; "
                               "narrow the filters or lower max_rows")
        # The next page's address is the site's own: follow() joins it to the address that
        # answered and checks it as it checks a redirect's target.
        response = UNIBIND.follow(next_url, base=response.url, **UNIBIND_SEND)
        payload = _unibind_answer(UNIBIND, response)
        raw.extend(payload["results"])
        next_url = payload.get("next")
    if next_url is None and len(raw) != total:
        raise RuntimeError(f"pagination walk of /datasets/ returned {len(raw)} rows "
                           f"but API count={total!r}")
    rows = []
    for r in raw[:max_rows]:
        tf_id = (r.get("url") or "").rstrip("/").rsplit("/", 1)[-1]
        row = {"tf_id": tf_id, "tf_name": r.get("tf_name"),
               "total_peaks": r.get("total_peaks")}
        row.update(_parse_tf_id(tf_id))
        rows.append(row)
    return {"total": total, "returned": len(rows), "truncated": len(rows) < total,
            "datasets": rows}


def unibind_get_dataset(tf_id):
    """One dataset's detail by tf_id ('ENCSR000AUE.A549_lung_carcinoma.CTCF'):
    GET /api/v1/datasets/{tf_id}/, flattened to {tf_id, tf_name,
    identifiers, cell_lines, biological_conditions, jaspar_ids,
    prediction_models, total_peaks, n_models, models: [{prediction_model,
    jaspar_id, jaspar_version, total_tfbs, score_threshold,
    distance_threshold, adj_centrimo_pvalue, bed_url, fasta_url}]}.
    An unknown tf_id raises LookupError."""
    _reject_blank(tf_id=tf_id)
    d = _unibind_answer(UNIBIND, UNIBIND.send("GET", "/api/v1/datasets/{tf_id}/", path={"tf_id": tf_id},
                                              **UNIBIND_SEND))
    models = []
    for group in d.get("tfbs") or []:
        for model_name, entries in group.items():
            for e in entries:
                models.append({"prediction_model": model_name,
                               "jaspar_id": e.get("jaspar_id"),
                               "jaspar_version": e.get("jaspar_version"),
                               "total_tfbs": e.get("total_tfbs"),
                               "score_threshold": e.get("score_threshold"),
                               "distance_threshold": e.get("distance_threshold"),
                               "adj_centrimo_pvalue": e.get("adj_centrimo_pvalue"),
                               "bed_url": e.get("bed_url"),
                               "fasta_url": e.get("fasta_url")})
    return {"tf_id": d.get("tf_id"), "tf_name": d.get("tf_name"),
            "identifiers": d.get("identifier"), "cell_lines": d.get("cell_line"),
            "biological_conditions": d.get("biological_condition"),
            "jaspar_ids": d.get("jaspar_id"),
            "prediction_models": d.get("prediction_models"),
            "total_peaks": d.get("total_peaks"), "n_models": len(models),
            "models": models}


def _parse_site_name(name):
    """Split '<dataset>_<cell-line>_<TF>_<MAxxxx.v>' track item names."""
    parts = name.split("_")
    if len(parts) < 4:
        return {"dataset": None, "cell_line": None, "tf_name": None, "jaspar_matrix": None}
    return {"dataset": parts[0], "cell_line": "_".join(parts[1:-2]),
            "tf_name": parts[-2], "jaspar_matrix": parts[-1]}


def unibind_tfbs_in_region(genome, chrom, start, end, tf_name=None, collection="Robust",
                           max_sites=2000):
    """UniBind binding sites overlapping a region, read from UniBind's public
    track hub through the UCSC Genome Browser API: GET /getData/track there
    with hubUrl, genome, track=UniBind, chrom, start, end and
    maxItemsOutput=20000. genome must be in the hub (Robust: hg38,
    mm10, ce11, dm6, danRer11, sacCer3, rn6, araTha1; Permissive adds
    spo2); chrom is chr-prefixed; coordinates are 0-based half-open and
    the span at most 1,000,000 bp. tf_name filters the scanned sites,
    case-insensitively. Returns {genome, chrom, start, end, collection,
    tf_name_filter, items_scanned, region_scan_complete (False when the
    20,000-item cap cut the scan), n_matching, returned, truncated, sites:
    [{chrom, start, end, strand, dataset, cell_line, tf_name,
    jaspar_matrix}] capped at max_sites}."""
    _reject_blank(genome=genome, chrom=chrom, tf_name=tf_name, collection=collection)
    if collection not in HUB_GENOMES:
        raise ValueError(f"collection must be one of {sorted(HUB_GENOMES)}, "
                         f"got {collection!r}")
    if genome not in HUB_GENOMES[collection]:
        raise ValueError(f"genome {genome!r} is not in the UniBind {collection} hub; "
                         f"valid genomes: {', '.join(HUB_GENOMES[collection])}")
    if end <= start:
        raise ValueError("end must be > start")
    if end - start > MAX_REGION_SPAN:
        raise ValueError(f"region span {end - start} exceeds the {MAX_REGION_SPAN} bp "
                         "limit; query smaller windows")
    max_sites = _max_rows("max_sites", max_sites)
    # The hub's address is UniBind's own, written by its client so that no host stands here.
    hub = UNIBIND.address("/static/data/latest/UniBind_hubs_{collection}/UCSC/hub.txt",
                          path={"collection": collection})
    payload = _unibind_answer(UCSC, UCSC.send("GET", "/getData/track", query={
        "hubUrl": hub, "genome": genome, "track": "UniBind", "chrom": chrom,
        "start": start, "end": end, "maxItemsOutput": REGION_FETCH_CAP}, **UNIBIND_SEND))
    if not isinstance(payload, dict) or "UniBind" not in payload:
        raise RuntimeError(f"hubApi response missing track data: {str(payload)[:300]!r}")
    items = payload["UniBind"]
    if isinstance(items, dict):  # keyed by chrom for some queries
        items = [row for chrom_rows in items.values() for row in chrom_rows]
    scan_complete = not payload.get("maxItemsLimit", False)
    want = tf_name.casefold() if tf_name else None
    sites = []
    for it in items or []:
        meta = _parse_site_name(it.get("name", ""))
        if want and (meta["tf_name"] or "").casefold() != want:
            continue
        site = {"chrom": it.get("chrom"), "start": it.get("chromStart"),
                "end": it.get("chromEnd"), "strand": it.get("strand")}
        site.update(meta)
        sites.append(site)
    returned = sites[:max_sites]
    return {"genome": genome, "chrom": chrom, "start": start, "end": end,
            "collection": collection, "tf_name_filter": tf_name,
            "items_scanned": len(items or []), "region_scan_complete": scan_complete,
            "n_matching": len(sites), "returned": len(returned),
            "truncated": len(returned) < len(sites) or not scan_complete,
            "sites": returned}

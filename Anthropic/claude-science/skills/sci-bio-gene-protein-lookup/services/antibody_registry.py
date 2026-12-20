"""HTTP bindings for this skill: Antibody Registry records by search text, RRID
or catalogue number, and the registry's totals, over its API (GET, read
anonymously). Standard library only. Every request goes through ABREG, made
from the skill's own copy of client.py, which kernel.py loads by its path
before this file: it paces, retries and sends only to the site that client.json
and the egress folder beside it declare. kernel.py imports the four public
operations (find_antibodies_by_catalog, get_antibody,
get_antibody_registry_stats, search_antibodies); every other name here is
internal."""

import json
import re

from antibody_registry_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
ABREG = Client("Antibody Registry")
# What every request hands ABREG.send: a 401 (a page past row 500) comes back for abreg_answer to read.
# No Accept header is sent.
ABREG_SEND = {"ok": (200, 401)}
ABREG_ANON_ROW_LIMIT = 500  # deepest search row served without authentication; HTTP 401 beyond it
ABREG_ANON_NOTE = " (anonymous access reaches only the first 500 rows of a search)"
ABREG_VOLATILE_FIELDS = ("curateTime", "lastEditTime", "ix", "showLink", "feedback",
                         "numOfCitation")
ABREG_RRID_PATTERN = r"^(?:RRID:)?AB_(\d+)$"


def rr_reject_blank(**named):
    """A provided but blank string, or a blank entry in a list, never reaches
    an upstream: raise ValueError naming every such argument."""
    bad = []
    for name, value in named.items():
        if isinstance(value, str) and not value.strip():
            bad.append(name)
        elif isinstance(value, (list, tuple)):
            bad.extend(f"{name}[{i}]" for i, v in enumerate(value)
                       if isinstance(v, str) and not v.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


# --------------------------------------------------------- Antibody Registry

def abreg_parse_id(value):
    """3643095, "3643095", "AB_3643095" or "RRID:AB_3643095" (any case) -> 3643095.
    Raises ValueError "not a valid antibody id / RRID: ..." otherwise."""
    if isinstance(value, int) and not isinstance(value, bool):
        return value
    s = str(value).strip()
    m = re.match(ABREG_RRID_PATTERN, s, re.IGNORECASE)
    if m:
        return int(m.group(1))
    if s.isdigit():
        return int(s)
    raise ValueError(f"not a valid antibody id / RRID: {value!r}")


def abreg_norm(record):
    """A registry record with the volatile curation fields dropped and its
    keys sorted, so the same antibody reads the same between calls."""
    if not isinstance(record, dict):
        return record
    return {k: v for k, v in sorted(record.items()) if k not in ABREG_VOLATILE_FIELDS}


def abreg_answer(response):
    """One answer's parsed JSON. The 401 that ABREG_SEND lets through (a page
    past row 500) raises with the note on anonymous access; a 200 that is not
    JSON raises with what such a page means."""
    text = response.text()
    if response.status == 401:
        raise RuntimeError(f"GET {response.shown} -> HTTP 401: {text[:200]!r}{ABREG_ANON_NOTE}")
    try:
        return json.loads(text)
    except ValueError as exc:
        raise RuntimeError(f"non-JSON response from {response.shown} (an HTML or empty page, "
                           "which a service sends when it is down or blocking the request; do "
                           f"not retry in a loop): {text[:120]!r}") from exc


def abreg_search_walk(query, page_size, max_records):
    """Walk /fts-antibodies pages 1, 2, ... of page_size rows until a page is
    empty, retrieved reaches min(totalElements, max_records), or the next
    page would pass ABREG_ANON_ROW_LIMIT. anonymous_limit_hit is set
    whenever rows remain upstream and the next page lies past that limit,
    whichever condition stopped the walk, so it names the cap as the binding
    constraint even when max_records was reached on the same page. The last
    page fetched is kept whole, so retrieved can exceed max_records by less
    than a page."""
    items, page, total, limit_hit = [], 1, None, False
    while True:
        if page * page_size > ABREG_ANON_ROW_LIMIT:
            limit_hit = True
            break
        data = abreg_answer(ABREG.send("GET", "/api/fts-antibodies",
                                       query={"q": query, "page": page, "size": page_size},
                                       **ABREG_SEND))
        total = data.get("totalElements")
        batch = data.get("items") or []
        if not batch:
            break
        items.extend(abreg_norm(r) for r in batch)
        if len(items) >= min(total or 0, max_records):
            if (total is not None and len(items) < total
                    and (page + 1) * page_size > ABREG_ANON_ROW_LIMIT):
                limit_hit = True
            break
        page += 1
    truncated = total is not None and len(items) < total
    return {"query": query, "total_elements": total, "retrieved": len(items),
            "unique_ab_ids": len({r.get("abId") for r in items if isinstance(r, dict)}),
            "complete": not truncated, "truncated_at_max_records": truncated and not limit_hit,
            "anonymous_limit_hit": limit_hit, "items": items}


def search_antibodies(query, page=None, page_size=100, max_records=500):
    """Full-text search of the Antibody Registry: token-based matching of
    antibody name, target, clone and catalog text ("TP53" and "p53" are
    different queries). page=None walks pages of page_size until max_records
    or the anonymous depth cap (row 500) and returns {query, total_elements
    (index rows, which repeat for some antibodies), retrieved, unique_ab_ids,
    complete, truncated_at_max_records, anonymous_limit_hit (rows remain but
    lie past row 500, so only a narrower query reaches them), items}; page=n
    fetches that 1-based page and returns {query, page, total_elements,
    retrieved, complete, items}, refusing page*page_size > 500 before any
    request. Items are the registry's row objects (abId, abName, abTarget,
    catalogNum, vendorName, cloneId, sourceOrganism, targetSpecies, ...)
    minus volatile curation fields, keys sorted."""
    rr_reject_blank(query=query)
    for name, value in (("page", page), ("page_size", page_size), ("max_records", max_records)):
        if value is not None and (isinstance(value, bool) or not hasattr(value, "__index__")
                                  or value < 1):
            raise ValueError(f"{name} must be a positive integer")
    query = query.strip()
    if page is not None:
        if page * page_size > ABREG_ANON_ROW_LIMIT:
            raise ValueError(f"page*size={page * page_size} exceeds the anonymous row limit "
                             f"({ABREG_ANON_ROW_LIMIT}); upstream returns HTTP 401 beyond it")
        data = abreg_answer(ABREG.send("GET", "/api/fts-antibodies",
                                       query={"q": query, "page": page, "size": page_size},
                                       **ABREG_SEND))
        items = [abreg_norm(r) for r in data.get("items") or []]
        return {"query": query, "page": page, "total_elements": data.get("totalElements"),
                "retrieved": len(items), "complete": len(items) == data.get("totalElements"),
                "items": items}
    return abreg_search_walk(query, page_size, max_records)


def get_antibody(antibody_id):
    """Every curated record for one accession, given 3643095, "AB_3643095"
    or "RRID:AB_3643095". Returns {ab_id, rrid ("AB_<id>"), record_count,
    records}; several records for one accession are normal (for example one
    per vendor listing), and an unknown id gives record_count 0, not an
    error."""
    rr_reject_blank(antibody_id=antibody_id)
    num = abreg_parse_id(antibody_id)
    data = abreg_answer(ABREG.send("GET", "/api/antibodies/{ab_id}", path={"ab_id": num},
                                   **ABREG_SEND))
    records = data if isinstance(data, list) else [data]
    return {"ab_id": num, "rrid": f"AB_{num}", "record_count": len(records),
            "records": [abreg_norm(r) for r in records]}


def find_antibodies_by_catalog(catalog_number, vendor=None, page_size=100):
    """Antibodies whose catalog number equals catalog_number exactly,
    ignoring case: a full-text search for the number, walked to the
    anonymous cap, then a client-side match on catalogNum or the catAlt
    alternatives (split on , and ;), and on vendorName when vendor is
    given. The match is done here because the registry's own column-filter
    route (POST /api/search/antibodies) answered HTTP 500 for every key when
    this helper was built; keep the search-and-match design. Returns
    {catalog_num, vendor, match_count, search_total_elements, matches,
    other_vendors: [the vendorName of each row that has the number but not the
    vendor]}."""
    rr_reject_blank(catalog_number=catalog_number, vendor=vendor)
    if isinstance(page_size, bool) or not hasattr(page_size, "__index__") or page_size < 1:
        raise ValueError("page_size must be a positive integer")
    want = catalog_number.strip().casefold()
    res = abreg_search_walk(catalog_number.strip(), page_size, 5000)
    matches, other_vendors = [], set()
    for r in res["items"]:
        if not isinstance(r, dict):
            continue
        cat = str(r.get("catalogNum") or "").strip().casefold()
        alts = {a.strip().casefold() for a in re.split(r"[,;]", str(r.get("catAlt") or ""))
                if a.strip()}
        if want != cat and want not in alts:
            continue
        if vendor is not None and str(r.get("vendorName") or "").strip().casefold() != \
                vendor.strip().casefold():
            other_vendors.add(str(r.get("vendorName") or "").strip())
            continue
        matches.append(r)
    return {"catalog_num": catalog_number, "vendor": vendor, "match_count": len(matches),
            "search_total_elements": res["total_elements"], "matches": matches,
            "other_vendors": sorted(other_vendors - {""})}


def get_antibody_registry_stats():
    """The registry's own datainfo object, passed through: its total antibody
    count and last-update date, under the registry's key names."""
    return abreg_answer(ABREG.send("GET", "/api/datainfo", **ABREG_SEND))

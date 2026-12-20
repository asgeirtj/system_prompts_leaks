"""HTTP bindings for this skill: JASPAR transcription-factor binding
profiles. Standard library only. Every request goes through JASPAR, made from
the skill's own copy of client.py, which kernel.py loads by its path before
this file: it paces, retries and sends only to the site that client.json and
the egress folder beside it declare. kernel.py imports the seven public
operations (jaspar_get_matrix, jaspar_matrix_versions, jaspar_list_matrices,
jaspar_list_species, jaspar_list_taxa, jaspar_list_collections,
jaspar_list_releases); every other name here is internal."""

from jaspar_skill_client import Client, Repeated

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
JASPAR = Client("JASPAR")
# What every request hands JASPAR: JSON is asked for (the site's declared requests require
# that header), and a 404 comes back as an answer for _jaspar_json to read.
JASPAR_SEND = {"headers": {"Accept": "application/json"}, "ok": (200, 404)}


def _reject_blank(**named):
    """The blank-input guard: a provided but blank string or a blank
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


# -------------------------------------------------------------------- JASPAR

JASPAR_PAGE_SIZE = 1000


def _jaspar_json(resp):
    """One JASPAR answer as JSON; HTTP 404 raises LookupError."""
    if resp.status == 404:
        raise LookupError(f"JASPAR has no such resource: 404 Not Found: {resp.shown}")
    return resp.json()


def _jaspar_walk(resp, path):
    """Full page walk of a JASPAR list route (page_size 1000, the server's
    cap) from its first page's answer, following each next URL; the rows
    collected must equal the API's count, and the walk stops early if its
    pages outrun that count. Returns {count, results}. path names the route in
    the messages: the caller's own words for it, never a piece of an address
    that answered. The count is the site's own value, so a message shows its
    first 60 characters, quoted when it is not a number."""
    payload = _jaspar_json(resp)
    count = payload["count"]
    results = list(payload["results"])
    next_url, pages, per_page = payload.get("next"), 1, max(len(results), 1)
    most_pages = count // per_page + 2 if isinstance(count, int) else 2
    while next_url:
        pages += 1
        if pages > most_pages:
            raise RuntimeError(f"pagination walk of {path} is still going at page {pages} for "
                               f"{repr(count)[:60]} declared rows at {per_page} a page; stopping")
        # The next page's address is the site's own: follow() joins it to the address that
        # answered and checks it as it checks a redirect's target.
        resp = JASPAR.follow(next_url, base=resp.url, **JASPAR_SEND)
        payload = _jaspar_json(resp)
        results.extend(payload["results"])
        next_url = payload.get("next")
    if len(results) != count:
        raise RuntimeError(f"pagination walk of {path} returned {len(results)} rows "
                           f"but API count={repr(count)[:60]}")
    return {"count": count, "results": results}


def jaspar_get_matrix(matrix_id):
    """The full JASPAR record for one versioned matrix id ('MA0002.2'):
    GET /api/v1/matrix/{matrix_id}/, returned as JASPAR sends it, with the
    position frequency matrix under pfm. A base id ('MA0002') is refused;
    jaspar_matrix_versions lists the versions. Unknown ids raise LookupError."""
    _reject_blank(matrix_id=matrix_id)
    if "." not in matrix_id:
        raise ValueError(f"{matrix_id!r} is a base ID, not a versioned matrix ID; "
                         "use jaspar_matrix_versions to enumerate versions")
    return _jaspar_json(JASPAR.send("GET", "/api/v1/matrix/{matrix_id}/",
                                    path={"matrix_id": matrix_id}, **JASPAR_SEND))


def jaspar_matrix_versions(base_id):
    """Every released version of a base matrix id ('MA0002'; a versioned id
    is reduced to its base): GET /api/v1/matrix/{base_id}/versions/.
    Returns {count, results: [JASPAR's version rows: matrix_id, name and a
    URL each, keyed as JASPAR sends them]}."""
    _reject_blank(base_id=base_id)
    if "." in base_id:
        base_id = base_id.split(".")[0]
    return _jaspar_walk(JASPAR.send("GET", "/api/v1/matrix/{base_id}/versions/",
                                    path={"base_id": base_id},
                                    query={"page_size": JASPAR_PAGE_SIZE}, **JASPAR_SEND),
                        "/matrix/{base_id}/versions/")


def jaspar_list_matrices(collection=None, tax_group=None, tax_id=None, name=None,
                         search=None, version=None, max_rows=1000):
    """Filtered, fully paged listing of JASPAR profiles: GET /api/v1/matrix/.
    collection such as 'CORE' or 'UNVALIDATED'; tax_group such as
    'vertebrates' or 'plants'; tax_id an NCBI taxonomy id (9606), which is
    the species filter; name an exact TF name ('FOXA1'); search free text;
    version='latest' for current versions only. Returns {count (exact),
    returned, truncated, matrices: the first max_rows summary rows as JASPAR
    sends them (matrix_id, name, collection, sequence-logo URL, ...)}."""
    _reject_blank(collection=collection, tax_group=tax_group, name=name,
                  search=search, version=version)
    if isinstance(tax_id, str):
        _reject_blank(tax_id=tax_id)
    max_rows = _max_rows("max_rows", max_rows)
    if isinstance(tax_id, (list, tuple)):  # several taxa: the name repeated, as the site takes them
        tax_id = Repeated(tax_id) if tax_id else None
    first = JASPAR.send("GET", "/api/v1/matrix/",
                        query={"collection": collection, "tax_group": tax_group, "tax_id": tax_id,
                               "name": name, "search": search, "version": version,
                               "page_size": JASPAR_PAGE_SIZE}, **JASPAR_SEND)
    out = _jaspar_walk(first, "/matrix/")
    kept = out["results"][:max_rows]
    return {"count": out["count"], "returned": len(kept),
            "truncated": len(kept) < len(out["results"]), "matrices": kept}


def jaspar_list_species():
    """Every species with JASPAR profiles: GET /api/v1/species/.
    Returns {count, results}: one row per species with its tax_id and its name,
    keyed as JASPAR sends it."""
    return _jaspar_walk(JASPAR.send("GET", "/api/v1/species/",
                                    query={"page_size": JASPAR_PAGE_SIZE}, **JASPAR_SEND),
                        "/species/")


def jaspar_list_taxa():
    """Every JASPAR taxonomic group (the tax_group filter values):
    GET /api/v1/taxon/. Returns {count, results}."""
    return _jaspar_walk(JASPAR.send("GET", "/api/v1/taxon/",
                                    query={"page_size": JASPAR_PAGE_SIZE}, **JASPAR_SEND),
                        "/taxon/")


def jaspar_list_collections():
    """Every JASPAR collection (the collection filter values, CORE among
    them): GET /api/v1/collections/. Returns {count, results}."""
    return _jaspar_walk(JASPAR.send("GET", "/api/v1/collections/",
                                    query={"page_size": JASPAR_PAGE_SIZE}, **JASPAR_SEND),
                        "/collections/")


def jaspar_list_releases():
    """Every JASPAR database release: GET /api/v1/releases/.
    Returns {count, results}."""
    return _jaspar_walk(JASPAR.send("GET", "/api/v1/releases/",
                                    query={"page_size": JASPAR_PAGE_SIZE}, **JASPAR_SEND),
                        "/releases/")

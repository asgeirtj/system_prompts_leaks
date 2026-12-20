"""HTTP bindings for this skill: ontologies and terms at the EBI Ontology
Lookup Service (OLS4). Standard library only. Every request goes through OLS, the Client
below, made from the skill's own copy of client.py (kernel.py loads that file by
its path before this one); the client paces, retries and sends only to the site
that client.json and the egress folder beside it declare. kernel.py imports the three public
operations (list_ontologies, search_ontology_terms, get_ontology_term); every
other name here is internal."""

from ols_skill_client import Client, Joined

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
OLS = Client("Ontology Lookup Service")
# What the look-ups that may meet a 404 hand OLS.send: JSON is asked for; the 404 comes back for
# _ols_json to read as None. (The catalogue and the search go by get_json, which asks for JSON too.)
OLS_SEND = {"headers": {"Accept": "application/json"}, "ok": (200, 404)}


# ------------------------------------------------------------------- helpers

def _reject_blank(**named):
    """The blank-input guard: a provided but
    blank string, or a blank entry in a list, never reaches an upstream."""
    bad = []
    for name, value in named.items():
        if isinstance(value, str) and not value.strip():
            bad.append(name)
        elif isinstance(value, (list, tuple)):
            bad.extend(f"{name}[{i}]" for i, v in enumerate(value)
                       if isinstance(v, str) and not v.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


def _ols_json(response):
    """One answer's parsed JSON; None for the 404 that OLS_SEND lets through."""
    return None if response.status == 404 else response.json()


# ----------------------------------------------------------------------- OLS

OLS_PAGE_SIZE = 500
OLS_DESCRIPTION_MAX = 300
RELATIONS = ("parents", "children", "ancestors", "descendants", "hierarchicalParents",
             "hierarchicalChildren", "hierarchicalAncestors", "hierarchicalDescendants")
# OLS4's own API document gives every relation but this one a route that takes the term as a query value.
RELATIONS_BY_PATH_ONLY = ("hierarchicalParents",)


def _ontology_record(raw):
    cfg = raw.get("config") or {}
    desc = cfg.get("description")
    if isinstance(desc, str) and len(desc) > OLS_DESCRIPTION_MAX:
        desc = desc[:OLS_DESCRIPTION_MAX] + "..."
    version = raw.get("version")
    languages = raw.get("languages")
    return {"ontology_id": raw.get("ontologyId"), "title": cfg.get("title"),
            "version": cfg.get("version") if version is None else version,
            "version_iri": cfg.get("versionIri"), "loaded": raw.get("loaded"),
            "updated": raw.get("updated"), "status": raw.get("status"),
            "num_terms": raw.get("numberOfTerms"),
            "num_properties": raw.get("numberOfProperties"),
            "num_individuals": raw.get("numberOfIndividuals"),
            "homepage": cfg.get("homepage"), "preferred_prefix": cfg.get("preferredPrefix"),
            "namespace": cfg.get("namespace"), "file_location": cfg.get("fileLocation"),
            "languages": sorted(languages) if isinstance(languages, list) else languages,
            "description": desc}


def list_ontologies(ontology_ids=None):
    """Ontology metadata from OLS4. With ontology_ids (["efo", "cl", "go"]):
    GET /ols4/api/ontologies/{id} per id; returns {records, not_found: [ids
    OLS4 answered 404 for, or that cannot go in a URL path]}; when none can be
    sent, raises ValueError for one of them. Without: the whole catalogue, paged 500 at a
    time; returns {records (sorted by ontology_id), total_elements,
    complete (True when the count matches page.totalElements with no
    duplicate ids)}. A record is {ontology_id, title, version, version_iri,
    loaded, updated, status, num_terms, num_properties, num_individuals,
    homepage, preferred_prefix, namespace, file_location, languages,
    description (cut at 300 characters)}; num_terms counts imported classes too."""
    if isinstance(ontology_ids, str):
        ontology_ids = [ontology_ids]
    if ontology_ids:
        _reject_blank(ontology_ids=ontology_ids)
        records, not_found, refused = [], [], []
        for oid in ontology_ids:
            try:
                raw = _ols_json(OLS.send("GET", "/ols4/api/ontologies/{ontology}", path={"ontology": oid}, **OLS_SEND))
            except ValueError as refusal:  # client.py refuses an ID that cannot go in a URL path, before sending
                raw = None
                refused.append(refusal)
            if raw is None:
                not_found.append(oid)
            else:
                records.append(_ontology_record(raw))
        if refused and len(refused) == len(records) + len(not_found):
            raise refused[0]
        return {"records": records, "not_found": not_found}
    records, page, total = [], 0, None
    while True:
        data = OLS.get_json("/ols4/api/ontologies", query={"size": OLS_PAGE_SIZE, "page": page})
        total = (data.get("page") or {}).get("totalElements")
        pages = (data.get("page") or {}).get("totalPages")
        records.extend(_ontology_record(r)
                       for r in (data.get("_embedded") or {}).get("ontologies", []))
        page += 1
        if pages is None or page >= pages:
            break
    records.sort(key=lambda r: r["ontology_id"] or "")
    ids = [r["ontology_id"] for r in records]
    complete = total is not None and len(records) == total and len(ids) == len(set(ids))
    return {"records": records, "total_elements": total, "complete": complete}


def search_ontology_terms(query, ontologies=None, exact=False, include_obsolete=False,
                          max_results=25):
    """Search OLS4 terms by label or synonym: GET /ols4/api/search. ontologies
    restricts the search to ontology ids such as ["efo"] (diseases, traits),
    ["cl"] (cell types), ["chebi"] (chemicals), ["go"], ["mondo"], ["uberon"],
    ["hp"]; None searches all of OLS4. exact requires a whole-string label or
    synonym match. Returns {query, ontologies, total_found (OLS4's numFound),
    n_returned, truncated, terms: [{curie, iri, label, short_form, ontology,
    description, type, is_defining_ontology}]} ranked by OLS4 relevance."""
    if not isinstance(query, str) or not query.strip():
        raise ValueError("query must be non-empty")
    if isinstance(ontologies, str):
        ontologies = [ontologies]
    params = {"q": query, "rows": int(max_results), "start": 0}
    if ontologies:
        _reject_blank(ontologies=ontologies)
        params["ontology"] = Joined([o.lower() for o in ontologies])
    if exact:
        params["exact"] = "true"
    if include_obsolete:
        params["obsoletes"] = "true"
    data = OLS.get_json("/ols4/api/search", query=params)
    resp = data.get("response") or {}
    terms = [{"curie": d.get("obo_id") or d.get("short_form"), "iri": d.get("iri"),
              "label": d.get("label"), "short_form": d.get("short_form"),
              "ontology": d.get("ontology_name"), "description": d.get("description"),
              "type": d.get("type"), "is_defining_ontology": d.get("is_defining_ontology")}
             for d in resp.get("docs") or []]
    total = int(resp.get("numFound", len(terms)))
    return {"query": query, "ontologies": ontologies, "total_found": total,
            "n_returned": len(terms), "truncated": total > len(terms), "terms": terms}


def _term_record(t, parents=None):
    if parents is not None:
        parents = sorted(parents, key=lambda p: (p.get("curie") or "", p.get("iri") or ""))
    return {"curie": t.get("obo_id") or t.get("short_form"), "iri": t["iri"],
            "label": t.get("label"), "ontology": t.get("ontology_name"),
            "short_form": t.get("short_form"),
            "synonyms": sorted(set(t.get("synonyms") or [])),
            "description": list(t.get("description") or []),
            "is_obsolete": bool(t.get("is_obsolete", False)),
            "has_children": bool(t.get("has_children", False)), "parents": parents}


def _fetch_term(ontology, term_id):
    # An IRI is looked up as a query value (terms?iri=), a CURIE as terms?obo_id=: neither goes into the path.
    by = "iri" if term_id.startswith(("http://", "https://")) else "obo_id"
    data = _ols_json(OLS.send("GET", "/ols4/api/ontologies/{ontology}/terms", path={"ontology": ontology},
                              query={by: term_id}, **OLS_SEND))
    terms = ((data or {}).get("_embedded") or {}).get("terms") or []
    if not terms or int(((data or {}).get("page") or {}).get("totalElements", 0)) == 0:
        raise LookupError(f"Term {term_id!r} not found in ontology {ontology!r}")
    terms.sort(key=lambda t: (not bool(t.get("is_defining_ontology", False)), t.get("iri", "")))
    return terms[0]


def _term_pages(ontology, iri, relation):
    """Every page of a term's relation, an OLS4 terms collection, asked with
    the term's IRI as a query value (/ontologies/{ontology}/{relation}?iri=):
    ([raw terms], totalElements). A 404 on the first page reads as an empty
    collection; one on a later page ends the walk with what was read (the
    caller's complete is then False)."""
    raw, page, total = [], 0, None
    while True:
        data = _ols_json(OLS.send("GET", "/ols4/api/ontologies/{ontology}/{relation}",
                                  path={"ontology": ontology, "relation": relation},
                                  query={"iri": iri, "size": OLS_PAGE_SIZE, "page": page}, **OLS_SEND))
        if data is None:
            break
        meta = data.get("page") or {}
        if total is None:
            total = int(meta.get("totalElements", 0))
        batch = (data.get("_embedded") or {}).get("terms") or []
        raw.extend(batch)
        page += 1
        if page >= int(meta.get("totalPages", 0)) or not batch:
            break
    return raw, int(total or 0)


def _term_parents(ontology, iri):
    raw, _ = _term_pages(ontology, iri, "parents")
    return [{"curie": t.get("obo_id") or t.get("short_form"), "iri": t.get("iri"),
             "label": t.get("label")} for t in raw]


def get_ontology_term(ontology, term_id, relation=None, include_parents=True):
    """One OLS4 term, or its related terms. term_id is a CURIE ("GO:0006281")
    looked up by obo_id, or a full IRI looked up by iri, each as a query value.
    relation None returns the term record {curie, iri, label,
    ontology, short_form, synonyms, description (a list of strings),
    is_obsolete, has_children, parents ([{curie, iri, label}], or None when
    include_parents is False)}. relation="hierarchicalParents" raises
    ValueError before any request: OLS4 gives it no route that takes the term
    as a query value. Any other relation in RELATIONS fetches every page
    (500 a page) of that relation and returns {root, relation,
    total_elements (OLS4's count), term_count, complete (term_count equals
    total_elements), terms: [term records without parents]} de-duplicated
    by IRI and sorted by curie. Raises LookupError when the ontology or term
    is unknown."""
    _reject_blank(ontology=ontology, term_id=term_id)
    ontology, term_id = str(ontology), str(term_id)
    if relation is not None and relation not in RELATIONS:
        raise ValueError(f"relation must be None or one of {RELATIONS}, got {relation!r}")
    if relation in RELATIONS_BY_PATH_ONLY:
        raise ValueError(f"relation {relation!r} cannot be asked here: OLS4 offers it only on a route that "
                         "carries the term's IRI in its path, which a chat's network refuses; 'parents' "
                         "(without part_of) and 'hierarchicalAncestors' (not direct only) are the nearest")
    root = _fetch_term(ontology, term_id)
    if relation is None:
        parents = _term_parents(ontology, root["iri"]) if include_parents else None
        return _term_record(root, parents)
    raw, total = _term_pages(ontology, root["iri"], relation)
    seen, records = set(), []
    for t in raw:
        if t.get("iri") in seen:
            continue
        seen.add(t.get("iri"))
        records.append(_term_record(t))
    records.sort(key=lambda r: (r["curie"] or "", r["iri"]))
    return {"root": _term_record(root), "relation": relation, "total_elements": total,
            "term_count": len(records), "complete": len(records) == total, "terms": records}

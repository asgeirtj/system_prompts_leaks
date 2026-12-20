"""HTTP bindings for this skill: IntAct binary interactions. Standard library
only. Every request goes through INTACT, made from the skill's own copy of
client.py, which kernel.py loads by its path before this file: it paces,
retries and sends only to the site that client.json and the egress folder
beside it declare. kernel.py imports the four public operations
(intact_fetch_interactions, intact_get_interactor,
intact_get_interaction_details, intact_build_network); every other name here
is internal. Metadata and identifiers only."""

from intact_skill_client import Client, Repeated

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
INTACT = Client("IntAct")


# ----------------------------------------------------------------- arguments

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
        raise ValueError(f"{', '.join(bad)} must be non-empty")


def _as_list(value):
    if value is None:
        return []
    if isinstance(value, (str, int)):
        return [value]
    return list(value)


def _cap(records, max_returned):
    """Slice an already complete record list for output; never affects retrieval."""
    if max_returned is not None and max_returned >= 0 and len(records) > max_returned:
        return records[:max_returned], True
    return records, False


# -------------------------------------------------------------------- IntAct

INTACT_PAGE_SIZE = 500
INTACT_LAST_PAGE = 999  # the last page number the declared-sites files take


def _next_page(page, what, info, asked):
    """The number of the page after page. Every walk has a ceiling of its own,
    so that a site whose pages do not end cannot keep a helper fetching for
    ever. info is the page's own account of itself: when its totalElements is
    a whole number, the site's own count allows pages 0 to totalElements //
    size + 2 (size is the page's own, or asked, the size asked for, when it
    gives none); and no page is past INTACT_LAST_PAGE. Beyond that it raises
    RuntimeError "<what>: paged past n pages: the site's count and its pages
    disagree"."""
    page += 1
    most = INTACT_LAST_PAGE
    total, size = info.get("totalElements"), info.get("size")
    if type(total) is int:
        most = min(most, total // (size if type(size) is int and size > 0 else asked) + 2)
    if page > most:
        raise RuntimeError(f"{what}: paged past {page} pages: the site's count and its pages "
                           "disagree")
    return page


def _strip_db(identifier):
    """'P04637 (uniprotkb)' -> 'P04637'."""
    return None if identifier is None else identifier.split(" (", 1)[0].strip()


def _db_of(identifier):
    return identifier.split(" (", 1)[1].rstrip(")") if identifier and " (" in identifier else None


def _intact_slim(raw):
    return {
        "interaction_ac": raw.get("ac"),
        "binary_interaction_id": raw.get("binaryInteractionId"),
        "ac_a": raw.get("acA"),
        "ac_b": raw.get("acB"),
        "id_a": _strip_db(raw.get("idA")),
        "id_b": _strip_db(raw.get("idB")),
        "id_a_database": _db_of(raw.get("idA")),
        "id_b_database": _db_of(raw.get("idB")),
        "molecule_a": raw.get("moleculeA"),
        "molecule_b": raw.get("moleculeB"),
        "species_a": raw.get("speciesA"),
        "species_b": raw.get("speciesB"),
        "taxid_a": raw.get("taxIdA"),
        "taxid_b": raw.get("taxIdB"),
        "interaction_type": raw.get("type"),
        "interaction_type_mi": raw.get("typeMIIdentifier"),
        "detection_method": raw.get("detectionMethod"),
        "detection_method_mi": raw.get("detectionMethodMIIdentifier"),
        "experimental_role_a": raw.get("experimentalRoleA"),
        "experimental_role_b": raw.get("experimentalRoleB"),
        "host_organism": raw.get("hostOrganism"),
        "expansion_method": raw.get("expansionMethod"),
        "mi_score": raw.get("intactMiscore"),
        "negative": raw.get("negative"),
        "pubmed_id": raw.get("publicationPubmedIdentifier"),
        "first_author": raw.get("firstAuthor"),
        "source_database": raw.get("sourceDatabase"),
    }


def _intact_sort(records):
    return sorted(records, key=lambda r: (-(r["mi_score"] if r["mi_score"] is not None else -1.0),
                                          r["interaction_ac"] or "", r["binary_interaction_id"] or 0))


def _intact_sweep(query, min_mi_score, max_mi_score, interactor_species):
    """Every page of findInteractionWithFacet for one query, with the three
    integrity checks; returns {query, min_mi_score, total_elements, n_records,
    records (sorted)}."""
    params = {"query": query, "minMIScore": min_mi_score, "maxMIScore": max_mi_score,
              "pageSize": INTACT_PAGE_SIZE}
    species = _as_list(interactor_species)
    if species:
        params["interactorSpeciesFilter"] = Repeated(species)
    records = []
    seen = set()
    total = None
    page = 0
    while True:
        # A search that only reads: its parameters ride in the query string and it has no body.
        payload = INTACT.post_json("/intact/ws/interaction/findInteractionWithFacet",
                                   repeatable=True, query={**params, "page": page})
        data = payload.get("data", {}) if isinstance(payload, dict) else {}
        page_total = data.get("totalElements")
        if page_total is None:
            raise RuntimeError(f"query {query!r}: response page {page} lacked totalElements")
        if isinstance(page_total, bool) or not isinstance(page_total, int):
            raise RuntimeError(f"query {query!r}: totalElements on page {page} is "
                               f"{str(page_total)[:200]!r}, not a count")
        if total is None:
            total = page_total
        elif page_total != total:
            raise RuntimeError(f"query {query!r}: totalElements changed mid-sweep "
                               f"({str(total)[:200]} -> {str(page_total)[:200]} on page {page})")
        content = data.get("content", [])
        for raw in content:
            key = (raw.get("ac"), raw.get("binaryInteractionId"))
            if key in seen:
                shown = tuple(k if type(k) in (int, float) else str(k)[:100] for k in key)
                raise RuntimeError(f"query {query!r}: duplicate record {shown} on page {page}")
            seen.add(key)
            records.append(_intact_slim(raw))
        if data.get("last", True) or not content:
            break
        page = _next_page(page, f"query {query!r}", data, INTACT_PAGE_SIZE)
    if len(records) != total:
        raise RuntimeError(f"query {query!r}: collected {len(records)} records but server "
                           f"reported totalElements={str(total)[:200]}")
    return {"query": query, "min_mi_score": min_mi_score, "total_elements": total,
            "n_records": len(records), "records": _intact_sort(records)}


def intact_fetch_interactions(query, min_mi_score=0.0, max_mi_score=1.0,
                              interactor_species=None, max_records_returned=500):
    """Every IntAct binary interaction matching query (a UniProt accession such
    as 'P04637', a gene symbol, free text or an IntAct Solr query) with
    min_mi_score <= MI score <= max_mi_score, with interactor_species (names or
    taxids, e.g. ["Homo sapiens"] or ["9606"]) sent as IntAct's species filter,
    which may keep a row with only one side of a listed species.
    The sweep is complete: POST /interaction/findInteractionWithFacet with
    query-string parameters, pages of 500, verified against the server's
    totalElements (RuntimeError if the total changes mid-sweep, a record
    repeats, or the final count disagrees). Returns {query, min_mi_score,
    total_elements, n_records (== total_elements), records (at most
    max_records_returned, by descending mi_score: {interaction_ac,
    binary_interaction_id, ac_a, ac_b, id_a, id_b, id_a_database,
    id_b_database, molecule_a, molecule_b, species_a, species_b, taxid_a,
    taxid_b, interaction_type, interaction_type_mi, detection_method,
    detection_method_mi, experimental_role_a, experimental_role_b,
    host_organism, expansion_method, mi_score, negative, pubmed_id,
    first_author, source_database}), n_records_returned, records_truncated}.
    A hub protein (CFTR has about 10,000 interactions) takes minutes at two
    requests a second; 0.45 is a common medium-confidence floor."""
    _reject_blank(query=query, interactor_species=interactor_species)
    result = _intact_sweep(query, min_mi_score, max_mi_score, interactor_species)
    records, truncated = _cap(result["records"], max_records_returned)
    result["records"] = records
    result["n_records_returned"] = len(records)
    result["records_truncated"] = truncated
    return result


def intact_get_interactor(query):
    """IntAct interactor records matching query (UniProt accession, gene symbol
    or interactor AC such as 'EBI-7090529'), every page of GET
    /interactor/findInteractor/{query}?pageSize=100. Returns {query, n_matches,
    interactors [{interactor_ac, preferred_identifier, name, species, taxid,
    interactor_type, interaction_count}] sorted by interactor_ac}; one
    accession can match the canonical protein plus chain or isoform
    interactors, and interaction_count sizes a later sweep."""
    _reject_blank(query=query)
    query = query.strip() if isinstance(query, str) else query
    out = []
    page = 0
    while True:
        payload = INTACT.get_json("/intact/ws/interactor/findInteractor/{query}",
                                  path={"query": query}, query={"page": page, "pageSize": 100})
        content = payload.get("content", []) if isinstance(payload, dict) else []
        for raw in content:
            out.append({
                "interactor_ac": raw.get("interactorAc"),
                "preferred_identifier": _strip_db(raw.get("interactorPreferredIdentifier")),
                "name": raw.get("interactorName"),
                "species": raw.get("interactorSpecies"),
                "taxid": raw.get("interactorTaxId"),
                "interactor_type": raw.get("interactorType"),
                "interaction_count": raw.get("interactionCount"),
            })
        if not isinstance(payload, dict) or payload.get("last", True) or not content:
            break
        page = _next_page(page, f"query {query!r}", payload, 100)
    out.sort(key=lambda m: m["interactor_ac"] or "")
    return {"query": query, "n_matches": len(out), "interactors": out}


def _cv(node):
    if not isinstance(node, dict):
        return None
    return {"name": node.get("shortName"), "mi": node.get("identifier")}


def intact_get_interaction_details(interaction_ac, include_participants=True):
    """Full curated detail for one interaction AC (e.g. 'EBI-15635490', taken
    from intact_fetch_interactions records): GET /graph/interaction/details/{ac}
    and, unless include_participants=False, every page of
    /graph/participants/details/{ac}. Returns {interaction_ac, short_label,
    type {name, mi}, detection_method {name, mi}, host_organism, negative,
    publication {pubmed_id, title, journal, year, authors} | None, xrefs
    [{database, database_mi, identifier, qualifier}], annotations [{topic,
    topic_mi, description}], parameters, confidences, participants
    [{participant_ac, short_label, identifier, identifier_database,
    description, type, species, taxid, biological_role, experimental_role,
    detection_methods}], n_participants}. An AC the service does not know
    (empty reply) gives {interaction_ac, error: "not_found"}."""
    _reject_blank(interaction_ac=interaction_ac)
    raw = INTACT.get_json("/intact/ws/graph/interaction/details/{ac}",
                          path={"ac": interaction_ac}, empty_ok=True)
    if not raw:
        return {"interaction_ac": interaction_ac, "error": "not_found"}
    pub = raw.get("publication") or {}
    xrefs = []
    for x in raw.get("xrefs") or []:
        if isinstance(x, dict):
            q = x.get("qualifier")
            xrefs.append({"database": (x.get("database") or {}).get("shortName"),
                          "database_mi": (x.get("database") or {}).get("identifier"),
                          "identifier": x.get("identifier"),
                          "qualifier": q.get("shortName") if isinstance(q, dict) else q})
    xrefs.sort(key=lambda x: (x["database"] or "", x["identifier"] or ""))
    record = {
        "interaction_ac": raw.get("interactionAc"),
        "short_label": raw.get("shortLabel"),
        "type": _cv(raw.get("type")),
        "detection_method": _cv(raw.get("detectionMethod")),
        "host_organism": raw.get("hostOrganism"),
        "negative": raw.get("negative"),
        "publication": {"pubmed_id": pub.get("pubmedId"), "title": pub.get("title"),
                        "journal": pub.get("journal"), "year": pub.get("year"),
                        "authors": pub.get("authors")} if pub else None,
        "xrefs": xrefs,
        "annotations": [{"topic": (_cv(a.get("topic")) or {}).get("name"),
                         "topic_mi": (_cv(a.get("topic")) or {}).get("mi"),
                         "description": a.get("description")}
                        for a in raw.get("annotations") or [] if isinstance(a, dict)],
        "parameters": raw.get("parameters") or [],
        "confidences": raw.get("confidences") or [],
    }
    if include_participants:
        participants = []
        page = 0
        while True:
            payload = INTACT.get_json("/intact/ws/graph/participants/details/{ac}",
                                      path={"ac": interaction_ac},
                                      query={"page": page, "pageSize": 100})
            content = payload.get("content", []) if isinstance(payload, dict) else []
            for p in content:
                pid = p.get("participantId") or {}
                participants.append({
                    "participant_ac": p.get("participantAc"),
                    "short_label": p.get("shortLabel"),
                    "identifier": pid.get("identifier"),
                    "identifier_database": (pid.get("database") or {}).get("shortName"),
                    "description": p.get("description"),
                    "type": _cv(p.get("type")),
                    "species": (p.get("species") or {}).get("scientificName"),
                    "taxid": (p.get("species") or {}).get("taxId"),
                    "biological_role": _cv(p.get("biologicalRole")),
                    "experimental_role": _cv(p.get("experimentalRole")),
                    "detection_methods": [_cv(m) for m in p.get("detectionMethod") or []],
                })
            if not isinstance(payload, dict) or payload.get("last", True) or not content:
                break
            page = _next_page(page, f"interaction {interaction_ac!r}", payload, 100)
        participants.sort(key=lambda p: p["participant_ac"] or "")
        record["participants"] = participants
        record["n_participants"] = len(participants)
    return record


def intact_build_network(seed_accessions, min_mi_score=0.45, max_interactors_expanded=25,
                         interactor_species=None):
    """Depth-1 interaction network around seed UniProt accessions. Step 1: one
    complete MI-score-filtered sweep per seed (as intact_fetch_interactions).
    Step 2: the seeds plus every partner form the node set. Step 3: up to
    max_interactors_expanded partners (most connected first, ties by
    identifier) are swept too, and edges with both ends in the node set are
    kept. Cost: (seeds + expanded partners) complete sweeps. Returns {seeds,
    min_mi_score, n_nodes, nodes (sorted identifiers), n_edges (records of
    evidence), n_pairs (unordered pairs of exact identifiers joined by
    records that are not negative), edges [slim interaction records plus origin: "seed_sweep" |
    "partner_expansion"], seed_sweeps {seed: {total_elements, n_records}},
    expansion {max_interactors_expanded, n_partners, expanded, not_expanded,
    complete (False means partner-partner edges may be missing)}}."""
    seeds = _as_list(seed_accessions)
    _reject_blank(seed_accessions=seeds, interactor_species=interactor_species)
    seeds = list(dict.fromkeys(str(s) for s in seeds))
    edges = {}
    node_ids = set(seeds)
    degree = {}
    seed_sweeps = {}
    for seed in seeds:
        sweep = _intact_sweep(seed, min_mi_score, 1.0, interactor_species)
        seed_sweeps[seed] = {"total_elements": sweep["total_elements"], "n_records": sweep["n_records"]}
        for rec in sweep["records"]:
            edges.setdefault((rec["interaction_ac"], rec["binary_interaction_id"]),
                             {**rec, "origin": "seed_sweep"})
            for pid in (rec["id_a"], rec["id_b"]):
                if pid and pid not in seeds:
                    node_ids.add(pid)
                    degree[pid] = degree.get(pid, 0) + 1
    order = sorted(degree, key=lambda p: (-degree[p], p))
    expanded = order[:max_interactors_expanded]
    not_expanded = order[max_interactors_expanded:]
    for partner in expanded:
        sweep = _intact_sweep(partner, min_mi_score, 1.0, interactor_species)
        for rec in sweep["records"]:
            if rec["id_a"] in node_ids and rec["id_b"] in node_ids:
                edges.setdefault((rec["interaction_ac"], rec["binary_interaction_id"]),
                                 {**rec, "origin": "partner_expansion"})
    edge_list = _intact_sort(list(edges.values()))
    return {
        "seeds": seeds,
        "min_mi_score": min_mi_score,
        "n_nodes": len(node_ids),
        "nodes": sorted(node_ids),
        "n_edges": len(edge_list),
        "n_pairs": len({frozenset((e["id_a"], e["id_b"])) for e in edge_list
                        if e["id_a"] and e["id_b"] and not e["negative"]}),
        "edges": edge_list,
        "seed_sweeps": seed_sweeps,
        "expansion": {"max_interactors_expanded": max_interactors_expanded, "n_partners": len(order),
                      "expanded": expanded, "not_expanded": not_expanded,
                      "complete": not not_expanded},
    }

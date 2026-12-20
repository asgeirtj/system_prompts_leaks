"""HTTP bindings for this skill: ChEBI entities, search and ontology
relations. Standard library only. Every request goes through CHEBI, made from
the skill's own copy of client.py, which kernel.py loads by its path before
this file: it paces, retries and sends only to the site that client.json and
the egress folder beside it declare. kernel.py imports the three public
operations (chebi_search, chebi_get_entity, chebi_get_ontology); every other
name here is internal."""

import re

from chebi_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
CHEBI = Client("ChEBI")
# What every request hands CHEBI.send: JSON is asked for; a 404 comes back for _chebi_answer to read.
CHEBI_SEND = {"headers": {"Accept": "application/json"}, "ok": (200, 404)}


def _cap(rows, cap):
    """(rows[:cap], truncated); a negative cap means nothing, never a slice
    from the end."""
    cap = max(0, int(cap))
    return (rows[:cap], True) if len(rows) > cap else (rows, False)


# --------------------------------------------------------------------- ChEBI

_CHEBI_RE = re.compile(r"^(?:CHEBI:)?(\d+)$", re.IGNORECASE)


def normalize_chebi_id(chebi_id):
    """Accept "CHEBI:27732", "27732" or 27732; return the integer ID."""
    m = _CHEBI_RE.match(str(chebi_id).strip())
    if not m:
        raise ValueError(f"not a ChEBI ID: {chebi_id!r}")
    return int(m.group(1))


def _chebi_answer(response):
    """What one answer holds, parsed. LookupError, with the API's own detail
    text ("No Compound matches the given query.") cut and quoted, for the 404
    that CHEBI_SEND lets through."""
    if response.status == 404:
        detail = ""
        try:
            detail = response.json().get("detail", "")
        except (RuntimeError, AttributeError):
            pass
        raise LookupError(f"ChEBI has no such record: {str(detail)[:300]!r}" if detail
                          else f"ChEBI has no such record (404 for {response.shown})")
    return response.json()


def _chebi_relation(rel):
    return {"relation_type": rel.get("relation_type"),
            "init_chebi_id": rel.get("init_id"), "init_name": rel.get("init_name"),
            "final_chebi_id": rel.get("final_id"), "final_name": rel.get("final_name")}


def _chebi_compound(chebi_id):
    """The normalised entity record for a ChEBI ID (secondary IDs resolve to
    the primary record), relations included; the two public helpers split it."""
    raw = _chebi_answer(CHEBI.send("GET", "/chebi/backend/api/public/compound/{chebi_num}/",
                                   path={"chebi_num": normalize_chebi_id(chebi_id)}, **CHEBI_SEND))
    names = raw.get("names") or {}
    chem = raw.get("chemical_data") or {}
    structure = raw.get("default_structure") or {}
    xrefs = []
    for xref_type, entries in sorted((raw.get("database_accessions") or {}).items()):
        for entry in entries:
            xrefs.append({"type": xref_type, "accession": entry.get("accession_number"),
                          "source": entry.get("source_name"), "url": entry.get("url")})
    relations = raw.get("ontology_relations") or {}
    return {
        "chebi_accession": raw.get("chebi_accession"), "name": raw.get("name"),
        "definition": raw.get("definition"), "stars": raw.get("stars"),
        "formula": chem.get("formula"), "charge": chem.get("charge"),
        "mass": chem.get("mass"), "monoisotopic_mass": chem.get("monoisotopic_mass"),
        "smiles": structure.get("smiles"), "inchi": structure.get("standard_inchi"),
        "inchikey": structure.get("standard_inchi_key"),
        "iupac_names": [n.get("name") for n in names.get("IUPAC NAME", []) if n.get("name")],
        "synonyms": [n.get("name") for n in names.get("SYNONYM", []) if n.get("name")],
        "secondary_ids": list(raw.get("secondary_ids") or []),
        "xrefs": xrefs,
        "outgoing_relations": [_chebi_relation(r)
                               for r in relations.get("outgoing_relations", [])],
        "incoming_relations": [_chebi_relation(r)
                               for r in relations.get("incoming_relations", [])],
        "roles": [{"chebi_accession": r.get("chebi_accession"), "name": r.get("name"),
                   "definition": r.get("definition")}
                  for r in (raw.get("roles_classification") or [])],
        "modified_on": raw.get("modified_on"), "is_released": raw.get("is_released"),
    }


def chebi_search(term, max_results=20, page=1):
    """Full-text search over ChEBI entities (names, synonyms, formulae,
    InChIKeys): GET /chebi/backend/api/public/es_search/?term=&size=&page=.
    max_results is the page size (1-100) and page is 1-based. Returns {term,
    page, size, api_total (ChEBI's own hit count; more pages exist while
    api_total > page*size), number_pages, results: [{chebi_accession, name,
    definition, stars (3 = curated by ChEBI), formula, charge, mass,
    monoisotopic_mass, smiles, inchikey, score}]}."""
    if not isinstance(term, str) or not term.strip():
        raise ValueError("term must be non-empty")
    if not (1 <= max_results <= 100):
        raise ValueError("max_results must be in [1, 100]")
    raw = _chebi_answer(CHEBI.send("GET", "/chebi/backend/api/public/es_search/",
                                   query={"term": term.strip(), "size": max_results, "page": page},
                                   **CHEBI_SEND))
    results = []
    for hit in raw.get("results", []):
        src = hit.get("_source", {})
        results.append({"chebi_accession": src.get("chebi_accession"),
                        "name": src.get("name"), "definition": src.get("definition"),
                        "stars": src.get("stars"), "formula": src.get("formula"),
                        "charge": src.get("charge"), "mass": src.get("mass"),
                        "monoisotopic_mass": src.get("monoisotopicmass"),
                        "smiles": src.get("smiles"), "inchikey": src.get("inchikey"),
                        "score": hit.get("_score")})
    return {"term": term.strip(), "page": page, "size": max_results,
            "api_total": raw.get("total"), "number_pages": raw.get("number_pages"),
            "results": results}


def chebi_get_entity(chebi_id, max_synonyms=30, max_xrefs=50):
    """One ChEBI entity: GET /chebi/backend/api/public/compound/{number}/ for
    "CHEBI:27732" or "27732" (a secondary ID returns the primary record).
    Returns {chebi_accession, name, definition, stars, formula, charge, mass,
    monoisotopic_mass, smiles, inchi, inchikey, iupac_names, synonyms (capped
    at max_synonyms), n_synonyms_total, synonyms_truncated, secondary_ids,
    xrefs: [{type, accession, source, url}] (capped at max_xrefs),
    n_xrefs_total, xrefs_truncated, roles: [{chebi_accession, name,
    definition}], modified_on, is_released}. Ontology relations come from
    chebi_get_ontology. An unknown ID raises LookupError."""
    rec = _chebi_compound(chebi_id)
    synonyms = rec.pop("synonyms")
    xrefs = rec.pop("xrefs")
    rec.pop("outgoing_relations")
    rec.pop("incoming_relations")
    rec["synonyms"], rec["synonyms_truncated"] = _cap(synonyms, max_synonyms)
    rec["n_synonyms_total"] = len(synonyms)
    rec["xrefs"], rec["xrefs_truncated"] = _cap(xrefs, max_xrefs)
    rec["n_xrefs_total"] = len(xrefs)
    return rec


def chebi_get_ontology(chebi_id, relation_type=None, max_relations=100):
    """Ontology relations of one ChEBI entity, from the same record as
    chebi_get_entity. relation_type is an exact filter ("is a", "has role",
    "has part", "is conjugate acid of", "is conjugate base of", "has
    functional parent", "is tautomer of", "is enantiomer of"); max_relations
    caps each direction. Returns {chebi_accession, name, relation_type_filter,
    outgoing_relations, n_outgoing_total, outgoing_truncated,
    incoming_relations, n_incoming_total, incoming_truncated}; a relation is
    {relation_type, init_chebi_id, init_name, final_chebi_id, final_name},
    read init -relation-> final, with this entity as init on outgoing rows
    and as final on incoming ones."""
    rec = _chebi_compound(chebi_id)
    outgoing, incoming = rec["outgoing_relations"], rec["incoming_relations"]
    if relation_type:
        outgoing = [r for r in outgoing if r["relation_type"] == relation_type]
        incoming = [r for r in incoming if r["relation_type"] == relation_type]
    out_capped, out_trunc = _cap(outgoing, max_relations)
    in_capped, in_trunc = _cap(incoming, max_relations)
    return {"chebi_accession": rec["chebi_accession"], "name": rec["name"],
            "relation_type_filter": relation_type,
            "outgoing_relations": out_capped, "n_outgoing_total": len(outgoing),
            "outgoing_truncated": out_trunc,
            "incoming_relations": in_capped, "n_incoming_total": len(incoming),
            "incoming_truncated": in_trunc}

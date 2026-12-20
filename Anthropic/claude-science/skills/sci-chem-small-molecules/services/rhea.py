"""HTTP bindings for the rhea skill: Rhea reactions over its SPARQL endpoint.
Standard library only. Every request goes through RHEA, made from the skill's
own copy of client.py, which kernel.py loads by its path before this file: it
paces, retries and sends only to the site that client.json and the egress
folder beside it declare. kernel.py imports the two public operations
(rhea_search_reactions, rhea_get_reaction); every other name here is internal."""

import re

from rhea_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
RHEA = Client("Rhea")


# --------------------------------------------------------------------- ChEBI

_CHEBI_RE = re.compile(r"^(?:CHEBI:)?(\d+)$", re.IGNORECASE)


# ---------------------------------------------------------------------- Rhea

RHEA_PREFIXES = """\
PREFIX rh: <http://rdf.rhea-db.org/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
"""
_RHEA_RE = re.compile(r"^(?:RHEA:)?(\d+)$", re.IGNORECASE)
_CHEBI_QUERY_RE = re.compile(r"^(?:CHEBI:)?\d+$", re.IGNORECASE)
_EC_RE = re.compile(r"^\d+\.\d+\.\d+\.n?\d+$")
# EC sub-class or partial notation ("2.1.1.-", "2.1.-.-", "2.1.1"), checked
# after the full-EC match so a complete EC never lands here.
_PARTIAL_EC_RE = re.compile(r"^\d+\.(?:\d+|-)(?:\.(?:\d+|-)){0,2}$")


def normalize_rhea_id(rhea_id):
    """Accept "RHEA:10280", "10280" or 10280; return "RHEA:10280"."""
    m = _RHEA_RE.match(str(rhea_id).strip())
    if not m:
        raise ValueError(f"not a Rhea ID: {rhea_id!r}")
    return f"RHEA:{m.group(1)}"


def _sparql_escape(text):
    """Escape for a single-line SPARQL string literal: backslash and quote
    are escaped, LF, CR and TAB written as escapes, and the remaining C0
    control characters dropped."""
    out = text.replace("\\", "\\\\").replace('"', '\\"')
    out = out.replace("\n", "\\n").replace("\r", "\\r").replace("\t", "\\t")
    return "".join(ch for ch in out if ch >= " " or ch in "\\")


def _localname(uri):
    if uri is None:
        return None
    return uri.rstrip("/").rsplit("/", 1)[-1].rsplit("#", 1)[-1]


def _coefficient(coef_prop_uri):
    # http://rdf.rhea-db.org/contains2 -> "2"; containsN -> "N"; contains2n -> "2n"
    local = _localname(coef_prop_uri) or ""
    return (local[len("contains"):] if local.startswith("contains") else local) or "1"


def _rhea_select(query):
    """POST one SPARQL SELECT (form field query=PREFIXES+query, Accept:
    application/sparql-results+json) to Rhea's /sparql; return the bindings
    flattened to {variable: value} dicts. The POST only reads, so it may be
    sent again when it fails: repeatable=True."""
    payload = RHEA.post_json("/sparql", repeatable=True, form={"query": RHEA_PREFIXES + query},
                             headers={"Accept": "application/sparql-results+json"})
    return [{var: cell.get("value") for var, cell in binding.items()}
            for binding in payload.get("results", {}).get("bindings", [])]


def _rhea_search(where, limit, distinct=False):
    """Two POSTs: the rows (ORDER BY ?accession LIMIT n) and a
    COUNT(DISTINCT ?accession) over the same WHERE block for api_total."""
    if not (1 <= limit <= 500):
        raise ValueError("limit must be in [1, 500]")
    kw = "DISTINCT " if distinct else ""
    rows = _rhea_select(f"SELECT {kw}?accession ?equation ?status WHERE {{\n{where}\n}} "
                        f"ORDER BY ?accession LIMIT {int(limit)}")
    count_rows = _rhea_select(f"SELECT (COUNT(DISTINCT ?accession) AS ?n) WHERE {{\n{where}\n}}")
    total = int(count_rows[0]["n"]) if count_rows else 0
    reactions = [{"rhea_id": r.get("accession"), "equation": r.get("equation"),
                  "status": _localname(r.get("status"))} for r in rows]
    return {"api_total": total, "n_returned": len(reactions),
            "truncated": total > len(reactions), "reactions": reactions}


def _rhea_search_by_text(text, limit):
    needle = _sparql_escape(text.strip().lower())
    where = f"""\
  ?r rdfs:subClassOf rh:Reaction ; rh:accession ?accession ;
     rh:equation ?equation ; rh:status ?status .
  FILTER(CONTAINS(LCASE(STR(?equation)), "{needle}"))"""
    return _rhea_search(where, limit)


def _rhea_search_by_chebi(chebi_id, limit):
    m = _CHEBI_RE.match(str(chebi_id).strip())
    if not m:
        raise ValueError(f"not a ChEBI ID: {chebi_id!r}")
    uri = f"<http://purl.obolibrary.org/obo/CHEBI_{m.group(1)}>"
    where = f"""\
  ?r rdfs:subClassOf rh:Reaction ; rh:accession ?accession ;
     rh:equation ?equation ; rh:status ?status ;
     rh:side/rh:contains/rh:compound ?c .
  {{ ?c rh:chebi {uri} }}
  UNION {{ ?c rh:reactivePart/rh:chebi {uri} }}
  UNION {{ ?c rh:underlyingChebi {uri} }}"""
    return _rhea_search(where, limit, distinct=True)


def _rhea_search_by_ec(ec, limit):
    ec = ec.strip()
    if not _EC_RE.match(ec):
        raise ValueError(f"not a full EC number: {ec!r}")
    where = f"""\
  ?r rdfs:subClassOf rh:Reaction ; rh:accession ?accession ;
     rh:equation ?equation ; rh:status ?status ;
     rh:ec <http://purl.uniprot.org/enzyme/{ec}> ."""
    return _rhea_search(where, limit)


def rhea_search_reactions(query, limit=50):
    """Search Rhea master reactions with two SPARQL POSTs (rows, then a
    COUNT for api_total). The query type is detected: a ChEBI ID
    ("CHEBI:27732" or bare digits) finds reactions with that participant
    (small molecules, the reactive part of generic compounds and the ChEBI
    underlying a polymer all match); a full EC number ("2.1.1.160") finds
    enzyme-linked reactions, and a partial one ("2.1.1.-") raises ValueError;
    anything else is a case-insensitive substring match on the equation
    text. limit is 1-500. Returns {query, query_type ("chebi", "ec" or
    "text"), api_total, n_returned, truncated, reactions: [{rhea_id (the
    master accession, "RHEA:10280"), equation, status ("Approved",
    "Preliminary" or "Obsolete")}]} ordered by accession."""
    if not isinstance(query, str):
        query = str(query)
    q = query.strip()
    if not q:
        raise ValueError("query must be non-empty")
    if _CHEBI_QUERY_RE.match(q):
        result, query_type = _rhea_search_by_chebi(q, limit), "chebi"
    elif _EC_RE.match(q) or _PARTIAL_EC_RE.match(q):
        # a partial EC goes to the EC path for its explicit rejection rather
        # than to a substring search that could only report api_total 0
        result, query_type = _rhea_search_by_ec(q, limit), "ec"
    else:
        result, query_type = _rhea_search_by_text(q, limit), "text"
    return {"query": q, "query_type": query_type, **result}


def rhea_get_reaction(rhea_id):
    """One Rhea reaction by accession ("RHEA:10280" or "10280"), with two
    SPARQL POSTs: every predicate of the reaction, then its participants.
    Returns {rhea_id, equation, status, is_transport, is_chemically_balanced,
    ec_numbers, pubmed_ids, directional_reactions (the two directed RHEA
    IDs), bidirectional_reaction, left_side, right_side}; each side lists
    {compound_accession ("CHEBI:...", or "POLYMER:..."/"GENERIC:..."), name,
    coefficient ("1", "2", ... or "N", "2n" for polymers)}. Participants are
    attached to master (undirected) reactions only. No such reaction raises
    LookupError("no Rhea reaction RHEA:n")."""
    acc = normalize_rhea_id(rhea_id)
    preds = _rhea_select(f'SELECT ?p ?o WHERE {{ ?r rh:accession "{acc}" . ?r ?p ?o . }}')
    if not preds:
        raise LookupError(f"no Rhea reaction {acc}")
    record = {"rhea_id": acc, "equation": None, "status": None, "is_transport": None,
              "is_chemically_balanced": None, "ec_numbers": [], "pubmed_ids": [],
              "directional_reactions": [], "bidirectional_reaction": None}
    for row in preds:
        p, o = _localname(row.get("p")), row.get("o")
        if p == "equation":
            record["equation"] = o
        elif p == "status":
            record["status"] = _localname(o)
        elif p == "isTransport":
            record["is_transport"] = o == "true"
        elif p == "isChemicallyBalanced":
            record["is_chemically_balanced"] = o == "true"
        elif p == "ec":
            record["ec_numbers"].append(o.rsplit("/", 1)[-1])
        elif p == "citation":
            record["pubmed_ids"].append(o.rsplit("/", 1)[-1])
        elif p == "directionalReaction":
            record["directional_reactions"].append("RHEA:" + o.rsplit("/", 1)[-1])
        elif p == "bidirectionalReaction":
            record["bidirectional_reaction"] = "RHEA:" + o.rsplit("/", 1)[-1]
    record["ec_numbers"].sort()
    record["pubmed_ids"].sort()
    record["directional_reactions"].sort()
    parts = _rhea_select(f"""\
SELECT ?side ?coefProp ?cacc ?cname WHERE {{
  ?r rh:accession "{acc}" ; rh:side ?side .
  ?side ?coefProp ?part . ?coefProp rdfs:subPropertyOf rh:contains .
  ?part rh:compound ?c . ?c rh:accession ?cacc .
  OPTIONAL {{ ?c rh:name ?cname }}
}}""")
    left, right = [], []
    for row in parts:
        side = row.get("side", "") or ""
        entry = {"compound_accession": row.get("cacc"), "name": row.get("cname"),
                 "coefficient": _coefficient(row.get("coefProp", ""))}
        if side.endswith("_L"):
            left.append(entry)
        elif side.endswith("_R"):
            right.append(entry)
    order = lambda e: (e["compound_accession"] or "", e["name"] or "")
    record["left_side"] = sorted(left, key=order)
    record["right_side"] = sorted(right, key=order)
    return record

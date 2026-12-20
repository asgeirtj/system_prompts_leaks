"""HTTP bindings for this skill: STRING v12.0 identifier mapping,
interaction networks and homology bitscores. Standard library only. Every
request goes through STRING, made from the skill's own copy of client.py, which
kernel.py loads by its path before this file: it paces, retries and sends only
to the site that client.json and the egress folder beside it declare. kernel.py
imports the four public operations (map_string_ids, get_string_network,
get_string_similarity_scores, get_string_best_similarity_hits); every other
name here is internal."""

import datetime

from string_db_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
STRING = Client("STRING")
STRING_CALLER_IDENTITY = "ClaudeScience-protein-annotation"   # a field of every form


def _reject_blank(**named):
    """The blank-input guard: a provided but blank string,
    or a blank entry in a list, never reaches an upstream."""
    bad = []
    for name, value in named.items():
        if isinstance(value, str) and not value.strip():
            bad.append(name)
        elif isinstance(value, (list, tuple)):
            bad.extend(f"{name}[{i}]" for i, v in enumerate(value)
                       if isinstance(v, str) and not v.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


# -------------------------------------------------------------------- STRING

STRING_VERSION_CACHE = {}  # "version" -> [{string_version, stable_address}]
EVIDENCE_CHANNELS = ("nscore", "fscore", "pscore", "ascore", "escore", "dscore", "tscore")
NETWORK_TSV_COLUMNS = ("stringId_A", "stringId_B", "preferredName_A", "preferredName_B",
                       "ncbiTaxonId", "score") + EVIDENCE_CHANNELS


def _string_rows(response, what):
    """A JSON route's rows: a list, or RuntimeError "unexpected <what> response ..."."""
    rows = response.json()
    if not isinstance(rows, list):
        raise RuntimeError(f"unexpected {what} response from STRING: {response.text()[:200]!r}")
    return rows


def _string_version():
    if "version" not in STRING_VERSION_CACHE:
        # Every route is a form POST that only reads, so it may be sent again: repeatable=True.
        r = STRING.send("POST", "/api/json/version", repeatable=True,
                        form={"caller_identity": STRING_CALLER_IDENTITY})
        rows = _string_rows(r, "version")
        if not rows or not isinstance(rows[0], dict):
            raise RuntimeError(f"unexpected version response from STRING: {r.text()[:200]!r}")
        STRING_VERSION_CACHE["version"] = rows
    return dict(STRING_VERSION_CACHE["version"][0])


def _symbol_list(symbols):
    symbols = [symbols] if isinstance(symbols, str) else list(symbols)
    _reject_blank(symbols=symbols)
    symbols = [str(s).strip() for s in symbols]
    if not symbols:
        raise ValueError("no input symbols provided")
    return symbols


def _map_identifiers(symbols, species):
    """get_string_ids with limit=1 and echo_query=1; rows carry queryIndex, so
    mapped (input order) and unmapped (input order) partition the input."""
    rows = _string_rows(
        STRING.send("POST", "/api/json/get_string_ids", repeatable=True,
                    form={"identifiers": "\r".join(symbols), "species": species, "limit": 1,
                          "echo_query": 1, "caller_identity": STRING_CALLER_IDENTITY}),
        "get_string_ids")
    by_index = {}
    for row in rows:
        by_index.setdefault(int(row["queryIndex"]), row)
    mapped, unmapped = [], []
    for i, symbol in enumerate(symbols):
        row = by_index.get(i)
        if row is None:
            unmapped.append(symbol)
        else:
            mapped.append({"query": symbol, "string_id": row["stringId"],
                           "preferred_name": row["preferredName"],
                           "ncbi_taxon_id": int(row["ncbiTaxonId"])})
    return mapped, unmapped


def map_string_ids(symbols, species=9606):
    """Map gene symbols or aliases (["TP53", "PD-1"]) to STRING v12.0 protein
    identifiers in a species (NCBI taxon id, 9606 human): POST json/version,
    then json/get_string_ids. Returns {string_version: {string_version,
    stable_address}, species, mapped: [{query, string_id, preferred_name,
    ncbi_taxon_id}], unmapped: [symbols]}; mapped and unmapped together are
    exactly the input."""
    symbols = _symbol_list(symbols)
    version = _string_version()
    mapped, unmapped = _map_identifiers(symbols, species)
    return {"string_version": version, "species": species,
            "mapped": mapped, "unmapped": unmapped}


def _parse_network_tsv(text):
    lines = [line for line in text.strip().splitlines() if line.strip()]
    if not lines:
        return []
    header = lines[0].split("\t")
    missing = [c for c in NETWORK_TSV_COLUMNS if c not in header]
    if missing:
        raise RuntimeError(f"network TSV is missing expected columns: {missing}")
    return [dict(zip(header, line.split("\t"))) for line in lines[1:]]


def _canonical_edges(rows):
    """Edges oriented so (name, id) of a <= b, duplicate unordered pairs (by
    STRING id) collapsed keeping the higher score, scores rounded to three
    decimals, nonzero evidence channels only, sorted by (a, b, id_a, id_b)."""
    dedup = {}
    for row in rows:
        a = (row["preferredName_A"], row["stringId_A"])
        b = (row["preferredName_B"], row["stringId_B"])
        if b < a:
            a, b = b, a
        evidence = {}
        for channel in EVIDENCE_CHANNELS:
            value = round(float(row[channel]), 3)
            if value > 0:
                evidence[channel] = value
        edge = {"_key": (a[0], b[0], a[1], b[1]), "a": a[0], "b": b[0],
                "score": round(float(row["score"]), 3), "evidence": evidence}
        key = frozenset((a[1], b[1]))
        existing = dedup.get(key)
        if existing is None or edge["score"] > existing["score"]:
            dedup[key] = edge
    ordered = sorted(dedup.values(), key=lambda e: e["_key"])
    for edge in ordered:
        edge.pop("_key")
    return ordered


def _degrees(mapped, edges):
    degree = {m["preferred_name"]: 0 for m in mapped}
    for edge in edges:
        for name in (edge["a"], edge["b"]):
            degree[name] = degree.get(name, 0) + 1
    return degree


def get_string_network(symbols, species=9606, required_score=700):
    """STRING v12.0 interaction network for a gene list: symbols are mapped
    first (unmapped ones listed, not dropped without trace), then POST
    tsv/network with the STRING ids at required_score, the minimum combined
    score on STRING's 0-1000 scale (400 medium, 700 high, 900 highest
    confidence). Returns {query: {symbols, species, required_score},
    string_version, nodes: [{query, name, string_id, degree}] sorted by
    name, unmapped, added: [the proteins on edges that were not in the list,
    which STRING can add when only one protein maps], edges: [{a, b, score,
    evidence: {channel: value}}] with a and b preferred names, each unordered
    pair once, score and the nonzero evidence channels (nscore, fscore,
    pscore, ascore, escore, dscore, tscore) as STRING's table reports them
    rounded to three decimals, summary: {n_input_symbols, n_mapped, n_unmapped, n_nodes,
    n_connected_nodes, n_isolated_nodes, n_edges, mean_score, min_score,
    max_score}, provenance: {api_base_url, caller_identity, endpoints_used,
    parameters, retrieved_at}}."""
    symbols = _symbol_list(symbols)
    symbols = [s for s in symbols if s]
    seen, deduped = set(), []
    for s in symbols:
        if s not in seen:
            seen.add(s)
            deduped.append(s)
    symbols = deduped
    if not symbols:
        raise ValueError("no input symbols provided")
    version = _string_version()
    mapped, unmapped = _map_identifiers(symbols, species)
    string_ids = [m["string_id"] for m in mapped]
    edges = []
    if string_ids:
        r = STRING.send("POST", "/api/tsv/network", repeatable=True,
                        form={"identifiers": "\r".join(string_ids), "species": species,
                              "required_score": required_score,
                              "caller_identity": STRING_CALLER_IDENTITY})
        edges = _canonical_edges(_parse_network_tsv(r.text()))
    degree = _degrees(mapped, edges)
    added = sorted(degree.keys() - {m["preferred_name"] for m in mapped})
    nodes = sorted(({"query": m["query"], "name": m["preferred_name"],
                     "string_id": m["string_id"], "degree": degree[m["preferred_name"]]}
                    for m in mapped), key=lambda n: (n["name"], n["string_id"]))
    scores = [e["score"] for e in edges]
    n_connected = sum(1 for n in nodes if n["degree"] > 0)
    summary = {"n_input_symbols": len(mapped) + len(unmapped), "n_mapped": len(mapped),
               "n_unmapped": len(unmapped), "n_nodes": len(mapped),
               "n_connected_nodes": n_connected,
               "n_isolated_nodes": len(mapped) - n_connected, "n_edges": len(edges),
               "mean_score": round(sum(scores) / len(scores), 4) if scores else None,
               "min_score": min(scores) if scores else None,
               "max_score": max(scores) if scores else None}
    provenance = {"api_base_url": STRING.address("/api"),
                  "caller_identity": STRING_CALLER_IDENTITY,
                  "endpoints_used": ["json/version", "json/get_string_ids", "tsv/network"],
                  "parameters": {"species": species, "required_score": required_score,
                                 "network_type": "functional", "get_string_ids.limit": 1,
                                 "get_string_ids.echo_query": 1, "network.add_nodes": "not sent"},
                  "retrieved_at": datetime.datetime.now(datetime.timezone.utc)
                  .isoformat(timespec="seconds")}
    return {"query": {"symbols": symbols, "species": species, "required_score": required_score},
            "string_version": version, "nodes": nodes, "unmapped": unmapped,
            "added": added, "edges": edges, "summary": summary, "provenance": provenance}


def _bitscore(value):
    """/homology sends bitscore as a string, /homology_best as a number."""
    return round(float(value), 1)


def _homology_pairs(rows):
    """One record per unordered pair with (id, taxon) of a <= b, after checking
    that STRING's two directed rows agree on the bitscore; sorted by (id_a, id_b)."""
    seen = {}
    for row in rows:
        id_a, id_b = row["stringId_A"], row["stringId_B"]
        tax_a, tax_b = int(row["ncbiTaxonId_A"]), int(row["ncbiTaxonId_B"])
        score = _bitscore(row["bitscore"])
        if (id_b, tax_b) < (id_a, tax_a):
            id_a, id_b = id_b, id_a
            tax_a, tax_b = tax_b, tax_a
        key = (id_a, id_b)
        prev = seen.get(key)
        if prev is not None and prev["bitscore"] != score:
            raise RuntimeError(f"asymmetric homology bitscore for {key}: "
                               f"{prev['bitscore']} vs {score}")
        seen[key] = {"id_a": id_a, "id_b": id_b, "taxon_a": tax_a, "taxon_b": tax_b,
                     "bitscore": score, "self": id_a == id_b}
    return sorted(seen.values(), key=lambda r: (r["id_a"], r["id_b"]))


def get_string_similarity_scores(symbols, species=9606):
    """Smith-Waterman bitscores among a protein set from STRING v12.0: symbols
    are mapped first, then POST json/homology with the STRING ids. Returns
    {species, mapped, unmapped, n_pairs, n_self, pairs: [{id_a, id_b,
    taxon_a, taxon_b, bitscore, self, name_a, name_b}]}, one record per
    unordered pair STRING reports, self-pairs included. The matrix is
    sparse: a pair absent from pairs has no recorded similarity, which is
    not a bitscore of zero."""
    symbols = _symbol_list(symbols)
    mapped, unmapped = _map_identifiers(symbols, species)
    pairs = []
    if mapped:
        rows = _string_rows(
            STRING.send("POST", "/api/json/homology", repeatable=True,
                        form={"identifiers": "\r".join(m["string_id"] for m in mapped),
                              "species": species, "caller_identity": STRING_CALLER_IDENTITY}),
            "homology")
        pairs = _homology_pairs(rows)
    name_by_id = {m["string_id"]: m["preferred_name"] for m in mapped}
    for rec in pairs:
        rec["name_a"] = name_by_id.get(rec["id_a"])
        rec["name_b"] = name_by_id.get(rec["id_b"])
    return {"species": species, "mapped": mapped, "unmapped": unmapped,
            "n_pairs": len(pairs), "n_self": sum(1 for p in pairs if p["self"]),
            "pairs": pairs}


def get_string_best_similarity_hits(symbols, species=9606, target_species=None):
    """Best homology hit per input protein from STRING v12.0: symbols are mapped
    in species, then POST json/homology_best with species_b=target_species
    (an NCBI taxon id; None asks for the best hit across every species in
    STRING's homology data). Returns {species, species_b, mapped, unmapped,
    n_hits, hits: [{query_id, query_name, query_taxon, hit_id, hit_taxon,
    bitscore}]} sorted by query_id then hit_id."""
    symbols = _symbol_list(symbols)
    mapped, unmapped = _map_identifiers(symbols, species)
    hits = []
    if mapped:
        form = {"identifiers": "\r".join(m["string_id"] for m in mapped), "species": species}
        if target_species is not None:
            form["species_b"] = target_species
        form["caller_identity"] = STRING_CALLER_IDENTITY
        rows = _string_rows(STRING.send("POST", "/api/json/homology_best", repeatable=True,
                                        form=form), "homology_best")
        name_by_id = {m["string_id"]: m["preferred_name"] for m in mapped}
        for row in rows:
            hits.append({"query_id": row["stringId_A"],
                         "query_name": name_by_id.get(row["stringId_A"]),
                         "query_taxon": int(row["ncbiTaxonId_A"]),
                         "hit_id": row["stringId_B"], "hit_taxon": int(row["ncbiTaxonId_B"]),
                         "bitscore": _bitscore(row["bitscore"])})
        hits.sort(key=lambda h: (h["query_id"], h["hit_id"]))
    return {"species": species, "species_b": target_species, "mapped": mapped,
            "unmapped": unmapped, "n_hits": len(hits), "hits": hits}

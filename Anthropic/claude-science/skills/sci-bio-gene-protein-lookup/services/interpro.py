"""HTTP bindings for this skill: InterPro domain architectures,
entries, Pfam families and clans. Standard library only. Every request goes
through INTERPRO, made from the skill's own copy of client.py, which kernel.py
loads by its path before this file: it paces, retries and sends only to the
site that client.json and the egress folder beside it declare. kernel.py
imports the seven public operations (get_domain_architecture,
search_interpro_entries, get_interpro_entry, search_pfam_clans, get_pfam_clan,
get_pfam_family_proteins, get_pfam_family_proteomes); every other name here is
internal."""

import re

from interpro_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
INTERPRO = Client("InterPro")
# What every request hands INTERPRO: JSON is asked for (the site's declared requests require
# that header), and a 204 and a 404 come back as answers for _interpro_answer to read.
INTERPRO_SEND = {"headers": {"Accept": "application/json"}, "ok": (200, 204, 404)}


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


def _accession(value):
    """An entry or clan accession in capitals with its version dropped: pf00069.29 becomes PF00069."""
    return re.sub(r"\.\d+$", "", str(value).strip().upper())


# ------------------------------------------------------------------ InterPro

INTERPRO_PAGE_SIZE = 200
# Entry types in architecture reading order; anything else sorts after.
TYPE_ORDER = ("family", "domain", "repeat", "homologous_superfamily",
              "conserved_site", "active_site", "binding_site", "ptm")


def _interpro_answer(resp):
    """One InterPro answer as JSON. HTTP 204 (a legitimately empty result)
    gives None; HTTP 404 (unknown accession) raises LookupError."""
    if resp.status == 204:
        return None
    if resp.status == 404:
        raise LookupError(f"404 Not Found: {resp.shown}")
    return resp.json()


def _interpro_walk(resp, label=None):
    """From a first page's answer, follow cursor pagination ("next" URLs) to
    completion and verify the accumulated rows against the API's count,
    stopping early if the pages outrun the count the API declares. A 204 on
    the first page is an empty result; a 204 on a later page is the upstream
    pagination defect (seen on the proteome route) and raises rather than
    return a partial set. The count is the site's own value, so a message
    shows its first 60 characters, quoted when it is not a number."""
    results, count, pages, per_page = [], 0, 0, 1
    while True:
        pages += 1
        payload = _interpro_answer(resp)
        if payload is None:
            if pages == 1:
                return {"count": 0, "results": [], "pages": pages}
            raise RuntimeError(
                f"upstream returned HTTP 204 mid-pagination (page {pages}) -- "
                f"incomplete result set ({len(results)} of {repr(count)[:60]} rows); "
                "this route's cursor pagination is defective upstream")
        count = payload.get("count", 0)
        results.extend(payload.get("results") or [])
        if pages == 1:
            per_page = max(len(results), 1)
        if not payload.get("next"):
            break
        if pages + 1 > (count // per_page + 2 if isinstance(count, int) else 2):
            raise RuntimeError(f"pagination walk is still going at page {pages + 1} for "
                               f"{repr(count)[:60]} declared rows at {per_page} a page; stopping")
        # The next page's address is the site's own: follow() joins it to the address that
        # answered and checks it as it checks a redirect's target.
        resp = INTERPRO.follow(payload["next"], base=resp.url, **INTERPRO_SEND)
    if len(results) != count:
        prefix = f"{label}: " if label else ""
        raise RuntimeError(f"{prefix}pagination incomplete: accumulated {len(results)} "
                           f"results but API count is {repr(count)[:60]}")
    return {"count": count, "results": results, "pages": pages}


def _member_signatures(member_databases):
    """Flatten {database: {accession: name}} into dicts sorted by (database, accession)."""
    flat = [{"database": db, "accession": acc, "name": name}
            for db, sigs in (member_databases or {}).items()
            for acc, name in (sigs or {}).items()]
    flat.sort(key=lambda s: (s["database"], s["accession"]))
    return flat


def _sorted_go(go_terms):
    return sorted(go_terms, key=lambda g: g.get("identifier", "")) if go_terms else None


def _fragment(frag):
    out = {"start": frag.get("start"), "end": frag.get("end")}
    dc_status = frag.get("dc-status")
    if dc_status not in (None, "CONTINUOUS"):
        out["dc_status"] = dc_status
    return out


def _pos(value):
    return value if value is not None else -1


def _locations(entry_protein_locations):
    """Locations sorted by (first fragment start, last fragment end), fragments
    by (start, end); default-valued keys (representative false, model null,
    score null, dc_status CONTINUOUS) are omitted."""
    locations = []
    for loc in entry_protein_locations or []:
        fragments = sorted((_fragment(f) for f in loc.get("fragments", [])),
                           key=lambda f: (_pos(f["start"]), _pos(f["end"])))
        out = {"fragments": fragments}
        if loc.get("representative"):
            out["representative"] = True
        if loc.get("model") is not None:
            out["model"] = loc.get("model")
        if loc.get("score") is not None:
            out["score"] = loc.get("score")
        locations.append(out)
    locations.sort(key=lambda l: (
        _pos(l["fragments"][0]["start"]) if l["fragments"] else -1,
        _pos(l["fragments"][-1]["end"]) if l["fragments"] else -1))
    return locations


def _type_rank(entry_type):
    try:
        return TYPE_ORDER.index(entry_type)
    except ValueError:
        return len(TYPE_ORDER)


def _architecture_summary(accession, count, results):
    """One protein's architecture: entries sorted by (type rank, accession),
    each with its member-database signatures and locations on the protein."""
    protein_length = None
    entries = []
    for item in results:
        meta = item.get("metadata", {})
        match = None
        for prot in item.get("proteins", []):
            if prot.get("accession", "").upper() == accession.upper():
                match = prot
                break
        if match is None and item.get("proteins"):
            match = item["proteins"][0]
        if match is not None and protein_length is None:
            protein_length = match.get("protein_length")
        entries.append({
            "accession": meta.get("accession"),
            "name": meta.get("name"),
            "type": meta.get("type"),
            "member_db_signatures": _member_signatures(meta.get("member_databases")),
            "locations": _locations((match or {}).get("entry_protein_locations")),
        })
    entries.sort(key=lambda e: (_type_rank(e["type"]), e["accession"] or ""))
    return {"protein": accession.upper(), "protein_length": protein_length,
            "entry_count": count, "entries": entries}


def get_domain_architecture(accessions, source_db="interpro"):
    """Complete InterPro domain architecture for one or more UniProt accessions
    ("P04637"): GET /entry/{source_db}/protein/uniprot/{accession}/?page_size=200
    per accession, following "next" to the last page and checking the rows
    against the API's count. source_db "interpro" gives InterPro entries, whose
    member_db_signatures are the entry's in any protein; a member database
    ("pfam") gives its own matches on this protein, those that InterPro has not
    integrated included. Returns {summaries: {accession: {protein,
    protein_length, entry_count, entries: [{accession, name, type,
    member_db_signatures: [{database, accession, name}], locations:
    [{fragments: [{start, end, dc_status?}], representative?, model?,
    score?}]}]}} with entries ordered family, domain, repeat,
    homologous_superfamily, conserved_site, active_site, binding_site, ptm,
    then by accession; an absent location key means its default
    (representative false, model and score null, dc_status "CONTINUOUS").
    A protein InterPro knows but has no entries for gets entry_count 0; an
    accession InterPro does not know raises LookupError for the whole call."""
    accessions = [accessions] if isinstance(accessions, str) else list(accessions)
    _reject_blank(accessions=accessions, source_db=source_db)
    summaries = {}
    for acc in accessions:
        first = INTERPRO.send("GET", "/interpro/api/entry/{db}/protein/uniprot/{accession}/",
                              path={"db": source_db, "accession": acc},
                              query={"page_size": INTERPRO_PAGE_SIZE}, **INTERPRO_SEND)
        fetched = _interpro_walk(first, label=acc)
        summaries[acc] = _architecture_summary(acc, fetched["count"], fetched["results"])
    return {"summaries": summaries}


def _entry_row(row):
    md = row.get("metadata", row)
    out = {"accession": md.get("accession"), "name": md.get("name"),
           "type": md.get("type"), "source_database": md.get("source_database"),
           "integrated": md.get("integrated")}
    sigs = md.get("member_databases")
    if sigs:
        out["member_db_signatures"] = _member_signatures(sigs)
    go = _sorted_go(md.get("go_terms"))
    if go is not None:
        out["go_terms"] = go
    return out


def search_interpro_entries(query=None, entry_type=None, source_db="interpro", go_term=None):
    """Keyword search over InterPro or member-database entries, walked to the
    last page: GET /entry/{source_db}/?search=&type=&go_term=&page_size=200.
    query is a free-text keyword ("kinase"); entry_type one of family, domain,
    repeat, homologous_superfamily, conserved_site, active_site, binding_site,
    ptm; source_db "interpro" or a member database ("pfam", "smart",
    "prosite", "panther", "cdd"), where "pfam" is the Pfam family search;
    go_term a GO identifier ("GO:0004672"). One of query or go_term is
    required. Returns {count, results: [{accession, name, type,
    source_database, integrated, member_db_signatures?, go_terms?}]} sorted
    by accession; every match is fetched, with no cap."""
    _reject_blank(query=query, entry_type=entry_type, source_db=source_db, go_term=go_term)
    if query is None and go_term is None:
        raise ValueError("provide 'query' or 'go_term'")
    first = INTERPRO.send("GET", "/interpro/api/entry/{source_db}/", path={"source_db": source_db},
                          query={"search": query, "type": entry_type, "go_term": go_term,
                                 "page_size": INTERPRO_PAGE_SIZE}, **INTERPRO_SEND)
    fetched = _interpro_walk(first)
    rows = [_entry_row(r) for r in fetched["results"]]
    rows.sort(key=lambda r: r["accession"] or "")
    return {"count": fetched["count"], "results": rows}


def get_interpro_entry(accession):
    """Detail for an InterPro entry ("IPR011009") or Pfam family ("PF00069"),
    the route chosen by prefix: GET /entry/interpro/{IPR}/ or
    /entry/pfam/{PF}/. Returns {accession, name: {name, short}, type,
    source_database, integrated, hierarchy (InterPro's entry tree), set_info
    (a Pfam family's clan), member_db_signatures?, go_terms? (sorted by
    identifier), n_literature_refs?}. Unknown accessions raise LookupError."""
    _reject_blank(accession=accession)
    acc = _accession(accession)
    if acc.startswith("IPR"):
        resp = INTERPRO.send("GET", "/interpro/api/entry/interpro/{accession}/",
                             path={"accession": acc}, **INTERPRO_SEND)
    elif acc.startswith("PF"):
        resp = INTERPRO.send("GET", "/interpro/api/entry/pfam/{accession}/",
                             path={"accession": acc}, **INTERPRO_SEND)
    else:
        raise ValueError(f"unrecognized entry accession (want IPR... or PF...): {accession}")
    payload = _interpro_answer(resp)
    if payload is None:
        raise LookupError(f"empty response for entry {acc}")
    md = payload.get("metadata", {})
    name = md.get("name")
    if isinstance(name, dict):
        out_name = {"name": name.get("name"), "short": name.get("short")}
    else:
        out_name = {"name": name, "short": None}
    out = {"accession": md.get("accession"), "name": out_name,
           "type": md.get("type"), "source_database": md.get("source_database"),
           "integrated": md.get("integrated"), "hierarchy": md.get("hierarchy"),
           "set_info": md.get("set_info")}
    if md.get("member_databases"):
        out["member_db_signatures"] = _member_signatures(md.get("member_databases"))
    go = _sorted_go(md.get("go_terms"))
    if go is not None:
        out["go_terms"] = go
    if md.get("literature"):
        out["n_literature_refs"] = len(md["literature"])
    return out


def _name_text(name):
    return name.get("name") if isinstance(name, dict) else name


def search_pfam_clans(query=None):
    """Keyword search over Pfam clans (InterPro sets, accessions CL...):
    GET /set/pfam/?search=&page_size=200. A blank or absent query browses
    every clan (about 655). Returns {count, results: [{accession, name,
    source_database}]} sorted by accession; no match gives count 0."""
    q = query if isinstance(query, str) and query.strip() else None
    first = INTERPRO.send("GET", "/interpro/api/set/pfam/",
                          query={"search": q, "page_size": INTERPRO_PAGE_SIZE}, **INTERPRO_SEND)
    fetched = _interpro_walk(first)
    rows = []
    for r in fetched["results"]:
        md = r.get("metadata", r)
        rows.append({"accession": md.get("accession"), "name": _name_text(md.get("name")),
                     "source_database": md.get("source_database")})
    rows.sort(key=lambda r: r["accession"] or "")
    return {"count": fetched["count"], "results": rows}


def get_pfam_clan(clan_accession):
    """Pfam clan detail with its complete member-family list ("CL0016", the
    protein kinase clan): GET /set/pfam/{CL}/, members read from
    metadata.relationships.nodes. Returns {accession, name, source_database,
    member_count, members: [{accession, name, short_name, type}]} sorted by
    accession. An unknown clan raises LookupError."""
    _reject_blank(clan_accession=clan_accession)
    acc = _accession(clan_accession)
    payload = _interpro_answer(INTERPRO.send("GET", "/interpro/api/set/pfam/{clan}/",
                                             path={"clan": acc}, **INTERPRO_SEND))
    if payload is None:
        raise LookupError(f"empty response for clan {clan_accession}")
    md = payload.get("metadata", {})
    nodes = (md.get("relationships") or {}).get("nodes") or []
    members = sorted(({"accession": n.get("accession"), "name": n.get("name"),
                       "short_name": n.get("short_name"), "type": n.get("type")}
                      for n in nodes), key=lambda n: n["accession"] or "")
    return {"accession": md.get("accession"), "name": _name_text(md.get("name")),
            "source_database": md.get("source_database"),
            "member_count": len(members), "members": members}


def get_pfam_family_proteins(pfam_accession, reviewed_only=False, tax_id=None, count_only=False):
    """Member proteins of a Pfam family: GET /protein/{uniprot|reviewed}/entry/
    pfam/{PF}/?tax_id=&page_size=200, walked to the last page.
    reviewed_only keeps Swiss-Prot proteins; tax_id keeps one NCBI taxon
    (9606 for human); count_only sends one page_size=1 request and returns
    {count, results: None}, the right first call for any large family
    (PF00069 has over 1.5 million members unfiltered). Otherwise returns
    {count, results: [{accession, name, source_database, length, tax_id,
    organism}]} sorted by accession."""
    _reject_blank(pfam_accession=pfam_accession)
    db = "reviewed" if reviewed_only else "uniprot"
    path = {"db": db, "accession": _accession(pfam_accession)}
    tax = None if tax_id is None else str(tax_id)
    page_size = 1 if count_only else INTERPRO_PAGE_SIZE
    first = INTERPRO.send("GET", "/interpro/api/protein/{db}/entry/pfam/{accession}/", path=path,
                          query={"tax_id": tax, "page_size": page_size}, **INTERPRO_SEND)
    if count_only:
        return {"count": (_interpro_answer(first) or {}).get("count", 0), "results": None}
    fetched = _interpro_walk(first)
    rows = []
    for r in fetched["results"]:
        md = r.get("metadata", r)
        org = md.get("source_organism") or {}
        rows.append({"accession": md.get("accession"), "name": md.get("name"),
                     "source_database": md.get("source_database"),
                     "length": md.get("length"), "tax_id": org.get("taxId"),
                     "organism": org.get("scientificName")})
    rows.sort(key=lambda r: r["accession"] or "")
    return {"count": fetched["count"], "results": rows}


def get_pfam_family_proteomes(pfam_accession, count_only=True):
    """Proteomes containing members of a Pfam family: GET /proteome/uniprot/
    entry/pfam/{PF}/. count_only (the default) sends one page_size=1 request
    and returns {count, results: None}; that is the dependable product, since
    this route's cursor pagination is defective upstream (the last partial
    page answers HTTP 204), so a deep walk raises RuntimeError rather than
    return a partial list. With count_only=False on a small family:
    {count, results: [{accession, name, is_reference, taxonomy}]} sorted by
    accession."""
    _reject_blank(pfam_accession=pfam_accession)
    first = INTERPRO.send("GET", "/interpro/api/proteome/uniprot/entry/pfam/{accession}/",
                          path={"accession": _accession(pfam_accession)},
                          query={"page_size": 1 if count_only else INTERPRO_PAGE_SIZE},
                          **INTERPRO_SEND)
    if count_only:
        return {"count": (_interpro_answer(first) or {}).get("count", 0), "results": None}
    fetched = _interpro_walk(first)
    rows = []
    for r in fetched["results"]:
        md = r.get("metadata", r)
        rows.append({"accession": md.get("accession"), "name": md.get("name"),
                     "is_reference": md.get("is_reference"), "taxonomy": md.get("taxonomy")})
    rows.sort(key=lambda r: r["accession"] or "")
    return {"count": fetched["count"], "results": rows}

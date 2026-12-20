"""HTTP bindings for this skill: PubChem compounds, properties, bioassay
summaries, 2D similarity and GHS safety data (PUG REST and PUG-View). Standard
library only. Every request goes through PUBCHEM, made from the skill's own
copy of client.py, which kernel.py loads by its path before this file: it
paces, retries and sends only to the site that client.json and the egress
folder beside it declare. kernel.py imports the five public operations
(pubchem_search_compounds, pubchem_get_compounds, pubchem_similarity_search,
pubchem_get_bioassay_summary, pubchem_get_safety); every other name here is
internal."""

import re
import sys

from pubchem_skill_client import Client, HttpError, hold_back

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
PUBCHEM = Client("PubChem")
# PubChem's X-Throttling-Control header says how much of its request count and request time limits the caller's
# address has used, and how busy the service is. PubChem asks callers to slow down by the worst of the three.
LIMIT_KINDS = {"request count": "count", "request time": "time", "service": "service"}
LIMIT_STATES = ("none", "green", "yellow", "red", "black")  # from best to worst; none: the header doesn't say
LIMIT_SAID = re.compile(r"(Request Count|Request Time|Service) status: *(Green|Yellow|Red|Black)\b", re.I)
LIMITS_SEEN = {}  # the worst state of each kind in any answer since this file was loaded


def _heed_limits(headers):
    """After each answer: with request count or time at yellow, red or black, the next request waits 2, 4 or 8
    times the pace; with only the service at red or black, twice the pace. Prints the worst states seen to stderr,
    after the first answer and again whenever one gets worse."""
    said = {kind.lower(): LIMIT_STATES.index(state.lower())
            for kind, state in LIMIT_SAID.findall(headers.get("X-Throttling-Control") or "")}
    doublings = max(said.get("request count", 0), said.get("request time", 0)) - LIMIT_STATES.index("green")
    if said.get("service", 0) >= LIMIT_STATES.index("red"):
        doublings = max(doublings, 1)
    if doublings > 0:
        hold_back(PUBCHEM.host, PUBCHEM.pace * 2 ** doublings, PUBCHEM.pace)
    worst = {kind: max(said.get(kind, 0), LIMITS_SEEN.get(kind, 0)) for kind in LIMIT_KINDS}
    if worst != LIMITS_SEEN:
        LIMITS_SEEN.update(worst)
        try:  # Fixed words alone, so that the line can be counted by its words and holds nothing of the site's.
            sys.stderr.write("pubchem_limits: " + ", ".join(
                f"{word} {LIMIT_STATES[worst[kind]]}" for kind, word in LIMIT_KINDS.items()) + ".\n")
        except (AttributeError, OSError, ValueError):
            pass  # a stderr that is closed or missing loses the line, never the answer


def _once_heeding_limits(*args, once=PUBCHEM.once, **kwargs):
    status, headers, body = once(*args, **kwargs)
    _heed_limits(headers)
    return status, headers, body


PUBCHEM.once = _once_heeding_limits  # every try's answer passes here, whatever its status
# Identification sent as tool= on every PubChem request (NCBI etiquette);
# no e-mail parameter is sent.
PUBCHEM_TOOL = "ClaudeScience-chemistry"
# What every request hands PUBCHEM.send: a 404 comes back for _pug_payload to read. A POST here
# only looks records up: repeatable=True.
PUG_SEND = {"ok": (200, 404)}


def _cap(rows, cap):
    """(rows[:cap], truncated); a negative cap means nothing, never a slice
    from the end."""
    cap = max(0, int(cap))
    return (rows[:cap], True) if len(rows) > cap else (rows, False)


# ------------------------------------------------------------------- PubChem

# The 2025 PUG REST property names: SMILES is the full (isomeric) SMILES,
# ConnectivitySMILES the stereo-stripped one (formerly CanonicalSMILES).
PROPERTY_LIST = ("MolecularFormula,MolecularWeight,SMILES,ConnectivitySMILES,InChI,"
                 "InChIKey,IUPACName,XLogP,ExactMass,TPSA,Charge,HBondDonorCount,"
                 "HBondAcceptorCount,RotatableBondCount,HeavyAtomCount")
SEARCH_NAMESPACES = ("name", "smiles", "inchikey", "cid")
GHS_HEADING = "GHS Classification"


def _pug_payload(response):
    """The JSON payload of a PUG REST or PUG-View answer, or None when PubChem
    answers 404 with a Fault object that holds a Code, such as PUGREST.NotFound
    or PUGVIEW.NotFound. Any other 404, such as an outage page, says nothing
    about the record, and raises HttpError."""
    if response.status == 404:
        try:
            body = response.json()
        except RuntimeError:
            body = None
        fault = body.get("Fault") if isinstance(body, dict) else None
        if isinstance(fault, dict) and fault.get("Code"):
            return None
        raise HttpError(f"{response.method} {response.shown} -> HTTP 404: "
                        f"{response.text()[:300]!r}", response.status, response.headers,
                        response.body, response.url, response.shown)
    return response.json()


def _pubchem_properties(cids):
    """Computed properties for a batch of CIDs in one POST; unknown CIDs are
    absent ([] when all are unknown)."""
    if not cids:
        return []
    payload = _pug_payload(PUBCHEM.send(
        "POST", "/rest/pug/compound/cid/property/{property_list}/JSON", repeatable=True,
        path={"property_list": PROPERTY_LIST}, query={"tool": PUBCHEM_TOOL},
        form={"cid": ",".join(str(c) for c in cids)}, **PUG_SEND))
    if payload is None:
        return []
    records = list(payload.get("PropertyTable", {}).get("Properties", []))
    for rec in records:
        for key in ("MolecularWeight", "ExactMass"):  # sent as text, which sorts wrongly
            if rec.get(key):
                rec[key] = float(rec[key])
    return records


def _pubchem_synonyms(cids):
    """Synonym lists for a batch of CIDs in one POST, keyed by CID."""
    if not cids:
        return {}
    payload = _pug_payload(PUBCHEM.send(
        "POST", "/rest/pug/compound/cid/synonyms/JSON", repeatable=True,
        query={"tool": PUBCHEM_TOOL}, form={"cid": ",".join(str(c) for c in cids)}, **PUG_SEND))
    out = {}
    for info in (payload or {}).get("InformationList", {}).get("Information", []):
        out[int(info["CID"])] = list(info.get("Synonym", []))
    return out


def pubchem_search_compounds(query, namespace="name", max_cids=25, with_properties=True):
    """Resolve a chemical identifier to PubChem CIDs: POST
    /rest/pug/compound/{namespace}/cids/JSON with the identifier as form data,
    so slashes, '#' and '+' travel intact. namespace is "name" (PubChem's
    synonym index: chemical and brand names, CAS numbers), "smiles",
    "inchikey" or "cid". max_cids caps the returned CIDs (1-100); with
    with_properties one more POST fetches the PROPERTY_LIST properties for
    the capped CIDs. Returns {query, namespace, n_cids_total, truncated, cids,
    properties: [{CID, MolecularFormula, MolecularWeight, SMILES (isomeric),
    ConnectivitySMILES (stereo-stripped), InChI, InChIKey, IUPACName, XLogP,
    ExactMass, TPSA, Charge, HBondDonorCount, HBondAcceptorCount,
    RotatableBondCount, HeavyAtomCount}]}; cids is [] when nothing matches."""
    if not (1 <= max_cids <= 100):
        raise ValueError("max_cids must be in [1, 100]")
    if namespace not in SEARCH_NAMESPACES:
        raise ValueError(f"namespace must be one of {SEARCH_NAMESPACES}")
    if not isinstance(query, str) or not query.strip():
        raise ValueError("query must be non-empty")
    form = {namespace: query.strip()}
    if namespace == "name":
        r = PUBCHEM.send("POST", "/rest/pug/compound/name/cids/JSON", repeatable=True,
                         query={"tool": PUBCHEM_TOOL}, form=form, **PUG_SEND)
    elif namespace == "smiles":
        r = PUBCHEM.send("POST", "/rest/pug/compound/smiles/cids/JSON", repeatable=True,
                         query={"tool": PUBCHEM_TOOL}, form=form, **PUG_SEND)
    elif namespace == "inchikey":
        r = PUBCHEM.send("POST", "/rest/pug/compound/inchikey/cids/JSON", repeatable=True,
                         query={"tool": PUBCHEM_TOOL}, form=form, **PUG_SEND)
    else:
        r = PUBCHEM.send("POST", "/rest/pug/compound/cid/cids/JSON", repeatable=True,
                         query={"tool": PUBCHEM_TOOL}, form=form, **PUG_SEND)
    payload = _pug_payload(r)
    # CIDs start at 1, so a 0 in the list is no match.
    cids = [c for c in (payload or {}).get("IdentifierList", {}).get("CID", []) if c]
    capped, truncated = _cap(cids, max_cids)
    props = _pubchem_properties(capped) if (with_properties and capped) else []
    return {"query": query, "namespace": namespace, "n_cids_total": len(cids),
            "truncated": truncated, "cids": capped, "properties": props}


def pubchem_get_compounds(cids, include_synonyms=False, max_synonyms=30):
    """Property records for 1-50 PubChem CIDs in one POST to
    /rest/pug/compound/cid/property/{PROPERTY_LIST}/JSON (form cid=1,2,...),
    plus one POST to /compound/cid/synonyms/JSON when include_synonyms, each
    record's synonyms capped at max_synonyms with n_synonyms_total and
    synonyms_truncated. Repeated CIDs collapse to one record and are listed
    under duplicates; CIDs PubChem does not know are listed under not_found.
    Returns {n_requested, duplicates, records: [property dicts as in
    pubchem_search_compounds], not_found}."""
    if isinstance(cids, (str, bytes)) or not hasattr(cids, "__iter__"):
        cids = [cids]
    cids = list(cids)
    if not cids:
        raise ValueError("cids must be non-empty")
    if len(cids) > 50:
        raise ValueError("at most 50 CIDs per call")
    cids = [int(c) for c in cids]
    unique = list(dict.fromkeys(cids))
    duplicates = list(dict.fromkeys(c for c in cids if cids.count(c) > 1))
    by_cid = {int(r["CID"]): dict(r) for r in _pubchem_properties(unique)}
    if include_synonyms:
        syn_by_cid = _pubchem_synonyms(unique)
        for cid, rec in by_cid.items():
            syns = syn_by_cid.get(cid, [])
            capped, truncated = _cap(syns, max_synonyms)
            rec["synonyms"] = capped
            rec["n_synonyms_total"] = len(syns)
            rec["synonyms_truncated"] = truncated
    return {"n_requested": len(cids), "duplicates": duplicates,
            "records": [by_cid[c] for c in unique if c in by_cid],
            "not_found": [c for c in unique if c not in by_cid]}


def pubchem_similarity_search(smiles, threshold=90, max_records=50, with_properties=False):
    """2D Tanimoto similarity search over PubChem by the synchronous
    fastsimilarity_2d route: POST /rest/pug/compound/fastsimilarity_2d/smiles/
    cids/JSON?Threshold={threshold}&MaxRecords={max_records} with the SMILES
    as form data. threshold is a percentage (1-100, default 90); max_records
    (1-200) caps hits at PubChem, which reports no total, so may_be_truncated
    is True exactly when the cap was filled. with_properties fetches properties
    for the first 10 hits. Returns {smiles, threshold, n_cids,
    may_be_truncated, cids (PubChem's relevance order; usually the query
    compound first), properties}."""
    if not (1 <= max_records <= 200):
        raise ValueError("max_records must be in [1, 200]")
    if not isinstance(smiles, str) or not smiles.strip():
        raise ValueError("smiles must be non-empty")
    if not (0 < threshold <= 100):
        raise ValueError("threshold must be in (0, 100]")
    if threshold < 1:
        # a Tanimoto fraction (0.9) would be sent as Threshold=0; refuse it
        raise ValueError(f"threshold is a percentage in [1, 100], not a fraction: {threshold!r}")
    payload = _pug_payload(PUBCHEM.send(
        "POST", "/rest/pug/compound/fastsimilarity_2d/smiles/cids/JSON", repeatable=True,
        query={"tool": PUBCHEM_TOOL, "Threshold": int(threshold), "MaxRecords": int(max_records)},
        form={"smiles": smiles.strip()}, **PUG_SEND))
    cids = [] if payload is None else list(payload.get("IdentifierList", {}).get("CID", []))
    props = _pubchem_properties(cids[:10]) if (with_properties and cids) else []
    return {"smiles": smiles, "threshold": threshold, "n_cids": len(cids),
            "may_be_truncated": len(cids) >= max_records, "cids": cids,
            "properties": props}


def pubchem_get_bioassay_summary(cid, active_only=False, max_rows=100):
    """Bioassay summary rows for one CID: GET
    /rest/pug/compound/cid/{cid}/assaysummary/JSON. Each row maps PubChem's
    Table column names to cells; active_only keeps rows whose "Activity
    Outcome" is "Active" before the cap, so n_rows_total and n_assays_total
    (distinct AIDs; one assay can have several rows) count the filtered rows.
    max_rows is 1-1000. Returns {cid, active_only, n_rows_total,
    n_assays_total, truncated, rows}; rows is [] for a compound with no assay
    data."""
    if not (1 <= max_rows <= 1000):
        raise ValueError("max_rows must be in [1, 1000]")
    cid = int(cid)
    payload = _pug_payload(PUBCHEM.send(
        "GET", "/rest/pug/compound/cid/{cid}/assaysummary/JSON", path={"cid": cid},
        query={"tool": PUBCHEM_TOOL}, **PUG_SEND))
    table = (payload or {}).get("Table", {})
    columns = table.get("Columns", {}).get("Column", [])
    rows = [{col: cell for col, cell in zip(columns, row.get("Cell", []))}
            for row in table.get("Row", [])]
    if active_only:
        rows = [r for r in rows if r.get("Activity Outcome") == "Active"]
    capped, truncated = _cap(rows, max_rows)
    return {"cid": cid, "active_only": active_only, "n_rows_total": len(rows),
            "n_assays_total": len({r.get("AID") for r in rows}),
            "truncated": truncated, "rows": capped}


def _find_section(sections, heading):
    for sec in sections:
        if sec.get("TOCHeading") == heading:
            return sec
        found = _find_section(sec.get("Section", []), heading)
        if found is not None:
            return found
    return None


def _add_unique(acc, item):
    if item and item not in acc:
        acc.append(item)


def pubchem_get_safety(cid):
    """GHS classification for one CID from PUG-View: GET
    /rest/pug_view/data/compound/{cid}/JSON?heading=GHS%20Classification,
    aggregated across every source PubChem indexes. Returns {cid, found,
    ghs}; ghs is None when the compound has no GHS section, else {cid,
    record_title, signals (such as "Danger"), pictograms (such as
    "Flammable"), hazard_statements (H-code text, some with its percentage
    of the company reports that give any hazard code; notes says how many
    reports, if any, find that the compound meets no GHS criteria),
    precautionary_statement_codes, notes, n_source_references}."""
    cid = int(cid)
    payload = _pug_payload(PUBCHEM.send(
        "GET", "/rest/pug_view/data/compound/{cid}/JSON", path={"cid": cid},
        query={"tool": PUBCHEM_TOOL, "heading": GHS_HEADING}, **PUG_SEND))
    record = (payload or {}).get("Record", {})
    section = _find_section(record.get("Section", []), GHS_HEADING)
    if payload is None or section is None:
        return {"cid": cid, "found": False, "ghs": None}
    signals, pictograms, hazards, precautionary, notes = [], [], [], [], []
    for info in section.get("Information", []):
        name = info.get("Name", "")
        strings = info.get("Value", {}).get("StringWithMarkup", [])
        if name == "Signal":
            for s in strings:
                _add_unique(signals, s.get("String", "").strip())
        elif name == "Pictogram(s)":
            for s in strings:
                for markup in s.get("Markup", []):
                    _add_unique(pictograms, markup.get("Extra", "").strip())
        elif name == "GHS Hazard Statements":
            for s in strings:
                _add_unique(hazards, s.get("String", "").strip())
        elif name == "Precautionary Statement Codes":
            for s in strings:
                _add_unique(precautionary, s.get("String", "").strip())
        elif name == "Note":
            for s in strings:
                _add_unique(notes, s.get("String", "").strip())
    ghs = {"cid": cid, "record_title": record.get("RecordTitle"),
           "signals": signals, "pictograms": pictograms,
           "hazard_statements": hazards,
           "precautionary_statement_codes": precautionary, "notes": notes,
           "n_source_references": len(record.get("Reference", []))}
    return {"cid": cid, "found": True, "ghs": ghs}

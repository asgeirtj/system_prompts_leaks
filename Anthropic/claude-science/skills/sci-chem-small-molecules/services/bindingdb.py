"""HTTP bindings for this skill: BindingDB affinities by target or by
compound. Standard library only. Every request goes through BINDINGDB, made
from the skill's own copy of client.py, which kernel.py loads by its path
before this file: it paces, retries and sends only to the site that client.json
and the egress folder beside it declare. kernel.py imports the two public
operations (bindingdb_ligands_by_target, bindingdb_targets_by_compound); every
other name here is internal."""

import collections
import json
import re

from bindingdb_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
BINDINGDB = Client("BindingDB")


def _cap(rows, cap):
    """(rows[:cap], truncated); a negative cap means nothing, never a slice
    from the end."""
    cap = max(0, int(cap))
    return (rows[:cap], True) if len(rows) > cap else (rows, False)


# ----------------------------------------------------------------- BindingDB

AFFINITY_TYPES = ("Ki", "Kd", "IC50", "EC50")
_UNIPROT_RE = re.compile(
    r"^[OPQ][0-9][A-Z0-9]{3}[0-9]$|^[A-NR-Z][0-9]([A-Z][A-Z0-9]{2}[0-9]){1,2}$",
    re.IGNORECASE)


def _as_str(value):
    return "" if value is None else str(value).strip()


def _affinity_sort_key(affinity):
    """Sort key for affinity strings such as "10000", ">133000", "<0.5": by
    number, with every ">" value (a lower bound) after the rest, then those
    that hold no number."""
    m = re.search(r"[\d.]+(?:[eE][+-]?\d+)?", affinity or "")
    try:
        return (affinity.startswith(">"), float(m.group(0))) if m else (True, float("inf"))
    except ValueError:
        return (True, float("inf"))


def _bindingdb_root(response, route):
    """The value under the single, route-specific root key of one answer (the
    spelling varies, so it is never named). A zero-hit query is well-formed
    JSON with an empty affinities list; an empty body, non-JSON text or another
    shape raises RuntimeError."""
    text = response.text().strip()
    if not text:
        raise RuntimeError(f"empty response body from {route}: a route failure at "
                           "BindingDB (zero-hit queries return JSON with an empty "
                           "affinities list)")
    try:
        payload = json.loads(text)
    except (ValueError, RecursionError) as exc:  # RecursionError: a body nested a thousand deep
        raise RuntimeError(f"non-JSON response from {route}: {text[:200]!r}") from exc
    if not isinstance(payload, dict) or len(payload) != 1:
        raise RuntimeError(f"unexpected response shape from {route}: {str(payload)[:200]!r}")
    return next(iter(payload.values()))


def bindingdb_ligands_by_target(uniprot, affinity_cutoff_nm=10000, max_rows=100,
                                affinity_type=None):
    """Measured affinities (Ki, Kd, IC50, EC50) of every BindingDB ligand for
    one UniProt target: GET /rest/getLigandsByUniprots?uniprot=&cutoff=
    {affinity_cutoff_nm}&code=0&response=application/json. affinity_cutoff_nm
    (1-10,000,000; default 10000 = 10 uM) keeps measurements at or below that
    many nM; max_rows (1-1000) caps the returned rows after the whole set is
    downloaded, so n_rows_total is the true count; affinity_type ("Ki", "Kd",
    "IC50" or "EC50") keeps that type alone, before the cap. Returns {uniprot
    (upper-cased), affinity_cutoff_nm, affinity_type, n_rows_by_type ({type:
    rows}, of every type), n_rows_total, truncated, rows: [{target_name,
    monomer_id (BindingDB's ligand id), smiles, affinity_type, affinity (a
    string in nM that may carry > or <), pmid, doi}]} sorted by affinity_type,
    then numeric affinity ascending with > values last, then monomer_id, so a
    truncated list can lack whole types; no hits give n_rows_total 0."""
    if not (1 <= max_rows <= 1000):
        raise ValueError("max_rows must be in [1, 1000]")
    uniprot = str(uniprot).strip().upper()
    if not _UNIPROT_RE.match(uniprot):
        raise ValueError(f"not a UniProt accession: {uniprot!r}")
    if not (1 <= affinity_cutoff_nm <= 10_000_000):
        raise ValueError("affinity_cutoff_nm must be in [1, 10000000]")
    if affinity_type is not None and affinity_type not in AFFINITY_TYPES:
        raise ValueError(f"affinity_type must be one of {AFFINITY_TYPES}")
    root = _bindingdb_root(
        BINDINGDB.send("GET", "/rest/getLigandsByUniprots",
                       query={"uniprot": uniprot, "cutoff": int(affinity_cutoff_nm), "code": 0,
                              "response": "application/json"}),
        "getLigandsByUniprots")
    rows = []
    for raw in (root.get("affinities", []) if isinstance(root, dict) else []) or []:
        rows.append({"target_name": raw.get("query"),
                     "monomer_id": _as_str(raw.get("monomerid")),
                     "smiles": raw.get("smile"), "affinity_type": raw.get("affinity_type"),
                     "affinity": _as_str(raw.get("affinity")),
                     "pmid": _as_str(raw.get("pmid")) or None, "doi": raw.get("doi") or None})
    rows.sort(key=lambda r: (r["affinity_type"] or "", _affinity_sort_key(r["affinity"]),
                             r["monomer_id"] or ""))
    by_type = dict(collections.Counter(r["affinity_type"] for r in rows))
    if affinity_type is not None:
        rows = [r for r in rows if r["affinity_type"] == affinity_type]
    capped, truncated = _cap(rows, max_rows)
    return {"uniprot": uniprot, "affinity_cutoff_nm": int(affinity_cutoff_nm),
            "affinity_type": affinity_type, "n_rows_by_type": by_type,
            "n_rows_total": len(rows), "truncated": truncated, "rows": capped}


def bindingdb_targets_by_compound(smiles, similarity=0.85, max_rows=100):
    """Targets with measured affinities for compounds 2D-similar to a SMILES:
    GET /rest/getTargetByCompound?smiles=&cutoff={similarity}&response=
    application/json. similarity is a Tanimoto fraction (0.5-1.0; 1.0 = this
    structure only); max_rows (1-1000) caps rows after the whole set is
    downloaded. Returns {smiles, similarity, api_hit_count (BindingDB's count
    of matching compounds; rows are per measurement, several per compound),
    n_rows_by_target ({target_name: rows}, before the cap), n_rows_total,
    truncated, rows: [{monomer_id, smiles (the matched analog), ligand_name,
    target_name, species, affinity_type, affinity (a string in nM that may
    carry > or <), tanimoto}]} sorted by numeric affinity ascending with >
    values last, then target_name, affinity_type, monomer_id, so a truncated
    list can lack whole targets; no hits give n_rows_total 0."""
    if not (1 <= max_rows <= 1000):
        raise ValueError("max_rows must be in [1, 1000]")
    if not isinstance(smiles, str) or not smiles.strip():
        raise ValueError("smiles must be non-empty")
    if not (0.5 <= similarity <= 1.0):
        raise ValueError("similarity must be in [0.5, 1.0]")
    root = _bindingdb_root(
        BINDINGDB.send("GET", "/rest/getTargetByCompound",
                       query={"smiles": smiles.strip(), "cutoff": similarity,
                              "response": "application/json"}),
        "getTargetByCompound")
    root = root if isinstance(root, dict) else {}
    rows = []
    for raw in root.get("bdb.affinities", []) or []:
        rows.append({"monomer_id": _as_str(raw.get("bdb.monomerid")),
                     "smiles": raw.get("bdb.smiles"), "ligand_name": raw.get("bdb.inhibitor"),
                     "target_name": raw.get("bdb.target"), "species": raw.get("bdb.species"),
                     "affinity_type": raw.get("bdb.affinity_type"),
                     "affinity": _as_str(raw.get("bdb.affinity")),
                     "tanimoto": _as_str(raw.get("bdb.tanimoto")) or None})
    rows.sort(key=lambda r: (_affinity_sort_key(r["affinity"]), r["target_name"] or "",
                             r["affinity_type"] or "", r["monomer_id"] or ""))
    by_target = dict(collections.Counter(r["target_name"] for r in rows))
    hit = root.get("bdb.hit")
    capped, truncated = _cap(rows, max_rows)
    return {"smiles": smiles, "similarity": similarity,
            "api_hit_count": int(hit) if _as_str(hit).isdigit() else None,
            "n_rows_by_target": by_target, "n_rows_total": len(rows),
            "truncated": truncated, "rows": capped}

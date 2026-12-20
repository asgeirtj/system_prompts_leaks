"""HTTP bindings for this skill: Rfam families with their seed alignments,
covariance models, trees, sequence regions and structure mappings, and
accessions to ids and back. Standard library only. Every request goes through
RFAM, made from the skill's own copy of client.py, which kernel.py loads by its
path before this file: it paces, retries and sends only to the site that
client.json and the egress folder beside it declare. kernel.py imports the
eight public operations (accession_to_id, get_covariance_model, get_family,
get_seed_alignment, get_sequence_regions, get_structure_mapping, get_tree,
id_to_accession); every other name here is internal. Rfam's sequence search has
no helper here (the manifest marks search_sequence withheld), and every request
these helpers make is a GET."""

import os
import re

from rfam_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py (what it
# leaves out takes client.py's defaults).
RFAM = Client("Rfam")
# What every request hands RFAM.send: a 404 comes back for rfam_found to read. No Accept header:
# each route takes its content type in the query.
RFAM_SEND = {"ok": (200, 404)}
RFAM_TEXT = {"content-type": "text/plain"}
RFAM_JSON = {"content-type": "application/json"}
RFAM_REGION_COLUMNS = ("sequence_accession", "bits_score", "region_start", "region_end",
                       "sequence_description", "species", "ncbi_tax_id")


def rfam_found(response, family):
    """response, for its .text() or .json(); LookupError for the 404 that
    RFAM_SEND lets through."""
    if response.status == 404:
        raise LookupError(f"Rfam has no family {family!r} (404 for {response.shown})")
    return response


def rfam_write(text, out_path, default_name):
    """Write text to out_path, default ./rfam/{default_name}; return (abspath, size_bytes)."""
    path = out_path or os.path.join("rfam", re.sub(r"[^\w.-]", "_", default_name))
    if os.path.dirname(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)
    return os.path.abspath(path), len(text.encode("utf-8"))


def get_family(family):
    """Record for an accession ("RF00005") or a name ("tRNA"); Rfam resolves
    either. Returns {rfam_acc, rfam_id, description, comment, clan_acc,
    clan_id, rna_type, structure_source, num_seed, num_full, num_species
    (int or None), gathering_cutoff (float or None), release_number,
    release_date}."""
    payload = rfam_found(RFAM.send("GET", "/family/{family}", path={"family": family},
                                   query=RFAM_JSON, **RFAM_SEND),
                         family).json()
    rfam = payload.get("rfam", payload)
    cur, clan, rel = rfam.get("curation") or {}, rfam.get("clan") or {}, rfam.get("release") or {}
    thr = (rfam.get("cm") or {}).get("threshold")
    rec = {"rfam_acc": rfam.get("acc"), "rfam_id": rfam.get("id"),
           "description": rfam.get("description"), "comment": rfam.get("comment"),
           "clan_acc": clan.get("acc"), "clan_id": clan.get("id"),
           "rna_type": cur.get("type"), "structure_source": cur.get("structure_source"),
           "num_seed": cur.get("num_seed"), "num_full": cur.get("num_full"),
           "num_species": cur.get("num_species"),
           "gathering_cutoff": thr.get("gathering") if isinstance(thr, dict) else cur.get("ga"),
           "release_number": rel.get("number"), "release_date": rel.get("date")}
    for key, kind in (("num_seed", int), ("num_full", int), ("num_species", int),
                      ("gathering_cutoff", float)):
        try:
            rec[key] = None if rec[key] is None else kind(rec[key])
        except (TypeError, ValueError):
            rec[key] = None
    return rec


def get_seed_alignment(family, fmt="stockholm", out_path=None):
    """Seed alignment written to a file. fmt "stockholm" keeps the #=GC SS_cons
    consensus-structure line (default ./rfam/{family}.seed.sto); "fasta" is
    aligned, gapped FASTA (./rfam/{family}.seed.aligned.fa). Returns {family, format,
    path, size_bytes, num_sequences, sequence_names}."""
    if fmt == "stockholm":
        text = rfam_found(RFAM.send("GET", "/family/{family}/alignment", path={"family": family},
                                    query=RFAM_TEXT, **RFAM_SEND), family).text()
        names = list(dict.fromkeys(ln.split(None, 1)[0] for ln in text.splitlines()
                                   if ln.strip() and not ln.startswith(("#", "//"))))
    elif fmt == "fasta":
        text = rfam_found(RFAM.send("GET", "/family/{family}/alignment/fasta",
                                    path={"family": family},
                                    query=RFAM_TEXT, **RFAM_SEND), family).text()
        names = [ln[1:].split(None, 1)[0] for ln in text.splitlines() if ln.startswith(">")]
    else:
        raise ValueError(f"unsupported alignment format {fmt!r}; use 'stockholm' or 'fasta'")
    suffix = "seed.sto" if fmt == "stockholm" else "seed.aligned.fa"
    path, size = rfam_write(text, out_path, f"{family}.{suffix}")
    return {"family": family, "format": fmt, "path": path, "size_bytes": size,
            "num_sequences": len(names), "sequence_names": names}


def get_covariance_model(family, out_path=None):
    """Infernal 1.1 covariance model written to a file (default
    ./rfam/{family}.cm), ready for cmsearch or cmscan. Returns {family, path,
    size_bytes, header}; header holds whichever of NAME, ACC, DESC, STATES,
    NODES, CLEN, W, ALPH, GA, TC, NC precede the "CM" line, with STATES,
    NODES, CLEN, W as int and the GA, TC, NC bit-score cutoffs as float
    (None if one does not parse)."""
    text = rfam_found(RFAM.send("GET", "/family/{family}/cm", path={"family": family},
                                query=RFAM_TEXT, **RFAM_SEND), family).text()
    wanted = ("NAME", "ACC", "DESC", "STATES", "NODES", "CLEN", "W", "ALPH", "GA", "TC", "NC")
    header = {}
    for line in text.splitlines():
        if line.strip() == "CM":
            break
        parts = line.split(None, 1)
        if len(parts) == 2 and parts[0] in wanted and parts[0] not in header:
            kind = (int if parts[0] in ("STATES", "NODES", "CLEN", "W")
                    else float if parts[0] in ("GA", "TC", "NC") else str)
            try:
                header[parts[0]] = kind(parts[1].strip())
            except ValueError:
                header[parts[0]] = None
    path, size = rfam_write(text, out_path, f"{family}.cm")
    return {"family": family, "path": path, "size_bytes": size, "header": header}


def get_tree(family):
    """Seed phylogenetic tree as NHX/Newick text. Returns {family, num_leaf_labels, tree}."""
    text = rfam_found(RFAM.send("GET", "/family/{family}/tree", path={"family": family},
                                query=RFAM_TEXT, **RFAM_SEND), family).text()
    leaves = len(re.findall(r"[(,][^(),:]+:", text)) if ":" in text else 0
    return {"family": family, "num_leaf_labels": leaves, "tree": text}


def get_sequence_regions(family):
    """Every region of the family's full alignment across sequence databases;
    no pagination, and Rfam answers 403 for its largest families (RF00005
    has about 5.3 million regions), so read get_family(...)["num_full"] first.
    Returns {family, declared_count (the server's "# found N regions" line, or
    None), num_regions, regions: [{sequence_accession, bits_score (float),
    region_start, region_end (int), sequence_description, species,
    ncbi_tax_id (int)}] in server order}; a numeric field that does not
    parse comes back None."""
    declared, rows = None, []
    casts = {"bits_score": float, "region_start": int, "region_end": int, "ncbi_tax_id": int}
    text = rfam_found(RFAM.send("GET", "/family/{family}/regions", path={"family": family},
                                query=RFAM_TEXT, **RFAM_SEND), family).text()
    for line in text.splitlines():
        if line.startswith("#"):
            low = line.lower()
            digits = [tok for tok in line.split() if tok.isdigit()]
            if "found" in low and "region" in low and digits:
                declared = int(digits[0])
        elif line.strip():
            row = dict(zip(RFAM_REGION_COLUMNS, line.split("\t")))
            for key, kind in casts.items():
                try:
                    row[key] = kind(row[key])
                except (KeyError, TypeError, ValueError):
                    row[key] = None
            rows.append(row)
    return {"family": family, "declared_count": declared, "num_regions": len(rows), "regions": rows}


def get_structure_mapping(family):
    """PDB residue-level mappings. Returns {family, num_mappings, num_pdb_ids,
    pdb_ids (sorted, unique), mapping}; mapping is Rfam's rows (pdb_id, chain,
    pdb_start, pdb_end, seq_start, seq_end, cm_start, cm_end and whatever else
    Rfam sends) sorted by (pdb_id, chain, pdb_start, pdb_end, cm_start),
    because Rfam's own row order changes between calls."""
    payload = rfam_found(RFAM.send("GET", "/family/{family}/structures", path={"family": family},
                                   query=RFAM_JSON, **RFAM_SEND),
                         family).json()
    rows = sorted(payload.get("mapping") or [], key=lambda m: (
        str(m.get("pdb_id")), str(m.get("chain")), int(m.get("pdb_start") or 0),
        int(m.get("pdb_end") or 0), int(m.get("cm_start") or 0)))
    pdb_ids = sorted({str(m.get("pdb_id")) for m in rows})
    return {"family": family, "num_mappings": len(rows), "num_pdb_ids": len(pdb_ids),
            "pdb_ids": pdb_ids, "mapping": rows}


def accession_to_id(accession):
    """RF00005 -> "tRNA". Returns {accession, rfam_id}."""
    text = rfam_found(RFAM.send("GET", "/family/{family}/id", path={"family": accession},
                                query=RFAM_TEXT, **RFAM_SEND), accession).text()
    return {"accession": accession, "rfam_id": text.strip()}


def id_to_accession(family_id):
    """"tRNA" -> RF00005. Returns {rfam_id, accession}; raises LookupError when
    Rfam's answer is not an RF accession."""
    text = rfam_found(RFAM.send("GET", "/family/{family}/acc", path={"family": family_id},
                                query=RFAM_TEXT, **RFAM_SEND), family_id).text().strip()
    if not re.match(r"^RF\d{5}$", text):
        raise LookupError(f"Rfam resolved no accession for {family_id!r}")
    return {"rfam_id": family_id, "accession": text}

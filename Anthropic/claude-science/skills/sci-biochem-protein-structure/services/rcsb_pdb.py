"""HTTP bindings for this skill: RCSB PDB search, entry, entity and ligand
records from its data service, and one coordinate file at a time from its file
service. Standard library only. Every request goes through PDB_SEARCH, PDB_DATA
or PDB_FILES, made from the skill's own copy of client.py, which kernel.py loads
by its path before this file: it paces, retries and sends only to the sites that
client.json and the egress folder beside it declare. kernel.py imports the five
public operations (pdb_search_structures, pdb_get_structures, pdb_get_entities,
pdb_get_ligands, pdb_download_structure); every other name here is internal."""

import os
import re
import stat
import tempfile

from rcsb_pdb_skill_client import Client, HttpError

# Each site's host, pace, timeout and tries are data: client.json, beside client.py.
PDB_SEARCH = Client("RCSB PDB Search API")
PDB_DATA = Client("RCSB PDB Data API")
PDB_FILES = Client("RCSB PDB Files")
# What every GET hands PDB_DATA.send: JSON is asked for; a 404 comes back for _pdb_found to read.
PDB_DATA_SEND = {"headers": {"Accept": "application/json"}, "ok": (200, 404)}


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


# ------------------------------------------------------------------ RCSB PDB

PDB_MAX_IDS = 25
PDB_PAGE_ROWS = 100
PDB_MAX_ROWS = 1000
PDB_EXPERIMENTAL_METHODS = (
    "ELECTRON CRYSTALLOGRAPHY", "ELECTRON MICROSCOPY", "EPR", "FIBER DIFFRACTION",
    "FLUORESCENCE TRANSFER", "INFRARED SPECTROSCOPY", "NEUTRON DIFFRACTION",
    "POWDER DIFFRACTION", "SOLID-STATE NMR", "SOLUTION NMR", "SOLUTION SCATTERING",
    "THEORETICAL MODEL", "X-RAY DIFFRACTION",
)


def _pdb_found(r):
    """A data-API answer: its JSON, or None on HTTP 404."""
    return None if r.status == 404 else r.json()


def _pdb_entry_or_raise(pdb_id):
    entry = _pdb_found(PDB_DATA.send("GET", "/rest/v1/core/entry/{entry_id}", path={"entry_id": pdb_id},
                                     **PDB_DATA_SEND))
    if entry is None:
        raise LookupError(f"PDB entry not found: {pdb_id}")
    return entry


def _text_node(attribute, operator, value):
    return {"type": "terminal", "service": "text",
            "parameters": {"attribute": attribute, "operator": operator, "value": value}}


def _pdb_query(text, organism, taxonomy_id, uniprot_accession, experimental_method,
               max_resolution_angstrom, ligand_comp_id):
    nodes = []
    if text:
        nodes.append({"type": "terminal", "service": "full_text", "parameters": {"value": text}})
    if organism:
        nodes.append(_text_node("rcsb_entity_source_organism.taxonomy_lineage.name", "exact_match", organism))
    if taxonomy_id is not None:
        nodes.append(_text_node("rcsb_entity_source_organism.ncbi_taxonomy_id", "equals", int(taxonomy_id)))
    if uniprot_accession:
        base = "rcsb_polymer_entity_container_identifiers.reference_sequence_identifiers."
        nodes.append(_text_node(base + "database_accession", "exact_match", uniprot_accession))
        nodes.append(_text_node(base + "database_name", "exact_match", "UniProt"))
    if experimental_method:
        method = experimental_method.upper()
        if method not in PDB_EXPERIMENTAL_METHODS:
            raise ValueError(f"unknown experimental_method {experimental_method!r}; "
                             f"one of: {', '.join(PDB_EXPERIMENTAL_METHODS)}")
        nodes.append(_text_node("exptl.method", "exact_match", method))
    if max_resolution_angstrom is not None:
        nodes.append(_text_node("rcsb_entry_info.resolution_combined", "less_or_equal",
                                float(max_resolution_angstrom)))
    if ligand_comp_id:
        nodes.append(_text_node("rcsb_nonpolymer_entity_container_identifiers.nonpolymer_comp_id",
                                "exact_match", ligand_comp_id.upper()))
    if not nodes:
        raise ValueError("at least one search criterion is required (text / organism / taxonomy_id / "
                         "uniprot_accession / experimental_method / max_resolution_angstrom / ligand_comp_id)")
    if len(nodes) == 1:
        return nodes[0]
    return {"type": "group", "logical_operator": "and", "nodes": nodes}


def _parse_pdb_entry(raw):
    info = raw.get("rcsb_entry_info") or {}
    acc = raw.get("rcsb_accession_info") or {}
    ids = raw.get("rcsb_entry_container_identifiers") or {}
    cit = raw.get("rcsb_primary_citation") or {}
    resolutions = info.get("resolution_combined") or []
    return {
        "pdb_id": raw.get("rcsb_id"),
        "title": (raw.get("struct") or {}).get("title"),
        "experimental_methods": [e.get("method") for e in raw.get("exptl") or []],
        "resolution_angstrom": min(resolutions) if resolutions else None,
        "resolutions_combined": resolutions,
        "structure_determination_methodology": info.get("structure_determination_methodology"),
        "deposit_date": acc.get("deposit_date"),
        "initial_release_date": acc.get("initial_release_date"),
        "revision_date": acc.get("revision_date"),
        "status_code": acc.get("status_code"),
        "molecular_weight_kda": info.get("molecular_weight"),
        "assembly_count": info.get("assembly_count"),
        "polymer_entity_count": info.get("polymer_entity_count"),
        "polymer_entity_count_protein": info.get("polymer_entity_count_protein"),
        "polymer_entity_count_dna": info.get("polymer_entity_count_DNA"),
        "polymer_entity_count_rna": info.get("polymer_entity_count_RNA"),
        "nonpolymer_entity_count": info.get("nonpolymer_entity_count"),
        "branched_entity_count": info.get("branched_entity_count"),
        "polymer_composition": info.get("polymer_composition"),
        "ligand_comp_ids": info.get("nonpolymer_bound_components") or [],
        "polymer_entity_ids": ids.get("polymer_entity_ids") or [],
        "nonpolymer_entity_ids": ids.get("non_polymer_entity_ids") or [],
        "citation": {
            "title": cit.get("title"),
            "journal": cit.get("rcsb_journal_abbrev") or cit.get("journal_abbrev"),
            "year": cit.get("year"),
            "authors": cit.get("rcsb_authors") or [],
            "pubmed_id": cit.get("pdbx_database_id_PubMed"),
            "doi": cit.get("pdbx_database_id_DOI"),
        } if cit else None,
    }


def _parse_pdb_entity(raw, include_sequence):
    ent = raw.get("rcsb_polymer_entity") or {}
    ids = raw.get("rcsb_polymer_entity_container_identifiers") or {}
    poly = raw.get("entity_poly") or {}
    record = {
        "rcsb_id": raw.get("rcsb_id"),
        "entry_id": ids.get("entry_id"),
        "entity_id": ids.get("entity_id"),
        "description": ent.get("pdbx_description"),
        "polymer_type": poly.get("rcsb_entity_polymer_type"),
        "polymer_type_detail": poly.get("type"),
        "sequence_length": poly.get("rcsb_sample_sequence_length"),
        "mutation_count": poly.get("rcsb_mutation_count"),
        "n_copies_deposited": ent.get("pdbx_number_of_molecules"),
        "molecular_weight_kda": ent.get("formula_weight"),
        "asym_ids": ids.get("asym_ids") or [],
        "auth_asym_ids": ids.get("auth_asym_ids") or [],
        "source_organisms": [{"scientific_name": o.get("scientific_name"),
                              "ncbi_taxonomy_id": o.get("ncbi_taxonomy_id")}
                             for o in raw.get("rcsb_entity_source_organism") or []],
        "uniprot_ids": ids.get("uniprot_ids") or [],
        "reference_sequence_identifiers": [
            {"database_name": r.get("database_name"), "database_accession": r.get("database_accession"),
             "entity_sequence_coverage": r.get("entity_sequence_coverage"),
             "reference_sequence_coverage": r.get("reference_sequence_coverage")}
            for r in ids.get("reference_sequence_identifiers") or []],
        "uniprot_aligned_regions": [
            {"accession": a.get("reference_database_accession"), "regions": a.get("aligned_regions") or []}
            for a in raw.get("rcsb_polymer_entity_align") or []
            if a.get("reference_database_name") == "UniProt"],
    }
    if include_sequence:
        record["sequence"] = poly.get("pdbx_seq_one_letter_code_can")
    return record


def _parse_chem_comp(raw):
    comp = raw.get("chem_comp") or {}
    desc = raw.get("rcsb_chem_comp_descriptor") or {}
    return {"comp_id": comp.get("id"), "name": comp.get("name"), "formula": comp.get("formula"),
            "formula_weight": comp.get("formula_weight"), "formal_charge": comp.get("pdbx_formal_charge"),
            "type": comp.get("type"), "inchikey": desc.get("InChIKey"),
            "smiles": desc.get("SMILES_stereo") or desc.get("SMILES")}


def pdb_search_structures(text=None, organism=None, taxonomy_id=None, uniprot_accession=None,
                          experimental_method=None, max_resolution_angstrom=None, ligand_comp_id=None,
                          include_computed_models=False, max_rows=100):
    """Search RCSB PDB entries; all given filters AND together and at least one
    is required. text: full-text relevance query ('p53 DNA binding domain');
    organism: exact source-organism lineage name at any level ('Homo sapiens',
    'Eukaryota'); taxonomy_id: NCBI taxid (9606), matched exactly, so a
    species' ID leaves out its strains' entries; uniprot_accession: entries
    whose polymer entities map to it ('P04637'); experimental_method: one of
    PDB_EXPERIMENTAL_METHODS, case-insensitive ('X-RAY DIFFRACTION', 'ELECTRON
    MICROSCOPY', 'SOLUTION NMR', ...); max_resolution_angstrom: keep entries at
    or below it; ligand_comp_id: a bound chemical component ('ZN', 'ATP',
    'HEM'). include_computed_models=True adds computed models to the default
    experimental-only results. POSTs the JSON query to the search service in
    pages of 100 up to max_rows (1..1000); HTTP 204 means zero hits. Returns
    {total_count (the service's own total), n_retrieved, truncated (total_count
    > n_retrieved), records [{pdb_id, score}] in relevance order, max_rows}.
    Identifiers only: chain to pdb_get_structures."""
    _reject_blank(text=text, organism=organism, uniprot_accession=uniprot_accession,
                  experimental_method=experimental_method, ligand_comp_id=ligand_comp_id)
    if isinstance(max_rows, bool) or not isinstance(max_rows, int) or not 1 <= max_rows <= PDB_MAX_ROWS:
        raise ValueError(f"max_rows must be 1..{PDB_MAX_ROWS}")
    query = _pdb_query(text, organism, taxonomy_id, uniprot_accession, experimental_method,
                       max_resolution_angstrom, ligand_comp_id)
    content_types = ["experimental", "computational"] if include_computed_models else ["experimental"]
    records = []
    total = None
    start = 0
    while True:
        payload = {"query": query, "return_type": "entry",
                   "request_options": {"paginate": {"start": start, "rows": min(PDB_PAGE_ROWS, max_rows - len(records))},
                                       "results_content_type": content_types}}
        # A search only reads, so it may be sent again when it fails.
        resp = PDB_SEARCH.send("POST", "/rcsbsearch/v2/query", repeatable=True, body=payload,
                               headers={"Accept": "application/json"}, ok=(200, 204))
        if resp.status == 204:
            if records:
                raise RuntimeError("search API returned 204 mid-sweep")
            total = 0
            break
        result = resp.json()
        total = result["total_count"]
        page = result.get("result_set", [])
        records.extend({"pdb_id": r["identifier"], "score": r.get("score")} for r in page)
        start += len(page)
        if len(records) >= min(total, max_rows):
            break
        if not page:
            raise RuntimeError(f"search API returned an empty page at start={start} with "
                               f"total_count={repr(total)[:60]}; count verification failed")
    truncated = total > len(records)
    if not truncated and len(records) != total:
        raise RuntimeError(f"retrieved {len(records)} rows but API reports total_count={repr(total)[:60]}; "
                           "count verification failed")
    return {"total_count": total, "n_retrieved": len(records), "truncated": truncated,
            "records": records, "max_rows": max_rows}


def pdb_get_structures(pdb_ids):
    """Entry-level summaries for up to 25 unique PDB ids (any case; blank
    entries and case-insensitive duplicates are skipped and counted), one GET
    /core/entry/{id} each on the data service. Returns {n_requested, n_unique,
    n_blank_skipped, n_duplicate_skipped, records [{pdb_id, title,
    experimental_methods, resolution_angstrom (the smallest of
    resolutions_combined; None for NMR), resolutions_combined,
    structure_determination_methodology, deposit_date, initial_release_date,
    revision_date, status_code, molecular_weight_kda, assembly_count,
    polymer_entity_count, polymer_entity_count_protein/_dna/_rna,
    nonpolymer_entity_count, branched_entity_count (sugar chains),
    polymer_composition, ligand_comp_ids (only components linked covalently or
    through a metal: most drugs aren't in it), polymer_entity_ids,
    nonpolymer_entity_ids (inputs for pdb_get_entities and pdb_get_ligands),
    citation {title, journal, year, authors, pubmed_id, doi} | None} or
    {pdb_id, error: "not_found"} (unknown, or it cannot go in a URL path)]}.
    When no id can be sent, raises ValueError for one of them. More than 25
    unique ids raises ValueError; split the batch."""
    ids = _as_list(pdb_ids)
    cleaned = []
    seen = set()
    n_blank = 0
    n_duplicate = 0
    for raw in ids:
        pid = str(raw).strip()
        if not pid:
            n_blank += 1
        elif pid.upper() in seen:
            n_duplicate += 1
        else:
            seen.add(pid.upper())
            cleaned.append(pid.upper())
    if len(cleaned) > PDB_MAX_IDS:
        raise ValueError(f"{len(cleaned)} unique ids requested; max {PDB_MAX_IDS} per call; split the batch")
    records, refused = [], []
    for pid in cleaned:
        try:
            raw = _pdb_found(PDB_DATA.send("GET", "/rest/v1/core/entry/{entry_id}", path={"entry_id": pid},
                                           **PDB_DATA_SEND))
        except ValueError as refusal:  # client.py refuses an ID that cannot go in a URL path, before sending
            raw = None
            refused.append(refusal)
        records.append({"pdb_id": pid, "error": "not_found"} if raw is None else _parse_pdb_entry(raw))
    if refused and len(refused) == len(cleaned):
        raise refused[0]
    return {"n_requested": len(ids), "n_unique": len(cleaned), "n_blank_skipped": n_blank,
            "n_duplicate_skipped": n_duplicate, "records": records}


def pdb_get_entities(pdb_id, entity_ids=None, include_sequences=False):
    """Polymer entities of one PDB entry. With entity_ids=None the entry record
    is read first (LookupError if the entry id is unknown) and its polymer
    entities are fetched up to 25, with truncated=True and n_polymer_entities
    giving the entry's true count; page a large assembly with explicit subsets
    such as ["26", "27"] from pdb_get_structures' polymer_entity_ids. With an
    explicit list (at most 25, else ValueError) the entry is not read and
    n_polymer_entities is None. One GET /core/polymer_entity/{id}/{entity} each.
    Returns {pdb_id, n_polymer_entities, polymer_entity_ids, truncated, records
    [{rcsb_id, entry_id, entity_id, description, polymer_type (Protein, DNA,
    RNA), polymer_type_detail, sequence_length, mutation_count,
    n_copies_deposited, molecular_weight_kda, asym_ids, auth_asym_ids,
    source_organisms [{scientific_name, ncbi_taxonomy_id}], uniprot_ids,
    reference_sequence_identifiers [{database_name, database_accession,
    entity_sequence_coverage, reference_sequence_coverage}],
    uniprot_aligned_regions [{accession, regions}], sequence (with
    include_sequences=True: the canonical one-letter sequence, in full)}],
    not_found [entity ids the service did not know]}."""
    _reject_blank(pdb_id=pdb_id, entity_ids=entity_ids)
    pdb_id = str(pdb_id).strip().upper()
    if entity_ids is None:
        entry = _pdb_entry_or_raise(pdb_id)
        all_ids = (entry.get("rcsb_entry_container_identifiers") or {}).get("polymer_entity_ids") or []
        use_ids = all_ids[:PDB_MAX_IDS]
        n_polymer_entities = len(all_ids)
    else:
        all_ids = [str(e).strip() for e in _as_list(entity_ids)]
        if len(all_ids) > PDB_MAX_IDS:
            raise ValueError(f"{len(all_ids)} polymer entities requested; max {PDB_MAX_IDS} per call; "
                             "pass an explicit entity_ids subset")
        use_ids = all_ids
        n_polymer_entities = None
    records = []
    not_found = []
    for eid in use_ids:
        raw = _pdb_found(PDB_DATA.send("GET", "/rest/v1/core/polymer_entity/{entry_id}/{entity_id}",
                                       path={"entry_id": pdb_id, "entity_id": eid}, **PDB_DATA_SEND))
        if raw is None:
            not_found.append(eid)
        else:
            records.append(_parse_pdb_entity(raw, include_sequences))
    return {"pdb_id": pdb_id, "n_polymer_entities": n_polymer_entities, "polymer_entity_ids": use_ids,
            "truncated": len(all_ids) > len(use_ids), "records": records, "not_found": not_found}


def pdb_get_ligands(pdb_id, max_ligands=25):
    """Bound ligands (nonpolymer entities) of one PDB entry with their chemistry.
    Reads the entry (LookupError if unknown), then up to max_ligands (clamped to
    1..25) nonpolymer entities via GET /core/nonpolymer_entity/{id}/{entity} and
    each distinct component once via /core/chemcomp/{comp_id}. Waters, sugar
    chains (only counted, in n_branched_entities) and inhibitors that are short
    peptide chains are not nonpolymer entities and do not appear. Returns
    {pdb_id, n_nonpolymer_entities (the entry's true count),
    n_branched_entities, n_returned, truncated, ligands [{entity_id, comp_id,
    description, n_copies_deposited, auth_asym_ids, chem_comp {comp_id, name,
    formula, formula_weight, formal_charge, type, inchikey, smiles} |
    {comp_id, error: "not_found"}} or {entity_id, comp_id: None, error:
    "not_found", chem_comp: None}]}; an entry with no nonpolymer entity gives ligands []."""
    _reject_blank(pdb_id=pdb_id)
    pdb_id = str(pdb_id).strip().upper()
    max_ligands = max(1, min(int(max_ligands), PDB_MAX_IDS))
    entry = _pdb_entry_or_raise(pdb_id)
    np_ids = (entry.get("rcsb_entry_container_identifiers") or {}).get("non_polymer_entity_ids") or []
    use_ids = np_ids[:max_ligands]
    entities = []
    for eid in use_ids:
        raw = _pdb_found(PDB_DATA.send("GET", "/rest/v1/core/nonpolymer_entity/{entry_id}/{entity_id}",
                                       path={"entry_id": pdb_id, "entity_id": eid}, **PDB_DATA_SEND))
        if raw is None:
            entities.append({"entity_id": eid, "comp_id": None, "error": "not_found"})
            continue
        ent_ids = raw.get("rcsb_nonpolymer_entity_container_identifiers") or {}
        ent = raw.get("rcsb_nonpolymer_entity") or {}
        entities.append({"entity_id": ent_ids.get("entity_id"), "comp_id": ent_ids.get("nonpolymer_comp_id"),
                         "description": ent.get("pdbx_description"),
                         "n_copies_deposited": ent.get("pdbx_number_of_molecules"),
                         "auth_asym_ids": ent_ids.get("auth_asym_ids") or []})
    comps = {}
    for comp_id in sorted({e["comp_id"] for e in entities if e["comp_id"]}):
        raw = _pdb_found(PDB_DATA.send("GET", "/rest/v1/core/chemcomp/{comp_id}", path={"comp_id": comp_id},
                                       **PDB_DATA_SEND))
        comps[comp_id] = {"comp_id": comp_id, "error": "not_found"} if raw is None else _parse_chem_comp(raw)
    ligands = [dict(e, chem_comp=comps.get(e["comp_id"])) for e in entities]
    return {"pdb_id": pdb_id, "n_nonpolymer_entities": len(np_ids),
            "n_branched_entities": (entry.get("rcsb_entry_info") or {}).get("branched_entity_count"),
            "n_returned": len(ligands),
            "truncated": len(np_ids) > len(use_ids), "ligands": ligands}


# PDB_FILE_ID is the egress row's pattern for /download/{file} in capitals, as the call sends an ID. The row also
# takes lower case, as people and code write it.
PDB_FILE_ID = re.compile(r"[0-9][A-Z0-9]{3}\Z")
PDB_FILE_FOLDER = "rcsb_pdb"
PDB_FILE_MAX_BYTES = 256 * 1024 * 1024
PDB_FILE_STARTS = {"cif": (b"data_",), "pdb": (b"HEADER ", b"TITLE ", b"REMARK ", b"MODEL ", b"CRYST1 ", b"ATOM ")}
# For each fmt, what follows the PDB ID in the file's name, on the site and in the working folder.
PDB_FILE_ENDS = {"cif": ".cif", "pdb": ".pdb", "assembly": "-assembly1.cif"}


def _pdb_file_target(pdb_id, fmt):
    """The file's path in ./rcsb_pdb: the name is this call's, from the checked ID, and nothing in an answer
    reaches it. The folder must be a real folder: a link there would send the file elsewhere."""
    try:
        os.mkdir(PDB_FILE_FOLDER)
    except FileExistsError:
        pass
    if not stat.S_ISDIR(os.lstat(PDB_FILE_FOLDER).st_mode):
        raise RuntimeError(f"./{PDB_FILE_FOLDER} is not a plain folder: move it away and call again")
    return os.path.join(PDB_FILE_FOLDER, pdb_id + PDB_FILE_ENDS[fmt])


def pdb_download_structure(pdb_id, fmt="cif"):
    """One entry's coordinate file, written to ./rcsb_pdb, replacing a file
    already there only once the new one is whole. fmt "cif" or "pdb" is the
    entry's own file, {PDB ID}.cif or .pdb, which can hold only part of the
    molecule and leave the rest to symmetry. fmt "assembly" is the entry's
    first biological assembly with the symmetry copies written out, an mmCIF
    file named {PDB ID}-assembly1.cif. Costs 1 request. Returns {pdb_id, found,
    format, path, size_bytes}. An entry or format the site doesn't have gives
    {pdb_id, found: False, format} and no file: the largest entries have no
    .pdb file. A PDB ID that isn't four characters starting with a digit raises
    ValueError before any request. A file over 256 MiB, or one that doesn't
    start as its format does, raises and keeps nothing of the answer."""
    _reject_blank(pdb_id=pdb_id)
    if fmt not in PDB_FILE_ENDS:
        raise ValueError(f"unsupported file format {fmt!r}; use 'cif', 'pdb' or 'assembly'")
    entry = str(pdb_id).strip().upper()
    if not PDB_FILE_ID.match(entry):
        raise ValueError("pdb_id must be one PDB ID: four characters starting with a digit, such as '4HHB'")
    to = _pdb_file_target(entry, fmt)
    # A folder of this run's own: nothing can be waiting at its names, and a run killed here blocks no later one.
    with tempfile.TemporaryDirectory(dir=PDB_FILE_FOLDER, prefix=".download-") as spare:
        fresh = os.path.join(spare, "entry")
        try:
            PDB_FILES.download("/download/{file}", fresh, path={"file": entry + PDB_FILE_ENDS[fmt]},
                               max_bytes=PDB_FILE_MAX_BYTES)
        except HttpError as error:
            if error.status == 404:
                return {"pdb_id": entry, "found": False, "format": fmt}
            raise
        with open(fresh, "rb") as fh:
            head = fh.read(16)
        kind = PDB_FILE_ENDS[fmt].rpartition(".")[2]
        if not head.startswith(PDB_FILE_STARTS[kind]):
            raise RuntimeError(f"RCSB PDB's answer for {entry} doesn't start as a {kind} file, so nothing was kept")
        os.replace(fresh, to)
    return {"pdb_id": entry, "found": True, "format": fmt, "path": os.path.abspath(to),
            "size_bytes": os.path.getsize(to)}

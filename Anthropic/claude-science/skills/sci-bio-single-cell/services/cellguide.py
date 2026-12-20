"""HTTP bindings for this skill: CZ CELLxGENE CellGuide cell types with their
descriptions, marker genes, tissues and source data. Standard library only.
Every request goes through CELLGUIDE, made from the skill's own copy of
client.py, which kernel.py loads by its path before this file: it paces,
retries and sends only to the site that client.json and the egress folder
beside it declare. kernel.py imports the five public operations
(get_cell_tissues, get_cell_type_info, get_marker_genes, get_source_data,
search_cell_types); every other name here is internal. CELLGUIDE_CACHE keeps
the snapshot id and the three index files for the life of the process, so only
the first call downloads them."""

import re

from cellguide_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py (what it
# leaves out takes client.py's defaults).
CELLGUIDE = Client("CellGuide")
# What a per-cell-type file's request hands CELLGUIDE.send: HTTP 403 or 404 is CellGuide's
# answer for a file it does not publish, and comes back for cellguide_cell_json to read.
CELLGUIDE_MISSING = {"ok": (200, 403, 404)}
CELLGUIDE_MARKER_TYPES = ("computational", "canonical")
CELLGUIDE_INDEXES = ("celltype_metadata", "tissue_metadata", "tissue_mapping")
CELLGUIDE_CACHE = {"snapshot_id": None, "celltype_metadata": None,
                   "tissue_metadata": None, "tissue_mapping": None}


def cellguide_snapshot():
    """The current snapshot id (GET /latest_snapshot_identifier, plain
    text such as "1763135102"), fetched once per process."""
    if not CELLGUIDE_CACHE.get("snapshot_id"):
        snapshot = CELLGUIDE.send("GET", "/latest_snapshot_identifier").text().strip()
        if not snapshot:
            raise RuntimeError("CellGuide's /latest_snapshot_identifier answered with an empty "
                               "snapshot id")
        CELLGUIDE_CACHE["snapshot_id"] = snapshot
    return CELLGUIDE_CACHE["snapshot_id"]


def cellguide_index(name):
    """An index file by its CELLGUIDE_INDEXES name, fetched and parsed once
    per process: celltype_metadata {CL id: {name, id, clDescription,
    synonyms}}, tissue_metadata {UBERON id: {name, uberonDescription}},
    tissue_mapping {CL id: [UBERON ids]}, the human (NCBITaxon_9606) mapping,
    the only one this skill reads. A failed fetch caches nothing."""
    if name not in CELLGUIDE_INDEXES:
        raise ValueError(f"unknown CellGuide index {name!r}")
    if CELLGUIDE_CACHE.get(name) is None:
        snapshot = {"snapshot": cellguide_snapshot()}
        if name == "celltype_metadata":
            r = CELLGUIDE.send("GET", "/{snapshot}/celltype_metadata.json", path=snapshot)
        elif name == "tissue_metadata":
            r = CELLGUIDE.send("GET", "/{snapshot}/tissue_metadata.json", path=snapshot)
        else:
            r = CELLGUIDE.send(
                "GET", "/{snapshot}/ontology_tree/NCBITaxon_9606/celltype_to_tissue_mapping.json",
                path=snapshot)
        data = r.json()
        if not isinstance(data, dict):
            raise RuntimeError(f"CellGuide's {name} index is not a JSON object")
        CELLGUIDE_CACHE[name] = data
    return CELLGUIDE_CACHE[name]


def cellguide_search(query, limit):
    """Match query against the cell-type index on this machine, scored as
    follows: case-insensitive substring of the name (100
    exact, 90 prefix, 50 contained), else of a synonym (80, 70, 40); best
    score first, ties by name. Returns up to limit index entries."""
    wanted = str(query).lower().strip()
    scored = []
    for info in cellguide_index("celltype_metadata").values():
        if not isinstance(info, dict):
            continue
        name = str(info.get("name") or "").lower()
        if wanted in name:
            score = 100 if name == wanted else 90 if name.startswith(wanted) else 50
            scored.append((score, info))
            continue
        for synonym in info.get("synonyms") or []:
            synonym = str(synonym).lower()
            if wanted in synonym:
                score = 80 if synonym == wanted else 70 if synonym.startswith(wanted) else 40
                scored.append((score, info))
                break
    scored.sort(key=lambda pair: (-pair[0], str(pair[1].get("name") or "")))
    return [info for score, info in scored[:limit]]


def cellguide_resolve(cell_type):
    """Resolve cell_type to (cl_id, index entry). "CL:0000622", "CL_0000622"
    or "0000622" must name an entry in the index; any other text resolves to
    the single best cellguide_search match. Raises ValueError when blank and
    LookupError when nothing resolves, with up to five similar entries if a
    search finds any."""
    text = "" if cell_type is None else str(cell_type).strip()
    if not text:
        raise ValueError("cell_type must be non-empty")
    index = cellguide_index("celltype_metadata")
    if re.fullmatch(r"(CL[:_])?[0-9]{7}", text):
        cl_id = "CL:" + text[-7:]
    else:
        hits = cellguide_search(text, 1)
        cl_id = hits[0].get("id") if hits else None
    info = index.get(cl_id) if cl_id else None
    if isinstance(info, dict):
        return cl_id, info
    similar = [f"{str(m.get('name'))[:80]!r} ({str(m.get('id'))[:20]!r})"
               for m in cellguide_search(text, 5)]
    hint = ("similar: " + ", ".join(similar) if similar
            else "search_cell_types() finds valid names and CL ids")
    raise LookupError(f"cell type {text!r} not found in CellGuide's cell-type index; {hint}")


def cellguide_segment(cl_id):
    """The cell type's id as the per-cell-type files spell it: "CL:0000622"
    becomes "CL_0000622"."""
    return str(cl_id).replace(":", "_")


def cellguide_cell_json(response):
    """A per-cell-type file's parsed JSON, or None when CellGuide publishes
    no such file (the HTTP 403 or 404 that CELLGUIDE_MISSING lets through, or
    an empty body)."""
    if response.status in (403, 404) or not response.body.strip():
        return None
    return response.json()


def cellguide_number(value):
    """float(value), or None when value is absent or not a number."""
    if value is None or isinstance(value, bool):
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def cellguide_markers(cl_id, marker_type, limit):
    """Rows of /{snapshot}/{marker_type}_marker_genes/{CL}.json, highest
    marker_score first, at most limit (None for all); [] when no such file is
    published. A row keeps symbol and name; marker_score, specificity,
    mean_expression ("me") and percent_cells ("pc" x 100) when the file states
    them; organism and tissue_context when the row carries groupby_dims; and,
    on a canonical row, tissue, publication and publication_titles when the
    file states them."""
    cell = {"snapshot": cellguide_snapshot(), "cell_id": cellguide_segment(cl_id)}
    if marker_type == "canonical":
        r = CELLGUIDE.send("GET", "/{snapshot}/canonical_marker_genes/{cell_id}.json", path=cell,
                           **CELLGUIDE_MISSING)
    else:
        r = CELLGUIDE.send("GET", "/{snapshot}/computational_marker_genes/{cell_id}.json",
                           path=cell, **CELLGUIDE_MISSING)
    data = cellguide_cell_json(r)
    if not isinstance(data, list):
        return []
    rows = [g for g in data if isinstance(g, dict)]
    rows.sort(key=lambda g: cellguide_number(g.get("marker_score")) or 0.0, reverse=True)
    out = []
    for g in rows[:limit]:
        row = {"symbol": g.get("symbol"), "name": g.get("name")}
        for key, source, scale, places in (("marker_score", "marker_score", 1, 3),
                                           ("specificity", "specificity", 1, 3),
                                           ("mean_expression", "me", 1, 3),
                                           ("percent_cells", "pc", 100, 1)):
            number = cellguide_number(g.get(source))
            if number is not None:
                row[key] = round(number * scale, places)
        dims = g.get("groupby_dims")
        if isinstance(dims, dict) and dims:
            row["organism"] = dims.get("organism_ontology_term_label") or ""
            row["tissue_context"] = dims.get("tissue_ontology_term_label") or ""
        if marker_type == "canonical":
            for key in ("tissue", "publication", "publication_titles"):
                if g.get(key):
                    row[key] = g[key]
        out.append(row)
    return out


def cellguide_top_markers(cl_id, count):
    """The count genes with the highest marker_score, each once, among the
    human rows for all tissues together; where the file has none, among its
    human rows, else among all its rows."""
    rows = cellguide_markers(cl_id, "computational", None)
    human = [m for m in rows if m.get("organism") == "Homo sapiens"]
    whole = [m for m in human if m["tissue_context"] in ("", "All Tissues")]
    genes = {}
    for m in whole or human or rows:
        genes.setdefault(m["symbol"], m)
    return [{key: m[key] for key in ("symbol", "name", "organism", "tissue_context") if key in m}
            for m in list(genes.values())[:count]]


def cellguide_tissues(cl_id):
    """Tissues for a cell type from the human mapping, in its order:
    [{id (UBERON), name, description}]; an id absent from the tissue index
    comes back as {id, name: id, description: ""}."""
    tissue_ids = cellguide_index("tissue_mapping").get(cl_id) or []
    tissue_index = cellguide_index("tissue_metadata")
    out = []
    for tid in tissue_ids:
        meta = tissue_index.get(tid)
        if isinstance(meta, dict):
            out.append({"id": tid, "name": meta.get("name") or "",
                        "description": meta.get("uberonDescription") or ""})
        else:
            out.append({"id": tid, "name": tid, "description": ""})
    return out


def search_cell_types(query, limit=10):
    """Search CellGuide's cell types by name or synonym ("acinar", "T cell",
    "neuron"); the match runs on this machine against the cached index and
    sends nothing. Returns {result: [{id, name, synonyms,
    ontology_description}]}, best match first, at most limit entries."""
    if query is None or not str(query).strip():
        raise ValueError("query must be non-empty")
    if isinstance(limit, bool) or not hasattr(limit, "__index__") or limit < 1:
        raise ValueError("limit must be a positive integer")
    return {"result": [{"id": m.get("id"), "name": m.get("name"),
                        "synonyms": m.get("synonyms") or [],
                        "ontology_description": m.get("clDescription") or ""}
                       for m in cellguide_search(query, limit)]}


def get_cell_type_info(cell_type):
    """Summary of one cell type, by CL id ("CL:0000622", "CL_0000622",
    "0000622") or name ("acinar cell", resolved to the best search match).
    Returns {id, name, synonyms, ontology_description (the Cell Ontology
    definition), description (CellGuide's prose: /validated_descriptions,
    else /gpt_descriptions), description_source ("validated", "gpt" for
    machine-generated text, or "none"), references (validated only),
    top_marker_genes: [{symbol, name, organism, tissue_context}] (up to five
    genes by marker_score: human, all tissues together, where the file has
    such rows), found_in_tissues: [up to ten names, human mapping]}."""
    cl_id, info = cellguide_resolve(cell_type)
    description, references, source = "", [], "none"
    cell = {"cell_id": cellguide_segment(cl_id)}
    data = cellguide_cell_json(CELLGUIDE.send("GET", "/validated_descriptions/{cell_id}.json",
                                              path=cell, **CELLGUIDE_MISSING))
    if isinstance(data, dict):
        description, source = data.get("description") or "", "validated"
        references = data.get("references") or []
    else:
        data = cellguide_cell_json(CELLGUIDE.send("GET", "/gpt_descriptions/{cell_id}.json",
                                                  path=cell, **CELLGUIDE_MISSING))
        if isinstance(data, str):
            description, source = data, "gpt"
    tissues = cellguide_tissues(cl_id)
    return {"id": cl_id, "name": info.get("name") or "", "synonyms": info.get("synonyms") or [],
            "ontology_description": info.get("clDescription") or "",
            "description": description, "description_source": source, "references": references,
            "top_marker_genes": cellguide_top_markers(cl_id, 5),
            "found_in_tissues": [t["name"] for t in tissues[:10]]}


def get_marker_genes(cell_type, marker_type="computational", limit=20):
    """Marker genes for a cell type (CL id or name). marker_type
    "computational" gives markers derived from CELLxGENE expression data,
    ranked by marker_score; "canonical" gives literature markers. Returns
    {cell_type_id, cell_type_name, marker_type, genes_found, marker_genes:
    [{symbol, name, and when the file states them marker_score, specificity,
    mean_expression, percent_cells, organism, tissue_context, or, canonical,
    tissue, publication, publication_titles}]}. limit cuts one list of every
    organism and tissue. genes_found 0 means CellGuide publishes no such file
    for this cell type."""
    if marker_type not in CELLGUIDE_MARKER_TYPES:
        raise ValueError("marker_type must be 'computational' or 'canonical', "
                         f"got {marker_type!r}")
    if isinstance(limit, bool) or not hasattr(limit, "__index__") or limit < 1:
        raise ValueError("limit must be a positive integer")
    cl_id, info = cellguide_resolve(cell_type)
    genes = cellguide_markers(cl_id, marker_type, limit)
    return {"cell_type_id": cl_id, "cell_type_name": info.get("name") or "",
            "marker_type": marker_type, "genes_found": len(genes), "marker_genes": genes}


def get_cell_tissues(cell_type):
    """Tissues in which a cell type (CL id or name) occurs, from CellGuide's
    human cell-type-to-tissue mapping. Returns {cell_type_id, cell_type_name,
    num_tissues, tissues: [{id (UBERON), name, description}]}."""
    cl_id, info = cellguide_resolve(cell_type)
    tissues = cellguide_tissues(cl_id)
    return {"cell_type_id": cl_id, "cell_type_name": info.get("name") or "",
            "num_tissues": len(tissues), "tissues": tissues}


def get_source_data(cell_type):
    """The CELLxGENE collections and publications behind a cell type's
    CellGuide data (CL id or name). Returns {cell_type_id, cell_type_name,
    num_collections, source_collections: [{collection_name, collection_url,
    publication_title, publication_url, tissues, diseases, organisms}]};
    num_collections 0 means CellGuide publishes no such file."""
    cl_id, info = cellguide_resolve(cell_type)
    data = cellguide_cell_json(CELLGUIDE.send(
        "GET", "/{snapshot}/source_collections/{cell_id}.json",
        path={"snapshot": cellguide_snapshot(), "cell_id": cellguide_segment(cl_id)},
        **CELLGUIDE_MISSING))
    collections = []
    for c in data if isinstance(data, list) else []:
        if not isinstance(c, dict):
            continue
        collections.append({
            "collection_name": c.get("collection_name"),
            "collection_url": c.get("collection_url"),
            "publication_title": c.get("publication_title"),
            "publication_url": c.get("publication_url"),
            "tissues": [t.get("label") for t in c.get("tissue") or [] if isinstance(t, dict)],
            "diseases": [d.get("label") for d in c.get("disease") or [] if isinstance(d, dict)],
            "organisms": [o.get("label") for o in c.get("organism") or [] if isinstance(o, dict)],
        })
    return {"cell_type_id": cl_id, "cell_type_name": info.get("name") or "",
            "num_collections": len(collections), "source_collections": collections}

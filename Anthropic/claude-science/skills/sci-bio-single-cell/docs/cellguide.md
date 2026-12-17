# CZ CELLxGENE CellGuide

CZ CELLxGENE CellGuide describes cell types, keyed by Cell Ontology (CL) ID: a description of each type, computational marker genes derived from CELLxGENE's single-cell expression data, canonical markers from the literature, the human tissues (with UBERON IDs) in which the type occurs, and the CELLxGENE collections and publications the data come from. Its 5 calls match a name to CL IDs, summarise one cell type, and list its marker genes, its tissues and its sources. For a cell type's parents and children in the Cell Ontology use the Ontology Lookup Service (OLS), which the `sci-bio-gene-protein-lookup` skill covers, if it is installed.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** Cell Ontology IDs and CellGuide's snapshot ID, to CellGuide. Search text and cell-type names are matched on this machine against CellGuide's downloaded index, and are not sent.

**Terms:** CellGuide's data are licensed CC BY 4.0, which requires attribution.

## What the calls share

```python
hits = search_cell_types("acinar", limit=5)["result"]  # by name or synonym
cl_id = "CL:0000622"               # acinar cell, chosen after reading the hits
info = get_cell_type_info(cl_id)
rows = get_marker_genes(cl_id, limit=100000)["marker_genes"]  # every organism and tissue
comp = [g for g in rows if g.get("organism") == "Homo sapiens"
        and g["tissue_context"] in ("", "All Tissues")]
canon = get_marker_genes(cl_id, marker_type="canonical", limit=100000)["marker_genes"]
src = get_source_data(cl_id)
print(info["name"], info["description_source"], info["found_in_tissues"])
print([g["symbol"] for g in comp][:10], len(comp), len(rows), len(canon), src["num_collections"])
```

`cell_type` str is a CL ID, spelled `"CL:0000622"`, `"CL_0000622"` or `"0000622"` with CL in capitals, or a name. **A name resolves, with no notice, to the single best match**, the entry `search_cell_types` would list first, so a partial name such as "neur" gets whichever of its equal matches sorts first by name. Pass a CL ID whenever you have one, and read the ID and name that every result carries before the rest.

A script's first call fetches CellGuide's current snapshot ID and its cell-type index, 2 requests, and the first call that needs tissues (`get_cell_type_info` or `get_cell_tissues`) fetches the human tissue mapping and the tissue names, 2 more. The script keeps all four, so each cost below leaves them out, and several cell types cost least in one script.

## Calls

### `search_cell_types(query, limit=10)`

Finds CL IDs for a name; call it first when you start from a name. Costs no request once the index is held.

- `query` str: part of a name or synonym, in any case, `"acinar"`.
- `limit` int: the most entries returned.

Returns {`result`: [{`id` (`CL:...`), `name`, `synonyms`, `ontology_description` (the Cell Ontology's definition)}]}, best match first; no match gives an empty `result`. Matches rank: the whole name, the start of the name, a whole synonym, the start of a synonym, then text inside the name, then inside a synonym; ties go by name, alphabetically. An entry whose name holds the text is scored on its name, never on a synonym.

### `get_cell_type_info(cell_type)`

Summarises one cell type. Costs 2 requests, or 3 when CellGuide holds no validated description.

Returns {`id`, `name`, `synonyms`, `ontology_description`, `description`, `description_source`, `references`, `top_marker_genes`: [{`symbol`, `name`, `organism`, `tissue_context`}] (up to five genes by computational `marker_score`: human, all tissues together, where the file has such rows; otherwise read the last two keys, which are absent where the file states neither), `found_in_tissues`: [up to ten tissue names]}.

`description_source` is `validated`, `gpt` or `none`. `gpt` marks machine-generated text: say so in the report, or use `ontology_description` instead. Only a `validated` description carries `references`.

### `get_marker_genes(cell_type, marker_type="computational", limit=20)`

Lists a cell type's marker genes. Costs 1 request.

- `marker_type` str: `"computational"`, derived from CELLxGENE's expression data, or `"canonical"`, from the literature.
- `limit` int: the most rows returned. **It cuts one list that ranks every organism and tissue together**, in which a gene has a row for each. For a cell type's markers pass `limit=100000`, and of computational rows keep one `organism` and one `tissue_context` (`""` or `"All Tissues"`: all tissues together), as the block does; if that leaves no rows, look at the values the rows hold.

Returns {`cell_type_id`, `cell_type_name`, `marker_type`, `genes_found` (the rows returned, at most `limit`), `marker_genes`: [{`symbol`, `name`, `marker_score`, `specificity`, `mean_expression`, `percent_cells` (already a percentage), `organism`, `tissue_context`}] by `marker_score`, highest first, rows without a score in the file's order}. A row holds a key after `name` only where CellGuide's file states it: computational rows carry the scores, with `organism` and `tissue_context` together, either `""` where the file names none; for canonical rows only `symbol` and `name` are promised, and `tissue`, `publication` and `publication_titles` come where the file states them, so a gene may repeat.

### `get_cell_tissues(cell_type)`

Lists the human tissues in which CellGuide records the cell type. Costs no request once the tissue files are held.

Returns {`cell_type_id`, `cell_type_name`, `num_tissues`, `tissues`: [{`id` (`UBERON:...`), `name`, `description`}] in the mapping's order; a tissue the tissue index lacks has its ID as `name` and an empty `description`}.

### `get_source_data(cell_type)`

Names the CELLxGENE collections and publications behind a cell type's CellGuide data. Costs 1 request.

Returns {`cell_type_id`, `cell_type_name`, `num_collections`, `source_collections`: [{`collection_name`, `collection_url`, `publication_title`, `publication_url`, `tissues`, `diseases`, `organisms` (each a list of labels)}]}. The two `_url` values are web addresses for the user to open: do not fetch them.

## Using the data

A `genes_found` or `num_collections` of 0 means CellGuide serves no such file for that cell type (403, 404 or an empty body), and a `num_tissues` of 0 that its human mapping lists none; a failed fetch raises instead.

When reporting, name CZ CELLxGENE CellGuide and the CL ID, and for computational markers and tissues add the collections and publications that `get_source_data` returns. Those are not a canonical marker's source: cite its own row's `publication`, or say that CellGuide names none.

## Errors

| You see | Do this |
|---|---|
| `LookupError: cell type '...' not found in CellGuide's cell-type index; ...` | No such ID, or the name matched nothing: search a shorter term with `search_cell_types` and pass an ID from its hits. |
| `ValueError: cell_type must be non-empty`, `query must be non-empty`, `limit must be a positive integer`, or `marker_type must be 'computational' or 'canonical', got '...'` | Raised before any request: fix the argument the message names. |
| `HttpError: GET ... -> HTTP 403: '...'` (or another 4xx), `non-JSON body from GET ...` (or `empty body`), `RuntimeError: CellGuide's ... answered with an empty snapshot id`, or `RuntimeError: CellGuide's ... index is not a JSON object` | CellGuide's hosting did not serve the snapshot ID or an index file, or served something else in its place: call once more, and if that call fails too, tell the user CellGuide is unavailable instead of looping. |

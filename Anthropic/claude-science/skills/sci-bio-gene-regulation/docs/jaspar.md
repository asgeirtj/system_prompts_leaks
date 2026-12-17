# JASPAR

JASPAR holds transcription-factor binding profiles as position frequency matrices, the counts a position weight matrix is computed from. Its 7 calls search the matrices by factor name, species, collection and version, fetch one matrix's full record, list a matrix's released versions, and list JASPAR's species, taxonomic groups, collections and releases. UniBind, on its own page, lists a factor's binding sites in a genomic region and the cell lines with datasets for it.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** factor names, search text, matrix IDs and taxon IDs, to JASPAR.

## Calls

Search for a factor's matrices, then fetch one by the versioned ID its row gives:

```python
hits = jaspar_list_matrices(name="FOXA1", tax_id=9606, collection="CORE", version="latest")
mat = jaspar_get_matrix(hits["matrices"][0]["matrix_id"])       # a versioned ID such as "MA0148.5"
print(hits["count"], mat["matrix_id"], mat["name"], len(mat["pfm"]["A"]))   # motif length
```

Rows and records come as JASPAR sends them, so print one row to see every key it has. Give a URL in a row or a record to the user, and do not fetch it.

### `jaspar_list_matrices(collection=None, tax_group=None, tax_id=None, name=None, search=None, version=None, max_rows=1000)`

Finds matrices by factor, species, collection and version. Costs 1 request a page. It asks JASPAR for pages of 1,000 matches and fetches every page whatever `max_rows` is, so a call with no filter walks the whole database.

- `collection` str: `"CORE"` is the curated non-redundant set; `jaspar_list_collections` gives the other values.
- `tax_group` str: a taxonomic group such as `"vertebrates"` or `"plants"`; `jaspar_list_taxa` gives the values.
- `tax_id` int: the species' NCBI taxon ID, `9606` human or `10090` mouse. It takes no species name; `jaspar_list_species` gives the IDs. For several species, call once for each.
- `name` str: the factor's exact name, `"FOXA1"`.
- `search` str: free text, `"Hox"`.
- `version` str: `"latest"` leaves out a matrix's superseded versions; None lists every version.
- `max_rows` int, 0 or more: the most rows `matrices` holds.

Returns {`count`, `returned`, `truncated`, `matrices`}. `count` is JASPAR's count of the matches, and the call raises `RuntimeError` unless the rows it fetched total `count`. `matrices` holds the first `max_rows` of JASPAR's summary rows, each with `matrix_id`, `name`, its collection and a sequence-logo URL among its fields. `returned` is how many rows it holds, and `truncated` is True when `max_rows` cut rows off. No match gives `count` 0 and an empty `matrices`.

### `jaspar_get_matrix(matrix_id)`

Fetches one matrix. Costs 1 request.

- `matrix_id` str: a versioned ID, `"MA0148.5"`. A base ID such as `"MA0148"` raises `ValueError` before any request.

Returns JASPAR's record. The position frequency matrix is under `pfm` as four lists of counts, `A`, `C`, `G` and `T`, one count for each position of the motif. The factor's `name`, class, family, species, data type, references and sequence-logo URL are among the other fields.

### Lists

Five calls return {`count`, `results`}. `results` holds every row, and the call raises `RuntimeError` unless the rows total `count`, JASPAR's count of them. Each costs 1 request a page and asks for pages of 1,000 rows.

| Call | Use it for | Rows |
|---|---|---|
| `jaspar_matrix_versions(base_id)` | the released versions of one matrix. `base_id` str: a base ID, `"MA0148"`; a versioned ID is cut to its base | one for each version, with `matrix_id`, `name` and the version's URL |
| `jaspar_list_species()` | the `tax_id` of a species | one for each species that has matrices, with its `tax_id` and its name; print one row to see the name's key |
| `jaspar_list_taxa()` | the values `tax_group` takes | one for each taxonomic group, such as vertebrates, plants or fungi |
| `jaspar_list_collections()` | the values `collection` takes | one for each collection, such as CORE or UNVALIDATED |
| `jaspar_list_releases()` | recording which JASPAR release was current when matrices were chosen, or comparing results across releases | one for each database release |

## Using the data

When `truncated` is True, raise `max_rows` to get the remaining rows.

When reporting, name JASPAR with the versioned matrix ID. JASPAR is licensed CC BY 4.0, which requires attribution.

## Errors

| You see | Do this |
|---|---|
| `ValueError: ... must be non-empty when provided`, `max_rows must be an integer >= 0, got ...`, or `invalid value '...' for {matrix_id}: ...` (or `{base_id}`) | Raised before any request, the last for an ID that is only dots or holds one of `/ \ % ? # ;` or a control character. Fix the argument the message names. |
| `ValueError: 'MA0148' is a base ID, not a versioned matrix ID; use jaspar_matrix_versions to enumerate versions` | Raised before any request. List the versions and pass one, such as `"MA0148.5"`. |
| `LookupError: JASPAR has no such resource: 404 Not Found: ...` | JASPAR answered 404. From `jaspar_get_matrix` or `jaspar_matrix_versions` the ID matched nothing, so take IDs from `jaspar_list_matrices`. |
| `HttpError: GET ... -> HTTP 500: ...` | JASPAR answered 500, which the call does not try again. Change or drop a filter and call once more; if it repeats, tell the user JASPAR could not answer. A 4xx in this form means JASPAR rejected an argument: fix it. |
| `RuntimeError: pagination walk of ... returned N rows but API count=M`, or `... is still going at page N ...` | JASPAR's pages and its count disagree. Call once more, and if it repeats, tell the user the list could not be fetched whole. |
| `NotDeclared: Not sent: ...` | JASPAR named a next page that the call did not fetch, because its address is not one this skill declares. Tell the user that, with the message, and do not fetch the page yourself. |

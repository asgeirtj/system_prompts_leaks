# UniBind

UniBind holds transcription-factor binding sites (TFBSs) called from ChIP-seq datasets in nine species. Its 3 calls search the datasets by factor, cell line, species and JASPAR matrix, give one dataset's site counts and files for each prediction model, and list the binding sites in a genomic region. JASPAR, on its own page, gives the binding profile of a site's `jaspar_matrix`; for a region's ENCODE transcription-factor clusters on hg38 or hg19, use the UCSC Genome Browser's page.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** the calls fetch no file. A dataset's full site list is the BED file that a model's `bed_url` links to on UniBind's site: give the link to the user to open.

**Sends out:** factor names, cell-line titles, species, matrix IDs, search text and dataset IDs, to UniBind; a region's genome, chromosome and coordinates, to the UCSC Genome Browser, which reads UniBind's public track hub.

## Calls

```python
ds = unibind_search_tfbs(tf_name="HNF4A", species="Homo sapiens", collection="Robust")
print(ds["total"], [(d["identifier"], d["cell_line"], d["total_peaks"]) for d in ds["datasets"]])
detail = unibind_get_dataset("ENCSR000AUE.A549_lung_carcinoma.CTCF")
print([(m["prediction_model"], m["total_tfbs"], m["bed_url"]) for m in detail["models"]])
sites = unibind_tfbs_in_region("hg38", "chr8", 127732999, 127738000, tf_name="CTCF")
print(sites["region_scan_complete"], sites["n_matching"], sites["sites"][:3])
```

### `unibind_search_tfbs(tf_name=None, cell_line=None, species=None, collection=None, jaspar_id=None, search=None, max_rows=200)`

Finds UniBind's datasets for a factor, cell line, species or JASPAR matrix. Costs 1 request for each page of 500 datasets: it fetches pages until it holds `max_rows` rows or UniBind has no more, so the default costs 1. A walk that runs past 40 s stops with the `RuntimeError` under Errors.

Each filter is one str and matches exactly, but for `search`:

- `tf_name`: the factor's name, `"CTCF"`.
- `cell_line`: UniBind's own title for the cell line. The titles are long, so match one with `search`.
- `species`: the binomial, `"Homo sapiens"`.
- `collection`: `"Robust"` or `"Permissive"`, UniBind's two collections.
- `jaspar_id`: a versioned JASPAR matrix ID, the base ID, a dot and the version.
- `search`: free text.
- `max_rows` int, 0 or more: the most `datasets` rows returned; 0 gives the counts alone.

Returns {`total` (UniBind's own count of the matches), `returned`, `truncated` (True when `returned` is less than `total`), `datasets`: [{`tf_id`, `tf_name`, `total_peaks`, `identifier` (the source's accession, `ENCSR000AUE` for an ENCODE dataset), `cell_line`}] in UniBind's order}. A `tf_id` is an identifier, a cell line and a factor joined by dots; `identifier` and `cell_line` are split from it, and `unibind_get_dataset` takes it whole.

### `unibind_get_dataset(tf_id)`

Gives one dataset's site counts and files for each prediction model. Costs 1 request.

- `tf_id` str: a dataset's ID from a search, `"ENCSR000AUE.A549_lung_carcinoma.CTCF"`.

Returns {`tf_id`, `tf_name`, `identifiers`, `cell_lines`, `biological_conditions`, `jaspar_ids`, `prediction_models`, `total_peaks`, `n_models`, `models`: [{`prediction_model`, `jaspar_id`, `jaspar_version`, `total_tfbs`, `score_threshold`, `distance_threshold`, `adj_centrimo_pvalue`, `bed_url`, `fasta_url`}]}. `models` has one row for each prediction model and JASPAR matrix that UniBind lists for the dataset, `total_tfbs` is that row's site count, and `n_models` counts the rows. `bed_url` and `fasta_url` are links for the user to open.

### `unibind_tfbs_in_region(genome, chrom, start, end, tf_name=None, collection="Robust", max_sites=2000)`

Lists the binding sites that overlap a region of at most 1,000,000 bp. Costs 1 request, which goes to the UCSC Genome Browser.

- `genome` str: an assembly that UniBind's hub serves: `hg38`, `mm10`, `rn6`, `danRer11`, `dm6`, `ce11`, `sacCer3` or `araTha1`, and in the Permissive collection also `spo2`. There is no hg19, so lift older human coordinates to hg38 first.
- `chrom` str, `start` and `end` int: UCSC's numbering, which gives `chrom` the `chr` prefix and is 0-based and half-open, so the Ensembl start of a base loses 1 and its end stays.
- `tf_name` str: keeps one factor's sites, ignoring case.
- `collection` str: `"Robust"` or `"Permissive"`, spelled so.
- `max_sites` int, 0 or more: the most `sites` rows returned.

Returns {`genome`, `chrom`, `start`, `end`, `collection`, `tf_name_filter`, `items_scanned`, `region_scan_complete`, `n_matching`, `returned`, `truncated`, `sites`: [{`chrom`, `start`, `end` (in UCSC's numbering), `strand`, `dataset`, `cell_line`, `tf_name`, `jaspar_matrix`}]}. The call asks for at most 20,000 of the region's sites, of every factor, and applies `tf_name` to those that came. `items_scanned` counts them, `region_scan_complete` is False when the 20,000 cut them short, `n_matching` counts those that passed `tf_name`, and `truncated` is True when `max_sites` cut rows off or the scan was cut short. A site's `dataset`, `cell_line`, `tf_name` and `jaspar_matrix` (a versioned JASPAR matrix ID) are split from its name in the hub.

## Using the data

**`total_peaks` counts a dataset's ChIP-seq peaks, not its binding sites.** The site counts are per prediction model, in `models[].total_tfbs`.

**A dense region fills the 20,000-site scan before `tf_name` is applied.** When `region_scan_complete` is False, a factor missing from `sites` is no evidence that it does not bind there: narrow the window and call again.

When reporting, name UniBind with the dataset's `tf_id`; for a region, name the UniBind collection and the UCSC Genome Browser. UniBind is licensed CC BY 4.0, which requires attribution.

## Errors

| You see | Do this |
|---|---|
| `ValueError: ...` | Raised before any request: an argument is blank, `max_rows` or `max_sites` is not an int of 0 or more, `collection` is not `Robust` or `Permissive`, `genome` is not one the collection's hub serves, `end` is not past `start`, the span is over 1,000,000 bp, a search filter is a list, or a `tf_id` is only dots or holds one of `/ \ % ? # ;` or a control character. Fix the argument the message names. |
| `LookupError: UniBind has no such resource: 404 Not Found: ...` | From `unibind_get_dataset`, the `tf_id` matched nothing: take IDs from a search. From another call, the site answered 404 for the address the message shows: call once more, and if it repeats, tell the user so with the message. |
| `RuntimeError: dataset walk exceeded the per-call time budget; narrow the filters or lower max_rows` | UniBind's pages took more than 40 s: add a filter or lower `max_rows`. A call with `max_rows=0` still gives `total`. |
| `RuntimeError: UniBind sent the request on to another site (...): its answer is not read`, or the same with `UCSC Genome Browser (UniBind's track hub)` first | UniBind or the UCSC Genome Browser passed the request on to the other of the two, and the call does not read an answer from there. Tell the user that, with the message, and do not fetch the address yourself. |
| `RuntimeError: pagination walk of /datasets/ returned N rows but API count=M`, or `RuntimeError: hubApi response missing track data: "..."` | UniBind's pages and its count disagree, or the UCSC Genome Browser answered without the hub's sites: call once more, and if it repeats, tell the user so with the message. |
| `HttpError: GET ... -> HTTP 400: ...`, or another 4xx but 429 | The site rejected an argument and retrying cannot help: fix the value the message names. |
| `NotDeclared: Not sent: ...` | UniBind named a next page that the call did not fetch, because its address is not one this skill declares. Tell the user that, with the message, and do not fetch the page yourself. |

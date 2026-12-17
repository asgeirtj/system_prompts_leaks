# MetaboLights

MetaboLights is EMBL-EBI's archive of metabolomics studies, each filed under an MTBLS accession with its ISA-Tab metadata, metabolite tables and raw data files. Its 4 calls list the public accessions, describe studies by accession, with the sample table on request, list a study's files, and find its raw-data files by a name pattern.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** no call searches studies by topic or title, and the calls return metadata and file paths but download no data file.

**Sends out:** MTBLS accessions and file-name patterns, to MetaboLights.

## Calls

An accession is `MTBLS` and digits, `"MTBLS1"`, in upper or lower case. The two file calls refuse any other form with `ValueError` before any request.

```python
ids = metabolights_list_studies()["accessions"][:3]
recs = metabolights_get_studies(ids)
files = metabolights_search_data_files(ids[0], pattern="*.zip")
print(recs["not_found"], [(r["accession"], r["title"], r["technologies"]) for r in recs["records"]],
      files["n_files"], files["files"][:3])
```

### `metabolights_list_studies()`

Lists every public accession. Costs 1 request.

Returns {`accessions` (distinct, in numeric order: MTBLS1, MTBLS2, ...), `count` (the length of `accessions`), `reported_count` (the count MetaboLights' answer states, or None when it states none)}.

The list holds accessions and nothing else, and reading every study costs 1 request each. Take candidate accessions from the user, a publication or another archive's cross-reference, then read their `title`, `descriptors` and `factors` with `metabolights_get_studies`.

### `metabolights_get_studies(accessions, include_samples=False, max_sample_rows_returned=200)`

Describes studies. Costs 1 request for each distinct accession; the sample table comes in the same answer.

- `accessions` list of str: `["MTBLS1", "MTBLS2"]`; one str is taken as a list of one, and duplicates are dropped.
- `include_samples` bool: True adds `sample_table` to each record.
- `max_sample_rows_returned` int: the most `rows` a sample table keeps; None keeps every row.

Returns {`n_requested` (the count of distinct accessions), `records` in the accessions' numeric order, `not_found`}. An accession that MetaboLights answers with HTTP 401, 403 or 404 (private, withdrawn or unknown), or one that holds `/ \ % ? # ;` and so is not sent, goes to `not_found`, with no exception, unless none of the accessions can be sent: then the call raises `ValueError` for one of them.

A record is {`accession`, `title`, `description`, `study_status`, `release_year`, `submission_year`, `organisms`: [{`organism`, `organism_part`}], `organism_names`, `assays`: [{`assay_number`, `measurement`, `technology`, `platform`, `filename`}], `assay_count`, `technologies`, `factors`, `descriptors`, `sample_count` (the number of rows in the study's sample table), `protocols`: [{`name`, `description`}]}. `organism_names`, `technologies`, `factors` and `descriptors` are sorted lists of distinct strings.

`sample_table` is {`headers`, `rows`: [{header: value}], `n_rows_total`, `rows_truncated`}. Read `n_rows_total` and `rows_truncated` before the rows. A header that repeats keeps only its last column's value in a row, while `headers` lists every column.

### `metabolights_get_study_files(accession, include_data_files=True)`

Lists one study's top-level folder, where its ISA-Tab files and metabolite tables sit, and every raw-data file too unless `include_data_files` is False. Costs 2 requests, or 1 with `include_data_files=False`.

Returns {`accession`, `latest_version` (MetaboLights' `latest` value), `study_folder`: [{`file`, `type`, `status`, `directory` (bool)}] with folders first, `n_study_folder_entries`, `metadata_files` (the names of the entries whose `type` begins `metadata`)}, and unless `include_data_files` is False also `data_files` and `n_data_files`: the `files` and `n_files` that `metabolights_search_data_files(accession)` returns.

### `metabolights_search_data_files(accession, pattern=None)`

Lists the files under a study's raw-data folder, `FILES`. Costs 1 request.

- `pattern` str: a glob on a file's name, `"*.mzML"`, `"*.raw"` or `"*.zip"`; None lists every data file. MetaboLights applies the pattern, and the call checks each returned name against it again. The call's check is case-sensitive: when unsure of the names' case, pass None and pick from `files` yourself. The skill declares a pattern to the network as at most 100 characters, each a letter, a digit or one of `_ . * ? [ ] ! -`, so a network that holds requests to what the skill declares refuses any other pattern.

Returns {`accession`, `pattern`, `file_match` (True) and `folder_match` (False), as sent, `files` (paths within the study, `"FILES/..."`, sorted), `n_files`}.

**`n_files` counts files, not runs.** A run can be a folder (Agilent or Bruker `.d`, Waters `.raw`), and the call asks MetaboLights not to match folders, so `"*.d"` or `"*.raw"` can miss such a run: `n_files` 0 does not show that the study has no runs. To look for them, call with `pattern=None` and count the distinct folders in the paths of `files` whose names end in `.d` or `.raw`, in capitals or not. If there are none, and no file in `files` is itself a run (`.mzML`, `.raw` or a zipped run, say), tell the user that the runs could not be counted, since the list may not reach into run folders.

## Using the data

When reporting, name MetaboLights as the source and give each study's MTBLS accession. EMBL-EBI's terms of use apply to MetaboLights' data.

## Errors

| You see | Do this |
|---|---|
| `ValueError: not a MetaboLights accession: '...'` | A file call refused the accession before any request: give `MTBLS` and digits, one accession a call. |
| `ValueError: ... must be non-empty when provided`, or `ValueError: invalid value '...' for {accession}: ...` | A blank accession or pattern, or an accession that holds one of `/ \ % ? # ;`, refused before any request: fix the argument the message names. |
| `HttpError: ... -> HTTP 404: ...`, or another 4xx but 429 | MetaboLights rejected the request and retrying cannot help. A 401, 403 or 404 from a file call means that it does not know the accession or that the study is private: check it with the user. `metabolights_get_studies` lists such an accession under `not_found` instead. |
| `RuntimeError: server returned N entries not matching pattern '...' ...` | MetaboLights matched the pattern differently from the call's own check: call with `pattern=None` and pick the names out of `files`. |
| `RuntimeError: payload has no 'content' object: not a public-study response` | MetaboLights answered one accession without a study record, which stops the whole call: call again one accession at a time to find it, and tell the user that study could not be read. |

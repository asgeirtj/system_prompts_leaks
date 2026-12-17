# PRIDE

PRIDE is EMBL-EBI's archive of proteomics data: mass-spectrometry projects under PXD accessions and affinity-proteomics projects, such as Olink panels, under PAD accessions. Its 4 calls search projects by keyword, organism, instrument or disease, fetch projects by accession, find the mass-spectrometry projects that identified a protein, and list the proteins of an affinity-proteomics project.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** the calls return project and protein metadata and fetch no spectra. Only affinity (PAD) projects list their proteins, through `pride_search_project_proteins`.

**Sends out:** search text, facet values, project accessions and UniProt accessions, to PRIDE.

## Calls

A str parameter refuses a blank value with `ValueError` before any request. An accession's case goes to PRIDE unchanged, so give it in capitals.

A **project record**, from a search or a lookup, is {`accession`, `title`, `organisms`, `organism_parts`, `diseases`, `instruments`, `experiment_types`, `softwares`, `quantification_methods`, `keywords`, `project_tags`, `submission_date` and `publication_date` (`YYYY-MM-DD`, or None), `submitters`, `lab_pis`, `affiliations`, `references`: [{`pubmed_id` (int or None), `doi` (lower case, or None), `reference_line`}], `source` (`"search"` or `"detail"`)}. The fields from `organisms` to `project_tags`, and `submitters`, `lab_pis` and `affiliations`, are sorted lists of distinct names.

```python
hits = pride_search_projects(disease="Covid-19", instrument="Orbitrap Fusion Lumos",
                             max_records_returned=10)
prot = pride_find_projects_for_protein("P04637")
print(hits["api_total"], hits["records_truncated"], [r["accession"] for r in hits["records"]],
      prot["n_records"])
```

### `pride_search_projects(keyword=None, organism=None, instrument=None, disease=None, extra_filters=None, max_records_returned=50)`

Searches projects by free text, by facets, or both; with no argument the search is unfiltered, over the whole archive. Costs 1 request for each page of 100 projects: `max_records_returned` / 100 pages, rounded up, at least 1, and fewer when a short page ends the list. The default costs 1.

- `keyword` str: free text.
- `organism`, `instrument`, `disease` str: facet values in PRIDE's exact words, `"Homo sapiens (human)"`, `"Orbitrap Fusion Lumos"`, `"Covid-19"`.
- `extra_filters` dict: {field: value} for PRIDE's other facets, under PRIDE's own field names; the call's own description gives `{"experimentTypes": "Shotgun proteomics"}`.
- `max_records_returned` int: the most `records` returned. None walks every page, 200 at most (20,000 projects).

Returns {`spec` (the search arguments given), `filter` (the facet filter as sent, or None), `api_total` (PRIDE's count of all matches, or None when PRIDE gives none), `records`: [project record], `complete`, `pages_fetched`, `n_records_returned`, `records_truncated`}.

**A facet value that misses PRIDE's exact wording returns nothing, with no error.** Search by `keyword` first and copy the value from a returned record's `organisms`, `instruments` or `diseases`.

The call asks PRIDE for the matches in `accession` order, lowest first, so a capped list holds the lowest accessions among them, whatever their relevance. `complete` is True when the pages fetched hold every match, and `records_truncated` is True when `records` was cut to `max_records_returned` or `complete` is False. Read `api_total` with `records_truncated` before the records, and raise `max_records_returned` when the rows themselves are the point.

### `pride_get_projects(accessions)`

Fetches records by accession. Costs 1 request for each distinct accession.

- `accessions` list of str: `["PXD010154"]`; one str is taken as a list of one, and duplicates are dropped.

Returns {`n_requested` (the count of distinct accessions), `records`: [project record] sorted by accession, `not_found`}. An accession PRIDE answers 404 for, or one that holds `/ \ % ? # ;` and so is not sent, goes to `not_found`, with no exception, unless none of the accessions can be sent: then the call raises `ValueError` for one of them.

### `pride_find_projects_for_protein(protein_accession)`

Finds the mass-spectrometry (PXD) projects whose identifications include a protein. Costs 1 request.

- `protein_accession` str: a UniProt accession, `"P04637"`, without an isoform suffix: the skill declares it to the network as a capital and five to nine capitals or digits, so a network that holds requests to what the skill declares refuses any other form.

Returns {`query_accession`, `n_records`, `records`: [{`protein_accession`, `n_projects`, `projects` (PXD accessions, sorted)}] sorted by `protein_accession`}. When PRIDE answers with no rows, `n_records` is 0 and `records` is empty, with no exception.

**PRIDE's protein index covers only part of its projects, so `n_projects` can be too low.** Report it as the number of projects that the index lists for the protein, not as the number of PRIDE projects that identified it. A project missing from `projects` may still have identified the protein, and so may some projects when `n_records` is 0.

### `pride_search_project_proteins(project_accession, keyword=None)`

Lists the proteins of one affinity-proteomics (PAD) project. Costs 1 request for each page of 100 proteins until a page comes back short: 200 at most.

- `project_accession` str: `"PAD000009"`. A mass-spectrometry (PXD) project gives `n_proteins` 0, with no error.
- `keyword` str: PRIDE keeps the rows that match it on protein accession, gene or protein name.

Returns {`project_accession`, `keyword`, `n_proteins`, `proteins`: [{`protein_accession`, `protein_name`, `gene`, `project_count` (PRIDE's `projectCount`)}] sorted by `protein_accession`, `complete`}. `complete` is False only when the listing ran to 20,000 rows without ending: narrow it with `keyword`.

## Using the data

When reporting, name PRIDE as the source (its data is CC0) and give each project's accession, PXD or PAD, with the publication its `references` name.

## Errors

| You see | Do this |
|---|---|
| `ValueError: ... must be non-empty when provided`, or `ValueError: invalid value '...' for {accession}: ...` | A blank string (alone, in a list or in `extra_filters`), or an accession that holds one of `/ \ % ? # ;`, refused before any request: fix the argument the message names. |
| `RuntimeError: retrieved N unique projects but API reported total_records=M (spec=...)`, or `RuntimeError: the total_records response header is not a number: ...` | PRIDE's count disagrees with the rows that arrived, or is malformed: call once more, and if it repeats, report the total as unverified. |
| `HttpError: ... -> HTTP 400: ...`, `404` or another 4xx but 429 | PRIDE rejected the request and retrying cannot help: check the accession, and the field names in `extra_filters`. |

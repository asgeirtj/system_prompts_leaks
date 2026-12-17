# MGnify

MGnify, EMBL-EBI's metagenomics resource, holds studies under MGYS accessions, each filed under its biomes, with the analyses that MGnify's pipelines ran on the study's runs and assemblies. Its 3 calls find studies by free text or under a biome lineage, describe studies by accession with their biomes and sample counts, and list a study's analyses with each one's pipeline version, experiment type, run, sample and assembly.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** the calls return study and analysis metadata; they fetch no reads and no analysis results.

**Sends out:** search text, biome lineages and MGYS accessions, to MGnify.

## Calls

A listing comes whole. The call asks for 250 records a request, follows MGnify's next-page links to the end, and raises unless the records, and their distinct accessions, add up to MGnify's own count. Write an accession as MGnify does, `MGYS` and eight digits, `"MGYS00002008"`: it goes to MGnify as written, with no change of case.

A **study record** is {`accession`, `secondary_accession`, `bioproject`, `study_name`, `biome_lineages` (sorted), `samples_count`, `centre_name`, `data_origination`, `is_private`, `last_update`}.

An **analysis record** is {`analysis_accession` (MGYA...), `study_accession`, `pipeline_version` (a str), `experiment_type` (such as amplicon, metagenomic or assembly), `analysis_status`, `run_accession`, `assembly_accession`, `sample_accession`, `instrument_platform`}. A value MGnify does not give is None.

```python
hits = mgnify_search_studies(biome_lineage="root:Host-associated:Human:Digestive system")
first = hits["records"][0]
st = mgnify_get_studies([first["accession"]], include_analyses=True)
print(hits["count"], first["study_name"], st["missing"],
      st["studies"][0]["analyses_by_experiment_type"])
```

### `mgnify_search_studies(query=None, biome_lineage=None)`

Finds studies by exactly one of its two parameters. Costs 1 request for each 250 studies found, at least 1.

- `query` str: free text.
- `biome_lineage` str: a lineage of MGnify's GOLD-style biome tree, from `root` down with `:` between levels, `"root:Host-associated:Human:Digestive system"`. Studies under its sub-lineages are included. The skill declares a lineage to the network as level names of letters, digits, spaces, `_` and `-` only, so a network that holds requests to what the skill declares refuses a name with a parenthesis or a dot.

A blank value counts as absent. Giving both, or neither, raises `ValueError` before any request.

Returns {`spec` ({`type`: "search", `query`} or {`type`: "biome", `lineage`}), `count` (MGnify's count; `records` holds that many), `pages_fetched` (the requests the call cost), `records`: [study record] sorted by `accession`}.

### `mgnify_get_studies(accessions, include_analyses=False)`

Describes studies. Costs 1 request for each distinct accession; `include_analyses` adds, for each study found, 1 request for each 250 of its analyses, at least 1.

- `accessions` list of str: `["MGYS00002008"]`; one str is taken as a list of one, and exact duplicates are dropped.
- `include_analyses` bool: True also fetches each study's analyses, as `mgnify_get_study_analyses` does.

Returns {`studies`: [study record] sorted by accession, `missing`}. An accession MGnify answers 404 for, or one that holds `/ \ % ? # ;` and so is not sent, goes to `missing`, with no exception, unless none of the accessions can be sent: then the call raises `ValueError` for one of them. With `include_analyses` the result adds `analyses`: {accession: [analysis record]}, and each study record adds `analyses_total` and the counts `analyses_by_pipeline_version` and `analyses_by_experiment_type` ({value: n}, with `unknown` for analyses that give none).

### `mgnify_get_study_analyses(accession)`

Lists every analysis of one study. Costs 1 request for each 250 analyses, at least 1.

Returns {`study_accession`, `analyses_count` (MGnify's count), `analyses`: [analysis record] sorted by `analysis_accession`}. An accession MGnify answers 404 for raises `HttpError`, since only `mgnify_get_studies` has a `missing`.

## Using the data

When reporting, name MGnify as the source and give each study's MGYS accession. EMBL-EBI's terms of use apply to MGnify's data.

## Errors

| You see | Do this |
|---|---|
| `ValueError: provide exactly one of 'query' or 'biome_lineage'` | `mgnify_search_studies` got both or neither, and a blank counts as neither: pass one. |
| `ValueError: ... must be non-empty when provided`, `ValueError: invalid value '...' for {lineage}: ...` (or `{accession}`), or `ValueError: the path value of accession is None or a list: ...` | A blank accession, a None as the only accession, a list given to `mgnify_get_study_analyses`, or a lineage or accession that holds one of `/ \ % ? # ;`, refused before any request: fix the argument the message names. |
| `HttpError: ... -> HTTP 404: ...`, or another 4xx but 429 | MGnify rejected the request and retrying cannot help. On a 404 it does not know the accession or the lineage: check the spelling with the user. |
| `RuntimeError: pagination mismatch on ...`, `pagination walk of ... is still going at page N ...`, or `pagination count on ... is not a number: ...` | MGnify's pages and its count disagree, or the count is malformed: call once more, and if it repeats, tell the user the listing could not be fetched whole. |
| `NotDeclared: Not sent: ...`, with no `redirected to` before it | MGnify named a next page at an address this skill does not declare, so the call stopped: tell the user that, with the message. Do not fetch the address yourself. |

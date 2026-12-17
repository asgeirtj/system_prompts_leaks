# Complex Portal

Complex Portal is EMBL-EBI's catalogue of macromolecular complexes, curated and predicted. Each complex has a CPX accession, an ECO evidence code, GO annotations, cross-references and a list of participants with their stoichiometry. Its 2 calls list the complexes that a protein, small molecule or RNA belongs to, and fetch a complex's full record by its CPX accession. IntAct, on its own page, holds curated evidence for binary interactions, with MI scores.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** CPX accessions and participant accessions (UniProt, ChEBI, RNAcentral), to Complex Portal.

## Calls

Search by a molecule's accession, then fetch the full records the task needs:

```python
found = complexportal_search_by_participant("P24941")
full = complexportal_get_complexes([c["complex_ac"] for c in found["complexes"][:5]])
print(found["total_reported"],
      [(c["complex_ac"], c["name"], c["predicted_complex"]) for c in found["complexes"]])
for r in full["records"]:
    print(r["complex_ac"], [(p["identifier"], p["stoichiometry_min"]) for p in r["participants"]])
```

### `complexportal_search_by_participant(accession, participants_only=True)`

Lists the complexes that match one molecule's accession. Costs 1 request for each 50 complexes found, at least 1.

- `accession` str: the molecule's UniProt accession (`"P24941"`, human CDK2), ChEBI ID or RNAcentral ID. Resolve a gene symbol to a UniProt accession first, with the `sci-bio-gene-protein-lookup` skill if it is installed.
- `participants_only` bool: True matches only complexes that list the accession as a participant. False sends the accession as free text, which also matches complexes that only mention it in a name or description.

Returns {`query_accession`, `solr_query` (the query as sent, `pxref:"P24941"` when `participants_only` is True), `total_reported` (Complex Portal's own count), `total_retrieved`, `complexes`: [{`complex_ac`, `name`, `species_name`, `taxid`, `predicted_complex`, `interactors`: [{`identifier`, `name`, `interactor_type`, `stoichiometry_raw`}]}] sorted by CPX number}.

The call fetches every page and raises unless the pages add up to `total_reported`, so `complexes` is the whole list and `total_retrieved` equals `total_reported`. `stoichiometry_raw` is Complex Portal's own text for the count, such as `minValue: n, maxValue: m`.

### `complexportal_get_complexes(complex_acs)`

Fetches full records. Costs 1 request for each distinct accession.

- `complex_acs` list of str: CPX accessions, `["CPX-2158"]`; one str is taken as a list of one. Duplicates are dropped and the input order kept.

Returns {`records`, `not_found`, `n_requested` (the accessions passed, duplicates counted)}. An accession Complex Portal does not know, or one that holds `/ \ % ? # ;` and so is not sent, goes to `not_found`, with no exception, unless none of the accessions can be sent: then the call raises `ValueError` for one of them. Each record is {`complex_ac`, `intact_ac` (the complex's accession in IntAct), `name`, `systematic_name`, `synonyms`, `species_name`, `taxid`, `predicted_complex`, `evidence`: {`eco_code`, `description`, `confidence_score`}, `participants`: [{`identifier`, `name`, `description`, `interactor_type`, `interactor_type_mi`, `biological_role`, `biological_role_mi`, `stoichiometry_min`, `stoichiometry_max`, `stoichiometry_raw`}], `go_annotations`: [{`go_id`, `aspect`, `term`}], `cross_references`: [{`database`, `identifier`, `qualifier`, `description`}], `functions`, `complex_assemblies`, `release_dates`}, with `participants` sorted by `interactor_type`, `identifier`, `name`.

`stoichiometry_min` and `stoichiometry_max` are the two numbers of `stoichiometry_raw` as ints, or None where the text holds none. `go_annotations` are the complex's Gene Ontology cross-references, and `cross_references` holds the rest.

## Using the data

When reporting, cite Complex Portal by name with each complex's CPX accession.

## Errors

| You see | Do this |
|---|---|
| `ValueError: ... must be non-empty`, or `invalid value ... for {query}: ...` (or `{complex_ac}`) | A blank string, alone or in a list, or an accession that holds `/ \ % ? # ;` is refused before any request: fix the argument the message names. |
| `RuntimeError: pagination mismatch for ...: retrieved N of M`, `pagination walk for ... is still going at page N ...`, or `totalNumberOfResults for ... is not a whole number: ...` | Complex Portal's pages and its count disagree, or the count is malformed: call once more, and if it repeats, tell the user the list could not be fetched in full. |
| `HttpError: ... -> HTTP 400: ...`, or another 4xx but 429 | Complex Portal rejected the request and retrying cannot help: check the accession's form. |

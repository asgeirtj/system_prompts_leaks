# Open Targets

The Open Targets Platform scores target–disease associations and lists drugs with their targets and mechanisms of action. Three of its 4 calls each send one fixed GraphQL query: a disease's targets ranked by association score, a disease's drugs and clinical candidates, and one drug's mechanisms and targets. The fourth sends any GraphQL query you write, for evidence, tractability, safety or a drug's indications.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** disease, Ensembl and ChEMBL IDs, and any GraphQL query you write, to Open Targets.

## Identifiers

A disease is an EFO or MONDO ID written with an underscore, `EFO_0000768` or `MONDO_0004992`. To find the ID from a disease's name, use the Ontology Lookup Service, which the `sci-bio-gene-protein-lookup` skill covers if that skill is installed, and take the matching term's `short_form`. The term's `curie` has a colon, which Open Targets does not accept. A target is an Ensembl gene ID, `ENSG00000157764`, and a drug a ChEMBL ID, `CHEMBL1201583`.

## Calls

A call costs 1 request. When Open Targets answers 200 with nothing but "Internal server error", a transient fault of the platform that comes on valid queries, or with a body that is not a JSON object, the call sends the query again, up to 3 requests in all. A str parameter refuses a blank value with `ValueError` before any request.

**Nothing is raised for a query that Open Targets rejects or an ID it does not know.** A fixed query returns {`errors`: [{`message`, ...}]} in place of its record in both cases. For a rejected query `open_targets_graphql` returns `errors` beside `data`. For an ID Open Targets does not know, the root field under `data` (`disease`, `target` or `drug`) is null. Code that indexes a result straight away then raises `KeyError` or `TypeError`, so look first for `errors` and for a null root field.

```python
top = open_targets_disease_targets("EFO_0000768", size=10)
print(top.get("errors") or [(r["target"]["approvedSymbol"], r["score"])
                            for r in top["associatedTargets"]["rows"]])
```

### Fixed queries

| Call | Parameters | Returns, or {`errors`} |
|---|---|---|
| `open_targets_disease_targets(efo_id, size=25)` | `efo_id` str: a disease ID; `size` int: how many rows Open Targets sends | {`id`, `name`, `associatedTargets`: {`count`, `rows`: [{`score`, `target`: {`id`, `approvedSymbol`}}]}}, in Open Targets' order, the highest overall association score first |
| `open_targets_disease_drugs(efo_id, size=None)` | `efo_id` str: a disease ID; `size` int: keeps only the first so many rows, in no promised order, so an approved drug can be cut. Leave it out to get every row that Open Targets sends, often hundreds | {`id`, `name`, `drugAndClinicalCandidates`: {`count`, `rows`: [{`id`, `maxClinicalStage`, `drug`: {`id`, `name`, `drugType`}}]}} |
| `open_targets_drug(chembl_id)` | `chembl_id` str: a ChEMBL ID, such as the `id` of a row's `drug` from `open_targets_disease_drugs` | {`id`, `name`, `drugType`, `maximumClinicalStage`, `mechanismsOfAction`: {`rows`: [{`mechanismOfAction`, `actionType`, `targets`: [{`id`, `approvedSymbol`}]}]}} |

`count` is Open Targets' own total, so it can exceed the length of `rows`. If it does when you gave no `size`, Open Targets sent only part of the list: say so.

`maxClinicalStage` is the highest stage that the drug has reached for this disease. Open Targets also counts a drug as approved when it has since been withdrawn, and when the approval is any country's. So don't call a drug currently approved, or FDA-approved, from this alone.

A disease can have hundreds of drugs, so don't print them all. Count the rows by `maxClinicalStage`, then print those at the stages the user asked about:

```python
from collections import Counter
found = open_targets_disease_drugs("EFO_0000768")
rows = (found.get("drugAndClinicalCandidates") or {}).get("rows") or []
print(found.get("errors") or Counter(r["maxClinicalStage"] for r in rows))
```

### `open_targets_graphql(query, variables=None)`

Sends any query, for what no fixed query covers.

- `query` str: a GraphQL query document. `variables` dict: the values of its variables.

Returns {`data`, `attempts` (how many times the query was sent)}, plus `errors` when Open Targets reports GraphQL errors and `http_status` when the answer's status is not 200, such as the 400 that answers a query it rejects.

```python
res = open_targets_graphql(
    "query($id: String!){ target(ensemblId: $id){ approvedSymbol associatedDiseases{ count } } }",
    {"id": "ENSG00000157764"})
print(res["attempts"], res.get("errors"), res["data"])
```

The root fields are `disease(efoId: String!)`, `target(ensemblId: String!)` and `drug(chemblId: String!)`. The field names below come from earlier notes on the live schema and have not been checked since: when one has changed, the message under `errors` says so, and an introspection query returns the current schema. `knownDrugs` is now `drugAndClinicalCandidates`.

| Type | Fields |
|---|---|
| Disease | `id`, `name`, `description`, `synonyms`, `therapeuticAreas`, `ancestors`, `descendants`, `parents`, `children`, `phenotypes`, `associatedTargets`, `drugAndClinicalCandidates`, `evidences`, `otarProjects`, `similarEntities` |
| Target | `id`, `approvedSymbol`, `approvedName`, `biotype`, `functionDescriptions`, `genomicLocation`, `tractability`, `safetyLiabilities`, `geneticConstraint`, `pathways`, `geneOntology`, `expressions`, `interactions`, `associatedDiseases`, `drugAndClinicalCandidates`, `prioritisation`, `pharmacogenomics` |
| Drug | `id`, `name`, `drugType`, `description`, `synonyms`, `tradeNames`, `maximumClinicalStage`, `mechanismsOfAction`, `indications`, `drugWarnings`, `adverseEvents`, `pharmacogenomics`, `crossReferences` |

## Using the data

When reporting, name the Open Targets Platform as the source, with the IDs queried. Open Targets releases its data under CC0.

## Errors

| You see | Do this |
|---|---|
| {`errors`: [{`message`: ...}]} from any call | Fix what the message names: a misspelt field, or, from a fixed query, an ID Open Targets does not know, a disease ID written with a colon included (`disease not found for {...}`, `drug not found for {...}`). An `Internal server error` that came back on all three attempts is the platform's transient fault: tell the user to try later. |
| `ValueError: ... must be non-empty when provided` | Raised before any request: fix the argument the message names. |
| `RuntimeError: POST ... failed after 3 attempts (non-JSON response (HTTP 200))` | All three attempts failed, and the last answer was a 200 whose body was not a JSON object. Do not call again; tell the user Open Targets is unavailable for now. |
| `HttpError: POST ... -> HTTP N: ...` | Open Targets answered status N with no JSON object to read. N is not a status that gets tried again, so retrying cannot help: tell the user what it answered. |

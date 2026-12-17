# CIViC

CIViC holds curated clinical evidence and assertions on cancer variants: which somatic variants predict response or resistance to a therapy, or inform diagnosis or prognosis. Its 12 calls find a gene's CIViC ID and its variants, search evidence items and AMP/ASCO/CAP-tiered assertions by molecular profile, disease, therapy and CIViC's coded fields, and fetch a record by its ID. Expert-panel classifications of a variant under the ACMG criteria are ClinGen's, which the `sci-bio-human-genetics` skill covers, if it is installed.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** gene symbols, CIViC IDs and name or enum filters, to CIViC.

## How the calls chain

CIViC's identifiers are its own, so most tasks walk gene, then variant, then evidence:

```python
gene = civic_search_genes("EGFR")["records"][0]                      # id 19
t790m = next(v for v in civic_search_variants("T790M", gene_id=gene["id"])["records"]
             if v["name"] == "T790M")
ev = civic_search_evidence(molecular_profile_id=t790m["singleVariantMolecularProfileId"],
                           evidence_type="PREDICTIVE", status="ACCEPTED")
for e in ev["records"][:5]:
    print(e["name"], e["evidenceLevel"], e["evidenceDirection"], e["significance"],
          e["disease"]["name"], [t["name"] for t in e["therapies"]], e["source"]["citation"], e["link"],
          e["description"])
```

The gene `id` from `civic_search_genes` is what `civic_gene_variants` and `civic_search_variants` take. A variant's `singleVariantMolecularProfileId` is the `molecular_profile_id` that evidence and assertion searches filter on. `civic_search_diseases`, `civic_search_therapies` and `civic_search_molecular_profiles` turn a name into its ID.

## Returns

Every call sends GraphQL queries to CIViC, one request for each page of at most 100 records, and returns one of two dictionaries.

A **search** returns {`total_count`, `pages_fetched`, `records`, `query`}. It fetches every page, so `records` holds all `total_count` records, and `pages_fetched` is the number of requests the call cost. Records come sorted by `id` from every search but `civic_search_genes`, which keeps CIViC's order. `query` repeats what was asked.

```python
civic_search_genes("EGFR")
# {"total_count": 1, "pages_fetched": 1, "query": {"mode": "search_genes", "entrez_symbol": "EGFR"},
#  "records": [{"id": 19, "name": "EGFR", "entrezId": ..., "fullName": ..., "featureAliases": [...],
#               "description": ..., "link": ...}]}
```

A **lookup** returns {`query`: {`mode`, `id`}, `found`, `record`} in one request. An ID CIViC does not know gives `found` False and `record` None, with no exception.

Records keep CIViC's camelCase field names. A record's `link` is its page on CIViC's site, a whole address for the user to open, or None: do not fetch it.

| Record | Fields |
|---|---|
| Gene | `id`, `name`, `entrezId`, `fullName`, `featureAliases`, `description`, `link` |
| Variant | `id`, `name`, `link`, `variantAliases`, `variantTypes`: [{`id`, `name`, `soid`}], `feature`: {`id`, `name`}, `singleVariantMolecularProfileId`; a gene variant adds `alleleRegistryId` (the ClinGen CAID), `clinvarIds`, `hgvsDescriptions`, `coordinates`: {`chromosome`, `start`, `stop`, `referenceBases`, `variantBases`, `referenceBuild`, `ensemblVersion`, `representativeTranscript`} |
| Evidence item | `id`, `name` (the EID), `status`, `evidenceLevel`, `evidenceType`, `evidenceDirection`, `significance`, `evidenceRating`, `variantOrigin`, `therapyInteractionType`, `description`, `link`, `disease`: {`id`, `name`, `doid`, `displayName`}, `therapies`: [{`id`, `name`, `ncitId`}], `molecularProfile`: {`id`, `name`}, `source`: {`id`, `sourceType`, `citationId`, `citation`}, `phenotypes`: [{`id`, `hpoId`, `name`}] |
| Assertion | `id`, `name` (the AID), `status`, `assertionType`, `assertionDirection`, `significance`, `ampLevel`, `summary`, `description`, `link`, `variantOrigin`, `therapyInteractionType`, `regulatoryApproval`, `fdaCompanionTest`, `nccnGuideline`: {`id`, `name`}, `nccnGuidelineVersion`, `acmgCodes`: [{`id`, `code`}], `clingenCodes`: [{`id`, `code`}], `disease`, `therapies`, `molecularProfile`, `phenotypes`, `evidenceItemsCount` |
| Molecular profile | `id`, `name`, `rawName`, `link`, `description`, `molecularProfileScore`, `isComplex`, `isMultiVariant`, `molecularProfileAliases`, `variants`: [{`id`, `name`, `feature`: {`id`, `name`}}], `evidenceCountsByStatus`: {`acceptedCount`, `submittedCount`, `rejectedCount`} |
| Disease | `id`, `name`, `displayName`, `doid`, `diseaseUrl`, `diseaseAliases`, `link` |
| Therapy | `id`, `name`, `ncitId`, `therapyUrl`, `therapyAliases`, `link` |

## Calls

A str parameter refuses a blank value with `ValueError`, before any request. An ID is CIViC's own integer.

### Searches

| Call | Parameters | Records | Costs |
|---|---|---|---|
| `civic_search_genes(entrez_symbol)` | `entrez_symbol` str: the exact Entrez symbol, `"BRAF"`. Call it first for any question about a gene | Gene | 1 request |
| `civic_gene_variants(gene_id)` | `gene_id` int: a Gene's `id` | Variant, every one CIViC curates for the gene | 1 request per 100 variants |
| `civic_search_variants(name, gene_id=None)` | `name` str: part of the variant's name, `"V600"`; `gene_id` int: keeps the search to one gene | Variant | 1 request per 100 matches |
| `civic_search_evidence(**filters)` | any of the evidence filters below, each None by default | Evidence item | 1 request per 100 matches; with no filter about 100 requests |
| `civic_search_assertions(**filters)` | any of the assertion filters below, each None by default | Assertion | 1 request per 100 matches |
| `civic_search_molecular_profiles(name)` | `name` str: part of a profile's name, `"EGFR L858R"` | Molecular profile | 1 request per 100 matches |
| `civic_search_diseases(name)` | `name` str: part of a disease's name, `"melanoma"` | Disease | 1 request per 100 matches |
| `civic_search_therapies(name)` | `name` str: part of a drug's name, `"vemurafenib"` | Therapy | 1 request per 100 matches |

### Lookups by ID

| Call | Parameter | Record | Costs |
|---|---|---|---|
| `civic_get_variant(variant_id)` | int: a variant `id`, as a molecular profile's `variants` give it | Variant | 1 request |
| `civic_get_evidence_item(evidence_id)` | int: the number of an EID, `4471` for EID4471 | Evidence item | 1 request |
| `civic_get_assertion(assertion_id)` | int: the number of an AID, `13` for AID13 | Assertion | 1 request |
| `civic_get_molecular_profile(mp_id)` | int: the `id` of a molecular profile, the variant combination that evidence attaches to | Molecular profile, with its evidence counts | 1 request |

### Filters

Name filters match substrings and ID filters match exactly. Enum filters take CIViC's own values, in capitals as below. Without `status` the call sends no status filter, so CIViC's own default applies: an assertion search can then return `SUBMITTED` assertions, which CIViC's editors have not accepted, beside `ACCEPTED` ones. Read each record's `status`, and never report a submitted record as curated evidence; `status="ACCEPTED"` leaves them out.

| Filter | Evidence | Assertions | Values |
|---|---|---|---|
| `molecular_profile_id`, `variant_id`, `disease_id`, `therapy_id`, `phenotype_id` | yes | yes | int |
| `source_id`, `assertion_id` | yes | | int |
| `evidence_id` | | yes | int |
| `disease_name`, `therapy_name`, `molecular_profile_name` | yes | yes | str |
| `variant_name`, `summary` | | yes | str |
| `evidence_type` / `assertion_type` | yes | yes | `PREDICTIVE`, `PROGNOSTIC`, `DIAGNOSTIC`, `PREDISPOSING`, `ONCOGENIC`; evidence also `FUNCTIONAL` |
| `evidence_direction` / `assertion_direction` | yes | yes | `SUPPORTS`, `DOES_NOT_SUPPORT` |
| `significance` | yes | yes | such as `SENSITIVITYRESPONSE`, `RESISTANCE`; the full set is CIViC's GraphQL enum `EvidenceSignificance`, or `AssertionSignificance` for assertions |
| `status` | yes | yes | `ACCEPTED`, `SUBMITTED`, `REJECTED`, `ALL` |
| `evidence_level` | yes | | `A` to `E` |
| `evidence_rating` | yes | | int |
| `variant_origin` | yes | | such as `SOMATIC`, `RARE_GERMLINE`; the full set is CIViC's GraphQL enum `VariantOrigin` |
| `amp_level` | | yes | such as `TIER_I_LEVEL_A`; the full set is CIViC's GraphQL enum `AmpLevel` |

## Using the data

Read `total_count` before the records, or `found` on a lookup. When reporting, name CIViC as the source (its data is CC0) and give each item's EID or AID and its `link`. An evidence item's `source.citation` names its paper. Read `significance` only with its direction, an evidence item's `evidenceDirection` or an assertion's `assertionDirection`, and report the two together. Where an answer bears on a person's care, say that these records are not medical advice and that a clinician should decide.

What `DOES_NOT_SUPPORT` says of an evidence item depends on its type, by CIViC's documentation. On predictive evidence, the study does not support an interaction between the variant and a drug, or was inconclusive. The direction does not say what the study found, so read the item's `description`: report what it says of this item's variant and drug, and where it does not settle the question, say that first. On predisposing or oncogenic evidence, it supports a benign role or, where the significance is protective, the lack of a protective role. On diagnostic, prognostic or functional evidence, the study does not support the effect that `significance` names.

**An evidence or assertion search with no filter walks the whole corpus.** Pass at least one filter that narrows the set, such as `molecular_profile_id`, `disease_name` or `therapy_name`.

## Errors

| You see | Do this |
|---|---|
| `ValueError: ... must be non-empty ...` | Raised before any request: fix the argument the message names. |
| `RuntimeError: CIViC GraphQL error: '[{"message": ...}]'` | CIViC rejected an enum value outside its set, or a string where an integer ID is expected: fix the value, using the spellings under Filters. |
| `RuntimeError: evidenceItems: retrieved N nodes but totalCount=M` | CIViC's count disagrees with what arrived: call once more, and if it repeats, report the total as unverified. |
| `TypeError: ... got an unexpected keyword argument '...'` | The filter's name is not one the call takes: use the names under Filters. |
| `HttpError: ... -> HTTP 400: ...`, or another 4xx but 429 | CIViC rejected an argument and retrying cannot help: fix the value the message names. |

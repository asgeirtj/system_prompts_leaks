# Drugs@FDA

Drugs@FDA is FDA's database of approved and tentatively approved US drug applications (NDAs, ANDAs and BLAs), which openFDA publishes: each application's sponsor, its products with their marketing status and therapeutic-equivalence (TE) codes, and its dated submission history. Its 6 calls search applications by filters, fetch one by its number, count applications by a field, give dataset-wide figures, list pharmacologic classes and find a brand's generic equivalents. A drug's label text is on the openFDA drug labels page.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** Drugs@FDA holds no CBER-regulated biologics (vaccines, blood products, cell and gene therapies), and these calls reach no adverse-event reports, recalls, devices or other countries' regulators.

**Sends out:** drug, ingredient, sponsor and class names, application numbers, date bounds and any raw search string you write, to openFDA.

## Records

An **application record** is {`application_number`, `sponsor_name`, `products`: [{`product_number`, `brand_name`, `dosage_form`, `route`, `marketing_status`, `te_code`, `reference_drug`, `reference_standard`, `active_ingredients`: [{`name`, `strength`}]}] by `product_number`, `submissions`: [{`submission_type`, `submission_number`, `submission_status`, `submission_status_date`, `submission_class_code`, `submission_class_code_description`, `review_priority`}] by type, number and date, and eleven sorted lists from the harmonized block, the standardized names, identifiers and pharmacologic classes that openFDA adds to an application: `openfda_generic_name`, `openfda_brand_name`, `openfda_manufacturer_name`, `openfda_substance_name`, `openfda_unii`, `openfda_rxcui`, `openfda_product_ndc`, `openfda_pharm_class_epc`, `openfda_pharm_class_moa`, `openfda_pharm_class_cs`, `openfda_pharm_class_pe`}. Every record has every key. A text value that Drugs@FDA does not give is None, and so is an `openfda_` list that the block lacks; many older applications have no block at all. Dates read YYYY-MM-DD. An application's first approval is the submission whose `submission_type` is "ORIG" and `submission_status` is "AP".

A **bucket** is {`term`, `count`}: one value of a field and the number of applications that have it.

## Calls

A str parameter refuses a blank value, and `max_records` or `max_buckets` anything but a positive int, with `ValueError` before any request. Finding nothing is no error: a search returns `total` 0 and a count returns no buckets.

```python
apps = search_drug_applications(active_ingredient="SOTORASIB")
for app in apps["records"]:
    approved = [s["submission_status_date"] for s in app["submissions"]
                if s["submission_type"] == "ORIG" and s["submission_status"] == "AP"]
    print(app["application_number"], app["sponsor_name"], approved,
          [(p["brand_name"], p["marketing_status"], p["te_code"]) for p in app["products"]])
```

### `search_drug_applications(brand=None, generic=None, active_ingredient=None, sponsor=None, marketing_status=None, dosage_form=None, route=None, pharm_class=None, pharm_class_type="epc", search_type="and", submission_date_from=None, submission_date_to=None, raw_search=None, max_records=100)`

Searches applications by any mix of filters. **Costs 1 request for each 1,000 applications that match, whatever `max_records` is**, and 1 when none match: a filter that matches 20,000 costs 20 requests. When more than 26,000 match, the call raises `RuntimeError`, because openFDA serves no records beyond the 26,000th. When a filter may match thousands, add another or bound the submission dates.

- `brand`, `active_ingredient`, `dosage_form`, `route` str: each matched as an exact phrase against the field of that name, so pass values in FDA's own vocabulary, `"PARICALCITOL"`. A phrase also matches inside a longer name: `"ESTRADIOL"` finds every ETHINYL ESTRADIOL product too, so compare whole names in the records before counting.
- `sponsor` str: matched against the whole stored name, in capitals, and one company usually has several: LILLY and ELI LILLY AND CO, ABBVIE and ABBVIE INC. Find its names with `count_drug_applications("sponsor_name")`, which gives the 1,000 commonest and so not all, and `count_drug_applications("sponsor_name", brand=...)` for some of its drugs; then search each name and add up. Report what one name finds as that name's, not as the company's total.
- `marketing_status` str: `"Prescription"`, `"Over-the-counter"`, `"Discontinued"` or `"None (Tentative Approval)"`. An application matches when any one of its products has the status, so the buckets of a `marketing_status` count overlap. An application is discontinued only when all its products are, and may not be sold in the US when all are tentative and no `ORIG` submission has status `AP`: leave the latter out of a count of approved drugs or generics. Read `submissions` for that alone: a Prescription or Over-the-counter product counts by its status, whatever its application's submissions.
- `generic` str, and `pharm_class` str with `pharm_class_type` `"epc"` (established pharmacologic class), `"moa"` (mechanism of action), `"cs"` (chemical structure) or `"pe"` (physiologic effect): matched against the harmonized block, so they miss the applications that lack it. Write a class name as `list_pharmacologic_classes` gives it, `"Kinase Inhibitor [EPC]"`. It also matches inside a longer class name, so compare the records' `openfda_pharm_class_` lists before counting.
- `search_type` str: `"and"`, every filter must match, or `"or"`, any one. Two filters on products can be met by two different products of one application.
- `submission_date_from`, `submission_date_to` str: YYYY-MM-DD or YYYYMMDD bounds, inclusive, on any submission's status date, so a later supplement brings an old approval into range. Under `search_type="or"` an application must match any one filter and also fall inside the bounds.
- `raw_search` str: a whole openFDA search string such as `products.brand_name:"ZEMPLAR" AND products.marketing_status:"Prescription"`, sent in place of the filters and the date bounds. A result's `search` key shows the syntax. Put spaces between its terms: a `+` is sent encoded and the query fails.
- `max_records` int: the most records returned.

Returns {`search` (the string sent), `total` (openFDA's count of matches), `n_returned`, `truncated`, `order` (the ordering, in words), `note` (only when truncated: how many were dropped), `last_updated` (the dataset's date; None when nothing matched), `records`: application records}. Records come newest first, ordered by each application's latest `submission_status_date`; when a date bound is given, only dates inside the bounds count. So `max_records` drops the oldest.

### `get_drug_application(application_number)`

Fetches one application. Costs 1 request.

- `application_number` str: `NDA`, `ANDA` or `BLA` in capitals, then six digits: `"NDA020702"`, `"ANDA076543"`, `"BLA125514"`. Any other form raises `ValueError` before any request.

Returns {`application_number`, `found`, `record`}: `record` is an application record, or None with `found` False for a number Drugs@FDA does not hold.

### `count_drug_applications(count_field, brand=None, generic=None, active_ingredient=None, sponsor=None, marketing_status=None, dosage_form=None, route=None, pharm_class=None, pharm_class_type="epc", search_type="and", max_buckets=1000)`

Counts applications for each value of one field, over the whole dataset or over the applications the filters match. Costs 1 request.

- `count_field` str: `sponsor_name`, `application_number`, `dosage_form`, `route`, `marketing_status`, `te_code`, `pharm_class_epc`, `pharm_class_moa`, `pharm_class_cs` or `pharm_class_pe`. Any other string goes to openFDA as a raw field path.
- The eight filters, `pharm_class_type` and `search_type` are those of `search_drug_applications`; this call has no date bounds and no `raw_search`.
- `max_buckets` int: the most buckets; openFDA returns 1,000 at most.

Returns {`count_field`, `api_field` (the openFDA field counted), `n_buckets`, `may_be_truncated` (True when the buckets reached `max_buckets` or openFDA's 1,000, so there may be more), `bucket_sum` (the counts of these buckets added up), `buckets`: buckets, in openFDA's order, largest first}. A raw path that openFDA cannot count raises `HttpError` or comes back as `buckets` [] with no error, so check the path before reporting a zero.

### `get_drug_statistics()`

Gives dataset-wide figures. Costs 5 requests.

Returns {`total_applications`, `last_updated`, `marketing_status`: buckets, `dosage_form_top`, `route_top` and `sponsor_top` (the first 25 buckets of each, in openFDA's order, largest first), `dosage_form_distinct` and `route_distinct` (how many values the field has, counted up to 1,000)}.

### `list_pharmacologic_classes(class_type="epc", max_buckets=1000)`

Lists openFDA's class names, to pass as `pharm_class`. Costs 1 request.

- `class_type` str: `"epc"`, `"moa"`, `"cs"` or `"pe"`, as `pharm_class_type` above.
- `max_buckets` int: the most classes returned; openFDA gives 1,000 at most.

Returns {`class_type`, `n_classes`, `may_be_truncated` (True when the classes reached `max_buckets` or openFDA's 1,000, so there may be more), `classes`: buckets, in openFDA's order, largest first}. The counts cover only applications that have a harmonized block.

### `get_generic_equivalents(brand)`

Takes the sets of active ingredients of the products whose name is this brand, or, when none is (`"ADDERALL"` is stored as ADDERALL 10 and the like), of every product of the applications with a brand name that contains it. Then returns every application, generic or the brand's own, with a product whose set is exactly one of these; strengths, dosage forms and routes are ignored. Not for biologics: a biosimilar's ingredient name ends in four letters of its own (ADALIMUMAB-ATTO), so it is not returned; search `active_ingredient` by the bare name instead. A shared core name does not prove a biosimilar (TRASTUZUMAB also finds Kadcyla, Enhertu and Phesgo), and Drugs@FDA does not mark them. Costs 1 request for the brand and 1 for each of these sets, plus 1 for each further 1,000 applications that any of these searches matches. Each set is searched by its alphabetically first ingredient and every match is downloaded, so a common ingredient costs many requests.

For a drug given by its generic name, use `search_drug_applications(active_ingredient=..., max_records=1000)`, raise `max_records` if `truncated`, and count its rows by set of ingredients, since it also finds salts and combinations. An ingredient's name raises `ValueError` here where a product's brand name holds it (`"MIDAZOLAM"`), so in a loop over names catch it for each; where none does, the lists are empty, which says nothing of the drug.

- `brand` str: matched as an exact phrase against product brand names, `"ZEMPLAR"`.

Returns {`brand`, `brand_names` and `reference_applications` (of the applications with a brand name that contains the brand, the names of the products with one of these sets, and the applications' numbers: WELLBUTRIN XL too for `"WELLBUTRIN"`), `brand_names_left_out` (their other products' names, with other sets of ingredients or none: BENICAR HCT for `"BENICAR"`), `active_ingredient_sets`: [[names]], `tentative_applications` (the numbers of the equivalents whose products are all tentatively approved, and with no approved (`AP`) `ORIG` submission, so that they may not be sold in the US), `equivalents`: application records by `application_number`, those whose products are all Discontinued included, so count these apart before saying how many are sold}; a brand that matches nothing gives empty lists, and one whose products list no ingredient gives its applications with no `active_ingredient_sets` and no `equivalents`, which says nothing of generics. When there are several sets, count each by itself. A name left out can be the same drug as another salt or its base (XOPENEX HFA for `"XOPENEX"`): name it in the answer, and call again with it when the question covers the drug. Each product's `te_code` marks its substitutability.

## Using the data

Read `total`, `n_returned` and `truncated` before the records. When `may_be_truncated` is True, raise `max_buckets` (1,000 at most) or report `n_buckets` or `n_classes` as "at least" that many.

`last_updated`, which a search and `get_drug_statistics` return, is the date of the Drugs@FDA dataset. The dataset can trail new approvals by days, so cross-check a "most recent" answer against a current source.

When reporting, name openFDA and the dataset, Drugs@FDA, with that date beside each fact. openFDA's data are in the public domain under CC0. openFDA says of its own data: "Do not rely on openFDA to make decisions regarding medical care." Where an answer bears on a person's care, pass that warning on.

## Errors

| You see | Do this |
|---|---|
| `ValueError: '...' is an ingredient's name, not a brand: ...` | `get_generic_equivalents` takes a brand: make the call that the message names. |
| `ValueError: ...`, other than that one | Raised before any request: fix the argument the message names. A search needs at least one filter, date bound or `raw_search`. |
| `RuntimeError: search matches N applications (> 26000 reachable via skip pagination); narrow it ...` | Add a filter or bound the submission dates, then call again. |
| `RuntimeError: retrieval incomplete: got N of M (...); openFDA's pages disagreed with its reported total, so run the call again` | Call once more. If it repeats, report the total the message gives and say the records could not be fetched whole. |
| `HttpError: GET ... -> HTTP 400: '...'`, or `... -> HTTP 404: '...'` | openFDA rejected the query (400), or answered 404 with a code other than `NOT_FOUND`, the one the calls read as no match; retrying cannot help. Fix the `raw_search` syntax, or count by one of the ten `count_field` names (on a raw path, add or drop `.exact`). |

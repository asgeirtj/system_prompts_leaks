# openFDA drug labels

openFDA publishes FDA's drug product labels (Structured Product Labeling, SPL): the prescribing information or package insert of a US drug product, one whole document for each label, with its version and effective date. Its 1 call searches labels by active ingredient, generic or brand name, route or product type, and returns each label's names, whether it carries a boxed warning, which warning sections it has and its indications, or the text of the sections asked for. A drug's approval history, marketing status and generic equivalents are on the Drugs@FDA page.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** adverse-event reports, recalls, devices and other countries' regulators are not covered.

**Sends out:** drug and ingredient names, route and product-type filters and any raw search string you write, to openFDA.

## Calls

### `search_drug_labels(active_ingredient=None, generic_name=None, brand_name=None, route=None, product_type=None, exact=False, raw_search=None, sections=None, max_records=50)`

Searches labels by filters that must all match. Costs 1 request for each 1,000 labels returned: 1 at the default `max_records`, and 1 when nothing matches.

- `active_ingredient`, `generic_name`, `brand_name`, `route` str: matched against the substance, generic, brand and route names in the label's harmonized block, the standardized names that openFDA adds to a label. About two labels in three have no such block and no filter finds them, so a `total` is "at least" and 0 doesn't show that there is no label: try `raw_search='spl_product_data_elements:"NAME"'`, which is the label's own list of products and ingredients, inactive ones too; ask for it in `sections` to see which product each label is for.
- `product_type` str: `"HUMAN PRESCRIPTION DRUG"` or `"HUMAN OTC DRUG"`.
- `exact` bool: openFDA tokenizes the five filters above, so `brand_name="Tylenol"` also matches "Tylenol Extra Strength" and `active_ingredient="FENTANYL"` also matches "FENTANYL CITRATE"; with True a filter matches only the whole name.
- `raw_search` str: a whole openFDA search string such as `openfda.brand_name:"Xeljanz"`, sent in place of the filters. A result's `search` key shows the syntax. Put spaces between its terms, not `+`, which is sent encoded.
- `sections` list of str (one str is taken as a list of one): openFDA's label field names, such as `boxed_warning`, `dosage_and_administration`, `contraindications`, `warnings_and_cautions` (`warnings` on older labels), `adverse_reactions` or `drug_interactions`. Names that are easily missed: `indications_and_usage`, `overdosage`, `storage_and_handling`, and `use_in_specific_populations`, which on newer labels holds lactation (`nursing_mothers` on older ones) and renal and hepatic impairment. With `sections` a record holds those sections' text, as below.
- `max_records` int: the most labels returned; no more than 26,000 can be reached.

Returns {`search` (the string sent), `total` (openFDA's count of matching labels), `n_returned`, `truncated` (`total` is more than `n_returned`), `records`}, the records sorted by `set_id`. No match gives `total` 0 and no error.

Without `sections` a record is {`set_id`, `spl_id`, `spl_version`, `effective_time`, `brand_name`, `generic_name`, `substance_name`, `manufacturer_name`, `route`, `product_type`, `application_number`, `has_boxed_warning`, `warning_sections_present`, `indications_and_usage`}. The seven from `brand_name` to `application_number` are sorted lists, empty for a label with no harmonized block. `warning_sections_present` lists which of these sections the label has: `boxed_warning`, `warnings`, `warnings_and_cautions`, `contraindications`, `precautions`, `general_precautions`, `adverse_reactions`, `drug_interactions`, `do_not_use`, `stop_use`, `ask_doctor`, `ask_doctor_or_pharmacist` and `when_using`. `indications_and_usage` is the section's text, or None.

With `sections` a record is {`set_id`, `effective_time`, `brand_name`, `generic_name`, `manufacturer_name`} plus one key for each section asked for, whose value is the section's text with paragraphs joined by newlines, or None when openFDA has no text under that name. None doesn't show that the label says nothing on the subject: check the name, and the section that could contain it. The answer then also has `sections_not_found`, the names that none of the returned labels has.

`set_id` and `effective_time` (YYYYMMDD, as openFDA writes it) identify the label version.

```python
labels = search_drug_labels(active_ingredient="ACETAMINOPHEN", product_type="HUMAN OTC DRUG",
                            sections=["boxed_warning", "dosage_and_administration"], max_records=5)
for label in labels["records"]:
    print(label["set_id"], label["effective_time"], label["brand_name"], label["boxed_warning"],
          (label["dosage_and_administration"] or "")[:300])
```

## Using the data

Read `total`, `n_returned` and `truncated` before the records. Many labels match one ingredient, each from one manufacturer at one date, so filter by `product_type` or `route` and tell labels apart by `effective_time` and `manufacturer_name`.

Label texts are long. When a task needs the text of many labels, write it to a file for the user and keep the reply to counts and quoted passages.

When reporting, name openFDA and the dataset, FDA drug labeling, with the label's `set_id` and `effective_time` beside each fact. openFDA's data are in the public domain under CC0. openFDA says of its own data: "Do not rely on openFDA to make decisions regarding medical care." Where an answer bears on a person's care, pass that warning on.

## Errors

| You see | Do this |
|---|---|
| `ValueError: ...` | Raised before any request, for a blank str, a blank entry in `sections`, a `max_records` that is no positive int, or a call with no filter and no `raw_search`: fix the argument the message names. |
| `HttpError: GET ... -> HTTP 400: '...'`, or another 4xx but 429 | openFDA rejected the query and retrying cannot help: fix the `raw_search` syntax, or tell the user what openFDA answered. |

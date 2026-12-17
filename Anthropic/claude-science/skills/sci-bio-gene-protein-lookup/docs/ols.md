# Ontology Lookup Service (OLS)

The Ontology Lookup Service (OLS) is EMBL-EBI's service for looking up terms in ontologies such as EFO, MONDO, GO, the Cell Ontology, UBERON and ChEBI. Its 3 calls find the term for a name, describe a term with its synonyms, description and parents or list its children, ancestors or descendants, and give an ontology's ID, version and number of terms. For a compound's curated entry and roles use ChEBI, and for its reactions Rhea, both in the `sci-chem-small-molecules` skill if it is installed.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** search text, ontology IDs, and term CURIEs or IRIs, to OLS.

## Calls

An ontology's ID is lower-case, `"efo"` or `"cl"`, and only the search lower-cases an ID it is given. A str parameter refuses a blank value with `ValueError` before any request.

```python
hits = search_ontology_terms("astrocyte", ontologies=["cl"], max_results=5)
term = get_ontology_term("cl", hits["terms"][0]["curie"])
kin = get_ontology_term("cl", term["curie"], relation="descendants")
print(hits["total_found"], term["label"], term["parents"], kin["term_count"], kin["complete"])
```

### `search_ontology_terms(query, ontologies=None, exact=False, include_obsolete=False, max_results=25)`

Finds the terms that match a name. Costs 1 request.

- `query` str: the name, `"Crohn's disease"`.
- `ontologies` list of str: the IDs of the ontologies to search, such as `["efo"]`, `["cl"]` or `["chebi"]`; one str is taken as a list of one. None or an empty list sends no ontology filter. An ID OLS does not hold raises nothing, it only adds no hits: before reporting that there are none, look for the ID, in lower case, in `not_found` of `list_ontologies([...])`. HPO's ID is `"hp"`.
- `exact` bool: True asks OLS for whole-string matches only.
- `include_obsolete` bool: True asks for obsolete terms as well. A hit does not say whether it is obsolete; the term's record does.
- `max_results` int: how many hits to ask OLS for, 1000 at most: the skill declares 1 to 1000 to the network, so a network that holds requests to what the skill declares refuses a larger number. The call reads no second page, so raise it when `truncated` is True and more hits are wanted, or narrow the search with `ontologies` or `exact`.

Returns {`query`, `ontologies`, `total_found` (OLS's count of every match), `n_returned`, `truncated` (True when OLS counts more than came back), `terms`}, with `terms` in the order OLS gives them. A hit is {`curie` (the OBO ID, `"CL:0000127"`, or the `short_form` where OLS gives no OBO ID), `iri`, `label`, `short_form`, `ontology` (the ID of the ontology holding this copy: a term that several ontologies import can come back once for each), `description`, `type`, `is_defining_ontology`}. The last three are passed on as OLS gives them, and a field OLS leaves out is None.

### `get_ontology_term(ontology, term_id, relation=None, include_parents=True)`

Describes one term, or with `relation` lists the terms related to it.

- `ontology` str: the ID of the ontology to read the term in, `"cl"`.
- `term_id` str: a CURIE, `"CL:0000127"`, looked up as the term's OBO ID, or a full IRI (a value that begins `http://` or `https://`), looked up as its IRI. A hit carries both.
- `relation` str: `"parents"`, `"children"`, `"ancestors"` or `"descendants"`. The `hierarchical` forms `"hierarchicalChildren"`, `"hierarchicalAncestors"` and `"hierarchicalDescendants"` also follow part_of. `"hierarchicalParents"` (the direct parents with part_of) is not offered and raises `ValueError` before any request. The nearest are `"parents"` (no part_of) and `"hierarchicalAncestors"` (not direct only); neither is the same list, so tell the user which one stands in for it.
- `include_parents` bool: False reads no parents and leaves `parents` None. With a `relation` it changes nothing.

Costs 1 request for the term, then 1 for each page of related terms: the term's parents, or with `relation` that relation's terms (the parents are then not read). It asks for 500 terms a page, walks every page OLS counts and checks the count, so N related terms cost ceil(N/500) requests, at least 1, if OLS serves 500 a page, and more if it serves fewer. A call without `relation` costs 2, or 1 with `include_parents` False.

Without `relation`, returns the term's record: {`curie`, `iri`, `label`, `ontology`, `short_form`, `synonyms` (sorted, each once), `description` (a list of strings), `is_obsolete` and `has_children` (True or False), `parents`: [{`curie`, `iri`, `label`}] sorted by `curie`, then `iri`}. `parents` holds what the relation `"parents"` lists.

With `relation`, returns {`root` (the term's own record), `relation`, `total_elements` (OLS's count of the related terms), `term_count` (how many arrived, an IRI that came twice counted once), `complete` (True when `term_count` equals `total_elements`), `terms` (a record for each, sorted by `curie`, then `iri`)}. `root` and every record in `terms` have `parents` None.

A 404 from OLS for the first page reads as no related terms, the same as a term that has none: `parents` [], or `terms` [] with `complete` True. If `root` has `has_children` True and `"children"` comes back empty, say that its children could not be read.

### `list_ontologies(ontology_ids=None)`

Gives an ontology's ID, title, version and number of terms.

- `ontology_ids` list of str: `["efo", "cl", "go"]`; one str is taken as a list of one. None or an empty list asks for the catalogue, every ontology OLS holds.

With IDs, it costs 1 request for each and returns {`records` (in the order asked), `not_found` (the IDs OLS answered 404 for, and any that hold `/ \ % ? # ;` and so are not sent)}: an unknown ID raises nothing, but if none of the IDs can be sent, the call raises `ValueError` for one of them. For the catalogue, it costs 1 request for each page of 500 ontologies and returns {`records` (sorted by `ontology_id`), `total_elements` (OLS's count), `complete` (True when that many arrived and no `ontology_id` came twice)}.

A record is {`ontology_id`, `title`, `version`, `version_iri`, `loaded`, `updated`, `status`, `num_terms`, `num_properties`, `num_individuals`, `homepage`, `preferred_prefix`, `namespace`, `file_location`, `languages` (sorted), `description` (its first 300 characters and `...` when it is longer)}; a field OLS leaves out is None. `num_terms` counts every class in the file OLS loaded, imported ones included, so it is not the ontology's own size: for that, count the `curie`s with the ontology's prefix among the descendants of its root (each root, in GO), and say that it is so counted.

## Using the data

Before `terms` or `records`, read `truncated` on a search and `complete` on a relation or the catalogue. When `complete` is False, tell the user that what arrived does not match OLS's count.

**The descendants of a term near an ontology's root are most of the ontology, 500 terms a request.** `num_terms` from `list_ontologies` is the bound. Ask for `"children"` when one level answers the question.

When reporting, name the ontology with the term identifiers used and the ontology's `version`, which `list_ontologies` gives.

## Errors

| You see | Do this |
|---|---|
| `LookupError: Term '...' not found in ontology '...'` | The look-up found no term: OLS answered 404, or a page with no term, for that ontology and ID. Take the ontology's ID from a hit's `ontology` or from `list_ontologies`, and the term from a hit's `curie`, or its `iri` when the `curie` finds nothing. |
| `ValueError: ...` | That value was not sent: fix the argument the message names. |
| `HttpError: ... -> HTTP 400: '...'`, or another 4xx but 429 | OLS refused the request as sent and retrying cannot help: fix the argument that its quoted answer points to. |

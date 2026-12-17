# ChEBI

ChEBI (Chemical Entities of Biological Interest) is a curated dictionary and ontology of small molecules, their classes and their roles. Its 3 calls search the entities by name, synonym, formula or InChIKey, fetch one entity's curated entry, and give its direct relations in the ontology. The Ontology Lookup Service (OLS), in the `sci-bio-gene-protein-lookup` skill if it is installed, walks ChEBI's class hierarchy beyond direct relations; Rhea lists the reactions a compound takes part in, and PubChem gives computed properties, bioassay outcomes and hazards.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** search text and ChEBI IDs, to ChEBI.

**Terms:** ChEBI's data are licensed CC BY 4.0, which requires attribution.

## Calls

A `chebi_id` is `"CHEBI:27732"`, `"27732"` or the int 27732. An ID in another form, a blank `term` or a `max_results` outside 1 to 100 raises `ValueError` before any request, and an ID that ChEBI does not know raises `LookupError`. `chebi_get_entity` and `chebi_get_ontology` each fetch the same ChEBI record and return their own part of it, so an entity's entry and its relations together cost 2 requests.

```python
hits = chebi_search("caffeine", max_results=5)
chebi_id = hits["results"][0]["chebi_accession"]
entity = chebi_get_entity(chebi_id)               # roles, inchikey, synonyms
parents = chebi_get_ontology(chebi_id, relation_type="is a")["outgoing_relations"]
print(hits["api_total"], entity["name"], [r["name"] for r in entity["roles"]],
      [p["final_name"] for p in parents])
```

A search hit and an entity's entry share ten **entity fields**: `chebi_accession` (the ChEBI ID), `name`, `definition`, `stars` (3 means curated by ChEBI), `formula`, `charge`, `mass`, `monoisotopic_mass`, `smiles` and `inchikey`.

### `chebi_search(term, max_results=20, page=1)`

Finds the ChEBI ID for a name, synonym, formula or InChIKey. Costs 1 request, which fetches one page.

- `term` str: the text to search for.
- `max_results` int: the page's size, from 1 to 100.
- `page` int: the page to fetch, counted from 1.

Returns {`term`, `page`, `size` (the `max_results` given), `api_total` (ChEBI's own count of matches: more pages exist while it is above `page` × `size`), `number_pages`, `results`: [the entity fields and `score`]}, in the order ChEBI gives.

### `chebi_get_entity(chebi_id, max_synonyms=30, max_xrefs=50)`

Gives one entity's names, structure, roles and cross-references. Costs 1 request.

- `max_synonyms`, `max_xrefs` int: the most `synonyms` and `xrefs` returned.

Returns the entity fields and `inchi`, `iupac_names`, `synonyms`, `n_synonyms_total`, `synonyms_truncated`, `secondary_ids`, `xrefs`: [{`type`, `accession`, `source`, `url`}] sorted by `type`, `n_xrefs_total`, `xrefs_truncated`, `roles`: [{`chebi_accession`, `name`, `definition`}], `modified_on` and `is_released`. An xref's `url` is for the user to open: do not fetch it.

### `chebi_get_ontology(chebi_id, relation_type=None, max_relations=100)`

Gives an entity's direct relations in both directions: the outgoing ones say what the entity is, the incoming ones what points at it. Costs 1 request.

- `relation_type` str: keeps the relations of exactly that type, such as `"is a"`, `"has role"`, `"has part"`, `"has functional parent"`, `"is conjugate acid of"`, `"is conjugate base of"`, `"is tautomer of"` or `"is enantiomer of"`; None keeps every type.
- `max_relations` int: the most relations returned in each direction.

Returns {`chebi_accession`, `name`, `relation_type_filter`, `outgoing_relations`, `n_outgoing_total`, `outgoing_truncated`, `incoming_relations`, `n_incoming_total`, `incoming_truncated`}. A relation is {`relation_type`, `init_chebi_id`, `init_name`, `final_chebi_id`, `final_name`}, read as init, relation, final. This entity is the init of each outgoing relation and the final of each incoming one. The two totals count the relations that pass `relation_type`, before the cap.

## Using the data

Read the totals before the lists: `api_total` and the `n_..._total` counts give the full counts, and a `..._truncated` flag says a cap cut its list.

When reporting, name ChEBI as the source, with the ChEBI IDs used.

## Errors

| You see | Do this |
|---|---|
| `LookupError: ChEBI has no such record: 'No Compound matches the given query.'`, or `LookupError: ChEBI has no such record (404 for ...)` | The ChEBI ID matched nothing: take IDs from `chebi_search`. From `chebi_search` itself the same error quotes what ChEBI said of the `term` or `page`: do not send the same again. |
| `ValueError: not a ChEBI ID: '...'`, `ValueError: term must be non-empty` or `ValueError: max_results must be in [1, 100]` | Raised before any request: fix the argument the message names. |
| `HttpError: ... -> HTTP 400: ...`, or another 4xx but 404 and 429 | ChEBI rejected the request and a retry cannot help: check `term` and `page`, and tell the user what ChEBI said. |

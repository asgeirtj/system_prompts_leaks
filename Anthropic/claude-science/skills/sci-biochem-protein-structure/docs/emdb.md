# EMDB

EMDB, the Electron Microscopy Data Bank, holds cryo-EM maps and tomograms with their sample, imaging, citation and validation records. Its 4 calls search entries with a Solr query and, for EMD accessions such as `EMD-1234`, fetch a summary with the fitted PDB IDs and the citation, one section of the full record, and the map's validation scores, such as Q-score and atom inclusion.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** the calls return metadata and identifiers, and download no map. RCSB PDB gives the chains and ligands of the atomic models fitted to a map.

**Sends out:** EMD accessions and Solr queries, to EMDB.

## Calls

The three `emdb_get_...` calls take `emdb_ids`, a list of EMD accessions, each written `"EMD-1234"`, `"emd-1234"` or `"1234"` (one str or int is taken as a list of one). They cost 1 request for each ID, a repeated ID included, and return {`n_requested`, `records`} with one record for each ID in the order given. An accession EMDB does not know gives {`emdb_id`, `error`: "not_found"} in its record's place, with no exception. A blank accession, or one that is not digits after the optional `EMD-`, raises `ValueError` before any request and fails the whole list.

```python
hits = emdb_search_entries('title:"apoferritin" AND resolution:[0 TO 1.5]', max_rows=200)
released = [r for r in hits["records"] if r["current_status"] == "REL"]
entries = emdb_get_entries([r["emdb_id"] for r in released[:10]])
first = entries["records"][0]
val = emdb_get_validation([first["emdb_id"]])
print(hits["num_found_released"], first["title"], first["resolution_angstrom"],
      first["fitted_pdb_ids"], first["citation"], val["records"][0].get("qscore_average"))
```

### `emdb_search_entries(query, max_rows=1000)`

Costs 1 request for the count, then 1 for each page of 200 rows until a page comes back short or `max_rows` is reached: 6 at most with the default `max_rows`.

- `query` str: a query in Solr's syntax over EMDB's fields, such as `'title:"apoferritin" AND resolution:[0 TO 1.5]'`, `'structure_determination_method:"singleParticle"'` or `'current_status:"REL" AND release_date:[2024-01-01T00:00:00Z TO *]'`. `structure_determination_method` takes `singleParticle`, `helical`, `tomography`, `subtomogramAveraging` and `electronCrystallography`. The query travels in the request's path, which cannot carry `/ \ % ? # ;`: write it without Solr's `?` wildcard (use `*`), backslash escapes or `/regex/`. A blank query raises `ValueError`. The skill declares the query to the network as at most 500 characters that begin with a letter or digit and hold only letters, digits, spaces and `_ . : " [ ] ( ) * , + -`, so a network that holds requests to what the skill declares refuses any other query.
- `max_rows` int: the call stops paging once it holds this many rows. It keeps whole pages, so `records` can run up to 199 rows past `max_rows`.

Returns {`query`, `num_found_released`, `rows_retrieved`, `rows_by_status` ({status: n}, with a key only for a status that some row has, and `UNKNOWN` for rows without one), `released_complete`, `records`: [{`emdb_id`, `title`, `resolution`, `structure_determination_method`, `fitted_pdbs`, `current_status`, `release_date`}] sorted by accession number, `max_rows`}. Every value in a record is a string, `resolution` too.

**The search returns obsoleted entries too**, with `current_status` `"OBS"`, while `num_found_released` counts the released matches only. Keep the records whose `current_status` is `"REL"`, or put `current_status:"REL"` in the query.

`released_complete` is True when the released rows retrieved number exactly `num_found_released`. When it is False and `rows_retrieved` reached `max_rows`, increase `max_rows` and call again.

### `emdb_get_entries(emdb_ids)`

Gives each entry's summary. A record is {`emdb_id`, `title`, `status` (EMDB's code, `REL` for released and `OBS` for obsoleted), `is_obsolete`, `superseded_by` (the accessions in EMDB's `superseded_by_list`), `obsolete_list` (those in its list of that name; whether this entry replaced them or they replaced it isn't known, so fetch them and compare `map_release_date` before naming a successor), `obsolete_date`, `method` (one of the five values of `structure_determination_method`), `aggregation_state`, `resolution_angstrom` (None when none is reported), `resolution_method`, `deposition_date`, `header_release_date`, `map_release_date`, `update_date`, `sample_name`, `macromolecule_names`, `supramolecule_names`, `fitted_pdb_ids` (lower case, [] when no model is fitted), `has_fitted_model`, `citation`: {`title`, `journal`, `year`, `published`, `doi`, `pmid`, `first_author`, `author_count`}, `map`: {`file`, `size_kbytes`, `dimensions`: {`col`, `row`, `sec`}, `voxel_size_angstrom`: {`x`, `y`, `z`, each {`value`, `units`}}}}.

### `emdb_get_entry_section(emdb_ids, section)`

Gives one section of each entry's full record, for detail the summary lacks. A second section of the same entry costs another request.

- `section` str: one of the four below. Any other value raises `ValueError` before any request.

Returns {`n_requested`, `section`, `records`}. A record holds `emdb_id` and the keys below. A **quantity** is {`value`, `units`}. `primary_citation`, `molecular_weight`, a macromolecule's `natural_source`, `buffer`, `grid` and `vitrification` are None where EMDB gives none.

| `section` | The record's other keys |
|---|---|
| `"publications"` | `primary_citation`: {`title`, `authors`: [{`name`, `order`}], `journal`, `journal_full`, `volume`, `first_page`, `last_page`, `year`, `country`, `published`, `external_references`: {`doi`, `pmid`, `issn`, `csd`}}; `secondary_citations`: [the same] |
| `"map"` | `file`, `format`, `size_kbytes`, `data_type`; `dimensions` and `origin`: {`col`, `row`, `sec`}; `spacing`: {`x`, `y`, `z`}; `axis_order`: {`fast`, `medium`, `slow`}; `pixel_spacing_angstrom`: {`x`, `y`, `z`} and `cell`: {`a`, `b`, `c`, `alpha`, `beta`, `gamma`}, each a quantity; `statistics`: {`minimum`, `maximum`, `average`, `std`}; `contour_levels`: [{`level`, `primary`, `source`}]; `space_group`, `label` |
| `"sample"` | `name`; `macromolecules`: [{`id`, `type`, `name`, `molecular_weight`: {those of `theoretical` and `experimental` that EMDB gives, each a quantity}, `number_of_copies`, `ec_number`, `enantiomer`, `natural_source`: {`organism`, `ncbi_taxid`}, `recombinant_expression`, `sequence_external_references`: [{`type`, `id`}]}]; `supramolecules`: [{`id`, `type`, `name`, `parent`, `molecular_weight`, `natural_source`: [{`organism`, `ncbi_taxid`}] (a virus can give [], because this call doesn't read the field that holds its species), `macromolecule_ids`}] |
| `"imaging"` | `method`; `microscopy`, one for each session: [{`id`, `type`, `microscope`, `electron_source`, `illumination_mode`, `imaging_mode`, `nominal_magnification`, `specimen_holder_model`, `cooling_holder_cryogen`; `acceleration_voltage`, `nominal_cs`, `nominal_defocus_min` and `nominal_defocus_max`, each a quantity; `image_recordings`: [{`id`, `detector`, `number_real_images`; `average_electron_dose_per_image` and `average_exposure_time`, each a quantity}]}]; `specimen_preparations`: [{`id`, `type`, `buffer`: {`ph`, `details`}, `grid`: {`material`, `mesh`, `model`, `pretreatment`}, `vitrification`: {`cryogen_name`, `instrument`; `chamber_humidity` and `chamber_temperature`, each a quantity}}] |

### `emdb_get_validation(emdb_ids)`

Gives the numbers EMDB's validation analysis computed for each map, where it has run.

A record is {`emdb_id`, `has_validation_analysis`, `resolution_angstrom`, `qscore_average`, `atom_inclusion_average`, `available_blocks` (every key the analysis holds), and the blocks `recommended_contour_level`, `predicated_contour_level` (so spelt), `rawmap_contour_level`, `model_map_ratio`, `model_volume`, `mask_volume`, `surfaces`, `surface_ratio`, `feature_assessment`, `relion_mask_coverage`, each EMDB's dictionary or None}. An unknown accession gives {`emdb_id`, `has_validation_analysis`: False, `error`: "not_found"}; an answer that holds no analysis for the entry gives `has_validation_analysis` False with every value None and no `error`: test `has_validation_analysis`. Tomograms, maps with no fitted model and older entries give sparse records, their missing values None.

## Using the data

When reporting, name EMDB as the source and give the EMD accession with the entry's `citation`.

## Errors

| You see | Do this |
|---|---|
| `HttpError: ... -> HTTP 400: ...` | EMDB rejected the query, which is raw Solr: fix the field, quotes or brackets the message names. |
| `ValueError: invalid value '...' for {query}: ...` | Raised before any request: the query holds one of `/ \ % ? # ;`, or a line break or tab. Rewrite it as `query` above says. |
| `ValueError: not a valid EMDB accession: '...'`, or `ValueError: emdb_ids[N] must be non-empty` | Fix the item the message names, or take it out, and call again. |
| `RuntimeError: a citation's year is not a number: ...` | One entry's record holds a year that is no number, which stops the whole call: call again one ID at a time to find it. |

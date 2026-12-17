# Rhea

Rhea is a curated database of biochemical and transport reactions. Each reaction lists its participants by ChEBI ID with their stoichiometry, the EC numbers of its enzymes and its citations. Its 2 calls search the reactions by participant, by enzyme or by the text of the equation, and fetch one reaction's record. ChEBI's `chebi_search` turns a compound's name into the ChEBI ID that a search by participant takes.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** equation text, ChEBI IDs, EC numbers and Rhea IDs, to Rhea.

**Terms:** Rhea's data are licensed CC BY 4.0, which requires attribution.

## Calls

Each call sends 2 SPARQL queries to Rhea, one request each. A search returns Rhea's master reactions, which are undirected, and a master's `rhea_id` is the ID to report and to pass to `rhea_get_reaction`.

```python
rxns = rhea_search_reactions("2.1.1.160")                    # an enzyme's reactions, by EC number
rxn = rhea_get_reaction(rxns["reactions"][0]["rhea_id"])
print(rxns["query_type"], rxns["api_total"], rxn["equation"], rxn["left_side"], rxn["ec_numbers"])
```

### `rhea_search_reactions(query, limit=50)`

Finds the reactions that a compound takes part in or an enzyme catalyses. Costs 2 requests: the rows, then a count of every match.

- `query` str: the call reads its form and searches by it.
  - A ChEBI ID, `"CHEBI:16113"` or bare digits, finds the reactions with that participant, whether it is a small molecule, the reactive part of a generic compound or the ChEBI entity underlying a polymer. Bare digits are read as a ChEBI ID, so a Rhea number goes to `rhea_get_reaction`.
  - A full four-field EC number with nothing before it, `"2.1.1.160"`, finds the reactions linked to that enzyme. A partial one, `"2.1.1.-"` or `"2.1.1"`, raises `ValueError`.
  - Anything else is matched as a substring of the equation's text, whatever its case. Compounds stand there under Rhea's own names, such as `"S-adenosyl-L-methionine"`, so to find a compound's reactions, search by its ChEBI ID.
- `limit` int: the most `reactions` returned, from 1 to 500.

Returns {`query` (as given, trimmed), `query_type` (`"chebi"`, `"ec"` or `"text"`), `api_total` (the count of every match, 0 when nothing matches), `n_returned`, `truncated` (True when `limit` cut the list), `reactions`: [{`rhea_id` (the master reaction's, `"RHEA:10280"`), `equation`, `status` (`Approved`, `Preliminary` or `Obsolete`)}] sorted by `rhea_id` as text}.

### `rhea_get_reaction(rhea_id)`

Gives one reaction's participants with their stoichiometry, its EC numbers, its citations and its directed forms. Costs 2 requests: the reaction's own fields, then its participants. An ID that Rhea does not know costs 1 and raises `LookupError`.

- `rhea_id` str or int: `"RHEA:10280"`, `"10280"` or 10280. Rhea attaches participants to master reactions only, so pass the `rhea_id` that a search returns, not a directed form's.

Returns {`rhea_id`, `equation`, `status`, `is_transport` and `is_chemically_balanced` (each True or False, or None where Rhea does not say), `ec_numbers`, `pubmed_ids`, `directional_reactions` (the Rhea IDs of the two directed forms), `bidirectional_reaction` (a Rhea ID, or None), `left_side`, `right_side`}, with each of the three lists sorted as text. A side is [{`compound_accession` (`CHEBI:...`, or `POLYMER:...` or `GENERIC:...`), `name` (or None), `coefficient` (a string, as Rhea writes it: `"1"`, `"2"`, ..., or `"N"`, `"2n"` and the like for a polymer)}] sorted by `compound_accession`. Where `is_transport` is True, a side does not say which compartment an entry is in: take `(in)` and `(out)` from `equation`.

## Using the data

**`left_side` and `right_side` say nothing about direction.** They follow the equation as Rhea writes it. Which way the reaction runs in a cell is not in a master reaction: the two `directional_reactions` IDs name the directed forms.

**A search by ChEBI ID matches that ID alone, and Rhea writes each compound as its major species at pH 7.3.** Rhea's L-kynurenine is the zwitterion CHEBI:57959, so ChEBI's own entry for L-kynurenine, the neutral CHEBI:16946, can find none. When a ChEBI ID finds none, run ChEBI's `chebi_get_ontology` on it and search again by the `final_chebi_id` of each outgoing `is tautomer of`, `is conjugate acid of` or `is conjugate base of` relation. Repeat both steps from each new ID until a search finds reactions or no new ID is left. Rhea often files a sugar under its ring form. For a sugar, even when its own ID finds some, search also by the `init_chebi_id` of each incoming `is a` relation that names a ring form (a pyranose or furanose) before saying which reactions it has.

Read `api_total` and `truncated` before the rows. When reporting, name Rhea as the source, with the Rhea IDs used; `pubmed_ids` holds the PubMed IDs of the papers a reaction cites.

## Errors

| You see | Do this |
|---|---|
| `ValueError: not a full EC number: '2.1.1.-'` | Rhea links reactions to complete four-field EC numbers: give all four fields, or search by a substrate's name as equation text. |
| `ValueError: query must be non-empty`, `ValueError: limit must be in [1, 500]` or `ValueError: not a Rhea ID: '...'` | Fix the argument the message names. Every `ValueError` is raised before any request. |
| `LookupError: no Rhea reaction RHEA:...` | The Rhea ID matched nothing: take IDs from `rhea_search_reactions`. |
| `HttpError: ... -> HTTP 400: ...`, or another 4xx but 429 | Rhea rejected the query and a retry cannot help: tell the user what Rhea said. |

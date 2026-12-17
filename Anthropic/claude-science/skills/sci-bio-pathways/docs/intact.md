# IntAct

IntAct holds molecular interactions curated from the literature, as binary interactions between proteins or other molecules, each with its interaction type, detection method, publication and MI score (IntAct's confidence in it, from 0 to 1). Its 4 calls count the interactions held for a protein, fetch every interaction that matches a protein or a query, give the experiment and participants behind one interaction, and build a network around a few seed proteins. For functional-association scores use STRING, and for whole complexes with their stoichiometry Complex Portal. MyGene.info, in the `sci-bio-gene-protein-lookup` skill if it is installed, turns a gene symbol into the UniProt accession that `intact_build_network` takes as a seed.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** UniProt accessions, gene symbols, IntAct accessions, species filters and Solr queries, to IntAct.

## Calls

`intact_fetch_interactions` and `intact_build_network` fetch every page of a query's matches and check the rows against IntAct's own count before they return, so their counts cover every match. A str parameter, or an entry of a list, refuses a blank value with `ValueError` before any request.

```python
found = intact_get_interactor("P04637")     # interaction_count before the fetch
ppi = intact_fetch_interactions("P04637", min_mi_score=0.45)
top = ppi["records"][0]
detail = intact_get_interaction_details(top["interaction_ac"])
print([i["interaction_count"] for i in found["interactors"]], ppi["n_records"],
      [(r["id_a"], r["id_b"], r["mi_score"]) for r in ppi["records"][:5]],
      detail["detection_method"], detail["publication"])
```

**An interaction record**, one of `records` from `intact_fetch_interactions` or `edges` from `intact_build_network`, is {`interaction_ac`, `binary_interaction_id`, `ac_a`, `ac_b`, `id_a`, `id_b`, `id_a_database`, `id_b_database`, `molecule_a`, `molecule_b`, `species_a`, `species_b`, `taxid_a`, `taxid_b`, `interaction_type`, `interaction_type_mi`, `detection_method`, `detection_method_mi`, `experimental_role_a`, `experimental_role_b`, `host_organism`, `expansion_method`, `mi_score`, `negative`, `pubmed_id`, `first_author`, `source_database`}. It is one pair and one piece of evidence for it, and the protein asked about can stand on side a or side b. The same pair can recur, for another paper or method, so `n_records`, `n_edges` and `interaction_count` count evidence. Before counting interactions, partners or hubs, take every record (`intact_fetch_interactions` with `max_records_returned=None`), leave out those whose `negative` is True or that lack `id_a` or `id_b`, and merge the rest by the unordered pair of `id_a` and `id_b`. `ac_a` is a side's IntAct accession, `id_a` its preferred identifier (a UniProt accession for a protein, with `id_a_database` `uniprotkb`) and `molecule_a` its name. A side can be an isoform or cleaved chain (`P04637-2`, `P05067-PRO_0000000092`), of the protein asked about too. For one count per protein, first cut a `uniprotkb` identifier at its hyphen (never another database's, such as `EBI-...`), except the chains of a viral polyprotein, which are proteins of their own (SARS-CoV-2 nsps of P0DTC1 or P0DTD1, products of HIV-1 Gag and Gag-Pol or of HCV's polyprotein; not spike's S1 and S2): keep those apart, but count a product that stands under two accessions once, by the name its record gives (its `PRO_` numbers differ). Never name a chain from its `PRO_` number: where its record gives only the gene's name (`rep`, `1a`), list the identifier, and say that a product may be counted twice. If you cut or kept apart any, say which. An interaction among more than two participants gives several records under one `interaction_ac` (`EBI-...`), told apart by `binary_interaction_id`, and `expansion_method` says how it was split into pairs. `negative` True means the paper reports that the two do not interact. The `_mi` fields hold the PSI-MI identifiers of the terms beside them.

### `intact_get_interactor(query)`

Says which IntAct interactors an identifier matches and how many interactions each has. Costs 1 request per 100 matches.

- `query` str: one UniProt accession, gene symbol or interactor accession (`"EBI-7090529"`).

Returns {`query`, `n_matches`, `interactors`: [{`interactor_ac`, `preferred_identifier`, `name`, `species`, `taxid`, `interactor_type`, `interaction_count`}] sorted by `interactor_ac`}. One accession can match the canonical protein and its chain or isoform interactors, each with a count of its own.

### `intact_fetch_interactions(query, min_mi_score=0.0, max_mi_score=1.0, interactor_species=None, max_records_returned=500)`

Fetches every interaction that matches. Costs 1 request per 500 matches, and each match is about 24 kB of JSON to download and parse.

- `query` str: a UniProt accession (`"P04637"`), a gene symbol, free text or an IntAct Solr query.
- `min_mi_score`, `max_mi_score` float: the MI scores kept; 0.45 is a common medium-confidence floor.
- `interactor_species` list of str: sent to IntAct as its species filter, by name or taxon ID (`["Homo sapiens"]` or `["9606"]`); None applies no species filter. The rows are not checked here, and IntAct may keep one with only one side of a listed species, such as a human protein's viral or mouse partner: when both sides must be of a listed species, keep the rows where `str(taxid_a)` and `str(taxid_b)` are both listed taxon IDs.
- `max_records_returned` int: the most `records` returned, None for all. It trims the reply and not the fetch.

Returns {`query`, `min_mi_score`, `total_elements` (IntAct's count), `n_records` (the rows fetched, equal to `total_elements`), `records` sorted by falling `mi_score`, `n_records_returned`, `records_truncated`}. `records_truncated` True means `records` holds fewer than `n_records`: raise `max_records_returned` when the rows themselves are the point.

### `intact_get_interaction_details(interaction_ac, include_participants=True)`

Gives the experiment behind one interaction. Costs 2 requests (1 more for each 100 participants past 100), or 1 with `include_participants=False`.

- `interaction_ac` str: a record's `interaction_ac` (`"EBI-15635490"`).

Returns {`interaction_ac`, `short_label`, `type`, `detection_method`, `host_organism`, `negative`, `publication`: {`pubmed_id`, `title`, `journal`, `year`, `authors`} or None, `xrefs`: [{`database`, `database_mi`, `identifier`, `qualifier`}] sorted by `database`, `annotations`: [{`topic`, `topic_mi`, `description`}], `parameters` (kinetic parameters) and `confidences` as IntAct gives them, `participants`: [{`participant_ac`, `short_label`, `identifier`, `identifier_database`, `description`, `type`, `species`, `taxid`, `biological_role`, `experimental_role`, `detection_methods`}] sorted by `participant_ac`, `n_participants`}. Every `type`, `detection_method` and role is a PSI-MI term as {`name`, `mi`}, and `detection_methods` is a list of them. With `include_participants=False` the last two keys are absent.

An accession IntAct does not know gets an empty reply, which the call returns as {`interaction_ac`, `error`: "not_found"} with no exception; a 404 would raise `HttpError` instead.

### `intact_build_network(seed_accessions, min_mi_score=0.45, max_interactors_expanded=25, interactor_species=None)`

Builds the network of a few seed proteins and their direct partners. A sweep is one full fetch of a protein's interactions, as `intact_fetch_interactions` does it. The call sweeps each seed and takes the seeds and all their partners as the nodes. It then sweeps up to `max_interactors_expanded` of the partners, starting with those that appear in the most interactions with the seeds (ties go by identifier), and keeps the edges whose two ends are both nodes. Costs one sweep for each seed and each expanded partner: one seed with the default expansion is up to 26 sweeps, each at least 1 request, so keep `min_mi_score` at 0.45 or above to keep each sweep small.

- `seed_accessions` list of str: UniProt accessions, `["O60260", "P37840"]` (one str is taken as a list of one). Nodes carry the identifiers of IntAct's records, so a seed given as a gene symbol turns up a second time under its accession.
- `min_mi_score`, `interactor_species`: as in `intact_fetch_interactions`, applied to every sweep, so nodes can be of another species too.

Returns {`seeds`, `min_mi_score`, `n_nodes`, `nodes` (sorted identifiers), `n_edges`, `n_pairs` (the unordered pairs of identifiers that the edges join, `negative` ones left out, though a partner of `negative` records alone is still a node), `edges`: interaction records sorted by falling `mi_score`, each with `origin` ("seed_sweep" or "partner_expansion"), `seed_sweeps`: {seed: {`total_elements`, `n_records`}}, `expansion`: {`max_interactors_expanded`, `n_partners`, `expanded`, `not_expanded`, `complete`}}. `complete` False means the partners under `not_expanded` were not swept, so edges between two partners may be missing: say so, or raise `max_interactors_expanded`. Nodes are the records' exact identifiers, so an isoform or chain is a node of its own and counts in `n_partners` and `n_pairs`. In the expansion, an edge to `P04637-2` is dropped when only `P04637` is a node, even where `complete` is True.

## Using the data

**Fetching a hub protein's interactions runs for minutes.** A hub such as CFTR matches about 10,000 interactions, all downloaded before `max_records_returned` trims the reply. Read `interaction_count` from `intact_get_interactor` first, then raise `min_mi_score`.

When reporting, name IntAct as the source and give each interaction's `interaction_ac` and `pubmed_id`.

## Errors

| You see | Do this |
|---|---|
| `ValueError: ... must be non-empty` | Raised before any request: fix the argument the message names. |
| `ValueError: invalid value '...' for {query}: ...`, or the same for `{ac}` | Raised before any request: `intact_get_interactor` and `intact_get_interaction_details` take one identifier, which cannot hold `/`, `%`, `?`, `#`, `;` or a backslash. |
| `RuntimeError: query '...': ...`, or `interaction '...': ...`, holding "totalElements changed mid-sweep", "duplicate record ...", "collected N records but server reported totalElements=M", "lacked totalElements", "is '...', not a count" or "paged past N pages: the site's count and its pages disagree" | IntAct's pages and its count disagree, or a page came without its count: call once more. If it repeats, tell the user the list could not be fetched whole. |
| `HttpError: ... -> HTTP 400: ...`, or another 4xx but 429 | IntAct rejected the request. `intact_fetch_interactions` sends its `query` as raw Solr: fix the field, quotes or brackets the message names. |

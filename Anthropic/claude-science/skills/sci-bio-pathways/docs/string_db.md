# STRING

STRING scores functional associations between proteins, each as one combined score over seven kinds of evidence, which it calls channels. Its 4 calls read STRING 12.0: they check which gene symbols STRING knows in a species, give the edges among a gene list's proteins that score at or above a cutoff, each with its channels, give the homology bitscores among a set of proteins, and find each protein's best homologue in another species. For curated experimental interactions, use IntAct.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** the calls fetch no STRING network image; draw the network from the returned edges when the user asks for one. If they want STRING's own picture, use SKILL.md's exception for a declared GET, with the format `svg`: `image` and `highres_image` are PNG, which `get_text` corrupts.

**Sends out:** gene symbols, STRING identifiers and taxon identifiers, to STRING.

**Terms:** name STRING as the source. Its licence is on [its own page](https://string-db.org/cgi/access?footer_active_subpage=licensing).

## Calls

Every call first maps the symbols to STRING identifiers in `species`, taking STRING's best match for each. When none maps it sends nothing further and returns its usual keys with empty lists. **Read `unmapped` first.** STRING answers only for the symbols it could map, so a network or hit list over fewer proteins than were sent looks complete: name the symbols STRING did not recognize in that species.

- `symbols` list of str: gene symbols or aliases, `["TP53", "PD-1"]` (one str is taken as a list of one). An empty list or a blank entry raises `ValueError` before any request.
- `species` int: the NCBI taxon ID the symbols are looked up in; 9606 is human.

`mapped`, which every call but `get_string_network` returns, is [{`query`, `string_id`, `preferred_name`, `ncbi_taxon_id`}]. It and `unmapped` keep the input's order, and every symbol sent is in one or the other. `map_string_ids` and `get_string_network` also return `string_version`: {`string_version` (the release), `stable_address`}, which is fetched once in a run of Python and kept for the later calls of that run.

### `map_string_ids(symbols, species=9606)`

Checks which symbols or aliases STRING knows in a species. Costs 2 requests, or 1 when an earlier call of the run has fetched the version.

Returns {`string_version`, `species`, `mapped`, `unmapped`}.

### `get_string_network(symbols, species=9606, required_score=700)`

Gives the interactions among a gene list at or above a combined-score cutoff. Costs 3 requests, or 2 when an earlier call of the run has fetched the version.

- `required_score` int: the lowest combined score kept, on STRING's 0 to 1000 scale: 400 is medium, 700 high and 900 highest confidence.

```python
net = get_string_network(["TP53", "BRCA1", "EGFR"], required_score=700)
print(net["unmapped"], net["summary"]["n_edges"], net["edges"][:3])
```

Returns {`query`: {`symbols`, `species`, `required_score`}, `string_version`, `nodes`: [{`query`, `name`, `string_id`, `degree`}] sorted by `name`, `unmapped`, `added`, `edges`: [{`a`, `b`, `score`, `evidence`}] sorted by `a` then `b`, `summary`: {`n_input_symbols` (a symbol given twice counts once), `n_mapped`, `n_unmapped`, `n_nodes`, `n_connected_nodes`, `n_isolated_nodes`, `n_edges`, `mean_score`, `min_score`, `max_score`}, `provenance`: {`api_base_url`, `caller_identity`, `endpoints_used`, `parameters`, `retrieved_at`}}.

`nodes` holds the mapped symbols, each with its `degree` in this network. `added` names the proteins on edges that were not in the list: when the list maps to only one protein, STRING can add its top-scoring partners and the edges among them, which `edges`, `degree`, `n_edges` and the scores in `summary` then include, so never give these as all of that protein's interactions. An edge names its two proteins by preferred name, and each pair appears once. `evidence` holds the channels that are not zero: `nscore` (gene neighborhood), `fscore` (gene fusion), `pscore` (phylogenetic profile), `ascore` (coexpression), `escore` (experiments), `dscore` (databases) and `tscore` (text mining).

`score` and the channels are copied, rounded to three decimals, from the table STRING answers with, and keep its scale. STRING documents that scale as 0 to 1, so compare a `score` with `required_score` / 1000. Should `summary["max_score"]` be above 1, the table came on the 0 to 1000 scale instead.

### `get_string_similarity_scores(symbols, species=9606)`

Gives the Smith-Waterman bitscores among a set of proteins. Costs 2 requests.

Returns {`species`, `mapped`, `unmapped`, `n_pairs`, `n_self`, `pairs`: [{`id_a`, `id_b`, `taxon_a`, `taxon_b`, `bitscore`, `self`, `name_a`, `name_b`}] sorted by `id_a` then `id_b`}: one record for each unordered pair STRING reports, a protein's pair with itself (`self` True) included. An absent pair has no recorded similarity, which is not a bitscore of zero.

### `get_string_best_similarity_hits(symbols, species=9606, target_species=None)`

Finds each protein's best-scoring homologue in another species. Costs 2 requests.

- `target_species` int: the taxon ID to search, `10090` for mouse; None asks for the best hit across every species in STRING's homology data.

Returns {`species`, `species_b` (the `target_species` given), `mapped`, `unmapped`, `n_hits`, `hits`: [{`query_id`, `query_name`, `query_taxon`, `hit_id`, `hit_taxon`, `bitscore`}] sorted by `query_id` then `hit_id`}. A hit has no name, only STRING's identifier for it.

## Using the data

When reporting, name STRING as the source, with its release, 12.0.

## Errors

| You see | Do this |
|---|---|
| `ValueError: no input symbols provided`, or `ValueError: symbols[N] must be non-empty when provided` | Raised before any request: pass at least one symbol and no blank one. |
| `RuntimeError: unexpected get_string_ids response from STRING: '...'`, or the same for `version`, `homology` or `homology_best` | STRING answered with something other than rows, and the quoted text is the start of its answer. Call once more; if it repeats, tell the user what STRING said. |
| `RuntimeError: network TSV is missing expected columns: [...]`, or `RuntimeError: asymmetric homology bitscore for (...)` | STRING's table is not in the form the call reads, or its two rows for one pair disagree. Call once more; if it repeats, tell the user, with the message. |
| `HttpError: ... -> HTTP 400: '...'`, or another 4xx but 429 | STRING rejected an argument and its message says which: correct that value rather than retry. |

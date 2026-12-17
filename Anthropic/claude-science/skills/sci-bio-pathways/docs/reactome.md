# Reactome

Reactome is a curated database of biological pathways and the reactions in them. Its one call maps a list of human gene symbols to Reactome pathways and, with `compact=False`, tests the list for enrichment. It reads Reactome's gene set file and does both on this machine, so the statistics are not Reactome's own. MyGene.info, in the `sci-bio-gene-protein-lookup` skill if it is installed, turns aliases (`scopes="symbol,alias"`), Entrez or Ensembl IDs and UniProt accessions (`scopes="uniprot"`) into the symbols the call takes.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** KEGG lookups are left out because KEGG's API is licensed for academic use only; tell a user who asks for KEGG why it is absent.

**Sends out:** nothing of the user's. The call asks Reactome for its release number and its gene set file, and maps the list here.

## Calls

### `map_reactome_pathways(identifiers, id_type="symbol", species="Homo sapiens", resource="TOTAL", include_disease=True, compact=True)`

Maps each symbol from Reactome's gene set file. Costs 2 requests however long the list is, and 1 once this process has read the file.

- `identifiers` list of str: human gene symbols, without duplicates (one str is taken as a list of one). They are matched exactly, so an alias or a lower-case symbol reads as not found.
- `id_type` str: `"symbol"` only. UniProt accessions are refused.
- `species` str: `"Homo sapiens"` only. Another species, or None, is refused.
- `resource` str: `"TOTAL"` only. The file has no protein-level view.
- `include_disease` bool: True only. The file doesn't mark disease pathways, so they can't be left out.
- `compact` bool: False adds the list's enrichment.

```python
pw = map_reactome_pathways(["TP53", "BRCA1", "BRCA2"])      # the whole list, once
print(pw["reactome_version"], pw["genes"]["TP53"]["found"],
      pw["genes"]["TP53"]["pathways"][:3])
```

Returns {`tool`, `source`, `reactome_version`, `id_type`, `species`, `n_input`, `genes`: {identifier: {`found`, `n_pathways`, `pathways`: [{`stId`, `name`, `species`}] sorted by `stId`}}}. `found` False means the file doesn't hold the symbol: read it before the pathways. `pathways` holds every pathway whose gene set holds the symbol, at every level of Reactome's hierarchy, from the broadest to the most specific.

With `compact=False` it also returns `parameters`, `identifiers` and `batch_summary`: {`n_submitted`, `identifiers_not_found_count`, `identifiers_not_found`, `identifiers_found_count`, `pathways_found`, `background_genes`, `statistics`, `pathways`}, where each of `pathways` is {`stId`, `name`, `species`, `entities_found`, `entities_total`, `entities_ratio`, `entities_pvalue`, `entities_fdr`}, sorted by `stId`.

## Using the data

**Only `batch_summary["pathways"]` holds statistics for the list**, so enrichment needs `compact=False`. Sort those records by `entities_pvalue` to rank them, since many can share an `entities_fdr` of 1.

**These statistics are computed here, not by Reactome.** Each is a one-sided hypergeometric test of a pathway's gene set, for the list's symbols that the file holds, against every symbol in the file, with Benjamini-Hochberg FDR over every pathway in the file (a tool that corrects only over the pathways hit gives smaller FDRs). Expect the ranking to be close to Reactome's own analysis and the numbers not to be equal: Reactome counts curated molecules, and this counts gene symbols. When reporting, say that the test was run here on Reactome's gene sets, and don't call the p-values or FDRs Reactome's.

When reporting, name Reactome, its release (`reactome_version`) and the symbols that were not found.

## Errors

| You see | Do this |
|---|---|
| `ValueError: identifiers list is empty`, `... contains duplicates`, or `... must be non-empty when provided` | Raised before any request: fix the argument the message names. |
| `ValueError: id_type must be "symbol" ...`, `species must be "Homo sapiens" ...`, `resource must be "TOTAL" ...`, or `include_disease must be True ...` | This call can't do that: tell the user so in the message's words, and do not work around it. For accessions, turn them into symbols first, as the first paragraph says. |
| `Reactome's gene set file can't be read as a zip archive ...`, `... holds N .gmt files, not one`, `... is over 64 MiB unpacked ...`, or `... holds no gene sets` | Reactome answered, but not with the file this call reads: tell the user, and try again later only if they ask. |
| `HttpError: ... -> HTTP 400: ...`, or another 4xx but 429 | Reactome refused one of the two requests, and nothing in the list causes that: tell the user Reactome is unavailable for now. |

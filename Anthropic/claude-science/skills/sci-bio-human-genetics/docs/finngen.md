# FinnGen

FinnGen's release 12 PheWeb portal publishes genome-wide association results for about 2,500 disease endpoints in Finnish biobank participants, on GRCh38. Its 4 calls report one variant's association with every endpoint (a PheWAS), give for every endpoint the best-associated variant in a gene's region, find an endpoint's code, its phenocode, by name, and list every endpoint with its case and control counts.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** no call converts coordinates between genome builds. BioBank Japan's portal is on GRCh37, so a variant's ID differs there: check `genome_build` before comparing rows across portals.

**Sends out:** variant coordinates, gene symbols and search text, to FinnGen's release 12 PheWeb portal.

## Calls

A str parameter refuses a blank value, and a cap (`max_phenos`, `max_records`) anything below 1, with `ValueError` before any request. Beside its rows each call returns `instance` (`"finngen"`, the portal that answered), `total` (the rows the portal sent), `returned` (the rows kept under the cap) and `truncated` (True when the cap cut some, or when the portal may hold more search matches than it sent).

```python
pw = finngen_variant("19-44908822-C-T", max_phenos=10)   # rs7412 on GRCh38
print(pw["genome_build"], pw["total"],
      [(p["phenocode"], p["phenostring"], p["mlogp"], p["beta"]) for p in pw["phenotypes"]])
```

`finngen_variant` and `finngen_gene` return **association rows**: {`phenocode`, `phenostring`, `category`, `pval`, `mlogp` (-log10 of the p-value), `beta`, `sebeta`, `af`, `maf`, `maf_case`, `maf_control`, `n_cases`, `n_controls`, `n_samples`}. Rows come most significant first, by `mlogp`, since FinnGen's `pval` goes no lower than 5e-324 and cannot rank the strongest associations. A field the portal does not publish is None.

**Most rows show no association.** Each of the two calls returns a row for every endpoint, significant or not, so filter by `mlogp` before reading any row as a finding: genome-wide significance is `mlogp` above 7.3, a p-value below 5e-8.

### `finngen_variant(variant, max_phenos=200)`

Scans one variant against every FinnGen endpoint. Costs 1 request.

- `variant` str: chrom-pos-ref-alt on GRCh38, `"19-44908822-C-T"`. A `:`, `_` or `/` between the parts and a `chr` prefix are accepted.
- `max_phenos` int: the most `phenotypes` rows returned.

Returns {`instance`, `genome_build` (`"GRCh38"`), `variant` (the ID as sent to the portal), `variant_meta`: {`chrom`, `pos`, `ref`, `alt`, `rsids`, `gnomad` (those of `AF`, `AF_fin`, `AF_nfe`, `AF_popmax`, `filters` and `rsid` that the portal sends, or None), `nearest_genes` (always None here)}, `total`, `returned`, `truncated`, `phenotypes`: [association rows]}.

To read one endpoint's row, pass a `max_phenos` above FinnGen's count of endpoints, such as 3000, check that `truncated` is False, and pick the row by its `phenocode`.

### `finngen_gene(gene_symbol, max_phenos=200)`

Gives, for every endpoint, the best-associated variant in the gene's region, which the portal pads beyond the gene's ends. So a row's variant may lie in a neighboring gene, or act through one: compare its position with the gene's own ends (`start` and `stop` of gnomAD's `gene_constraint`, also on GRCh38) before calling a row the gene's association. Inside them too the effect may be a neighbor's, above all near APOE and in the HLA region (chr6, about 25 to 34 Mb). Costs 1 request.

- `gene_symbol` str: `"PCSK9"`.
- `max_phenos` int: the most `phenotypes` rows returned.

Returns {`instance`, `genome_build`, `gene_symbol`, `region` (the window searched, as the portal gives it, or None), `total`, `returned`, `truncated`, `phenotypes`: [association rows, each with `variant`: {`chrom`, `pos`, `ref`, `alt`, `varid`, `rsids`}]}.

### `finngen_search_phenotypes(query, max_records=500)`

Finds the phenocode for a disease. Costs 1 request.

- `query` str: a disease name, `"type 2 diabetes"`.
- `max_records` int: the most `matches` rows returned.

Returns {`instance`, `query`, `total`, `returned`, `truncated`, `matches`: [{`display` (the match as the portal shows it), `phenocode`, `url`}]} in the portal's order. The portal sends at most 10 matches, and at 10 `truncated` is True: there may be more, and `total` is no count of the endpoints that match. To count them, or to choose among them, filter `finngen_list_phenotypes` by `phenostring`. `url` is None unless the portal sends a link, and then a whole address on the portal's own site for the user to open, not for you to fetch: give the user the phenocode and build no address of your own.

### `finngen_list_phenotypes(max_records=3000)`

Lists every endpoint with its case and control counts. Costs 1 request.

- `max_records` int: the most `phenotypes` rows returned. The default is above FinnGen's count of endpoints, so it returns them all.

Returns {`instance`, `total`, `returned`, `truncated`, `phenotypes`: [{`phenocode`, `phenostring`, `category`, `num_cases`, `num_controls`, `num_gw_significant` (the endpoint's count of genome-wide-significant loci)}] sorted by `phenocode`}.

## Using the data

Read `total` before the rows. When reporting, name FinnGen release 12's PheWeb portal as the source and give each endpoint's `phenocode`.

## Errors

| You see | Do this |
|---|---|
| `ValueError: ... must be non-empty ...`, `... is not chrom-pos-ref-alt ...`, `... must be >= 1`, `... must be an integer >= 1` or `invalid value ... for {variant}: ...` (or `{gene}`) | Raised before any request: fix the argument the message names. |
| `LookupError: ... HTTP 404: FinnGen R12 has no variant '...' (ids are chrom-pos-ref-alt on GRCh38)`, or `... has no gene '...'` | The portal has no such variant or gene: for a variant, check that the ID is on GRCh38 and that ref comes before alt; for a gene, check the symbol. If they are right, FinnGen holds no result for it: say so. |
| `LookupError: ... HTTP 404: FinnGen R12 has no such record` | The list or the search route answered 404, which neither does for an empty answer: tell the user the portal did not answer, in the message's words. |
| `HttpError: ... -> HTTP 400: ...`, or another 4xx but 404 and 429 | The portal rejected an argument and retrying cannot help: fix the value the message names. |
| `RuntimeError: unexpected ... response: ...` | The portal answered in a form the call does not read: tell the user so in the message's words. |

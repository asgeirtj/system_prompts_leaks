# GTEx Portal

The GTEx Portal serves the Genotype-Tissue Expression project's bulk RNA-seq results: each gene's median and per-sample expression in TPM across human tissues, and expression quantitative trait loci (eQTLs) tissue by tissue. Its 12 calls turn gene symbols into the versioned GENCODE IDs that GTEx keys genes by, give a gene's median or per-sample TPM by tissue and a tissue's most expressed genes, look up or calculate eQTLs, and describe GTEx's releases, tissues and samples. CZ CELLxGENE CellGuide gives a cell type's marker genes and has its own page. To map a gene to other databases' identifiers use Ensembl BioMart or MyGene.info, which the `sci-bio-gene-protein-lookup` skill covers, if it is installed.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** single-cell data and splicing QTLs are not covered.

**Sends out:** gene symbols and GENCODE IDs, GTEx variant IDs, tissue IDs and, when filtering samples, GTEx subject IDs, to the GTEx Portal.

**Terms:** PanglaoDB marker-gene lookups are left out because PanglaoDB grants no licence for its marker table.

## What the calls share

```python
ref = gtex_resolve_genes(["APOE", "PCSK9"])           # symbols -> versioned GENCODE IDs
print({k: v for k, v in ref["matches"].items() if len(v) != 1})   # not found, or several genes
ids = [i for found in ref["matches"].values() for i in found]
med = gtex_median_expression(ids, ["Liver", "Brain_Cortex", "Whole_Blood"])
prof = gtex_expression_summary("APOE")                # one gene, every tissue, ranked
apoe = prof["gene"]["gencodeId"]
eq = gtex_single_tissue_eqtls(gencode_id=apoe, tissue_site_detail_id="Liver")
dyn = gtex_calculate_eqtl(apoe, "chr19_44908684_T_C_b38", "Whole_Blood")
print(med["medians"], prof["tissues_ranked"][:5], prof.get("other_matches"), eq["total"])
print(dyn["pValue"], dyn.get("pValueThreshold"), dyn["nes"])
```

`dataset_id` str is the release a call reads: `"gtex_v8"`, which the default `DEFAULT_DATASET` holds, or another that `gtex_dataset_info` lists, such as `"gtex_v10"`. Pass it as a string, since the name `DEFAULT_DATASET` is not bound, and carry one release through an analysis.

A gene is a versioned GENCODE ID, `ENSG00000130203.9`, wherever a parameter is named `gencode_id` or `gencode_ids`, and the version suffix follows the release: gtex_v8 IDs come from GENCODE v26, gtex_v10 IDs from v39. **GTEx answers a bare or wrong-version ID with zero rows and no error.** So resolve symbols first with `gtex_resolve_genes`, given the release, and take the IDs from `matches`, as the block does. It leaves out an ID that ends in `_PAR_Y`: that ending marks the Y chromosome's copy of a gene that X also holds, an ID the requests this plugin declares can't carry. An entry whose IDs in `matches` differ before the dot names several genes: show each, or choose one and say so. An entry with none got no record of the release's version, often because the symbol is newer or older: pass its Ensembl ID to `gtex_resolve_genes`, or tell the user it is left out. When every entry has none and `genes` has rows, GTEx answered another version only: use that version's release, and say so. When a result is empty and a gene ID given was a bare Ensembl ID (`ENSG` and digits, no suffix), the four calls marked † add a `hint` key that says so.

A tissue is a `tissueSiteDetailId` such as `Liver`, `Brain_Cortex` or `Whole_Blood`, never a display name; `gtex_tissue_sites` lists them. A variant ID joins chromosome, position, reference allele, alternate allele and build with underscores: `chr19_44908684_T_C_b38`.

A parameter that takes a list takes one str as a list of one. A call past 60 entries, genes and tissues counted together, goes out in parts, and its rows come back together, each row once. A str parameter refuses a blank value, and a list a blank entry, with `ValueError` before any request.

A call asks GTEx for a list 1,000 rows a page and fetches every page unless its cap (`n`, `max_genes` or `max_samples`) stops it sooner, so a list costs 1 request for each 1,000 rows fetched, at least 1 for each part. It then holds the rows against GTEx's own count, `total` in the result (`total_genes_in_ranking` for `gtex_top_expressed_genes`; for a call in parts, `total` counts the rows returned), and raises rather than return part of a list.

Rows are GTEx's own objects with GTEx's camelCase keys, passed on whole except where a Returns cell lists every key. Under Returns a row lists the keys that the calls' code names, and `...` stands for the rest: print one row before tabulating.

## Calls

### Genes, tissues, releases and samples

| Call | Parameters | Returns | Requests |
|---|---|---|---|
| `gtex_resolve_genes(gene_ids, dataset_id=DEFAULT_DATASET)` | `gene_ids` list of str: symbols, `"APOE"`, or bare Ensembl IDs. `dataset_id` is not sent, and chooses the GENCODE version that `matches` keeps: the `genes` can be of any, so read each record's `gencodeVersion` | {`total`, `genes`: [{`gencodeId` (versioned), `geneSymbol`, `geneSymbolUpper`, `gencodeVersion`, `genomeBuild`, ...}] by `geneSymbol`, then `gencodeId`, `matches`: {each entry of `gene_ids`: [the `gencodeId` of each gene it names in the release's GENCODE version (for a release but `gtex_v8` or `gtex_v10`, in every version GTEx answers)]}} | 1 per 1,000 records |
| `gtex_tissue_sites(dataset_id=DEFAULT_DATASET)` | | {`dataset_id`, `total`, `tissue_sites`: [{`tissueSiteDetailId`, ...}] by that ID}, 54 in gtex_v8; a row also holds the display name, sample and eGene counts and colour codes | 1 |
| `gtex_dataset_info()` | | {`total`, `datasets`: [{`datasetId`, ...}] by that ID}; a row also holds the GENCODE version, genome build, dbSNP build and sample, subject and tissue counts | 1 |
| `gtex_sample_info(tissue_site_detail_id=None, data_type=None, subject_id=None, max_samples=None, dataset_id=DEFAULT_DATASET)` | three optional filters: a tissue; `data_type` str, `"RNASEQ"` or `"WGS"`; `subject_id` str, `"GTEX-14753"`. `max_samples` int caps the rows fetched | {`dataset_id`, `total`, `returned`, `truncated`, `samples`: [{`sampleId`, ...}] by that ID}; a row holds sample and donor metadata: ischemic time, RIN, Hardy scale, pathology notes | 1 per 1,000 rows |

### Expression

| Call | Parameters | Returns | Requests |
|---|---|---|---|
| `gtex_expression_summary(gene, dataset_id=DEFAULT_DATASET)` | `gene` str: one symbol or Ensembl ID | {`dataset_id`, `gene`: {`geneSymbol`, `gencodeId`, `gencodeVersion`, `genomeBuild`}, `n_tissues`, `unit` (`"TPM"`), `tissues_ranked`: [{`tissueSiteDetailId`, `median`}] highest first} | 2 |
| `gtex_median_expression(gencode_ids, tissue_site_detail_ids=None, dataset_id=DEFAULT_DATASET)` † | `gencode_ids` list of str; `tissue_site_detail_ids` list of str, or None for every tissue | {`dataset_id`, `total`, `medians`: [{`gencodeId`, `geneSymbol`, `tissueSiteDetailId`, `median`, `unit`, ...}] by `gencodeId`, then tissue}: one row for each gene in each tissue | 1 per 1,000 rows |
| `gtex_gene_expression(gencode_id, tissue_site_detail_ids=None, dataset_id=DEFAULT_DATASET)` † | one gene; tissues as above, and every tissue together comes to about 17,000 values | {`dataset_id`, `total` (the count of `tissues`), `tissues`: [{`tissueSiteDetailId`, `gencodeId`, `geneSymbol`, `unit`, `n_samples`, `tpm`: [a float for each sample]}] by tissue} | 1 |
| `gtex_top_expressed_genes(tissue_site_detail_id, n=50, filter_mt_gene=True, dataset_id=DEFAULT_DATASET)` | `n` int: how many genes, or None for every ranked gene; `filter_mt_gene` bool: True leaves out mitochondrial genes, which otherwise head every tissue's list | {`dataset_id`, `tissueSiteDetailId`, `filter_mt_gene`, `total_genes_in_ranking`, `returned`, `genes`: [{`geneSymbol`, `gencodeId`, `median`, ...}] in GTEx's rank order, highest median TPM first} | 1 per 1,000 genes |

`gtex_expression_summary` resolves the gene itself and takes the exact match whose `gencodeVersion` fits the release (`gtex_v8` or `gtex_v10`), and otherwise the first exact match. When other genes of that version share the symbol, it adds `other_matches`: [{`gencodeId`, `geneType`, `chromosome`}]; the ranking is then one gene's, so say which, and give the others with `gtex_median_expression`. When `n_tissues` is 0, compare the `gencodeVersion` of the `gene` it returns with the release; if they differ, resolve the gene yourself and call `gtex_median_expression`.

### eQTLs

| Call | Parameters | Returns | Requests |
|---|---|---|---|
| `gtex_eqtl_genes(tissue_site_detail_id, max_genes=None, dataset_id=DEFAULT_DATASET)` | `max_genes` int caps the rows fetched | {`dataset_id`, `tissueSiteDetailId`, `total`, `returned`, `truncated`, `egenes`: [{`gencodeId`, ...}] by that ID}: the tissue's eGenes (genes with at least one significant cis-eQTL); a row holds the empirical p-value, q-value and log2 allelic fold change | 1 per 1,000 rows |
| `gtex_single_tissue_eqtls(gencode_id=None, variant_id=None, tissue_site_detail_id=None, dataset_id=DEFAULT_DATASET)` † | a gene, a variant or both; a tissue narrows the list | {`dataset_id`, `total`, `eqtls`: [{`gencodeId`, `variantId`, `tissueSiteDetailId`, `pValue`, `nes` (normalized effect size), ...}] by those three IDs}: the precomputed significant eQTLs | 1 per 1,000 rows |
| `gtex_multi_tissue_eqtls(gencode_id, variant_id=None, dataset_id=DEFAULT_DATASET)` † | one gene; without `variant_id` every tested variant comes, hundreds of rows | {`dataset_id`, `gencodeId`, `total`, `associations`: [{`variantId`, ...}] by that ID}: the METASOFT meta-analysis across tissues; a row holds, for each tissue, the m-value (the posterior probability that the effect exists there), NES, p-value and standard error | 1 per 1,000 rows |
| `gtex_calculate_eqtl(gencode_id, variant_id, tissue_site_detail_id, dataset_id=DEFAULT_DATASET)` | all three: GTEx computes the eQTL on request, significant or not | {`dataset_id`, then GTEx's own keys: `data`, `genotypes`, `maf`, `nes`, `pValue`, `pValueThreshold` (GTEx's cutoff for the gene in that tissue: above it the pair isn't significant; at or below it, call it significant only if `gtex_single_tissue_eqtls` lists it), `tStatistic`, ...}; `genotypes` and `data` (normalised expression, not TPM) hold one value for each sample, paired by position and sorted by genotype, then expression | 1 |

An empty `eqtls` for a correctly versioned gene ID means that GTEx lists no significant eQTL; `gtex_calculate_eqtl` gives the statistics all the same. With a `variant_id`, an empty `eqtls` or `associations` is also the answer for a variant that GTEx doesn't hold (alleles swapped, another build's position, too rare in its donors) or didn't test with the gene (over 1 Mb from its start): check the ID, and don't report it as tested and negative.

## Using the data

Read `total` first: with `returned` and `truncated` it says whether a cap cut the list. A capped `samples` or `egenes` list holds whichever rows GTEx sent first, sorted by ID: it is no ranking. Summarise the per-sample arrays (`tpm`, `data`, `genotypes`) with a count, median and quartiles instead of printing them.

**An unfiltered `gtex_sample_info` call fetches every GTEx sample, tens of thousands of rows, and an uncapped `gtex_eqtl_genes` call every eGene of the tissue, thousands.** Filter the samples, or set `max_samples` or `max_genes`: `total` still reports the full count.

When reporting, name the GTEx Portal and the release (`dataset_id`) with every result, and tell the user that GTEx's licence, on its portal, prescribes an attribution statement wherever GTEx results are shown. No call gives that statement, so do not write it from memory.

## Errors

| You see | Do this |
|---|---|
| `ValueError: ... must be non-empty when provided`, `gene_ids is empty` (or `gencode_ids`), `provide gencode_id and/or variant_id`, or `expected a positive integer row cap, got ...` | Refused before any request: fix the argument the message names; the row cap is `n`, `max_genes` or `max_samples`. With neither a gene nor a variant, list a tissue's eGenes with `gtex_eqtl_genes`. |
| `LookupError: gene '...' not found in GTEx reference` | `gtex_expression_summary` found no exact symbol or ID match: check the spelling with the user, or pass the Ensembl gene ID. |
| `HttpError: ... -> HTTP 404: ...`, or another 4xx but 429 | GTEx rejected a value and retrying cannot help: check the variant ID's form, and tissue IDs against `gtex_tissue_sites`. |
| `RuntimeError: ...: retrieved N rows but API reports totalNumberOfItems=T (expected E)`, `...: totalNumberOfItems is '...', not a count` (or `numberOfPages`), or `...: paged past N pages: the site's count and its pages disagree` | GTEx's pages disagreed with its own count, and no partial list is returned: call once more, and tell the user if it recurs. |

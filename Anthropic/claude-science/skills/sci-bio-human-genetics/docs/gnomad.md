# gnomAD

gnomAD, the Genome Aggregation Database, publishes allele counts and frequencies from aggregated human exome and genome sequencing, release by release. Its 10 calls resolve an rsID to gnomAD variant IDs, report one variant's counts and frequencies in a release's exomes and genomes, list the short variants in and near a gene's coding exons or in a region, lift a GRCh37 variant ID to GRCh38, and give a gene's loss-of-function constraint, its structural and mitochondrial variants, and its ClinVar variants as gnomAD copies them. The GWAS Catalog gives a variant's trait associations and ClinGen gives expert-curated interpretations; each has its own page. For a variant's effect on transcripts use Ensembl VEP, which the `sci-bio-gene-protein-lookup` skill covers, if it is installed.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** no call searches ClinVar's or dbSNP's own records: `clinvar_variants` reads gnomAD's copy of ClinVar, and `search_variants` resolves an rsID within gnomAD. Frequencies are over all samples: no gnomAD call here returns one ancestry group's frequency or the highest group's (grpmax, FAF). A low `af` above zero does not show that a variant is rare in every group, so it cannot by itself settle PM2 or rule out BA1 or BS1: say so. FinnGen's `finngen_variant` may pass on gnomAD's `AF_fin`, `AF_nfe` and `AF_popmax`. No call returns predictor scores such as CADD, SpliceAI or Pangolin; CADD's are left out because CADD is licensed for non-commercial use only.

**Sends out:** variant IDs, rsIDs, gene symbols or Ensembl gene IDs, genomic regions and structural-variant IDs, to gnomAD.

## What the calls share

Each call sends one GraphQL query, so each costs 1 request. gnomAD allows ten queries a minute from one IP address, so the calls keep 6 s between requests to gnomAD: fifty `get_variant` calls take five minutes, whereas one `gene_variants` call returns the short variants in and near a gene's coding exons, with their frequencies, in one request. Count the calls before a loop over many genes or variants, and tell the user how long it will take. With more than ten calls waiting for gnomAD at once, the rest are not sent.

```python
hits = search_variants("rs7412")                 # one ID for each allele, such as '19-44908822-C-T'
for variant_id in hits["variant_ids"]:
    v = get_variant(variant_id)["variant"]
    print(variant_id, v and (v["exome"], v["genome"]))
con = gene_constraint(gene_symbol="APOE")
cv = clinvar_variants(gene_symbol="APOE")        # with one ID the fourth call: about 20 s in all
print(con["constraint"]["pli"], con["constraint"]["oe_lof_upper"],
      cv["clinvar_release_date"], cv["n_variants"])
```

For short and mitochondrial variants `dataset` is one of fourteen IDs. On GRCh38: `gnomad_r4` (the default: exomes and genomes), `gnomad_r4_non_ukb`, and the genomes-only `gnomad_r3`, `gnomad_r3_controls_and_biobanks`, `gnomad_r3_non_cancer`, `gnomad_r3_non_neuro`, `gnomad_r3_non_topmed` and `gnomad_r3_non_v2`. On GRCh37: `gnomad_r2_1`, `gnomad_r2_1_controls`, `gnomad_r2_1_non_cancer`, `gnomad_r2_1_non_neuro`, `gnomad_r2_1_non_topmed` and `exac`. For structural variants it is `gnomad_sv_r4` (GRCh38) or `gnomad_sv_r2_1` (GRCh37).

Keep `gnomad_r4` unless the user names a release: the `gnomad_r3` sets lack variants that r4 has, BRAF V600E (`7-140753336-A-T`) among them.

A variant ID is `chrom-pos-ref-alt` with no "chr" prefix, on the build of the dataset it is used with. `get_variant` and `liftover_variant` also take a "chr" prefix and `:`, `_` or `/` between the parts, and return the ID as `chrom-pos-ref-alt`. Nothing in an ID says which build it is on, so an ID from the other build is looked up at the wrong position: pass a dataset on the ID's build, or lift a GRCh37 ID to GRCh38 with `liftover_variant`. The IDs that `search_variants` returns are on the build of the dataset it searched.

A gene is named by exactly one of `gene_symbol` (the HGNC symbol, `"APOE"`) and `gene_id` (the Ensembl ID, `"ENSG00000130203"`; a version after it is dropped). Every gene and region is looked up on GRCh38, so region bounds are GRCh38 positions, and the gene and region calls take a GRCh38 dataset: `gnomad_r4`, `gnomad_r4_non_ukb` or a `gnomad_r3` set, and `gnomad_sv_r4` for structural variants.

## Records

A `variants` list comes sorted by `pos`, then `variant_id`; that of `structural_variants` by `variant_id` alone.

| Record | Fields |
|---|---|
| Frequencies | `ac` (allele count), `an` (allele number), `af`; in a Variant also `homozygote_count`, `hemizygote_count`, `filters` ([] where it passed). An `exome` or `genome` is None where the variant is not in that call set, or the dataset has no such call set (a `gnomad_r3` set has no exomes) |
| Variant | `variant_id`, `dataset`, `reference_genome`, `chrom`, `pos`, `ref`, `alt`, `rsids`, `exome` and `genome` (each Frequencies) |
| Variant row | `variant_id`, `pos`, `ref`, `alt`, `rsids`, `exome` and `genome` (each Frequencies) |
| ClinVar row | `variant_id`, `clinvar_variation_id`, `clinical_significance`, `gold_stars`, `review_status`, `major_consequence`, `pos`, `transcript_id`, `in_gnomad` |
| Structural variant | `variant_id`, `type`, `chrom`, `pos`, `end`, `chrom2`, `pos2`, `length`, `ac`, `an`, `af`, `homozygote_count`, `hemizygote_count`, `filters`. A row of `structural_variants` adds `consequence`, `major_consequence`; the record of `get_structural_variant` adds `qual`, `consequences`: [{`consequence`, `genes`}], `algorithms`, `evidence`, `dataset` |
| Mitochondrial row | `variant_id`, `pos`, `ac_het`, `ac_hom` (allele counts at heteroplasmy, and at homoplasmy), `an`, `max_heteroplasmy`, `filters` |
| Constraint | `pli`, `lof_z`, `mis_z`, `syn_z`, and for each of `lof`, `mis` and `syn` the expected and observed counts, their ratio and its 90% bounds: `exp_lof`, `obs_lof`, `oe_lof`, `oe_lof_lower`, `oe_lof_upper` (LOEUF). Every value is None when gnomAD has no constraint for the gene |

## Calls

| Call | Parameters | Returns |
|---|---|---|
| `search_variants(query, dataset="gnomad_r4")` | `query` str: an rsID (`"rs7412"`), a variant ID or the start of one | {`query`, `dataset`, `n_matches`, `variant_ids`} sorted. No match gives `n_matches` 0. An rsID can cover several alleles, each with its own ID: report each with its ref and alt, or the one the user named, never just the first. For a mitochondrial variant use `mitochondrial_variants`, by its gene or position |
| `get_variant(variant_id, dataset="gnomad_r4")` | `variant_id` str: `"19-44908822-C-T"`, on the dataset's build; an rsID is refused, so resolve it with `search_variants` first | {`found`, `variant_id`, `dataset`, `variant`}: a Variant, or None |
| `gene_variants(gene_symbol=None, gene_id=None, dataset="gnomad_r4")` | a gene | {`gene_id`, `symbol`, `chrom`, `start`, `stop`, `dataset`, `n_variants`, `variants`}: Variant rows, thousands for a large gene, for the variants in or within 75 bases of its coding exons. For the rest of its introns, UTRs and promoter, or for a non-coding gene, use `region_variants`, and look one variant up with `get_variant` |
| `region_variants(chrom, start, stop, dataset="gnomad_r4")` | `chrom` str, with or without "chr": `"1"` to `"22"`, `"X"`, `"Y"` (a chrM window goes to `mitochondrial_variants`); `start`, `stop` int: 1-based, inclusive, at most 1,000,000 apart | {`chrom`, `start`, `stop`, `dataset`, `n_variants`, `variants`}: Variant rows |
| `gene_constraint(gene_symbol=None, gene_id=None)` | a gene | {`gene_id`, `symbol`, `canonical_transcript_id`, `chrom`, `start`, `stop`, `strand`, `constraint`} |
| `clinvar_variants(gene_symbol=None, gene_id=None)` | a gene | {`gene_id`, `symbol`, `clinvar_release_date`, `n_variants`, `variants`}: ClinVar rows, for the variants in or within 75 bases of its coding exons. So `n_variants` is not ClinVar's total for the gene, and a variant not listed (a deep intronic one, a large deletion) may still be in ClinVar |
| `liftover_variant(variant_id, source_build="GRCh37")` | `variant_id` str: a GRCh37 ID, `"19-45412079-C-T"`. Leave `source_build` alone: gnomAD's liftover table is keyed on GRCh37 variants, and `"GRCh38"`, though accepted, is expected to find nothing | {`source_variant_id`, `source_build`, `n_results`, `results`: [{`source` and `liftover`, each {`variant_id`, `reference_genome`}, and `datasets`}]}. An ID with no mapping gives `n_results` 0 |
| `structural_variants(gene_symbol=None, gene_id=None, dataset="gnomad_sv_r4")` | a gene | {`gene_id`, `symbol`, `dataset`, `n_variants`, `variants`}: the deletions, duplications, insertions, inversions, CNVs and other structural variants that overlap the gene |
| `get_structural_variant(sv_id, dataset="gnomad_sv_r4")` | `sv_id` str: a `variant_id` that `structural_variants` listed, with the dataset it was listed under, since IDs differ between releases | {`found`, `sv_id`, `dataset`, `structural_variant`}: a Structural variant, or None |
| `mitochondrial_variants(gene_symbol=None, gene_id=None, region_start=None, region_stop=None, dataset="gnomad_r4")` | a mitochondrial gene (`"MT-TL1"`), or a chrM window as `region_start` and `region_stop` int, inclusive: one or the other | {`gene_id`, `symbol`}, or {`region`: `"M:start-stop"`} for a window, then `dataset`, `n_variants`, `variants`: Mitochondrial rows |

## Using the data

Read `found`, `n_matches`, `n_variants` or `n_results` first. A `pli` of 0.9 or more, or an `oe_lof_upper` below 0.6, is usually read as loss-of-function intolerance. gnomAD flags some genes' scores as unreliable, and no call returns the flags: say so with any score. A `syn_z` far from 0 or a small `exp_lof` can be a sign of a flag; their absence rules none out.

The rows of `gene_variants` and `region_variants` include variants with `ac` 0, and variants that failed gnomAD's quality filters, which the rows do not mark. Leave a variant whose `ac` is 0 in every call set it has out of any count, say with a count or a sum that it may include variants that failed the filters, and check a variant that matters with `get_variant`: a call set whose `filters` is not [] failed.

For one overall frequency add the `ac` of `exome` and `genome` and divide by their `an` added. Where one of them is None in a dataset that has both, its `an` is unknown, and the other's `af` alone can be many times the overall frequency: say which call set a figure is from.

`clinvar_release_date` dates gnomAD's copy of ClinVar: cite ClinVar as of that date with any classification, and say that ClinVar classifications are not for clinical or diagnostic use.

When reporting, cite gnomAD with the dataset ID (`gnomad_r4`). gnomAD's data are CC0, with terms on gnomAD's policies page.

## Errors

| You see | Do this |
|---|---|
| `ValueError: unknown dataset '...'; allowed: [...]`, `... is an rsID, not a variant ID: resolve it with search_variants`, `pass exactly one of gene_symbol / gene_id`, `region exceeds 1000000 bp; split the query`, `pass region_start and region_stop together`, `pass gene OR region, not both`, `source_build must be GRCh37 or GRCh38`, `... is mitochondrial: look it up with mitochondrial_variants`, or `... must be non-empty when provided` | A wrong or blank argument is refused before any request (`gene_variants` refuses a mitochondrial gene after its request): fix the argument the message names, or make the call it names. |
| `LookupError: gene '...' not found`, `NotFound: ... not found` (a `LookupError` too), `found` False, or `n_matches` 0 | gnomAD's GRCh38 gene models hold no such symbol or ID, or the dataset no such variant, or the variant is mitochondrial and `mitochondrial_variants` lists it. Check the HGNC symbol or pass the Ensembl `ENSG` ID; check the variant ID's form and build, and for a `gnomad_r3` set try `gnomad_r4`. |
| `RuntimeError: gnomAD GraphQL errors: [...]`, or `HttpError: ... -> HTTP 400: ...` | gnomAD reported errors for the query: read them and fix what they name before calling again. |
| `HttpError: ... -> HTTP 429: ...` | gnomAD is limiting requests from this address, and the calls do not retry after a 429: wait a minute and make the call one more time (running the script again counts as that time). If it repeats, tell the user gnomAD is limiting requests for now. |

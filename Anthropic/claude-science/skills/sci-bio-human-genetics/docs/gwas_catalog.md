# GWAS Catalog

The NHGRI-EBI GWAS Catalog holds the curated results of published genome-wide association studies: variant-trait associations with their statistics, the studies behind them, and each trait mapped to an ontology term. Its 7 calls turn a disease or trait name into the catalog's trait IDs; list the associations of a trait, an rsID or a gene, most significant first; find studies by trait or paper; and fetch one study or one variant record. FinnGen gives a variant's associations with every endpoint of its biobank, BioBank Japan's portal gives them for the phenotypes it has a result for, and gnomAD gives allele frequencies over all its samples; each has its own page.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** no call converts coordinates between genome builds, and none fetches a study's full summary statistics; a study's `full_summary_stats_available` says whether the GWAS Catalog hosts them.

**Sends out:** rsIDs, gene symbols, trait IDs or labels, PubMed IDs and study accessions, to the GWAS Catalog.

## How the calls chain

```python
traits = gwas_search_traits("coronary artery", max_records=20)
print([(t["efo_id"], t["efo_trait"]) for t in traits["efo_traits"]])
cad = gwas_associations_for_trait(efo_id="MONDO_0005010", max_records=50)
print(cad["api_total"], cad["returned"], cad["truncated"])
for a in cad["associations"][:5]:
    print(a["rs_ids"], a["mapped_genes"], a["pvalue_mantissa"], a["pvalue_exponent"],
          a["or_value"], a["beta"], a["study_accession_id"], a["pubmed_id"])
```

An association row gives the `study_accession_id` that `gwas_get_study` takes and the `rs_ids` that `gwas_get_variant` takes.

## Returns

A **list call** (the five that take `max_records`) returns the filter it was given, the counts `api_total`, `returned` and `truncated`, and its rows. `api_total` is the GWAS Catalog's own count, and `returned` and `truncated` say how much of it arrived. A trait filter takes the rows annotated to that term itself, not to narrower ones: rows for inflammatory bowel disease leave out those for Crohn's disease and ulcerative colitis. No call lists a term's narrower terms: say which terms the rows cover. To add one, find its ID with `gwas_search_traits`, call once more and keep one row per `association_id` (of studies, per `accession_id`).

The call reads pages of up to 500 rows until it holds all `api_total` rows, `max_records` rows or 8 pages, so one call returns at most 4,000 rows however high the cap: narrow the query rather than raise the cap. Association rows come sorted by p-value, so a capped list holds the most significant of the `api_total` rows. A capped list of traits or studies holds whichever rows the catalog sent first.

**An ID or label the GWAS Catalog does not recognise gives `api_total` 0, not an error.** That covers an inexact trait label, a lower-case or unknown gene symbol, a merged rsID, and the many historical EFO IDs that the catalog moved to MONDO or HP terms. Take trait IDs and labels from `gwas_search_traits`, never from memory, and for a well-studied trait, gene or variant suspect the ID or label before believing a 0.

A **lookup** (`gwas_get_study`, `gwas_get_variant`) returns {`found`, its argument, the record} in 1 request. An accession or rsID the catalog lacks gives `found` False and None for the record, with no exception.

| Record | Fields |
|---|---|
| Trait | `efo_id` (prefixed `EFO_`, `MONDO_`, `HP_` or `OBA_`), `efo_trait` (the label), `uri` (the term's web address: do not fetch it) |
| Association | `association_id`, `p_value`, `pvalue_mantissa`, `pvalue_exponent` (a `p_value` of 0.0 is underflow: read the other two), `pvalue_description`, `or_value` (the odds ratio per copy, filled for a binary trait), `beta` (for a quantitative one: text with its size, unit and direction, `"0.43 unit decrease"`), `ci_lower`, `ci_upper` (of `or_value`, or of `beta`'s size, with no sign: for a decrease, swap the two and negate both), `range`, `risk_frequency`, `snp_effect_alleles` (`rs7412-T`; with `?` the effect allele was not reported, so the direction has no known allele), `rs_ids`, `locations`, `mapped_genes`, `efo_traits`: [{`efo_id`, `efo_trait`}], `bg_efo_traits` (background traits, the same shape), `reported_trait`, `multi_snp_haplotype`, `snp_interaction`, `study_accession_id`, `pubmed_id`, `first_author` |
| Study | `accession_id` (GCST...), `disease_trait` (as the authors reported it), `efo_traits` and `bg_efo_traits` (as in an Association), `pubmed_id`, `initial_sample_size`, `replication_sample_size`, `discovery_ancestry`, `replication_ancestry`, `genotyping_technologies`, `platforms`, `cohort`, `full_summary_stats_available`, `imputed`, `gxe` |
| Variant | `rs_id`, `merged` (1 when the rsID was merged into another), `functional_class`, `most_severe_consequence`, `alleles`, `mapped_genes`, `locations`: [{`chromosome`, `position`, `region`}] on GRCh38, `last_update_date` |

## Calls

A list call costs 1 request for each 500 rows it returns, at least 1 and at most 8, so 1 under the default cap. The first association call of a script costs 1 more, and so does the first study search, to learn the size of the whole, unfiltered table: a filtered count close to it means the catalog ignored the filter. If that request fails or gives no size, the call goes on, checks the count against the table's known minimum size, and the next call asks again.

A request for 500 associations can take over 30 seconds, and any request that gets no answer takes three minutes to fail. If you run the script from your shell tool, set that tool's timeout to ten minutes.

| Call | Parameters | Returns |
|---|---|---|
| `gwas_search_traits(query, max_records=500)` | `query` str: part of a trait's label, in any case, `"coronary"`; accents are dropped (`Sjögren` is sent as `Sjogren`) and curly apostrophes, en dashes and no-break spaces become their ASCII forms. A network that holds requests to what the skill declares takes only ASCII, so spell out a letter such as `β` (`beta`) | {`query` (in that form), the counts, `efo_traits`: Traits sorted by label} |
| `gwas_associations_for_trait(efo_id=None, efo_trait=None, max_records=500)` | exactly one of `efo_id` str: a trait ID, `"MONDO_0005010"` or `"MONDO:0005010"`; `efo_trait` str: the exact label. A blank counts as not given | {`efo_id` or `efo_trait`, the counts, `associations`} |
| `gwas_associations_for_variant(rs_id, max_records=500)` | `rs_id` str: `"rs7412"` | {`rs_id`, the counts, `associations`} |
| `gwas_associations_for_gene(gene_symbol, max_records=500)` | `gene_symbol` str: the HGNC symbol in capitals, `"IL23R"` | {`gene_symbol`, the counts, `associations`} |
| `gwas_search_studies(efo_id=None, efo_trait=None, pubmed_id=None, max_records=500)` | at least one of `efo_id` str, `efo_trait` str and `pubmed_id` str or int; when several are given all must match | {`filters`, the counts, `studies`: Studies in the catalog's order} |
| `gwas_get_study(accession_id)` | `accession_id` str: `"GCST006414"` | {`found`, `accession_id`, `study`: a Study} |
| `gwas_get_variant(rs_id)` | `rs_id` str | {`found`, `rs_id`, `variant`: a Variant}, without its associations |

`gwas_associations_for_gene` goes by the catalog's own mapping of variants to genes, which is by position: an intergenic variant goes to its flanking genes, and the mapped gene can differ from the one a paper names.

## Using the data

When reporting, name the GWAS Catalog with each association's `study_accession_id` and `pubmed_id`.

## Errors

| You see | Do this |
|---|---|
| `ValueError: pass exactly one of efo_id / efo_trait`, `pass at least one of efo_id / efo_trait / pubmed_id`, `... must be non-empty ...`, `max_records must be ...`, or `invalid value ... for {accession_id}: ...` (or `{rs_id}`) | Refused before any request: fix the argument the message names. |
| `RuntimeError: ... the API ignored the filter; refusing to return unrelated rows as matches`, `... walked N rows but the API reports totalElements=M`, or `unexpected ... response: ...` | The catalog ignored a filter, sent rows that do not add up to its count, or sent no JSON object: do not retry, unless the message says the table's size could not be read, when one more call may read it. For a trait, try the ID in place of the label or the reverse; otherwise tell the user the catalog is inconsistent just now. |
| `HttpError: ... -> HTTP 400: ...`, or another 4xx but 429 | The GWAS Catalog rejected an argument and retrying cannot help: fix the value the message names. |

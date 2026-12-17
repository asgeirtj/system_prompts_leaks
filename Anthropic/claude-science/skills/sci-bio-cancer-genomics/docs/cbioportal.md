# cBioPortal

cBioPortal publishes cancer genomics studies of patient tumor cohorts from TCGA, MSK-IMPACT, GENIE and clinical trials, with somatic mutation calls, discrete (GISTIC-style) copy-number calls such as amplifications and deep deletions, and clinical annotations. Its 6 calls find studies by keyword, describe one study and the data types it holds, list and count a gene's mutations or copy-number events in a study, compare a gene's mutation frequency across studies, and report which clinical attributes a study records.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** the calls report which clinical attributes a study records but fetch no clinical values. Of a study's molecular profiles they read only mutations and discrete copy-number calls. For clinical values (`clinical-data`) or another profile's values, such as mRNA expression (`molecular-data`), send the GET that this skill's `egress/www.cbioportal.org.json` declares, as the exception in SKILL.md says.

**Sends out:** disease or cohort keywords, study IDs and gene symbols, to cBioPortal.

**Terms:** cBioPortal's data are licensed under ODbL-1.0 except where a study's own metadata adds terms. Sanger Cell Model Passports lookups (cancer cell-line models and their gene dependencies) are left out because that API is licensed for non-commercial use only.

## Calls

Each call joins several requests. The gene calls find the study's mutation or copy-number profile and its all-samples list themselves, so pass only a gene symbol and a study ID. `cbioportal_list_studies`, `cbioportal_mutations_in_gene`, `cbioportal_cna_in_gene` and `cbioportal_clinical_attributes` check that every row cBioPortal counts has arrived before they compute their counts. `gene_symbol` is a HUGO symbol (an Entrez ID as a string also resolves). A study ID comes from `cbioportal_list_studies`. A str parameter refuses a blank value, and `max_records` anything but a positive int, with `ValueError` before any request.

```python
hits = cbioportal_list_studies(cancer_type_id="paad")
muts = cbioportal_mutations_in_gene("PIK3CA", "brca_tcga_pan_can_atlas_2018")   # rows capped at 100
cna = cbioportal_cna_in_gene("ERBB2", "msk_impact_2017")
freq = cbioportal_mutation_frequency("KRAS", ["paad_qcmg_uq_2016", "paad_tcga_pan_can_atlas_2018"])
print(hits["count"], muts["total_mutations"], muts["top_protein_changes"],
      cna["alteration_counts"], freq["frequencies"], freq["no_mutation_data"])
```

### `cbioportal_list_studies(keyword=None, cancer_type_id=None, max_records=500)`

Finds study IDs for a disease or cohort. Costs 2 requests.

- `keyword` str: matched by cBioPortal against study names, descriptions and cancer types; None lists every study.
- `cancer_type_id` str: narrows the keyword's matches to one exact cancer type, `"brca"` or `"paad"`.
- `max_records` int: the most `studies` rows returned.

Returns {`keyword`, `cancer_type_id`, `api_total_for_keyword` (matches before the cancer-type filter), `count` (after it), `truncated`, `studies`: [{`study_id`, `name`, `description` (cut to 240 characters), `cancer_type_id`, `cancer_type`, `reference_genome`, `pmid`, `citation`, `sequenced_sample_count`, `cna_sample_count`, `structural_variant_count`}] sorted by `study_id`}.

cBioPortal matches `keyword` token by token, and long lowercase words match unreliably: `glioma` finds the oligodendroglioma studies and `oligodendroglioma` finds nothing. Pass a short stem or an exactly capitalised word, and when a specific term returns no studies, broaden it and filter the rows yourself. A row's `sequenced_sample_count` is not the study's size: to rank studies by size, sort by it and confirm the leaders with `cbioportal_get_study`'s `sample_count`.

### `cbioportal_get_study(study_id)`

Gives one study's size and the data types it holds. Costs 4 requests.

Returns the study row above with its full `description`, plus `public`, `groups`, `import_date`, `sample_count`, `patient_count`, `mrna_rnaseq_v2_sample_count`, `methylation_hm27_sample_count`, `rppa_sample_count`, `mass_spectrometry_sample_count`, `treatment_count` and `molecular_profiles`: [{`molecular_profile_id`, `alteration_type` (`MUTATION_EXTENDED`, `COPY_NUMBER_ALTERATION`, `STRUCTURAL_VARIANT`, `MRNA_EXPRESSION`, ...), `datatype`, `name`, `description`}].

### `cbioportal_mutations_in_gene(gene_symbol, study_id, max_records=100)`

Lists and counts every mutation of one gene in one study. Costs 5 requests.

Returns {`gene`: {`symbol`, `entrez_gene_id`}, `study_id`, `molecular_profile_id`, `total_mutations`, `mutated_sample_count`, `mutation_type_counts`, `distinct_protein_changes`, `top_protein_changes` (the 25 most recurrent, as {change: n}), `truncated`, `mutations`: [{`sample_id`, `patient_id`, `protein_change`, `mutation_type`, `mutation_status`, `chromosome`, `start_position`, `end_position`, `reference_allele`, `variant_allele`, `variant_type`, `ncbi_build`, `protein_pos_start`, `protein_pos_end`, `tumor_alt_count`, `tumor_ref_count`, `refseq_mrna_id`}] by position}.

```python
cbioportal_mutations_in_gene("PIK3CA", "brca_tcga_pan_can_atlas_2018", max_records=1)
# {"gene": {"symbol": "PIK3CA", "entrez_gene_id": ...}, "study_id": "brca_tcga_pan_can_atlas_2018",
#  "molecular_profile_id": "brca_tcga_pan_can_atlas_2018_mutations", "total_mutations": ..., "mutated_sample_count": ...,
#  "mutation_type_counts": {"Missense_Mutation": ..., ...}, "distinct_protein_changes": ...,
#  "top_protein_changes": {protein change: n, ...}, "truncated": ..., "mutations": [{...}]}
```

`truncated` says only that `mutations` was cut: raise `max_records` when the rows themselves are the point.

### `cbioportal_mutation_frequency(gene_symbol, study_ids)`

Compares how often one gene is mutated across studies. Costs 4 requests plus 1 for each study that has mutation data, so twelve studies take at least 8 s.

- `study_ids` list of str: 1 to 12 study IDs (one str is taken as a list of one). For more, call again.

Returns {`gene`, `count`, `frequencies`: [{`study_id`, `study_name`, `molecular_profile_id`, `mutation_count`, `mutated_samples`, `sequenced_samples`, `frequency`, `frequency_note`}] highest first, `unknown_studies`, `no_mutation_data`}. **When no mutation was found, `frequency` is None, not 0**, and `frequency_note` says why: a gene that the study's sequencing left out looks the same as one that is never mutated. So settle first whether the study sequenced the gene, from its `description`, its mutation profile's `description` or what is well known of its assay. Where it did (whole-exome or whole-genome sequencing, as in TCGA's PanCancer Atlas studies, or a panel that you are sure has always held the gene), report "0 of N sequenced samples (0%)" plainly, with that basis in a few words, and count the study as 0 in an average. Where it did not, or you are not sure, report "no mutation found in the study's N sequenced samples, but the gene may not have been sequenced", not 0%. A rate that would round to 0 is left unrounded.

`frequency` is `mutated_samples` / `sequenced_samples` rounded to 4 places, or None when `sequenced_samples` is 0. **It counts samples, not patients:** a patient sequenced twice counts twice, so report it as a fraction of sequenced samples. A study under `unknown_studies` (an ID cBioPortal does not know) or `no_mutation_data` (no mutation profile or no all-samples list) has no row, so read both lists before comparing cohorts.

**A gene panel can leave the gene out.** `sequenced_samples` counts the study's sequenced samples, whether or not their sequencing covered this gene. Where a panel left it out for some or all of them, `frequency` can be too low, and a 0 can mean that the gene wasn't sequenced. No call lists the panels, though a study's or its mutation profile's `description`, from `cbioportal_get_study`, may name one. Unless you have settled, as above, that every sample's sequencing covered the gene, say beside the figure that it may be too low, and of a 0 that the gene may not have been sequenced. Say the same of a rate that you work out from `mutated_sample_count`, or from `altered_sample_count` of losses or gains.

### `cbioportal_cna_in_gene(gene_symbol, study_id, event_type="HOMDEL_AND_AMP", max_records=100)`

Lists and counts discrete copy-number calls for one gene in one study. Costs 5 requests.

- `event_type` str: `HOMDEL_AND_AMP` (deep deletions and amplifications), or one class with `HOMDEL`, `AMP`, `GAIN` or `HETLOSS`. Ask for `DIPLOID` or `ALL` only when diploid calls matter: those two return about one row for each profiled sample, more than 10,000 in a large cohort.

Returns {`gene`, `study_id`, `molecular_profile_id`, `event_type`, `total_events`, `altered_sample_count`, `alteration_counts` ({label: n}), `truncated`, `events`: [{`sample_id`, `patient_id`, `alteration` (-2 to 2), `alteration_label` (`deep_deletion`, `shallow_deletion`, `diploid`, `gain`, `amplification`)}] by `sample_id`}.

### `cbioportal_clinical_attributes(study_id, max_records=200)`

Says which clinical fields (stage, subtype, treatment, survival endpoints) a study records. Costs 2 requests.

Returns {`study_id`, `total_attributes`, `patient_level_count`, `sample_level_count`, `survival_attributes` (the IDs beginning `OS_`, `DFS_`, `PFS_`, `DSS_`), `has_overall_survival` (both `OS_STATUS` and `OS_MONTHS` exist), `truncated`, `attributes`: [{`attribute_id`, `display_name`, `description`, `datatype` (`STRING` or `NUMBER`), `level` (`patient` or `sample`), `priority`}] by `attribute_id`}.

## Using the data

Read the totals and the aggregates beside them (`total_mutations`, `mutated_sample_count`, `top_protein_changes`, `alteration_counts`, `survival_attributes`) before the rows, since both are computed over every row cBioPortal holds. Each row list holds flat dictionaries that `pandas.DataFrame` accepts directly, where pandas is installed.

Finding no mutation or copy-number event does not by itself show that the gene is unaltered: a gene panel may have left it out. When `total_mutations` is 0, say so, unless you have settled, as for `cbioportal_mutation_frequency`, that every sample's sequencing covered the gene. When `total_events` is 0, say so, unless the study's or profile's `description` shows that the gene was measured in every sample, as a genome-wide array normally does.

When reporting, name each study by `study_id` with the `citation` and `pmid` its study row carries, and name cBioPortal as the source.

## Errors

| You see | Do this |
|---|---|
| `LookupError: cBioPortal has no such record (404 for ... /studies/...): ...`, or the same for `/genes/...` | The study ID or gene symbol matched nothing: take study IDs from `cbioportal_list_studies` and give the HUGO symbol. |
| `LookupError: study '...' has no MUTATION_EXTENDED molecular profile (available alteration types: [...])`, the same for `COPY_NUMBER_ALTERATION/DISCRETE`, or `... has no '..._all' sample list; cannot scope an all-samples query` | The study lacks that profile or an all-samples list: pick another study by its `molecular_profiles`, or report the types this one has. |
| `ValueError: study_ids must list 1..12 study ids (got N); call repeatedly to cover more studies`, or `ValueError: event_type must be one of [...] (got '...')` | Raised before any request: split the list across calls, or use one of the seven `event_type` values above. |
| `RuntimeError: retrieval incomplete: N ... vs total-count=M` | The rows fetched disagree with cBioPortal's count: retry once. If it repeats, report the total-count the message gives and say the rows could not be fetched whole. |

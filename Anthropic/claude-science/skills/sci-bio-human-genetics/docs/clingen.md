# ClinGen

ClinGen, the Clinical Genome Resource, grades the evidence that a gene causes a disease, says whether a gene is dosage sensitive or clinically actionable, and records its expert panels' classifications of variants under the ACMG criteria, from pathogenic to benign. Its 4 calls read those four sets of curations by gene, and the variant classifications also by ClinGen allele ID or HGVS expression. Evidence that a somatic cancer variant predicts response to a drug is CIViC's, which the `sci-bio-cancer-genomics` skill covers, if it is installed.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** ClinVar's own records and allele frequencies are not among ClinGen's curations; gnomAD has a copy of ClinVar, and frequencies over all its samples.

**Sends out:** `clingen_variant_classifications` sends a gene symbol, ClinGen allele ID or HGVS expression to the ClinGen Evidence Repository, the site that holds the variant classifications. The other three calls send nothing of the user's.

## Calls

The calls read three sites, which an error names by title: ClinGen Gene Validity and Dosage Sensitivity, ClinGen Clinical Actionability, and the ClinGen Evidence Repository. Each call needs only its own site, so when the network refuses one site the other sites' calls may still work.

`clingen_gene_validity`, `clingen_dosage_sensitivity` and `clingen_actionability` fetch ClinGen's tables whole, keep each for the rest of the script and filter it in Python, so after its first call a loop over many genes sends nothing. Their `gene` is an HGNC symbol, matched whole, in any case. A symbol the table does not use gives `total` 0: the validity and dosage tables use current symbols (GBA1, PRKN), the actionability tables some former ones (GBA, PARK2). Try the gene's current and former symbols before saying that ClinGen has not curated it. Without `gene` a call returns every record of its table, which can be thousands: pass `gene`, or summarise the table in Python and print counts.

A str parameter refuses a blank value with `ValueError` before any request. Every result carries `source`, a line that names the ClinGen table it came from.

```python
val = clingen_gene_validity("BRCA2")
print(val["total"], {(r["disease_label"], r["classification"]) for r in val["records"]})
vc = clingen_variant_classifications(hgvs="NM_000277.2:c.1222C>T")
for rec in vc["records"]:
    gl = rec["guidelines"][0]
    print(rec["caid"], gl["outcome"], gl["agents"][0]["affiliation"],
          gl["agents"][0]["evidence_codes_met"], rec["published_date"])
```

### `clingen_gene_validity(gene=None)`

Says how firmly a gene is tied to each disease. Costs 1 request the first time in a script and none after.

Returns {`total`, `records`: [{`gene_symbol`, `hgnc_id`, `disease_label`, `mondo_id`, `moi` (mode of inheritance), `sop`, `classification`, `expert_panel`, `affiliate_id`, `animal_model_only`, `assertion_id`}] sorted by `gene_symbol` then `assertion_id`, `source`}. `classification` is Definitive, Strong, Moderate, Limited, Disputed, Refuted or No Known Disease Relationship.

### `clingen_dosage_sensitivity(gene=None, include_regions=False)`

Says whether losing or gaining a copy of a gene causes disease. Costs 1 request the first time in a script and none after.

- `gene` str: an HGNC symbol, or a record's `id`: `HGNC:n` for a gene, `ISCA-n` for a region. A region comes back whenever `gene` gives its `symbol` or `id`.
- `include_regions` bool: without `gene` the call returns gene records alone; True adds the region records.

Returns {`total`, `records`: [{`record_type` (`gene` or `region`), `symbol`, `id`, `cytoband`, `grch37`, `grch38`, `haploinsufficiency`, `triplosensitivity`, `haplo_disease`, `haplo_mondo`, `triplo_disease`, `triplo_mondo`, `omim`, `morbid`}] sorted by `record_type`, `symbol` and `id`, `source`}.

`haploinsufficiency` and `triplosensitivity` are each {`code`, `label`} or None: `"3"` Sufficient Evidence, `"2"` Emerging Evidence, `"1"` Little Evidence, `"0"` No Evidence, `"30"` Gene Associated with Autosomal Recessive Phenotype, `"40"` Dosage Sensitivity Unlikely, `"-5"` Not yet evaluated. A code outside these keeps ClinGen's own text as its `label`.

### `clingen_actionability(gene=None, context="both")`

Says whether acting before symptoms helps the carriers of a gene's variants. Costs 1 request for each context the first time in a script, so 2 for `"both"`, and none after.

- `gene` str: matches any gene of a topic that covers several genes.
- `context` str: `"adult"`, `"pediatric"` or `"both"`.

Returns {`adult`: {`total`, `records`}, `pediatric`: {`total`, `records`}, `source`}, with only the contexts asked for. A record is {`doc_id`, `curation_type`, `context`, `release`, `release_date`, `genes` (a list), `gene_omim`, `disease`, `disease_omim`, `status_overall`, `outcome`, `outcome_scoring_group`, `intervention`, `intervention_scoring_group`, `severity`, `likelihood`, `nature_of_intervention`, `effectiveness`, `overall_score`}, sorted by `doc_id`, `outcome` and `intervention`.

A record is one row of ClinGen's table: one outcome, one intervention and their scores. A topic (`doc_id`) can fill several rows, and `total` counts rows.

### `clingen_variant_classifications(gene=None, caid=None, hgvs=None)`

Gives the expert panels' classifications of one variant, or of every classified variant in a gene. Costs 1 request for each distinct query in a script; a repeated query costs none. Pass exactly one of:

- `gene` str: an HGNC symbol, `"MYH7"`.
- `caid` str: a ClinGen allele ID, `"CA251523"`.
- `hgvs` str: an HGVS expression, `"NM_000277.2:c.1222C>T"`.

The value is sent as typed and matched whole, and every match comes back. `total` 0 means the answer held no classification under that spelling. Write `hgvs` as a transcript or chromosome accession with its version, and before saying that no panel classified a variant, call with its `gene` and look in each record's `hgvs` list for its `g.` part on the same build (`m.` for a mitochondrial variant), or its `c.` part on the same transcript in any version: on another transcript the same `c.` part can be another variant.

Returns {`total`, `records`: [...] sorted by `interpretation_id`, `query`: {the parameter given: its value}, `source`}. A record is {`interpretation_id`, `uuid`, `caid`, `clinvar_variation_id`, `gene_symbol`, `gene_ncbi_id`, `condition_id`, `condition_label`, `hgvs` (a list), `evidence_links` (a list), `published_date`, `guidelines`: [{`guideline`, `guideline_id`, `outcome` (the classification, such as Pathogenic), `agents`: [{`agent_id`, `affiliation` (the expert panel), `outcome`, `evidence_codes_met`, `evidence_codes_not_met`}]}]}.

## Using the data

Read `total` before the records, for each context of actionability. When reporting, name ClinGen as the source (its data is CC0) with the result's `source`, each record's ID (`assertion_id`, `doc_id`, `interpretation_id` or, for dosage, `id`) and the expert panel where the record names one. Where an answer bears on a person's care, say that these records are not medical advice and that a clinician should decide.

## Errors

| You see | Do this |
|---|---|
| `ValueError: provide exactly one of gene=, caid=, hgvs=`, `... context must be 'adult', 'pediatric' or 'both'`, or `... must be non-empty when provided` | Raised before any request: fix the argument the message names. |
| `RuntimeError: validity count mismatch: total=... rows=...`, or `dosage count mismatch` in the same form | ClinGen's count disagrees with the rows that arrived: call once more, and if it repeats, report the total as unverified. |
| `RuntimeError: unexpected actionability payload shape for ...` | The site answered in a form the call does not read: tell the user so in the message's words. |
| `HttpError: ... -> HTTP 400: ...`, or another 4xx but 429 | The site refused the request and retrying cannot help: check the value given to `clingen_variant_classifications`, or tell the user what the site answered. |

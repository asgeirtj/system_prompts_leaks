# BioBank Japan

BioBank Japan's PheWeb portal publishes genome-wide association results for diseases and traits, the biobank's own in Japanese participants and others' beside them, on GRCh37 (hg19). Its 2 calls report one variant's association with the phenotypes the portal has a result for (a PheWAS) and find a phenotype's code, its phenocode, by name.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** BioBank Japan's portal has no scan by gene and no list of all its phenotypes.

**Sends out:** variant coordinates and search text, to BioBank Japan's PheWeb portal.

## Calls

A str parameter refuses a blank value, and a cap (`max_phenos`, `max_records`) anything below 1, with `ValueError` before any request. Beside its rows each call returns `instance` (`"bbj"`, the portal that answered), `total` (the rows the portal sent), `returned` (the rows kept under the cap) and `truncated` (True when the cap cut some, or when the portal may hold more search matches than it sent).

```python
hits = bbj_search_phenotypes("diabetes")
pw = bbj_variant("19-45412079-C-T", max_phenos=10)   # rs7412 on GRCh37
print(hits["matches"][:3], pw["genome_build"], pw["total"],
      [(p["phenocode"], p["phenostring"], p["pval"], p["beta"]) for p in pw["phenotypes"]])
```

### `bbj_variant(variant, max_phenos=200)`

Scans one variant against the phenotypes the portal has a result for. Costs 1 request.

**Rows can be few, and not all are of Japanese participants.** A variant may have rows for a small part of the portal's phenotypes: one with no row has no result here, which is not a finding of no association. Results from UK Biobank and from European, multi-ancestry and other meta-analyses stand among the biobank's own, and `phenostring` names them: say whose each result is. A variant rare in Japan may have no Japanese row at all.

- `variant` str: chrom-pos-ref-alt on GRCh37, `"19-45412079-C-T"`. A `:`, `_` or `/` between the parts and a `chr` prefix are accepted.
- `max_phenos` int: the most `phenotypes` rows returned.

Returns {`instance`, `genome_build` (`"GRCh37"`), `variant` (the ID as sent to the portal), `variant_meta`: {`chrom`, `pos`, `ref`, `alt`, `rsids`, `gnomad`, `nearest_genes`}, `total`, `returned`, `truncated`, `phenotypes`: [{`phenocode`, `phenostring`, `category`, `pval`, `mlogp`, `beta`, `sebeta`, `af`, `maf`, `maf_case`, `maf_control`, `n_cases`, `n_controls`, `n_samples`}]}. Rows come most significant first, by `pval`. `gnomad` is always None here, and so is any row field the portal does not publish, `mlogp` among them.

**A GRCh38 variant ID finds nothing here, or a different variant.** FinnGen and the GWAS Catalog use GRCh38, so one variant has two chrom-pos-ref-alt IDs: rs7412 is `19-45412079-C-T` here and `19-44908822-C-T` in FinnGen. No BioBank Japan call converts one to the other. For a variant known by rsID, gnomAD's search by rsID, run on its `gnomad_r2_1` dataset (GRCh37), gives the GRCh37 IDs, one for each allele: look up each, or the one the user named. Check `genome_build` before comparing rows across portals.

To read one phenotype's row, pass a `max_phenos` above the portal's count of phenotypes, such as 1000, check that `truncated` is False, and pick the row by its `phenocode`.

### `bbj_search_phenotypes(query, max_records=500)`

Finds the phenocode for a disease or trait. Costs 1 request.

- `query` str: a disease or trait name or part of one, `"diabetes"`.
- `max_records` int: the most `matches` rows returned.

Returns {`instance`, `query`, `total`, `returned`, `truncated`, `matches`: [{`display`, `phenocode`, `url`}]} in the portal's order. The portal sends at most 10 matches, and at 10 `truncated` is True: there may be more, and `total` is no count of the phenotypes that match, so narrow the words. `display` is the phenotype's name with its phenocode in parentheses. `url` is the phenotype's page on the portal, a whole address for the user to open, or None: do not fetch it.

## Using the data

Read `total` before the rows. When reporting, name BioBank Japan's PheWeb portal with each phenotype's `phenocode`. No call gives the citation its website asks for: tell the user so, and do not write one from memory.

## Errors

| You see | Do this |
|---|---|
| `ValueError: ... must be non-empty ...`, `... is not chrom-pos-ref-alt ...`, `... must be >= 1`, `... must be an integer >= 1` or `invalid value ... for {variant}: ...` | Raised before any request: fix the argument the message names. |
| `LookupError: ... HTTP 404: BioBank Japan has no variant '...' (ids are chrom-pos-ref-alt on GRCh37)` | The portal has no such variant: check that the ID is on GRCh37 and that ref comes before alt. If it is, BioBank Japan holds no result for the variant: say so. |
| `LookupError: ... HTTP 404: BioBank Japan has no such record` | The search route answered 404, which it does not do for an empty answer: tell the user the portal did not answer, in the message's words. |
| `HttpError: ... -> HTTP 400: ...`, or another 4xx but 404 and 429 | The portal rejected an argument and retrying cannot help: fix the value the message names. |
| `RuntimeError: unexpected ... response: ...` | The portal answered in a form the call does not read: tell the user so in the message's words. |

# Alliance of Genome Resources

The Alliance of Genome Resources brings the curated records of FlyBase, WormBase, MGI (mouse), ZFIN (zebrafish), SGD (budding yeast), RGD (rat) and Xenbase (frog) together with human genes, under each database's own IDs. Its calls find a gene by symbol in one species or all, give its summary, list its phenotypes, alleles and mutant models, and list the genes annotated to a disease. It has no plant or fission yeast data. Ensembl gives a gene's coordinates, sequence and homologues, and OLS gives a disease's DOID with `search_ontology_terms(name, ontologies=["doid"])`; each has its own page.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** search text, species names, gene IDs and Disease Ontology IDs, to the Alliance of Genome Resources.

**Terms:** the Alliance's data appears to be licensed CC BY 4.0, which requires attribution. Its licence page is https://www.alliancegenome.org/privacy-warranty-licensing.

## IDs

A gene ID carries its database's prefix: `FB:FBgn0000490`, `WB:WBGene00000898`, `MGI:98834`, `ZFIN:ZDB-GENE-990415-8`, `SGD:S000003219`, `RGD:2004`, `Xenbase:XB-GENE-484088`, `HGNC:11998` or, for SARS-CoV-2, `RefSeq:YP_009725312`. The Alliance's own `AGRKB:` IDs are taken too, but prefer the member database's. A merged, mistyped or `AGRKB:` ID may get an empty list, so before reporting that there are none, check a gene's ID with `get_alliance_gene` and a DOID with OLS. If `get_alliance_gene` returns another `gene_id`, ask for the list again with that one. Where only a symbol is known, use `search_alliance_genes` first.

## Calls

Each call costs 1 request. The four that take `limit` (1 to 100) and `page` (from 1) return one page, with `total` (the Alliance's count), `n_records`, `page`, `next_page` (None on the last) and `records`.

### `search_alliance_genes(query, species=None, limit=20, offset=0)`

- `query` str: a symbol, name or ID, 200 characters at most.
- `species` str: one of `"Caenorhabditis elegans"`, `"Danio rerio"`, `"Drosophila melanogaster"`, `"Homo sapiens"`, `"Mus musculus"`, `"Rattus norvegicus"`, `"Saccharomyces cerevisiae"`, `"Xenopus laevis"` or `"Xenopus tropicalis"`; None searches all.
- `limit` int: 1 to 50. `offset` int: how many hits to skip, 5,000 at most.

Returns {`query`, `species`, `total`, `n_records`, `next_offset`, `records`}. A record is {`gene_id`, `symbol`, `name`, `species`, `gene_type`, `synonyms`, `description` (the curators' text, or a machine-written one where they gave none)}. Hits are ranked by the site, so check the symbol before taking the first.

### `get_alliance_gene(gene_id)`

Returns {`gene_id`, `symbol`, `name`, `species`, `taxon_id`, `gene_type`, `synopsis` (written by curators; None where there is none), `automated_synopsis`, `synonyms`, `secondary_ids`, `cross_references` (IDs in other databases)}.

### `get_alliance_phenotypes(gene_id, limit=20, page=1)`

A record is {`phenotype` (the curators' statement), `terms` ([{`id`, `name`}] in the species' phenotype ontology), `observed_in` (IDs of the alleles, models or genes it was observed on), `conditions`, `providers`, `references`}.

### `get_alliance_alleles(gene_id, limit=20, page=1)`

A record is {`allele_id`, `symbol`, `category`, `alteration_type`, `has_disease`, `has_phenotype`, `variant_count`, `hgvs`}. A record that is only a variant has no `symbol`, and may have no `allele_id`. `has_disease` and `has_phenotype` are False by default, so don't report False as evidence that an allele or variant is harmless.

### `get_alliance_models(gene_id, limit=20, page=1)`

A record is {`model_id`, `name`, `subtype`, `phenotypes`, `diseases` ([{`id`, `name`, `association`}])}. A disease can have a name and no ID.

### `get_alliance_disease_genes(disease_id, limit=20, page=1)`

- `disease_id` str: a Disease Ontology ID such as `"DOID:14330"`.

Returns genes of every species. A record is {`gene_id`, `symbol`, `species`, `taxon_id` (which can be a strain's), `disease_id`, `disease` (a term that can be narrower than the one asked), `association`, `relations`, `evidence`, `negated_count`, `annotation_count`, `providers`, `references`}.

```python
found = search_alliance_genes("dpp", species="Drosophila melanogaster")["records"]
for gene in [g for g in found if g["symbol"] == "dpp"]:
    phenotypes = get_alliance_phenotypes(gene["gene_id"])
    print(gene["gene_id"], phenotypes["total"], phenotypes["next_page"],
          [(r["phenotype"], r["references"]) for r in phenotypes["records"][:5]])
```

## Using the data

Say the `total` whenever it is more than the records read, since they are then only a part. `total` counts rows: a gene can appear once per disease term, and an allele list includes variants with no symbol, so don't give it as a number of genes or alleles. A model is a whole genotype or strain, whose diseases and phenotypes can come from its other genes or a treatment, so don't credit them to the gene asked about alone. Read a model's `association` for each disease, and don't report one that says NOT as a model of it. A `relations` value such as `is_marker_for` is weaker than `is_implicated_in`, and annotations in `negated_count` say the gene is not associated: report both as such. Where `negated_count` is None, whether any annotation says NOT is unknown. Some rows are predicted from orthology (`is_implicated_via_orthology`, or evidence `IEA`): report those as predictions, not curated evidence for that species. Symbols, names and statements can hold markup such as `<sup>` or `<i>`, which marks superscript or italics.

When reporting, name the Alliance of Genome Resources and the database that the ID's prefix or `providers` names (FlyBase for `FB`), with the IDs used.

## Errors

| You see | Do this |
|---|---|
| `ValueError: gene_id must be an Alliance gene ID ...`, `disease_id must be ...`, `species must be one of ...`, or another naming an argument | Raised before any request: fix that argument. Search for the gene's ID rather than guessing it. |
| `RuntimeError: the Alliance's answer has no ..., so this call can't read it. ...`, or `... a hit that isn't a gene ...` | The site's answer changed, or it holds no such record. Tell the user, with the message, and don't report it as an empty result. |
| `... failed after N attempts (...)` on a search whose text holds `^` | The site can fail on that character. Search again without it, once. |
| `HttpError: ... -> HTTP 404: '...'`, or any other 4xx except 429 | The Alliance has no record at that ID or refused the request. Check a gene's ID with a search, and a DOID with OLS. |

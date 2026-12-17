# Ensembl

Ensembl annotates genomes: genes, transcripts and proteins under stable IDs, with cross-references, homologues, sequence and predicted variant effects. Its 6 calls look up a gene, transcript or protein, list its identifiers in other databases, give the consequences the Variant Effect Predictor (VEP) predicts for a variant, list a gene's homologues, fetch sequence, and list the features in a region. Each call concerns one gene, variant or region, so for annotation tables over many genes use Ensembl BioMart.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** the calls use GRCh38 for human and cannot lift coordinates between assemblies.

**Sends out:** species names, gene symbols, genomic regions with alleles, and Ensembl, dbSNP or COSMIC identifiers, to Ensembl.

## Calls

A region is `chrom:start-end` in Ensembl's numbering, which counts both ends from 1 and names chromosomes without a `chr` prefix, so `7:140753336-140753336` is one base; commas that group a position's digits in threes are dropped. `species` is Ensembl's name for a species, such as `"mus_musculus"` (`"Mus musculus"` also works); its default, `DEFAULT_SPECIES`, is `"homo_sapiens"`, and `kernel.py` does not bind that name, so pass a string. On a capped list, read the count beside it (`n_total`, `n_transcript_consequences`), which covers every row even when the `*_truncated` flag is set.

```python
rec = ensembl_lookup("BRAF")["record"]        # by symbol, in homo_sapiens; None when found is False
ids = ensembl_xrefs(rec["id"], external_db="HGNC")
vep = ensembl_vep_variant(region="7:140753336-140753336", allele="T")   # one base: start equals end
hit = vep["results"][0]
print(rec["id"], rec["assembly_name"], [x["primary_id"] for x in ids["xrefs"]],
      hit["most_severe_consequence"], hit["genes"], hit["n_transcript_consequences"])
```

### `ensembl_lookup(query, species=DEFAULT_SPECIES, expand=False)`

Gives Ensembl's record of a gene, transcript or protein. Costs 1 request.

- `query` str: a stable ID (`ENSG...`, `ENST...`, `ENSP...`, with or without a version, or `LRG_...`) or a gene symbol. Anything not shaped as a stable ID is looked up as a gene symbol in `species`; a stable ID ignores `species`.
- `expand` bool: True adds the child features, a gene's transcripts with their exons and translations.

Returns {`found`, `query`, `species`, `record`}. `record` is Ensembl's own dictionary, or None with `found` False for an ID or symbol Ensembl does not know. A gene's record carries `id`, `display_name`, `description`, `biotype`, `object_type`, `seq_region_name`, `start`, `end`, `strand`, `assembly_name`, `canonical_transcript` and `version`.

### `ensembl_xrefs(stable_id, external_db=None)`

Lists the identifiers other databases give a gene, transcript or protein. Costs 1 request.

- `external_db` str: keeps one database by its exact name, such as `HGNC`, `EntrezGene`, `Uniprot_gn` or `MIM_GENE` for a gene ID. `RefSeq_mRNA` is listed on transcript IDs, `Uniprot/SWISSPROT` on protein IDs, and GO terms on transcript or protein IDs: on a gene ID, 0 of those says nothing. `Uniprot_gn` mixes reviewed and unreviewed accessions, unmarked: for the reviewed one use MyGene.info, `query_genes([symbol], fields="uniprot", species=...)` with the gene's species.

Returns {`stable_id`, `external_db`, `n_xrefs`, `xrefs`}: every row, sorted by `dbname` then `primary_id`, each Ensembl's own dictionary with `dbname`, `db_display_name`, `primary_id`, `display_id`, `description`, `synonyms`, `info_type` and more. An ID Ensembl does not know gives `n_xrefs` 0, as an ID with no cross-references does.

### `ensembl_vep_variant(variant_id=None, region=None, allele=None, species=DEFAULT_SPECIES, max_consequences=25)`

Gives the consequences VEP predicts for one variant. Pass `variant_id`, or `region` with `allele`. Costs 1 request.

- `variant_id` str: a dbSNP, COSMIC or HGMD identifier, `rs7412` or `COSV52986153`.
- `region` str: the variant's position, which may end in a strand, `:1` or `:-1`. A single-base change has start equal to end, and an insertion has start one greater than end.
- `allele` str: the variant allele on the forward strand, upper or lower case, `"-"` for a deletion.
- `max_consequences` int: the most `transcript_consequences` rows kept in a result.

Returns {`query`, `n_results`, `results`}, each result {`input`, `assembly_name`, `seq_region_name`, `start`, `end`, `strand`, `allele_string`, `most_severe_consequence`, `genes`: [{`gene_id`, `gene_symbol`, `variant_allele`, `worst_impact`, `n_transcripts`}], `n_transcript_consequences`, `transcript_consequences_truncated`, `transcript_consequences`, `n_regulatory_feature_consequences`, `n_motif_feature_consequences`, `colocated_variants`: [{`id`, `allele_string`, `clin_sig`, `clin_sig_allele`, `somatic`, `phenotype_or_disease`, `start`, `end`}, absent keys left out]}.

`transcript_consequences` holds VEP's own dictionaries, most severe first by `impact` (`HIGH`, `MODERATE`, `LOW`, `MODIFIER`) and then by gene, transcript ID and allele: `transcript_id`, `variant_allele`, `gene_id`, `gene_symbol`, `consequence_terms`, `impact`, `biotype` and, for coding changes, `amino_acids`, `codons`, `protein_start`, `protein_end`, `sift_*` and `polyphen_*`. `genes` groups every transcript consequence by gene and `variant_allele`, those cut from the list included, and comes worst impact first. An identifier Ensembl does not know raises the `RuntimeError` under Errors.

**Pick the allele and the transcript before reporting an effect.** An rsID can have several alternate alleles (`allele_string` lists them), and `most_severe_consequence`, `n_transcript_consequences` and the rows cover them all: report the rows of the `variant_allele` asked about, or call with `region` and `allele`. `protein_start` is a position on that row's own transcript, and the first row need not be the canonical one: take the row whose `transcript_id` is the gene record's `canonical_transcript` without its version (`ensembl_lookup(gene_id)`), raise `max_consequences` if it was cut, and name the transcript.

### `ensembl_homology(gene_symbol=None, gene_id=None, homology_type="orthologues", target_species=None, target_taxon=None, species=DEFAULT_SPECIES, max_homologies=200)`

Lists a gene's orthologues or paralogues from Ensembl Compara, without alignments. Pass `gene_symbol` or `gene_id`, not both. Costs 1 request with `gene_id` and 2 with `gene_symbol`: the symbol is first looked up in `species`. `species` is the gene's own, with `gene_id` too: a mouse ID needs `species="mus_musculus"`.

- `homology_type` str: `orthologues`, `paralogues` or `projections`.
- `target_species` str, `target_taxon` int: keep the homologues in one species, `mus_musculus`, or under one NCBI taxon, `9443` for primates.
- `max_homologies` int: the most rows returned. A human gene has about 200 vertebrate orthologues, so a call with no target often fills the default cap: narrow it with a target, or raise the cap.

Returns {`gene_id`, `gene_symbol`, `species`, `homology_type`, `target_species`, `target_taxon`, `n_total`, `homologies_truncated`, `homologies`: [{`type` (`ortholog_one2one`, `ortholog_one2many`, `within_species_paralog`, ...), `species`, `id`, `protein_id`, `taxonomy_level`, `method_link_type`}] sorted by `species` then `id`}. `gene_symbol` is Ensembl's `display_name` for the symbol given, and None when `gene_id` was given. A gene ID Ensembl does not know or has retired gives `n_total` 0; a symbol it cannot resolve raises `ValueError`.

### `ensembl_sequence(stable_id=None, region=None, species=DEFAULT_SPECIES, seq_type="genomic", out_path=None)`

Fetches the sequence of a stable ID, or the genomic DNA of a region. Pass one of the two. Costs 1 request.

- `seq_type` str: for a stable ID, `genomic` (the unspliced span), `cdna`, `cds` or `protein`, the last for transcript and protein IDs only. A region is always genomic DNA, and its `seq_type` comes back as `genomic`.
- `region` str: at most 10 Mb, as `chrom:start-end` or `chrom:start..end`, which may end in a strand, `:1` or `:-1`. `species` applies to a region only.
- `out_path` str: the file to write the sequence to as FASTA; its folder is made when absent. Of Ensembl's calls this is the one that writes a file: tell the user its path.

Returns {`found`, `query`, `seq_type`, `id`, `description`, `molecule`, `length` (bases or residues), `seq`}; with `out_path`, `path` (absolute) and `size_bytes` stand in place of `seq`. A stable ID Ensembl does not know gives `found` False with `id`, `description`, `molecule`, `length` and `seq` None, and writes no file.

**A genomic sequence can run to megabases:** a gene ID's `genomic` is its whole unspliced span. Ask for `cdna`, `cds` or `protein` by transcript or protein ID, or for a sub-region, and pass `out_path` for anything long, which keeps the letters out of the returned dictionary.

### `ensembl_overlap_region(region, feature="gene", species=DEFAULT_SPECIES, max_features=500)`

Lists the features of one kind that overlap a region of at most 5 Mb, `chrom:start-end` or `chrom:start..end`, which may end in a strand, `:1` or `:-1`. Costs 1 request.

- `feature` str: `gene`, `transcript`, `exon`, `cds`, `regulatory` (the Regulatory Build's enhancers, promoters and CTCF sites), `motif`, `repeat`, `variation`, `structural_variation`, `band`, `simple` or `misc`.
- `max_features` int: the most rows returned.

Returns {`region`, `species`, `feature`, `n_total`, `features_truncated`, `features`}: Ensembl's own dictionaries, sorted by `start` then `id`. A gene carries `id`, `external_name`, `biotype`, `description`, `start`, `end`, `strand` and `canonical_transcript`; a regulatory feature `id`, `description`, `start`, `end`, `extended_start` and `extended_end`. A region that no such feature overlaps gives `n_total` 0.

## Using the data

Read `found` first on a lookup or a sequence. When an ID that should exist comes back not found, or with `n_xrefs` or `n_total` 0, check it for a typo or a retired version, a symbol or a `gene_id` against its `species`, and an `external_db` against the kind of ID that carries it.

When reporting, name Ensembl with the stable ID and the record's `assembly_name`.

## Errors

| You see | Do this |
|---|---|
| `ValueError: ...`, other than the next row's | Raised before any request: an argument is blank, two are given where one is wanted or none is, a cap is below 1, a `gene_id` is not of `species`, or a value holds a slash or another character that cannot go into a web address. Fix the argument the message names. |
| `ValueError: no Ensembl gene found for symbol '...' in species '...'` | `ensembl_homology` looked the symbol up and Ensembl does not know it in that species: check the symbol against `species`, or pass `gene_id`. |
| `RuntimeError: Ensembl REST ...: HTTP 400: '...'` | Ensembl refused the input, and the quoted message names the cause, such as a malformed region, a span over the call's limit or an unknown rsID: correct the value, since a retry repeats the refusal. |
| `HttpError: GET ... -> HTTP 4xx: '...'`, for a 4xx other than 400 and 429 | Ensembl rejected the request and retrying cannot help: tell the user what Ensembl answered. |

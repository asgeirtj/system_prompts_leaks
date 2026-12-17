# MyGene.info

MyGene.info is a gene annotation service that resolves gene symbols, aliases and Entrez or Ensembl identifiers to genes. Its one call looks up a list of terms and returns a record for each matching gene with the fields asked for, which can include UniProt accessions, and the terms that matched no gene. For annotation tables over many genes from Ensembl, use Ensembl BioMart.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** gene symbols or identifiers, to MyGene.info.

## Calls

### `query_genes(terms, scopes="symbol", fields="symbol,name,taxid,entrezgene,ensembl.gene", species="human")`

Looks each term up in the identifier namespaces that `scopes` names. Costs 1 request for each 1,000 terms, so call it once with the whole list.

- `terms` list of str: gene symbols, aliases or identifiers, none holding a comma (one str is taken as a list of one).
- `scopes` str: the namespaces a term is matched against, joined by commas (a list is joined for you). A term is matched against these only: aliases need `"symbol,alias"`, and Entrez or Ensembl IDs given as terms need `"entrezgene"` or `"ensembl.gene"`.
- `fields` str: the MyGene.info fields each record carries, joined by commas (or a list): `"uniprot"` for UniProt accessions, which come as {`Swiss-Prot`, `TrEMBL`}, each an accession or a list of them, the reviewed ones under `Swiss-Prot` (a list there can hold different proteins of one gene: read their names and lengths with `get_uniprot_entries` and choose, never just the first); `"all"` for every field.
- `species` str or int: a common name or an NCBI taxon ID.

```python
genes = query_genes(["TP53", "BRCA1", "BRCA2"])            # symbols to Entrez and Ensembl IDs
prot = query_genes(["TP53"], fields="uniprot")              # symbol to UniProt accession
print(genes["not_found"], genes["records"][0], prot["records"][0]["uniprot"])
```

Returns {`n_input` (the terms given), `n_records` (the records returned), `not_found`, `records`}. `records` holds one dictionary for each matching gene, with `query` (the term it answers), `_id` and the fields asked for, in the order of `terms`, then the records whose `symbol` is the term (when `fields` holds `symbol`), then by `_id`. A term that matches several genes has several records, so group them by `query` to find an ambiguous name. With aliases in `scopes`, prefer the record whose `symbol` is the term: another has it only as an alias. `not_found` lists the terms that matched no gene: read it before the records. A field keeps MyGene.info's own form: `ensembl` is {`gene`} or a list of them. Such a list usually holds copies on alternate haplotypes or patches (TNF, HLA and KIR genes), unmarked and in no order of importance. Don't take the first: add `genomic_pos` to `fields` and keep the ID that it pairs, as `ensemblgene`, with `chr` 1 to 22, X, Y or MT (for human).

## Using the data

When reporting, name MyGene.info with the identifiers used.

## Errors

| You see | Do this |
|---|---|
| `ValueError: terms list is empty`, `ValueError: terms must not contain commas (the batch is sent comma-joined)`, or `ValueError: ... must be non-empty when provided` | Raised before any request: fix the argument the message names. |
| `RuntimeError: unexpected /query response: '...'` | MyGene.info answered with something other than a list of records, and the quoted text is the start of its answer. Call once more; if it repeats, tell the user what MyGene.info said. |
| `HttpError: ... -> HTTP 400: '...'`, or another 4xx but 429 | MyGene.info rejected an argument and retrying cannot help: fix the value the message names. |

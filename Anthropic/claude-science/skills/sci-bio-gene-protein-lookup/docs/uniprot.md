# UniProt

UniProt's knowledgebase, UniProtKB, holds an entry for each protein under an accession: its sequence with its names, gene, organism and annotation. Its one call fetches the entries of a list of accessions as FASTA sequences, as chosen fields in a record for each entry, or as full flat files. It takes accessions, not gene symbols or entry names: MyGene.info gives the accession for a gene symbol.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** no call lists a UniRef cluster's members: use SKILL.md's exception for a declared GET, with `/uniref/{id}/members`. Pass `size=500`, since UniProt gives only 25 by default. If 500 come back, tell the user that the cluster may have more.

**Sends out:** UniProt accessions, to UniProt.

**Terms:** UniProt's entries are licensed CC BY 4.0, which requires attribution.

## Calls

### `get_uniprot_entries(accessions, format="fasta", fields=None)`

Fetches the entries in batches of 100 accessions. Costs 1 request for each batch, and 1 more for each further page UniProt names for a batch, which none is expected to need.

- `accessions` list of str: UniProtKB accessions, `"P04637"` (one str is taken as a list of one). Each is checked against UniProt's accession format, and one that fails raises `ValueError` before any request. An isoform's accession, `"P04637-2"`, passes the check, but with `"txt"` lands in `missing`, since a flat file is keyed by its first accession; whether `"fasta"` brings the isoform's own record was not seen.
- `format` str: `"fasta"` for sequences, or `"txt"` for the full flat-file entry, which is large. With `fields` it is ignored.
- `fields` list of str: UniProt's return-field names, such as `["accession", "gene_names", "protein_name", "organism_name", "length"]` (one str is taken as a list of one). With it the call asks UniProt for a table of those columns.

```python
prot = get_uniprot_entries(["P04637", "P38398"], fields=["accession", "gene_names", "length"])
seqs = get_uniprot_entries(["P04637", "P38398"])            # FASTA text for each accession
print(prot["records"][0], seqs["n_found"], seqs["missing"])
```

Without `fields` it returns {`accessions`, `format`, `n_found`, `missing`, `records`: {accession: text}}, the records in the order given. A text is one entry's FASTA record, or its flat file down to the `//` line. `missing` lists the accessions with no record, where merged and deleted ones land: read it before the records. An accession is matched to its record by exact spelling, so write accessions in capitals.

With `fields` it returns {`accessions`, `fields`, `n_records`, `records`}: one dictionary for each row of UniProt's table, in UniProt's order, keyed by the table's column titles, which are not the field names passed: read `records[0].keys()`. Every value is text, a length included. There is no `missing` here: an accession UniProt does not know has no row.

## Using the data

FASTA or flat-file text for many accessions is long: write it to a file for the user and keep the reply to counts. When reporting, name UniProt as the source, with the accessions used.

## Errors

| You see | Do this |
|---|---|
| `ValueError: not valid UniProtKB accessions: ...` | Raised before any request: pass accessions such as P04637 or P04637-2, not entry names or gene symbols. |
| `ValueError: accessions list is empty`, `ValueError: format must be 'fasta' or 'txt', got '...'`, or `ValueError: fields[N] must be non-empty when provided` | Raised before any request: fix the argument the message names. |
| `NotDeclared: Not sent: ...` | UniProt named a next page that the call did not fetch, because its address is not a request this skill declares. Tell the user that, with the message. Do not fetch the address yourself. |
| `RuntimeError: UniProt search paged past 10 pages for one batch of accessions; stopping` | UniProt kept naming further pages for one batch of 100 accessions. Call once more; if it repeats, tell the user, with the message. |
| `HttpError: ... -> HTTP 400: ...`, or another 4xx but 429 | UniProt rejected an argument and retrying cannot help: fix the value the message names. |

# Ensembl BioMart

Ensembl BioMart serves Ensembl's gene, transcript and protein annotation as tables, one dataset for each species and data type: a query names the attributes to return as columns and the filters that select rows. Its 8 calls list BioMart's marts, datasets, attributes and filters, run one query into a pandas DataFrame or a TSV file, and translate identifiers from one attribute to another. They read Ensembl's June 2026 archive, which serves one release whose data does not change.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** each query's dataset, attribute and filter names and its filter values (gene lists, regions), to Ensembl BioMart. Identifiers given to translate are matched where the code runs and are not sent.

## How the calls chain

A query takes a dataset's name and attribute and filter names, each as a listing's `name` key gives it. The calls check no name against the listings, and BioMart rejects one it does not know (see Errors).

```python
datasets = list_datasets()                          # hsapiens_gene_ensembl, mmusculus_gene_ensembl, ...
attrs = list_all_attributes("hsapiens_gene_ensembl")
xrefs = [a["name"] for a in attrs if "uniprot" in a["name"]]
genes = get_data("hsapiens_gene_ensembl",
                 ["ensembl_gene_id", "external_gene_name", "gene_biotype",
                  "chromosome_name", "start_position", "end_position"],
                 {"chromosome_name": "17", "biotype": "protein_coding"})
ids = batch_translate("hsapiens_gene_ensembl", "hgnc_symbol", "ensembl_gene_id", ["TP53", "BRCA1"])
print(len(genes), ids["translations"], ids["not_found"], ids["multiple"])
```

## Calls

Not every call here returns a dictionary: a listing returns a list of them, `get_data` a pandas DataFrame or, when it writes a TSV file, a dictionary that describes the file, and `get_translation` a str.

`dataset` is a dataset's name, such as `hsapiens_gene_ensembl` (gene datasets are `<species>_gene_ensembl`). An empty value, a mart's name (one that begins `ENSEMBL_MART_`) or a name with anything but letters, digits and underscores raises `ValueError` before any request. BioMart infers the mart from the dataset, so the six calls that take a `dataset` ignore their keyword `mart`.

Each call costs 1 request, except `get_data` when it sends a long list in parts, at 1 request a part, and a translation whose table the run already holds (see `batch_translate`). When BioMart answers a listing with HTTP 405, any request with a maintenance page, or a query with a reply that lacks its completion stamp, the call asks twice more, after 2 s and after 4 s, before it fails.

### Listings

Each returns a list of dictionaries, sorted by `name` unless its row says otherwise.

| Call | Parameters | Returns |
|---|---|---|
| `list_marts()` | | [{`name`, `display_name`}]; `display_name` carries the Ensembl release number. The gene mart is `ENSEMBL_MART_ENSEMBL`, variation `ENSEMBL_MART_SNP`, regulation `ENSEMBL_MART_FUNCGEN` |
| `list_datasets(mart="ENSEMBL_MART_ENSEMBL")` | `mart` str: a mart's `name` | [{`name`, `display_name`}]; `display_name` gives the species and assembly, as in "Mouse genes (GRCm39)" |
| `list_common_attributes(dataset, *, mart=None)` | | a first look: which of 18 common gene attributes the dataset has, as `list_all_attributes` rows in this order, one for each name (its `feature_page` row where it stands on several pages, else its first row by `page`): `ensembl_gene_id`, `external_gene_name`, `hgnc_symbol`, `hgnc_id`, `gene_biotype`, `ensembl_transcript_id`, `ensembl_peptide_id`, `ensembl_exon_id`, `description`, `chromosome_name`, `start_position`, `end_position`, `strand`, `band`, `transcript_start`, `transcript_end`, `transcription_start_site`, `transcript_length`. Species-specific names such as `hgnc_symbol` are absent outside human, and a dataset with none of the 18 gives an empty list |
| `list_all_attributes(dataset, page=None, *, mart=None)` | `page` str: keeps the rows of one BioMart attribute page, by the rows' own `page` value, such as `feature_page` | [{`name`, `display_name`, `description`, `page`}] sorted by `name` then `page`; one name can stand on several pages. Cross-reference, GO and homologue columns are here. The list is long, so filter it by substring or `page` before printing |
| `list_filters(dataset, *, mart=None)` | | [{`name`, `display_name`, `type`, `description`}]; `type` is BioMart's own (`text`, `list`, `boolean`, `id_list`, ...) |

### `get_data(dataset, attributes, filters=None, out_path=None, inline_limit=10000, *, mart=None)`

Runs one query in 1 request. A filter's list that would make the query longer than 15,000 characters (about 900 Ensembl gene IDs) goes in parts, 1 request each, and the rows come back together, each once.

- `attributes` list of str: the attribute names, which are the columns, in order but for a sequence (`cdna`, `coding`, `peptide`, ...), which comes first (one str is taken as a list of one). An empty list raises `ValueError`.
- `filters` dict: filter name to value. A value is a str or a number, or a list, which BioMart reads as several accepted values. For an on-off filter, one whose `type` begins `boolean`, such as `transcript_is_canonical`, give True to keep the rows that have the feature or False to keep the rows that lack it. The call checks no filter's type: any filter given True, False or one of BioMart's own words `"only"`, `"included"` and `"excluded"` is sent as an on-off flag. None, a blank str, an empty list or a list with a blank entry raises `ValueError` before any request: leave that filter out.
- `out_path` str: a file to write the result to, whatever its size.
- `inline_limit` int: the most rows returned as a DataFrame; None sets no limit.

With no `out_path` and at most `inline_limit` rows it returns a pandas DataFrame of strings, one column for each attribute name. Otherwise it writes a TSV file, with a header row of attribute names, to `out_path` or by default to `./biomart/<dataset>.<hash>.tsv` (the hash is of the query, so the same query rewrites the same file), and returns {`path` (absolute), `num_rows`, `columns`, `size_bytes`}. Give the file to the user.

The call imports pandas only when it returns a DataFrame. Where pandas is not installed pass `out_path`, since the import would fail after the request had been made.

**A query without filters returns the whole dataset.** BioMart has no row limit and no paging, and the call refuses a reply only past 50 MiB. Filter on `chromosome_name`, `biotype` or a list of identifiers. Fetch rows for many identifiers with one call and a list-valued filter, not with a loop of single queries.

**Human genes, and some other species', come with copies on alternate haplotypes and patches**, each with its own Ensembl ID and a `chromosome_name` such as `HSCHR6_MHC_COX_CTG1` or `HG1012_PATCH`. For a count or a background set of human genes, filter `chromosome_name` to `[*range(1, 23), "X", "Y", "MT"]`, which leaves out unplaced scaffolds too.

A query goes by GET while its address is at most 6,000 bytes long, and by POST past that. With a few attributes, about 280 Ensembl gene IDs in a filter's list, or 500 symbols, still fit a GET; Errors says what to do if Ensembl refuses the POST.

Read the DataFrame's length or `num_rows` first: zero rows means nothing passed the filters, which is no error. The query asks for unique rows, so BioMart sends each distinct row once. Every cell is the string BioMart sent, blank ones included (only a one-attribute query drops its blank rows), so cast coordinates before arithmetic.

### `batch_translate(dataset, from_attr, to_attr, targets, *, mart=None)`

Translates identifiers from one attribute to another, such as `hgnc_symbol` to `ensembl_gene_id`. It downloads the dataset's whole two-column table for the pair (with `chromosome_name` as a third column when `to_attr` is the gene ID), unfiltered, and matches `targets` in Python, exactly and case-sensitively. Costs 1 request the first time a run asks for one dataset, `from_attr` and `to_attr`, and none while that table is among the four the run used most recently.

- `from_attr`, `to_attr` str: attribute names.
- `targets` list of str: the identifiers (one str is taken as a list of one, and a repeated one counts once).

Returns {`translations`: {target: value}, `not_found`: [the targets with no value], `found_count`, `not_found_count`, `multiple`: {target: [every value]} for each target with several}. **Read `multiple` before treating a translation as one-to-one:** a symbol can match several Ensembl gene IDs, and `translations` keeps only the first in sorted order. Gene IDs on alternate haplotypes and patches sort last, and for a human gene the rest of `multiple` is usually those.

A pair with many values per gene (GO terms, homologues, probes), or a mart like the variation mart, makes a table that can pass the 50 MiB cap: there run `get_data` with the two attributes and the identifiers as a filter.

### `get_translation(dataset, from_attr, to_attr, target, *, mart=None)`

Translates one identifier through `batch_translate`, at the same cost. Returns the value as a str, the first when there are several (in the order `multiple` lists them), and raises `LookupError` when there is none.

## Using the data

When reporting, name Ensembl BioMart, the dataset and the release that `list_marts()` shows.

## Errors

| You see | Do this |
|---|---|
| `ValueError: pass a dataset name such as ..., not '...'; ...`, `not a BioMart dataset name: ...`, `pass at least one attribute name`, or `filter(s) ... have empty values ...` | Raised before any request: fix the argument the message names. |
| `ValueError: 'Query ERROR: ...'`, `ValueError: 'Problem retrieving ...'`, or one naming `BioMart::Exception` | BioMart rejected a dataset, attribute or filter name, or their combination, and retrying cannot help: check the names against the listings, or split a long attribute list across two queries. |
| `RuntimeError: martservice ... failed after 3 attempts: ...` | A 405 on a listing, a maintenance page or a reply cut short, already asked for 3 times: do not loop. Tell the user BioMart is unavailable for now and offer to retry later. |
| `HttpError: ... -> HTTP 405: '...' for a GET request`, or `... for a POST request (POST was used because ...)` | Ensembl refuses that HTTP method for a query, so retrying cannot help. If the message says POST was used, split the filter's values over several calls so that each query goes by GET; otherwise tell the user BioMart is refusing queries. |
| `ClientError: ... the body is over 52428800 bytes ...` | The reply passed 50 MiB: a whole-dataset or very wide query, or a translation on a very large mart. Add filters or drop attributes, or translate through `get_data`. |
| `LookupError: BioMart returned no ... for ...='...' in ...` | From `get_translation`: the identifier matched no row, or its row has no `to_attr` value. Check its spelling and case, and that `from_attr` names its type; otherwise report it as unmapped. |
| `LookupError: BioMart listed no datasets for mart '...'`, or the same for `attributes` or `filters` of a dataset | The mart, dataset or page name matched nothing: take it from `list_marts()`, `list_datasets()` or the attribute rows' `page`. |
| `RuntimeError: malformed TSV line: ...`, `malformed attributes line: ...` or `malformed filters line: ...` | BioMart's reply is not in the form the call reads. Call once more; if it repeats, tell the user, with the message. |

# Human Protein Atlas

The Human Protein Atlas (HPA) records where each human gene is expressed, as RNA and as protein, across tissues, single cell types, blood, brain and cancers, where its protein sits in the cell, and how far the antibodies behind the protein data are validated. Its 2 calls fetch one gene's record by symbol or Ensembl gene ID, and return a table of the genes that match a search, with chosen columns.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** gene symbols, Ensembl gene IDs and search text, to the Human Protein Atlas's release 25 site, and the same to its main site when the first redirects a request there.

**Terms:** For release 25.1, HPA licenses the copyrightable parts of its database under CC BY 4.0, which requires attribution, and says that data under third parties' terms may also be included. A later release's terms may differ.

## Two sites

Every request goes to the Atlas's release 25 site. When that site answers with a redirect, as it did in September 2026, the calls follow it to the Atlas's main site and to no other. An answer that came by the redirect is the main site's, so it may be of a later release than 25, and a redirected request costs 2 requests in place of the 1 counted below. The calls need both sites reachable: a `NetworkRefused` error says which of the two was refused.

## Calls

### `get_protein_atlas_gene(gene, full=False)`

Fetches one human gene's record. Costs 1 request for an Ensembl gene ID and 2 for a symbol, which a search resolves first.

- `gene` str: an Ensembl gene ID, `ENSG` and 11 digits, in capitals and without a version, or a symbol, `"TP53"`. Anything else is taken as a symbol. A symbol must equal, in either case, the name of exactly one Atlas gene or, when it is no gene's name, a synonym of exactly one.
- `full` bool: True returns HPA's whole record, about 119 keys, in place of the summary.

```python
hpa = get_protein_atlas_gene("TP53")
print(hpa["identity"].get("Ensembl"), hpa["subcellular"].get("Subcellular location"),
      hpa["subcellular"].get("Reliability (IF)"),
      hpa["tissue_expression"].get("RNA tissue specificity"), hpa["pathology"]["prognostics"])
```

Returns the summary {`identity`, `tissue_expression`, `single_cell_expression`, `blood_expression`, `brain_expression`, `cancer_expression`, `subcellular`, `antibody`, `pathology`: {`prognostics`: {cancer: HPA's value for it}}}. Every section but `pathology` is a dictionary keyed by HPA's own field names, listed below as release 25.1 had them in June 2026. A field that HPA's record lacks is absent, so read with `.get()`; a field HPA gives as null is None. A `... specific nTPM`, `nCPM`, `pTPM` or `Intensity` field is {tissue, cell type or cancer: level}, the levels as numbers (`full=True` keeps HPA's own form, which may be text), and lists only those the gene is enriched or enhanced in: one that is absent is not given, which is not 0. `prognostics` holds each of the record's `Cancer prognostics - ...` fields under the cancer's name alone.

| Section | Fields |
|---|---|
| `identity` | `Gene`, `Gene synonym`, `Ensembl`, `Gene description`, `Uniprot`, `Chromosome`, `Position`, `Protein class`, `Biological process`, `Molecular function`, `Disease involvement`, `Evidence`, `HPA evidence`, `UniProt evidence`, `NeXtProt evidence` |
| `tissue_expression` | `RNA tissue specificity`, `RNA tissue distribution`, `RNA tissue specificity score`, `RNA tissue specific nTPM`, `RNA tissue cell type enrichment`, `Tissue expression cluster`, `Protein tissue specificity`, `Protein tissue distribution`, `Protein tissue specificity score`, `Protein tissue specific Intensity` |
| `single_cell_expression` | `RNA single cell type specificity`, `RNA single cell type distribution`, `RNA single cell type specificity score`, `RNA single cell type specific nCPM`, `Single cell expression cluster` |
| `blood_expression` | `RNA blood cell specificity`, `RNA blood cell distribution`, `RNA blood cell specificity score`, `RNA blood cell specific nTPM`, `RNA blood lineage specificity`, `RNA blood lineage distribution`, `RNA blood lineage specific nTPM`, `Blood expression cluster`, `Blood concentration - Conc. blood IM [pg/L]`, `Blood concentration - Conc. blood MS [pg/L]` |
| `brain_expression` | `RNA brain regional specificity`, `RNA brain regional distribution`, `RNA brain regional specificity score`, `RNA brain regional specific nTPM`, `Brain expression cluster` |
| `cancer_expression` | `RNA cancer specificity`, `RNA cancer distribution`, `RNA cancer specificity score`, `RNA cancer specific pTPM` |
| `subcellular` | `Subcellular location`, `Subcellular main location`, `Subcellular additional location`, `Reliability (IF)`, `Secretome location`, `Secretome function`, `CCD Protein`, `CCD Transcript` |
| `antibody` | `Antibody`, `Antibody RRID`, `Reliability (IH)`, `Reliability (Mouse Brain)`, `Reliability (IF)` |

### `search_protein_atlas(query, columns=DEFAULT_SEARCH_COLUMNS)`

Returns a table of the genes that match a search. Costs 1 request.

- `query` str: free text, a symbol or a word of a gene's description, `"CD8A"`. It can match more genes than the one a symbol names: pick rows by their `Gene`.
- `columns` str: HPA's column codes joined by commas, `"g,eg,chr,scml"`. The default, `DEFAULT_SEARCH_COLUMNS`, is `"g,gs,eg,gd,up,chr,chrp,scl"`; the name itself is not bound, so leave `columns` out to get it.

The thirteen codes the skill declares, and the column each adds: `g` Gene, `gs` Gene synonym, `eg` Ensembl, `gd` Gene description, `up` Uniprot, `chr` Chromosome, `chrp` Position, `scl` Subcellular location, `scml` Subcellular main location, `ab` Antibody, `pc` Protein class, `pe` Evidence, `di` Disease involvement.

Returns {`query`, `columns`, `n_rows`, `rows`}, with `rows` as HPA sent them, each row keyed by the column names of the codes passed (`Gene`, `Ensembl`, ...).

## Using the data

Read `n_rows` before the rows of a search, and write a `full=True` record to a file for the user. Report a subcellular location with its `Reliability (IF)` and mark an `Uncertain` one: `get_protein_atlas_gene` gives it, a search row does not.

When reporting, name the Human Protein Atlas as the source, with the gene's Ensembl ID, any antibody IDs and the date read. Give the release as 25 or later: a call does not say whether its answer came by the redirect.

## Errors

| You see | Do this |
|---|---|
| `ValueError: gene must be non-empty when provided`, `query must be non-empty`, or `columns must be non-empty when provided` | Raised before any request: fix the argument the message names. |
| `LookupError: no HPA gene with symbol or synonym '...'`, or `404 Not Found: ...` | The Atlas has no gene of that symbol or Ensembl ID: check its kind (symbol, `ENSG`) and spelling with the user. |
| `LookupError: symbol '...' matches multiple genes: [...]` | Several Atlas genes share the symbol: pass the Ensembl ID of the one meant, from the (symbol, ID) pairs the message lists. |
| `RuntimeError: expected a JSON array from ...` (or `a JSON object`), or `ClientError: empty body from GET ...` (or `non-JSON body`) | The Atlas answered in a form the call does not read: tell the user, with the message. |
| `HttpError: ... -> HTTP 400: ...`, or another 4xx but 429 | The Atlas rejected an argument and retrying cannot help: fix the value the message names. |

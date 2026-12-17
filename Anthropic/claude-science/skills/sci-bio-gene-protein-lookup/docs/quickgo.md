# QuickGO

QuickGO is EMBL-EBI's browser of Gene Ontology (GO) annotations: the GO terms assigned to a gene product, each with a qualifier, an evidence code and a reference. Its one call lists a protein's GO annotations by UniProt accession, all of them or those of one aspect, evidence class or taxon, and names each term. MyGene.info gives the UniProt accession for a gene symbol, the Ontology Lookup Service (OLS) describes a GO term with its parents and descendants, and Ensembl BioMart builds GO tables over many genes; each has its own page.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** UniProt accessions, evidence codes, taxon IDs and the GO IDs of the annotations found, to QuickGO.

**Terms:** GO annotations are licensed CC BY 4.0, which requires attribution.

## Calls

### `get_go_annotations(uniprot_accession, aspect=None, evidence=None, taxon_id=None, include_term_names=True, max_records=500)`

Fetches every annotation that matches, counts them, and returns up to `max_records` of them as records. Costs 2 requests, one for QuickGO's count and one download of up to 50,000 rows, plus 1 for each 50 distinct GO terms among the returned records when `include_term_names` is True: 12 at most under the defaults. A set of more than 50,000 annotations is read 200 a request in place of the download.

- `uniprot_accession` str: `"P04637"`, not a gene symbol. A `UniProtKB:` prefix is dropped.
- `aspect` str: `"biological_process"`, `"molecular_function"` or `"cellular_component"`; None keeps all three.
- `evidence` str: `"experimental_manual"` (manually assigned experimental evidence, ECO:0000269 and its descendants), `"automatic_iea"` (electronic annotation, ECO:0000501 and its descendants), or an ECO code such as `"ECO:0000314"`, which takes in its descendants too. A three-letter GO code (IDA, IEA) is refused, because QuickGO ignores its own filter on those codes and would return the unfiltered set.
- `taxon_id` int or str: keeps the annotations of exactly this NCBI taxon.
- `include_term_names` bool: True adds `go_name` and `go_is_obsolete` to each returned record.
- `max_records` int: the most `records` returned, while the counts still cover every annotation. None is refused, with a `TypeError` after the fetch: for every record pass a large number.

```python
go = get_go_annotations("P04637", aspect="biological_process", evidence="experimental_manual")
print(go["total_annotations"], go["complete"], go["truncated"], go["distinct_go_ids"][:5],
      [(r["go_id"], r["go_name"], r["qualifier"], r["go_evidence"], r["reference"]) for r in go["records"][:5]])
```

Returns {`gene_product` (the accession), `aspect`, `evidence`, `taxon_id` (the three as passed), `total_annotations` (QuickGO's own count), `complete` (whether that many arrived), `n_records`, `truncated` (whether `max_records` cut the list), `distinct_go_ids` (sorted, over every annotation fetched and not only the returned records, those whose `qualifier` begins with `NOT` left out), `negated_go_ids` (the terms of those), `records`}. A term with annotations of both kinds is in both lists.

A record is {`gene_product_db`, `gene_product_id`, `symbol`, `qualifier` (how the protein relates to the term), `go_id`, `go_aspect` (spelled as `aspect` is), `eco_id`, `go_evidence` (the three-letter GO code), `reference`, `with_from`, `taxon_id`, `assigned_by`, `annotation_extension`, `date`, `go_name`, `go_is_obsolete`}. `with_from` and `annotation_extension` are text. `go_name` and `go_is_obsolete` are None for a term that QuickGO's term lookup did not return.

Before `max_records` cuts them, the records are sorted as text on the first fourteen of those fields, in that order, so a cut list holds the first rows of that order and is not a sample. When QuickGO counts no annotation, the call returns `total_annotations` 0 and empty `records`. That can also mean a retired, merged or mistyped accession: before saying that a protein has none, check that `get_uniprot_entries` (UniProt's page) does not list it under `missing`.

## Using the data

Read `total_annotations`, `complete` and `truncated` before the records, and say so when `complete` is False: the annotations that arrived are not as many as QuickGO counts. To count or group terms, use `distinct_go_ids` or raise `max_records`, since `records` may be cut. A `qualifier` that begins with `NOT` negates the annotation, so the protein is not associated with that term: report those apart, from `negated_go_ids`.

When reporting, name GO and QuickGO as the source, with the accession used.

## Errors

| You see | Do this |
|---|---|
| `ValueError: uniprot_accession must be non-empty`, `aspect must be one of (...) or None, got '...'`, or `evidence must be a preset [...], an ECO code ('ECO:...'), or None; got '...'` | Raised before any request: fix the argument the message names. In place of a GO code such as IDA, pass a preset or the ECO code. |
| `RuntimeError: unexpected downloadSearch TSV header: [...]`, or `malformed TSV row (N fields): ...` | QuickGO's download no longer has the form the call reads, which no argument causes: tell the user, with the message. |
| `HttpError: ... -> HTTP 400: '...'`, or another 4xx but 429 | QuickGO rejected an argument and retrying cannot help: fix the value the message names. |

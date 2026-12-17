# Antibody Registry

The Antibody Registry holds curated records of antibody reagents, each under an RRID, the identifier that papers cite an antibody by, written `AB_` and a number. Its 4 calls search the registry's text by target, name, clone ID or catalog number, fetch every record behind one RRID, find the rows that match a vendor's catalog number, and report the registry's size and last update.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** antibody search text, catalog numbers and antibody IDs or RRIDs, to the Antibody Registry.

**Terms:** the Antibody Registry's data are licensed CC BY 3.0, which requires attribution.

## Calls

The calls read the registry anonymously, and an anonymous search reaches only the first 500 rows of its result: narrow any query whose `total_elements` is over 500. Search is token-based, so `"TP53"` and `"p53"` are different queries.

A row or record is the registry's own object, its keys sorted, without six curation fields that change between calls (`curateTime`, `lastEditTime`, `ix`, `showLink`, `feedback`, `numOfCitation`). The keys are the registry's, `abId` (the RRID's number), `abName`, `abTarget`, `catalogNum`, `catAlt` (other catalog numbers), `vendorName`, `cloneId`, `sourceOrganism` and `targetSpecies` among them.

```python
hits = search_antibodies("TMEM119")
ab = get_antibody(hits["items"][0]["abId"])                # or "RRID:AB_2315049"
print(hits["total_elements"], hits["unique_ab_ids"], ab["rrid"], ab["record_count"])
```

### `search_antibodies(query, page=None, page_size=100, max_records=500)`

Searches antibody names, targets, clone IDs and catalog text for `query`, a str such as `"TMEM119"`. Costs 1 request for each `page_size` rows it fetches, 5 at most by default.

- `page` int: None walks the pages from 1 until `max_records` rows are retrieved, the result ends, or the next page would pass row 500. A number fetches that one page, counted from 1, in 1 request; `page` times `page_size` over 500 raises `ValueError` first.
- `page_size` int: the rows in one request. With one over 500 a walk sends nothing and returns no rows, with `total_elements` None and `complete` True: keep it at 500 or below.
- `max_records` int: where a walk stops. The last page fetched is kept whole, so `retrieved` can pass it by less than a page.

A walk returns {`query`, `total_elements`, `retrieved`, `unique_ab_ids`, `complete`, `truncated_at_max_records`, `anonymous_limit_hit`, `items`: [rows]}. `total_elements` counts the registry's index rows, which repeat for some antibodies, and `unique_ab_ids` counts the distinct `abId` values among the rows retrieved. `complete` is False when `total_elements` is larger than `retrieved`, and one flag then says why: `anonymous_limit_hit` when the next page would pass row 500, so narrow the query; otherwise `truncated_at_max_records`, which a higher `max_records` normally lifts.

One page returns {`query`, `page`, `total_elements`, `retrieved`, `complete`, `items`}, with `complete` True only when that page holds the whole result.

### `get_antibody(antibody_id)`

Fetches every curated record behind one RRID. Costs 1 request.

- `antibody_id` int or str: `3643095`, `"3643095"`, `"AB_3643095"` or `"RRID:AB_3643095"`, in upper or lower case. Any other str raises `ValueError` before any request.

Returns {`ab_id` (int), `rrid` (`AB_` and the number), `record_count`, `records`}. Several records behind one RRID are normal, one for each vendor's listing for example. A `record_count` of 0 means the registry holds nothing under that ID; the call raises nothing for it.

### `find_antibodies_by_catalog(catalog_number, vendor=None, page_size=100)`

Finds the antibody, and so the RRID, behind a vendor's catalog number. It searches the registry's text for the number, walks the result to row 500, and keeps the rows whose `catalogNum`, or one of the numbers in `catAlt` (split at commas and semicolons), equals `catalog_number` exactly, case ignored. Costs 1 request for each `page_size` rows of that search, 5 at most by default.

- `catalog_number` str: `"ab32572"`.
- `vendor` str: keeps only the rows whose `vendorName` equals it, case ignored: the registry's own spelling, `"Cell Signaling Technology"` and not `"CST"`.
- `page_size` int: as in `search_antibodies`. Keep the default, which reaches row 500.

Returns {`catalog_num`, `vendor`, `match_count`, `search_total_elements`, `matches`: [rows], `other_vendors`: [the other vendor names that have this number]}. With `match_count` 0 and a name in `other_vendors`, the number is registered: if that name is the vendor meant, call again with it. No flag says that the walk was cut short: when `search_total_elements` is over 500, a match may lie among the rows not read, so say so.

### `get_antibody_registry_stats()`

Returns the registry's own datainfo object as it arrives: its total antibody count and last-update date, under the registry's key names. Costs 1 request.

## Using the data

When reporting, cite each antibody by its RRID, `AB_` and the number in `abId`, and name the Antibody Registry as the source.

## Errors

| You see | Do this |
|---|---|
| `ValueError: ... must be non-empty when provided` (a blank str), `... must be a positive integer` (`page`, `page_size` or `max_records` of 0, a negative, a bool or a float), or `not a valid antibody id / RRID: ...` | Raised before any request: fix the argument the message names. |
| `ValueError: page*size=... exceeds the anonymous row limit (500); ...` | Raised before any request: that page lies past row 500. Ask for an earlier page or narrow the query. |
| `RuntimeError: GET ... -> HTTP 401: ... (anonymous access reaches only the first 500 rows of a search)` | Any HTTP 401 raises this, whatever its cause. Narrow the query; if it repeats, tell the user, with the message. |
| `RuntimeError: non-JSON response from ... (an HTML or empty page, ...)` | The registry is down or is blocking the request. Do not retry in a loop: tell the user it is unavailable for now. |
| `HttpError: ... -> HTTP 429: ...` | The registry is throttling, and the client tries a 5xx again but not a 429: wait a minute and call once more. |
| `HttpError: ... -> HTTP 400: ...`, or another 4xx but 429 | The registry refused the request as sent, so a retry cannot help: recheck the arguments. |

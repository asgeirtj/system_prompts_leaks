# InterPro

InterPro groups proteins into families and marks their domains, repeats and sites; each InterPro entry (`IPR...`) integrates the signatures of member databases such as Pfam, and Pfam gathers related families (`PF...`) into clans (`CL...`). Its 7 calls give a protein's domain architecture by UniProt accession, describe an InterPro entry or a Pfam family, find entries by keyword or GO term, find Pfam clans and list a clan's families, and list or count a Pfam family's member proteins and proteomes. MyGene.info, on its own page, gives the UniProt accession for a gene symbol.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** accessions (UniProt, InterPro, Pfam, clan), keywords, GO IDs and taxon IDs, to InterPro.

**Terms:** InterPro's and Pfam's own data are CC0. Entries from other member databases (PROSITE, SMART, PANTHER, CDD) keep their own terms, and PROSITE asks commercial users for a licence.

## Calls

The calls take accessions, not gene symbols: UniProt for a protein, `IPR...` or `PF...` for an entry, `CL...` for a clan. A version after an entry's or clan's accession (`PF00069.29`) is dropped.

```python
p = get_domain_architecture(["P00533"], source_db="pfam")["summaries"]["P00533"]    # its Pfam domains
for e in p["entries"]:
    print(e["accession"], e["type"], e["name"],
          [(f["start"], f["end"]) for loc in e["locations"] for f in loc["fragments"]])
fam = get_interpro_entry("PF07714")                 # a Pfam family: set_info is its clan
clan = get_pfam_clan("CL0016")                      # the kinase clan's families
human = get_pfam_family_proteins("PF00069", reviewed_only=True, tax_id=9606, count_only=True)
print(fam["set_info"], clan["member_count"], human["count"])
```

`get_domain_architecture` and the four calls that return `results` read their rows 200 a request to the last page (a count alone is 1 request), and raise unless the rows add up to InterPro's own count. So a list is whole, nothing caps it, and its length sets the time: where a call can count, count first. A blank accession or search parameter is refused with `ValueError` before any request (`search_pfam_clans`'s `query` aside), an accession InterPro does not know raises `LookupError`, and a search or a list that matches nothing returns `count` 0.

Two shapes recur. `member_db_signatures` is [{`database`, `accession`, `name`}], the member-database signatures an entry integrates in any protein, sorted by `database` then `accession`: they are not one protein's matches, for which pass `source_db` to `get_domain_architecture`. `go_terms` holds InterPro's own records of an entry's GO terms, each with an `identifier`, sorted by it.

### `get_domain_architecture(accessions, source_db="interpro")`

Gives the InterPro entries, or one member database's own entries, matched to each protein, with their positions on it. Costs 1 request for each accession, and 1 more for each further 200 entries on a protein.

- `accessions` list of str: UniProt accessions, `["P04637"]` (one str is taken as a list of one).
- `source_db` str: `"interpro"`, or a member database for its own matches: `"pfam"` (which Pfam domains a protein has), `"smart"`, `"prosite"` (its patterns), `"profile"` (PROSITE's profiles), `"panther"` or `"cdd"`. The default leaves out the matches that no InterPro entry integrates, so its `entry_count` 0 does not mean no domains.

Returns {`summaries`: {accession: {`protein` (the accession in capitals), `protein_length`, `entry_count`, `entries`: [{`accession` (`IPR...`, or `PF...` for Pfam), `name`, `type`, `member_db_signatures`, `locations`: [{`fragments`: [{`start`, `end`}]}]}]}}}, keyed by each accession as it was passed.

`entries` are ordered by type (`family`, `domain`, `repeat`, `homologous_superfamily`, `conserved_site`, `active_site`, `binding_site`, `ptm`, then any other) and then by accession, not by position: for sequence order, sort on a location's first `start`. A location carries `representative`, `model` or `score`, and a fragment `dc_status`, only when the value is not the default (False, None, None, `CONTINUOUS`). A protein that InterPro knows but has no entries for gets `entry_count` 0 and `protein_length` None.

**One unknown accession fails the whole call**: it raises `LookupError` and returns nothing for the others. Take accessions from MyGene.info, or call once for each accession inside `try`.

### `get_interpro_entry(accession)`

Describes one InterPro entry or one Pfam family. Costs 1 request.

- `accession` str: an `IPR...` or `PF...` accession, in either case. Any other prefix is refused with `ValueError` before any request, so this call describes no other member database's signature.

Returns {`accession`, `name`: {`name`, `short`}, `type`, `source_database`, `integrated` (for a Pfam family, the InterPro entry that integrates it), `hierarchy` (InterPro's entry tree), `set_info` (a Pfam family's clan)}, the last three as InterPro sends them, and, where the entry has them, `member_db_signatures`, `go_terms` and `n_literature_refs`.

### `search_interpro_entries(query=None, entry_type=None, source_db="interpro", go_term=None)`

Finds entries by keyword or by GO term. Costs 1 request for each 200 matches, at least 1.

- `query` str: a keyword, `"SH2"`; `go_term` str: a GO ID, `"GO:0004672"`. One of the two is required. `go_term` finds the entries that carry that term itself: don't take its answer to cover the terms under it, which OLS lists and a search of each finds.
- `entry_type` str: keeps one of the eight types listed under `get_domain_architecture`.
- `source_db` str: `"interpro"`, or a member database to search its own entries instead: `"pfam"` (Pfam families), `"smart"`, `"prosite"`, `"panther"`, `"cdd"` and others. Keep `"interpro"` with `go_term`: Pfam's entries carry no GO terms, so 0 there means nothing. The `PF...` accessions are in `member_db_signatures` of the InterPro entries found.

Returns {`count`, `results`: [{`accession`, `name`, `type`, `source_database`, `integrated`, and where the entry has them `member_db_signatures` and `go_terms`}] sorted by `accession`}.

Every match is fetched, so a common word across all of InterPro returns thousands of rows: narrow it with `source_db="pfam"` or an `entry_type`.

### `search_pfam_clans(query=None)`

Finds Pfam clans by keyword. Costs 1 request for each 200 clans, at least 1.

- `query` str: a keyword, `"kinase"`; None or a blank lists every clan, about 655.

Returns {`count`, `results`: [{`accession` (`CL...`), `name`, `source_database`}] sorted by `accession`}.

### `get_pfam_clan(clan_accession)`

Lists a clan's member families. Costs 1 request.

- `clan_accession` str: `"CL0016"`, the kinase clan.

Returns {`accession`, `name`, `source_database`, `member_count`, `members`: [{`accession` (`PF...`), `name`, `short_name`, `type`}] sorted by `accession`}.

### `get_pfam_family_proteins(pfam_accession, reviewed_only=False, tax_id=None, count_only=False)`

Lists or counts a Pfam family's member proteins. Costs 1 request with `count_only=True`, else 1 for each 200 members, at least 1.

- `pfam_accession` str: `"PF00069"`.
- `reviewed_only` bool: True keeps Swiss-Prot (reviewed) proteins. False counts TrEMBL's unreviewed entries too, often several a gene: don't report that as a number of proteins or genes. True misses most proteins of organisms that Swiss-Prot covers thinly. Say which was counted.
- `tax_id` int or str: keeps one NCBI taxon, `9606` for human. Assume that the taxa under it are not counted: yeast's reviewed entries are at `559292` and E. coli K-12's at `83333`; for a group such as mammals (`40674`) don't report its 0.
- `count_only` bool: True returns the count alone, with `results` None.

Returns {`count`, `results`: [{`accession`, `name`, `source_database`, `length`, `tax_id`, `organism`}] sorted by `accession`}.

**Fetching every member of a large family takes an hour or more.** PF00069 has over 1.5 million members, which is more than 7,500 requests. Count with `count_only=True` first; then list within a `tax_id` or with `reviewed_only=True`, or report the count alone.

### `get_pfam_family_proteomes(pfam_accession, count_only=True)`

Counts the UniProt proteomes that hold members of a Pfam family, or lists them for a small family. Costs 1 request with `count_only=True`, else 1 for each 200 proteomes, at least 1.

- `count_only` bool: True, the default here, returns the count alone, with `results` None.

Returns {`count`, `results`: [{`accession`, `name`, `is_reference`, `taxonomy`}] sorted by `accession`}.

**The list can fail part-way.** On release 108.0 (seen in June 2026) the last, partial page of a long list answers HTTP 204 in place of its rows, and the call then raises `RuntimeError` rather than return part of the list. Leave `count_only=True` unless the count is small.

## Using the data

When reporting, name InterPro or Pfam as the source, with the accessions of the entries used.

## Errors

| You see | Do this |
|---|---|
| `ValueError: ... must be non-empty when provided`, `provide 'query' or 'go_term'`, `unrecognized entry accession (want IPR... or PF...): ...`, or `invalid value '...' for {accession}: ...` (or `{source_db}`, `{db}`, `{clan}`) | Refused without a request: fix the argument the message names. An accession or a `source_db` cannot hold `/ \ % ? # ;`. |
| `LookupError: 404 Not Found: ...`, or `empty response for entry ...` (or `clan`) | InterPro has nothing at that address: check the accession's kind (UniProt, `IPR`, `PF`, `CL`) and spelling with the user, or a search's `source_db`. |
| `RuntimeError: upstream returned HTTP 204 mid-pagination (page N) ...` | InterPro's paging broke part-way and no partial list is returned: for proteomes, count with `count_only=True` instead. |
| `RuntimeError: ... pagination incomplete: accumulated N results but API count is M`, or `pagination walk is still going at page N ...` | The rows InterPro sent do not add up to its count: call once more, and if it repeats, tell the user the list could not be fetched whole. |
| `NotDeclared: Not sent: ...`, with no redirect named | InterPro named a next page at an address this skill does not declare, so the call stopped: tell the user that, with the message. Do not fetch the page yourself. |
| `HttpError: ... -> HTTP 400: ...`, or another 4xx but 404, 408 and 429 | InterPro rejected an argument and retrying cannot help: fix the value the message names. |

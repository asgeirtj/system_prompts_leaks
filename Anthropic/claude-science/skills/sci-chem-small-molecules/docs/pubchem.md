# PubChem

PubChem is NCBI's open collection of chemical compounds, each under a compound ID (CID), with computed properties, bioassay results and safety data. Its 5 calls resolve a name, CAS number, SMILES or InChIKey to CIDs with their properties, fetch the properties and synonyms of up to 50 CIDs, find the compounds similar in 2D structure to a SMILES, list the bioassays that tested one compound, and give a compound's GHS hazard classification. ChEBI gives a compound's curated roles and classes, BindingDB its measured binding affinities and those of its analogs, and ZINC22 whether it can be bought and from whom.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** chemical names, CAS numbers, SMILES, InChIKeys and CIDs, to PubChem.

## Calls

Finding nothing is no error. Where PubChem has no record, a call returns its usual keys with `cids`, `records` or `rows` empty, with `found` False, or with the CIDs under `not_found`. An argument outside its range, or a blank `query` or `smiles`, raises `ValueError` before any request. A `cid` is an int, and a str of digits is taken too.

```python
found = pubchem_search_compounds("caffeine")
cid, props = found["cids"][0], found["properties"][0]    # XLogP, TPSA, ...
safety = pubchem_get_safety(cid)                  # ["ghs"]["hazard_statements"]
assays = pubchem_get_bioassay_summary(cid, active_only=True, max_rows=50)
print(cid, props["MolecularFormula"], safety["found"], assays["n_assays_total"])
```

A **property record** is {`CID`, `MolecularFormula`, `MolecularWeight`, `SMILES` (isomeric), `ConnectivitySMILES` (stereochemistry removed), `InChI`, `InChIKey`, `IUPACName`, `XLogP`, `ExactMass`, `TPSA`, `Charge`, `HBondDonorCount`, `HBondAcceptorCount`, `RotatableBondCount`, `HeavyAtomCount`}, under PubChem's own names and as PubChem sends it, except that `MolecularWeight` and `ExactMass` are floats. A property PubChem has not computed for a compound is absent from its record, so read one with `.get`.

### `pubchem_search_compounds(query, namespace="name", max_cids=25, with_properties=True)`

Resolves a chemical identifier to CIDs. Costs 2 requests, or 1 when `with_properties` is False or nothing matches.

- `query` str: the identifier; a CID is given as a str too, `"2244"`.
- `namespace` str: what `query` is: `"name"` (PubChem's synonym index: chemical names, brand names and CAS numbers), `"smiles"`, `"inchikey"` or `"cid"`.
- `max_cids` int: the most `cids` returned, from 1 to 100.
- `with_properties` bool: True fetches the property records of the returned `cids`.

Returns {`query`, `namespace`, `n_cids_total`, `truncated`, `cids`, `properties`: [property record]}. `n_cids_total` counts every match, and `truncated` says that `max_cids` cut `cids`. `properties` comes as PubChem orders it, each record under its own `CID`.

### `pubchem_get_compounds(cids, include_synonyms=False, max_synonyms=30)`

Gives the property records of CIDs already in hand, with their synonyms on request. Costs 1 request, or 2 with `include_synonyms`.

- `cids` list of int: 1 to 50 CIDs (one int or str is taken as a list of one). More than 50 raise `ValueError`: split the list across calls.
- `include_synonyms` bool: True adds to each record `synonyms` (at most `max_synonyms`), `n_synonyms_total` and `synonyms_truncated`.

Returns {`n_requested` (repeats counted), `duplicates` (the CIDs given more than once), `records`: [property record] in the order given, one for each distinct CID that PubChem answered for, `not_found` (the CIDs no record came back for)}.

### `pubchem_similarity_search(smiles, threshold=90, max_records=50, with_properties=False)`

Finds the compounds whose 2D Tanimoto similarity to a SMILES is at or above a threshold. Costs 1 request, or 2 with `with_properties` when anything matches.

- `smiles` str: the query structure.
- `threshold` int: the Tanimoto cutoff **as a percentage**, from 1 to 100: 90 asks for 0.9. A fraction below 1 raises `ValueError`, but 1.0 meant as an exact match is sent as one percent.
- `max_records` int: the most hits PubChem returns, from 1 to 200.
- `with_properties` bool: True adds property records for the first 10 hits.

Returns {`smiles`, `threshold`, `n_cids`, `may_be_truncated`, `cids` in PubChem's order, `properties`}. PubChem gives no total, so `may_be_truncated` says only that `max_records` was filled.

### `pubchem_get_bioassay_summary(cid, active_only=False, max_rows=100)`

Lists the bioassays that tested one compound, with their targets and outcomes. Costs 1 request.

- `active_only` bool: True keeps the rows whose `Activity Outcome` is `Active`, and `n_rows_total` and `n_assays_total` then count only those.
- `max_rows` int: the most `rows` returned, from 1 to 1000.

Returns {`cid`, `active_only`, `n_rows_total`, `n_assays_total`, `truncated`, `rows`}. One assay can have several rows, so `n_assays_total` counts the distinct `AID`s. Each row is keyed by the column names of PubChem's assay-summary table, such as `AID`, `Target Accession`, `Activity Outcome`, `Activity Name` and `Activity Value [uM]`: read a row's keys for the rest. No column holds a sign such as `>`, so an `Activity Value [uM]` may be only a bound, above all where `Activity Outcome` is not `Active`: do not report it as an exact measurement without checking BindingDB or ChEMBL, which keep the sign.

**A well-studied compound's summary runs to tens of thousands of rows**, all of them downloaded before `active_only` or `max_rows` applies.

### `pubchem_get_safety(cid)`

Gives a compound's GHS hazard classification, gathered over every source PubChem holds for it. Costs 1 request.

Returns {`cid`, `found`, `ghs`}. Without a GHS section `found` is False and `ghs` None. Otherwise `ghs` is {`cid`, `record_title`, `signals` (such as "Danger"), `pictograms` (such as "Flammable"), `hazard_statements` (some with their share of the company reports that give any hazard code, as "H302 (95.6%): Harmful if swallowed ..."; `notes` says how many reports, if any, find that the compound meets no GHS criteria, so read it too), `precautionary_statement_codes`, `notes`, `n_source_references`}, each list without repeats.

## Long lists

Chats can share the same PubChem limits, so one long list can get other people's look-ups refused. Send as few requests as the task allows:

- **CIDs:** give `pubchem_get_compounds` 50 at a time, not one by one.
- **Names, CAS numbers, SMILES or InChIKeys:** pass `with_properties=False` to `pubchem_search_compounds`. Then, if the task needs properties, fetch them for the CIDs found, 50 at a time. This takes about half as many requests.
- **Look up each identifier once.** Drop repeats first, and save results as you go, so that a second run needn't start over.
- **For identifiers that aren't CIDs, start with 20.** If nearly all find nothing, stop and check them before you send the rest.
- **For more than about 1,000 identifiers that aren't CIDs,** offer the user PubChem's [Identifier Exchange Service](https://pubchem.ncbi.nlm.nih.gov/idexchange/) before you start: they can upload the whole list there and bring back the CIDs. If they'd rather not, look the list up here.

## Using the data

When reporting, name PubChem as the source, with the CIDs and the assay AIDs used. NCBI asks that its [disclaimer and copyright notice](https://www.ncbi.nlm.nih.gov/home/about/policies/) be evident to users, so give that link once in a chat, under the first results.

## Errors

| You see | Do this |
|---|---|
| `cids` is [] for a name PubChem should know | No synonym matched: try another spelling or name, or the structure under `namespace="smiles"`. |
| `HttpError: ... -> HTTP 404: ...` | The answer was not PubChem's own "no record", so the compound may well exist: call once more, and if it repeats, tell the user PubChem could not be read. Do not report the compound as absent. |
| `HttpError: ... -> HTTP 503: ...` | PubChem is busy, or has had too many requests. The request wasn't tried again, and this skill's PubChem calls are now held back for a minute, or longer if PubChem asked. In a loop, stop here: the rows left are unchecked, not empty. Wait 60 seconds (use `time.sleep`), then call once more. If that gets a 503 too, tell the user PubChem is busy for now and go on with what doesn't need it. |
| `HttpError: ... -> HTTP 400: '{"Fault": ...}'`, or another 4xx but 404 and 429 | PubChem rejected a value, such as a SMILES it cannot parse, and its Fault says why (`Message`, `Details`): fix it; a retry fails the same way. |
| `ValueError: threshold is a percentage in [1, 100], not a fraction: 0.9` | A fraction was passed: give `threshold=90` for a Tanimoto cutoff of 0.9. |
| `ValueError: ... must be in [...]`, `ValueError: ... must be non-empty`, `ValueError: namespace must be one of (...)` or `ValueError: at most 50 CIDs per call` | Raised before any request: fix the argument the message names. |
| `ValueError: invalid literal for int() with base 10: '...'` | A CID argument was not a number. Raised before any request: resolve the name with `pubchem_search_compounds` first. |
| `pubchem_limits: count ..., time ..., service ....` among a run's messages | Not an error. It is the worst that PubChem's answers have said, since the kernel was loaded, about how close requests from here are to its limits and how busy it is: green to black, or none where no answer said. After an answer past green, the next request may wait longer by itself. Do nothing about it, and mention it only if the user asks why a run is slow. |

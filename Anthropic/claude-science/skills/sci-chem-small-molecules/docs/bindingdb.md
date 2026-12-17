# BindingDB

BindingDB holds measured binding affinities (Ki, Kd, IC50 and EC50) of small molecules for protein targets. Its 2 calls list the ligands measured against one target, by UniProt accession and an affinity cutoff, and the targets that a compound and its close analogs bind, by SMILES and Tanimoto similarity. PubChem turns a compound's name into its SMILES, and MyGene.info, in the `sci-bio-gene-protein-lookup` skill if it is installed, turns a gene symbol into the UniProt accession.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Sends out:** UniProt accessions and, for a search by compound, the query SMILES, to BindingDB.

**Terms:** BindingDB's curated data are licensed CC BY 3.0 and its ChEMBL-derived rows CC BY-SA 3.0, which both require attribution. BindingDB names no licence for its rows from PubChem.

## Calls

Each call downloads every matching measurement in one request and only then cuts `rows` to `max_rows`, so `n_rows_total` is the true count and `truncated` says that the cap cut the list. Finding nothing is no error: `n_rows_total` comes back 0. An argument outside its range, or a blank `smiles`, raises `ValueError` before any request.

- `max_rows` int, in both calls: the most `rows` returned, from 1 to 1000.

`rows` holds one dictionary for each measurement, so a compound measured several times has several rows. In both calls' rows `monomer_id` is BindingDB's ID for the ligand, a string, `affinity_type` is Ki, Kd, IC50 or EC50, and `affinity` is a string in nM that may carry a bound, `">10000"` or `"<0.5"`: keep the bound when converting it to a number. A value with `>` is a result above the tested range, not a measured affinity: leave it out of a count of binders and of a ranking.

```python
ligands = bindingdb_ligands_by_target("P00533", affinity_cutoff_nm=100)
print(ligands["n_rows_by_type"], ligands["truncated"], ligands["rows"][:3])
```

### `bindingdb_ligands_by_target(uniprot, affinity_cutoff_nm=10000, max_rows=100, affinity_type=None)`

Lists the ligands measured against one protein target at or below an affinity cutoff. Costs 1 request.

- `uniprot` str: the target's UniProt accession, `"P00533"` for EGFR, with no isoform suffix. Lower case is taken and comes back in capitals.
- `affinity_cutoff_nm` int: the cutoff sent to BindingDB, which keeps the measurements at or below that many nM, from 1 to 10,000,000. The default is 10 µM.
- `affinity_type` str: `"Ki"`, `"Kd"`, `"IC50"` or `"EC50"` keeps that type alone, before `max_rows` cuts, and `n_rows_total` then counts only those; None keeps all four.

Returns {`uniprot`, `affinity_cutoff_nm`, `affinity_type`, `n_rows_by_type` (how many rows within the cutoff each type has, values with `>` included, whatever `affinity_type` and `max_rows` are), `n_rows_total`, `truncated`, `rows`: [{`target_name`, `monomer_id`, `smiles`, `affinity_type`, `affinity`, `pmid`, `doi`}]}, sorted by `affinity_type`, then by the number in `affinity`, lowest (most potent) first and values with `>` last, then by `monomer_id`. `pmid` and `doi` are None where BindingDB gives none.

**A truncated list can lack whole types**, since the types come in alphabetical order: before naming a best value or saying that there is no Ki or Kd within the cutoff, read `n_rows_by_type` and ask again with `affinity_type`.

**One accession's rows can include mutants and complexes of the protein**, which `target_name` names: report the form, and do not rank its values with the wild type's.

**A well-studied target has tens of thousands of rows**, all of them downloaded whatever `max_rows` says. A lower `affinity_cutoff_nm` shrinks the set at BindingDB.

### `bindingdb_targets_by_compound(smiles, similarity=0.85, max_rows=100)`

Lists the targets with measured affinities for a compound and for its 2D analogs. Costs 1 request.

- `smiles` str: the query structure.
- `similarity` float: the lowest Tanimoto similarity an analog may have, a fraction from 0.5 to 1.0. At 1.0 BindingDB still matches any compound with the same 2D fingerprint, as a stereoisomer has, so read each row's `smiles` before calling a measurement the query compound's.

Returns {`smiles`, `similarity`, `api_hit_count` (BindingDB's count of matching compounds, or None when it gives no count), `n_rows_by_target` (how many rows each target name has, before `max_rows` cuts them, values with `>` and the query's analogs included), `n_rows_total`, `truncated`, `rows`: [{`monomer_id`, `smiles` (the matched analog's), `ligand_name`, `target_name`, `species`, `affinity_type`, `affinity`, `tanimoto` (the analog's Tanimoto similarity to the query, a string, or None)}]}, sorted by the number in `affinity`, lowest first and values with `>` last, then by `target_name`, `affinity_type` and `monomer_id`. **A truncated list can lack whole targets**, which `n_rows_by_target` still names: raise `max_rows`, or raise `similarity` to shrink the set.

## Using the data

When reporting, name BindingDB as the source, with the monomer IDs used and, from `bindingdb_ligands_by_target`, each measurement's `pmid` or `doi`; the rows of `bindingdb_targets_by_compound` carry neither.

## Errors

| You see | Do this |
|---|---|
| `ValueError: not a UniProt accession: '...'` | Raised before any request: resolve the gene or protein name to its UniProt accession first, and drop an isoform suffix such as `-2`. |
| `ValueError: similarity must be in [0.5, 1.0]`, the same for `max_rows` in [1, 1000] or `affinity_cutoff_nm` in [1, 10000000], `ValueError: affinity_type must be one of (...)` or `ValueError: smiles must be non-empty` | Raised before any request: fix the argument the message names. `similarity` is a fraction, so 0.9 here is what PubChem's similarity search writes as `threshold=90`. |
| `RuntimeError: empty response body from getLigandsByUniprots: a route failure at BindingDB ...`, `RuntimeError: non-JSON response from ...: '...'` or `RuntimeError: unexpected response shape from ...: '...'`, and the same three for `getTargetByCompound` | BindingDB answered 200 without its usual JSON, and the quoted text, where there is one, is the start of what it sent. Call once more; if it repeats, tell the user what BindingDB said. |
| `HttpError: ... -> HTTP 400: ...`, or another 4xx but 429 | BindingDB rejected the request and a retry cannot help: check the accession or the SMILES, and tell the user what BindingDB said. |

# Rfam

Rfam groups non-coding RNAs into families, each described by a curated seed alignment, a consensus secondary structure and an Infernal covariance model. Its 8 calls fetch a family's record, seed alignment, covariance model, tree, sequence regions and PDB mappings, by accession or by name, and turn an accession into a name or a name into an accession.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** no call searches a sequence against Rfam's families. To test a sequence against one suspected family, fetch that family's model with `get_covariance_model` and run Infernal's `cmsearch` on it wherever Infernal is installed.

**Sends out:** the family's accession or name, to Rfam.

## Calls

Every call takes one family and costs 1 request. A family is given as a str, its accession (`"RF00059"`: `RF` and five digits) or its name (`"tRNA"`), and Rfam resolves either. Rfam calls a family's name its ID, so `rfam_id` is the name and `rfam_acc` the accession. Where a return holds `family`, it is the argument as it was given.

**Two calls write a file.** `get_seed_alignment` and `get_covariance_model` save what they fetch to `out_path`, making its folder and replacing a file already there, and return the file's absolute `path` and its `size_bytes`.

```python
fam = get_family("RF00059")              # fam["rfam_id"], fam["num_full"], fam["rna_type"], ...
aln = get_seed_alignment("RF00059")      # writes ./rfam/RF00059.seed.sto
cm = get_covariance_model("RF00059")     # writes ./rfam/RF00059.cm
print(aln["path"], aln["num_sequences"], cm["path"], cm["header"].get("CLEN"), cm["header"].get("GA"))
```

### `get_family(family)`

Gives Rfam's record of one family. Returns {`rfam_acc`, `rfam_id`, `description`, `comment`, `clan_acc`, `clan_id`, `rna_type`, `structure_source`, `num_seed`, `num_full`, `num_species`, `gathering_cutoff`, `release_number`, `release_date`}. `num_seed` and `num_full` count the sequences of the seed and the full alignment. The three `num_` fields are int and `gathering_cutoff`, a bit score, is float. A field that Rfam does not send, or a number that does not parse, is None.

### `get_seed_alignment(family, fmt="stockholm", out_path=None)`

Writes an Rfam family's seed alignment to a file.

- `fmt` str: `"stockholm"` keeps the `#=GC SS_cons` line, the consensus secondary structure; `"fasta"` gives aligned, gapped FASTA. Any other value raises `ValueError` before any request.
- `out_path` str: the file to write. None writes `./rfam/<family>.seed.sto`, or `.seed.aligned.fa` for FASTA.

Returns {`family`, `format`, `path`, `size_bytes`, `num_sequences`, `sequence_names`}.

### `get_covariance_model(family, out_path=None)`

Writes an Rfam family's Infernal 1.1 covariance model to a file, ready for `cmsearch` or `cmscan`. `out_path` None writes `./rfam/<family>.cm`.

Returns {`family`, `path`, `size_bytes`, `header`}. `header` holds whichever of these the model's header gives: `NAME`, `ACC`, `DESC` and `ALPH` as str; `STATES`, `NODES`, `CLEN` (the consensus length) and `W` as int; the bit-score cutoffs `GA`, `TC` and `NC` as float. A number that does not parse is None.

### `get_tree(family)`

Gives the phylogenetic tree of an Rfam family's seed alignment. Returns {`family`, `num_leaf_labels`, `tree`}. `tree` is NHX/Newick text, and `num_leaf_labels` counts the leaf labels in it that a branch length follows.

### `get_sequence_regions(family)`

Lists every region of an Rfam family's full alignment. Rfam sends the list in one answer, without paging, and refuses it with HTTP 403 for its largest families, such as RF00005 (tRNA). Read `get_family`'s `num_full` first to see how large the family is. When the call raises a 403, report `num_full` and say that Rfam refused the list.

Returns {`family`, `declared_count`, `num_regions`, `regions`: [{`sequence_accession`, `bits_score` (float), `region_start`, `region_end` (int), `sequence_description`, `species`, `ncbi_tax_id` (int)}] in Rfam's order}. A number that does not parse is None. `declared_count` is the figure of Rfam's "found N regions" line, or None without one. When it is set and differs from `num_regions`, the list is incomplete.

### `get_structure_mapping(family)`

Lists the PDB entries and residues an Rfam family maps to. Returns {`family`, `num_mappings`, `num_pdb_ids`, `pdb_ids` (sorted, each once), `mapping`}. `mapping` holds Rfam's rows, with `pdb_id`, `chain`, `pdb_start`, `pdb_end`, `seq_start`, `seq_end`, `cm_start`, `cm_end` and whatever else Rfam sends, sorted by `pdb_id`, `chain`, `pdb_start`, `pdb_end` and `cm_start`. With no mappings, `num_mappings` is 0 and both lists are empty.

### Names and accessions

| Call | Parameter | Returns |
|---|---|---|
| `accession_to_id(accession)` | str: an Rfam accession, `"RF00001"` | {`accession`, `rfam_id`} |
| `id_to_accession(family_id)` | str: an Rfam family's name, `"tRNA"` | {`rfam_id`, `accession`}; `LookupError` when Rfam returns no accession for the name |

## Using the data

Some files run to megabytes, so check `size_bytes` before printing one into the reply, and give the user a large one by its `path`. An empty `header`, or `num_sequences` 0, means Rfam answered with something other than the model or the alignment: do not pass that file on.

Rfam's data are CC0 and need no attribution, but name Rfam and the accession beside anything you report. Rfam's documentation, under License, also asks for a citation; no call here returns it, so tell the user that Rfam asks for one there, and do not write one from memory.

## Errors

| You see | Do this |
|---|---|
| `LookupError: Rfam has no family '...' (404 for ...)`, or `LookupError: Rfam resolved no accession for '...'` | Rfam knows no such accession or name: confirm it with the user. |
| `HttpError: GET ... -> HTTP 403: ...` from `get_sequence_regions` | Rfam itself refused the list, as it does for its largest families (the network's refusal raises `NetworkRefused` instead): report the family's `num_full` and say that Rfam refused the list. |
| `ValueError: invalid value '...' for {family}: ...`, or `the path value of family is None or a list: ...` | The accession or name is empty or only dots, holds one of `/ \ % ? # ;` or a control character, or is None or a list, so nothing was sent: fix it. |
| `ValueError: unsupported alignment format '...'; use 'stockholm' or 'fasta'` | Raised before any request: pass one of the two. |

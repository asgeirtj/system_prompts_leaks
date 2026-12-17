# UCSC Genome Browser

The UCSC Genome Browser serves annotation tracks over genome assemblies: genes, ClinVar variants, CpG islands, repeats, per-base conservation scores and ENCODE transcription-factor clusters among them. Its 5 calls list an assembly's tracks and its chromosomes, read any track's rows in a region, summarise a region's phyloP or phastCons conservation, and list the transcription factors with ENCODE ChIP-seq clusters in a region. Every region is given as coordinates: a gene's coordinates come from Ensembl, which the `sci-bio-gene-protein-lookup` skill covers, if it is installed.

Load the calls as the skill's SKILL.md says; it also holds what every call shares and the errors every call can raise.

**Scope:** the calls cannot lift coordinates between assemblies: pass `genome="hg19"` for a GRCh37 position. No call reads ENCODE's own experiment, file or biosample records.

**Sends out:** genome names, track names and regions, to the UCSC Genome Browser.

## Calls

A region is `chrom`, `start` and `end` in UCSC's numbering: `chrom` str has the `chr` prefix (`"chr7"`), and `start` and `end` int are 0-based and half-open. **A UCSC start is one less than the Ensembl start of the same base.** Ensembl counts both ends from 1 and writes no prefix, so its one base `7:140753336-140753336` is `chrom="chr7", start=140753335, end=140753336` here. Subtract 1 from the start, keep the end and add the prefix on the way in, and reverse that on the way back: an unshifted window is wrong by one base and raises nothing.

`genome` str is UCSC's database name for an assembly, such as `hg19`, `mm39` or `danRer11`. Its default, `DEFAULT_GENOME`, is `"hg38"`, and `kernel.py` does not bind that name, so pass a string. `max_tracks`, `max_rows`, `max_values` and `max_chroms` are int caps of 1 or more. A cap below 1, or a blank `genome`, `track` or `chrom`, raises `ValueError` before any request.

```python
cons = ucsc_conservation("chr3", 181710924, 181711924)        # the 1 kb upstream of SOX2's start, hg38
tfbs = ucsc_tfbs_clusters("chr3", 181710924, 181711924)
cpg = ucsc_track_data("cpgIslandExt", "chr8", 127733000, 127738000)   # CpG islands round MYC's promoter
print(cons["mean"], cons["coverage_fraction"], tfbs["factors"][:10], tfbs["truncated"],
      cpg["items_returned"], cpg["truncated"])
```

### `ucsc_list_tracks(genome=DEFAULT_GENOME, filter_text=None, max_tracks=200)`

Finds a track's name on an assembly. The first call a script makes for a genome costs 1 request, the download of that assembly's whole listing, which for hg38 runs to megabytes; later calls for the genome in the same script filter the kept listing and cost none.

- `filter_text` str: a substring, ignoring case, of a track's name, short label or long label, such as `"ClinVar"`, `"CpG"` or `"phyloP"`. hg38 has thousands of leaf tracks, so pass one: without it the call returns the first `max_tracks` of them by name.

Returns {`genome`, `filter_text`, `n_total` (every match), `tracks_truncated`, `tracks`: [{`track`, `short_label`, `long_label`, `type` (`wig`, `bigWig`, `bed N`, `bigBed`, `factorSource`, ...), `group`, `parent`}] sorted by `track`}. The call asks UCSC for leaf tracks, the ones that hold data, and a row's `track` is the name `ucsc_track_data` takes.

### `ucsc_track_data(track, chrom, start, end, genome=DEFAULT_GENOME, max_rows=1000)`

Reads any track's rows in a region: genes (`knownGene`), ClinVar variants (`clinvarMain`), CpG islands (`cpgIslandExt`). Costs 1 request.

- `track` str: a track's name from `ucsc_list_tracks` for the same `genome`.
- `max_rows` int: the most rows UCSC is asked for.

Returns {`genome`, `track`, `chrom`, `start`, `end`, `track_type`, `items_returned`, `truncated`, `rows`}. `rows` holds UCSC's own dictionaries, whose keys follow the track's type: a BED-like track gives `chrom`, `chromStart`, `chromEnd`, `name`, `score` and more, and a wiggle track gives `start`, `end` and `value`. `truncated` True means UCSC itself stopped at `max_rows`: raise it or narrow the region. When UCSC's answer names a bulk file in place of rows, as it does when it caps a huge track itself, the file's address comes as `data_download_url`: it is for the user to open, since the calls fetch no file.

### `ucsc_conservation(chrom, start, end, genome=DEFAULT_GENOME, track="phyloP100way", include_values=False, max_values=2000)`

Summarises a per-base conservation score over a region of at most 100,000 bp. Costs 1 request.

- `track` str: on hg38 `phyloP100way` (100 vertebrates), `phastCons100way`, `phyloP30way`, `phastCons30way`, `phyloP447way` or `phyloP470way`; on hg19 `phyloP100wayAll` or `phastCons100way`.
- `include_values` bool: True adds `values`, the scored rows clipped to the window as {`start`, `end`, `value`}, at most `max_values` of them, with `values_truncated` and `n_value_rows`, their number before the cut.

Returns {`genome`, `track`, `chrom`, `start`, `end`, `span_bp`, `n_bases_covered`, `coverage_fraction`, `mean`, `min`, `max`}. `mean` weights each score by the bases its row spans inside the window. A base without alignment data has no row: it lowers `coverage_fraction` below 1 and is left out of `mean`, not scored zero. With no base covered, `mean`, `min` and `max` are None.

A phyloP score is a signed -log10 p-value, positive where conserved and negative where fast-evolving, so 2 means p = 0.01, whereas a phastCons score is a probability from 0 to 1. For a longer region, call over consecutive windows and combine their means weighted by `n_bases_covered`.

### `ucsc_tfbs_clusters(chrom, start, end, genome=DEFAULT_GENOME, max_rows=1000)`

Lists the transcription factors with ENCODE ChIP-seq peak clusters in a region, on hg38 and hg19 only. Costs 1 request.

Returns {`genome`, `track` (the one read: `encRegTfbsClustered` on hg38, `wgEncodeRegTfbsClusteredV3` on hg19), `chrom`, `start`, `end`, `items_returned`, `truncated`, `n_factors`, `factors` (the distinct factor names, sorted), `clusters`: [{`name` (the factor, such as CTCF), `chrom`, `chromStart`, `chromEnd`, `score` (0 to 1,000, the cluster's strength), `sourceCount` (the experiments that support it)}] sorted by `chromStart` then `name`}. `truncated` True means UCSC stopped at `max_rows`, so `factors` may lack some: raise `max_rows` or narrow the region.

A `score` of about 600 or more with a high `sourceCount` is this page's rule of thumb for robust binding.

### `ucsc_chrom_sizes(genome=DEFAULT_GENOME, filter_text=None, max_chroms=100)`

Gives an assembly's chromosome and contig names and lengths, to check a coordinate or to split a chromosome into windows. Costs 1 request.

- `filter_text` str: a substring of the name, ignoring case, such as `"chr7"`.

Returns {`genome`, `filter_text`, `chrom_count` (UCSC's count for the whole assembly, its alt, random and unplaced contigs included), `n_total` (after the filter), `chroms_truncated`, `chromosomes`: [{`name`, `size_bp`}], at most `max_chroms`, largest first, so the primary chromosomes lead}.

## Using the data

When reporting, name the UCSC Genome Browser with the genome and the track. Credit `ucsc_track_data` rows to the source that the track's `long_label` names, since some tracks carry their own terms.

## Errors

| You see | Do this |
|---|---|
| `ValueError: ...`, other than the row below | Raised before any request: an argument is blank, a cap is below 1, `ucsc_conservation`'s `end` is not past its `start` or its span is over 100,000 bp, or `ucsc_tfbs_clusters` has a genome other than hg38 and hg19. Fix the argument the message names. |
| `ValueError: track '...' (type '...') returns rows without per-base values — ...` | The track is BED-like: read it with `ucsc_track_data`, or pass a phyloP or phastCons track. |
| `RuntimeError: UCSC truncated the '...' listing for this span (itemsReturned=N) — ...` | UCSC capped the per-base rows before `ucsc_conservation` could summarise them: halve the window. |
| `HttpError: GET ... -> HTTP 400: '{... "error": "can not find track ..." ...}'` | No track of that name in that genome: take `track` from `ucsc_list_tracks` for the same `genome`. Any other 4xx but 429 in this form means UCSC rejected an argument, which its quoted message names: fix it, since a retry repeats the refusal. |
| `RuntimeError: unrecognised UCSC payload shape for track '...': ...` | UCSC counts rows in its answer but lists none under the track's name, as a composite track keyed by subtrack does not: pass one of its leaf tracks, as `ucsc_list_tracks` names them. |

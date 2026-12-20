"""HTTP bindings for the ucsc-genome-browser skill: the UCSC Genome Browser API
(0-based half-open coordinates on chr-prefixed names) lists tracks and
chromosomes and returns track rows, from which conservation summaries and
ENCODE TFBS clusters are derived. Standard library only. Every request goes
through UCSC, made from the skill's own copy of client.py, which kernel.py loads
by its path before this file: it paces, retries and sends only to the site that
client.json and the egress folder beside it declare. kernel.py imports the five
public operations (ucsc_list_tracks, ucsc_track_data, ucsc_conservation,
ucsc_tfbs_clusters, ucsc_chrom_sizes); every other name here is internal."""

from ucsc_genome_browser_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
UCSC = Client("UCSC Genome Browser")

_TRACKS_CACHE = {}   # genome -> {track: metadata} from /list/tracks, kept for the kernel

DEFAULT_GENOME = "hg38"

# 100 kb of per-base wiggle rows is already several megabytes from UCSC.
MAX_CONSERVATION_SPAN = 100_000

# ENCODE TFBS-cluster track per genome (the hg19 lift keeps the older name).
TFBS_TRACKS = {"hg38": "encRegTfbsClustered", "hg19": "wgEncodeRegTfbsClusteredV3"}


# ----------------------------------------------------------------- helpers

def _reject_blank(**named):
    """A provided but blank string never reaches an upstream."""
    bad = [name for name, value in named.items()
           if isinstance(value, str) and not value.strip()]
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


def _require_cap(n, param):
    """Output caps must be >= 1: a negative cap would drop rows from the tail
    (Python slicing) or mean 'no limit' to UCSC, which also rejects 0."""
    n = int(n)
    if n < 1:
        raise ValueError(f"{param} must be >= 1 (got {n})")
    return n


def _ucsc_json(path, params=None):
    """GET one route and parse its JSON. UCSC answers 206 Partial Content with a
    valid body when maxItemsOutput cut a listing short, so 200 and 206 both
    count as an answer."""
    return UCSC.send("GET", path, query=params, ok=(200, 206)).json()


# -------------------------------------------------------------------- UCSC

def _ucsc_tracks(genome):
    """The leaf-track listing of a genome (about 17 MB for hg38), fetched
    once per kernel and kept in _TRACKS_CACHE."""
    if genome not in _TRACKS_CACHE:
        payload = _ucsc_json("/list/tracks", {"genome": genome, "trackLeavesOnly": 1})
        tracks = payload.get(genome) if isinstance(payload, dict) else None
        if not isinstance(tracks, dict):
            raise RuntimeError(f"UCSC API /list/tracks: no track dict for genome "
                               f"{genome!r} in response")
        _TRACKS_CACHE[genome] = tracks
    return _TRACKS_CACHE[genome]


def _ucsc_track_payload(genome, track, chrom, start, end, max_items=None):
    params = {"genome": genome, "track": track, "chrom": chrom,
              "start": start, "end": end}
    if max_items is not None:
        params["maxItemsOutput"] = max_items
    return _ucsc_json("/getData/track", params)


def _extract_track_rows(payload, track, chrom):
    """The row list of a /getData/track payload: under the track name, else
    the single list-valued field (composite tracks key rows by subtrack),
    and for tracks that key rows by chromosome the list under chrom. When
    no single list can be located and itemsReturned is not 0, raise rather
    than return rows=[] against a non-empty listing."""
    rows = payload.get(track)
    if rows is None:
        lists = [v for v in payload.values() if isinstance(v, list)]
        rows = lists[0] if len(lists) == 1 else None
    if isinstance(rows, dict):
        rows = rows.get(chrom, [])
    if rows is None:
        if int(payload.get("itemsReturned") or 0) > 0:
            raise RuntimeError(
                f"unrecognised UCSC payload shape for track {track!r}: "
                f"itemsReturned={payload.get('itemsReturned')} but no "
                f"single row list under the track name")
        rows = []
    return rows


def ucsc_list_tracks(genome=DEFAULT_GENOME, filter_text=None, max_tracks=200):
    """Leaf (queryable) data tracks of a UCSC assembly (hg38, hg19, mm39,
    danRer11, ... about 220 assemblies): GET
    /list/tracks?genome=&trackLeavesOnly=1, about 17 MB for hg38,
    downloaded once per kernel and filtered locally. filter_text is a
    case-insensitive substring matched against track name, short label and
    long label (phyloP, TFBS, ClinVar); hg38 has about 24,000 leaf tracks,
    so a filter is almost always wanted. Returns {genome, filter_text,
    n_total (the full match count), tracks_truncated, tracks}: at most
    max_tracks rows sorted by name, each {track, short_label, long_label,
    type (wig, bigWig, bed N, bigBed, factorSource, ...), group, parent}.
    Pass track to ucsc_track_data."""
    max_tracks = _require_cap(max_tracks, "max_tracks")
    _reject_blank(genome=genome)
    tracks = _ucsc_tracks(genome)
    needle = (filter_text or "").lower()
    rows = []
    for name, meta in tracks.items():
        if not isinstance(meta, dict):
            continue
        hay = " ".join((name, str(meta.get("shortLabel", "")),
                        str(meta.get("longLabel", "")))).lower()
        if needle and needle not in hay:
            continue
        rows.append({"track": name, "short_label": meta.get("shortLabel"),
                     "long_label": meta.get("longLabel"), "type": meta.get("type"),
                     "group": meta.get("group"), "parent": meta.get("parent")})
    rows.sort(key=lambda r: r["track"])
    capped = rows[:max_tracks]
    return {"genome": genome, "filter_text": filter_text, "n_total": len(rows),
            "tracks_truncated": len(rows) > len(capped), "tracks": capped}


def ucsc_track_data(track, chrom, start, end, genome=DEFAULT_GENOME, max_rows=1000):
    """Rows of any UCSC track in a region: GET
    /getData/track?genome=&track=&chrom=&start=&end=&maxItemsOutput=max_rows.
    track is a name from ucsc_list_tracks (knownGene, cpgIslandExt,
    clinvarMain); chrom is chr-prefixed (chr7); start and end are 0-based
    half-open, so an Ensembl 1-based start is start - 1 here. Returns
    {genome, track, chrom, start, end, track_type, items_returned,
    truncated (UCSC's own maxItemsLimit flag), rows} with rows in UCSC's
    shape (BED-like tracks {chrom, chromStart, chromEnd, name, score, ...};
    wiggle tracks {start, end, value}), plus data_download_url when UCSC
    caps a huge track itself and points at a file. An unknown track raises
    RuntimeError with UCSC's "can not find track" message."""
    max_rows = _require_cap(max_rows, "max_rows")
    _reject_blank(track=track, chrom=chrom, genome=genome)
    start, end = int(start), int(end)
    payload = _ucsc_track_payload(genome, track, chrom, start, end, max_items=max_rows)
    rows = _extract_track_rows(payload, track, chrom)
    out = {"genome": genome, "track": track, "chrom": chrom, "start": start, "end": end,
           "track_type": payload.get("trackType"),
           "items_returned": payload.get("itemsReturned", len(rows)),
           "truncated": bool(payload.get("maxItemsLimit")), "rows": rows}
    if payload.get("dataDownloadUrl"):
        out["data_download_url"] = payload["dataDownloadUrl"]
    return out


def ucsc_conservation(chrom, start, end, genome=DEFAULT_GENOME, track="phyloP100way",
                      include_values=False, max_values=2000):
    """Conservation summary of a region (0-based half-open, chr-prefixed,
    at most 100,000 bp) from a UCSC per-base score track, read with GET
    /getData/track without maxItemsOutput. track on hg38: phyloP100way (the
    default: 100-vertebrate phyloP; positive is conserved, negative fast
    evolving, exons about 2 and above, strongly constrained about 5 and
    above), phastCons100way (a 0..1 probability), phyloP30way,
    phastCons30way, phyloP447way (Zoonomia), phyloP470way; on hg19:
    phyloP100wayAll, phastCons100way. Returns {genome, track, chrom, start,
    end, span_bp, n_bases_covered, coverage_fraction, mean, min, max}, the
    statistics weighted by each row's base span after clipping rows to the
    window; bases without alignment data are uncovered (coverage_fraction
    below 1), not scored zero. include_values=True adds values (the same
    clipped {start, end, value} rows, at most max_values), values_truncated
    and n_value_rows. A listing UCSC truncated raises RuntimeError rather
    than summarising a prefix; a track without per-base values raises
    ValueError (use ucsc_track_data for BED-like tracks)."""
    start, end = int(start), int(end)
    max_values = _require_cap(max_values, "max_values")
    _reject_blank(chrom=chrom, genome=genome, track=track)
    span = end - start
    if span <= 0:
        raise ValueError("end must be > start (0-based half-open)")
    if span > MAX_CONSERVATION_SPAN:
        raise ValueError(f"span {span} bp exceeds the {MAX_CONSERVATION_SPAN} bp cap "
                         "\u2014 split the region into consecutive windows")
    payload = _ucsc_track_payload(genome, track, chrom, start, end)
    if payload.get("maxItemsLimit"):
        raise RuntimeError(f"UCSC truncated the {track!r} listing for this span "
                           f"(itemsReturned={payload.get('itemsReturned')!r}) \u2014 the "
                           "summary would be incomplete; query a smaller region")
    rows = _extract_track_rows(payload, track, chrom)
    covered = 0
    total = 0.0
    vmin = vmax = None
    kept = []
    for r in rows:
        if "value" not in r:
            raise ValueError(f"track {track!r} (type {payload.get('trackType')!r}) returns "
                             "rows without per-base values \u2014 ucsc_conservation needs "
                             "a wiggle/bigWig score track (phyloP*/phastCons*); use "
                             "ucsc_track_data for BED-like tracks")
        rs, re_ = max(start, int(r.get("start", 0))), min(end, int(r.get("end", 0)))
        w = re_ - rs
        if w <= 0:
            continue
        v = float(r["value"])
        covered += w
        total += v * w
        vmin = v if vmin is None or v < vmin else vmin
        vmax = v if vmax is None or v > vmax else vmax
        kept.append({"start": rs, "end": re_, "value": v})
    out = {"genome": genome, "track": track, "chrom": chrom, "start": start, "end": end,
           "span_bp": span, "n_bases_covered": covered,
           "coverage_fraction": round(covered / span, 6),
           "mean": round(total / covered, 6) if covered else None,
           "min": vmin, "max": vmax}
    if include_values:
        capped = kept[:max_values]
        out["values"] = capped
        out["values_truncated"] = len(kept) > len(capped)
        out["n_value_rows"] = len(kept)
    return out


def ucsc_tfbs_clusters(chrom, start, end, genome=DEFAULT_GENOME, max_rows=1000):
    """ENCODE transcription-factor ChIP-seq peak clusters in a region
    (0-based half-open, chr-prefixed): GET /getData/track with
    maxItemsOutput=max_rows for track encRegTfbsClustered on hg38 or
    wgEncodeRegTfbsClusteredV3 on hg19; other genomes raise ValueError.
    Returns {genome, track, chrom, start, end, items_returned, truncated
    (UCSC's maxItemsLimit flag), n_factors, factors (the distinct factor
    names), clusters}: clusters sorted by (chromStart, name), each {name (a
    factor such as CTCF), chrom, chromStart, chromEnd, score (0-1000
    cluster strength), sourceCount (supporting experiments)}. A score of
    about 600 or more with a high sourceCount suggests robust binding."""
    track = TFBS_TRACKS.get(genome)
    if track is None:
        raise ValueError(f"no ENCODE TFBS cluster track known for genome {genome!r} "
                         f"\u2014 supported: {sorted(TFBS_TRACKS)}")
    max_rows = _require_cap(max_rows, "max_rows")
    _reject_blank(chrom=chrom)
    start, end = int(start), int(end)
    payload = _ucsc_track_payload(genome, track, chrom, start, end, max_items=max_rows)
    rows = _extract_track_rows(payload, track, chrom)
    clusters = [{"name": r.get("name"), "chrom": r.get("chrom"),
                 "chromStart": r.get("chromStart"), "chromEnd": r.get("chromEnd"),
                 "score": r.get("score"), "sourceCount": r.get("sourceCount")}
                for r in rows]
    clusters.sort(key=lambda r: (r["chromStart"] or 0, str(r["name"])))
    factors = sorted({c["name"] for c in clusters if c["name"]})
    return {"genome": genome, "track": track, "chrom": chrom, "start": start, "end": end,
            "items_returned": payload.get("itemsReturned", len(clusters)),
            "truncated": bool(payload.get("maxItemsLimit")),
            "n_factors": len(factors), "factors": factors, "clusters": clusters}


def ucsc_chrom_sizes(genome=DEFAULT_GENOME, filter_text=None, max_chroms=100):
    """Chromosome and contig names and sizes of a UCSC assembly: GET
    /list/chromosomes?genome=. filter_text is a case-insensitive substring
    of the name (chr1). Returns {genome, filter_text, chrom_count (the
    assembly-wide count UCSC reports; hg38 has 711 sequences, mostly alt,
    random and unplaced contigs), n_total (after the filter),
    chroms_truncated, chromosomes}: at most max_chroms {name, size_bp}
    rows, largest first, so the primary chromosomes lead."""
    max_chroms = _require_cap(max_chroms, "max_chroms")
    _reject_blank(genome=genome)
    payload = _ucsc_json("/list/chromosomes", {"genome": genome})
    chroms = (payload.get("chromosomes") or {}) if isinstance(payload, dict) else {}
    rows = [{"name": k, "size_bp": v} for k, v in chroms.items()]
    needle = (filter_text or "").lower()
    if needle:
        rows = [r for r in rows if needle in r["name"].lower()]
    rows.sort(key=lambda r: (-r["size_bp"], r["name"]))
    capped = rows[:max_chroms]
    return {"genome": genome, "filter_text": filter_text,
            "chrom_count": payload.get("chromCount") if isinstance(payload, dict) else None,
            "n_total": len(rows), "chroms_truncated": len(rows) > len(capped),
            "chromosomes": capped}

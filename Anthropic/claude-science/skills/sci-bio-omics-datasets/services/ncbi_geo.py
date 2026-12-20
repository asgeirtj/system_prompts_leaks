"""HTTP bindings for the ncbi-geo skill: GEO series via NCBI E-utilities
(db=gds) and the GEO accession viewer, and GEO's files from NCBI's file server
(RNA-seq counts from GEO's own site).
Standard library only. Every request goes through EUTILS, GEO or NCBI_FILES,
each made from the skill's own copy of client.py, which kernel.py loads by its
path before this file: it paces, retries and sends only to the sites that
client.json and the egress folder beside it declare. kernel.py imports the
three public operations (geo_search_series, geo_get_series,
geo_download_files); every other name here is internal. Every operation
returns a dictionary, and only geo_download_files writes files."""

import os
import re
import stat
import sys
import tempfile

from ncbi_geo_skill_client import Client, ClientError

# Each site's host, pace, timeout and tries are data: client.json, beside client.py.
EUTILS = Client("NCBI E-utilities")
GEO = Client("GEO")
# NCBI's file server, which a series' links name: _https reads its name, and geo_download_files fetches from it.
NCBI_FILES = Client("NCBI's file server")
EUTILS_TOOL = "ClaudeScience-omics-archives"  # sent as tool= on E-utilities requests; no email=
ESUMMARY_MAX_UIDS = 500  # the most that esummary takes in one request for JSON


# ------------------------------------------------------------------- helpers

def _reject_blank(**named):
    """Parity with the connector's dispatch guard: a provided but blank string,
    a blank entry in a list, or a blank key or value in a dict never reaches
    an upstream, where it would widen the query to the whole archive."""
    bad = []
    for name, value in named.items():
        if isinstance(value, str) and not value.strip():
            bad.append(name)
        elif isinstance(value, (list, tuple)):
            bad.extend(f"{name}[{i}]" for i, v in enumerate(value)
                       if isinstance(v, str) and not v.strip())
        elif isinstance(value, dict):
            for k, v in value.items():
                if (isinstance(k, str) and not k.strip()) or (isinstance(v, str) and not v.strip()):
                    bad.append(f"{name}[{k!r}]")
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


def _as_list(value):
    return [] if value is None else [value] if isinstance(value, str) else list(value)


def _ae_int(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


# ----------------------------------------------------------------------- GEO

GSE_RE = re.compile(r"^GSE\d+$")
SOFT_ENTITY_RE = re.compile(r"^\^(?P<kind>[A-Z]+) = (?P<acc>\S+)\s*$")
SOFT_ATTR_RE = re.compile(r"^!(?P<key>[^=]+)=(?P<value>.*)$")

# esummary (db=gds, version 2.0) fields kept in the output record.
ESUMMARY_FIELDS = ("uid", "accession", "title", "summary", "gdstype", "taxon", "n_samples",
                   "pdat", "suppfile", "ftplink", "bioproject", "gpl", "gse", "pubmedids",
                   "platformtitle", "platformtaxa", "samplestaxa", "entrytype")


def _eutils_params(extra):
    params = {"tool": EUTILS_TOOL}
    params.update(extra)
    return params


def _geo_esearch(term, retmax):
    payload = EUTILS.get_json("/entrez/eutils/esearch.fcgi", empty_ok=True,
                              query=_eutils_params({"db": "gds", "term": term, "retmode": "json",
                                                    "retmax": str(retmax)}))
    result = (payload or {}).get("esearchresult") or {}
    if "ERROR" in result:
        raise RuntimeError(f"esearch error for term {term!r}: {str(result['ERROR'])[:300]!r}")
    # NCBI runs another query when it cannot find a phrase or a field, and says so only in these two lists.
    # "No items found." says only that the count is 0.
    warnings = {}
    for part in ("errorlist", "warninglist"):
        for kind, words in (result.get(part) or {}).items():
            words = [w for w in _as_list(words) if w and w != "No items found."]
            if words:
                warnings[kind] = words
    return {"count": int(result.get("count", 0)), "ids": list(result.get("idlist", [])),
            "query_as_run": result.get("querytranslation"), "warnings": warnings}


def _geo_esummary(uids):
    """esummary version 2.0 JSON for db=gds UIDs (a form POST for each 500) -> accession -> docsum.
    The POST only reads, so it may be sent again when it fails: repeatable=True."""
    docs = {}
    for start in range(0, len(uids), ESUMMARY_MAX_UIDS):
        some = uids[start:start + ESUMMARY_MAX_UIDS]
        payload = EUTILS.post_json("/entrez/eutils/esummary.fcgi", repeatable=True, empty_ok=True,
                                   form=_eutils_params({"db": "gds", "id": ",".join(some),
                                                        "retmode": "json", "version": "2.0"}))
        result = (payload or {}).get("result")
        if not isinstance(result, dict):
            raise RuntimeError(f"esummary gave no records for {len(some)} entries: {str(payload)[:300]!r}")
        docs.update({result[uid]["accession"]: result[uid] for uid in result.get("uids", [])
                     if isinstance(result.get(uid), dict) and result[uid].get("accession")})
    return docs


def _https(url):
    """GEO's ftp:// link as https:// on the same host and path, since code cells
    on claude.ai cannot open ftp:// links."""
    prefix = "ftp://" + NCBI_FILES.host + "/"
    return "https://" + url[len("ftp://"):] if isinstance(url, str) and url.startswith(prefix) else url


def _geo_trim_esummary(doc):
    trimmed = {k: doc.get(k) for k in ESUMMARY_FIELDS if k in doc}
    if "ftplink" in trimmed:
        trimmed["ftplink"] = _https(trimmed["ftplink"])
    if "n_samples" in trimmed:
        trimmed["n_samples"] = _ae_int(trimmed["n_samples"])
    trimmed["samples"] = sorted(({"accession": s.get("accession"), "title": s.get("title")}
                                 for s in doc.get("samples") or [] if isinstance(s, dict)),
                                key=lambda s: s["accession"] or "")
    return trimmed


def _geo_resolve(accessions):
    """GSE accessions -> esummary docs with one esearch and one esummary; a
    missing accession raises for the whole batch."""
    for acc in accessions:
        if not GSE_RE.match(acc):
            raise ValueError(f"not a GSE accession: {acc!r}")
    term = "(" + " OR ".join(f"{acc}[ACCN]" for acc in accessions) + ") AND gse[ETYP]"
    found = _geo_esearch(term, max(len(accessions) * 2, 20))
    docs = _geo_esummary(found["ids"])
    missing = [acc for acc in accessions if acc not in docs]
    if missing:
        raise RuntimeError(f"accessions not found in GEO DataSets (db=gds): {missing}")
    return docs


def _geo_soft(accession, targ):
    """acc.cgi brief SOFT text for one accession; targ is 'self' (the series
    header) or 'gsm' (every sample's header). Platform records are never
    requested."""
    if targ not in ("self", "gsm"):
        raise ValueError("targ must be 'self' or 'gsm' (platform records are never fetched)")
    response = GEO.send("GET", "/geo/query/acc.cgi", ok=(200, 404), headers={"Accept": "text/plain"},
                        query={"acc": accession, "targ": targ, "form": "text", "view": "brief"})
    text = response.text() if response.status == 200 else ""
    if "^SERIES" not in text and "^SAMPLE" not in text:
        raise RuntimeError(f"acc.cgi returned no SOFT entities for {accession} (targ={targ})")
    return text


def _soft_entities(text):
    """Brief SOFT text -> [(kind, accession, {key: [values in file order]})]."""
    entities, current = [], None
    for line in text.splitlines():
        line = line.rstrip("\r\n")
        if not line:
            continue
        m = SOFT_ENTITY_RE.match(line)
        if m:
            current = {}
            entities.append((m.group("kind"), m.group("acc"), current))
            continue
        if current is None:
            continue
        a = SOFT_ATTR_RE.match(line)
        if a:
            # Stripped here, not by \s* in SOFT_ATTR_RE: there the time grows with the square of a run of spaces.
            # A key of white space alone keeps its first character: the pattern's + gives a key that is never empty.
            key = a.group("key")
            current.setdefault(key.rstrip() or key[0], []).append(a.group("value").strip())
    return entities


def _soft_first(attrs, key):
    vals = attrs.get(key)
    return vals[0] if vals else None


def _soft_characteristics(values):
    out = []
    for v in values:
        if ": " in v:
            tag, val = v.split(": ", 1)
            out.append({"tag": tag.strip(), "value": val.strip()})
        elif v.endswith(":") and v.count(":") == 1:
            out.append({"tag": v[:-1].strip(), "value": ""})
        else:
            out.append({"tag": "", "value": v.strip()})
    return out


def _soft_series_header(text):
    series = [(acc, attrs) for kind, acc, attrs in _soft_entities(text) if kind == "SERIES"]
    if not series:
        raise ValueError("no ^SERIES block found in SOFT text")
    acc, g = series[0]
    return {
        "accession": _soft_first(g, "Series_geo_accession") or acc,
        "title": _soft_first(g, "Series_title"),
        "status": _soft_first(g, "Series_status"),
        "submission_date": _soft_first(g, "Series_submission_date"),
        "last_update_date": _soft_first(g, "Series_last_update_date"),
        "summary": " ".join(g.get("Series_summary", [])),
        "overall_design": " ".join(g.get("Series_overall_design", [])),
        "type": list(g.get("Series_type", [])),
        "pubmed_ids": list(g.get("Series_pubmed_id", [])),
        "contributors": list(g.get("Series_contributor", [])),
        "platform_ids": sorted(g.get("Series_platform_id", [])),
        "sample_ids": sorted(g.get("Series_sample_id", [])),
        "supplementary_files": sorted(_https(v) for v in g.get("Series_supplementary_file", [])),
        "relations": list(g.get("Series_relation", [])),
    }


def _soft_samples(text):
    samples = []
    for kind, acc, g in _soft_entities(text):
        if kind != "SAMPLE":
            continue
        organisms = g.get("Sample_organism_ch1", []) + g.get("Sample_organism_ch2", [])
        samples.append({
            "accession": _soft_first(g, "Sample_geo_accession") or acc,
            "title": _soft_first(g, "Sample_title"),
            "type": _soft_first(g, "Sample_type"),
            "source_name": _soft_first(g, "Sample_source_name_ch1"),
            "organism": sorted(set(organisms)),
            "taxid": sorted(set(g.get("Sample_taxid_ch1", []) + g.get("Sample_taxid_ch2", []))),
            "characteristics": _soft_characteristics(
                g.get("Sample_characteristics_ch1", []) + g.get("Sample_characteristics_ch2", [])),
            "molecule": _soft_first(g, "Sample_molecule_ch1"),
            "library_strategy": _soft_first(g, "Sample_library_strategy"),
            "library_source": _soft_first(g, "Sample_library_source"),
            "library_selection": _soft_first(g, "Sample_library_selection"),
            "instrument_model": _soft_first(g, "Sample_instrument_model"),
            "platform_id": _soft_first(g, "Sample_platform_id"),
            "supplementary_files": sorted(_https(v) for k, vals in g.items()
                                          if k.startswith("Sample_supplementary_file")
                                          for v in vals if v and v.upper() != "NONE"),
        })
    samples.sort(key=lambda s: s["accession"])
    return samples


def geo_search_series(term, retmax=500):
    """Search GEO DataSets (db=gds) with full E-utilities term syntax, for
    example '"single cell rna seq"[All Fields] AND "Homo sapiens"[Organism]
    AND gse[ETYP] AND 2021/01/01:2021/12/31[PDAT]' (gse[ETYP] restricts to
    series). One esearch (count, up to retmax UIDs), then one esummary for
    each 500 of them. Returns {term, count (esearch's total),
    query_as_run (the query that count is of), search_warnings ({kind: [words]}
    where NCBI could not run the term as given, else {}), retrieved, complete
    (count == retrieved), records: [trimmed esummary docs sorted by accession:
    uid, accession, title, summary, gdstype, taxon, n_samples, pdat,
    suppfile, ftplink, bioproject, gpl, gse, pubmedids, platformtitle,
    platformtaxa, samplestaxa, entrytype, samples: [{accession, title}]]}."""
    _reject_blank(term=term)
    found = _geo_esearch(term, retmax)
    docs = _geo_esummary(found["ids"])
    records = [_geo_trim_esummary(docs[acc]) for acc in sorted(docs)]
    return {"term": term, "count": found["count"], "query_as_run": found["query_as_run"],
            "search_warnings": found["warnings"], "retrieved": len(records),
            "complete": found["count"] == len(records), "records": records}


def geo_get_series(accessions):
    """Structured metadata for GSE series, samples included: one esearch and
    one esummary for the batch, then acc.cgi view=brief with targ=self and
    targ=gsm per series (2 + 2N requests; data and platform tables are never
    fetched). Returns {n_requested, records: [{accession, title, organism,
    series_type, status, submission_date, last_update_date, summary,
    overall_design, pubmed_ids, relations, platforms, n_samples, samples: [{accession,
    title, type, source_name, organism, taxid, characteristics: [{tag, value}],
    molecule, library_strategy, library_source, library_selection,
    instrument_model, platform_id, supplementary_files}], supplementary_files:
    {series, samples: {GSM: [urls]}, ftp_root}, esummary: {...}}]} sorted by
    accession. Any accession GEO DataSets does not know raises RuntimeError
    for the whole batch."""
    accessions = _as_list(accessions)
    _reject_blank(accessions=accessions)
    if not accessions:
        raise ValueError("accessions list is empty")
    docs = _geo_resolve(accessions)
    records = []
    for acc in sorted(set(accessions)):
        header = _soft_series_header(_geo_soft(acc, "self"))
        samples = _soft_samples(_geo_soft(acc, "gsm"))
        doc = docs[acc]
        organisms = sorted({o for s in samples for o in s["organism"]})
        if not organisms and doc.get("taxon"):
            organisms = sorted(t.strip() for t in str(doc["taxon"]).split(";") if t.strip())
        records.append({
            "accession": acc, "title": header["title"], "organism": organisms,
            "series_type": header["type"], "status": header["status"],
            "submission_date": header["submission_date"],
            "last_update_date": header["last_update_date"], "summary": header["summary"],
            "overall_design": header["overall_design"], "pubmed_ids": header["pubmed_ids"],
            "relations": header["relations"],
            "platforms": header["platform_ids"], "n_samples": len(samples), "samples": samples,
            "supplementary_files": {
                "series": header["supplementary_files"],
                "samples": {s["accession"]: s["supplementary_files"] for s in samples
                            if s["supplementary_files"]},
                "ftp_root": _https(doc.get("ftplink"))},
            "esummary": _geo_trim_esummary(doc),
        })
    return {"n_requested": len(accessions), "records": records}


GEO_FILE_FOLDER = "geo-files"  # with a hyphen, so that no import can match it: a submitter's file may be code
# The most files one call fetches. NCBI's guidelines for scripts that call its servers ask for no more than 3 requests
# a second, and for any run of over 100 requests to wait for nights or weekends; and cloud chats share their addresses.
GEO_FILES_MOST = 100
GEO_FILE_MAX_BYTES = 5 * 1024 ** 3
# A file's address on the file server: a sample's supplementary file, a series' supplementary file or list of them, its
# matrix, SOFT and MINiML files, a platform's files and a dataset's SOFT file. The name has no slash, and is filelist.txt
# or starts with the accession, so it is safe as a file's name.
GEO_SERIES = r"series/GSE[0-9]{0,6}nnn/(?P<accession>GSE[0-9]{1,9})/"
GEO_FILE_LINKS = tuple(re.compile(r"https://ftp\.ncbi\.nlm\.nih\.gov/geo/" + path + r"\Z") for path in (
    r"samples/GSM[0-9]{0,6}nnn/(?P<accession>GSM[0-9]{1,9})/suppl/(?P<name>(?P=accession)[A-Za-z0-9_.+-]{0,200})",
    GEO_SERIES + r"suppl/(?P<name>(?P=accession)[A-Za-z0-9_.+-]{0,200}|filelist\.txt)",
    GEO_SERIES + r"matrix/(?P<name>(?P=accession)(?:-GPL[0-9]{1,9})?_series_matrix\.txt\.gz)",
    GEO_SERIES + r"soft/(?P<name>(?P=accession)_family\.soft\.gz)",
    GEO_SERIES + r"miniml/(?P<name>(?P=accession)_family\.xml\.tgz)",
    r"platforms/GPL[0-9]{0,6}nnn/(?P<accession>GPL[0-9]{1,9})/(?:annot|miniml|soft|suppl)/"
    r"(?P<name>(?P=accession)[A-Za-z0-9_.+-]{0,200})",
    r"datasets/GDS[0-9]{0,6}nnn/(?P<accession>GDS[0-9]{1,9})/soft/(?P<name>(?P=accession)(?:_full)?\.soft\.gz)"))
# The RNA-seq counts that NCBI computes for a series, and their table of genes, which GEO's own site serves.
GEO_COUNTS_LINKS = tuple(re.compile(r"https://www\.ncbi\.nlm\.nih\.gov/geo/download/\?" + query + r"\Z") for query in (
    r"type=rnaseq_counts&acc=(?P<accession>GSE[0-9]{1,9})&format=file&file="
    r"(?P<name>(?P=accession)_[A-Za-z0-9_.]{1,60}_NCBI\.tsv\.gz)",
    r"format=file&type=rnaseq_counts&file=(?P<name>(?:Human|Mouse)\.[A-Za-z0-9.]{1,20}\.annot\.tsv\.gz)"))
# A name that a test runner takes for a test file, and so runs, when it is started above the folder. No name here can
# be conftest.py or begin with test_, since each begins with its accession or species. Windows drops dots at a name's end.
GEO_RUN_UNASKED = re.compile(r"(?:_test\.(?:py|go)|[._-](?:test|spec)+\.[cm]?[jt]sx?)\.*\Z", re.IGNORECASE)


# An HDF5 file's signature. It's at byte 0, or at 512, 1024, 2048 and so on if other data comes first.
_GEO_HDF5_MARK = b"\x89HDF\r\n\x1a\n"
# Paths that mark a cloud chat's machine. DOSSIER_HOSTED_PATHS in the Drug research skill says why each is here; keep
# the two lists the same.
_GEO_HOSTED_PATHS = ("/usr/local/bin/environment-manager", "/mnt/user-data/outputs", "/run/ccr",
                     "/home/claude/.claude/remote/.session_ingress_token", "~/.claude/remote/.session_ingress_token")


def _geo_hosted():
    """Whether this process shows a sign of a session on Anthropic's containers, which run Linux. A person's own runner
    shows the same signs, but gives its kind as byoc or bridge or its type as self_hosted, so it isn't counted."""
    return (sys.platform == "linux" and os.environ.get("CLAUDE_CODE_REMOTE_ENVIRONMENT_TYPE", "").strip() != "self_hosted"
            and os.environ.get("CLAUDE_CODE_ENVIRONMENT_KIND", "").strip() not in ("byoc", "bridge")) and (
        os.environ.get("CLAUDE_CODE_REMOTE", "").lower() in ("1", "true", "yes", "on")
        or bool(os.environ.get("CLAUDE_SESSION_INGRESS_TOKEN_FILE"))
        or any(os.path.lexists(os.path.expanduser(path)) for path in _GEO_HOSTED_PATHS))


def _geo_hdf5_caution(path, name):
    """The caution for a downloaded HDF5 file's record in a cloud chat, or None for any other file or anywhere else. A
    file counts as HDF5 by its signature, or by its name with .gz, .bz2 or .xz taken off. If that name ends in .tar,
    only a signature at byte 0 counts."""
    if not _geo_hosted():
        return None
    bare = name.lower()
    while bare.endswith((".gz", ".bz2", ".xz")):
        bare = bare.rsplit(".", 1)[0]
    with open(path, "rb") as file:
        lead = file.read(len(_GEO_HDF5_MARK)) == _GEO_HDF5_MARK
        size, offset, signed = os.fstat(file.fileno()).st_size, 512, lead
        while not signed and offset + len(_GEO_HDF5_MARK) <= size:
            file.seek(offset)
            signed, offset = file.read(len(_GEO_HDF5_MARK)) == _GEO_HDF5_MARK, offset * 2
    if bare.endswith(".tar") and not lead:  # a tar archive whose first member is HDF5 shows the signature at byte 512
        return None
    if bare.endswith(".h5ad"):
        then = ("Open it with the Single cell skill's (sci-bio-single-cell) h5ad_read or h5ad_open, which refuse to read "
                "data kept in another file. Where that skill isn't installed, use anndata and tell the user in one "
                "sentence that the Single cell skill's checks were skipped.")
    elif bare.endswith(".loom"):
        then = ("Open it with scanpy's read_loom or loompy, and tell the user in one sentence that this file's contents "
                "weren't checked.")
    elif bare.endswith(".h5") or bare.endswith(".hdf5"):
        then = ("If it's a 10x Genomics matrix, read it with `a = scanpy.read_10x_h5(path, gex_only=False)`, passing genome "
                "only if that call asks for one. Before any other use, slicing included, run `p, i = a.X.indptr, a.X.indices; "
                "assert (p[1:] >= p[:-1]).all() and (not len(i) or 0 <= i.min() and i.max() < a.n_vars)`. If that fails, "
                "don't use or repair the file, and tell the user. Otherwise, where a.var has feature_types, keep only the "
                "Gene Expression columns unless the task needs others, and tell the user in one sentence that only the "
                "matrix's positions were checked. A file for pandas.read_hdf, PyTables or a model loader still needs "
                "the user's yes first, as this skill's SKILL.md says.")
    elif signed:
        then = ("A file for pandas.read_hdf, PyTables or a model loader still needs the user's yes first, as this skill's "
                "SKILL.md says. For any other kind, tell the user in one sentence that this file's contents weren't "
                "checked.")
    else:
        return None
    return ("This file is HDF5 or is named as HDF5, and this call didn't check what's in it. A sparse matrix stored with "
            "positions that don't fit its shape can corrupt memory once scipy uses it. %s%s"
            % ("Unpack it first. " if bare != name.lower() and not signed else "", then))


def _geo_file_link(link):
    """The match of link, with its name and any accession, or None for what is not a GEO file's address."""
    patterns = GEO_FILE_LINKS + GEO_COUNTS_LINKS
    return next(filter(None, (p.match(link) for p in patterns)), None) if isinstance(link, str) else None


def _is_gzip(path):
    with open(path, "rb") as file:
        return file.read(2) == b"\x1f\x8b"


def geo_download_files(links, max_bytes=GEO_FILE_MAX_BYTES):
    """GEO files by their links, as geo_get_series gives them or docs/ncbi_geo.md
    lists them (platform, dataset and MINiML files, RNA-seq counts), written to
    $CS_WORKDIR/.cache/geo-files in a Claude Science cell and to ./geo-files elsewhere,
    under their own names (a series' filelist.txt as {GSE}_filelist.txt), one
    at a time at the client's pace. A file already there is replaced only once
    the new one is whole. Costs 1 request for each distinct link. links is a
    list of at most 100, or one str; max_bytes is the most one file may hold
    (5 GiB unless said; with more, a request that fails is not tried again).
    Returns {n_requested, files: [{link, found, path, size_bytes, caution (only
    in a cloud chat, for an HDF5 file: how to open it)}] in the order given}; a link the site has no file for gives
    {link, found: False}, with a note where a counts link was answered with
    something other than a table. More than 100 links, none, or one that is not a GEO
    file's https address, or one named as a test file, which a test runner
    would run, raises ValueError before any request. A file over
    max_bytes raises and keeps nothing of it; the files before it stay. A request
    that fails raises, and its message says at which link the call stopped and
    which links before it the site has no file for."""
    links = _as_list(links)
    bad = [link for link in links if _geo_file_link(link) is None]
    if bad:
        raise ValueError("not a GEO file's https address, as geo_get_series gives them: "
                         f"{[str(link)[:200] for link in bad[:3]]!r}")
    runs = [link for link in links if GEO_RUN_UNASKED.search(link)]
    if runs:
        raise ValueError("not fetched, since a test runner would run a file so named: "
                         f"{[link[:200] for link in runs[:3]]!r}. Give the user the link instead.")
    links = list(dict.fromkeys(links))
    if not links:
        raise ValueError("links list is empty")
    if len(links) > GEO_FILES_MOST:
        raise ValueError(
            f"{len(links)} links, and one call fetches at most {GEO_FILES_MOST}: so many small files burden NCBI's file "
            "server. Take the series' own files instead (a GSE..._RAW.tar holds its samples' files in one request). If "
            "only single files will do and the user has not asked for that many, tell them how many and ask first.")
    # A download is an input, not a result: in a Claude Science cell it goes under the work folder's .cache, which no
    # run records, as the analysis skill asks. Cells start in the person's results folder.
    work = os.environ.get("CS_WORKDIR")
    folder = os.path.join(work, ".cache", GEO_FILE_FOLDER) if work else GEO_FILE_FOLDER
    if work:
        os.makedirs(os.path.dirname(folder), exist_ok=True)
    try:
        os.mkdir(folder)
    except FileExistsError:
        pass
    if not stat.S_ISDIR(os.lstat(folder).st_mode):
        raise RuntimeError(f"{folder} is not a plain folder: move it away and call again")
    files = []
    # A folder of this run's own: nothing can be waiting at its names, and a run killed here blocks no later one.
    with tempfile.TemporaryDirectory(dir=folder, prefix=".download-") as spare:
        for link in links:
            part = _geo_file_link(link)
            counts = part.re in GEO_COUNTS_LINKS
            site = GEO if counts else NCBI_FILES
            name = part["name"] if part["name"] != "filelist.txt" else part["accession"] + "_filelist.txt"
            fresh, to = os.path.join(spare, "file"), os.path.join(folder, name)
            try:
                # A file that may be over the default size is sent once: another try would fetch all of it again.
                site.follow(link, to=fresh, max_bytes=max_bytes,
                            attempts=1 if max_bytes > GEO_FILE_MAX_BYTES else None)
            except ClientError as error:
                if getattr(error, "status", None) == 404:
                    files.append({"link": link, "found": False})
                    continue
                # The client names the host alone, and whoever reads this must learn which link failed, so as not to
                # fetch the ones before it again, and which the site lacks, since the list of them is lost with the
                # return. Set on args, so that the error keeps its class and its fields.
                lacks = [f["link"] for f in files if not f["found"] and "note" not in f]
                unsure = [f["link"] for f in files if "note" in f]
                error.args = (f"stopped at file {len(files) + 1} of {len(links)}, {link!r}; those before it are done"
                              + (f", but the site has no file for {lacks!r}" if lacks else "")
                              + (f"; GEO gave no table for {unsure!r}, and may have none or be unavailable for now"
                                 if unsure else "") + f": {error}",)
                raise
            if counts and not _is_gzip(fresh):  # a web page can come with a 200
                files.append({"link": link, "found": False,
                              "note": "GEO did not answer with a table: it may have none, or be unavailable for now"})
                os.remove(fresh)
                continue
            caution = _geo_hdf5_caution(fresh, name)
            os.replace(fresh, to)
            files.append({"link": link, "found": True, "path": os.path.abspath(to),
                          "size_bytes": os.path.getsize(to), **({"caution": caution} if caution else {})})
    return {"n_requested": len(links), "files": files}

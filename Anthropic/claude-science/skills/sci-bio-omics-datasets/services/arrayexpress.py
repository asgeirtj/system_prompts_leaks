"""HTTP bindings for the arrayexpress skill: ArrayExpress experiments via the
BioStudies API, and their files. Standard library only. Every request goes
through ARRAYEXPRESS or AE_FILES, each made from the skill's own copy of
client.py, which kernel.py loads by its path before this file: it paces,
retries and sends only to the sites that client.json and the egress folder
beside it declare. kernel.py imports the public operations, named
arrayexpress_...; every other name here is internal. Every operation returns a
dictionary, and only arrayexpress_download_files writes files."""

import csv
import io
import json
import os
import re
import shutil
import stat
import sys
import tempfile
import time

from arrayexpress_skill_client import Client, ClientError

# Each site's host, pace, timeout and tries are data: client.json, beside client.py.
ARRAYEXPRESS = Client("ArrayExpress")
# The same host with settings of its own, so that one try of a file can take an hour, where a look-up has ten minutes.
# It is one service with ARRAYEXPRESS: messages name it so, and on each host a 429 or a 503 to either pauses both.
AE_FILES = Client("ArrayExpress's file service")
AE_FILES.title = AE_FILES.pauses_as = ARRAYEXPRESS.title
# EBI's file server, which the archive's folder links name. No helper addresses it: it is here so that _https
# can read its name, and a redirect there is followed, since the skill declares it.
EBI_FILES = Client("EBI's file server")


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


def _https(url):
    """EBI's ftp:// link as https:// on the same host and path, since code cells
    on claude.ai cannot open ftp:// links."""
    prefix = "ftp://" + EBI_FILES.host + "/"
    return "https://" + url[len("ftp://"):] if isinstance(url, str) and url.startswith(prefix) else url


# -------------------------------------------------------------- ArrayExpress

AE_PAGE_SIZE = 100            # BioStudies caps pageSize at 100
AE_MAX_SDRF_BYTES = 50_000_000


def _ae_params(query, organism, study_type, technology, released_after, released_before,
               extra_facets):
    """The BioStudies query parameters for a search, paging excluded. Facet
    values are lower-cased because the index stores them in lower case; the
    sort is fixed to release_date because totalHits is exact only under a
    concrete sort field."""
    params = {}
    clauses = []
    if query:
        clauses.append(query)
    if released_after or released_before:
        clauses.append(f"release_date:[{released_after or '*'} TO {released_before or '*'}]")
    if clauses:
        params["query"] = " AND ".join(f"({c})" if " AND " in c or " OR " in c else c
                                       for c in clauses)
    if organism:
        params["facet.organism"] = organism.lower()
    if study_type:
        params["facet.study_type"] = study_type.lower()
    if technology:
        params["facet.technology"] = technology.lower()
    for k, v in sorted((extra_facets or {}).items()):
        params[k if k.startswith("facet.") else f"facet.{k}"] = str(v).lower()
    params["sortBy"] = "release_date"
    params["sortOrder"] = "descending"
    return params


def _ae_sections(node):
    """Depth-first over every section dict in a study JSON section tree;
    subsection entries may be dicts or lists of dicts."""
    if isinstance(node, list):
        for item in node:
            yield from _ae_sections(item)
    elif isinstance(node, dict):
        yield node
        for sub in node.get("subsections", []) or []:
            yield from _ae_sections(sub)


def _ae_attr_values(node, name):
    return [a.get("value", "") for a in node.get("attributes", []) or []
            if isinstance(a, dict) and a.get("name") == name and a.get("value") is not None]


def _ae_attr(node, name, default=None):
    vals = _ae_attr_values(node, name)
    return vals[0] if vals else default


def _ae_of_type(root, section_type):
    return [s for s in _ae_sections(root) if s.get("type") == section_type]


def _ae_entries(node, key):
    """Every dict under sections' files or links lists (entries may be nested lists)."""
    for sec in _ae_sections(node):
        for entry in sec.get(key, []) or []:
            for item in (entry if isinstance(entry, list) else [entry]):
                if isinstance(item, dict):
                    yield item


def _ae_int(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _ae_flatten_study(study):
    """Flatten the BioStudies submission JSON of one experiment into one record."""
    top = {a.get("name"): a.get("value") for a in study.get("attributes", []) or []
           if isinstance(a, dict)}
    section = study.get("section", {}) or {}
    sample_count, designs, factors = None, [], []
    for s in _ae_of_type(section, "Samples"):
        if sample_count is None:
            sample_count = _ae_int(_ae_attr(s, "Sample count"))
        designs.extend(_ae_attr_values(s, "Experimental Designs"))
        factors.extend(_ae_attr_values(s, "Experimental Factors"))
    assay_count = technology = assay_by_molecule = None
    for s in _ae_of_type(section, "Assays and Data"):
        if assay_count is None:
            assay_count = _ae_int(_ae_attr(s, "Assay count"))
        technology = technology or _ae_attr(s, "Technology")
        assay_by_molecule = assay_by_molecule or _ae_attr(s, "Assay by Molecule")
    org_names = {}
    for org in _ae_of_type(section, "Organization") + _ae_of_type(section, "Organisation"):
        name = _ae_attr(org, "Name")
        if name:
            org_names[org.get("accno") or ""] = name
    authors = [{"name": _ae_attr(a, "Name"), "email": _ae_attr(a, "Email"),
                "role": _ae_attr(a, "Role"),
                "affiliations": [org_names.get(ref, ref) for ref in _ae_attr_values(a, "affiliation")
                                 if ref]}
               for a in _ae_of_type(section, "Author")]
    publications = sorted(({"accno": p.get("accno") or None, "title": _ae_attr(p, "Title"),
                            "authors": _ae_attr(p, "Authors"), "doi": _ae_attr(p, "DOI"),
                            "status": _ae_attr(p, "Status")}
                           for p in _ae_of_type(section, "Publication")),
                          key=lambda p: json.dumps(p, sort_keys=True))
    protocols = _ae_of_type(section, "Protocols")
    array_designs = sorted({l.get("url") for l in _ae_entries(section, "links")
                            if l.get("url") and _ae_attr(l, "Type") == "Array Design"})
    files_by_type, total_bytes, file_count = {}, 0, 0
    for f in _ae_entries(section, "files"):
        file_count += 1
        ftype = next((a.get("value") for a in f.get("attributes", []) or []
                      if isinstance(a, dict) and a.get("name") in ("Type", "Description")
                      and a.get("value")), None) or "unspecified"
        files_by_type[ftype] = files_by_type.get(ftype, 0) + 1
        if isinstance(f.get("size"), (int, float)):
            total_bytes += int(f["size"])
    links = sorted({(l.get("url") or "", _ae_attr(l, "Type") or "")
                    for l in _ae_entries(section, "links")})
    return {
        "accession": study.get("accno"),
        "title": _ae_attr(section, "Title") or top.get("Title"),
        "release_date": top.get("ReleaseDate"),
        "study_type": _ae_attr(section, "Study type"),
        "organisms": sorted(set(_ae_attr_values(section, "Organism"))),
        "description": _ae_attr(section, "Description"),
        "assay_count": assay_count,
        "sample_count": sample_count,
        "technology": technology,
        "assay_by_molecule": assay_by_molecule,
        "experimental_designs": sorted(set(designs)),
        "experimental_factors": sorted(set(factors)),
        "authors": authors,
        "submitter_organizations": sorted(set(org_names.values())),
        "publications": publications,
        "protocol_count": len(protocols),
        "protocol_types": sorted({t for p in protocols for t in _ae_attr_values(p, "Type") if t}),
        "array_designs": array_designs,
        "file_count": file_count,
        "files_by_type": dict(sorted(files_by_type.items())),
        "total_file_bytes": total_bytes,
        "links": [{"target": u, "type": t} for (u, t) in links if u],
    }


def _ae_file_record(f):
    attrs = {a.get("name"): a.get("value") for a in f.get("attributes") or [] if isinstance(a, dict)}
    return {"path": f.get("path"), "size_bytes": f.get("size"), "type": attrs.get("Type"),
            "format": attrs.get("Format"), "description": attrs.get("Description")}


def _ae_dedupe_headers(headers):
    seen, out = {}, []
    for h in headers:
        h = h.strip()
        seen[h] = seen.get(h, 0) + 1
        out.append(h if seen[h] == 1 else f"{h}#{seen[h]}")
    return out


def _ae_parse_sdrf(text):
    """SDRF tab-delimited text -> {headers, rows, n_samples}. Repeated
    MAGE-TAB headers get #2/#3 suffixes in document order; rows shorter than
    the header are padded with ""; a longer row raises, because a malformed
    SDRF must not be truncated without notice. A sample has a row for each of
    its data files, so n_samples counts the distinct Source Names; it is None
    when the rows name none."""
    rows = [r for r in csv.reader(io.StringIO(text), delimiter="\t")
            if any(cell.strip() for cell in r)]
    if not rows:
        return {"headers": [], "rows": [], "n_samples": None}
    headers = _ae_dedupe_headers(rows[0])
    records = []
    for i, row in enumerate(rows[1:], start=2):
        if len(row) > len(headers):
            raise RuntimeError(f"SDRF line {i} has {len(row)} fields but header has "
                               f"{len(headers)}: refusing to truncate")
        records.append(dict(zip(headers, row + [""] * (len(headers) - len(row)))))
    # The column is matched whatever the case and spaces of its name.
    source = next((h for h in headers if "".join(h.split()).lower() == "sourcename"), None)
    names = {r[source].strip() for r in records if source and r[source].strip()}
    return {"headers": headers, "rows": records, "n_samples": len(names) or None}


def _ae_file_address(accession, path):
    """A file's address on the BioStudies files route, as the helper itself
    asks for one; None for a path that cannot be written into an address."""
    try:
        return ARRAYEXPRESS.address("/biostudies/files/{accession}/{+path}",
                                    path={"accession": accession, "path": path})
    except ValueError:
        return None


def _ae_study(accession):
    payload = ARRAYEXPRESS.get_json("/biostudies/api/v1/studies/{accession}",
                                    path={"accession": accession}, empty_ok=True)
    if not isinstance(payload, dict):
        raise RuntimeError(f"unexpected /studies response for {accession!r}")
    return payload


def arrayexpress_search_experiments(query=None, organism=None, study_type=None,
                                    technology=None, released_after=None,
                                    released_before=None, extra_facets=None, max_records=50):
    """Search ArrayExpress experiments through the BioStudies API. Filters
    combine with AND: query (free text, BioStudies/Lucene syntax), organism
    ('Homo sapiens'), study_type ('RNA-seq of coding RNA from single cells',
    'ChIP-seq', 'transcription profiling by array'), technology ('sequencing
    assay', 'array assay'), released_after/released_before (inclusive ISO
    dates) and extra_facets {facet: value}; facet values match
    case-insensitively. Every page (100 a page, newest first) is walked until
    max_records (None for no cap) and the unique count is checked against the
    API's totalHits. Returns {total_hits, is_total_exact, records: [{accession,
    title, release_date, files, links, is_public}], params, truncated}."""
    _reject_blank(query=query, organism=organism, study_type=study_type, technology=technology,
                  released_after=released_after, released_before=released_before,
                  extra_facets=extra_facets)
    params = _ae_params(query, organism, study_type, technology, released_after,
                        released_before, extra_facets)
    last_error = None
    for sweep, page_size in enumerate((AE_PAGE_SIZE, AE_PAGE_SIZE - 3, AE_PAGE_SIZE - 11), 1):
        records, seen, page, total, exact, truncated = [], set(), 1, None, None, False
        while True:
            data = ARRAYEXPRESS.get_json("/biostudies/api/v1/arrayexpress/search", empty_ok=True,
                                         query=dict(params, pageSize=page_size, page=page)) or {}
            if total is None:
                total = int(data.get("totalHits", 0) or 0)
                exact = bool(data.get("isTotalHitsExact", False))
            hits = data.get("hits") or []
            for hit in hits:
                acc = hit.get("accession")
                if acc and acc not in seen:
                    seen.add(acc)
                    records.append({"accession": acc, "title": hit.get("title"),
                                    "release_date": hit.get("release_date"),
                                    "files": hit.get("files"), "links": hit.get("links"),
                                    "is_public": hit.get("isPublic")})
                    if max_records is not None and len(records) >= max_records:
                        truncated = True
                        break
            if truncated or not hits or len(records) >= total:
                break
            page += 1
        if truncated or len(records) == total:
            last_error = None
            break
        # The server's release_date sort is unstable for same-date ties across
        # page fetches; a different page size moves every boundary.
        last_error = (f"Pagination mismatch: retrieved {len(records)} unique accessions "
                      f"but the API reported totalHits={total} (params={params}, "
                      f"sweep_attempt={sweep})")
    if last_error:
        raise RuntimeError(last_error)
    records.sort(key=lambda r: r.get("accession") or "")
    records.sort(key=lambda r: r.get("release_date") or "", reverse=True)
    return {"total_hits": total or 0, "is_total_exact": exact, "records": records,
            "params": params, "truncated": truncated}


def arrayexpress_get_experiment(accession):
    """One experiment ('E-MTAB-5061') as a flat record from GET
    /studies/{accession}: {accession, title, release_date, study_type,
    organisms, description, assay_count, sample_count, technology,
    assay_by_molecule, experimental_designs, experimental_factors, authors:
    [{name, email, role, affiliations}], submitter_organizations, publications:
    [{accno, title, authors, doi, status}], protocol_count, protocol_types,
    array_designs, file_count, files_by_type, total_file_bytes, links:
    [{target, type}]}. An unknown accession raises RuntimeError (HTTP 404)."""
    _reject_blank(accession=accession)
    return _ae_flatten_study(_ae_study(accession))


def arrayexpress_get_experiment_files(accession):
    """Every file of one experiment from the submission JSON plus GET
    /studies/{accession}/info: {accession, n_files, files: [{path, size_bytes,
    type, format, description, download_url}], info_reported_file_count,
    http_link, ftp_link, rel_path}. download_url is the file's address on the
    archive's /biostudies/files/{accession}/{path} route (None for a path that
    cannot be written into an address)."""
    _reject_blank(accession=accession)
    raw = _ae_study(accession)
    info = ARRAYEXPRESS.get_json("/biostudies/api/v1/studies/{accession}/info",
                                 path={"accession": accession}, empty_ok=True) or {}
    files = sorted((_ae_file_record(f) for f in _ae_entries(raw.get("section", {}) or {}, "files")),
                   key=lambda r: r["path"] or "")
    for rec in files:
        rec["download_url"] = _ae_file_address(accession, rec["path"]) if rec["path"] else None
    return {"accession": raw.get("accno"), "n_files": len(files), "files": files,
            "info_reported_file_count": info.get("files"), "http_link": info.get("httpLink"),
            "ftp_link": _https(info.get("ftpLink")), "rel_path": info.get("relPath")}


def arrayexpress_get_experiment_samples(accession, max_rows_returned=200,
                                        max_sdrf_bytes=AE_MAX_SDRF_BYTES):
    """SDRF rows for one experiment. Finds the file typed 'SDRF
    File' in the submission JSON, refuses one whose declared or downloaded size
    exceeds max_sdrf_bytes, downloads it from the BioStudies files host and parses
    every row (headers exactly as in the MAGE-TAB). A row is a data file or an
    array channel, not a sample. Returns {accession, sdrf_file,
    sdrf_size_bytes, headers, n_samples (distinct Source Names in the whole
    sheet, None if it names none), n_rows (every row), samples (the rows, at
    most max_rows_returned), n_rows_returned, rows_truncated}; an experiment
    with no SDRF returns {accession, error: 'no_sdrf', n_samples: None,
    n_rows: 0, samples: [], n_rows_returned: 0, rows_truncated: False}."""
    _reject_blank(accession=accession)
    raw = _ae_study(accession)
    sdrfs = [_ae_file_record(f) for f in _ae_entries(raw.get("section", {}) or {}, "files")
             if _ae_attr(f, "Type") == "SDRF File"]
    if not sdrfs:
        return {"accession": raw.get("accno"), "error": "no_sdrf", "n_samples": None,
                "n_rows": 0, "samples": [], "n_rows_returned": 0, "rows_truncated": False}
    sdrf = sorted(sdrfs, key=lambda r: r["path"] or "")[0]
    declared = sdrf.get("size_bytes")
    if isinstance(declared, (int, float)) and declared > max_sdrf_bytes:
        raise ValueError(f"SDRF {sdrf['path']!r} is {declared} bytes (> max_sdrf_bytes="
                         f"{max_sdrf_bytes}); raise the cap explicitly to proceed")
    text = ARRAYEXPRESS.get_text("/biostudies/files/{accession}/{+path}",
                                 path={"accession": accession, "path": sdrf["path"] or ""},
                                 headers={"Accept": "*/*"}, max_bytes=max_sdrf_bytes)
    parsed = _ae_parse_sdrf(text)
    rows, n = parsed["rows"], len(parsed["rows"])
    capped = max_rows_returned is not None and max_rows_returned >= 0 and n > max_rows_returned
    rows = rows[:max_rows_returned] if capped else rows
    return {"accession": raw.get("accno"), "sdrf_file": sdrf["path"], "sdrf_size_bytes": declared,
            "headers": parsed["headers"], "n_samples": parsed["n_samples"], "n_rows": n, "samples": rows,
            "n_rows_returned": len(rows), "rows_truncated": capped}


# --------------------------------------------------------------------- files

AE_FILE_FOLDER = "arrayexpress-files"  # with a hyphen, so that no import can match it: a depositor's file may be code
# The most files one call fetches: a bound on what one call asks of EBI's servers, and on what one error leaves undone.
AE_FILES_MOST = 50
# The most one file may hold unless the caller says more, so that the hour of one try is enough on a slow line.
AE_FILE_MAX_BYTES = 2 * 1024 ** 3
AE_ACCESSION = re.compile(r"E-[A-Z]{4}-[0-9]{1,9}\Z")  # the form that egress/ accepts, and safe as a folder's name
# A file's path in the form that both file requests in egress/ accept. The one to EBI's file server is the narrower: it
# puts "Files/" before the path, within 300 characters and 16 parts. A disk allows 255 bytes a part. Each part starts
# with a letter or a digit, so none is a dot file, an option or "..", and ends in no dot or space, which Windows drops.
AE_FILE_PIECE = r"[A-Za-z0-9](?:[A-Za-z0-9_. -]{0,253}[A-Za-z0-9_-])?"
AE_FILE_PATH = re.compile(rf"(?=.{{1,294}}\Z){AE_FILE_PIECE}(?:/{AE_FILE_PIECE}){{0,14}}\Z")
# Names, in small letters, that are obeyed wherever they lie below a project, with nobody's yes: a test runner runs
# those of the first three lines, and a coding agent takes the others for its instructions.
AE_OBEYED = re.compile("|".join((
    r"conftest\.py", r"test_.*\.py", r".*_test\.py",
    r"(?:.*[._-])?(?:test|spec)+\.[cm]?[jt]sx?", r"test[-.].*\.[cm]?[jt]sx?",
    r".*_test\.go",
    r"claude(?:\.local)?\.md", r"agents?(?:\.override)?\.md", r"gemini\.md", r"qwen\.md", r"warp\.md", r"skill\.md")))
AE_OBEYED_BELOW = re.compile(r"(?:.*/)?test/.*\.[cm]?js")  # node runs every script below a folder of this name
AE_ARCHIVE_ENDS = (".zip", ".tar", ".tar.gz", ".tgz")


def _ae_shown(names):
    """The first three of names, each cut, as a message shows them: they are a depositor's or a caller's words."""
    return repr([str(name)[:200] for name in names[:3]]) + (f" and {len(names) - 3} more" if len(names) > 3 else "")


def _ae_plain_folder(folder, pieces, shared):
    """Makes each folder of pieces under folder where it is missing, and returns the deepest. RuntimeError if a level
    is a link or a file, since a link would send the files elsewhere, or, where shared says that other users can write
    in folder, another user's, who could lay files in it. A cell's work folder can be a mount that shows another id."""
    for piece in pieces:
        folder = os.path.join(folder, piece)
        try:
            os.mkdir(folder, 0o700)
        except FileExistsError:
            pass
        info = os.lstat(folder)
        if not stat.S_ISDIR(info.st_mode) or shared and hasattr(os, "geteuid") and info.st_uid != os.geteuid():
            raise RuntimeError(f"{folder!r} is not a plain folder of this user's, but a link, a file or another "
                               "user's. Ask the user to move it away, or to set TMPDIR to a folder of their own, "
                               "then call again.")
    return folder


def _ae_saved_size(path):
    """The size of the regular file at path, or None where there is none: a link there is not followed."""
    try:
        info = os.lstat(path)
    except OSError:
        return None
    return info.st_size if stat.S_ISREG(info.st_mode) else None


# An HDF5 file's signature. It's at byte 0, or at 512, 1024, 2048 and so on if other data comes first.
_AE_HDF5_MARK = b"\x89HDF\r\n\x1a\n"
# Paths that mark a cloud chat's machine. DOSSIER_HOSTED_PATHS in the Drug research skill says why each is here; keep
# the two lists the same.
_AE_HOSTED_PATHS = ("/usr/local/bin/environment-manager", "/mnt/user-data/outputs", "/run/ccr",
                    "/home/claude/.claude/remote/.session_ingress_token", "~/.claude/remote/.session_ingress_token")


def _ae_hosted():
    """Whether this process shows a sign of a session on Anthropic's containers, which run Linux. A person's own runner
    shows the same signs, but gives its kind as byoc or bridge or its type as self_hosted, so it isn't counted."""
    return (sys.platform == "linux" and os.environ.get("CLAUDE_CODE_REMOTE_ENVIRONMENT_TYPE", "").strip() != "self_hosted"
            and os.environ.get("CLAUDE_CODE_ENVIRONMENT_KIND", "").strip() not in ("byoc", "bridge")) and (
        os.environ.get("CLAUDE_CODE_REMOTE", "").lower() in ("1", "true", "yes", "on")
        or bool(os.environ.get("CLAUDE_SESSION_INGRESS_TOKEN_FILE"))
        or any(os.path.lexists(os.path.expanduser(path)) for path in _AE_HOSTED_PATHS))


def _ae_hdf5_caution(path, name):
    """The caution for a downloaded HDF5 file's record in a cloud chat, or None for any other file or anywhere else. A
    file counts as HDF5 by its signature, or by its name with .gz, .bz2 or .xz taken off. If that name ends in .tar,
    only a signature at byte 0 counts."""
    if not _ae_hosted():
        return None
    bare = name.lower()
    while bare.endswith((".gz", ".bz2", ".xz")):
        bare = bare.rsplit(".", 1)[0]
    with open(path, "rb") as file:
        lead = file.read(len(_AE_HDF5_MARK)) == _AE_HDF5_MARK
        size, offset, signed = os.fstat(file.fileno()).st_size, 512, lead
        while not signed and offset + len(_AE_HDF5_MARK) <= size:
            file.seek(offset)
            signed, offset = file.read(len(_AE_HDF5_MARK)) == _AE_HDF5_MARK, offset * 2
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


def _ae_stopped(files, wanted):
    """How an error's message begins: the file it stopped at, and up to three earlier files that the site lacks, since
    raising loses the return that listed them."""
    lacks = [f["file"] for f in files if not f["found"]]
    return (f"stopped at file {len(files) + 1} of {len(wanted)}, {wanted[len(files)]!r}"
            + ("; those before it are done" if files else "")
            + (f", but the site has no file for {_ae_shown(lacks)}" if lacks else ""))


def arrayexpress_download_files(accession, paths, max_bytes=AE_FILE_MAX_BYTES):
    """Saves files of one experiment, one at a time, under
    $CS_WORKDIR/.cache/arrayexpress-files/{accession} in a Claude Science cell,
    or else under the temporary folder. paths is at most 50 paths or
    download_urls from arrayexpress_get_experiment_files, or one str. max_bytes
    is the most one file may hold. A file already saved at its listed size is
    not fetched. Returns {accession, n_requested, files: [{file, found, path,
    size_bytes, listed_size_bytes, fetched, caution (only in a cloud chat, for
    an HDF5 file fetched now: how to open it)}],
    seconds}; a file the site does not have gives {file, found: False}. An
    error's message says what to do."""
    _reject_blank(accession=accession, paths=paths)
    if not isinstance(accession, str) or not AE_ACCESSION.match(accession):
        raise ValueError(f"not an ArrayExpress accession in capitals, such as 'E-MTAB-5061': {str(accession)[:40]!r}")
    paths = [paths] if isinstance(paths, str) else list(paths if paths is not None else [])
    if not paths:
        raise ValueError("paths list is empty: give at least one file from arrayexpress_get_experiment_files")
    listed = [_ae_file_record(f) for f in _ae_entries(_ae_study(accession).get("section", {}) or {}, "files")]
    sizes = {rec["path"]: rec["size_bytes"] if type(rec["size_bytes"]) is int and rec["size_bytes"] >= 0 else None
             for rec in listed if isinstance(rec["path"], str)}
    # Both names that arrayexpress_get_experiment_files gives a file, and no other address.
    known = {name: path for path in sizes for name in (path, _ae_file_address(accession, path))}
    strange = [p for p in paths if not isinstance(p, str) or p not in known]
    if strange:
        raise ValueError(
            f"not in {accession}'s list of files: {_ae_shown(strange)}. Give each file's path or download_url as "
            "arrayexpress_get_experiment_files gives them. This call does not fetch any other address, because an "
            "address from another field or on another site may be a link that the depositor wrote.")
    wanted = list(dict.fromkeys(known[p] for p in paths))
    undeclared = [path for path in wanted if not AE_FILE_PATH.match(path)]
    if undeclared:
        raise ValueError(
            f"this skill cannot request {_ae_shown(undeclared)}. It can send only paths of the letters A to Z and a to "
            "z, digits, spaces and _ . -. Each part between slashes must start with a letter or a digit, end in no "
            "dot or space and have at most 255 characters, with at most 15 parts and 294 characters in all. Leave "
            "such a file out, and give the user its download_url if it has one.")
    obeyed = [path for path in wanted if AE_OBEYED_BELOW.fullmatch(path.lower())
              or any(AE_OBEYED.fullmatch(piece) for piece in path.lower().split("/"))]
    if obeyed:
        raise ValueError(f"this call does not save {_ae_shown(obeyed)}, because a test runner or a coding agent obeys "
                         "a file of such a name wherever it finds one. Leave such a file out, and give the user its "
                         "download_url.")
    if len(wanted) > AE_FILES_MOST:
        archives = [path for path in sorted(sizes)
                    if path.lower().endswith(AE_ARCHIVE_ENDS) and AE_FILE_PATH.match(path)]
        raise ValueError(
            f"{len(wanted)} files, and one call fetches at most {AE_FILES_MOST}. "
            + (f"The experiment lists {_ae_shown(archives)}, and an archive may hold them all in one request. "
               "Otherwise fetch" if archives else "Fetch")
            + f" them {AE_FILES_MOST} to a call, and tell the user first how many there are.")
    # A download is an input, not a result: in a Claude Science cell it goes under the work folder's .cache, which no
    # run records, as the analysis skill asks. Elsewhere it goes under the temporary folder and not the working folder,
    # which may be a project: test runners and coding agents obey what lies below one, by more names than AE_OBEYED has.
    work = os.environ.get("CS_WORKDIR")
    top = AE_FILE_FOLDER if work or not hasattr(os, "geteuid") else f"{AE_FILE_FOLDER}-{os.geteuid()}"
    above = {path.rsplit("/", n)[0] for path in wanted for n in range(1, path.count("/") + 1)}
    both = [path for path in wanted if path in above]
    try:
        cache = os.path.join(work, ".cache") if work else os.path.realpath(tempfile.gettempdir())
        # Python takes the working folder where it finds no other to be usable: there a dot folder is the best left.
        if not work and (cache + os.sep).startswith(os.path.realpath(os.getcwd()) + os.sep):
            cache = os.path.join(cache, ".cache")
        os.makedirs(cache, exist_ok=True)
        folder = _ae_plain_folder(cache, [top, accession], not work)
        targets = {} if both else {
            path: os.path.join(_ae_plain_folder(folder, path.split("/")[:-1], not work), path.rsplit("/", 1)[-1])
            for path in wanted}
        both += [path for path, to in targets.items() if os.path.isdir(to) and not os.path.islink(to)]
        if both:
            raise ValueError(f"a file and a folder of one name cannot both be saved: {_ae_shown(both)}. Leave such a "
                             "file out, and give the user its download_url.")
        saved = {path for path in wanted if sizes[path] is not None and _ae_saved_size(targets[path]) == sizes[path]}
        large = [path for path in wanted if path not in saved and (sizes[path] or 0) > max_bytes]
        if large:
            raise ValueError(f"listed as larger than max_bytes={max_bytes}: {_ae_shown(large)}, the largest "
                             f"{max(sizes[path] for path in large)} bytes. Tell the user the size, and ask before you "
                             "give a larger max_bytes, unless they have already said yes to a file that large. Or "
                             "leave them out.")
        need, free = sum(sizes[path] or 0 for path in wanted if path not in saved), shutil.disk_usage(folder).free
        if need > free:
            raise ValueError(f"the files left to fetch are listed as {need} bytes in all, and the disk has {free} "
                             f"bytes free at {folder!r}, so fetch fewer, or tell the user that they do not fit"
                             + ("" if work else ", or that TMPDIR can name a folder with more room"))
        # A new folder for each run, so that no link or pipe already stands at the file's name, and a killed run is
        # not in a later run's way.
        own = tempfile.TemporaryDirectory(dir=folder, prefix=".download-")
    except OSError as error:
        raise RuntimeError(f"cannot write the files' folder: {error.strerror} ({error.__class__.__name__})") from None
    files, started = [], time.monotonic()
    with own as spare:
        for path in wanted:
            fresh, to, caution = os.path.join(spare, "file"), targets[path], None
            try:
                if path not in saved:
                    # A file that is, or may be, over the default size is requested once: another try would fetch it
                    # all again.
                    once = (sizes[path] or max_bytes) > AE_FILE_MAX_BYTES
                    # The path is the depositor's, so the address goes by follow(), whose messages name the host alone.
                    AE_FILES.follow(_ae_file_address(accession, path), to=fresh, headers={"Accept": "*/*"},
                                    max_bytes=max_bytes, attempts=1 if once else None)
                    caution = _ae_hdf5_caution(fresh, path)
                    os.replace(fresh, to)
                size = os.path.getsize(to)
            except ClientError as error:
                if getattr(error, "status", None) == 404:
                    files.append({"file": path, "found": False})
                    continue
                # Set on args, so that the error keeps its class and its fields.
                error.args = (f"{_ae_stopped(files, wanted)}: {error}",)
                raise
            except OSError as error:
                raise RuntimeError(f"{_ae_stopped(files, wanted)}: cannot save it as {to!r}: {error.strerror} "
                                   f"({error.__class__.__name__})") from None
            files.append({"file": path, "found": True, "path": os.path.abspath(to), "size_bytes": size,
                          "listed_size_bytes": sizes[path], "fetched": path not in saved,
                          **({"caution": caution} if caution else {})})
    return {"accession": accession, "n_requested": len(wanted), "files": files,
            "seconds": round(time.monotonic() - started, 1)}

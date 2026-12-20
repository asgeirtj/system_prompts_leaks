"""HTTP bindings for this skill: MetaboLights studies. Standard library
only. Every request goes through METABOLIGHTS, made from the skill's own copy
of client.py, which kernel.py loads by its path before this file: it paces,
retries and sends only to the site that client.json and the egress folder
beside it declare. kernel.py imports the four public operations
(metabolights_list_studies, metabolights_get_studies,
metabolights_get_study_files, metabolights_search_data_files); every other name
here is internal. Every operation returns a dictionary and writes no file."""

import fnmatch
import re

from metabolights_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
METABOLIGHTS = Client("MetaboLights")


def _reject_blank(**named):
    """The blank-input guard: a provided but blank string,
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


# -------------------------------------------------------------- MetaboLights

MTBLS_RE = re.compile(r"^MTBLS\d+$")
MTBLS_NUM_RE = re.compile(r"(\d+)")


def _mtbls_sort_key(acc):
    m = MTBLS_NUM_RE.search(acc)
    return (int(m.group(1)) if m else 1 << 60, acc)


def _mtbls_accession(accession):
    acc = str(accession).strip().upper()
    if not MTBLS_RE.match(acc):
        raise ValueError(f"not a MetaboLights accession: {acc!r}")
    return acc


def _mtbls_str(value):
    if value is None:
        return None
    s = str(value).strip()
    return s or None


def _mtbls_study_record(payload):
    """The /studies/public/study/{acc} ISA payload -> one flat study record."""
    content = payload.get("content") if isinstance(payload, dict) else None
    if not isinstance(content, dict):
        raise RuntimeError("payload has no 'content' object: not a public-study response")
    organisms = sorted(({"organism": _mtbls_str(o.get("organismName")),
                         "organism_part": _mtbls_str(o.get("organismPart"))}
                        for o in content.get("organism") or [] if isinstance(o, dict)
                        and (_mtbls_str(o.get("organismName")) or _mtbls_str(o.get("organismPart")))),
                       key=lambda o: (o["organism"] or "", o["organism_part"] or ""))
    assays = sorted(({"assay_number": a.get("assayNumber"),
                      "measurement": _mtbls_str(a.get("measurement")),
                      "technology": _mtbls_str(a.get("technology")),
                      "platform": _mtbls_str(a.get("platform")),
                      "filename": _mtbls_str(a.get("fileName"))}
                     for a in content.get("assays") or [] if isinstance(a, dict)),
                    key=lambda a: (a["assay_number"] if a["assay_number"] is not None else 0,
                                   a["filename"] or ""))
    protocols = [{"name": _mtbls_str(p.get("name")), "description": _mtbls_str(p.get("description"))}
                 for p in content.get("protocols") or [] if isinstance(p, dict)
                 and (_mtbls_str(p.get("name")) or _mtbls_str(p.get("description")))]
    derived = content.get("derivedData") or {}
    return {
        "accession": _mtbls_str(content.get("studyIdentifier")),
        "title": _mtbls_str(content.get("title")),
        "description": _mtbls_str(content.get("studyDescription")) or _mtbls_str(content.get("description")),
        "study_status": _mtbls_str(content.get("studyStatus")),
        "release_year": derived.get("releaseYear"),
        "submission_year": derived.get("submissionYear"),
        "organisms": organisms,
        "organism_names": sorted({o["organism"] for o in organisms if o["organism"]}),
        "assays": assays,
        "assay_count": len(assays),
        "technologies": sorted({a["technology"] for a in assays if a["technology"]}),
        "factors": sorted({_mtbls_str(f.get("name")) for f in content.get("factors") or []
                           if isinstance(f, dict) and _mtbls_str(f.get("name"))}),
        "descriptors": sorted({_mtbls_str(d.get("description"))
                               for d in content.get("descriptors") or []
                               if isinstance(d, dict) and _mtbls_str(d.get("description"))}),
        "sample_count": len((content.get("sampleTable") or {}).get("data") or []),
        "protocols": protocols,
    }


def _mtbls_sample_table(table, max_rows):
    """The ISA sampleTable block ({fields: {'i~name': {index, header}}, data:
    [rows]}) -> header-keyed row dicts, capped at max_rows with a flag."""
    table = table or {}
    fields = sorted((f for f in (table.get("fields") or {}).values()
                     if isinstance(f, dict) and "index" in f), key=lambda f: f["index"])
    headers = [str(f.get("header") or f"column_{f['index']}") for f in fields]
    data = table.get("data") or []
    capped = max_rows is not None and max_rows >= 0 and len(data) > max_rows
    rows = [dict(zip(headers, list(r) + [""] * (len(headers) - len(r))))
            for r in (data[:max_rows] if capped else data)]
    return {"headers": headers, "rows": rows, "n_rows_total": len(data), "rows_truncated": capped}


def metabolights_list_studies():
    """Every public MetaboLights study accession from GET /studies:
    {accessions (MTBLS1, MTBLS2, ... in numeric order), count,
    reported_count (the API's own 'studies' field)}. MetaboLights has no
    server-side study search."""
    payload = METABOLIGHTS.get_json("/metabolights/ws/studies", empty_ok=True) or {}
    accessions = sorted({str(a).strip().upper() for a in payload.get("content") or []
                         if _mtbls_str(a)}, key=_mtbls_sort_key)
    return {"accessions": accessions, "count": len(accessions),
            "reported_count": payload.get("studies")}


def metabolights_get_studies(accessions, include_samples=False, max_sample_rows_returned=200):
    """Structured metadata for MetaboLights studies from GET
    /studies/public/study/{MTBLS}, one request per accession (de-duplicated,
    upper-cased, numeric order). Each record: {accession, title, description,
    study_status, release_year, submission_year, organisms: [{organism,
    organism_part}], organism_names, assays: [{assay_number, measurement,
    technology, platform, filename}], assay_count, technologies, factors,
    descriptors, sample_count, protocols: [{name, description}]} and, with
    include_samples, sample_table: {headers, rows (at most
    max_sample_rows_returned), n_rows_total, rows_truncated}. Private,
    withdrawn or unknown accessions (HTTP 401, 403, 404), and any that cannot
    go in a URL path, are listed in not_found. When none can be sent, raises
    ValueError for one of them. Returns {n_requested, records, not_found}."""
    accessions = _as_list(accessions)
    _reject_blank(accessions=accessions)
    unique = sorted({str(a).strip().upper() for a in accessions}, key=_mtbls_sort_key)
    records, not_found, refused = [], [], []
    for acc in unique:
        # 401, 403 and 404 are answers: a private, withdrawn or unknown accession. A 403 in a network proxy's
        # words is not: the client raises for it before it looks at ok.
        try:
            r = METABOLIGHTS.send("GET", "/metabolights/ws/studies/public/study/{accession}", path={"accession": acc},
                                  headers={"Accept": "application/json"}, ok=(200, 401, 403, 404))
        except ValueError as refusal:  # client.py refuses an ID that cannot go in a URL path, before sending
            not_found.append(acc)
            refused.append(refusal)
            continue
        payload = r.json(empty_ok=True) if r.status == 200 else None
        if payload is None:
            not_found.append(acc)
            continue
        record = _mtbls_study_record(payload)
        if include_samples:
            record["sample_table"] = _mtbls_sample_table(
                (payload.get("content") or {}).get("sampleTable"), max_sample_rows_returned)
        records.append(record)
    if refused and len(refused) == len(unique):
        raise refused[0]
    return {"n_requested": len(unique), "records": records, "not_found": not_found}


def metabolights_search_data_files(accession, pattern=None):
    """Glob search over one study's raw-data folder (the FILES tree): GET
    /studies/{MTBLS}/public-data-files?search_pattern=&file_match=true&
    folder_match=false. pattern is a filename glob ('*.mzML', '*.raw',
    '*.zip'), applied by the server and re-checked here; None lists every
    data file. Returns {accession, pattern, file_match, folder_match, files
    (relative 'FILES/...' paths, sorted), n_files}."""
    acc = _mtbls_accession(accession)
    _reject_blank(pattern=pattern)
    params = {"file_match": "true", "folder_match": "false"}
    if pattern is not None:
        params["search_pattern"] = pattern
    payload = METABOLIGHTS.get_json("/metabolights/ws/studies/{accession}/public-data-files",
                                    path={"accession": acc}, query=params, empty_ok=True)
    names = sorted(e["name"] for e in (payload or {}).get("files") or []
                   if isinstance(e, dict) and e.get("name"))
    if pattern is not None:
        bad = [n for n in names if not fnmatch.fnmatch(n.rsplit("/", 1)[-1], pattern)]
        if bad:
            raise RuntimeError(f"server returned {len(bad)} entries not matching pattern "
                               f"{pattern!r} (first: {bad[0][:200]!r}); upstream pattern semantics "
                               "may have changed")
    return {"accession": acc, "pattern": pattern, "file_match": True, "folder_match": False,
            "files": names, "n_files": len(names)}


def metabolights_get_study_files(accession, include_data_files=True):
    """File inventory for one public study: GET /studies/{MTBLS}/files?
    include_raw_data=true for the top-level study folder, plus (unless
    include_data_files is False) the recursive FILES listing that
    metabolights_search_data_files returns. Returns {accession,
    latest_version, study_folder: [{file, type, status, directory}],
    n_study_folder_entries, metadata_files, data_files?, n_data_files?};
    volatile timestamps are dropped."""
    acc = _mtbls_accession(accession)
    payload = METABOLIGHTS.get_json("/metabolights/ws/studies/{accession}/files", path={"accession": acc},
                                    query={"include_raw_data": "true"}, empty_ok=True)
    entries = sorted(({"file": e.get("file"), "type": e.get("type"), "status": e.get("status"),
                       "directory": bool(e.get("directory"))}
                      for e in (payload or {}).get("study") or [] if isinstance(e, dict)),
                     key=lambda e: (not e["directory"], e["file"] or ""))
    record = {"accession": acc, "latest_version": (payload or {}).get("latest"),
              "study_folder": entries, "n_study_folder_entries": len(entries),
              "metadata_files": sorted(e["file"] for e in entries
                                       if (e["type"] or "").startswith("metadata") and e["file"])}
    if include_data_files:
        data = metabolights_search_data_files(acc)
        record["data_files"] = data["files"]
        record["n_data_files"] = data["n_files"]
    return record

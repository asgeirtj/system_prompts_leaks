"""HTTP bindings for this skill: PRIDE proteomics projects. Standard
library only. Every request goes through PRIDE, made from the skill's own copy
of client.py, which kernel.py loads by its path before this file: it paces,
retries and sends only to the site that client.json and the egress folder
beside it declare. kernel.py imports the four public operations
(pride_search_projects, pride_get_projects, pride_search_project_proteins,
pride_find_projects_for_protein); every other name here is internal. Every
operation returns a dictionary and writes no file."""

import re

from pride_skill_client import Client, Joined

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
PRIDE = Client("PRIDE")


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


# --------------------------------------------------------------------- PRIDE

PRIDE_PAGE_SIZE = 100
PRIDE_MAX_PAGES = 200          # safety stop for any walk: 200 x 100 records
PRIDE_FILTER_FIELDS = (("organism", "organisms"), ("instrument", "instruments"),
                       ("disease", "diseases"))
PRIDE_REF_RE = re.compile(r"^(?P<line>.*?)--pubMed:(?P<pm>[^-]*)--doi:\s*(?P<doi>.*)$", re.S)


def _pride_filter(spec):
    """The filter's items, "field==value" each, in the order they are sent; None for none."""
    parts = [f"{field}=={spec[key]}" for key, field in PRIDE_FILTER_FIELDS if spec.get(key)]
    parts += [f"{field}=={value}" for field, value in (spec.get("extra_filters") or {}).items()
              if value]
    return parts or None


def _pride_names(values):
    out = set()
    for v in values or []:
        name = (v.get("name") or "") if isinstance(v, dict) else (str(v) if v is not None else "")
        name = name.strip()
        if name:
            out.add(name)
    return sorted(out)


def _pride_people(values):
    out = set()
    for v in values or []:
        if isinstance(v, dict):
            name = (v.get("name") or "").strip() or " ".join(
                x for x in [(v.get("firstName") or "").strip(), (v.get("lastName") or "").strip()]
                if x)
        else:
            name = str(v).strip()
        if name:
            out.add(name)
    return sorted(out)


def _pride_doi(doi):
    if doi is None:
        return None
    d = str(doi).strip()
    if not d or d.lower() in ("null", "none"):
        return None
    d = re.sub(r"^https?://(dx\.)?doi\.org/", "", d, flags=re.I)
    d = re.sub(r"^doi:\s*", "", d, flags=re.I)
    return d.lower() or None


def _pride_pubmed(pm):
    s = "" if pm is None else str(pm).strip()
    if not s or s.lower() in ("null", "none", "0"):
        return None
    try:
        return int(s)
    except ValueError:
        return None


def _pride_references(values):
    refs = []
    for v in values or []:
        if isinstance(v, dict):
            refs.append({"pubmed_id": _pride_pubmed(v.get("pubmedID")),
                         "doi": _pride_doi(v.get("doi")),
                         "reference_line": (v.get("referenceLine") or "").strip()})
            continue
        m = PRIDE_REF_RE.match(str(v))
        if m:
            refs.append({"pubmed_id": _pride_pubmed(m.group("pm")), "doi": _pride_doi(m.group("doi")),
                         "reference_line": m.group("line").strip()})
        else:
            refs.append({"pubmed_id": None, "doi": None, "reference_line": str(v).strip()})
    refs.sort(key=lambda r: (r["pubmed_id"] or 0, r["doi"] or "", r["reference_line"]))
    return refs


def _pride_record(raw, source):
    """One /search/projects item (source 'search') or /projects/{acc} body
    (source 'detail') -> the shared project record shape."""
    parts_key = "organismsPart" if source == "search" else "organismParts"
    return {
        "accession": raw.get("accession"),
        "title": (raw.get("title") or "").strip(),
        "organisms": _pride_names(raw.get("organisms")),
        "organism_parts": _pride_names(raw.get(parts_key)),
        "diseases": _pride_names(raw.get("diseases")),
        "instruments": _pride_names(raw.get("instruments")),
        "experiment_types": _pride_names(raw.get("experimentTypes")),
        "softwares": _pride_names(raw.get("softwares")),
        "quantification_methods": _pride_names(raw.get("quantificationMethods")),
        "keywords": _pride_names(raw.get("keywords")),
        "project_tags": _pride_names(raw.get("projectTags")),
        "submission_date": str(raw["submissionDate"])[:10] if raw.get("submissionDate") else None,
        "publication_date": str(raw["publicationDate"])[:10] if raw.get("publicationDate") else None,
        "submitters": _pride_people(raw.get("submitters")),
        "lab_pis": _pride_people(raw.get("labPIs")),
        "affiliations": _pride_names(raw.get("affiliations")),
        "references": _pride_references(raw.get("references")),
        "source": source,
    }


def pride_search_projects(keyword=None, organism=None, instrument=None, disease=None,
                          extra_filters=None, max_records_returned=50):
    """Search PRIDE Archive projects: GET /search/projects with keyword (free
    text) and a filter string built from organism, instrument, disease and
    extra_filters {field: value}, which take PRIDE's exact facet strings
    ('Homo sapiens (human)', 'Orbitrap Fusion Lumos', 'Covid-19',
    {'experimentTypes': 'Shotgun proteomics'}). Pages of 100, sorted by
    accession, are walked up to ceil(max_records_returned / 100) pages; the
    total comes from the total_records response header. Returns {spec, filter,
    api_total, records: [{accession, title, organisms, organism_parts,
    diseases, instruments, experiment_types, softwares,
    quantification_methods, keywords, project_tags, submission_date,
    publication_date, submitters, lab_pis, affiliations, references:
    [{pubmed_id, doi, reference_line}], source}] (at most
    max_records_returned), complete, pages_fetched, n_records_returned,
    records_truncated}."""
    _reject_blank(keyword=keyword, organism=organism, instrument=instrument, disease=disease,
                  extra_filters=extra_filters)
    spec = {k: v for k, v in (("keyword", keyword), ("organism", organism),
                              ("instrument", instrument), ("disease", disease),
                              ("extra_filters", extra_filters)) if v}
    params = {"pageSize": PRIDE_PAGE_SIZE, "sortFields": "accession", "sortDirection": "ASC"}
    if keyword:
        params["keyword"] = keyword.strip()
    filt = _pride_filter(spec)
    if filt:
        params["filter"] = Joined(filt)  # one value: each item escaped by itself, the commas between them bare
    cap = max_records_returned
    max_pages = min(PRIDE_MAX_PAGES, max(1, -(-cap // PRIDE_PAGE_SIZE))) if cap is not None else PRIDE_MAX_PAGES
    records, api_total, page, pages, complete = {}, None, 0, 0, False
    while page < max_pages:
        r = PRIDE.send("GET", "/pride/ws/archive/v2/search/projects", query=dict(params, page=page),
                       headers={"Accept": "application/json"})
        pages += 1
        if api_total is None and r.headers.get("total_records") is not None:
            # The header is the site's own words: quoted and cut when it is not a number.
            total = r.headers.get("total_records")
            try:
                api_total = int(total)
            except ValueError:
                raise RuntimeError("the total_records response header is not a number: "
                                   f"{repr(total)[:60]}") from None
        items = r.json(empty_ok=True) or []
        for raw in items:
            if isinstance(raw, dict):
                rec = _pride_record(raw, "search")
                records[rec["accession"]] = rec
        if len(items) < PRIDE_PAGE_SIZE:
            complete = True
            break
        page += 1
    if not complete and api_total is not None and len(records) == api_total:
        complete = True
    ordered = [records[a] for a in sorted(records, key=lambda a: a or "")]
    if complete and api_total is not None and len(ordered) != api_total:
        raise RuntimeError(f"retrieved {len(ordered)} unique projects but API reported "
                           f"total_records={repr(api_total)[:60]} (spec={spec!r})")
    capped = cap is not None and cap >= 0 and len(ordered) > cap
    out = ordered[:cap] if capped else ordered
    return {"spec": spec, "filter": ",".join(filt) if filt else None, "api_total": api_total, "records": out,
            "complete": complete, "pages_fetched": pages, "n_records_returned": len(out),
            "records_truncated": capped or not complete}


def pride_get_projects(accessions):
    """Full metadata for PRIDE projects by accession ('PXD010154'): GET
    /projects/{accession} each, sorted and de-duplicated. Records have the
    pride_search_projects shape with source 'detail'; HTTP 404 accessions,
    and any that cannot go in a URL path, are listed in not_found. When none
    can be sent, raises ValueError for one of them. Returns {n_requested,
    records, not_found}."""
    accessions = _as_list(accessions)
    _reject_blank(accessions=accessions)
    records, not_found, refused = [], [], []
    for acc in sorted({str(a).strip() for a in accessions}):
        try:
            r = PRIDE.send("GET", "/pride/ws/archive/v2/projects/{accession}", path={"accession": acc},
                           headers={"Accept": "application/json"}, ok=(200, 404))
        except ValueError as refusal:  # client.py refuses an ID that cannot go in a URL path, before sending
            not_found.append(acc)
            refused.append(refusal)
            continue
        raw = None if r.status == 404 else r.json(empty_ok=True)
        if raw is None:
            not_found.append(acc)
        else:
            records.append(_pride_record(raw, "detail"))
    if refused and len(refused) == len(records) + len(not_found):
        raise refused[0]
    return {"n_requested": len(records) + len(not_found), "records": records,
            "not_found": not_found}


def pride_search_project_proteins(project_accession, keyword=None):
    """Protein rows of one PRIDE affinity-proteomics (PAD) project: GET
    /pride-ap/search/proteins?projectAccession=&keyword=&pageSize=100&page=,
    paged until a short page. keyword filters server-side on accession, gene
    or protein name. Mass-spectrometry (PXD) projects return n_proteins 0,
    which is not an error. Returns {project_accession, keyword, n_proteins,
    proteins: [{protein_accession, protein_name, gene, project_count}] sorted
    by protein accession, complete (False only when the listing ran past 200
    pages of 100; narrow with keyword)}."""
    _reject_blank(project_accession=project_accession, keyword=keyword)
    proteins, complete = [], False
    for page in range(PRIDE_MAX_PAGES):
        params = {"projectAccession": project_accession, "pageSize": PRIDE_PAGE_SIZE, "page": page}
        if keyword is not None:
            params["keyword"] = keyword
        rows = PRIDE.get_json("/pride/ws/archive/v2/pride-ap/search/proteins", query=params,
                              empty_ok=True) or []
        proteins.extend({"protein_accession": r.get("proteinAccession"),
                         "protein_name": r.get("proteinName"), "gene": r.get("gene"),
                         "project_count": r.get("projectCount")}
                        for r in rows if isinstance(r, dict))
        if len(rows) < PRIDE_PAGE_SIZE:
            complete = True
            break
    proteins.sort(key=lambda p: p["protein_accession"] or "")
    return {"project_accession": project_accession, "keyword": keyword,
            "n_proteins": len(proteins), "proteins": proteins, "complete": complete}


def pride_find_projects_for_protein(protein_accession):
    """PRIDE mass-spectrometry projects whose identifications include a
    protein: GET /proteins/search?accession= with a UniProt accession
    ('P04637'). PRIDE's protein index covers only part of its projects, so
    n_projects can be too low. Returns {query_accession, n_records, records:
    [{protein_accession, n_projects, projects (sorted PXD accessions)}]}."""
    _reject_blank(protein_accession=protein_accession)
    rows = PRIDE.get_json("/pride/ws/archive/v2/proteins/search", query={"accession": protein_accession},
                          empty_ok=True)
    records = sorted(({"protein_accession": r.get("proteinAccession"),
                       "n_projects": len(r.get("projects") or []),
                       "projects": sorted(r.get("projects") or [])}
                      for r in rows or [] if isinstance(r, dict)),
                     key=lambda r: r["protein_accession"] or "")
    return {"query_accession": protein_accession, "n_records": len(records), "records": records}

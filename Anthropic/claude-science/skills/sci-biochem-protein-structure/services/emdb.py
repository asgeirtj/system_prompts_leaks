"""HTTP bindings for this skill: EMDB entry metadata and search. Standard
library only. Every request goes through EMDB, made from the skill's own copy
of client.py, which kernel.py loads by its path before this file: it paces,
retries and sends only to the site that client.json and the egress folder
beside it declare. kernel.py imports the four public operations
(emdb_get_entries, emdb_search_entries, emdb_get_entry_section,
emdb_get_validation); every other name here is internal. Metadata and
identifiers only: no map is downloaded."""

import csv
import io

from emdb_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
EMDB = Client("EMDB")
# What an entry or analysis GET hands EMDB.send: JSON is asked for; a 404 comes back as an answer.
EMDB_SEND = {"headers": {"Accept": "application/json"}, "ok": (200, 404)}


def _reject_blank(**named):
    """The blank-input guard: a provided but
    blank string, or a blank entry in a list, never reaches an upstream."""
    bad = []
    for name, value in named.items():
        if isinstance(value, str) and not value.strip():
            bad.append(name)
        elif isinstance(value, (list, tuple)):
            bad.extend(f"{name}[{i}]" for i, v in enumerate(value)
                       if isinstance(v, str) and not v.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty")


def _as_list(value):
    if value is None:
        return []
    if isinstance(value, (str, int)):
        return [value]
    return list(value)


# ---------------------------------------------------------------------- EMDB

EMDB_SEARCH_FIELDS = ("emdb_id,title,resolution,structure_determination_method,"
                      "fitted_pdbs,current_status,release_date")
EMDB_PAGE_ROWS = 200
EMDB_SECTIONS = ("publications", "map", "sample", "imaging")
EMDB_VALIDATION_BLOCKS = (
    "recommended_contour_level",
    "predicated_contour_level",
    "rawmap_contour_level",
    "model_map_ratio",
    "model_volume",
    "mask_volume",
    "surfaces",
    "surface_ratio",
    "feature_assessment",
    "relion_mask_coverage",
)


def _emdb_id(value):
    """'EMD-1234', 'emd-1234' or '1234' -> 'EMD-1234'."""
    s = str(value).strip().upper()
    if s.startswith("EMD-"):
        s = s[4:]
    if not s.isdigit():
        raise ValueError(f"not a valid EMDB accession: {value!r}")
    return "EMD-" + s


def _emdb_entry(emdb_id):
    """GET /emdb/api/entry/{emdb_id}; None on HTTP 404."""
    r = EMDB.send("GET", "/emdb/api/entry/{emdb_id}", path={"emdb_id": emdb_id}, **EMDB_SEND)
    return None if r.status == 404 else r.json()


def _emdb_analysis(emdb_id):
    """GET /emdb/api/analysis/{emdb_id}; None on HTTP 404."""
    r = EMDB.send("GET", "/emdb/api/analysis/{emdb_id}", path={"emdb_id": emdb_id}, **EMDB_SEND)
    return None if r.status == 404 else r.json()


def _emdb_records(emdb_ids, fetch, extract):
    _reject_blank(emdb_ids=_as_list(emdb_ids))
    ids = [_emdb_id(i) for i in _as_list(emdb_ids)]
    records = []
    for emdb_id in ids:
        payload = fetch(emdb_id)
        if payload is None:
            rec = {"emdb_id": emdb_id, "error": "not_found"}
            if fetch is _emdb_analysis:
                rec = {"emdb_id": emdb_id, "has_validation_analysis": False, "error": "not_found"}
            records.append(rec)
        else:
            records.append(extract(payload, emdb_id))
    return records


def _value_of(node):
    """EMDB fields are often {'valueOf_': x, 'units': u}; unwrap to x."""
    if isinstance(node, dict) and "valueOf_" in node:
        return node["valueOf_"]
    return node


def _as_float(value):
    if value is None or value == "":
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _date_only(value):
    if not value:
        return None
    return str(value)[:10]


def _listify(node):
    if node is None:
        return []
    if isinstance(node, list):
        return node
    return [node]


def _unit_value(node):
    if isinstance(node, dict):
        return {"value": _as_float(node.get("valueOf_"))
                if node.get("valueOf_") not in (None, "") else None,
                "units": node.get("units")}
    return {"value": _as_float(node), "units": None}


def _emdb_year(value):
    """A citation's year as a number, None when it has none. The value is the
    site's own, so when it is not a number the message quotes and cuts it."""
    if value in (None, ""):
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        raise RuntimeError(f"a citation's year is not a number: {repr(value)[:60]}") from None


def _emdb_citation_inner(node):
    """The citation payload sits under one type key, e.g. {"citation_type": {...}}."""
    if not isinstance(node, dict) or not node:
        return None
    if "external_references" in node or "author" in node:
        return node
    first_val = next(iter(node.values()), None)
    return first_val if isinstance(first_val, dict) else None


def _emdb_entry_record(entry, emdb_id=None):
    admin = entry.get("admin") or {}
    xref = entry.get("crossreferences") or {}
    sample = entry.get("sample") or {}
    map_block = entry.get("map") or {}
    status_node = admin.get("current_status") or {}
    status_code = _value_of(status_node.get("code")) if status_node else None

    def accessions(name):
        return sorted({str(item["entry"]) for item in _listify((admin.get(name) or {}).get("entry"))
                       if isinstance(item, dict) and item.get("entry")})

    key_dates = admin.get("key_dates") or {}
    sd_list = (entry.get("structure_determination_list") or {}).get("structure_determination") or []
    sd = sd_list[0] if sd_list else {}
    resolution = None
    resolution_method = None
    image_processing = _listify(sd.get("image_processing"))
    if image_processing:
        final = (image_processing[0] or {}).get("final_reconstruction") or {}
        res_node = final.get("resolution")
        if res_node is not None:
            resolution = _as_float(_value_of(res_node))
        resolution_method = final.get("resolution_method")
    macromolecules = [str(_value_of((m or {}).get("name")))
                      for m in _listify((sample.get("macromolecule_list") or {}).get("macromolecule") or [])
                      if _value_of((m or {}).get("name"))]
    supramolecules = [str(_value_of((s or {}).get("name")))
                      for s in _listify((sample.get("supramolecule_list") or {}).get("supramolecule") or [])
                      if _value_of((s or {}).get("name"))]
    fitted = sorted({str(ref["pdb_id"]).lower()
                     for ref in _listify((xref.get("pdb_list") or {}).get("pdb_reference"))
                     if isinstance(ref, dict) and ref.get("pdb_id")})
    citation = {"title": None, "journal": None, "year": None, "published": None,
                "doi": None, "pmid": None, "first_author": None, "author_count": 0}
    inner = _emdb_citation_inner((xref.get("citation_list") or {}).get("primary_citation") or {})
    if inner:
        citation["title"] = (inner.get("title") or "").strip() or None
        citation["journal"] = inner.get("journal_abbreviation") or inner.get("journal")
        citation["year"] = _emdb_year(inner.get("year"))
        citation["published"] = bool(inner.get("published")) if inner.get("published") is not None else None
        names = [str(_value_of(a)) for a in _listify(inner.get("author")) if _value_of(a)]
        citation["author_count"] = len(names)
        citation["first_author"] = names[0] if names else None
        for ref in _listify(inner.get("external_references")):
            if not isinstance(ref, dict):
                continue
            ref_type = (ref.get("type_") or "").upper()
            val = str(_value_of(ref) or "")
            if ref_type == "DOI" and citation["doi"] is None:
                citation["doi"] = val[4:] if val.lower().startswith("doi:") else val
            elif ref_type == "PUBMED" and citation["pmid"] is None:
                citation["pmid"] = val
    dims = map_block.get("dimensions") or {}
    spacing = map_block.get("pixel_spacing") or {}

    def axis(name):
        node = spacing.get(name) or {}
        return {"value": _as_float(_value_of(node)),
                "units": node.get("units") if isinstance(node, dict) else None}

    return {
        "emdb_id": entry.get("emdb_id"),
        "title": admin.get("title"),
        "status": status_code,
        "is_obsolete": status_code == "OBS",
        "superseded_by": accessions("superseded_by_list"),
        "obsolete_list": accessions("obsolete_list"),
        "obsolete_date": _date_only(key_dates.get("obsolete")),
        "method": sd.get("method"),
        "aggregation_state": sd.get("aggregation_state"),
        "resolution_angstrom": resolution,
        "resolution_method": resolution_method,
        "deposition_date": _date_only(key_dates.get("deposition")),
        "header_release_date": _date_only(key_dates.get("header_release")),
        "map_release_date": _date_only(key_dates.get("map_release")),
        "update_date": _date_only(key_dates.get("update")),
        "sample_name": _value_of(sample.get("name")) if sample.get("name") else None,
        "macromolecule_names": macromolecules,
        "supramolecule_names": supramolecules,
        "fitted_pdb_ids": fitted,
        "has_fitted_model": bool(fitted),
        "citation": citation,
        "map": {
            "file": map_block.get("file"),
            "size_kbytes": map_block.get("size_kbytes"),
            "dimensions": {"col": dims.get("col"), "row": dims.get("row"), "sec": dims.get("sec")},
            "voxel_size_angstrom": {"x": axis("x"), "y": axis("y"), "z": axis("z")},
        },
    }


def _emdb_publications(entry, emdb_id=None):
    cit_list = (entry.get("crossreferences") or {}).get("citation_list") or {}

    def one(node):
        inner = _emdb_citation_inner(node)
        if inner is None:
            return None
        authors = []
        for a in _listify(inner.get("author")):
            name = _value_of(a)
            if name:
                authors.append({"name": str(name), "order": a.get("order") if isinstance(a, dict) else None})
        authors.sort(key=lambda x: (x["order"] is None, x["order"]))
        refs = {"doi": None, "pmid": None, "issn": None, "csd": None}
        for ref in _listify(inner.get("external_references")):
            if not isinstance(ref, dict):
                continue
            ref_type = (ref.get("type_") or "").upper()
            val = str(_value_of(ref) or "")
            if ref_type == "DOI":
                refs["doi"] = val[4:] if val.lower().startswith("doi:") else val
            elif ref_type == "PUBMED":
                refs["pmid"] = val
            elif ref_type == "ISSN":
                refs["issn"] = val
            elif ref_type == "CSD":
                refs["csd"] = val
        year = inner.get("year")
        return {
            "title": (inner.get("title") or "").strip() or None,
            "authors": authors,
            "journal": inner.get("journal_abbreviation") or inner.get("journal"),
            "journal_full": inner.get("journal"),
            "volume": inner.get("volume"),
            "first_page": inner.get("first_page"),
            "last_page": inner.get("last_page"),
            "year": _emdb_year(year),
            "country": inner.get("country"),
            "published": bool(inner.get("published")) if inner.get("published") is not None else None,
            "external_references": refs,
        }

    secondary = []
    for key, node in cit_list.items():
        if key == "primary_citation":
            continue
        for item in _listify(node):
            rec = one(item)
            if rec:
                secondary.append(rec)
    return {"emdb_id": entry.get("emdb_id"),
            "primary_citation": one(cit_list.get("primary_citation")),
            "secondary_citations": secondary}


def _emdb_map_info(entry, emdb_id=None):
    m = entry.get("map") or {}
    dims = m.get("dimensions") or {}
    origin = m.get("origin") or {}
    spacing = m.get("spacing") or {}
    axis = m.get("axis_order") or {}
    pixel = m.get("pixel_spacing") or {}
    cell = m.get("cell") or {}
    stats = m.get("statistics") or {}
    contours = [{"level": _as_float(c.get("level")),
                 "primary": bool(c.get("primary")) if c.get("primary") is not None else None,
                 "source": c.get("source")}
                for c in _listify((m.get("contour_list") or {}).get("contour")) if isinstance(c, dict)]
    sym = m.get("symmetry") or {}
    return {
        "emdb_id": entry.get("emdb_id"),
        "file": m.get("file"),
        "format": m.get("format"),
        "size_kbytes": m.get("size_kbytes"),
        "data_type": m.get("data_type"),
        "dimensions": {"col": dims.get("col"), "row": dims.get("row"), "sec": dims.get("sec")},
        "origin": {"col": origin.get("col"), "row": origin.get("row"), "sec": origin.get("sec")},
        "spacing": {"x": spacing.get("x"), "y": spacing.get("y"), "z": spacing.get("z")},
        "axis_order": {"fast": axis.get("fast"), "medium": axis.get("medium"), "slow": axis.get("slow")},
        "pixel_spacing_angstrom": {ax: _unit_value(pixel.get(ax) or {}) for ax in ("x", "y", "z")},
        "cell": {k: _unit_value(cell.get(k) or {}) for k in ("a", "b", "c", "alpha", "beta", "gamma")},
        "statistics": {"minimum": _as_float(stats.get("minimum")), "maximum": _as_float(stats.get("maximum")),
                       "average": _as_float(stats.get("average")), "std": _as_float(stats.get("std"))},
        "contour_levels": contours,
        "space_group": _value_of(sym.get("space_group")) if sym else None,
        "label": m.get("label"),
    }


def _emdb_sample_info(entry, emdb_id=None):
    sample = entry.get("sample") or {}

    def weight(node):
        if not isinstance(node, dict):
            return None
        out = {}
        if node.get("theoretical") is not None:
            out["theoretical"] = _unit_value(node.get("theoretical"))
        if node.get("experimental") is not None:
            out["experimental"] = _unit_value(node.get("experimental"))
        return out or None

    def source(node):
        if not isinstance(node, dict):
            return None
        organism = node.get("organism")
        return {"organism": str(_value_of(organism)) if organism else None,
                "ncbi_taxid": organism.get("ncbi") if isinstance(organism, dict) else None}

    macromolecules = []
    for m in _listify((sample.get("macromolecule_list") or {}).get("macromolecule")):
        if not isinstance(m, dict):
            continue
        ext_refs = [{"type": ref.get("type_"), "id": str(_value_of(ref) or "") or None}
                    for ref in _listify((m.get("sequence") or {}).get("external_references"))
                    if isinstance(ref, dict)]
        macromolecules.append({
            "id": m.get("macromolecule_id"),
            "type": m.get("instance_type"),
            "name": str(_value_of(m.get("name")) or "") or None,
            "molecular_weight": weight(m.get("molecular_weight")),
            "number_of_copies": m.get("number_of_copies"),
            "ec_number": [str(_value_of(e)) for e in _listify(m.get("ec_number")) if _value_of(e)],
            "enantiomer": m.get("enantiomer"),
            "natural_source": source(m.get("natural_source")),
            "recombinant_expression": bool(m.get("recombinant_expression"))
            if m.get("recombinant_expression") is not None else None,
            "sequence_external_references": ext_refs,
        })
    supramolecules = []
    for s in _listify((sample.get("supramolecule_list") or {}).get("supramolecule")):
        if not isinstance(s, dict):
            continue
        mlist = s.get("macromolecule_list") or {}
        supramolecules.append({
            "id": s.get("supramolecule_id"),
            "type": s.get("instance_type"),
            "name": str(_value_of(s.get("name")) or "") or None,
            "parent": s.get("parent"),
            "molecular_weight": weight(s.get("molecular_weight")),
            "natural_source": [source(n) for n in _listify(s.get("natural_source")) if isinstance(n, dict)],
            "macromolecule_ids": list(_listify(mlist.get("macromolecule_id")))
            or _listify(mlist.get("macromolecule")),
        })
    return {"emdb_id": entry.get("emdb_id"),
            "name": str(_value_of(sample.get("name")) or "") or None,
            "macromolecules": macromolecules,
            "supramolecules": supramolecules}


def _emdb_imaging_info(entry, emdb_id=None):
    sd_list = (entry.get("structure_determination_list") or {}).get("structure_determination") or []
    sd = sd_list[0] if sd_list else {}
    sessions = []
    for mic in _listify((sd.get("microscopy_list") or {}).get("microscopy")):
        if not isinstance(mic, dict):
            continue
        recordings = []
        for rec in _listify((mic.get("image_recording_list") or {}).get("image_recording")):
            if not isinstance(rec, dict):
                continue
            recordings.append({
                "id": rec.get("image_recording_id"),
                "detector": str(_value_of(rec.get("film_or_detector_model")) or "") or None,
                "average_electron_dose_per_image": _unit_value(rec.get("average_electron_dose_per_image") or {}),
                "number_real_images": rec.get("number_real_images"),
                "average_exposure_time": _unit_value(rec.get("average_exposure_time") or {}),
            })
        sessions.append({
            "id": mic.get("microscopy_id"),
            "type": mic.get("instance_type"),
            "microscope": mic.get("microscope"),
            "acceleration_voltage": _unit_value(mic.get("acceleration_voltage") or {}),
            "electron_source": mic.get("electron_source"),
            "illumination_mode": mic.get("illumination_mode"),
            "imaging_mode": mic.get("imaging_mode"),
            "nominal_cs": _unit_value(mic.get("nominal_cs") or {}),
            "nominal_defocus_min": _unit_value(mic.get("nominal_defocus_min") or {}),
            "nominal_defocus_max": _unit_value(mic.get("nominal_defocus_max") or {}),
            "nominal_magnification": _as_float(_value_of(mic.get("nominal_magnification"))),
            "specimen_holder_model": mic.get("specimen_holder_model"),
            "cooling_holder_cryogen": mic.get("cooling_holder_cryogen"),
            "image_recordings": recordings,
        })
    preparations = []
    for prep in _listify((sd.get("specimen_preparation_list") or {}).get("specimen_preparation")):
        if not isinstance(prep, dict):
            continue
        buffer = prep.get("buffer") or {}
        grid = prep.get("grid") or {}
        vit = prep.get("vitrification") or {}
        preparations.append({
            "id": prep.get("preparation_id"),
            "type": prep.get("instance_type"),
            "buffer": {"ph": _as_float(buffer.get("ph")), "details": buffer.get("details")} if buffer else None,
            "grid": {"material": grid.get("material"), "mesh": grid.get("mesh"), "model": grid.get("model"),
                     "pretreatment": (grid.get("pretreatment") or {}).get("type_")} if grid else None,
            "vitrification": {"cryogen_name": vit.get("cryogen_name"), "instrument": vit.get("instrument"),
                              "chamber_humidity": _unit_value(vit.get("chamber_humidity") or {}),
                              "chamber_temperature": _unit_value(vit.get("chamber_temperature") or {})}
            if vit else None,
        })
    return {"emdb_id": entry.get("emdb_id"), "method": sd.get("method"),
            "microscopy": sessions, "specimen_preparations": preparations}


def _emdb_validation_record(payload, emdb_id):
    num = emdb_id.split("-", 1)[-1]
    inner = payload.get(num) or {}
    res_node = inner.get("resolution") or {}
    q = inner.get("qscore")
    ai = inner.get("atom_inclusion_by_level")
    record = {
        "emdb_id": "EMD-" + num,
        "has_validation_analysis": bool(inner),
        "resolution_angstrom": _as_float(res_node.get("value")) if isinstance(res_node, dict) else None,
        "qscore_average": _as_float(q.get("allmodels_average_qscore")) if isinstance(q, dict) else None,
        "atom_inclusion_average": _as_float(ai.get("average_ai_allmodels")) if isinstance(ai, dict) else None,
        "available_blocks": sorted(inner.keys()),
    }
    for block in EMDB_VALIDATION_BLOCKS:
        record[block] = inner.get(block) if isinstance(inner.get(block), dict) else None
    return record


EMDB_EXTRACTORS = {"publications": _emdb_publications, "map": _emdb_map_info,
                   "sample": _emdb_sample_info, "imaging": _emdb_imaging_info}


def _emd_sort_key(emdb_id):
    try:
        return int(str(emdb_id).upper().replace("EMD-", ""))
    except ValueError:
        return 1 << 60


def emdb_get_entries(emdb_ids):
    """Headline metadata for EMDB entries ('EMD-1234', 'emd-1234' or '1234'),
    one GET /entry/{id} each. Returns {n_requested, records}; each record has
    emdb_id, title, status, is_obsolete, superseded_by (EMDB's
    superseded_by_list), obsolete_list, obsolete_date, method
    (singleParticle, helical, tomography, subtomogramAveraging,
    electronCrystallography), aggregation_state, resolution_angstrom (None
    when none is reported) and resolution_method, deposition_date,
    header_release_date, map_release_date, update_date, sample_name,
    macromolecule_names, supramolecule_names, fitted_pdb_ids (lower case, []
    when no model is fitted), has_fitted_model, citation {title, journal, year,
    published, doi, pmid, first_author, author_count} and map {file,
    size_kbytes, dimensions {col,row,sec}, voxel_size_angstrom {x,y,z: {value,
    units}}}. An unknown accession yields {emdb_id, error: "not_found"} in its
    place; a malformed one raises ValueError before any request."""
    ids = _as_list(emdb_ids)
    return {"n_requested": len(ids), "records": _emdb_records(ids, _emdb_entry, _emdb_entry_record)}


def emdb_search_entries(query, max_rows=1000):
    """Search EMDB with a Solr query, e.g. 'title:"apoferritin" AND resolution:[0
    TO 1.5]', 'structure_determination_method:"singleParticle"',
    'current_status:"REL" AND release_date:[2024-01-01T00:00:00Z TO *]'.
    One GET /facet/{query}?field=current_status gives num_found_released (the
    service's count of released matches); then GET /search/{query} is walked in
    CSV pages of 200 until a short page or max_rows rows. The search route also
    returns obsoleted (OBS) entries, which the facet count excludes. Returns
    {query, num_found_released, rows_retrieved, rows_by_status {REL: n, OBS:
    n}, released_complete (True iff REL rows == num_found_released), records
    [{emdb_id, title, resolution, structure_determination_method, fitted_pdbs,
    current_status, release_date} as the CSV gives them, sorted by accession
    number], max_rows}."""
    _reject_blank(query=query)
    counts = (EMDB.get_json("/emdb/api/facet/{query}", path={"query": query},
                            query={"field": "current_status"}) or {}).get("current_status") or {}
    released = int(sum(counts.values()))
    rows = []
    page = 1
    while len(rows) < max_rows:
        text = EMDB.send("GET", "/emdb/api/search/{query}", path={"query": query},
                         query={"rows": str(EMDB_PAGE_ROWS), "page": str(page), "fl": EMDB_SEARCH_FIELDS},
                         headers={"Accept": "text/csv"}).text()
        batch = [dict(r) for r in csv.DictReader(io.StringIO(text))] if text.strip() else []
        if not batch:
            break
        rows.extend(batch)
        if len(batch) < EMDB_PAGE_ROWS:
            break
        page += 1
    seen = set()
    unique = []
    for row in rows:
        key = row.get("emdb_id")
        if key in seen:
            continue
        seen.add(key)
        unique.append(row)
    unique.sort(key=lambda r: _emd_sort_key(r.get("emdb_id", "")))
    status_counts = {}
    for row in unique:
        k = row.get("current_status") or "UNKNOWN"
        status_counts[k] = status_counts.get(k, 0) + 1
    return {
        "query": query,
        "num_found_released": released,
        "rows_retrieved": len(unique),
        "rows_by_status": dict(sorted(status_counts.items())),
        "released_complete": status_counts.get("REL", 0) == released,
        "records": unique,
        "max_rows": max_rows,
    }


def emdb_get_entry_section(emdb_ids, section):
    """One detailed section per entry from the same /entry/{id} document:
    'publications' (primary_citation and secondary_citations, each {title,
    authors [{name, order}], journal, journal_full, volume, first_page,
    last_page, year, country, published, external_references {doi, pmid, issn,
    csd}}); 'map' (file, format, size_kbytes, data_type, dimensions, origin,
    spacing, axis_order, pixel_spacing_angstrom, cell, statistics,
    contour_levels, space_group, label); 'sample' (name, macromolecules [{id,
    type, name, molecular_weight, number_of_copies, ec_number, enantiomer,
    natural_source {organism, ncbi_taxid}, recombinant_expression,
    sequence_external_references}], supramolecules [...], whose natural_source
    is a list); 'imaging' (method,
    microscopy [one per session: microscope, acceleration_voltage,
    electron_source, illumination_mode, imaging_mode, nominal_cs,
    nominal_defocus_min/max, nominal_magnification, specimen_holder_model,
    cooling_holder_cryogen, image_recordings], specimen_preparations [{buffer,
    grid, vitrification}]). Returns {n_requested, section, records}; unknown
    accessions yield {emdb_id, error: "not_found"}."""
    if section not in EMDB_EXTRACTORS:
        raise ValueError(f"unknown section {section!r}; expected one of {sorted(EMDB_EXTRACTORS)}")
    ids = _as_list(emdb_ids)
    return {"n_requested": len(ids), "section": section,
            "records": _emdb_records(ids, _emdb_entry, EMDB_EXTRACTORS[section])}


def emdb_get_validation(emdb_ids):
    """Numeric validation metrics per entry from GET /analysis/{id}: returns
    {n_requested, records [{emdb_id, has_validation_analysis,
    resolution_angstrom, qscore_average, atom_inclusion_average,
    available_blocks (every key the service returned), and the blocks
    recommended_contour_level, predicated_contour_level, rawmap_contour_level,
    model_map_ratio, model_volume, mask_volume, surfaces, surface_ratio,
    feature_assessment, relion_mask_coverage as the service gives them or
    None}]}. Sparse payloads give explicit None values; an entry with no
    analysis gives {emdb_id, has_validation_analysis: False, error:
    "not_found"}."""
    ids = _as_list(emdb_ids)
    return {"n_requested": len(ids), "records": _emdb_records(ids, _emdb_analysis, _emdb_validation_record)}

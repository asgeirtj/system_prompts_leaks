"""HTTP bindings for this skill: Complex Portal complexes. Standard library
only. Every request goes through COMPLEXPORTAL, made from the skill's own copy
of client.py, which kernel.py loads by its path before this file: it paces,
retries and sends only to the site that client.json and the egress folder
beside it declare. kernel.py imports the two public operations
(complexportal_get_complexes, complexportal_search_by_participant); every other
name here is internal. Metadata and identifiers only."""

import re

from complex_portal_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
COMPLEXPORTAL = Client("Complex Portal")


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


# ------------------------------------------------------------ Complex Portal

COMPLEXPORTAL_PAGE_SIZE = 50
COMPLEXPORTAL_LAST_FIRST = 100000  # the largest first the declared-sites file takes
_STOICH_RE = re.compile(r"minValue:\s*(\d+)\s*,\s*maxValue:\s*(\d+)")
_CPX_NUM_RE = re.compile(r"CPX-(\d+)$")


def _split_species(raw):
    """'Homo sapiens; 9606' -> ('Homo sapiens', 9606)."""
    if not raw:
        return (None, None)
    if ";" in raw:
        name, _, tax = raw.rpartition(";")
        try:
            return (name.strip(), int(tax.strip()))
        except ValueError:
            return (raw.strip(), None)
    return (raw.strip(), None)


def _stoichiometry(raw):
    m = _STOICH_RE.search(raw) if raw else None
    return (int(m.group(1)), int(m.group(2))) if m else (None, None)


def _cpx_sort_key(ac):
    m = _CPX_NUM_RE.match(ac or "")
    return (0, int(m.group(1))) if m else (1, ac or "")


def _cpx_complex(raw):
    species_name, taxid = _split_species(raw.get("species"))
    participants = []
    for p in raw.get("participants") or []:
        smin, smax = _stoichiometry(p.get("stochiometry"))
        participants.append({
            "identifier": p.get("identifier"),
            "name": p.get("name"),
            "description": p.get("description"),
            "interactor_type": p.get("interactorType"),
            "interactor_type_mi": p.get("interactorTypeMI"),
            "biological_role": p.get("bioRole"),
            "biological_role_mi": p.get("bioRoleMI"),
            "stoichiometry_min": smin,
            "stoichiometry_max": smax,
            "stoichiometry_raw": p.get("stochiometry"),
        })
    participants.sort(key=lambda p: (p.get("interactor_type") or "", p.get("identifier") or "",
                                     p.get("name") or ""))
    go_annotations = []
    cross_references = []
    for x in raw.get("crossReferences") or []:
        db = (x.get("database") or "").strip()
        if db.lower() == "gene ontology":
            go_annotations.append({"go_id": x.get("identifier"), "aspect": x.get("qualifier"),
                                   "term": x.get("description")})
        else:
            cross_references.append({"database": db, "identifier": x.get("identifier"),
                                     "qualifier": x.get("qualifier"), "description": x.get("description")})
    go_annotations.sort(key=lambda g: (g.get("go_id") or "", g.get("aspect") or ""))
    cross_references.sort(key=lambda x: (x.get("database") or "", x.get("identifier") or "",
                                         x.get("qualifier") or ""))
    ev = raw.get("evidenceType") or {}
    return {
        "complex_ac": raw.get("complexAc"),
        "intact_ac": raw.get("ac"),
        "name": raw.get("name"),
        "systematic_name": raw.get("systematicName"),
        "synonyms": sorted(raw.get("synonyms") or []),
        "species_name": species_name,
        "taxid": taxid,
        "predicted_complex": raw.get("predictedComplex"),
        "evidence": {"eco_code": ev.get("identifier"), "description": ev.get("description"),
                     "confidence_score": ev.get("confidenceScore")},
        "participants": participants,
        "go_annotations": go_annotations,
        "cross_references": cross_references,
        "functions": list(raw.get("functions") or []),
        "complex_assemblies": list(raw.get("complexAssemblies") or []),
        "release_dates": sorted(raw.get("releaseDates") or []),
    }


def _cpx_search_element(raw):
    species_name, taxid = _split_species(raw.get("organismName"))
    interactors = sorted(
        ({"identifier": i.get("identifier"), "name": i.get("name"),
          "interactor_type": i.get("interactorType"), "stoichiometry_raw": i.get("stochiometry")}
         for i in raw.get("interactors") or []),
        key=lambda i: (i.get("interactor_type") or "", i.get("identifier") or ""))
    return {"complex_ac": raw.get("complexAC"), "name": raw.get("complexName"),
            "species_name": species_name, "taxid": taxid,
            "predicted_complex": raw.get("predictedComplex"), "interactors": interactors}


def complexportal_get_complexes(complex_acs):
    """Curated Complex Portal records by CPX accession, one GET /complex/{ac}
    each after de-duplication, in input order. Returns {records [{complex_ac,
    intact_ac, name, systematic_name, synonyms, species_name, taxid,
    predicted_complex, evidence {eco_code, description, confidence_score},
    participants [{identifier, name, description, interactor_type,
    interactor_type_mi, biological_role, biological_role_mi,
    stoichiometry_min, stoichiometry_max, stoichiometry_raw}], go_annotations
    [{go_id, aspect, term}], cross_references [{database, identifier,
    qualifier, description}], functions, complex_assemblies, release_dates}],
    not_found [accessions the service did not know, or that cannot go in a
    URL path], n_requested}. When none can be sent, raises ValueError for one
    of them."""
    acs = _as_list(complex_acs)
    _reject_blank(complex_acs=acs)
    ordered = list(dict.fromkeys(str(a).strip() for a in acs))
    records = []
    not_found = []
    refused = []
    for ac in ordered:
        # A 404 is the service's answer for an accession it does not know.
        try:
            r = COMPLEXPORTAL.send("GET", "/intact/complex-ws/complex/{complex_ac}",
                                   path={"complex_ac": ac},
                                   headers={"Accept": "application/json"}, ok=(200, 404))
        except ValueError as refusal:  # client.py refuses an ID that cannot go in a URL path, before sending
            not_found.append(ac)
            refused.append(refusal)
            continue
        if r.status == 404:
            not_found.append(ac)
        else:
            records.append(_cpx_complex(r.json()))
    if refused and len(refused) == len(ordered):
        raise refused[0]
    return {"records": records, "not_found": not_found, "n_requested": len(acs)}


def complexportal_search_by_participant(accession, participants_only=True):
    """Complexes containing a molecule, by participant accession (UniProt such
    as 'P04637', ChEBI, RNAcentral). participants_only=True sends the Solr
    query pxref:"<accession>", so only complexes with the molecule as a curated
    participant match; False sends the bare accession, which also matches free
    text and over-reports. Every page of 50 is fetched from GET
    /search/{query}?format=json&first=&number=50 and the count is checked
    against the service's totalNumberOfResults (RuntimeError on a mismatch, on
    a total that is no whole number, and when the pages outrun the first
    page's total or the last page the declared-sites file takes).
    Returns {query_accession, solr_query, total_reported, total_retrieved,
    complexes [{complex_ac, name, species_name, taxid, predicted_complex,
    interactors [{identifier, name, interactor_type, stoichiometry_raw}]}
    sorted by CPX number]}; fetch full records with complexportal_get_complexes."""
    _reject_blank(accession=accession)
    accession = str(accession).strip()
    query = f'pxref:"{accession}"' if participants_only else accession
    elements = []
    first = 0
    total = None
    pages, most_pages, per_page = 0, None, 1
    while True:
        pages += 1
        page = COMPLEXPORTAL.get_json("/intact/complex-ws/search/{query}", path={"query": query},
                                      query={"format": "json", "first": first,
                                             "number": COMPLEXPORTAL_PAGE_SIZE})
        total = page.get("totalNumberOfResults", 0)
        if isinstance(total, bool) or not isinstance(total, int):
            # The total is the site's own value: cut and quoted.
            raise RuntimeError(f"totalNumberOfResults for {query!r} is not a whole number: "
                               f"{repr(total)[:60]}")
        batch = page.get("elements") or []
        if most_pages is None:
            # The ceiling is the FIRST page's, so that a total that grows cannot move it.
            per_page = max(len(batch), 1)
            most_pages = total // per_page + 2
        elements.extend(batch)
        first += len(batch)
        if first >= total or not batch:
            break
        if pages + 1 > most_pages or first > COMPLEXPORTAL_LAST_FIRST:
            raise RuntimeError(f"pagination walk for {query!r} is still going at page {pages + 1} "
                               f"for {total} declared results at {per_page} a page; stopping")
    if total is not None and len(elements) != total:
        raise RuntimeError(f"pagination mismatch for {query!r}: retrieved {len(elements)} of {total}")
    records = sorted((_cpx_search_element(e) for e in elements),
                     key=lambda r: _cpx_sort_key(r.get("complex_ac") or ""))
    return {"query_accession": accession, "solr_query": query, "total_reported": total,
            "total_retrieved": len(records), "complexes": records}

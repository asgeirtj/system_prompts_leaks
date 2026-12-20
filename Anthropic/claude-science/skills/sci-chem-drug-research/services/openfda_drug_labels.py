"""HTTP bindings for this skill: FDA drug labeling at openFDA's
/drug/label.json. Standard library only. Every request goes through OPENFDA,
made from the skill's own copy of client.py, which kernel.py loads by its path
before this file: it paces, retries and sends only to the site that client.json
and the egress folder beside it declare. openFDA's 404 NOT_FOUND is read here
as zero matches. kernel.py imports the one public operation,
search_drug_labels. Every other name here (openfda_* functions, OPENFDA and the
OPENFDA_* constants) is internal."""

from openfda_drug_labels_skill_client import Client, HttpError

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
OPENFDA = Client("openFDA")
OPENFDA_MAX_BODY_BYTES = 268435456        # the bound on a body, 256 MiB as before: passed as max_bytes
OPENFDA_PAGE_LIMIT = 1000       # openFDA paging: limit <= 1000 and skip <= 25000,
OPENFDA_SKIP_CAP = 25000        # so 26000 rows are the deepest reachable
OPENFDA_LABEL_FIELDS = {         # label filter -> field, in the fixed clause order
    "active_ingredient": "openfda.substance_name",
    "generic_name": "openfda.generic_name",
    "brand_name": "openfda.brand_name",
    "route": "openfda.route",
    "product_type": "openfda.product_type",
}
OPENFDA_WARNING_SECTIONS = ("boxed_warning", "warnings", "warnings_and_cautions",
                            "contraindications", "precautions", "general_precautions",
                            "adverse_reactions", "drug_interactions", "do_not_use", "stop_use",
                            "ask_doctor", "ask_doctor_or_pharmacist", "when_using")


def openfda_get(params):
    """One GET of openFDA's drug labels with params as its query. Returns the
    parsed JSON body, or None when openFDA answers HTTP 404 with error.code
    "NOT_FOUND", which means zero matches. Any other 404 raises
    HttpError("GET <address> -> HTTP 404: '<body>'"), the address as the answer's
    .shown names it (whole, cut at 200 characters; its host alone after a
    redirect), the body cut at 300 and quoted."""
    r = OPENFDA.send("GET", "/drug/label.json", query=params,
                     headers={"Accept": "application/json"}, ok=(200, 404),
                     max_bytes=OPENFDA_MAX_BODY_BYTES)
    if r.status == 404:
        try:
            body = r.json()
        except RuntimeError:
            body = None
        if isinstance(body, dict) and (body.get("error") or {}).get("code") == "NOT_FOUND":
            return None
        raise HttpError(f"GET {r.shown} -> HTTP 404: {r.text()[:300]!r}",
                        r.status, r.headers, r.body, r.url, r.shown)
    return r.json()


def openfda_reject_blank(named):
    """The blank-input guard: a provided but blank string, or a blank
    entry in a list, never reaches openFDA. Raises ValueError naming them."""
    bad = []
    for name, value in named.items():
        if isinstance(value, str) and not value.strip():
            bad.append(name)
        elif isinstance(value, (list, tuple)):
            bad.extend(f"{name}[{i}]" for i, item in enumerate(value)
                       if isinstance(item, str) and not item.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


def openfda_positive(name, value):
    """max_records and max_buckets must be positive integers (numpy integers
    pass, since they support __index__; bool does not count)."""
    if isinstance(value, bool) or not hasattr(value, "__index__") or value < 1:
        raise ValueError(f"{name} must be a positive integer, got {value!r}")


def openfda_label_search(filters, exact=False, raw_search=None):
    """The drug-label search= string: each given filter as field:"value"
    (field.exact when exact; double quotes backslash-escaped), joined with
    " AND " in OPENFDA_LABEL_FIELDS order; raw_search, when given, replaces
    them. Raises ValueError when neither a filter nor raw_search is given."""
    if raw_search is not None:
        return raw_search
    suffix = ".exact" if exact else ""
    clauses = ['%s%s:"%s"' % (field, suffix, str(filters[name]).replace('"', '\\"'))
               for name, field in OPENFDA_LABEL_FIELDS.items() if filters.get(name) is not None]
    if not clauses:
        raise ValueError("no label filter given: provide active_ingredient, generic_name, "
                         "brand_name, route, product_type or raw_search")
    return " AND ".join(clauses)


def openfda_label_record(raw):
    """The default structured record for one raw label document."""
    harmonized = raw.get("openfda") or {}
    rec = {"set_id": raw.get("set_id"), "spl_id": raw.get("id"), "spl_version": raw.get("version"),
           "effective_time": raw.get("effective_time")}
    for key in ("brand_name", "generic_name", "substance_name", "manufacturer_name", "route",
                "product_type", "application_number"):
        rec[key] = sorted(set(harmonized.get(key) or []))
    rec["has_boxed_warning"] = "boxed_warning" in raw
    rec["warning_sections_present"] = [k for k in OPENFDA_WARNING_SECTIONS if k in raw]
    value = raw.get("indications_and_usage")
    rec["indications_and_usage"] = (None if value is None else "\n".join(str(v) for v in value)
                                    if isinstance(value, list) else str(value))
    return rec


def openfda_label_sections(raw, sections):
    """set_id, effective_time, brand_name, generic_name, manufacturer_name and
    the requested raw label sections (paragraphs joined with newlines; None
    when the label lacks the section); effective_time and manufacturer_name
    let labels fetched this way be dated and told apart."""
    harmonized = raw.get("openfda") or {}
    rec = {"set_id": raw.get("set_id"), "effective_time": raw.get("effective_time"),
           "brand_name": sorted(set(harmonized.get("brand_name") or [])),
           "generic_name": sorted(set(harmonized.get("generic_name") or [])),
           "manufacturer_name": sorted(set(harmonized.get("manufacturer_name") or []))}
    for key in sections:
        value = raw.get(key)
        rec[key] = (None if value is None else "\n".join(str(v) for v in value)
                    if isinstance(value, list) else str(value))
    return rec


def search_drug_labels(active_ingredient=None, generic_name=None, brand_name=None, route=None,
                       product_type=None, exact=False, raw_search=None, sections=None,
                       max_records=50):
    """FDA drug product labels (SPL) from openFDA's /drug/label.json.
    Filters: active_ingredient (openfda.substance_name), generic_name,
    brand_name, route and product_type ("HUMAN PRESCRIPTION DRUG" or "HUMAN
    OTC DRUG"), joined with AND. These fields are tokenized, so brand_name
    "Tylenol" also matches "Tylenol Extra Strength" and active_ingredient
    "FENTANYL" also matches "FENTANYL CITRATE"; exact=True queries the
    whole-string .exact variants instead. raw_search is a verbatim openFDA
    search= string that replaces the filters. Labels come sorted by set_id and
    only as many pages as max_records needs are fetched (at most 26000 are
    reachable); total is the API's count of matching labels and truncated is
    total > n_returned. Returns {search, total, n_returned, truncated,
    records}. A default record is {set_id, spl_id, spl_version,
    effective_time, brand_name, generic_name, substance_name,
    manufacturer_name, route, product_type, application_number (each a
    sorted list), has_boxed_warning, warning_sections_present (those of
    boxed_warning, warnings, warnings_and_cautions, contraindications,
    precautions, general_precautions, adverse_reactions, drug_interactions,
    do_not_use, stop_use, ask_doctor, ask_doctor_or_pharmacist, when_using
    the label has), indications_and_usage (text or None)}. With sections (raw
    openFDA label field names such as ["boxed_warning",
    "dosage_and_administration"]) each record is instead {set_id,
    effective_time, brand_name, generic_name, manufacturer_name, <section>:
    text or None}, and sections_not_found lists the names found in
    none of the returned labels, perhaps because misspelled. The filters find only labels with a
    harmonized openfda block, about one in three."""
    filters = {"active_ingredient": active_ingredient, "generic_name": generic_name,
               "brand_name": brand_name, "route": route, "product_type": product_type}
    if isinstance(sections, str):
        sections = [sections]
    openfda_reject_blank(dict(filters, raw_search=raw_search, sections=sections))
    openfda_positive("max_records", max_records)
    search = openfda_label_search(filters, exact, raw_search)
    labels, skip, total = [], 0, 0
    while len(labels) < max_records and skip <= OPENFDA_SKIP_CAP:
        limit = min(max_records - len(labels), OPENFDA_PAGE_LIMIT)
        body = openfda_get({"search": search, "limit": limit, "skip": skip, "sort": "set_id:asc"})
        if body is None:
            break
        total = body["meta"]["results"]["total"]
        page = body.get("results") or []
        labels.extend(page)
        skip += len(page)
        if skip >= total or not page:
            break
    labels.sort(key=lambda r: (r.get("set_id") or "", r.get("id") or ""))
    if sections:
        records = [openfda_label_sections(r, list(sections)) for r in labels]
    else:
        records = [openfda_label_record(r) for r in labels]
    records = records[:max_records]
    response = {"search": search, "total": total, "n_returned": len(records),
                "truncated": total > len(records)}
    if sections:   # before records, so a clipped printout still shows it
        response["sections_not_found"] = [name for name in sections if records and
                                          all(rec[name] is None for rec in records)]
    response["records"] = records
    return response

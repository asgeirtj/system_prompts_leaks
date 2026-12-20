"""HTTP bindings for this skill: Drugs@FDA applications at openFDA's
/drug/drugsfda.json. Standard library only. Every request goes through OPENFDA,
made from the skill's own copy of client.py, which kernel.py loads by its path
before this file: it paces, retries and sends only to the site that client.json
and the egress folder beside it declare. openFDA's 404 NOT_FOUND is read here
as zero matches. kernel.py imports the six public operations:
search_drug_applications, get_drug_application, count_drug_applications,
get_drug_statistics, list_pharmacologic_classes and get_generic_equivalents.
Every other name here (openfda_* functions, OPENFDA and the OPENFDA_* constants)
is internal."""

import re

from drugs_at_fda_skill_client import Client, HttpError

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
OPENFDA = Client("openFDA")
OPENFDA_MAX_BODY_BYTES = 268435456        # the bound on a body, 256 MiB as before: passed as max_bytes
OPENFDA_PAGE_LIMIT = 1000       # openFDA paging: limit <= 1000 and skip <= 25000,
OPENFDA_SKIP_CAP = 25000        # so 26000 rows are the deepest reachable
OPENFDA_MAX_RETRIEVABLE = 26000
OPENFDA_APPLICATION_FIELDS = (   # friendly filter -> Drugs@FDA field (exact-phrase match)
    ("brand", "products.brand_name"),
    ("generic", "openfda.generic_name"),
    ("active_ingredient", "products.active_ingredients.name"),
    ("sponsor", "sponsor_name"),
    ("marketing_status", "products.marketing_status"),
    ("dosage_form", "products.dosage_form"),
    ("route", "products.route"),
    ("application_number", "application_number"),
)
OPENFDA_DATE_FIELD = "submissions.submission_status_date"
OPENFDA_COUNT_FIELDS = {         # count_field -> API field, with .exact where counting needs it
    "sponsor_name": "sponsor_name",
    "application_number": "application_number",
    "dosage_form": "products.dosage_form.exact",
    "route": "products.route.exact",
    "marketing_status": "products.marketing_status",
    "te_code": "products.te_code.exact",
    "pharm_class_epc": "openfda.pharm_class_epc.exact",
    "pharm_class_moa": "openfda.pharm_class_moa.exact",
    "pharm_class_cs": "openfda.pharm_class_cs.exact",
    "pharm_class_pe": "openfda.pharm_class_pe.exact",
}
OPENFDA_PRODUCT_FIELDS = ("product_number", "brand_name", "dosage_form", "route",
                          "marketing_status", "te_code", "reference_drug", "reference_standard")
OPENFDA_SUBMISSION_FIELDS = ("submission_type", "submission_number", "submission_status",
                             "submission_status_date", "submission_class_code",
                             "submission_class_code_description", "review_priority")
OPENFDA_HARMONIZED_FIELDS = ("generic_name", "brand_name", "manufacturer_name", "substance_name",
                             "unii", "rxcui", "product_ndc", "pharm_class_epc", "pharm_class_moa",
                             "pharm_class_cs", "pharm_class_pe")


def openfda_get(params):
    """One GET of Drugs@FDA with params as its query, as every helper sends it.
    Returns the parsed JSON body, or None when openFDA answers HTTP 404 with
    error.code "NOT_FOUND", which means zero matches. Any other 404 raises
    HttpError("GET <address> -> HTTP 404: '<body>'"), the address as the answer's
    .shown names it (whole, cut at 200 characters; its host alone after a
    redirect), the body cut at 300 and quoted."""
    r = OPENFDA.send("GET", "/drug/drugsfda.json", query=params,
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


def openfda_phrase(field, value):
    """One Drugs@FDA exact-phrase clause; double quotes inside the value are dropped."""
    return '%s:"%s"' % (field, str(value).strip().replace('"', ""))


def openfda_yyyymmdd(value):
    if value is None:
        return None
    digits = str(value).replace("-", "")
    if not re.match(r"^\d{8}$", digits):
        raise ValueError(f"date must be YYYY-MM-DD or YYYYMMDD, got {value!r}")
    return digits


def openfda_application_search(filters, pharm_class=None, pharm_class_type="epc",
                               search_type="and", submission_date_from=None,
                               submission_date_to=None, raw_search=None):
    """The Drugs@FDA search= string. filters maps names from
    OPENFDA_APPLICATION_FIELDS to values (None or absent when not given); each
    becomes field:"value", joined with " AND ", or with " OR " inside
    parentheses when search_type is "or"; pharm_class queries
    openfda.pharm_class_<pharm_class_type>; the submission-date bounds add
    submissions.submission_status_date:[from TO to] (open ends 19000101 and
    30000101), always ANDed; raw_search, when given, is returned verbatim
    instead. Raises ValueError for a bad search_type, pharm_class_type,
    application_number shape or date, and when nothing at all was given."""
    if search_type not in ("and", "or"):
        raise ValueError("search_type must be one of ('and', 'or')")
    if pharm_class_type not in ("epc", "moa", "cs", "pe"):
        raise ValueError("pharm_class_type must be epc|moa|cs|pe")
    number = filters.get("application_number")
    if number is not None and not re.match(r"^(NDA|ANDA|BLA)\d{6}$", str(number)):
        raise ValueError("application_number must look like NDA/ANDA/BLA + 6 digits, "
                         f"got {number!r}")
    if raw_search is not None:
        return raw_search
    clauses = [openfda_phrase(field, filters[name])
               for name, field in OPENFDA_APPLICATION_FIELDS if filters.get(name) is not None]
    if pharm_class is not None:
        clauses.append(openfda_phrase("openfda.pharm_class_" + pharm_class_type, pharm_class))
    lo, hi = openfda_yyyymmdd(submission_date_from), openfda_yyyymmdd(submission_date_to)
    if not clauses and lo is None and hi is None:
        raise ValueError("no filter given: provide at least one filter, a submission date "
                         "bound or raw_search")
    body = (" AND " if search_type == "and" else " OR ").join(clauses)
    if search_type == "or" and len(clauses) > 1:
        body = f"({body})"
    if lo is not None or hi is not None:
        date_clause = f"{OPENFDA_DATE_FIELD}:[{lo or '19000101'} TO {hi or '30000101'}]"
        body = f"{body} AND {date_clause}" if body else date_clause
    return body


def openfda_clean(value):
    """Collapse whitespace; YYYYMMDD strings become YYYY-MM-DD."""
    if isinstance(value, str):
        text = re.sub(r"\s+", " ", value).strip()
        if re.match(r"^\d{8}$", text):
            return f"{text[0:4]}-{text[4:6]}-{text[6:8]}"
        return text
    return value


def openfda_normalize_application(raw):
    """One raw Drugs@FDA result -> the record every helper returns: the same
    keys on every record (None when absent), nested lists stably sorted."""
    products = []
    for prod in raw.get("products") or []:
        rec = {f: openfda_clean(prod.get(f)) for f in OPENFDA_PRODUCT_FIELDS}
        rec["active_ingredients"] = sorted(
            ({"name": openfda_clean(ai.get("name")), "strength": openfda_clean(ai.get("strength"))}
             for ai in prod.get("active_ingredients") or []),
            key=lambda ai: (ai["name"] or "", ai["strength"] or ""))
        products.append(rec)
    products.sort(key=lambda p: (p["product_number"] or "", p["brand_name"] or ""))
    submissions = sorted(
        ({f: openfda_clean(sub.get(f)) for f in OPENFDA_SUBMISSION_FIELDS}
         for sub in raw.get("submissions") or []),
        key=lambda s: (s["submission_type"] or "", s["submission_number"] or "",
                       s["submission_status_date"] or ""))
    record = {"application_number": openfda_clean(raw.get("application_number")),
              "sponsor_name": openfda_clean(raw.get("sponsor_name")),
              "products": products, "submissions": submissions}
    harmonized = raw.get("openfda") or {}
    for f in OPENFDA_HARMONIZED_FIELDS:
        values = harmonized.get(f)
        record["openfda_" + f] = sorted(openfda_clean(v) for v in values) if values else None
    return record


def openfda_retrieve_applications(search):
    """Every Drugs@FDA application matching search, count-verified, as
    (total, last_updated, records): pages of 1000 sorted by application_number.
    Zero matches give (0, None, []). Raises RuntimeError when the total exceeds
    the 26000 rows skip paging can reach, or when fewer records arrive than
    the total (the message says to run the call again)."""
    records, skip, total, last_updated = [], 0, 0, None
    while skip <= OPENFDA_SKIP_CAP:
        body = openfda_get({"search": search, "sort": "application_number:asc",
                            "limit": OPENFDA_PAGE_LIMIT, "skip": skip})
        if body is None:
            if skip == 0:
                return 0, None, []
            break
        total = body["meta"]["results"]["total"]
        last_updated = body["meta"].get("last_updated")
        if total > OPENFDA_MAX_RETRIEVABLE:
            raise RuntimeError(f"search matches {total} applications (> {OPENFDA_MAX_RETRIEVABLE} "
                               "reachable via skip pagination); narrow it, for example with "
                               "submission_date_from/to")
        page = body.get("results") or []
        records.extend(openfda_normalize_application(r) for r in page)
        skip += OPENFDA_PAGE_LIMIT
        if len(records) >= total or not page:
            break
    if len(records) != total:
        raise RuntimeError(f"retrieval incomplete: got {len(records)} of {total} (search={search!r}); "
                           "openFDA's pages disagreed with its reported total, so run the call again")
    return total, last_updated, records


def openfda_count(count_field, search=None, limit=1000):
    """One count= aggregation on Drugs@FDA; returns (api_field, buckets)."""
    api_field = OPENFDA_COUNT_FIELDS.get(count_field, count_field)
    params = {"count": api_field, "limit": min(limit, 1000)}
    if search is not None:
        params["search"] = search
    body = openfda_get(params)
    return api_field, ([] if body is None else body.get("results") or [])


def openfda_date_digits(value):
    """A date as YYYYMMDD digits for ordering: "2026-08-19" and "20260819"
    both give "20260819", and None or "" gives "". Unlike openfda_yyyymmdd it
    never raises, because it also reads dates out of returned records."""
    return (value or "").replace("-", "")


def openfda_latest_action(record, lo="", hi=""):
    """The newest submissions[].submission_status_date of one application
    record inside [lo, hi] (YYYYMMDD digits, inclusive, "" for an open end),
    as YYYYMMDD digits; "" when the record has no date in that range."""
    dates = (openfda_date_digits(sub.get("submission_status_date"))
             for sub in record.get("submissions") or [])
    return max((d for d in dates if d and (not lo or lo <= d) and (not hi or d <= hi)),
               default="")


def openfda_newest_first(records, date_from=None, date_to=None):
    """The application records sorted by each one's newest
    submission_status_date, newest first; with date_from or date_to
    (YYYY-MM-DD or YYYYMMDD, inclusive, either may be None) only dates inside
    that window count. Records with no counting date sort last, and ties
    break on application_number, descending."""
    lo, hi = openfda_date_digits(date_from), openfda_date_digits(date_to)
    return sorted(records,
                  key=lambda r: (openfda_latest_action(r, lo, hi),
                                 r.get("application_number") or ""),
                  reverse=True)


def search_drug_applications(brand=None, generic=None, active_ingredient=None, sponsor=None,
                             marketing_status=None, dosage_form=None, route=None,
                             pharm_class=None, pharm_class_type="epc", search_type="and",
                             submission_date_from=None, submission_date_to=None,
                             raw_search=None, max_records=100):
    """Search Drugs@FDA applications (NDA, ANDA, BLA) by any combination of
    filters, each an exact-phrase match: brand (products.brand_name), generic
    (openfda.generic_name), active_ingredient (products.active_ingredients.name),
    sponsor (sponsor_name, whole and in capitals; one company has several),
    marketing_status ("Prescription", "Over-the-counter", "Discontinued" or
    "None (Tentative Approval)", of any one product), dosage_form, route, and pharm_class
    with pharm_class_type "epc" (established pharmacologic class), "moa"
    (mechanism of action), "cs" (chemical structure) or "pe" (physiologic
    effect). generic and pharm_class query the harmonized openfda block, which
    many older applications lack, so openFDA leaves those out. search_type
    "and" or "or" combines the filters; submission_date_from/to (YYYY-MM-DD)
    bound submissions.submission_status_date, match an application when any of
    its submissions, original or supplement, falls in the range, and are always
    ANDed; raw_search is a verbatim openFDA search= string that replaces the
    filters and the date bounds (put spaces between its terms, not "+", which
    is URL-encoded to %2B and makes the query fail). Retrieval is complete and
    count-verified, and max_records caps the records returned, which come
    newest first: applications are ordered by their most recent
    submission_status_date, counting only dates inside submission_date_from/to
    when either is given, undated ones last and ties by application_number
    descending, so the cap drops the oldest; a search matching more than 26000
    applications raises RuntimeError asking you to narrow it. Returns {search,
    total (the API's count), n_returned, truncated, order (the ordering, in
    words), note (only when truncated: how many applications were dropped and
    how to see them), last_updated (the dataset's date), records}; a record is
    {application_number, sponsor_name, products: [{product_number, brand_name,
    dosage_form, route, marketing_status, te_code, reference_drug,
    reference_standard, active_ingredients: [{name, strength}]}],
    submissions: [{submission_type, submission_number, submission_status,
    submission_status_date, submission_class_code,
    submission_class_code_description, review_priority}], openfda_generic_name,
    openfda_brand_name, openfda_manufacturer_name, openfda_substance_name,
    openfda_unii, openfda_rxcui, openfda_product_ndc, openfda_pharm_class_epc,
    openfda_pharm_class_moa, openfda_pharm_class_cs, openfda_pharm_class_pe
    (sorted lists, None when absent)}. A first approval is the submission with
    submission_type "ORIG" and submission_status "AP". Drugs@FDA can trail the
    newest approvals by days and excludes CBER-regulated biologics (vaccines,
    blood products, cell and gene therapies), so cross-check "most recent"
    questions against a current source."""
    filters = {"brand": brand, "generic": generic, "active_ingredient": active_ingredient,
               "sponsor": sponsor, "marketing_status": marketing_status,
               "dosage_form": dosage_form, "route": route}
    openfda_reject_blank(dict(filters, pharm_class=pharm_class,
                              submission_date_from=submission_date_from,
                              submission_date_to=submission_date_to, raw_search=raw_search))
    openfda_positive("max_records", max_records)
    search = openfda_application_search(filters, pharm_class, pharm_class_type, search_type,
                                        submission_date_from, submission_date_to, raw_search)
    total, last_updated, records = openfda_retrieve_applications(search)
    # Pages arrive sorted by application_number, the paging order that keeps
    # skip pagination deterministic: ANDA < BLA < NDA, lowest numbers first, so
    # a plain slice would drop the newest NDA and BLA filings first; order by
    # recency instead. raw_search replaces the whole query, date bounds included.
    window = ((openfda_yyyymmdd(submission_date_from), openfda_yyyymmdd(submission_date_to))
              if raw_search is None else (None, None))
    out = openfda_newest_first(records, *window)[:max_records]
    scope = " inside submission_date_from/to" if any(window) else ""
    narrow = "the raw_search string" if raw_search is not None else "the query (dates, filters)"
    truncated = total > len(out)
    response = {"search": search, "total": total, "n_returned": len(out),
                "truncated": truncated,
                "order": f"newest submission_status_date{scope} first"}
    if truncated:   # before records, so a clipped printout still shows it
        response["note"] = (
            f"Kept the {len(out)} of {total} matching applications with the most recent "
            f"submission activity{scope} (newest first) and dropped the {total - len(out)} "
            f"with older activity. Narrow {narrow} or raise max_records (up to {total}) "
            "to see the rest.")
    response["last_updated"] = last_updated
    response["records"] = out
    return response


def get_drug_application(application_number):
    """One Drugs@FDA application by number ("NDA020702", "ANDA076543",
    "BLA125514"). Returns {application_number, found, record}: record is the
    search_drug_applications record, or None with found False when no such
    application exists. A malformed number raises ValueError before any
    request."""
    openfda_reject_blank({"application_number": application_number})
    search = openfda_application_search({"application_number": application_number})
    records = openfda_retrieve_applications(search)[2]
    if len(records) > 1:
        raise RuntimeError(f"{application_number}: expected 1 record, got {len(records)}")
    return {"application_number": application_number, "found": bool(records),
            "record": records[0] if records else None}


def count_drug_applications(count_field, brand=None, generic=None, active_ingredient=None,
                            sponsor=None, marketing_status=None, dosage_form=None, route=None,
                            pharm_class=None, pharm_class_type="epc", search_type="and",
                            max_buckets=1000):
    """Application counts per value of one field, over the whole dataset or,
    when filters are given (as in search_drug_applications, without dates or
    raw_search), over the matching subset. count_field is "sponsor_name",
    "application_number", "dosage_form", "route", "marketing_status",
    "te_code", "pharm_class_epc", "pharm_class_moa", "pharm_class_cs" or
    "pharm_class_pe", mapped to the API field (with .exact where counting
    needs it), or a raw openFDA field path passed through; a field openFDA
    cannot count raises RuntimeError with its HTTP 400 or 404 answer.
    max_buckets caps the buckets (openFDA returns at most 1000). Returns
    {count_field, api_field, n_buckets, may_be_truncated (True when the buckets
    reached max_buckets or openFDA's 1000, so there may be more), bucket_sum
    (over these buckets), buckets: [{term, count}] largest first}; filters that
    match nothing give buckets []."""
    filters = {"brand": brand, "generic": generic, "active_ingredient": active_ingredient,
               "sponsor": sponsor, "marketing_status": marketing_status,
               "dosage_form": dosage_form, "route": route}
    openfda_reject_blank(dict(filters, count_field=count_field, pharm_class=pharm_class))
    openfda_positive("max_buckets", max_buckets)
    search = None
    if pharm_class is not None or any(v is not None for v in filters.values()):
        search = openfda_application_search(filters, pharm_class, pharm_class_type, search_type)
    api_field, buckets = openfda_count(count_field, search, max_buckets)
    return {"count_field": count_field, "api_field": api_field, "n_buckets": len(buckets),
            "may_be_truncated": len(buckets) >= min(int(max_buckets), 1000),
            "bucket_sum": sum(b.get("count") or 0 for b in buckets), "buckets": buckets}


def get_drug_statistics():
    """Dataset-level Drugs@FDA figures in five requests. Returns
    {total_applications, last_updated, marketing_status: [{term, count}],
    dosage_form_top (25), dosage_form_distinct, route_top (25), route_distinct,
    sponsor_top (25 by application count)}."""
    body = openfda_get({"limit": 1})
    if body is None:
        raise RuntimeError("Drugs@FDA answered NOT_FOUND to an unfiltered request")
    by_status = openfda_count("marketing_status")[1]
    by_form = openfda_count("dosage_form", limit=1000)[1]
    by_route = openfda_count("route", limit=1000)[1]
    by_sponsor = openfda_count("sponsor_name", limit=100)[1]
    return {"total_applications": body["meta"]["results"]["total"],
            "last_updated": body["meta"].get("last_updated"),
            "marketing_status": by_status,
            "dosage_form_top": by_form[:25], "dosage_form_distinct": len(by_form),
            "route_top": by_route[:25], "route_distinct": len(by_route),
            "sponsor_top": by_sponsor[:25]}


def list_pharmacologic_classes(class_type="epc", max_buckets=1000):
    """Pharmacologic classes present in Drugs@FDA with application counts, for
    class_type "epc", "moa", "cs" or "pe". Counts cover only applications that
    have a harmonized openfda block. max_buckets caps the classes (openFDA
    returns at most 1000). Returns {class_type, n_classes, may_be_truncated (True
    when the classes reached max_buckets or openFDA's 1000, so there may be
    more), classes: [{term, count}] largest first}."""
    if class_type not in ("epc", "moa", "cs", "pe"):
        raise ValueError("class_type must be epc|moa|cs|pe")
    openfda_positive("max_buckets", max_buckets)
    classes = openfda_count("pharm_class_" + class_type, limit=1000)[1][:max_buckets]
    return {"class_type": class_type, "n_classes": len(classes),
            "may_be_truncated": len(classes) >= min(int(max_buckets), 1000),
            "classes": classes}


def get_generic_equivalents(brand):
    """Every Drugs@FDA application sharing a brand's active-ingredient set.
    The brand is matched as a phrase on products.brand_name. Of the matching
    applications' products, those named exactly the brand (letter case aside),
    or all of them when none is, contribute the sets of their active-ingredient
    names (strengths, dosage forms and routes ignored); for each set,
    applications are searched by its alphabetically first ingredient, every
    page, and kept when one of their products has exactly that set. Biosimilars
    are not found: their ingredient names end in four letters of their own.
    Returns {brand, brand_names: [of the matching applications' products with
    one of the sets], brand_names_left_out: [of those with only other
    sets], reference_applications: [numbers of the matching applications
    with one of the sets], active_ingredient_sets: [[names]],
    tentative_applications: [numbers of the equivalents whose products are all
    "None (Tentative Approval)" and that have no approved ORIG submission], equivalents: [records as in
    search_drug_applications, the brand's own included, sorted by
    application_number]}; all the lists are empty when the brand matches
    nothing. An ingredient's name raises ValueError."""
    openfda_reject_blank({"brand": brand})
    brand_records = openfda_retrieve_applications(openfda_application_search({"brand": brand}))[2]
    # The phrase BENICAR also finds BENICAR HCT, whose generics are not Benicar's.
    found = [(rec, prod, frozenset(ai["name"] for ai in prod["active_ingredients"] if ai["name"]))
             for rec in brand_records for prod in rec["products"]]
    wanted = openfda_clean(str(brand)).casefold()
    own = [f for f in found if (f[1]["brand_name"] or "").casefold() == wanted] or found
    # The products named exactly MIDAZOLAM are some makers' only: what their sets count is no generic's count.
    if any(re.search(rf"\b{re.escape(wanted)}\b", name.casefold())
           for _, _, names in own for name in names):
        raise ValueError(f"{brand!r} is an ingredient's name, not a brand: call "
                         "search_drug_applications(active_ingredient=..., max_records=1000) and raise that if "
                         "truncated; its rows hold salts and combinations too")
    ingredient_sets = {names for _, _, names in own if names}
    used = [(rec, prod) for rec, prod, names in (found if ingredient_sets else own)
            if names in ingredient_sets or not ingredient_sets]
    brand_names = {prod["brand_name"] for _, prod in used if prod["brand_name"]}
    equivalents = {}
    for names in ingredient_sets:
        search = openfda_application_search({"active_ingredient": sorted(names)[0]})
        for rec in openfda_retrieve_applications(search)[2]:
            rec_sets = {frozenset(ai["name"] for ai in prod["active_ingredients"] if ai["name"])
                        for prod in rec["products"]}
            if names in rec_sets:
                equivalents[rec["application_number"]] = rec
    return {"brand": brand,
            "brand_names": sorted(brand_names),
            "brand_names_left_out": sorted({prod["brand_name"] for _, prod, _ in found
                                            if prod["brand_name"]} - brand_names),
            "reference_applications": sorted({rec["application_number"] for rec, _ in used}),
            "active_ingredient_sets": [sorted(s) for s in sorted(ingredient_sets, key=sorted)],
            "tentative_applications": sorted(
                number for number, rec in equivalents.items()
                if all(prod["marketing_status"] == "None (Tentative Approval)"
                       for prod in rec["products"])
                and not any((sub["submission_type"], sub["submission_status"]) == ("ORIG", "AP")
                            for sub in rec["submissions"])),
            "equivalents": sorted(equivalents.values(), key=lambda r: r["application_number"])}

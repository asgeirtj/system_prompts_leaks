"""Grants.gov helper for this skill, which its SKILL.md loads by exec of this
file after setting SKILL_DIR to the skill's folder; standard library only.
Every request goes through GRANTS, made from the skill's own copy of client.py,
which this file loads by its path: it paces, retries and sends only to the site
that client.json and the egress folder beside it declare. One route: the
Grants.gov search2 API (POST with a JSON body). The operation is search_grants.
Internals: Client, GrantsHttpError, GRANTS, rr_reject_blank, grants_spec,
grants_payload, grants_post, grants_walk and the GRANTS_* constants."""

import importlib.util
import os
import sys

try:
    SKILL_DIR
except NameError:
    raise RuntimeError(
        "SKILL_DIR is not set. Set it to this skill's folder, the one that holds "
        "SKILL.md and kernel.py, before the exec of kernel.py: see Helpers in SKILL.md."
    ) from None

grants_gov_client_spec = importlib.util.spec_from_file_location(
    "grants_gov_skill_client", os.path.join(SKILL_DIR, "client.py")
)
sys.modules["grants_gov_skill_client"] = importlib.util.module_from_spec(grants_gov_client_spec)
try:
    grants_gov_client_spec.loader.exec_module(sys.modules["grants_gov_skill_client"])
except BaseException:
    sys.modules.pop("grants_gov_skill_client", None)
    raise
del grants_gov_client_spec

from grants_gov_skill_client import Client, HttpError as GrantsHttpError

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
GRANTS = Client("Grants.gov")
GRANTS_ROWS_PER_PAGE = 1000
GRANTS_VALID_STATUSES = ("forecasted", "posted", "closed", "archived")
GRANTS_DEFAULT_STATUSES = "forecasted|posted"  # the API's own default: current opportunities
GRANTS_ALL_STATUSES = "|".join(GRANTS_VALID_STATUSES)  # the default with an opportunity number: it may have closed
GRANTS_FACET_KEYS = ("oppStatusOptions", "agencies", "eligibilities", "fundingCategories",
                     "fundingInstruments")  # the filter blocks; a record walk adds dateRangeOptions
GRANTS_POST_ONLY_NOTE = " (the endpoint is POST-only; GET returns 403)"


def rr_reject_blank(**named):
    """A provided but blank string, or a blank entry in a list, never reaches
    an upstream: raise ValueError naming every such argument."""
    bad = []
    for name, value in named.items():
        if isinstance(value, str) and not value.strip():
            bad.append(name)
        elif isinstance(value, (list, tuple)):
            bad.extend(f"{name}[{i}]" for i, v in enumerate(value)
                       if isinstance(v, str) and not v.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


# ---------------------------------------------------------------- Grants.gov

def grants_spec(keyword=None, opportunity_number=None, aln=None, agencies=None,
                opportunity_statuses=None, eligibilities=None, funding_categories=None,
                funding_instruments=None):
    """Validate the criteria of one search and return them as a dict of the
    search2 payload's own keys (keyword, oppNum, cfda, agencies, oppStatuses,
    eligibilities, fundingCategories, fundingInstruments), list values
    pipe-joined. Raises ValueError "spec needs at least one search
    criterion" when nothing but statuses is given, and "invalid oppStatus
    ...; valid: (...)" for a status outside GRANTS_VALID_STATUSES."""
    def joined(value):
        if value is None:
            return ""
        if isinstance(value, str):
            return value
        return "|".join(str(v) for v in value)
    statuses = joined(opportunity_statuses) or (
        GRANTS_ALL_STATUSES if opportunity_number else GRANTS_DEFAULT_STATUSES)
    spec = {"oppStatuses": statuses}
    for key, value in (("keyword", keyword), ("oppNum", opportunity_number), ("cfda", aln),
                       ("agencies", joined(agencies)), ("eligibilities", joined(eligibilities)),
                       ("fundingCategories", joined(funding_categories)),
                       ("fundingInstruments", joined(funding_instruments))):
        if value:
            spec[key] = value
    if len(spec) == 1:
        raise ValueError("spec needs at least one search criterion")
    for s in statuses.split("|"):
        if s not in GRANTS_VALID_STATUSES:
            raise ValueError(f"invalid oppStatus {s!r}; valid: {GRANTS_VALID_STATUSES}")
    return spec


def grants_payload(spec, rows, start_record_num=0):
    """The JSON body of one POST: rows, startRecordNum (0-based), sortBy
    oppNum|asc for a stable page order, then the spec's criteria."""
    payload = {"rows": rows, "startRecordNum": start_record_num,
               "oppStatuses": spec["oppStatuses"], "sortBy": "oppNum|asc"}
    payload.update({k: v for k, v in spec.items() if k != "oppStatuses"})
    return payload


def grants_post(payload):
    """POST one payload to search2 and return the envelope's data object.
    Raises RuntimeError "errorcode n: 'msg'" when the envelope reports one, and
    "unexpected response ..." when a success envelope lacks an integer
    data.hitCount or carries a non-list data.oppHits. Grants.gov's own 403
    carries GRANTS_POST_ONLY_NOTE after the client's words."""
    try:
        # The POST only searches, so it may be sent again when it fails: repeatable=True.
        r = GRANTS.send("POST", "/v1/api/search2", repeatable=True, body=payload)
    except GrantsHttpError as err:
        if err.status == 403:
            raise GrantsHttpError(str(err) + GRANTS_POST_ONLY_NOTE, err.status, err.headers, err.body,
                                  err.url, err.shown) from None
        raise
    body = r.json()
    if not isinstance(body, dict) or body.get("errorcode") != 0:
        code = body.get("errorcode") if isinstance(body, dict) else None
        msg = body.get("msg") if isinstance(body, dict) else body
        code = code if isinstance(code, int) else repr(str(code)[:40])
        raise RuntimeError(f"errorcode {code}: {str(msg)[:300]!r}")
    data = body.get("data")
    if (not isinstance(data, dict) or isinstance(data.get("hitCount"), bool)
            or not isinstance(data.get("hitCount"), int)
            or not isinstance(data.get("oppHits", []), list)):
        raise RuntimeError("unexpected response from Grants.gov (a success envelope "
                           f"without data.hitCount and data.oppHits): {r.text()[:200]!r}")
    return data


def grants_walk(spec):
    """Fetch every hit: POST pages of GRANTS_ROWS_PER_PAGE from startRecordNum
    0 until start reaches hitCount or a page comes back empty, then check
    that the record count equals hitCount and the ids are unique; on a
    mismatch walk once more, then raise RuntimeError "retrieved n records (k
    unique ids) vs hitCount h after one re-walk ...". Returns (records,
    hit_count, facets), facets being the GRANTS_FACET_KEYS blocks plus
    dateRangeOptions from the first page."""
    for walk in (1, 2):
        records, facets, start, hit_count = [], {}, 0, None
        while True:
            data = grants_post(grants_payload(spec, GRANTS_ROWS_PER_PAGE, start))
            if hit_count is None:
                hit_count = data["hitCount"]
                facets = {k: data.get(k) for k in GRANTS_FACET_KEYS + ("dateRangeOptions",)}
            hits = data.get("oppHits") or []
            records.extend(hits)
            start += len(hits)
            if start >= data["hitCount"] or not hits:
                break
        ids = [r.get("id") for r in records]
        if len(records) == hit_count and len(set(ids)) == len(records):
            return records, hit_count, facets
    raise RuntimeError(f"retrieved {len(records)} records ({len(set(ids))} unique ids) vs "
                       f"hitCount {hit_count} after one re-walk (the result set changed while it "
                       "was paged, or sortBy oppNum|asc is no longer honoured upstream); repeat "
                       "or narrow the search")


def search_grants(keyword=None, opportunity_number=None, aln=None, agencies=None,
                  opportunity_statuses=None, eligibilities=None, funding_categories=None,
                  funding_instruments=None, count_only=False, max_records=100,
                  include_facets=True):
    """Search Grants.gov funding opportunities. At least one criterion besides
    statuses is required: keyword (free text), opportunity_number (exact,
    "PAR-25-327"), aln (Assistance Listing number, "93.866"), or lists of
    Grants.gov codes for agencies (["HHS-NIH11"] is NIH, ["NSF"]),
    eligibilities, funding_categories, funding_instruments; the facet blocks
    of any response list the valid codes with counts. opportunity_statuses
    defaults to ["forecasted", "posted"], the current opportunities (add
    "closed" or "archived" for past ones), or to all four when
    opportunity_number is given. count_only=True makes one request and
    returns the count and facets without records. Otherwise every hit is
    fetched and verified against hitCount, then the list is cut to
    max_records. Returns {hit_count, n_returned, truncated (hit_count >
    n_returned), records: Grants.gov's opportunity objects (id, number,
    title, agencyCode, agencyName, oppStatus, openDate, closeDate, ...),
    facets (unless include_facets=False): {oppStatusOptions, agencies
    (each with subAgencyOptions), eligibilities, fundingCategories,
    fundingInstruments, plus dateRangeOptions when records were fetched},
    each a list of {value, count, ...} counted with that block's own
    filter lifted}."""
    rr_reject_blank(keyword=keyword, opportunity_number=opportunity_number, aln=aln,
                    agencies=agencies, opportunity_statuses=opportunity_statuses,
                    eligibilities=eligibilities, funding_categories=funding_categories,
                    funding_instruments=funding_instruments)
    spec = grants_spec(keyword, opportunity_number, aln, agencies, opportunity_statuses,
                       eligibilities, funding_categories, funding_instruments)
    if count_only:
        data = grants_post(grants_payload(spec, 0, 0))
        out = {"hit_count": data["hitCount"], "n_returned": 0, "truncated": False,
               "records": []}
        if include_facets:
            out["facets"] = {k: data.get(k) for k in GRANTS_FACET_KEYS}
        return out
    records, hit_count, facets = grants_walk(spec)
    records = records[:max_records]
    out = {"hit_count": hit_count, "n_returned": len(records),
           "truncated": hit_count > len(records), "records": records}
    if include_facets:
        out["facets"] = facets
    return out

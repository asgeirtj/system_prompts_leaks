"""ZINC22 helpers for the zinc skill; standard library only. Every search goes to
CartBlanche22 as a form-encoded POST that returns a task id, then GET
/search/result/<task> is polled until the task completes or the polling budget
timeout_s runs out. Every request goes through CARTBLANCHE, made from the
skill's own copy of client.py, which kernel.py loads by its path before this
file: it paces, sends a submit again when it fails, and sends only to the sites
that client.json and the egress folder beside it declare; each poll is sent once
(attempts=1), inside cartblanche_poll's own loop. kernel.py imports the four
public operations:
zinc_search_by_id, zinc_search_by_smiles, zinc_search_by_supplier, zinc_get_3d;
each also takes task_id= to resume a task that a TimeoutError named, polling it
without resubmitting. Internals: cartblanche_search, cartblanche_submit,
cartblanche_poll, cartblanche_no_answer, cartblanche_remaining, zinc_page,
zinc_tranche_properties, zinc_parse_tranche, zinc_normalize_id,
zinc_require_ids, zinc_max_results, zinc_path_segment, zinc_looks_like_html,
zinc_body_excerpt, zinc_timeout_error and the ZINC_*/CARTBLANCHE_* constants."""

import json
import re
import time

from zinc_skill_client import Client, ClientError, HttpError, NotNow

# Each site's host, pace, timeout and tries are data: client.json, beside client.py.
CARTBLANCHE = Client("CartBlanche22")
# ZINC22's file repository: no helper sends to it; zinc_get_3d hands back its address, which this client writes.
ZINC_FILES = Client("ZINC22's file repository")
# One projection for every search: identity, structure, purchasability, tranche.
ZINC_OUTPUT_FIELDS = "zinc_id,smiles,tranche_name,catalogs"
ZINC_SUPPLIER_OUTPUT_FIELDS = "zinc_id,smiles,supplier_code,catalogs,tranche_name"
# The three routes a search is submitted to, by the names the messages use.
CARTBLANCHE_ROUTES = {"substances.txt": "/substances.txt", "smiles.txt": "/smiles.txt",
                      "catitems.txt": "/catitems.txt"}
CARTBLANCHE_POLL_INTERVAL_S = 1.5  # pause between result polls
CARTBLANCHE_MAX_RESPONSE_BYTES = 52428800  # 50 MB cap on a polled result body
CARTBLANCHE_TRANSIENT_CODES = (429, 502, 503, 504)  # client.json's retry_on for a submit; pending for a poll
CARTBLANCHE_PENDING_STATUSES = ("PENDING", "STARTED", "PROGRESS", "RETRY")
ZINC_MIN_TIMEOUT_S = 5.0           # floor for timeout_s; there is no ceiling
ZINC_MAX_RESULTS_CAP = 500
ZINC_MAX_IDS_PER_CALL = 100
ZINC_MAX_IDS_3D = 50
ZINC_TRANCHE_PATTERN = r"^H(\d{2})([PM])(\d{3})$"
ZINC_ID_PATTERN = r"^ZINC[a-zA-Z]?\d+$"
ZINC_SOURCE_ORDER = ("zinc22", "zinc20")  # current release first
# What a result holds beside the records, by the names the replies give it.
ZINC_SERVER_NOTES = {"zinc22_missing": "server_missing", "logs": "server_logs"}
ZINC_3D_FORMATS = {
    "db2.gz": "DOCK 3.x/6 multi-conformer database",
    "mol2.gz": "Tripos MOL2 with 3D coordinates",
    "sdf.gz": "SDF with 3D coordinates",
    "smi": "SMILES (no 3D; for bookkeeping)",
}
ZINC_REPOSITORY_NOTE = ("The user browses the sub-release directories (zinc-22a, zinc-22b, …) under the "
                        "tranche path for exact file names; the files convert with OpenBabel / "
                        "prepare_ligand4.py for a docking engine.")


def cartblanche_remaining(deadline):
    return max(0.0, deadline - time.monotonic())


def zinc_looks_like_html(text):
    """The CartBlanche22 single-page-app shell, served instead of JSON for
    requests its API router does not recognise."""
    head = text.lstrip()[:300].lower()
    return head.startswith("<!doctype") or head.startswith("<html")


def zinc_body_excerpt(text, n=200):
    # repr: a site's words stand between quotation marks, as client.py's own messages put them; SKILL.md's
    # Errors table says that what stands between the marks is data.
    short = " ".join(text.split())[:n]
    return repr(short) if short else "<empty body>"


def zinc_path_segment(value, what="task_id"):
    """value, stripped, as one piece of a URL path; empty or dots-only values
    would address a different route, so they are refused. The client escapes it."""
    s = str(value).strip()
    if s.strip(".") == "":
        raise ValueError(f"invalid {what} {value!r}: empty or dots-only values cannot "
                         "form a URL path segment")
    return s


def cartblanche_no_answer(error):
    """Whether a ClientError says that no answer came to a request sent once (a
    connection refused, reset, cut short or timed out), which a later poll may
    cure: the client words that "... failed after 1 attempt (...)"."""
    return not isinstance(error, HttpError) and " failed after 1 attempt (" in str(error)


def cartblanche_submit(endpoint, form):
    """POST the form fields to CartBlanche22's /{endpoint} and return the task
    id from the JSON receipt {"task": "<uuid>"}. The POST only starts a search,
    so it may be sent again when it fails (repeatable=True): the client tries up
    to three times on transport errors and HTTP 429/502/503/504, as client.json
    says, waiting 2 s then 4 s or Retry-After (a 429 or 503 that asks for over 60 s ends the tries)."""
    try:
        text = CARTBLANCHE.send("POST", CARTBLANCHE_ROUTES[endpoint], form=form, repeatable=True).text()
    except HttpError as err:
        if err.status in CARTBLANCHE_TRANSIENT_CODES:
            raise
        detail = zinc_body_excerpt(err.body.decode("utf-8", errors="replace"))
        if err.status == 400:
            raise RuntimeError(
                f"CartBlanche22 rejected the {endpoint} submission (HTTP 400). The API "
                "accepts form-encoded POST fields only; check the parameter values (SMILES "
                f"syntax, ZINC id / supplier-code format). Server detail: {detail}") from None
        raise RuntimeError(f"CartBlanche22 {endpoint} returned HTTP {err.status}: {detail}") from None
    if zinc_looks_like_html(text):
        raise RuntimeError(
            "CartBlanche22 returned its HTML app shell instead of a JSON task receipt "
            f"for {endpoint} — the request was not understood as an API call (this is "
            "what happens for GET query-string requests or unknown form fields). "
            f"Form fields sent: {sorted(form)}")
    try:
        payload = json.loads(text)
    except ValueError:
        raise RuntimeError(f"CartBlanche22 {endpoint} returned a non-JSON body where a "
                           f"task receipt was expected: {zinc_body_excerpt(text)}") from None
    task = payload.get("task") if isinstance(payload, dict) else None
    if not task:
        keys = sorted(payload) if isinstance(payload, dict) else type(payload).__name__
        raise RuntimeError(f"CartBlanche22 {endpoint} response carried no task id "
                           f"(keys: {keys}) — the async submit contract may have changed.")
    return str(task)


def zinc_timeout_error(task, waited_s, last_transport_error):
    if last_transport_error:
        cause = (f"the last poll attempt hit a transport error ({last_transport_error}) — "
                 "this may be a connectivity problem, not server-side compute time")
    else:
        cause = "the server is likely still computing"
    return TimeoutError(
        f"ZINC task {task!r} did not complete within {waited_s:.0f}s — {cause}. Resume it "
        f"with the same call plus task_id={task!r} (nothing is resubmitted), or re-poll "
        f"{CARTBLANCHE.address('/search/result/{task}', path={'task': task})!r} later; otherwise retry "
        "with a narrower query (smaller dist / fewer ids) or a larger timeout_s.")


def cartblanche_poll(task, deadline, timeout_s):
    """GET /search/result/{task} every CARTBLANCHE_POLL_INTERVAL_S until the JSON
    body says status SUCCESS, or has no status and a "result" key (a
    status-less {"result": []} is a genuine zero-match completion); PENDING,
    STARTED, PROGRESS, RETRY, HTTP 429/502/503/504, a request that got no
    answer and one that the client held back (NotNow) count as still pending until the deadline, FAILURE and anything else
    raise. Each poll is sent once, and at most 50 MB of its body is read.
    Returns the payload; raises TimeoutError naming the task when the budget
    runs out."""
    last_transport_error = None
    while True:
        pending = False
        try:
            body = CARTBLANCHE.send("GET", "/search/result/{task}", path={"task": zinc_path_segment(task)},
                                    attempts=1, max_bytes=CARTBLANCHE_MAX_RESPONSE_BYTES).text()
            last_transport_error = None
            if zinc_looks_like_html(body):
                raise RuntimeError(f"polling ZINC task {task!r} returned the HTML app shell "
                                   "instead of JSON — the task id was not recognized by "
                                   "/search/result/.")
            try:
                payload = json.loads(body)
            except ValueError:
                raise RuntimeError(f"polling ZINC task {task!r} returned a non-JSON body: "
                                   f"{zinc_body_excerpt(body)}") from None
            state = payload.get("status") if isinstance(payload, dict) else None
            if state == "FAILURE":
                raise RuntimeError(
                    f"ZINC task {task!r} failed server-side (status FAILURE). Check the query "
                    "parameters (SMILES syntax, id formats) and retry; if it persists the "
                    "upstream worker may be unhealthy.")
            if isinstance(payload, dict) and (
                    state == "SUCCESS" or (state is None and "result" in payload)):
                return payload
            if state in CARTBLANCHE_PENDING_STATUSES or state is None:
                pending = True
            else:
                raise RuntimeError(f"ZINC task {task!r} reported unexpected status {state!r}.")
        except HttpError as err:
            if err.status not in CARTBLANCHE_TRANSIENT_CODES:
                raise RuntimeError(f"polling ZINC task {task!r} returned HTTP {err.status}: "
                                   f"{zinc_body_excerpt(err.body.decode('utf-8', errors='replace'))}") from None
            last_transport_error = None
            pending = True
        except NotNow:
            last_transport_error = None
            pending = True
        except ClientError as exc:
            if not cartblanche_no_answer(exc):
                raise
            last_transport_error = exc.__class__.__name__
            pending = True
        if pending and time.monotonic() >= deadline:
            raise zinc_timeout_error(task, timeout_s, last_transport_error)
        time.sleep(min(CARTBLANCHE_POLL_INTERVAL_S, cartblanche_remaining(deadline)))


def cartblanche_search(endpoint, form, timeout_s, task_id=None):
    """Submit a search (or adopt task_id and skip the submit) and poll it until it
    completes or max(5, timeout_s) seconds have passed since this call began. The
    call can run past that time: the submit is not cut short by it, and each poll
    is sent before it is checked. Returns (records, source_counts, notes): the
    result's per-source lists as one list, zinc22 first, each record tagged with its
    source, and under notes the parts of ZINC_SERVER_NOTES that are not empty."""
    budget = max(ZINC_MIN_TIMEOUT_S, float(timeout_s))
    deadline = time.monotonic() + budget
    if task_id is None:
        task = cartblanche_submit(endpoint, form)
    else:
        zinc_path_segment(task_id)
        task = str(task_id).strip()
    payload = cartblanche_poll(task, deadline, budget)
    result = payload.get("result")
    notes = {}
    if result is None:
        raise RuntimeError(f"ZINC task {task!r} finished without a result, which says nothing "
                           "about what ZINC holds.")
    if isinstance(result, list):   # some deployments return a bare single-source list
        grouped = {"zinc22": [r for r in result if isinstance(r, dict)]}
    elif isinstance(result, dict):
        grouped = {source: [r for r in rows if isinstance(r, dict)]
                   for source, rows in result.items()
                   if isinstance(rows, list) and source not in ZINC_SERVER_NOTES}
        notes = {name: result[key] for key, name in ZINC_SERVER_NOTES.items() if result.get(key)}
    else:
        raise RuntimeError(f"ZINC task {task!r} produced an unrecognized result shape "
                           f"({type(result).__name__}) — expected a dict keyed by source database.")
    ordered = [s for s in ZINC_SOURCE_ORDER if s in grouped]
    ordered += sorted(set(grouped) - set(ZINC_SOURCE_ORDER))
    records, counts = [], {}
    for source in ordered:
        counts[source] = len(grouped[source])
        records.extend({**row, "source": source} for row in grouped[source])
    return records, counts, notes


def zinc_parse_tranche(tranche_name):
    """Decode a tranche code H##P### or H##M### into ({heavy_atoms, logp},
    validated_code): heavy-atom count and the logP bin (P positive, M negative,
    value/100). Anything else, including the dict some endpoints send, gives None."""
    if not tranche_name or not isinstance(tranche_name, str):
        return None
    m = re.fullmatch(ZINC_TRANCHE_PATTERN, tranche_name.strip())
    if not m:
        return None
    sign = 1 if m.group(2) == "P" else -1
    return ({"heavy_atoms": int(m.group(1)), "logp": sign * int(m.group(3)) / 100.0},
            m.group(0))


def zinc_tranche_properties(rec):
    """{heavy_atoms, logp[, mwt]} from whichever tranche shape the record has:
    a pre-decoded tranche_details dict, a tranche dict {h_num, p_num}, or a
    tranche_name / tranche code string; None when none decodes."""
    details = rec.get("tranche_details")
    if isinstance(details, dict) and "heavy_atoms" in details:
        props = {"heavy_atoms": details.get("heavy_atoms"), "logp": details.get("logp")}
        if details.get("mwt") is not None:
            props["mwt"] = details["mwt"]
        return props
    tranche = rec.get("tranche_name") or rec.get("tranche")
    if isinstance(tranche, dict):
        tranche = f"{tranche.get('h_num', '')}{tranche.get('p_num', '')}"
    decoded = zinc_parse_tranche(tranche)
    return decoded[0] if decoded else None


def zinc_page(records, counts, notes, cap, query):
    """The one list-reply shape: total_available is how many records the server
    returned for this task (all sources), of which the first cap are kept; notes
    are cartblanche_search's."""
    page = []
    for rec in records[:cap]:
        props = zinc_tranche_properties(rec)
        page.append({**rec, "tranche_properties": props} if props else rec)
    return {"query": query, "total_available": len(records), "returned_count": len(page),
            "truncated": len(records) > len(page), "source_counts": counts, **notes,
            "records": page}


def zinc_max_results(n):
    return max(1, min(ZINC_MAX_RESULTS_CAP, int(n)))


def zinc_normalize_id(s):
    """ZINC12 or zinc12 -> ZINC000000000012 (prefix upper-cased, digits
    zero-padded to 12); anything else unchanged."""
    m = re.fullmatch(r"(ZINC[a-zA-Z]?)(\d+)", s, re.IGNORECASE)
    if not m:
        return s
    return f"{m.group(1).upper()}{int(m.group(2)):012d}"


def zinc_require_ids(ids, bound, what, pattern=None):
    """Strip and bound an id list before it is comma-joined into one form
    field: at least one, at most bound, no entry holding a comma or
    whitespace, and for ZINC ids the ZINC[letter]digits shape."""
    if isinstance(ids, str):
        ids = [ids]
    cleaned = [str(i).strip() for i in ids if str(i).strip()]
    if not cleaned:
        raise ValueError(f"provide at least one {what}")
    if len(cleaned) > bound:
        raise ValueError(f"{len(cleaned)} {what}s exceeds the per-call bound of {bound} — "
                         "split the lookup into smaller batches")
    for entry in cleaned:
        if re.search(r"[,\s]", entry):
            raise ValueError(f"{what} entry {entry!r} contains a comma or whitespace — pass "
                             "each id as its own list element (the per-call bound is "
                             f"{bound} and is enforced before the upstream join)")
        if pattern is not None and not re.match(pattern, entry, re.IGNORECASE):
            raise ValueError(f"{what} entry {entry!r} is not a valid {what} "
                             f"(expected pattern {pattern})")
    return cleaned


def zinc_search_by_id(zinc_ids, max_results=500, timeout_s=25.0, task_id=None):
    """Look up purchasable compounds by ZINC id (a list, at most 100, each
    matching ZINC[letter]digits): one POST to substances.txt with the ids
    comma-joined, then polling. Returns {query: {zinc_ids}, total_available,
    returned_count, truncated, source_counts: {zinc22: n, zinc20: n},
    records: [{zinc_id, smiles, tranche_name, catalogs, source,
    tranche_properties: {heavy_atoms, logp[, mwt]}}]}, and where ZINC sends them
    server_missing (what it says it has no answer for) and server_logs; an id
    with no match has no record. max_results is clamped to 1-500; timeout_s (at
    least 5) is the polling budget in seconds: polling stops when it runs out,
    while a submission that meets 429 or 502-504 is tried three times first, waiting as
    the site's Retry-After or the client's backoff says; task_id resumes the
    task a TimeoutError named."""
    ids = zinc_require_ids(zinc_ids, ZINC_MAX_IDS_PER_CALL, "ZINC id", ZINC_ID_PATTERN)
    cap = zinc_max_results(max_results)
    records, counts, notes = cartblanche_search(
        "substances.txt", {"zinc_ids": ",".join(ids), "output_fields": ZINC_OUTPUT_FIELDS},
        timeout_s, task_id)
    return zinc_page(records, counts, notes, cap, {"zinc_ids": ids})


def zinc_search_by_smiles(smiles, dist=0, adist=None, max_results=50, timeout_s=25.0,
                          task_id=None):
    """Structure search, exact and by similarity, through the one smiles.txt
    endpoint: dist is the distance bound 0-10 (0 exact structure, though a
    stereoisomer may match; 1-3 close analogs; 4-6 moderate; 7-10 diverse;
    larger is looser, slower and returns many more), adist the anonymous-graph
    (scaffold-shape) distance 0-10, defaulting to dist. Returns the list reply
    of zinc_search_by_id with query {smiles, dist, adist}."""
    if not isinstance(smiles, str) or not smiles.strip():
        raise ValueError("smiles must be a non-empty SMILES string")
    dist = int(dist)
    if not 0 <= dist <= 10:
        raise ValueError("dist must be 0-10 (0 = exact)")
    adist = dist if adist is None else int(adist)
    if not 0 <= adist <= 10:
        raise ValueError("adist must be 0-10 (anonymous-graph distance)")
    cap = zinc_max_results(max_results)
    records, counts, notes = cartblanche_search(
        "smiles.txt", {"smiles": smiles.strip(), "dist": dist, "adist": adist,
                       "output_fields": ZINC_OUTPUT_FIELDS}, timeout_s, task_id)
    return zinc_page(records, counts, notes, cap, {"smiles": smiles.strip(), "dist": dist, "adist": adist})


def zinc_search_by_supplier(supplier_codes, max_results=500, timeout_s=25.0, task_id=None):
    """Resolve vendor catalogue codes (a list, at most 100, e.g.
    MCULE-2311834287) to ZINC compounds through catitems.txt. Returns the
    list reply with query {supplier_codes}; records also carry supplier_code."""
    codes = zinc_require_ids(supplier_codes, ZINC_MAX_IDS_PER_CALL, "supplier code")
    cap = zinc_max_results(max_results)
    records, counts, notes = cartblanche_search(
        "catitems.txt", {"supplier_codes": ",".join(codes),
                         "output_fields": ZINC_SUPPLIER_OUTPUT_FIELDS}, timeout_s, task_id)
    return zinc_page(records, counts, notes, cap, {"supplier_codes": codes})


def zinc_get_3d(zinc_ids, timeout_s=25.0, task_id=None):
    """Locate docking-ready 3D files for at most 50 ZINC ids: looks the ids up
    (zero-padded to 12 digits) through substances.txt and returns where each
    compound's tranche sits in the file repository, fetching no file. Returns
    {query: {zinc_ids}, returned_count, structures: [{zinc_id, found: False} or
    {zinc_id, found: True, smiles, source, tranche_name, tranche_properties,
    download: {repository: the address of the file repository's /zinc22/ folder,
    tranche_path_pattern: "zinc-22*/H{nn}/{tranche}/", formats: {db2.gz,
    mol2.gz, sdf.gz, smi}}}], repository_note}, with server_missing and
    server_logs as in zinc_search_by_id; download is present only when the
    tranche code decodes."""
    ids = zinc_require_ids(zinc_ids, ZINC_MAX_IDS_3D, "ZINC id", ZINC_ID_PATTERN)
    canonical = [zinc_normalize_id(i) for i in ids]
    records, counts, notes = cartblanche_search(
        "substances.txt", {"zinc_ids": ",".join(canonical), "output_fields": ZINC_OUTPUT_FIELDS},
        timeout_s, task_id)
    by_id = {}
    for rec in records:
        rid = rec.get("zinc_id")
        if rid:
            by_id.setdefault(zinc_normalize_id(str(rid)), rec)
    structures = []
    for zid, czid in zip(ids, canonical):
        rec = by_id.get(czid)
        if rec is None:
            structures.append({"zinc_id": zid, "found": False})
            continue
        decoded = zinc_parse_tranche(rec.get("tranche_name") or rec.get("tranche"))
        props, tranche = decoded if decoded else (None, None)
        entry = {"zinc_id": rec.get("zinc_id") or czid, "found": True, "smiles": rec.get("smiles"),
                 "source": rec.get("source"), "tranche_name": tranche, "tranche_properties": props}
        if tranche and props:
            entry["download"] = {
                "repository": ZINC_FILES.address("/zinc22/"),
                "tranche_path_pattern": f"zinc-22*/H{props['heavy_atoms']:02d}/{tranche}/",
                "formats": dict(ZINC_3D_FORMATS),
            }
        structures.append(entry)
    return {"query": {"zinc_ids": ids}, "returned_count": len(structures),
            "structures": structures, **notes, "repository_note": ZINC_REPOSITORY_NOTE}

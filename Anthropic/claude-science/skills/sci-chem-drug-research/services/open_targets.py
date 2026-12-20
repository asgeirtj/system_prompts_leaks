"""HTTP bindings for this skill: the Open Targets Platform GraphQL
API through three fixed queries and a passthrough that returns the server's
errors in-band. Standard library only. Every request goes through OPEN_TARGETS,
made from the skill's own copy of client.py, which kernel.py loads by its path
before this file: it paces, retries and sends only to the site that client.json
and the egress folder beside it declare. kernel.py imports the four public
operations (open_targets_graphql, open_targets_disease_drugs,
open_targets_disease_targets, open_targets_drug); every other name here is
internal."""

import json
import time

from open_targets_skill_client import Client, HttpError

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
OPEN_TARGETS = Client("Open Targets")
# open_targets_graphql's own tries, for a 200 that is no answer: a body that is
# not a JSON object, or errors that are all "Internal server error".
ATTEMPTS = 3
BACKOFF_CAP_S = 30.0
TRIED_AGAIN_BY_THE_CLIENT = (429, 500, 502, 503, 504)


def _reject_blank(**named):
    """The blank-input guard: a provided but
    blank string criterion never reaches an upstream."""
    bad = sorted(k for k, v in named.items() if isinstance(v, str) and not v.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


# -------------------------------------------------------------- Open Targets

OT_DISEASE_DRUGS_QUERY = """\
query($id: String!) {
  disease(efoId: $id) {
    id name
    drugAndClinicalCandidates {
      count
      rows { id maxClinicalStage drug { id name drugType } }
    }
  }
}"""

OT_DISEASE_TARGETS_QUERY = """\
query($id: String!, $size: Int!) {
  disease(efoId: $id) {
    id name
    associatedTargets(page: {size: $size, index: 0}) {
      count
      rows { score target { id approvedSymbol } }
    }
  }
}"""

OT_DRUG_QUERY = """\
query($id: String!) {
  drug(chemblId: $id) {
    id name drugType maximumClinicalStage
    mechanismsOfAction {
      rows { mechanismOfAction actionType targets { id approvedSymbol } }
    }
  }
}"""


def _transient_graphql(errors):
    """True when every GraphQL error is the platform's transient "Internal
    server error" answer to a valid query."""
    if not isinstance(errors, list) or not errors:
        return False
    msgs = [str(e.get("message", "")).lower() for e in errors if isinstance(e, dict)]
    return bool(msgs) and all("internal server error" in m for m in msgs)


def open_targets_graphql(query, variables=None):
    """Run any GraphQL query against the Open Targets Platform API (POST
    /api/v4/graphql) and return {data, attempts}, plus errors when the server
    reports GraphQL errors and http_status when it is not 200. GraphQL errors
    are returned, not raised, so the query can be corrected from the message;
    a 200 whose errors are all "Internal server error" (a transient platform
    fault on valid queries) is tried again, up to 3 attempts in all, which
    attempts counts. HTTP 429/5xx and connection errors are tried again by
    client.py inside each attempt, after which it raises. Introspection
    queries work. Example: open_targets_graphql('query($id: String!){
    target(ensemblId: $id){ approvedSymbol associatedDiseases{ count } } }',
    {"id": "ENSG00000157764"})."""
    _reject_blank(query=query)
    payload = {"query": query}
    if variables:
        payload["variables"] = variables
    last = None
    for attempt in range(1, ATTEMPTS + 1):
        if attempt > 1:
            time.sleep(min(2 ** (attempt - 2), BACKOFF_CAP_S))
        # The POST only reads, so it may be sent again when it fails: repeatable=True.
        # A 400 is the platform's answer to a query it rejects; any other status comes
        # as HttpError, and is an answer too when its body is a JSON object.
        refusal = None
        try:
            r = OPEN_TARGETS.send("POST", "/api/v4/graphql", repeatable=True, body=payload,
                                  ok=(200, 400))
            status, raw, url, shown = r.status, r.body, r.url, r.shown
        except HttpError as err:
            if err.status in TRIED_AGAIN_BY_THE_CLIENT:
                raise
            refusal, status, raw, url, shown = err, err.status, err.body, err.url, err.shown
        try:
            body = json.loads(raw)
        except (ValueError, RecursionError):  # RecursionError: a body nested a thousand deep
            body = None
        if not isinstance(body, dict):
            if status != 200:
                raise refusal or HttpError(
                    f"POST {shown} -> HTTP {status}: {r.text()[:300]!r}",
                    status, r.headers, raw, url, shown)
            last = f"non-JSON response (HTTP {status})"
            continue
        errors = body.get("errors")
        if errors and _transient_graphql(errors) and attempt < ATTEMPTS:
            last = "GraphQL Internal server error"
            continue
        out = {"data": body.get("data"), "attempts": attempt}
        if errors:
            out["errors"] = errors
        if status != 200:
            out["http_status"] = status
        return out
    raise RuntimeError(f"POST {shown} failed after {ATTEMPTS} attempts ({last})")


def _ot_node(query, variables, root):
    """Run a fixed query and return data[root], or {errors} when the server
    reported GraphQL errors or the root resolved to null (unknown id)."""
    result = open_targets_graphql(query, variables)
    node = (result.get("data") or {}).get(root)
    if node is None:
        return {"errors": result.get("errors")
                or [{"message": f"{root} not found for {variables}"}]}
    return node


def open_targets_disease_drugs(efo_id, size=None):
    """Drugs and clinical candidates for a disease, Open Targets
    Disease.drugAndClinicalCandidates (the upstream replacement for
    knownDrugs). efo_id is the platform's disease id ("MONDO_0004992",
    "EFO_..."). Every row that Open Targets sends is kept, often hundreds and
    in no promised order; a size keeps only the first so many. Returns {id,
    name, drugAndClinicalCandidates: {count, rows: [{id, maxClinicalStage,
    drug: {id, name, drugType}}]}}, or {errors: [...]} on a GraphQL error or
    unknown id."""
    _reject_blank(efo_id=efo_id)
    node = _ot_node(OT_DISEASE_DRUGS_QUERY, {"id": efo_id}, "disease")
    cand = node.get("drugAndClinicalCandidates")
    if cand and isinstance(cand.get("rows"), list):
        cand["rows"] = cand["rows"][:size]
    return node


def open_targets_disease_targets(efo_id, size=25):
    """Targets most associated with a disease, ranked by Open Targets overall
    association score: Disease.associatedTargets(page: {size, index: 0}).
    efo_id as for open_targets_disease_drugs. Returns {id, name,
    associatedTargets: {count, rows: [{score, target: {id,
    approvedSymbol}}]}}, or {errors: [...]}."""
    _reject_blank(efo_id=efo_id)
    return _ot_node(OT_DISEASE_TARGETS_QUERY, {"id": efo_id, "size": size}, "disease")


def open_targets_drug(chembl_id):
    """A drug by ChEMBL id ("CHEMBL1201583"): drug(chemblId:). Returns {id,
    name, drugType, maximumClinicalStage, mechanismsOfAction: {rows:
    [{mechanismOfAction, actionType, targets: [{id, approvedSymbol}]}]}}, or
    {errors: [...]}."""
    _reject_blank(chembl_id=chembl_id)
    return _ot_node(OT_DRUG_QUERY, {"id": chembl_id}, "drug")

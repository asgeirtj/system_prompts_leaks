#!/usr/bin/env python3
"""Deterministic diff and history for the recurring business brief.

This script is the "script as diff" layer: it owns the per-job
measurements and computes exact, checkable comparisons. It does not call
any connector, does not choose a finding, and does not judge whether a
change is meaningful. It keeps no record of what the owner was told: the
main agent decides that from the visible chat when it delivers the
brief, so a reply that never published can't hide a finding.

State file (JSON, one per scheduled job):

    {"version": 1, "job_id": "<id>", "business_ref": "<facebook:id ...>",
     "sources": {"<source>": {"last_called_at": "<ISO 8601>",
                              "last_data_through": "<ISO 8601>",
                              "last_seen": {},
                              "last_figures": [...]}},
     "history": [{"date": "YYYY-MM-DD", "source": "...", "window": "...",
                  "figures": [...], "called_at": "...",
                  "data_through": "...", "last_seen": {}}, ...]}

The history holds at most 7 entries: measurements from source reads that
succeeded, oldest first. A run whose reads failed adds no entry.

Verbs (each prints one JSON object with a top-level "ok" field):

    read   --state PATH [--job-id ID]
        Print the stored state, or an empty baseline when the file is
        missing. Never writes.
    diff   --state PATH [--job-id ID] (--json STR | --input FILE)
        Compare candidate figures against the stored measurements. Never
        writes. See diff_observations() for the input and output shapes.
    record --state PATH [--job-id ID] [--business-ref REF]
           (--json STR | --input FILE)
        Append one successful read's measurements to the history, cap it
        at 7 entries, and update that source's watermarks. Writes
        atomically. The
        first record with --business-ref stores the job's business
        reference; a later record with a different one is an error.

When --state is omitted, --job-id is required and the state path is
~/workspace/scheduled_state/<job_id>.json. A state file holding a
different job_id is an error: state must never leak across jobs.

Figure shape (agent-extracted from a connector read; the script never
sees a raw connector payload):

    {"metric": "...", "metric_key": "...", "value": <number or string>,
     "item": "...", "window": "...", "window_kind": "1-day" | "7-day" | ...,
     "unit": "...", "currency": "...", "attribution": "...",
     "window_start": "<ISO 8601>", "window_end": "<ISO 8601>"}

"source" is the connector id of the read, such as "facebook_cli",
"instagram" or "meta_ads", never a display name, so one source keeps one
history however it is labelled elsewhere. "item" names the exact thing measured, such as a post, campaign or ad
account id. Two figures are comparable only when source, item, metric,
window kind (or window label), unit, currency, and attribution all
match, so one post's count is never read as a change to another's. Set
metric_key only to a stable identifier from the source. Two keyed figures
match by that identifier; figures without one match only other unkeyed
figures with the same normalized label. A missing figure is never treated as zero: with no previous figure the status
is "new". Timestamps are stored as given; "called_at" is when the
connector was called and "data_through" is the newest data in the
returned window. The diff uses the data window, never the call date.

Only the Python standard library is used.
"""

import argparse
import json
import math
import os
import re
import sys
import tempfile
from datetime import datetime, timezone

VERSION = 1
HISTORY_LIMIT = 7
SOURCE_ID = re.compile(r"[a-z0-9][a-z0-9._-]*|custom\.[A-Za-z0-9._-]+")
HISTORY_FIELDS = ("date", "source", "window", "figures", "called_at",
                  "data_through", "last_seen")
FIGURE_TEXT_FIELDS = ("item", "metric_key", "window", "window_kind", "unit",
                      "currency", "attribution", "window_start", "window_end")
LAST_SEEN_KEYS = 10
LAST_SEEN_IDS = 20
ID_LENGTH = 200
DEFAULT_STATE_DIR = os.path.join("~", "workspace", "scheduled_state")


class BriefDiffError(Exception):
    """A usage, validation, or state error reported as {"ok": false}."""


def _norm_text(value):
    """Normalize a string for exact comparison, or None when absent."""
    if value is None:
        return None
    if not isinstance(value, str):
        raise BriefDiffError("expected a string, got %s" % type(value).__name__)
    return " ".join(value.strip().casefold().split())


def _require_object(value, what):
    if not isinstance(value, dict):
        raise BriefDiffError("%s must be a JSON object" % what)
    return value


def _require_string(mapping, field, what):
    value = mapping.get(field)
    if not isinstance(value, str) or not value.strip():
        raise BriefDiffError("%s requires a non-empty string %r" % (what, field))
    return value


def _require_source(mapping, what):
    """The read's connector id: a shipped id in lowercase letters, digits, ".",
    "_" or "-", or a custom connector's custom.<name>, matched exactly."""
    source = _require_string(mapping, "source", what)
    if len(source) > ID_LENGTH or not SOURCE_ID.fullmatch(source):
        raise BriefDiffError(
            "%s source must be the connector id, such as facebook_cli, meta_ads "
            "or custom.square, not a display name" % what)
    return source


def _optional_string(mapping, field, what):
    value = mapping.get(field)
    if value is None:
        return None
    if not isinstance(value, str):
        raise BriefDiffError("%s field %r must be a string" % (what, field))
    return value


def _parse_timestamp(value, what):
    """Parse an ISO 8601 timestamp, or None; only used for ordering. A
    timestamp or date without an offset is read as UTC, so one read that
    gives a date and another that gives an offset still compare."""
    if value is None:
        return None
    if not isinstance(value, str):
        raise BriefDiffError("%s timestamp must be a string" % what)
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    return parsed if parsed.tzinfo is not None else parsed.replace(tzinfo=timezone.utc)


def _validate_figure(raw, what):
    """Validate one figure and return its stored form (a copy)."""
    figure = _require_object(raw, "%s figure" % what)
    _require_string(figure, "metric", "%s figure" % what)
    if "value" not in figure:
        raise BriefDiffError("%s figure requires a value" % what)
    value = figure["value"]
    if isinstance(value, bool) or value is None:
        raise BriefDiffError("%s figure value must be a number or string" % what)
    if isinstance(value, (int, float)):
        if not math.isfinite(value):
            raise BriefDiffError("%s figure value must be finite" % what)
    elif not isinstance(value, str):
        raise BriefDiffError("%s figure value must be a number or string" % what)
    for field in FIGURE_TEXT_FIELDS:
        _optional_string(figure, field, "%s figure" % what)
    metric_key = figure.get("metric_key")
    if metric_key is not None and (not metric_key.strip() or len(metric_key) > ID_LENGTH):
        raise BriefDiffError("%s figure metric_key must be a non-empty id of up to %d characters"
                             % (what, ID_LENGTH))
    return {key: figure[key] for key in ("metric", "value", *FIGURE_TEXT_FIELDS)
            if key in figure}


def _validate_last_seen(raw, what):
    """Bounded last-seen ids: source names to one id or a short list of ids."""
    if raw is None:
        return None
    if not isinstance(raw, dict) or len(raw) > LAST_SEEN_KEYS:
        raise BriefDiffError("%s last_seen must be an object with at most %d keys"
                             % (what, LAST_SEEN_KEYS))
    stored = {}
    for key, value in raw.items():
        ids = value if isinstance(value, list) else [value]
        if (not isinstance(key, str) or len(ids) > LAST_SEEN_IDS
                or not all(isinstance(i, str) and 0 < len(i) <= ID_LENGTH for i in ids)):
            raise BriefDiffError(
                "%s last_seen values must be an id or at most %d ids of up to %d characters"
                % (what, LAST_SEEN_IDS, ID_LENGTH))
        stored[key] = value
    return stored


def _validate_figures(raw, what):
    if raw is None:
        return []
    if not isinstance(raw, list):
        raise BriefDiffError("%s figures must be a list" % what)
    return [_validate_figure(figure, what) for figure in raw]


def _has_item(figure):
    return bool(_norm_text(figure.get("item")))


def _comparable_key(source, figure):
    """The exact key two figures must share to be comparable."""
    window = _norm_text(figure.get("window_kind")) or _norm_text(figure.get("window"))
    return (
        _norm_text(source),
        _norm_text(figure.get("item")),
        _metric_identity(figure),
        window,
        _norm_text(figure.get("unit")),
        _norm_text(figure.get("currency")),
        _norm_text(figure.get("attribution")),
    )


def _metric_identity(figure):
    """Match a source key exactly, or use the label for an unkeyed figure."""
    key = figure.get("metric_key")
    return ("key", key) if key is not None else ("label", _norm_text(figure.get("metric")))


def _metric_key(figure):
    """The same metric on the same item, whatever its window or unit."""
    return (_norm_text(figure.get("item")), _metric_identity(figure))


def _since_earliest(earliest, value, previous_value):
    """The change against the oldest comparable figure, when it differs from
    the previous one."""
    if earliest is None or not _is_number(value):
        return None
    date, original = earliest
    earliest_value = original["value"]
    if earliest_value == previous_value:
        return None
    delta = value - earliest_value
    return {
        "date": date,
        "value": earliest_value,
        "window": original.get("window"),
        "window_kind": original.get("window_kind"),
        "window_start": original.get("window_start"),
        "window_end": original.get("window_end"),
        "delta": delta,
        "delta_pct": (delta / abs(earliest_value) * 100) if earliest_value != 0 else None,
        "comparable": True,
    }


def _empty_state(job_id):
    return {"version": VERSION, "job_id": job_id, "sources": {}, "history": []}


def _stored_last_seen(raw):
    """Last-seen ids from an older state file, or None when they don't fit
    today's bounds, so an older job stays readable without keeping them."""
    try:
        return _validate_last_seen(raw, "state file")
    except BriefDiffError:
        return None


def _validate_state(raw, job_id):
    """Validate stored state and return its normalized form."""
    state = _require_object(raw, "state file")
    if state.get("version") != VERSION:
        raise BriefDiffError("state file version must be %d" % VERSION)
    stored_job_id = state.get("job_id")
    if job_id is not None and stored_job_id is not None and stored_job_id != job_id:
        raise BriefDiffError("state file belongs to a different job_id")
    business_ref = state.get("business_ref")
    if business_ref is not None and (
            not isinstance(business_ref, str) or not business_ref.strip()):
        raise BriefDiffError("state file business_ref must be a non-empty string")
    sources = state.get("sources")
    if not isinstance(sources, dict):
        raise BriefDiffError("state file sources must be an object")
    normalized_sources = {}
    for source, entry in sources.items():
        _require_object(entry, "state file source entry")
        if not isinstance(entry.get("last_figures", []), list):
            raise BriefDiffError("state file last_figures must be a list")
        stored = {key: entry[key] for key in ("last_called_at", "last_data_through")
                  if isinstance(entry.get(key), str)}
        last_seen = _stored_last_seen(entry.get("last_seen"))
        if last_seen is not None:
            stored["last_seen"] = last_seen
        stored["last_figures"] = _validate_figures(entry.get("last_figures", []), "state file")
        normalized_sources[source] = stored
    history = state.get("history")
    if not isinstance(history, list):
        raise BriefDiffError("state file history must be a list")
    normalized_history = []
    for entry in history:
        _require_object(entry, "state file history entry")
        _require_string(entry, "date", "history entry")
        _require_string(entry, "source", "history entry")
        stored = {key: entry[key] for key in HISTORY_FIELDS
                  if key in entry and key not in ("figures", "last_seen")}
        stored["figures"] = _validate_figures(entry.get("figures"), "history entry")
        last_seen = _stored_last_seen(entry.get("last_seen"))
        if last_seen is not None:
            stored["last_seen"] = last_seen
        normalized_history.append(stored)
    normalized = {
        "version": VERSION,
        "job_id": stored_job_id if stored_job_id is not None else job_id,
        "sources": normalized_sources,
        "history": normalized_history,
    }
    if business_ref is not None:
        normalized["business_ref"] = business_ref
    return normalized


def _resolve_state_path(state_path, job_id):
    if state_path:
        return os.path.expanduser(state_path)
    if job_id:
        return os.path.expanduser(os.path.join(DEFAULT_STATE_DIR, job_id + ".json"))
    raise BriefDiffError("either --state or --job-id is required")


def _load_state(path, job_id):
    """Load state, or an empty baseline when the file is missing."""
    try:
        with open(path, encoding="utf-8") as handle:
            raw = json.load(handle)
    except FileNotFoundError:
        return _empty_state(job_id), False
    except json.JSONDecodeError as exc:
        raise BriefDiffError("state file %s is not valid JSON: %s" % (path, exc))
    except OSError as exc:
        raise BriefDiffError("cannot read state file %s: %s" % (path, exc))
    return _validate_state(raw, job_id), True


def _save_state(path, state):
    """Write state atomically: temp file in the same directory + replace."""
    directory = os.path.dirname(path) or "."
    try:
        os.makedirs(directory, exist_ok=True)
        fd, tmp_path = tempfile.mkstemp(dir=directory, prefix=".brief_diff-", suffix=".tmp")
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as handle:
                json.dump(state, handle, ensure_ascii=False, indent=2, sort_keys=True)
                handle.write("\n")
                handle.flush()
                os.fsync(handle.fileno())
            os.replace(tmp_path, path)
        except BaseException:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass
            raise
    except OSError as exc:
        raise BriefDiffError("cannot write state file %s: %s" % (path, exc))


def _is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def diff_observations(state, observations):
    """Compare candidate observations against stored state (read-only).

    Input: {"source": str, "called_at": str, "data_through": str,
            "last_seen": {}, "figures": [...]}
    Only "source" is required.

    Output per figure: status "new" (no previous figure), "unchanged",
    "changed", "incomparable" (a previous figure for the same metric,
    item and source exists under a different window/unit/currency/
    attribution), or "recorded" (a non-numeric value: stored, never
    differenced). "delta" and "delta_pct" are numbers only for numeric
    "changed" figures. delta_pct is the change as a percent of the previous
    value, so 42 to 50 is about 19.05, and it is null when the previous value
    is 0.

    A comparable numeric figure also gets "since_earliest": the change
    against the oldest comparable figure still in history, with that entry's
    date and the matched figure's reporting window, so a slow climb shows as one total, not only as
    small daily steps. It is given even when the previous read didn't include
    that item, so its status there stays "new" or "incomparable". It is null
    when history holds no comparable figure other than the previous one.
    """
    observations = _require_object(observations, "observations")
    source = _require_source(observations, "observations")
    figures = _validate_figures(observations.get("figures"), "observations")
    _validate_last_seen(observations.get("last_seen"), "observations")

    previous = state.get("sources", {}).get(source, {})
    previous_figures = previous.get("last_figures", [])
    if not isinstance(previous_figures, list):
        previous_figures = []
    previous_by_key = {}
    previous_by_metric = {}
    for figure in previous_figures:
        if _has_item(figure):
            previous_by_key.setdefault(_comparable_key(source, figure), figure)
        previous_by_metric.setdefault(_metric_key(figure), figure)

    earliest_by_key = {}
    for entry in state.get("history", []):
        if entry.get("source") != source:
            continue
        for old in entry.get("figures", []):
            if _has_item(old) and _is_number(old.get("value")):
                earliest_by_key.setdefault(
                    _comparable_key(source, old), (entry.get("date"), old))

    compared = []
    for figure in figures:
        key = _comparable_key(source, figure)
        prev = previous_by_key.get(key) if _has_item(figure) else None
        if prev is not None:
            if _is_number(figure["value"]) and _is_number(prev["value"]):
                delta = figure["value"] - prev["value"]
                status = "unchanged" if delta == 0 else "changed"
                delta_pct = (delta / abs(prev["value"]) * 100) if prev["value"] != 0 else None
            else:
                delta, delta_pct = None, None
                status = "unchanged" if figure["value"] == prev["value"] else "recorded"
            compared.append({
                "metric": figure["metric"],
                "value": figure["value"],
                "previous_value": prev["value"],
                "previous_window": prev.get("window"),
                "status": status,
                "delta": delta,
                "delta_pct": delta_pct,
                "since_earliest": _since_earliest(
                    earliest_by_key.get(key), figure["value"], prev["value"]),
                "comparable": True,
            })
            continue
        since_earliest = _since_earliest(
            earliest_by_key.get(key) if _has_item(figure) else None, figure["value"], None)
        prev_same_metric = previous_by_metric.get(_metric_key(figure))
        if prev_same_metric is not None:
            compared.append({
                "metric": figure["metric"],
                "value": figure["value"],
                "previous_value": prev_same_metric["value"],
                "previous_window": prev_same_metric.get("window"),
                "status": "incomparable",
                "delta": None,
                "delta_pct": None,
                "since_earliest": since_earliest,
                "comparable": False,
            })
        else:
            compared.append({
                "metric": figure["metric"],
                "value": figure["value"],
                "previous_value": None,
                "previous_window": None,
                "status": "new",
                "delta": None,
                "delta_pct": None,
                "since_earliest": since_earliest,
                "comparable": False,
            })


    previous_through = _parse_timestamp(previous.get("last_data_through"), "state")
    new_through = _parse_timestamp(observations.get("data_through"), "observations")
    if previous_through is not None and new_through is not None:
        data_through_newer = new_through > previous_through
    else:
        data_through_newer = None

    return {
        "ok": True,
        "source": source,
        "figures": compared,
        "previous_called_at": previous.get("last_called_at"),
        "previous_data_through": previous.get("last_data_through"),
        "previous_last_seen": previous.get("last_seen"),
        "data_through_newer": data_through_newer,
    }


def _validate_history_entry(raw):
    """Validate one read's measurements and return their stored form."""
    entry = _require_object(raw, "entry")
    date = _require_string(entry, "date", "entry")
    try:
        datetime.strptime(date, "%Y-%m-%d")
    except ValueError:
        raise BriefDiffError("entry date must be YYYY-MM-DD")
    source = _require_source(entry, "entry")
    stored = {
        "date": date,
        "source": source,
        "window": _optional_string(entry, "window", "entry"),
        "figures": _validate_figures(entry.get("figures"), "entry"),
        "called_at": _optional_string(entry, "called_at", "entry"),
        "data_through": _optional_string(entry, "data_through", "entry"),
    }
    last_seen = _validate_last_seen(entry.get("last_seen"), "entry")
    if last_seen is not None:
        stored["last_seen"] = last_seen
    return {key: value for key, value in stored.items() if value is not None}


def record_entry(state, raw_entry, business_ref=None):
    """Append one read's measurements, cap history, update watermarks (pure)."""
    stored_ref = state.get("business_ref")
    if business_ref is not None:
        if not isinstance(business_ref, str) or not business_ref.strip():
            raise BriefDiffError("--business-ref must be a non-empty string")
        if stored_ref is not None and stored_ref != business_ref:
            raise BriefDiffError("state file belongs to a different business_ref")
        stored_ref = business_ref
    entry = _validate_history_entry(raw_entry)
    history = list(state.get("history", []))
    history.append(entry)
    dropped = len(history) > HISTORY_LIMIT
    if dropped:
        history = history[-HISTORY_LIMIT:]
    sources = dict(state.get("sources", {}))
    source_entry = dict(sources.get(entry["source"], {}))
    if entry.get("called_at") is not None:
        source_entry["last_called_at"] = entry["called_at"]
    if entry.get("data_through") is not None:
        source_entry["last_data_through"] = entry["data_through"]
    if entry.get("last_seen") is not None:
        source_entry["last_seen"] = entry["last_seen"]
    source_entry["last_figures"] = list(entry["figures"])
    sources[entry["source"]] = source_entry
    new_state = {
        "version": VERSION,
        "job_id": state.get("job_id"),
        "sources": sources,
        "history": history,
    }
    if stored_ref is not None:
        new_state["business_ref"] = stored_ref
    return new_state, dropped


def _load_input(args):
    """Load the --json argument, --input file, or stdin ("-")."""
    if args.json is not None:
        text = args.json
    elif args.input == "-":
        text = sys.stdin.read()
    else:
        try:
            with open(args.input, encoding="utf-8") as handle:
                text = handle.read()
        except OSError as exc:
            raise BriefDiffError("cannot read input file %s: %s" % (args.input, exc))
    try:
        return json.loads(text)
    except json.JSONDecodeError as exc:
        raise BriefDiffError("input is not valid JSON: %s" % exc)


def _emit(payload):
    print(json.dumps(payload, ensure_ascii=False, sort_keys=True))


def _add_state_arguments(parser):
    parser.add_argument("--state", default=None,
                        help="path to the JSON state file")
    parser.add_argument("--job-id", default=None,
                        help="scheduler id for this job; used in the "
                        "default state path and checked against the file")


def _add_input_arguments(parser):
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--json", default=None,
                       help="the observations or entry object as a JSON string")
    group.add_argument("--input", default=None,
                       help="file holding the JSON object, or - for stdin")


def _command_read(args):
    path = _resolve_state_path(args.state, args.job_id)
    state, exists = _load_state(path, args.job_id)
    return {"ok": True, "exists": exists, "state": state}


def _command_diff(args):
    path = _resolve_state_path(args.state, args.job_id)
    state, _exists = _load_state(path, args.job_id)
    return diff_observations(state, _load_input(args))


def _command_record(args):
    path = _resolve_state_path(args.state, args.job_id)
    state, _exists = _load_state(path, args.job_id)
    new_state, dropped = record_entry(state, _load_input(args), args.business_ref)
    _save_state(path, new_state)
    return {"ok": True, "dropped": dropped,
            "history_count": len(new_state["history"]), "state": new_state}


def _build_parser():
    parser = argparse.ArgumentParser(
        prog="brief_diff.py",
        description="Deterministic diff and history for the recurring "
        "business brief. Each verb prints one JSON object with a "
        "top-level 'ok' field.")
    subparsers = parser.add_subparsers(dest="verb", required=True)

    read_parser = subparsers.add_parser("read", help="print the stored state")
    _add_state_arguments(read_parser)
    read_parser.set_defaults(func=_command_read)

    diff_parser = subparsers.add_parser(
        "diff", help="compare candidate observations against stored state")
    _add_state_arguments(diff_parser)
    _add_input_arguments(diff_parser)
    diff_parser.set_defaults(func=_command_diff)

    record_parser = subparsers.add_parser(
        "record", help="append one read's measurements and update watermarks")
    _add_state_arguments(record_parser)
    _add_input_arguments(record_parser)
    record_parser.add_argument("--business-ref", default=None,
                               help="the job's exact business reference")
    record_parser.set_defaults(func=_command_record)

    return parser


def main(argv=None):
    parser = _build_parser()
    args = parser.parse_args(argv)
    try:
        result = args.func(args)
    except BriefDiffError as exc:
        _emit({"ok": False, "error": str(exc)})
        return 1
    _emit(result)
    return 0


if __name__ == "__main__":
    sys.exit(main())

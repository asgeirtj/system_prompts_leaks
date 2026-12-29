"""Content-free, best-effort observations of one podcast helper attempt."""

import json
import os
import re
import time
import uuid


_CODE = re.compile(r"[a-z][a-z0-9_]{0,63}")


class SynthesisFailed(RuntimeError):
    """tts exited with an error. `code` is the closed `failure_reason` tts reported
    for the render, or `unknown` when it reported none."""

    def __init__(self, message, code):
        super().__init__(message)
        self.code = code


def tts_failure_code(stderr):
    """The `failure_reason` tts reported on a failed `--podcast` render: the field of
    its one-line JSON report, never the error's wording. `unknown` without one."""
    for line in (stderr or "").splitlines():
        line = line.strip()
        if not (line.startswith("{") and "failure_reason" in line):
            continue
        try:
            report = json.loads(line)
        except (ValueError, RecursionError):
            continue
        code = report.get("failure_reason") if isinstance(report, dict) else None
        if isinstance(code, str) and _CODE.fullmatch(code):
            return code
    return "unknown"


def generation_error_code(error, stage):
    """The closed error code of a failed attempt: a synthesis failure's tts code,
    `tts_output_unreadable` when tts succeeded but its result could not be read,
    else none."""
    if isinstance(error, SynthesisFailed):
        return error.code
    if stage == "synthesis" and isinstance(error, ValueError):
        return "tts_output_unreadable"
    return None


def trace_context():
    """The asking turn's `JARVIS_TRACE_CONTEXT` object, or None."""
    try:
        value = json.loads(os.environ.get("JARVIS_TRACE_CONTEXT", ""))
    except (ValueError, RecursionError):
        return None
    return value if isinstance(value, dict) else None


def _request_id(attempt_id):
    request_id = (trace_context() or {}).get("request_id")
    if isinstance(request_id, str) and request_id.strip():
        return request_id.strip()

    tool_call_id = os.environ.get("JARVIS_TOOL_CALL_ID", "").strip()
    if tool_call_id:
        return f"tool:{tool_call_id}"
    return os.environ.get("JARVIS_REQUEST_ID", "").strip() or attempt_id


def _attempt_trace(request_trace, generation_id, retry):
    """What `request_trace(generation_id, retry)` returns, or None when it fails."""
    if request_trace is None:
        return None
    try:
        trace = request_trace(generation_id, retry)
    except Exception:
        return None
    return trace if isinstance(trace, dict) else None


class GenerationTelemetry:
    def __init__(self, retry_generation, send, series_id=None, request_trace=None):
        self.generation_id = str(retry_generation or uuid.uuid4())
        self.attempt_id = str(uuid.uuid4())
        self.retry = retry_generation is not None
        self.request_id = _request_id(self.attempt_id)
        self.request_trace = _attempt_trace(request_trace, self.generation_id, self.retry)
        self.stage = "prepare"
        # generate's script check once it ran: the content-free numbers from
        # podcast_script_check.telemetry_fields.
        self.script_check = None
        self._send = send
        self._started = time.monotonic()
        self._finished = False
        start = {"event": "start"}
        if series_id is not None:
            start["series_id"] = series_id
        self._emit(start)

    def result_fields(self):
        return {
            "generation_trace_id": self.generation_id,
            "generation_attempt_id": self.attempt_id,
        }

    def finish(self, outcome, episode_id=None, series_id=None, error_code=None):
        if self._finished:
            return
        self._finished = True
        observation = {
            "event": "end",
            "outcome": outcome,
            "stage": self.stage,
            "elapsed_ms": min(2**32 - 1, max(0, int(
                (time.monotonic() - self._started) * 1000
            ))),
        }
        if self.script_check is not None:
            observation["script_check"] = self.script_check
        if outcome == "error" and error_code is not None:
            observation["error_code"] = error_code
        if outcome == "success":
            if episode_id is not None:
                observation["episode_id"] = episode_id
            if series_id is not None:
                observation["series_id"] = series_id
        self._emit(observation)

    def _emit(self, observation):
        try:
            payload = {
                "generation_id": self.generation_id,
                "attempt_id": self.attempt_id,
                "retry": self.retry,
                "observation": observation,
            }
            if self.request_trace is not None:
                payload["request_trace"] = self.request_trace
            self._send(payload, self.request_id)
        except Exception:
            # Telemetry outages must not change synthesis or the helper result.
            pass

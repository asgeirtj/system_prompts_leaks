"""Dream Render task monitor: one pending result per wait, kept until acknowledged.

The shell adapter owns hook state and decisions. A result that stops the wait
is saved as a pending event with a stable `event_id`; a worker verifies it with
`verify-event`, and only a verified read acknowledges it. A failed verification
leaves it pending, and the poller wakes again after a cooldown. Muse's own
foreground read acknowledges the same event with `acknowledge`, so a late worker
finds `event_not_pending` and stays quiet. Wake payloads hold only ids and fixed
words, never Dream Render's text.
"""

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time

MAX_DURATION = 60 * 60
HOOK_PREFIX = "dreamrender-task-"
# Hook ids are at most 64 characters: the prefix leaves 47 for the task id.
PROJECT_ID = re.compile(r"[a-z0-9_]{1,47}")
REQUEST_ID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")
FAILED_RUN = {"failed"}
STOPPED_RUN = {"cancelled", "superseded"}
RESULTS = ("approval", "pending_decision", "final_output", "failed", "stopped")
# A pending event wakes again after this long until a worker or Muse
# acknowledges it.
REWAKE_SECONDS = 120
MAX_HANDLED = 16
# Failed reads back off (30 s doubling to 5 min), as the order monitors do,
# and wake once when the task has not been read for this long.
UNAVAILABLE_SECONDS = 300
EVENT_ID = re.compile(r"[0-9a-f]{64}")


def hook_id_for(project_id, request_id):
    return HOOK_PREFIX + (project_id or request_id)


def event_id_for(read_id, result):
    """The same for the hook's read and Muse's: the ID the hook reads with and
    what stopped the wait. Dream Render's cursor is not used: it differs by the
    ID a read used."""
    return hashlib.sha256(f"{read_id}\0{result}".encode()).hexdigest()


def read_id_of(state):
    return state["project_id"] or state["request_id"]


def read_task(project_id, request_id):
    arguments = {"timeout_s": 0}
    if project_id:
        arguments["project_id"] = project_id
    else:
        arguments["request_id"] = request_id
    try:
        result = subprocess.run(
            [
                "/opt/hatch/bin/dreamrender-connector-cli",
                "get_creative_task",
                "--arguments-json",
                json.dumps(arguments),
            ],
            capture_output=True,
            timeout=25,
            check=False,
        )
        if result.returncode != 0 or len(result.stdout) > 4 * 1024 * 1024:
            return {}
        return json.loads(result.stdout)
    except (OSError, subprocess.TimeoutExpired, ValueError):
        return {}


def task_of(response, project_id):
    if not isinstance(response, dict) or response.get("isError") is True:
        raise ValueError("task_read_failed")
    body = response["structuredContent"]
    if not isinstance(body, dict) or type(body.get("stop_waiting")) is not bool:
        raise ValueError("task_read_failed")
    if project_id and body.get("project_id") != project_id:
        raise ValueError("wrong_task")
    return body


def run_status(body):
    run = body.get("run")
    status = run.get("status") if isinstance(run, dict) else None
    return status if isinstance(status, str) and 0 < len(status) <= 64 else None


def result_of(body):
    """What stopped the wait, in the order Dream Render decides `stop_waiting`."""
    status = run_status(body)
    if status in FAILED_RUN or body.get("admission_state") == "failed":
        return "failed"
    if status in STOPPED_RUN:
        return "stopped"
    if body.get("final_output_ready") is True:
        return "final_output"
    if body.get("approval") is not None:
        return "approval"
    if body.get("pending_decision") is not None:
        return "pending_decision"
    return "stopped"


def fresh(state, now, ttl):
    state.update(
        created_at=now,
        expires_at=now + ttl,
        last_status=None,
        pending=None,
        handled=[],
        next_wake_at=now,
        failures=0,
        next_read_at=now,
        last_success_at=now,
        unavailable_reported=False,
    )
    return state


def baseline(state, hook_id, project_id, request_id, now, ttl):
    if project_id and not PROJECT_ID.fullmatch(project_id):
        raise ValueError("project ID must be Dream Render's project_id")
    if request_id and not REQUEST_ID.fullmatch(request_id):
        raise ValueError("request ID must be Dream Render's request_id")
    if not (project_id or request_id):
        raise ValueError("give --project-id or --request-id")
    if hook_id != hook_id_for(project_id, request_id):
        raise ValueError("hook ID must be " + hook_id_for(project_id, request_id))
    if not 60 <= ttl <= MAX_DURATION:
        raise ValueError("duration must be 60 through 3600 seconds")
    if state:
        validate(state, hook_id)
        # Baseline starts a new wait on the same hook, such as for the video
        # after the storyboard; the earlier wait's result was shown by then.
        fresh(state, now, ttl)
        return {"ok": True, "expires_at": state["expires_at"], "state": state}
    state = {
        "version": 2,
        "hook_id": hook_id,
        "project_id": project_id or None,
        "request_id": request_id or None,
    }
    fresh(state, now, ttl)
    return {"ok": True, "expires_at": state["expires_at"], "state": state}


def validate(state, hook_id):
    ids = (state["project_id"], state["request_id"])
    pending = state["pending"]
    if (
        not isinstance(state, dict)
        or state["version"] != 2
        or state["hook_id"] != hook_id
        or not all(i is None or isinstance(i, str) for i in ids)
        or not (state["project_id"] is None or PROJECT_ID.fullmatch(state["project_id"]))
        or not (state["request_id"] is None or REQUEST_ID.fullmatch(state["request_id"]))
        or hook_id != hook_id_for(*ids)
        or not all(
            type(state[k]) is int
            for k in ("created_at", "expires_at", "next_wake_at", "failures", "next_read_at", "last_success_at")
        )
        or type(state["unavailable_reported"]) is not bool
        or not 60 <= state["expires_at"] - state["created_at"] <= MAX_DURATION
        or not (state["last_status"] is None or isinstance(state["last_status"], str))
        or not isinstance(state["handled"], list)
        or len(state["handled"]) > MAX_HANDLED
        or not all(isinstance(e, str) and len(e) == 64 for e in state["handled"])
        or not (
            pending is None
            or (
                isinstance(pending, dict)
                and isinstance(pending["event_id"], str)
                and len(pending["event_id"]) == 64
                and pending["result"] in RESULTS
            )
        )
    ):
        raise ValueError("invalid_monitor_state")


def decision(state, reason, payload=None, *, wake=False, disable=False):
    return {
        "state": state,
        "decision": "wake" if wake else "silent",
        "reason": reason,
        "payload": payload or {},
        "disable": disable,
    }


def handle(state, event_id):
    if event_id not in state["handled"]:
        state["handled"] = (state["handled"] + [event_id])[-MAX_HANDLED:]
    if state["pending"] and state["pending"]["event_id"] == event_id:
        state["pending"] = None


def poll(state, hook_id, now, fetch=read_task):
    try:
        validate(state, hook_id)
    except (KeyError, TypeError, ValueError, AttributeError):
        return {
            "decision": "wake",
            "reason": "monitor_state_unavailable",
            "payload": {"needs_review": True},
            "disable": True,
        }
    # Stop only after this wait's result was acknowledged. A worker whose
    # verification read fails must not consume the result by disabling the hook.
    if state["handled"] and not state["pending"]:
        return decision(state, "result_handled", disable=True)
    ids = {k: state[k] for k in ("project_id", "request_id") if state[k]}
    if now >= state["expires_at"]:
        # A result found but not yet verified still reaches the main agent.
        pending = state["pending"] or {}
        return decision(
            state,
            "monitor_deadline_reached",
            {**ids, "last_status": state["last_status"], **pending},
            wake=True,
            disable=True,
        )
    if state["failures"] and now < state["next_read_at"]:
        return decision(state, "read_cooldown")
    try:
        body = task_of(fetch(state["project_id"], state["request_id"]), state["project_id"])
    except (KeyError, TypeError, ValueError, AttributeError):
        state["failures"] = min(state["failures"] + 1, 10)
        state["next_read_at"] = now + min(300, 30 * 2 ** (state["failures"] - 1))
        if now - state["last_success_at"] >= UNAVAILABLE_SECONDS and not state["unavailable_reported"]:
            state["unavailable_reported"] = True
            return decision(state, "tracking_unavailable", ids, wake=True)
        return decision(state, "read_unavailable")
    state.update(failures=0, last_success_at=now, unavailable_reported=False)
    state["last_status"] = run_status(body) or state["last_status"]
    if not body["stop_waiting"]:
        return decision(state, "task_working", {"status": state["last_status"]})
    result = result_of(body)
    event_id = event_id_for(read_id_of(state), result)
    if event_id in state["handled"]:
        state["pending"] = None
        return decision(state, "result_handled", disable=True)
    if not state["pending"] or state["pending"]["event_id"] != event_id:
        state["pending"] = {"event_id": event_id, "result": result}
        state["next_wake_at"] = now
    if now < state["next_wake_at"]:
        return decision(state, "result_pending")
    state["next_wake_at"] = now + REWAKE_SECONDS
    payload = {"event_id": event_id, "result": result}
    payload.update({k: state[k] for k in ("project_id", "request_id") if state[k]})
    # A hook set up by request_id keeps reading by it; the payload also carries
    # the project_id once Dream Render returns one, for the main agent.
    found = body.get("project_id")
    if not state["project_id"] and isinstance(found, str) and PROJECT_ID.fullmatch(found):
        payload["project_id"] = found
    return decision(state, "task_ready", payload, wake=True)


def summary(body):
    """What the worker tells the main agent: fixed fields, no Dream Render text."""
    out = {
        "result": result_of(body) if body["stop_waiting"] else None,
        "stop_waiting": body["stop_waiting"],
        "run_status": run_status(body),
        "final_output_ready": body.get("final_output_ready") is True,
        "has_approval": body.get("approval") is not None,
        "has_pending_decision": body.get("pending_decision") is not None,
    }
    found = body.get("project_id")
    if isinstance(found, str) and PROJECT_ID.fullmatch(found):
        out["project_id"] = found
    return out


def verify_event(state, hook_id, event_id, now, fetch=read_task):
    try:
        validate(state, hook_id)
    except (KeyError, TypeError, ValueError, AttributeError):
        return {"ok": False, "action": "notify", "reason": "monitor_state_unavailable"}
    pending = state["pending"]
    if not pending or pending["event_id"] != event_id:
        return {"ok": True, "action": "quiet", "reason": "event_not_pending"}
    try:
        body = task_of(fetch(state["project_id"], state["request_id"]), state["project_id"])
    except (KeyError, TypeError, ValueError, AttributeError):
        # Left pending: the poller wakes a worker again after the cooldown.
        return {
            "ok": True,
            "action": "retry",
            "reason": "verification_failed",
            "retry_after_seconds": max(0, state["next_wake_at"] - now),
        }
    if not body["stop_waiting"]:
        # The task moved on, such as after the user replied in the foreground.
        state["pending"] = None
        return {"ok": True, "action": "quiet", "reason": "event_superseded", "state": state}
    current = event_id_for(read_id_of(state), result_of(body))
    if current in state["handled"]:
        handle(state, event_id)
        return {"ok": True, "action": "quiet", "reason": "event_not_pending", "state": state}
    handle(state, event_id)
    handle(state, current)
    return {
        "ok": True,
        "action": "notify",
        "reason": "task_ready",
        "acknowledged": True,
        "state": state,
        **summary(body),
    }


def acknowledge(state, hook_id, event_id=None, result=None):
    """Muse showed this wait's result itself: the same event, so no worker repeats it."""
    validate(state, hook_id)
    if result is not None:
        if result not in RESULTS:
            raise ValueError("result must be one of " + ", ".join(RESULTS))
        event_id = event_id_for(read_id_of(state), result)
    if not event_id:
        raise ValueError("give --result or --event-id")
    if not EVENT_ID.fullmatch(event_id):
        raise ValueError("event ID must be the wake's event_id")
    # A worker that verified first has already handed this result to the main
    # agent; Muse shows it once, not again from the hand-off.
    already_reported = event_id in state["handled"]
    handle(state, event_id)
    return {"ok": True, "acknowledged": True, "already_reported": already_reported, "state": state}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    setup = sub.add_parser("baseline")
    setup.add_argument("--project-id", default="")
    setup.add_argument("--request-id", default="")
    setup.add_argument("--ttl-seconds", type=int, default=MAX_DURATION)
    sub.add_parser("poll")
    verify = sub.add_parser("verify-event", help="Verify and acknowledge the pending result")
    verify.add_argument("--event-id", required=True)
    ack = sub.add_parser("acknowledge", help="Mark a result Muse showed itself")
    ack.add_argument("--event-id", default="")
    ack.add_argument("--result", choices=RESULTS)
    args = parser.parse_args()
    raw = sys.stdin.read(65537)
    if len(raw) > 65536:
        raise ValueError("monitor state exceeds its bound")
    state = json.loads(raw)
    hook_id, now = os.environ["HATCH_HOOK_ID"], int(time.time())
    if args.action == "baseline":
        result = baseline(
            state, hook_id, args.project_id, args.request_id.lower(), now, args.ttl_seconds
        )
    elif args.action == "verify-event":
        result = verify_event(state, hook_id, args.event_id, now)
    elif args.action == "acknowledge":
        result = acknowledge(state, hook_id, args.event_id or None, args.result)
    else:
        result = poll(state, hook_id, now)
    print(json.dumps(result))


if __name__ == "__main__":
    main()

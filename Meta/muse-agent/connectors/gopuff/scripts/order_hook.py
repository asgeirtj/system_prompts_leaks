"""Bounded Gopuff order detector; the shell adapter owns hook state and decisions."""

import argparse
import hashlib
import json
import os
import re
import secrets
import subprocess
import sys
import time

MAX_DURATION = 3 * 60 * 60
HOOK_PREFIX = "gopuff-order-"
ORDER_NUMBER = re.compile(r"[A-Za-z0-9_-]{1,51}")
TERMINAL = {"delivered", "canceled", "failed"}
# Gopuff's notes are free text. A note that links somewhere, such as the
# driver's unread messages, is an alert; other notes are standing guidance.
LINK = re.compile(r"https://\S+")
MIN_READ_INTERVAL = 15
MAX_READ_INTERVAL = 1800
MAX_ALERTS = 8


def fingerprint(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


def hook_id_for(order_id):
    return HOOK_PREFIX + order_id.lower()


def text(value, limit):
    return isinstance(value, str) and 0 < len(value) <= limit


def payload_of(response):
    if not isinstance(response, dict) or response.get("isError") is True:
        raise ValueError("order_read_failed")
    body = response["structuredContent"]
    if not isinstance(body, dict):
        raise ValueError("order_read_failed")
    return body


def alerts(body):
    notes = body.get("notes") or []
    if not isinstance(notes, list) or len(notes) > 32:
        raise ValueError("invalid_notes")
    linked = [n for n in notes if text(n, 2000) and LINK.search(n)]
    return linked[:MAX_ALERTS]


def observation(response, order_id, salt):
    """What decides whether to wake: status, whether a PIN appeared and new links.

    The PIN is kept only as a salted fingerprint, so neither hook state nor
    wake payloads hold it. ETA and packing progress change on every read and
    are left out.
    """
    body = payload_of(response)
    order = body["order"]
    if order_id not in (order.get("orderId"), order.get("orderNumber")):
        raise ValueError("wrong_order")
    status = order["status"]
    if not text(status, 64):
        raise ValueError("invalid_status")
    pin = order.get("pin")
    if pin is not None and not text(pin, 64):
        raise ValueError("invalid_pin")
    return {
        "status": status,
        "pin": fingerprint([salt, pin]) if pin else None,
        "alerts": sorted({fingerprint(note) for note in alerts(body)}),
    }


def read_order(order_id):
    try:
        result = subprocess.run(
            [
                "/opt/hatch/bin/gopuff-connector-cli",
                "get_order_status",
                "--arguments-json",
                json.dumps({"orderId": order_id}),
            ],
            capture_output=True,
            timeout=25,
            check=False,
        )
        if result.returncode != 0 or len(result.stdout) > 2 * 1024 * 1024:
            return {}
        return json.loads(result.stdout)
    except (OSError, subprocess.TimeoutExpired, ValueError):
        return {}


def initial():
    # The agent has already told the user the order was placed.
    return {"status": "placed", "pin": None, "alerts": []}


def baseline(state, hook_id, order_id, now, ttl, *, restart_expired=False):
    if not ORDER_NUMBER.fullmatch(order_id):
        raise ValueError("order number must be Gopuff's orderNumber")
    if hook_id != hook_id_for(order_id):
        raise ValueError("hook ID must be " + hook_id_for(order_id))
    if not 60 <= ttl <= MAX_DURATION:
        raise ValueError("duration must be 60 through 10800 seconds")
    if state:
        validate(state, hook_id)
        if state["order_id"] != order_id:
            raise ValueError("hook already belongs to another order")
        if restart_expired:
            if now < state["expires_at"]:
                raise ValueError("monitor has not expired")
            pending = state["pending"] or {}
            if any(
                snapshot and snapshot.get("status") in TERMINAL
                for snapshot in (state["seen"], pending.get("snapshot"))
            ):
                raise ValueError("finished order cannot be monitored again")
            state.update(
                created_at=now,
                expires_at=now + ttl,
                pending=None,
                next_wake_at=now,
                last_success_at=now,
                revision=state["revision"] + 1,
            )
            return {"ok": True, "expires_at": state["expires_at"], "state": state}
        return {
            "ok": True,
            "already_configured": True,
            "expires_at": state["expires_at"],
        }
    if restart_expired:
        raise ValueError("restart requires an existing monitor")
    salt = secrets.token_hex(16)
    return {
        "ok": True,
        "expires_at": now + ttl,
        "state": {
            "version": 1,
            "hook_id": hook_id,
            "order_id": order_id,
            "salt": salt,
            "created_at": now,
            "expires_at": now + ttl,
            "seen": initial(),
            "pending": None,
            "next_read_at": now,
            "next_wake_at": now,
            "last_success_at": now,
            "failures": 0,
            "unavailable_reported": False,
            "revision": 0,
        },
    }


def validate(state, hook_id):
    counters = (
        "created_at",
        "expires_at",
        "next_read_at",
        "next_wake_at",
        "last_success_at",
        "failures",
        "revision",
    )
    if (
        not isinstance(state, dict)
        or not all(type(state[k]) is int and state[k] >= 0 for k in counters)
        or state["version"] != 1
        or state["hook_id"] != hook_id
        or not isinstance(state["order_id"], str)
        or not ORDER_NUMBER.fullmatch(state["order_id"])
        or hook_id != hook_id_for(state["order_id"])
        or not (isinstance(state["salt"], str) and len(state["salt"]) == 32)
        or not 60 <= state["expires_at"] - state["created_at"] <= MAX_DURATION
        or type(state["unavailable_reported"]) is not bool
        or not isinstance(state["seen"], dict)
        or not (state["pending"] is None or isinstance(state["pending"], dict))
    ):
        raise ValueError("invalid_monitor_state")
    if state["pending"] is not None:
        pending = state["pending"]
        if (
            not isinstance(pending["event_id"], str)
            or len(pending["event_id"]) != 64
            or not isinstance(pending["reason"], str)
            or not (
                pending["snapshot"] is None or isinstance(pending["snapshot"], dict)
            )
        ):
            raise ValueError("invalid_pending_event")


def news(previous, snapshot):
    """Whether `snapshot` holds something to tell the user since `previous`.

    A PIN or link that goes away is not news; a status change, a new PIN and a
    new link are.
    """
    return (
        snapshot["status"] != previous["status"]
        or (snapshot["pin"] is not None and snapshot["pin"] != previous["pin"])
        or bool(set(snapshot["alerts"]) - set(previous["alerts"]))
    )


def decision(state, reason, payload=None, *, wake=False, disable=False):
    return {
        "state": state,
        "decision": "wake" if wake else "silent",
        "reason": reason,
        "payload": payload or {},
        "disable": disable,
    }


def changed(state, now, reason, snapshot=None, *, disable=False, error=None):
    pending = state["pending"]
    if not pending or pending["reason"] != reason or pending["snapshot"] != snapshot:
        state["revision"] += 1
        state["pending"] = {
            "event_id": fingerprint([state["order_id"], state["revision"]]),
            "snapshot": snapshot,
            "reason": reason,
        }
    event_id = state["pending"]["event_id"]
    if now < state["next_wake_at"] and not disable:
        return decision(state, "update_pending")
    # A rejected wake remains pending until a worker acknowledges it. Limit re-wakes
    # while a worker is running; changed observations replace the pending snapshot.
    state["next_wake_at"] = now + 120
    payload = {
        "event_id": event_id,
        "previous": state["seen"],
        "current": snapshot,
        "expires_at": state["expires_at"],
    }
    if state["failures"]:
        payload["read_cooldown_until"] = state["next_read_at"]
    if error:
        payload["error"] = error
    return decision(state, reason, payload, wake=True, disable=disable)


def read_interval(body):
    # Gopuff asks callers to wait at least pollAfterSeconds between reads.
    wait = body.get("pollAfterSeconds")
    if type(wait) is not int:
        wait = 0
    return min(MAX_READ_INTERVAL, max(MIN_READ_INTERVAL, wait))


def read_snapshot(state, now, fetch):
    response = fetch(state["order_id"])
    try:
        snapshot = observation(response, state["order_id"], state["salt"])
        interval = read_interval(payload_of(response))
    except (KeyError, TypeError, ValueError, AttributeError):
        state["failures"] = min(state["failures"] + 1, 10)
        state["next_read_at"] = now + min(300, 30 * 2 ** (state["failures"] - 1))
        return None, response
    state.update(
        failures=0,
        next_read_at=now + interval,
        last_success_at=now,
        unavailable_reported=False,
    )
    return snapshot, response


def poll(state, hook_id, now, fetch=read_order):
    try:
        validate(state, hook_id)
    except (KeyError, TypeError, ValueError, AttributeError):
        return {
            "decision": "wake",
            "reason": "monitor_state_unavailable",
            "payload": {"needs_review": True},
            "disable": True,
        }
    # Stop only after the final update was handled. A worker whose verification
    # read fails must not consume the last update by disabling its hook.
    if state["seen"].get("status") in TERMINAL:
        return decision(state, "finished_order_handled", disable=True)
    if now >= state["expires_at"]:
        return changed(state, now, "monitor_deadline_reached", disable=True)
    if now < state["next_read_at"]:
        return decision(state, "read_cooldown")
    snapshot, _ = read_snapshot(state, now, fetch)
    if snapshot is None:
        if now - state["last_success_at"] >= 300 and not state["unavailable_reported"]:
            return changed(state, now, "tracking_unavailable")
        return decision(state, "read_unavailable")
    if not news(state["seen"], snapshot):
        state["seen"] = snapshot
        state["pending"] = None
        state["next_wake_at"] = now
        return decision(state, "order_unchanged")
    return changed(state, now, "order_changed", snapshot)


def acknowledge(state, hook_id, event_id):
    validate(state, hook_id)
    pending = state["pending"]
    if not pending or pending["event_id"] != event_id:
        return {"ok": True, "acknowledged": False}
    if pending["snapshot"] is not None:
        state["seen"] = pending["snapshot"]
    if pending["reason"] == "tracking_unavailable":
        state["unavailable_reported"] = True
    state.update(pending=None, next_wake_at=0)
    return {"ok": True, "acknowledged": True, "state": state}


def status_summary(snapshot, previous, response):
    """What the worker tells the user. Only this result, never state, holds the PIN."""
    if snapshot is None:
        return {}
    summary = {"status": snapshot["status"]}
    if snapshot["status"] != previous["status"]:
        summary["previous_status"] = previous["status"]
    if not response:
        return summary
    body = payload_of(response)
    order = body["order"]
    if text(order.get("orderNumber"), 64):
        summary["order_number"] = order["orderNumber"]
    eta = order.get("eta")
    if isinstance(eta, dict):
        summary["eta_minutes"] = {
            k: eta[k] for k in ("minMinutes", "maxMinutes") if type(eta.get(k)) is int
        }
    if snapshot["pin"] is not None and snapshot["pin"] != previous["pin"]:
        summary["pin"] = order["pin"]
    new = set(snapshot["alerts"]) - set(previous["alerts"])
    fresh = [note for note in alerts(body) if fingerprint(note) in new]
    if fresh:
        summary["gopuff_notes"] = fresh
    return summary


def verify_event(state, hook_id, event_id, now, fetch=read_order):
    try:
        validate(state, hook_id)
    except (KeyError, TypeError, ValueError, AttributeError):
        return {
            "ok": False,
            "action": "notify",
            "reason": "monitor_state_unavailable",
            "verified": False,
            "acknowledged": False,
        }
    pending = state["pending"]
    if not pending or pending["event_id"] != event_id:
        return {
            "ok": True,
            "action": "quiet",
            "reason": "event_not_pending",
            "acknowledged": False,
        }
    reason = pending["reason"]
    notice = reason in {"tracking_unavailable", "monitor_deadline_reached"}
    backoff = state["failures"] > 0 and now < state["next_read_at"]
    snapshot, response = None, {}
    # The PIN and links are not stored, so the worker reads them again here,
    # once per update. That read can come sooner than pollAfterSeconds.
    if not backoff:
        snapshot, response = read_snapshot(state, now, fetch)
    if snapshot is None and not notice:
        return {
            "ok": True,
            "action": "retry",
            "reason": "read_cooldown" if backoff else "verification_failed",
            "acknowledged": False,
            "retry_after_seconds": max(0, state["next_read_at"] - now),
            "state": state,
        }
    previous = state["seen"]
    if reason == "tracking_unavailable" and snapshot is not None:
        result = acknowledge(state, hook_id, event_id)
        state["unavailable_reported"] = False
        return {**result, "action": "quiet", "reason": "tracking_restored"}
    if not notice and snapshot != pending["snapshot"]:
        if not news(previous, snapshot):
            # The change was undone before the worker ran.
            state.update(seen=snapshot, pending=None, next_wake_at=0)
            return {
                "ok": True,
                "acknowledged": True,
                "state": state,
                "action": "quiet",
                "reason": "event_superseded",
            }
        # Report what Gopuff shows now, which includes the pending change.
        pending["snapshot"] = snapshot
    summary = status_summary(snapshot or previous, previous, response if snapshot else {})
    return {
        **acknowledge(state, hook_id, event_id),
        "action": "notify",
        "reason": reason,
        "verified": snapshot is not None,
        **summary,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    setup = sub.add_parser("baseline")
    setup.add_argument("--order-number", required=True)
    setup.add_argument("--ttl-seconds", type=int, default=MAX_DURATION)
    setup.add_argument("--restart-expired", action="store_true")
    sub.add_parser("poll")
    ack = sub.add_parser("acknowledge")
    ack.add_argument("--event-id", required=True)
    verify = sub.add_parser(
        "verify-event", help="Verify and acknowledge one pending update"
    )
    verify.add_argument("--event-id", default="")
    args = parser.parse_args()
    raw = sys.stdin.read(131073)
    if len(raw) > 131072:
        raise ValueError("monitor state exceeds its bound")
    state = json.loads(raw)
    hook_id, now = os.environ["HATCH_HOOK_ID"], int(time.time())
    if args.action == "baseline":
        result = baseline(
            state,
            hook_id,
            args.order_number,
            now,
            args.ttl_seconds,
            restart_expired=args.restart_expired,
        )
    elif args.action == "acknowledge":
        result = acknowledge(state, hook_id, args.event_id)
    elif args.action == "verify-event":
        result = verify_event(state, hook_id, args.event_id, now)
    else:
        result = poll(state, hook_id, now)
    print(json.dumps(result))


if __name__ == "__main__":
    main()

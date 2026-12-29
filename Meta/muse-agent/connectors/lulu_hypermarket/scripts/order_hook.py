"""Bounded Lulu Hypermarket order detector; the shell adapter owns hook state and decisions."""

import argparse
import datetime
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import zoneinfo

MAX_DURATION = 3 * 60 * 60
HOOK_PREFIX = "lulu-order-"
ORDER_NUMBER = re.compile(r"[A-Za-z0-9-]{4,40}")
TERMINAL = {"delivered", "cancelled", "returned", "refunded"}
# Lulu sends no read hint like Gopuff's pollAfterSeconds, so read once a
# minute, as the DoorDash monitor does.
READ_INTERVAL = 60


def fingerprint(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


def hook_id_for(order_number):
    return HOOK_PREFIX + order_number.lower()


def text(value, limit):
    return isinstance(value, str) and 0 < len(value) <= limit


def epoch(value):
    """Lulu times are ISO 8601 date-times."""
    if not text(value, 64):
        return None
    trimmed = re.sub(r"(\.\d{6})\d+", r"\1", value).replace("Z", "+00:00")
    try:
        return int(datetime.datetime.fromisoformat(trimmed).timestamp())
    except ValueError:
        return None


def payload_of(response):
    if not isinstance(response, dict) or response.get("isError") is True:
        raise ValueError("order_read_failed")
    body = response["structuredContent"]
    if not isinstance(body, dict):
        raise ValueError("order_read_failed")
    return body


def not_found(response):
    """Lulu's `order_not_found`: the number is not on the connected account.

    Lulu documents the code but not where its error result carries it, so the
    code is matched anywhere in an error result.
    """
    return (
        isinstance(response, dict)
        and response.get("isError") is True
        and "order_not_found" in json.dumps(response)
    )


def observation(response, order_number):
    """What decides whether to wake: the status alone.

    The ETA moves as Lulu refines it and is left out; it is read again for the
    worker.
    """
    body = payload_of(response)
    if body.get("order_number") != order_number:
        raise ValueError("wrong_order")
    status = body["status"]
    if not text(status, 64):
        raise ValueError("invalid_status")
    return {"status": status}


def store_of(response):
    name = payload_of(response)["store"]["name"]
    if not text(name, 200):
        raise ValueError("invalid_store")
    return name


def read_order(order_number):
    try:
        result = subprocess.run(
            [
                "/opt/hatch/bin/lulu-hypermarket-connector-cli",
                "get_order",
                "--arguments-json",
                json.dumps({"order_number": order_number}),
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


def baseline(state, hook_id, order_number, now, ttl, fetch=read_order, *, restart_expired=False):
    if not ORDER_NUMBER.fullmatch(order_number):
        raise ValueError("order number must be Lulu's order_number")
    if hook_id != hook_id_for(order_number):
        raise ValueError("hook ID must be " + hook_id_for(order_number))
    if not 60 <= ttl <= MAX_DURATION:
        raise ValueError("duration must be 60 through 10800 seconds")
    if state:
        validate(state, hook_id)
        if state["order_id"] != order_number:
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
    # The order was placed at Lulu's checkout, and the agent has just
    # confirmed it with them, so start from what Lulu shows now: the first poll
    # is then not a repeat.
    response = fetch(order_number)
    if not_found(response):
        return {"ok": False, "error": "order_not_found"}
    try:
        seen = observation(response, order_number)
        store = store_of(response)
    except (KeyError, TypeError, AttributeError) as error:
        raise ValueError("order_read_failed") from error
    if seen["status"] in TERMINAL:
        # Not a setup failure: the order is already over, which is what to tell
        # the user. No monitor is saved.
        return {"ok": False, "finished": True, "status": seen["status"]}
    return {
        "ok": True,
        "status": seen["status"],
        "expires_at": now + ttl,
        "state": {
            "version": 1,
            "hook_id": hook_id,
            "order_id": order_number,
            "store": store,
            "created_at": now,
            "expires_at": now + ttl,
            "seen": seen,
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
        or not text(state["store"], 200)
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
    """Whether `snapshot` holds something to tell the user since `previous`."""
    return snapshot["status"] != previous["status"]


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
        "order_number": state["order_id"],
        "store": state["store"],
        "previous": state["seen"],
        "current": snapshot,
        "expires_at": state["expires_at"],
    }
    if state["failures"]:
        payload["read_cooldown_until"] = state["next_read_at"]
    if error:
        payload["error"] = error
    return decision(state, reason, payload, wake=True, disable=disable)


def read_snapshot(state, now, fetch):
    response = fetch(state["order_id"])
    try:
        snapshot = observation(response, state["order_id"])
    except (KeyError, TypeError, ValueError, AttributeError):
        # order_not_found lands here too: a number that was on the account at
        # setup is retried like any failed read, not taken as the order's end.
        state["failures"] = min(state["failures"] + 1, 10)
        state["next_read_at"] = now + min(300, 30 * 2 ** (state["failures"] - 1))
        return None, response
    state.update(
        failures=0,
        next_read_at=now + READ_INTERVAL,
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


def user_zone(name):
    """The user's timezone from the worker's environment, or None for UTC."""
    try:
        return zoneinfo.ZoneInfo(name) if name and name not in ("UTC", "Etc/UTC") else None
    except (zoneinfo.ZoneInfoNotFoundError, ValueError):
        return None


def local_time(at, zone, now):
    """A time as the user reads it, in their timezone: "Today 9:30 PM", or the
    day when it isn't today; in UTC, named, without a timezone."""
    tz = zone or datetime.timezone.utc
    moment = datetime.datetime.fromtimestamp(at, tz)
    today = moment.date() == datetime.datetime.fromtimestamp(now, tz).date()
    when = ("Today " if today else moment.strftime("%a %b %-d, ")) + moment.strftime("%-I:%M %p")
    return when if zone else when + " UTC"


def status_summary(state, snapshot, previous, response, zone, now):
    """What the worker tells the user: the order number, store and status, and
    Lulu's ETA while the order is open."""
    if snapshot is None:
        return {}
    summary = {
        "order_number": state["order_id"],
        "store": state["store"],
        "status": snapshot["status"],
    }
    if snapshot["status"] != previous["status"]:
        summary["previous_status"] = previous["status"]
    if not response or snapshot["status"] in TERMINAL:
        return summary
    eta = epoch(payload_of(response).get("eta"))
    if eta:
        summary["eta"] = local_time(eta, zone, now)
    return summary


def verify_event(state, hook_id, event_id, now, fetch=read_order, zone=None):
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
    # The worker reads the order again here, once per update, to confirm the
    # change and get the ETA. That read can come sooner than READ_INTERVAL.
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
        # Report what Lulu shows now, which includes the pending change.
        pending["snapshot"] = snapshot
    summary = status_summary(
        state, snapshot or previous, previous, response if snapshot else {}, zone, now
    )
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
        # The worker's exec carries the user's effective timezone.
        zone = user_zone(os.environ.get("JARVIS_USER_TIMEZONE"))
        result = verify_event(state, hook_id, args.event_id, now, zone=zone)
    else:
        result = poll(state, hook_id, now)
    print(json.dumps(result))


if __name__ == "__main__":
    main()

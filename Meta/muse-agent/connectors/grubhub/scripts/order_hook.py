"""Bounded Grubhub order detector; the shell adapter owns hook state and decisions."""

import argparse
import datetime
import hashlib
import json
import os
import re
import subprocess
import sys
import time

MAX_DURATION = 3 * 60 * 60
# An order placed for a later time is watched closely from this long before
# that time. Until then one full read this often still reports a cancellation.
LEAD = 60 * 60
IDLE_READ_EVERY = 30 * 60
# The furthest ahead an order's time may be for it to get a monitor.
MAX_AHEAD = 14 * 24 * 60 * 60
HOOK_PREFIX = "grubhub-order-"
# Grubhub order IDs are UUIDs; the hook ID must stay within the hook ID charset.
ORDER_ID = re.compile(r"[A-Za-z0-9_-]{1,50}")
# Tracking events that end an order: the food was handed over, or the order
# was called off. Grubhub reports a cancellation in the order history state,
# with no tracking event, so that state ends the order too.
HANDED_OVER = {"DELIVERY", "DELIVERED", "PICKUP", "PICKED_UP", "FULFILLED"}
CALLED_OFF = {"CANCELLED", "CANCELED", "REJECTED", "FAILED", "BLOCKED_FRAUD"}
# A restaurant that delivers with its own drivers marks the order COMPLETE when
# it hands it off, and the diner feed never shows the drop-off. Only that case
# ends when the estimate window has passed with no later event: a courier
# delivery posts DELIVERY, and a pickup posts PICKUP, however late.
HANDED_OFF = "COMPLETE"
COURIER = {"DRIVER_ASSIGNED", "DRIVER_ARRIVED", "OUT_FOR_DELIVERY", "READY_FOR_DELIVERY"}
WINDOW_GRACE = 20 * 60
# Polls read only the tracking feed (one Grubhub request). The order history,
# which is where a cancellation shows, is read this often.
FULL_READ_EVERY = 10 * 60
# The first tracking stage, when Grubhub has not sent any tracking event yet.
PLACED = "ORDER_PLACED"
# An estimate that moves this much later is a delay worth telling the user;
# smaller moves are Grubhub refining its estimate.
DELAY = 10 * 60
SUMMARY_FIELDS = (
    "order_number",
    "restaurant",
    "fulfillment",
    "delivers_with",
    "order_history_state",
    "latest_tracking_event",
    "estimate",
    "expected_delivery_local",
    "placed_local",
)


def fingerprint(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


def hook_id_for(order_id):
    return HOOK_PREFIX + order_id.lower()


def text(value, limit):
    return isinstance(value, str) and 0 < len(value) <= limit


def epoch(value):
    """Grubhub times are ISO 8601 with millisecond fractions."""
    if not text(value, 64):
        return None
    trimmed = re.sub(r"(\.\d{6})\d+", r"\1", value).replace("Z", "+00:00")
    try:
        return int(datetime.datetime.fromisoformat(trimmed).timestamp())
    except ValueError:
        return None


def order_of(response):
    if not isinstance(response, dict) or response.get("kind") != "grubhub_order_status":
        raise ValueError("order_read_failed")
    return response


def estimate(order):
    window = order.get("estimate")
    until = window.get("until") if isinstance(window, dict) else None
    return epoch(until) or epoch(order.get("expected_delivery_time"))


def called_off(order):
    state = order.get("order_history_state")
    return text(state, 64) and state.upper() in CALLED_OFF


def observation(response, previous=None):
    """What decides whether to wake: the tracking stage, a delay and a
    cancellation. The remaining fields are read again for the worker.

    A tracking-only read has no history entry, so the fulfillment, the
    cancellation state and whether a courier was ever involved carry over from
    `previous`."""
    order = order_of(response)
    event = order.get("latest_tracking_event")
    status = event.get("type") if isinstance(event, dict) else None
    if status is None:
        status = PLACED
    if not text(status, 64):
        raise ValueError("invalid_status")
    previous = previous or {}
    events = order.get("events")
    seen_events = {e.get("type") for e in events if isinstance(e, dict)} if isinstance(events, list) else set()
    fulfillment = order.get("fulfillment")
    if not text(fulfillment, 16):
        fulfillment = previous.get("fulfillment")
    # Grubhub says who delivers (`delivers_with`: grubhub or restaurant) on the
    # order itself, and its word decides: a restaurant's own driver can post
    # OUT_FOR_DELIVERY too. Courier events in the feed are the fallback only
    # for an order where Grubhub did not say.
    delivers_with = order.get("delivers_with")
    if not text(delivers_with, 16):
        delivers_with = previous.get("delivers_with")
    if delivers_with == "grubhub":
        courier = True
    elif delivers_with == "restaurant":
        courier = False
    else:
        courier = bool(previous.get("courier")) or status in COURIER or bool(seen_events & COURIER)
    return {
        "status": status,
        "estimate": estimate(order),
        "called_off": called_off(order) or bool(previous.get("called_off")),
        "fulfillment": fulfillment,
        "delivers_with": delivers_with,
        "courier": courier,
    }


def finished(snapshot):
    return snapshot["status"] in HANDED_OVER | CALLED_OFF or snapshot["called_off"]


def window_passed(snapshot, now):
    """Whether a delivery the restaurant handed off itself has an estimate
    window that ended long enough ago that no further event is expected."""
    return (
        snapshot["status"] == HANDED_OFF
        and snapshot.get("fulfillment") == "delivery"
        and snapshot.get("delivers_with") != "grubhub"
        and not snapshot.get("courier")
        and snapshot["estimate"] is not None
        and now >= snapshot["estimate"] + WINDOW_GRACE
    )


def read_order(order_id, tracking_only=False):
    command = ["/opt/hatch/bin/grubhub", "order-status", "--order-id", order_id]
    if tracking_only:
        command.append("--tracking-only")
    try:
        result = subprocess.run(command, capture_output=True, timeout=25, check=False)
        if result.returncode != 0 or len(result.stdout) > 2 * 1024 * 1024:
            return {}
        return json.loads(result.stdout)
    except (OSError, subprocess.TimeoutExpired, ValueError):
        return {}


def read_tracking(order_id):
    return read_order(order_id, tracking_only=True)


def window_start(now, scheduled_for):
    """When close watching starts: now, or `LEAD` before a later scheduled time."""
    if scheduled_for is None:
        return now
    if not now < scheduled_for <= now + MAX_AHEAD:
        raise ValueError("scheduled time must be within the next 14 days")
    return max(now, scheduled_for - LEAD)


def baseline(
    state,
    hook_id,
    order_id,
    now,
    ttl,
    fetch=read_order,
    *,
    restart_expired=False,
    scheduled_for=None,
):
    """`scheduled_for` is the epoch time of an order placed for later: its
    window of `ttl` seconds then starts `LEAD` before that time, not now. On an
    existing monitor, a different `scheduled_for` moves the window with the order."""
    if not ORDER_ID.fullmatch(order_id):
        raise ValueError("order must be Grubhub's order ID")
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
                snapshot and finished(snapshot)
                for snapshot in (state["seen"], pending.get("snapshot"))
            ):
                raise ValueError("finished order cannot be monitored again")
            state.pop("starts_at", None)
            state.update(
                created_at=now,
                expires_at=now + ttl,
                pending=None,
                next_wake_at=now,
                last_success_at=now,
                revision=state["revision"] + 1,
            )
            return {"ok": True, "expires_at": state["expires_at"], "state": state}
        # A monitor from before the time was recorded began `LEAD` before it.
        known = state.get("scheduled_for", state.get("starts_at", state["created_at"]) + LEAD)
        if scheduled_for is not None and scheduled_for != known:
            if finished(state["seen"]):
                raise ValueError("finished order cannot be monitored again")
            starts_at = window_start(now, scheduled_for)
            state.update(
                scheduled_for=scheduled_for,
                created_at=now,
                starts_at=starts_at,
                expires_at=starts_at + ttl,
                revision=state["revision"] + 1,
                # The estimate moves with the order; that is not a delay to report.
                seen={**state["seen"], "estimate": None},
            )
            state.pop("next_idle_read_at", None)
            return {
                "ok": True,
                "moved": True,
                "starts_at": starts_at,
                "expires_at": state["expires_at"],
                "state": state,
            }
        return {"ok": True, "already_configured": True, "expires_at": state["expires_at"]}
    if restart_expired:
        raise ValueError("restart requires an existing monitor")
    starts_at = window_start(now, scheduled_for)
    # Start from what the agent just reported, so the first poll is not a repeat.
    try:
        seen = observation(fetch(order_id))
    except ValueError:
        # Grubhub lists an order placed for later only once it goes to the
        # restaurant. Until then it is known as placed and nothing more.
        if scheduled_for is None:
            raise
        seen = observation({"kind": "grubhub_order_status"})
    if finished(seen):
        raise ValueError("finished order needs no monitor")
    created = {
        "ok": True,
        "starts_at": starts_at,
        "expires_at": starts_at + ttl,
        "state": {
            "version": 1,
            "hook_id": hook_id,
            "order_id": order_id,
            "created_at": now,
            "starts_at": starts_at,
            "expires_at": starts_at + ttl,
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
    if scheduled_for is not None:
        created["state"]["scheduled_for"] = scheduled_for
    return created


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
    # State from before scheduled orders has no start: its window began at setup.
    starts_at = state.get("starts_at", state.get("created_at")) if isinstance(state, dict) else None
    if (
        not isinstance(state, dict)
        or not all(type(state[k]) is int and state[k] >= 0 for k in counters)
        or type(starts_at) is not int
        or not 0 <= starts_at - state["created_at"] <= MAX_AHEAD
        or state["version"] != 1
        or state["hook_id"] != hook_id
        or not isinstance(state["order_id"], str)
        or not ORDER_ID.fullmatch(state["order_id"])
        or hook_id != hook_id_for(state["order_id"])
        or not 60 <= state["expires_at"] - starts_at <= MAX_DURATION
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
            or not (pending["snapshot"] is None or isinstance(pending["snapshot"], dict))
        ):
            raise ValueError("invalid_pending_event")


def news(previous, snapshot):
    """Whether `snapshot` holds something to tell the user since `previous`.

    A new tracking stage, a cancellation and an estimate that moved `DELAY` or
    more past the last one reported are news. An earlier estimate is not.
    """
    delayed = (
        snapshot["estimate"] is not None
        and previous["estimate"] is not None
        and snapshot["estimate"] - previous["estimate"] >= DELAY
    )
    return (
        snapshot["status"] != previous["status"]
        or delayed
        or (snapshot["called_off"] and not previous["called_off"])
    )


def quiet(previous, snapshot):
    """Record a read with no news. Small estimate moves add up, so the last
    reported estimate stays the one a delay is measured from."""
    return {**snapshot, "estimate": previous["estimate"] or snapshot["estimate"]}


def decision(state, reason, payload=None, *, wake=False, disable=False):
    return {
        "state": state,
        "decision": "wake" if wake else "silent",
        "reason": reason,
        "payload": payload or {},
        "disable": disable,
    }


def moved(pending, snapshot):
    """Whether `snapshot` is a different update from the pending one. Estimate
    drift short of `DELAY` is not, so it cannot replace an event a worker is
    about to verify."""
    if pending is None or snapshot is None:
        return pending is not snapshot
    return news(pending, snapshot)


def changed(state, now, reason, snapshot=None, *, disable=False, error=None):
    pending = state["pending"]
    if not pending or pending["reason"] != reason or moved(pending["snapshot"], snapshot):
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


def read_snapshot(state, now, fetch):
    response = fetch(state["order_id"])
    try:
        snapshot = observation(response, state["seen"])
    except (KeyError, TypeError, ValueError, AttributeError):
        state["failures"] = min(state["failures"] + 1, 10)
        state["next_read_at"] = now + min(300, 30 * 2 ** (state["failures"] - 1))
        return None, response
    state.update(
        failures=0,
        next_read_at=now,
        last_success_at=now,
        unavailable_reported=False,
    )
    return snapshot, response


def poll(state, hook_id, now, fetch=read_order, fetch_tracking=None):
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
    if finished(state["seen"]):
        return decision(state, "finished_order_handled", disable=True)
    if now >= state["expires_at"]:
        return changed(state, now, "monitor_deadline_reached", disable=True)
    starts_at = state.get("starts_at", state["created_at"])
    if now < starts_at:
        return wait_for_window(state, now, fetch)
    # Failed reads while waiting don't count against the window's first minutes.
    state["last_success_at"] = max(state["last_success_at"], starts_at)
    if now < state["next_read_at"]:
        return decision(state, "read_cooldown")
    # Most polls read only the tracking feed; the order history, which is where
    # a cancellation shows, is read every FULL_READ_EVERY seconds.
    if fetch_tracking is not None and now < state.get("next_full_read_at", 0):
        snapshot, _ = read_snapshot(state, now, fetch_tracking)
    else:
        state["next_full_read_at"] = now + FULL_READ_EVERY
        snapshot, _ = read_snapshot(state, now, fetch)
    if snapshot is None:
        if now - state["last_success_at"] >= 300 and not state["unavailable_reported"]:
            return changed(state, now, "tracking_unavailable")
        return decision(state, "read_unavailable")
    if news(state["seen"], snapshot):
        return changed(state, now, "order_changed", snapshot)
    # The window is judged on this read's estimate, or the last known one when
    # the read has none: the restaurant can move it between polls, and `seen`
    # keeps the estimate last reported to the user.
    current = {**snapshot, "estimate": snapshot["estimate"] or state["seen"]["estimate"]}
    state["seen"] = quiet(state["seen"], snapshot)
    if window_passed(current, now):
        return changed(state, now, "window_passed", disable=True)
    state["pending"] = None
    state["next_wake_at"] = now
    return decision(state, "order_unchanged")


def wait_for_window(state, now, fetch):
    """A poll before a scheduled order's window: one full read every
    `IDLE_READ_EVERY`, which is where a cancellation shows. A read that fails
    here is not reported; the window's own reads decide that."""
    if now < state.get("next_idle_read_at", 0):
        return decision(state, "waiting_for_scheduled_time")
    state["next_idle_read_at"] = now + IDLE_READ_EVERY
    snapshot, _ = read_snapshot(state, now, fetch)
    if snapshot is None:
        return decision(state, "read_unavailable")
    if not news(state["seen"], snapshot):
        state["seen"] = quiet(state["seen"], snapshot)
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
    """What the worker tells the user, from Grubhub's latest read."""
    if snapshot is None:
        return {}
    summary = {"status": snapshot["status"], "finished": finished(snapshot)}
    if snapshot["status"] != previous["status"]:
        summary["previous_status"] = previous["status"]
    if (
        snapshot["estimate"] is not None
        and previous["estimate"] is not None
        and snapshot["estimate"] - previous["estimate"] >= DELAY
    ):
        summary["later_than_last_estimate_minutes"] = (
            snapshot["estimate"] - previous["estimate"]
        ) // 60
    if snapshot["called_off"]:
        summary["called_off"] = True
    if not response:
        return summary
    order = order_of(response)
    for field in SUMMARY_FIELDS:
        value = order.get(field)
        if value is not None and value != "":
            summary[field] = value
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
    notice = reason in {"tracking_unavailable", "monitor_deadline_reached", "window_passed"}
    backoff = state["failures"] > 0 and now < state["next_read_at"]
    snapshot, response = None, {}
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
            state.update(seen=quiet(previous, snapshot), pending=None, next_wake_at=0)
            return {
                "ok": True,
                "acknowledged": True,
                "state": state,
                "action": "quiet",
                "reason": "event_superseded",
            }
        # Report what Grubhub shows now, which includes the pending change.
        pending["snapshot"] = snapshot
    summary = status_summary(snapshot or previous, previous, response if snapshot else {})
    if reason == "window_passed":
        summary["finished"] = True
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
    setup.add_argument("--order-id", required=True)
    setup.add_argument("--ttl-seconds", type=int, default=MAX_DURATION)
    setup.add_argument("--restart-expired", action="store_true")
    setup.add_argument("--scheduled-for", help="The time an order placed for later is due, as Grubhub gives it")
    sub.add_parser("poll")
    ack = sub.add_parser("acknowledge")
    ack.add_argument("--event-id", required=True)
    verify = sub.add_parser("verify-event", help="Verify and acknowledge one pending update")
    verify.add_argument("--event-id", default="")
    args = parser.parse_args()
    raw = sys.stdin.read(131073)
    if len(raw) > 131072:
        raise ValueError("monitor state exceeds its bound")
    state = json.loads(raw)
    hook_id, now = os.environ["HATCH_HOOK_ID"], int(time.time())
    if args.action == "baseline":
        scheduled_for = None
        if args.scheduled_for is not None:
            scheduled_for = epoch(args.scheduled_for)
            if scheduled_for is None:
                raise ValueError("scheduled time must be an ISO 8601 time")
        result = baseline(
            state,
            hook_id,
            args.order_id,
            now,
            args.ttl_seconds,
            restart_expired=args.restart_expired,
            scheduled_for=scheduled_for,
        )
    elif args.action == "acknowledge":
        result = acknowledge(state, hook_id, args.event_id)
    elif args.action == "verify-event":
        result = verify_event(state, hook_id, args.event_id, now)
    else:
        result = poll(state, hook_id, now, fetch_tracking=read_tracking)
    print(json.dumps(result))


if __name__ == "__main__":
    main()

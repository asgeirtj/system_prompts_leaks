"""Bounded DoorDash order detector; the shell adapter owns hook state and decisions."""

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
# A scheduled order is watched from an hour before its delivery window opens.
LEAD_BEFORE_WINDOW = 60 * 60
MAX_SCHEDULE_AHEAD = 7 * 24 * 60 * 60
HOOK_PREFIX = "doordash-order-"
ORDER_UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")
TERMINAL = {"completed", "cancelled", "order_declined"}
# An estimate that moves this much later is a delay worth telling the user;
# smaller moves are DoorDash refining its estimate.
DELAY = 10 * 60
def fingerprint(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


def hook_id_for(order_uuid):
    return HOOK_PREFIX + order_uuid


def text(value, limit):
    return isinstance(value, str) and 0 < len(value) <= limit


def epoch(value):
    """DoorDash times are ISO 8601 with up to nanosecond fractions."""
    if not text(value, 64):
        return None
    trimmed = re.sub(r"(\.\d{6})\d+", r"\1", value).replace("Z", "+00:00")
    try:
        return int(datetime.datetime.fromisoformat(trimmed).timestamp())
    except ValueError:
        return None


def order_of(response):
    if not isinstance(response, dict) or response.get("isError") is True:
        raise ValueError("order_read_failed")
    body = response["structuredContent"]
    if not isinstance(body, dict) or body.get("success") is not True:
        raise ValueError("order_read_failed")
    order = body["result"]
    if not isinstance(order, dict):
        raise ValueError("order_read_failed")
    return order


def observation(response):
    """What decides whether to wake: the status, a delay, a late reason and a
    request to act. The remaining fields are read again for the worker."""
    body = response.get("structuredContent") if isinstance(response, dict) else None
    if (
        isinstance(body, dict)
        and response.get("isError") is not True
        and body.get("success") is True
        and body.get("result") is None
    ):
        # DoorDash returns no order while it is still creating one just
        # submitted; its first status is then the first update.
        return {"status": None, "estimate": None, "start": None, "late_reason": None, "action_required": False}
    order = order_of(response)
    status = order["status"]
    if not text(status, 64):
        raise ValueError("invalid_status")
    late = order.get("late_reason")
    return {
        "status": status,
        "estimate": arrival_of(order)[1],
        "start": arrival_of(order)[0],
        "late_reason": late if text(late, 500) else None,
        "action_required": order.get("action_required") is True,
    }


def read_order(order_uuid):
    try:
        result = subprocess.run(
            [
                "/opt/hatch/bin/doordash-mcp",
                "doordash_get_order_status",
                "--arguments-json",
                json.dumps({"order_uuid": order_uuid}),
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


def baseline(state, hook_id, order_uuid, now, ttl, fetch=read_order, *, restart_expired=False):
    if not ORDER_UUID.fullmatch(order_uuid):
        raise ValueError("order must be DoorDash's lowercase order_uuid")
    if hook_id != hook_id_for(order_uuid):
        raise ValueError("hook ID must be " + hook_id_for(order_uuid))
    if not 60 <= ttl <= MAX_DURATION:
        raise ValueError("duration must be 60 through 10800 seconds")
    if state:
        validate(state, hook_id)
        if state["order_uuid"] != order_uuid:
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
                watch_from=now,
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
            "watch_from": state["watch_from"],
            "expires_at": state["expires_at"],
        }
    if restart_expired:
        raise ValueError("restart requires an existing monitor")
    # Start from what the agent just reported, so the first poll is not a repeat.
    response = fetch(order_uuid)
    seen = observation(response)
    if seen["status"] in TERMINAL:
        # Not a setup failure: the order is already over (e.g. declined), which
        # is what to tell the user. No monitor is saved.
        finished = {"ok": False, "finished": True, "status": seen["status"]}
        reason = order_of(response).get("cancellation_reason")
        if text(reason, 500):
            finished["cancellation_reason"] = reason
        return finished
    window = epoch(order_of(response).get("delivery_window_start")) if seen["status"] else None
    watch_from = now
    if window is not None:
        watch_from = min(max(now, window - LEAD_BEFORE_WINDOW), now + MAX_SCHEDULE_AHEAD)
    return {
        "ok": True,
        "status": seen["status"],
        "watch_from": watch_from,
        "expires_at": watch_from + ttl,
        "state": {
            "version": 1,
            "hook_id": hook_id,
            "order_uuid": order_uuid,
            "created_at": now,
            "watch_from": watch_from,
            "expires_at": watch_from + ttl,
            # A request to act that is already open at setup hasn't been told to
            # the user yet, so the first poll reports it.
            "seen": {**seen, "action_required": False},
            "pending": None,
            "next_read_at": watch_from,
            "next_wake_at": now,
            "last_success_at": watch_from,
            "failures": 0,
            "unavailable_reported": False,
            "revision": 0,
            # An order DoorDash is still creating has no delivery window yet;
            # the first read that has one sets when watching starts and ends.
            "awaiting_window": seen["status"] is None,
        },
    }


def validate(state, hook_id):
    counters = (
        "created_at",
        "watch_from",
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
        or not isinstance(state["order_uuid"], str)
        or not ORDER_UUID.fullmatch(state["order_uuid"])
        or hook_id != hook_id_for(state["order_uuid"])
        or not 0 <= state["watch_from"] - state["created_at"] <= MAX_SCHEDULE_AHEAD
        or not 60 <= state["expires_at"] - state["watch_from"] <= MAX_DURATION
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

    A status change, a new late reason, a new request to act and an estimate
    that moved `DELAY` or more past the last one reported are news. An earlier
    estimate or a cleared reason is not.
    """
    delayed = (
        snapshot["estimate"] is not None
        and previous["estimate"] is not None
        and snapshot["estimate"] - previous["estimate"] >= DELAY
    )
    return (
        snapshot["status"] != previous["status"]
        or delayed
        or (
            snapshot["late_reason"] is not None
            and snapshot["late_reason"] != previous["late_reason"]
        )
        or (snapshot["action_required"] and not previous["action_required"])
    )


def quiet(previous, snapshot):
    """Record a read with no news. Small estimate moves add up, so the last
    reported estimate stays the one a delay is measured from."""
    if previous["estimate"] is None:
        return snapshot
    return {**snapshot, "estimate": previous["estimate"], "start": previous.get("start")}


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
            "event_id": fingerprint([state["order_uuid"], state["revision"]]),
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
    response = fetch(state["order_uuid"])
    try:
        snapshot = observation(response)
    except (KeyError, TypeError, ValueError, AttributeError):
        state["failures"] = min(state["failures"] + 1, 10)
        state["next_read_at"] = now + min(300, 30 * 2 ** (state["failures"] - 1))
        return None, response
    state.update(
        failures=0,
        next_read_at=now,
        # A read before watching starts mustn't make a first failed read at the
        # watch start look like five minutes of failures.
        last_success_at=max(now, state["watch_from"]),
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
    # An update found before watching starts keeps being read, so it re-wakes
    # its worker after a failed verification, with the usual read backoff.
    if now < state["watch_from"] and not state["pending"]:
        return decision(state, "before_watch_window")
    if now < state["next_read_at"]:
        return decision(state, "read_cooldown")
    snapshot, response = read_snapshot(state, now, fetch)
    if snapshot is None:
        if now - state["last_success_at"] >= 300 and not state["unavailable_reported"]:
            return changed(state, now, "tracking_unavailable")
        return decision(state, "read_unavailable")
    window = None
    if state.get("awaiting_window") and snapshot["status"] is not None:
        window = epoch(order_of(response).get("delivery_window_start"))
    if window is not None:
        ttl = state["expires_at"] - state["watch_from"]
        watch_from = min(max(now, window - LEAD_BEFORE_WINDOW), state["created_at"] + MAX_SCHEDULE_AHEAD)
        state.update(
            watch_from=watch_from,
            expires_at=watch_from + ttl,
            awaiting_window=False,
            last_success_at=max(state["last_success_at"], watch_from),
        )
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


def user_zone(name):
    """The user's timezone from the worker's environment, or None for UTC."""
    try:
        return zoneinfo.ZoneInfo(name) if name and name not in ("UTC", "Etc/UTC") else None
    except (zoneinfo.ZoneInfoNotFoundError, ValueError):
        return None


def local_time(start, end, zone, now):
    """An arrival as the user reads it, in their timezone: "Today 9:30–9:40 AM",
    or the day when it isn't today; in UTC, named, without a timezone."""
    tz = zone or datetime.timezone.utc
    day = datetime.datetime.fromtimestamp(end, tz)
    times = day.strftime("%-I:%M %p")
    if start and start != end:
        first = datetime.datetime.fromtimestamp(start, tz)
        same_half = first.strftime("%p") == day.strftime("%p")
        times = first.strftime("%-I:%M" if same_half else "%-I:%M %p") + "–" + times
    today = day.date() == datetime.datetime.fromtimestamp(now, tz).date()
    text = ("Today " if today else day.strftime("%a %b %-d, ")) + times
    return text if zone else text + " UTC"


def arrival_of(order):
    """DoorDash's current arrival: its live window, the pickup time, or the
    checkout quote only when there is neither. The quote never changes, so
    beside a window it reads as a delay that isn't one."""
    end = epoch(order.get("delivery_window_end"))
    if end:
        return epoch(order.get("delivery_window_start")), end
    pickup = epoch(order.get("estimated_pickup_time"))
    if order.get("is_pickup") and pickup:
        return None, pickup
    return None, epoch(order.get("quoted_delivery_time"))


def status_summary(snapshot, previous, response, zone, now):
    """The order now and what the user last heard, for the worker to compare."""
    if snapshot is None:
        return {}
    # DoorDash's empty "still creating" reply has no order to read fields from.
    order = order_of(response) if response and snapshot["status"] is not None else {}
    start, end = arrival_of(order) if order else (snapshot.get("start"), snapshot["estimate"])
    # A finished order has arrived; its actual time replaces the estimate.
    actual = epoch(order.get("actual_pickup_time" if order.get("is_pickup") else "actual_delivery_time"))
    if snapshot["status"] == "completed" and actual:
        start, end = None, actual
    update = {"status": snapshot["status"]}
    for field in ("merchant_name", "status_message"):
        if text(order.get(field), 500):
            update[field] = order[field]
    if isinstance(order.get("is_pickup"), bool):
        update["fulfillment"] = "pickup" if order["is_pickup"] else "delivery"
    if end:
        update["arrival_time"] = local_time(start, end, zone, now)
    if snapshot["late_reason"]:
        update["late_reason"] = snapshot["late_reason"]
    summary = {"update": update}
    if previous["status"] is not None:
        summary["previous_update"] = {"status": previous["status"]}
        # A snapshot saved before this change has no `start`, and its estimate
        # can be the checkout quote rather than what the user was told.
        if previous["estimate"] and "start" in previous:
            summary["previous_update"]["arrival_time"] = local_time(
                previous.get("start"), previous["estimate"], zone, now
            )
    if text(order.get("order_tracking_share_url"), 2000):
        summary["tracking_url"] = order["order_tracking_share_url"]
    if snapshot["status"] in ("cancelled", "order_declined") and text(order.get("cancellation_reason"), 500):
        summary["cancellation_reason"] = order["cancellation_reason"]
    if snapshot["action_required"]:
        summary["action_required"] = True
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
        # Report what DoorDash shows now, which includes the pending change.
        pending["snapshot"] = snapshot
    summary = status_summary(snapshot or previous, previous, response if snapshot else {}, zone, now)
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
    setup.add_argument("--order-uuid", required=True)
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
            args.order_uuid,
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

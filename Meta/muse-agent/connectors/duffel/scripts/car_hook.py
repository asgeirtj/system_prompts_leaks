"""Bounded Duffel car reservation monitor; the shell adapter owns hook state and decisions.

It follows one rental-car reservation whose outcome `car-book` left unclear (Duffel answered 202
without the final booking, or the send's answer was never read), by quote, until Duffel lists
the booking or the monitor's deadline passes. Each check runs
`duffel car-booking-status --quote-id`, which promotes the quote's claim when it finds the
booking, so `car-book`'s own checks and the booking list see the result. `observe` decides what
a polled reading means, and `verify_event` decides what a worker's fresh read means, so a change
to the reporting rules goes in both. The deadline poll reads once more with phase `deadline`, so
a `car_monitor_check` row marks every reservation Duffel never listed. What a read means is
decided once, in `cars/monitor.rs`, and read here from `monitor_reading`.
"""

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time

# Most reservations Duffel accepts appear within minutes; the rest take hours, and some
# never appear. The default follows a day; a monitor may be asked to follow up to three.
DEFAULT_DURATION = 24 * 60 * 60
MAX_DURATION = 72 * 60 * 60
MIN_DURATION = 60 * 60
# The gap after each check, by checks made so far; the last repeats: close together while
# a reservation usually appears, then hourly.
CHECK_GAPS = (2 * 60, 5 * 60, 10 * 60, 15 * 60, 30 * 60, 60 * 60)
RATE_LIMITED_GAP = 60 * 60
# A worker whose verification read failed waits this long before it, or a
# re-wake, reads again.
VERIFY_RETRY_GAP = 10 * 60
UNAVAILABLE_AFTER = 3 * 60 * 60
# A pending event the worker hasn't verified wakes it again after this.
REWAKE_AFTER = 120
HOOK_PREFIX = "duffel-car-"
QUOTE_ID = re.compile(r"qut_[A-Za-z0-9_]{1,156}")
EVENT_ID = re.compile(r"[0-9a-f]{64}")
DUFFEL = "/opt/hatch/bin/duffel"
DECISIONS = ("car_settled", "car_unfollowable")
# Duffel has decided the reservation: it lists the booking, confirmed or cancelled.
SETTLED = ("booked", "cancelled")
# This device can't follow the reservation further: Duffel lists more than one booking for
# the quote, or no `car-book` of the quote reached Duffel from here.
STUCK = ("several_bookings", "no_claim")
# Duffel lists no booking for the quote yet, or one it hasn't confirmed.
WAITING = ("not_found_yet", "booking_unconfirmed")
BOOKING_FIELDS = ("booking_id", "reference", "booking_status")
# What the worker keeps of a read, so a report whose own read failed still names the booking.
SNAPSHOT_FIELDS = ("booking_id", "reference")


def hook_id_for(quote_id):
    """Hook ids are lowercase and Duffel ids aren't, so the id is a digest of the quote."""
    return HOOK_PREFIX + hashlib.sha256(quote_id.encode()).hexdigest()[:24]


def fingerprint(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


def read_reservation(quote_id, phase, check, since):
    try:
        result = subprocess.run(
            [
                DUFFEL,
                "car-booking-status",
                "--quote-id",
                quote_id,
                "--monitor-phase",
                phase,
                "--monitor-check",
                str(check),
                "--monitor-since",
                str(since),
            ],
            capture_output=True,
            timeout=150,
            check=False,
        )
        if len(result.stdout) > 1024 * 1024:
            return {}
        return json.loads(result.stdout)
    except (OSError, subprocess.TimeoutExpired, ValueError):
        return {}


def reading(output):
    """What one `car-booking-status --quote-id` output says, or None when the read failed. The
    verdict is the command's own `monitor_reading` (`cars/monitor.rs`), set on reads made with
    a monitor phase."""
    if not isinstance(output, dict) or output.get("broker_error") or rate_limited(output):
        return None
    outcome = output.get("monitor_reading")
    if outcome not in SETTLED + STUCK + WAITING:
        # `lookup_failed`, or an output without the verdict: Duffel couldn't be asked.
        return None
    data = output.get("data") if isinstance(output.get("data"), dict) else {}
    snapshot = {"outcome": outcome}
    for field in SNAPSHOT_FIELDS:
        value = data.get(field) if outcome in SETTLED else None
        snapshot[field] = value if isinstance(value, str) else None
    return snapshot


def rate_limited(output):
    return isinstance(output, dict) and output.get("status") == 429


def summary(output):
    """What the worker tells the user, from the latest read: the booking's ids and status,
    never the driver or the raw Duffel response."""
    if not isinstance(output, dict):
        return {}
    data = output.get("data") if isinstance(output.get("data"), dict) else {}
    booking = {field: data[field] for field in BOOKING_FIELDS if isinstance(data.get(field), str)}
    for field in ("quote_id", "reservation_status", "duffel_request_id"):
        if isinstance(output.get(field), str):
            booking[field] = output[field]
    return {"booking": booking} if booking else {}


def gap_after(checks):
    return CHECK_GAPS[min(max(checks, 1), len(CHECK_GAPS)) - 1]


def validate(state, hook_id):
    counters = (
        "created_at",
        "expires_at",
        "checks",
        "next_read_at",
        "next_wake_at",
        "retry_at",
        "last_success_at",
        "revision",
    )
    if (
        not isinstance(state, dict)
        or state["version"] != 1
        or not all(type(state[key]) is int and state[key] >= 0 for key in counters)
        or not isinstance(state["quote_id"], str)
        or not QUOTE_ID.fullmatch(state["quote_id"])
        or state["hook_id"] != hook_id
        or hook_id != hook_id_for(state["quote_id"])
        or not MIN_DURATION <= state["expires_at"] - state["created_at"] <= MAX_DURATION
        or type(state["final_wake"]) is not bool
        or not isinstance(state["seen"], dict)
        or state["seen"].get("outcome") not in SETTLED + STUCK + WAITING
        or not all(field in state["seen"] for field in SNAPSHOT_FIELDS)
    ):
        raise ValueError("invalid_monitor_state")
    pending = state["pending"]
    if pending is not None and (
        not isinstance(pending, dict)
        or not isinstance(pending["event_id"], str)
        or not EVENT_ID.fullmatch(pending["event_id"])
        or not isinstance(pending["reason"], str)
        or not (pending["snapshot"] is None or isinstance(pending["snapshot"], dict))
    ):
        raise ValueError("invalid_pending_event")


def finished(snapshot):
    return snapshot is not None and snapshot["outcome"] in SETTLED + STUCK


def baseline(state, hook_id, quote_id, now, ttl, fetch=read_reservation, *, restart_expired=False):
    if not QUOTE_ID.fullmatch(quote_id):
        raise ValueError("quote must be the qut_... id car-book used")
    if hook_id != hook_id_for(quote_id):
        raise ValueError("hook ID must be " + hook_id_for(quote_id))
    if not MIN_DURATION <= ttl <= MAX_DURATION:
        raise ValueError("duration must be 3600 through 259200 seconds")
    if state:
        validate(state, hook_id)
        if state["quote_id"] != quote_id:
            raise ValueError("hook already belongs to another quote")
        if not restart_expired:
            return {"ok": True, "already_configured": True, "expires_at": state["expires_at"]}
        if now < state["expires_at"]:
            raise ValueError("monitor has not expired")
        if finished(state["seen"]) or finished((state["pending"] or {}).get("snapshot")):
            raise ValueError("a decided reservation cannot be monitored again")
        state.update(
            created_at=now,
            expires_at=now + ttl,
            pending=None,
            next_read_at=now,
            next_wake_at=now,
            retry_at=0,
            last_success_at=now,
            final_wake=False,
            revision=state["revision"] + 1,
        )
        return {"ok": True, "expires_at": state["expires_at"], "state": state}
    if restart_expired:
        raise ValueError("restart requires an existing monitor")
    # Start from what `car-book` just reported, so the first update is news.
    output = fetch(quote_id, "baseline", 1, now)
    seen = reading(output)
    if seen is None:
        raise ValueError("the reservation could not be read; try again")
    if finished(seen):
        # Nothing left to wait for: the agent reports this read itself.
        return {"ok": False, "needs_monitor": False, "outcome": seen["outcome"], **summary(output)}
    return {
        "ok": True,
        "expires_at": now + ttl,
        "state": {
            "version": 1,
            "hook_id": hook_id,
            "quote_id": quote_id,
            "created_at": now,
            "expires_at": now + ttl,
            "checks": 1,
            "seen": seen,
            "pending": None,
            "next_read_at": now + gap_after(1),
            "next_wake_at": now,
            "retry_at": 0,
            "last_success_at": now,
            "final_wake": False,
            "revision": 0,
        },
    }


def decision(state, reason, payload=None, *, wake=False, disable=False):
    return {
        "state": state,
        "decision": "wake" if wake else "silent",
        "reason": reason,
        "payload": payload or {},
        "disable": disable,
    }


def changed(state, now, reason, snapshot=None, *, disable=False):
    pending = state["pending"]
    if not pending or pending["reason"] != reason or pending["snapshot"] != snapshot:
        state["revision"] += 1
        state["pending"] = {
            "event_id": fingerprint([state["quote_id"], state["revision"]]),
            "snapshot": snapshot,
            "reason": reason,
        }
    if now < state["next_wake_at"] and not disable:
        return decision(state, "update_pending")
    state["next_wake_at"] = now + REWAKE_AFTER
    payload = {
        "event_id": state["pending"]["event_id"],
        "outcome": (snapshot or state["seen"])["outcome"],
        "expires_at": state["expires_at"],
    }
    return decision(state, reason, payload, wake=True, disable=disable)


def observe(state, now, snapshot):
    """Decide what one successful reading means for the user."""
    state.update(last_success_at=now)
    if snapshot["outcome"] in SETTLED:
        return changed(state, now, "car_settled", snapshot)
    if snapshot["outcome"] in STUCK:
        return changed(state, now, "car_unfollowable", snapshot)
    # Still waiting: nothing listed yet isn't news.
    state["seen"] = snapshot
    state["pending"] = None
    state["next_wake_at"] = now
    return decision(state, "car_waiting")


def check(state, now, phase, fetch):
    state["checks"] += 1
    output = fetch(state["quote_id"], phase, state["checks"], state["created_at"])
    snapshot = reading(output)
    limited = rate_limited(output)
    state["next_read_at"] = now + (RATE_LIMITED_GAP if limited else gap_after(state["checks"]))
    if snapshot is None:
        state["retry_at"] = now + (RATE_LIMITED_GAP if limited else VERIFY_RETRY_GAP)
    else:
        state["retry_at"] = 0
    return snapshot, output


def poll(state, hook_id, now, fetch=read_reservation):
    try:
        validate(state, hook_id)
    except (KeyError, TypeError, ValueError, AttributeError):
        return {
            "decision": "wake",
            "reason": "monitor_state_unavailable",
            "payload": {"needs_review": True},
            "disable": True,
        }
    # Stop only once the result was handled, so a worker whose read fails can't
    # consume it by disabling the hook.
    if finished(state["seen"]):
        return decision(state, "finished_reservation_handled", disable=True)
    pending = state["pending"]
    if now >= state["expires_at"]:
        # The deadline wake is the last one, so its worker gets a read: a read
        # cooldown running past the deadline delays it by at most an hour.
        if now < state["retry_at"]:
            return decision(state, "deadline_after_cooldown")
        state["final_wake"] = True
        if pending and pending["reason"] in DECISIONS:
            return changed(state, now, pending["reason"], pending["snapshot"], disable=True)
        # One last read, labelled `deadline`, so telemetry marks a reservation Duffel
        # never listed; a decision it shows now is reported as such.
        snapshot, output = check(state, now, "deadline", fetch)
        if snapshot is None and not rate_limited(output):
            # A failed last read shouldn't cost the worker its own: only a rate
            # limit keeps the cooldown.
            state["retry_at"] = 0
        if snapshot is not None and finished(snapshot):
            reason = "car_settled" if snapshot["outcome"] in SETTLED else "car_unfollowable"
            return changed(state, now, reason, snapshot, disable=True)
        return changed(state, now, "monitor_deadline_reached", snapshot, disable=True)
    if pending:
        # A decision waits for a worker to verify it; reading again can't change it.
        # After a failed verification the re-wake waits out that read's cooldown.
        if now < max(state["next_wake_at"], state["retry_at"]):
            return decision(state, "update_pending")
        return changed(state, now, pending["reason"], pending["snapshot"])
    if now < state["next_read_at"]:
        return decision(state, "next_check_later")
    snapshot, _ = check(state, now, "poll", fetch)
    if snapshot is None:
        if now - state["last_success_at"] >= UNAVAILABLE_AFTER:
            return decision(state, "tracking_unavailable")
        return decision(state, "read_unavailable")
    return observe(state, now, snapshot)


def settle(state, event_id):
    pending = state["pending"]
    assert pending["event_id"] == event_id
    if pending["snapshot"] is not None:
        state["seen"] = pending["snapshot"]
    state.update(pending=None, next_wake_at=0)


def verify_event(state, hook_id, event_id, now, fetch=read_reservation):
    try:
        validate(state, hook_id)
    except (KeyError, TypeError, ValueError, AttributeError):
        return {"ok": False, "action": "notify", "reason": "monitor_state_unavailable", "verified": False}
    pending = state["pending"]
    if not pending or pending["event_id"] != event_id:
        return {"ok": True, "action": "quiet", "reason": "event_not_pending", "acknowledged": False}
    reason = pending["reason"]
    notice = reason == "monitor_deadline_reached"
    # The deadline wake disables the hook and nothing wakes this event again, so
    # a decision the poller saw is reported even when it can't be read again.
    final = state["final_wake"]
    if now < state["retry_at"] and not (notice or final):
        # A worker queued before the last failed read; the re-wake comes after the cooldown.
        return {
            "ok": True,
            "action": "retry",
            "reason": "read_cooldown",
            "acknowledged": False,
            "retry_after_seconds": state["retry_at"] - now,
        }
    # The last wake's read is the deadline read when the poller's own failed, so a row labelled
    # `deadline` marks the reservation either way.
    phase = "deadline" if final else "verify"
    snapshot, output = (None, {}) if now < state["retry_at"] else check(state, now, phase, fetch)
    if snapshot is None and not (notice or final):
        state["next_wake_at"] = state["retry_at"]
        return {
            "ok": True,
            "action": "retry",
            "reason": "verification_failed",
            "acknowledged": False,
            "retry_after_seconds": state["retry_at"] - now,
            "state": state,
        }
    if snapshot is not None:
        state.update(last_success_at=now)
        # A later read may omit what the read that found the booking carried.
        snapshot = with_kept(snapshot, pending["snapshot"] or {})
    if snapshot is not None and finished(snapshot):
        # Report what Duffel shows now, also when it decided after a notice was raised.
        reason = "car_settled" if snapshot["outcome"] in SETTLED else "car_unfollowable"
        pending.update(reason=reason, snapshot=snapshot)
    elif snapshot is not None and not (notice or final):
        # A decision Duffel no longer shows; keep waiting.
        state.update(seen=snapshot, pending=None, next_wake_at=0)
        return {"ok": True, "acknowledged": True, "state": state, "action": "quiet", "reason": "event_superseded"}
    elif snapshot is not None:
        if not notice:
            # Undone at the deadline: report that checking stopped undecided.
            reason = "monitor_deadline_reached"
        pending.update(reason=reason, snapshot=snapshot)
    settle(state, event_id)
    return {
        "ok": True,
        "acknowledged": True,
        "state": state,
        "action": "notify",
        "reason": reason,
        "verified": snapshot is not None,
        "outcome": state["seen"]["outcome"],
        **reported(output if snapshot is not None else None, state["seen"]),
    }


def with_kept(snapshot, earlier):
    """The snapshot with the ids an earlier one kept where this one has none."""
    return {
        **snapshot,
        **{field: earlier.get(field) for field in SNAPSHOT_FIELDS if not snapshot.get(field) and earlier.get(field)},
    }


def reported(output, snapshot):
    """The booking for the worker's report: the fresh read's fields over what the snapshot kept,
    so a read that omits the reference, or fails, still names it."""
    fresh = summary(output).get("booking", {}) if output is not None else {}
    booking = {**kept_booking(snapshot).get("booking", {}), **fresh}
    return {"booking": booking} if booking else {}


def kept_booking(snapshot):
    """The booking as the last successful read saw it, for a report whose own read failed."""
    booking = {field: snapshot[field] for field in SNAPSHOT_FIELDS if snapshot.get(field)}
    return {"booking": booking} if booking else {}


def acknowledge(state, hook_id, outcome):
    """Muse told the user this outcome itself, so no worker repeats it."""
    validate(state, hook_id)
    if outcome not in SETTLED + STUCK:
        raise ValueError("outcome must be one of " + ", ".join(SETTLED + STUCK))
    already_reported = state["seen"]["outcome"] == outcome
    if not already_reported:
        state["seen"] = {"outcome": outcome, **{field: state["seen"].get(field) for field in SNAPSHOT_FIELDS}}
    state.update(pending=None, next_wake_at=0)
    return {"ok": True, "acknowledged": True, "already_reported": already_reported, "state": state}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    setup = sub.add_parser("baseline")
    setup.add_argument("--quote-id", required=True)
    setup.add_argument("--ttl-seconds", type=int, default=DEFAULT_DURATION)
    setup.add_argument("--restart-expired", action="store_true")
    sub.add_parser("poll")
    verify = sub.add_parser("verify-event", help="Verify and acknowledge the pending result")
    verify.add_argument("--event-id", default="")
    ack = sub.add_parser("acknowledge", help="Mark an outcome Muse reported itself")
    ack.add_argument("--outcome", required=True, choices=SETTLED + STUCK)
    args = parser.parse_args()
    raw = sys.stdin.read(65537)
    if len(raw) > 65536:
        raise ValueError("monitor state exceeds its bound")
    state = json.loads(raw)
    hook_id, now = os.environ["HATCH_HOOK_ID"], int(time.time())
    if args.action == "baseline":
        result = baseline(
            state,
            hook_id,
            args.quote_id,
            now,
            args.ttl_seconds,
            restart_expired=args.restart_expired,
        )
    elif args.action == "verify-event":
        result = verify_event(state, hook_id, args.event_id, now)
    elif args.action == "acknowledge":
        result = acknowledge(state, hook_id, args.outcome)
    else:
        result = poll(state, hook_id, now)
    print(json.dumps(result))


if __name__ == "__main__":
    main()

"""Bounded Duffel stay monitor; the shell adapter owns hook state and decisions.

It follows one hotel booking whose outcome `book` left unclear, by quote id, until Duffel
decides it. Each check runs `duffel stay-booking --quote-id`, which also settles the device's
booking claim, so `book`'s same-stay checks see the result. `observe` decides what a polled
reading means, and `verify_event` decides what a worker's fresh read means, so a change to the
reporting rules goes in both. A pushed Duffel event can feed `observe` the same reading a poll
does.
"""

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time

# Duffel can take hours to confirm or fail a booking it accepted.
MAX_DURATION = 24 * 60 * 60
MIN_DURATION = 60 * 60
# The gap after each check, by checks made so far; the last repeats. Reads stay hours
# apart from Duffel's limits, and an answer usually comes early or late.
CHECK_GAPS = (10 * 60, 15 * 60, 30 * 60, 60 * 60)
RATE_LIMITED_GAP = 60 * 60
# A worker whose verification read failed waits this long before it, or a
# re-wake, reads again.
VERIFY_RETRY_GAP = 10 * 60
UNAVAILABLE_AFTER = 3 * 60 * 60
# A pending event the worker hasn't verified wakes it again after this.
REWAKE_AFTER = 120
HOOK_PREFIX = "duffel-stay-"
QUOTE_ID = re.compile(r"quo_[A-Za-z0-9]{1,64}")
EVENT_ID = re.compile(r"[0-9a-f]{64}")
DUFFEL = "/opt/hatch/bin/duffel"
DECISIONS = ("stay_settled", "stay_unfollowable")
# Duffel has decided the booking.
SETTLED = ("booked", "cancelled")
# This device can't follow the booking further: more than one listed booking could be
# its own, the user's bookings can't be listed from here, or no booking was sent.
STUCK = ("several_matches", "lookup_unavailable", "no_booking_sent")
WAITING = ("pending", "not_found_yet")
BOOKING_FIELDS = (
    "booking_id",
    "status",
    "reference",
    "hotel",
    "check_in",
    "check_out",
    "room",
    "total",
    "payment_type",
    "cancelled_at",
)


def hook_id_for(quote_id):
    """Hook ids are lowercase and Duffel ids aren't, so the id is a digest of the quote."""
    return HOOK_PREFIX + hashlib.sha256(quote_id.encode()).hexdigest()[:24]


def fingerprint(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


def read_stay(quote_id, phase, check, since):
    try:
        result = subprocess.run(
            [
                DUFFEL,
                "stay-booking",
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
    """What one `stay-booking --quote-id` output says, or None when the read failed."""
    if not isinstance(output, dict):
        return None
    if output.get("ok") is not True:
        if output.get("code") == "no_booking_sent":
            return {"outcome": "no_booking_sent", "booking_id": None}
        return None
    outcome = output.get("outcome")
    if outcome not in SETTLED + STUCK + WAITING:
        return None
    booking = output.get("booking")
    booking_id = booking.get("booking_id") if isinstance(booking, dict) else None
    return {
        "outcome": outcome,
        "booking_id": booking_id if isinstance(booking_id, str) else None,
    }


def rate_limited(output):
    return isinstance(output, dict) and output.get("status") == 429


def summary(output):
    """What the worker tells the user, from the latest read."""
    if not isinstance(output, dict):
        return {}
    out = {}
    booking = output.get("booking")
    if isinstance(booking, dict):
        out["booking"] = {
            field: booking[field] for field in BOOKING_FIELDS if booking.get(field) is not None
        }
        cancellation = booking.get("cancellation")
        if isinstance(cancellation, dict):
            out["booking"]["cancellation"] = {
                key: cancellation[key]
                for key in ("policy", "if_cancelled_now", "free_until")
                if isinstance(cancellation.get(key), str)
            }
    for field in ("check_in", "check_out"):
        if output.get(field) is not None and "booking" not in out:
            out[field] = output[field]
    return out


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


def baseline(state, hook_id, quote_id, now, ttl, fetch=read_stay, *, restart_expired=False):
    if not QUOTE_ID.fullmatch(quote_id):
        raise ValueError("quote must be the quo_... id book used")
    if hook_id != hook_id_for(quote_id):
        raise ValueError("hook ID must be " + hook_id_for(quote_id))
    if not MIN_DURATION <= ttl <= MAX_DURATION:
        raise ValueError("duration must be 3600 through 86400 seconds")
    if state:
        validate(state, hook_id)
        if state["quote_id"] != quote_id:
            raise ValueError("hook already belongs to another quote")
        if not restart_expired:
            return {"ok": True, "already_configured": True, "expires_at": state["expires_at"]}
        if now < state["expires_at"]:
            raise ValueError("monitor has not expired")
        if finished(state["seen"]) or finished((state["pending"] or {}).get("snapshot")):
            raise ValueError("a decided booking cannot be monitored again")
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
    # Start from what `book` just reported, so the first update is news.
    output = fetch(quote_id, "baseline", 1, now)
    seen = reading(output)
    if seen is None:
        raise ValueError("the booking could not be read; try again")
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
        return changed(state, now, "stay_settled", snapshot)
    if snapshot["outcome"] in STUCK:
        return changed(state, now, "stay_unfollowable", snapshot)
    # Still waiting: a booking id appearing while Duffel decides isn't news.
    state["seen"] = snapshot
    state["pending"] = None
    state["next_wake_at"] = now
    return decision(state, "stay_waiting")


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


def poll(state, hook_id, now, fetch=read_stay):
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
        return decision(state, "finished_stay_handled", disable=True)
    pending = state["pending"]
    if now >= state["expires_at"]:
        # The deadline wake is the last one, so its worker gets a read: a read
        # cooldown running past the deadline delays it by at most an hour.
        if now < state["retry_at"]:
            return decision(state, "deadline_after_cooldown")
        state["final_wake"] = True
        if pending and pending["reason"] in DECISIONS:
            return changed(state, now, pending["reason"], pending["snapshot"], disable=True)
        return changed(state, now, "monitor_deadline_reached", disable=True)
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


def verify_event(state, hook_id, event_id, now, fetch=read_stay):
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
    snapshot, output = (None, {}) if now < state["retry_at"] else check(state, now, "verify", fetch)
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
    if snapshot is not None and finished(snapshot):
        # Report what Duffel shows now, also when it decided after a notice was raised.
        reason = "stay_settled" if snapshot["outcome"] in SETTLED else "stay_unfollowable"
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
        **(summary(output) if snapshot is not None else {"booking_id": state["seen"]["booking_id"]}),
    }


def acknowledge(state, hook_id, outcome):
    """Muse told the user this outcome itself, so no worker repeats it."""
    validate(state, hook_id)
    if outcome not in SETTLED + STUCK:
        raise ValueError("outcome must be one of " + ", ".join(SETTLED + STUCK))
    already_reported = state["seen"]["outcome"] == outcome
    if not already_reported:
        state["seen"] = {"outcome": outcome, "booking_id": state["seen"].get("booking_id")}
    state.update(pending=None, next_wake_at=0)
    return {"ok": True, "acknowledged": True, "already_reported": already_reported, "state": state}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    setup = sub.add_parser("baseline")
    setup.add_argument("--quote-id", required=True)
    setup.add_argument("--ttl-seconds", type=int, default=MAX_DURATION)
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
            state, hook_id, args.quote_id, now, args.ttl_seconds, restart_expired=args.restart_expired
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

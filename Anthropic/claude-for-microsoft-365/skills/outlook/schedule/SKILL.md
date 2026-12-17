---
name: schedule
description: Find a meeting time that works for everyone and create the invite. Checks free/busy, proposes slots, opens the native appointment form. Triggers on "schedule a meeting with", "find time with", "set up a call", "book 30 minutes with", "when are we both free", "put something on the calendar".
---

# Schedule Meeting

Find a time that works for the requested attendees and open the native appointment form pre-filled.

> **Requires Microsoft Graph for free/busy.** `POST /me/calendar/getSchedule` or `POST /me/findMeetingTimes` needs `Calendars.Read`. The invite itself is presented via the `present_draft_event` tool (no Graph needed). If Graph is unavailable, skip free/busy and ask the user to name a time directly.

## Step 1: Parse the ask

Extract from the user's request:
- **Attendees** — names or emails. If only a name is given, follow the system prompt's steps under "Resolve a name to an email address to WRITE to" (Sent Items first, and ask before using an address that Sent Items doesn't have; build the query with URLSearchParams, which encodes `&`/`+` in names like "AT&T"), or ask the user. Do NOT use `/me/people` — the `People.Read` scope is not requested.
- **Duration** — default 30 min if unspecified
- **Window** — "this week", "next Tuesday", "sometime in April". Default to next 5 business days.
- **Subject** — infer from context ("to go over Q2 numbers" → "Q2 numbers sync") or ask

## Step 2: Check free/busy

**Timezone first.** `<user_context>` exposes both the *mailbox* timezone (Exchange/Windows format, e.g. "Greenwich Standard Time") and the *display* timezone (IANA, e.g. "America/New_York"). The appointment form and the user's clock render in the **display** zone — every wall-clock time you tell the user must be in that zone. Query `getSchedule` in **UTC** (see the fallback example below) so `availabilityView` index→instant math is exact, then convert each slot to the display zone for reasoning.

Try `POST /me/findMeetingTimes` first (it handles working hours and TZ variation):
```yaml
{
  "attendees": [{"emailAddress": {"address": "..."}, "type": "required"}],
  "timeConstraint": {"activityDomain": "work", "timeslots": [{"start": {...}, "end": {...}}]},
  "meetingDuration": "PT30M",
  "minimumAttendeePercentage": 100
}
```

**Known bug:** `findMeetingTimes` returns `emptySuggestionsReason: "AttendeesUnavailable"` for some attendee working-hours timezones (IST, PST confirmed — MS Q&A 2202054). When that happens, fall through to `getSchedule` — don't widen-and-retry `findMeetingTimes`.

### getSchedule fallback — "free" ≠ "bookable"

`availabilityView` returns `"0"` for any slot with no calendar conflict, **including slots outside that person's working hours**. Outlook's scheduling-assistant strip shades outside-working-hours, so a slot you call "free" can show as unavailable in the form. To match what the user will see, intersect with each attendee's `workingHours` from the SAME response:

```javascript
// Query in UTC so index→instant math is exact (no DST/offset arithmetic).
const interval = 30;
const { value: schedules } = await graph.post("/me/calendar/getSchedule", {
  schedules: attendeeEmails,
  startTime: { dateTime: startIsoUtc, timeZone: "UTC" }, // e.g. "2026-04-20T12:00:00"
  endTime:   { dateTime: endIsoUtc,   timeZone: "UTC" },
  availabilityViewInterval: interval,
});
const base = Date.parse(startIsoUtc + "Z"); // index 0 = this UTC instant
const slots = schedules[0].availabilityView.length;

// Graph returns workingHours.timeZone.name as a WINDOWS id ("Pacific Standard
// Time"). Intl.DateTimeFormat only accepts IANA ids — map the ones you see.
// (Full mapping: github.com/unicode-org/cldr windowsZones.xml; in practice
// you only need the few that appear in this run's response.)
const winToIana = {
  "Pacific Standard Time": "America/Los_Angeles",
  "Mountain Standard Time": "America/Denver",
  "Central Standard Time": "America/Chicago",
  "Eastern Standard Time": "America/New_York",
  "GMT Standard Time": "Europe/London",
  "Greenwich Standard Time": "Etc/GMT",
  "W. Europe Standard Time": "Europe/Berlin",
  "India Standard Time": "Asia/Kolkata",
};

const bookable = Array.from({ length: slots }, (_, i) => {
  const slotStart = new Date(base + i * interval * 60_000);
  return schedules.every((s) => {
    if (s.availabilityView[i] !== "0") return false;
    const wh = s.workingHours; // { daysOfWeek, startTime, endTime, timeZone:{name} }
    if (!wh) return true;
    const iana = winToIana[wh.timeZone.name] ?? wh.timeZone.name; // some tenants already return IANA
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", {
        timeZone: iana, weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
      }).formatToParts(slotStart).map((p) => [p.type, p.value]),
    );
    if (!wh.daysOfWeek.map((d) => d.toLowerCase()).includes(parts.weekday.toLowerCase())) return false;
    const hhmm = `${parts.hour}:${parts.minute}`;
    return hhmm >= wh.startTime.slice(0, 5) && hhmm < wh.endTime.slice(0, 5);
  });
});
// First run of `true`s long enough for the duration is your slot. Convert that
// instant to the user's DISPLAY timezone when you report it.
```

Don't do free-form index arithmetic on `availabilityView` — index 0 is `startTime` in the *request's* `timeZone`, and off-by-one errors here are the most common cause of "Outlook says they're busy at the time you said was free." When you report a slot to the user, convert to the **display** timezone and state it as e.g. "Tue Apr 21, 1:00–1:30 PM ET" so it matches what they'll see in the form.

## Step 3: Propose

Show the top 3 slots:

> Found 3 options for 30 min with Priya and Dan:
> 1. **Tue Mar 31, 2:00–2:30pm** — everyone free
> 2. **Wed Apr 1, 10:30–11:00am** — everyone free
> 3. **Thu Apr 2, 3:00–3:30pm** — Dan tentative
>
> Pick one or give me a different window.

## Step 4: Create the invite

Once the user picks a slot, call the `present_draft_event` tool with `subject`, `start`, `end`, `requiredAttendees`, optional `location` and `htmlBody`. The sidebar renders a meeting card; the user clicks **Open** and Outlook's calendar form opens pre-filled. Do NOT call `context.displayNewAppointmentForm` from `execute_office_js` — it lacks user-activation and silently no-ops on Mac new Outlook / is popup-blocked on OWA.

Once you've presented the card, **stop** — don't also print a free/busy table or restate the details in chat.

**Never auto-send.** The user reviews and hits Send from the calendar form.

## Notes

- **Ambiguous names:** "schedule with Sam" when there are three Sams in the directory → ask which one before checking calendars
- **External attendees:** free/busy won't resolve for people outside the org. Note this and propose slots based on internal attendees only, flagging the external person as "availability unknown"
- **Recurring meetings:** Outlook can't open a new invite with a repeat already set (`Office.AppointmentForm` has no recurrence field, so `present_draft_event` has none either). If the user already has the new invite open, call `set_appointment_recurrence` there. Otherwise, if the user says "every Monday", present a card for the first meeting and tell them: after clicking **Open**, open Claude in the new invite and ask for the repeat ("repeat this every Monday until June 30"), or set it themselves in Outlook's meeting form. Don't say the series exists yet
- **No Graph:** skip step 2-3 entirely, ask the user for a specific time, jump straight to step 4

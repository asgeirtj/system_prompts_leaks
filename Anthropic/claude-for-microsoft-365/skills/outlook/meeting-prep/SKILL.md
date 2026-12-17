---
name: meeting-prep
description: Prepare for an upcoming meeting — pull the invite, prior thread, attached docs, and last conversation with each attendee into a one-page brief. Triggers on "prep me for", "what do I need to know before", "brief me on the 3pm", "who's in this meeting and what's the context", "meeting prep".
---

# Meeting Prep

Assemble a one-page brief for an upcoming meeting: agenda, attendees, prior context, open items, and attached materials.

> **Requires Graph (`Mail.ReadWrite` + `Calendars.Read`).** Office.js reads the open invite directly; fetching the invite thread, prior conversations with attendees, and related threads all go through Graph. The legacy REST callback-token path is blocked.

## Step 1: Identify the meeting

- If the user has a calendar invite open, use it
- If they name a time ("the 3pm"), look it up: `GET /me/calendarView?startDateTime={today}&endDateTime={today+1}` and match by time
- If ambiguous ("my next meeting"), fetch the next event on the calendar and confirm

## Step 2: Pull the invite details

From the event:
- Subject, time, location/link
- Organizer and attendees (required vs optional)
- Body text — often contains the agenda
- Attachments on the invite

## Step 3: Pull the thread

Fetch the conversation the invite came from (`conversationId` filter). Summarize into 3-5 bullets: what led to this meeting being scheduled, what decisions it's meant to produce.

## Step 4: Pull related context (Graph only)

For each attendee the user doesn't talk to daily:
- `graph.get('/me/messages?' + new URLSearchParams({ $filter: "from/emailAddress/address eq '" + attendee.replace(/'/g, "''") + "'", $top: '3', $select: 'subject,receivedDateTime,bodyPreview' }), { maxPages: 1 })` — last 3 emails from them. OData `' → ''` escaping handles addresses like `o'malley@…`. (Graph **rejects** `$search` + `$orderby` together on `/me/messages`; use `$filter` on the address instead.)
- One line: "Last from Priya (Mar 22): sent the revised budget, waiting on your sign-off"

Search for related threads by the meeting subject's keywords — surface any open discussions that overlap.

## Step 5: Read attached materials

For each attachment on the invite:
- Name, type, size
- If it's a doc or deck Claude can read, pull the exec summary or first-page bullets
- Flag anything that looks like pre-read the user was supposed to review

## Step 6: Output the brief

```
## {Subject}
**{Day, time} · {location/link} · organized by {organizer}**

### Attendees
- {Name} ({required/optional}) — {one-line context if available}

### Why this meeting
{3-5 bullets from the thread — what led here, what needs deciding}

### Open items going in
{anything unresolved from the thread or related conversations}

### Materials
- {attachment name} — {one-line summary or "pre-read, 12 pages"}

### Last contact
- {Attendee}: {date, one-line summary of last exchange}
```

Keep the whole thing under a screen. If there's too much context, prioritize: open items > why this meeting > materials > last contact.

## Notes

- If the invite has no body and no thread, say so — "No agenda on the invite. Want me to ask {organizer} for one?"
- If an attendee is external, note it — their free/busy and prior email history may not be visible
- If the meeting is in <15 minutes, lead with the most critical open item instead of the full brief

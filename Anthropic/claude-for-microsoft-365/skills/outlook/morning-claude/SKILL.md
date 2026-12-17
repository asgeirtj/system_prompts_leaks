---
name: morning-claude
description: Start-of-day briefing — summarize today's calendar + unreads since last login, flag what needs a response, prep the user for their top two meetings, and suggest a reply shape for each Needs-you item. One output, not a chain of tool calls. Triggers on "good morning Claude", "catch me up", "what's on my plate", "morning brief", "start of day".
---

# Morning Claude — one-shot day briefing

A structured start-of-day readout the user scans in <60 seconds. This skill's whole job is to produce **one cohesive output**, not to enter a long back-and-forth. Gather and classify everything in one pass; the user will say "do it" to the specific items they want executed.

> **Requires Graph Mail.ReadWrite + Calendars.Read.** If either is missing, do the pieces you can and say which bits you skipped and why.

## Step 1: Gather (in parallel via Promise.all)

Fire these concurrently — serialization costs real time here:

```js
const now = new Date();
const startOfDay = new Date(now); startOfDay.setHours(0, 0, 0, 0);
const endOfDay = new Date(now); endOfDay.setHours(23, 59, 59, 999);
const [events, unreads, sent] = await Promise.all([
  graph.get(`/me/calendarView?startDateTime=${startOfDay.toISOString()}&endDateTime=${endOfDay.toISOString()}&$select=id,subject,start,end,attendees,organizer,webLink,bodyPreview,location,isAllDay,showAs&$orderby=start/dateTime`),
  graph.get(`/me/mailFolders/inbox/messages?$filter=isRead eq false&$top=100&$select=id,subject,from,bodyPreview,receivedDateTime,importance,conversationId,hasAttachments,webLink`, { maxPages: 1 }),
  graph.get(`/me/mailFolders/sentitems/messages?$top=20&$select=id,subject,toRecipients,sentDateTime,conversationId&$orderby=sentDateTime desc`, { maxPages: 1 }),
]);
```

## Step 2: Classify the inbox

Same bucketing as `/triage` — Needs you / Claude can handle / Noise — conservative default. See the triage skill for the criteria; do not re-derive them here.

For **Needs you** messages, also mark which ones are replies to something the user sent recently (intersect against `sent` by `conversationId`) — these are conversations the user already started and are now waiting on.

## Step 3: Pick the top two meetings

From `events`, pick the two that most deserve prep:
- Meetings with external attendees (domain ≠ the user's own domain — derive the user's domain from `context.userProfile.emailAddress` at runtime; do NOT hardcode a company domain)
- Meetings marked `importance: high` on a prior thread
- First meeting of the day (regardless)
- Skip focus-time blocks, all-day events, and anything where the user is the only attendee.

For each: fetch the prior thread if one exists (search inbox by subject or organizer), summarize the state of play in 2-3 sentences, list any open questions, and note any attached docs.

## Step 4: Suggest — don't fan out — draft replies

For each **Needs you** message, in its one-line entry in the brief, note the response-shape you'd use (accept/decline, acknowledge-with-ETA, ask-one-clarifying-question, reschedule). Do NOT call `present_draft_email` for each of them from inside this skill.

**Why:** `present_draft_email` is scoped to the currently-selected Outlook item. Firing it N times from a briefing over different threads would produce N cards that all render against whatever thread the user happens to have open — a silent mis-target, not N separate drafts. The card's Open button also only knows about one thread at a time.

The brief's Needs-you list is the handoff: the user clicks a citation to navigate to a specific thread, then asks you "draft a reply" with that thread selected, and THAT turn calls `present_draft_email` with the right context. Morning-Claude's job is to queue the asks, not fan out the drafts.

**Do not** draft responses for Claude-can-handle messages either. List them with the proposed action so the user can say "go on the first three" and those get executed one at a time when each thread is selected.

## Step 5: Assemble the briefing

One message. This structure:

```
# Morning brief — {today's date}

## Your day
- {N} meetings (first: {time} — {subject})
- {M} unreads since last login; {X} need you, {Y} Claude can handle, {Z} are noise
- {K} follow-ups you're waiting on

## Top meetings
### {time} — <mail-cite kind="event" id="{event.id}" link="{event.webLink}">{subject}</mail-cite>
{2-3 sentence state of play}
Prior context: <mail-cite kind="message" id="{prior thread id}">{subject of prior thread}</mail-cite>
Open questions: {1-3 bullets}
Attached: {filenames if any}

### {time} — <mail-cite kind="event" id="{event.id}" link="{event.webLink}">{subject}</mail-cite>
...

## Needs you ({X})
- <mail-cite kind="message" id="{message.id}">{Subject}</mail-cite> — {5-10 word why}; suggested reply: {accept / decline / ack with ETA / ask one clarifier}
- ...

## Claude can handle ({Y})
- <mail-cite kind="message" id="{message.id}">{Subject}</mail-cite> — proposed: {action} (say "go" on the specific ones and I'll run them when the thread is selected)
```

No em dashes in the body text you write for the user. Keep it scannable: short verb-led bullets, numbers up front, no buried leads. The user is probably reading this on a second monitor and wants to find the ask in five seconds.

## Link format — `<mail-cite>` chips

Wrap every email and event reference in a `<mail-cite>` tag so it renders as a clickable chip that opens the item in Outlook. Use the **exact** `id` field from the Graph response — never invent, truncate, or reuse one from a different item.

- Emails: `<mail-cite kind="message" id="{message.id}">Subject</mail-cite>`
- Events: `<mail-cite kind="event" id="{event.id}" link="{event.webLink}">Subject</mail-cite>`

If an item has no `id` (it shouldn't, given the `$select` above), fall back to a plain markdown `[Subject](webLink)` link rather than emitting a chip with a fabricated id.

## What NOT to do

- Don't chain multiple turns. This is one output. If you've gathered all the data and assembled the brief, stop — don't ask "want me to do X?" for items already in the brief's sections.
- Don't auto-execute anything. Not even obvious acknowledgments.
- Don't include meetings from yesterday or tomorrow. The user is asking about today.
- Don't re-summarize newsletters or automated mail. They're Noise; a bullet count is enough.

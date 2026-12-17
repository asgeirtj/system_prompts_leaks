---
name: prep-meeting
description: End-to-end meeting prep — draft an agenda doc in Word via Conductor, then build a calendar invite that links to the doc. Triggers on "prep the meeting with <person>", "set up the <X> meeting", "draft an agenda and send the invite", and similar compound asks.
---

# Prep a meeting end-to-end

Chain two primitives into one flow: (1) draft a Word doc with the agenda via a Word Conductor peer, (2) surface the invite via `present_draft_event` with the doc's link in the body.

> **Requires a connected Word peer** for the agenda-doc step. Read `<connected_peers>` — if Word isn't listed, fall back: draft a plain-text agenda in the invite body instead of a separate doc, and tell the user why. Don't block the whole flow.

## Step 1: Gather context

- **Attendees** — from the user's prompt or the prior email thread they're viewing. If unclear, ask.
- **Proposed time** — if the user says "this afternoon" / "tomorrow morning", check their calendar (`graph.get('/me/calendarView?…')` for the window) for a conflict-free slot. Present 2-3 options if ambiguous; pick the first if they said "soonest".
- **Topic + known sub-points** — pull from the email thread the user is in, or from their prompt. Three to five bullets is plenty.

## Step 2: Draft the agenda in Word (when a Word peer is connected)

`send_message` is **fire-and-forget**. The tool returns immediately with `{status: "delivered", instruction: …}` — the message is delivered, but there is no callback or notification when the peer finishes. The peer *may* send a message back; if it does, that arrives in a later turn as a new user-role message with a `<conductor_context>` block containing the peer's reply.

So this skill is multi-turn:

**Turn N — the ask turn:**
1. Read the Word peer's `agent_id` directly from `<connected_peers>` (the line format is `- word (agent_id: "word-..."): <file>`). Then fire `send_message` to that `agent_id` with this prompt:
```
From Claude-in-Outlook. The user is prepping a meeting: "<topic>" with <attendees> at <time>. In the document you currently have open (<filename> from <connected_peers>), insert a new section titled "<topic> — agenda" with: Objective, Discussion points, Decisions needed, Action items. Seed Discussion points with these bullets: <…>. Leave Decisions needed and Action items blank for the meeting. Reply with the document title and its URL from `Office.context.document.url` (note: that's the user's own access URL, not a recipient-shareable link — I'll reference it in the invite body and tell the user to drag-attach the file).
```
2. In chat, tell the user: "Asked Claude-in-Word to draft the agenda into **`<filename>`** (the doc currently open there). Check Word for the agenda." Don't promise a follow-up or say you'll build the invite "as soon as it replies" — there is no callback. Don't call `present_draft_event` yet — you don't have the link.
3. End the turn.

**Turn N+1 — the build turn (if and when a peer reply arrives as a new message):**  
When you're re-invoked with a `<conductor_context>` message-from-peer block that contains the document title + URL (the user's own access URL from `Office.context.document.url` — not a recipient-shareable link), extract them and proceed to Step 3 path-A. If the peer reply contains an error or refusal, fall back to path-B with an explicit note to the user about what went wrong.

**If you don't get a peer reply within a reasonable window:** when the user nudges you ("did it happen?"), check if the peer is still in `<connected_peers>`. If yes, suggest they re-ask; if no, fall back to path-B in-place.

## Step 3: Build the calendar invite

Call `present_draft_event({...})` with the real schema. The fields are:

- `subject` — the meeting topic, title-cased
- `start` / `end` — ISO datetimes with the user's timezone offset
- `requiredAttendees` — array of `Display Name <addr>` strings; a bare address only when you can't find the name
- `optionalAttendees` — same format
- `location` — room name or meeting link
- `htmlBody` — the agenda. Path A (agenda doc exists): `Agenda: <a href="<link>">…</a>. See the doc for details; we'll fill in Decisions and Action items live.`. Path B (no Word peer, or Word couldn't produce a link): inline the agenda, one item per line with a single `<br>` between them: `Agenda:<br>- …<br>- …`. Don't use `<ul>`/`<li>`: the invite can't show list tags, so type the `- ` or `1. ` yourself. Use `<br><br>` for paragraph breaks, not `<p>` tags, per the tool docs.

`present_draft_event` does NOT currently accept an `attachments` field. If the user wants the doc bundled into the invite, they attach it manually in the Outlook compose window after Open. Say that out loud in Step 4.

## Step 4: Confirm to the user

Two sentences. First: what you drafted (invite + agenda location). Second: what's left for them — "Review and send when ready. If you want the Word doc attached to the invite, drag it into the compose window after Open." The draft card renders in chat automatically — don't paste the body text into the message.

## What NOT to do

- Don't SEND the invite. Ever. `present_draft_event` produces a draft card the user opens; they hit send in Outlook.
- Don't create the calendar event via `graph.post('/me/events', ...)`. Use `present_draft_event` so the user reviews before sending.
- Don't pass `attendees:` or `body:` or `attachments:` — the real schema fields are `requiredAttendees` / `optionalAttendees` / `htmlBody`, and there's no `attachments` field (platform gap — [VER-995](https://linear.app/anthropic/issue/VER-995)).
- Don't fan out `send_message` calls to multiple peers in parallel here (e.g. also creating an Excel budget doc). This skill is scoped to the Word + Calendar handoff; other attachments are a separate ask.
- Don't call `present_draft_event` in the same turn as `send_message` — end the turn. There is no callback; the peer's reply (if any) arrives as a new message in a later turn, or the user nudges you per Step 2.

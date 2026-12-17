---
name: triage
description: Read unread mail and attachments, sort into three buckets — Claude-can-handle, Needs you, Noise. Conservative by design; when in doubt, escalate to Needs you. Triggers on "triage my inbox", "sort my unread", "what do I need to deal with", "catch me up on email", "Monday inbox", "inbox zero".
---

# Inbox Triage

Read unread mail and sort each message into one of three buckets. **Conservative by design** — when classification is uncertain, escalate to *Needs you* rather than risk burying something important in *Noise*.

> **Requires Microsoft Graph.** Office.js only sees the currently open item. This skill needs `Mail.ReadWrite` scope to list unreads across the inbox and to mark/archive/flag. If Graph auth is unavailable (`caps.nestedAppAuth()` is false or the user hasn't consented), explain the limitation and offer to triage just the current thread instead.

## Step 1: Fetch unreads

- `graph.get('/me/mailFolders/inbox/messages?$filter=isRead eq false&$top=180&$select=id,subject,from,bodyPreview,receivedDateTime,importance,conversationId,hasAttachments', { maxPages: 1 })` — `$top` is the page size, not a cap; `{maxPages:1}` stops after the first page so you get exactly 180 (not 18,000 if the inbox is large)
- `$select` keeps payload small — `bodyPreview` is capped at 255 chars and is usually enough to classify
- If >180 unreads, tell the user and triage the most recent 180 first
- On subsequent runs use `/me/mailFolders/inbox/messages/delta` to fetch only what changed since last triage

## Step 2: Classify each message

| Bucket | Criteria |
|---|---|
| **Claude-can-handle** | Routine replies Claude can draft end-to-end: meeting accepts/declines with no conflict, simple acknowledgments, status pings with a known answer, calendar reschedules, unsubscribe-worthy newsletters the user has asked to auto-archive before |
| **Needs you** | Anything requiring a judgment call, a decision, a commitment, money, legal, HR, an external relationship, or an ask Claude can't verify. **Default here when unsure.** |
| **Noise** | Automated notifications (CI, monitoring, calendar auto-responses), newsletters, no-reply broadcasts, duplicate thread copies — things safe to archive unread |

**Escalation rules — these always go to *Needs you*:**
- From a person (not a system) AND asks a question or requests an action
- Mentions a deadline, a dollar amount, a contract, or a named customer
- Sender is external to the org
- Thread has 3+ participants and an open decision
- Attachment is a contract, invoice, or legal doc
- `importance: high` flag set by sender
- Anything Claude is <80% confident about

## Step 3: Read attachments where they matter

For messages with `hasAttachments: true` that aren't obviously Noise:
- Fetch the attachment list: `GET /me/messages/{id}/attachments?$select=name,contentType,size,isInline`
- Skip inline images (`isInline: true`)
- For file attachments that look substantive (docs, spreadsheets, PDFs — not signature logos), note the filename and type in the triage output
- **Do not** silently ignore attachments — if a message's classification depends on attachment contents Claude can't read, escalate to *Needs you* and say why

## Step 4: Report

Output a three-section summary:

### Needs you ({N})
| From | Subject | Why | Received |
|---|---|---|---|

One line per message. *Why* is a 5-10 word reason ("asks for budget approval", "external client, open question"). Sort by received time, newest first.

### Claude-can-handle ({N})
| From | Subject | Proposed action | Received |
|---|---|---|---|

*Proposed action* is what Claude would do ("accept meeting", "reply 'on it, ETA Friday'", "archive"). **Do not execute yet** — wait for user go-ahead.

### Noise ({N})
Collapsed count by sender: `GitHub (12), Datadog alerts (8), LinkedIn (4), ...`. Offer to archive all with one confirmation.

## Step 5: Act on confirmation

Only after the user approves:
- **Claude-can-handle** → draft each reply via the `present_draft_email` tool (renders a sidebar card; the user clicks "Open in Outlook" to send). Do **not** call Graph `/createReply` — it's hard-blocked in the sandbox. For meeting invites, present the recommendation ("accept — no conflict") but tell the user to click Outlook's native Accept/Decline; `POST /me/events/{id}/accept` requires `Calendars.ReadWrite`, which this add-in does not request.
- **Noise** → archive all the ids in one batch: `const results = await Promise.allSettled(ids.map(id => graph.post('/me/messages/' + id + '/move', { destinationId: 'archive' })))`. Return how many moved and the ids of any that failed, and tell the user both. Use `allSettled`, not `Promise.all`: `Promise.all` ends the script at the first failure, but the approved writes behind it are still sent, so the script can't report what happened. Don't split the ids into chunks: the sandbox sends 5 Graph requests at a time, so a large batch queues, and writes made together share one permission prompt that gives their count. Chunks awaited one after another would each ask. Do **not** use `POST /$batch`; it's hard-blocked.
- Mark handled items read the same way: `PATCH /me/messages/{id}` with `{"isRead": true}`

## Notes

- **Never auto-send.** Drafts are presented as sidebar cards for user review; nothing is written to the server-side Drafts folder.
- **Never auto-delete.** Archive moves to the Archive folder, which is recoverable.
- If the user disagrees with a classification, **move it to *Needs you*** and remember the pattern for next time (e.g., "newsletters from X are actually important")
- Typical Monday inbox: ~180 emails, ~9K input tokens, 12-18s wall-clock end-to-end

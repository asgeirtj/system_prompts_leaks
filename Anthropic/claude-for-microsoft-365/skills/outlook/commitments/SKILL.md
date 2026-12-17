---
name: commitments
description: Scan sent mail for promises the user made ("I'll send this by Friday", "let me get back to you") and surface the ones that haven't been closed out. Triggers on "what did I promise", "what am I on the hook for", "outstanding commitments", "did I follow up on", "what do I owe people".
---

# Outstanding Commitments

Scan sent mail for promises the user made and surface the ones that look unfulfilled.

> **Requires Microsoft Graph.** Needs `Mail.ReadWrite` (the only mail scope this add-in requests) to scan the Sent Items folder. No Office.js path — this operates on mailbox history, not the current item. If Graph is unavailable, explain the limitation.

## Step 1: Fetch recent sent mail

- `graph.get('/me/mailFolders/sentitems/messages?$top=100&$select=id,subject,toRecipients,sentDateTime,bodyPreview,conversationId&$orderby=sentDateTime desc', { maxPages: 1 })` — `$top` is page size; `{maxPages:1}` caps at 100 (not 10,000 on a large mailbox)
- Default lookback: 14 days. If the user says "this month" or "since the offsite", adjust.

## Step 2: Extract commitments

Scan each sent message for commitment language. `bodyPreview` is capped at 255 chars by Graph — if a message looks commitment-adjacent (mentions a deliverable or deadline) but the preview cuts off, re-fetch that one message's full body via `graph.get('/me/messages/' + id + '?$select=body')` before classifying.

| Pattern | Example |
|---|---|
| Future delivery | "I'll send / share / get you / forward {thing} by {when}" |
| Follow-up promise | "let me get back to you", "I'll circle back", "I'll check and let you know" |
| Action ownership | "I'll handle / take care of / set up / schedule {thing}" |
| Conditional | "once I hear from X I'll…", "after the meeting I'll…" |
| Soft deadline | "early next week", "by EOD", "before the call" |

For each match, record: what was promised, to whom, when it was promised, and any stated deadline.

**Ignore:**
- Commitments clearly in the past and plausibly done ("I'll send it in 5 min" from 10 days ago — assume sent)
- Boilerplate sign-offs ("let me know if you need anything")
- Commitments made *by others* that the user forwarded

## Step 3: Check for closure

For each commitment, look for evidence it was fulfilled:
- A later sent message in the same `conversationId` from the user that delivers the thing ("here's the deck", "attached", "done"). Select `isDraft` when you read the thread: an unsent draft doesn't count
- A later sent message to the same recipient with a matching subject
- A calendar event that matches ("I'll set up a call" → event exists with that attendee)

If no closure evidence found AND (deadline passed OR deadline is within 48 hours OR no deadline but >5 days old), flag it as outstanding.

## Step 4: Report

### Overdue ({N})
| Promised to | What | Promised on | Was due | Thread |
|---|---|---|---|---|

### Due soon ({N})
| Promised to | What | Promised on | Due | Thread |
|---|---|---|---|---|

### No deadline, getting stale ({N})
| Promised to | What | Promised on | Days old | Thread |
|---|---|---|---|---|

*Thread* links to the conversation so the user can jump straight to it.

## Step 5: Offer actions

For each outstanding item, offer one of:
- "Draft a follow-up" — open compose pre-filled with "Following up on {thing} — here it is / still working on it / need more time"
- "Mark done" — user confirms it was handled outside email; drop from future scans
- "Snooze" — remind again in N days

## Notes

- **False positives are better than false negatives** here — an occasional "already done" is less costly than a missed commitment
- If the user says "I already sent that", trust them and drop it
- Commitments to *yourself* (notes-to-self, drafts) don't count
- If the same commitment appears in multiple messages (user re-promised), show it once with the most recent promise date

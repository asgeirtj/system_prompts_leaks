---
name: summarize-thread
description: Summarize an email thread into Agreed vs Open, with every claim cited back to a specific message. No hallucinated positions. Triggers on "summarize this thread", "where did this land", "what's the status of this conversation", "catch me up", "what's still open here", "tl;dr this thread".
---

# Summarize Thread

Summarize the current conversation into what's been **agreed** vs what's still **open**, with every claim cited to a specific email.

> **Requires Graph (`Mail.ReadWrite`)** — fetches sibling messages via `GET /me/messages?$filter=conversationId eq '{id}'`. The legacy REST callback-token path (`getCallbackTokenAsync({isRest:true})`) is disabled tenant-wide on Exchange Online and is no longer used.

## Step 1: Fetch the full thread

- Get `conversationId` from the current item
- Fetch the **20 newest** messages (`desc` + `.reverse()` — `asc` with `$top=20` returns the 20 oldest on a long thread): `(await graph.get('/me/messages?' + new URLSearchParams({ $filter: "conversationId eq '" + conversationId.replace(/'/g, "''") + "'", $top: '20', $select: 'from,toRecipients,ccRecipients,receivedDateTime,bodyPreview,hasAttachments,isDraft' }), { maxPages: 1 })).reverse()`
- A message with `isDraft: true` is the user's unsent draft: nobody has received it, so it isn't a reply or a position. Mention it only as an unsent draft.
- Use `bodyPreview` (255-char cap), not full `body` — full HTML on a long thread floods the context window. If a specific message's preview is insufficient, fetch that one message's `body` individually.

## Step 2: Extract positions

Walk the thread chronologically. For each message, note:
- Who sent it and when
- What they proposed, asked, agreed to, or pushed back on
- Whether they were responding to a prior proposal (and which one)

Build a running ledger of open items. An item moves from *Open* to *Agreed* only when **every participant who weighed in has assented** (explicit "yes", "works for me", "approved") or the proposer's last word went unchallenged for a clear handoff ("I'll proceed unless I hear otherwise" + silence).

**An item is NOT agreed if:**
- One party proposed it and another never responded
- The last message on the topic is a question or counter-proposal
- Two parties agreed but a third stakeholder on the thread hasn't weighed in

## Step 3: Report

### Agreed
| Item | Who agreed | Source |
|---|---|---|

*Source* cites the message(s) where agreement happened: sender name + date (e.g., "Priya, Mar 24") or the itemId if the UI renders clickable citations. Every row must point at a real message.

### Still open
| Item | Waiting on | Last touched | Source |
|---|---|---|---|

*Waiting on* names who needs to respond. *Last touched* is when the item was last discussed. *Source* cites the message that left it open.

### Participants
One line listing everyone on the thread (To + CC across all messages, deduped) so the user can spot if someone's been dropped.

## Rules

- **Every claim cites a specific email.** No uncited assertions.
- **No hallucinated positions.** If Dan never said anything about the timeline, do not write "Dan seems fine with the timeline."
- **Silence ≠ agreement.** A participant not replying to a proposal does not mean they agreed.
- **Quote when it matters.** If the exact wording of a commitment is important ("by EOD Friday" vs "sometime Friday"), quote it.
- If the thread forked (two topics interleaved), separate them into distinct Agreed/Open sections per topic.

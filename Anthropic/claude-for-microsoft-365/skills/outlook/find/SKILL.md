---
name: find
description: Search the mailbox for messages, attachments, or threads matching a query. Triggers on "find the email about", "search my mail for", "when did X send me", "pull up the thread with", "find the attachment named", "who sent me the deck".
---

# Find in Mailbox

Search the mailbox for messages matching the user's query and return ranked results with enough context to pick the right one.

> **Requires Microsoft Graph.** Office.js has no mailbox search — only the current item. This skill needs `Mail.ReadWrite` scope (the only mail scope this add-in requests). If Graph auth is unavailable, explain the limitation and offer to search within the current thread only.

## Step 1: Parse the query

Figure out what the user is looking for:

| User says | Search for |
|---|---|
| "the email from Priya about Q2" | `from:priya Q2` |
| "the deck Dan sent last week" | `from:dan hasAttachments:true` + date filter, then filter attachments for `.pptx` |
| "when did legal approve the MSA" | `from:legal MSA approve` |
| "the thread about the Acme renewal" | `Acme renewal` then group by `conversationId` |

If the query is ambiguous ("find the budget email" — which budget? which quarter?), ask one clarifying question before searching.

## Step 2: Search

Use Graph search:
- Simple: `graph.get('/me/messages?' + new URLSearchParams({ $search: '"' + query + '"', $top: '10', $select: 'id,subject,from,receivedDateTime,bodyPreview,hasAttachments,conversationId,isDraft' }), { maxPages: 1 })` — URLSearchParams encodes `&`/`+`/etc. in the user's query so "M&A" doesn't split into two params
- Advanced (attachments, date ranges, folder-scoped): `POST /search/query` with `entityTypes: ["message"]`
- `/me/messages?$search=` uses Exchange's full-text index; no `ConsistencyLevel` header needed (that header is only for Azure AD directory-object queries like `/users`, `/groups`).

Date filters: Graph **rejects** `$search` and `$filter` together on `/me/messages` (HTTP 400). If the user says "last week" / "in March" / "yesterday", use `POST /search/query` with KQL date predicates instead — `queryString: "<terms> received>={iso} received<{iso}"`.

## Step 3: Rank and present

Show top results (max 10) as a table:

| # | From | Subject | Date | Preview | Has attachments |
|---|---|---|---|---|---|

Sort by relevance (Graph's default) unless the user asked for "most recent" or "oldest". Bold the part of the preview that matched the query if possible.

If the user was looking for an **attachment**, expand the best-matching message(s) and list attachments by name and type.

If the user was looking for a **thread**, collapse results by `conversationId` and show one row per conversation with participant count and message count.

## Step 4: Follow up

Offer the obvious next action:
- "Open #3?" → surface the itemId so the UI can jump to it
- "Summarize this thread?" → hand off to `/summarize-thread`
- "Draft a reply to #1?" → open compose

## Notes

- **Zero results:** say so plainly and suggest a broader query ("nothing for 'Q2 budget from Priya' — want me to try just 'Q2 budget'?")
- **Too many results:** show top 10 and offer to narrow ("87 hits — filter by sender or date?")
- Don't search Deleted Items or Junk unless the user explicitly asks
- A hit with `isDraft: true` is an unsent draft: nobody has received it. Label it as a draft, never as sent.

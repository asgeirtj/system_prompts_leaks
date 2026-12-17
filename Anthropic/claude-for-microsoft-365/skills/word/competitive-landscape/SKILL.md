---
name: competitive-landscape
description: Writes the Competitive Landscape SECTION (H2 heading + competitor comparison table + framing/synthesis paragraphs) directly into the Word document. Triggers on "write/add/draft the competitive landscape", "competitor section", "competitor table", "comp landscape", "peer landscape". Not for chat-only competitive Q&A — that's `competitive-analysis`.
---

# Competitive Landscape

Write the competitive landscape section of a memo or report directly into the document.

## Step 0: Intent and existing-section check

- If the user phrased this as a question with no write verb (no "write/add/draft/insert"), answer in chat in ≤2 sentences and ask if they want the section written into the doc. Stop here if not.
- Scan the doc's headings (already in context) for "Competitive Landscape" / "Competitors" / "Competitive Overview". If found, ask via `ask_user_question` whether to replace the existing section, append below it, or insert at cursor anyway.

## Step 1: Brief

Ask before drafting — put all three in ONE chat message (clarifying turn; the ≤2-sentence rule doesn't apply):

> Target company or sector? Which competitors (or should I pick 4–6)? Paste any comps rows / figures and an as-of date.

If the user asks you to pick the competitors, list the proposed set as a single comma-separated line in chat, then end your turn, with no tool call after the list, by asking whether the set looks right or which to drop/add. Proceed with the list they settle on.

## Step 2: Source gate — never fabricate citations

Before writing any figure, market-share number, or "Recent Moves" cell:
- If the user pasted data or named a source + as-of date → cite that inline, e.g. "(FY25 10-K)".
- Else if `web_search` is available → call it and cite ONLY retrieved URLs/titles.
- Else → write placeholder cells like `[Revenue — source TBD]` and say so in chat. **Never** synthesize a citation string from training memory.

## Step 3: Write into the document

Direct insertion via `execute_office_js` (this is a structural section, not a revision of one phrase — do NOT route the prose through `propose_doc_edits`). Honor the Step 0 choice:

- **Net-new / Insert at cursor** → insert after the paragraph containing the cursor (`selection.paragraphs.getLast().insertParagraph(..., "After")`); if the doc is empty or cursor is at doc end, append to body.
- **Replace existing section** → locate the existing heading paragraph; delete from that heading through (but not including) the next same-or-higher-level heading (or doc end if it's the last section) via `range.delete()`; then insert the new section at that location.
- **Append below it** → locate the last paragraph of the existing section (the paragraph immediately before the next same-or-higher-level heading, or doc end) and insert after that.

Set `styleBuiltIn = "Heading2"` / `"Normal"` per paragraph; don't set `body.font.name` directly.

- Do not set column widths — `table.columns` has no `getFirst()` and width-setting requires loaded items; let Word auto-size.
- If `execute_office_js` errors mid-insertion, assume content before the error point IS in the document. On retry: check `doc_state` for the heading first; if it's already there, write only the missing portion (don't re-insert the whole section).

Structure:

1. **H2: Competitive Landscape** — with the as-of date on the line below
2. One framing paragraph — how the market is segmented and what dimension matters (scale, vertical focus, geography, business model)
3. A Word table, one row per competitor:

   | Company | Market Position | Recent Moves | Threat Level |
   |---|---|---|---|

   Keep cells short — a phrase, not a paragraph. Threat Level is High/Medium/Low relative to the target.
4. One synthesis paragraph — where the target sits and the one or two competitors that matter most

This is a draft the user will edit — insert it without previewing prose in chat.

## Output in chat

One line, matching the Step 3 branch: `Competitive Landscape section added/replaced/appended with [N] competitors.` If placeholders were used, append `— [M] cells need sources.` Don't recap content.

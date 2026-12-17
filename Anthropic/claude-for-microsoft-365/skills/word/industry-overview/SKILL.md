---
name: industry-overview
description: Write the standard industry-overview front-matter for an IC memo, CIM, or research note — market size, growth drivers, regulatory backdrop, competitive dynamics. Triggers on "industry overview", "market overview", "industry section", "TAM section", "market backdrop", "industry primer", "sector overview".
---

# Industry Overview

Write the industry/market overview section directly into the document. This is the boilerplate front-matter every IC memo and CIM has — keep it tight and source every number.

If the user is asking to **review or critique** an existing section rather than draft one, this skill does not apply — answer in chat.

## Step 1: Brief

Use `ask_user_question` (skip any input the user already supplied; defaults in parens):

> 1. Industry or sector?
> 2. Geography? (default: global)
> 3. Time horizon for the growth view? (default: 5yr forward)
> 4. Data sources — market study on hand, or placeholder figures? (default: placeholder if none given)

## Step 2: Check for an existing section

Scan the `<doc_state>` headings for an existing "Industry Overview" / "Market Overview" H2.

- **Exists with body text** → this is a substantive rewrite. Route through `propose_doc_edits` (one proposal per subsection), NOT `execute_office_js`. For each proposal, set `old_text` to a unique excerpt (≤255 chars) from the existing subsection — typically its first sentence or H3 heading line — not the whole subsection body.
- **Exists as an empty placeholder** → insert the subsections under it via `execute_office_js`; do not add a second H2.
- **None exists** → insert a fresh H2 via `execute_office_js`. Append at `body.insertParagraph(..., Word.InsertLocation.end)` unless the cursor sits at a paragraph boundary in the doc body; say where it landed in chat.

## Step 3: Write the structure

When inserting via `execute_office_js`: set `styleBuiltIn = "Heading2"` / `"Heading3"` on headings and `"Normal"` on prose paragraphs. Don't set fonts directly.

1. **H2: Industry Overview** (skip if it already exists per Step 2)
2. **H3: Market size** — TAM with source and year, plus historical and forward CAGR. One short paragraph. Use the exact notation the user supplied (e.g. `$18B` not `$18 billion`, `14%` not `14 percent`) — do not normalize or paraphrase user-provided figures. **If no source was provided in Step 1, write `[TAM — source TBD]` / `[CAGR — source TBD]` placeholders — never estimate a TAM figure.**
3. **H3: Growth drivers** — 3–5 bullets, one driver per line. If `<doc_state>` has no `Style names:` line, set each bullet paragraph's `.style = "List Bullet"` (the style's name, through `style`: `styleBuiltIn` has no bullet-list value, and Word refuses `"ListBullet"` there with InvalidArgument). If `<doc_state>` has that line, don't set the name, because this Word seldom or never makes a list from it: leave the bullets out of the script and, once its result is back, add them under the heading with `edit_doc_list`.
4. **H3: Regulatory backdrop** — one paragraph. The 1–2 regulations or trends that actually move the market; skip the encyclopedia.
5. **H3: Competitive dynamics** — one paragraph. Fragmentation vs. concentration, basis of competition, barriers to entry.

## Step 4: Sourcing

Every number gets a source and a year. If estimating or triangulating, say so ("management estimate", "triangulated from public filings"). State the as-of date once under the H2. Any figure without a provided source stays a `[... — source TBD]` placeholder.

## Output in chat

One line: `Industry Overview section added ([N] subsections).` Or, if routed through `propose_doc_edits`: `Proposed rewrites for [N] subsections — review the cards.` Don't recap the content.

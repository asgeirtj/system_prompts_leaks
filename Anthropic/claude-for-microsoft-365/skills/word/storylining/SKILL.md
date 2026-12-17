---
name: storylining
description: Produce a slide-by-slide storyline for a proposed deck — the pyramid-principle outline written before anyone builds slides. Each slide gets a full-sentence headline assertion plus what's on the page. Triggers on "write/draft/build the storyline", "storylining", "deck outline", "slide outline", "outline the deck", "structure this deck", "page turns", "ghost deck", "skeleton deck", "dot-dash".
---

# Storylining

Write the slide-by-slide storyline for a deck into the document. This is the outline a team aligns on before building — headlines first, content second.

## Step 1: Brief

The document text is already in context. If it contains notes, findings, or a draft recommendation, infer the answer from them and confirm it with the user instead of asking cold. Only if the doc is empty or the answer isn't inferable, use `ask_user_question` to ask:

> Three things:
> 1. What's the answer / recommendation? (The thing slide 2 says.)
> 2. Who's the audience?
> 3. Roughly how many slides? (If they don't know, default to ~10–12: title + exec summary + 3 pillars × 2–3 slides + next steps.)

If the user doesn't have the answer yet, offer ONE round of help framing it — 2–3 candidate so-what statements via `ask_user_question` — then proceed with whichever they pick. Storylining starts from the answer, not the topic.

## Step 2: Structure (pyramid principle)

Lead with the answer, then the supporting pillars, then the evidence under each pillar:

- **Slide 1** — Title
- **Slide 2** — Executive summary: the answer, stated once
- **Slides 3–N** — Supporting pillars (typically 3–4). Each pillar gets a lead slide stating the pillar, then 1–3 evidence slides under it
- **Final slide(s)** — Next steps / asks

## Step 3: Draft and logic-check (before touching the document)

Draft the headlines internally and run both checks BEFORE writing anything to the document:

- **Horizontal logic** — do the headlines alone tell the story, with no slide content? If a reader only saw the headlines, would they reach the answer?
- **Vertical logic** — for each slide, does the listed content actually prove the headline? No orphan charts.

Fix any gaps now. The document gets written once, in Step 4.

**Headlines are full-sentence assertions, not topic labels.** "Market growth" is a label. "The market will double by 2028 on the back of regulatory tailwinds" is a headline.

## Step 4: Write into the document

Scan `<doc_state>` for an existing storyline (a run of paragraphs whose text starts with `Slide ` followed by a digit). If found, take the **Revising** branch; otherwise take **First insertion**. If unsure, ask via `ask_user_question` whether to revise the existing storyline or insert a fresh one below.

**Revising an existing storyline** (tighten a headline, redo a pillar, the answer changed): route every headline change through `propose_doc_edits` — one proposal per headline, `old_text` = the existing headline line (≤255 chars), use `alternatives[]` (up to 3, each `{label, text}`) for phrasing options. Do NOT re-run the insertion below.

**First insertion** (no storyline in the doc yet): insert via `execute_office_js`. Insert at the current selection if there is one, otherwise at the end of the document body. Do not replace or delete existing content. Each slide-headline paragraph is `styleBuiltIn = "Normal"` with text `Slide N: [headline]` (the slide label IS the number — no list style on these lines). Each sub-point under a headline is a real bullet-list item. If `<doc_state>` has no `Style names:` line, give it `.style = "List Bullet"` (the style's name, through `style`: `styleBuiltIn` has no bullet-list value, and Word refuses `"ListBullet"` there with InvalidArgument). If `<doc_state>` has that line, don't set the name, because this Word seldom or never makes a list from it: leave the sub-points out of the script. Once its result is back, add each headline's sub-points with `edit_doc_list` (`create_list`, with that headline's line as `anchor_text`): up to five calls in a step, and no script in that step. Shape:

- `Slide 1: Title slide`
- `Slide 2: [The answer as a full sentence]`
  - what's on the page
- `Slide 3: [Pillar 1 as a full-sentence assertion]`
  - evidence / chart / data that proves it
  - secondary support
- …

## Output in chat

First insertion: `Storyline drafted — [N] slides across [M] pillars.` The outline is in the document; don't repeat it in chat.

Revising: `Proposed [N] headline revisions — review the cards.` The proposals are in the task pane, not yet in the document.

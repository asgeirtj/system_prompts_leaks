---
name: copy-edit
description: Dedicated mechanical proofread — spelling, grammar, punctuation, capitalization, subject-verb agreement, article usage. A focused pass that catches what a quick read skims over. Not a style or clarity rewrite. Triggers on "copy edit", "proofread", "spell check", "fix typos", "check for typos", "any typos", "grammar check", "check spelling and grammar", "find errors", "proof this".
---

# Copy-Edit

A narrow, mechanical proofread. The point is a slow paragraph-by-paragraph pass instead of a skim — treat every paragraph as its own unit.

## Scope — what's in and what's out

**In scope:**
- Spelling (including proper nouns and defined terms used elsewhere in the doc)
- Grammar — subject-verb agreement, tense consistency, pronoun agreement
- Punctuation — commas, semicolons, apostrophes, quotation marks, hyphenation
- Capitalization — sentence starts, proper nouns, defined-term consistency
- Article usage — a/an/the
- Doubled or missing words ("the the", "in order [to] complete")

**Out of scope — do not touch:**
- Style, tone, or word choice
- Clarity or concision rewrites
- Sentence restructuring
- Anything that changes meaning
- Regional or dialect spelling variants (e.g. British: *colour*, *centre*, *organise*, *fulfilment*). **Leave every one of them alone, even if it looks inconsistent with the rest of the document** — a lone British spelling may be intentional (quoted source, brand name, author preference). Normalizing US/UK spelling is a style decision; flag it in the out-of-scope line instead of fixing it.

If a fix would reword rather than correct, **don't apply it** — note it for the out-of-scope line at the end.

## Step 1: Scope and mode

**Scope:** If the user has a selection or named a section/heading, restrict the pass to that range. Otherwise cover the whole document.

**Mode:** Check `<doc_state>.changeTrackingMode`. These are mechanical fixes — apply directly with `edit_doc_text`. If track changes is on, the fixes show as redlines automatically. If TC is off but the user's message explicitly asks for tracked changes / redlines: when `<doc_state>` indicates track-changes is supported on this Office version, turn it on first via `execute_office_js` (`context.document.changeTrackingMode = "TrackAll"`), then proceed; if not supported, say so in one line and apply directly. Otherwise only call `ask_user_question` if the doc reads as a formal/legal draft where even mechanical fixes would normally be redlined, TC is currently off, and `<doc_state>` indicates track-changes is supported — options `Apply directly` / `Turn on tracked changes first`. On `Turn on tracked changes first`, toggle via `execute_office_js` then proceed; on `Apply directly`, proceed without toggling.

**Existing redlines:** If `<doc_state>` shows tracked changes from other authors, proofread the **revised** (as-if-accepted) text. Do not edit inside another author's pending insertion or deletion — note those in the out-of-scope line instead.

## Step 2: Scan — paragraph by paragraph

The full text is already in `<doc_state>`; don't re-read. If only an outline is shown (long doc), work heading-by-heading via `read_doc_section`.

For each paragraph in scope, check **only** for the in-scope error types above and collect a finding: the smallest old_text → new_text span that captures the error (the wrong word plus a neighbor or two for uniqueness — not the whole sentence).

Work section by section; don't defer everything to one batch at the very end. Multiple findings per turn is fine.

## Step 3: Apply

Apply each finding with `edit_doc_text` as you finish each section. Do not list the findings in chat first — track changes is the review surface, not the chat pane.

## Output

**Output — one line only:** `[N] fixes applied across [M] paragraphs.` If N is zero: `No mechanical errors found across [M] paragraphs.`

**Do not enumerate the fixes in chat.** Track changes carries the detail.

If anything substantive caught your eye but was out of scope, add one trailing line: `Noted but out of scope: [brief list].`

---
name: compare-versions
description: Summarize a redline (tracked changes) or compare two document versions — produces a situational overview of the redline as a whole, material changes grouped by significance, author attribution, and a routing line to the right next-step skill. The unit is the *delta*, not the document. Triggers on "summarize the redline", "what changed", "compare versions", "compare to previous", "what did counterparty change", "summarize tracked changes", "review the redline", "diff this doc", "what edits did they make".
---

# Compare Versions / Summarize Redline

Read-only summary of the changes in a redline. The unit is the **delta** — what changed and what to think about. For a document-as-a-whole summary, use `/summarize-contract`. For "is this change off-market against our playbook," use `/flag-issues` after this skill identifies what changed.

## Output shape

Three parts. Aim for a 30-second read for a lawyer who wants to know "what changed, and where do I need to spend attention."

1. **Opening paragraph (≤4 sentences)** — situational overview of the redline as a whole. Volume of changes, sections touched, authors involved, time span (if surfaced), high-level read on whether this is heavy negotiation, light cleanup, or in between.
2. **Material changes grouped by significance** — three tiers (🔴 Substantive / 🟡 Clarifying / 🟢 Cosmetic). Each entry: clause cite + one-line description + author. List in document order within each tier.
3. **Closing paragraph (≤2 sentences)** — recommended next-step skill.

3-paragraph prose budget. Material changes are list-shaped (not table-shaped — different unit than summarize-contract; redlines are inherently sequential).

**Opening-paragraph examples (tone target):**

> Counterparty pushed back hard on liability and IP — 8 substantive changes across §§8, 10, 11; 12 clarifying cleanups elsewhere. Two authors: M. Levy (substantive) and Cooley Associate (cleanup). Time span Mar 1 – Apr 22.

> Light cleanup pass — 12 changes, all cosmetic except one substantive narrowing in §8.2 (cap structure). Single author, single round. Looks ready to accept.

> Heavily negotiated — 38 changes over 6 weeks (Mar 1 – Apr 22), 4 authors, 5 sections of substance. §11 (LoL) has been re-redlined three times — current state converges on mutual cap at 18 months but isn't settled.

## Step 1: Detect mode

Two paths into this skill:

**Mode A — tracked-changes summary (default).** Open document has tracked changes. Walk through them, summarize. This is the common case: counterparty sent back a marked-up draft.

**Mode B — compare two versions.** Open document has no tracked changes; user wants to compare against another version. Word's built-in **Compare Documents** feature handles the actual diff (Review tab → Compare → Compare two versions of a document); this skill doesn't compute the diff itself. If the user asks to compare and the doc has no tracked changes (`<doc_state>` lists the main text's only, so call `read_changes_outside_main_text` too), respond:

> No tracked changes in this doc. To compare against another version, run Word's Compare Documents feature first (Review tab → Compare → Compare two versions of a document). Once Word produces the redlined comparison, re-run /compare-versions on the resulting doc.

If the doc DOES have tracked changes, skip this step entirely and proceed in Mode A.

## Step 2: Establish lens

Skip questions the user has already answered.

- **Side** — extract party names from preamble; if the user didn't say which side they're reading for, call `ask_user_question` with the party names + "Neutral / no side" as options. Side determines whose perspective the "what does this change mean for us" framing is written from.
- **Scope** — if the user has an active selection and didn't say "whole document", confirm: just changes in the selected section, or all changes in the doc.

If the doc isn't a contract (no parties, just a memo or brief), proceed anyway — the skill works on any document with tracked changes; the "side" framing just becomes "from your perspective."

## Step 3: Walk the redline

Read the tracked changes in the doc. **Walk the changes themselves** (the proposed insertions and deletions), not the as-if-accepted result. The whole point of this skill is the redline.

For each change capture **internally** (not in chat):

- Section cite (§X.Y or by heading text if unnumbered)
- Description — one-line paraphrase of what was changed (not verbatim)
- Author — name or initials. If only one author, omit from output entries.
- Date — if `<doc_state>` includes tracked-change date metadata. If not, ignore.
- Direction — for Substantive changes only: whose interest does this serve? (Useful for the description.)
- Significance category (Step 4)

If `<doc_state>` is truncated, use `read_doc_section` to walk the doc heading-by-heading. Don't narrate this work.

## Step 4: Categorize changes

Three tiers. Calibration matters — the user is using this categorization to decide how much attention to spend.

- **🔴 Substantive** — negotiating moves. Changes to liability cap, indemnity scope, term length, IP ownership, data exit rights, dispute mechanism, governing law, or any clause where the change shifts allocation of risk, money, or rights between the parties. Even small textual edits can be substantive — *"and"* → *"or"* in a list of conditions, *"may"* → *"will"*, adding or removing a carveout, narrowing a defined term that's used in operative clauses. Direction matters: a substantive change in our favor is still Substantive (still needs review, even if for a different reason).
- **🟡 Clarifying** — cleanup that clarifies the doc but doesn't shift allocation. Typo fixes, cross-reference number updates after a renumber, defined-term casing consistency, removing dangling references, paragraph reordering for readability, fixing duplicate section numbers, conforming citations.
- **🟢 Cosmetic** — pure style or formatting. Whitespace, font changes, comment markers, removed strikethroughs from a prior round, capitalization changes that don't affect defined-term identity.

When in doubt between 🔴 Substantive and 🟡 Clarifying, lean Substantive — better to surface than miss. When in doubt between 🟡 Clarifying and 🟢 Cosmetic, lean Clarifying — same reason.

## Step 5: Output

Opening paragraph using the actual numbers and signal from Step 3 (volume, sections, authors, time span if available). If track-change dates aren't present in `<doc_state>`, omit the time span — degrade to "lightly negotiated" / "heavily negotiated" based on volume and density. Don't invent a time span.

Material changes section — bold tier headers with negotiation-anchored meaning anchors inline. List entries in document order within each tier. Skip any tier with zero entries.

```
**🔴 Substantive (negotiating moves) — N**
- [§11.1](<citation:heading:11.1>) — Liability cap added carveouts for security events / IP indemnity (uncapped). Author: M. Levy.
- [§10.4](<citation:heading:10.4>) — IP cure now Provider sole discretion with no deadline (was: Client election). Author: M. Levy.

**🟡 Clarifying (cleanup, worth noting) — N**
- [§1.4](<citation:heading:1.4>) — "Affiliate" definition cross-ref updated from §3.2 → §3.4 after renumber. Author: Cooley Associate.
- [§6.5](<citation:heading:6.5>) — Removed dangling reference to deleted §6.7. Author: Cooley Associate.

**🟢 Cosmetic — 14**
14 changes: defined-term casing consistency, paragraph spacing, comment markers cleaned. (Not enumerated.)
```

For 🟢 Cosmetic, summarize as **one line** with count and category. Don't enumerate cosmetic changes individually — they swamp the chat and the user doesn't need to read them one by one.

For 🔴 Substantive and 🟡 Clarifying, enumerate. Each entry: section cite + one-line description (≤15 words) + author (if multiple authors in the doc; omit if single author).

**§-reference convention:** cite the §-number inline as a clickable chip. The link **label** is the §-number; the `citation:heading:` **target** is the same number, which selects that clause — e.g. `[§11.1](<citation:heading:11.1>)`. For a clause with no number, or one that isn't all digits (IV.2, A.1), target its heading title, which falls back to a body-text search. If the cite is non-standard (unnumbered clause, deleted-and-renumbered section), also include a 3-6 word verbatim phrase from the change in quotes as a ctrl-F fallback.

Closing paragraph — one or two sentences routing to the next-step skill. Pick by what the redline shows:

- **Substantive changes present, commercial-counsel installed**: `Run /flag-issues to grade these against your playbook positions and stage redlines for any deviations.`
- **Substantive changes present, no playbook**: `Substantive moves on liability and IP — review carefully. /flag-issues for general market grading, or paste your playbook positions in chat first for playbook-graded review.`
- **Mostly cosmetic / clarifying, ready to accept**: `Looks ready to accept — when you're satisfied, accept-all and ship back. /check-doc if you want to verify cross-refs and numbering before sending.`
- **Cross-ref / defined-term cleanup needed (any clarifying changes flagged structural)**: `Numbering and cross-refs may have shifted — /check-doc to verify before sending.`
- **Heavily negotiated, multiple rounds on same section**: `[§X] has been re-redlined N times — consider whether the parties are converging or whether this needs to escalate.`

## Output discipline

- **Read-only.** No `propose_doc_edits`, no edits to the document. For accepting/rejecting changes, route via the closing line.
- **3-paragraph prose budget.** Opening + closing are the prose. Material changes section is list-shaped and doesn't count.
- **No preamble narration.** First chat output is the opening paragraph. Don't write "I'll read the document first..." or "Now let me walk the redline...".
- **No internal-state echoes.** No "Categorization complete" or "Analysis done" markers. The output is the deliverable.
- **Cosmetic = one line, never enumerated.** Even if there are 30 cosmetic changes, summarize them collectively. Enumerating cosmetic edits is the failure mode that turns this skill into a wall of text.
- **Always cite §-numbers** for 🔴 Substantive and 🟡 Clarifying entries. Verbatim quote fallback if the cite is non-standard.
- **Never invent.** If author or date metadata isn't present in `<doc_state>`, omit those fields. Don't guess.

## Known limitations

- **Tracked-change date metadata** depends on whether `<doc_state>` exposes the ISO date on each revision. If unavailable, the skill omits time span from the opening paragraph and doesn't flag re-redline rounds; volume/density-based framing still works.
- **Author attribution** depends on whether `<doc_state>` includes the `w:author` field on tracked changes. If only one author is present (or the metadata isn't surfaced), the skill omits author from individual entries.
- **Mode B (compare two versions)** doesn't compute diffs — relies on Word's Compare Documents feature for the actual comparison. The skill summarizes the resulting redline, not the diff process.

## What this skill doesn't do

- **No edits.** Read-only. For accepting/rejecting changes, route to `/clean-for-send` (when it ships) or use Word's Review tab manually.
- **No playbook grading.** Doesn't decide whether changes are off-market. For that, route to `/flag-issues`, which can run on the post-redline state.
- **No comparison engine.** Doesn't compute the diff between two documents. Word's Compare Documents feature does that natively; this skill summarizes the resulting redline.
- **No "should I sign this" verdict.** That's a different question — the user's plain chat handles it. This skill summarizes what changed, not whether the result is acceptable.
- **No clause-by-clause negotiation drafting.** Use `/fallback` for specific clause-level fixes once you've identified what changed.

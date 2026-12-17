---
name: flag-issues
description: Playbook-graded contract review — identify off-market provisions, severity-rank using Critical/High/Medium/Low, and stage a proposed fix for each as a reviewable `propose_doc_edits` card. Pulls methodology and positions from the commercial-counsel plugin when installed, otherwise falls back to general market norms (transparently). Triggers on "flag issues", "what should I push back on", "issues list", "off-market terms", "what's wrong with this contract", "redline targets", "negotiation points", "redline this against our playbook".
---

# Flag Issues

Identify provisions that are off-market for our side and stage a proposed fix for each one via `propose_doc_edits`. The card stack is the deliverable — the user can let the review run, come back when it's done, and work the list at their own pace.

This skill is **a translator**. It loads its methodology from the right commercial-counsel review skill (when installed) and its positions from the team's playbook (when available), then translates the resulting deviations into Word-native edit cards. Legal logic — what off-market means, which clauses to check, what severity to assign, what fallback language to propose — lives upstream in commercial-counsel. This skill applies it to the open document and emits cards.

## Output shape

Three things, nothing else in chat:

1. **One bold header per severity group with count and meaning anchor**, with a `propose_doc_edits` call immediately after. Severities use the commercial-counsel scale:
    - **🔴 Critical** (don't sign without fixing) — N
    - **🟠 High** (strongly push; escalate if they won't move) — N
    - **🟡 Medium** (push first round; accept if last open item) — N
    - 🟢 Lows are awareness-only; never as cards. Surface in the closing block.
2. **Cards** for every Critical, High, and Medium. One card per issue. (Lows do not get cards — they live in the closing block.)
3. **Closing block** — one paragraph: Lows summary + baseline note + routing line.

Skip any group with zero items (don't write `**🔴 Critical** — 0`). If only Lows exist, skip the cards entirely and emit only the closing block.

## Step 1: Establish the lens

If the doc is not a contract (no parties, no operative obligations — e.g. a memo, brief, or blank doc), ask via `ask_user_question` whether to proceed anyway or cancel ("This doesn't look like a contract — proceed anyway?") before asking anything else. On Cancel, acknowledge in one line and stop.

Skip any question the user already answered. Otherwise:

- **Side** — extract party names from the preamble/signature blocks. If the user didn't say which side they are, call `ask_user_question` with "Which side are we?" and the extracted names + "Neutral / no side" as `options`. Neutral grades against general-market neutrality, no side polarity in cards.
- **Deal type** — detect from title and subject matter (NDA / SaaS subscription / vendor MSA / services / employment / lease / IP license / other). If the title is ambiguous (e.g., "Master Agreement" with no further context), `ask_user_question` with the 2-3 most likely types as options.
- **Scope** — if the user has an active selection and didn't say "whole agreement", confirm: selection only, or full document.
- **Tracked changes** — if present, review the agreement **as it would read with all changes accepted** (the proposed state). When a tracked change introduces the issue, cite it as `§X (proposed insertion)` or `(proposed deletion)`.

## Step 2: Pick methodology and positions

Two stacks compose. Resolve each in order, take the first hit.

**Methodology stack** (the rubric — which clauses to check, type-specific red flags):

1. `commercial-counsel/<deal-type>-review` skill, when commercial-counsel is installed AND the deal type matches:
   - NDA → `commercial-counsel/nda-review`
   - SaaS / subscription / cloud → `commercial-counsel/saas-msa-review`
   - Vendor / services / generic commercial → `commercial-counsel/vendor-agreement-review`
   - Other types (employment, lease, IP license) → no plugin match; fall through to (2)  
   Use `read_skill` to load the chosen review skill and apply its methodology to the open doc.
2. General-market built-in: review the doc against general market norms for the deal type and side. Less type-specific than (1) but always available.

**Positions stack** (the team's standards for each clause):

1. **In-chat playbook** — if the user pasted positions in this turn or recently (e.g., "use these positions: liability cap is fees-paid 24mo, indemnity mutual..."), use them for this invocation. Highest precedence; per-section override.
2. **commercial-counsel CLAUDE.md** — when commercial-counsel is installed and CLAUDE.md is reachable. **Apply per-section**: a section that's filled (real positions present) is used; a section with placeholders or `[PLACEHOLDER]` markers falls through to the next source for that clause only.
3. **Standalone `playbook` skill** — if a skill named exactly `playbook` exists in `<available_skills>`, `read_skill` it and use its content. Same per-section logic: filled sections used, placeholder sections fall through.
4. **Generic** — no positions available; severities and replacement language come from general market norms.

Track which sections came from which source. The closing block reports it.

## Step 3: Apply the rubric

Walk the agreement. For each clause the methodology covers, compare against the position (from the positions stack). Capture each deviation **internally** — this is your working analysis; it does not go in chat:

- Clause cite (§X.Y or by heading text if unnumbered)
- A short verbatim phrase from the off-market language (you'll need this for `old_text` and the comment body)
- What's off-market about it for our side
- Severity per Critical/High/Medium/Low (use the methodology's calibration when applying a plugin review skill; use commercial-counsel's standard tier definitions when on built-in general market)
- Whether a playbook position covers this clause (drives where `new_text` and `alternatives[]` come from)
- Whether the deviation traces to the playbook's deal-breaker (see below)

**Deal-breaker check.** If the playbook has a "one thing" deal-breaker (or any equivalent named hard-no — e.g., a "Never accept" item the playbook flags as walk-stakes), determine whether any deviation in the agreement triggers it directly OR creates a back-door for it. Triggered deal-breakers force **Critical** severity regardless of where normal calibration would have placed the clause — even a structurally minor provision (a residuals clause, a definitions tweak, an aggregated-data carve-out) becomes Critical if it activates the deal-breaker mechanic. Track which cards (if any) trace to the deal-breaker — Step 5's routing line surfaces this connection in chat.

If `<doc_state>` is truncated, use `read_doc_section` to walk the doc heading-by-heading. Do not narrate this work — it's silent.

## Step 4: Emit cards

For each Critical, High, and Medium, produce one card. Call `propose_doc_edits` once per severity group, in order Critical → High → Medium. Write the bold header line in chat immediately before each call. Nothing between header and tool call. Nothing between groups.

**Card fields:**

- `id` — short slug, e.g. `liability-cap`, `ip-assign`
- `section` — the clause cite (e.g., "§8.2 Limitation of Liability")
- `change_summary` — the change in ≤8 words, e.g. `Uncapped liability → fees-paid cap`
- `old_text` — a unique excerpt (≤255 chars) from the offending language, typically the operative sentence. Read the exact wording via `read_doc_section` if `<doc_state>` is truncated. Word search caps at 255 chars.
- `new_text` — the replacement language. Sourced as: **(a)** if a position covers this clause, the playbook's preferred fallback for it; **(b)** if no position covers it, model-drafted from general market norms for the deal type and side.
- `alternatives[]` — when the playbook lists tiered fallbacks for the clause, surface them (up to 3, each `{label, text}`) so the user can click the tier that fits the negotiation. Also use this when there's a genuine "fix the typo only" vs "fix the typo + add a floor" choice.
- `reasoning` — short verbatim quote of the offending language + why this change is being proposed, written as if opposing counsel will read it (this becomes the Word comment body for "Apply with comments"). Do **not** include the severity tier or playbook attribution — the group header already conveys that.

**Group rendering:**

```
**🔴 Critical** (don't sign without fixing) — 1
[propose_doc_edits with the 1 Critical]
**🟠 High** (strongly push; escalate if they won't move) — 3
[propose_doc_edits with the 3 Highs]
**🟡 Medium** (push first round; accept if last open item) — 4
[propose_doc_edits with the 4 Mediums]
```

If a group has zero items, skip the header and the call entirely.

**On `old_text` mismatch:** if `propose_doc_edits` returns `invalid_edits`, silently re-read the section, correct the excerpt, and re-call `propose_doc_edits` for just the failed cards. Do not narrate the retry. Do not emit a separate "addendum" group. The user should see one complete group per severity, not a partial group plus a fix-up.

## Step 5: Closing block

One paragraph in chat after the last card group. Three short sentences:

**Sentence 1 — Lows summary** (skip if no Lows):
> N Low (awareness only): §X.Y [one-line description]; §X.Y [one-line description]; ...

**Sentence 2 — Baseline note** — describes what was actually used. Pick the format that matches:

- *Plugin + filled CLAUDE.md*: `Baseline: commercial-counsel saas-msa-review playbook (your team's positions).`
- *Plugin + partial CLAUDE.md*: `Baseline: commercial-counsel saas-msa-review methodology + your playbook (4 of 6 sections covered; IP and Term used generic positions). Add positions for missing sections to your CLAUDE.md.`
- *Plugin + empty CLAUDE.md*: `Baseline: commercial-counsel saas-msa-review methodology, generic positions (CLAUDE.md not configured — run /commercial-counsel/setup to write your team's playbook).`
- *No plugin + standalone `playbook` skill*: `Baseline: general market methodology + your playbook skill (4 of 6 sections covered). Install commercial-counsel for deal-type-specific review methodology.`
- *No plugin, no playbook*: `Baseline: general market norms for a customer-side SaaS subscription. No commercial-counsel plugin or playbook found — install commercial-counsel for playbook-graded review with team-specific positions.`
- *In-chat playbook used*: append `(Positions overridden by your in-chat playbook for this review.)` to whichever line above.

**Sentence 3 — Routing line**:
> Work cards top-down. `/check-doc` for the pre-signature audit (signature blocks, pending changes, defined terms, cross-refs) when you're satisfied with the substantive cards. (`/clean-for-send` is planned for accept-all-and-strip-comments mechanics; until it ships, use Word's Review tab manually.)

If commercial-counsel is installed and any escalation triggers fired (Criticals, automatic-escalation items per the playbook), append: `Or /commercial-counsel/escalate to draft the ask for [approver].`

**Deal-breaker callout.** If any card traces to the playbook's deal-breaker (per Step 3's deal-breaker check), name the connection in the routing line so the user understands the elevated stakes. The framing should make the walk-or-push decision explicit. Examples:

- *"Both Criticals tie to the deal-breaker — if Provider won't narrow residuals or close the cap floor, the playbook says walk."*
- *"§6.5 Residuals is the deal-breaker card — narrowing it removes the back-door without surfacing the issue separately. If Provider refuses, escalate per the playbook."*
- *"§4.2 (vendor data-rights carve-out) trips the deal-breaker directly. Per playbook, this is a hard no — fix it or walk before working the rest of the cards."*

This sentence replaces the standard routing line when a deal-breaker is in play; combine if useful but the deal-breaker connection always takes precedence over generic next-step routing.

## Output discipline

- **Cards are the deliverable.** No analysis prose in chat. Ever.
- **One bold header per group, immediately followed by the tool call.** Nothing between them.
- **Silent retries.** `old_text` mismatch is recovered silently; no narration of the retry.
- **No internal-state echoes.** No "Issues analysis (internal):", "Let me get the exact text", "Reading document...", "Update steps", or any other breadcrumb of what the model is doing under the hood. The chat shows: group headers + cards + closing block. Nothing else.
- **No structured `**High:** 1. ... 2. ...` list anywhere in chat.** That list is what the cards render.
- **One closing block.** Don't follow it with additional notes or addenda.

## What this skill doesn't do

- **No direct edits.** Fixes are always staged via `propose_doc_edits` — never `edit_doc_text` or `execute_office_js`. The user decides per card.
- **No business-term negotiation.** Price, scope, and timeline are commercial calls; flag them only if the mechanics are unusual (e.g., payment due before acceptance), not because the number seems high.
- **No list-only output.** If the user wants a list of issues without staged cards, they can ask explicitly ("just list the issues, no cards") and the model can comply ad-hoc — but this skill's default and only structured output is the card stack.
- **No legal reasoning of its own.** Methodology and positions come from upstream sources (commercial-counsel review skills, CLAUDE.md, standalone `playbook` skill). When neither is available, the skill applies general market norms with explicit transparency in the closing block — not a substitute for a real review.

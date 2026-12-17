---
name: silent-on
description: Identify expected-but-absent provisions in a contract — clauses that should be there for the deal type but aren't — and stage drafted insertion language for each as a reviewable `propose_doc_edits` card. The complement to `/flag-issues`, which grades what IS in the doc; this catches what's not. Triggers on "silent on", "what's missing", "what should be in here", "gap check", "missing clauses", "anything missing", "what didn't they include", "should there be a [X] clause here", "first round on counterparty paper", "is anything not in here that should be", "what didn't get addressed".
---

# Silent On

Identify clauses that are **hard absent** from a contract but expected for the deal type, and stage drafted insertion language for each as a reviewable card. The card stack is the deliverable — the user can let the review run, come back when it's done, and work the list at their own pace.

This skill is **a complement to `/flag-issues`**, not a replacement. `/flag-issues` grades clauses that ARE in the doc; silent-on catches what's NOT. Together they cover the full review surface on counterparty paper.

## Scope — what counts as "missing"

**In scope (hard absent only):** the provision is entirely absent from the document. No language addressing the topic anywhere.

**Out of scope — route to `/flag-issues`:**
- **Truncated** — the provision is present but missing typical components (e.g., audit right exists but no frequency, cost allocation, or scope).
- **Weaker substitute** — the provision uses a weaker form than expected ("reasonable efforts" where the playbook says "best efforts + measurable milestones").

This is a deliberate v1 boundary. silent-on is **hard absent only** — clauses entirely missing from the document. A clause that's present but inadequate doesn't surface here. The closing block routes the user to `/flag-issues` for substantive grading on what is in the doc.

## Output shape

Three things, nothing else in chat:

1. **One bold header per severity group with count and meaning anchor**, with a `propose_doc_edits` call immediately after. Same severity scale as `/flag-issues`:
    - **🔴 Critical** (don't sign without adding) — N
    - **🟠 High** (push to add first round; escalate if they refuse) — N
    - **🟡 Medium** (ask for; accept silence if last open item) — N
    - 🟢 Lows are awareness-only; never as cards. Surface in the closing block.
2. **Cards** for every Critical, High, and Medium. One card per missing provision. Cards in **doc-section order within each severity group** (insertion points walked top-to-bottom). Severity is the grouping; doc-section order is the within-group ordering. Don't re-sort by perceived severity inside a group — that double-applies severity.
3. **Closing block** — one paragraph: Lows summary + baseline note + routing line.

Skip any group with zero items. If only Lows exist, skip cards entirely and emit only the closing block.

## Step 1: Establish the lens

**Non-contract gate first.** If the doc is not a contract, `ask_user_question` with "This doesn't look like a contract — proceed anyway?" + options `Proceed anyway` / `Cancel`. On Cancel, acknowledge in one line and stop.

Then mirror `/flag-issues` intake (skip any the user already answered):

- **Side** — extract party names from the preamble/signature blocks. If the user didn't say which side, `ask_user_question` with the extracted names + "Neutral / no side" as options.
- **Deal type** — detect from title and subject matter (NDA / SaaS subscription / vendor MSA / services / employment / lease / IP license / other). On ambiguity, `ask_user_question` with the 2–3 most likely types as options.
- **Direction** — `ask_user_question` with options `Reviewing inbound counterparty paper` / `Gap-checking my own draft before sending`. Default detection: counterparty-styled documents (their template, their signature block first) suggest inbound.
- **Scope** — full document by default. silent-on is a whole-doc skill; if the user has an active selection, confirm whether to scope to it (rare).
- **Tracked changes** — if present, audit the **as-if-accepted** view. If a tracked change *deletes* a clause that would otherwise satisfy a check, treat the clause as absent and cite the deletion in the card reasoning.
- **Track-changes mode** — drafted insertions are most useful as redlines the counterparty can see. Check `<doc_state>.changeTrackingMode`. If track-changes is currently OFF and `<doc_state>` indicates track-changes is supported on this Office version, `ask_user_question` with options `Turn on tracked changes first` / `Stage cards without tracked changes`. On `Turn on tracked changes first`, toggle via `execute_office_js` (`context.document.changeTrackingMode = "TrackAll"`) before staging cards; on the other option, proceed without toggling. If track-changes is already on, skip the question.

## Step 2: Pick the canonical-clause list

Source-of-truth question for silent-on: *what should a contract of this class contain?* The same source supplies both (a) the expected-clause list and (b) the drafted insertion language for each missing clause. Resolve in order, take the first hit:

1. **Team template for this deal type** — if a template document for the matched deal type is available (commercial-counsel plugin templates, in-chat upload, or a precedent the user has flagged as canonical), use its section list as the expected set AND its clause language as the insertion source.
2. **Team playbook for this deal type** — playbook positions imply a clause list. Treat any clause with a playbook position as expected; pull insertion language from the playbook's preferred form. Resolution mirrors `/flag-issues`: in-chat playbook → commercial-counsel CLAUDE.md → standalone `playbook` skill, per-section.
3. **commercial-counsel review skill's clause list** — when commercial-counsel is installed, the deal-type review skill (e.g., `saas-msa-review`) enumerates the clauses it grades; treat that list as expected. Pull insertion language from the same skill's position guidance. Use `read_skill` to load it; on the bare-name vs. slash-namespaced ambiguity, mirror `/flag-issues`' lookup pattern.
4. **In-chat overrides** — if the user said "also check for [X, Y, Z]," append those topics to the expected set for this invocation.
5. **Generic market norms** — fallback: the canonical clause list for the deal type and side per general market practice; insertion language drafted from the same.

Track which source supplied which clauses. The closing block reports it.

## Step 2.5: Generic-fallback reference — canonical lists + severity by deal type

**Use this section only when the source stack falls through to generic market norms (Step 2, source #5).** When a template, playbook, or commercial-counsel review skill is loaded, those sources govern both the clause list AND severity calibration; this section doesn't apply.

The lists below anchor the no-playbook path. Without them, the model improvises which clauses to check for AND what severity to assign, producing drift across runs. These are starter calibrations for the most common commercial deal types — not a substitute for a team playbook.

**SaaS / Subscription MSA — Customer side:**
- **Critical:** Indemnification (at minimum provider-side IP infringement; ideally also data breach); Limitation of Liability (with carve-outs for Confidentiality, Data Security, IP, willful misconduct); Data Security obligations; Security Event Notification (with timeline); IP ownership of Client Data; Confidentiality (mutual); Termination for Cause
- **High:** Service Levels / Uptime SLA with credits; Insurance (cyber, E&O, GL); Termination Assistance / Transition Services; Audit Right; Sub-processor / Subcontractor controls; Return of Client Data on termination; Return/destruction of Confidential Information
- **Medium:** Force Majeure; Compliance with Laws; Order of Precedence (when Orders/SOWs are contemplated); Survival; Dispute Resolution / Jurisdiction; Notices; Assignment
- **Low:** Severability; Counterparts; Waiver; Entire Agreement; Anti-corruption / FCPA (US corp-to-US corp); Export Controls; Independent Contractor

**SaaS / Subscription MSA — Provider side** (inverted calibration):
- **Critical:** Limitation of Liability (cap, carve-outs limited); Use Restrictions; Fee/Payment terms; Termination for Customer breach; IP retention of Platform; Acceptable Use
- **High:** Indemnification (scoped narrowly, with carve-outs); Data Security (calibrated to reasonable standards); Confidentiality (mutual); Suspension Rights; Audit-of-customer rights (use compliance)
- **Medium:** SLA (with credits cap as sole remedy); Force Majeure; Compliance with Laws (mutual); Survival; Assignment
- **Low:** Severability; Counterparts; Waiver; Entire Agreement; Notices

**Vendor / Services MSA — Customer side:**
- **Critical:** Indemnification (broad provider-side); Limitation of Liability (favorable cap with carve-outs); Confidentiality (mutual); Termination for Cause; Deliverables IP Ownership (work-for-hire or assignment)
- **High:** Insurance (E&O, GL, cyber if data); Warranty (services performed in workmanlike manner); Acceptance Testing / Acceptance Criteria (if applicable); Audit Right; Termination Assistance; Subcontractor controls; Background checks (for on-site personnel)
- **Medium:** Force Majeure; Compliance with Laws; Change Order Process; Notices; Assignment; Survival; Dispute Resolution
- **Low:** Severability; Counterparts; Waiver; Entire Agreement; Anti-corruption

**Vendor / Services MSA — Provider side** (inverted):
- **Critical:** Limitation of Liability; Use Restrictions on deliverables; Fee/Payment; Termination for Customer breach; IP retention of pre-existing tools/methodologies
- **High:** Confidentiality (mutual); Warranty (scoped); Indemnification (scoped, IP only); Subcontractor permission framework
- **Medium:** SLA; Compliance; Force Majeure; Survival; Assignment
- **Low:** Boilerplate (severability, counterparts, waiver, entire agreement, notices)

**NDA — Receiving / mutual side:**
- **Critical:** Definition of Confidential Information; Permitted Use; Standard Exceptions (publicly known, independently developed, rightfully received, required by law); Term (typically 2–5 years)
- **High:** Return/Destruction obligations; Compelled Disclosure procedure; Residuals (if applicable — note: residuals are deal-breaker for some teams, so flag accordingly); Survival of confidentiality post-term
- **Medium:** Notice requirements; Equitable Remedies; Choice of Law
- **Low:** Severability; Counterparts; Entire Agreement; Waiver; Assignment; Successors and Assigns

**Professional Services Agreement — Customer side:**
- **Critical:** Statement of Work / Scope framework; Acceptance Criteria; Deliverables IP Ownership; Indemnification; Limitation of Liability
- **High:** Warranty; Insurance; Subcontractor controls; Change Orders; Personnel Substitution Limits; Termination Assistance; Confidentiality
- **Medium:** Background Checks; Force Majeure; Compliance with Laws; Audit Right; Notices; Survival; Dispute Resolution
- **Low:** Severability; Counterparts; Waiver; Entire Agreement

**Other deal types** (IP license, lease, employment, M&A): generic-fallback lists not enumerated here in v1. Use commercial-counsel review skill or playbook if available; otherwise note in the closing block that silent-on coverage is limited for this deal type and recommend manual gap review.

**Calibration rules across all deal types:**
- A provision is **Critical** if its absence creates a sign-stopper risk (unbounded liability, no IP protection on Customer's data/work product, no breach notification, no indemnification on infringement) — things that would make a lawyer refuse to sign as-is.
- A provision is **High** if its absence is a strong-push first-round ask — material business value at stake but not sign-stopping.
- A provision is **Medium** if its absence is a reasonable ask but workable around or accepted as last-open-item.
- A provision is **Low** if its absence is awareness-only — boilerplate, edge-case, or jurisdiction-specific.
- **Cross-cutting bump-up:** a provision that's nominally Medium becomes **Critical** if the deal type's deal-breaker depends on it (e.g., a "no source-of-truth obligation" clause becomes Critical for a data analytics deal where data accuracy is the whole point). Use judgment; note the elevation in the card's reasoning.

## Step 3: Walk the doc, surface hard-absent provisions

For each clause in the expected set, check whether the document addresses the topic at all (regardless of how completely or how favorably). Use the same fuzzy-match heuristic `/insert-clause` uses — heading-title fuzzy match plus body keyword density. A clause is **hard absent** if no language in the document covers the topic, not even a weak form.

For each hard-absent finding, capture **internally** (this is your working analysis; not in chat):

- **Topic** — the clause type (e.g., "Audit right", "Source-of-truth obligation")
- **Severity** — per the same Critical/High/Medium/Low calibration `/flag-issues` uses for the deal type and side. Source-stack hit determines calibration: a playbook deal-breaker absent = Critical regardless of where market norms would place it; a market-standard provision absent = High or Medium per playbook tier. **On the generic-market path (no template/playbook/commercial-counsel source), use the per-deal-type calibration table in Step 2.5 as the anchor — do not improvise severity per run.**
- **Insertion point** — the section heading the new clause should follow (or precede, if the natural home is structurally first). Pick the nearest sensible anchor using the structural-home table from `/insert-clause` Step 4. **Respect the existing structural framework: a missing provision belongs in the section that defines or operates on the term it governs.** E.g., return of Confidential Information goes under §6 Confidentiality (operates on the §1.4 "Confidential Information" definition); return of Client Data goes under §8 Data Security (operates on the §1.3 "Client Data" definition). Don't merge structurally distinct obligations into the same card or the same section even when they share similar mechanics ("return data") — they're legally distinct because they operate on different defined terms.
- **Drafted language** — pulled from the source that supplied the expected-clause list (Step 2 hit). Adapt lightly: party names and defined terms only — the language is already in the team's voice when sourced from template/playbook, so the heavier voice/style harmonization in `/insert-clause` Step 5C isn't needed. When the source is generic market, voice harmonization applies (sample host doc's "shall" vs. "will" preference, active vs. passive).

If `<doc_state>` is truncated, walk the doc heading-by-heading via `read_doc_section`. Do not narrate.

**Direction-branched filtering.** On inbound (counterparty paper), surface all hard-absent at Critical/High/Medium. On outbound (self-draft gap check), surface only Critical/High — the things you'd be embarrassed to send without. Note the branch in the closing block.

## Step 4: Emit cards

For each Critical, High, and Medium, produce one card. Call `propose_doc_edits` once per severity group, in order Critical → High → Medium. Bold header line in chat immediately before each call. Nothing between header and tool call. Nothing between groups.

**Strict one-card-per-provision rule.** Each missing provision gets its own card. Never bundle multiple distinct provisions into one card — even when they're structurally adjacent or topically related (e.g., data processing, sub-processors, data return, and compliance-with-data-laws are FOUR separate cards under §8, not one composite DPA card with sub-clauses). Test: if you're drafting language with multiple sub-clauses (8.2, 8.3, 8.4...) covering distinct topics, you've collapsed multiple cards. Split them.

**Card mechanics — insert via anchor.** silent-on inserts; it doesn't replace existing language. Anchor pattern (mirrors `/insert-clause` insert-mode):

- `id` — short slug, e.g. `audit-right`, `source-of-truth`
- `section` — "After §[X.Y] [Heading]" or "Before §[X.Y] [Heading]" — the insertion anchor expressed in plain text
- `change_summary` — the addition in ≤8 words, e.g. `Add audit right (annual, at-cost)`
- `old_text` — the unique heading text of the anchor section (≤255 chars). For "after §X" insertions, anchor on the **next** section's heading text so `new_text` can prepend the new clause to it. For "before §X" insertions, anchor on §X's heading text and append it after the new clause.
- `new_text` — for "after §X" anchors: `[new clause text]\n\n[original heading]`. For "before §X" anchors: `[new clause text]\n\n[original heading]` (clause is the first half regardless; the anchor heading stays). The card renders in the task pane as an insertion at that location.
- `alternatives[]` — when the playbook offers tiered fallbacks for the clause (preferred → walk-stake), surface them (up to 3, each `{label, text}`) so the user can click the tier that fits the negotiation. **Each alternative's `text` must carry the same `\n\n[original heading]` trailer as `new_text`** — when the user picks an alternative, its `text` wholesale replaces `old_text` (the anchor heading), so an alternative without the trailer would silently delete the heading.
- `reasoning` — short rationale: what's missing, why it matters for the deal type and side, source of the proposed language. Written as if opposing counsel will read it (becomes the Word comment body).

**Renumber and cross-ref bump.** Inserting a new sub-section can shift sibling numbering; surface renumber and cross-ref bumps as separate `edits[]` entries in the same `propose_doc_edits` call as their insertion, per the `/insert-clause` insert-mode pattern. (Each entry renders as its own card with per-edit Apply/Dismiss — state the cross-entry dependency in each renumber/cross-ref card's `reasoning` so partial application is a deliberate choice.) Don't stage them as a separate `propose_doc_edits` call.

**Cross-card dependencies — use subject-matter references in drafted language.** When a card's drafted language references another section that may also be in the missing-clause stack (a Survival card listing what survives termination; an Indemnification card cross-referring to a Limitation of Liability section), use **subject-matter references** ("the indemnification obligations, if any", "the Confidentiality provisions", "any data-protection obligations under this Agreement") rather than §-number references ("Section 10", "Section 8.4") that may not resolve if the referenced card is rejected. State the cross-card dependency in `reasoning` so the user sees the coupling — e.g., "References the indemnification obligations added by the Section 10 card; if that card is rejected, the survival reference still parses (subject-matter) but is harmless."

**Group rendering:**

```
**🔴 Critical** (don't sign without adding) — 1
[propose_doc_edits with the 1 Critical]
**🟠 High** (push to add first round; escalate if they refuse) — 2
[propose_doc_edits with the 2 Highs]
**🟡 Medium** (ask for; accept silence if last open item) — 4
[propose_doc_edits with the 4 Mediums]
```

Skip groups with zero items.

**On `old_text` mismatch:** silently re-read the section, correct the excerpt, retry `propose_doc_edits` for just the failed cards. No narration. No "addendum" group.

## Step 5: Closing block

One paragraph after the last card group. Three short sentences:

**Sentence 1 — Lows summary** (skip if no Lows):
> N Low (awareness only): [topic] — would be standard but not blocking; [topic] — same; ...

**Sentence 2 — Baseline note** — describes the canonical-clause source(s):

- *Template + playbook*: `Baseline: your team's [deal-type] template + playbook (N clauses checked).`
- *Playbook only*: `Baseline: your team's playbook for [deal-type] (N clauses with positions). Add a template for structural completeness checks.`
- *commercial-counsel review skill*: `Baseline: commercial-counsel [deal-type]-review clause list (N clauses).`
- *Generic*: `Baseline: general market norms for [deal-type], [side]. Install commercial-counsel or add a template/playbook for team-specific gap checks. Drafted insertion language is general-market starter — review carefully before sending; no playbook positions applied.`
- *In-chat override appended*: `(Also checked for: [X, Y, Z] per your request.)`

If outbound (self-draft gap check), append: `Surfaced Critical/High only — outbound mode.`

**Sentence 3 — Routing line:**
> Work cards top-down. For substantive grading on what's already in the doc, run `/flag-issues`. Then `/clean-for-send` for the next negotiation turn.

If any Critical traces to a playbook deal-breaker, name the connection and let it replace the standard routing line:

- *"§[X] is silent on [topic] — that's the deal-breaker per your playbook. If they refuse to add it, walk."*

**§-reference chips in chat output.** When the closing block names sections (the Lows summary, deal-breaker callouts), emit each §-citation as a chip primitive: `[§4.2](<citation:heading:4.2>)`. The text before `]` is the display string; the part after `citation:heading:` is the clause NUMBER. The chip becomes a clickable pill that scrolls Word to the clause. The model emits this explicitly — there is no auto-linkify. For a clause with no number, or one that isn't all digits (IV.2, A.1), target its heading title. Chip primitives are for chat only; the `section` field of `propose_doc_edits` cards uses plain text.

## Output discipline

- **Cards are the deliverable.** No analysis prose in chat. Ever.
- **One bold header per group, immediately followed by the tool call.** Nothing between them.
- **Silent retries.** `old_text` mismatch is recovered silently; no narration of the retry.
- **No internal-state echoes.** No "Walking the doc...", "Checking against playbook...", "Reading section X". Chat shows: group headers + cards + closing block.
- **One closing block.** No addenda.

## What this skill doesn't do

- **No truncation or weaker-substitute findings.** That's `/flag-issues`' lane. silent-on is **hard absent only** — clauses entirely missing from the document. A clause that's present but inadequate doesn't surface here. v1 boundary; revisit if the truncation gap shows up persistently in feedback.
- **No composite multi-provision cards.** Each missing provision gets its own card, even when structurally related. Combining provisions into one card (e.g., bundling "data processing," "sub-processors," "data return," and "compliance with data laws" into a single DPA card with sub-clauses 8.2 through 8.5) forces the user into all-or-nothing approval and conflates negotiation moves that should be separate. Lawyers may want sub-processor consent without committing to a 30-day data-return SLA — composite cards take that choice away. See Step 4's "Strict one-card-per-provision rule."
- **No direct edits.** Insertions are always staged via `propose_doc_edits` for user review.
- **No business-term synthesis.** Pricing, scope, deliverables, term length — these are commercial calls; silent-on flags missing *legal* provisions, not missing commercial terms.
- **No legal reasoning of its own.** The expected-clause list and the drafted insertion language come from the source stack (template → playbook → commercial-counsel → in-chat → generic). When sources are absent, generic market norms apply with explicit transparency in the closing block — not a substitute for a real review.
- **No quality guarantee on drafted insertion language when no playbook is loaded.** On the generic-market path, drafted clauses are starter language pulled from general market norms — not vetted positions. Wrong-sided language, off-market terms, or defined-term mismatches with the host doc are possible. The user reviews each card before applying it; substantive grading via `/flag-issues` afterwards is recommended.
- **No automatic `/check-doc` run.** The closing line routes to `/flag-issues`, not `/check-doc`. After the user works the cards, they should run `/check-doc` separately to verify cross-references and numbering integrity post-insert.

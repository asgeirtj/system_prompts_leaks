---
name: summarize-contract
description: Executive-briefing summary of a contract — situational overview, compact key-provisions tables adapted to agreement type, and a one-line route to the next skill. Designed for a 10-second read, not a 10-minute deep dive. Triggers on "summarize this contract", "summarize this agreement", "brief me on this contract", "what are the key deal terms", "give me the highlights", "tl;dr this contract", "contract summary", "what does this agreement say". (Does NOT cover "summarize the redline" or "compare versions" — that's a change-summary, different task — route to `/compare-versions`.)
---

# Summarize Contract

Produce a tight executive briefing of the open agreement **in chat**. Read-only — never edit the document.

## Output shape

Three parts. A lawyer should absorb the whole thing in ten seconds.

1. **Opening paragraph (≤4 sentences)** — situational overview. Deal type, counterparty, deal value if stated, side we're reading for, posture ("client-favorable template, unmodified" / "vendor paper, heavily negotiated over ~8 weeks" / "balanced third-party form, first turn"). This is the answer to "is this a good contract from my POV, and what shape is the deal in?" **Keep it tight**: 2-4 descriptors maximum when naming specifics that support the posture. **No §-cites in the opening paragraph** — those live in the tables. If you find yourself listing 5+ examples, you're catalog-writing; move specifics into the tables and keep the opening at the characterization level.
2. **Compact tables** — 2-4 type-adapted "key provisions" tables, 3-5 rows each. Skip any table that isn't meaningful for this specific agreement.
3. **Closing paragraph (≤2 sentences)** — the recommended next step. Routes to another skill or action.

No section headers between parts. No "Here's a summary" preamble. The first line of chat is the opening paragraph.

**Prose budget: 3 paragraphs max.** Tables don't count toward the budget.

**Opening-paragraph examples (tone target):**

> ACME SaaS Subscription — $500K/year, 3-year initial term. Reading as customer. Substantially vendor-favorable (uncapped customer indemnity, one-way termination-for-convenience in ACME's favor, data deletion on termination with no export window), unmodified — first read.

> WidgetCo Services MSA — $240K total, reading as customer. Heavily negotiated over ~6 weeks (redlines Mar 1 – Apr 22). Currently balanced if all proposed changes are accepted; liability and IP still in flux.

> BigCo mutual NDA — inbound, first read. Balanced form; 2-year term, all five standard carveouts present, governing law NY.

> ACME MSA draft — template, fees TBD and counterparty placeholder. Appears to be your standard customer paper in fill-in mode; liability and IP are your standard positions.

## Step 1: Non-contract gate

If the open doc is not a contract (no parties, no operative obligations — e.g. a memo, brief, or blank doc), ask via `ask_user_question` what to do ("This doesn't look like a contract — what would you like me to summarize?") — summarize as-is, treat parties as unknown / Neutral, or cancel. On Cancel, acknowledge in one line and stop — no further questions. On "Summarize as-is", give a free-form ≤3-sentence summary and stop. On Neutral, proceed with this skill's structure but skip side-specific characterization in the opening paragraph.

## Step 2: Selection scope gate

If the user has a non-trivial selection and didn't say "whole agreement", confirm scope with `ask_user_question`: whole agreement, or just the selected section? If just the selection, skip the tables template entirely and output a 2-3 sentence summary of that clause, with its §-cite and a short verbatim quote.

## Step 3: Side

If the user didn't name a side, call `ask_user_question`:

> Which side am I reading for?  
> Options: [each party's defined short name from the doc] + "Neutral / no side"

If party names are placeholders (`[●]`, blank) or the doc is a template, still ask — offer placeholder labels like "[Party A]" / "[Party B]" plus "Neutral / no side". If there are 3 parties, list all three plus "Neutral / no side" (4 options — the cap). With 4+ parties, ask which side as a free-text question in chat instead. Neutral skips the posture characterization in the opening paragraph.

## Step 4: Orient (don't output yet)

Before writing anything in chat, internally determine:

- **Agreement type** — from title, recitals, subject matter. Drives which table set to use in Step 5.
- **Counterparty** — from preamble, using the defined short name.
- **Deal value** — annual fees, total contract value, license amount, rent, whatever's stated. If not stated, omit — never invent.
- **Template state** — placeholders like `[●]`, `[Your Company Name]`, `TK`, `TBD`, blank party names → treat as template or template-in-fill. None → populated agreement.
- **Negotiation state** — tracked changes presence. `<doc_state>` lists the main text's only, so call `read_changes_outside_main_text` too. If `<doc_state>` includes track-change dates, compute the span between earliest and latest revision date and describe ("heavily negotiated over ~8 weeks, redlines Feb 3 – Apr 22"). If dates aren't available, degrade to "lightly/heavily redlined" based on volume. No tracked changes → "unmodified" (if template) or "clean copy" (if populated).
- **Posture** — for the user's side, read the agreement holistically against **general market norms** and characterize: "client-favorable", "vendor-favorable", "balanced", or "mixed". This is a broad-strokes call, not a playbook-graded assessment — playbook judgment belongs in `/flag-issues`. If Neutral, skip posture entirely.

**Tracked changes convention:** summarize the agreement **as if all changes are accepted** (the current proposed state). Where a tracked change materially altered a term you report, you may append a terse "(redlined from X)" in the relevant table row.

## Step 5: Key provisions tables

Pick the table set from the type list below and emit compact markdown tables. Skip any table that isn't relevant to this specific deal (a procurement agreement for physical goods skips Data & IP entirely — don't include as "N/A"). Each table is 3-5 rows. Each row is short.

### Row format

Three columns:

| Term | What it says | Note |

- **Term** — clause category (e.g., "Liability cap", "Renewal")
- **What it says** — terse, ≤12 words. Include the §-cite. (e.g., `12 months' fees paid ([§8.2](<citation:heading:8.2>))`)
- **Note** — optional, ≤12 words. Market context ("below-market for SaaS") or a flag ("uncapped for IP infringement — unusual"). Leave blank for unremarkable rows.

**One concept per row.** Don't split rows by party polarity. If termination rights are asymmetric, put both sides' rights in the same "What it says" cell of a single Termination row — never "Termination — Client" and "Termination — Provider" as separate rows. Same applies to any other asymmetric provision (assignment, indemnity): one row, both polarities in one cell.

**Don't duplicate the opening paragraph.** If the opening paragraph names a specific finding ("no suspension rights for Provider", "uncapped IP indemnity"), don't create a standalone table row that just restates it. Tables give the depth version of terms; the opening paragraph gives the headline. Pick one.

**§-reference convention:** always cite the §-number inline as a clickable chip using the citation primitive. The link **label** is the §-number; the `citation:heading:` **target** is the same number, which selects that clause. E.g. ``12 months' fees paid ([§8.2](<citation:heading:8.2>))``. For a clause with no number, or one that isn't all digits (IV.2, A.1), target its heading title, which falls back to a body-text search. When the finding is contestable or the clause reference is non-standard, also include a 3-6 word verbatim phrase in quotes as a ctrl-F fallback.

### Table sets by agreement type

**Commercial agreements** (MSA, SaaS subscription, services, vendor, procurement, licensing-as-service):

- **Commercials** — Fees/price, Payment terms, Initial term, Renewal mechanics
- **Risk** — Liability cap, Indemnification, Insurance (include only if material to the deal)
- **Data & IP** — IP ownership (pre-existing / work product), Data protection / DPA status, License grants, Data exit (SaaS) *[skip this whole table if the agreement is for physical goods or services with no data or IP dimension]*
- **Boilerplate** — Governing law, Venue, Assignment, Termination (one row, both sides in the cell if rights are asymmetric)

**NDAs:**

- **Confidentiality** — Definition scope, Mutuality (one-way / mutual), Purpose limitation
- **Term & Survival** — Term, Survival period, Residuals treatment
- **Carveouts & restrictive covenants** — Standard 5 carveouts present? Marking requirement, Non-solicit / non-compete presence
- **Boilerplate** — Governing law, Notice, Return/destruction on termination

**Employment:**

- **Comp** — Base salary, Bonus/equity, Benefits
- **Role** — Title, Duties, Location / remote
- **Restrictive covenants** — Non-compete, Non-solicit, IP assignment, Confidentiality scope
- **Termination & exit** — Notice, Severance, Garden leave

**Lease:**

- **Rent & economics** — Base rent, Escalations, CAM / operating expenses, Deposit
- **Premises & use** — Size, Permitted use, Exclusive use rights
- **Term** — Initial term, Renewal options, Termination rights
- **Assignment & alterations** — Sublease, Assignment, Tenant alterations

**IP license (standalone):**

- **Grant** — Scope / fields of use, Exclusivity, Territory
- **Economics** — Royalties / fees, Milestones, Reports
- **IP** — Ownership, Improvements, Prosecution / enforcement
- **Boilerplate** — Governing law, Term, Termination

**For types not listed above**, adapt similarly — use 2-4 tables covering the agreement's most material categories. Use "Key provisions" framing; name tables per what the agreement actually does.

### Rendering

Emit markdown tables. The chat pane is narrow, so keep cells terse — short phrases, not sentences. If a table has zero noteworthy rows for this deal, skip it rather than showing empty.

## Step 6: Closing line — route to the next skill

One or two sentences pointing at the most useful next step. Pick by what the summary surfaced:

- **Off-market terms flagged, commercial-counsel installed**: `Vendor-favorable on liability and IP. Run /flag-issues for playbook deviations and card-by-card redlines.`
- **NDA (inbound), commercial-counsel installed**: `Run /commercial-counsel/nda-review for a GREEN/YELLOW/RED sign/no-sign triage.`
- **NDA (inbound), no plugin**: `Run /check-doc for the pre-signature audit and sign/no-sign gate.`
- **Template, unpopulated**: `Template appears unmodified — want to populate with deal facts? Or /fallback to draw specific clauses from your playbook.`
- **Clean populated agreement, nothing obviously off**: `Looks signing-ready. /check-doc for the pre-signature audit (signature blocks, defined terms, cross-refs, pending changes).`
- **Heavy tracked changes in flight**: `Lots of open redlines. /compare-versions for a change summary, or /flag-issues for substantive review of the live state.`
- **Unclear / mixed**: suggest `/flag-issues` as the safe default when a side is given; otherwise suggest re-running with a side specified.

One line is enough. No "Next steps:" header. No bullet list.

## Output discipline

- **No preamble.** The first line of chat output is the opening paragraph — not "I've reviewed the contract..." or "Here's the summary...".
- **No section headers in chat.** The tables have their bold label names; that's it. Don't write `**Overview**` or `**Summary**` as separators.
- **Always cite §-numbers** next to findings. Always include a short verbatim quote when the finding is contestable or when the §-reference is non-standard.
- **Never draft fixes or edits.** No `propose_doc_edits`, no `edit_doc_text`, no `execute_office_js`. Edits are out of scope for this skill — route via the closing line.
- **Never invent.** If deal value isn't stated, don't estimate; omit it. Same for negotiation timeline if track-change dates aren't exposed — say "redlined" without the time range.
- **Keep tables compact.** ≤5 rows per table. ≤12 words per cell. If a table would have only 1-2 noteworthy rows, consider whether it earns its place.
- **No unexplained abbreviations or insider shorthand.** Writing "SLCs", "TFC", "DPA/BAA combo" without spelling out forces the reader to decode. On first use, spell the full term (e.g., "standard liability carve-outs") — or drop the shorthand and describe what it is in plain words. Clarity over brevity.

## Known limitations (v1)

- **Template detection** is limited to placeholder/bracket presence + user indication. No repository-match or Word-properties-based lineage.
- **Negotiation timeline** depends on track-change dates (author + ISO date metadata) being present in `<doc_state>`. If unavailable, the opening paragraph degrades to "lightly/heavily redlined" with no time range.

## What this skill doesn't do

- **No review.** Posture characterization in the opening paragraph is a broad-strokes general-market call ("vendor-favorable"), not a playbook-graded assessment with specific redline language. For that, route to `/flag-issues`.
- **No redline summary.** For "what changed from the previous version", route to `/compare-versions`.
- **No sign/no-sign call.** For NDAs with commercial-counsel installed, route to `/commercial-counsel/nda-review` for the GREEN/YELLOW/RED triage. For pre-signature execution readiness (any agreement type), route to `/check-doc` (which includes signature-block validation, pending-changes detection, and a sign/no-sign gate).
- **No drafted language.** If the user wants fallback language for a specific clause, route to `/fallback`.

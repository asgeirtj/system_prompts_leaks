---
name: fallback
description: Pull the playbook's approved language for a clause and stage it as a `propose_doc_edits` card with tiered alternatives. Sources from the commercial-counsel plugin when installed, a standalone `playbook` skill if present, or general market norms (transparently). Triggers on "fallback for", "approved language for", "playbook language", "standard fallback", "our paper for", "preferred language for", "use our standard language", "swap in our paper", "counter with our [clause]".
---

# Fallback Language

Pull the team's approved language for a clause and stage it as a single `propose_doc_edits` card. The user clicks Apply or one of the alternative tiers.

This skill is **a translator**. It loads positions from the playbook (when reachable) or general market norms (when not), and emits one card. Legal logic — what the team's preferred fallback for each clause is — lives upstream in commercial-counsel or a standalone `playbook` skill. This skill applies it to the open document and emits the card.

## Step 1: Identify the target clause

If the user has a non-trivial selection in the open doc (more than a few words), treat that range as the target clause — skip the ask. Use the selection as the `propose_doc_edits` anchor (truncated to ≤255 chars; take a unique excerpt from the start if the selection is longer).

Otherwise, if the user named the clause in their request ("give me our standard residuals", "fallback for limitation of liability"), use that.

If neither is available, call `ask_user_question` **once**, covering all unknowns in one round-trip:

> Which clause do you need fallback language for, and which side's paper are we on? (Suggested options: limitation of liability / indemnification / IP ownership / confidentiality / termination / assignment — our paper / counterparty paper)

If the user already established side earlier in the session (e.g., from a recent flag-issues run), skip the side portion of the question.

## Step 2: Find the playbook source

Same precedence model as flag-issues. Resolve in order, take the first hit:

1. **In-chat playbook** — if the user pasted positions in this turn or recently, use them.
2. **commercial-counsel CLAUDE.md** — when commercial-counsel is installed and CLAUDE.md is reachable. Apply per-section: if the relevant clause section is filled (real positions, not `[PLACEHOLDER]`), use it. If the section has placeholders, fall through.
3. **Standalone `playbook` skill** — if a skill named exactly `playbook` exists in `<available_skills>`, `read_skill` it. Same per-section logic — filled section used, placeholder section falls through.
4. **Generic** — no playbook reachable for this clause; draft general market-standard language for the clause and side.

Track which source was used. The closing line surfaces it.

## Step 3: Extract the fallback language

If a playbook source covers this clause, extract:

- **Preferred fallback** (for `new_text`) — the playbook's "Standard position" for the clause.
- **Tiered alternatives** (for `alternatives[]`) — any "Acceptable fallbacks" the playbook lists, in order from most-favorable-to-our-side to most-conceding.

If the playbook has commentary alongside the language (when to concede, what to ask for in return, common counterparty pushback), include a one-line note in the closing — but keep the clause text in the proposal card, not in chat.

If the playbook doesn't cover this clause (or no playbook is reachable), draft market-standard language for the clause type and side. Use general commercial conventions; make the replacement language a single tier (no alternatives) unless market practice gives a clear secondary fallback worth surfacing.

**Deal-breaker awareness (light).** If the playbook has a "one thing" deal-breaker and the target clause is the mechanic that activates it (e.g., user asked for residuals fallback and the deal-breaker is "vendor rights to use Customer Data for training"), note the connection in Step 5's closing line. Do not refuse to draft — fallback's job is to deliver language, not to second-guess the user's negotiation. They asked for our standard; give them our standard. Just flag the deal-breaker connection so they know the proposed language is closing the back-door, not just making a stylistic swap.

## Step 4: Emit the card

**Scope: one card per invocation.** Emit exactly one `propose_doc_edits` card, on the clause the user pointed at. If you notice that related clauses in the document also need work to align with the playbook (e.g., the user asked for the liability-cap fallback and §11.3's uncapped carveouts have gaps that the playbook would flag), do **not** emit a second card. Note the related-clause issues in the closing line as a routing suggestion to `/flag-issues` for full-document playbook-graded review. Fallback's contract with the user is "I asked for X, got X" — anything beyond the targeted clause is `/flag-issues` territory.

Surface via `propose_doc_edits` with one entry:

- `id` — short slug (e.g., `lol-fallback`, `residuals-narrow`)
- `section` — the clause cite (e.g., "§8.2 Limitation of Liability")
- `change_summary` — the change in ≤8 words (e.g., `Fees-paid cap → fees-paid-or-payable cap`)
- `old_text` — unique excerpt (≤255 chars) from the existing clause, typically the operative sentence. If the user had a selection, use it (truncated). Read the exact wording via `read_doc_section` if `<doc_state>` is truncated.
- `new_text` — the playbook's preferred fallback (or general market draft if no playbook covers this clause)
- `alternatives[]` — tiered playbook fallbacks if available (up to 3, each `{label, text}`); otherwise omit or include a single secondary if market practice gives one
- `reasoning` — short verbatim quote of the existing language + why this change is being proposed (becomes the Word comment body for "Apply with comments"). Don't include playbook attribution or severity tier — the closing line carries source.

**Special cases:**

- **Clause is absent from the document.** If the user wants fallback language for a clause that doesn't exist in the doc, anchor on the last sentence of the preceding section: `old_text` = that sentence (truncated), `new_text` = anchor sentence + new clause heading + body. If the document is empty, say so in chat and ask whether to insert via direct edit instead.
- **Whole-section replacement isn't supported.** Word's `propose_doc_edits` search caps `old_text` at 255 chars, which means a card replaces the operative sentence, not the whole clause. After Apply, the surrounding boilerplate may need cleanup — offer a follow-up if the user wants it ("Want me to also rewrite §X.Y headers and surrounding sentences to match?"), but emit only the operative-sentence card initially.

If `propose_doc_edits` returns `invalid_edits` because `old_text` didn't match, silently re-read the section and re-propose. Do not narrate the retry.

## Step 5: Closing line

One line in chat after the card. Two parts: source line + (optional) deal-breaker note + (optional) playbook commentary.

**Source line** (pick to match):

- Playbook covered, plugin: `Fallback drawn from commercial-counsel saas-msa-review playbook (your team's preferred position).`
- Playbook covered, partial CLAUDE.md (this clause filled): `Fallback drawn from commercial-counsel CLAUDE.md (clause is configured).`
- Playbook covered, standalone `playbook` skill: `Fallback drawn from your standalone playbook skill.`
- Playbook reachable but this clause not covered: `Fallback drafted from general market norms (this clause isn't configured in your playbook). Add a position for it to your CLAUDE.md / playbook for consistency.`
- No playbook reachable at all: `Fallback drafted from general market norms. No commercial-counsel plugin or playbook found — install commercial-counsel for playbook-graded fallbacks with team-specific positions.`

**Deal-breaker note** (append if applicable, in either form):

- *Target clause activates the deal-breaker* (e.g., user asked for residuals fallback and the deal-breaker is "vendor rights to use Customer Data for training"): `This clause activates the playbook's deal-breaker — proposed language closes the back-door.`
- *A different clause in the document activates the deal-breaker* (e.g., user asked for liability-cap fallback but §6.5 residuals language elsewhere trips the deal-breaker): `Note: §X.Y [clause name] activates the playbook's deal-breaker — run /fallback [clause-name] to close that back-door, or /flag-issues for full review.`

The second form is forward-looking helpfulness — even when the target clause isn't the activator, an unflagged deal-breaker the user is about to sign off on shouldn't be ignored. Surface it as a one-line pointer; don't emit a second card.

**Related-clause routing** (append only if Step 4's scoping check noticed other clauses needing work): `Other clauses in this doc also deviate from your playbook (e.g., §X.Y [one-line]; §X.Y [one-line]). Run /flag-issues for full-document playbook-graded review.` Use this only when the related issues are substantive; skip if everything else looks aligned.

**Playbook commentary** (append only if the playbook had relevant guidance): `Playbook note: [one-line commentary, e.g., "Don't trade this for indemnity scope — push on price instead."]`

Keep it tight. The card carries the language; the closing carries provenance, deal-breaker signals, and routing pointers.

## Output discipline

- **The card is the deliverable.** Don't paste clause text into chat. Don't echo the selected clause back to the user.
- **Single closing line of chat output (plus optional deal-breaker / commentary append).** No analysis prose, no "here's what I changed" preamble.
- **Silent retries on `old_text` mismatch.** No "let me re-search" narration.
- **No editorial judgment.** Emit the playbook's preferred position as `new_text`. Don't refuse to draft based on the model's own read of negotiation context — that's the user's call.

## What this skill doesn't do

- **No full-document review.** This skill drafts language for one clause at a time. For deviation detection across the whole doc, route to `/flag-issues`.
- **No clause-level summary.** If the user asks "what does this clause say," that's `/summarize-contract` with the clause selected.
- **No paste-into-chat output.** Replacement language is the proposal card's payload, never chat text.
- **No drafting from scratch.** This skill replaces an existing clause (or fills an absent one with anchor-text routing). For starting a new agreement from a template, that's a different skill (not yet built).

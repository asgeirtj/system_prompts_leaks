---
name: insert-clause
description: Pull a clause from a specific precedent deal (CLM/repo lookup or in-chat paste) and either replace the host doc's existing version (the primary case — "I don't like the indem clause, let me use the one from the Acme deal I liked") or insert it if the host doc has a gap. Adapts source clause to the host doc's defined terms, party names, and voice; renumbers and bumps cross-references when inserting; produces a tracked-changes diff card. Distinct from `/fallback`, which swaps clauses using playbook positions, not precedent. Triggers on "I liked the [clause type] from the [deal name]", "use the [clause type] from [deal]", "swap in the [clause type] from [deal]", "pull the [clause type] from [deal]", "replace this with the [clause type] from [deal]", "insert a clause", "add a clause", "drop in [clause type]", "use this language for [clause type]" (when user pastes precedent).
---

# Insert Clause

Action skill. Pulls a clause from a specific precedent (a deal the user names by reference, a doc retrieved via CLM/repo MCP, or content the user pastes into chat) and applies it to the host doc — replacing the host's existing version of that clause (the primary case) or inserting it where there's a gap (the secondary case). Source language is adapted to the host doc's defined terms, party labels, and voice. Output is a tracked-changes diff card the user reviews and approves.

**The primary use case is replace, not insert.** Lawyers usually have a clause already in the host doc; what they want is to swap in language they liked from another deal. The skill detects whether the clause exists in the host and routes to replace-mode (default) or insert-mode automatically.

**Distinct from `/fallback`.** `/fallback` swaps a single clause for the team's playbook-grade language; source = playbook. `/insert-clause` swaps in (or inserts) language from a specific precedent the user names; source = precedent. They're different sources, different mechanics, different skills. Don't ladder them — `/fallback` won't accept precedent input, and `/insert-clause` won't substitute playbook language for a named-precedent ask.

## Step 1: Establish target clause and source

**Target clause.** From trigger argument or ask via `ask_user_question`. Common types: governing law, notices, assignment, force majeure, severability, audit rights, termination assistance, indemnification, confidentiality, IP ownership, warranty, dispute resolution, insurance, data protection.

**Source detection** — checked in this order:

**1A. User-pasted content in this chat.** If the user has pasted a clause or document body into this chat, default to treating it as a **precedent** (most users attaching content want *that specific language*). Ask only if context is ambiguous (e.g., the paste reads like a playbook position with multiple variants):

> Use the pasted content as a **precedent** (this exact language, adapted for the host doc) or as a **playbook position** (treat as your team's standard for this clause type)?

**1B. Specific deal via CLM/repo MCP.** If user references a specific deal by name (e.g., "use the indemnity from the Acme MSA"), **detect available connectors first — don't pre-ask the user what CLM they use.** Scan the tool list for a connected CLM connector (Ironclad, Conga, DocuSign CLM, Evisort, ContractPodAi) or document-repo connector (Box, Egnyte, Microsoft 365 / SharePoint, Google Drive, Atlassian Confluence, Dropbox). Refresh the tool list if no match is found on first scan.

**Detection logic:**

- **Exactly one matching connector available** → use it without asking. Search by the deal name the user provided.
- **Multiple matching connectors available** → ask the user which to use (this is the only ambiguous case worth interrupting for).
- **No matching connector available** → tell the user: "I don't see a CLM or document-repo connector. You can either paste the precedent into this chat (I'll work from the paste), or connect a CLM (Ironclad / Conga / DocuSign CLM / etc.) and re-run. How would you like to proceed?"
- **Connector returns the deal but no clause match** → surface as a "deal found but [clause type] not in this doc" result; route to the same options as Step 3's "precedent doesn't have the clause" branch.
- **Connector returns multiple files matching the deal name** → surface candidates, ask user to pick.

**Do not search the entire repo** — v1 requires a named-deal lookup. The skill passes the deal name to the connector's search; full-repo crawls across thousands of contracts are too slow and too token-burning for v1. If the user wants repo-wide search, that's deferred to v2.

**1C. Playbook precedence.** If no precedent is named or pasted: pull from the same precedence as `/fallback` and `/flag-issues`:
- In-chat playbook paste (highest)
- commercial-counsel CLAUDE.md `Playbook` section
- standalone `playbook` skill
- general-market fallback (transparent disclosure)

**1D. General market.** If nothing else is available, use general-market fallback with explicit disclosure in the closing block.

**Caching.** Source choice cached per-skill-invocation, not per-session — every insert is a fresh decision.

## Step 2: Mode detection — replace vs insert

Scan the host doc for an existing clause of the target type. Heuristic:

- **Heading title fuzzy match** (e.g., target is "Force Majeure", scan headings for "force majeure", "excused performance", "events beyond control")
- **Body keyword density** (target is "Indemnification", scan body for "indemnify", "hold harmless", "defend" co-occurring within a paragraph)

**If the host already has the clause (replace path — the primary case):**

> The host doc already has a **`<clause type>`** clause at `<chip-cited §X.Y>`. What do you want to do?
>
> - **Replace** — swap the existing clause with the precedent's version (default for "I liked the [clause] from [deal]" use case)
> - **Insert as parallel** — keep the existing clause and add the precedent's as a sibling (rare; e.g., "Customer-side audit rights" alongside an existing "Provider-side audit rights")
> - **Cancel**

Default = **Replace**. The use case "I liked the indem from the Acme deal" is the primary one; the user wants the precedent's language to take over.

**Don't route to `/fallback`.** `/fallback` uses playbook positions, not precedent. If the user wants playbook-driven swap, they invoke `/fallback` themselves. This skill stays in the precedent lane.

**If the host doesn't have the clause (insert path — secondary case):** proceed to Step 3, gap-fill flow. Insert-mode is rarer than replace-mode in practice but the mechanics (retrieve → adapt → renumber → cross-ref bump) apply only here.

**Mode tracking.** Cache the mode (replace vs insert) for the rest of the invocation. Steps 4 and 6 are insert-mode only; Step 7 (card) and Step 8 (report) shape themselves to the mode.

## Step 3: Retrieve clause language

**Path A — Precedent (specific deal via MCP).** User specified the deal. Fetch the file via the connected MCP. Identify the target clause within the source doc using the same fuzzy-match heuristic from Step 2. Surface a single clause body for the next step. If multiple candidate clauses match (e.g., user said "indemnification" and the source has both general indemnification and IP-specific indemnification), present the options and ask user to pick.

**Path B — In-chat precedent.** User pasted clause text or doc body. Identify the target clause within the paste. Same single-clause-or-pick logic as Path A.

**Path C — Playbook.** Pull the team's standard language for this clause type from the playbook precedence. If the playbook has multiple variants (standard / mid-market fallback / small-deal fallback), surface the choices.

**Path D — Market.** General-market clause language. Disclose explicitly in the closing block.

**If the precedent doesn't have the requested clause type.** When the user named a precedent (Path A or B) but the precedent doesn't contain the clause they want, surface the gap and ask:

> The precedent you specified (`<deal name>`) doesn't have a **`<clause type>`** clause. What do you want to do?
>
> - Name a different precedent that has it
> - Paste the specific language you want adapted
> - Use playbook language for this clause (Path C)
> - Use general-market language (Path D, with disclosure)
> - Cancel

Don't silently fall through to playbook or market — the user invoked the skill specifically wanting precedent language. Surface the gap explicitly so they can choose.

## Step 4: Identify insert location (insert-mode only)

**Replace mode skips this step.** The replacement happens at the existing clause's location; no new placement is required.

For insert mode, attempt heuristic placement first based on clause-type structural-home conventions:

| Clause type | Typical structural home |
|---|---|
| Governing law, notices, assignment, severability, force majeure, entire agreement, counterparts, waiver | Miscellaneous / Boilerplate / General Provisions |
| Audit rights, compliance reporting, security audits | Compliance / Service Levels / Audit |
| Indemnification | Risk Allocation / Indemnification (often co-located with Liability) |
| Limitation of liability | Risk Allocation / Limitation of Liability |
| Confidentiality | Confidentiality / Information Handling (may live near IP) |
| IP ownership, license grant, residuals | Intellectual Property / Ownership |
| Warranty, disclaimers | Warranties / Representations |
| Term, termination, termination assistance | Term and Termination |
| Dispute resolution, arbitration | Miscellaneous (or its own section near end) |
| Insurance | Insurance / Risk |
| Data protection, privacy | Data Protection (or its own section, often pre-Boilerplate) |

Scan the host doc for an existing parent section matching the structural home. If found, insert as the next sub-section under it (next available numbering index).

If ambiguous (multiple plausible homes, or no obvious home in the host doc), ask via `ask_user_question` with up to 4 candidate locations — don't add an "Other (specify)" option (the question UI provides a free-text "Something else" input automatically):

> Where should this clause go?
> - Under `[§<X>](<citation:heading:<X>>)` (next sub-section would be §`<X.Y>`)
> - Under `[§<Y>](<citation:heading:<Y>>)`
> - As a new top-level section (would become §`<N>`)

If the host doc has no Boilerplate / Miscellaneous parent and the clause is one (governing law, notices, etc.), offer to create one.

## Step 5: Adapt to host doc

Three substitution layers, applied in order. Each is a model-judgment step with a flag-and-confirm safety net.

**5A. Party names.** Source clause uses its own party labels ("Customer", "Provider", "Vendor", "Licensee", etc.). Map to host doc's defined party labels:

- Identify source's party labels (typically from preamble or first definition).
- Identify host's party labels (same).
- Substitute 1-to-1: source's "Customer" → host's "Client" (or whatever the host calls that role).
- For ambiguous mappings (source has labels not present in host, e.g., source has "End User" but host doesn't), flag for user decision.

**5B. Defined terms.** Scan source clause for capitalized phrases (proper-noun-style usage suggests a defined term):

- For each capitalized phrase, check if it's defined in the host doc.
- **1-to-1 match** ("Confidential Information" appears in both) → use as-is.
- **Equivalent term, easy substitute** ("System User" in source, "User" in host) → substitute and note in the proposal.
- **No match** → flag with prompt: "Source clause uses 'Excused Delay' (not defined in host doc). Define inline, use existing host term, or rewrite without the term?"
- After insert, surface any host-doc defined terms that are now unused (dangling) — relevant if the inserted clause displaced an existing term's usage, or if the prior gap was being filled by ad-hoc references that are now stale.

**5C. Voice and style.** Sample the host doc's dominant pattern (3-5 existing clauses) for:

- "shall" vs "will" preference
- Active vs passive voice
- Sentence length and structure
- List/sub-list formatting (lettered (a)/(b) vs numbered (i)/(ii) vs prose)

Harmonize the inserted clause to match. Flag stylistic deviations the user should review (e.g., source uses 3-level nesting, host uses 2-level — deeper nesting may need to flatten).

## Step 6: Renumber and cross-reference bump (insert-mode only)

**Replace mode skips this step.** Replacing in place doesn't shift sibling numbering, so no cross-ref bumps are triggered.

For insert mode:

**Renumber.** If the insert pushes existing siblings down (e.g., inserting at §11.3 when host already has §§11.3, 11.4, 11.5), shift them: §11.3 → §11.4, §11.4 → §11.5, §11.5 → §11.6.

**Cross-reference bump.** Scan the host doc body for references to the shifted section numbers ("as set forth in §11.3", "subject to §11.4", etc.). For each reference:

- **Sequential, unambiguous bump** (the reference is "§11.3" and §11.3 was just shifted to §11.4) → auto-update.
- **Ambiguous reference** (the reference is "§11" without a sub-section, or the section name is also referenced as a defined term) → flag for user review.

Cross-ref bumps are listed as separate entries in the proposal card so the user sees what's being adjusted.

**Defined-term cross-references.** If the inserted clause references "as defined in §X.Y" and §X.Y in the source doesn't exist in the host (or has different numbering), flag as a dangling cross-reference for user resolution.

## Step 7: Proposal card

Single `propose_doc_edits` call (each `edits[]` entry renders as its own card with per-edit Apply/Dismiss — see Step 7's closing note). Entry shape differs by mode:

**Replace mode (one entry, one card):**

1. **The swap.** Tracked-changes diff between the host's existing clause and the adapted-precedent version. The user sees the existing clause being struck through and the adapted-precedent version being inserted, in place, at the existing clause's section.
2. **Adaptation diff** between source-as-pulled and adapted-for-host versions — collapsible, so user can verify what was changed during adaptation (party-name swaps, defined-term substitutions, voice harmonization). This is separate from #1 (which is the host-existing vs. adapted-precedent diff).
3. **Source clause** in a collapsible section ("View original from `<source>`"), so user can compare the unadapted source against the adapted version.

No renumber or cross-ref entries — replacing in place doesn't shift structure.

**Insert mode (multiple entries, one card each):**

1. **The insert.** New clause text at the target location, with adaptations applied (Step 5).
2. **Inline adaptation diff** between source and adapted versions, so user sees exactly what changed in the adaptation.
3. **Renumber shifts** as separate diff entries.
4. **Cross-reference bumps** as separate diff entries.
5. **Source clause** in a collapsible/expandable section ("View original from `<source>`"), so user can sanity-check the adaptation against the original.

Stage all related diff entries (the insertion, renumber shifts, and cross-reference bumps) in a single `propose_doc_edits` call so they surface together. Note: `propose_doc_edits` renders one card per `edits[]` entry with per-edit Apply/Dismiss (plus an Apply-All bar), so the entries are not strictly atomic — a user could apply the insertion but dismiss a renumber card. State the cross-entry dependency in each renumber and cross-ref card's `reasoning` (e.g., "Renumbers §11.4 → §11.5 following the §11.3 insertion above; apply together or not at all") so partial application is a deliberate choice, not an accident.

## Step 8: Post-action summary

Single chat block accompanying the card delivery. Report shape differs by mode.

**Negotiation-context callout (informational, both modes).** Before listing adaptations, scan the affected section in the host doc for **pending (unaccepted) tracked changes**. If found, surface a one-line FYI noting that the swap or insert effectively overrides those edits. This is **purely informational** — not an ask, not a blocker. The proposal card is the approval point; this callout just gives the lawyer the negotiation-history context to inform their decision on the card.

When to fire:
- **Replace mode:** if the host clause being replaced has any unresolved tracked changes within its section bounds (w:ins / w:del marks not yet accepted) → fire.
- **Insert mode:** if the immediate parent section or the adjacent siblings have unresolved tracked changes that the renumber/cross-ref bump would interact with → fire (lower priority — only when it's likely to affect the user's read of the change).
- **No pending tracked changes in the affected area** → don't fire. Skip the line entirely.

Wording: name the author(s), date range, count, and a one-sentence characterization of what the pending changes were doing. Don't ask for confirmation; the card is the confirmation.

**Replace-mode report:**

```
✅ Replaced: <clause type> at [§X.Y](<citation:heading:X.Y>)

Negotiation context: §10 had 2 pending tracked changes from Daniel Wong (Apr 28-30, 2026) narrowing the indemnity scope to IP-only. This replacement effectively overrides those edits.

Adaptations applied to the precedent before swap:
- 3 party-name substitutions ("Customer" → "Client")
- 4 defined-term substitutions ("System User" → "User", "Confidential Materials" → "Confidential Information"...)
- Voice harmonized to "shall"-style (host doc's dominant pattern)

Flagged for review:
- Source clause referenced "Excused Delay" — substituted with "Force Majeure Event" (flagged)
- 1 defined term in host doc may now be unused: "Maintenance Window" (no longer referenced after the swap)

Source: <disclosure line — see canonical forms below>

Run /check-doc to verify cross-references, defined terms, and numbering integrity end-to-end.
```

(Negotiation-context line shows only when there are pending tracked changes in the replaced section; omit otherwise.)

**Insert-mode report:**

```
✅ Inserted: <clause type> at [§X.Y](<citation:heading:Heading Title>)

Negotiation context: §11 (parent of new §11.3) had 1 pending tracked change from Daniel Wong (Apr 30, 2026) narrowing carve-outs A/C/E. The renumber and cross-ref bumps preserve those tracked changes; this insert doesn't override them.

Adaptations applied:
- 3 party-name substitutions ("Customer" → "Client")
- 4 defined-term substitutions ("System User" → "User", "Confidential Materials" → "Confidential Information"...)
- Voice harmonized to "shall"-style (host doc's dominant pattern)

Renumbering:
- §11.3, §11.4, §11.5 shifted to §11.4, §11.5, §11.6

Cross-references bumped (3): [§3.2](<citation:heading:3.2>) ref to §11.4, [§6.5](<citation:heading:6.5>) ref to §11.5, [§14.1](<citation:heading:14.1>) ref to §11.6

Flagged for review:
- Source clause referenced "Excused Delay" — substituted with "Force Majeure Event" (flagged)
- 1 defined term in host doc may now be unused: "Maintenance Window" (no longer referenced after the insert)

Source: <disclosure line — see canonical forms below>

Run /check-doc to verify cross-references, defined terms, and numbering integrity end-to-end.
```

(Negotiation-context line shows only when there are pending tracked changes in the parent section or adjacent siblings; omit otherwise.)

**Source disclosure — canonical forms.** Same five-source pattern as `/flag-issues` and `/fallback`, plus precedent-specific forms:

- **Specific deal precedent (CLM/repo)** → "Source: `<deal name>` via `<connector>` (your specified precedent), adapted for this doc's defined terms and style."
- **In-chat precedent paste** → "Source: precedent pasted in this conversation, adapted for this doc's defined terms and style."
- **Playbook — filled** → "Source: commercial-counsel playbook (your team's positions for `<clause type>`)."
- **Playbook — partial** → "Source: commercial-counsel playbook for methodology + general market for `<clause type>` (your CLAUDE.md doesn't have a `<clause type>` position filled — run `/commercial-counsel/setup` to add one)."
- **Standalone playbook skill** → "Source: your standalone playbook skill. Install commercial-counsel for richer clause coverage."
- **General market** → "Source: general market norms. No precedent specified or playbook configured — paste a precedent, configure a playbook, or install commercial-counsel for tailored language."

## Output discipline

- **Cards are the deliverable.** No analysis prose in chat. The card carries the work; the post-insert summary carries the disclosure.
- **The card is the pre-flight summary.** User approves/rejects before anything mutates the doc — no separate confirmation step.
- **Coupled insert + renumber + cross-ref.** Stage these as entries in the same `propose_doc_edits` call so they surface together. On the Word add-in each entry renders as its own card with per-edit Apply/Dismiss — atomicity isn't enforced by the platform, so note the cross-entry dependency in each renumber and cross-ref card's `reasoning` to guard against partial-application bugs (renumber applied but cross-ref bump dropped, etc.).
- **Read host doc fresh on each invocation.** Defined terms, party labels, numbering, and existing clauses can change turn-to-turn — don't reuse a prior scan.
- **Heuristic detection is flag-and-ask, never silent auto-resolve.** Duplicate clause detection, ambiguous cross-references, ambiguous defined-term substitutions — surface as flags for user review. The user approves the substantive calls.
- **§-reference chips in chat output.** When the post-insert summary names sections (the inserted clause's location, the renumbered sections, the cross-ref-bumped sections), emit each §-citation as a chip primitive: `[§11.3](<citation:heading:11.3>)`. The text before `]` is the display string; the part after `citation:heading:` is the clause NUMBER. For a clause with no number, or one that isn't all digits (IV.2, A.1), target its heading title. So too for the inserted clause while its card is pending: its number isn't in the document yet, so target its section's heading title. Chip primitives don't appear in card body text (which is paste-into-Word language) — only in the chat summary.
- **One closing block.** Source disclosure + closing line route to `/check-doc`. No additional notes after.

## Known limitations

- **Adaptation is heuristic and model-judgment-driven.** The skill applies documented substitution rules (party-names, defined-terms, voice) but voice/style harmonization in particular is judgment work. The diff in the card is the safety net — user reviews and approves the actual changes.
- **Cross-reference bumping handles sequential numerical shifts only.** Defined-term cross-references ("as defined in §3.2") are flagged for user resolution; the skill doesn't attempt to retarget them automatically.
- **Duplicate detection is heuristic.** If the host has the clause under a non-standard heading or in an unusual location, the skill may miss it and propose an insert that creates a parallel clause. Pre-insert prompt (Step 2) is the safety net; user can cancel and route manually to `/fallback`.
- **CLM/repo MCP integration is connector-dependent.** The skill provides the precedent-fetch framework but the actual lookup logic depends on what the connector exposes (some support clause-level extraction; others only file-level retrieval). For unsupported connectors, fall back to user-paste path.
- **Clause taxonomy is built for commercial contracts.** Non-standard agreement types (M&A, employment, securities, etc.) may not have matching structural-home heuristics in the Step 4 table. Skill defaults to "ask user where to insert" in those cases.
- **No multi-clause batch insert.** v1 is one clause per invocation. Batch insert (multiple clauses in one transaction) is deferred to v2 if demand surfaces.
- **No clause review post-insert.** Insert-clause adds language; it doesn't grade it. Run `/flag-issues` separately if the inserted clause needs to be checked against playbook positions.
- **Voice/style sampling can mislead on short docs.** Sampling 3-5 existing clauses works on full-length contracts; on short docs (under 10 pages), the dominant pattern may not be statistically meaningful. Skill defaults to "shall"-style + active voice if sampling is inconclusive, and notes the default in the report.

## What this skill doesn't do

- **No playbook-as-primary-source replacements.** If the user wants their team's standard position swapped in for a single clause, route to `/fallback` (different skill, different source). `/insert-clause` sources from precedent (named deal or in-chat paste) — or, when no precedent is named or pasted (Step 1C/1D) or the named precedent lacks the clause and the user opts in (Step 3), from playbook/market with disclosure.
- **No deletions.** Removing a clause is manual + `/check-doc` cleanup of dangling cross-refs.
- **No template-from-blank document creation.** That's `/draft-from-template` (a sibling skill in this bundle).
- **No policy-side judgment.** The skill inserts what's pulled from precedent or playbook; it doesn't argue whether the position is good, off-market, or tactical. For position-grading, use `/flag-issues` after.
- **No automatic /check-doc run.** Closing line reminds the user to run it; the skill doesn't chain. Separation of concerns — insert-clause is a single-purpose action skill.
- **No CLM-wide precedent search.** v1 requires a user-named deal. Repo-wide search (across thousands of contracts) is out of scope for v1; deferred unless demand surfaces.
- **No multi-source blending.** v1 picks one source per insert. Blending precedent + playbook (e.g., "use the indemnification scope from Acme but the cap from our playbook") is out of scope; user runs the skill once per clause to compose manually if needed.

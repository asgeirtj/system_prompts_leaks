---
name: check-doc
description: Structural integrity check for a contract or other legal document — defined terms, cross-references, numbering, signature blocks, and execution state (pending tracked changes, open comments, body-text placeholders, effective date) — with an optional sign/no-sign gate for pre-signature readiness. Read-only scan that reports findings, then fixes on request. Triggers on "audit this document", "QA this draft", "consistency check", "check defined terms", "check cross-references", "check refs", "check numbering", "is this ready to sign", "execution check", "pre-sign check", "ready for signature", "ready to send", "scrub document".
---

# Check Document

Audit the document's structural integrity. Read-only first; fix on request. Five check categories run depending on what the user asked for:

1. **Defined terms** — consistency across the document
2. **Cross-references** — broken targets, stale labels, missing exhibits
3. **Numbering** — gaps, duplicates, level jumps
4. **Signature blocks** — completeness, party-name match
5. **Execution state** — your edits that left no tracked change, pending tracked changes, open comments, hidden text and file properties, body-text placeholders, effective date

By default, runs all five (comprehensive audit). User can scope down via specific phrasing. When all five run, the report opens with a sign/no-sign gate for execution readiness.

## Step 1: Scope

If the user gave a scope (selection, named section, whole document), use it. Otherwise default to the whole document.

If the document has pending tracked changes, audit Steps 3–5 (defined terms, cross-references, numbering) **as if all changes are accepted** — those checks care about the resulting state, not the markup. Note this on the closing summary line.

For Step 6 (signature blocks) and Step 7 (execution state), audit the **as-redlined** view — pending changes are themselves an issue at execution time, and signature blocks should be evaluated as written.

If a finding only exists in one view (e.g., a definition is being deleted in a tracked change), flag it as "pending in redline" rather than treating it as critical-as-accepted.

## Step 2: Pick which checks to run

Map the user's trigger phrase to a check set:

| Trigger | Checks run | Gate produced? |
|---|---|---|
| "audit this document", "QA this draft", "consistency check", "scrub document" | All 5 | Yes |
| "is this ready to sign", "execution check", "pre-sign check", "ready for signature", "ready to send" | All 5, with explicit gate framing | Yes |
| "check defined terms" | Defined terms only | No |
| "check cross-references", "check refs" | Cross-references only | No |
| "check numbering" | Numbering only | No |
| Ambiguous / not clear | All 5 (default to comprehensive) | Yes |

The gate (Step 8) only fires when all five categories ran — narrow checks produce findings without a gate verdict.

## Step 3: Defined terms

Build the list of defined terms from the **whole document** (definitions usually live in §1 or the recitals, regardless of what range the user scoped to). **Only terms formally introduced with quotation marks count as defined.** Examples that count:

- `("Agreement")` or `(the "Agreement")` — parenthetical with quotes
- `"Effective Date" means…` — quoted term followed by `means`
- `(each, a "Party" and collectively the "Parties")` — quoted parenthetical
- `**"Confidential Information"** means…` — quoted (bolding optional)

Examples that do **NOT** count as defined terms (treat as used-but-undefined when used capitalized in operative clauses):

- `(each, an Authorized User)` — parenthetical without quotes; informal usage; does not satisfy the strict definition rule
- `(collectively, the Parties)` — without quotes around "Parties"
- Capitalized terms that just appear with a definite article ("the Services") without ever being introduced

This is a strict reading. Some legal drafters use unquoted parentheticals as informal shorthand for definitions; for purposes of this audit, those are flagged as used-but-undefined so the user can fix the drafting if they intended formal definition.

The checks below all run against the **whole document**; if the user scoped to a range, filter the **report** to findings that touch a term used or defined within that range.

| Check | What to look for |
|---|---|
| Used but not defined | A capitalized term used as if defined, with no definition anywhere |
| Defined but not used | A term given a definition that never appears again |
| Inconsistent capitalization | `Effective Date` defined, but `effective date` appears at usage sites |
| Competing definitions | The same term defined twice with different meanings |
| Casing drift in the definition itself | `("Services")` in one place and `("services")` in another |

Scan exhaustively — finding one issue does not mean the rest are clean. Report each term's status individually; never summarize as "all other terms are used correctly" without checking each one.

## Step 4: Cross-references

Find every internal pointer — "see Section X", "as set forth in Exhibit Y", "pursuant to Clause Z", "Schedule 2", "Annex A", "Paragraph 4.3(b)".

| Check | What to look for |
|---|---|
| Target missing | Reference to a section/exhibit/schedule that doesn't exist |
| Number mismatch | Reference says Section 5 but the described content is now Section 6 |
| Stale label | Reference uses an old heading title that has since changed |
| Exhibit/schedule placeholder | "[Exhibit A to be attached]" still present |

Resolve cross-reference **targets** against the whole document even when scope is a selection — only the **references themselves** are scoped.

## Step 5: Numbering

| Check | What to look for |
|---|---|
| Section gaps | 1, 2, 4 — a number is skipped |
| Duplicates | Two Section 3s |
| List restarts | A numbered list resets to 1 mid-sequence, or continues across what should be a new list |
| Heading level jumps | H1 straight to H3 with no H2 between |
| Mixed schemes | 1.1 / 1.2 in one place, (a) / (b) in another at the same level |

Gap and level checks need the **whole-document** sequence — scan all headings/numbered paragraphs even when the user scoped to a range, then report only findings that touch the scoped range.

## Step 6: Signature blocks

Locate the signature blocks (typically at the end of the document, may include "IN WITNESS WHEREOF" preamble). For each:

| Check | What to look for |
|---|---|
| Missing signature line | A party named in the preamble has no signature line at the end |
| Incomplete signature block | Missing required fields — signer name, title, entity name. **Date is optional at this stage** — e-signature platforms (DocuSign, Adobe Sign, etc.) typically add the execution date. Don't flag a missing date in a signature block as a critical issue. |
| Entity-name mismatch | Signature block name doesn't match the preamble entity exactly (e.g., "ACME Corporation" vs "Acme Corp.") |
| Placeholder text in signature | `[Name]`, `[Title]`, `[Signature]`, `_____________` still present in name/title/entity fields. (Date placeholders like `[Date]` are acceptable — see above.) |
| Misplaced signatures | Signature block in the middle of the doc rather than at the end |

The entity-name match check uses the defined-term consistency from Step 3 as input — a casing drift between preamble and signature block surfaces in both places.

## Step 7: Execution state

Six checks. These are the "is this document finalized" questions.

| Check | What to look for |
|---|---|
| Untracked edits | Call `read_untracked_changes` at every run, again with `skip` while it returns `more`. It lists your edits, scripts and applied suggestions in this chat that left no tracked change, so the other side can't see them. A row stays listed after its change is undone or redone as a tracked change: check the clause, and leave those out. If the call fails, still report each suggestion that the chat shows went in untracked (`as edit` in `<user_reviewed_edits>`, `applied_as_edit` or `not_tracked` in a `decide_doc_edits` result), but only if its new words are in this document: the chat may have begun in another file. |
| Pending tracked changes | Any unresolved `<w:ins>` or `<w:del>` markup in the document. Surface count and list of changed sections. |
| Open comments | Any unresolved Word comments. Surface count and list of commented sections. |
| Hidden text and file properties | Call `check_before_send` with `stage: "check_only"` and `mode: "clean"`, and use only what it says of hidden text, the file's properties and an earlier clean-up's wording. Say where hidden text is, and don't read its words unless the user asks. Quote each property. Its last two `not_checked` lines are the same for every document and aren't findings. |
| Body-text placeholders | `[bracketed text]`, `TBD`, `TK`, `[●]`, `[insert ...]`, `__________` in operative clauses (not in cross-refs — those are caught in Step 4). |
| Effective date | Is the Effective Date in the preamble filled in (not "TBD" or blank)? Where dates appear in multiple places (preamble, signature blocks, recitals), are they consistent? **A signature block missing a date is acceptable** — DocuSign or other e-signature platforms typically add the execution date at signing. Only flag dates that are present and inconsistent across the doc. |

**Pending tracked changes are counted outside the main text too.** `context.document.body`, and the tracked changes that `<doc_state>` lists, cover only the main text. For headers, footers, footnotes, endnotes and text boxes, call `read_changes_outside_main_text`. Say which part each change is in. Any entry in its `mainText.authors` means that the main text has pending changes, even if `<doc_state>` lists none: if you can't tell where they are, treat them as in operative clauses. Never count a part that came back `unchecked` as clean. With no `mainText`, the main text is unchecked too. If the call fails, every part is unchecked.

Severity guidance for execution-state findings:
- Untracked edits that changed words, in a document that holds any tracked change → **Critical**, and the first findings in the report. Name each clause, or for a script what it was for
- The same in a document with no tracked changes → one **Warning** for them all ("3 edits of mine aren't tracked (§3.1, §7.2, §9) → if the other side has seen this draft, tell them")
- A row that may have changed words ("may have changed words", `outcome: "not known"`, a suggestion that failed part of the way) → **Warning**, saying that you can't tell
- A script that only changed formatting, or accepted or rejected tracked changes → **Info**, unless its code hides or strikes words: that counts as changing them
- Untracked edits from before the other side first saw the document, such as your drafting of it in this chat, or all of them if the user has said that they haven't seen it → **not flagged**, whatever the lines above say. If you can't tell whether an edit came before, flag it
- A failed `read_untracked_changes` call → **Warning** ("couldn't check whether my edits in this chat were tracked")
- Pending tracked changes in operative clauses → **Critical** (signing the as-redlined version creates ambiguity about what was actually agreed)
- Pending tracked changes in a header, footer, note or text box → **Warning**, or **Critical** if the text is operative (the struck words go out with the file, with who struck them and when)
- A part that came back `unchecked` → **Warning** ("couldn't check the footnotes for tracked changes")
- Open comments → **Warning** (internal comments shouldn't go out: delete them, since a resolved comment stays in the file; counterparty comments may need response)
- Hidden text, a file property other than the author or company, or a finding on an earlier clean-up's wording → **Warning**. So is any of these that wasn't checked, as when you don't have the tool or it fails. The author or company alone → **Info**
- Body-text placeholders in operative clauses (price, term, deal-specific terms) → **Critical**
- Body-text placeholders in non-operative places (signature lines, party names) → **Critical** (covered in Step 6 too)
- Cosmetic placeholders (e.g., page numbers, section IDs) → **Info**
- Missing Effective Date in the preamble (unfilled, `[insert]`, blank) → **Critical**
- Inconsistent effective date across places where dates ARE present (preamble vs. recitals vs. signature block) → **Critical**
- Missing date in a signature block → **not flagged** (DocuSign or other e-signature platforms typically add execution dates at signing)

## Step 8: Report

Report findings **in chat** (do not write anything into the document). Use a bullet list, not a table — the task pane is narrow.

**Sign/no-sign gate (only if all five categories ran):**

Open with a one-line gate verdict before any other content:

- **🟢 GREEN — ready to send for signature.** No Critical findings.
- **🟡 YELLOW — sign-blocking issues are minor or warning-level.** [One sentence on what to address before sending.] OK to send if those items are accepted.
- **🛑 RED — do not send for signature.** [One sentence on the blockers.] Resolve the Critical findings below before this is signable.

Gate logic:
- 🛑 RED if any Critical finding exists in any category, OR pending tracked changes exist in operative clauses, OR signature blocks are missing or have wrong fields (missing name/title/entity — date doesn't count), OR Effective Date is missing from the preamble or inconsistent where present.
- 🟡 YELLOW if no Criticals but Warnings exist that touch closing-stakes items (untracked edits, hidden text, file properties, a clean-up's wording or a failed check for any of them, open comments, pending tracked changes outside the main text, a part that couldn't be checked for them, defined-term casing drift in entity names, exhibit placeholders).
- 🟢 GREEN if no Critical and no closing-stakes Warnings.

**Findings summary line:**

`[N] critical, [N] warnings, [N] info across [scope]` — append "(audited as-if-accepted)" if tracked changes are pending and Steps 3–5 ran in that view.

**Findings by severity:**

Group by severity header — Critical, Warning, Info. Under each header, one short bullet per finding. Cite the clause as a clickable chip: the link **label** is the §-number, the `citation:heading:` **target** is the same number, which selects that clause and not its section's heading — e.g. `[§4.2](<citation:heading:4.2>)`. For a clause with no number, or one that isn't all digits (IV.2, A.1), target its heading title. Add a terse action label after the chip. Don't draft replacement language in the report; that happens via `propose_doc_edits` in Step 9.

- **Critical** — untracked edit in a redline, broken reference, missing definition for a term that carries obligations, duplicate section numbers, missing signature line, pending tracked changes in operative clauses, missing effective date, body-text placeholder in operative clause
- **Warning** — other untracked edits, hidden text, file properties other than author or company, casing drift, defined-but-unused, heading level jumps, open comments, pending tracked changes outside the main text, a part that couldn't be checked for them, exhibit placeholder text
- **Info** — author or company in the file's properties, style/consistency (mixed numbering schemes), cosmetic placeholders, minor formatting

Example format:

```
🛑 RED — pending tracked changes in [§11](<citation:heading:11>) and missing effective date; do not send for signature.

4 critical, 3 warnings, 2 info across the whole document.

**Critical**
- [§8.3](<citation:heading:8.3>) — suggestion applied without tracking, so the other side won't see the change → undo it and apply it as a suggestion, or tell them
- [§11.1](<citation:heading:11.1>) — pending tracked change in operative clause → resolve (accept or reject) before signature
- [§1.1](<citation:heading:1.1>) — Effective Date defined as "[insert]" → fill in
- [§17.1](<citation:heading:17.1>) — Party B has no signature line → add

**Warning**
- [§6.5](<citation:heading:6.5>) — open comment from Counterparty Counsel (unresolved) → respond or remove
- [§3.1](<citation:heading:3.1>) — "Service Provider" used; "SaaS Provider" defined → conform usage
- Exhibit A — referenced as "[Exhibit A — to be attached]" → attach or strike reference

**Info**
- [§14](<citation:heading:14>) — mixed numbering scheme (1.1, 1.2 then (a), (b) at same level)
- Preamble — page numbers in roman vs arabic mix
```

If findings exceed ~15, report all Criticals plus the first 10 Warnings/Info with a count of the remainder, then end your turn, with no tool call after the report, by asking in chat whether to list the rest, fix criticals now, or stop here. On "List the rest", continue the bullet list; on "Fix criticals now", proceed to Step 9 with criticals approved; on "Stop here", end.

If nothing is found, say so explicitly — "🟢 GREEN — no findings; ready to send for signature" or for narrower checks "no defined-term, cross-reference, or numbering issues found".

## Step 9: Fix on request

**Don't change anything until asked.** When the user wants fixes, ask once which categories to apply (`ask_user_question` with options: all / criticals only / pick types) — skip this question if a category was already approved via Step 8's "Fix criticals now". On `pick types`, follow up with a second `ask_user_question` listing the finding types as options. Then apply all approved fixes and report a one-line count per type. Route each fix by kind:

- **Mechanical** (casing drift, wrong section number, duplicate numbering) → `edit_doc_text`, smallest span: the wrong term/number → the right one.
- **Substantive** (drafting a missing definition, resolving competing definitions, removing a dangling reference, filling in an effective date) → `propose_doc_edits` so the user reviews the new language as a card. Keep `old_text` to a unique excerpt ≤255 chars (the term-usage span or the dangling-ref sentence), not a whole paragraph.
- **Structural** (heading level jumps, list restart/continuation) → `execute_office_js` setting `paragraph.styleBuiltIn` (e.g. `"Heading2"`) or list properties — not a text replacement.
- **Tracked changes resolution** (when found in Step 7) → DO NOT auto-accept or auto-reject. These are decisions the user must make; route to `/clean-for-send` when it ships, or instruct the user to use Word's Review tab.
- **Comments** → DO NOT resolve or delete. Same reason; route to user.
- **Signature block fixes** (missing signature line for a party) → `propose_doc_edits` with new signature block text drafted to match the entity-name usage from the preamble.

If track changes is on, the redlines show the detail; keep the chat reply to a one-line count.

## What this skill doesn't do

- **No accept/reject on tracked changes.** Step 7 surfaces pending changes as a finding; the user (or `/clean-for-send` when it ships) decides what to accept and reject.
- **No comment resolution.** Step 7 surfaces open comments; user answers or deletes them in Word.
- **No check of untracked edits made by hand or in another chat.** Only this chat's are recorded, so never say that the document has none. Desktop Word's **Review → Compare** against the last version exchanged finds the rest.
- **No exhibit content drafting.** Step 4 flags missing exhibits; user (or counsel) drafts the exhibit content. This skill doesn't write exhibit clauses.
- **No playbook grading.** This skill checks structural integrity, not whether positions are off-market. For playbook-graded review, route to `/flag-issues`.

---
name: draft-from-template
description: Populate a user-provided template with deal facts — fill in placeholders ([CLIENT NAME], [Effective Date], etc.), resolve conditional clauses based on form-field values (e.g., "Tier: B" triggers the standard-support variant), and produce a filled draft. Mechanical fill, velocity-first — designed to replace the boring 30 minutes of find-and-replace at the start of every new deal. The skill works on YOUR templates (firm template, prior deal, plugin-supplied template), not generic boilerplate. Triggers on "draft from template", "fill in this template", "populate template", "fill in deal facts", "populate this draft", "start a new [agreement type] from template", "fill in the template with these deal facts".
---

# Draft From Template

Action skill. Populates a user-provided template with deal facts. The skill works on **the user's own templates** (firm template, prior deal saved as a starting point, plugin-supplied template, in-chat upload) — not generic AI-generated drafts.

**Velocity is the design constraint.** If it takes longer than manual fill, the skill loses. Every step is designed against that — no pre-flight summaries, no heavy confirmations, batched remaining-fields prompt so the user blasts answers in one paragraph, defaults applied silently, light end-report.

**v1 scope: mechanical fill.** Replace placeholders. Resolve conditional clauses based on form-field values (e.g., template has `[INCLUDE IF TIER A]` and the user filled in `Tier: B`, so the skill removes that section). No playbook lookups, no contextual inference. The template is the truth; field values come from the user (or defaults).

**Distinct from `/insert-clause`.** insert-clause adds a single clause from a precedent into an existing host doc. draft-from-template populates the placeholders of an empty-or-skeletal template into a working draft. They compose: after running draft-from-template, the user might run `/insert-clause` to fill a remaining gap with precedent language.

## Step 1: Establish template source

**1A. Open mode (default and recommended).** User has the template open in Word. Skill operates on the open document.

**Open mode: check first whether this file is stored online.** With AutoSave on, Word writes each edit into the open file as it lands. Step 7's Save As then comes too late: the deal facts are already in the template, and in a shared one for everyone who uses it. At every run, before anything else, make one read-only `execute_office_js` call, exactly as written (it returns only true or false; you don't need the file's address):

```javascript
return {
  web: Office.context.platform === "OfficeOnline",
  online: /^https?:|[\\/](onedrive|sharepoint)[^\\/]*[\\/]|\.sharepoint\./i.test(String(Office.context.document.url || "")),
};
```

- **`web` and `online` both false** (a file on this computer) → carry on.
- **This run's own message says that the file open here is a copy; or the chat so far ends with this skill's warning still unanswered, and this run's message is a go-ahead of any kind listed below** → carry on, as after a reply to the warning.
- **Anything else, a failed call included** → change nothing yet. That holds even if the user gave a go-ahead in an earlier run, since a chat can outlast the file. It holds too if the run's own message says that a copy is made, that AutoSave is off or that the file is on their computer: they haven't seen the warning in this run. Say only the lines below, and wait. If the call failed, put this in place of the first two sentences: "I couldn't check where this file is stored. If it's online, Word saves every change as I make it, and filling it in here would overwrite your blank template (for everyone, if it's shared)."

> ⚠️ This file looks to be stored online, where Word normally saves every change as I make it. Filling it in here would overwrite your blank template (for everyone, if it's shared). First make a copy (**File → Save a Copy**; in Word for the web, **File → Create a Copy** or **Save As**), open the copy, and ask me again there, saying that it's the copy. In desktop Word you can instead make sure that the **AutoSave** switch (top left) is off, and tell me. If this is already your copy, or you want it filled in here anyway, say so and I'll go ahead. To see earlier versions in OneDrive or SharePoint, click the file's name at the top of the window, then **Version History**.

**Take the user's word.** Go ahead after any reply that says a copy is made or is open, that AutoSave is off, that the file is on their computer, or to go on: "I've made a copy", "the copy is open", "done" and "go ahead" all count. Don't ask which file is open, and don't ask them to check anything. Unless they said that the file open here is the copy, start that one reply with: "I'll work in the file that's open in this window." The answer holds for this run only.

A bare "ok", "yes" or "thanks", a question, "no", "wait", "I'll make a copy" or a reply about something else is no go-ahead. Answer it, change nothing, and say in one line that you're still waiting for their answer to the warning. Unless they ask what you need, don't list replies that would start you.

**1B. Paste mode (degraded).** User pastes template body into chat. CFW can't create a new Word doc from chat-side content, so the skill outputs the populated text to chat for the user to manually paste into a new doc. Recommend the user open the template in Word and re-run instead — push them to Open mode unless they explicitly insist.

**1C. Plugin/playbook source (future v2).** Skill pulls a known-good template from the commercial-counsel plugin or standalone playbook based on agreement type. **Out of scope for v1.** Template provenance is user-driven in v1.

## Step 2: Identify agreement type and load defaults

Defaults are **template-and-agreement-type specific.** Vendor MSA defaults look nothing like sales agreement defaults — a user's standard payment terms, governing law preference, liability cap framing, and email-handling pattern all flip depending on which side of the table they're on.

**Dual-source read.** Two stores, clean division of labor:

- **commercial-counsel plugin CLAUDE.md** (if installed and reachable) — owns user identity and playbook-derived defaults. Maintained by the user via `/commercial-counsel/setup`. The skill **reads only — never writes.** Sources:
  - `## Who we are` → entity name, entity type, principal address, GC name
  - `## Playbook` → governing law preference, liability cap framing, indemnification posture (split by sales-side / purchasing-side — map to agreement type)
- **Skill's local `user-defaults.md`** (in skill folder) — owns skill-specific defaults the plugin doesn't track: payment days, NDA-in-place default, cross-border default, contact email handling pattern, SOW reference handling. Skill reads and writes (via Step 9 first-run capture).

**2A. Identify the template's agreement type.** In priority order:

1. **Exact template binding** — if a defaults block exists keyed to this template's file path or content hash (set during a prior run's first-run capture in Step 9), use that block. Highest confidence.
2. **Filename pattern match** — match against the `filename_patterns` field of each defaults block (e.g., `*vendor*`, `*MSA*`, `*sales*`, `*NDA*`).
3. **Content signal match** — match against the `content_signals` field (e.g., the phrase "Vendor will provide professional services" suggests vendor MSA; "Customer agrees to pay" suggests sales).
4. **Ask the user once** — if nothing matches: "What kind of agreement is this? (vendor MSA / sales agreement / NDA / other)". Brief, one-line ask.

Agreement type maps to the plugin's playbook split: vendor MSA / vendor SOW → purchasing-side playbook. Sales agreement / order form / customer MSA → sales-side playbook. NDA → check the plugin's `## NDA triage preferences` section.

**2B. Read the plugin's CLAUDE.md (if installed and populated).** When commercial-counsel is installed and its CLAUDE.md is reachable, read it. Three outcomes:

- **File exists and is populated** (no `[PLACEHOLDER]` markers in the sections we care about) → extract company identity (entity name, type, address) and playbook-derived defaults for the matched agreement type (governing law, liability cap framing).
- **File exists but is still the template** (placeholders intact) → treat as "not configured", proceed to 2C only. Note in the end-report.
- **File doesn't exist** (plugin not installed) → skip silently. Proceed to 2C only.

**2C. Read the skill's local `user-defaults.md`.** Located at `<skill_folder>/user-defaults.md`. Schema:

```yaml
defaults_by_agreement_type:
  vendor_msa:
    detection:
      filename_patterns: ["*vendor*", "*MSA*"]
      content_signals: ["Vendor will provide", "this Agreement is between Client and Vendor"]
      template_paths: []  # populated by first-run capture exact-binding
    fields:
      payment_days: 30
      cross_border: "no"
      nda_existing: "yes"
      sow_reference: "[skip]"
      contact_email_handling: "comment_for_user_to_fill"

  sales_agreement:
    detection:
      filename_patterns: ["*sales*", "*customer*", "*order_form*"]
      content_signals: ["Customer agrees to pay"]
    fields:
      payment_days: 30
      # different defaults — sales side
```

Note: company identity (entity name, address) and playbook fields (governing law, liability cap framing) **are intentionally NOT in this file** when the plugin is installed — they live in the plugin's CLAUDE.md. If the plugin is not installed, the skill writes those fields here instead (Step 9 detects the absence and adapts).

**2D. Merge the two sources.** Plugin values win on company-identity and playbook fields (the user explicitly configured them via cold-start-interview, that's the canonical source). Local values win on skill-specific fields (payment days, email handling, etc.) — the plugin doesn't track those, so there's no conflict.

**2E. First-run case (no defaults exist anywhere yet).** If neither source provides values, proceed with an empty defaults set. Step 9 offers to capture defaults from this run for next time. If the plugin is installed but unconfigured, the closing block suggests `/commercial-counsel/setup` for the company-identity layer rather than capturing it locally (so the plugin remains the source of truth).

**Defaults are applied silently in Step 4.** Don't surface them to the user during fact-gathering. The end-report (Step 8) flags every defaults-sourced field with its source (plugin vs. local) so the user can audit and override.

## Step 3: Detect placeholders, conditionals, and gaps

Single-pass scan of the template. Catalog all of:

**Placeholders to fill** — multi-style detection:

- Square brackets, ALL CAPS: `[CLIENT NAME]`, `[EFFECTIVE DATE]`, `[FEE AMOUNT]`
- Square brackets, title or sentence case: `[Client Name]`, `[Effective Date]`
- Angle brackets / chevrons: `<Client Name>`, `<<Client Name>>`
- Handlebars / template-engine syntax: `{{ client_name }}`, `{{client_name}}`
- Labeled blanks: `Date: __________`, `Fee: $_______`, `Name:           ` (whitespace-only after label)
- Word highlighted text (yellow / cyan / green fill markers — visual placeholder convention)
- TBD cells in tables: cells containing only "TBD", "[TBD]", or "to be determined"
- Bracket-with-instruction patterns: `[insert client name here]`, `[firm to confirm]`, `[Insert governing law jurisdiction]`

**Structural gaps** — places where a clause should be but isn't:

- Empty sections: heading followed immediately by next heading (no body text)
- "[TO BE NEGOTIATED]" / "[TO BE INSERTED]" / "[CLAUSE TO BE DRAFTED]" stubs
- Section titles that suggest content the body doesn't deliver (e.g., a "12. Indemnification" heading with empty body)

**Conditional markers** — patterns that key off field values:

- `[INCLUDE IF TIER A]` / `[INCLUDE IF X]` / `[CONDITIONAL — INCLUDE IF Y]` — explicit inclusion conditions. Conditional region is the content from the opening marker to a matching closing marker (`[/INCLUDE]`, `[END]`, `[/IF]`) when present; if no closing marker, the region is the remainder of the paragraph or — for standalone markers on their own line — the next paragraph or section.
- Side-by-side variants: `[NY: New York / CA: California / DE: Delaware]` — pick-one based on a field value
- `[Optional: include if international deal]` — instruction-style optional clauses
- Full-section enable: `[Include this Section 12 only if cross-border]` — section-level conditional

**Detection output.** A working catalog: N placeholders, M conditionals, K structural gaps, all chip-citation-ready. Don't surface the catalog to the user as a pre-flight — go straight to Step 4 (gathering facts). The catalog is internal scaffolding.

**Same placeholder used multiple times.** When a placeholder like `[CLIENT NAME]` appears 30 times, treat it as one logical field — populate all instances from the same input.

**False-positive risk.** Common bait the skill must NOT auto-fill:

- `[Reserved]` — standard legal-drafting marker for intentionally-removed sections.
- Section cross-references like `Section [10.4]` — citation, not a placeholder.
- Bracketed parentheticals like `[including reasonable attorneys' fees]` — common in legal drafting.
- "TBD" inside a real clause stating the value is to be determined later (e.g., "the SLA percentage is TBD pending performance benchmarks") — real provision, not a fill-in.

Heuristic: if the bracketed content reads like real contract language (not a fill-in instruction), exclude. Borderline cases get flagged in Step 8's report rather than auto-filled.

## Step 4: Gather deal facts — freeform + batched remaining

This is the velocity-critical step. Two-phase pattern.

**4A. Apply defaults silently.** Before prompting the user at all, populate every field that has a default in the loaded defaults block (Step 2). The user never sees these as questions. They appear in the Step 8 end-report flagged as `(default)` for audit.

**4B. Opening prompt — freeform.**

> I see N placeholders, M conditionals, and K structural gaps. Drop your deal facts however you have them — freeform prompt, paste from a brief, paste from your last deal, anything — and I'll fill what I can.

User responds with whatever they have. Common shapes:

- Structured: "Client: NorthStar LLC. Effective Date: March 15, 2026. Term: 3 years. Tier: B. Fee: $250,000/year."
- Freeform: "B tier client getting standard support. Name is NorthStar LLC, contact is jane@northstar.com. New deal, term starts mid-March, three years."
- Pasted brief: a memo or email with the deal facts embedded.

**Parse and resolve.** Skill maps user's input to the catalog from Step 3. Resolve unambiguous matches; flag ambiguous ones. Combine with the defaults from 4A.

**4C. Batched remaining-fields prompt.** After parsing the freeform input + applying defaults, present the still-missing fields as one block. Accept a compound answer.

Format:

> Got [list of resolved values]. Still need:
>
> 1. **[Field A]** — [optional context, e.g., "the template uses `[Effective Date]` in 4 places"]
> 2. **[Field B]** — [context]
> 3. **[Field C]** — [context]
>
> Blast all of these in one reply however you like, or say "skip" for any field to leave it blank for later.

User can respond in a single paragraph (`"Net 30, no cross-border, NDA in place, skip SOW, prior 12 months cap, blank emails"`), structured list, or in any other shape. Skill parses what applies to which field.

**4D. Chained Q&A fallback.** If the user's compound answer leaves gaps (one or two unresolved fields), ask one question at a time for the remainder. Don't re-prompt the whole list. This is the fallback, not the default.

User replies in chained mode follow the same conventions:

- Reply with the value → skill fills it.
- Reply "skip" → skill leaves the placeholder unfilled, marks for review.
- Reply "leave blank" → skill removes the placeholder, marks for review.
- Reply "comment" → skill replaces the placeholder with a margin comment instructing the user (or counterparty) to fill in.

**Conditional resolution surfaces here too.** When a field value drives a conditional (Tier B → standard support clause), the skill applies the rule and notes it for the end-report. If the conditional rule isn't obvious from the template (e.g., the template has `[INCLUDE IF TIER A]` but no rule for B or C), surface in the batched prompt or as a brief follow-up: "Tier is B — should I include the `[INCLUDE IF TIER A]` clause anyway? (Y/N/skip)"

## Step 5: Resolve conditionals

For each conditional marker cataloged in Step 3:

- **Inclusion conditions** (`[INCLUDE IF TIER A]`) — evaluate against field values. If true → include the marked content (strip the marker). If false → remove the marked content entirely.
- **Side-by-side variants** (`[NY / CA / DE]`) — pick based on the field value (e.g., governing-law field). Strip the unselected variants.
- **Optional / discretionary** (`[Optional: include if international deal]`) — surface as Q&A unless freeform prompt resolved it.
- **Section-level conditional enable** (`[Include this Section 12 only if cross-border]`) — apply, then renumber if a section gets removed.

**Renumbering on conditional removal.** If a conditional resolves to "remove Section 12," subsequent sections renumber: §13 → §12, §14 → §13, etc. Cross-references to removed sections get flagged for user review (don't auto-bump — removed-section references usually mean the conditional context shouldn't apply at all and the user should rewrite, not renumber).

## Step 6: Populate

Apply all resolved values:

- **Placeholders** → replace with field values. Same field used N times → all N instances replaced.
- **Conditionals** → include or remove based on Step 5 resolution. Strip the conditional markers from the included content (e.g., `[INCLUDE IF TIER A]This is the premium support clause.[/INCLUDE]` becomes `This is the premium support clause.`).
- **Structural gaps** → leave unfilled in v1, mark for review (the user runs `/insert-clause` separately to fill these from precedent or playbook).

**Format harmonization.** Field values should match the template's stylistic conventions:

- Date format: if the template's other dates read "March 15, 2026" use that style; if "3/15/26" use that. Sample 2-3 existing dates if any are present.
- Currency: match dollar-amount conventions ("$250,000" vs "Two Hundred Fifty Thousand Dollars ($250,000)").
- Capitalization: respect the placeholder's case (`[CLIENT NAME]` → "NORTHSTAR LLC"; `[Client Name]` → "NorthStar LLC"; `[client name]` → "northstar llc"). Default to title case if the placeholder casing is ambiguous.

## Step 7: Save-As prompt

Same pattern as `/clean-for-send`. Open mode mutates the template in place; user must Save-As to preserve the original template.

What Step 1's check found, and what the user answered, decide what you say here. The first of these that fits applies:

- **Both false at the check, or it returned `web: false` and the user says that AutoSave is off** → the Save-As script below. "It's on my computer" is not this case: Word saves a synced folder's files by itself too.
- **The user says that the file open here is the copy** → no script. Step 8's first line reads `✅ Populated in this copy.`
- **Any other answer** ("I've made a copy" or "the copy is open", which don't say which file is open here; "it's on my computer"; "go ahead"; "AutoSave is off" in Word for the web or after a failed check) → no script. Step 8's first line reads `✅ Populated in this file.`, then: "If this is your copy, your original is untouched. ⚠️ If it's the original, Word has probably saved these changes into it as I made them. If it's shared too, act now, because others can see these deal facts. To get the blank template back, first keep this draft: **File → Save a Copy** as `<suggested filename>` (in Word for the web, **File → Create a Copy** or **Save As**). Then, in the original file (open it again if Word has moved you to the copy), click its name at the top of the window, open **Version History**, and restore the version from before I filled it in; it should be there. In desktop Word, if AutoSave was off after all, nothing is saved yet: use **File → Save As**, and **don't hit Cmd/Ctrl+S first**."

> ⚠️ I can't save a separate copy from inside the add-in. The deal facts are now applied to this document. To preserve your blank template as a master, **File → Save As → `<deal name>_<agreement type>_<date>.docx`** before saving anything. **Don't hit Cmd/Ctrl+S on this document before you Save As, or you'll overwrite your template.**

Wherever you use this script, the Cmd/Ctrl+S warning is non-optional — surface it inline, bolded, not as a footnote.

**Suggested filename.** Use deal name + agreement type + ISO date (e.g., `NorthStar_MSA_2026-03-15.docx`). Pull the deal name from the populated `[CLIENT NAME]` field if available; otherwise ask the user.

## Step 8: End-report

Compact chat block after Save-As prompt. Format:

```
✅ Populated. Save As: <suggested filename>

Filled: 47 placeholders (Client Name, Effective Date, Fee Amount, Term, Tier, Governing Law, Notice Address, ...)

From defaults (6):
- Client entity: ACME Inc., a Delaware corporation, 3584 Acme Lane (from commercial-counsel plugin)
- Governing law: New York (from commercial-counsel plugin, purchasing-side playbook)
- Liability cap: fees paid in the prior 12 months (from commercial-counsel plugin, purchasing-side playbook)
- Payment days: Net 30 (from your draft-from-template defaults)
- Email handling: margin comment for user to fill in (from your draft-from-template defaults)
- NDA existing: yes (from your draft-from-template defaults)

Resolved 3 conditionals:
- §12.3 Premium Support removed (Tier = B, not A)
- [§14.6](<citation:heading:14.6>) included (cross-border = yes)
- [§16.2](<citation:heading:16.2>) → New York (from plugin playbook)

For your review (2):
- [§9](<citation:heading:9>) — left "$_______" blank for the Cyber Liability coverage limit (you skipped)
- [§17](<citation:heading:17>) — empty section in template; consider running /insert-clause indemnification with a precedent

Run /check-doc to verify cross-references and numbering integrity end-to-end.
```

**Sub-blocks of the report:**

1. **Save As** line — restates the suggested filename from Step 7's Save-As prompt. (Nothing is saved by the skill on the Word add-in — the user must File → Save As.) Where Step 7 used no script, the first line is the one Step 7 gives.
2. **Filled** — count and short list of major fields populated. Don't list all 47; list the top ~5-10 by importance.
3. **From defaults** — every defaults-sourced field gets a one-line entry showing the value and which defaults block it came from. This is the audit layer — user can scan and override anything that doesn't fit this deal.
4. **Resolved conditionals** — every conditional resolution gets a one-line entry with the §-citation chip and the rule that fired. If the rule came from a defaults value (e.g., governing-law variant resolved by default), note that explicitly.
5. **For your review** — placeholders the user skipped, structural gaps not filled, ambiguous decisions, format-uncertain values. Each with §-citation chip.
6. **Closing line** routes to `/check-doc`. If structural gaps exist, an additional one-liner suggests `/insert-clause` for those.

## Step 9: First-run capture (offer to save defaults)

After the end-report, if this run produced field values that aren't yet captured as defaults for this agreement type — OR if no defaults block existed at all — offer to save them.

**Write target.** Writes are ALWAYS to the skill's local `user-defaults.md`. **Never write to the plugin's CLAUDE.md** — the plugin is the user's domain, maintained via `/commercial-counsel/setup`. If the captured value would belong logically in the plugin (e.g., entity name, governing law preference), the offer routes the user to `/commercial-counsel/setup` rather than writing it locally.

**Trigger logic:**

- **No defaults block matched in Step 2** → always offer to capture (this is a new agreement type).
- **Defaults block matched, but user provided different values for skill-specific fields** → offer to update those specific fields, or to bind this exact template path as an "exact template binding" (priority 1 detection signal in Step 2).
- **All defaults matched, no new patterns** → skip the offer. Don't friction-add when there's nothing to learn.

**Plugin-routing case.** If the user provided values for fields that belong in the plugin (e.g., the user gave their own entity name and the plugin's CLAUDE.md is unconfigured), surface a separate one-line nudge in the closing block: "I notice your commercial-counsel plugin isn't configured yet. Run `/commercial-counsel/setup` to save your entity info and playbook positions once, and this skill will read them automatically from then on." Don't capture those locally — let the plugin own them.

**Offer format (local-defaults case):**

> One-time setup: I noticed these patterns in your fill. Save as defaults for future [agreement type] templates?
>
> Skill-specific (saved locally):
> - Payment days: Net 30
> - Email handling: margin comment for user to fill in
> - Cross-border: no
> - NDA existing: yes
>
> Reply "save all", "save [field names]", "skip", or "bind this template path" (to make this exact template auto-match next time).

User's response writes to `<skill_folder>/user-defaults.md`. One prompt, one reply, done.

**Don't ask twice.** If the user has said "skip" for a given field three runs in a row, stop offering that field. The skill learns from negative signal too.

## Output discipline

- **No pre-flight summary before populating.** Velocity wins. Pre-flight asks are friction without information value here — the user knows what's about to happen (template + facts → populated draft). The one thing that comes first is Step 1's check for online files.
- **Defaults applied silently in Step 4A.** User never sees them as questions during gathering; they appear in the end-report flagged with their source (`from commercial-counsel plugin` vs. `from your draft-from-template defaults`) for audit.
- **Batched remaining-fields prompt, not chained Q&A.** After parsing the freeform input + applying defaults, present remaining fields as one block and accept a compound answer. Chained Q&A is the fallback for one or two unresolved fields after the batched prompt, not the default flow.
- **§-reference chips in the end-report.** Every chat-side §-citation uses the chip primitive: `[§X.Y](<citation:heading:X.Y>)`, but for a removed clause, which is plain text. Not in the populated doc body — chip primitives are chat-only.
- **Audit every defaults-sourced field and every conditional resolution.** Surface in the end-report so the user can verify and override. Defaults and conditionals are where consequential decisions get made silently.
- **First-run capture is a single prompt.** Step 9 asks once, accepts a compound reply, doesn't loop. Don't degrade velocity at the finish line.
- **One closing block.** Filename + filled + defaults + resolved + for-your-review + first-run-capture + routing line. No additional notes after.

## Known limitations

- **Mechanical fill only — no contextual inference.** v1 doesn't read the playbook to figure out what "B tier" means. The template's conditional markers tell the skill what to do; the user's field values trigger the rules. If templates evolve to need contextual smarts (e.g., "B tier means apply playbook position X automatically"), that's a v2 enhancement.
- **Structural gaps not auto-filled.** Empty sections and "[TO BE DRAFTED]" stubs are flagged for review, not populated. Run `/insert-clause` separately for those.
- **Paste mode is degraded.** CFW can't create a new Word doc from chat content; paste mode outputs to chat for manual paste-back. Open mode is recommended.
- **Save-As required.** Same Word add-in constraint as `/clean-for-send`. Where Step 7 uses its script, the user must File → Save As to preserve the blank template; Cmd/Ctrl+S without Save-As overwrites the template. Spec mandates the warning prompt, but user-side discipline is required. Step 1's check reads the file's address from when this pane opened, not the AutoSave switch: it also stops for an online file whose AutoSave is off, and for a local file under a folder whose name starts with OneDrive or SharePoint. It misses a file moved online since the pane opened, and a library synced to a folder that isn't so named. The user's word is taken, so someone who says that they made a copy while still in the original overwrites it.
- **Ambiguous placeholders flagged for review, not auto-filled.** If the user's freeform prompt mentions "Acme" and the template has both `[CLIENT NAME]` and `[ULTIMATE PARENT]`, the skill flags rather than guessing. Velocity tradeoff: small friction here saves a wrong-fill mistake the user has to hunt down later.
- **Defaults storage is hybrid (design intent — see the next limitation for the v1 surface constraint).** Skill-specific defaults live in `<skill_folder>/user-defaults.md` (read and written by the skill). Company-identity and playbook-derived defaults live in the commercial-counsel plugin's CLAUDE.md if installed (read only — never written). If the plugin isn't installed, the skill captures all defaults locally; if the plugin is installed but unconfigured, the skill routes the user to `/commercial-counsel/setup` for the plugin-owned fields rather than capturing them locally.
- **Local-defaults persistence is out of scope for the v1 Word add-in surface.** The add-in has no local-file write path, so `<skill_folder>/user-defaults.md` reads will find nothing and Step 9's capture offer can't persist. When no local write path is available, skip the Step 9 offer (or present it as informational — "here's what I'd save if persistence were available") and rely on the plugin / in-chat / per-run supply chain instead. Persistence is a v2 item for surfaces with a write path.
- **Plugin write-back is not supported.** The plugin's CLAUDE.md is user-owned territory maintained via cold-start-interview. The skill reads but never writes. This means draft-from-template-specific fields (payment days, email handling) cannot be persisted into the plugin even though logically they could fit there — they live in the skill's local file instead.
- **CLM-pull as a population source is parked for v2.** If the user has mature CLM tooling, the CLM itself generates the populated doc — no skill needed. Niche v2 case ("same Customer as prior Acme deal, new SOW and dates") could pull deal facts from a prior CLM deal; parked until demand surfaces.
- **Format harmonization is best-effort.** Date / currency / capitalization conventions are sampled from the template; if no samples exist or samples conflict, the skill defaults and notes the choice in the report. User reviews and corrects.
- **Templates with macro-driven conditionals not supported.** Word templates that use VBA macros, content controls, or programmatic logic to drive conditional behavior are out of scope — the skill operates on plain-text patterns only.

## What this skill doesn't do

- **No template generation.** The skill fills user-provided templates; it doesn't generate templates from playbook positions.
- **No clause drafting from scratch.** Structural gaps are flagged; filling them is `/insert-clause` territory.
- **No deal-fact validation.** If you say the term is "300 years" the skill will populate "300 years." Sanity-checking is on the user.
- **No automatic /check-doc run.** Closing line reminds; the skill doesn't chain. Separation of concerns.
- **No contextual playbook lookups.** Field values come from the user or defaults, not from inferred playbook positions. v2 if demand surfaces.
- **No multi-template composition.** v1 fills one template at a time. Composing pieces from multiple templates (e.g., "use this MSA but with the SOW exhibit from that deal") is out of scope.
- **No cross-agreement-type default bleed.** Vendor MSA defaults don't apply to sales agreements and vice versa. Each agreement type has its own defaults block.

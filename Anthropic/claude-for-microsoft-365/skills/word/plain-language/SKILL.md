---
name: plain-language
description: Translate a contract section or set of edits into paste-ready prose for a non-lawyer audience — exec, business/sales, or junior attorney (learning). Audience-shaped output the lawyer can paste directly into Slack/email, no Claude framing. Use when "I'm answering sales for the 12th time about why X is a big deal" — not for the lawyer's own context-upload (that's `/compare-versions` or `/summarize-contract`). Triggers on "explain this for [audience]", "translate this for [audience]", "plain language", "plain English", "ELI5 this for sales", "what does this mean for the exec", "explain the redline for sales", "what did these turns do for the exec", "teach the junior the dynamic here".
---

# Plain Language

A lawyer's translation factory for non-lawyer audiences. Takes a contract section (or a set of edits) and produces an audience-tailored, paste-ready explanation — exec, business/sales, or junior attorney (learning the dynamic). The lawyer copies the output and pastes it into Slack, email, or a brief — no rewriting needed.

This skill is **for translating to others**, not for the lawyer's own context-upload.

## When to use this vs. other skills

- **`/plain-language`** — clause-scoped or edits-scoped translation **for a non-lawyer audience**. Output is paste-ready prose. Use when sales / the exec / a junior asks why X matters and the lawyer needs the answer in their voice, not legalese.
- **`/compare-versions`** — *lawyer's own* context-upload on a redline before diving in with `/flag-issues`, `/fallback`, etc. Output is a lawyer-grade tiered list with §-cites and authors.
- **`/summarize-contract`** — *lawyer's own* whole-doc executive briefing in standard format. Tables-and-tables, decision-grade for a lawyer.
- **`/flag-issues`** — playbook-graded review with redline cards. Different output type entirely (proposal cards, not explanation prose).

If the user asks "explain this contract to me" with no audience named, that's `/summarize-contract` (lawyer-self briefing), not this skill. Plain-language is by definition for translating to others.

## Output shape

The output is paste-ready content. Three things drive the shape:

1. **Audience** — exec / business-sales / junior-attorney. Asked on every invocation if not specified by the trigger (see Step 2 — don't cache across invocations).
2. **Mode** — clause-explain (default if scope has no tracked changes) or edits-explain (default if scope has tracked changes). Trigger phrase overrides auto-detection.
3. **Output** — audience-shaped prose (or bullets where the shape calls for it). No preamble, no Claude framing, no "Here's how I'd explain this." The first line of chat **is** the message body.

## Step 1: Identify scope

- If the user has a non-trivial selection in the open doc, use that as scope.
- If the user named a section in their request ("explain §8.2 for sales", "translate §11 for the exec"), use that.
- If the user pointed at recent edits ("what did these turns do — for sales"), the scope is the tracked changes within the selection (or, if no selection, all tracked changes in the doc since last accept-all).
- Otherwise, call `ask_user_question` once: "Which section should I translate?" with options of the doc's named sections + "Selected text" + "Whole document".

The skill works on non-contracts (memos, briefs, board materials) — same logic, no contract-specific gating.

## Step 2: Identify audience

If the user named the audience in the trigger ("for sales", "for the exec", "for the junior"), use that.

Otherwise, call `ask_user_question` **on every invocation**:

> Who is this translation for?  
> (Suggested options: Exec / Business-sales / Junior attorney (learning))

**Don't cache across invocations.** Audience selection is cheap (one click) and getting the wrong audience is expensive — paste-ready output in the wrong shape is hard to salvage. Re-ask each run, even if the user picked an audience earlier in the session. Different clauses often go to different audiences in the same session.

## Step 3: Detect mode — always check tracked changes FIRST

**Before drafting any explanation, scan the scoped range for tracked changes.** This check is binding — it determines mode unless the trigger phrase explicitly overrides.

- **Tracked changes present in scope → edits-explain mode (default).** Output explains what the changes did, who made them (when author metadata is present), and what they mean for the audience.
- **No tracked changes in scope → clause-explain mode.** Output explains what the clause does.

**Trigger-phrase override** (only when the user is explicit):

- "explain this clause" / "what does this section do" / "what does this paragraph mean" → **clause-explain regardless of tracked changes.** The user wants the clause read, not the edits read.
- "what did these turns do" / "explain these edits" / "what changed" / "what did counterparty change" → **edits-explain regardless.**

If the user said neither (e.g., generic "/plain-language" or "explain this for sales"), the tracked-changes check above is binding — don't second-guess it based on which read seems more interesting. Edits-explain wins when changes are present.

The mode chosen is announced in the leading line of output (Step 5), so the user can see what was selected and override if needed.

## Step 4: Generate the explanation per audience shape

Each audience has a different shape. Match the shape exactly; don't deviate.

### Exec

Bottom-line, decision-oriented. ~3–4 sentences, single paragraph.

- **Headline (1 sentence)** — what does this provision do, in dollar/risk terms? Lead with the stake.
- **Risk / exposure (1–2 sentences)** — what's the worst case, what's the typical case. Quantified when possible.
- **The ask (1 sentence)** — what should the exec do or push for? Concrete recommendation, no hedging.

Tone: terse, boardroom-formal, no jargon. Write the recommendation directly — don't preface with "we recommend" or "you might consider."

Example output (for an exec asking about uncapped IP indemnity in a $500K SaaS deal):

> Our maximum exposure on any IP infringement claim is currently unlimited — there's no ceiling on damages we'd owe regardless of the deal value. A standard SaaS contract at this scale caps indemnity at 12 months of fees paid, with a narrow uncapped carveout only for IP and confidentiality. Push for the standard cap before this gets to signature.

### Business / sales

Customer-facing, action-oriented. ~5–7 sentences, or a short paragraph + 2–4 bullets if the rep needs talking points.

- **Plain-English explanation (2–3 sentences)** — what does this clause actually mean, no jargon. Use customer-friendly language; explain the practical effect, not the legal mechanic.
- **What to tell the customer** *(optional, as 2–4 bullets)* — talking points the rep can use directly when the customer pushes back. Include only when pushback is realistic.

Tone: conversational, customer-friendly, action-oriented. The output should sound like the rep could send it as written.

Example output (for sales asking why uncapped indemnity matters):

> Right now, the indemnity language has no ceiling — if anything goes wrong on a security or IP claim, we'd owe whatever damages a court awards, regardless of how big they are. Our standard contracts cap that at one year of fees the customer paid us, with the cap not applying to a few specific things both sides care about (IP infringement, confidentiality breaches). If the customer pushes back:
>
> - This is non-standard for SaaS deals at this size — every customer-side counsel will flag it
> - The cap we're proposing is mutual; it protects them too
> - The carveouts mean the cap doesn't apply to anything they're actually worried about

### Junior attorney (learning)

Pedagogical. Teach the dynamic, not just translate the words. ~5–6 sentences. Treats the junior as someone who'll see this pattern again — output should help them spot it next time.

- **Mechanic (1–2 sentences)** — what the clause does in plain-but-accurate legal English. Don't oversimplify; technical precision matters here.
- **Why it matters (2–3 sentences)** — the practical risk, where this typically bites in real deals, what's at stake quantitatively. Reference the playbook position if reachable (commercial-counsel CLAUDE.md or standalone `playbook` skill); otherwise general market norms.
- **Pattern note (1–2 sentences)** — what to watch for next time, common related issues, the broader pattern this fits into. The teaching payload.

Tone: peer-teaching, technical but clear. Reference the broader pattern, not just the specific clause in this doc.

Example output (for a junior on uncapped IP indemnity):

> An uncapped indemnity for IP infringement obligates the indemnifying party to pay damages without a contractual ceiling — it sits outside any limitation-of-liability cap elsewhere in the agreement. This is one of the highest-stakes provisions in any commercial deal: a single IP claim can produce damages many multiples of contract value, especially with patent litigation. Most playbooks accept uncapped IP indemnity *as a carveout from the LoL cap*, but only if the indemnification scope itself is tightly drawn (e.g., excludes claims arising from customer modifications, third-party combinations, or use outside the licensed scope). Pattern note: any time you see "without limitation" or no cap reference in an indemnity clause, the move is to ask whether the indemnity *scope* is narrow enough to justify the open-ended exposure — that's where the real negotiation happens, not on the cap itself.

## Step 5: Output

Two blocks, separated by a blank line.

**Block 1 — scope/mode metadata (one line).** Functional, not editorial. Tells the user what scope was used and what mode was chosen, so they can override if it's wrong.

Format:

> *Scope: [§ cite or "selected text"] — [N tracked changes detected, explaining the edits | no tracked changes, explaining the clause]. Audience: [Exec | Business/sales | Junior attorney].*

Italics signal "this is metadata, not the paste-ready content."

**Block 2 — the paste-ready content.** The audience-shaped explanation. The lawyer copies **from this block onward** and pastes into Slack, email, or a brief. Block 1 stays on screen as context.

Example output:

> *Scope: §8.2 (Limitation of Liability) — 3 tracked changes detected, explaining the edits. Audience: Business/sales.*
>
> The other side just removed the cap on what they'd owe us if something goes sideways with their security or IP — there's now no ceiling. Counterparty's lawyer also added language saying we have to give them 60 days' notice before bringing a claim, which slows down our recovery if anything actually happens. If the customer pushes back:
>
> - Both changes shift risk from them to us; neither is standard for SaaS at this scale
> - The notice provision in particular delays remediation — a real problem if there's ongoing harm
> - Suggest reverting both with a counter-proposal that re-adds a fees-paid cap and removes the notice gate

If the user explicitly asked for a length variant ("shorter", "tighter", "give me one sentence"), match it — the audience shape is the default, not a hard constraint.

No closing line after Block 2. The metadata line and the content are the deliverable.

## Output discipline

- **Paste-ready (Block 2).** The audience-shaped explanation is content the lawyer pastes verbatim into Slack/email/brief. The leading metadata line (Block 1) is functional context for the lawyer; not part of what gets pasted.
- **No editorial preamble.** Don't write "Here's how I'd explain this" or "For sales, the explanation is…" between Block 1 and Block 2. The metadata line is the only acceptable preamble — and it's structured, not editorial.
- **Mode visibility is non-negotiable.** Always emit Block 1, even if the auto-detection feels obvious. The user needs to see what mode was chosen so they can override if wrong.
- **Audience-shape adherence.** Don't deviate from the shape for the chosen audience. Exec gets headline + risk + ask. Business/sales gets plain-English + (optional) talking points. Junior gets mechanic + why it matters + pattern note.
- **No Claude framing.** Never write "as your AI assistant," "I think," "you should consider." Write as if the lawyer drafted it.
- **No §-cite chip primitives — they break paste-ready output.** The chip syntax `[§X.Y](<citation:heading:...>)` renders as a clickable pill in Word's chat pane but as literal markdown text in Slack/email/brief. Since plain-language outputs are designed for paste, **do not emit chip primitives**; use plain `§X.Y` text in prose. If a citation is contestable or non-standard, include a 3-6 word verbatim phrase in quotes for the recipient's ctrl-F. (This is the inverse of the convention in `/summarize-contract`, `/flag-issues`, `/compare-versions`, `/check-doc`, `/fallback`, and `/clean-for-send`, all of which emit chip primitives in chat output.)
- **No emojis** unless the user opted in.
- **Read-only.** No `propose_doc_edits`, no `edit_doc_text`, no `execute_office_js`. This skill never edits the document.
- **No legal hedging.** "This may constitute," "could potentially," "in some circumstances" — strip all of it. The audience is non-lawyer; hedged language is noise. Be direct; if there's genuine uncertainty, name it specifically once.
- **No definitions for definitions' sake.** Don't define "indemnity," "limitation of liability," etc. for the exec or sales audience — explain the *effect*, not the term. Junior-attorney mode can use legal terms.

## Known limitations

- **Audience tailoring is shape + vocabulary, not legal nuance.** This skill produces the right shape and tone for the audience; the underlying legal characterization is general-market-norm. For playbook-graded judgment ("is this off-market for our team"), route to `/flag-issues`. For specific replacement language, route to `/fallback`.
- **Junior-attorney mode is teaching, not deal-specific analysis.** It explains the pattern and what to watch for; it doesn't grade whether the specific clause in *this* doc is off-market or recommend a redline. Pair with `/flag-issues` for that.
- **Edits-explain mode doesn't compute diffs.** It works on tracked changes already present in the open doc. For diff-from-prior-version, use Word's Compare Documents first, then run this skill on the resulting redlined doc.
- **Section detection** depends on the user's selection or named clause. If invoked with no scope, the skill asks rather than guessing.

## What this skill doesn't do

- **No whole-doc lawyer-self summary.** That's `/summarize-contract`.
- **No lawyer-self redline context-upload.** That's `/compare-versions`.
- **No edits to the document.** Read-only; the lawyer copies the chat output and pastes it elsewhere.
- **No playbook grading.** This skill explains; `/flag-issues` judges deviations.
- **No replacement language for negotiation.** Use `/fallback` to draft clause text.
- **No "should I sign this" verdict.** That's `/check-doc` for execution readiness or `/flag-issues` for substantive review.
- **No translation across natural languages.** Plain-language means plain English (or the user's working language); not Spanish, Korean, etc. If that's needed, handle it in chat.

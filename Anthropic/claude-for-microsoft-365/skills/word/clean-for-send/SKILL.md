---
name: clean-for-send
description: Produces a send-ready version of the open contract — either a "Company Draft" for the next negotiation turn (tracked changes preserved for counterparty visibility, internal-only comments scrubbed, internal-questions-for-counterparty re-authored as external-facing comments) or a "Clean" copy for execution (all tracked changes accepted, all comments stripped). Run at every turn during negotiation, not just at the end. Output is a send-ready version of the document — saved as a new file alongside the original on platforms that support save-as-new-file, or applied to the open doc with a Save As prompt at the end on Word and other in-place-edit surfaces. Ends with a checklist of what passed, what needs the user and what wasn't checked. Triggers on "prepare to send", "clean for send", "scrub for sending", "company draft", "make a company draft", "send-ready version", "ready to send", "scrub internal comments", "strip internal", "make it clean", "final clean", "for execution", "for the next round".
---

# Clean for Send

Action skill. Produces a send-ready version of the open contract — either a **Company Draft** for the next negotiation turn or a **Clean** copy for execution. On platforms that support save-as-new-file, output is a new file saved next to the original. On Word and other in-place-edit surfaces, the open doc is transformed and the user is prompted to Save As under a new filename at the end — the redlined original is preserved only if the user follows that prompt (see Step 5).

This skill is the action counterpart to `/check-doc`. They run **independently**:

- **`/clean-for-send`** runs at every turn during negotiation (Mode B — Company Draft) and at the end before signature (Mode A — Clean).
- **`/check-doc`** runs as the final pre-signature audit. Read-only.

Don't gate them on each other.

## Output shape

Two outputs per invocation:

1. **A send-ready version of the document** at the target filename (`<original-stem>_<Company>_Draft_<YYYY-MM-DD>.docx` for Mode B, `<original-stem>_clean_<YYYY-MM-DD>.docx` for Mode A). On save-as-new-file platforms, written as a separate file alongside the original. On Word, applied to the open doc with a Save As prompt at the end — the user must Save As to that filename to preserve the redlined original.
2. **A checklist in chat** — what needs the user, what passed and what wasn't checked, and the target filename to Save As under.

On save-as-new-file platforms, the open document is never modified and the redlined original stands as the audit trail. On Word, the open doc is mutated and the user's Save As is what preserves the original — see Step 5 for the Save As prompt and the Cmd/Ctrl+S warning. Where Word saves the file by itself, a copy made before Step 1 preserves the original instead.

## Before Step 1: check whether this file is stored online

With AutoSave on, Word writes each change into the open file as it lands. Step 5's Save As then comes too late: the internal comments are already gone from the redlined original (Mode B), or the redline itself is (Mode A). At every run, before anything else, make one read-only `execute_office_js` call, exactly as written (it returns only true or false; you don't need the file's address):

```javascript
return {
  web: Office.context.platform === "OfficeOnline",
  online: /^https?:|[\\/](onedrive|sharepoint)[^\\/]*[\\/]|\.sharepoint\./i.test(String(Office.context.document.url || "")),
};
```

- **`web` and `online` both false** (a file on this computer) → carry on.
- **This run's own message says that the file open here is a copy; or the chat so far ends with this skill's warning still unanswered, and this run's message is a go-ahead of any kind listed below** → carry on, as after a reply to the warning.
- **Anything else, a failed call included** → change nothing yet, but call `read_untracked_changes` first and put its rows under the warning ("Changes that left no mark", below). That holds even if the user gave a go-ahead in an earlier run, since a chat can outlast the file. It holds too if the run's own message says that a copy is made, that AutoSave is off or that the file is on their computer: they haven't seen the warning in this run. Say only the lines below and those rows, and wait. If the call failed, put this in place of the first two sentences: "I couldn't check where this file is stored. If it's online, Word saves every change as I make it, and cleaning it here would overwrite your redlined original."

> ⚠️ This file looks to be stored online, where Word normally saves every change as I make it. Cleaning it here would overwrite your redlined original. First make a copy (**File → Save a Copy**; in Word for the web, **File → Create a Copy** or **Save As**), open the copy, and ask me again there, saying that it's the copy. In desktop Word you can instead make sure that the **AutoSave** switch (top left) is off, and tell me. If this is already the copy you mean to send, or you want it cleaned here anyway, say so and I'll go ahead. To see earlier versions in OneDrive or SharePoint, click the file's name at the top of the window, then **Version History**.

**Take the user's word.** Go ahead after any reply that says a copy is made or is open, that AutoSave is off, that the file is on their computer, or to go on: "I've made a copy", "the copy is open", "done" and "go ahead" all count. Don't ask which file is open, and don't ask them to check anything. Unless they said that the file open here is the copy, start that one reply with: "I'll work in the file that's open in this window." The answer holds for this run only.

A bare "ok", "yes" or "thanks", a question, "no", "wait", "I'll make a copy" or a reply about something else is no go-ahead. Answer it, change nothing, and say in one line that you're still waiting for their answer to the warning. Unless they ask what you need, don't list replies that would start you.

## Step 1: Mode selection

Always ask via `ask_user_question` unless the trigger phrase is unambiguous:

> What kind of send-ready version?
> - **Company Draft (every-turn)** — preserve tracked changes (counterparty needs to see what changed), scrub internal-only commentary, route internal-questions-for-counterparty as external comments. Output: `<original>_<Company>_Draft_<Date>.docx`.
> - **Clean (pre-signature)** — accept all tracked changes, delete all comments. Output: `<original>_clean_<Date>.docx`.

Trigger-phrase shortcuts (skip the ask):

- "company draft" / "for the next round" / "scrub for sending" → **Mode B**
- "clean for execution" / "final clean" / "make it clean" / "for signing" → **Mode A**

Generic triggers ("/clean-for-send", "prepare to send", "scrub the doc") → ask.

## The parts outside the main text

Headers, footers, footnotes, endnotes and text boxes hold tracked changes too. So each scan for tracked changes here is a call to `read_changes_outside_main_text`, which lists those parts' changes and sums up the main text's in `mainText`. All its authors join Step 2's list, with those in `<doc_state>`, and in Mode B its deletions get Step 3's check (`insertedBy` settles it). Rows counted in `more`, or whose `kind` starts with a capital, count in Step 3's `I couldn't read N tracked changes`.

Word's own list of the main text's changes, in `<doc_state>` or from `getTrackedChanges()`, can leave some out with no sign, so it never shows that there are none. Use Word's counts where you say how many will be accepted or kept, since `mainText` also counts paragraph marks. Only if `mainText` is missing, list the main text's changes in a script, loading `items/author` and `items/date` alone: loading `type` can fail where text was moved. The main text then counts as an `unchecked` part, unless Step 3's script reads its XML.

For `unchecked` parts (all, if the call fails), say before you change anything (Step 3a, Step 4's summary): "⚠️ I couldn't check the `<parts>`: look there for tracked changes, with All Markup showing, before you send."

## Changes that left no mark

A change made with Track Changes off leaves no mark in the document. The counterparty can't see it, and no scan for tracked changes finds it. In a redline that both sides rely on, that is the change most likely to be taken for bad faith. So at every run, in both modes, call `read_untracked_changes` right after the check of where the file is stored, before anything else. It lists what you changed in this chat that left no tracked change.

- **Name every row wherever the run first speaks to the user, before you change anything, and again in the report:** the clause, the old words and the new ones. That includes the warning about a file stored online (the list belongs to this chat, and won't follow the user to a copy opened elsewhere) and the endings of Step 2's edge cases: a document with no marks at all may be one whose every change went in untracked, so never say "Nothing to clean" without these rows.
- **A script's row has no words.** Say what the script was for and where it wrote, from its `explanation` and `code`. For "may have changed words", say that you can't tell whether it changed any. For "changed formatting", one line will do, unless the code hides, strikes or recolours words: then say which. For "accepted or rejected tracked changes", say that those changes no longer show as tracked. For a row with `outcome: "not known"`, say that you can't tell whether it went in or was tracked. For a "suggestion that failed part of the way", say that part of it may be in the clause and that you can't tell whether it was tracked.
- **If there are many rows, group them** by clause or by what they were for, with a count, and offer the full list. If `more` is there, call again with `skip` until you have read them all.
- **Leave them as they are.** Offer to redo any written words as a tracked change, and let the user decide. A row stays in the list after that, so check the clause before you repeat it.
- **Say what the list can't know, even when it's empty** (except in the report, whose **Not checked** list covers this): "I can only vouch for the edits of mine that this chat recorded. To catch anything typed by hand or changed elsewhere, compare this file with the last version you exchanged (**Review → Compare**, in desktop Word)."
- **If the call fails, say so:** "⚠️ I couldn't check whether my edits in this chat left tracked changes. Compare this file with the last version you exchanged (**Review → Compare**, in desktop Word) before you send."

## Asking for approval

Step 3a and Step 4 each show a list for the user to approve. **End your turn on the list, with no tool call after it, and ask in chat.** The user may never see text that you write before calling `ask_user_question` or any other tool. If something this skill has you say appeared only in such text, repeat it with the list.

- **Their reply continues this run.** Don't repeat the warning about a file stored online, or your earlier questions. But if a note since the list says "This chat was reopened", another file may be open: start a new run, from the check before Step 1.
- **Change nothing until they approve the list.** Here a bare "yes" or "ok" does. A question, a reply about something else, or a go-ahead given before they saw the list doesn't: answer it, and end by asking for approval again. On a "no", stop.
- **If `<doc_state>` shows that the tracked changes or comments changed while you waited,** scan again, show the new list and ask again.
- **Once they approve, and before the run's first change,** call `check_before_send`, if you have it, with the `mode` (Step 6) and `stage: "before_cleaning"`, once in every run, and wait for its result. It notes the wording, so that Step 6 can tell whether the clean-up lost any.

## Step 2: Identify internal vs external authors

Comments and tracked changes carry author metadata. The skill needs to differentiate "internal" (your team) from "external" (counterparty, their lawyers, third parties).

**Two-stage detection.**

**Stage 2A — Pull from playbook (if reachable) AND scan the doc.** Check commercial-counsel CLAUDE.md (or standalone `playbook` skill) for an `Internal authors` or `Your team` section. If filled, use it as the **baseline** classification — but do NOT skip the doc scan. Always scan the open doc for distinct authors on tracked changes and comments (where it has footnotes or endnotes, also each note's `body.getComments()`, here and wherever comments are read or deleted; a comment may be in two lists, so count and delete each `id` once), then intersect:

- **Authors in the playbook list** → auto-classify as internal.
- **Authors NOT in the playbook list** → surface for user classification. Do not auto-classify as external — the playbook list is a whitelist, and whitelists drift (people join the team mid-deal, leave the firm, change names, or get loaned in from co-counsel).

If any authors are unknown to the playbook, surface them as a numbered prose-list in chat (multi-select, so `ask_user_question` doesn't fit — see Input convention):

```
Found N authors in this doc who aren't in your playbook's `Internal authors` list:

1. Susan O'Connell
2. David Wong
3. Jane Doe

Which are internal (your team)? Reply with the numbers of those who are internal — e.g., "1, 3". Anyone unlisted → external.
```

If all authors are accounted for by the playbook (no unknowns), proceed without asking.

**Why this is mandatory, not optional.** The earlier "playbook filled → skip doc scan → treat everyone-not-in-list as external" pattern was a structural leak path: an internal author missing from the playbook list (Susan from co-counsel; new associate not yet added; departed teammate not yet removed) would have their commentary preserved in Mode B and ship to opposing counsel. The doc-scan + unknown-author confirmation closes that path at the cost of one ask per unknown author per doc (cached for subsequent invocations on the same doc).

**Stage 2B — Scan-and-checkoff fallback (no usable playbook list).** If no playbook list exists (commercial-counsel not installed, `Internal authors` section absent, and no standalone `playbook` skill reachable), **or** the section exists but is empty or still contains the setup template's placeholder text (treat as not configured — same rule as `/draft-from-template` Step 2B), scan the open doc for all distinct authors and surface every one as a numbered prose-list in chat (multi-select):

```
This doc has N authors on tracked changes and comments:

1. Bob Lee
2. Carl Jones
3. Susan O'Connell
4. David Wong (Vendor)
5. Jane Doe (Vendor Counsel)

Which are internal (your team)? Reply with the numbers of those who are internal — e.g., "1, 2, 3". Anyone unlisted → external.
```

Anyone the user lists → internal. Everyone else → external.

**Caching.** Cache the internal-author selection per-doc, per-session — don't re-ask on subsequent `/clean-for-send` invocations on the same open doc. Re-ask if the user opens a different doc or starts a new session.

**Edge cases:**

- **Single author in the doc** → ask once via `ask_user_question`: "You're the only author on the comments here — is this you (or someone on your team)?" with two options: "Yes — me/my team" or "No — they're external." Cache the answer per-doc, per-session.
  - On **Yes** → treat the single author as internal and run Step 3 normally. Step 3's content-aware detection picks up the internal-strategy commentary (TODOs, Qs-for-self, push-to / walk-back / "this is bad" framing) for stripping and the questions-for-counterparty for conversion. **This closes the leak path** where a solo practitioner's own TODO comments ("ask client about auto-renewal," "push to fees-paid-12mo cap") would otherwise ship to opposing counsel under the old "single author = no scrubbing" rule.
  - On **No** → external author with no internal commentary to scrub. This is usually an error case (the user is running `/clean-for-send` on a doc they didn't author comments on — they probably meant to run a different skill, or they're prepping a doc for a side they're not actually on). In **Mode B**: nothing to clean — go straight to Step 6's checklist, with "Nothing internal to scrub, so I changed nothing." for what was done. Don't save a copy or run the Save-As flow; a Company Draft with no changes is byte-identical to the original (same rule as the zero-authors case below). In **Mode A**: fall through to Step 4 normally (nothing internal to scrub, but accept-all + delete-all still applies to the external author's tracked changes and comments). Don't take the user down the rabbit hole.
- **Zero authors detected** (no comments, no tracked changes) → nothing to clean in either mode. Go straight to Step 6's checklist, with "I found no comments or tracked changes to clean, so I changed nothing." for what was done. Add "in the parts I could read" if one is `unchecked`. Don't save a copy and don't run the Save-As flow; there were no mutations, so a Save-As prompt would offer a byte-identical file.

## Step 3: Mode B — Company Draft (every-turn)

(Mode A skips this step.)

**Tracked changes:** leave **untouched**, after the one check below. Mode B preserves them — counterparty needs to see what changed during the user's turn.

**Check for back-and-forth on the user's own side.** Words that one internal author inserted and another internal author then struck may never have reached the counterparty. Left as tracked changes, they show the other side a position the user's team dropped: a colleague's $2M liability cap, struck and replaced with $5M, still reads "$2M" in the redline. Check every deletion by an internal author for this.

- **In the main text, `mainText.struckInsertions` settles it.** Every pair whose `insertedBy` and `struckBy` are both internal is the team's own back-and-forth, even where they are the same name. Find each place's clause by its `paragraph`. Words marked `movedHere` were moved by `insertedBy` and may be older wording: say so. A struck picture, symbol or note counts too, here and in the script below, and reads as `[picture]` or the like.
- **If `mainText` is missing, or such a pair has `more` or a place marked `cut`,** read `body.getOoxml()` in one script. Struck words are the `<w:delText>` in a `<w:del>`, and they are the team's own back-and-forth when that sits inside a `<w:ins>`, or a `<w:moveTo>` (moved words, as above), and both are by internal authors. Return only their authors, dates, struck words and paragraph's first words, never the XML, which runs to megabytes, or the words of a run marked `<w:vanish/>`, which are hidden text. Don't choose paragraphs by Word's list. If the XML names an author who isn't in Step 2's list, ask whether they're internal.
- **Tell the user of each one in Step 3a, and change nothing:** the clause, who inserted and when, who struck and when, and the struck words. If you haven't read a date, say that it's unknown. If the insertion is older than the counterparty's last change, say that they may already have seen it. To take the struck words out, the user accepts that deletion in Word's Review tab before sending.
- **If you couldn't read every change, say so** in Step 3a, and in the report unless its **Not checked** list already does: "I couldn't read N tracked changes, so check the redline for words your own team struck before you send." If that script fails, or its XML has no tracked changes though Word lists some, say "the main text's" in place of N. Saying nothing reads as "none found".

**Comments:** sort into three buckets.

- **Internal author + internal commentary** → mark for **deletion**.
- **Internal author + question for counterparty** → mark for **conversion** (re-author + clean wording).
- **External author** → leave **untouched**.

**Content-aware comment classification.** Each internal-author comment gets classified by **content**, not just author identity. Author identity says "this comment is from someone on our side"; content says "what is this comment actually doing." An internal author can leave both internal-strategy comments (strip) and questions-for-counterparty (convert), and a single comment can sometimes be ambiguous. The signals below are heuristics, not bright-line rules — surface ambiguous cases via Step 3a's flag-and-ask.

Three buckets:

**Bucket 1 — Internal strategy** (→ mark for strip; high confidence cases skip Step 3a confirmation and go straight to Step 3b):

- *Explicit self-directed markers:* "TODO," "Q for me," "Note to self," "FYI me," "@me," "self-Q," "check on...", "circle back on..."
- *Strategy / negotiation framing:* "push to...", "counter at...", "walk-back," "fallback," "this is bad (for us)," "this is good for us," "watch for...", "be ready for...", "they'll claw on...", "if they push back...", "concession," "bottom line is...", "[counterparty name] is sandbagging," "they're stretching"
- *Self-directed verifications or callbacks:* "did we close on...?", "check the [other deal] file," "verify with [internal name]," "ask [internal teammate]," "remind me to..."
- *First-person plural directing internal action:* "we should...", "we need to ask [internal name]...", "let's flag this with the partner," "let's caucus on this"
- *Reactions and assessments* — read-only commentary the user would never say to opposing counsel: "ugh," "lol," "no way," "agree this is bad," "this is rich coming from them"

**Bucket 2 — Question for counterparty** (→ mark for conversion; flag-and-ask in Step 3a):

- *Outward-directed phrases:* "ask counterparty," "ask vendor," "open Q for them," "we should ask [them]," "let's flag for [counterparty name]," "outstanding for them," "TBD for them," "for [counterparty]"
- *Imperative tone or question directed outward at the counterparty*
- *@-mentions of counterparty entities or counterparty counsel*

**Bucket 3 — Ambiguous** (→ flag for user review in Step 3a with proposed classification):

- *Mixed-signal comments* — strategy framing AND outward-directed phrasing in the same comment ("push them to accept this — we can argue X if they don't")
- *No strong signals in either bucket* — a bare clarifying remark, an unclassifiable note
- *Counterparty-named but read-only* — "Bob from vendor will push on this" (about counterparty but not directed at counterparty — strategy framing, leans bucket 1)

**Default classification for ambiguous comments: strip (bucket 1).** Failure-mode reasoning — leaving an internal-strategy comment in the file ships negotiating posture to opposing counsel. Stripping a comment that could have been a question-for-counterparty means the user has to manually re-add a question to the next-round draft. The first failure is catastrophic; the second is annoying. Default to strip; user can override in Step 3a.

**Step 3a — Flag-and-ask for conversions and ambiguous comments.** Before mutating anything, surface four things in chat:

1. **Conversion candidates** (bucket 2 — high-confidence questions-for-counterparty) — with proposed conversion (re-authored + cleaned wording).
2. **Ambiguous candidates** (bucket 3 — insufficient signal to classify confidently) — with the proposed default classification (strip) and an option to convert (with proposed wording) or skip.
3. **Struck internal wording** (the tracked-changes check above) — for the user to know of; there is nothing to confirm.
4. **Changes that left no mark** (the section above), if you haven't named them yet in this run.

**High-confidence internal-strategy comments (bucket 1) are NOT surfaced here** — they go straight to Step 3b strip. Showing them would add friction without information value: the user already approved that this author is internal in Step 2, and the content signals are strong enough (explicit TODO markers, strategy framing) that asking again would be theater.

Example format:

```
Found 3 internal comments that look like questions for counterparty:

1. [§6.2](<citation:heading:6.2>) [Bob Lee]: "Should we ask if they accept narrower scope here?"
   → Convert to: [§6.2](<citation:heading:6.2>) [Acme Counsel]: "Could you confirm the scope here is intended to cover X but not Y?"

2. [§11.3](<citation:heading:11.3>) [Carl Jones]: "Open Q for vendor: do they need 12mo term assist or is 6mo OK?"
   → Convert to: [§11.3](<citation:heading:11.3>) [Acme Counsel]: "We're flexible on the termination assistance period — does 6mo work, or do you need 12mo?"

3. [§14.1](<citation:heading:14.1>) [Abe Smith]: "Vendor proposed Delaware; is California acceptable?"
   → Convert to: [§14.1](<citation:heading:14.1>) [Acme Counsel]: "We'd prefer California venue — is that workable for you?"

Apply all as proposed? Or tell me by number which to reword, or to delete instead.
```

End your turn there ("Asking for approval", above). A reply that gives the exact new words for some items, or drops some, approves the list with those edits. A reply that leaves the words to you ("make 3 shorter") approves nothing: end your turn on the revised list, and ask again.

**Conversion mechanics.** When a conversion is applied:

- **Re-author** as `<Company> Counsel` (or the lawyer's name from CLAUDE.md `Your team` if the field specifies who signs out external comments). In environments where comment author is set automatically and isn't programmatically configurable (Word add-in / Office.js), the practical mechanic is to **delete the original comment and insert a new comment anchored to the same range, with `<Company> Counsel:` as the first line of the comment body**. The Word author field will show the active user; the body prefix carries the attribution. This is the documented v1 behavior — note it in the report.
- **Where the Word add-in marks your comments (the system prompt says whether it does), every comment that you write or rewrite starts with `[Suggested by Claude]`.** The add-in puts it there, not Word, and you can't leave it off or take it off. So a converted comment, and any earlier comment of yours that stays, would go to the counterparty with that tag. Only the user can remove it: by deleting those words from the comment in Word, or, for a comment that you added in this chat, with **Remove tag** on its row in the chat. Say so in Step 3a, and list every comment and reply that still has the tag in the report (Step 6), from a fresh read of the comments.
- **Update the comment body** to the cleaned wording the user confirmed.
- **Preserve the comment range** (which text the comment is anchored to in the doc).

**Step 3b — Strip internal comments.** Delete all comments authored by internal authors that aren't being converted. Don't ask per-comment — the user already decided who's internal in Step 2 and which comments to convert in Step 3a. The remaining internal comments are by definition "internal commentary that doesn't need to go out."

**Reply chains — walk every reply independently.** Word supports comment reply threads. **Classify each reply by its own author and content, not by the parent's classification.** This closes the structural leak where an internal author's reply inside a counterparty-authored thread (the natural case: counterparty's counsel posts a clarifying question, an internal teammate replies in the same thread with strategy or a TODO) would otherwise ship unredacted to opposing counsel.

For each reply in each thread, apply Step 3's three-bucket classification (internal strategy / question for counterparty / ambiguous) independently of the parent. Result:

- **Internal author + internal strategy** → strip the reply only. Leave the rest of the thread intact, including the parent and any external replies in the same thread.
- **Internal author + question for counterparty** → flag for conversion in Step 3a (re-author + cleaned wording). The converted reply replaces the original in the thread.
- **Internal author + ambiguous** → flag for user review in Step 3a, default to strip.
- **External author** → leave the reply untouched.

Parent-comment handling:

- **Parent is internal-author internal strategy (being stripped)** → strip the parent. Internal-author replies in that thread are handled by the per-reply classification above (strategy replies strip, questions-for-counterparty convert, ambiguous default to strip). External-author replies in the thread are detached and surfaced to the user for a one-line decision ("This external reply was attached to an internal comment being stripped — preserve as standalone, or delete?"). Rare case; flag in chat.
- **Parent is internal-author question-for-counterparty (being converted)** → attach the conversion-rewrite to the parent's range. Per-reply classification applies to every reply.
- **Parent is external** → preserve the parent. Per-reply classification applies to every reply.

**An external parent does NOT shield internal replies.** The rule that's most easily forgotten and most catastrophic to forget. The whole point of v1 reply-chain handling is to enforce this — write it down, test it explicitly with a doc where counterparty's counsel posts a question and an internal teammate replies with strategy.

## Step 4: Mode A — Clean (pre-signature)

(Mode B skips this step.)

**Tracked changes:** accept all (`getTrackedChanges().acceptAll()`), in the main text and in each body that the tool returned, with its `alsoSections`.

**Comments:** delete all (no author filtering — Mode A is for execution; all commentary goes).

**Pre-flight summary in chat before executing:**

```
Mode A — Clean. Will:
- Accept 23 tracked changes (Vendor Counsel: 12, Acme Counsel: 11)
- Delete 8 comments (5 internal, 3 external)
- ⚠️ 1 change that I made in this chat was never tracked: [§3.1](<citation:heading:3.1>) "5%" → "2%"
- Output: <original-stem>_clean_2026-05-05.docx

Proceed?
```

End your turn there ("Asking for approval", above).

Once the user approves, execute the accept-all + delete-all in one call with one final sync, comments first and the main text last. If its approval card is declined, nothing changed: say so and stop.

After it returns, failed or not, run Step 6's check. If it finds tracked changes or comments left, one more scan, accept call and check is fine. The report goes by the last check. Then save the new file.

## Step 5: Save the new file

**File naming:**

- Mode A: `<original-stem>_clean_<YYYY-MM-DD>.docx`
- Mode B: `<original-stem>_<Company>_Draft_<YYYY-MM-DD>.docx`

**`<Company>`:** comes from CLAUDE.md `Your Company Name` field. If not configured, ask once per session in chat (free-text reply — no `ask_user_question` tool call, per the Input convention): *"What's your company name? I'll use it in the filename for Company Draft outputs this session — e.g., 'Acme'."* Cache the answer; reusable across all `/clean-for-send` invocations in the session. Drop entity suffixes ("Inc.", "LLC.", ", LP") for filename-friendliness; the user can override if they want them.

**`<YYYY-MM-DD>`:** today's date in ISO format. Sortable, locale-neutral.

**Path:** save next to the original document (same folder). The open document path is reachable via `<doc_state>` (or however the active doc's filesystem location is surfaced).

**Collision handling.** If a file with the same name already exists (same date, same company), append `_v2`, `_v3`, etc. Don't overwrite.

**Platform assumption.** This skill assumes save-as-new-file is supported as a platform primitive — the agent writes the cleaned content to a new file at the target path without touching the open doc.

**On Word, what the check before Step 1 found, and what the user answered, decide what you say here. The first of these that fits applies:**

- **Both false at the check, or it returned `web: false` and the user says that AutoSave is off** → the save-as fallback below, which is written for a file where nothing is saved until the user saves. "It's on my computer" is not this case: Word saves a synced folder's files by itself too.
- **The user says that the file open here is the copy** → no script. The report's line about saving reads `Cleaned in this copy.`
- **Any other answer** ("I've made a copy" or "the copy is open", which don't say which file is open here; "it's on my computer"; "go ahead"; "AutoSave is off" in Word for the web or after a failed check) → no script. The report's line about saving reads `Cleaned in this file.`, then: "If this is your copy, your original is untouched. ⚠️ If it's the original, Word has probably saved these changes into it as I made them. To get the redlined version back, first keep this cleaned one: **File → Save a Copy** as `<target filename>` (in Word for the web, **File → Create a Copy** or **Save As**). Then, in the original file (open it again if Word has moved you to the copy), click its name at the top of the window, open **Version History**, and restore the version from before this clean-up; it should be there. In desktop Word, if AutoSave was off after all, nothing is saved yet: use **File → Save As**, and **don't hit Cmd/Ctrl+S first**."

The rest of this step is for the first case only.

**Save-as fallback (when no save-as primitive is available).** If only in-place mutation is supported (e.g., Word add-in environments where the agent can't write a new file alongside the open doc), the skill runs the mutations on the open document directly and prompts the user to Save As **at the end, after all edits land**. Don't gate the work on a user action mid-flow.

**Order is mandatory: mutate first, prompt to Save-As at the end.** Do **not** ask the user to Save-As before running the mutations. The reflexive instinct to "preserve the original by Save-As-ing first" produces a worse UX (the user has to do an action mid-flow before they've seen what's being applied) and isn't materially safer — the post-mutation Save-As prompt with the Cmd/Ctrl+S warning achieves the same audit-trail outcome. If the user reflexively Cmd/Ctrl+S's during the mutation phase before the agent has finished, they overwrite the original anyway, so a pre-mutation Save-As doesn't actually solve the problem.

Use this exact script in the post-report block:

> ⚠️ I can't save a separate copy from inside the add-in. The changes are now applied to this document. To preserve your redlined original as an audit trail, **File → Save As → `<target filename>`** before saving anything. **Don't hit Cmd/Ctrl+S on this document before you Save As, or you'll overwrite the redlined original.**

Wherever you use this script, the Cmd/Ctrl+S warning is non-optional — surface it inline, bolded, not as a footnote.

## Step 6: Check and report

After the run's last change has returned, call `check_before_send` with the mode (`"company_draft"` for Mode B, `"clean"` for Mode A), the external authors from Step 2, and `stage: "after_cleaning"`. Use `stage: "check_only"` if this run changed nothing, or when the user has fixed something and asks you to check again.

The report is its result, in this order, with nothing before it:

1. `verdict`, in bold.
2. One line on what you did.
3. **Needs you**, **Passed** and **Not checked**: one bullet for each entry, in the tool's words and order. Leave out an empty heading.
4. What Step 5 gives about saving, if you changed anything.

```
**⚠️ 3 things to look at before you send**
Company Draft: I removed 12 internal comments. The other side's 8 comments and the tracked changes are untouched.

**Needs you**
- The redline shows wording that your team added and then struck, in 1 place: "$2M" in [§9.2](<citation:heading:9.2>). Accept that deletion in Word's Review tab if it shouldn't go out.
- Hidden text in 1 place: [§11.2](<citation:heading:11.2>). To see it, turn on **Home → ¶** in desktop Word.
- The file's properties will go out with it: author "Bob Lee", title "Globex MSA". Clear them in **File → Info** (on a Mac, **File → Properties**).

**Passed**
- The clean-up didn't lose or change any words in the main text
- This chat didn't record any untracked edits of mine
- No comments from your team

**Not checked**
- Whether the clean-up lost words in headers, footers, notes or text boxes
- White or tiny text, and untracked edits made by hand or in another chat (Review → Compare, in desktop Word, finds such edits)
- Placeholders such as [Name], cross-references and signature blocks (/check-doc checks these)
```

**Never add a line to Passed, drop an entry, or move one to another heading.** If you know of a problem that the tool didn't list, add it under Needs you and make the verdict a ⚠️ that counts it. Under Needs you, give each finding's place from its `items` (as a clause chip in the main text), say how many `more` there are, and give the one thing to do:

- **Changed wording** → quote `was` and `now`, if given. Unless the user made that change themselves, they shouldn't send this file: they undo in Word, or go back to the redlined original. Don't repair it unasked.
- **Changes of yours that may have left no mark** → name them, as "Changes that left no mark" says.
- **Tracked changes or comments left, in Mode A** → say that the document isn't clean yet, and don't call it cleaned anywhere. They accept or delete these in Word's Review tab.
- **Comments from the team, in Mode B** → say which are the conversions that they approved, and offer to delete the rest. For any that start with "[Suggested by Claude]", say that you can't take the tag off: they delete it in Word, or press **Remove tag** on the comment's row in this chat.
- **Hidden text** → say only where it is. You weren't given its words: don't read them unless the user asks, and don't guess who put it there or why.
- **Blanks** → quote each. Don't guess what belongs there.
- **The file's properties** → list them. The user clears them in desktop Word; don't try to in a script.

If you don't have `check_before_send`, or it fails, read the comments and run the scan again, and report what they show under the same headings. The verdict then gives the number of things to look at, if any, and says that some checks couldn't run: never ✅. Not checked has the example's lines, and also hidden text, the file's properties and whether any wording was lost.

After Mode A, close with: "Run /check-doc on the clean copy to check cross-references, defined terms and signature blocks."

## Output discipline

- **Always pre-flight summary before mutating.** The skill is destructive (writes a new file or mutates the open doc with deletions/conversions); user must confirm before anything is applied.
- **Preserve the original as the audit trail.** On platforms with a save-as-new-file primitive, the skill writes a new file alongside the original and the open doc is never modified. On Word, the open doc is mutated and, where Step 5 uses its script, the user must follow that Save As prompt (with the Cmd/Ctrl+S warning) to preserve the redlined original.
- **Internal-author selection cached per-doc-per-session;** conversion confirmations cached per-invocation only (wording should be reviewed each round).
- **Read fresh on each invocation.** Comments and tracked changes change turn-to-turn — don't reuse a prior scan.
- **Heuristic detection is flag-and-ask, never silent auto-convert.** The lawyer needs eyes on what's being sent out. Friction here is intentional.
- **Input convention — `ask_user_question` for single-select ≤4 options; numbered prose-list in chat for multi-select or >4 options.** The approvals in Step 3a and Step 4 are always asked in chat. The tool is hard-capped at 4 single-select options. Overflow uses a numbered list with explicit reply instructions: *"Reply with the numbers of [matching the question] — e.g., '1, 3, 5'"* for multi-select; *"Reply with the number of [matching the question]"* for single-select-many. Free-text input (company name, custom field values, unlisted clause types) asks in chat and accepts a free-text reply without invoking the tool.
- **§-reference chips in chat output.** When the model emits section references to the user in any chat block (the report, conversion proposals, pre-flight summaries), emit each §-citation as a chip primitive: `[§6.2](<citation:heading:6.2>)`. The text before `]` is the display string; the part inside `<citation:heading:…>` is the clause NUMBER. The chip becomes a clickable pill that scrolls Word to the clause. The angle brackets around `citation:heading:…` are required for the chip to render — without them it stays plain text. The model emits this explicitly — there is no auto-linkify. For a clause with no number, or one that isn't all digits (IV.2, A.1), target its heading title.

## Known limitations

- **Comment-conversion detection is heuristic.** The skill flags candidates based on phrases and tone; the user makes the final call on what gets converted and how it's worded. Some genuine internal-only commentary may be flagged (false positive); some real questions-for-counterparty may not be detected (false negative). The flag-and-ask UX is the safety net — review the list, edit or skip as needed.
- **Internal-author detection depends on configuration or user input.** No way to infer team affiliation from author name alone. CLAUDE.md is the canonical source; user-checkoff is the fallback. If author metadata is missing or ambiguous on individual comments/changes, those entries can't be classified — surface them in chat and let the user decide.
- **Comment reply chains** are walked reply-by-reply, with each reply classified independently by its own author and content (not by the parent's classification). This closes a structural leak that would otherwise let internal-author replies inside counterparty-authored threads ship to opposing counsel. The rare edge case — external replies attached to an internal parent being stripped — surfaces to the user for a one-line preserve-or-delete decision.
- **Changes that left no mark are known only from this chat's own record.** `read_untracked_changes` lists the writes that the add-in could record here, and a script's write can be missed. It knows nothing of what a person typed with Track Changes off, of another chat, of a chat from before the record was kept, or of an earlier draft, and a script's row can't name the words that it changed. Desktop Word's **Review → Compare** against the last exchanged version is the only full check.
- **Hidden text and the file's properties are reported, not removed.** Custom XML, embedded files and who saved the file last aren't read. The wording check covers the main text and its tables only.
- **Save-as primitive** is assumed available as a platform capability. When not available (Word add-in environments), the skill mutates the open doc and prompts the user to Save As at the end — workable but the user must avoid an instinctive Cmd/Ctrl+S before the rename, or they overwrite the redlined original. The check before Step 1 reads the file's address from when this pane opened, not the AutoSave switch: it also stops for an online file whose AutoSave is off, and for a local file under a folder whose name starts with OneDrive or SharePoint. It misses a file moved online since the pane opened, and a library synced to a folder that isn't so named. The user's word is taken, so someone who says that they made a copy while still in the original overwrites it.
- **Comment re-author is best-effort.** When converting an internal-question-for-counterparty to an external-facing comment, the converted comment inherits whatever Word's user name is set to (File → Options → General → User name) — not the `<Company> Counsel` voice the spec calls for. This is a platform constraint of the Word add-in API: comment author is set automatically at creation and isn't configurable from the add-in. For solo or small-team practice this is usually fine — counterparty knows who you are. Workaround for teams that standardize on a single external-facing voice: change Word's user name to "`<Company>` Counsel" before running, then change back. A proper fix (post-export OOXML rewrite of `w:author` on the converted comment) is out of scope for v1.

## What this skill doesn't do

- **No structural audit.** Cross-references, defined terms, signature blocks, numbering — that's `/check-doc`. /clean-for-send only handles cleanup mechanics (tracked changes + comments). Run /check-doc after Mode A to verify the clean copy is signing-ready.
- **No selective tracked-changes acceptance.** Mode A accepts all; Mode B accepts none. No "accept by author," "accept by section," or "accept by tier" mode in v1. If the user wants partial accepts, they do it manually in Word's Review tab before running /clean-for-send.
- **No e-signature routing.** That's a future skill (or commercial-counsel's `signature-request`).
- **No rollback of its own.** To undo /clean-for-send's output, the user re-runs from the redlined original they kept, or restores it from Word's Version History if Word saved over it. The skill doesn't track its own history.
- **No playbook grading.** This skill performs cleanup; it doesn't judge whether the doc's substantive provisions are off-market. For that, `/flag-issues`.
- **No conversion of external comments.** External authors' comments are always preserved as-is. The skill doesn't re-author or rewrite anything from counterparty.

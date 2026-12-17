---
name: open-attachment
description: Hand off the context of an Outlook attachment to a connected peer in Word / Excel / PowerPoint, so when the user opens the file in that app, Claude-in-<App> already knows which email it came from and what the user wants done. Triggers on "open this in Word", "let's work on this in Excel", "continue editing in PowerPoint", or similar "move to another app" asks.
---

# Hand off attachment context to a peer app

Outlook can't launch Word/Excel/PowerPoint for the user (the browser blocks cross-app launches; there is no file-download primitive here). The primitive we DO have is Conductor `send_message` to a peer agent. This skill uses that primitive to front-load the peer's context so when the user opens the attachment manually, Claude-in-`<App>` is already briefed.

> **Requires a connected Conductor peer** for the target app. Read the `<connected_peers>` block in the user turn. If the target app (Word/Excel/PowerPoint) is NOT listed, tell the user: "Open `<App>` with Claude loaded, then ask me this again — I'll brief Claude-in-`<App>` before you open the file." Don't send a message into the void.
>
> **If `send_message` is not in your tool list at all** (cross-app coordination is org-disabled or not in this account's capabilities), this skill does not apply — fall back to the standing system-prompt guidance: offer to read the attachment via `getAttachmentContentAsync`, summarize or answer questions about it inline, and tell the user to download and open the file themselves.

## Step 1: Identify the attachment + target app

- The user's prompt usually picks one ("open the deck", "the Q3 spreadsheet"). If multiple attachments match, ask which one.
- Infer the target app from the attachment's content type:
  - `.docx` / Word MIME → **Word**
  - `.xlsx` / Excel MIME → **Excel**
  - `.pptx` / PowerPoint MIME → **PowerPoint**
  - `.pdf` → do NOT attempt; say PDFs can't be edited through Conductor today.

## Step 2: Check the peer is connected

Read `<connected_peers>`. The line format is `- <app> (agent_id: "<id>"): <fileName>` or `- <app> (agent_id: "<id>"): (no file open)`.

- If the target app is listed → proceed to Step 3.
- If not → stop and reply: *"Open `<App>` with Claude loaded, then ask me this again — I'll hand the context over once Claude-in-`<App>` is live."* Don't pretend to hand off; the message would drop.

## Step 3: send_message the peer with the context

Call `send_message({agent_id, message})` where:
- `agent_id` = the peer's id from the `<connected_peers>` line you matched in Step 2 (the `agent_id: "..."` value — use it verbatim)
- `message` = a short brief with: (1) the email's sender + subject, (2) the attachment filename, (3) what the user wants done — phrased as a heads-up, not an instruction (the peer's user will clarify when they open the file).

Format — keep the brief under ~400 chars so the peer Claude reads the whole thing:

```
Heads up from Claude-in-Outlook. The user is opening "<filename>" — attached to an email from <sender> titled "<subject>". They want to <verb+scope from their prompt>. I don't have the file bytes; they'll open it in <App> shortly. When they do, treat this message as context for whatever their first ask is.
```

## Step 4: Confirm to the user + point them at the file

Two sentences. First: *"Briefed Claude-in-`<App>`. It knows the email context."* Second: *"Open `<filename>` in `<App>` whenever you're ready — Claude there will pick up from what you asked here."*

The user opens the file manually (drag from Outlook, or save-and-open). Attachment routing without download is a platform gap documented in [VER-1003](https://linear.app/anthropic/issue/VER-1003).

## What NOT to do

- Don't call `openAttachmentInApp` — it's a client-side command not exposed as a model tool. Calling it produces a "tool not found" error.
- Don't inline-summarize the attachment in chat when the user explicitly asked to open it **and a peer is reachable**. If they wanted a summary they'd have asked. (Exception: when `send_message` isn't in your tool list at all — see the callout at the top — summarizing inline is the correct fallback.)
- Don't use `writeFile` + peer return-payload. The JIT prompt calls this out: return values are not inspected by the agent loop, so the pattern silently drops.
- Don't open an attachment in the wrong app because the extension is ambiguous (`.doc` → Word, not Excel). If unsure, ask.

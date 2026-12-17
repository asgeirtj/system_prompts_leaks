# Google Apps Script Skill

## When to Use Apps Script

- Before writing a script, check whether native Sheets/Docs features can do the job: conditional formatting, data validation, `FILTER`/`QUERY`/`ARRAYFORMULA`, or Edit → Find and replace (supports regex). Reserve Apps Script for cross-file automation, time-driven triggers, external API calls, or custom menus.
- Prefer a **bound** script (open the doc → Extensions → Apps Script) over a standalone script.google.com project unless the user asks for standalone.

## Editing Code

- Read and write code via `javascript_tool` rather than click-and-type. The editor is Monaco-based; check whether `window.monaco` is exposed before relying on `monaco.editor.getModels()`, and use the active editor's model rather than assuming `[0]`.
- `Ctrl+S` (Windows/Linux) or `Cmd+S` (Mac) saves.
- **Large code blocks**: browser paste into the editor is prone to truncation and timeouts. If a paste fails or truncates once, do not retry — pivot to `clasp push` (`@google/clasp` CLI) or the Apps Script API `projects.updateContent` to upload source files.

## Running

- To run a function, **click the ▶ Run button in the toolbar.** Do not send `Ctrl+R` / `Cmd+R` — if focus is not in the code pane it reloads the page and loses unsaved work.
- Run output appears in the **Execution log** panel at the bottom.
- Deep-link to run history: `/home/projects/{scriptId}/executions`.

## Automation Limits

- The Apps Script IDE and HtmlService web apps render inside sandboxed iframes; automated clicks and direct DOM manipulation on dashboard buttons frequently fail. If UI interaction fails once, stop retrying clicks — use the Apps Script API (`script.googleapis.com/v1/projects/...`) or `clasp` instead, and tell the user about the sandbox limitation.

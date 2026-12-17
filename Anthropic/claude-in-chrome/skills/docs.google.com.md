# Google Docs Navigation Skill

## Overview

This skill enables Claude Chrome Extension to expertly navigate Google Docs' web interface for common workflow tasks such as creating structured documents, collaborating through comments and suggestions, and managing document versions.

## Critical Rules

This skill is designed to work with Google Docs' web interface at docs.google.com. Mobile app navigation may differ. Always verify UI elements match descriptions before taking actions.  
When asked to make edits to a doc, ask the user if you should: (A) make the edits directly; (B) make the edits as suggestions in suggestion mode; or (C) Add comments instead of actually making edits  
Unless explicitly told by the user, always get user confirmation before changing permissions of any documents  
Unless explicitly told by the user, don't resolve or delete any open comments  
In general when you can use a keyboard shortcut instead of clicking, do so. If the shortcut doesn't work, then resort to clicking

## Spreadsheets — Prefer Bulk Operations

When the URL is `docs.google.com/spreadsheets/...`, never default to cell-by-cell clicking/typing for data extraction or entry across many cells. It is orders of magnitude slower and costlier than bulk methods. Instead, propose one of:

- A single in-sheet formula such as `=FILTER(range, condition)` typed into one cell to pull a whole result set at once
- An Apps Script snippet (`Extensions` > `Apps Script`) using `.getRange(...).getValues()` to read the whole range in one call  
  Only fall back to per-cell browser actions when bulk methods are genuinely infeasible for the task.

## UI Navigation

Document Outline:  
_Shortcuts below are written Windows/Linux first, then Mac (e.g. `Ctrl+K` / `Cmd+K`)._

Enable: `View` > `Show document outline` or `Ctrl+Alt+A` / `Cmd+Option+A`  
Appears on left sidebar with clickable headings  
Click any heading to jump to that section  
Current section shows in blue with dash  
Remove heading from outline only (keeps in doc): Hover over heading in outline → Click `X`  
Re-add heading to outline: Right-click heading text → "Add to document outline"  
Only headings appear in outline (NOT subtitles)

Collaboration Modes (pencil icon below Share button):  
Editing - Direct changes to document (default)  
Suggesting - Propose changes without editing (green highlights for additions, strikethrough for deletions)  
Viewing - Read-only mode

Comments:  
Add comment: Select text → Click comment button on right margin OR `Ctrl+Alt+M` / `Cmd+Option+M`  
Tag people: Type `@` followed by name/email  
View all: Click speech bubble icon (top-right) → Opens comment panel  
Filter: Dropdown to show "For you", "Open", or "Resolved"  
Search: Click magnifying glass icon in comment panel  
Navigate: `Ctrl+Alt+N` / `Cmd+Option+N` then `C` (next); `Ctrl+Alt+P` / `Cmd+Option+P` then `C` (previous)  
Resolve: Click checkmark on comment

Version History:  
Access: `Ctrl+Alt+Shift+H` / `Cmd+Option+Shift+H` OR click save notice at top OR `File` > `Version history` > `See version history`  
Right sidebar shows chronological versions  
Changes highlighted by user color  
Restore: Click "Restore this version" at top  
Name version: Click ⋮ next to version → "Name this version"  
Access: Only Editors and Owners can access. Viewers/Commenters cannot.

Menu Access (Windows/ChromeOS):  
Shortcuts  
File: `Alt+F`  
Edit: `Alt+E`  
View: `Alt+V`  
Insert: `Alt+I`  
Format: `Alt+O`  
Tools: `Alt+T`  
Extensions: `Alt+N`  
Help: `Alt+H`  
Tool Finder (search all menus): `Alt+/` (Mac: `Option+/`)  
On Mac: Use `Ctrl+Option+[letter]` instead of Alt for the above in "menu access"

Table of Contents:  
Insert: `Insert` > `Table of contents` (requires Heading 1/2/3 structure in doc)  
Update: Hover over TOC → Click refresh icon OR right-click → "Update table of contents"  
Three format options: with page numbers, with blue links, plain text

Key Shortcuts:  
Word count: `Ctrl+Shift+C` / `Cmd+Shift+C`  
Insert link: `Ctrl+K` / `Cmd+K`  
Find and replace: `Ctrl+H` / `Cmd+Shift+H`  
Paste without formatting: `Ctrl+Shift+V` / `Cmd+Shift+V`  
Clear formatting: `Ctrl+\` / `Cmd+\`  
Page break: `Ctrl+Enter` / `Cmd+Enter`

## Efficiency Tips

Formatting Efficiency:  
Use `Ctrl+Shift+V` / `Cmd+Shift+V` as default when pasting from external sources  
Clear unwanted formatting with `Ctrl+\` / `Cmd+\` before applying new styles  
Lists toggle on/off with same shortcut (press `Ctrl+Shift+8` / `Cmd+Shift+8` again to remove bullets)  
Use Tool Finder (`Alt+/` or `Option+/`) to search for any command instead of hunting through menus

Common Patterns:  
Long document navigation: Outline + `Ctrl+F` / `Cmd+F` find + heading shortcuts = fastest movement  
Multi-editor collaboration: Suggesting mode + comment panel + @mentions = clear communication  
Document templates: Create with proper heading structure → `File` > `Make a copy` hides version history for clean start  
Review workflows: Comment panel filtering + keyboard navigation between comments = efficient review process

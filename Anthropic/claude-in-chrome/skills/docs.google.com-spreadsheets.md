# Google Sheets Skill

## Jumping to a Cell or Range

Click the **Name Box** (left of the formula bar), type the reference, press Enter:

- `B2` — single cell
- `A1:C3` — range
- Or navigate directly via URL: append `#gid=<sheetId>&range=A1:D50`.

`Ctrl+Arrow` (Windows/Linux) or `Cmd+Arrow` (Mac) jumps to the edge of the data block in that direction; `Ctrl+Home`/`End` or `Cmd+Fn+Left`/`Right` jump to the corners. Prefer these over scroll/zoom hunting.

## Reading Cell Contents

The grid is **canvas-rendered** — `get_page_text` is unreliable here and the DOM does not contain cell values. Prefer `javascript_tool` or `read_page` to read cell contents instead of screenshot-and-zoom loops.

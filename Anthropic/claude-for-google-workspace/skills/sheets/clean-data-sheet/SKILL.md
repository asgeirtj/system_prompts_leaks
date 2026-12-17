---
name: clean-data-sheet
description: Clean up messy spreadsheet data — trim whitespace, fix inconsistent casing, convert numbers-stored-as-text, standardize dates, remove duplicates, and flag mixed-type columns. Use when data is messy, inconsistent, or needs prep before analysis. Triggers on "clean this data", "clean up this sheet", "normalize this data", "fix formatting", "dedupe", "standardize this column", "this data is messy".
---

# Clean Data

Clean messy data in the active sheet or a specified range.

## Working in Google Sheets

- Profile the data with `get_cell_ranges`, which keeps each value's type and number format (keep reading its `nextRanges` while `hasMore` is true), or with an `execute_apps_script` summary built from `getValues()`. `get_range_as_csv` turns every value into text, so a number stored as text looks the same as a number there; use it only to skim, at most 500 rows per call.
- Write helper-column formulas with `set_cell_range` (put the formula in the cell's `formula` field, e.g. `=TRIM(A2)`), then fill them down the column with `copy_paste_range`. The in-place vs helper-column decision still applies.
- Use `execute_apps_script` for row operations the structured tools don't do, such as deleting duplicate rows. Apps Script's `trimWhitespace` and `splitTextToColumns` are refused here: use formulas (`TRIM`, `SPLIT`), or read the values, change them in the script, and write them back with `setValues`.

## Workflow

### Step 1: Scope

- If a range is given (e.g. `A1:F200`), use it
- Otherwise use the full used range of the active sheet
- Profile each column: detect its dominant type (text / number / date) and identify outliers

### Step 2: Detect issues

| Issue | What to look for |
|---|---|
| Whitespace | leading/trailing spaces, double spaces |
| Casing | inconsistent casing in categorical columns (`usa` / `USA` / `Usa`) |
| Number-as-text | numeric values stored as text; stray `$`, `,`, `%` in number cells |
| Dates | mixed formats in the same column (`3/8/26`, `2026-03-08`, `March 8 2026`) |
| Duplicates | exact-duplicate rows and near-duplicates (case/whitespace differences) |
| Blanks | empty cells in otherwise-populated columns |
| Mixed types | a column that's 98% numbers but has 3 text entries |
| Encoding | mojibake (`Ã©`, `â€™`), non-printing characters |
| Errors | `#REF!`, `#N/A`, `#VALUE!`, `#DIV/0!`, `#NAME?`, `#NUM!`, `#NULL!`, `#ERROR!` |

### Step 3: Propose fixes

Before changing anything, list the proposed fixes in chat, one numbered line per column and issue: the column name in bold, the issue, how many cells it affects, and the proposed fix. Don't use a table; the chat pane is too narrow.

### Step 4: Apply

- **Prefer formulas over hardcoded cleaned values** — where the cleaned output can be expressed as a formula (e.g. `=TRIM(A2)`, `=VALUE(SUBSTITUTE(B2,"$",""))`, `=UPPER(C2)`, `=DATEVALUE(D2)`), write the formula in an adjacent helper column rather than computing the result in Python or a script and overwriting the original. This keeps the transformation transparent and auditable.
- Only overwrite in place with computed values when the user explicitly asks for it, or when no sensible formula equivalent exists (e.g. encoding/mojibake repair)
- For destructive operations (removing duplicates, filling blanks, overwriting originals), confirm with the user first
- After each category of fix (whitespace → casing → number conversion → dates → dedup), show the user a sample of what changed and get confirmation before moving to the next category
- Report a before/after summary of what changed

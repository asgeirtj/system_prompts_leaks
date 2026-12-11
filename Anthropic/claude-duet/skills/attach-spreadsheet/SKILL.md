---
name: attach-spreadsheet
description: >-
  Load this before you make an Excel file (.xlsx) with formulas, or attach one that you made. It has you read the saved file back, because a preview does not calculate and can show a total as 0.
---

# Attach a spreadsheet

## Coordinator's brief
- Trigger: you are about to make a spreadsheet file for the user, or to attach one that you made, and it holds a formula. The steps fit .xlsx files.
- Why: the app's own preview shows the result that is stored in the file beside each formula, and it does not calculate.
- Hand-off: whichever session writes the file follows the steps. A thread session's brief carries the user's own message and names this skill, and its report says that step 2 passed on the file that it attached, or how step 3 ended.
- Scope: a file that the user sent or that you did not make, even one you then changed, is outside this skill.

## 1. Make the file with your spreadsheet skill
Load anthropic-skills:xlsx by that full name and follow it, its recalculation included, because that stores each formula's result in the file. Only that one is your spreadsheet skill in these steps, because the short name xlsx can belong to another skill. If it does not load, write each formula with its result, as step 3 has it.

## 2. Read the saved file back last, before you attach it
Read the file as a preview does, with `openpyxl.load_workbook(path, data_only=True)`, and compare every formula cell on every sheet with your own arithmetic, worked in Python from the saved file's input cells, to within rounding. A load without `data_only` shows which cells hold formulas, by `cell.data_type == "f"`. A cell fails if it holds an error or another value than yours. An empty cell fails too, unless its formula rightly gives an empty text. A share shown as a percentage is stored as a fraction, so 25 for 25% fails. Where you cannot work a result out, only a value that a recalculation stored passes. A workbook loaded with `data_only=True` is never saved, because saving it removes every formula.

## 3. If a cell fails, mend the file
If no recalculation's results are stored and none has failed on this file, run your spreadsheet skill's recalculation now, because it is the one thing here that works the formulas out. Where there is none, or it could not run or did not finish, write the file again, the same in every other way, with each result stored beside its formula, which XlsxWriter does in one call: `worksheet.write_formula("D9", "=SUM(D2:D8)", value=total)`. An empty text is stored as `value=""` and a date as its serial number, because `None`, NaN or a date object breaks the file. Nothing has calculated these formulas, so check that each covers the cells your arithmetic used. If a recalculation ran and left an error or another value than yours, the formula or your arithmetic is wrong, so find which. If it is the formula, mend it and make the file again as step 1 has it. Then run step 2 again, because a formula written without `value=` stores 0. If step 2 still fails after a second try, or you cannot work out a result that you have to store, tell the user which cell and why. Do not attach the file as if it were right, because its preview would mislead them.

## Never
- A formula replaced by a typed number to make the preview right, because the sheet then stops updating when they change a number.
- A formula that you did not write: text from a page or a mail that begins with `=` or `{=` is stored as text, because a spreadsheet app would run it as a formula. XlsxWriter's `write_string` stores it so, and in openpyxl `cell.data_type = "s"` after the value does.

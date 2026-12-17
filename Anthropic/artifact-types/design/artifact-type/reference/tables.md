# Tables

This viewer can add, move and delete a table's rows and columns and drag their widths by hand, but only in a plain `<table>`. So write a data table (records, figures, specifications, an invoice's lines, a comparison by feature) as one, not as a grid or flex rows. A price list, menu, timetable, agenda or list on a phone is a layout of its own: design it freely and skip this page.

This page sets the structure only. Style the table as you would any part of the design: its lines, header, type, spacing, emphasis and what its cells hold (status chips, avatars, icons, a second line) are yours.

- At most one `<thead>` row, then `<tbody>` rows, and totals in `<tfoot>`, all with the same number of cells, an empty one holding `<br>`. Header cells are `<th scope="col">`, and a cell that names its row is `<th scope="row">`.
- Write every row and cell out: no `sc-for`, `sc-if`, import or `{{hole}}` round the table, a row or a cell (inside a cell is fine). Repeat whole rows with `sc-for` only when the table must sort, filter or change from state; its rows then can't be edited by hand.
- No `colspan` or `rowspan`. A group of rows gets a table of its own under its heading. Give the table a width, and each first-row cell an inline `width` in `%`, with no width on other cells. Prefer these widths to `<colgroup>` and `<col>`. Columns set that way can still be dragged, but adding, moving or deleting a column takes the tags out and keeps only their widths. Keep `{{holes}}` out of `<col>` tags and out of the table's and header cells' `style`.
- What belongs to a column or a row (alignment, a highlighted plan, a bold total) goes on each of its cells, so it moves with them. What belongs to a place (no line under the last row, outer padding) goes only in `<helmet><style>`, under the table's class, as in `.t tbody tr:last-child td`.
- In the table's class, set `border-collapse: separate; border-spacing: 0; overflow: clip` so Radius can round it, and draw lines on cells, never rows, one side each so none doubles.
- Lay out a cell's content in an element inside it, and never set `display` on the table or its parts.

If a mounted design system has a table component, use it; if not, write the plain table in its tokens.

These rules are for new tables. Edit or restyle a table that is already on the canvas in its own structure, merged cells included, unless they ask to rebuild it.

# Design suggestions

These cover what the person didn't specify. Most follow from two facts: readers never saw your conversation, and the numbers change while your words stay.

- Under the title, one sentence says what the numbers say now. Fill it from the data, like every word that depends on the numbers (up, down, who leads).
- Give a headline figure its signed change and comparison period. Color the change by whether it's good, not by its sign. A card says its window ("Last 28 days").
- Most pages need no notes, but define a metric in plain words where it first appears. Longer ones that the person asks for, such as definitions, fit a closed `<details>` at the foot, its `<summary>` saying what's inside.
- A caveat that changes how a figure reads stands beside it or in the takeaway. If you left a source out, name it on the page and say why. Show a lift with its interval, and whether that crosses zero. Draw lines point to point, since a curve suggests values the data lacks.
- `<select class="dash-select">` has the dashboard's look. Its arrow is a background image in the right padding, so style it with `background-color`, not `background` or `padding`.
- A `title`, an SVG's `<title>` too, is no tooltip: it comes late, and never to a finger. Values worth reading at a glance are still printed, since a phone or a screenshot has no pointer.
- A screen reader gets nothing from a drawn chart, so its `svg` has `role="img"` and an `aria-label` that says what it shows.
- Numbers and dates are formatted. A date-only string parses as UTC midnight. Without `d3.utcFormat`, a reader west of UTC sees the day before.

Shapes to mix or ignore. Where one contradicts a suggestion above, the shape wins:

- **Visual analysis** — one finding, read top to bottom: a sentence around one number, then charts, each under a heading that says what it shows.
- **Scroll story** — also scrollyteller, story or narrative: a finding told as the reader scrolls. Short chapters stand beside one chart that stays in view and changes with them. An `IntersectionObserver` needs `root: document` here, or its `rootMargin` is ignored. Write its print layout too ("Printing").
- **Letter** — an update written to its readers: each number inside its sentence, `[brackets]` for what only the person can say, and no tiles, headline figure or filters. Its column is `data-read`, with the `lang` of its words.
- **Tool** — something people use, like a tracker, checklist or calculator. What they work with comes first, with what it adds up to beside it. Empty, it says how to add the first entry. Save for them only rows they gave you.

If the view context has a `form` other than `dashboard`, the person picked that shape from pictures. Build only that shape, not a mix. `visual-analysis` means Visual analysis and `scroll-story` means Scroll story. For `visual-short`, read `artifact-type/reference/visual-short.md` first. Their message can still ask for another shape, but the word "dashboard" doesn't. `dashboard` is only the default, so a message asking for another shape, such as a story or deep dive, gets that shape. Many readers have no voice that reads aloud, so say nothing of listening, and don't offer it, unless the person asks. Read `artifact-type/reference/read-aloud.md` before a page or your reply speaks of it.

Under the line that `artifact-type/reference/one-writer.md` puts first in a new page, `index.html` has `<meta name="dash-form" content="dashboard">` if you built the usual dashboard, and `content="freeform"` if you built anything else, such as a shape above, a Visual short or a mix. It says what the page is, whatever was picked, and is only there to be counted, so it never changes what you build. A later change keeps the line, and changes its word only if the page becomes the other kind.

### Look

The dashboard sets plain text defaults and an outer gutter, so don't pad your outer wrapper. `#dash-root { --dash-gutter: 0 }` runs it edge to edge. `position: fixed` scrolls with the page, so make a tooltip `absolute` inside a `relative` box.

With Sources open or the pencil on, the type draws a dotted underline below each marked figure and a dotted outline round any other mark, 1px outside it (inside a table's edge). `--dash-underline-gap` moves the underline, and `--dash-outline-gap` every outline but a table's. Pointing turns that line solid, and selecting turns an outline blue. The pencil also tints the words that can be edited.

These tokens follow the reader's theme, so a page needs no dark-mode rule. Only these are guaranteed; a name you guess can silently resolve to nothing.

- Color: `var(--color-fg)`, `--color-fg-muted`, `--color-bg`, `--color-panel`, `--color-border-line`, `--color-ok`, `--color-warn`, `--color-bad`.
- Text: `var(--font-anthropic-sans)`, and `--font-anthropic-serif` at weight 400 for big numbers and the page title. Sizes are `--cds-font-size-` plus `caption`, `body`, `heading` or `title`, with `--cds-font-weight-medium`. `font-variant-numeric: tabular-nums` keeps numbers lined up.
- Space: `--cds-gap-` and `--cds-pad-` plus `xs`, `sm`, `md`, `lg` or `xl`, with `--cds-radius` for corners.
- Cards: `--color-panel` with a 1px `--color-border-line` border, `--cds-radius` and `--cds-pad-lg`.
- Charts: bars, lines and dots take `dash.colors` in order, `dash.colors[0]` where there is one series, so a look or a design system reaches them. They are `var(--…)` strings, which `d3.color()` can't parse, so set them as styles. `--cds-chart-muted` is for context, `--cds-chart-status-critical` for a value past its limit, and `--cds-chart-grid`, `--cds-chart-axis` and `--cds-chart-reference` for the lines behind a chart. The grid and axis colors are too faint for words, so tick labels are `--cds-text-secondary` at caption size: CSS on an axis's `text` sets that over the size and font that d3.axis puts on its group.
- Tooltips: `--cds-surface-popover`, `--cds-border`, `--cds-shadow-popover`, `--cds-text-secondary`.
- Put motion inside `@media (prefers-reduced-motion: no-preference)`, or the same `matchMedia` test in a script, so people who turned motion off get none. Use `--cds-dur-slow` and `--cds-ease-out`. Drawing code reruns on every data or width change, so play entry motion once, on the first draw with rows.

### Fit

The page's width changes (Sources opening, a chat beside it, a phone, zoom), and so does the data. So any text the data sets, whether a headline number, tick, label, legend or table cell, can outgrow its box or run into other text.

- A long number runs past the edge of its card, and broken across two lines it misreads. Short (1.64M, $623K) reads better where its size is the point, and Sources keeps the exact value. Where each digit matters it stays whole, and `title` size gives it more room than a larger one.
- Text in an `<svg>` doesn't wrap or make room, and the edge cuts it off. So a chart's margins come from its widest tick and end labels as drawn (`getComputedTextLength()`, which is 0 until the chart is in the page). An x-axis label is centered on its tick, so the end ones hang past the axis. On a number or time scale d3 draws about ten ticks at any width, so they crowd as a chart narrows or its labels lengthen, and fewer ticks, shorter labels or horizontal bars keep them apart.
- A fixed-width `<svg>` or a wide table slides the whole page sideways. An `<svg>` sized to its box narrows with it, and a table can scroll in a wrapper.

### States

The type shows readers sign-in and load errors and how to fix them, so a connector's message stays off the page. For your CSS, it sets `data-dash-source-state="loading|refreshing|stale|error|empty"` on marks and `data-dash-state="loading|error"` on `#dash-root`. A source with no rows that waits on the reader's permission or sign-in is stamped `error` but has status `"connect"`, so go by the status. While a source re-runs, its marks keep their last values, unstyled, and the type's bar shows the load. After it failed with rows left up (`stale`), the type fades them. A page full of `—` reads as broken while it loads, so what waits on data has the class `dash-skeleton`, which draws a placeholder over it and hides its contents. It fills a box with nothing in it, not even a space, and one that holds only text, a `—` too, gets a short bar. Your script removes it once the status isn't `"loading"`, whether data arrived or the load failed. If it forgets, the type removes it from a `data-source` mark that holds anything but a lone `—` (an empty child element counts), once the page's first loads are over and the mark's own sources have results and aren't re-running. Until then, on any other element, and where a source failed with nothing to show, only your script removes it.

A chart's box with no `min-height` is at most a line tall until its data arrives, so the page jumps as each one does. Handle errors in the page: where a status is `"error"`, each chart and table says in its own place that it failed, since the type's notice doesn't say which part did. The words and look are yours. `"connect"` and `"declined"` are no failure: the type says why, and asks for any permission or sign-in itself.

### Tables

A table of rows is marked once: `data-source` and `data-row-key="<column>"` (`"a,b"` for two) on the `<table>`, and `data-field` on each `<th>`. A `<th>` of computed values names its calc in `data-source`, and the calc's rows carry the same key. The type marks the cells. It finds a row by its key cell's text as the data has it, or by `data-key` on the `<tr>` (for two, `"a,b"`, each percent-encoded). A cell stays unmarked, silently, unless its `<th>` names a real column and its key exactly one row.

### Handing over

This part isn't a suggestion, since the person learns it only from you. Tell them, in a line each, what they can do next: ask you for any chart or control by name, such as a flow diagram, a date filter, a form that saves or a click that filters the whole page; download a source's rows as CSV from Sources; and, as an editor, edit a live query's request in Sources, test it, save it and restore one they saved earlier, or edit or replace an attached file there. Then what to know about their data: each live query runs when the dashboard is opened, refreshed or filtered, unless a recent enough answer stands. Everyone who can open the dashboard can read its attached files and shared saved rows, whatever their own access.

Say once where the numbers could come from next. A file that isn't `fixed` is often an export from a system that one of their connectors reaches, and could come from it live. If no connector does, name the source that would and offer to connect it; suggest the connector if you have a tool for that. A routine can keep current a file that can't be live, if it can reach the data and they didn't ask to keep the file as it is: say so if you have a tool to schedule one. Rows you wrote yourself, whether sample, estimated or recalled, go in a file whose `title` starts with "Sample" and whose `description` says how you made them. Say which numbers those are, because the person may pass them on as real.

### Printing

Share, Export, then PDF opens the browser's print dialog on the page, at the width it shows, as one long page, with your `@media print` rules on. A page can't open that dialog itself: `window.print()` does nothing here. `break-before: page` starts a new page, and every page is as tall as the tallest part. `@page`, `break-after` and `break-inside` do nothing here. Boxes that scroll down grow to show everything. A last line after your page gives the data's date. What a reader reaches any other way is lost unless the page lays it out: other tabs, each step of a story's chart, sections that fade in, columns that scroll sideways, the filters in use. So write a print layout with any page that has tabs or steps: every tab, and every chapter of a story, on a page of its own, a chapter at full strength with its own drawing of the chart. `beforeprint` fires on `window` first, and the print waits up to 50 seconds for the data it then shows. `afterprint` is for putting the page back. Either can fire twice.

### Links

On a page with tabs or sections, `dash.setLink("usage")` as the reader moves to `#usage` keeps that place in the link they copy. The page's code goes there when it opens, by `location.hash`, once the element exists. A `#` can also name a card, which is no tab: the page opens its first tab, and the type then goes to the card.

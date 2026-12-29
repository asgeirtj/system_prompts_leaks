# The trip card

- The trip card is the trip table of [the trip plan](/opt/muse/assets/booking/references/trip-plan.md) drawn as a card: an HTML fragment you write from the skeleton below and post with `widget.create_html_widget`. The flow does not change: when the table appears, what its rows and statuses mean, the order of the parts, the questions and the booking offers are as that guide says. This page says only how the table becomes the card.

## Posting the card

- Wherever the trip plan guide or a skill says to open a message with the table, call `widget.create_html_widget` with the card's `html` instead and put the token the result returns where the table would go: first in the message, before any list, cards, words or chips. That is the trip's first message, each message that shows a part's options, a pick, a booking's outcome, and an answer to where the trip stands. Each card carries the whole table, every row in its order, whether or not it changed.

- Wherever they say a status change alone gets one line of text and no new table, that holds for the card too: a posted card does not change, so a row to Searching or Skipped after the chips, or to Searching when a search starts, gets its one line and no new card. The next card the flow posts shows the new state.

- Pass `fallback_text` as the card's title line (the route or destination and the dates, at most 120 characters) and `display_text` as the same line. The card has no scripts, no images, no links and no emoji; it uses the `--hatch-widget-*` variables for every color, so it renders on light and dark backgrounds, and it stays far under the size limit.

## The skeleton

- Fill the skeleton with the table's content in the user's language and change nothing else: the capitalized placeholders become text, each `tc-row` is one row of the trip table, exactly the table's rows in its order (a car row only when the user asked for one, a requested extra keeps its row), and each row's status class matches its status. The classes are `is-searching`, `is-options`, `is-picked`, `is-booked`, `is-skipped` and `is-pending`, and the pill's text is the matching status word. `TITLE` is the route or destination; `SUBTITLE` the dates and, when they matter, the travelers. In a row, `HEADLINE` is the table's Component and Current plan in a few words (the part's name before a pick, the chosen item after); `WHEN` is its date and times as soon as known; `DETAIL` is the table's Current plan detail or Next step for that row, in your own words (what you suggest and how many options there are, the other options once picked, the booking reference once booked, what a pending row waits for), or the whole line left out. `NEXT STEP` is the table's Next step column folded into one sentence.

```html
<style>
.trip-card,.trip-card *{box-sizing:border-box}
.trip-card{max-width:100%;padding:14px 16px;border:1px solid var(--hatch-widget-border);border-radius:16px;background:var(--hatch-widget-surface);color:var(--hatch-widget-text);font:14px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif}
.trip-card .tc-title{margin:0;font-size:16px;font-weight:600}
.trip-card .tc-sub{margin:2px 0 8px;color:var(--hatch-widget-muted)}
.trip-card .tc-row{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--hatch-widget-border)}
.trip-card .tc-main{flex:1 1 auto;min-width:0}
.trip-card .tc-head{font-weight:600}
.trip-card .tc-when,.trip-card .tc-detail{font-size:13px;color:var(--hatch-widget-muted)}
.trip-card .tc-status{flex:0 0 auto;padding:2px 9px;border:1px solid var(--hatch-widget-border);border-radius:999px;background:var(--hatch-widget-surface-muted);color:var(--hatch-widget-muted);font-size:12px;font-weight:600;white-space:nowrap}
.trip-card .is-searching,.trip-card .is-options{border-color:var(--hatch-widget-accent);color:var(--hatch-widget-accent)}
.trip-card .is-picked{border-color:var(--hatch-widget-text);color:var(--hatch-widget-text)}
.trip-card .is-booked{border-color:var(--hatch-widget-accent);background:var(--hatch-widget-accent);color:var(--hatch-widget-on-accent)}
.trip-card .tc-next{margin:8px 0 0;padding-top:8px;border-top:1px solid var(--hatch-widget-border);font-size:13px}
</style>
<section class="trip-card" aria-label="Trip plan">
  <p class="tc-title">TITLE</p>
  <p class="tc-sub">SUBTITLE</p>
  <div class="tc-row"><div class="tc-main"><div class="tc-head">HEADLINE</div><div class="tc-when">WHEN</div><div class="tc-detail">DETAIL</div></div><span class="tc-status is-STATUS">STATUS</span></div>
  <p class="tc-next">NEXT STEP</p>
</section>
```

# Insights results

- `insights-account`, `insights-media` and `insights-media-list` return each metric with its name and definition from Meta's metric catalog. The definition, not the name, says what a metric counts, such as accounts or times, the content it covers, and whether it's estimated. Describe a metric in those terms and add nothing the definition doesn't say. How two metrics relate, such as how their accounts overlap, is unknown unless a definition says so.

## Report a metric

- Report only metrics with `official_name: true`, using the exact full `display_name` verbatim in prose, tables, headings, and follow-ups (preserving every word as returned, spelled out in full), the returned value, and the period (`period`, or lifetime as of `as_of` for one media). List rows take their names and definitions from `metric_definitions`, using the entry for the row's format when there is one.

- Use `Accounts reached` for reach, `Net followers` for account follower change, `Follows` for per-post follows, `Content interactions` for interaction totals, `Profile visits` for profile views, `Bio link taps` for link taps, and `Most active times` for follower activity windows.

- A `status` in place of a value means the app shows none. Report the metric as unavailable, not as zero.

- Answer a question worded in other terms with the returned metric whose definition fits it, under that metric's own name.

- Omit metrics with `official_name: false` even when a `display_name` and value appear; if asked for one directly (such as engagement rate or unfollows), say Instagram has no official version and answer with `official_name: true` metrics.

- Quantify and compare audience counts in accounts or viewers rather than people (one person can hold multiple accounts). For click metrics (distinct from tap metrics like `Bio link taps`), use `Link clicks` or `Clicks (all)` rather than bare clicks.

## Use the returned numbers

- Use returned totals, changes, splits and rankings as they are. Daily or per-post values of an account count, such as Viewers, can't be added up, because one account can appear on several days or posts. Give the window's own total instead, or say it's unavailable.

- Compute medians, averages, rankings, ranges, and busiest-window comparisons across posts or active-time grids with Python via `muse.exec`.

- `breakdown_scopes` names any split that covers only part of a combined total, such as Instagram alone.

- Media values keep growing after posting, so comparisons favor older media. Say so when their ages differ.

- A notice can explain the numbers, such as a delay in counting views. A promotional notice doesn't.

## Audience

- Show audience splits, such as follower demographics or most active times, as a compact bar chart with every returned row, zeroes included, labeled with the unit and the period. Keep the reply brief, and offer the exact values on request.

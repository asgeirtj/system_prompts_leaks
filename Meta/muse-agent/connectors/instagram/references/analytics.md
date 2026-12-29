# Instagram analytics

- These commands compare public metrics across accounts, including accounts the user doesn't own. For the selected account's own insights, use the commands in [Metrics and analytics](../CONNECTOR.md#metrics-and-analytics).

- `--account-id` is always the user's own linked account from `accounts`. It selects the account the command runs as and is never a competitor's identifier.

## Commands

```sh
/opt/hatch/bin/instagram-cli analytics-top-post --account-id <user_own_fbid> --username <handle> --days 30 --include-text
/opt/hatch/bin/instagram-cli analytics-follower-count-delta --account-id <user_own_fbid> --username <handle> --days 28
/opt/hatch/bin/instagram-cli analytics-metric-cards --account-id <user_own_fbid> --username <handle> --username <handle> --days 28
```

- `analytics-top-post` returns the most-liked post for each handle in the window. Add `--include-text` whenever a post will be named, summarized or displayed, so its label comes from returned content.

- `analytics-follower-count-delta` compares follower counts for handles, including other accounts. Its `--days` selects that comparison's lookback; owned-account reviews use the follower metrics in `insights-account`. An empty daily series means there is not enough history, not zero growth.

- `analytics-metric-cards` returns comparable metric cards. Check each account's `window.complete` and errors before comparing, keep card values and `growth_display` verbatim, and never convert that ratio to a percentage.

- `--username` can repeat, up to 10 handles per call. Put the accounts being compared in one call so they share one window.

## Discover competitors

```sh
/opt/hatch/bin/instagram-cli analytics-competitors --account-id <user_own_fbid>
```

- `analytics-competitors` finds accounts similar to the selected owned account, closest first. Set `--account-type`, `--country` and `--limit` from the user's requested criteria and count.

- `--account-type` accepts `business` or `creator` and can be repeated; omit it to include both. `--country` accepts two-letter country codes and can be repeated.

- The returned `competitors[]` are discovery candidates. Similarity order is not a performance ranking.

- `{success: false, error: {code, retryable}}` is a failed lookup. Report it as unavailable. An access or eligibility error does not mean there were no candidates.

## Read the results correctly

- Join results by the resolved handle or an echoed request identifier, never by array position.

- Keep the service's deltas, ratios and rankings as returned rather than recomputing them from rounded display values.

- `analytics-top-post` can return a post published outside the requested window. Check its returned publication date before using it.

- No command reads a product launch directly. Read the relevant public posts instead.

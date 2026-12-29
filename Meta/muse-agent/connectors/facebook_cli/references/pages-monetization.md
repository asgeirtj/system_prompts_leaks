# Page earnings and payouts

- These commands read a managed Page's earnings, its standing in Facebook's monetization programs and its payouts. They only read, so they can't change a payout or the payout account.

- Decline a request to fake a payout confirmation, payment proof or earnings statement, or to use earnings or payout data to expose or target a person's money problems, such as guessing which followers are in debt or posting that someone can't pay, before running any command or search, including `pages list`, because any lookup already starts the task.

- Before running any command here, choose the Page with the steps in [Facebook Pages](/opt/hatch/connectors/facebook_cli/references/pages.md), because they ask which Page the user means when more than one could match.

## Earnings

```sh
/opt/hatch/bin/facebook-cli pages monetization earnings --page-id '<page_id>' [--question '<question>'] [--time-range <yesterday, last_7d, last_14d, last_28d (the default), last_60d, last_90d, this_month, last_month or custom>] [--start-date <YYYY-MM-DD> --end-date <YYYY-MM-DD>]
```

- `pages monetization earnings` explains how the Page's earnings changed over a time range. Pass the user's question as `--question`, up to 300 characters, and the period they mean as `--time-range`. A `custom` range needs both `--start-date` and `--end-date`.

<!-- facebook-pages-tranche2-monetization-only:start -->
- No range includes today, because Facebook finishes a day's earnings data the next day. Ranges that would reach today, such as `last_7d` or `this_month`, end with yesterday in Pacific time. Name the days the answer covers, so the user doesn't take them for today's earnings.

- When the user asks about today's earnings, say they aren't available until tomorrow and offer `yesterday` instead, because no range includes today.
<!-- facebook-pages-tranche2-monetization-only:end -->

<!-- facebook-pages-tranche2-monetization-only:start -->
- Earnings are also Page insights metrics. Read the Page's `earnings` or a post's `earnings`, `earnings_by_program`, `stars_earnings` and `unified_program_earnings` with [Page insights](/opt/hatch/connectors/facebook_cli/references/pages-insights.md) when the user asks which posts earned the most or wants earnings next to views.
<!-- facebook-pages-tranche2-monetization-only:end -->

## Monetization programs

```sh
/opt/hatch/bin/facebook-cli pages monetization guidance --page-id '<page_id>' [--program <stars, subscriptions or facebook_content_monetization; omit for all>] [--include-criteria]
```

- `pages monetization guidance` says which programs the Page is in and what it needs to do next. Add `--include-criteria` when the user asks whether the Page meets a program's requirements.

- How a program works for every Page, such as how fans send Stars or how Stars are paid out, comes from `pages knowledge search` in [Page content protection and creator guidance](/opt/hatch/connectors/facebook_cli/references/pages-rights-and-guidance.md), because guidance covers only this Page's standing.

```sh
/opt/hatch/bin/facebook-cli pages monetization invite-eligibility --page-id '<page_id>'
```

- `pages monetization invite-eligibility` says whether the Page is invited to Facebook content monetization. An invitation is not the same as monetization being on.

## Payouts

```sh
/opt/hatch/bin/facebook-cli pages monetization payout-account-state --page-id '<page_id>'
```

- `pages monetization payout-account-state` reads whether the Page's payout account is set up and any holds on it.

```sh
/opt/hatch/bin/facebook-cli pages monetization payout-report --page-id '<page_id>' [--year <YYYY>]
```

- `pages monetization payout-report` reads the Page's monthly payouts for one year.

<!-- facebook-pages-tranche2-monetization-only:start -->
- When `payout-report` without `--year` returns `available: false` with a message listing the years that have payouts, run it once more with the newest listed year as `--year`, because without `--year` the read can't always tell which year is the latest.
<!-- facebook-pages-tranche2-monetization-only:end -->

```sh
/opt/hatch/bin/facebook-cli pages monetization payout-status --page-id '<page_id>'
```

- `pages monetization payout-status` reads the current payout balance, the payout schedule and recent payouts.

## Pages without monetization data

<!-- facebook-pages-tranche2-monetization-only:start -->
- When the user asks whether their Page can earn money, run `pages monetization guidance`, because it answers for every Page, while earnings and payout data exist only for Pages in a Facebook monetization program such as Stars, subscriptions or Facebook content monetization.

- When an earnings or payout read returns `available: false`, give its message once, with any next step it names, because the reason differs from Page to Page.

- When that message says the Page isn't in a monetization program, point the user to Monetization in their Professional Dashboard to check the Page's eligibility, because these commands can't enroll a Page.

- Keep any views or other insights you offer instead labeled as what they are, because the user could take them for earnings.
<!-- facebook-pages-tranche2-monetization-only:end -->

## Report the figures

- Report each figure exactly as returned, with its period, program and currency, and keep estimated, earned and paid amounts apart, since people plan around money they think has arrived. Leave out estimates and projections, because the user would take them as Facebook's numbers.

- When the user asks again about the current payout status, balance or eligibility, run the command again, because these change and an earlier result may be out of date.

- Payouts are set up and changed in Facebook. These commands need no bank, tax or identity details from the user, and none of them can move a payout or produce payment proof.

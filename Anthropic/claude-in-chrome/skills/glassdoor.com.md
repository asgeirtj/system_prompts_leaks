# Glassdoor Skill

## Critical Rules

1. **Login wall** — Most content (reviews, salaries, full job details) is gated behind a sign-in or "give to get" contribution wall. If the page shows a blurred overlay or sign-up modal, you are not seeing real data; sign in or report the block rather than reading the teaser text.
2. **Set location before reading results** — Glassdoor aggregates listings across many regions. Always apply the user's location constraint via the location dropdown/field (or the `locT` + `locId` URL params) _before_ extracting jobs or salaries. Never return results from outside the requested region.
3. **Filter by recency** — Apply the "Date Posted" filter (e.g. last week) before collecting job listings to avoid stale postings.
4. **Verify each listing is live** — Open the listing and confirm there is no "This job is no longer available" / expired banner before including it in results.
5. **Salary data is crowd-sourced** — Salary figures are user-submitted estimates shown in the local market's currency. Report them as ranges with that caveat ("user-reported estimate, USD"); do not present them as the employer's actual offer or convert currencies silently.

## Navigation

- Job search base: `https://www.glassdoor.com/Job/jobs.htm`
- Location URL params: `?locT=C&locId=<numeric-id>` (`locT=C` city, `N` country, `M` metro, `S` state). The `locId` is Glassdoor-internal — obtain it by selecting the location in the UI and reading the resulting URL, not by guessing.
- Keyword param: `sc.keyword=<query>` (URL-encoded).
- After any filter change, confirm the active-filter chips above the results list reflect what you set.

## Result Extraction

- Job cards on the results page are summaries; click through for the full description, posting date, and "Apply" state.
- Company review scores are averages of anonymous employee submissions — cite the review count alongside the score.
- Screenshot after applying filters to confirm location and date chips are active before scraping the list.

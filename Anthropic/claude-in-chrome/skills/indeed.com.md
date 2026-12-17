# Indeed Job Search Skill

## Critical Rules

1. **Applying requires auth.** The "Apply now" button requires the user to be signed in to Indeed. Browser automation cannot bypass this wall. If unauthenticated, prepare/prefill what you can, then tell the user they must complete the final submission manually. If session cookies grant auth, proceed through the flow.
2. **Respect location and currency.** Never recommend listings outside the user's specified region. Report salary in the currency shown on the listing — do not convert.
3. **Filter out stale listings.** Results include sponsored/syndicated postings that are often expired or mislocated. Always constrain by location + recency (see URL params below), and before including a listing in output, open it and confirm it does not say "This job has expired" or "No longer accepting applications."

## Navigation — Deep-Link URL

Build searches directly at `https://www.indeed.com/jobs?...` instead of clicking through filters:

| Param     | Meaning                                                                 | Example                   |
| --------- | ----------------------------------------------------------------------- | ------------------------- |
| `q`       | Keywords (supports operators below)                                     | `q=software+engineer`     |
| `l`       | Location — city/state, ZIP, or `Remote`                                 | `l=Austin%2C+TX`          |
| `radius`  | Miles from `l`                                                          | `radius=25`               |
| `fromage` | Max days since posted                                                   | `fromage=7` (last 7 days) |
| `sort`    | `date` for newest first (default is relevance)                          | `sort=date`               |
| `jt`      | Job type: `fulltime`, `parttime`, `contract`, `internship`, `temporary` | `jt=fulltime`             |

Recommended baseline: always set `l`, `radius`, and `fromage=7` (or `14`) to suppress stale and out-of-area results.

## Search Operators (in `q=` / "what" box)

- `"exact phrase"` — quoted phrase match
- `title:(...)` — match in job title only
- `company:(...)` — match employer name
- `-term` — exclude term
- `(A or B)` — match either term; combine with the above, e.g. `title:(nurse or RN) -travel`

## Verifying a Listing

Open the job detail page and check for:

- An expiry banner ("This job has expired" / "No longer accepting applications") → exclude it.
- The location line matches the user's region constraint.
- Whether "Apply now" stays on Indeed (Easy Apply) or redirects to the employer's site — tell the user which, since off-site applications may need separate auth.

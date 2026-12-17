# Yelp Skill

## Critical Rules

1. When the user supplies an updated exclusion list, filter set, or search constraints, **discard any previously loaded list** and apply the newest one. State explicitly which list/filters are active before running the search. Never silently fall back to an earlier version.
2. Get user confirmation before posting reviews, sending messages to businesses, or making reservations.
3. Yelp paginates 10 results at a time. If the task needs "all" results, iterate `start=` and de-duplicate; warn the user if the result set is large.

## Navigation (Deep-Link URLs)

Prefer constructing search URLs directly over clicking through filter UI:

- Search: `https://www.yelp.com/search?find_desc=<query>&find_loc=<location>`
  - `find_desc` — free-text query (e.g. `plumber`, `thai food`)
  - `find_loc` — address, "City, ST", or zip
  - `sortby` — `recommended` (default) | `rating` | `review_count`
  - `cflt` — category slug (e.g. `coffee`, `pizza`, `hvac`)
  - `start` — pagination offset (0, 10, 20, ...)
- Business page: `https://www.yelp.com/biz/<business-slug>`
- Write a review: `https://www.yelp.com/writeareview`

## Search Workflow

1. Build the deep-link URL with all known constraints up front.
2. Echo back to the user: the query, location, sort order, and any exclusions being applied.
3. After results load, apply user-provided exclusions client-side (Yelp has no native "exclude business" param) — skip listings whose name matches the exclusion list.
4. Verify the result count and first few names match expectations before scraping further pages.

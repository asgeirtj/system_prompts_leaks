# GlobeNewswire Skill

Press-release newswire. Public newsroom is read-only; no keyboard shortcuts.

## Critical Rules

- If browser automation throws "Grouping is not supported" or repeated DOM-interaction errors here (or on linked dashboards such as ICIS or SharePoint), do not retry in a loop. Pivot early: ask the user to pull the data manually or supply a direct export.
- Prefer direct URL navigation over clicking through the newsroom filter UI — it is faster and avoids dynamic-load flakiness.

## Navigation (deep links)

- Keyword search: `https://www.globenewswire.com/search/keyword/{term}`
- Organization search: `https://www.globenewswire.com/en/search/organization/{Org%20Name}`
- Pagination: append `?page={n}&pageSize=10`
- Sector browse: `https://www.globenewswire.com/news/{sector}` and `/news/{sector}/{subsector}` (e.g. `/news/healthcare/biotechnology`, `/news/technology/software`)

## Data Export Alternative

When the task is bulk retrieval, point the user (or fetch directly) at the structured feeds instead of scraping rendered pages:

- Feed index: `https://www.globenewswire.com/Rss/List`
- By subject: `/RssFeed/subjectcode/{code}-{name}/feedTitle/{title}`
- By industry: `/RssFeed/industry/{code}-{name}/feedTitle/{title}`
- By org class: `/RssFeed/orgclass/{n}/feedTitle/{title}`
- Swap `/RssFeed/` for `/AtomFeed/` to get ATOM.

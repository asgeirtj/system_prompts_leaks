# Google Search Skill

## Critical Rules

**SERP prices/availability are NOT live data.** Google result snippets and rich cards for flights, hotels, products, stock quotes, and schedules are cached/aggregated and often hours-to-days stale. Never present a Google-surfaced price as authoritative for a booking or purchase decision. Instead:

- Click through to the primary source (airline, retailer, hotel) and read the live figure there, OR
- Explicitly tell the user the number is a Google snapshot that may differ from the live site.

**No space between operator and term.** `site:example.com` works; `site: example.com` does not.

## Navigation

Direct search URL — skip the homepage:

```
https://www.google.com/search?q=<URL-encoded query>
```

Advanced filters UI (language, region, last update, site/domain, file type, usage rights):

```
https://www.google.com/advanced_search
```

URL params (append to `/search?q=…`):

- `&udm=14` — **Web** tab: classic blue-link results, no AI Overview. Use when you want to scrape result links.
- `&udm=2` — Images (legacy `&tbm=isch` redirects here)
- `&tbs=qdr:h` / `qdr:d` / `qdr:w` / `qdr:m` / `qdr:y` — restrict to past hour/day/week/month/year. Use when recency matters; default ranking does not guarantee fresh results.

Or click **Tools** → **Any time** to set the same time filter via UI; result verticals (Images, News, Videos, Shopping, Web) are tabs under the search box.

## Search Operators

| Operator                                 | Effect                                   |
| ---------------------------------------- | ---------------------------------------- |
| `"exact phrase"`                         | Match the phrase verbatim                |
| `-term`                                  | Exclude pages containing _term_          |
| `site:example.com`                       | Restrict to a domain or URL prefix       |
| `filetype:pdf`                           | Restrict to a file type                  |
| `term1 OR term2`                         | Match either term (OR must be uppercase) |
| `before:2026-04-05` / `after:2026-04-01` | Restrict by indexed date (YYYY-MM-DD)    |

Combine freely: `"annual report" site:sec.gov filetype:pdf -draft`

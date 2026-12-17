# Where the numbers come from

Read these too, before you write or remove a source, where they apply:

- `artifact-type/reference/sharing.md`: on a dashboard that exists, read `dash/settings`. If its `shared` names the connector, old or new, or you can't read it, this has the rules for adding, changing or removing a query.
- `artifact-type/reference/certified.md`: you use, change, propose or certify one of the organization's certified queries.
- `artifact-type/reference/loaders.md`: the answer isn't rows as they come (rows inside text, as Supabase gives, aren't), comes in pieces or pages, cut short, still running or with facts about its rows, or the source is Atlassian or a Claude Sheet.
- `artifact-type/reference/files.md`: you make a file again, make it live, keep it current or remove a source.

## What can be live

What one query can't do, several datasets can, joined in a `dash.calc`. Before one call uses another's answer, read `artifact-type/reference/dependent-calls.md`. An answer too big for the platform is refused or comes back as a file, so aggregate at the connector. Where a connector has governed definitions and one covers the metric, it gives the number people get elsewhere. If you still write your own, the page says so beside the metric. A sender, date, label or status is data. Two things can't be live: your own reading of text, such as sorting, scoring or summing it up, and answers from a tool only your session has. If readers may lack a connector's access, say so and let the person choose. If what you hand over isn't live, tell the person and why, since nothing else will.

Going on without a connector that needs a sign-in is their choice. Say why you ask in terms of what they asked for: "Your deals are in HubSpot, which needs a sign-in before I can read them." If your session has a tool that offers a connection, use it here; otherwise their connector settings are where. When they say it is done, make the call again. One table refused says nothing of the rest of its connector: name it, and who could grant access to it.

When more queries wait than a connector runs at once, `data-fetchpriority`, as in HTML, on a mark or around it, says which go first: `"high"` on the few numbers a reader looks at first, `"low"` on a large detail table. With room for everything it does nothing. A source marked only under `hidden` goes after all that show.

## How fresh

`updates` in `dash/settings` is the Load new data menu: how old a result may be when someone opens the page, as `viewed`, `5min`, `hour`, `day`, `week` or a number of minutes, and any other word means `viewed`. On a shared connector `viewed` counts as 5 minutes, and a number as the longest of the last four it reaches, never under 5 minutes. If the person says how fresh it must be, `update` it with a number. No reader's browser keeps an answer longer than seven days, whatever the pick. Don't make a routine to keep a share fresh. An old one reads `artifact-type/reference/scheduled-refresh-routine.md`, which ends it.

## Older forms

An old `kind: "rows"` source, not saved rows, shows "Didn't load": attach its rows as a JSON file. `kind: "query"` is an older form that writes the quotes and reads the answer itself. It still works if left alone. When you change its `args`, rewrite it as `"call"`, with its own quoting and rules, and a loader unless its answer is plain rows. A certified one keeps its kind.

## What readers see in Sources

Each source's title, a button that opens its `link` if it has one, and description, then, folded, Query (its arguments, with each filter's value now), Transform (the loader's code) and Result (its rows, with the number they clicked lit, and `meta`). A calculation has Formula (its inputs and code) and Result, a file has File, after Code where its `meta` holds any.

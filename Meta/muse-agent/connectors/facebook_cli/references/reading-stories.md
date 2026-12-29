# Reading Facebook stories

## Story feed
- `story feed` reads the user's story tray: active stories from the last 24 hours from friends and Pages they follow. Expired stories are not available.

```sh
/opt/hatch/bin/facebook-cli story feed [--limit <1 to 50 author buckets, default 20>]
```

- Results come back as one bucket per author, each with its `stories`.

- Each bucket has `owner_name`, `owner_id` and `is_seen`. Describe each story by the owner's name, whether it's been seen, its `message_text` and a clickable link to its `story_url`. Keep IDs internal.

- `story feed` returns one page with no cursor to continue it. Some accounts' buckets are removed after the page is fetched, so a result can hold fewer than `--limit` buckets while the tray has more. Do not present the result as the user's whole story tray; when the user asks for everything or the result hits the limit, make clear more stories may exist beyond what was returned.

- `story feed` reads stories only: Facebook stories have no reply or reaction command here, and story IDs are not post IDs.

- `story feed` shows what's in the user's tray right now. A question about how stories work in the Facebook app doesn't need it.

<!-- facebook-photo-stories-only:start -->
## Check story publication

```sh
/opt/hatch/bin/facebook-cli story read --story-id '<story_id>'
```

Use this command to check the native publication status of an owned Story. Answer from the returned status, guidance and link. A status check reads the existing Story rather than publishing it again.
<!-- facebook-photo-stories-only:end -->

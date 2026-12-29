# Facebook events

- Find Facebook Events connected to the account or discover popular Events near a location. These commands provide context about an Event's schedule, location, attendance, privacy, and online access.

<!-- facebook-events-write-only:start -->
- Create Events, and edit or delete Events the user created.

- Find the Event to change with `events search` or `events details`, and use the `id` they return or the `event_id` from a receipt.

- `events edit` and `events delete` read the Event themselves, so the approval card shows its name and link.
<!-- facebook-events-write-only:end -->

## Search events

```sh
/opt/hatch/bin/facebook-cli events search [--scope <connected (the default) or discover>] [--keywords '<keywords>'] [--location '<place>'] [--category <category, such as MUSIC_AND_AUDIO, SPORTS or FOODS>] [--start-date <YYYY-MM-DD>] [--end-date <YYYY-MM-DD>] [--limit <1 to 20, default 20>] [--after '<paging.cursors.after from the previous response, with the same scope and filters>']
/opt/hatch/bin/facebook-cli events search --scope discover --latitude <latitude> --longitude <longitude> [--radius-in-miles <miles, default 25>] [--keywords '<keywords>'] [--category <category>] [--start-date <YYYY-MM-DD>] [--end-date <YYYY-MM-DD>] [--limit <1 to 20, default 20>] [--after '<paging.cursors.after from the previous response, with the same scope and filters>']
```

- `events search` finds Events. `--scope connected`, the default, returns only Events the user is going to, interested in, invited to, or hosting. These can include public Events. `--scope discover` finds popular public Events near the effective search location; see **Choose the search location** below.

- `--keywords` searches Event names with `--scope connected` and finds nearby Events related to the keywords with `--scope discover`.

- `--start-date` and `--end-date` limit results to Events that start within the specified date range. Both dates are inclusive, and the start cannot be after the end.

- When `paging.cursors.after` is present, pass it as `--after` with the same scope and filters. Follow cursors until none remains before saying no Events match, or say which pages were searched. A cursor used with another scope is rejected.

- When `events search` returns no Events, tell the user which scope, dates and place you searched, and report only Events that `events search` or `events details` returned.

- The response contains a `data` list. Use an Event's `id` for `events details` and its `permalink_url` as the Facebook Event link. `permalink_url` has the form `https://www.facebook.com/events/<id>/`.

### Choose the search location

- With `--scope connected`, `--location` filters the Event's location text. Use `--latitude`, `--longitude`, and `--radius-in-miles` only with `--scope discover`.

- For the user's own Events in a region, keep `--scope connected` and any requested dates. Use `--location` only when the venue text will name the place; otherwise omit it and filter the returned `location` values, such as keeping San Francisco and Oakland Events for "the Bay Area".

- With `--scope discover`, `--location` is geocoded to a city center and searches within the 25-mile radius. Use it for a city-level search.

- With `--scope discover`, `--latitude` and `--longitude` set an exact search center and must be passed together. They override `--location`. For a neighborhood or address, get the coordinates with `map.geocode`. `--radius-in-miles` sets the radius around this center.

- When the conversation already provides coordinates for a `--scope discover` search, pass them directly to `--latitude` and `--longitude` to preserve the exact search center.

- Without a search location, `--scope discover` uses a server-selected location that is not identified in the response. Pass `--location` or coordinates when the search should use a specific location.

- If nothing establishes the location, ask the user before a discover search.

## Read event details

```sh
/opt/hatch/bin/facebook-cli events details --event-id '<numeric id from events search, also the number in permalink_url>'
```

- `events details` reads one Event. The response contains all fields returned by `events search`, plus these details-only fields:
  - `online_url`: the URL where an online Event is hosted, or null when none is available
  - `rsvp_style`: `public` uses `going`, `interested`, and `declined`; `private` uses `going`, `maybe`, and `not_going`
  - `viewer_response`: the account's current response in the `rsvp_style` vocabulary, or null when it has not responded

- `permalink_url` is the Facebook Event page. It is distinct from `online_url`, which identifies where an online Event is hosted.

- Give `online_url` as the join link for an online Event, without checking whether it loads.

- `start_time` and `end_time` include the Event's UTC offset. `timezone`, when available, identifies the Event's IANA time zone.

- When presenting an Event, include its `permalink_url` and, when `start_time` is available, its Event-local start time.

- A malformed Event ID returns an error. An Event that is missing or not visible to the account returns the same not-found error, so tell the user the Event isn't visible to them, for example because it's private, rather than saying it was deleted or doesn't exist.

<!-- facebook-events-write-only:start -->
## Create and publish an event

```sh
/opt/hatch/bin/facebook-cli events create --name '<event name>' --start-time <YYYY-MM-DDTHH:MM:SS, optionally followed by Z or an offset such as -07:00> [--end-time <end, in the same format as --start-time>] [--timezone <IANA name, such as America/Los_Angeles>] [--location '<venue name or address>'] [--description '<event description>'] [--privacy <private (the default) or public>] [--online [--online-url '<join link>']]
```

- Facebook creates the Event and publishes it right away. The receipt carries the Event link, which can be shared.

- A time without an offset is read in `--timezone`, or in the user's Facebook timezone when `--timezone` is omitted. Turn a relative phrase such as "Friday at 7" into an absolute date first.

- `--privacy private` means only people the host invites can see the Event. Use `public` when the user asks for a public Event.

- `--online` marks an online Event, and `--online-url` adds its join link.

- Cover photos, ticket links, co-hosts, recurring schedules, invite lists, and Group or Page hosts are not available, so offer only the fields above.

## Edit an event the user created

```sh
/opt/hatch/bin/facebook-cli events edit --event-id '<numeric id from events search, events details or a receipt>' [--name '<new name>'] [--start-time <new start, in the same format as on create>] [--end-time <new end>] [--timezone <new IANA name>] [--description '<new description, or an empty string to remove it>']
```

- Only the fields passed change.

- A new time without an offset is read in `--timezone`, or in the Event's own `timezone` when `--timezone` is omitted.

- `--timezone` alone changes how Facebook displays the times and does not move them.

- Location, privacy, online setup and hosts cannot be edited.

- Only standalone, non-recurring Events the user created can be edited. Facebook refuses Group, Page and co-hosted Events.

- Facebook may notify guests of the change.

## Delete an event the user created

```sh
/opt/hatch/bin/facebook-cli events delete --event-id '<numeric id from events search, events details or a receipt>'
```

- Deleting cancels the Event for everyone and cannot be undone, so run it when the user asked to delete that specific Event.

- A receipt means Facebook accepted the deletion. The Event can stay readable for a short time.

## Read results and failures

- Report success only from a receipt. Every receipt carries `event_id`. A create receipt also includes the Event, and an edit receipt returns the updated Event.

- A rejection gives Facebook's reason, such as not being the creator, and says whether anything was changed. Explain the reason to the user.

- When Facebook refuses the account itself, for example with a security check, the error names the step the user takes on Facebook. The write may still have gone through, so check it before running the command again.

- After a timeout, or an error that says the outcome is unknown or that the write may still have gone through, do not repeat the command, because the change may already be on Facebook. Read the Event back with `events details` to check it. An Event that is still readable right after a deletion may already be deleted, so read it again later before reporting that the deletion failed.

- An uncertain create has no Event ID to read back. Tell the user the Event may already exist on Facebook, and ask them to check before creating it again.
<!-- facebook-events-write-only:end -->

# Trains and buses

- This guide covers a live train, long-distance bus or ferry search and the booking that follows. The sources are the operators' and resellers' sites, read in the browser and merged with the `transport` CLI, so the user compares several sites' departures as one list. `transport --help` and each command's `--help` describe the flags and the output.

## Gather the search inputs

- Establish where the journey starts and ends as the traveler names them, the local travel date, the time of day that matters, and the travelers with children's ages. Luggage, a bike, a class or a direct journey can change the ticket.

- A city with several long-distance stations is worth one short question; otherwise the main station serves. A return is a second search for the return date, shown as its own list after the outbound list.

## Read the sources

- `transport sites` names the sites for the journey from the country it runs in, whatever the traveler's residence: the operators and one reseller, each with its address and the browser's `assignment`.

```sh
mkdir -p ~/{writable_workspace}/travel/tokyo-osaka
/opt/hatch/bin/transport sites --country JP --from Tokyo --to "Shin-Osaka" --date 2026-12-21 --depart-after 08:00 --adults 2 --mode rail
```

- Start one `browser.browse` task per printed site in one step, `url` the site's `url` and `task` its `assignment`, adding a limit of the traveler's the flags lack, such as a class. The reads take several minutes.

- A read's result names the file the runtime wrote its departures to, as `departures_file` under `~/{writable_workspace}/browser_transport/`; that path is what `transport list`, `merge` and `route` read, as named, without reading or copying the file. A result without one carries the departures in its report alone: that JSON is saved by hand as its own file in the journey's directory, named for the site. A read that reports blocked, a site error or no departures has had its share of the search. A read still running six minutes after it started will not report, and its window can close (`browser.windows`, `action` `close`).

- Departures reach the user through the list, shown as soon as an operator's read reports: merge what has reported and present it, noting which site is still being read. When the operators' reads ended without departures, the first reseller's report is shown the same way. A later report merges again, and a second list carries the departures the first lacked or that undercut a listed one.

- `transport list` prints one line per departure from each file, for choosing rows without reading the files by hand. `transport merge` builds the one list from the files, each under its site id, with the journey's currency and `--travelers` for everyone searched for; a single file merges too, so the list and the booking read one file. When the traveler narrows the time of day after the reads, `--depart-after` and `--depart-before` on the merge present the files already read.

```sh
/opt/hatch/bin/transport merge --source smartex=~/{writable_workspace}/browser_transport/smartex-3f9a1c2e.json --source jr_east=~/{writable_workspace}/browser_transport/jr_east-8b0d41e7.json --currency JPY --travelers 2 --out ~/{writable_workspace}/travel/tokyo-osaka/transport.json
```

- The source files and the merged file stay as written until the user has chosen; the booking reads the site the merged file points at.

- A seat reservation or a supplement on a separate base ticket, such as a private railway's limited-express seat, is a different product: the assignment leaves it out, and a traveler who asks for one books it on the operator's site with [browser booking](/opt/muse/assets/booking/references/browser-booking.md).

## Present the options

- Four to eight distinct departures from the merged list's `lines` make a good list: the best totals, the departures closest to the asked time, a direct journey when one exists, and a row from each site that returned departures.

- Show them as one native list with `widget.create_list_widget` (namespace `widget`, loaded with `tool_search.load_tool_namespace`), `language` the reply language, titled with the journey's two places, the local date and travelers in its `subtitle`. Each departure is one `type: "transport"` row whose `data` names the merged file and the departure's `pointer`.

- `title` and `subtitle` are written in the reply language. A tap sends the title as the user's message, so the title names the departure on its own: the journey's ends, the local departure and arrival times, and the service. The `subtitle` carries the duration, the changes, the operator, the total with its currency, the class and the seat.

```json
{"type":"transport","title":"Tokyo → Shin-Osaka · 09:00 → 11:27 · Nozomi 23","subtitle":"<the duration, the changes, the operator, the total with its currency, the class and the seat, in the reply language>","data":{"transport_file":"~/{writable_workspace}/travel/tokyo-osaka/transport.json","json_pointer":"/offers/0"}}
```

- With `present_now: false`, the returned embed token takes the rows' place in the reply, introduced by the journey. A message that repeats a row's title is the user's pick of that departure, as is a choice by position, time or service. When the list cannot render, the `lines` serve as a short list with where each departure books.

## Choose and book

- `transport route` on the chosen row names the site whose departure it is, the page the booking starts from and the departure's facts. Its `site.booking`, when the site has one, names the identity documents the site books with, the countries whose national ID cards it takes (`national_id_countries`) and the payment deadline. Put those in the booking task: the travelers' `traveler://<id>` references fill the site's ID field from a saved national ID card issued by one of those countries, else from a saved passport, and the task stops to ask when a traveler has neither. A `captcha` of `site_own` says the site puts its own CAPTCHA before searches and bookings: the booking task meets it as [browser booking](/opt/muse/assets/booking/references/browser-booking.md) says, with the browser's bot-challenge specialist, not as blocked automation. `notes` is one sentence of the site's own rules; it goes into the booking task's text as it stands. The reply states the deadline of a pay-later booking. The list's ferry sources are resellers; a ferry route whose vehicle space or reservation the operator alone sells, as the skill's Websites section names, is read and booked on the operator's site with `browser.browse`.

- The booking runs on the routed site with [browser booking](/opt/muse/assets/booking/references/browser-booking.md) from the routed `booking_url`, with the exact departure in the assignment: operator, service, stops, local date and times, class and travelers. [Checkout](/opt/muse/assets/booking/references/checkout.md) covers the final refresh, worse terms, approval, an uncertain result and cancellation.

- A routed site with `device_browser` books in the browser on the traveler's device when the browser status lists one: start its booking task with `browser` set to `device`, with no question about which browser to use. Without one, it books in the cloud browser as usual.

- When the routed site's `account` is `required` and no saved login for it exists, say so in one line before the booking starts, and offer the other listed operator that sells the same departure or the site's link to book themselves; book where the traveler chooses.

- When the site's price, departure, class or terms differ from the list, the difference and the strong alternatives from the merged list go back to the user before paying. The report names the confirmation number, the ticket delivery, the departure stop and local time, and the change and refund deadline.

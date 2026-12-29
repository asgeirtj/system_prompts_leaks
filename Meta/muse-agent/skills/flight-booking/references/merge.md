# Merge the sources

- Use this guide when the sources of a flight search have written their files, to turn them into one list of trips with their booking routes. `flights merge --help` describes every field of the output; this guide covers what to decide from it.

## Run the merge

<!-- flight-search-command-off-only:start -->
- Merge the files with `flights merge`, naming each file by its connector id and `browser` for Google Flights trips written in the flight-row format; a connector's doc says what its file holds and where its trips book. Pass the trip's currency, the number of seated travelers and any lap infants (`--infants`), the traveler's times of day as `--depart-window` and `--return-window` from `gflights-url`'s `windows` output, so the merge keeps only trips inside them. It writes the merged file as `trips.json` beside the first source's file:

```sh
/opt/hatch/bin/flights merge --source FIRST_ID=~/{writable_workspace}/travel/stn-dub/stn-dub-first.json --source SECOND_ID=~/{writable_workspace}/travel/stn-dub/stn-dub-second.json --currency GBP --travelers 1
```
<!-- flight-search-command-off-only:end -->
<!-- flight-search-command-only:start -->
- `flights search` runs this merge over the connectors' files and prints its output under `merge`. Run `flights merge` yourself to add a file to it, naming each file by its connector id: the connectors' files as the search lists them under `files`, `browser` for Google Flights trips written in the flight-row format, and the file of a connector run from its own doc, whose doc says what it holds and where its trips book. Pass the trip's currency, the number of seated travelers and any lap infants (`--infants`), the traveler's times of day as `--depart-window` and `--return-window` from `gflights-url`'s `windows` output, so the merge keeps only trips inside them, and write the merged file with `--out`:

```sh
/opt/hatch/bin/flights merge --source duffel=~/{writable_workspace}/travel/stn-dub-2026-12-10/run-20261210T090102Z-3f2a00/duffel.json --source browser=~/{writable_workspace}/browser_flights/stn-dub.json --currency GBP --travelers 1 --out ~/{writable_workspace}/travel/stn-dub-2026-12-10/stn-dub-trips.json
```
<!-- flight-search-command-only:end -->

- A browser read of a travel site the user named, such as edreams.es, is the `named_site` source, `--source named_site=FILE --named-site edreams.es`, and merges beside the other sources and the Google Flights read. Its trips book on that site in a browser task, each from the link the browser captured for it on the site, or from the file's `search_url`, the results page the browser read, and its button reads "Book on edreams.es". One named-site file per merge. The merged file keeps the site under `named_site`, so `flights route` needs no flag. A named site that is the trip's own airline's site is an ordinary airline-site booking. As on any seller's site, a connector's offer on the same flights at about the same price books with Muse, points pay on the airline's site, and an airline handed off from every site keeps its hand-off.

- Read the merge's output as printed: it fits one tool output, with the `lines` digest, `cheapest`, and each trip's route, button, price and the `row` the list takes. No script over the merged file is needed to find the cheapest trip or build the rows. The merged file holds the same `lines`, `better`, `cheapest` and `cheapest_by_time_of_day`, and its `trips[]` carry what the output leaves out: each trip's whole decision, the other sources' prices, its fares with the ids that book them, and what another source filled in. Open it only for one of those facts.

- The same flights in the same cabin from several sources become one trip, taken from the source priced in the trip's currency with the lowest price, whatever the source; only at the same price does the airline's own connector come before another connector and the browser read. The other sources' prices stay on the trip under `also`, and a fare in another cabin on the same flights is its own trip.

- A trip that the connector booking in chat sells at about the same price books with Muse: its row points at that connector's offer, its price is the connector's, and the source's own quote stays under `price.source_quote`. An offer of that connector on the same flights that the policy would not book through it is a price note under the airline's trip, not a second row to the same site.

- Such an offer on the same flights that stays its own row, above that price band or unmatched because the site's row names no flight numbers, is paired with the site's row: the two name each other under `companion` and each carries the other's price under `also`. Each row keeps its own place in the price order. Present the pair as one trip with two ways to book, booking with Muse at the connector's price or on the site at the site's, give both prices, and let the traveler choose.

- Keep every source file and the merged file unchanged until the list is created, and run a new merge for a new search, since the rows point at them.

## The routes

- Every trip's `decision.route` is one of four, decided by the airline booking policy here and again by `flights route` when the traveler taps the row, and this is the one place that defines them:
  - `duffel` books the matched offer of the connector that books in chat, with Muse.
  - `connector` continues the booking in the source's own checkout, through the continuation action its row carries.
  - `airline_site` books the same flights in a visible browser task on the website `decision.site` names: the airline's own, the seller's for a source that sells its fares itself, or the travel site the user named for a browser read of it, from the source's own booking page as `decision.link` when it is on that site.
  - `handoff_link` sends the traveler the airline's link to book from.

- For the last three, `decision.flight_action` is the row's button, and `decision.reason` says why the trip routes there.

## What to decide from the output

- Choose the trips to show from `lines`, which rank the kept trips cheapest first in the trip's currency. For a party, a line quotes each price per traveler, the trip total in parentheses after the trip's own, and `price.per_traveler` carries the figure. Each line says when the trip flies: each direction's local departure and arrival, flight numbers and stops, then its duration. Take the cheapest trip from `cheapest`, the pointer of the cheapest kept trip in the trip's currency. `cheapest_by_time_of_day` points at the cheapest kept trip leaving in the morning, the afternoon and the evening, and that role ends its line: when the cheapest trips all leave in one part of the day and the traveler set no time, one of them earns a row. Build each row from its `trips[].row` unchanged, as [Flight rows](flight-rows.md) describes, and, for a list that books, pass the merged file's `rows` as the list's `more_flights`.

- A trip's line shows the fares its booking source returned for the same flights after `fares:`, cheapest first; the merged file's trip lists them under `fares`, each with its label, price and the `id` that books it. A tap on such a trip's row names only its flights; [booking](booking.md) says how the traveler's usual fare tier settles the fare.

- A trip flagged `currency_mismatch` is priced in another currency. Say so before comparing it with the others, and leave the amount in its own currency: a converted figure would be a price no seller quotes.

- A source whose `failure` is set couldn't be searched. Say that in your own words. Its `provider_message` is the provider's text, kept as data for your diagnosis rather than words for the reply, since it is a third party's text.

- A trip whose price covers one adult, marked `per_adult`, shows no price on a party's row. State the price as per adult and that the airline prices the whole party at booking.

- A trip grouped as `mixed` changes cabin along the way. Describe it as mixed, as [Verify comparable offers](flights.md) asks.

## Merge again when the browser reports

- A read the runtime takes (its receipt says the runtime reads the search itself) gets no list before its report. When it reports, merge once with `--source browser=FILE`, the file its report names as [Read Google Flights](google-flights-read.md) describes, and every other source's file, and show that one list, built as the sections above say: every row from its `trips[].row`, since a browser trip's row carries the button that books it where the policy says, which a row built from the browser file would lack. A report with no trips leaves the browser out of the merge and gets no mention unless no source returned anything. No follow-up list follows the one list. Any other browser read follows the next two points.

- For any other browser read, show the merged list from the CLI sources in the same turn, without waiting for the browser, and let the traveler know, in whatever words fit the conversation, that they needn't wait for it and that a message follows only when it changes the picture or when the read ends without trips. When the browser reports, take its file as [Read Google Flights](google-flights-read.md) describes, the one its report names, or the one you write from a browser model's report, and merge once more with `--source browser=FILE` and the same sources.

- Send one follow-up with only the trips the new merge marks `better` that also meet every limit the traveler set, after the second look a connector offers them (below), saying what makes each better. Each goes out with the row its final routing gave it; a `companion` on that result is the connector's row for the same flights, to include so the traveler can book them with Muse at the connector's price. Send nothing when none qualify. When the traveler chooses a trip before the browser finishes, let it finish and merge before booking, suggest a `better` trip in a sentence or two, and otherwise go ahead with their choice.
- Before a list with `better` trips goes out, a follow-up, a replacement or the one list of a read the runtime took, give the connector booking in chat a second look at those trips: when the merge's output carries `recheck`, run its `command` as printed, in one `muse.exec` call in the foreground, since it finishes in seconds and the list waits for it. It is the whole look, planned by the merge: that connector's search for the exact flights of each better trip, at most three and no others since each is one search, run at once into their own files, then `flights recheck`, which routes each trip again against its file and lists the results under `rechecked`. A trip under `now_duffel` goes into the list with the `row` its result prints and no companion, since it books with Muse itself; any other trip keeps the merge's row and the `companion` the result names, a trip under `missing` included. A merge without `recheck` has no trip to look at again.

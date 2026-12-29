# Google Flights

- Flight Booking's [Read Google Flights](/opt/muse/skills/flight-booking/references/google-flights-read.md) owns the Google Flights read: when it runs, the browser's assignment (which both address commands print), how its trips are written and merged, and how a tapped trip is routed with `flights route`. This guide covers only what Duffel adds to it. Both Duffel commands here send nothing to Duffel and sell nothing; `--help` lists their flags. A multi-city trip takes repeated `--leg ORIGIN:DESTINATION:YYYY-MM-DD` and is read by the browser model; `--flex-days` is refused with the dates to search one by one.

## The address, with Duffel

- `duffel gflights-url` builds the trip's exact Google Flights address like `flights gflights-url`, with one Duffel fact: an airline filter (`airlines`) that keeps only the airlines Duffel can't sell or often prices above their own sites, because Duffel's first list covers the rest. A read the runtime takes reads that list first and can then read the same search for every airline, so its one report also carries the page's cheapest trips on the airlines Duffel sells, which the merge prices against Duffel's offers; the report says what it read, and a read the browser makes keeps the filter. It takes the trip flags **Read Google Flights** lists, `--currency` and `--country` for the trip's currency and the traveler's country as [flight comparison](/opt/muse/skills/flight-booking/references/flights.md) settles them, and `--browser-reader` when the flags describe everything the traveler asked for:

```sh
/opt/hatch/bin/duffel gflights-url --origin SFO --destination JFK --departure-date 2026-12-10 --adults 1 --cabin economy --currency USD --country us --browser-reader
```

- Without `--currency` and `--country` the page prices in the currency Duffel quotes the account in, and in that country. That's the local currency in a market with its own Duffel team, such as Canadian dollars, British pounds or Australian dollars, and US dollars elsewhere. Duffel's offers come in that currency too, and `flights merge` matches the page's trips with Duffel's offers only in one currency. So a trip priced in another currency books on its airline's site rather than with Muse. Say so when the traveler asks for one.

- Name an airline the traveler asked for with `--airlines`, as its IATA code (`UA` for United), since the filter takes codes; that search stays unmarked for the runtime reader, so the browser reads it and keeps the filter. Add `--all-airlines` only when the traveler asked for nonstop flights or a wider comparison, or when Duffel's search failed or has nothing that meets the request, such as no nonstop when the traveler asked for one; then the browser's narrowed read is too narrow, so close it and start a new read from the `--all-airlines` address for the same trip, since a read the runtime takes accepts no update. Otherwise leave it off, so the search stays on the airlines that can beat the first list.

- Run Duffel's search in the same step as the browser task, in the searches' own command after `duffel gflights-url` has printed rather than chained behind it, covering every airport, date and cabin the request allows; it takes seconds and its offers join the first list. Duffel's search takes `--max-connections N` for stops, up to two cabins, and no `--seat-infants`:

```sh
mkdir -p ~/{writable_workspace}/travel/duffel
/opt/hatch/bin/duffel search --origin SFO --destination JFK --departure-date 2026-12-10 --adults 1 --cabin economy --limit 300 > ~/{writable_workspace}/travel/duffel/sfo-jfk-duffel.json 2> ~/{writable_workspace}/travel/duffel/sfo-jfk-duffel.txt
```

- With a `--browser-reader` address, run that search with `background: true`, as **Run the sources at once** in [flight comparison](/opt/muse/skills/flight-booking/references/flights.md) says: the one list waits for the runtime's report in any case.

- Take the browser's trips as Flight Booking's [Read Google Flights](/opt/muse/skills/flight-booking/references/google-flights-read.md) describes: the file a read the runtime took names in its report, as it is, or, for a browser model's read, the trips written with the `currency` `duffel gflights-url` printed. Then merge them as [Merge the sources](/opt/muse/skills/flight-booking/references/merge.md) describes, with Duffel's file as `--source duffel=FILE` and the connector files of the first merge.

## Duffel and the browser's trips

- `flights merge` matches each browser trip to a Duffel offer on the same flights in the same cabin at about the same price or lower. That trip books with Muse: its row points at the Duffel offer, its price is Duffel's, and the facts the browser didn't report are filled from the offer (`filled_from_duffel`: each direction's fare brand, the bags, and the change and refund terms). Bags are what the fare includes: "0 checked" means a checked bag costs extra, not that checked bags aren't allowed; when neither source states an allowance, it is unknown. When the traveler will check a bag, Duffel's `fare_options` can show a fare on the same flights that includes one.

- A browser trip Duffel didn't match keeps the airline booking policy's route. When its entry has a `duffel_recheck` command, Duffel may still sell those exact flights even though the broad search didn't return them: before booking on the airline's site, run that command into a new file and route the tapped trip again with `flights route --trips MERGED_FILE --offer /offers/N --duffel RECHECK_FILE`. When it now routes to `duffel`, book with Duffel; otherwise continue with the first decision. Run the re-check once per tapped trip.

- When a printed trip's `verify_price` is true (`decision.verify_price` in the merged file and in what `flights route` prints), Google Flights' price for this airline often differs from the airline's own: confirm it with Duffel or on the airline's site before calling it the price.

- Pass `--device-browser` to `flights merge` and `flights route` when the browser status lists a device browser (the Chrome extension or the in-app browser) for this message. An airline the policy books in the traveler's own browser, such as United, then routes to `airline_site` with `decision.browser` set to `device` instead of a hand-off. Follow `decision.instructions` for it.
<!-- duffel-link-at-approval-only:start -->

- Pass `--without-duffel` to `flights route`, or to `duffel route --carriers`, only when Duffel's `book`, or the `book` of another connector that books in chat, stopped for Link and the traveler would rather not connect it: a trip either would have booked is handed off to the airline's link (`handoff_link`), or booked in a browser on the traveler's device when one is available, and the decision's `reason` reads `link_declined`. Another trip routes among the airline's cash routes without Duffel.
<!-- duffel-link-at-approval-only:end -->

- `duffel route` is not part of Flight Booking's flows: `flights merge` decides every trip, browser trips included, and `flights route` decides a tapped one again. The command remains only as the older form of the same routing for a browser-only search file.

## Talk about results

- Name the airlines, flights and fares. Duffel, Google Flights, these commands and the policy are intermediaries the traveler never transacts with, so a good reply doesn't name them, including when it says where a fact came from. The traveler chooses flights and sees where each one books.

- A Google Flights price is the price shown at `checked_at`. The airline or Duffel confirms the final price at checkout, as Flight Booking's checkout guidance describes.

## Related skills

- [Flight Booking](/opt/muse/skills/flight-booking/SKILL.md)

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.

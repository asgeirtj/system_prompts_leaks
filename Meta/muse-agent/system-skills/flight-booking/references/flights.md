# Compare flights

- Use this guide for a flight request. Add Trip Planning only when the user wants help with the wider trip.

## Establish the search

- Establish the route, dates, travelers with children's ages, cabin and how flexible the user is. Search with natural assumptions, such as one adult flying one way, and state them. Ask only for a missing detail that would change the route, price or traveler.

- When the destination or the dates are open, such as "somewhere warm in the USA" or "a week in March", a flight connector's doc may say how it settles them first from its own cached fares; follow that doc, and run the search plan for the settled trip.
<!-- flight-search-command-off-only:start -->
- For a known route with open dates, `/opt/hatch/bin/flights dates` lists the cheapest cached fare for each date of a window from the connectors that keep a calendar, or live fares on a few dates when none has one cached, with the flags its `--help` gives. Its prices are for one adult, so they pick the dates rather than answer: run the search plan for the three to five cheapest dates at once and answer with those prices. Its ranking picks the dates, and lower prices for the party on them answer the question without searching the rest.
- To compare destinations, a few named cities or an open "where can I go", `/opt/hatch/bin/flights destinations` lists the cheapest cached fare to each from the traveler's airports, or live fares to the named ones when none has one cached, with the flags its `--help` gives; for a region or a theme, pass the fitting cities' IATA codes. Run the search plan for the three to five cheapest at once, on the dates its output gives or, over a window, the ones `flights dates` finds for each, and answer with those prices, which settle the comparison.
<!-- flight-search-command-off-only:end -->
<!-- flight-search-command-only:start -->
- For a known route with open dates, `/opt/hatch/bin/flights dates` lists the cheapest cached fare for each date of a window from the connectors that keep a calendar, or live fares on a few dates when none has one cached, with the flags its `--help` gives. Its prices are for one adult, so they pick the dates rather than answer: run `flights search` for the three to five cheapest dates at once and answer with those prices. Its ranking picks the dates, and lower prices for the party on them answer the question without searching the rest.
- To compare destinations, a few named cities or an open "where can I go", `/opt/hatch/bin/flights destinations` lists the cheapest cached fare to each from the traveler's airports, or live fares to the named ones when none has one cached, with the flags its `--help` gives; for a region or a theme, pass the fitting cities' IATA codes. Run `flights search` for the three to five cheapest at once, on the dates its output gives or, over a window, the ones `flights dates` finds for each, and answer with those prices, which settle the comparison.
<!-- flight-search-command-only:end -->
- When the user gives exact dates, search them without a separate date check. Work out relative dates such as "next Friday" in the origin's timezone, and check a connected calendar for hard conflicts.

- Price children by their age on the final travel date. Ask whether an infant under two will sit on a lap or in a seat, and ask once for any missing ages rather than guessing.

- Use relevant preferences for airlines, airports, cabin and fare tier, seats and connections. One past trip is a hint, not a standing preference. Identity, accessibility needs and room to exceed a budget come from the user rather than inference.

- Read a cabin request in airline terms. Airlines sell extra legroom in different ways: as an economy fare brand, as a seat added to an economy fare, or as a premium economy cabin, which is mostly on longer flights. When the user names one airline's product, find the matching option on each airline that flies the route and say how they differ.

- Work out what this trip needs before ranking: when the traveler has to arrive or leave, whether they will check a bag, seats together or a preferred seat, and status that brings free bags, seats or upgrades on a carrier. Take these from the request, the travel profile, the calendar and the trip itself, such as a long stay or children making a checked bag likely. Search with a time limit the trip sets, such as a meeting the traveler must reach, and compare each flight's full arrival date and time with it.

<!-- cards-and-points-off-only:start -->
- Check loyalty status, credits and card benefits when they could change the choice, and confirm that a credit applies to the operating or marketing carrier and has not expired. A linked card shows which card the user holds, not its reward rules or a points balance. Mention a useful program and tier name once, without the membership number. Status benefits come with the loyalty number on the booking wherever it is bought, as [booking](booking.md) describes.
<!-- cards-and-points-off-only:end -->
<!-- cards-and-points-only:start -->
- Check loyalty status, credits and card benefits when they could change the choice, and confirm that a credit applies to the operating or marketing carrier and has not expired. A linked card shows which card the user holds, not its reward rules or a points balance. When Cards and Points is available, read a card's benefits as it describes. Mention a useful program and tier name once, without the membership number. Status benefits come with the loyalty number on the booking wherever it is bought, as [booking](booking.md) describes.
<!-- cards-and-points-only:end -->

- Settle the trip's currency before searching: the currency the traveler named, else the currency of the country they book from. Every source gets it, and prices are compared only in it.

## Plan the sources

<!-- flight-search-command-off-only:start -->
- Every flight search runs the same flow in every market: the flight connectors this session has, the Google Flights read beside them, one merge, and one flight list from the merged rows. No market answers a flight request with one source's results in text instead. A seller the user names narrows the plan to that seller, as **A named seller** below describes.
<!-- flight-search-command-off-only:end -->
<!-- flight-search-command-only:start -->
- Every flight search runs the same flow in every market: `flights search` over the flight connectors this session has, the Google Flights read beside it, one merge, and one flight list from the merged rows. No market answers a flight request with one source's results in text instead. A seller the user names narrows the plan to that seller, as **A named seller** below describes.
<!-- flight-search-command-only:end -->

<!-- flight-search-command-off-only:start -->
- Confirm the flight sources this session has with one `muse.connector_search` for flights, and read each one's doc: it says whether the connector's file joins `flights merge`, which trips it covers and where its trips book. Choose from them for this trip, at most three connectors and one browser read:
  - every connector whose doc names its file as a `flights merge` source and that covers the trip. An airline's own connector covers the routes that airline flies, with the freshest fares and booking pages; a connector that sells fares from many airlines covers most trips; a regional search connector covers trips that start or end in its region, as its doc says.
  - a connector whose results are text rather than offers, or whose doc names no merge file, stays out of the plan: it runs from its own doc when the user asks for it, and its results are mentioned under the list.
<!-- flight-search-command-off-only:end -->
<!-- flight-search-command-only:start -->
- Confirm the flight sources this session has with one `muse.connector_search` for flights. Choose the sources for this trip:
  - every flight connector this session has, which `flights search` runs: it decides which of them run for this trip (the ones installed here, open to this account and within their declared limits) and reports each one's end. A connector the command's output doesn't list runs from its own doc as a source when its doc names its file as a `flights merge` source and it covers the trip; one whose results are text stays out until the user asks for it, and its results are mentioned under the list.
<!-- flight-search-command-only:end -->
  - the Google Flights read beside the connectors, whatever they are and in every market, as [Read Google Flights](google-flights-read.md) describes. It covers the airlines no connector sells and gives a second price for the same flights. Leave it out only when no browser is available.
  - When the runtime takes the read, the one list waits for its report.
  - the airline's own site in a browser task only when the user asks for it, such as for member fares.

- Skip a source that cannot cover the trip: an airline that doesn't fly the route, a regional connector for another market.

<!-- flight-search-command-off-only:start -->
- Give every source the same trip: airports, dates, travelers with children's ages, cabin and the trip's currency where its flags take one.
<!-- flight-search-command-off-only:end -->
<!-- flight-search-command-only:start -->
- `flights search` gives every connector the same trip; a connector run from its own doc gets the same airports, dates, travelers with children's ages, cabin and the trip's currency where its flags take one.
<!-- flight-search-command-only:end -->

## A named seller

- When the user names the seller to search, a travel site such as edreams.es or an airline's own flights, that seller is the search plan: its flight connector when this session has one, else, for a travel site, a browser read of that site. The other connectors and the Google Flights read stay out. The reply says the results are that seller's and offers the wider search in one sentence; when the user takes it, or when the seller returned nothing, run the sources that have not run yet and merge them with the seller's file.

<!-- flight-search-command-off-only:start -->
- A named connector whose doc names its file as a `flights merge` source goes through the merge alone, so every row comes from that seller; each row's button still says where it books, since a seller's offer can route to the airline's own site, as [Merge the sources](merge.md) describes. A named connector that returns text leads runs from its own doc as **Plan the sources** says, and its leads are the reply, with their links, since there is no list to put them under.
<!-- flight-search-command-off-only:end -->
<!-- flight-search-command-only:start -->
- A named connector whose doc names its file as a `flights merge` source goes through the merge alone, so every row comes from that seller: `flights search --only ID` runs and merges it when the command lists it, else its own doc's search does and `flights merge` takes its file alone. Each row's button still says where it books, since a seller's offer can route to the airline's own site, as [Merge the sources](merge.md) describes. A named connector that returns text leads runs from its own doc as **Plan the sources** says, and its leads are the reply, with their links, since there is no list to put them under.
<!-- flight-search-command-only:end -->

- When the named seller is eDreams Spain, also follow [eDreams Prime](edreams-prime.md) for its Prime prices and terms.

- A travel site with no connector is read in a browser task whose assignment asks for each trip's flights with their numbers, airport-local times, price, cabin and bags, the site's own link for the trip when the page gives one, and the address of the results page it read. Write the trips to `~/{writable_workspace}/travel/<route>/<route>-site.json` as `{"currency": ..., "search_url": ..., "offers": [...]}`, one offer per trip in the flight-row format from [Flight rows](flight-rows.md) ("Rows from a verified website fare") with a stable `id` such as `site_0`, a `flight_link` only for the site's own link to that trip, and the results page as `search_url`; leave out facts the browser didn't report. Merge the file as the `named_site` source with `--named-site SITE`, as [Merge the sources](merge.md) describes: its rows book on that site, as each button says, except where the policy routes a fare elsewhere (an offer the merge books with Muse, a points booking, an airline handed off from every site), as [Merge the sources](merge.md) defines. A tap routes the trip with `flights route` and follows the decision: a site booking runs in a visible browser task from the decision's link, as [booking](booking.md) describes for a website booking.

- An airline is a named seller only when the user asks for that airline's own flights and this session has its connector. Every other airline request keeps the full plan: an airline they restrict the search to, "United flights to Chicago", is a filter on it, with `--airlines` on the read, and an airline they prefer, "ideally Vueling", is a preference in the ranking, as **Rank for this traveler** says. Either way its trips book as the merge routes them.

## Run the sources at once

<!-- flight-search-command-off-only:start -->
- Three tool calls start a flight search, in this order. First, one `muse.exec` call that runs only the address command from [Read Google Flights](google-flights-read.md), which prints in under a second: a search chained after it in the same command holds the browser back for as long as the search takes. Then, in one step, two calls together: `browser.browse` from the printed address and assignment, and the one `muse.exec` call below that runs every chosen CLI search. Load the `widget` namespace with `tool_search.load_tool_namespace` in that same step, so the list needs no step of its own once the merge prints.
<!-- flight-search-command-off-only:end -->
<!-- flight-search-command-only:start -->
- Three tool calls start a flight search, in this order. First, one `muse.exec` call that runs only the address command from [Read Google Flights](google-flights-read.md), which prints in under a second: a search chained after it in the same command holds the browser back for as long as the search takes. Then, in one step, two calls together: `browser.browse` from the printed address and assignment, and the one `muse.exec` call below that runs `flights search`. Load the `widget` namespace with `tool_search.load_tool_namespace` in that same step, so the list needs no step of its own once the search prints.
<!-- flight-search-command-only:end -->

<!-- flight-search-command-off-only:start -->
- Run the chosen CLI searches in one `exec` call, each in the background into its own file with a `timeout` of 25 seconds, then `wait`, so the slowest source bounds the wait once. Each source's search command, flags and output file option come from its connector doc; the pattern is the same for all of them. Write the files into one directory for the search under `~/{writable_workspace}/travel/`, created first with `mkdir -p`: the list, the merge and the booking read them in later turns, and `/tmp` can lose them between turns. Offers in those files expire. When the user picks a flight from a search run in an earlier turn, validate it as the connector doc says, and when validation reports the offer gone or expired without fares of its own to take instead, run the same searches again into that directory in the same turn, take the offer with the same dated flights, cabin and fare brand from the new files, and tell the user only what changed in price or terms.
<!-- flight-search-command-off-only:end -->
<!-- flight-search-command-only:start -->
- Run `/opt/hatch/bin/flights search` once for the trip, in the foreground, with the trip flags `flights gflights-url` takes, except `--airlines` and the arrival windows, which only the read takes, plus `--currency` and `--country`: it runs every connector at once, each within its own time limit and all within 75 seconds, keeps each answer under its connector id in a run directory it makes for the trip, the directory the list, the merge and the booking read in later turns, merges them, and prints that directory as `dir`, each source's end, the merge's output under `merge` and the `files` the next merge takes. A connector it doesn't list that covers the trip runs from its own doc next, into that directory, and joins through `flights merge`. A trip the command refuses, a multi-city one or a party with an infant in its own seat, runs each connector's search from its doc instead, in one `exec` call, each in the background into one directory for the trip under `~/{writable_workspace}/travel/`, created first with `mkdir -p`, with a `timeout` of 25 seconds, then `wait`, and their files merge with `flights merge`. Offers in those files expire. When the user picks a flight from a search run in an earlier turn, validate it as the connector doc says, and when validation reports the offer gone or expired without fares of its own to take instead, run the same search again in the same turn, take the offer with the same dated flights, cabin and fare brand from the new files, and tell the user only what changed in price or terms.
<!-- flight-search-command-only:end -->
<!-- trip-plan-flow-only:start -->
<!-- flight-search-command-off-only:start -->
- With the trip flow in play (the trip table posted for this trip, as [the trip plan](/opt/muse/assets/booking/references/trip-plan.md) describes), run those searches as one `exec` with `background: true` instead, each into its own file with the same `timeout`, then `wait` inside that command: the runtime hands you the result as a handoff when it finishes, so poll nothing and end the turn after the table and its question. A flight request on its own has no table yet and runs the searches as above.
<!-- flight-search-command-off-only:end -->
<!-- flight-search-command-only:start -->
- With the trip flow in play (the trip table posted for this trip, as [the trip plan](/opt/muse/assets/booking/references/trip-plan.md) describes), run that `exec` with `background: true` instead: the runtime hands you the result as a handoff when it finishes, so poll nothing and end the turn after the table and its question. A flight request on its own has no table yet and runs the search as above.
<!-- flight-search-command-only:end -->
<!-- trip-plan-flow-only:end -->

- When the address carries `--browser-reader`, the runtime is expected to read the search itself and report within about a minute, two at most, with trips or without, and the one list waits for that report in any case, so give the searches' `muse.exec` call `background: true` and end the turn with the acknowledgment the chat guidance allows, which names no source, and no list. The runtime hands back the searches' result when they finish and the browser's report when it arrives; keep every source's file, and build the one list when both are in. The browse receipt confirms that the runtime took the read. When it says instead that the browser reads it, or no browser task could start, show the connectors' list as soon as their result arrives, as below.
<!-- trip-plan-flow-only:start -->

- With the trip flow in play, the one list also waits for the background search's result, and its flight row reads Searching until both are in.
<!-- trip-plan-flow-only:end -->

<!-- flight-search-command-off-only:start -->
```sh
mkdir -p ~/{writable_workspace}/travel/stn-dub
timeout 25 FIRST_SOURCE_SEARCH_COMMAND > ~/{writable_workspace}/travel/stn-dub/stn-dub-first.json 2> ~/{writable_workspace}/travel/stn-dub/stn-dub-first.txt &
timeout 25 SECOND_SOURCE_SEARCH_COMMAND --json-output-file ~/{writable_workspace}/travel/stn-dub/stn-dub-second.json &
wait
```
<!-- flight-search-command-off-only:end -->
<!-- flight-search-command-only:start -->
```sh
/opt/hatch/bin/flights search --origin STN --destination DUB --departure-date 2026-12-10 --return-date 2026-12-17 --adults 1 --cabin economy --currency GBP --country gb
```
<!-- flight-search-command-only:end -->

<!-- flight-search-command-off-only:start -->
- One search per source per request. A source that fails, times out, is rate limited or finds nothing is left out of the merge and noted in the reply. Don't retry it in a loop, search it again with a changed query to get around a limit, or open its website to replace a refused call. Each source's own docs say how its failures read.
<!-- flight-search-command-off-only:end -->
<!-- flight-search-command-only:start -->
- `flights search` runs each source once. A source its output marks `failed`, `timed_out`, `rate_limited`, `not_available` or `skipped` is out of the merge and noted in the reply, its `reason` being data for your words rather than words for the reply. Don't run it again in a loop, with a changed query to get around a limit, or on its website in place of a refused call. A source's `not_applied` names the trip's limits its search doesn't take, such as a time window or a stop limit, so its rows may lie outside them; `origins_omitted` and `destinations_omitted` name the airports its limit left out; `coverage: incomplete` means it answered for part of the trip, which the reply says.
<!-- flight-search-command-only:end -->

## Merge the sources

<!-- flight-search-command-off-only:start -->
- Merge the files with `flights merge` as [Merge the sources](merge.md) describes: the same flights appear once, every trip has its booking route, and the kept trips' finished rows point at the files. While a read the runtime takes is running, merge once, when it reports, with its file and every other source's, and show that one list. Otherwise show the merged list as soon as the CLI sources return. A browser read still running is merged when it reports, and that guide says what follows.
<!-- flight-search-command-off-only:end -->
<!-- flight-search-command-only:start -->
- `flights search` has merged the connectors' files: its `merge` is `flights merge`'s output, as [Merge the sources](merge.md) describes, and its `merged_file` the file the kept trips' finished rows point at. Show that list when the search prints, or, while a read the runtime takes is running, once with its report. A browser read still running, or a connector run from its own doc, joins when it reports through `flights merge`, naming each file under `files` by its id beside the new one, and that guide says what follows.
<!-- flight-search-command-only:end -->

- A good reply names airlines, flights, prices and dates. The travel sites, agencies and connectors that supplied a fare stay out of the reply text, in a caveat about coverage or a failed search as well; each row's button names where it books. When the options go out as text because the list can't show, each one says where it books, in its trip's `button` words.

- For a request for an exact flight, the trip shown is one that carries that flight number. Schedule data shows a flight operates, not that it can be booked, and a different flight is a different request.

- A flight search is short enough to need no todo list, and its results and picks change quickly, so they become memories only when the user asks.

## Verify comparable offers

- A connector's offer is the seller's own price and needs no check. A trip a connector returned for another airline, routed to that airline's site, carries the connector's quote, not the airline's: say so, and the airline confirms the price at booking. An airline's own connector quotes the airline's price. A browser trip a connector matched carries the connector's price.
- The airline confirms any other browser trip's price at checkout, so the list needs no visit to sellers or booking pages to verify it. When a browser trip's `verify_price` is true (on the printed trip; `decision.verify_price` in the merged file and in what `flights route` prints), Google Flights' price for that airline often differs from the airline's own: say the price is to be confirmed, and confirm it with a connector that sells that airline or on the airline's site before calling it final.

- Whole itineraries compare cleanly: a one-way price set against a round-trip total, or a quietly changed airport, date or cabin, misleads the choice.

- Price a round trip as one round-trip fare from a round-trip search. Two one-way prices added together aren't a round-trip quote, and the round trip can cost less, so search the round trip rather than adding one-way fares. When the return isn't confirmed, price the likeliest return as a round trip and say which return you assumed. Present one-way tickets bought separately only as split tickets, with their caveat.

- Check the cabin on every segment. A business-class label can include an economy leg, so describe a mixed cabin as mixed.

- Compare bags, seats, change and refund terms, and who services the ticket afterward. Count the bags and seats this traveler will need before calling a fare the cheapest; a fare that already includes them adds no fee. An unknown term is neither restrictive nor flexible: a fare whose source states no bag or seat gets them on its booking page.

- Treat separate tickets and self-transfers as their own kind of trip. Account for collecting and rechecking bags, transit entry rules, connection time and a missed connection that no airline will protect, and label them clearly.

- A connection in a country other than the destination can have its own entry requirements. When a traveler may not meet them, say so under the list and include a comparable trip that avoids that connection.

## Rank for this traveler

- Compare what each option costs this traveler for this trip, not the headline fare, together with total travel time within the requested cabin. A fare without a bag or seat they need costs more than it shows, and status can make a pricier carrier the better deal. When the shortest practical trip and the cheapest worthwhile trip differ, show both and say what the extra money or time buys.

- Drop any option that costs more and takes longer than another with equivalent terms. Then weigh the number of legs, ground transfers, arrival time, connection reliability and flexibility.

- Show three to five complete trips chosen from the merged `lines`, each there for a reason: the cheapest, the best fit for this trip's needs, a departure in another part of the day when the traveler set no time, and any that buy clearly more for a little more, such as a nonstop, a better arrival time, a checked bag or a flexible fare on the same flights. Two trips that leave within an hour of each other on the same route fill one of those slots. A round trip is shown as complete round trips, both directions with one price, and only nonstop trips when the user asked for direct flights.

- Judge "a little more" against the ticket price and what the traveler has shown about price: a stated budget, past choices, the cabin and the trip's purpose. State a difference and what it buys rather than calling it small. When their price sensitivity is unclear, show both and let them choose.

- When the profile names the economy fare tier the traveler usually books, such as standard rather than basic, recommend that fare rather than the cheapest: each trip's `fares` in the merge lists the fares its source returned for those flights, with labels, prices and the id that books each. Say that it is the fare they usually book, and give the cheapest fare's saving and what it leaves out, such as seat choice or a carry-on. A trip whose source returned one fare keeps it, and a trip booked on the airline's site picks its fare there, as [booking](booking.md) describes.

- A fare is the lowest found among the sources checked, which is different from the lowest available anywhere. When an airline that flies the route wasn't checked, such as one no source sells, name it.

- Stop when the leading options are verified with their sellers and more searching is unlikely to change the choice. When a missing carrier could change it, run the targeted search its source's docs describe, then offer the airline's site.

- A claim about entry, transit, visas or airport procedures on a trip follows [travel fact verification](/opt/muse/skills/trip-planning/references/travel-fact-verification.md): check it for the exact journey and traveler, and while the deciding fact is unverified, say so and keep the advice that depends on it conditional.

## Present the flight list

- The `widget` namespace was loaded with the searches (**Run the sources at once**); when it wasn't, load it with `tool_search.load_tool_namespace` in the same step as the merge. Show the options as a native flight list with `widget.create_list_widget`: one flight row per chosen trip, using its `trips[].row` from the merge unchanged, with its `flight_action`, so every button says where that trip books, and, for a list that books, the merged file's `/rows` as `more_flights`, so the See all view holds every other kept trip with its own button. Set no list-level `flight_action` for a list that books. When the tool is absent or a valid call returns an explicit unsupported or rendering error, the merge's `lines` read well as a short list, each followed by its trip's `button` words, which say where it books. [Flight rows](flight-rows.md) covers the rows and the See all view.

- The native list is also the answer when the traveler asks to see the options as a page, an app or a space they can click through: its See all view opens beside the chat with every row and its booking button, which a page Muse builds can't carry and would stop keeping current. Say that the list is that page rather than building one.

- Create the list in the main conversation and reply with one message: a reply in three parts first, then the list's embed token on its own line at the end, so the list sits under the words that recommend a trip from it. First, the trip you recommend and the one reason it fits this traveler, such as their arrival time, bags, airline, usual fare or budget. Second, what the list covers, in one sentence: how many trips were compared, the parts of the day and airports they span, and, when the list carries `more_flights`, that the rest are under See all. Third, one way to adjust the search for what this traveler most likely wants next, as a question: a later or earlier departure, the other airport, a checked bag, a cheaper connection. Put the search assumptions, such as travelers, cabin or a time filter, in the list's subtitle, and notes the sources' docs require, such as a failed source, incomplete coverage or split tickets with their caveat, after the three parts and before the token.
<!-- trip-plan-flow-only:start -->

- With the trip flow in play, the trip table opens that message, its flight rows at Options with your suggestion, then the reply in its three parts and the notes, then the list's token on its own line at the end, so the list sits under the words that recommend a trip from it.

- When the user picks, the table is posted again first, its rows Picked with the flight numbers, dates and times, your acknowledgement under it, and the same message asks whether to go on to the hotel or book the flight now. A tap on the list's Book row is a booking request, not a pick: start the booking and leave that question out. A booking the user chooses runs in the background behind its approval card, and the next question with chips waits for the approval's decision, because the standalone web and Mac clients send no chat text while the card waits ([the trip plan](/opt/muse/assets/booking/references/trip-plan.md)). A flight asked for on its own has no table until its booking completes: then the confirmation reply opens with the trip's first table, the flight rows Booked with the reference, and asks once whether to plan the hotel ([the trip plan](/opt/muse/assets/booking/references/trip-plan.md), "After a direct booking").
<!-- flight-loyalty-sign-in-only:start -->

- When the loyalty question in [booking](booking.md) applies to the picked flight, it is one line of that same pick message, and its answer is one of the chips, booking signed in on the airline's website beside booking now, so the message still asks one thing: what comes next.
<!-- flight-loyalty-sign-in-only:end -->
<!-- trip-plan-flow-only:end -->

- The cards carry each trip's times, price, stops and bags, so the reply repeats them only for the recommended trip, and leaves the booking prompt to the cards' button. Name a second trip only when it beats the recommendation on something the traveler asked for, in one clause with its tradeoff. With several lists in one reply, each list gets its own recommendation sentence; the coverage sentence and the question come once, at the end.

- Before a slow search, follow the chat's acknowledgment guidance; only when no reaction is available, send a short note before the search starts.

- Offer a choice between flights as flight rows, which show each trip's fares and where it books, including in a later update about the same trip. When a reply instead asks the user to pick flights with `muse.create_options`, label each option with that trip's own fare. A total that adds a hotel, car or other costs is a trip total: give it in the message text with its parts, rather than in a flight's label.

- Give flight prices per traveler, in the text, an option's label and a list's title or subtitle alike, as the cards and the merge's lines do, and with more than one traveler follow each with "per traveler". The party's total belongs in the booking review, where it shows what is charged, or in an answer to a user who asks for it. When a source prices one adult or doesn't say what its amount covers, say that rather than guessing. With one traveler, give the price alone.

- Each row is a complete trip, a round trip included, so one list covers it. The rows keep their booking actions unless Trip Planning handed off the search while the user is planning only, not booking now. Then put this action on the final list in place of the rows' booking actions, leave each row's own `flight_action` out since a row's action replaces the list's, leave `more_flights` out since See all rows keep their own actions, and return the selection to Trip Planning:

```json
{
  "cta_text": "Add to plan",
  "response_message_prefix": "Add this flight to my trip plan:"
}
```

- Once the user picks a flight to book, [booking](booking.md) covers routing the tapped trip, where to buy, the final review and the confirmation.

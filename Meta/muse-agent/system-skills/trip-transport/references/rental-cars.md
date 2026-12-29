# Rental cars

- Use this guide for live rental-car searches, reservations, status checks and cancellations. Every rental-car connector is one source of the same list, read with the `cars` CLI; the command details for each source are in its connector doc, linked from Trip Transport's Available connectors. A reservation is a commitment even when nothing is charged now.

## Gather the search inputs

<!-- traveler-profiles-off-only:start -->
- Establish the exact pickup and drop-off places, local dates, the primary driver's age on the pickup date and two-letter residence country, and any requirement that changes inventory, such as an automatic, vehicle type, seats, luggage, accessibility or a hard total.
<!-- traveler-profiles-off-only:end -->
<!-- traveler-profiles-only:start -->
- Establish the exact pickup and drop-off places, local dates, who drives and their two-letter residence country, and any requirement that changes inventory, such as an automatic, vehicle type, seats, luggage, accessibility or a hard total. A driver with no saved profile also needs their age on the pickup date.
<!-- traveler-profiles-only:end -->

- Resolve each place to a verified location, and ask one short question when a place is materially ambiguous, such as a city with several airports or similarly named branches.

- The user's newest dates and times set the rental period. When they differ from the trip you knew, the trip may have moved: search their dates and ask once whether the flights moved too, rather than re-pricing the older dates.

<!-- traveler-profiles-off-only:start -->
- Driver age and residence country change rental prices and eligibility. When either is missing, ask for whichever is missing in one short question before searching.
<!-- traveler-profiles-off-only:end -->
<!-- traveler-profiles-only:start -->
- Driver age and residence country change rental prices and eligibility. A connector search names a saved driver by their saved traveler id and takes the age from the saved birth date, so it needs no age from the user. Ask for the age only for a driver with no saved profile, and for a missing residence country, in one short question before searching.
<!-- traveler-profiles-only:end -->

- When the user gives dates but no local times, search with 10:00 for both pickup and drop-off and say so in one sentence with the results, such as "I assumed a 10:00 pickup and drop-off; tell me your real times and I'll search again." Ask first when a time clearly matters, such as a flight arrival or an early departure.

- When the user or memory names a preferred rental company or loyalty program, include that company's best rate, using the connector's company filter when it has one.

<!-- traveler-profiles-off-only:start -->
- The driver's legal name, birth date, email and phone come up only after the user picks a live rate, and the way the connector's doc describes: ask for them in chat only when that doc takes them from chat. Ask for a card only when the chosen rate is paid now.
<!-- traveler-profiles-off-only:end -->
<!-- traveler-profiles-only:start -->
- The driver's legal name, birth date, email and phone come up only after the user picks a live rate, and the way the connector's doc describes: a connector that uses the user's saved traveler details takes them from there, or asks for them in a secure form in place of chat. Ask for a card only when the chosen rate is paid now.
<!-- traveler-profiles-only:end -->
<!-- traveler-details-in-chat-only:start -->
<!-- traveler-profiles-only:start -->
- A rental car booked on a seller's website for a driver who is not saved: ask in the message that shows the rate for what is missing of the driver's name as their ID shows it, email and phone. Write the answers beside the driver's name in the task text, in place of a card before the booking. Once the site confirms the booking, offer that driver their card with `traveler_details.request`, the details in `prefill`, for one save.
- When a connector's `traveler-request` result says no card was requested, the booking takes that traveler's details itself. Ask in the message that shows what the user chose for the details its `missing` lists, the legal name as their ID shows it, and state the answers for that traveler in the booking. When the result carries `payment_setup_required`, offer that Link setup in the same message. A card to save the details follows the booking.
<!-- traveler-profiles-only:end -->
<!-- traveler-details-in-chat-only:end -->

## Compare sources

- Every connector in Available connectors that returns live rental-car rates is one source of the same list. Run their searches in one `exec` call, each in the background into its own file with a `timeout` of 75 seconds, then `wait`, so the slowest source bounds the wait once. Each source's search command and flags come from its connector doc; give every source the same places, local dates and times, driver and vehicle needs. Write the files into one directory for the rental under `~/{writable_workspace}/travel/`, created first with `mkdir -p`: the list, the quote and the booking read them in later turns.

```sh
mkdir -p ~/{writable_workspace}/travel/sfo-cars
timeout 75 FIRST_SOURCE_SEARCH_COMMAND > ~/{writable_workspace}/travel/sfo-cars/first.json 2> ~/{writable_workspace}/travel/sfo-cars/first.txt &
timeout 75 SECOND_SOURCE_SEARCH_COMMAND > ~/{writable_workspace}/travel/sfo-cars/second.json 2> ~/{writable_workspace}/travel/sfo-cars/second.txt &
wait
```

- One search per source per request. A source that fails, times out, is rate limited or finds nothing is left out and noted in the reply, and that one attempt is its share of the search. Each source's own doc says how its failures read.

- Read the files with one `cars list` call rather than by hand: `/opt/hatch/bin/cars list --source duffel=~/{writable_workspace}/travel/sfo-cars/duffel.json` prints one line per rate from each file, with its car, supplier, category, seats, full total, mileage, payment and pickup, and the file pointer of each. Pass each file under its connector id.

- Merge the files into one list with `cars merge`, naming each file by its connector id, with the search's currency, and it writes `cars.json` beside the first file. Every connector's rates are in it, cheapest first in that currency, and a total in another currency is flagged, never converted. Merge even when one connector alone returned rates: the list, the quote and the booking then read one file whatever the sources. A connector's several files for the rental from one request (one search per company the user named, say) are one source: pass each under its id.

```sh
/opt/hatch/bin/cars merge --source duffel=~/{writable_workspace}/travel/sfo-cars/duffel.json --source other=~/{writable_workspace}/travel/sfo-cars/other.json --currency USD
```

- Keep every source file and the merged file unchanged until the list exists and the user has chosen: the list reads the rates through the merged file, and the quote reads the connector's file it points at.

<!-- traveler-profiles-off-only:start -->
- After the list, offer to compare the rental company's own site and a broker from Trip Transport's Websites with `browser.browse`, and say it takes several minutes. Compare right away when no connector returns a rate that meets the request, a connector is unavailable, or a quote's price rises or its terms get worse. Use the same places, local dates and times, driver age and vehicle needs, and stop when another source is unlikely to change the pick.
<!-- traveler-profiles-off-only:end -->
<!-- traveler-profiles-only:start -->
- After the list, offer to compare the rental company's own site and a broker from Trip Transport's Websites with `browser.browse`, and say it takes several minutes. Compare right away when no connector returns a rate that meets the request, a connector is unavailable, or a quote's price rises or its terms get worse. Use the same places, local dates and times and vehicle needs, and stop when another source is unlikely to change the pick. A website comparison or booking needs the driver's age: ask the user for it at that point, for a saved driver too, and keep their birth date out of the browser task.
<!-- traveler-profiles-only:end -->

- When the user asks for other or specific rental companies, answer from the companies the connector already returned, searching it again for them when its doc says how, and browse for the companies it does not return. This does not replace the website comparison above: still offer it, and run it when the user asks or one of its triggers applies.

- Show each verified website option in one sentence with its company, full total and currency, and what differs from the best connector rate.

## Check airport pickups and returns

- For an airport pickup, compare how the user gets from the arrival gate to the car, not only the price. For an airport return, compare how they get from the car to the departure terminal.

- Before presenting options, check the airport's official ground-transportation page or another verified source for how rentals work there: counters in the terminal, a consolidated rental car center reached by train or shuttle, or off-airport branches reached by a supplier shuttle or a ride.

- Place each returned branch in one of those groups. For each option, state the location type and an estimated transfer time that includes the walk, the train or shuttle ride and the typical wait. Base it on the airport's site, the supplier's stated shuttle frequency or a map drive time, and label it as an estimate.

- Treat "in terminal", "at the airport" or "closest" as a request for the most convenient pickup the airport offers. When the airport has no counters in the terminal, say so in one sentence and name the closest option and how to reach it. For example, every company at SFO operates from the Rental Car Center, reached from all terminals by AirTrain.

- When every returned rate at an airport pickup is less convenient than the best pickup the airport offers, present the list first, then say in one sentence that a closer pickup exists and name it.

- Make that airport-convenience comparison only for a pickup, not for a trip that only returns the car at an airport, and within it suggest only pickup places the user asked about.

## Present the options

- Present four to eight distinct rates from the merged list's `lines`, chosen for this rental: the best totals, at least one row from each connector and each company priced close together, since the user may prefer one for its loyalty program, and the vehicle needs the user named. When several sources returned rates, the list holds rows from each.

- Show them as one native list: load the `widget` namespace with `tool_search.load_tool_namespace` and make one `widget.create_list_widget` call. Set `language` to the reply language, title the list with the pickup place, such as "Rental cars at SFO", and put the local rental period in its `subtitle`. Give each rate one `type: "car_rental"` row whose `data` is `{"car_rates_file": "~/{writable_workspace}/travel/sfo-cars/cars.json", "json_pointer": "/rates/N"}`, the merged file and the rate's `pointer` from `cars merge`. The runtime reads the rate from the file, so `data` holds only those two fields, and takes the vehicle image and supplier logo from the rate, so leave out `image_url` and `icons`.

- Write `title`, `subtitle` and `tertiary_title` in the reply language: the exact returned vehicle name in `title`; the supplier, category or type, transmission, seats and bags in `subtitle`, plus the location type and estimated transfer time for an airport pickup or return; and the full total and currency, mileage terms and payment type in `tertiary_title`. Clients without rental-car cards show only these three lines.

```json
{"type":"car_rental","title":"Toyota Corolla or similar","subtitle":"Hertz · Compact · Automatic","tertiary_title":"$212.00 total · Pay at counter","data":{"car_rates_file":"~/{writable_workspace}/travel/sfo-cars/cars.json","json_pointer":"/rates/0"}}
```

- Use `present_now: false` and place the returned embed token in the reply instead of repeating the rows in prose. Don't introduce the list by its connectors or name a connector in the message: the user compares the rates as one list.

- On clients with rental-car cards, a card opens the car's details, and its booking button sends a message naming the vehicle, supplier, rental period and total. Otherwise the rows are display only. Treat that message, or a choice by position or by the visible supplier and vehicle, as the user's pick, and resolve it against the merged list before quoting.

- When the list tool is absent or a valid call fails to render, use the rental-car table in [booking presentation](/opt/muse/assets/booking/references/presentation.md).

- Keep every visible fact bound to the same rate: the supplier, the exact vehicle or "or similar", the category or type, the local rental period, the pickup location type and transfer estimate, and the full total and currency.

- Treat age, license, deposit, card, geography, mileage, fuel and cancellation conditions as supplier terms stated by the source, and remember that a model shown as "or similar" is not guaranteed.

## Choose and book

- Run `cars route` on the chosen row before anything else: `/opt/hatch/bin/cars route --file ~/{writable_workspace}/travel/sfo-cars/cars.json --pointer /rates/N` names the connector whose rate it is, its `rate_id`, the connector's own file, and how it books: `reservation` (the connector's reservation approval, nothing charged now), `in_chat` (the connector's checkout, charged now behind a payment approval) or `site` (the connector's site). That connector's doc gives the quote and booking commands.

- Get a firm quote for the chosen rate before collecting driver details. When the price, supplier, vehicle, dates, places, payment type or material terms changed from the search, show the difference, recheck strong alternatives as Compare sources describes, and let the user choose again.

- Book through the source that showed the rate: the routed connector's own reservation or checkout steps, or [browser booking](/opt/muse/assets/booking/references/browser-booking.md) for a website option or a `site` route.

## Change or replace a reservation

- Start with the original booking channel and try an in-place change first. Compare elsewhere if useful, but name the new booking channel and get the user's agreement before reserving through it, even if it sells the same rental company's cars. Ask which channel the user booked through if the confirmation does not establish it.

- If replacement is needed, verify the new rate and the old reservation's cancellation terms before cancelling. Avoid overlapping reservations unless the user agrees to the overlap. Check the status of any unclear booking or cancellation before taking another action.

- Check the status of a reservation made here before describing or cancelling it, with the connector doc's management steps, and cancel only when the user asks. Report a swap as complete only after the replacement is confirmed and the seller confirms cancellation of each superseded reservation. If either is unconfirmed, report each reservation's state separately.

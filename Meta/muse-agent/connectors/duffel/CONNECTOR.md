# Duffel

- Confirm Duffel is returned by `muse.connector_search` for this task before running any Duffel command, including `--help`. If it is absent, use Flight Booking's browser fallback for flight shopping and do not create a Duffel fare job in Flight Tracking.

- `/opt/hatch/bin/duffel` searches, books and manages flights from many airlines. Its commands are `places`, `search`, `seat-options`, `validate-booking`, `book`, `booking-status`, `cancellation-quote` and `cancel-booking`. It needs no user login, and payment uses the user's Link by Stripe card. `duffel COMMAND --help` lists each command's flags.

- It also searches and reserves pay-at-pickup rental cars with `car-search`, `car-quote` and `car-book`.

<!-- duffel-order-changes-only:start -->
- It also changes the flights of a booking made here with `change-quote` and `change-booking`, as [Managing a booking](references/manage.md) describes.
<!-- duffel-order-changes-only:end -->

- It also adds paid bags to a flight booking with `bag-options` and `--bag`, as [Booking](references/booking.md) describes.

- A flight search also reads Google Flights in a browser task: `duffel gflights-url` builds its address in place of `flights gflights-url`, keeping only the airlines Duffel leaves to the browser, as [Google Flights](references/google-flights.md) describes.

<!-- duffel-stays-only:start -->
- It also books hotel stays with `stay-suggest`, `stay-search`, `stay-rates`, `stay-quote` and `book --quote-id`. Read [hotel stays](references/stays.md) before any hotel command. The flight sections below don't apply to hotels.
<!-- non-cvm-only:start -->
- A stay search runs it through `hotels search` ([sources guide](/opt/muse/skills/hotel-booking/references/sources.md)).
<!-- non-cvm-only:end -->
<!-- duffel-stays-only:end -->

<!-- traveler-profiles-only:start -->
- It also uses the user's saved traveler details, which they keep in their secure credentials store: each traveler's legal name, birth date, gender, email, phone, Known Traveler and redress numbers, and loyalty account numbers. `travelers` lists the saved travelers with their names, relationship and which details each has saved, without the details themselves, and a booking fills them in from there, as [Booking](references/booking.md) describes. Use a saved traveler in preference to details remembered from an earlier chat.
- A saved traveler's passport is one of those details: a flight that requires identity documents takes it from the profile, and the passport fields go in the same secure card.

- When the user asks to see, add or change any of those details, such as adding a frequent flyer number, run `traveler-request --purpose profile`, adding `--traveler ID` for a saved traveler and one `--field` for each detail they named, such as `--field loyalty_accounts` or `--field known_traveler_number`. It asks for that traveler's secure details card in this chat, which is where they view and edit them. The travel profile in memory keeps preferences, such as which programs the user belongs to, and the numbers themselves go in the card.

- Ask once per booking for each traveler it needs details from: one `traveler-request` with a `--field` for every detail this booking will need, and the cards for several travelers in the same turn, so no later card asks for a detail the first could have asked for.

- How these details are stored and read is internal and stays out of replies: the API, the command, a copy. Talk about them in the user's own terms, as their traveler details and whether they are saved yet.
<!-- traveler-profiles-only:end -->

- `car-booking-status` and `car-cancel` check and cancel rental-car reservations made here. Read [rental cars](references/cars.md) before any rental-car command; the flight sections below do not apply to cars.

- `stay-booking` lists and reads hotel bookings made here, checks what came of a booking `book` left unclear, and is how a stay's dates change. Read [hotel bookings after checkout](references/stay-bookings.md) before using it.

- `stay-cancel --booking-id bok_...` cancels a hotel booking made here. Read [cancelling a hotel stay](references/stay-cancel.md) before using it.

- Before a user-facing search, read [Flight Booking](/opt/muse/skills/flight-booking/SKILL.md), which compares flight sources and builds the flight list: a Duffel search file joins `flights merge` as `--source duffel=FILE`, its shortlist's offers become trips, and a trip another source shows that Duffel sells at about the same price books with Muse, as [Merge the sources](/opt/muse/skills/flight-booking/references/merge.md) describes. Read [checkout](/opt/muse/assets/booking/references/checkout.md) once the user picks a flight to book, not before searching. [Flight Tracking](/opt/muse/skills/flight-tracking/SKILL.md) uses Duffel only for the fare check on a booked trip. Duffel does not report live flight status.

## Search a complete trip

<!-- flight-search-command-off-only:start -->
```sh
mkdir -p ~/{writable_workspace}/travel/duffel
/opt/hatch/bin/duffel search --origin SFO --destination JFK --departure-date 2026-10-14 --return-date 2026-10-18 --adults 1 --cabin economy --limit 300 > ~/{writable_workspace}/travel/duffel/sfo-jfk-flights.json
```
<!-- flight-search-command-off-only:end -->
<!-- flight-search-command-only:start -->
- Flight Booking's `flights search` runs this search for a flight request, with the trip's airports, dates, party, cabin and stop limit; run `duffel search` yourself only for a request the command doesn't take, such as a multi-city trip, or for `--airlines` and the arrival windows, as below.

```sh
mkdir -p ~/{writable_workspace}/travel/duffel
/opt/hatch/bin/duffel search --origin SFO --destination JFK --departure-date 2026-10-14 --return-date 2026-10-18 --adults 1 --cabin economy --limit 300 > ~/{writable_workspace}/travel/duffel/sfo-jfk-flights.json
```
<!-- flight-search-command-only:end -->

- The full result goes to the file, which the flight list and booking read in later turns, so it lives under `~/{writable_workspace}/travel/` rather than `/tmp`. The ranked options print on stderr as lettered lines with their row pointers, plus any coverage note or failure, so they show in the command's output as long as stderr is not redirected. Those lines are usually all you need to choose and present.

- A search takes a few seconds to a minute. If it moves to the background, wait for its result; a running search has not failed, and starting it again searches twice.

- The CLI accepts any three letters, so a guessed code for an obscure or ambiguous place can quietly search the wrong airport; exact IATA codes keep the search on the user's route. A city code such as `NYC` or `LON` searches every airport in that city in one search; an airport code searches only that airport. Add `--return-date` for a round trip, or repeat `--leg ORIGIN:DESTINATION:YYYY-MM-DD` for a multi-city trip.

- When the user names an area or a place whose code isn't known, `places` finds it: `/opt/hatch/bin/duffel places --query "Lake Tahoe"`, or `--lat 39.1 --lng -120.0 --radius-km 100` around a point. It lists airports and cities with their codes, and each city's airports. Well-known codes need no lookup, so it mostly helps with areas and smaller airports.

- Search every airport, cabin and date the request allows in one command. List up to three comma-separated airports in `--origin` and `--destination`, such as `--origin SFO,OAK,SJC`, two cabins in `--cabin`, such as `business,first`, and `--flex-days N` (up to 3) to add the days before and after the departure date with the same trip length. The CLI runs the searches in parallel, up to 12 per command. When the lists ask for more, it keeps the first-listed values, so list airports and cabins in order of preference: it narrows the flexible dates first, then drops the last-listed airport on the side with more airports. `search_trimmed` and `note` say what it left out; tell the user, and search it separately only if it could change the choice. A multi-city `--leg` search takes one airport per leg and a single cabin and date.

- Price the full passenger mix in the search with `--adults`, one `--child-age` for each seated traveler aged 2 to 17 on the final travel date, and `--lap-infants`. Each lap infant needs a different adult. Prices depend on each traveler's type and age, so a change in the mix needs a new search, and a child searched as an adult is priced and ticketed wrongly.
<!-- traveler-profiles-only:start -->
- With saved travelers, pass `--traveler ID` to the search command for each saved passenger, beside the counts for anyone not saved, so the offer is priced for their saved birth dates; `travelers` lists the ids.
<!-- traveler-profiles-only:end -->

- Ask whether each infant under two will sit on a lap or in their own seat, rather than inferring it. An infant who needs their own seat has to book with the airline, because this connector cannot validate that case.

- Pass the cabin with `--cabin economy`, `premium_economy`, `business` or `first`. Omitting it searches economy. A domestic premium cabin may be sold as First, so search a domestic business request as `--cabin business,first` unless the user excluded First.

- Many airlines sell extra-legroom economy as an economy fare brand, not a premium economy cabin. Search a request for it with `--cabin economy` and read the matching fare in each offer's `fare_options`. A premium economy search leaves those fares out, and its `note` says so when it finds no offers. When an airline sells extra legroom as a seat added to an economy fare, the fare doesn't include that seat.

- Use `--limit 300`, the maximum. The default is 20. The digest ranks every matching offer the search read, whatever the sort, so one search covers both price and duration.

- Duffel searches at most one connection per direction unless you pass `--max-connections 2`. Use 2 when the route has few one-stop options or the user accepts longer trips, and 0 for nonstop only.

- Set `--depart-window HH:MM-HH:MM` and `--return-window HH:MM-HH:MM` (local time) when the user named a time of day, such as `--depart-window 06:00-12:00` for a morning flight. `--arrive-window` and `--return-arrive-window` filter by local arrival time of day, with no date, so use them when the traveler must land within a time of day on the travel date, such as `--arrive-window 05:00-09:30` for a 10:30 meeting downtown. For a deadline an earlier arrival also meets, such as landing the evening before, search without them and compare each flight's arrival date and time. Duffel filters these itself, which is faster than filtering afterwards.

- Narrow with `--airlines` (comma-separated names or IATA codes), `--max-price` and `--refundable` only when the user set that limit. `--refundable` keeps only offers marked refundable before departure without a penalty, which is not the same as cancel anytime, and it counts offers with unstated refund terms in `refundable_unknown_excluded`. Those offers are unknown, not non-refundable.

- Report the actual cabin and fare brand on each leg. Domestic First does not promise a lie-flat seat, and economy is a different product the user decides on. Fare brand names come from the airline's distribution feed and can differ from the names on its website. When the traveler asks for a fare by the airline's name, match it by what it includes, such as bags, seat selection, changes and refunds, and name the brand the offer uses.

- Duffel's results leave out the airlines it can't sell, even on routes they fly. When an airline missing from the results could change the choice, such as one flying the route nonstop, and no browser search covered it, tell the user which airlines the results don't include. For an airline this connector can't sell, that absence says nothing about its seats, and the traveler can still book it on its own site. When it is unclear whether the connector sells a missing airline, the targeted search below settles that first.

## Read the digest

- `lines` are the ranked options to choose the shown trips from, lettered, each with its price, airline, flights with local times, stops, duration, fare brand with bags and change and refund terms, and why it is shown, such as cheapest or fastest; `rows` are their pointers into the file, in the same order. Each line is the cheapest fare on its flights, so fare variants of one schedule appear once. They cover the cheapest, the fastest, the cheapest nonstop, the cheapest departure in each other part of the day the results span (morning, afternoon or evening), the best tradeoffs, the flights of the cheapest fares with free changes and with a checked bag, the cheapest from other departure and arrival airport pairs as room allows, and a few airlines. Make one flight row for each line you show, from its pointer: `{"type":"flight","data":{"flight_details_file":"FILE","json_pointer":"POINTER"}}`.

- `list_rows` points at up to 20 trips: the `rows`, then the cheapest trip of each other airline, airport pair and part of the day, nonstops and the next cheapest, and `list_lines` describes them in the same order. Adding `{"flight_details_file":"FILE","json_pointer":"/digest/list_rows"}` as the list's `more_flights` puts the ones you didn't show in the list's See all view, so the user can browse more options without another turn. A tap on a See all row matches its line in `list_lines`, at the same position as its pointer. See all lists the trips as the search returned them, so it can include trips you ruled out after searching, such as flights that land after the user's deadline; leave `more_flights` out then.

- Lines lettered with `+`, such as `A+` and `A++`, follow their row: fares on the same flights that include more, cheapest first, each with the price difference and what it adds or lacks. One is the next fare up: the cheapest that includes more and lacks nothing, at most 50% more. The others are the search's cheapest fares with free changes and with a checked bag, at any price, when they are on these flights. They don't list every fuller fare. Each pointer is a complete, bookable offer. Show one as a row or mention it in the reply when what it adds fits this traveler. Each offer's `fare_options` lists up to six fares this search returned for the same flights, its own included and cheapest first, within the search's cabin and filters; each is a complete offer with its own `id`, total, fare brand per slice, bags and change and refund terms. It is absent when the search returned only one fare for those flights.

- A round trip's lines are complete round trips, each with both directions, one total and each direction's stops and duration, such as "out nonstop 5h58m, back 1 stop 8h45m". Each row books as one offer.

- A requested or expected carrier or airport pair missing from the lines may still be in the file: check `jq '[.digest.cheapest_by_airline[].airline]' FILE` or `jq '[.digest.cheapest_by_route[].route]' FILE` before concluding Duffel has none. A carrier Duffel returned no offers for may still fly the route. Run one targeted `--airlines` search for it before turning to the airline's site.

- A command that searched several airports, cabins or dates puts each search's own result under `searches`, with `searches_run` and `searches_failed`, and its digest ranks them all. Each search's result keeps only the offers its digest points to, so an offer missing from the file may still be sold by Duffel. Name the failed searches when they could change the choice.

## Keep the original results

- Each search goes straight into its own JSON file. The flight list and booking read offers from that file exactly as saved, so it stays unedited; read-only commands such as `jq` can inspect it.

- Check `ok` first. A successful single search has a top-level `offers` array, which can be empty with `offers_total: 0` and `offers_shown: 0`. An error, a missing digest or an unfamiliar shape does not mean there are no flights.

- Read `search_coverage` and tell the user when coverage is incomplete (`complete: false`). Even a complete search covers only the offer request Duffel returned, and only airlines that answered within `supplier_timeout_ms`.

- `split_trips` lists round trips sold as two one-way tickets, one per direction, and the search prints each as a "Split tickets" line. Each ticket is a real offer with its own `id`, fare terms and bags. A pair appears when it costs less than the cheapest matching single-ticket trip, whose total is its `single_ticket_total`, or when no single ticket fits the search, in which case that field is absent. Present pairs in text after any flight rows, labeled as separate tickets, with the pair's `total_amount` next to `single_ticket_total`. Mention that a delay or change on one ticket is not protected by the other.

- When `ok` is false, present any useful `partial_results.offers` with a note that the search failed and coverage is incomplete, before another search or a browser check. If later checks you need add useful offers, present one replacement list that explicitly supersedes the partial one. Replacement lists are allowed for this partial-result recovery and for a later source check that adds a better trip, under Flight Booking's replacement and post-selection rules. Report the checks that did not finish. Empty incomplete results do not show that no flights match.

- Point each flight row at its pointer in the unchanged file, such as `/offers/0`, or `/searches/1/result/offers/0` for a parallel search. Partial results use `/partial_results/offers/INDEX`.

- A tap on a native flight row sends its reply. A reply that names a fare and total selects the offer on those flights whose fare brands and total match it: the row's own offer, or the `fare_options` entry with that fare, booked by its `id`. When nothing in the search matches exactly, such as a reply from an earlier search, show the current fares and let the traveler choose, since a different fare would change what they picked. A reply that names only the flights means the search found several fares for them and the traveler hasn't picked one: show the fares in that offer's `fare_options` with each price and what it includes or lacks, such as bags and change and refund terms, unless their preferences already settle it. For a trip that is still being planned, return it to the plan and stop before seats, traveler details or validation. Otherwise validate and book the chosen offer, with every leg. When validation reports `offer_unavailable`, follow its `same_fare` or `same_flights` when it lists one, and otherwise search again and offer the same fare brand and terms first.

- When the user wants a different cabin, fare or bag allowance on flights already shown, look in that offer's `fare_options`, such as `jq '.offers[3].fare_options[]' FILE` for `/offers/3`, and book the matching option's `id` like any offer. The list holds only what this search returned, so a missing list or no match doesn't mean the airline doesn't sell that fare; search again with the requested cabin before answering.

- If the original file was lost or altered, rerun the search into a new file; an offer rebuilt from truncated output or a summary can't be validated or booked.

- Keep a second fare for the same schedule only when its cabin, bags, refund or change terms, or price make a real difference. A `+` line is usually that fare.

- Keep differences between passengers and segments. A missing fare brand, cabin, bag, refund or change fact is unknown, so it reads as not stated rather than none, non-refundable or an airline's usual fee. Convert airport-local times only when the airport's timezone is known.

## Respect search limits

- Reuse a complete response while its offers are still valid. Corrected arguments, another relevant itinerary, expired offers or lost output justify another search. Repeating an identical search in a shell loop or launching duplicates in the background does not; list airports, cabins and dates in one command instead.

- A refused or failed command explains itself in its `error`, `message`, `next_step` or `next_action`: what stopped, whether another try can help, and what still works, such as booking with the airline through `browser.browse`. Those fields describe this result, so they are the guide to the next step.

<!-- traveler-profiles-off-only:start -->
- A hand-off to the airline's website through `browser.browse` carries the itinerary, the traveler names and the fare, and no passport, traveler-security, redress or loyalty numbers: the traveler enters those in the airline's own form, during a takeover when the site asks.
<!-- traveler-profiles-off-only:end -->
<!-- traveler-profiles-only:start -->
- A hand-off to the airline's website through `browser.browse` carries the itinerary, the fare and the traveler names, with a `traveler://<id>` reference for each saved traveler so the runtime hands the task their saved details, as [browser booking](/opt/muse/assets/booking/references/browser-booking.md) describes. Write no passport, traveler-security, redress or loyalty number in the task text yourself. A traveler whose details are not saved yet saves them in the secure traveler card first, which the hand-off then carries, or enters them on the airline's own form during a takeover when the site asks.
<!-- traveler-profiles-only:end -->

- `enumeration.incomplete: true` means the booking list may omit bookings. Present readable bookings and state that the list is incomplete; an empty incomplete list does not mean there are no bookings. When `enumeration.failed_team_records` is nonzero, manage affected bookings with the airline using `browser.browse`.

- For other errors, an unchanged failed search fails the same way again, even when its response says `retriable: true`, so a changed query or another source is the next step.

- A 429 rate-limit response ends Duffel calls for the current task. When it carries `rate_limit_resets_at`, say when Duffel can be searched again. Report the limit without changing the query to get around it.

- In a scheduled run, `code: rate_limited_backoff` or `fanout_cap` means the search was skipped to leave the shared rate limit to chat, and also ends Duffel calls for the run. Treat it as a failed read and note it in the job's record, so a later report gives the last price with its date instead of as current. `code: trip_departed` means the earliest date in the command, `departed_on`, has passed everywhere, so nothing was searched and the trip that command searches has departed as a whole, its return or later legs included.

<!-- fare-watch-off-only:start -->
- When you schedule a repeated fare search for a route the user has not booked, write these rules into the job body. Each `search` command covers one complete trip, its outbound with any return or later legs, and a watch on several candidate trips or dates runs one command for each trip. On `code: trip_departed`, the trip that command searches has departed as a whole, so its return or later legs end with it. Compare `departed_on` with the earliest travel date of each trip in the watch's record, and count a trip as still ahead only while that date has not passed. When `departed_on` is the searched trip's earliest date and no other trip in the record is still ahead, the watch is over: remove this job with `cron.remove` on its own id, delete the watch's record and report once that the watch ended. When another complete trip in the record is still ahead, mark the departed trip ended in the record, leave all of its dates out of later runs, its return included, and keep the job for the trips still ahead. When `departed_on` is no trip's earliest date, the command's date is wrong: treat the run as a failed read, keep the job and note the mismatch in the record. On `code: rate_limited_backoff` or `fanout_cap`, make no more Duffel searches in that run, leave the record's last seen price unchanged and note the failed read in the record.
<!-- fare-watch-off-only:end -->
<!-- fare-watch-only:start -->
- For a repeated fare search on a route the user has not booked, do not write `search` commands into the job body: write the watch as a plan file and let `flights fare-watch` run it. Run `flights fare-watch --help` once for the plan's fields, write the plan with `muse.write` under `~/{writable_workspace}/price-tracker/fare-watch/<slug>.json` (the route's airports, the outbound window, a return window or trip length, the party, cabin, connections and currency as `search` takes them, the user's target price or the alert rule, and a `state` left empty), run the command once by hand so a refused plan is fixed in chat, then give the job a daily schedule and the body `Run flights fare-watch --plan <path> and do what its next_step says; when a step names a cron.update or cron.remove call, make it on this job's own schedule id.` The body names those calls because the run makes a `cron.update` or `cron.remove` call on its own schedule only when its body directs it. Every output of a run that read its plan carries a `next_step`: what to tell the user, when to change the job's schedule, when to remove the job, or nothing; a refused plan prints the error instead. The job needs no other rule.
<!-- fare-watch-only:end -->
- A job whose body runs `flights fare-watch` does what the output's `next_step` says, whatever this guide shows: while fare watching is closed for the account the command says so, has the user told once that the watch is paused, and the job keeps checking until it reopens.

## After the user picks a flight

- The later steps each have a guide, read when that step comes:
  - [Booking](references/booking.md): seats, traveler details, validation, payment and `book`.
  - [Uncertain results](references/recovery.md): a timeout, an unknown outcome or a Link action during or after `book` or `cancel-booking`.
  - [Managing a booking](references/manage.md): looking up, quoting and cancelling a booking, changing its flights, and what the airline handles instead.
  - [Fare check](references/fare-check.md): Flight Tracking's daily fare check on a booked trip.

## Talk about results

- In replies, name the airlines, itineraries and fares. Duffel, commands and `off_`, `ord_` and `ore_` IDs are internal details, and the user chooses flights, not between Duffel and the airline. The approval and receipt carry any required attribution.

## Related skills

- [Flight Booking](/opt/muse/skills/flight-booking/SKILL.md)

- [Flight Tracking](/opt/muse/skills/flight-tracking/SKILL.md)

<!-- duffel-stays-only:start -->
- [Hotel Booking](/opt/muse/skills/hotel-booking/SKILL.md)
<!-- duffel-stays-only:end -->

- [Trip Transport](/opt/muse/skills/trip-transport/SKILL.md)

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.

### When available

- These skills depend on the user's channel or devices. `muse.skill_search` shows which ones this session has.

- [Deal Monitoring](/opt/muse/skills/price-tracker/SKILL.md)

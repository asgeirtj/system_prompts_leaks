# Duffel rental cars

- These commands apply to rental cars only; the flight sections of Duffel's `CONNECTOR.md` do not. Duffel is one source of Trip Transport's rental-car list: [Trip Transport](/opt/muse/skills/trip-transport/SKILL.md) covers gathering inputs, running every source in one step, the one list, airport pickups and comparing sources. Use the commands as written here rather than running `--help`.

## Search

<!-- traveler-profiles-off-only:start -->
- Resolve each place to verified coordinates with `map.geocode` (load the `map` namespace with `tool_search.load_tool_namespace` first) or another map source, and pass the primary driver's age on the pickup date and two-letter residence country. Times are local to each location.

```sh
mkdir -p ~/{writable_workspace}/travel/duffel
/opt/hatch/bin/duffel car-search \
  --pickup-date 2026-10-12 --pickup-time 09:00 \
  --pickup-latitude 37.6213 --pickup-longitude -122.3790 \
  --dropoff-date 2026-10-15 --dropoff-time 18:00 \
  --dropoff-latitude 37.6213 --dropoff-longitude -122.3790 \
  --driver-age 31 --driver-country US | tee ~/{writable_workspace}/travel/duffel/sfo-cars.json
```
<!-- traveler-profiles-off-only:end -->
<!-- traveler-profiles-only:start -->
- Resolve each place to verified coordinates with `map.geocode` (load the `map` namespace with `tool_search.load_tool_namespace` first) or another map source, and pass the primary driver's two-letter residence country. Times are local to each location.

- Name the driver one way. For a saved driver, pass `--driver-traveler ID` with the `id` from `/opt/hatch/bin/duffel travelers`: the CLI takes their age on the pickup date from the saved birth date without showing it to you. Pass `--driver-age` only for a driver with no saved profile, so the rates and the reservation agree on the age.

```sh
/opt/hatch/bin/duffel car-search \
  --pickup-date 2026-10-12 --pickup-time 09:00 \
  --pickup-latitude 37.6213 --pickup-longitude -122.3790 \
  --dropoff-date 2026-10-15 --dropoff-time 18:00 \
  --dropoff-latitude 37.6213 --dropoff-longitude -122.3790 \
  --driver-traveler ID --driver-country US | tee /tmp/sfo-cars.json
```

- `driver_details_missing` means the saved driver has no birth date: run the `traveler-request` the `error` names, then search again once they save. `traveler_details_unavailable` means their saved details couldn't be read or used: its `error` names the cause, and its `next` says what to do.
<!-- traveler-profiles-only:end -->

- Read the output as it prints. It is compact JSON for a shortlist, and `tee` saves it unchanged as a `cars merge` source (`--source duffel=FILE`). Use a new file name for each search and keep the file, unedited, until the list is created.

- The output is `{ok, status, provider, search_id, rates_total, rates_returned, suppliers, rates}`, the shared car output with `provider` `duffel`, where `rates_total` counts every rate Duffel returned before filters. Each entry of `rates` has `rate_id` (internal), `total_amount` and `total_currency`, `payment_type` (`postpaid`, `guarantee` or `prepaid`), `mileage` (`{type: "unlimited"}` or `{type: "limited", limit, unit}`), `supplier` (`name`, `logo_url`), `car` (`name`, `category`, `type`, `transmission`, `max_passengers`, `baggage` with `large` and `small`, `air_conditioning`, `fuel` and at most one image in `images`), `pickup_location` and `dropoff_location` (`name`, `access` as `in_terminal`, `shuttle`, `meet_and_greet` or `call_for_pickup`, `address`, `opening_hours` and up to two `additional_information` entries), the local `pickup_date`, `pickup_time`, `dropoff_date` and `dropoff_time`, and `expires_at`, the UTC time until which Duffel quotes the rate. A field Duffel did not return is absent.

- `suppliers` lists every rental company among the rates that match the other filters, cheapest first, as `{name, rates, cheapest_total, currency}`. It ignores `--supplier`, so a company missing from it has no rate from this source for the search.

- `rates` is a shortlist of up to 10 in price order. It takes the cheapest rate of each company priced within 25% of the cheapest rate first, then the cheapest of each category and vehicle type. Narrow it with `--category`, `--vehicle-type`, `--transmission`, `--max-price` and `--supplier`, or change `--limit`. `--category` takes `mini`, `economy`, `compact`, `intermediate`, `standard`, `fullsize`, `premium`, `luxury`, `oversize` or `special`, and most also have an `_elite` form such as `compact_elite`. `--vehicle-type` takes `suv`, `crossover`, `four_door`, `two_door`, `wagon_estate`, `passenger_van` (a minivan or people carrier), `convertible`, `coupe`, `sport`, `limousine`, `pickup_regular_cab`, `pickup_extended_cab`, `commercial_van_or_truck`, `motor_home` and a few others; there is no `minivan` or `van`. `--transmission` takes `automatic` or `manual`. Repeat `--category` or `--vehicle-type`, or separate values with commas, to allow several, such as `--category economy,compact`. The CLI prints the allowed list for any other value, so correct the value rather than searching again with a guess. `suv` is a vehicle type, not a category. `--pickup-radius` and `--dropoff-radius` are whole kilometres from 1 through 10, the widest Duffel searches. For a wider area, search again from another point within the user's agreed pickup or drop-off area; ask before changing that area, such as adding a nearby airport.

- When the user names a company, has a loyalty membership with one or asks for other companies, read `suppliers` and search again with `--supplier NAME` for each wanted company in `suppliers`, repeating the flag for several, such as `--supplier Avis --supplier SIXT`. Names match without regard to case. A company missing from `suppliers` needs a check on its own site; the website comparison in Trip Transport's rental-car guide still applies to the others.

- Keep pickup and drop-off coordinates distinct for a one-way rental. Zero results means only that Duffel had no inventory for that exact search, so ask before changing a location, date or time.

- A 429 rate-limit response ends Duffel calls for the current task. Report the limit and keep the query, radius and filters as they were.

- Quote the row the user picks by its `rate_id`, before its `expires_at`: Duffel keeps rates only for a limited time after a search, and `car-quote` refuses an expired rate with `code: rate_expired` without asking Duffel. When that time has passed, or the search output is no longer in view, search again with the same inputs and let the user choose from the fresh results, since prices and availability may have changed.

## Show the rates as a list

- Duffel's rates show in the one rental-car list of Trip Transport's [rental-car guide](/opt/muse/skills/trip-transport/references/rental-cars.md): merge this file with the other sources' files with `cars merge`, and give each rate a `car_rental` row pointing at the merged file. The guide has the row's fields and the call.

- When several companies are priced close together, include at least one row from each, since the user may prefer one for its loyalty program.

## Quote and answer questions

```sh
/opt/hatch/bin/duffel car-quote --rate-id RATE_ID
```

- `cars route` on the chosen row names the rate's `rate_id` in this file. Quote the selected rate before collecting driver details. The quote adds the supplier's `conditions`, `charges` and `privacy_policies`. Answer questions about fees, deposit, excess, fuel, mileage, age rules, cancellation and pickup from the search row and the quote, quoting the supplier's wording, and say plainly when the quote does not state something, such as taxes or airport fees.

- Check that the returned payment type is `postpaid`. When the price, supplier, vehicle, dates, places, payment type or material terms changed from the search, show the difference before going further.

## Reserve

- Native reservation supports only a `postpaid` quote, paid at the rental counter. A guarantee or prepaid rate is booked on the rental company's site.

<!-- traveler-profiles-off-only:start -->
- `car-book` takes its driver only from saved traveler details, which this account does not have, so a rate from this source is not reserved here. After the quote, continue on the rental company's official site with `browser.browse`, where the driver enters their own details instead of giving them in chat.
<!-- traveler-profiles-off-only:end -->

<!-- traveler-profiles-only:start -->
- The driver's details come from the user's saved traveler details. `/opt/hatch/bin/duffel travelers` lists the saved travelers, each with an `id`, names, `relationship` (`self` is the user) and `missing_for_booking`, without the details themselves. For a saved driver, pass `--driver-traveler ID`: the CLI fills their legal name, birth date, email and phone without showing them to you.

```sh
/opt/hatch/bin/duffel car-book --quote-id QUOTE_ID --driver-traveler ID
```

- Driver details go in the secure traveler form, so values you don't already have stay out of this conversation and its transcript. When `missing_for_booking.car` lists fields for the driver, run `/opt/hatch/bin/duffel traveler-request --purpose car --traveler ID` with one `--field` per listed field. For a driver who is not saved yet, run it without `--traveler`, with `--field born_on --field email --field phone` and one `--prefill FIELD=VALUE` for each detail the user already gave you, `relationship` included. Add `--travel-date` with the pickup date and `--passenger-type adult`, so the card shows the driver's age on that date.

- When a run asks for a secure card in this chat, a note after the result says whether the card is on screen. If it is open and working, point the user to it and wait for the save, even if they repeat the rental request. If the card is unavailable or the user reports that it will not open or save, use the missing-details fallback below.

<!-- traveler-details-in-chat-only:start -->
- The `--driver-*` flags are for a driver whose `traveler-request` result says no card was requested, and for cases where the card cannot be shown, opened or saved, or the saved details can't be read. Use a detail the user already provided or ask only for what the reservation still needs. When the command reports the card cannot be shown, follow its `next`. Without `--driver-traveler`, the reservation needs all five in one call:

```sh
/opt/hatch/bin/duffel car-book --quote-id QUOTE_ID \
  --driver-given-name GIVEN --driver-family-name FAMILY \
  --driver-date-of-birth YYYY-MM-DD --driver-email EMAIL \
  --driver-phone-number '+COUNTRYCODE NUMBER'
```

- The driver's phone number starts with `+` and its country code. Write a number given without one in international form for the country the user said the phone is from, or else for the driver's residence country, and ask the user when the number doesn't fit.

- Beside `--driver-traveler`, a `--driver-*` flag replaces the saved value, so add one only for what the user asks to change.

- After the reservation, save a detail the user typed with one tap. For a driver with no saved profile, run `/opt/hatch/bin/duffel traveler-request --purpose profile` with one `--prefill FIELD=VALUE` per detail used, from `given_name`, `family_name`, `born_on`, `email`, `phone` and `relationship`. For a saved driver whose missing detail a `--driver-*` flag filled, run it with `--traveler ID` and that detail alone, and skip it when a flag only replaced a saved value for this rental.
<!-- traveler-details-in-chat-only:end -->
<!-- traveler-details-in-chat-off-only:start -->
- When the card cannot be shown, opened or saved, or the saved details can't be read, leave the driver's details out of chat: `car-book` refuses a `--driver-*` detail here with `inline_driver_details_unsupported`, even where one of its messages names the flag, and refuses with `saved_driver_required` when no saved driver is named. Offer to continue in the Muse app, where the card shows, or continue on the rental company's official site with `browser.browse`, where the driver enters their own details. A detail the user asks to change goes in the driver's card.
<!-- traveler-details-in-chat-off-only:end -->

- A saved driver's birth date stays out of your view, so `car-book` makes the age check for you. It refuses with `driver_age_mismatch`, without stating the age, when the saved birth date doesn't give the age the rate was searched for, as after a search with `--driver-age`: search again with `--driver-traveler ID` and let the user choose from the new results.

- When the quote's `next_step` says the account has no Duffel traveler profile yet, follow it. `car-book` takes the account holder's details from the user's own saved traveler (`relationship: self`), and the `next_step` says which `--customer-*` flags or `traveler-request` to use when that traveler lacks one.
<!-- traveler-profiles-only:end -->

- `car-book` loads the trusted quote, accepts only `postpaid` rates and takes no card. It refuses when the birth date does not give the searched age on the pickup date; nothing is reserved then and the same quote stays usable.

- The reservation approval shows the supplier, vehicle, local rental period, full amount due at pickup, driver name and returned conditions. It is the one confirmation, so submit the approved quote once.

- On confirmed success, report the supplier's confirmation reference, the vehicle, pickup and drop-off details, the amount and currency due at the counter and any next deadline.

- `confirmation_pending` means the reservation was submitted before the final booking was ready. Report it as submitted, keep the request id for support, and before the final reply set up the [car monitor](car-monitoring.md) with the result's `monitor_hook_id`: it runs `car-booking-status --quote-id` for a day and tells the user here when Duffel lists the reservation or when the day passes without it. Until then, if the user asks, the reservation is submitted and the confirmation is still being gathered; ask them to watch for the supplier's confirmation email too. After a pending, unknown or already-submitted result, reconcile instead of running `car-book` again for that quote, and reserve another quote of the same rate only when the user, told it could make a second reservation, asks for it.

## Recover

- `ok: false` with `code: duffel_unavailable` means new rental-car searches and reservations are unavailable right now; continue on the rental company's official site with `browser.browse`. Existing reservations stay readable and cancellable.

- When Duffel finds no matching inventory, say only that this source had none for the search, which does not show that no cars exist.

## Check or cancel a reservation

```sh
/opt/hatch/bin/duffel car-booking-status
/opt/hatch/bin/duffel car-booking-status BOOKING_ID
/opt/hatch/bin/duffel car-cancel BOOKING_ID
```

- Read the current reservation before describing or cancelling it. Without an id, `car-booking-status` recovers the reservations made here: it looks up only the exact quotes this device submitted, checks each result belongs to this user and records the matches as confirmed. A booking made elsewhere is not visible.

- A `confirmation_pending` or `submitted_unknown` claim, a `skipped_bookings` entry or `failed_reads` mean a reservation may exist even when `data` is empty. Treat them as unresolved rather than as an empty history; the status read may be repeated later. When a reservation cannot be resolved, report the uncertainty and the contact-support next step.

- `car-booking-status --quote-id QUOTE_ID` reads one reservation this device submitted, by the quote `car-book` used, and carries its `monitor_hook_id`. `reservation_status: confirmed` has the confirmed booking in `data`; `booking_unconfirmed` means a booking is listed but not confirmed yet, which is still pending; `cancelled` is a listed booking that was cancelled; `confirmation_pending` or `submitted_unknown` means Duffel lists no booking for the quote yet, which doesn't show there is none; `no_claim` means no `car-book` of that quote reached Duffel from here; `several_bookings` needs support. It is the read the [car monitor](car-monitoring.md) repeats.

- Cancel only when the user asks. `car-cancel` reads the current status and supplier terms before its single approval, which shows the supplier, vehicle, rental period, safe reference and returned cancellation terms. Report a cancellation fee or refund only as the returned terms state it.

- Report cancellation and its safe reference when the provider confirms `data.booking_status: cancelled`. Otherwise check `car-booking-status BOOKING_ID` and keep the cancellation unconfirmed until verified. When terms are absent, say they were not provided rather than calling the cancellation free.

- `lapsed_submissions` lists quotes whose reservation Duffel accepted or left unanswered more than a day ago and still has no booking for; they no longer count in `pending_submissions`. Tell the user no reservation came of that attempt, and reserve again from a fresh search and quote when they still want the car. A later status read still confirms one of them if its booking appears.

## Talk about results

- In replies, name the supplier and vehicle. Keep Duffel's name, commands, rate, quote and `boo_` booking IDs, and the driver's details out of replies; the approval carries any required attribution.

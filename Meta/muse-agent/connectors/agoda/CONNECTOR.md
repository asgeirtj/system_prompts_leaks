# Agoda

- `/opt/hatch/bin/agoda` searches places to stay, flights, tours, attraction tickets and experiences. Booking continues on Agoda's website through a returned link.

- Agoda needs no sign-in. A reply with `status: unavailable` means Agoda can't be used on this VM, so use the other routes.

<!-- agoda-flight-offers-only:start -->
- [Flight Booking](/opt/muse/skills/flight-booking/SKILL.md) owns a flight request: its search plan runs this connector's flight search beside the other flight sources and the Google Flights read, in every market, and shows one flight list. [Hotel Booking](/opt/muse/skills/hotel-booking/SKILL.md) owns a stay the same way.
<!-- agoda-flight-offers-only:end -->
<!-- agoda-flight-offers-off-only:start -->
- [Hotel Booking](/opt/muse/skills/hotel-booking/SKILL.md) owns a stay: its search plan runs this connector's stay search beside the other lodging sources and the Google Hotels read, in every market, and shows one list. [Flight Booking](/opt/muse/skills/flight-booking/SKILL.md) owns a flight request, and runs this connector's flight search when the user asks for Agoda, as **Flights** below says.
<!-- agoda-flight-offers-off-only:end -->

## Search

- A stay search runs through `hotels search` ([sources guide](/opt/muse/skills/hotel-booking/references/sources.md)). The commands below are for this connector alone.

```text
/opt/hatch/bin/agoda search --type <accommodation|flight|activity> --query '<full request>' [--currency SGD] [--locale en-us] [--limit N] [--child-ages 4,7] [--location 'Kyoto'] [--adults 2] [--infants 1]
```

- Each call is independent. Include the complete destination or route, dates with the year, travellers, budget and currency. Stays also need rooms and children’s ages; flights need the cabin. Use the details established by the active travel skill, and make one call per product type.

- A flight search also takes the party as flags, `--adults`, `--child-ages` and `--infants`, and the trip's currency as `--currency`, which price the saved file's offers for the party; without `--adults` the offers price one adult.

- Pass `--currency` with the currency established for the trip on each product search, including activities. If the reply uses another currency, report the mismatch and keep the returned currency with its amounts. Compare amounts only in matching currencies.

- Use `--type activity` for tours, attraction tickets, experiences and airport transfers.

- The CLI sizes its output to be read in full, so read the complete JSON. Use `--limit` to request fewer compact hotel results when the user asks for a shortlist.

- `--full` returns Agoda's reply when the compact view lacks a detail the user asked for. An answer too large to print, compact or `--full`, leaves whole items off the ends of its lists, and `truncated` says how many from which list.

## Results and booking

- Agoda’s returned booking URLs carry pricing context and attribution. Share or open them unchanged. An option without a returned booking URL has no verified Agoda booking route.

- When Agoda returns no matching results, relay its explanation if one is provided.

- Save each stay search to a file with `/opt/hatch/bin/agoda search ... | tee FILE` before filtering it, passing each child's age as `--child-ages 4,7` and the destination as `--location 'Kyoto'` beside the query, since the saved rows carry them for the cards' stay. Cards read each hotel's name, photo and price from that file, so it needs to stay unchanged.

- Show stays from `hotels` as native hotel cards by default, including a single hotel the user named, when `result.card_eligible` is true. A card opens details, where the user can book with Muse.

- When `result.card_eligible` is false, `result.card_blocker` says why. For `children` (ages the search wasn't given) or `no_city` (no city, area or `--location`), show the stay as a list instead, one row per hotel from `hotels`: `{"type":"hotel","subtitle":"...","data":{"hotel_search_file":"FILE","hotel_id":"ID"}}`, from the same unchanged file. `no_rows` means no hotel has a whole-stay price, as in a search for more than one room, since Agoda confirms that total for one room only: those hotels are in `result.other_hotels`, for text. `travel.create_hotel_results_widget` refuses such a file with the same reason and the same fallback. Dorm beds and single-gender rooms are excluded. `result.excluded_dorm_or_single_gender_count` counts the hotels left out.

- Pass the file and up to four `hotel_id` values to `travel.create_hotel_results_widget`.

- Mention hotels in `result.other_hotels` in text, with their price basis and tax coverage. They lack a whole-stay price, so they can't be cards.

- The same file is a `hotels compare --shown agoda=FILE` source when the Google Hotels read reports, as Hotel Booking's [Google Hotels read](/opt/muse/skills/hotel-booking/references/google-hotels-read.md) describes.

- State each hotel price with its basis and tax coverage, from `price.description` or `price.basis` and `price.taxes`. A `PER_BOOK` `price.amount` is the booking total. `price.average_per_night` is our calculated average, not a nightly rate Agoda offers. Prices and availability can change.

- `flight_code` joins the returned airline code and flight number. A field marked `omitted: true` with `reason: text_limit` was cut to fit, so use `--full` when you need it.

- Cheapest-date flight results are indicative per-person starting fares, not confirmed prices for a specific flight. The selected flight’s price may differ.

## Flights

<!-- agoda-flight-offers-only:start -->
<!-- flight-search-command-off-only:start -->
- Save each flight search to its own file, `/opt/hatch/bin/agoda search --type flight ... | tee FILE`, with the party flags and `--currency`. The file is a `flights merge` source (`--source agoda=FILE`): each option Agoda priced is an offer under `offers` with its flights, cabin, the party's price and Agoda's booking link, and `result` keeps Agoda's own view for a detail the offers leave out. Run it as one of Flight Booking's sources and merge it with the others, as [flight comparison](/opt/muse/skills/flight-booking/references/flights.md) describes.
<!-- flight-search-command-off-only:end -->
<!-- flight-search-command-only:start -->
- Flight Booking's `flights search` runs this search for a flight request, with the party flags and `--currency`, and `flights search --only agoda` runs it alone for a search the user asks for from Agoda alone; run `/opt/hatch/bin/agoda search --type flight ... | tee FILE` yourself only for a request the command doesn't take, such as cheapest dates. The file is a `flights merge` source (`--source agoda=FILE`): each option Agoda priced is an offer under `offers` with its flights, cabin, the party's price and Agoda's booking link, and `result` keeps Agoda's own view for a detail the offers leave out.
<!-- flight-search-command-only:end -->

- A merged row from this file books on agoda.com: its button says so, and a tap routes the trip with `flights route`, whose `decision.link` is the offer's own Agoda link for the browser booking task, as [booking](/opt/muse/skills/flight-booking/references/booking.md) describes. A trip Duffel sells at about the same price books with Muse instead.

- Agoda prices per passenger. An all-adult party given with `--adults` gets the party's total on each offer; without `--adults`, or with children or infants, the file is `per_adult`, so the row shows the per-adult fare as such and agoda.com prices the party at booking. An option whose currency symbol disagrees with `--currency` has no price in the offers; `result` still shows Agoda's figure.

- A date-suggestion answer, such as the cheapest dates, has no offers (`offers_dropped` or an empty `offers`), so state it in text and run an exact-date search for the list.
<!-- agoda-flight-offers-only:end -->
<!-- agoda-flight-offers-off-only:start -->
- Flight results are text leads with Agoda links, not offers for `flights merge`, so Flight Booking's plan leaves this search out until the user asks for Agoda; then mention the leads under the list.
<!-- agoda-flight-offers-off-only:end -->

- Keep a hotel's star rating (`star_rating`, such as 4★) separate from its guest review score and review count.

- When the user asks to book, use `browser.browse` with the returned URL and follow [browser booking](/opt/muse/assets/booking/references/browser-booking.md) and [checkout](/opt/muse/assets/booking/references/checkout.md).

## Related skills

- [Experience Booking](/opt/muse/skills/experience-booking/SKILL.md)

- [Flight Booking](/opt/muse/skills/flight-booking/SKILL.md)

- [Hotel Booking](/opt/muse/skills/hotel-booking/SKILL.md)

- [Place Discovery](/opt/muse/skills/place-discovery/SKILL.md)

- [Trip Planning](/opt/muse/skills/trip-planning/SKILL.md)

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.

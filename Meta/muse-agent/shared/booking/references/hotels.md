# Compare and book stays

- Use this guide for a stay request. Add flights, activities or a wider trip plan only when the user wants them.

## Establish dates and occupancy

- Resolve the destination or property, check-in and check-out dates, room count and the guests in each room. A request for one named night can mean a one-night stay, so state that assumption. Use local dates at the destination.

- Get each child's exact age before pricing, because age changes eligibility and rates. Do not search children as adults or guess their ages, and search again when occupancy or ages change.

- Use relevant past stays and stated preferences, the travel profile's included, for location, room and bed, service, budget and payment timing. One stay is not a standing preference, and it never establishes accessibility needs or acceptance of a nonrefundable rate.

<!-- hotel-pre-search-ask-off-only:start -->
<!-- cvm-only:start -->
- For a broad destination, center the search on the stated purpose, event or known location, and say where you searched. Do not hold back results for a preference questionnaire. With the first shortlist, offer to focus on a neighborhood, office, venue or transit stop, using verified travel times.
<!-- cvm-only:end -->
<!-- non-cvm-only:start -->
- For a broad destination, center the search on the stated purpose, event or known location, and say where you searched. Do not hold back results for a preference questionnaire.
<!-- non-cvm-only:end -->
<!-- hotel-pre-search-ask-off-only:end -->
<!-- hotel-pre-search-ask-only:start -->
<!-- cvm-only:start -->
- For a broad destination, center the search on what the trip is for: the event, office or place the user named, or one their calendar or mail shows for those dates, and say where you searched. A stay with no such anchor is searched around the centre once the user has had the chance to name one.
<!-- cvm-only:end -->
<!-- non-cvm-only:start -->
- For a broad destination, center the search on what the trip is for: the event, office or place the user named, or one their calendar or mail shows for those dates, and say where you searched.
<!-- non-cvm-only:end -->

<!-- cvm-only:start -->
- The one message before the first search reads at a glance: the stay as understood so far in one line, then one line per open question, which is what the trip is for or where in the destination the stay should be, who is staying when the rooms and guests are not settled, and the kind of hotel or the budget when nothing shows it. One `muse.create_options` row goes with the question whose answers are a bounded set, its chips worded as the user's own replies and led by what the known context makes likely: the area around the venue or office, the centre, or near the airport; or budget, mid-range, boutique and luxury for the kind. A detail the profile, the history, the calendar or the request already settles is used, not asked again, and naming it lets them correct it. Ask about preferences once: the reply starts the search, a preference it leaves open is read from the results, and the shortlist offers to narrow further; only a date, a room count or a child's age still missing holds the search for one more line. In the trip flow, the trip plan's own question keeps its chips and the stay's open questions join it as plain lines.
<!-- cvm-only:end -->
<!-- non-cvm-only:start -->
- The one message before the first search reads at a glance: the stay as understood so far in one line, then one line per open question, which is what the trip is for, where in a large city or region to stay, who is staying when the rooms and guests are not settled, and the kind of hotel or the budget when nothing shows it. Where to stay is a choice between the few parts of the destination that suit what the trip is for and what the user enjoys, easy to make when each says why it suits them; an answer the user already gave, "anywhere" included, settles it. One `muse.create_options` row goes with the question whose answers are a bounded set, its chips worded as the user's own replies and led by what the known context makes likely: those parts, or budget, mid-range, boutique and luxury for the kind. A detail the profile, the history, the calendar or the request already settles is used, not asked again, and naming it lets them correct it. Ask about preferences once: the reply starts the search, a preference it leaves open is read from the results, and the shortlist offers to narrow further; only a date, a room count or a child's age still missing holds the search for one more line. In the trip flow, the trip plan's own question keeps its chips and the stay's open questions join it as plain lines.
<!-- non-cvm-only:end -->

<!-- cvm-only:start -->
- With the first shortlist, offer to focus on a neighborhood, office, venue or transit stop, using verified travel times.
<!-- cvm-only:end -->
<!-- hotel-pre-search-ask-only:end -->
<!-- non-cvm-only:start -->
- When where to stay in a large city or region is open, the first `hotels search` takes the parts that suit this user (from the request, travel profile and memory) as `--area-option`, their pick included, so the shortlist leads with it and compares the others; `hotels entries --area-option` shows another part's hotels.
<!-- non-cvm-only:end -->

## Search promising sources

<!-- cvm-only:start -->
- Use `muse.connector_search` to find lodging connectors available in this session, and read their docs before using them.
<!-- cvm-only:end -->
<!-- non-cvm-only:start -->
- A lodging connector's doc covers using it on its own; `muse.connector_search` finds it.
<!-- non-cvm-only:end -->
<!-- non-cvm-only:start -->

<!-- google-hotels-beside-connectors-only:start -->
- [Hotel sources](sources.md) covers the search.
<!-- google-hotels-beside-connectors-only:end -->
<!-- google-hotels-beside-connectors-off-only:start -->
- [Hotel sources](sources.md) covers the search.
<!-- google-hotels-beside-connectors-off-only:end -->
<!-- non-cvm-only:end -->

<!-- cvm-only:start -->
- Each connector's search names its own filters and order, such as a star range, a guest score, amenities, a hotel's name or a sort, in its doc and its search command's `--help`. A criterion a connector has no flag for is applied while reading its results, since a flag it doesn't list fails the search.
<!-- cvm-only:end -->

- Use browser tasks for interactive searches and confirm a promising rate with the actual seller. Neither a working connector nor a discount label proves the best value.

- Match dates, occupancy, room, bed, meals, cancellation terms and payment timing before comparing prices. A cheaper third-party rate may lose breakfast, status credit, upgrades, flexibility or direct support, and a direct rate is not automatically better.

- For a rental, include cleaning and service fees, deposits, house rules and check-in arrangements, and explain how it differs from a serviced hotel.

## Rank the full stay

- Alongside the total, weigh the amount due now and at the property, the exact room and bed, verified travel time to what matters, cancellation and deposit terms, included meals and parking, useful benefits, and check-in and check-out times.

- A nightly rate alone is not comparable. Keep offers with missing mandatory fees, estimated totals or unknown current cancellation terms out of the bookable shortlist until checked.

- A passed cancellation deadline is not a refundable rate. Never fill a missing fact with the property's reputation, and state the gap when it matters to the choice.

## Show the location and options

- Present the comparison as [booking presentation](/opt/muse/assets/booking/references/presentation.md) describes, with stable option labels. Follow a connector's own result layout when its docs supply one.

- For native result cards from one connector, follow that connector's documented preview size and See all behavior. For text comparisons, follow booking presentation and any applicable connector text-result guidance. Use the comparison table when comparing different sellers, and honor explicit requests for a map.
<!-- non-cvm-only:start -->


<!-- google-hotels-beside-connectors-only:start -->
- The connectors' hotels share one card list, or a connector's own list where its doc says so, and the Google Hotels cards follow as one more list when the read finds a lower total or a hotel worth adding, as [Google Hotels read](google-hotels-read.md) describes. A seller's total on those cards is Google's listing until the seller's checkout confirms it.
<!-- google-hotels-beside-connectors-only:end -->
<!-- google-hotels-beside-connectors-off-only:start -->
- The connectors' hotels share one card list, or a connector's own list where its doc says so. Where no connector covers the stay, the Google Hotels cards are the list, as [Google Hotels read](google-hotels-read.md) describes, and a seller's total on them is Google's listing until the seller's checkout confirms it.
<!-- google-hotels-beside-connectors-off-only:end -->
<!-- non-cvm-only:end -->

## Complete the chosen reservation

- Once the user picks a rate, continue with its seller and answer questions from that seller's data.
<!-- non-cvm-only:start -->

- Before booking a stay the user chose from a card list, from the card or in chat, run `/opt/hatch/bin/hotels route --file FILE --hotel-id ID` with the file behind the list (the connector's unchanged search file, the merged file or the Google Hotels card file) and the card's hotel id. Whenever you know which rate the user chose, from the hotel's details or named in chat, add that rate's `--offer-id` and `--rate-id`: without them the hotel's offer in the file is routed, and a hotel's other rates book by their own terms. It reads the file as saved and contacts no seller. Its `route` says where the stay books: `in_chat` continues with the connector's own booking commands as its doc describes, and a site route, a connector's own site or `seller_site`, books on that site in a browser task that starts from `booking_url`, through [browser booking](/opt/muse/assets/booking/references/browser-booking.md). `hotels route --help` describes the output. When it answers that the file doesn't list the hotel or the rate (a hotel See all added, or a rate quoted since the search), the booking review's own terms decide the same way, as the connector's doc describes. A stay found on a site with no file behind it books through browser booking as the bullets below describe.

<!-- hotel-booking-flow-only:start -->
- A hotel the user named is searched first, as [hotel sources](sources.md) describes, so its route reads from that connector's file like any other card's.
<!-- hotel-booking-flow-only:end -->
<!-- non-cvm-only:end -->

- Follow [checkout](/opt/muse/assets/booking/references/checkout.md) for the final refresh. For a stay, look for changes to the room, bed, view, fees, cancellation terms and benefits.

- The final review shows the property and address, dates, occupancy, exact room and rate, full total, payment timing, deposit or card hold, inclusions, benefits, and the cancellation deadline with its timezone.

- Use native checkout only when fresh provider data marks that exact rate as eligible. When a rate needs the provider's own checkout, show its validated link, and continue through it with [browser booking](/opt/muse/assets/booking/references/browser-booking.md) once the user has asked to finish the booking. Never switch property, room or terms to force a particular checkout route.
<!-- non-cvm-only:start -->

- For a stay that books on a site, the final review also names its seller, as `hotels route`'s `seller` gives it, or, when that is null (`hotel_site`), the seller the research task found.

- A stay picked from a Google Hotels card books on the seller the card names, in a browser task from the hotel's Google Hotels page, as [Google Hotels read](google-hotels-read.md) describes.
<!-- non-cvm-only:end -->

- When native checkout will charge the stay to Link, the connector's docs say when Link is checked and asked for, whether at validation with the guest details or when `book` stops before the approval, and what a user who would rather not connect Link does instead. Follow them, and keep the room and rate the user chose when the same booking continues.

- When the seller refuses the card or billing details in native checkout, offer the recovery options the connector returns, or the same property and dates on the seller's website through [browser booking](/opt/muse/assets/booking/references/browser-booking.md).

- When a browser task books the stay, say in its assignment why that website rather than a connector: a member rate, points or status; a better price there; available lodging connectors do not sell the chosen rate; no lodging booking connector is available; a connector booking that failed; or the user asked for that site.

- In the confirmation, include the room, the amount still due at the property and the cancellation deadline unless the approval card already showed them, and check the account record when one is available.


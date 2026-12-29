# Trip.com

Find Trip.com hotels, compare rates and book rechecked offers you approve.

## Call a tool

- `/opt/hatch/bin/tripcom-connector-cli` needs no connect step and no Trip.com account: run its tools directly.
- Call `<tool> --arguments-json '<json-object>'`. Consult `help <tool>` only when its arguments are unclear; use the MCP tool descriptions for the normal search and booking flow.
- Omit `user_ip`, `user_country` and `device_type`; the connector sends the user's country itself when known and rejects these. Its `effective_user_context` says which market and device it used: describe a quote's market from that. An offer previously quoted with explicit user context needs a new quote.
- Leave out `hotelCard` in `hotel_room_rate`: only the cards send it.

## Search a stay and show hotels as cards

- [Hotel Booking](/opt/muse/skills/hotel-booking/SKILL.md) owns a stay request: its [sources guide](/opt/muse/skills/hotel-booking/references/sources.md) runs this connector beside the stay's other lodging connectors, in one step, each in the background with a 75 second `timeout`.

- A stay search runs it through `hotels search` ([sources guide](/opt/muse/skills/hotel-booking/references/sources.md)).

- When the stay is the user's own (Trip.com assumed neither its dates nor its adults), the search also reads the room offers of the first six hotels Trip.com quoted and prints them in `hotels`: each hotel's cheapest offer for the whole stay in the quote's currency, with a photo, the room, its meal, cancellation and payment terms, and the hotel's other offers under `rate_options`. An amount due at the hotel in another currency is `fees_outside_total`, outside the total. `structuredContent` is Trip.com's own discovery answer, with each hotel's tags and distance wording for the text beside the cards.

- `result.other_hotels` lists the hotels that made no card row, each with its reason: `not_priced` (past the first six; its `starting_price` and basis are for the text), `no_offers`, `currency` (its offers are paid in another currency) or `rooms_unread`. A `rooms_unread` row carries `read_error`: Trip.com's `status`, `error_code` and `message`, or `status` `call_failed` when no usable answer reached the search. `record_error` on a room list means the connector could not save it for later: list the rooms again before booking from it, and if that answers the same way, book on trip.com. `result.card_blocker` says why no hotel could be a card: `stay_assumed` (Trip.com assumed the dates or adults: pass the real stay and search again), `multi_room` (cards show one-room stays; describe a multi-room stay in text from `structuredContent`) or `quotes_unsaved` (the connector could not save the search, which a card's details need: search again, and if that repeats, describe the stay in text). Dorm beds and single-gender rooms are excluded. `result.excluded_dorm_or_single_gender_count` counts the hotels left out.


- Show stays from `hotels` as native hotel cards by default: pass the file and up to four `hotel_id` values, in your order, to `travel.create_hotel_results_widget`. The cards read each hotel from that file, so leave it unchanged. A card opens details, which ask Trip.com again for the card's room and rate plan.


- The same file is a `hotels compare --shown tripcom=FILE` source when the Google Hotels read reports, as Hotel Booking's [Google Hotels read](/opt/muse/skills/hotel-booking/references/google-hotels-read.md) describes.

- A starting price Trip.com states per night (`starting_price.basis` of `avg_nightly_incl_taxes_and_fees`) is not a stay total, so beside the cards' whole-stay totals it reads as a different kind of number; it goes in text with its basis.

## Book a stay

- A stay the user chose from a card list, from its details or by a tap on the card's Book books on trip.com in the browser, with Muse: run `/opt/hatch/bin/hotels route --file FILE --hotel-id ID` with the file behind the list, and `tripcom_site` starts a browser task from `booking_url`, Trip.com's page for the hotel and the stay the quote priced, where the task picks the room of the rate `hotels route` routed, through [browser booking](/opt/muse/assets/booking/references/browser-booking.md) and [checkout](/opt/muse/assets/booking/references/checkout.md). A stay with no file behind it books the same way from the hotel's `BookURL` in Trip.com's answer.

<!-- tripcom-in-chat-booking-off-only:start -->
- A request to reserve or approve a Trip.com stay named in chat books the same way, on trip.com in the browser. This connector's reservation tools are closed: `hotel_availability_check` and `hotel_submit_booking` refuse every call until Trip.com's checkout takes payment through Muse, since a reservation they create has no way to be paid here. Trip.com's room list and the booking review both run on trip.com, where the user's payment happens.
<!-- tripcom-in-chat-booking-off-only:end -->
<!-- tripcom-in-chat-booking-only:start -->

## Reserve in chat

- When the user asks to reserve a Trip.com stay in chat rather than from a card, list the hotel's offers with `hotel_room_rate` from the quote's `BookURL`, recheck the chosen offer with `hotel_availability_check`, and book with `hotel_submit_booking`. It requires privately recorded room terms and a successful availability recheck, shows the matching offer and guest/contact details for fresh approval, and submits a quote once within Trip.com's 30-minute window; `client_request_id` is supplied by the connector. An unresolved attempt blocks another booking for that stay until its reservation status is resolved. Payment stays a separate step and requires the user's direction; review any returned amount that differs from the approved offer before paying.
<!-- tripcom-in-chat-booking-only:end -->

## Related skills

- [Hotel Booking](/opt/muse/skills/hotel-booking/SKILL.md)

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.

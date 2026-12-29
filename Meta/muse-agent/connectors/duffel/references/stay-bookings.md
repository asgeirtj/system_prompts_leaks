# Hotel bookings after checkout

- `/opt/hatch/bin/duffel stay-booking` lists the user's hotel bookings made through Duffel, latest check-in first, with each `booking_id`, status, reference, hotel and dates. Reading changes nothing.

- `stay-booking --booking-id bok_...` reads one booking in full: the hotel's phone and email, check-in and check-out times, key collection, the room, board, guests and total, and its cancellation terms. `if_cancelled_now` is what cancelling at this moment refunds, or for a stay paid at the hotel, what the hotel can charge; `free_until` is when free cancellation ends. Cancelling is described in [cancelling a hotel stay](stay-cancel.md).

- `source: local_records` means Duffel's own list couldn't be read, so only bookings whose id this device kept are listed, as its `note` says. A booking whose id never came back can be missing from it.

## Unclear bookings

- After `booking_outcome_unknown`, or `supplier_confirmed_details_pending` without a reference, Duffel can take hours to confirm or fail the booking, and sending it again could book the stay twice. `stay-booking --quote-id quo_...`, with the `quote_id` that result carries, checks what came of it, in this turn or a later one. Once set up, the [stay monitor](stay-monitoring.md) runs the same check in the background and tells the user when Duffel decides. A result you report yourself while it runs is recorded as its [own section](stay-monitoring.md#when-you-report-the-result-yourself) describes, so the monitor doesn't report it again.

- Its `outcome` says what it found. `booked` and `cancelled` carry the booking, and later commands use its `booking_id`. `pending` carries a booking Duffel hasn't confirmed yet, which may still be confirmed and charged or fail, so it stays unclear until a later check. `not_found_yet` means Duffel doesn't list it yet, so it may still be confirmed and charged, and checking again later can settle it. `several_matches` lists the bookings it could be, when there are several or another unclear booking of the same stay could own the one listed. `lookup_unavailable` means it can't be checked from this device; support can check with the quote and Duffel request IDs.

- A list's `unsettled_bookings` names the quotes still unclear, so a user who asks about their stays hears about those too.

## Changing dates

- Duffel can't change a booked stay's dates or room. Moving a stay is two steps: search, quote and book the new stay, then cancel the old booking with `stay-cancel`, which asks the user to approve it on its own. Booking first means the user keeps a room if the new one can't be booked, and the old booking's cancellation terms say what cancelling it costs, which the user weighs before deciding.

- `book` stops a second booking of a hotel for dates already booked there, including a booking since cancelled. When the user wants that, such as a different room for the same nights, `book --another-booking` books it.

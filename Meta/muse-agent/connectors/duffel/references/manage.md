# Manage a Duffel booking

```sh
/opt/hatch/bin/duffel booking-status
/opt/hatch/bin/duffel booking-status ORDER_ID
/opt/hatch/bin/duffel cancellation-quote ORDER_ID
/opt/hatch/bin/duffel cancel-booking QUOTE_ID
```

- `booking-status ORDER_ID` looks up a booking. Without the ID, `booking-status` lists bookings, and matching the trip's dates, route and total identifies the right one before sharing a confirmation number. It checks up to 25 bookings made here, so the list may be incomplete.

- `cancellation-quote` does not cancel. Report its refund amount, refund destination, airline credits and expiry. A null refund amount means the carrier gave no quote, not zero.

- `cancel-booking` rechecks the exact quote and asks for approval once before the irreversible cancellation.

<!-- duffel-order-changes-only:start -->
## Change flights

```sh
/opt/hatch/bin/duffel change-quote ORDER_ID --remove-slice SLICE_ID --add SFO,JFK,2026-12-03
/opt/hatch/bin/duffel change-booking OFFER_ID
```

- Try Duffel first for a booking made here when the traveler wants different dates or times on the same route or a nearby one. It is quicker and more reliable than the airline's website.

- `change-quote` changes nothing. Pass one `--remove-slice` for each flight that changes, using the `data.slices[].id` from `booking-status ORDER_ID`, and one `--add ORIGIN,DESTINATION,YYYY-MM-DD` for each replacement. Leave out `--cabin-class` to keep the booking's cabin; `change-quote` refuses another cabin, and a cabin change goes to the airline's website. The other slices stay as booked.

- Each offer has its change total (negative is a refund), the airline penalty, where a refund goes, its expiry and its new flights. Show the options with those facts.

- `change-booking OFFER_ID` makes the change the traveler picked. It replaces the old flights and cannot be undone. It rechecks the offer first:
  - An offer with `payment_required: false` asks for one approval and confirms the change without a charge.
  - An offer with `payment_required: true` can't be paid here. That change continues on the airline's website, as its `next_step` says.

- After a confirmed change, read `booking-status ORDER_ID` for the updated flights and booking reference before telling the traveler.

- Every other result has a `status`, a `message` and a `next_step`. The `next_step` says what the result means for the booking and what is safe to do next, so follow it. Two things hold across all of them:
  - A result that says the change may have been applied is settled first, by reading `booking-status`. Until then a fresh quote or the airline's website would be a second change.
  - A change the traveler did not approve, or that the permission settings blocked, goes ahead only the way the traveler then chooses.
<!-- duffel-order-changes-only:end -->

## What the airline handles

- After booking, this connector doesn't add bags or other extras, cancel some passengers or change names, and it doesn't handle pets, unaccompanied minors, check-in or boarding passes. Direct those to the airline instead of improvising with raw APIs.

- Date and time changes also go to the airline unless this guide describes changing flights here.

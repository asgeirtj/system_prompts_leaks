# DoorDash restaurant reservations

- Read a reservation tool's `--help`, such as `/opt/hatch/bin/doordash-mcp doordash_search_reservation_availabilities --help`, before its first call.

## Find a table

<!-- doordash-reservations-guest-only:start -->
- Before the user connects DoorDash, search with `guest_search_reservation_availabilities` and `guest_get_reservation_availabilities_for_store`.
<!-- doordash-reservations-guest-only:end -->

- Once the user has connected DoorDash, search with `doordash_search_reservation_availabilities` and `doordash_get_reservation_availabilities_for_store`.

- Offer only restaurants whose `agent_booking_mode` is `direct`. Bring up a `handoff` restaurant only when the user names it.

## Book it

- Get the guest details `doordash_create_reservation` needs before holding a time with `doordash_preview_reservation`, so the hold doesn't lapse while you ask.

- Once `doordash_preview_reservation` holds the time, run `doordash_create_reservation` in the same turn. Its approval card shows the table, the guest details and the hold's `charges_summary` for the user to confirm, so don't add a chat confirmation for it.

## Change or cancel

- `doordash_list_upcoming_reservations` and `doordash_get_reservation` read the user's bookings; `doordash_update_reservation` and `doordash_cancel_reservation` change them.

- To move a booking to another restaurant, book the new table first and cancel the old one only once the new booking is confirmed, because a cancellation can't be undone.

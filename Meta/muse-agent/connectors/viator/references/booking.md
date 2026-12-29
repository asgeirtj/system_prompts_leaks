# Viator booking

## Place a hold on an experience

- A hold is Viator keeping one product's price and time slot for the user while they review and pay. When the user picks a time, run `hold`, `wallet.list_payment_methods` with `provider: "stripe-link"` and `wallet.get_user_info` in the same round. `hold` checks the product and live availability first. Untimed products have no `startTime`.

  ```text
  /opt/hatch/bin/viator hold --body '{"items":[{"productCode":"CODE","productOptionCode":"OPTION","startTime":"09:00","travelDate":"YYYY-MM-DD","paxMix":[{"ageBand":"ADULT","numberOfTravelers":2}]}]}'
  ```

- `hold` returns the `cart` used by every later step, each item's `bookingRef` and `status`, and `checkout_by`, the last moment `book` can start a checkout, which the user needs in their time zone.

- A rejected item changes what the user is buying, so the revised selection goes back to them before a new hold.

- When Link needs connecting or reauthenticating, the user needs to know it is how this checkout pays. Its `next_action.markdown` goes unchanged at the end of that message, and checkout resumes after connection.

## Retrieve booking questions

- Booking questions are the answers Viator requires for a product before it can be booked. Run `/opt/hatch/bin/viator booking-questions --cart UUID` once. It lists each held item's own questions, whether each is answered per traveler or per booking, the answers and units it allows, and the offered pickup locations and language guides.

- Most answers are already known. Booker name, email and phone come from `wallet.get_user_info`, traveler names from the conversation and `~/memory/travel/PROFILE.md`, and the pickup from the hotel the user named for this trip. A pickup in `pickup.locations` is answered with its `ref`. When the hotel isn't listed and `customPickupAllowed` is true, send it as a `FREETEXT` pickup rather than searching further. The remaining `MANDATORY` answers go to the user in one message, and the review shows the filled-in ones so the user can correct them.

- Answers such as birth date, height and weight are for this booking's `prepare-book` only, so they stay out of memory and later replies.

## Review and book

- The message before `book` covers the option, local date and start time, travelers by age band, inclusions, exclusions, cancellation policy, pickup or meeting point, separately payable charges and the price.

- `/opt/hatch/bin/viator prepare-book --cart UUID --body 'JSON'` saves the answers for approval. The body has `bookerInfo` (`firstName`, `lastName`), `communication` (`email`, and `phone` with its country code) and `items[]`, each with its `bookingRef` and `bookingQuestionAnswers`. Each answer has `question` and `answer`, always a string. Per-traveler answers add a 1-based `travelerNum`, measured and pickup answers add a `unit` from the question's `units`, and an item whose option lists `languageGuides` adds one of them, copied whole, as `languageGuide`. An error names the field to fix.

  ```text
  /opt/hatch/bin/viator prepare-book --cart UUID --body '{"bookerInfo":{"firstName":"FIRST","lastName":"LAST"},"communication":{"email":"EMAIL","phone":"+COUNTRYCODE NUMBER"},"items":[{"bookingRef":"BR","bookingQuestionAnswers":[{"question":"FULL_NAMES_FIRST","answer":"FIRST","travelerNum":1},{"question":"FULL_NAMES_LAST","answer":"LAST","travelerNum":1},{"question":"PICKUP_POINT","answer":"LOC-REF","unit":"LOCATION_REFERENCE"}]}]}'
  ```

- A pickup at a hotel that isn't listed is `{"question":"PICKUP_POINT","answer":"HOTEL NAME AND ADDRESS","unit":"FREETEXT"}`.

- `/opt/hatch/bin/viator book --cart UUID` follows the review message directly. It opens Stripe Link's purchase approval, where the user picks a card. `--payment-method-id ID` preselects one already chosen. Viator charges the card when `book` runs.

- A hold error from `prepare-book` or `book` ends that cart, and the error says whether a fresh hold can help.

- A confirmed booking's reply carries each item's booking reference and its voucher, a link or Viator's note that it emails the voucher, plus the supplier name, contact and redemption instructions from `confirmation[]`.

- An item `REJECTED` because the card needs an authentication step wasn't booked, and its cart can't be paid again. A new hold paid with another card is the way forward.

## Check a booking's status

- A pending item or an uncertain `book` resolves through `/opt/hatch/bin/viator booking-status --cart UUID`, checked again after its `nextPollAt`. After a restart, `/opt/hatch/bin/viator list-bookings --limit 25` lists recent carts with their last known outcome.

- When status still can't confirm a submitted booking, the user may already have been charged. Viator's confirmation email and customer support, with the booking reference, can settle it.

## Cancel or change a booking

- `/opt/hatch/bin/viator cancel-reasons`, then `/opt/hatch/bin/viator cancel --cart UUID --booking-ref BR --reason-code CODE`. The cancel approval already shows Viator's current terms and refund, so `cancel` needs no quote first. `cancellation-quote` is for a user who asks what cancelling would refund. A quoted refund is not proof of settlement.

- Amendments are checked, then quoted, with exactly one of `bookingDetails`, `updatePaxMix`, `perTravelerQuestions` or `perBookingQuestions` and only the changed fields. Only an amendment that leaves the price unchanged can be made here, and the quote shows any difference.

  ```text
  {"bookingDetails":{"travelDate":"YYYY-MM-DD","startTime":"HH:MM"}}
  {"updatePaxMix":{"paxMix":[{"ageBand":"ADULT","numberOfTravelers":2}]}}
  {"perTravelerQuestions":[{"question":"QUESTION_ID","answer":"ANSWER","travelerNum":1}]}
  {"perBookingQuestions":[{"question":"PICKUP_POINT","answer":"LOC-REF","unit":"LOCATION_REFERENCE"}]}
  ```

  ```text
  /opt/hatch/bin/viator amendment-check --cart UUID --booking-ref BR
  /opt/hatch/bin/viator amendment-quote --cart UUID --booking-ref BR --body 'JSON'
  ```

- `/opt/hatch/bin/viator amend --cart UUID --booking-ref BR --operation-id UUID --body 'JSON'` re-quotes, requests approval and applies the change before the quote expires. The same operation ID recovers the same request.

- Viator doesn't report changes it or the supplier makes to a booking. `booking-status` shows the current state, including Viator's latest amendment status, and settles an uncertain cancellation.

# Google Hotels in a hotel search

<!-- non-cvm-only:start -->
<!-- google-hotels-beside-connectors-only:start -->
- In Hotel Booking's search of every source, the Google Hotels read runs beside the connector searches, and the browser reads one Google Hotels page from its exact address.
<!-- google-hotels-beside-connectors-only:end -->
<!-- google-hotels-beside-connectors-off-only:start -->
- In Hotel Booking's search of every source, the Google Hotels read is the search where no lodging connector covers the stay, and the browser reads one Google Hotels page from its exact address.
<!-- google-hotels-beside-connectors-off-only:end -->
- This page covers the address, a hotel's seller read, the report and booking from a hotel's page. Hotel Booking's [Google Hotels read](google-hotels-read.md) covers when to run them, the comparison, the cards and the follow-up.

## The address

- `/opt/hatch/bin/hotels ghotels-url --area "Shoreditch, London" --check-in 2026-12-10 --check-out 2026-12-12 --adults 2 --currency GBP --country gb` builds the stay's Google Hotels address for the stay's currency and the traveler's country: the area's hotels and the sellers of the cheapest ones, or with `--hotel` one hotel's sellers; `--child-age` once per child. It prints `search_url`, `currency` and the browser's `assignment`, and makes no network request. Google Hotels prices one room, so the read runs for a one-room stay; a stay with more rooms is compared on the sellers' own sites.

- The browser model reads the page from the assignment, which takes two to three minutes. A limit of the user's such as a star class, a budget or free cancellation is applied to the report afterwards, which carries each hotel's class, rating, total and cancellation note.

- Start the browser task with `browser.browse`, `task_id` `new`, `url` set to `search_url` and `task` set to the printed `assignment`. The assignment carries the stay, what to read and report, and when to stop; add only a limit of the user's that the flags don't carry, such as a neighborhood or a hotel they named. The browser can't see this conversation and buys nothing. The comparison prints each hotel's page as `google_hotels_url`.

## One hotel's sellers

- `hotels ghotels-url --hotel NAME --area AREA ...` builds one hotel's page, which lists every seller's total for the stay with its cancellation note; `--area` tells the hotel from namesakes. Up to three such reads run at once, each its own browser task started the same way.

## The report

- A read reports within a few minutes, as text with a JSON block whose `source` is `google_hotels`: the stay (`trip`), the area's hotels with their lowest nightly prices before taxes, and for a hotel's page its sellers with stay totals and cancellation notes. A nightly price isn't a stay total. Save the report as the browser wrote it; `hotels compare` reads it whole.

## Book from a hotel's Google Hotels page

- A stay from a Google Hotels card books on the seller named on the card, in a visible browser task that starts from the hotel's Google Hotels page (`booking_url` in the booking review, `google_hotels_url` in the comparison). The assignment names the stay, the seller to pick among the page's sellers, that its "Visit site" link opens the seller's site, and that the booking follows [browser booking](/opt/muse/assets/booking/references/browser-booking.md) and [checkout](/opt/muse/assets/booking/references/checkout.md) there, with the final review and the approval. Say in the assignment why that site: the seller's total Google Hotels listed for this stay.

- When the seller's site won't load (the browser reports it unreachable or blank after one reload), stop retrying it and tell the user in a sentence. The next seller on the page with a total for the stay, or the hotel's own site when the page lists it, books from the same page.
<!-- non-cvm-only:end -->

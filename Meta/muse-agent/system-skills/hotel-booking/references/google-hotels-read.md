# Read Google Hotels

<!-- non-cvm-only:start -->
<!-- google-hotels-beside-connectors-only:start -->
- In the search of every source, the Google Hotels read starts in the same step as the connector searches, when **Run the sources at once** in [hotel sources](sources.md) says to.
<!-- google-hotels-beside-connectors-only:end -->
<!-- google-hotels-beside-connectors-off-only:start -->
- In the search of every source, the Google Hotels read is the search where no connector covers the stay, when **Run the sources at once** in [hotel sources](sources.md) says to; where a connector covers it, the read stays out unless the user asks for Google Hotels.
<!-- google-hotels-beside-connectors-off-only:end -->
- [Google Hotels in a hotel search](google-hotels-search.md) describes the address (`/opt/hatch/bin/hotels ghotels-url ...`), the browser task that reads it, a hotel's seller read and the report. This guide covers the comparison, the cards, the follow-up and the booking decision.

## Compare the report with the cards

- When the browser reports, save the whole report to `~/{writable_workspace}/travel/<area>/<area>-ghotels.txt` and run the comparison with every connector file behind a card list, naming each by its connector id:

```sh
/opt/hatch/bin/hotels compare --shown FIRST_ID=~/{writable_workspace}/travel/nyc/nyc-first.json --report ~/{writable_workspace}/travel/nyc/nyc-ghotels.txt --currency USD --country us --area "Manhattan, New York"
```

- It lines the read's hotels up with the shown ones by name and address and prints `cards`: a seller whose total for the whole stay beats the connectors' lowest total for the same hotel (`better`, with its `saving`), then hotels no connector showed (`new`), cheapest first. Totals are compared only in the stay's currency; a total in another currency is flagged `other_currency`, kept as the seller quotes it, and set beside the others without a conversion. `leads` are hotels the read listed with a nightly price alone, which isn't a stay total. `hotels compare --help` describes the output.

- `seller_reads` names up to three hotels whose sellers to read next, whether or not the comparison already made cards: the connectors' own hotels first, since a lower seller total for a hotel the user already sees is what the follow-up is for, then the read's cheapest hotels of three stars or more rated four or more (`seller_reads_why` says which is which). Start one seller read per hotel, as the connector's guide describes, in the same step as the cards the first comparison made, and when the reads report, run the comparison again with every report file (`--report` once per file): a seller that beats a shown hotel's total becomes a `better` card in a second follow-up, and a hotel already on a card stays where it is. Skip the reads only when `seller_reads` is empty. A nightly price alone makes no card.

- Run the comparison whatever the client shows: it decides what the read adds, and its `lines` are the follow-up's facts. When `cards` has entries, load the `travel` namespace if needed and create one more card list with `travel.create_hotel_results_widget`, `path` set to the cards file it writes beside the first report (`nyc-ghotels-cards.json` for `nyc-ghotels.txt`) and `hotel_ids` the `hotel_id` values of up to four cards in the printed order, then send one follow-up message: the list first, then a sentence per card in your own words from `lines`, saying what each adds and that it books on the seller named on the card. Where the tool answers that cards aren't available, the same `lines` make the comparison table. When `cards` is empty, the first lists stand: say nothing more about Google Hotels unless the user asked for it. Mention a lead only when it fits the request clearly better than what was shown, as a hotel to read next.

- A hotel with a card is shown by its card, not by a link: create the card list first, and keep the message's words to what each card adds. Link a hotel in a message only when it has no card (a lead, or a client without cards), with its `google_hotels_url` from the comparison (`cards`, `leads` and `not_better` each carry one): the hotel's Google Hotels page for the stay, without the reader's mark.

- A Google Hotels card is one seller's total as Google listed it, and the seller confirms the room and the price at its checkout. Say so when a card's total decides the choice.

- A read reports within a few minutes, and its assignment tells the browser to stop at 10. When the browser status shows the read still running 10 minutes after it started, close its window (`browser.windows` with `action` `close` and its `task_id`) and treat it as a read that ended without hotels. When a read ends without hotels, blocked or failed, tell the user once that the Google Hotels check didn't finish and that the lists shown stand.

- When the user changes the request, close the old search's window (`browser.windows` with `action` `close` and its `task_id`) before starting the new read.

## Book a stay from a Google Hotels card

- When the user picks a Google Hotels card, with Book on the card or in chat, the booking review names the hotel, its address and the hotel's Google Hotels page (`booking_url`); the seller is the card's room line. `hotels route --file CARD_FILE --hotel-id ID`, with the comparison's `--out` file, prints the same seller, whether it is the hotel's own site, and that page, and marks the booking's start. Book it on that seller's site in a browser task that starts from that page, as [Google Hotels in a hotel search](google-hotels-search.md) describes.

- The seller's own checkout total is the price. When it differs from the card's total, or the seller lists no room for the stay, review the change with the user before any approval, as [checkout](/opt/muse/assets/booking/references/checkout.md) describes, and offer the connectors' stay for the same hotel when one was shown.

- When the seller's site won't load, stop retrying it: tell the user in a sentence, and offer the next seller on the hotel's Google Hotels page with a total for the stay, the hotel's own site when it is listed there, or the connectors' stay for the same hotel. Go on with the one they pick.
<!-- non-cvm-only:end -->

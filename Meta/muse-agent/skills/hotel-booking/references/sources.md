# Search every hotel source

<!-- non-cvm-only:start -->
- Use this guide for a stay request once the destination, dates, rooms and guests are settled, as [hotel comparison](hotels.md) describes. It covers choosing the sources, the step that runs them, the connectors' cards and the Google Hotels follow-up.

## Plan the sources

- Choose the sources for this stay:
  - every lodging connector this session has, which `hotels search` runs.
<!-- google-hotels-beside-connectors-only:start -->
  - the Google Hotels read beside them, whatever they are, as [Google Hotels read](google-hotels-read.md) describes. It lists hotels and sellers no connector has, the property's own site among them, and the connectors' cards show as soon as they return, so it delays nothing. Leave it out only when the user named the seller to search (**A named seller** below), when the stay has more than one room, or when no browser is available.
<!-- google-hotels-beside-connectors-only:end -->
<!-- google-hotels-beside-connectors-off-only:start -->
  - the Google Hotels read, as [Google Hotels read](google-hotels-read.md) describes, only where no connector covers the stay: none of this session's lodging connectors searches the destination, or every one that ran returned nothing or failed. Where a connector covers the stay, its cards are the search, and Google Hotels stays out of it unless the user asks for it. Leave the read out as well when the stay has more than one room or when no browser is available.
<!-- google-hotels-beside-connectors-off-only:end -->


## A named seller

- When the user names the seller to search, such as a stay "on Booking.com" or on a connector's own site, that seller is the search plan: its lodging connector when this session has one, else, for a booking site, a browser read of that site. The other connectors and the Google Hotels read stay out. The reply says the results are that seller's and offers the wider search in one sentence; when the user takes it, or when the seller returned nothing, run the sources that have not run yet. A booking site's stays stay in the reply as text with their links.

- A named connector whose doc gives its hotels as cards makes the cards from its file alone, so each stay books through it. A named connector that returns text runs from its own doc, and its deals are the reply, with their links. A booking site with no connector is read in a browser task, as **Websites** in the skill describes: report its stays in text with their links, and a pick books there in a browser task.
<!-- hotel-booking-flow-only:start -->
- For a one-room stay on a named booking site, `hotels seller-read --site SITE` is that read, and its report alone goes through `hotels compare --report`, so each card's Book opens that seller. When the search widens, the same report joins the comparison beside the other sources' files.
<!-- hotel-booking-flow-only:end -->

- A hotel the user names is a property rather than a seller, so it keeps the named-hotel search below. A brand, "a Marriott in Paris" or "Hilton hotels near the airport", is a filter on the full plan, its hotels chosen from every source; a brand with a connector of its own is searched alone when the user asks for that brand's hotels. When they name a property and a seller, that seller's search prices it.

## Run the sources at once

- Run `/opt/hatch/bin/hotels search` once for the stay, with the user's preferences and the lead guest's loyalty programmes as the flags its `--help` lists.
<!-- trip-plan-flow-only:start -->
- With the trip table posted ([trip plan](/opt/muse/assets/booking/references/trip-plan.md)), run it as an `exec` with `background: true`; its result arrives as a handoff.
<!-- trip-plan-flow-only:end -->

<!-- google-hotels-beside-connectors-only:start -->
- Start the Google Hotels browser task in that same step, so nothing waits for it.
<!-- google-hotels-beside-connectors-only:end -->
<!-- google-hotels-beside-connectors-off-only:start -->
- Where no connector covers the stay, the Google Hotels browser task is the search: start it in this step. Where one does, the step runs the connectors alone.
<!-- google-hotels-beside-connectors-off-only:end -->


- A destination's `candidates` are a question for the user. A hotel the lists lack is a `--hotel` search while the lists found go to the user.


## Show the connectors' cards

- Cards come from each list's `entries` rather than the saved files, up to four per list with `travel.create_hotel_results_widget`; `hotels offer` reads any of those hotels' rates in full, their other rates included.
- A connector searched on its own, outside `hotels search`, shows its hotels as cards from its own results file with `travel.create_hotel_results_widget`, as its doc describes.


<!-- hotel-booking-flow-only:start -->
- A hotel the user names is searched with `--hotel` beside its area. It stays the recommendation, with the area's cheaper or closer alternatives of a similar class beside it, unless the user asks to compare.
<!-- hotel-booking-flow-only:end -->



- When no hotel meets a limit the user set, such as a nightly budget, still show the closest few as cards from the connector that came nearest, and say in the paragraph that none met the limit and by how much the closest misses it. The user asked to see what the search found, and the cards are where they compare and book. A text list of links is for a client without cards.

<!-- trip-plan-flow-only:start -->

- With the trip flow in play, the trip table opens that message, its stay row at Options with your suggestion, then the hotel cards, then the paragraph last. When the user picks, the table is posted again first, its row Picked with the hotel, its dates and price, your acknowledgement under it, and the same message asks whether to go on to the flights or book the hotel now, or, when both are picked, to book both now before the rates move. A tap on a hotel card's Book row is a booking request, not a pick: start the booking and leave that question out. A booking the user chooses runs in the background behind its approval card, and the next question with chips waits for the approval's decision, because the standalone web and Mac clients send no chat text while the card waits. The order is the one the user set: when the flight was asked for before the stay and is not yet picked or skipped, hold the cards, keep the stay row Searching with a next step that says it waits for the flight, and show them when that flight is settled; when the stay was asked for first, show the cards first and the flights take their turn after ([the trip plan](/opt/muse/assets/booking/references/trip-plan.md)). A stay the user asked for on its own waits for nothing. A stay asked for on its own has no table until its booking completes: then the confirmation reply opens with the trip's first table, the stay Booked with the reference, and asks once whether to find the flights ([the trip plan](/opt/muse/assets/booking/references/trip-plan.md), "After a direct booking").
<!-- trip-plan-flow-only:end -->
<!-- google-hotels-beside-connectors-only:start -->

- Let the user know, in whatever words fit, that Google Hotels is still being checked and that a message follows only when it finds a lower total for a shown hotel or a hotel worth adding.
<!-- google-hotels-beside-connectors-only:end -->
<!-- google-hotels-beside-connectors-off-only:start -->

- Where the Google Hotels read was the search, its cards are the list. Google Hotels stays out of the reply otherwise, unless the user asks for it.
<!-- google-hotels-beside-connectors-off-only:end -->

- Text before the lists splits the answer into separate messages. Before a slow search, follow the chat's acknowledgment guidance. When no reaction is available, a short note before the search starts does the same job.

## When Google Hotels reports

- Save the report, run `hotels compare` with every connector file behind a card list (the connectors' own files, not the merged file), and show its cards as one more list, as [Google Hotels read](google-hotels-read.md) describes. When the user chooses a stay before the read reports, go ahead with their choice. When the read then reports a lower total for that same hotel before they approve, bring it up in a sentence so they can choose.

<!-- hotel-booking-flow-only:start -->
- A seller read's report (`hotels seller-read`, a browser read of one seller's site) joins the same comparison through `--report`, beside or instead of the Google Hotels report, and its cards name that seller.
<!-- hotel-booking-flow-only:end -->
<!-- non-cvm-only:end -->

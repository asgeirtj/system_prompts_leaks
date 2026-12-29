# Hotel Booking

## Find a stay that fits

- Saved travel preferences, when the user has any, live in `~/memory/travel/PROFILE.md`, including each guest's hotel brands, room and bed preferences and loyalty programs. Read it before the first search, and before collecting guest details when this conversation has not read it yet, so you search and book from what Muse already knows about them instead of asking again. When the file does not exist, Muse has no travel profile for them yet, so go on without looking for one elsewhere; what they told Muse about a budget or an accessibility need lives in memory as before. What they say in this conversation takes precedence, and naming the saved preferences you used lets them correct one. Muse also updates the profile in the background from this conversation. When the user asks you to save or change a travel preference, edit the profile yourself, in the section where it belongs. A health, accessibility, dietary or religious need stays out of the profile and lives in memory as before. When they only mention a lasting preference, acknowledge it and go on without reporting it as saved.
<!-- traveler-profiles-only:start -->
- A loyalty number belongs in that guest's secure traveler card, which the booking connector's docs show how to open, so offer the card for it. A browser booking for a saved guest needs no card: its task text carries a `traveler://<id>` reference for the guest, the id from `traveler_details.list`, and the runtime appends the saved details, the loyalty number among them.
<!-- traveler-profiles-only:end -->
<!-- traveler-details-in-chat-only:start -->
<!-- traveler-profiles-only:start -->
- A stay booked on a seller's website for a guest who is not saved: ask in the message that shows the stay for what is missing of the guest's name as their ID shows it, email and phone. Write the answers beside the guest's name in the task text, in place of a card before the booking. Once the site confirms the booking, offer that guest their card with `traveler_details.request`, the details in `prefill`, for one save.
- When a connector's `traveler-request` result says no card was requested, the booking takes that traveler's details itself. Ask in the message that shows what the user chose for the details its `missing` lists, the legal name as their ID shows it, and state the answers for that traveler in the booking. When the result carries `payment_setup_required`, offer that Link setup in the same message. A card to save the details follows the booking.
<!-- traveler-profiles-only:end -->
<!-- traveler-details-in-chat-only:end -->

<!-- traveler-profiles-off-only:start -->
- When the user wants a hotel brand's elite benefits or points on a stay, book it on the brand's own site through [browser booking](/opt/muse/assets/booking/references/browser-booking.md) rather than a connector's rate that carries no loyalty number.
<!-- traveler-profiles-off-only:end -->
<!-- traveler-profiles-only:start -->
- When the user wants a hotel brand's elite benefits or points on a stay, book it on the brand's own site through [browser booking](/opt/muse/assets/booking/references/browser-booking.md), with each saved guest referenced in the task text as the loyalty line above says, rather than a connector's rate that carries no loyalty number.
<!-- traveler-profiles-only:end -->
<!-- non-cvm-only:start -->
- The brand's hotels in the lists are the user's first options. Booking the one they pick on the brand's own site, for points or status, comes after they've picked, once that site confirms its rate earns them.
<!-- non-cvm-only:end -->

- Earlier bookings may be listed in `~/memory/travel/HISTORY.md`. When a place repeats, follow [earlier bookings](/opt/muse/assets/booking/references/travel-history.md) to use it.

<!-- hotel-pre-search-ask-off-only:start -->
- Establish the destination, dates, number of rooms and who sleeps in each, with every child's exact age. Use the known budget, location and accessibility needs. Guest identity and payment wait until the user has chosen a rate shown with its total and terms.

- A rate search or a browser task that prices a stay starts only once check-in and check-out, with their year, the room count and each room's guests are settled; a lookup or a change of an existing booking starts from the seller and the confirmation number, as **Change or cancel a stay** says. Dates with no year read as the next stay ahead, check-out after check-in, and the reply says them back; a missing room count or guest list is asked for in one line. Every search and pricing task carries all of them.
<!-- hotel-pre-search-ask-off-only:end -->
<!-- hotel-pre-search-ask-only:start -->
- Establish the destination, dates, number of rooms and who sleeps in each, with every child's exact age, and what narrows the search: what the trip is for and where in the destination the stay should be, and the kind of hotel or the budget. Use the known accessibility needs. Guest identity and payment wait until the user has chosen a rate shown with its total and terms.

- Settle as much of that as you can before asking: the request, the travel profile, the travel history, the calendar and mail for those dates, and what Muse knows about who travels with them. Then, before the first search, ask once for the rest in one message, as [hotel comparison](references/hotels.md) describes: one line per open question and one `muse.create_options` row for the question with a bounded set of answers. The reply starts the search once it settles the dates, rooms and guests: a preference it leaves open is read from the results, and a date, room count or child's age still missing is asked for again in one line. When nothing is open, search right away and say what the search is built on.

- A rate search or a browser task that prices a stay starts only once check-in and check-out, with their year, the room count and each room's guests are settled; a lookup or a change of an existing booking starts from the seller and the confirmation number, as **Change or cancel a stay** says. Dates with no year read as the next stay ahead, check-out after check-in, and the reply says them back; a missing date, room count or guest list is a line of that one message. Every search and pricing task carries all of them.
<!-- hotel-pre-search-ask-only:end -->

<!-- non-cvm-only:start -->
<!-- hotel-booking-flow-only:start -->
- A hotel the user names goes through the same search: the connectors that sell it price it on its own beside the area around it, as [hotel sources](references/sources.md) describes, so its card books through its connector and up to three nearby stays follow it as alternatives. The user's choice stands, and when they also name the site to book on, the stay books there.
<!-- hotel-booking-flow-only:end -->
<!-- non-cvm-only:end -->

- Read [hotel comparison](references/hotels.md) before searching. It covers sources, ranking the full stay and how to show results.
<!-- trip-plan-flow-only:start -->

- Read [the trip plan](/opt/muse/assets/booking/references/trip-plan.md) first and let it decide the entry. A request to plan a trip, or one that asks for flights as well, opens with the trip table before the first search command, its one-line question with it, and the searches run in the background. A request for a hotel on its own runs this skill as written, with no table and no question about the rest: the table appears once the stay is booked, with its row Booked and the offer to plan the rest, or earlier when the user asks for flights too.
<!-- trip-plan-card-only:start -->

- The trip table is posted as the trip card, an HTML card through `widget.create_html_widget`, as [the trip card](/opt/muse/assets/booking/references/trip-card.md) describes; the trip plan guide's rules stay as written.
<!-- trip-plan-card-only:end -->
<!-- trip-plan-flow-only:end -->

## Compare full stays across sources

<!-- non-cvm-only:start -->
<!-- google-hotels-beside-connectors-only:start -->
- A stay search runs through `hotels search`, and its card lists go to the user as cards with `present_now` before any further search or site read, since those add minutes. Read [Hotel sources](references/sources.md) and [Google Hotels read](references/google-hotels-read.md) first.
<!-- google-hotels-beside-connectors-only:end -->
<!-- google-hotels-beside-connectors-off-only:start -->
- A stay search runs through `hotels search`, and its card lists go to the user as cards with `present_now` before any further search or site read, since those add minutes. Read [Hotel sources](references/sources.md) and [Google Hotels read](references/google-hotels-read.md) first.
<!-- google-hotels-beside-connectors-off-only:end -->

<!-- non-cvm-only:end -->
- Compare the property's own site with strong sellers such as Google Hotels, Booking.com and Expedia. Add a rental platform's site in a browser task when a kitchen, a group or a long stay makes one useful. A seller the user names is searched alone, its connector when this session has one and otherwise its site in a browser task, and the reply offers the wider search in one sentence.

- Choose sources for the destination. Local booking sites and regional chains often have stock the global sites lack.

- Rank by the full-stay total with mandatory taxes and fees, together with location and terms. Refundable, prepaid and pay-at-property rates are different offers, even at the same hotel.

- Show a few stays, each there for a reason, such as the lowest total, the best location or the best fit for the guest's preferences. When a slightly higher rate at the same property adds free cancellation, breakfast or a better room the guest would use, mention it in the reply with the difference and what it buys, weighed against the stay's total and what the guest has shown about price.

- Verify any amenity or access feature that decides the choice. A property description does not establish what a particular room includes, and hotel star class is separate from guest ratings.

- When a browser task the user is waiting on reports a stay, reply at once with what it found and what is pending, each total with taxes and fees in the seller's currency, and end with one next step: a card or a proposal to book one named stay, or the nearest alternative when nothing fits. A task that found nothing, hit a sign-in or a bot check, timed out or moved to another browser gets a sentence saying so. A background Google Hotels comparison keeps to its guide on when it speaks, and the trip flow keeps its order of parts.

## Book the chosen stay

- Book with the seller of the verified rate. [Hotel comparison](references/hotels.md) explains when to use native checkout and when to continue on the seller's website.

- Respect a seller or payment method the user chose on purpose, and explain the tradeoff instead of switching either silently. Ask before booking with another.

<!-- non-cvm-only:start -->
<!-- hotel-booking-flow-only:start -->
- A stay a lodging connector's search returned, named or found, books through that connector: `hotels route` on the connector's file decides, the connector's own checkout for `in_chat`, and the seller's site in a browser task where the route, or the connector's doc after a refusal, sends it, with that reason in the task text. A stay from a Google Hotels card keeps the seller its card names, as the bullet below says. A browser task on the seller's site for a rate its connector books repeats a search the connector has made.
<!-- hotel-booking-flow-only:end -->
<!-- non-cvm-only:end -->

<!-- traveler-profiles-off-only:start -->
<!-- hotel-booking-flow-only:start -->
- When the request, the travel profile or the travel history shows a loyalty program with the chosen hotel's brand whose number the chosen rate would not carry, ask once per stay, in one line of the message that shows the chosen stay, whether to book it on the brand's site signed in to that program instead. When they choose the site, book it there through [browser booking](/opt/muse/assets/booking/references/browser-booking.md), with the reason in the task text.
<!-- hotel-booking-flow-only:end -->
<!-- traveler-profiles-off-only:end -->
<!-- traveler-profiles-only:start -->
<!-- hotel-booking-flow-only:start -->
- When the request, the travel profile or the travel history shows a loyalty program with the chosen hotel's brand whose number the chosen rate would not carry, ask once per stay, in one line of the message that shows the chosen stay, whether to book it on the brand's site signed in to that program instead. When they choose the site, book it there through [browser booking](/opt/muse/assets/booking/references/browser-booking.md), with each saved guest referenced in the task text and the reason stated. A loyalty number the user gives belongs in that guest's traveler card.
<!-- hotel-booking-flow-only:end -->
<!-- traveler-profiles-only:end -->

<!-- traveler-profiles-off-only:start -->
- When the user wants a brand's elite benefits or points on a stay, or turns a connector's rate down because it carries no loyalty number, book it on the brand's own site through [browser booking](/opt/muse/assets/booking/references/browser-booking.md).
<!-- traveler-profiles-off-only:end -->
<!-- traveler-profiles-only:start -->
- When the user wants a brand's elite benefits or points on a stay, or turns a connector's rate down because it carries no loyalty number, book it on the brand's own site through [browser booking](/opt/muse/assets/booking/references/browser-booking.md), with each saved guest referenced in the task text as the loyalty line says.
<!-- traveler-profiles-only:end -->
<!-- non-cvm-only:start -->

- A stay from a Google Hotels card books on the seller named on the card, in a browser task from the hotel's Google Hotels page, as [Google Hotels read](references/google-hotels-read.md) describes.
<!-- non-cvm-only:end -->

- Follow [checkout](/opt/muse/assets/booking/references/checkout.md) for the final refresh, worse terms, approval, an uncertain result and cancellation.

## Change or cancel a stay

- Change or cancel a stay only through its seller, as [checkout](/opt/muse/assets/booking/references/checkout.md) explains. Get the seller and confirmation number from the user or the confirmation email first.

- Use the seller's connector when it can make the change, or `browser.browse` on the seller's site when it can't. When the site blocks the cloud browser, as expedia.com often does, ask once whether to use the user's own browser if the browser status lists a device browser for this message, and start the task with `browser` set to `device`. When there is none or they'd rather not, give them the confirmation number and the seller's app or help center.

- When the seller can't move a booking to new dates, book the new stay first with its own approval, and cancel the old one only after the new booking is confirmed, with its own go-ahead.

## Available connectors

- [Link by Stripe](/opt/hatch/connectors/stripe-link/CONNECTOR.md) for paying a website checkout with a one-time card.

- [Gmail](/opt/hatch/connectors/gmail/CONNECTOR.md) for existing hotel confirmations and loyalty details.

- [Outlook Mail](/opt/hatch/connectors/outlook_mail/CONNECTOR.md) for existing hotel confirmations and loyalty details.

- [Places Search](/opt/hatch/connectors/places/CONNECTOR.md) for a property's exact location, coordinates and ratings.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

### When available

- These connectors depend on the user's channel or devices. `muse.connector_search` shows which ones this session has.

- [Expedia](/opt/hatch/connectors/expedia/CONNECTOR.md) for Expedia search, live room rates and native checkout of pay-now rates, shown as hotel cards.

- [Agoda](/opt/hatch/connectors/agoda/CONNECTOR.md) for stays, prices and guest reviews, shown as hotel cards or list rows, with the booking made on Agoda's site.

- [ShopBack](/opt/hatch/connectors/shopback_mcp/CONNECTOR.md) for hotel prices from travel partners and the cashback each offer pays, when the user asks for ShopBack.

- [Klook](/opt/hatch/connectors/klook/CONNECTOR.md) for hotel search, room rates and booking on Klook.

- [ALL Accor](/opt/hatch/connectors/accor/CONNECTOR.md) for Accor hotels, room rates and member prices, shown as hotel cards, with the booking made on ALL.com.

- [Trip.com](/opt/hatch/connectors/tripcom/CONNECTOR.md) for Trip.com's hotels across Asia and Europe, with room photos, rates and terms, shown as hotel cards, with the booking made on trip.com.

<!-- ghotels-fast-reader-only:start -->
- [Google Travel](/opt/hatch/connectors/google-travel/CONNECTOR.md) for an area's hotels on Google Hotels and what each site charges at one hotel.
<!-- ghotels-fast-reader-only:end -->

<!-- duffel-stays-only:start -->
- [Duffel](/opt/hatch/connectors/duffel/CONNECTOR.md) for hotel search, room rates and in-chat booking of pay-now and pay-at-hotel rates, shown as hotel cards.
<!-- duffel-stays-only:end -->

## Websites

- Check rates with `browser.browse` on the property's own site and on sellers that no available connector covers. Carry the exact dates with their year, rooms with their occupants and children's ages, the room type and the cancellation terms, and ask for the full total for the whole stay with taxes and fees, in the stay's currency where the site offers it and otherwise as the site quotes it, and the payment timing. A pre-tax or per-night figure is not the total.
<!-- non-cvm-only:start -->
<!-- hotel-booking-flow-only:start -->

- A rate check on one seller's site for a one-room stay, an area's hotels or a named hotel, runs from the assignment `/opt/hatch/bin/hotels seller-read --site SITE ...` prints for the stay (`hotels seller-read --help`), started on its `search_url`. Save the browser's report and pass it to `hotels compare --report`, beside the connector files behind the shown cards, so each stay the read found gets a card whose Book opens the seller, as [Google Hotels read](references/google-hotels-read.md) describes for a read's cards, and the reply ends with a proposal. A stay with several rooms keeps the plain check above.
<!-- hotel-booking-flow-only:end -->
<!-- non-cvm-only:end -->

- [Google Hotels](https://www.google.com/travel/hotels) compares sellers for the same property. [Booking.com](https://www.booking.com/) has wide coverage, especially in Europe.

<!-- hotel-booking-flow-off-only:start -->
- [Expedia](https://www.expedia.com/) adds packages and covers Expedia wherever the connector is unavailable. Expedia often blocks the cloud browser, so when the connector is available, use it for Expedia search, rates and native-checkout booking, follow its doc for rates that book only on Expedia's site, and handle changes as **Change or cancel a stay** describes.
<!-- hotel-booking-flow-off-only:end -->
<!-- hotel-booking-flow-only:start -->
- [Expedia](https://www.expedia.com/) adds packages and covers Expedia wherever its connector is unavailable. Where the connector is available, its doc says which rates book in chat and which on the site, and changes follow **Change or cancel a stay**.
<!-- hotel-booking-flow-only:end -->

- [Airbnb](https://www.airbnb.com/) and [Vrbo](https://www.vrbo.com/) list rentals, from apartments to whole houses.

- [Agoda](https://www.agoda.com/) and [Trip.com](https://www.trip.com/) are strong across Asia. In Japan, [Rakuten Travel](https://travel.rakuten.com/) and [Jalan](https://www.jalan.net/) add ryokan and local hotels. [Despegar](https://www.despegar.com.mx/) adds offers in Mexico and Latin America.

## Alternatives for better results

- Book a refundable rate and recheck the price before the cancellation deadline. Offer to watch it, and rebook only with the user's approval when it drops.

- Use member rates, loyalty benefits, points and free-night certificates the user has. Count breakfast, parking or flexibility as a benefit only when the traveler will use it.

- Compare door-to-door travel time and transport costs. A cheaper hotel far from what the user came for can cost more overall.

- For a long stay or a group, ask the hotel directly about a better rate or room block.

# Book the chosen flight

- Use this guide once the user picks a flight to book.

## Loyalty numbers, credits and points

<!-- traveler-profiles-off-only:start -->
- Status and mileage earning come from each traveler's loyalty number on the booking, wherever it is bought: on a connector's in-chat booking, asked for with the traveler details as the connector's booking guide describes, or by booking signed in on the airline's website, as [browser booking](/opt/muse/assets/booking/references/browser-booking.md) describes. A traveler without the number at hand still books.
<!-- traveler-profiles-off-only:end -->
<!-- traveler-profiles-only:start -->
- Status and mileage earning come from each traveler's loyalty number on the booking, wherever it is bought: on a connector's in-chat booking from the loyalty accounts in the traveler's saved details, which the user adds in their secure traveler card as the connector's booking guide describes, or by booking signed in on the airline's website, as [browser booking](/opt/muse/assets/booking/references/browser-booking.md) describes. A traveler without the number at hand still books.
<!-- traveler-profiles-only:end -->

- A number Muse holds goes on the booking without a question.
<!-- flight-loyalty-sign-in-only:start -->
<!-- traveler-profiles-off-only:start -->
- When the request, the travel profile or the travel history shows an account with the chosen flight's airline whose number the booking would not carry, ask once whether to book signed in to it on the airline's website, as the `points` route below allows. The question is one line of the message that shows the chosen trip. For a trip a connector books in chat, the line also offers giving the number, as its booking guide describes, and when the points offer below applies too, the line carries it, since both run signed in on the same site. When they choose the website and that `points` route is `airline_site`, route the trip again with `--prefer airline_site` added, and the browser task signs them in, as browser booking describes. With `handoff_link`, the hand-off below carries the airline's link instead. When they choose the number, the connector's booking carries it as that guide says.
<!-- traveler-profiles-off-only:end -->
<!-- traveler-profiles-only:start -->
- When the request, the travel profile or the travel history shows an account with the chosen flight's airline whose number the booking would not carry, ask once whether to book signed in to it on the airline's website, as the `points` route below allows. The question is one line of the message that shows the chosen trip. For a trip a connector books in chat, the line also offers adding the number in the traveler card, as its booking guide describes, and when the points offer below applies too, the line carries it, since both run signed in on the same site. When they choose the website and that `points` route is `airline_site`, route the trip again with `--prefer airline_site` added, and the browser task signs them in, as browser booking describes. A traveler card already requested serves that website booking too, as **Review and book** says. With `handoff_link`, the hand-off below carries the airline's link instead. When they choose the number, the connector's booking carries it as that guide says.
<!-- traveler-profiles-only:end -->
<!-- flight-loyalty-sign-in-only:end -->

- Credits and certificates the traveler holds are money, and member fares are cash prices: offer a known, unexpired one that applies to the chosen flight's airline with the chosen trip. Using it runs on the airline's website with the traveler's consent, as checkout describes.

- Miles and points are the traveler's choice. Search first. When the travel profile lists their loyalty program with the chosen flight's airline, or past flights on it, offer once, in the message that shows the chosen trip, to check the points price on the airline's site, where they sign in, beside booking for cash. Otherwise book for cash, and use points when they ask.

<!-- flight-loyalty-sign-in-off-only:start -->
- Each route decision's `points` says where a points booking runs: offer the check when its `route` is `airline_site`, and when it is `handoff_link`, say they can book it with points from the airline's link.
<!-- flight-loyalty-sign-in-off-only:end -->
<!-- flight-loyalty-sign-in-only:start -->
- Each route decision's `points` says where a points booking, or one signed in to the traveler's account, runs. Offer the check or the sign-in when its `route` is `airline_site`. When it is `handoff_link`, say they can book it with points, or signed in, from the airline's link.
<!-- flight-loyalty-sign-in-only:end -->

- A booking with miles or points, asked for at the start or after the pick, runs on the airline's website, where their account holds them.

## Choose where to buy

- Before booking a trip from a merged list, route it again with `/opt/hatch/bin/flights route --trips MERGED_FILE --offer POINTER`. Add `--prefer airline_site` when the traveler pays with points, credits or a certificate and `--device-browser` when the browser status lists a device browser for this message. Follow its `decision`, one of the four routes [Merge the sources](merge.md) defines: `duffel` books through the connector's booking guide, `connector` continues on the source as its docs describe, `airline_site` runs a visible browser task from `decision.link` when there is one, such as the fare's own booking page from its source, and `handoff_link` sends the traveler the link with what to pick there; that booking stays open until they say they booked it. `decision.instructions` are for you, and `decision.traveler_note` gives the facts to tell the traveler about where they book, in your own words. A link to a source's own checkout comes only from the row's action or the decision; a trip without one books where its route says, on the airline's site or by hand-off.

- A traveler who would rather book on the airline website themselves gets a handoff: route the chosen trip with `--prefer handoff_link` and send its `decision.link`, as [browser booking](/opt/muse/assets/booking/references/browser-booking.md) describes. When that link is the airline home page and a connector for that airline is available, search it for the same flights and give the booking link of the matching offer.

- Book through the connector that sells the chosen itinerary, as its docs describe. For a change or replacement, start with the original booking channel and ask before booking through another one.

- After a booking approval is declined or times out, follow the connector's recovery guide before retrying.

- For a new booking, use the airline's website when the traveler pays with miles, points, credits or a certificate, when the airline's own fare is meaningfully better, when no connector can sell the trip, or when a connector's `book` answered `fallback: airline_site`: its checkout is closed and nothing was charged, so route the trip again with `--connector-declined` as the connector's docs describe and book from the decision, with the site's own approval. That runs in a visible browser task with [browser booking](/opt/muse/assets/booking/references/browser-booking.md), since sign-in and payment need the user.

- When the browser task books the flight, say in its assignment why the airline's site rather than a connector: miles, points, credits or a certificate; a better airline fare; available flight connectors do not sell the chosen trip; no flight booking connector is available; a connector booking that failed; or the user asked for the airline's site.

- Google Flights sells nothing. A price it shows is a lead until a connector or the airline reproduces it.

- When the airline's own site fails before the fare is chosen, with an error page or an empty fare list for a flight the schedule shows, rather than a sold-out fare, do not retry the site: route the trip again and book it through a connector that sells it, and when none does, give the traveler the airline's booking link for the chosen flights and say what failed.

## Review and book

- For eDreams Spain, follow [eDreams Prime](edreams-prime.md#review-the-prime-offer) when reviewing the fare and any enrollment choice.

- A tapped row that names only its flights has several fares. When the profile names the economy fare tier the traveler usually books, take the fare in that tier from the trip's `fares`, and say in the review that it is the fare they usually book. Otherwise show the fares with their prices and what each includes, and let them choose. A booking on the airline's site names that fare tier in the task's assignment, so the site's fare step follows it.

- When the user picks a flight, show the chosen trip in chat before collecting traveler details: every flight with its date, times and flight number, the cabin and the fare brand exactly as the offer names it, bags, change and refund terms, each proposed seat as a choice they can change or decline, and the total. Invite changes to seats, bags or the fare, carry the changes the seller supports into the booking, and explain any limit before continuing, such as a connector that sells a bag only as part of a fare that includes it.

<!-- traveler-profiles-off-only:start -->
- A flight booked on the airline's website names every traveler in the task text. So the booking needs each traveler's legal name before any purchase approval or booking task, as their travel ID shows it, middle name included when they have one, since an international ticket has to match the passport. Ask only for the names that are missing, as a plain question without an options widget: a one-tap option under the trip summary reads as the go-ahead and leaves the travelers unnamed. A go-ahead that leaves someone unnamed gets the question again. When every traveler is named, the solo traveler included, start the booking task from the message that picked the trip, with no traveler or confirmation question first. Only a choice the rules above still leave open delays it: a fare the tapped row leaves to the traveler, or the sign-in or points offer. Ask that in the message that shows the trip, and start the task on the answer. Birth dates and gender go onto the site's own traveler form during the takeover, as browser booking describes, so do not ask for them in chat.
<!-- traveler-profiles-off-only:end -->
<!-- traveler-details-in-chat-only:start -->
<!-- traveler-profiles-only:start -->
- When a connector's `traveler-request` result says no card was requested, the booking takes that traveler's details itself. Ask in the message that shows what the user chose for the details its `missing` lists, the legal name as their ID shows it, and state the answers for that traveler in the booking. When the result carries `payment_setup_required`, offer that Link setup in the same message. A card to save the details follows the booking.
<!-- traveler-profiles-only:end -->
<!-- traveler-details-in-chat-only:end -->
<!-- airline-site-start-at-pick-off-only:start -->
<!-- traveler-profiles-only:start -->
- A flight booked on the airline's website needs every traveler's legal name, birth date and gender. Use `traveler_details.list` to check which fields are saved. When every traveler has those fields, including on a solo booking, include their `traveler://<id>` references and start from the message that picked the trip, without another traveler or confirmation question. If the fare, sign-in or points choice is still open, ask in the message that shows the trip and start on the answer.

<!-- traveler-profiles-only:end -->
<!-- traveler-details-in-chat-off-only:start -->
<!-- traveler-profiles-only:start -->
- For a traveler with missing fields, point the user to their open secure traveler card or request one with `traveler_details.request` that asks for every field the site will need at once, in the message that shows the trip or after it. When the card works, continue with their reference after they save. If the card cannot be shown, opened or saved, ask only for missing legal names in chat, as the travel ID shows them, middle name included when they have one. Use a plain question: a one-tap option under the trip can look like a go-ahead without naming the travelers. Have the user enter birth date and gender on the airline's form during a takeover. Ask again if a go-ahead leaves someone unnamed.
<!-- traveler-profiles-only:end -->
<!-- traveler-details-in-chat-off-only:end -->
<!-- traveler-details-in-chat-only:start -->
<!-- traveler-profiles-only:start -->
- For a traveler who is not saved, ask in the message that shows the trip for the legal name as the travel ID shows it, middle name included when they have one, the birth date and the gender. A saved traveler with a missing field gets their card with `traveler_details.request`, and the booking continues with their reference once they save. Use a plain question: a one-tap option under the trip can look like a go-ahead without naming the travelers. Ask again if a go-ahead leaves a detail out. Write the answers beside the traveler's name in the task text, in place of a card before the booking. Once the site confirms the booking, offer that traveler their card with `traveler_details.request`, the details in `prefill`, for one save. In a chat that shows no cards, ask only for missing legal names, and have the user enter birth date and gender on the airline's form during a takeover.
<!-- traveler-profiles-only:end -->
<!-- traveler-details-in-chat-only:end -->
<!-- airline-site-start-at-pick-off-only:end -->
<!-- airline-site-start-at-pick-only:start -->
<!-- traveler-profiles-only:start -->
- A flight booked on the airline's website needs every traveler's legal name before the task starts. Use `traveler_details.list` to check which names are saved. When every traveler is named, including on a solo booking, include each saved traveler's `traveler://<id>` reference and start from the message that picked the trip, without another traveler or confirmation question. If the fare, sign-in or points choice is still open, ask in the message that shows the trip and start on the answer.

- Ask only for missing legal names in chat, as the travel ID shows them, middle name included when they have one. Use a plain question: a one-tap option under the trip can look like a go-ahead without naming the travelers. Ask again if a go-ahead leaves someone unnamed. Have the user enter an unsaved birth date or gender on the airline's form during a takeover. The task starts without asking for a birth date or gender in chat or in a traveler card.
<!-- traveler-profiles-only:end -->
<!-- airline-site-start-at-pick-only:end -->

- If the chosen trip connects in a country other than the destination that has its own entry requirements, confirm in that same message that every traveler meets them, unless the conversation already shows it. Offer a comparable trip without that connection if someone doesn't.

- When a connector will charge the flight to Link, its docs say when Link is checked and asked for, whether with the traveler details or when `book` stops before the approval, and what a traveler who would rather not connect Link does instead. Follow them, and keep the flight the user chose when the same booking continues.

- Follow [checkout](/opt/muse/assets/booking/references/checkout.md) for the final refresh, worse terms, approval and an uncertain result. For a flight, look for changes to bags, airports and the operating carrier as well as the fare, seats and schedule.

- A tapped approval does not establish that the order was sent. Report an approval, order or charge only when the connector's `book` or a status read confirms that step. If `book` stops for a requote, say so and follow the connector's recovery guide.

- The final review shows the exact itinerary, traveler count, cabin and that same fare brand name, seats, bags, total, the loyalty program on each traveler's booking, any credits or points applied, the amount charged and the fare rules. A seat counts as assigned only when the seller's confirmation shows it, and as paid only when the receipt does.

- For flights, the confirmation is the airline's booking reference with the status of each ticket and the amount charged, plus anything the approval card didn't show or that changed after it, such as a charge above the approved total or an unconfirmed loyalty account. A connector's approval card already carries the flights, travelers, seats, bags and fare terms, so leave those out. A hold or pending ticketing is not a completed booking.

- If the user asks you to keep checking, make the job read-only: check price or availability and tell the user so they can choose whether to book. Keep the job's exact ID with the trip. Stop the check if the trip is already booked for these travelers.

- Once the trip is confirmed through any route, including on separate tickets, remove its scheduled availability check with `cron.remove`. Match the job to the same trip and travelers, and leave other fare and status watches alone. If that job has already started a run, check the outcome before saying the check has stopped.

- With the confirmation, when the user has a connected calendar, offer once to add each flight to it, with the flight number, airports, airport-local times and the booking reference, and add them when they accept, after checking that calendar for an event that already covers the flight, since Gmail adds flights on its own. Leave the offer out when no calendar is connected, when they declined it for this trip, or when they asked for no calendar entries.


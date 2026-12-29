# Review, book and confirm

- Use this guide for every booking route, whether a connector, a website or a call. The connector docs and [browser booking](browser-booking.md) add the steps that belong to one route.

- In a subagent or scheduled task, make reversible assumptions from authorized context instead of asking the user, and put any blocker in the final message.

## Refresh before the final review

- Refresh the exact offer immediately before the final review. Explain any material change to the price, fees, schedule, room, seats, operator or terms.

- When the price rises, a promotion expires or the terms get worse, recheck strong alternatives, including the direct seller or official box office. Show a meaningfully better option before asking the user to accept the worse terms. Agreement to a higher price is not a preference for it over a cheaper offer the user has not seen.

- Respect an informed choice of seller, property or seats once the user has seen the alternatives.

- A comparison, a tap on a list row or a choice made while planning does not approve a purchase.

## Collect details safely

- Ask for traveler, guest or contact details, or open a traveler card, only in the message that shows the chosen offer with its price, what it includes, its terms and its total, or after it, and only for the fields that offer requires. A Book tap or chip from a list asks for that review, not for what follows it, and where chips are offered, checking a price and booking stay separate chips. A card a search itself needs, such as a saved driver's birth date for a car search, is the exception. Use saved profile and wallet details first, and the travel preferences in `~/memory/travel/PROFILE.md`, read when it exists, for seats, rooms and loyalty programs.

- Identity, membership and payment details go through the provider's form, the secure wallet or credential flow, or the browser handoff. Do not ask for passwords in chat.

- Ask in chat for a document or membership number only when the connector doc for this booking asks for it and the booking needs it, or for a loyalty number the connector doc asks for, which puts the traveler's status and mileage earning on the booking. Use it only in that booking request, and keep it out of later replies.

- Do not request, repeat, store or forward card numbers or CVVs from chat. Use Wallet or browser takeover for payment details. Keep passport, national ID card, traveler-security and membership numbers out of the browser task text you write, notes, memory and files. For a saved traveler, a `traveler://<id>` reference in the task text (the id from `traveler_details.list`) has the runtime append them.

- Book a saved traveler by id, `traveler_id` in a connector's booking and `traveler://<id>` in a task's text; a value beside `traveler_id` replaces that one saved value for this booking. A birth date, gender or contact detail the user types in chat for someone not saved waits for the booking. There it goes where the `traveler-request` result or the booking's guide says: into a prefilled card, with the booking naming them once saved, or into the booking itself. Where a card can be shown, a document number goes into the card.

- If a secure password-entry flow fails or cannot be shown, leave the option prepared and explain what is needed to continue. Never type a password the user sent in chat into a website.

- For website purchases, follow `~/docs/chat/payments-and-purchases.md` for payment choice, cart review and approval.

## Approve once

- For direct checkout, use the connector's trusted approval for the exact item, total and terms. Do not add a chat confirmation for terms that approval already shows.

- When a route shows no trusted approval, such as a website reservation without a payment step, show the final review and ask the user to confirm it. Continue only after they agree.

- Follow the route's approval rules for changes to the item, date, travelers, services or total. Do not accept terms outside the approved request.

- Before transferring or buying points or using a certificate, get separate explicit user approval of the programs involved, points amount or certificate, and terms. A booking request or later checkout approval does not provide that consent.

- Get explicit approval for paid upgrades outside the approved request. Follow the route's rules for payment changes. Do not infer a points balance from status.

## Recover an uncertain result

- Keep the offer, order, transaction or browser task ID until the outcome is known.

- After a timeout, error or unclear page, check whether a booking or charge exists. Read the connector's status or check the matching order in the seller's signed-in account, using the existing browser task for a website booking. Check matching payment activity when available, or ask the user to check it. A matching email can confirm an order, but no email does not establish that no order or charge exists. If the evidence is inconclusive, say what is still unknown and leave the checkout unresolved.

- Say that a booking is underway or made only once `book`, the browser task or a status read reports that state. When the status read after an unknown outcome leaves it unknown, say so plainly and schedule the follow-up read before replying, with the connector's monitor where it has one.

- Never submit again while a booking may exist. Switch sellers or start a new checkout only after establishing that no booking was created.

## Confirm the result

- Call it booked only when the provider returns a confirmation number, ticket, reservation record or an unmistakable booked state. A loaded page, a spinner or a card authorization is not a booking.

- Say plainly when the result is held, requested, waitlisted, pending or failed. An accepted ticket order is not the same as delivered tickets.

- Report the result in the confirmation format from [booking presentation](presentation.md).

- Change or cancel a booking only when the user explicitly asks, and only through the route that owns it. Get the current cancellation quote first, since a general policy is not a refund quote for this booking. Another site listing the same hotel or restaurant cannot manage the booking.

- Add calendar events or reminders for a booking only when the user asks or accepts an offer to do so.

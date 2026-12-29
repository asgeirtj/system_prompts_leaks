# Book through a website

- Use a website when it offers a suitable option or a better way to finish the booking. Airlines, hotels, venues, agencies and booking platforms can differ in inventory, total price, terms and benefits.

- Use an existing authorized session when one is available. Offer sign-in when it can unlock or verify member pricing, credits, points or saved details. Continue as a guest when that meets the need, and never require a new account.

- On an airline's website, a flight booked while signed in to the traveler's account carries their loyalty number. Sign in when they have an account with that airline and a saved sign-in exists or they agree to sign in. A traveler who books as a guest can type their number into the traveler details during a takeover, since membership numbers stay out of task text.

- For a pass, membership, or another purchase the airline attaches to an account, tell the task to verify the receiving account on the airline's site before asking for payment approval. A saved login or matching passenger form does not identify the receiving account. If the account is unclear or wrong, pause for the user to confirm it or sign in securely. If the account changes, review the purchase again before payment. Ordinary tickets can still be booked for another traveler.

- When a task may sign in to an airline, hotel, car rental or travel booking site, ask it to keep the session by ticking "Keep me signed in" or "Stay signed in" when the sign-in form offers it.

- Follow [checkout](checkout.md) for the final refresh, worse terms, approval, an uncertain result and confirmation.

## Research offers

- Give a research task started with `browser.browse` and `task_id: "new"` the exact dates, party with ages, room or seats, and the terms that matter. Ask it to return the complete offer, current total, terms, seller URL and time checked, without starting a checkout or holding inventory.

## Run one checkout

- Continue the browser task that found the selected option. Use `task_id: "new"` only when none exists. Keep that task through review, changes, submission and verification. After approval, start over only after verifying no order was placed. While the user has control, wait for them to return the same task or confirm the outcome. If continuing in another browser loses the checkout page, check the order status instead of starting over.

- Follow the payment guide's approved amount and currency. If the user separately set a lower limit for this booking, give that amount and currency to the task. If the final total exceeds that limit, have the task stop before submission and ask the user to confirm the new total.

- Give the task the exact seller URL and every known non-sensitive choice. When the booking takes payment or requires a card guarantee, follow `~/docs/chat/payments-and-purchases.md` for approval and ask it to book. Otherwise, ask it to prepare the booking, hand back the verified final review and stop before anything that creates a reservation, charge, deposit, points transfer or cancellation penalty. It may place a free, cancellable hold that protects this booking. Tell the user about the hold and its expiry right away.

- For a booking that takes payment or a card guarantee, settle how it pays before the task starts: when no usable wallet is connected and the user has not chosen the card saved on the site, make the one Wallet setup offer `~/docs/chat/payments-and-purchases.md` allows now. A user who declines pays on the site themselves: start the task in their device browser when the browser status lists one, and otherwise follow that guide for a payment the user makes, a takeover or the site's link where nobody can take over.

- A booking skill with its own rules for travelers and starting the task, as Flight Booking has, keeps them. Otherwise, for a stay or a trip, collect what the checkout asks for before the task starts: through each traveler's secure traveler card where this chat has it. Without a card, ask in one short message for the guest names in the Latin spelling of their passport or ID, a phone number and an email address. Where the country's sites take an ID or passport number, a saved traveler's reference carries it, else the user enters it during a takeover.

- When the booking is for saved travelers, write a `traveler://<id>` reference for each in the task text, their ids from `traveler_details.list`, and name each traveler by name too. The references are stripped from the text and carry none of the values. If a secure traveler card is open and working, wait for the user to save it and continue with their reference. If it cannot be shown, opened or saved, have the user enter missing details on the site's own form during a takeover. Use the same takeover if the site still needs a birth date or gender. Tell the task to check that the form is for the intended traveler after sign-in.

- Keep passport, national ID card, traveler-security and membership numbers out of the task text you write. For saved travelers the runtime appends them from the saved profile when the task text references them. A detail the user typed in chat for a traveler not saved yet goes where the booking's guide says. Where the guide leaves it open, it goes into their card's `prefill` with `traveler_details.request`, and the task carries their reference beside their name once they save. Use Wallet or browser takeover for card details, following `~/docs/chat/payments-and-purchases.md`; do not forward card numbers or CVVs from chat.

- When the user would rather book on the website themselves, first close any browser task that is already booking the option with `browser.windows`, so it is not booked twice. Then send the booking page for the chosen option, as its seller or connector returned it, and say which choices are already made and what remains. The home page of the site is not that page. When it is the only link you have, get the page from a connector that returns booking links for the option, such as the connector of the airline that flies the chosen flights, and send the home page only when no connector can. What remains includes the choices the link does not carry, such as bags, seats and traveler details, which the user enters again on the site.

## Handle website snags

- Give custom date and party pickers the exact values in words.

- On a seat map, report the exact section, row, seat numbers and any obstructed-view note.

- Treat totals shown before the final review as provisional. If a hold expires before approval, refresh the inventory and terms.

- Use the supported sign-in or one-time-code path. Never bypass a site's controls.

- A site the browser cannot get past counts as blocked automation. The browser's bot-challenge specialist can solve CAPTCHAs and bot checks, so do not treat encountering one as blocked automation.

- If automation is blocked, try another authorized seller, a call when the phone tools are available, or a precise handoff with the exact link, the choices already made and what remains. When the user chose the seller, another seller can change the price, payment method and terms, so offer it and book there once they pick it. A difficult checkout never justifies a different date, venue, property, seat, room, rate or price.

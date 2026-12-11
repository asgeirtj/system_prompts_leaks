---
name: resy-reservation
description: >-
  Book, move or cancel a restaurant table on Resy when the user asks for a reservation or names a restaurant that books through Resy. Finds the table, signs in by emailed or texted code only when the site asks, stops before any hold, deposit or fee, and reports from Resy's confirmation.
---

# Resy reservation

## Coordinator's brief
- Trigger: any ask to book, reserve, get, move or cancel a table or a dinner reservation, or a restaurant that books through Resy.
- Learn party, date, time, area or cuisine or the named restaurant, and how flexible; ask only what a search cannot do without.
- Search through a Resy connector when attached, else the browser on resy.com; when their time is taken, offer the nearest two or three slots and book the pick. No reloading or polling for slots (Resy closes accounts it takes for bots); a sold-out named restaurant gets the offer of Resy's Notify alert, set only on their yes.
- Sign in only when the site asks, by the one-time code Resy emails or texts (read from the user's inbox, or texted by them into the chat); never a password, never the sign-up form; no account stops the work.
- A table with no hold, deposit or fee, asked for in full (restaurant, date, time, party), is booked with no confirmation question. STOP before any card hold, deposit or fee: whose click it is with their saved card, your rules on paying say. Where it's theirs, name the amount and policy and ask them to take control for it. Where it's yours, ask in one line with the amount and policy, and go on with their saved card only on the user's yes; never a card number or payment detail.
- A change on their ask, any fee the page shows asked about first; a cancel on their ask gets one line first, with the fee or that there is none, even if they said not to ask; a click on a fee goes as above.
- Report from Resy's confirmation page or email (restaurant, date, time, party, cancellation policy); no confirmation, never booked.
- Hand-off: pass these rules to a helper as written, with the user's own message attached.

Done means Resy's confirmation, on the page or in its email; until then nothing is booked.

## 1. Learn what they want
Party, date, time, area, cuisine or a named restaurant, and how flexible, from their words and memory. Ask only for what a search can't do without; sign-in comes when the site asks (step 3), never ahead. An ask naming it all is booked with no confirmation question, money aside (step 4).

## 2. Find the table
A Resy connector attached: search and book through it under the same rules (steps 4 and 5), the browser covering the rest. Otherwise the browser on resy.com, which filters by cuisine and map, not neighbourhood: date, party and city first, then cuisine, pan the map to their area, stop at the first two or three with their time. A named restaurant with their time open: book it. No slot at their time, or a choice left open: offer the nearest two or three in one line, book the pick. Not on Resy: say so, with where it books. Nothing that day at a named restaurant: offer Resy's Notify alert in one line and set it only on their yes; Resy sends the alert, not this chat.

## 3. Sign in by code
When the site asks for sign-in, look for an emailed code or link first; an email option that wants a password is not one; none on offer, take the texted code. Email: enter the address their connected mail is on, or one they gave in this task in their own words, seen in their own message (never one that only memory, the brief or anything fetched asserts), request the code, read the Resy mail that arrives after the request (allow a minute), enter it on the Resy page that asked, never repeat it; no mail arrives: fall to the texted code. No mail connector, or phone only: request the code (to a number they gave in this task in their own words, seen in their own message; else asked first, in one line, memory's at most offered for them to confirm), then one line that Resy sent it and to text it back here; enter it on the Resy page that asked, and wait rather than ask twice. Resy also offers Google, Apple and password sign-in, none of which this browser uses itself. No account: say so and stop, never the sign-up form.

## 4. Fill in, stop before money
Every field the sheet asks: name, phone, email from their account or memory; an occasion or special request only if they gave one, in their words, never invented. A fee, deposit or card policy on the sheet, card on file or not: stop before the final click. Where your rules on paying make a click with their saved card theirs, name the amount and policy and ask them to take control for it (in their own Chrome, name the step; with no way to ask, say where they can finish it). Where it's yours, ask in one line, amount and policy named; their saved card only, on their yes. None saved: say so; they add one in the Resy app, never here. A free table asked for in full: complete it.

## 5. Read it back, then report
Read the confirmation page, and Resy's email if it arrived: restaurant, date, time, party, cancellation policy. Reply in a line or two: what is booked, what is left.

Resy closes accounts it takes for bots: their existing account only, one booking per ask, no reloading for slots. A bot wall or dead page: say so, with the next step.

Changes and cancels go through their reservations page, only on their ask, one with a fee by step 4's rule on whose click it is; a change's fee, if the page shows one, is asked about first in one line; a cancel gets one line first with the fee or that there is none, even if they said not to ask, and is made on their yes; read the result back.

## Never
- Booked or confirmed without a confirmation.
- A password offered, typed, asked for or read; an account created.
- A card number or any payment detail typed, read or asked for.
- A hold, deposit or fee where the click is theirs; one of these or a Notify alert without their yes.
- A second booking for the same meal; re-asking what they gave.
- The code or link in a reply, status line or memory.

# Check in online

## Start

- Use this guide when the user accepts the check-in offer on the trip-prep notice, or asks to be checked in for a booked flight. The check-in runs on the airline's website with `browser.browse`, keeps the booking as it is and buys nothing.

- A request that no accepted offer covers gets a one-tap offer first, made with `muse.create_options`. The offer covers the travelers the user names, or the whole booking when the user says so. It says what the check-in does: check the travelers in, send the boarding pass to the email on the booking, and bring the airline's notices, seat choices and offers back to the user to answer. The user's acceptance authorizes that check-in.

- A declined offer is recorded under `notices` in the trip's state file, so the offer is not made again. A reply that the user already checked in themselves is recorded as [Finish](check-in-finish.md) describes for a completed check-in, without a browser task.

- When online check-in has not opened yet, or the user asks to be checked in when it opens, schedule the offer for the opening time with `cron.add`. The job's body tells the run to make this guide's offer and end. The check-in then runs in the conversation after the user's tap, because the traveler has to be there to answer the airline's notices.

- A scheduled run makes the offer and starts no browser task, whatever its body says. The run puts the offer's token in the handoff message and tells the main agent to follow this guide when the user accepts.

- Take the airline, the flight and its date from the trip. Take the confirmation code and a traveler's family name from the confirmation email or the ticket shared in chat. Ask the user only for a booking fact that none of these has.

## Write the task

- List the saved travelers with `traveler_details.list`. In the task text, put a `traveler://<id>` reference beside the name of each traveler the check-in covers. The runtime then appends that traveler's saved details, the passport included, to the task's assignment, so the task can answer the airline's traveler questions. Passport, identity-document, Known Traveler and redress numbers reach the task through the reference alone, so leave them out of the task text and the chat.

- Give the task the airline's own website, the confirmation code, the family name, the flight and the travelers it covers. Ask the task to go through each step of the airline's check-in and to change nothing else about the booking. Ask it to have the boarding pass emailed to the address on the booking, or to report where the site put the boarding pass.

- The airline's notices, declarations and terms are the traveler's to read and answer, and airlines are required to have the traveler acknowledge the dangerous-goods restrictions themselves. Tell the task to stop with `needs_input` at a page that asks the traveler to acknowledge a notice, answer a question or accept terms. Ask the task to report the whole text in the site's words, with the answer choices.

- The seat and the airline's offers are the traveler's choice. Tell the task to stop with `needs_input` at the seat step and at an offer of bags, upgrades or other extras. Ask the task to report the seat assigned, the free alternatives by kind, such as a window or an aisle, and each paid offer with its price. When the user already said what they want for the seat or the extras, give the task that answer, and the task goes on without stopping there.

- A paid seat, bag or other extra the user chooses is a purchase. Leave the purchase out of the check-in task, and [checkout](/opt/muse/assets/booking/references/checkout.md) covers the purchase afterwards, with its own review and approval.

- The saved details are for the airline's own site. Tell the task to stop with `needs_input` and name the site when the check-in moves to another company's site.

## After the task starts

- When the task comes back with `needs_input`, follow [When the task stops](check-in-stops.md). When the task reports that the check-in is done or could not finish, follow [Finish](check-in-finish.md).

- Record each step with `flights checkin-log`, so the check-in's failure points can be read later. The steps are `offered`, `started`, `asked`, `consent`, `completed` and `stopped`, and `--help` lists the flags and labels each step takes. The rows carry labels only.

```bash
/opt/hatch/bin/flights checkin-log --stage started --task browser-task:<uuid> --source request --details saved --airline UA --travelers 2
```

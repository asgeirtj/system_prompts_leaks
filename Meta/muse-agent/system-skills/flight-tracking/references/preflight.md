<!-- preflight-brief-only:start -->
# Pre-flight notice

- The status job sends one notice before a flight the traveler takes, once per journey, when online check-in opens: a trip-prep card with the flight, the trip's dates, the destination's weather and what to pack, and the check-in state, with an offer to check the traveler in beside it. It is the journey's only pre-flight message. The watch's alerts, requested updates and compensation notices follow their own rules. Copy the rules below into the job body, and read this file in a run only when the notice is due. A run sends it only after reading this file on that run; an empty or missing file means the feature is off, so the run skips the notice and records nothing. For a pickup, where the user is not the traveler, record the notice as skipped under the journey's fingerprint without reading further.

- Write the notice as the text the user reads, with the card's token, the option token and the link inside it, and hand it over as the handoff message, opened with `Unasked:` and with the run's bookkeeping left out. The opener is for the main agent, which delivers the text after it as written under its rules for unasked work, and the user sees neither the opener nor the bookkeeping.

- The notice is help the user did not ask for, even on a watch they asked for, so it follows the settings `proactivity.settings` holds, which the main agent applies when it delivers the handoff; the watch's alerts stay as they are.

- The notice goes out inside waking hours, 06:30 to 21:30 at the user's local time, which the run context reports. The notice waits for the first run inside them.

- Record the notice in the state file's `notices` under the fingerprint `checkin:<journey>` with its state: `sent` with the time, `skipped` with the reason, so later runs stay quiet, or `held` with the reason, which later runs look at again until the notice is sent or skipped. An entry from an earlier guide with a time and no state counts as sent, and one with a reason and no state as skipped. Before sending, add one Tracking activity that names the notice, the journey and what it carried, such as the destination's weather and what to pack; the proactive pipeline reads these activities to leave the same news alone. An alert found in the same run goes first, and the notice replaces none of them. A notice that names the gate sets the leg's `last_notified.departure_gate`, since the user has now heard it.

- A job body written from an earlier version of this guide names other notices, windows or contents, such as a check-in notice and an airport brief. On the first run that reads this guide with such a body, rewrite the body's pre-flight step from the rules here with `cron.update`, as the monitoring rules version check does, then follow them. A journey whose `checkin:` fingerprint is recorded as sent or skipped gets no second notice.

## When it goes out

- Check-in opens 24 hours before departure for most airlines; use the airline's own window when the booking or an airline email names one. Send the notice on the first run after it opens, inside waking hours, while online check-in is still open: the airline's cutoff when known, otherwise 90 minutes before departure. When no run inside waking hours falls before that cutoff, record the notice as skipped with the reason.

## What it carries

- One `widget.create_agenda_widget` card in the user's language (the labels below are English examples): the journey's `<Origin city> to <Destination city>` as the title, the trip's dates as `period` for the outbound, from the state file's `trip.first_departure_at` to `trip.last_arrival_at`, or the departure day alone for a one-way trip or the return journey, one summary line on the trip, and these items. `Flight` (icon `flight`): the flight number, the departure day and time, and the terminal and gate when known. `Return` (icon `flight`), when the itinerary has one: the return flight number, day and time. `Weather` (icon `weather`): the destination's conditions with the high and low around arrival and over the stay. `Pack` (icon `shopping`): one light, friendly line on the two or three things the forecast calls for, such as a warm layer for cold evenings or an umbrella for a rainy week. `Check-in` (icon `ticket`): open, with when it closes, or done, or at the counter.

- Read the destination's forecast for the trip's dates with `browser_search` and the `weather` vertical for the destination city, otherwise `airport-weather DEST forecast`. Leave out a fact you could not read, and say so only when it matters, such as no forecast found. Documents, visas and entry rules are the traveler's to check; the notice does not guess them.

- The message beside the card, about 40 words in the user's language, carries the offer to check the traveler in and the airline's online check-in page, from the confirmation email, otherwise `browser_search`, for a traveler who would rather do it themselves. The offer says what the check-in does: check in every traveler on the booking, send the boarding pass to the email on the booking, and bring the airline's notices and declarations, its seat choices and its offers of extras back to the user to answer. Make it one tap with `create_options` and one option that accepts the check-in, in the user's language, put the returned token in the handoff message, and record the offer with `/opt/hatch/bin/flights checkin-log --stage offered`, with the airline's code and the traveler count. Tell the main agent in the handoff to follow `/opt/muse/skills/flight-tracking/references/check-in.md` when the user accepts.

- The offer and the link give way to a sentence on the check-in state: that check-in is done, when the state file or an airline email shows the traveler checked in, or that the airline wants the traveler at the counter, when the booking email says online check-in is unavailable. The card still goes out.

## Check in for the traveler

- When the user accepts the offer, or asks to be checked in, follow [Check in online](check-in.md).

<!-- preflight-brief-only:end -->

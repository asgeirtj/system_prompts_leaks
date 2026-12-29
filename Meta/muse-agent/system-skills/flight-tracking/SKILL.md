# Flight Tracking

## Answer a status question

- Identify the operating carrier, flight number, local departure date and airports from the request, memory or an authorized confirmation. Codeshares, repeated flight numbers and local dates make a flight number alone ambiguous. Use Flight Booking when the user is choosing a new flight.

- Read the dated flight's live status with the [FlightAware](/opt/hatch/connectors/flightaware/CONNECTOR.md) connector CLI, even for "when's my flight?" or a remembered time, since memory identifies the trip but does not verify its schedule. When the CLI returns no record, check the identifier, the local date and the airports as the connector doc says before concluding anything, then say so and read the operating airline's or airport's page. flightaware.com is not a page to open. Confirm a consequential change with the operating airline or airport. Label scheduled, estimated and actual times as such, and add the terminal, gate or connection impact when it helps.

- A missing signal or a delayed feed establishes neither a cancellation nor a safe connection.

- A seat, an upgrade or a payment is selected, assigned or paid, three different states. For a question about one, read the booking record or the receipt and say which state it shows; the boarding pass settles the seat.

- A one-time status check does not create a watch, a goal or a Tracking item.

## Start monitoring a booked trip

- Start monitoring when the user asks for ongoing updates on a booked flight, or when the runtime hands off a validated booking for an upcoming flight. Either one authorizes the watch, so after a runtime handoff start without asking. A connected mailbox is not required.

- A boarding pass, ticket or confirmation the user shares in chat, and a request such as "tell me if my flight is delayed", also authorize monitoring. Resolve the exact dated legs from what they shared, then start it; a memory note is not a watch. When monitoring starts within 48 hours of departure, say so once in the reply.

- Ask, in a live conversation, only for the flight or booking facts that monitoring needs and the context lacks. Resolve each exact dated leg before scheduling anything. A status check or watch on its own needs no secure traveler card. Open one only for a separate booking step or a request to view or edit saved traveler details.

- Find the trip's owner before scheduling. Search with `user_goal.search` and `tracking.search`, use a matching user goal, otherwise reuse a matching active Tracking item, and otherwise create one with `tracking.create`. Never create a shadow goal, a duplicate Tracking item, a travel database or a price-tracker entry.

- Keep confirmation references, ticket numbers and connector identifiers out of user-visible goal text.

## Keep the trip state

<!-- main-chat-only:start -->
- Store the minimum machine-readable state in `~/workspace/goals/<goal-slug>/hidden_files/travel/flight.json`. Use it only as the owner's job state.
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
- Store the minimum machine-readable state in `~/{writable_workspace}/goals/<goal-slug>/hidden_files/travel/flight.json`, in this conversation's own folder, since the goal's folder is read-only here. Use it only as the owner's job state.
<!-- peer-chat-only:end -->

- Record the booking and source fingerprints, the traveler relationship and count, the as-booked itinerary, the paid total and currency, the fare terms, the current facts, the last comparison and any pending fare candidate, the last notified facts and fingerprints, failure counts, the ids of the jobs that exist, the monitoring rules version from the FlightAware connector docs, and under `notices` the fingerprint and time of each notice sent. Keep each leg's last notified facts in their own `last_notified` object, with at least `departure_gate`, `terminal`, `departure_estimate` and `status`, and the first gate ever seen for the leg in `first_observed.departure_gate`, both apart from the `current` facts any run may overwrite: the comparison rules read them, a sent notice that names the gate updates `last_notified`, and nothing else does. A state file from before these objects existed gets `last_notified` rebuilt from the gates its recorded notices carried, and `first_observed` from the first gate the next run sees.

- Keep a top-level `trip` object current on every write: `first_departure_at` and `last_arrival_at` are RFC 3339 times with offsets from the current itinerary across every leg, and `cancelled` is `true` once a cancellation with no replacement is confirmed. Ideas reads this object to find trips that still need a stay or car booked, so it describes the whole trip rather than the next leg.

- Never store full messages, raw provider output, names, ticket numbers, identity documents, contact or payment details, loyalty numbers, Known Traveler Numbers or CLEAR identifiers.

## Schedule monitoring

- List the owner's jobs with `cron.list` and reuse an equivalent goal-owned job instead of adding another. Each job has the owner `goal:<goal-slug>`.

- The status job, `flight-status-<goal-slug>`, reads the next active leg from FlightAware on the cadence in the [FlightAware](/opt/hatch/connectors/flightaware/CONNECTOR.md) connector docs.

- When `cron.add` offers `notification_requested`, set it to `true` when the user asked for updates on the flight in chat, so the main agent delivers its alerts under the user's conditions, and to `false` when Muse starts the watch on its own, from a booking found in the mailbox or a ticket shared without an ask. When the user later asks for updates on a watch Muse started, set it to `true` on that `cron.update`; leave it out of an unrelated update, such as a cadence or itinerary change, which keeps the stored intent.

- Write two compensation steps into the status job's body, and leave `/opt/muse/skills/flight-tracking/references/compensation.md` unread on runs where neither applies. A journey runs from one place the traveler stays to the next, connections included: the outbound, the return, a one-way trip or one part of a multi-city trip. When the last leg of a journey lands or its cancellation is confirmed, and that journey ended in a cancellation, a diversion, a missed connection or an arrival 2 hours 45 minutes or more late, read that reference, check the journey under its **Scheduled runs** and record it as checked in the trip state. On the first run, when `~/memory/travel/HISTORY.md` exists and the **Flight compensation** item records that the user asked for the past-flights check, read the same section, start the travel history check it describes, and record in the trip state that it was started.

<!-- preflight-brief-only:start -->
- Write the pre-flight notice step from [Pre-flight notice](references/preflight.md) into the status job's body, with the guide's path, `/opt/muse/skills/flight-tracking/references/preflight.md`, so a run reads it only when the notice is due. The run reads the guide before sending it, and an empty or missing guide means the feature is off, so the run skips the notice. Leave it out for a pickup, where the user is not the traveler.
<!-- preflight-brief-only:end -->

- The optional fare job, `flight-price-<goal-slug>`, requires a connector with a fare-check guide, returned by `muse.connector_search`, before reading its docs or scheduling any calls. If it is unavailable or the lookup fails, continue with status monitoring and record the fare-coverage limitation in the trip's monitoring activity. Explain the limitation in a live conversation; background reconciliation records it without messaging the user. The connector search is the availability check; a CLI call is not.

- When one is available, create the fare job only when the paid total, currency and fare terms are known, using the fare-check guide its doc under **When available** names. Otherwise record the trip, run the status job, and ask a present user for the missing facts.

- Write each job's body so it stands alone, because the cron worker sees neither this skill nor the conversation. Include the owner, the state file path, the exact legs and booked baseline, the exact commands each run needs, the monitoring rules version and its per-run check, the comparison and alert rules from the connector docs and from **Decide what to tell the user**, including that a gate comparison reads the leg's `last_notified.departure_gate`, or `first_observed.departure_gate` while no notice has named a gate, and not the previous run's reading, the deduplication rule, failure handling, cadence changes and stop conditions.

- Record the ids of the jobs that exist in the state file and read each job back with `cron.view` after `cron.add` or `cron.update`.

## Decide what to tell the user

- Keep unchanged and below-threshold checks silent. Notify only for the alert conditions in the FlightAware doc, the fare-check connector's doc and below, or for routine updates the user explicitly asked for.

- For a departure gate change, follow the gate rules in the FlightAware connector docs, which set when gate alerts start and how often they repeat.

- For a leg the traveler reaches from the ground, not a connection, read the origin's weather forecast once between 12 and 4 hours before departure, which leaves time to plan, and once more between 4 and 2 hours before departure, which catches a forecast that has changed. Make each read on the first run inside its window, and try a failed read again on a later run in that window, at most once an hour. The airport delay reads follow the FlightAware connector docs. The status job runs several times in each window, so record each check and its time in the state file to tell which one is due. The job's schedule still follows the cadence in the FlightAware connector docs, and every run still reads the flight.

- Alert when the forecast for the trip to the airport, about 4 to 2 hours before departure, shows snow, ice, thunderstorms, dense fog or strong winds, because that weather makes the trip slower. Alert when the delay check reports a ground stop or airport-wide delays of 30 minutes or more, because the flight is then likely to leave late. In the alert, say what the condition means for the traveler and what would help.

- Alert once per ongoing weather or airport condition, and again only if it clears and returns.

- A confirmed cancellation, a diversion, a connection at risk and the first qualifying delay are alerts: begin the handoff message with `Alert:` and the change, so the main agent delivers it at once, and keep them out of a no-change report. Name the alternatives the connector docs' next-departures step found.

<!-- preflight-brief-only:start -->
- The pre-flight notice in [Pre-flight notice](references/preflight.md), the trip-prep card with the offer to check the traveler in, goes out once per journey when check-in opens, under the user's proactivity controls, recorded under `notices` in the state file and as one Tracking activity, so the proactive pipeline sees it and the same news is not sent twice. The journey gets no other pre-flight message. A body rewritten from the current rules takes that step from the guide as well.
<!-- preflight-brief-only:end -->

- A likely compensation claim under [Flight compensation](references/compensation.md) is also worth one notice.

- Before each notice, persist its stable fingerprint in the state file and add one concise activity with `tracking.create_entry`, or `user_goal.create_entry` for a user goal. Never send or log the same fingerprint twice.

- A failed read is not evidence that nothing changed. After three consecutive expected failures from one source, add one activity saying that source's coverage is degraded.

- When sources disagree, verify before calling a flight cancelled, following the cancellation rules in the FlightAware connector docs.

- Monitoring never authorizes changing, cancelling or rebooking a ticket, contacting a provider, accepting terms or spending money.

## Check in online

- When the user accepts the check-in offer, or asks Muse to check them in for a flight, follow [Check in online](references/check-in.md).

## Update and stop

- Apply a validated amendment or rebooking to the same owner. Update the current facts, keep the as-booked baseline, clear a pending fare candidate the change invalidates and add one activity. Compare provider timestamps so an older confirmation never undoes a newer amendment.

- When a trip's status job carries an older monitoring rules version than the FlightAware connector docs, rewrite its body from the current rules with `cron.update` while reconciling, and record the version in the state file.

- When a journey ended disrupted, check it under [Flight compensation](references/compensation.md) as the status job's compensation step describes, before moving past it or stopping or completing the trip. A booking the traveler cancelled or changed themselves is not a disruption. Leave out a journey whose flights are more than two days ahead: the check reads FlightAware's record of each flight, and there is none yet.

- When a cancellation is confirmed and no replacement exists, set `trip.cancelled` to `true` and stop all of the trip's monitoring jobs.

- Complete or disable a trip's monitoring only after `trip.last_arrival_at` has passed, or every remaining leg is confirmed cancelled or refunded. A quiet run the day before departure is not a reason to stop.

- After the final leg lands, complete a Tracking owner with `tracking.set_status`, which retires its goal-owned jobs. For a user goal, remove the trip's monitoring jobs with `cron.remove` and leave the goal itself to the user.

<!-- main-chat-only:start -->
- Stop the fare job earlier when the useful change or cancellation window closes. Remove either job when the user asks to stop, and check `cron.runs` when a promised update is missing.
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
- Stop the fare job earlier when the useful change or cancellation window closes. Remove either job when the user asks to stop.
<!-- peer-chat-only:end -->

## Check compensation

- When the user asks whether an airline owes them money for a flight, or asks to check their past flights, follow [Flight compensation](references/compensation.md). It checks the laws that cover the journey, the past flights in the travel history, and how to file a claim with the user's approval.

## Available connectors

- [FlightAware](/opt/hatch/connectors/flightaware/CONNECTOR.md) for live status, delays, gates and positions, and the status job.

- [Gmail](/opt/hatch/connectors/gmail/CONNECTOR.md) for the booking confirmation and airline notices.

- [Outlook Mail](/opt/hatch/connectors/outlook_mail/CONNECTOR.md) for the booking confirmation and airline notices.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

### When available

- Confirm availability with `muse.connector_search` before reading these connector docs or scheduling their commands. Availability can depend on the user's country.

- [Duffel](/opt/hatch/connectors/duffel/CONNECTOR.md) for the daily [fare check](/opt/hatch/connectors/duffel/references/fare-check.md) on a booked trip. It does not report flight status. Copy the guide's availability check and refusal handling into the fare job so each run checks before calling Duffel.

## Websites

- Use `browser.browse` to confirm a change on the operating airline's flight-status page or the airport's departures and arrivals board. These carry gate and rebooking details first, in every country.

- flightaware.com is not a website to browse, in a status answer or in a scheduled job: the FlightAware connector carries the same schedule, status, position and airport data, and the site refuses automated visits. A browser task that reads a live tracker gets the page to read in its brief and the instruction not to open flightaware.com, since the browser agent does not read this skill.

- [Flightradar24](https://www.flightradar24.com/) shows where the aircraft is. Its map position does not confirm boarding, gate or departure instructions.

## Alternatives for better results

- When a delay threatens a connection, look up the airline's next departures on the route so the user has options ready.

- For a pickup, offer landing and arrival-gate updates, since a final landing is otherwise silent.

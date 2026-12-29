# When the task stops

## A notice, declaration or terms

- Show the user the airline's text in full, as the airline worded it, with the site's answer choices in `muse.create_options`. Continue the same task with the answers as the user gave them. What a declared item means for the check-in is the airline's to decide.

- A text too long to show in chat goes to a takeover of the task, so the user reads and answers the text on the airline's page.

- When the user would rather not answer, end the check-in and tell the user the ways left, as [Finish](check-in-finish.md) describes.

## The seat and the airline's offers

- Tell the user the seat assigned, the free alternatives and each paid offer with its price in one short message, with the choices in `muse.create_options`. Continue the same task with the user's choice.

## A traveler detail that is not saved

- For a date of birth or a contact detail, ask the user in one line and continue the same task with the answer.

- For a passport, Known Traveler or redress number, open the secure card with `traveler_details.request`, which also saves the number for the next check-in. A user who prefers to type the number on the airline's page gets a takeover of the task.

- A running task takes no new reference. Once the user saves the card, close the paused task with `browser.windows` and start a new task with the same instructions and the traveler's reference.

## Another company's site

- Ask the user whether the check-in may continue on the site the task named. Continue the same task when the user agrees, and end the check-in otherwise.

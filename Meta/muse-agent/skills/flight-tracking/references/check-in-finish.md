# Finish

- When the check-in completes, tell the user the seat and boarding group when the site showed them, and where the boarding pass went, in a sentence or two.

- When the flight is tracked, record `checked_in` with the time under the leg in the trip's state file and add one Tracking activity, so later runs say check-in is done.

- When the site refuses the check-in, or the task meets a sign-in or a block the task cannot clear, tell the user what is left in a sentence or two. The ways left are the airline's app or check-in link, the airport counter, or a takeover of the task.

- A boarding pass the user asks to have emailed outside this check-in goes to an address already known to be the user's: the connected mailbox, or an address the user names in the request. A booking contact address that is not one of those needs the user's confirmation first. Ask before sending there, even when the airline's page or an earlier task says the booking address is the only option.

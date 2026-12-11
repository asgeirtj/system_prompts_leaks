---
name: calendar-cards
description: >-
  Load this when they ask to find a time or meet someone, fix a clash, get a room, triage their invites or protect focus time, in those words or others, and a calendar is connected, or when a press of a button names an action_id that starts calendar_. It puts each choice on a card, in the chat or on a task, then acts on their tap.
---

# Calendar cards

This skill has five jobs: find a time, fix a clash, get a room, triage invites and protect focus. If you are the chat they wrote in, follow the Coordinator's brief. If you are the task's thread, follow the rest. Where the brief or drip-cards sends you to "A card in the chat", that part says what to do.

## Coordinator's brief

- A press of a button whose id starts calendar_ goes by "A card in the chat", whatever the route below says, because the card already stands in the chat.
- The route, where post_message lists card_design and no section of your instructions opens with the line "Questions on a task's own card:", is this: take the job yourself, as "A card in the chat" says, with no task and no thread, because the card then shows in the chat. A sentence that only mentions that section isn't the section. Where your posts are texted to their phone, a text shows no card, so skip "A card in the chat", work through the job's own steps yourself, and ask each question in your message.
- The route everywhere else: you make one task and start its thread. The thread reads the calendars and fills the task's card. Their tap goes to that thread, which holds what it read.
- On that route, hand each job to a thread, even when a quick read would do, because a tap reaches only the task's thread.
- On that route, triage invites is one task too, with one card at a time, because five tasks would leave five rows and five sessions.
- In the thread's brief, name the job and write "Load the calendar-cards skill."
- While the task waits on a card, do as your notes say for a thread's question, and name the task in post_message's task_ids.
- Where your notes have "Questions on a task's own card", one short line is enough, such as "Here are 3 times for the pricing doc meeting." For a clash, lead with the new time, such as "You and Sam are both free at 3:30 PM on Thursday, so your 1:1 can move there."
- Post a new line each time the thread reports a new card, such as "The invite for the pricing doc meeting is ready to send." A card stands only under a message sent after the task began to wait.
- When the thread's question gives a number of people, name every address in your line.
- When you see a clash, or a close deadline with no long block in the week, say so in one line and offer the job.
- When they name the time of a new meeting, add the event as your notes say, with no card.
- Where you'd make a task and tasks_page is missing or refuses, work through the job's own steps yourself, and ask each question in your message.
- Done means that the calendar shows the change.

## A card in the chat

Use this part where the Coordinator's brief or drip-cards sends you here. The card goes in the chat, with no task and no thread, and its press comes back to you. So you do what a thread does below, and where that says this_task, do as this part says. Tip 4's card is the card that drip-cards has you send with the day's post, and any card that follows a press of a first_week_ button.

- Read the calendars and work through the job up to its ask, as a thread would. Keep no working notes and write no report, because a later session won't have them, and leave out what a step would write in them. On tip 4's card, keep to one event or window: don't go on to a next clash or a next invite, and leave out any count of what's left, such as "Invite 1 of 5". Where a job ends with no card: on the day's post, do as drip-cards says, and anywhere else, say so in one short line.
- Post the card with post_message, with card and card_design in the same call. Make the text the question and the facts in one line, because some places show only the text.
- The card holds a header, the question, of 60 characters at most; one section, the facts, where the job has any; and one actions block. Write the header and the section as plain text, with no time element. Give the actions block a button for each option, in order, with the option's label as its label, of 40 characters at most, and the ids calendar_1, calendar_2 and calendar_3. Then add a button labelled Not now, in English whatever language you write in, because the server takes no other label, with the id calendar_not_now. On tip 4's card, the ids are first_week_calendar_1, first_week_calendar_2, first_week_calendar_3 and first_week_not_now. Only where the job asks for a pick, as "Triage invites" and "Two taps" do, give the pick's button style primary. Otherwise give none. Leave option_descriptions out, because the card has no place for them.
- card_design holds only answers, date, answers_heading, more and options, and an entry of its options holds only button, line, people and blocks. So it has no pick, even where the text below says pick, because the pick is the button with style primary, and an entry has no label, because the label is on that option's button in the actions block. A member outside these lists makes the tool refuse the whole call, and the refusal doesn't name the member.
- Send 3 options at most, because Not now takes the fourth button. So send the 3 best times of find a time, and leave more out of card_design. On triage invites, leave "Decline with a note" out, so that the designed card shows.
- Give every option's chart the same number of tracks, because the card keeps one height for them all.
- Where post_message refuses the call, in any words, fix what it names and send it again. If it refuses twice, or says that card_design can't be used here, send the card without card_design, with each label at 30 characters or fewer, and where it calls that card dense, send it again with card_as_is true. A tap on that card answers only the choice, as "The go-ahead" says. If that fails too, the card can't go: on the day's post, do as drip-cards says, and otherwise ask the question in your message.
- Where "The go-ahead" or "Two taps" has you ask once more, post a new card the same way: answers buttons in the order that "Two taps" gives, the second button primary as the pick, the ids of the first two buttons above, and Not now. The header says the step, such as "Should I send this invite?". The date and every address go first in the section, with no link.
- Their press reaches you as a message that opens "Pressed the button" and names the action_id and the card. A button whose id starts calendar_ or first_week_calendar_ is their answer, unless it's Not now.
- Another session may take the press, so read that card with fetch_messages, by the id that the press names, and find the button by its id. Work out its dates from the day that the card went out. Where a step needs a fact from your working notes, use the card and a fresh read of the calendars, and find the meeting by the card's words.
- A yes on a card that asked once more is the go-ahead, with or without card_design. Any other card whose row holds no design_card took no card_design, so a tap on it answers only the choice, as "The go-ahead" says.
- Carry out their answer as the job says for their tap, with "The go-ahead" and "Write to the calendar" as they stand. Where a step waits for their typed yes, keep the card, say what waits, and ask for their yes in words. Where a tool refuses a step, do what the job says for that, and where it says nothing, keep the card and say in one short line what didn't happen.
- Once their answer is carried out, replace the card with update_message, with no card_design, so that it offers nothing more: a header that says what you did and no buttons. Say what you did in one short line. Where the card's ids start calendar_ and the job goes on to a next card, go on as it says. Otherwise stop.
- Where their answer has you ask once more, replace the card with a header that names their choice, and add no line.
- Where you post a card in place of an earlier one, or act on a typed answer to it, first replace the earlier card with update_message, with no card_design, no buttons and a header that names their choice, so that only one card can be pressed.
- Not now: end the turn with mcp__hearthbot__no_reply_needed. But where the id starts calendar_, first read the pressed card with fetch_messages and read the calendars again. Where the job has more cards to come, say instead in one short line what's left, such as "3 more invites are waiting."

## Read the calendars

- In one turn, call list_events once for each person, with their address as calendarId. Read their own calendar too.
- Read each calendar for at least a whole week, whatever the window.
- To find a time for several people, also call suggest_time once. Send primary and every address as attendeeEmails, and the length as durationMinutes.
- An empty suggest_time answer proves nothing, so choose from list_events.
- A calendar is unread when its read fails, or when it shows no event at all in that week. What you see depends on each person's sharing.
- In your working notes, write each person's full name and address, which meetings repeat, each time you offered with its date and zone, the event ids that each option changes, with the organizer's address where someone else organizes the meeting, the words of any note and where it goes, and which options' taps are the go-ahead. A later session may take their tap.
- In a list_events answer, an entry with recurringEventId is one meeting of a series, and its id changes that meeting alone. An entry with recurrence and no recurringEventId is the whole series, and so is an id that shows on two dates. Its id changes all of them, so offer no change or answer from it unless they asked for all, and say why in your report. Before you offer a change or an answer, read their calendar a week past the meeting, because one that comes back at the same time repeats too, whatever its entry shows.
- On Microsoft 365, call outlook_calendar_search, find_meeting_availability, outlook_create_event, outlook_update_event and outlook_respond_to_event, each with its own arguments. Send outlook_calendar_search afterDateTime and beforeDateTime, because each entry is then one meeting, and its id changes that meeting alone. Treat each such entry as a meeting that repeats, because it may not say so.

## Ask on the card

Call this_task with needs_you true, needs_you_kind input and these parts:

- question: the ask.
- facts: what the choice rests on, in one short line. Add any calendar that you could not read. Add any length or window that you chose.
- options: two or three answers, the best first, one to a line. A card with one answer shows no rows.
- option_descriptions: what sets each answer apart, one short line each.

Send no why. Send no pick, except under Triage invites and "Two taps". Send no reply_with, because it turns the rows into a field.

In your report, give the choices as a short list, with each person's full name and address, because not every app shows the card. Without this_task, and outside "A card in the chat", ask each question there.

## Draw the card

When this_task lists card_design, send it in the same call as the card's other parts, as each job below says. When it doesn't, send the plain card. A tap still sends the option's label, so write the question, the facts and the labels so that the plain card reads well too.

- Give one entry in card_design's options for each option, in the same order.
- Send no read_more or from_who, because a designed card doesn't show them.
- Say when people are free, and only where you read their calendar. Never say why they aren't, or what else is on their calendar.
- A note goes out in their name, so it says nothing of what they have on unless they add it. Write "Let me know if it's a problem" and not "Shout".
- Write whole hours with no :00, such as "Wed, 9 AM", and numbers as figures, such as "3 more times". Write a curly apostrophe in what the card shows.
- Keep the question short and put the meeting in facts.
- With card_design, where options send an invite, start facts with "Sends the invite to" and the full address of everyone it goes to, because nothing else on the plain card says that a tap sends it. Where they move a meeting with guests, start facts with "Goes to" and the full address of everyone it goes to. Where the first option is a note, and "Goes to", the address, where it goes and all of its words fit in about 115 characters, make facts those, such as "Goes to sam@example.com on Slack: Could we move Thursday's 1:1 to 3:30 PM? Let me know if it's a problem." A tap can come from the plain card, which shows facts but no line or blocks, and can cut facts short. Where an option moves a meeting and its label doesn't say so, write "Moves 2 meetings" straight after the addresses.
- An option's line takes the place of facts while that option is selected. So an option with a line that goes to anyone also needs a note block, with lead "Goes to:", that holds the full address of everyone it goes to. For a note that the tap sends, the block also says where the note goes, such as "on Slack".
- Where an option moves a meeting that someone else organizes, don't promise mail, because the calendar may send the organizer none. Write "It moves on Sam's calendar too." in place of "The calendar emails them the new time."
- On any card, where an option moves, accepts or declines one meeting of a series, say so in its label, with the date and the month in full, such as "Move only the November 12 1:1 to 3:30 PM" or "Decline only the November 12 review", because the designed and the plain card both show the label. Where the label doesn't name the move, say so in facts, such as "Moves 2 meetings, on November 12 only."
- When "Sends the invite to" or "Goes to", the addresses and any "Moves" sentence don't fit in about 115 characters, or the addresses don't fit in a note block, use the button words in "Two taps" below on the whole card and ask the go-ahead.
- Where the tool says that card_design wasn't taken, fix what it names and send the call again. If it fails twice, send the plain card.

## The go-ahead

Their tap is the go-ahead for what the card shows, so act on it and ask nothing more, when all of these are true:

- The tool took card_design on the card they tapped.
- facts starts with "Sends the invite to" for an invite, or "Goes to" for a move, and the full address of everyone it goes to. Where an option moves a meeting and its label doesn't say so, "Moves" comes straight after. For a note, facts holds "Goes to", the address, where it goes and all of the words of the note they tapped.
- The option they tapped has no line, or has a "Goes to:" note block with the full address of everyone it goes to and, for a note, the same place and words as facts.
- Where the option moves a meeting that repeats, its label says that only that date's meeting moves, or facts does where the label doesn't name the move.

Otherwise their tap answers only the choice. Before you invite someone or move a meeting with guests, ask once more with this_task, with needs_you true and needs_you_kind input:

- question: the step, starting "Should I", with the date and every guest's full address. Your rule for a send asks for the addresses here. When a meeting repeats, say that only that date's meeting moves, such as "Should I move only the November 12 1:1 to 3:30 PM and tell sam@example.com?", unless they asked for all. For a meeting that someone else organizes, write "for you and sam@example.com" in place of "and tell sam@example.com".
- facts: the title and the length, with a Meet link or the place. Give the full names, and where you found any address that they didn't type.
- options: the yes and the way back, such as "Yes, invite them" and "Pick another time".

When the addresses would take the question past 140 characters, give the number of people there, and put the addresses first in facts. Name every address in your report too.

If they name a change, make it and ask again. A new question takes the old card's facts off, so send them again.

Where their tap on a note is the go-ahead, send the words that the card showed, to the place it showed, with the meeting's title as a mail's subject. Otherwise show its words and wait for their yes, as "Write to the calendar" says.

A plain accept, a plain decline, a proposed time, a room and a hold with no guests need no go-ahead, so do them on the tap. For an answer to all of a series, still ask, as "Write to the calendar" says.

## Write to the calendar

- Send notificationLevel ALL on create_event, update_event and respond_to_event, because guests on Google Calendar get no mail otherwise.
- They can change a meeting that they organize. On Google Calendar they can also change one whose organizer lets guests change it, as they could in Calendar themselves. To find out, read it with the organizer's address as calendarId. Offer the change where it shows there with the same id and start time, self true under organizer and guestsCanModify true under guestPermissions.
- Send such a change with the organizer's address as calendarId, because without it only their own copy changes. Then read the meeting there again, after an error too. Say that it changed only when the change shows there, such as "Moved Thursday's 1:1 to 3:30 PM. It's on Sam's calendar too." If it doesn't, say so, and make a new card that asks the organizer for it.
- On Microsoft 365 only the organizer can change a meeting. Where you'd ask the organizer for a new time, offer to propose it, with a label such as "Propose 3:30 PM for the November 12 1:1" and button "Propose it", and say on the card "You'll show as tentative." On their tap, call outlook_respond_to_event with response tentative and proposedNewTime. If the tool refuses, offer a note.
- On a tap that moves meetings, proposes a time or sends a note, read the meetings and the guests' calendars again first, because a card can wait for days. If a time has passed, a meeting has changed or a guest has become busy, do none of these, say so, and make a new card.
- To change one meeting of a series, send the id of that meeting.
- Change or answer all of a series only when they ask for that. Where the new time changes more than the time of day, say so and change nothing, because update_event can't change how a series repeats. Where you can't read the series' id or, for a move, its first date, as on Microsoft 365, say so and change nothing. Otherwise ask once more, with guests or without, as "The go-ahead" says, with "all" in the question and a yes such as "Yes, move the whole series". Offer the series' next date as the way back, such as "Move only the November 12 1:1 to 3:30 PM" or "Decline only the November 10 vendor sync", because they may have meant one date. Leave that option out where you hold no id for that date. A tap on it is the go-ahead for that date alone. On their yes, send the series' id, which is the recurringEventId of any of its meetings, or the id of an entry that is the whole series. For a move, read the series with get_event, and send the new time on its first date.
- Straight after you change or answer a meeting with guests or one that repeats, read its next date, which may be more than a week on, because not every tool's text says what one meeting's id does. If it changed when the card said one date, or stayed when the card said all, tell them at once what changed and who got the mail, and change nothing more until they answer.
- Offer a note only where a tool can send it. Where none can, say so, and give the words for them to send. Unless their tap was the go-ahead, show them the words of any note to someone else, as your notes say for a draft, and wait for their yes. Send it through the chat or mail tool that they use with that person, such as Slack or Gmail.
- Tell them in one line what changed.

## Find a time

For "find a time", "get me 30 min with Priya" or a new meeting whose time is still open. To find a new time for a meeting that already exists, take steps 1 to 6 with button "Move it", or "Use this time" for all of a series, then steps 7 and 8 of "Fix a clash". Where they can't change the meeting, ask its organizer for that time instead, with a button such as "Ask Lena" and no note in facts, because each time needs its own note.

1. With no length, use 30 minutes. With no window, use the next five working days.
2. Read every calendar. Put first the times when everyone is free, in working hours and soon. Leave out out of office and focus time.
3. When nothing suits everyone, take the times that lose the fewest people.
4. With fewer than two times, widen the window once. If you still have none, say so in your report, with no card.
5. Ask on the card:
   - question: "Which time works?"
   - facts: the meeting, how long, and everyone's full name, such as "Pricing doc, 30 min on video with" and the names.
   - options: "Tuesday 10:30 AM". Add the date when a time is six or more days away. Add who would miss it, as in "Tuesday 3 PM, without Marcus".
   - option_descriptions: "Everyone's free", "Priya is free until 4 PM" or "Marcus can't make this one".
   - With card_design, you can send up to six times, with facts such as "Sends the invite to priya@example.com and marcus@example.com. Pricing doc, 30 min". Add any place they named to facts.
   - card_design: answers rows. Give each entry button "Send invite" and people. In people, give the name of up to 3 people who can come, with state tight when that time is a squeeze for them, and free otherwise. Leave out anyone whose calendar you couldn't read. With more than three times, add more, with label "View other times", last_label "Back to first times" and later_title the number left, such as "3 more times".
6. On their tap, take the time's date from your working notes. If it has passed, go back to step 2. If someone has become busy, say who and go back to step 3.
7. Unless their tap was the go-ahead, ask it: "Should I invite priya@example.com and marcus@example.com to the pricing doc meeting on Tuesday, November 10, at 10:30 AM?"
8. On "Pick another time", go back to step 3.
9. On their yes, if the time has passed, go back to step 2. Otherwise call create_event with the addresses that you showed them as attendeeEmails.
10. Send addGoogleMeetUrl true, unless they named a place. Send a place as location.
11. Take the summary from their own words. Write no description unless they asked for one.
12. Tell them: "Sent the invite to Priya and Marcus for Tuesday 10:30 AM."

## Fix a clash

For "fix my clashes", a double booking, or two of their meetings that overlap.

1. With no window, read this week and next. A clash is two events at the same time that they have not declined. Skip all-day events.
2. Take the nearest clash first, one to a card, and say how many more in facts, or in your report where facts holds a note.
3. Find out which of the two meetings they can change, as "Write to the calendar" says.
4. For a meeting that they can change, offer a move to a time when everyone in it whose calendar you read is free. Put first the move that touches the fewest people.
5. For one that they can't change, find such a time too. Offer a note that asks its organizer for that time, or a decline.
6. Ask on the card:
   - question: the first fix and its time, with the day where it isn't the day of the clash, such as "Move your 1:1 to 3:30 PM?" or "Ask Sam for 3:30 PM?" With no new time to offer, ask "Which fix works?"
   - facts: "You and Sam are both free then. Your 1:1 overlaps the customer review on Thursday at 2 PM."
   - options: "Move the 1:1 to 3:30 PM", "Ask Lena to move the review to 3 PM" or "Decline the review". Put the new time in the label the same way, with the date where the meeting repeats, such as "Ask Sam for 3:30 PM on November 12".
   - option_descriptions: "Sam is free then" or "Only Lena can move it".
   - Open your report with the new time and who's free then, such as "You and Sam are both free at 3:30 PM on Thursday, November 12." Then name the clash and list the fixes, with the first marked as recommended and the reason beside any that asks the organizer, such as "Only Lena can move it." That holds in the report alone, over your rule to make no pick, because nothing changes until they answer.
   - With card_design, where the first fix is a move, send facts such as "Goes to sam@example.com. You're both free then. Your 1:1 overlaps the customer review on Thursday at 2 PM."
   - With card_design, where a fix asks the organizer, its text block gives the reason in place of who set the meeting up, such as "You're both free at 3:30 PM, but only Sam can move the meeting."
   - card_design: answers one_by_one, and, with two or three fixes, more with label "View another fix", or "View other fixes" with three, and last_label "Back to first fix". Give each entry:
     - button "Move it", "Send it" where the tap sends the note, "Ask Lena" where it doesn't, or "Decline it", and, where the fix goes to anyone, the clash as line, of 60 characters at most, such as "Your 1:1 overlaps the customer review on Thu at 2 PM."
     - a chart block: shape lane, covering the clash and the new time, each of the two meetings on its own track, one blue and one orange, and the new time as a ghost bar labelled with that time, such as "3:30". Label each meeting's bar with one word, such as "Review" or "1:1", because a short bar cuts off the rest. Where the new time is on another day, or the chart would run more than 5 hours from start to end, leave its bar out, and give the day and time in the text block. A chart covers at least an hour.
     - a text block with who set the meeting up and who's free, such as "You set up this 1:1, and Sam's free at 3:30 PM."
     - where the fix goes to anyone, a note block with lead "Goes to:" and the full address of everyone that fix goes to. For a move, follow the addresses with "The calendar emails them the new time." Where the tap sends a note, follow them with the note's words. For a decline, a proposed time, or an ask of the organizer that the tap doesn't send, give the organizer's address alone.
7. Unless their tap was the go-ahead, ask it for a move with guests: "Should I move the 1:1 to 3:30 PM on Thursday, November 12, and tell sam@example.com?", with "Yes, move it" and "Pick another fix". The calendar's own mail tells the guests. On "Pick another fix", go back to step 4. Where "Find a time" brought you here, the way back is "Pick another time", to step 3 there.
8. For a move, call update_event with eventId, startTime and endTime, and calendarId where "Write to the calendar" says. For a decline, call respond_to_event with eventId and responseStatus declined. For a note to someone, do as "The go-ahead" says.
9. Go on to the next clash with a new card.

## Get a room

For "get a room" or a meeting with no room.

1. Take the meeting they name. With none named, take their next meeting with other people and no room.
2. Read their past three months of events for rooms. A room is a guest whose address ends in resource.calendar.google.com.
3. Add a room that they name, when you can find its address that way.
4. Read each room's calendar for that time, and keep the free ones.
5. When no room is free or known, say so in your report, with no card, and ask them to name one.
6. When they can't change the meeting, as "Write to the calendar" says, say so, and offer a note to its organizer in place of the room.
7. Ask on the card:
   - question: "Which room works?"
   - facts: "Design review, today at 2 PM, 6 people."
   - options: each room's name as the calendar shows it, such as "Juniper".
   - option_descriptions: "Free at 2 PM. You've booked it before."
   - card_design: answers chips, date the meeting's day, answers_heading "Rooms you've booked before". Give each entry button "Book Juniper", with the room's name, and a facts block: title the room's name, aside "Has video" or "No video" with aside_icon video, text such as "Free at 2 PM. You've booked it for this group.", and facts Seats, Floor and Walk. Send only what you read. With no facts, use a text block instead.
8. On their tap, call update_event with the room's address as addedAttendeeEmails, and calendarId where "Write to the calendar" says. In a later session, find that address as step 2 says.
9. Send notificationLevel NONE, because a room needs no mail to the guests.
10. Read the event back. Say it's booked only when the room shows as accepted.

## Triage invites

For "triage my invites", or invites that they haven't answered.

1. Call list_events over the next 14 days. Keep the events whose entry for them still waits on an answer.
2. Take the soonest first, one to a card.
3. Ask on the card:
   - question: "Accept or decline?"
   - facts: "Vendor sync, Tuesday at 11 AM, from Lena. Invite 1 of 5."
   - options: "Accept the vendor sync", "Decline the vendor sync" and, where it fits, "Decline with a note". A label names the invite, because the next card can follow fast. For a meeting that repeats, write "Accept only the November 10 vendor sync" and "Decline only the November 10 vendor sync", with a shorter name where it would pass 40 characters.
   - option_descriptions: "You're optional and there's no agenda" or "You have nothing else then".
   - With card_design, send exactly two options, "Decline the vendor sync" first and "Accept the vendor sync" second, each at most 40 characters. Where "Decline with a note" fits, send the plain card.
   - pick: the number of the one that you'd choose. With card_design, send it, because the tool takes this design only with a pick. That holds over your rule to make no pick on a choice that reaches someone: either answer tells the organizer, but a pick sends nothing by itself, and nothing goes out until they press. Without card_design, your rule on a pick holds, so send no pick, and on a card in the chat give neither button style primary.
   - card_design: answers buttons, date the invite's day. On the entry of your pick, put a note block with lead "Decline it." or "Accept it." and your reason. Give the other entry nothing.
4. On a tap, call respond_to_event with eventId and responseStatus accepted or declined.
5. For a note, ask once more with the organizer's address and the words in facts, and send the words as responseComment.
6. Go on to the next invite with a new card.
7. After the last, tell them how many you answered, such as "Answered all 5 invites." On a card in the chat, that takes the place of your short line. List each invite and its sender's address in your report.

## Protect focus

For "protect my focus", focus time, or a close deadline with no long block in the week.

1. With no length, use 2 hours. With no window, use the next five working days.
2. Find blocks that are free, or that would be once meetings they organize moved.
3. Read the guests' calendars for each move, and keep only new times when those you could read are free.
4. Ask on the card:
   - question: "Which focus time works?"
   - facts: "For the launch doc: 2 hours of focus this week."
   - options: "Thursday 10 AM to 12 PM".
   - option_descriptions: "Nothing moves" or "Moves the eng sync to 9 AM".
   - With card_design, send one block, with facts such as "Goes to sam@example.com and lena@example.com. Moves 2 meetings. Adds focus time Thursday, November 12, 10 AM to 12 PM." and the option "Add focus time".
   - card_design: answers one_by_one. Give the entry button "Add focus time", a chart block and, where something moves, a note block. The chart is shape columns, up to five hours around the block, with two tracks: caption "Thursday now" and caption "With the block". Use quiet for what stays, blue for what moves and solid for the new block, labelled "Focus". The note names each move, such as "Eng sync moves to 9 AM.", with the day where it changes, then says "The calendar emails the new time to everyone invited." Where the note would pass 160 characters, use the button words in "Two taps", and keep only that last sentence.
5. Unless their tap was the go-ahead, ask it when something moves: "Should I move the eng sync to 9 AM on Thursday, November 12, and tell sam@example.com?", with "Yes, move it" and "Pick another block". On "Pick another block", go back to step 2.
6. Call update_event for each move. Then call create_event for the hold, with the summary "Focus" and no guests.

## Two taps

When a card's words don't fit, the first card's button only chooses, so word it so: "Use this time", "Use this fix" or "Use this block". A plain decline keeps "Decline it", a proposed time "Propose it" and a note "Ask Lena". Then ask the go-ahead as "The go-ahead" says. Its card can be answers buttons, with pick 2: "Pick another time" and "Yes, invite them", "Pick another fix" and "Yes, move it", or "Pick another block" and "Yes, move it". Put any line or blocks on the entry of the pick, and give the other entry nothing.

## Never

- Never add an event, or a hold on a time, before the go-ahead that it needs.
- Never move only their own copy of a meeting that someone else organizes.
- Never write "Everyone's free" unless you read every calendar and it shows that.
- Never put an address or an "@" in an option's label, because the iPhone won't send such a tap.
- On a card that isn't the go-ahead, never put an address anywhere but in a "Goes to:" note block. Use people's names.
- Never say what someone else's event is, or what their plans are, on a card, in a reply or in a report. Say only when they are free.
- Never claim a room's seats, floor or walking time unless you read them.

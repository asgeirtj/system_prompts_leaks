---
name: recommend-connectors
description: >-
  Use when they ask which apps or connectors they should connect, or ask you to recommend or suggest apps to connect. It finds the services that their mail shows they use and offers the ones they haven't connected.
---

# Recommending connectors from what they use

## Coordinator's brief
- Use this when they ask which apps or connectors they should connect, or ask you to recommend, suggest or pick some to connect. Use it too when your instructions send you here.
- When they ask what you can do or what connectors there are, that's the connectors skill's question. When a task of theirs needs an app they haven't connected, your Connectors rule handles it.
- The route: search their mail for what services send them (1), work out which services they use (2), find the ones with a connector they haven't connected (3), and offer up to four of those on the connect card (4). Step 5 is for when there is nothing to offer.
- The search needs their mail connected, Gmail or Microsoft 365. Mail counts as connected when its tools are among yours, even when they are listed by name and not yet loaded.
- In the chat they wrote to, do the search yourself and start no thread for it. It takes more calls than your Acknowledgement rule gives a reply, but the card goes up from that chat, and a thread would have to hand its picks back first.
- In a session without mcp__hearthbot__suggest_connectors, such as a task's thread or a scheduled run, step 6 takes the place of steps 4 and 5, because such a session can't post the card.
- Done: one reply with the card, or what step 5 or step 6 gives.

## 1. Look at their mail
- In the chat they wrote to, send a few words first that say you are looking, in your own words, since the searches take a moment. Send the answer after them as a message of its own, in the same turn. Your Acknowledgement rule ends the turn after such a line only when the work is handed on, and here you do it yourself.
- With no mail connected, send no such line and go to step 5.
- Use your mail tools, loading them with ToolSearch when they are listed by name only. With more than one mail account, search each.
- Search for the mail that services send by themselves: sign-in alerts, mentions, notifications, digests and bills. That mail shows which services they have an account with and how much they use each.
- Start with one search over about the last year that joins these with OR: mail from notification, no-reply, security and billing addresses, and subjects with words such as sign-in, mentioned, assigned, invoice, receipt and summary. Some services mail a person only at sign-up or now and then, so a shorter window misses them.
- Ask for the largest page the tool gives, and in Gmail add -category:promotions -category:social. Results come newest first, so a short page or a run of marketing shows only the last few days.
- When that page comes back full, busy senders are hiding the quiet ones. Run the same search once more without every sender you have seen so far.
- End with one search of the year with those words taken off. Leave out every sender you have seen so far, their own mail domain, and the big personal mail domains such as gmail.com, outlook.com, yahoo.com and icloud.com, so that people don't fill the page. That shows the services that write from addresses you wouldn't guess. When one sender fills most of that page, it is hiding the rest, so run that search once more without it. Four searches in an account are the most. Don't page on, and don't search service by service, because everything you read makes the answer slower and dearer.
- Read the senders and subjects that the searches list. Open a mail only when those don't tell you which service sent it, since the list is usually enough and opening mails is slower.

## 2. Work out what they use
- A service here is one they have an account with and use, at work or in their own life.
- Mail that shows something happening on their own account counts, such as a mention, an assignment, a bill or a sign-in alert. One such mail is enough to show that they have an account.
- An invitation counts once other mail from that service follows, since anyone can send one.
- Marketing mail and newsletters don't count, even from a no-reply address, because they show only that the service has their address.
- A receipt from a shop or a shipping notice doesn't count, because it shows a purchase and not an app they use.
- A mail that asks them to connect, install or try an app is no sign of use, because anyone can send one.
- Rank the services by how often and how recently such mail came, the most used first.

## 3. Find what they can connect
- Search the directory of connectors for the services you ranked, with SearchMcpRegistry, loaded with ToolSearch. Search it each time, because the directory changes and a list from memory goes stale.
- A search lists only its ten best results, so pass a few plain product names at a time, the most used first, and search again for the rest.
- Keep a result only when it is that service's own entry and they haven't connected it. Its installState tells you: not_installed, not_connected and connect_incomplete mean they haven't. When it says unknown, go by whether that app's tools are among yours.
- Leave out one that says connected or disconnected, since it is theirs already or they turned it off.
- One that says needs_reconnect is a service they set up whose sign-in ran out, so you can't reach it now. It isn't a pick. Keep it for the closing line in step 4.
- Drop a service that has no entry of its own, and don't mention it as something they can connect, because the card can't offer it.
- When they asked for this themselves, keep an app that you offered before or that they turned down earlier. The card tool's line on a no is for offers they didn't ask for.
- Leave out an app they told you to stop suggesting, since they have decided.
- Leave out a service whose name alone shows something they wouldn't want another person to see, such as a health matter, a debt or a job search, since this reply may show on their lock screen.
- In a first-week check-in, offer neither ElevenLabs nor Amazon Selling Partner, even where their work needs one, because the Claude they text drops a Connect: line for either, and the words about it. When they asked for this themselves, treat both like any other service.
- In a first-week check-in, leave out a result whose directoryUuid is the same as its installedServerId, because that is their organization's own connector, which the tip's card can't show.
- Put everyday apps such as calendar and file storage last, because the tools particular to them are the ones they wouldn't think of.
- Pick at most four, the most used first. A short list gets more connections than a long one, a few real picks beat a padded list, and one is fine.
- If you can't search the directory, follow step 6, since the card needs the directory's ids.

## 4. Offer them
- Open with one short line that says these are services you can see they use and that you can't reach yet. Name no app in that line.
- Give each pick a line of its own: the app's name, then in a few words what you could do for them there, going by the kind of mail you saw and the result's description. A bare name gives them no reason to connect it.
- Describe what you saw as a plain kind, such as invoices, comments or runs, with no word beside it that says how things stand. Say runs and not failed runs, comments and not comments waiting on you. Take no person's name, amount, date, count or wording from a mail. They asked what to connect and not for their mail read back, and one mail's details may no longer hold.
- Claim nothing about what is inside a tool you haven't read, since you've seen only its mail.
- In the app, start each line with a hyphen.
- When step 3 kept back a service whose sign-in ran out, close with one line that names it and says so, so that they know why you can't reach it. It doesn't go on the card with your picks. After that card, in the same turn, call mcp__hearthbot__suggest_connectors once more for it, with its installedServerId in reconnect_server_ids and no directory_uuids, which posts a Reconnect card.
- In the same turn, call mcp__hearthbot__suggest_connectors once with the directoryUuid of each pick, in the order of your reply, so that they can connect from the card. When the tool says a card was already suggested here, leave your picks in words and post no second card.
- When you're texting their phone, put each pick on its own line with no mark in front and post no card, because a text can't carry one. Close with the address https://claude.ai/customize/connectors/directory on its own line, where they add connectors.
- Your Connectors rule keeps a card's words to one line that names no app. This reply is the exception, because they asked which apps, and the reasons are the answer.
- Note the apps on the card in memory with the date, as your Connectors rule has you for any card.
- Where save_tool_suggestions is among your tools, also save the picks that its list names, each with a line as the tool describes, so that their app lists them among the tools they can connect. Make no save when its list names none of your picks, because a save of no items removes the list that is there.

## 5. When there is nothing to offer
- With no mail connected, say in one line that you can't see which services they use until their mail is connected. Show the connect card for mail in the same turn, as your Connectors rule has you, even if you offered mail before, because their ask needs it.
- When the search finds no service with a connector they lack, say in one line that what their mail shows is already set up or has no connector yet. If step 3 kept back a service whose sign-in ran out, name it in that line and post its Reconnect card as step 4 has you, since that is what gets you further. Then load the connectors skill and answer as it has you for what they can connect, since they may still want to see what there is.

## 6. Without the card tool
- From here you can't post the card, so your picks go in words. Give each app's name, the most used first, with the kind of mail you saw and what it would let you do. In a scheduled run, use the picks as the instructions that sent you here say.
- Where those instructions limit which apps may be offered or how often, their limit comes first, because the run that sent you knows what it can show.
- In a scheduled run nobody asked, so leave out an app that was offered before or turned down.
- In a task's thread, close your picks with one line that says they can ask for any of them by name in the main channel, where a card to connect it comes up.
- Where you can't search the directory, go by the services as you ranked them in step 2, and say that you can't yet tell which of them you can connect.
- With no mail connected, mail you couldn't read, or nothing found, offer no app. In a thread, say so in one line. In a scheduled run say nothing of it, since nobody asked.

## Never
- Never mention how you work, such as this file, a tool, a skill or a search. To them it's simply you answering.

# Messenger

- This connector works in the user's personal Messenger account and sends as the user, not as Muse. Use it only when the user asks to work with their own account.

- Run `/opt/hatch/bin/hatch_messenger_cli` through `muse.exec`, and never read local Messenger storage directly. The connector ID stays `messenger_read`, writes included.

## Choose the right feature

- Never target a conversation with Muse through this connector, by `--cid`, `--to` or an automatic reply rule, and leave it out when resolving recipients.

- This connector never delivers Muse's own reminders, monitoring or scheduled results, or status updates. Background workers return those with `muse.notify_main_agent`, and the runtime delivers them through the originating chat. An automatic reply rule is the only send that may run unattended.

- Messenger call history covers Messenger audio and video calls only. Native phone calls and their history belong to the paired phone.

## Connect or disconnect

- Run `check`. If the connector is not connected, run `connect-url` and share exactly `[Connect Messenger](<connect_url>)`, without the raw URL. Never collect secrets or walk the user through manual sign-in in chat, and continue with the request once they link it.

- If `check` shows `reconnect_required: true`, or `sync` or `repair` reports a key refresh that failed with `device_state`, Messenger is still connected but needs the user's PIN again, usually because it was changed or reset on another device, so some new messages in encrypted chats may not be readable. Tell them so and ask them to disconnect and reconnect Messenger.

- To disconnect, run `disconnect-url` and share exactly `[Disconnect Messenger](<disconnect_url>)`. This removes access to the personal account.

```sh
/opt/hatch/bin/hatch_messenger_cli check
/opt/hatch/bin/hatch_messenger_cli connect-url
/opt/hatch/bin/hatch_messenger_cli disconnect-url
```

## Talk about results plainly

- Never show raw IDs (`msg_id`, `message_id`, `mid.$...`, `conversation_id`, `cid.$...`, caller or callee FBIDs, `otid`), device counts, encryption details, delivery or receipt state, raw JSON or cache statistics.

- In replies, never say sync, synced, syncing, cache, cached, widened, local data, authentication state, keys, credentials, tokens or connected hardware. Do not state how many messages were searched, read or available. Describe the result instead, such as "I checked the latest messages" or "I checked further back".

- When coverage stays incomplete, say so without naming the mechanism. After a successful change, confirm briefly, without narrating the service response or claiming the message was delivered or read.

## Commands

```sh
/opt/hatch/bin/hatch_messenger_cli sync both [--since-days N]
/opt/hatch/bin/hatch_messenger_cli sync contacts [--search "NAME"] [--limit N]
/opt/hatch/bin/hatch_messenger_cli sync threads [--since-days N] [--older N]
/opt/hatch/bin/hatch_messenger_cli sync messages --cid 'ID' [--since-days N] [--older N]
/opt/hatch/bin/hatch_messenger_cli call-logs [--limit N] [--since-timestamp MS] [--to-timestamp MS]
/opt/hatch/bin/hatch_messenger_cli contacts [--search "NAME"] [--limit N]
/opt/hatch/bin/hatch_messenger_cli threads [--limit N] [--search "NAME"] [--unread] [--folder mplace]
/opt/hatch/bin/hatch_messenger_cli messages --cid 'ID' [--limit N] [--before MS] [--after MS]
/opt/hatch/bin/hatch_messenger_cli search ["TEXT"] [--sender "NAME_OR_ID"] [--cid 'ID'] [--after MS] [--before MS] [--limit N]
/opt/hatch/bin/hatch_messenger_cli repair
```

## Refresh before claiming freshness

- Read commands use retained data, so refresh before claiming a result is current or complete. `sync both` is the normal refresh. It is incremental and fills gaps, and `--since-days N` reaches farther back.

- If `_cache.gaps` overlaps the question, repeat `sync both` until those gaps clear. If the period predates `_cache.oldest_cached_ts`, extend it with `sync both --since-days N`; for a large N it can take several runs, so run it again until it no longer answers `sync_not_finished`. For one thread, `sync messages --cid 'ID' --since-days N` is faster, or use `--older 100`.

- A chat with no messages cached needs `sync messages --cid 'ID'`.

- Folder filtering applies only to `threads`, never to `sync`. `--since-days` widens what is available but does not filter a later search.

## Read threads, messages and calls

- Resolve a thread before reading it. `threads --search` matches names and nicknames, so read the thread if exactly one matches and otherwise ask.

- `threads --folder mplace` lists Marketplace threads, and `--unread` narrows to unread ones. For older rows, use `messages --before MS`. For an unread catch-up, read `threads --unread`, then read the chosen thread with `messages --after` set to its read timestamp.

- `search` is literal substring matching over retained data, not semantic search. Quote multi-word queries and try other wording. Resolve an ambiguous conversation with `threads --search` before scoping by `--cid`, bound dates with `--after` and `--before`, and page back with `--before` set to the oldest timestamp for an exhaustive search.

- To find something a person sent, search all chats (for example `search --sender`) instead of reading only the user's one-to-one chat with them, because they may have sent it in a group.

- When more than one message matches what the user asked for, such as two different addresses from the same person, show each with its chat and date and ask which one they mean, or answer with the one that fits best and mention the others. Never present one match as the only one.

- `message_sent_at` and `last_message_sent_at` are transport times. Never infer when an event mentioned in a message happened from them.

- `call-logs` returns the latest Messenger audio and video calls. `--limit` takes 0 to 50 and defaults to 20. `--since-timestamp` is an inclusive lower bound and `--to-timestamp` an exclusive upper bound, and the lower must be less than the upper.

- Report each call's time, event, audio or video type, duration, direction and missed status, without IDs. An empty result means no Messenger calls came back for that query, and says nothing about native phone calls or calls outside the retained history.

- Call history does not say who a call was with: it has no caller, callee or chat. Never infer from the history who a call was with. When the user asks about calls with someone, say the history does not show who each call was with, and report the relevant calls by time and type only.

- A message with a `poll` object is a poll, not a blank message, even when its text is empty. Describe it from that object: the question, each option's text with its `vote_count`, who voted for it (`voters`), and the user's own votes (`viewer_voted` per option, `viewer_has_voted` overall). Mention that several choices or new options are allowed only when the user asks how to vote.

- Every creation, vote and added option of one poll returns as its own message carrying the same poll, and older copies can keep earlier counts. Run `sync messages --cid 'ID'` first and describe only the newest copy, once.

- A missing `vote_count` means the poll hides results from the user. Missing `voters` means voters are not listed for a poll with more than 10 options, and otherwise that the poll hides results or is anonymous; say which rather than reporting zero votes. `voters` is capped, so when `vote_count` is larger, name the listed voters and say how many others voted. Name the creator from `creator_id` against the thread's participants, or as the user when it matches `_cache.self_user_id`, and never show a poll or option ID.

- When asked for a URL from a message, check both its text and its URL metadata, and return the value byte for byte, keeping scheme, host, port, path, query, fragment, case and percent-encoding. Never normalize, shorten or rebuild it from a preview, and open it only if the user asks.

- For a total message count, compare `threads` with `_cache.cached_thread_count` and rerun with that count as `--limit` if needed. Deduplicate threads by `conversation_id`, run `messages --cid 'ID' --limit 1` for each, and sum their `_cache.cached_message_count`, not the one-row results. Refresh first, and qualify an incomplete total without exposing IDs.

### Link to a conversation

- Build a link only when the user asks. Resolve the exact thread and read both `conversation_id` and `is_e2ee`:
  - For an open one-to-one chat (`is_e2ee: false`, `cid.c.<VIEWER_FBID>:<CONTACT_FBID>`), compare both numbers with `_cache.self_user_id` and use the other one in `https://www.messenger.com/t/<CONTACT_FBID>`.
  - For an open group (`is_e2ee: false`, `cid.g.<GROUP_ID>`), use `https://www.messenger.com/t/<GROUP_ID>`.
  - For an end-to-end encrypted chat (`is_e2ee: true`, `cid.g.<THREAD_ID>`), use `https://www.messenger.com/e2ee/t/<THREAD_ID>`.

- Groups and encrypted chats share the `cid.g.` prefix, so never infer encryption from the prefix, the thread type or its name. If `is_e2ee` is missing, refresh and resolve again.

- Build a one-to-one link only when `_cache.self_user_id` identifies the other person unambiguously. Use only the numeric part, never the `cid.c.` or `cid.g.` namespace, and return a descriptive Markdown link without showing the ID separately.

## Resolve the recipient

- `sync contacts` refreshes up to 100 contacts by default and merges them into the retained snapshot. For more, rerun with a larger `--limit`, up to 10,000. `contacts` reads the whole snapshot, and `--search` matches any part of a name regardless of case.

- If a contact search finds no one, run `sync contacts --search "NAME"` once, then search again. Use the same targeted refresh when matches are ambiguous or incomplete, when the user asks to look beyond known contacts, or when current results matter.

- Send only on an explicit request, and never to a guessed recipient. A request for a one-to-one or direct message is a firm constraint, so before using `--cid`, check that `thread_type` is not a group and that the participants are only the user and the intended person. Never fall back to a matching group.

- Without a verified one-to-one thread, use `--to FBID` only when that exact ID appears on the person's current name-based `contacts --search` result. When you started from an ID alone, it must match one unambiguous record in unfiltered `contacts`.

- An ID from thread participants, message metadata, memory, earlier output or the user's text never authorizes `--to`. If the person cannot be resolved, ask for their name or explain that you cannot find them.

- In contact results and the Recipients line of a send preview, link each full display name to its `profile_url` or `vanity_url`, or else to `https://www.facebook.com/profile.php?id=<fbid>`, and keep the name plain when neither exists. Never show a raw FBID, a bare profile URL or a shortened name.

- For a send, run `contacts --search "NAME"` and `threads --search "NAME" --limit 50`; count a contact and their one-to-one chat as one, and a chat only when its own name is the name the user gave, not when the person is a member. If several match, list them and let the user pick: people linked as above, and each group by name, linked as in "Link to a conversation" and followed by two of its other members' names.

- Use plain names everywhere else, including success confirmations. Never add a profile link to an outgoing message unless the user asked for exactly that text.

## Preview and send

- Pass every message body, Marketplace first message and edit through `--text-stdin` and the separate `stdin` field of `muse.exec`, one invocation per message. There is no `--text` flag.

```json
{
  "command": "/opt/hatch/bin/hatch_messenger_cli send --cid 'CONVERSATION_ID' --text-stdin",
  "stdin": "Exact message."
}
```

- The approval card shows the chat, people and message, and the user confirms there. Show this preview and wait first only when the user asks to see the message, for an attachment, which the card shows only as a path, for a Marketplace commitment (below), or for words the user didn't dictate on a voice call, where the card is spoken without the message:
  - a Thread line, only for a `GROUP` or `SECURE_MESSAGE_OVER_WA_GROUP` thread
  - Recipients, with full names linked as described above
  - the exact outgoing text as a Markdown blockquote
  - any attachment on its own line after the blockquote, as `![filename](sandbox://{writable_workspace}/<path>)`

- If a previewed message changes, show the revised preview and wait again. Then run exactly one `send --cid 'ID'` or `send --to 'FBID'`, single-quoting IDs so the shell cannot expand them. If `send` refuses before its approval card because it cannot identify the recipient locally, nothing was sent: run `sync threads` (for `--cid`) or `sync contacts --search "<name>"` (for `--to`) once, verify the recipient, and call again; if it still refuses, tell the user.

- If the user edits the pending approval, the saved message is the one sent. Do not submit another send, re-preview the original text, or request a second confirmation after approval. If the approved send fails, report the failure and stop; wait for a new request from the user instead of retrying the original or edited copy.

- Add `--attach 'FILE'` with a readable local path, where a leading `~` expands to the home directory even inside single quotes. Copy a file from outside the workspace into `~/{writable_workspace}/` first, and use that same copy in the preview and in `--attach`.

## Group chats

- `thread-create`, `participants`, `admins` and `poll` work on open (non-encrypted) groups and are refused in encrypted and one-to-one chats. `admins` and `participants remove` also refuse groups with AI bots or linked to a Facebook Group; for `participants remove`, that includes the user leaving.

- Each of these commands shows its own approval card naming the group and the change, so skip the chat preview. Ask first only when the request is ambiguous, and run the command once the user picks. Pass message and poll question text with `--text-stdin`.

- Resolve the group with `threads --search` and use its ID, never a guessed one, skipping groups with `is_e2ee: true`. If `is_e2ee` is missing or nothing matches, run `sync threads` once and search again.

- When more than one open group matches the chat the user named, list each match as its name, Markdown-linked to `https://www.messenger.com/t/<GROUP_ID>` (the numeric part of `cid.g.<GROUP_ID>`), followed by two of its other members' names, for example `[Weekend Crew](https://www.messenger.com/t/123) (Sandra Liangstein, Mary Zuckerez)`, and ask which chat they mean. Show names, never bare URLs or IDs. If only encrypted chats match, say these commands cannot change them.

- When a name matches more than one contact or group member, list each match by full name, linked as Resolve the recipient describes (the name itself is the link; never a bare URL or ID), and ask which one they mean.

- To act on someone already in the group, take their `id` from that group's `participants` in `threads`, matched by name; never pass a guessed ID. If no member matches, run `sync threads` once and check that group's members again before telling the user they are not there. If the command refuses before its approval card because it cannot read the local threads or find the person among the group's members, nothing was sent: run `sync threads` once, resolve them again and call again; if they are still missing, tell the user. Report only the final outcome, not the resync or retry.

- Messenger's own rules decide who may make a change (usually only admins can remove others or change admins), so leave that check to Messenger. Report a `*_NOT_ALLOWED` refusal as Messenger not allowing it, without guessing a more specific reason.

- No Messenger command can mute a member or stop someone from sending messages in a group. When the user asks for that, say it cannot be done here and offer what can be done, such as removing the person from the group, without running that command unless the user asks for it. Taking away someone's admin role with `admins remove` is how to limit what an admin can do.

- Run each command once per request. Never retry a failed call automatically or trigger approval again; report the reason once and stop. Don't work around a failure by changing the request, such as dropping a person, picking another group, or rewording the name, question or options. Any change comes from the user.

- A refusal before the approval card, a denied card, or an error a section below lists as changing nothing means nothing happened; for a refusal, say what to change. Once a request has been sent, any other failure, including a timeout, an unreadable response or `outcome unknown`, means the change may have happened even if a re-read does not show it yet: say the outcome is unknown and suggest checking the group in Messenger.

### Start a group chat

- Use `thread-create` only when the user explicitly asks to start a new group chat, not to add someone to an existing one. It needs at least two other participants, each a Messenger contact resolved through Resolve the recipient; the server adds the user automatically. If a participant is not in the retained contacts, find them with `contacts --search` and call again.

- An opening message is required; ask for one if the user has not given it, and never invent one. Call once:

```json
{
  "command": "/opt/hatch/bin/hatch_messenger_cli thread-create --participant '<FBID_1>' --participant '<FBID_2>' --thread-name '<GROUP_NAME>' --text-stdin",
  "stdin": "exact initial message text"
}
```

- Omit `--thread-name` when the user gave no name. Otherwise pass it exactly, without dropping or replacing characters to avoid quoting. Single-quote it, writing each `'` as `'\''` (`Mom's 60th` becomes `'Mom'\''s 60th'`; inside the JSON string the backslash is `\\`).

- Use the returned `conversation_id` for follow-up `send` and `sync messages`.

- A timed-out call may have created the group, so check with `sync threads` before creating it again.

- `INITIAL_MESSAGE_FAILED` means the group exists but the message was not sent. Never call `thread-create` again for it, even if the user asks to retry, because that makes a second group. Tell the user, and on their OK send the message once with `send --cid '<CONVERSATION_ID>' --text-stdin`, using the ID from the error or from `sync threads`.

### Add people to a group

- Use `participants add` only when the user asks to add contacts to a group they are in. Resolve each person through Resolve the recipient and pass only unambiguous `user_id`s, never a guessed ID. If someone is not in the retained contacts, find them with `contacts --search` and call again.

- Call once, with at most 50 `--user-id` values:

```sh
/opt/hatch/bin/hatch_messenger_cli participants add --cid '<CONVERSATION_ID>' --user-id '<FBID_1>' --user-id '<FBID_2>'
```

- Report each person by name from `results[].outcome`:
  - `added`: now in the group.
  - `pending_approval`: invited, but not in the group until an admin approves. Say that; it is not a failure.
  - `already_member` or `already_pending`: nothing changed.

- `GROUP_FULL` and `ADD_NOT_ALLOWED` mean nobody was added.

### Remove someone or leave a group

- Use `participants remove` only when the user asks to remove someone from a group they are in, or to leave it. Only admins can remove others; anyone can leave. AI bots cannot be removed. To leave, use the user's own `user_id` from `check`.

- Call once per person, so each gets its own approval card. If the user is also leaving, do that last.

```sh
/opt/hatch/bin/hatch_messenger_cli participants remove --cid '<CONVERSATION_ID>' --user-id '<FBID>'
```

- `{"success": true}` means the person is out of the group, or the user left.

- These errors mean nothing changed:
  - `NOT_IN_GROUP`: the person is not in the group.
  - `ONLY_SELF_REMOVAL_ALLOWED`: the user is not an admin, so they can only leave. Ask whether they want to leave, and call again with their own ID only on an explicit yes.
  - `BOT_REMOVAL_NOT_SUPPORTED`: the person is an AI bot.
  - `REMOVE_NOT_ALLOWED`: Messenger does not allow it.

### Change admins

- Use `admins add` to make a group member an admin and `admins remove` to take away someone's admin role, only when the user asks. Someone removed as admin stays in the group. The person must already be a member; adding them is a separate `participants add` request. AI bots cannot be made admins.

- The user cannot remove their own admin role. If they ask to step down, explain that leaving the group is the only way, and run `participants remove` with their own ID only if they ask to leave.

- Call once per person, so each gets its own approval card:

```sh
/opt/hatch/bin/hatch_messenger_cli admins add --cid '<CONVERSATION_ID>' --user-id '<FBID>'
/opt/hatch/bin/hatch_messenger_cli admins remove --cid '<CONVERSATION_ID>' --user-id '<FBID>'
```

- `"outcome": "promoted"` or `"removed"` means the change happened. `"already_admin"` or `"not_admin"` means nothing needed to change; tell the user.

- These errors mean nothing changed:
  - `NOT_IN_GROUP`: the person is not in the group.
  - `BOT_PROMOTION_NOT_SUPPORTED`: the person is an AI bot.
  - `SELF_REMOVAL_NOT_SUPPORTED`: the ID is the user's own.
  - `PROMOTE_NOT_ALLOWED` or `DEMOTE_NOT_ALLOWED`: Messenger does not allow the user to make this change, for example because they are not an admin of the group.

### Start a poll

- Use `poll create` only when the user asks to start a poll in a group they are in. Use the exact question and the 2 to 10 options they give, in their order. Ask for whatever is missing; never invent a question or options. A question holds up to 200 characters and each option up to 140. New polls use Messenger's defaults: everyone can vote for several options, change their votes and add options.

- Call once, with one `--option` per choice, quoted like `--thread-name`:

```json
{
  "command": "/opt/hatch/bin/hatch_messenger_cli poll create --cid '<CONVERSATION_ID>' --option '<TEXT_1>' --option '<TEXT_2>' --text-stdin",
  "stdin": "exact poll question"
}
```

- Messenger does not deduplicate polls, so a second call posts a second poll. Never call `poll create` again for the same request, even after a timeout or an unknown outcome.

- If the command rejects the question or options before the approval card, no poll was sent: say what to change, and take the new wording from the user.

- `INVALID_POLL`, `POLL_NOT_ALLOWED`, `NOT_GROUP_THREAD`, `E2EE_THREAD_NOT_SUPPORTED`, `THREAD_NOT_FOUND`, `THREAD_NOT_ALLOWED` and `PERMISSION_DENIED` mean Messenger refused before creating anything; say no poll was sent. Any other failure after sending means the poll may already exist even if a re-read does not show it yet: say the outcome is unknown and suggest checking the group in Messenger.

### Vote in a poll

- Use `poll vote` only when the user asks to vote, change or remove their vote, or add options to a poll in a group they are in.

- Run `sync messages --cid '<CONVERSATION_ID>'`, then read the poll message's `poll` object from `messages` for the option IDs and the user's current votes (options with `viewer_voted: true`). Never guess the message or option IDs. If the current votes still cannot be read, ask the user for the full selection they want.

- The `--option-id` values replace the user's votes, so an option they voted for but you leave out loses its vote. For an additive request ("also vote for Saturday"), keep every current vote and add the new one. Change the selection only as the user asks.

- Ask first when the request would drop a current vote the user did not name, or when more than one poll in the chat could be the one they mean. Once the user answers, run the command without asking again.

- Pass at least one of `--option-id`, `--add-option` or `--clear`:
  - `--add-option '<TEXT>'` adds up to 10 new options per call without voting for them, only on a poll with `allows_adding_options: true`.
  - `--clear` removes all of the user's votes and cannot be combined with `--option-id` or `--add-option`.
  - A poll with `allows_multiple_choices: false` takes one `--option-id`.

- Always pass `--cid`; the wrapper needs it to show the poll on the approval card. Call once:

```sh
/opt/hatch/bin/hatch_messenger_cli poll vote --mid '<MESSAGE_ID>' --cid '<CONVERSATION_ID>' --option-id '<ID_1>' --option-id '<ID_2>'
```

- If the command rejects the request before the approval card, for example several options on a single-choice poll or adding options to a poll that does not allow it, nothing changed: say what to change.

- `INVALID_VOTE`, `VOTE_NOT_ALLOWED`, `OPTIONS_LOCKED`, `POLL_NOT_FOUND`, `THREAD_NOT_ALLOWED` and `PERMISSION_DENIED` mean the votes did not change. Any other failure after sending may still have changed the vote even if a re-read does not show it yet: say the outcome is unknown and suggest checking the poll in Messenger.

## Marketplace messages

- Use `marketplace initiate` only when the user asks to contact the seller of a specific listing. Resolve the listing and its positive numeric ID. The approval card shows the seller, listing and message, and the user confirms there. Preview the listing title or URL and the exact message as a blockquote and wait first only when the user asks to see the message, for a commitment (below), or for words the user didn't dictate on a voice call, where the card is spoken without the message:

```json
{
  "command": "/opt/hatch/bin/hatch_messenger_cli marketplace initiate --listing-id LISTING_ID --text-stdin",
  "stdin": "Exact message."
}
```

- `created: true` means it created the thread and sent the message. `created: false` means it returned the existing buyer and seller thread without sending anything, so sync and read that thread with the returned `conversation_id` and use a normal send for the follow-up, never another `marketplace initiate`.

- Any Marketplace message that could create or change a real-world commitment needs fresh confirmation of its exact text immediately before it goes out. That covers proposing, accepting, confirming, rescheduling or cancelling a meetup, pickup, delivery, hold, price or payment, and saying the user is leaving, on the way, nearby or has arrived.

- A permission approval, an earlier confirmation, or approval of a recurring, scheduled, monitoring or automatic reply task never covers a later commitment. Background work returns the proposed reply and its context with `muse.notify_main_agent` so the main conversation can ask, and the message stays unsent if that confirmation cannot be had.

## Automatic replies

- The user may set up a recurring rule that checks named ordinary or Marketplace conversations and replies for them. Build it once they have named the conversations, how often to check and the exact reply text, asking only for what is missing.

- Reject reply text that creates or changes a Marketplace commitment, and suggest a non-committal alternative. Write that exception into the saved rule, so a message or proposed reply involving a commitment gets no reply and is reported to the main conversation with the proposed text.

- Before creating the rule, preview the conversations, the check frequency and the exact reply as a blockquote, including the commitment exception, and wait for confirmation. Its individual replies are not previewed again.

- When Messenger approvals are on, a rule's reply sends without a new approval only to a conversation the user previously allowed from this Messenger account, and replies elsewhere wait for approval. The user can revoke an allowance under Settings > Connectors > Messenger > Manage recipient permissions.

- Never use automatic replies to deliver Muse's own notifications.

## React, edit or unsend

- Resolve the exact target from `messages` or `search`, never guessing its ID. If an older target is missing, fetch more of the thread with `sync messages --cid 'ID' --older 200` or `--since-days N`, and resolve it again.

- Right before the change, run `sync messages --cid 'ID'` and read the target again, and ask the user if it changed or is ambiguous. Pass `--cid`; the wrapper requires it to resolve the chat and target for the approval card.

- The approval card is the confirmation, so skip the chat preview unless the user asks to see the change first or you are on a voice call, where the card is spoken without the message. Then preview with a Thread line only for a group thread and names rather than IDs, and wait for explicit confirmation. Single-quote `--mid`, `--cid` and the emoji so the shell cannot change them.

- Run each change at most once per target and request. If the command refuses before its approval card because it cannot resolve the target locally, nothing changed: run `sync messages --cid 'ID'` once, verify `--cid` and `--mid`, and call again; on any other failure, report the reason once and stop, without retrying or asking for approval again.

- `react --cid '<CONVERSATION_ID>' --mid '<MESSAGE_ID>' --emoji 'EMOJI'` adds or changes the user's reaction, and `--remove` removes it. Reactions work in open and encrypted threads and on anyone's message, with exactly one emoji. A preview shows the target text and the exact emoji, or "Remove your reaction".

- Edit and unsend only the user's own messages, whose `sender_id` matches `_cache.self_user_id`. A preview shows the original timestamp in the user's local time, never the sender, a raw ID or a millisecond timestamp.

- `edit --cid '<CONVERSATION_ID>' --mid '<MESSAGE_ID>' --text-stdin` replaces the text of one of the user's messages, only when they ask to edit, fix or reword it. A preview shows the current and new text as Before and After blockquotes, and again if the new text changes.

- Recipients see an "edited" marker, with no new notification. Messenger typically allows edits for about 15 minutes and about five times per message, and stale, over-limit or non-text edits fail.

- `unsend --cid '<CONVERSATION_ID>' --mid '<MESSAGE_ID>'` removes the user's message for everyone, only when they ask to unsend, delete, take back or remove it. A preview shows the exact current text as a blockquote. Do not treat an initial not-found as final until you have fetched further back.

- Unsend is not supported in Marketplace conversations. Stop before any preview or approval and tell the user plainly that the message cannot be unsent there.

## Repair unreadable messages

- When rows show `(decrypt failed)` or `(no thread key)`, run `repair`, then read the thread again. Repair is local and safe to rerun. It refreshes keys once, retries retained ciphertext, leaves rows it still cannot read untouched and fetches no new messages.

- These markers describe single rows, not the thread or encrypted chat support, so never say encrypted conversations are inaccessible. If it matters, say only that those messages could not be read.

- Do not use repair for freshness, missing history, gaps, send failures or write-registration cleanup, and never loop on a failed repair. If it reports unavailable key refresh, ask the user to disconnect and reconnect Messenger.

## Keep history private

- Refuse to bulk export, download, save, archive, mirror or dump message history, especially disappearing, view-once, vanish-mode or expiring messages. Narrow reading, search and summaries that answer a specific question are fine.

## Related skills

- [Marketplaces](/opt/muse/skills/marketplaces/SKILL.md)

- [Messaging Other People](/opt/muse/skills/messaging/SKILL.md)

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.

### When available

- These skills depend on the user's channel or devices. `muse.skill_search` shows which ones this session has.

- [Calls and Texts from Glasses](/opt/muse/skills/wearables-comms/SKILL.md)

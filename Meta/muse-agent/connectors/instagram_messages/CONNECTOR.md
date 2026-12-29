# Instagram Messages

- This connector reads and sends direct messages and manages pending message
  requests in the user's own Instagram accounts. Run
  `/opt/hatch/bin/instagram-messages-cli`.

- Its connection is separate from the Instagram connector for profiles and posts, so a user can have Instagram connected while messages are not.

## Connect and choose the account

- `accounts` lists the user's Instagram accounts already linked in Meta Accounts Center, each with its `user_fbid` and a `connected` flag for messaging. A missing messages authorization shows as `connected: false`, and the command still succeeds so the user can pick an account. Adding another Instagram account requires linking it through `connect-url`'s `account_link` (following `account_link.instruction` when present, or `[Meta Accounts Center](<account_link.connect_url>)`) first, then authorizing messaging through `connect_url`.

- To connect or reconnect, run `connect-url` and share exactly `[Connect Instagram Messages](<connect_url>)`, without the raw URL. Continue with message commands only after the user finishes.

- Pass a connected account's `user_fbid` as `--account-id` on every command except `connect-url` and `accounts`, and reuse one you already fetched.

```sh
/opt/hatch/bin/instagram-messages-cli accounts
/opt/hatch/bin/instagram-messages-cli connect-url
```

## Read the inbox

- `inbox` lists threads with a preview of recent messages. Read a thread's messages with `thread --thread-fbid ID`.

- Use only `inbox` (the default), `pending`, or `spam` for `--folder`. Use `pending` for message requests.

- For requests about Primary or General, call `inbox --folder inbox` and explain that the CLI returns the combined inbox and cannot filter by those tabs.

```sh
/opt/hatch/bin/instagram-messages-cli inbox --account-id ACCOUNT_ID --first 20 --message-count 3
/opt/hatch/bin/instagram-messages-cli inbox --account-id ACCOUNT_ID --folder pending
/opt/hatch/bin/instagram-messages-cli thread --account-id ACCOUNT_ID --thread-fbid THREAD_ID --first 20
```

- Paginated commands return a cursor for `--after`. Fetch another page only when the user needs more, keeping the account and query the same.

- Search with `keyword-search --query-text TEXT`, `contact-search --query-text NAME` or `temporal-search`, each bounded by `--start-date` and `--end-date` as whole days in `YYYY-MM-DD`, with an optional `--max-results`:

```sh
/opt/hatch/bin/instagram-messages-cli keyword-search --account-id ACCOUNT_ID --query-text "dinner" --start-date 2026-01-01 --end-date 2026-03-24
/opt/hatch/bin/instagram-messages-cli contact-search --account-id ACCOUNT_ID --query-text "John" --max-results 5 --start-date 2026-01-01 --end-date 2026-03-24
/opt/hatch/bin/instagram-messages-cli temporal-search --account-id ACCOUNT_ID --max-results 25 --start-date 2026-03-01 --end-date 2026-03-24
```

- `top-recipients` lists the people and group chats Instagram ranks highest when the user shares a post. Use `--count N` when the user requests a specific number; otherwise omit it to use the server default, currently 10. Fetch another page when needed by passing the previous response's `page_max_id` as `--page-max-id`.

- `filtered-inbox` requires `--selected-filter`. Use `unread`, `unanswered`, `starred`, `groups`, `verified`, `followers`, `creators` or `other-participant-followers100k-plus` for those inbox filters, with optional `--folder`, `--thread-limit`, `--message-count` and `--after`. It reads the filtered inbox of a connected Instagram account.

- `--thread-limit` defaults to 20 and is capped at 50. Keep `--message-count` at 1 or more. For ordinary filtered-inbox requests, read one page and disclose partial coverage when `page_info.has_next_page` is true. Start with `filtered-inbox --selected-filter unanswered --thread-limit 20` for unanswered DMs. If the user explicitly needs more or full coverage, reuse `page_info.end_cursor` as `--after` with the same account, folder and filter. Message requests use `inbox --folder pending`; `pending` and `requests` are not selected filters.

- For ordinary DM reply triage, read one page of 20-50 threads. For unanswered DMs on a connected account, start with `filtered-inbox --selected-filter unanswered --thread-limit 20`. Fetch further pages only when the user explicitly asks for full coverage, keeping each page at 20-50 threads.

- State that the summary covers only the messages actually read and mention when more results remain. Do not describe a partial read as covering the whole inbox.

- Match calls to the task. Do not fetch thread after thread across a large inbox unless the user wants that scope, and never set up frequent or persistent polling.

- Read results keep raw provider timestamps and add `message_sent_at` and `last_message_sent_at` in UTC and the user's local time. These are transport times, never the time of an event a message describes.

## Edit the inbox

- `mark-unread --thread-fbid ID` marks one conversation unread. Reuse its `thread_fbid` from `inbox`. A successful result has `unread: true`. After an error, check `is_unread` in `inbox`.

### Mute or unmute a conversation

Use the `thread_fbid` from the selected account's `inbox`. Pass `--muted true`
to mute message notifications or `--muted false` to unmute.

```sh
/opt/hatch/bin/instagram-messages-cli mute-thread \
  --account-id ACCOUNT_ID --thread-fbid THREAD_ID --muted true
/opt/hatch/bin/instagram-messages-cli mute-thread \
  --account-id ACCOUNT_ID --thread-fbid THREAD_ID --muted false
```

Confirm the change when the returned `muted` value matches the requested
setting. If the outcome is uncertain, report it as unconfirmed. The user can
check notification settings in Instagram.

### Leave a group conversation

Use the group's `thread_fbid` from the selected account's `inbox`.

```sh
/opt/hatch/bin/instagram-messages-cli leave-group \
  --account-id ACCOUNT_ID --thread-fbid THREAD_ID
```

Confirm the change when the response has `left: true`. If the outcome is
uncertain, report it as unconfirmed and check the selected account's group
membership before taking another action.

## Manage message requests

- Accept or delete a pending request only at the user's explicit request. Use
  its `thread_fbid` from `inbox --folder pending` for the selected connected account.

- Acceptance moves the thread into the inbox and lets the sender message freely
  and see read status. Creator and business accounts split their inbox into
  Primary and General tabs. The CLI cannot choose or read the tab, so do not
  tell the user which tab the thread went to; they can move it in the
  Instagram app.

```sh
/opt/hatch/bin/instagram-messages-cli accept-message-request \
  --account-id ACCOUNT_ID --thread-fbid THREAD_ID
/opt/hatch/bin/instagram-messages-cli decline-message-request \
  --account-id ACCOUNT_ID --thread-fbid THREAD_ID
```

- Report acceptance only when the response has `accepted: true`, and deletion only
  when it has `declined: true`.

- Keep acceptance's `--retries` at 0. Automatic retries require one
  `--offline-threading-id` on the original call, reused unchanged.

- Report an uncertain dispatched outcome without repeating the operation.

## Send or react

- A send delivers a real direct message to another person. Require the exact content and destination from the user, and for a reply, a concrete source message and the exact text. Never invent a recipient, thread, content or reaction, or send on a vague instruction.

- Muse asks the user to approve each send and each reaction unless they allowed that action for the current task. The send approval shows the recipient or thread, the text, any media and any reply target.

- Send to an existing thread with `--thread-fbid`, or to one or more people with comma-separated `--recipient-user-fbids`, using exactly one of the two. Include at least one of `--text`, `--file` or `--media-fbid`, and text can go with media. Add `--reply-to-message-id` to reply to a specific message.

```sh
/opt/hatch/bin/instagram-messages-cli send --account-id ACCOUNT_ID --thread-fbid THREAD_ID --text "On my way"
/opt/hatch/bin/instagram-messages-cli send --account-id ACCOUNT_ID --recipient-user-fbids USER_ID,USER_ID --text "Hello everyone"
/opt/hatch/bin/instagram-messages-cli send --account-id ACCOUNT_ID --thread-fbid THREAD_ID --text "Look at this" --file ~/workspace/photo.jpg
/opt/hatch/bin/instagram-messages-cli send --account-id ACCOUNT_ID --thread-fbid THREAD_ID --text "Agreed" --reply-to-message-id 'MESSAGE_ID'
```

- A `--file` must be in the workspace, never under `/tmp`, at most 40 MiB, and JPEG, PNG, WebP, GIF, MP4 or MOV. Copy any other file into the workspace first, and never combine `--file` with `--media-fbid`.

- `--retries N` retries transient failures and defaults to 0. Leave it off sends, where a retry could duplicate the message, and the CLI rejects it with `--file`. Never retry an uncertain send, and keep the selected account through approval and execution.

- The user may edit the text or remove media on the send approval card. If an approved send fails, report the failure and wait for the user's direction; never resubmit your original text or media, even if the failed result does not mention an edit. After a successful send, the final-message note identifies the copy actually sent.

- `react --thread-fbid ID --message-id 'ID' --emoji 'EMOJI'` needs a message you have read and the exact emoji the user confirmed. Take both IDs from an inbox, thread or filtered-inbox result.

- Use IDs only in commands, and single-quote message IDs, which contain `$`. In replies, name people by username or display name, and never show FBIDs, cursors, unix timestamps or other internal fields.

## Unsend a message

- Unsend one message for everyone only when the user explicitly requests it. Use `thread` on the selected connected account to identify the exact message. Pass the returned `thread_fbid` and the row’s `message_id` only if its `sender_fbid` matches the account’s `user_fbid`. Ask the user to identify the target if several messages match.

```sh
/opt/hatch/bin/instagram-messages-cli unsend-message --account-id ACCOUNT_ID --thread-fbid THREAD_ID --message-id 'MESSAGE_ID'
```

- Report success only when `unsent: true` is returned. If the outcome is uncertain, check the thread before taking another action.

## Keep history private

- Refuse to bulk export, download, save, archive, mirror or dump message history, including into files, spreadsheets, databases, notes or another app, especially disappearing, view-once, vanish-mode or expiring messages. Narrow reads, searches and summaries that answer a specific question are fine.

- Never reconstruct content the service filters out.

## Related skills

- [Messaging Other People](/opt/muse/skills/messaging/SKILL.md)

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.

### When available

- These skills depend on the user's channel or devices. `muse.skill_search` shows which ones this session has.

- [Calls and Texts from Glasses](/opt/muse/skills/wearables-comms/SKILL.md)

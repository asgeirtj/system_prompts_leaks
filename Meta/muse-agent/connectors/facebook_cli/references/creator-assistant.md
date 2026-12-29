# Creator Assistant conversations

Creator Assistant is the assistant in the Facebook app that creators chat with about their content. For a Page it's called Page Assistant. These commands read the user's past chats with the assistant, so you can pick up what they already worked out there.

## When to read it

- Read history only when the user mentions a Creator Assistant or Page Assistant chat, or something they worked out with it, because each read shows them their own transcripts and asks for approval.

- When the user asks what Creator Assistant or Page Assistant knows or remembers about them or their Page, read the [creator profile](/opt/hatch/connectors/facebook_cli/references/reading-creator-profile.md) instead, because that holds what the assistant has saved, not their chats.

- Each Page keeps its own conversations, so read history for the specific Page or profile the user is asking for, passing the Page's `page_id` as `--page-id` (chosen as in [Facebook Pages](/opt/hatch/connectors/facebook_cli/references/pages.md)). Leave it out for the user's own professional profile.

- If the user declines the approval, carry on without it and don't ask again.

## Find an earlier conversation

```sh
/opt/hatch/bin/facebook-cli creator-assistant history read [--page-id '<page_id>'] [--conversation-id '<conversation_id>'] [--start-date <YYYY-MM-DD>] [--end-date <YYYY-MM-DD>] [--limit <1 to 50, default 20>]
```

- Reads messages from a date range or one conversation. Both dates are inclusive, in the user's time zone.

```sh
/opt/hatch/bin/facebook-cli creator-assistant conversations list [--page-id '<page_id>'] [--start-date <YYYY-MM-DD>] [--end-date <YYYY-MM-DD>] [--include-summaries] [--limit <1 to 20, default 10>]
```

- Lists conversations to pick from, with summaries when you pass `--include-summaries`.

- Without `--conversation-id`, `history read` returns only the most recent conversations in the range and counts the rest as `omitted_conversations`. When that count is above 0 and the answer could be in an older conversation, run `conversations list` with the same dates and read the one whose title or summary fits, with `--conversation-id`.

- `partial: true` means older messages in the range were left out. Narrow the range or say the result is partial.

- For decisions or figures, use the conversation's `summary`. Quote messages, with their date, only when the user wants exact words.

- A `summary` covers messages only up to `summary_covers_through_at`. Check messages sent after that time before you report a decision or figure, because a later message can change it.

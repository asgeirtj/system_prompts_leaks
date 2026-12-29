# Meta AI

- `/opt/hatch/bin/meta-ai` reads Muse's copy of the user's Meta AI chats from the Meta AI app and meta.ai, with their text and files.

- In these chats, `user` turns are the user's and `assistant` turns are Meta AI's, a different assistant from Muse.

## Connect

```text
/opt/hatch/bin/meta-ai status
```

- While Meta AI isn't connected, `status` returns a `connect_url`. When `status` is `unavailable`, open Meta AI links in the browser.

## Search and read

```text
/opt/hatch/bin/meta-ai recall [--query <words>]... [--start <date/time>] [--end <date/time>] [--max <n>]
/opt/hatch/bin/meta-ai read --thread <chat_id> [--after <next_after>]
```

- `recall` matches whole words, so try other words and word forms. Finding nothing doesn't mean the topic never came up. It takes up to four `--query` phrasings.

- `--start` and `--end` limit `recall` to messages sent in that range. They take `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM` in the user's timezone, and an `--end` date includes that whole day. Without `--query`, `recall` lists the chats in the range, newest first.

- `recall` returns up to `--max` chats (10 by default, at most 50), each with up to two matching messages and the other half of each exchange. `meta-ai read` returns one chat oldest first, a page at a time; pass `next_after` as `--after` for the next page. Excerpts cut short in `recall` are usually whole there.

- `meta-ai read --thread` also takes a meta.ai chat link.

- `has_more: true` means there are more chats than the response shows. Search a narrower range to see the rest.

- `caught_up: false` means chats from the last day may be missing or out of date.

- `backfilling: true` means Muse is still copying the user's older chats, so some may be missing for now.

## Files

```text
/opt/hatch/bin/meta-ai media --thread <chat_id> --media <id>
```

- Messages list their images, videos, audio and documents under `media`, each with an `id` and an `origin`: `uploaded` by the user or `generated` with Meta AI's reply. Only opening a file shows what is in it. `media_omitted` counts files Muse can't open.

- `media` saves the file to a `meta_ai/saved/` folder and returns its `path`. Reopening replaces that file.

## Deleting chats and disconnecting

- A chat deleted in Meta AI leaves Muse's copy at the next sync, and disconnecting Meta AI in Settings deletes the whole copy. Saved files stay until the user deletes them.

## Related skills

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.

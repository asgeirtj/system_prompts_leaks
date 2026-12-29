# Apple Music

<!-- main-chat-only:start -->
- Apple Music reaches Muse through the Music app on the user's iPhone. Its commands run on the phone with `device.invoke`. There is no CLI and no account to connect for them, so never ask for the user's Apple ID.
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
- Apple Music reaches Muse through the Music app on the user's iPhone. There is no CLI and no account to connect, so never ask for the user's Apple ID.
<!-- peer-chat-only:end -->

- Use these commands for the user's own Apple Music: what they have been listening to, their library and playlists, building a playlist and playing music on their phone.

## Find the phone

<!-- main-chat-only:start -->
- An iPhone (`platform: ios` in `device.list`) whose `device.describe` lists `music.recently_played` offers these commands.

- A Muse Charm or another device can list its own `music.*` commands. Follow its `device.describe` for those, not this doc.

<!-- main-chat-only:end -->
- When the user asked for Apple Music: if an online iPhone lists no `music.*` commands, or a command fails with `feature_disabled`, Apple Music is turned off or not yet available in the user's Muse app. Say that rather than offering a workaround. If no iPhone is paired, say that Apple Music works through the Muse app on an iPhone.

- When you are only checking which service an unnamed request should use, no paired iPhone, no `music.*` commands or `feature_disabled` means Apple Music is not available here. Use another music connector if one is connected, and leave Apple Music out of the reply. If none is, ask which service they use instead of picking one.

## Choose the command

- `music.status` works before Apple Music access is granted. It reports access, subscription and what the Music app is playing, so when the user names no service, run it to see whether they use Apple Music on this phone.

- `music.recently_played` answers what the user has been listening to, and `music.recommendations` returns Apple Music's personal picks and charts.

- `music.catalog.search` searches the catalog or the user's library, and `music.library.list` pages through the library.

- `music.playlists.get` reads an album, playlist or artist. `music.playlists.edit` creates or changes a playlist, and `music.library.add` adds, favorites or rates an item.

- `music.player.control` plays, queues and controls playback in the phone's Music app, and `music.player.now_playing` reads what it is playing.

- If the user declines a library or playlist change on the phone, treat that as their answer and do not retry.

- On a call, read history, the library and playlists as usual, but do not start Apple Music playback on the iPhone, because only Spotify plays on calls for now.

## Handle access errors

- Scheduled and background work needs Apple Music access granted first. When an access error arrives there, report that the user must allow access in a conversation, and do not retry.

- `permission_not_determined_not_active`, or `apple_music_unavailable` naming `authorization_not_determined`, means the user has not been asked yet and the phone can ask only while Muse is open. In a conversation, ask the user to open Muse on their iPhone and retry once. `permission_prompt_pending` means the prompt is already showing, so ask them to answer it first.

- `permission_denied`, `permission_restricted`, or `apple_music_unavailable` naming `authorization_denied` or `authorization_restricted` means the phone refuses without asking. Tell the user what the error's message says to change; denied or restricted access is changed only by the user, for Muse in the iPhone's Settings app.

- Run `music.status` when a command fails for a token or subscription reason, and tell the user what it reports.

## When the phone is unreachable

- When the phone is `offline` or `disconnected`, ask the user to open Muse on their iPhone, then retry. Do not move the request to the website.

- For listening history, read the newest device-syncs row with source `apple_music` if one exists, as `~/subscriptions/device_syncs/subscription.md` explains. It holds a copy from the last sync, so check its `generated_at` and say how old it is.

- The [Apple Music website](https://music.apple.com/) can find a public link to share. It cannot read the user's account, edit their playlists or play on their phone, so do not offer it as a substitute for those or sign in on it.

## Related skills

- [Music](/opt/muse/skills/music-discovery/SKILL.md)

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.

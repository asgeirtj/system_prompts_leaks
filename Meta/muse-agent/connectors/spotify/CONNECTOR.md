# Spotify

- `/opt/hatch/bin/spotify-api` searches the Spotify catalog, reads and edits the user's library and playlists, and controls playback on their devices. `/opt/hatch/bin/save-to-spotify` manages the shows and episodes the user created with Save to Spotify. Both use the user's one Spotify connection.

- For a spoken request on a call to start music, a podcast, an episode or an audiobook, follow Voice playback below.

## Connect

- Run `spotify-api status` before searching or reading the library. Its `status` is `connected` or `not_connected`. Playback controls and commands that act on the item playing now report `not_connected` themselves, so run them directly.

- When it is not connected, run `spotify-api authorize-url` and share the link as `[Connect to Spotify](<connect_url>)`, with the URL inside the Markdown link. A command that fails as not connected prints a `Connect link:`; share that link the same way instead of running `authorize-url`.

- When the user asks to disconnect, run `spotify-api disconnect`. It removes the connection right away and returns `disconnect_outcome: disconnected`, with no link to share. `spotify-api status` confirms the result.

- `save-to-spotify` has no connect command. When it reports a token or "not connected" error, ask the user to connect Spotify in Settings > Connections > Spotify, then retry.

- Never pass credentials on the command line.

## Search and browse

```text
/opt/hatch/bin/spotify-api search --query "<title>" --artist "<artist>" --search-type TRACKS
/opt/hatch/bin/spotify-api experience --id <spotify_uri_or_name>
/opt/hatch/bin/spotify-api next-page --url <next_url>
```

- `--search-type` takes a comma-separated list of `TRACKS`, `ALBUMS`, `ARTISTS`, `PLAYLISTS`, `EPISODES`, `PODCASTS` and `AUDIOBOOKS`. Search shows with `PODCASTS`, because `SHOWS` is invalid in search.

- For an exact song or album, pass `--query "<title>" --artist "<artist>"`. That keeps a missing original apart from a cover or a similar title.

- Make the first search for an audiobook with `--search-type AUDIOBOOKS`. An untyped search can omit audiobooks even when the account has access to them.

- `experience --id` opens an artist, album, playlist or show page. Use it with a show's URI to list the show's episodes.

- When a response section includes `next`, fetch more with `next-page --url <next>` until `next` is absent or the user has enough. It accepts only `https://partner.spotify.dev` URLs, so pass `next` unchanged and never build one or guess a section ID.

- `search`, `library`, `experience` and `next-page` also take `--language <lang>`, which asks Spotify for results in that language.

- Pull out the items the user needs. Never paste a full response into the reply.

## Library and playlists

```text
/opt/hatch/bin/spotify-api library --filter PLAYLISTS
/opt/hatch/bin/spotify-api save --uri <spotify_uri>
/opt/hatch/bin/spotify-api save --current
/opt/hatch/bin/spotify-api unsave --uri <spotify_uri>
/opt/hatch/bin/spotify-api unsave --current
/opt/hatch/bin/spotify-api unsave --uris <uri1,uri2>
/opt/hatch/bin/spotify-api create-collection --name "<name>" [--add-current]
/opt/hatch/bin/spotify-api add-to-collection --collection-uri <uri> --uris <uri1,uri2>
/opt/hatch/bin/spotify-api add-to-collection --collection-name "<name>" --current
/opt/hatch/bin/spotify-api update-collection --collection-uri <uri> --name "<new name>"
```

- `library --filter` takes `ALBUMS`, `ARTISTS`, `PLAYLISTS`, `EPISODES`, `PODCASTS`, `SHOWS`, `PODCASTS_AND_SHOWS` or `AUDIOBOOKS`. These are content categories, never field names such as `title` or `items`.

- `TRACKS` is rejected as a library filter. Find tracks with an unfiltered `library` call or `search --search-type TRACKS`.

- `save --uri` saves a track, album, artist, show, episode, audiobook or playlist to the library.

- `unsave --uri` removes a saved item from the library, and `unsave --current` removes the item playing now. `unsave --uris` removes up to 50 items in one call, of mixed types. It refuses playlists, and it does not remove an item from a playlist. `unsave --current` reads what is playing without asking for read access. When it returns `read_not_authorized`, run `now-playing` as a separate call, which can ask the user; only after it succeeds, pass its `item.uri` to `unsave --uri`. If `now-playing` is refused too, say that Spotify read access isn't allowed, so what is playing can't be read.

- For the item playing now, such as "like this song" or "add this to my Running playlist", pass `--current`, or `--add-current` to `create-collection`. The command reads what Spotify is playing when it runs, so don't run `now-playing` first. The response names the item and playlist it used.

- `--collection-name` finds one of the user's own playlists by its name, so `library` isn't needed first. Pass the name the user gives, leaving out a trailing "playlist" that only describes it; the lookup already handles a leading "my". When it returns `incomplete`, find the playlist with `library --filter PLAYLISTS` and `next-page`, then pass `--collection-uri`. When it returns `ambiguous`, ask the user which of its `candidates` they mean, then pass that playlist's `--collection-uri` with the same items: the original `--uris`, or the returned `item.uri` as `--uris` in place of `--current`, so a song change in the meantime doesn't add a different track.

- When `create-collection --add-current` returns a `collection` but the add failed, add the returned `item.uri` as `--uris` to that playlist with `--collection-uri`; don't create it again.

- To insert items at a position, add `--position-type BEFORE_UID` or `AFTER_UID` with `--position-uid <uid>` to `add-to-collection`, and pass `--revision-id <rev>` from the latest response.

- `add-to-collection` and `update-collection` can change only private playlists. When either returns `public_playlist_not_editable`, tell the user the playlist is public, so you can't change it. If it is their own playlist, making it private in the Spotify app lets you try again. To try again after an add of the item playing now, pass the returned `item.uri` as `--uris` in place of `--current`, so a song change in the meantime doesn't add a different track. Don't suggest connecting again, because a new connection gets the same permissions. A 403 "Insufficient client scope" from either, without that status, means the connection predates playlist changes: ask the user to connect Spotify again.

## Present results

- Include a Spotify link for every item you mention. Use `spotify_url`, or build `https://open.spotify.com/<type>/<id>` from `spotify_uri`. Name Spotify as the source.

- Mark a title with `[E]` when its `is_explicit` is true.

- Search results include `spotify_search_url`, which opens the same search in Spotify.

- When a requested song or album is not in the results, or its lookup returns `not_found`, say plainly that you could not find it and name what you searched for. Never substitute a cover, tribute, karaoke or similarly named track, never blame the account or suggest reconnecting, and never say Spotify removed the item.

## Voice playback

- Use this section only for a spoken request on a call to start new music, a podcast, an episode or an audiobook. For pause, resume, stop, skip, previous, playback status, volume, transfer, queue, sign-in, search, library or playlist requests, and for anything typed, use the other sections.

- When the device carrying the call lists `music_fulfillment` in its device catalog, follow [wearable playback](references/wearable-playback.md) instead of the rest of this section.

- For a Muse-generated podcast episode on an app call, use Spotify only when its catalog entry has a `spotify_episode_uri`, Spotify is connected, and the caller didn't ask for the Muse app; never upload an episode to play it. Otherwise play it as [Podcast Production](/opt/muse/skills/generate_podcast/SKILL.md) describes. If the caller asked for Spotify and there is no saved URI, say it isn't saved to their Spotify and offer that instead.

<!-- main-chat-only:start -->
- On other calls, including from glasses without `music_fulfillment`, play through Spotify Connect and never send `device.invoke` with `music_fulfillment` to any device.
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
- On other calls, including from glasses without `music_fulfillment`, play through Spotify Connect.
<!-- peer-chat-only:end -->

- If the caller asks for another service or source, such as Apple Music, say that only Spotify plays here for now, offer to play it on Spotify and run no command.

- Find the item with `spotify-api search`, or `spotify-api library` for the caller's own playlists and saved items. Start it with `spotify-api play --context-uri <uri>`. When the caller names a device, add `--target-device-id` with an ID from `spotify-api devices`. "On Spotify" names the service, not a device.

- Spotify's DJ is a playlist titled "DJ". Find and start it like any other playlist, but start only a result titled exactly "DJ". If the lookup finds only playlists with other titles, say DJ was not found, name the closest one, and ask before starting it. When nothing matches, follow Results below.

### Results

- If the lookup returns `not_found`, say the item was not found on Spotify. Play nothing else. A `wearable-play` `not_found` for DJ or the caller's Liked Songs says why in its `message`: relay that instead.

- If Spotify is not connected, follow Connect above.

- If playback fails, report it once. Do not retry on another device or route.

- After successful new playback on a call, do not run `now-playing`. Say what is playing and where in one short sentence, or stay silent if the call already acknowledged the request.

## Other playback controls

```text
/opt/hatch/bin/spotify-api devices
/opt/hatch/bin/spotify-api play --context-uri <uri> --target-device-id <id>
/opt/hatch/bin/spotify-api now-playing
/opt/hatch/bin/spotify-api add-to-queue --query "<title>" [--artist "<artist>"]
```

<!-- main-chat-only:start -->
- Typed requests start playback with `play`, except on a device whose `device.describe` shows `plays_music_itself` (next bullet). `play` also takes `--uid <uid>` to start from one item in the context. Any conversation can use `pause`, `resume`, `skip`, `previous`, `seek --position-ms <ms>`, `seek --offset-ms <ms>` to move from the current position (negative goes back; `no_seek_sent` means its position read failed and nothing moved), `set-playback-options --shuffle` or `--no-shuffle` with `--repeat off|one|all` on the active device, `set-volume --volume-percent <0 to 100>`, `transfer --target-device-id <id>`, `get-queue`, `add-to-queue --item-uri <uri>` and `play --restart-current` to start the album or playlist playing over from its first track on the device playing it (it takes no other option; `no_list_playing` and `first_item_unknown` mean nothing was played). Options left out of `set-playback-options` stay as they are. `add-to-queue --query` finds a song by title and queues Spotify's top match in one step, without a separate `search`; pass `--artist` when the user names one, and name the song from `queued` in the reply.
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
- Typed requests start playback with `play`. `play` also takes `--uid <uid>` to start from one item in the context. Any conversation can use `pause`, `resume`, `skip`, `previous`, `seek --position-ms <ms>`, `seek --offset-ms <ms>` to move from the current position (negative goes back; `no_seek_sent` means its position read failed and nothing moved), `set-playback-options --shuffle` or `--no-shuffle` with `--repeat off|one|all` on the active device, `set-volume --volume-percent <0 to 100>`, `transfer --target-device-id <id>`, `get-queue`, `add-to-queue --item-uri <uri>` and `play --restart-current` to start the album or playlist playing over from its first track on the device playing it (it takes no other option; `no_list_playing` and `first_item_unknown` mean nothing was played). Options left out of `set-playback-options` stay as they are. `add-to-queue --query` finds a song by title and queues Spotify's top match in one step, without a separate `search`; pass `--artist` when the user names one, and name the song from `queued` in the reply.
<!-- peer-chat-only:end -->

<!-- main-chat-only:start -->
- Start new playback on a device whose `device.describe` shows `plays_music_itself` with `device.invoke` `music_fulfillment` instead of `play`, whether the device shows as online or wakeable. That covers the device the user names and, when they name none, the device the music is already playing on. Resolve the item with `spotify-api wearable-play` as [Resolve the item](references/wearable-playback.md#resolve-the-item) describes, and send its `node_command` and `node_params` with `device.invoke`, unchanged. The result names the track, so don't run `now-playing` after it.

<!-- main-chat-only:end -->
- `play` and `add-to-queue` need an active Spotify Connect device. `play`, `set-volume` and `transfer` take `--target-device-id`, so prefer passing it over relying on the active device. Run `devices` immediately before setting `--target-device-id` and use an ID from that response. If the list is empty or the named device is missing, ask the user to choose an available device instead of reusing an old ID.

- `skip`, `previous` and `resume` return the item playing after them, as `playback_state.item` or `now_playing`; after `play`, or when neither is present, read `now-playing`. `restarted_current_item` means `previous` started the same item over. Name the track or episode and its creator when the result gives them, not only the device. New playback on a call follows Voice playback instead.

## Recover from errors

- A successful playback response means the change took effect. The CLI already retries server errors, so report a remaining error once in plain words.

- `set-playback-options` reads playback back after sending and returns `playback_options`, the shuffle (`on` or `off`) and repeat (`off`, `one` or `all`) now in effect, with `confirmed`. Report those without running `now-playing`. When `ok` is true: if `confirmed` is `false`, say which option didn't take; if it is `null`, an option shows `null` because it couldn't be read, so say the change was sent but not verified, not that it failed. When `ok` is false, Spotify refused the change: report that error, and mention any option `playback_options` shows, since one may already have changed. The options are not applied atomically, so before trying again, compare `playback_options` with the request and resend only the options that don't show yet.

- `stale_target_device` and `device_list_unavailable` mean no playback command was sent. Run `devices` and ask the user to choose an available device.

- A result with `previous_command_outcome: unknown` means an earlier command may have worked. Check `now-playing` before doing anything else, and never resend it blindly.

- `not_found` and `not_connected` end that attempt. A timeout can arrive after playback started, so check the result before repeating a command, and never switch devices on the user's behalf.

- When an action is unavailable, point the user to the Spotify app rather than guessing at a workaround.

## Manage Save to Spotify shows and episodes

- Shows and episodes the user created with Save to Spotify are managed only with `save-to-spotify`. `spotify-api`, podcasters.spotify.com and creators.spotify.com cannot manage them. New uploads go through the Podcast Production skill's helper, because the CLI accepts an upload only with the helper's receipt.

```text
/opt/hatch/bin/save-to-spotify --json shows
/opt/hatch/bin/save-to-spotify --json shows get <show-id>
/opt/hatch/bin/save-to-spotify --json episodes --show-id <show-id>
/opt/hatch/bin/save-to-spotify --json episodes status <episode-id> --wait
```

- Put `--json` before the subcommand on every call. `update` and `token` are disabled.

- `shows` is the authoritative list of the user's Save to Spotify shows and also confirms the connection. Match shows and episodes by title, and ask which one the user means when more than one matches.

- `episodes status <episode-id> --wait` waits up to 15 minutes for Spotify to finish processing. `READY` means playable. An episode stuck in `NOT_READY`, or a `503` that never clears, is a delay on Spotify's side. Say it was accepted and is still processing, and check again later.

- If `save-to-spotify` reports that show and episode management is unavailable, explain that directly. Reconnecting will not fix it.

### Delete a show or episode

- To remove one episode, resolve its title and owning show, then run `save-to-spotify --json episodes delete <episode-id> --show-id <show-id>`.

- To remove a whole show, tell the user all of its episodes go with it, then run `save-to-spotify --json shows delete <show-id>`. Do not delete its episodes one by one first.

- A clear request for the exact deletion needs no extra chat confirmation.

- `{"status":"deleted"}` means Spotify accepted the deletion. Check `episodes --show-id` or `shows` every 5 to 10 seconds for up to a minute, and confirm only when the item is gone. If it is still listed, say the deletion was accepted and is still propagating. Never send the delete again.

- Deleting the Spotify copy keeps Muse's local audio and any published RSS feed.

- Refer to shows and episodes by title. Their IDs and `spotify:` URIs are internal handles, so never show them, and do not link to a deleted item.

## Limits

- `home`, `recommendations`, `check-saved`, `section-items`, playlist deletion, changing a public playlist, removing items from a playlist and reordering a playlist are unavailable. Do not promise them.

- `spotify-api` is limited to 300 requests a minute, with bursts of up to 50. Prefer one broad call over many narrow ones.

## Related skills

- [Music](/opt/muse/skills/music-discovery/SKILL.md)

- [Podcast Production](/opt/muse/skills/generate_podcast/SKILL.md)

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.

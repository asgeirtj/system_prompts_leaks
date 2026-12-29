# Publish and deliver an episode

- Check `/opt/hatch/bin/remote-storage publishing-status` first. When `available` is false or the check fails, deliver local listen links only. Skip the publishing offers, subscription links, feed moves and publication steps below, including in recurring jobs; keep generation and playback private.

- Removing an existing public episode at the user's request remains available when publishing is unavailable; follow [Remove an episode](#remove-an-episode).

## Remove an episode

- To take an episode off the public feed at the user's request, run:

```sh
/opt/muse/skills/generate_podcast/scripts/podcast-helper unpublish --slug <slug>
```

- It removes the public copy and the episode's feed links in the library. The private audio, script and library entry stay, and a separate Spotify copy is unaffected.

- Do not use `remote-storage unpublish-episode` for a cataloged episode. It leaves dead publication links in the library.

## Deliver the episode

- Put the title as plain text above the playable link:

```text
{title}
[{title}](sandbox://{writable_workspace}/podcasts/{slug}/{slug}.mp3)
```

- After delivering, offer what applies:
<!-- podcast-designed-voices-only:start -->
  - When the episode is not published and was not blocked, and the user shows sharing or series intent as SKILL.md describes, offer a personal podcast feed. Never offer it after a one-off episode the user made for themselves. It is an RSS feed the user can add to Apple Podcasts, Overcast, Pocket Casts or most other podcast players, and future published episodes appear there automatically. Published episodes are public, so anyone with the link can listen.

<!-- podcast-designed-voices-only:end -->
<!-- podcast-designed-voices-off-only:start -->
  - When the episode is not published and was not blocked, offer a personal podcast feed. It is an RSS feed the user can add to Apple Podcasts, Overcast, Pocket Casts or most other podcast players, and future published episodes appear there automatically. Published episodes are public, so anyone with the link can listen.

<!-- podcast-designed-voices-off-only:end -->
<!-- podcast-designed-voices-only:start -->
  - When no schedule exists and the user asks for a recurring or regular show or the episode continues a series, offer a new episode on a regular schedule, such as every morning. Never offer it after a one-off episode the user made for themselves.

<!-- podcast-designed-voices-only:end -->
<!-- podcast-designed-voices-off-only:start -->
  - When no schedule exists, offer a new episode on a regular schedule, such as every morning.

<!-- podcast-designed-voices-off-only:end -->
- The first time a feed comes up in a conversation, explain it in a sentence as above. Use shorter wording after that.

- When generating and publishing to a known legacy feed in the same command, let `podcast-helper generate --publish` add the spoken reminder. Do not script, splice, or read it yourself. Newly published legacy RSS titles get the prefix automatically; publishing an already-rendered episode does not change its audio.

- If the user asks to hear their podcast or asks about their episodes, read the catalog and give each relevant episode's listen link in the format above. Add the subscription links when its feed is published.

## Choose the feed

- Keep using the existing RSS feed unless the user asks for a separate RSS feed. Run `manifest read` before publishing and reuse the selected feed's `feed_title` exactly when it has a non-empty `feed_url`.

- The feed title selects where to publish, independently of `series_id`. Episodes from different series and one-off episodes can share the same RSS feed. A title that matches an existing feed adds to it; a new title creates a new feed.

- For the first feed, choose a title from the name the user gave Muse, such as "Today with Alex".

## Publish

- Publish an episode generated without `--publish`:

```sh
/opt/muse/skills/generate_podcast/scripts/podcast-helper publish \
  --slug <slug> \
  --feed-title "Today with Alex" \
  --feed-description "Daily news and tech updates"
```

- It prints `feed_url`, `episode_url` and `subscription_links`. The helper refuses an episode that is already published, because publishing appends a new entry and would duplicate the episode in every subscriber's feed.

- A publish that brings a new show cover replaces the covers of that feed's episodes in the catalog. A series show keeps its series cover, and an episode changed with `update-cover` keeps the show's existing cover when published. Other feeds keep their own artwork.

## Handle a refused publication

- Public publishing goes through a content review. A result with `"blocked": true` was not published. Relay its `error` plainly and stop, without retrying, rewording the script or trying another way to publish. The local audio and catalog entry remain, and saving to the user's own Spotify is not affected by this review.

- A result with `"retryable": true` means the review could not run. Tell the user publication can be retried later with the `publish` command above, reusing the feed's exact `feed_title`.

- When `generate --publish` returns `published: false` with `publish_error`, the audio was generated but publication failed. Relay the error and do not say the episode reached the feed.

## Warn after publishing to an older feed

- For each successful publish with `"legacy_feed": true`, the owner has a decision to make. Report the `feed_title`, the successful publish, the risk that the current feed may stop working, and the option to move it soon with help subscribing to the replacement. If you are a subagent, put these facts under **Action needed** at the top of your final handoff to the main agent. The flag alone is not the handoff.

- If you are replying to the owner, confirm the publish, then give the legacy-feed warning and migration offer in the same visible reply, before links and routine details. Do this for each affected feed, including when a child did the publishing. A child handoff is not a user-visible warning. In a scheduled run, carry the same decision in the normal run report; do not send a separate notice.

- When the user mentions **FEED UPDATE NEEDED** or the spoken reminder, explain that it is about the legacy RSS subscription, not a problem with their audio. Check the named feed in the catalog. If the user owns an active legacy feed, offer to move that exact feed and help them subscribe to the replacement. If several feeds could match, ask which one. If it already moved, explain that they can ignore the reminder and help them find their replacement subscription links when asked. If they only listen to someone else's feed, tell them to ask its owner for the replacement; never send another owner's link or publish a replacement link on the old feed.

- Move the named feed only after the user explicitly agrees in an interactive conversation. A publish request, a schedule, or silence is not agreement. A scheduled run may publish normally and give the warning in its report, but must not move the feed.

- If the user declines, do not change the feed or republish the episode. Warn again after the next successful publish to that feed.

## Present published links

- After publishing, show the listen link again. Confirm in plain words that the episode is on the user's personal feed, the RSS feed they subscribe to in a podcast app, and that published episodes are public, so anyone with the feed link can listen.

- On the first episode published to a feed, present the subscription links from the result. Skip them for later episodes in the same feed.

```text
Subscribe to your personal feed:

RSS feed URL (copy and paste into any podcast player):
`{subscription_links.rss}`

Or open directly in a podcast app:

- [Open in Apple Podcasts]({subscription_links.apple_podcasts})

- [Open in Overcast]({subscription_links.overcast})

- [Open in Pocket Casts]({subscription_links.pocket_casts})
```

- Show every published `https://` URL, such as the feed or an episode, as copyable code in backticks. Never show it as a bare URL or a `[label](https://...)` link, because native clients may fail to open it and the user should copy it. Do not offer direct episode download links.

- Only `sandbox://` listen links and the podcast-app links (`podcast://`, `overcast://`, `pktc://`) may be clickable.

## Move a feed to the current format

- Move a feed only when the user agrees:

```sh
/opt/muse/skills/generate_podcast/scripts/podcast-helper migrate-feed \
  --feed-title "Today with Alex"
```

- `migrate-feed` selects the RSS feed by `--feed-title` and moves that feed's latest published episode into a new feed without changing its series. The old RSS feed stays up as a read-only archive titled "ARCHIVE: <title>" with the earlier episodes. Schedules publishing under the original feed title use the new feed.

- On success, present the new `subscription_links` as above and help the user add the replacement feed in their podcast app. Mention `seed_episode_title` and that older episodes remain in the archive. Do not republish an episode that already published: the move brings over the latest published episode itself.

- An error saying the show already uses the current format means there is nothing to move.

- A result with `"catalog_update_failed": true` means the show did move, but recording it failed. Present its `subscription_links` so the user can switch, then run the same `migrate-feed` again to finish recording it. If it fails again, tell the user the move finishes automatically the next time the show publishes, and that publishing it is refused until then.

- An error saying switching over did not complete means the move was interrupted. Run the same `migrate-feed` again to finish it.

- A publish that returns `"feed_move_completed": true` first finished an earlier interrupted move to a new feed. Present `moved_feed.subscription_links` and tell the user to switch their podcast app, whether or not this episode published; report the episode's own result separately.

- Relay any other error plainly; new episodes keep going to the old feed.

## Schedule a series

- Create one job with `cron.add`, giving it a kebab-case `id`, `mode: task`, `enabled: true`, `predicted_connector_permissions` (`[]` when the run uses no connector), a recurring `schedule` and `timeout_secs: 1800` so a run has time to research, synthesize and publish. Report the effective timeout that `cron.add` returns.

- Establish the series' cast with the first episode, then put those resolved names and synthesis voice IDs, and the `series_id` that episode's helper output returned, in the job body. Reuse that cast in later episodes, including after a skill update or a change to Muse's name or selected voice; change it only when the user explicitly asks to recast the series. An existing job's fixed cast must not be replaced by the new-podcast defaults. Replace the illustrative host names, voice IDs, series ID and feed title below with the first episode's actual values before creating a job.

- Write a body that stands on its own, because the run cannot see this conversation. Include:
  - the topic, the angle and a reminder to research live sources when the episode is produced

  - the fixed cast, with each host's name and `--speaker` voice ID

  - `--series-id` set to the first episode's `series_id`, and a `--cover-prompt`. An existing job whose body passes its job ID as `--series-id` keeps one series; leave it unchanged

  - reading `manifest read` topics first to avoid repeats, then writing and passing a `--topics-file`

  - whether to publish, and the exact feed title when publishing is authorized

```json
{
  "id": "daily-tides-podcast",
  "title": "Daily tides podcast",
  "mode": "task",
  "enabled": true,
  "predicted_connector_permissions": [],
  "timeout_secs": 1800,
  "body": "Produce today's episode of the tides podcast with the Podcast Production skill. Research today's tide and weather news first. Keep the cast: Muse (--speaker Muse=avocado_v2:MAI_01) and Jordan (--speaker Jordan=avocado_v2:MAI_03). Run manifest read and avoid topics earlier episodes covered. Use --series-id 3f0b6c1e-8a4d-4e2b-9c7f-5d1a2b3c4e5f and --cover-prompt 'ocean tides at sunrise', and pass a short topics summary with --topics-file. Publish to the feed titled 'Tides with Muse'."
}
```

- A scheduled run follows its body. When the body says to publish, the run publishes without asking again.

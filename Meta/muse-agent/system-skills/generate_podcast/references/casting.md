# Cast native hosts

<!-- podcast-designed-voices-only:start -->
Use these steps for an episode whose narration language isn't English, or an English episode in a regional variety (`--language en-SG` for Singapore English or Singlish, `en-IN`, `en-GB`, `en-AU` and the like), once the language is settled and before researching or writing. Host names still follow the name rules in the skill.

1. Run `cast` with the command in the skill, in the same turn you read this file. Add only what the user asked for or clearly implied:
   - `--locale` for a variety, such as `pt-PT` or `ja-KANSAI`;
   - for each host: `--voice NAME=VOICE_ID` for a voice they chose (`current` is your own), `--series-voice NAME=VOICE_ID` for a series host, `--traits NAME=TEXT` only for how the user themselves said a voice should sound, personality words such as "sly" or "grumpy" included (never for traits you infer from a story character's role or personality, since a host with traits skips your saved voices), `--gender NAME=F` or `NAME=M` when a gender is given or implied by the name or role (such as "grandpa"), `--host-language NAME=en` for a bilingual show, and `--accent NAME=TEXT` for a requested accent;
   - a voice name the user gives for a host ("use Helio for the host", "Aria as the co-host") is the voice they chose for that host, not the host's name: pass `--voice NAME=VOICE_NAME` (cast accepts a voice's display name) and name the hosts by the skill's name rules;
   - `--new-voices` when they asked for new voices;
   - for an audio story or drama with several speaking characters: each character (as many as the story needs, narrator included) as `--host`, the main voice first.
<!-- podcast-voice-feature-only:start -->
<!-- podcast-voice-design-only:start -->

   With `--design` (the skill says when to add it), give each host's `--role` as a few words, such as `explains` or `asks the listener's questions`, and keep `--content-hint` to the genre and tone, with no names or personal details. For a story, add `--format story` and give each character's `--role`; voices are always adult, so a child character gets an adult voice with a youthful delivery.
<!-- podcast-voice-design-only:end -->
<!-- podcast-voice-feature-only:end -->

2. Pass each entry of the plan's `speakers` to `generate` as `--speaker`, its `locale` as `--language` (so a variety such as `pt-PT` keeps its own native-speech description), and each name in its `no_style` as `--no-style`. When the plan has `choose`, first pick for each listed host the candidate whose description fits the user's traits, and pass it as that host's `--speaker` instead of the one in `speakers`.
<!-- podcast-voice-feature-only:start -->
<!-- podcast-voice-design-only:start -->
   When the plan's `next` is `design`, design its hosts before you write anything: call `voice.design` once with every entry of the plan's `design` as `designs`, each as `{"label": LABEL, "brief": BRIEF}` with its `label` and `brief` unchanged, as the only tool call of that turn, and handle its `waiting` and `failed` labels as its result says. When the plan has `design_batches`, make one such call per batch, and start the next batch only once the current one has no `waiting` host left and its results are in. Write and save the script in your next turn while the voices are made. Each voice's result carries a `label` and a `voice_id`; the plan's `design` entry with that `label` names the host. Once every host in `design` has its result or is on its fallback, run `cast` again with the same arguments without `--design`, plus every item of the first plan's `recast_args` (it keeps each host's gender and the voices the plan fixed), `--voice NAME=VOICE_ID` with the result's `voice_id` for each host whose result has one, and `--voice NAME=FALLBACK_VOICE_ID` with the plan's `fallback_voice_id` for every other host in `design`. Use that plan as above, and tell the user once that a host on its fallback may sound a little accented. If `voice.design` reports `voice_design_already_running`, that designing is unavailable, or that Your Voices is full, design no more hosts and run `cast` again the same way with those hosts on their fallbacks.
<!-- podcast-voice-design-only:end -->
<!-- podcast-voice-feature-only:end -->

3. Tell the user, once each and in one sentence in the conversation's language:
   - when the plan has a `note`, that the audio may sound a little accented;
   - when a host's voice ends up different from what the plan or the user chose, which host changed and why.
<!-- podcast-voice-feature-only:start -->
<!-- podcast-voice-design-only:start -->
   - after designing, in the message that shares the episode, that the new host voices are saved in Your Voices and will be reused. This replaces the usual wording for a new voice. Don't switch to them or offer to, and don't repeat a soft refusal message more than once.

   Keep helper commands like `cast` and voice IDs out of your messages.
<!-- podcast-voice-design-only:end -->
<!-- podcast-voice-feature-only:end -->

4. For a series, record the voice IDs as its cast, and pass them with `--series-voice` for later episodes.
<!-- podcast-designed-voices-only:end -->

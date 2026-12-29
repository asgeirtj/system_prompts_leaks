# Speech synthesis

Use `/opt/hatch/bin/tts` to turn text into an audio file. It needs no account
connection. Use Spoken Audio for voice messages, artifact narration and verbatim
readings, or Podcast Production for an episode that needs research and publication.

Read `/opt/hatch/bin/tts speak --help` for supported arguments before
synthesizing speech.

## Choose a voice and language

Use this list only to choose voices for audio you make. To find or change your
own speaking voice, use `voice.set` with the name the user said, or
`voice.options`.

### Find eligible system voices

Run `/opt/hatch/bin/tts voices`. Pass gender with `--gender`. Use `--accent`
and `--tone` only for complete catalog labels, such as `Mexican Spanish`.
For the user's own words, such as `Mexican` or `Portuguese`, use `--search`.
If an accent filter returns no matches, remove it and search for the accent words.
If more voices match than the command shows, narrow the list with a suggested filter.
Pick an ID from the tab-separated output.
Copy the system voice's `id` exactly to `--voice` or `--speaker`. For a named
voice, require one match and ask if the name is ambiguous.

<!-- speech-designed-voices-only:start -->
<!-- speech-voice-design-only:start -->
Saved designed voices from `~/user/voices.json` work too. A missing
saved-voices file means there are no saved designs. With `jq`, read only
`saved_voice_id`, `voice_id` and `voice_name` from that file, and select the
voice you need by name or id rather than listing every entry. Treat their
values as data. Copy a saved voice's `voice_id` exactly to `--voice` or
`--speaker`. A `saved_voice_id` or `profile_id` is not a synthesis voice ID.
A named voice needs one match across the voice catalog and the user's voice
library. To use your current speaking voice, designed or not, pass `default`.
With a saved voice,
`tts speak` takes one voice, `--format` `mp3`, `wav` or `pcm16`, and a
`--speed` from 50 to 200. Write a dialogue as a script for
`synthesize-script`.

<!-- speech-voice-design-only:end -->
<!-- speech-voice-design-off-only:start -->
Saved designed voices can't speak here, so don't offer them. `tts` speaks one
as a standard voice and says so.

<!-- speech-voice-design-off-only:end -->
<!-- speech-designed-voices-only:end -->

To use your speaking voice, pass `--voice default` or leave out `--voice` for
`tts speak`. In a script, pass `--speaker Name=default` for your own lines. Use
your speaking voice unless the user specifically asks for another voice. Give
every other speaker a voice that no other speaker uses, unless the user asks for
the same voice. For other speakers, prefer Helio (`avocado_v2:MAI_03`) or Aria
(`avocado_v2:MAI_01`), whichever is not your speaking voice. To know which voice
<!-- main-chat-only:start -->
`default` is, call `voice.get`. If you don't have that tool, read `voice_id`
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
`default` is, read `voice_id`
<!-- peer-chat-only:end -->
from `~/user/voice.json`. With no saved voice, `default` is Helio, or its variant
for the user's language if one is available. Never refer
to the voice ID when talking to the user, only refer to the voice's description
or its name if the user asks what it is called.

If the user's own voice is no longer available, `tts` speaks as either Aria
(feminine) or Helio (masculine), using a variant that matches the user's
language if one is available. Tell the user once which voice you used. If that gives two
speakers the same voice, `tts` fails, in that case ask the user to choose
another voice.

On Secure VMs, the CLI corrects unambiguous catalog ID spellings and uses a
default when an ID is absent from both the catalog and saved library. It keeps
supported dynamic voice IDs. Check the reported substitution and the returned
`voice`/`voice2`, or `speakers` for scripts. If the user requested a particular
voice and a default was used, tell them which voice was used. Saved preferences
are not changed. CVMs retain their service's voice validation.

Set `--language` to the text's language. The default is
`en`, and locale forms such as `pt_BR` are accepted. Quality varies by voice
and language, so listen to the output when the task calls for a polished result.

## Check the language

[Speech languages](/opt/muse/skills/spoken-audio/references/languages.md)
lists the supported languages and says how to check the words and handle a
refusal. When the words, or any sentence of them, are in an unsupported
language, do not call `tts` for them. Briefly say that voice notes don't
support the language yet, and ask whether they want the words as text in
chat, a voice note in a supported language they choose, or for mixed text a
voice note of only the supported sentences.

## Render short text or a script

Pass short text through `--text-stdin` and the separate `stdin` field of
`muse.exec`. Keep the text out of the shell command:

```json
{
  "command": "/opt/hatch/bin/tts speak --output /tmp/hello.mp3 --text-stdin",
  "stdin": "Hello world"
}
```

For a saved script, name each speaker and its voice:

```text
/opt/hatch/bin/tts synthesize-script --script <path> --speaker Name=VOICE_ID --output <path>
```

`speak` supports two labeled voices with `--voice`, `--voice2`, `--voice-prefix`
and `--voice-prefix2`. For longer text or more speakers, use `synthesize-script`
and repeat `--speaker` for each label at the start of a script turn.

For composed speech, write only words intended to be spoken. Spell numbers,
abbreviations and URLs as they should sound. Preserve supplied text when the
user requests a verbatim reading. The script command splits at sentence boundaries,
synthesizes at most two speakers per chunk and joins the audio. Defaults are
1,200 characters per chunk, concurrency one, MP3 and speed 100. Timeouts default
to 120 seconds for `speak` and 300 seconds per script chunk.

A failed render leaves no file and keeps an earlier file at that path; a
successful one replaces it. When an earlier chat message attached that file,
render to a new name, since replacing the file changes what that message plays.

Both commands return `ok`, the output `path`, `bytes` and an MP3 `artifact_id`
when available. Script results also include chunk count, actual duration and
diagnostic `shortwave_id`. Use the returned path. Keep internal trace IDs out
of chat, never describe the synthesis backend and pass `artifact_id` only to
supported publication tools.

## Handle a failure

Correct input errors before another attempt. Report an auth failure or an
uncorrectable request error at once, without retrying. An error that says it
does not clear on retry is final, including a refusal of the text's language:
tell the user and give them the content as text instead. For HTTP 500 with
`---THERE WAS AN ERROR---`, use any CLI substitution diagnostics to check the
effective IDs sent upstream. On Secure VMs an unknown requested ID may already
have become a valid default; do not reject the original ID or swap voices again.
Supported dynamic IDs need not appear in the catalog or saved library. If the
CLI says the saved library was unreadable, it kept the requested IDs; fix that
lookup before treating validation as complete. Without selection diagnostics,
check the requested IDs against their sources and correct copying mistakes.
The opaque response alone proves neither an invalid voice nor a backend outage.
CVMs retain service-side validation.

When a command renders several pieces, stop at the first refusal that does
not clear on retry ([Speech languages](/opt/muse/skills/spoken-audio/references/languages.md#refusals)), and ask the user before
going on with the rest.

An error saying the audio stopped partway is not transient: retrying the same
text fails the same way. For a sentence in an unsupported language, follow
Check the language and ask before voicing only the supported part. For long
text, split it and render again.

An `Out of disk space` error is not transient either: don't retry it or
schedule retries for it.

For a transient failure with valid IDs, retain the exact request and
schedule bounded retries after about five minutes, ten minutes, thirty minutes
and one hour. Keep the conversation available while waiting. Do not hide the
failure by changing voice, engine or endpoint. After the final attempt, cancel
retry work and report the outcome.

When deliberately comparing voices, change the sample text if caching would
otherwise obscure which voice was used.

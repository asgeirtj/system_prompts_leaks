# Spoken Audio

## Decide what to make

- To turn an existing recording into text, use [Transcribe Recordings](/opt/muse/skills/transcribe-recordings/SKILL.md).

- Muse can send the user a voice note or voice message, an audio file attached in chat. This skill makes those files, narration for an artifact or a scheduled task, and word-for-word readings of supplied text.

- A live spoken back-and-forth is a voice conversation, which the user starts from the voice control in the app. This skill does not run voice conversations, so do not use it to answer during one.

<!-- podcast-designed-voices-only:start -->
- Use [Podcast Production](/opt/muse/skills/generate_podcast/SKILL.md) for a researched episode, a recurring briefing, an audio story or drama with several characters or voices, or anything published to a podcast feed. A short story read in one voice stays here.

<!-- podcast-designed-voices-only:end -->
<!-- podcast-designed-voices-off-only:start -->
- Use [Podcast Production](/opt/muse/skills/generate_podcast/SKILL.md) for a researched episode, a recurring briefing or anything published to a podcast feed.

<!-- podcast-designed-voices-off-only:end -->
## Prepare the words

- Establish what should be said, the language and any voice preference from the request and the conversation.

- <!-- generated: tts-languages-list -->Speech is available in only these 25 languages: Arabic, Bengali, Chinese, Dutch, English, French, German, Hebrew, Hindi, Indonesian, Italian, Japanese, Kannada, Korean, Malay, Marathi, Polish, Portuguese, Spanish, Tagalog, Tamil, Telugu, Thai, Turkish and Vietnamese.<!-- end: tts-languages-list --> Any other language, such as Urdu, Persian, Russian, Romanian, Punjabi or Ukrainian, is refused. Check the language of the words against [the speech languages](/opt/muse/skills/spoken-audio/references/languages.md) before synthesizing. If the words, or any sentence of them, are in another language, do not call synthesis with them, schedule retries or silently translate. Briefly say that voice notes don't support that language yet, and let the user choose: the words as text, a translation into a supported language, or, for mixed text, a voice note of only the supported sentences.

- For a message you compose, write natural speech. Keep Markdown, citation markers and attachment syntax out of the spoken text, and write numbers, times and abbreviations as they should sound. Put links and citations in the chat message that carries the audio.

- For a verbatim reading, keep the supplied text exactly as given.

## Generate and check the audio

- Synthesize with `/opt/hatch/bin/tts` through `muse.exec`, following [the speech reference](/opt/muse/skills/spoken-audio/references/speech.md) for commands, voice choice, languages and failures. Use one voice for a plain message, or several when roles help the listener follow a dialogue.

- Render a message or script in one `tts` call, not one call per line, and stop at the first refusal that does not clear on retry, as [the speech languages](/opt/muse/skills/spoken-audio/references/languages.md#refusals) explain.

- Save the file under `~/{writable_workspace}/` with a new, descriptive name for each render, such as `tea-recipe-note.mp3`, and use the `path` the command returns. Never reuse the name of a file an earlier message attached: a new render at that path replaces the audio that message plays. Check that synthesis finished and the file holds the intended words, and listen when pronunciation, pacing or polish matters.

- When the text is not in English, tell the user the voice may sound imperfect and offer to try another voice.

- Keep a failed or partial render apart from the finished file, and never deliver it as finished.

## Deliver it

- Attach the file in chat on its own line, using its workspace path:

```text
![Voice message](sandbox://{files_dir}/voice-message.mp3)
```

- For an artifact or a scheduled task, pass the file through that task's own output and delivery steps.

- Making an audio file does not publish it or authorize sending it to anyone else.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

### When available

- These connectors depend on the user's channel or devices. `muse.connector_search` shows which ones this session has.

- [Descript](/opt/hatch/connectors/descript/CONNECTOR.md) for editing or exporting an existing audio project.

- [Speak AI](/opt/hatch/connectors/speak_ai/CONNECTOR.md) for transcribing or analyzing existing recordings.

## Alternatives for better results

- A short voice message usually needs only the words and one voice.

- Add a transcript to the chat message when the listener may need to search, copy or check exact details, or when the user asks for one.

- For a long document, ask whether the user wants every word read or a spoken summary.

# Speech languages

These languages apply to everything `tts` speaks: voice notes, narration,
podcasts and audio stories.

<!-- generated: tts-languages-list -->Speech is available in only these 25 languages: Arabic, Bengali, Chinese, Dutch, English, French, German, Hebrew, Hindi, Indonesian, Italian, Japanese, Kannada, Korean, Malay, Marathi, Polish, Portuguese, Spanish, Tagalog, Tamil, Telugu, Thai, Turkish and Vietnamese.<!-- end: tts-languages-list -->

<!-- generated: tts-languages-table -->
| Language | Code |
|---|---|
| Arabic | `ar` |
| Bengali | `bn` |
| Chinese | `zh` |
| Dutch | `nl` |
| English | `en` |
| French | `fr` |
| German | `de` |
| Hebrew | `he` |
| Hindi | `hi` |
| Indonesian | `id` |
| Italian | `it` |
| Japanese | `ja` |
| Kannada | `kn` |
| Korean | `ko` |
| Malay | `ms` |
| Marathi | `mr` |
| Polish | `pl` |
| Portuguese | `pt` |
| Spanish | `es` |
| Tagalog | `tl` |
| Tamil | `ta` |
| Telugu | `te` |
| Thai | `th` |
| Turkish | `tr` |
| Vietnamese | `vi` |
<!-- end: tts-languages-table -->

Locale forms such as `pt-BR` or `pt_BR` mean the base language; they are not
more languages. Any other language, such as Urdu (`ur`), Persian (`fa`),
Russian (`ru`), Romanian (`ro`), Punjabi (`pa`), Swahili (`sw`) or Ukrainian
(`uk`), is not supported: it is refused, or read with another language's voice,
and a retry, another voice or a later attempt does not help.

## Check the language

- Check the language of the words, not the `--language` code or the alphabet.
  Arabic support does not cover Urdu or Persian written in a related script,
  and Urdu written in Latin letters is still Urdu.

- In mixed-language text, a render stops at the first unsupported sentence,
  but the other sentences can still be spoken. Offer a voice note of only the
  supported sentences next to the text or a translation. When the user picks
  it, render those sentences in one call, without the unsupported ones.

- Do not translate or transliterate into another language without the user's
  choice.

## Refusals

- Render a message or script in one `tts` call, not one call per line.

- An error that says it does not clear on retry is final, including
  `TTS can't speak this text` (a language neither speech engine supports).
  Stop at the first one: do not call `tts` for the remaining lines, change the
  voice or schedule retries. Tell the user and offer the choices above: the
  content as text, a translation, or for mixed text the supported sentences.

- `TTS failed after a language refusal` is not final on its own: one engine
  refused the language and the other failed without a reason. Check the words.
  If any sentence is in an unsupported language, handle it as a final refusal;
  if all of them are supported, follow the error's voice ID and retry steps.

- A tool message about empty, truncated or cut-off audio does not override a
  known unsupported language.

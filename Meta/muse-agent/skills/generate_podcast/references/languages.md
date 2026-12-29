# Podcast language support

- Check the intended spoken language before writing a script, generating audio
  or scheduling generation. This applies to explicit language requests, the
  conversation's language when used for narration, existing scripts, and
  recurring episodes. If the intended narration language is unclear, ask.

- Check the language the user wants spoken, not just a supplied language code
  or the script's alphabet. Urdu written in Latin letters is still an Urdu
  narration request; labeling an Urdu script `hi` does not make it Hindi.
  Arabic support does not imply support for Urdu or Persian written in a
  related script. Do not reinterpret an explicit request as another language.

- This reference governs generated podcast audio. Live voice conversation has
  its own language capabilities; neither list establishes the other's support.
  Keep the explanation specific to podcast generation and follow the current
  conversation's response-language rules. A supported podcast language does
  not authorize speaking that language in a live call.

## Supported languages

Podcasts speak the same languages as every other use of `tts`: see
[Speech languages](/opt/muse/skills/spoken-audio/references/languages.md),
which also covers locale forms and examples of unsupported languages. That list
is the available output-language set, not a list of examples. When describing
podcast language options, mention three to five naturally and invite the user
to choose. Give the full list only when explicitly asked for all supported
podcast languages.

## Unsupported language requests and failures

When the requested narration language is unsupported:

- Briefly say that podcast generation in that language is not supported yet.
  Offer three to five supported languages from the list, choosing relevant
  alternatives from the conversation, and ask the user to choose. Give the
  full list only when explicitly requested. Use plain language; backend
  names, codes, and error-byte counts are not useful to them.

- Do not call generation, change the voice or engine, silently translate,
  create a recurring generation job, or schedule a retry. Do not promise that
  waiting will make the language work. A written script in the requested
  language can be offered as an alternative, without presenting it as audio.

- If generation was already attempted, explain the same limitation and stop
  this episode's retries. A tool message about empty/truncated audio, including
  a 26-byte response, may call it transient; that wording does not override a
  known unsupported narration language. Conversely, the byte count alone does
  not prove a language rejection for a supported-language script.

- Generate in a supported language only after the user chooses or has already
  authorized that language. Ordinary supported-language generation and its
  transient-failure retry policy still apply.

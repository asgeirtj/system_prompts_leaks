# Voice catalog

`voice_source.json` is a runtime asset. The voice catalog loader reads it to
support `voice.options` and voice selection. Speech synthesis also uses its
voice identifiers.

It ships from `hatch-skills/runtime-assets` with the other runtime assets and
has no workflow entry. The build installs it at `/opt/hatch/skills/voice-selector`,
where the loader reads it; the agent reads it at
`/opt/muse/assets/voice-selector`.

## Language metadata

`language` records the conditioning prompt's language as an ISO 639-3 code.
The existing English voices use `eng`; the French Canadian conversions use
`fra`; the Mexican Spanish conversions use `spa`. This metadata is separate from the language used to display localized
voice names and descriptions. The loader treats a missing field in an older
catalog asset as `eng`. New catalog entries should record the field explicitly.

## Translator notes

`translator_notes` holds an optional note for a voice's `name`, and for its `description` when the voice has one.
A note joins that field's description for translators, and the field's source hash covers that description, so adding,
changing or removing a note retires the field's published translations in every locale. Keep a note in place after
translators deliver.

## Main, deprecated, and restricted voices

- **Main library:** every catalog entry not on either list below. Ranking,
  automatic picks, and suggestions offer only these voices, plus restricted
  voices for owners who pass `abra_hatch_restricted_voices`.
- **Deprecated** (`hatch-engine/crates/voice/hatch-voice-contracts/src/deprecated_voices.rs`):
  the entry stays in this catalog so stored selections keep their name and
  description. An owner who has had the voice as the active voice keeps it,
  sees it in the catalog, and can choose it again. "Had" means `user/voice.json`
  or a row in the newest 4 MiB of `workspace/voices/.voice_history.jsonl`.
  Nobody else sees it.
- **Restricted** (`hatch-engine/crates/voice/hatch-voice-contracts/src/restricted_voices.rs`):
  hidden and unselectable unless the owner passes `abra_hatch_restricted_voices`.
  A stored restricted voice is replaced by the default voice of its gender
  (the letter beside each ID): Aria for `F`, otherwise Helio.

`avocado_v2:p1a1_short` is restricted by `abra_hatch_restricted_voices`.
Owners outside that GK cannot discover it through onboarding, search,
suggestions or library browsing, or select or synthesize it directly. Its
editorial scores are aesthetics `0.5` and adherence `2.0`; those scores and
its ranking description are not access controls.
Its structured accent and UI accent are `Swiss German`. The localized
accent label is available to eligible owners through the catalog and its
accent filters; those filters are built from the owner-visible catalog.

If a voice lands on the restricted list by mistake, remove it from the list
first. Before each replacement, the daemon appended the replaced `voice_id` and
`voice_name`, the replacement, and the time to the owner's
`workspace/voices/.restricted_voice_reverts.jsonl`. This file has the voice
even when voice history has no earlier row. To restore it, save that
`voice_id` through `POST /api/voice/active-voice` on the owner's VM.

To deprecate or restrict a voice, add its ID to the list. Keep the Cosmos prompt
allowlist (`KEPLER_VQ_V2_VOICES` in
`hatch-engine/crates/voice/hatch-voice/src/realtime/cosmos_provider/voice_spec.rs`) entry, so
stored selections still resolve.

An entry may carry `aesthetics_mean` and `adherence_mean` from expert review,
replacement estimates, or an explicitly assigned editorial score. These are
ranking-only quality signals: the picker uses them
to settle otherwise close, non-contradictory matches. Missing scores are
neutral and do not make an entry unavailable.

## Andrew audit — October 27, 2026

`voice_quality_audit_20261027.json` records the 23 audited low-quality voices
and the requested aesthetics score of 0.55. The 15 retained entries carry
that score and an `aesthetics_mean_note` of `Andrew audit` in the catalog. The other 8 remain excluded from the catalog;
the audit file records evidence and does not register or expose them.

Live Round 12 prompt replacements invalidate previous audio ratings.
Their catalog scores were initially cleared, except for the explicit Andrew
audit override. Subsequent score assignments follow the synchronization policy
below; the prior ratings are not human ratings of the replacement audio.
The sheet and audit notes retain the prior prompt evidence.

## Score synchronization — November 10, 2026

The [Master List](https://docs.google.com/spreadsheets/d/1aONGT0FSwTXmDQHpd2i7VUT77NECjJddqmZhTjNVobU/edit#gid=1342168201)
records the current assigned scores. Synchronize nonblank values by canonical
voice ID, preserving their precision and the explicit 0.55 Andrew audit
aesthetics overrides. Score-only synchronization does not treat a blank cell
as a deletion request; replacing audio still requires explicit invalidation
of its previous ratings before reassessment.

- Recovered campaign scores use matching human-review results for the prompt.
- Live Round 12 replacements use estimates from the prior scored prompt:
  aesthetics is `min(max(base score, 1.0) + 0.11, 2.0)` and adherence is
  `min(base score + 0.11, 2.0)`. Missing base scores default to 1.0 and 1.67,
  respectively. The explicit Andrew audit aesthetics overrides remain at 0.55.
- The November 5 prompt audit assigned adherence 2.0 to the voices covered by
  that audit. This is an editorial confirmation of prompt adherence, not a new
  aggregate of campaign ratings. It supersedes their earlier adherence scores.
- New Gritty Scarf scores of aesthetics 1.0 and adherence 2.0 are editorial
  defaults supplied by Andrew, not new human-review means.

## VD3 additions — October 27, 2026

The 228 `avocado_v2:vd3_*` entries are first-party replacement voices, published
as new voices; their parent entries and persisted selections keep their
existing identifiers. The parents are deprecated. Names, descriptions, and scores come from the
[VD3 sheet](https://docs.google.com/spreadsheets/d/1aONGT0FSwTXmDQHpd2i7VUT77NECjJddqmZhTjNVobU/edit#gid=1732701027).

Their initial quality scores were estimates, not human ratings of the new clips:
aesthetics is `min(max(parent score, 1.0) + 0.11, 2.0)` and adherence is
`min(parent score + 0.11, 2.0)`. Missing parent scores default to 1.0 and
1.67 respectively. The catalog preserves the sheet's current score precision.
The original voices' Andrew audit overrides remain at 0.55.
Subsequent assignments, including the prompt-audit adherence scores, follow the
score synchronization policy above.

Conditioning generation used `tts:tts_rl_vd_trackb_b5g-c3q5cp6m@650` via
`playai.mapper.custom_diffusion_decoder`. Normalized WAVs, VQ prompts, speaker
embeddings, exact generation descriptions, and source checksums are recorded
in `kepler_vq_v2/vd3_round12_manifest_20261027.json`; generation details are in
`kepler_vq_v2/README_VD3_20261027.md` in the `speech_training_v2` bucket.

## Persona onboarding (2026-10-28)

The 12 selected Persona voices use normalized `audio.wav`, `voice.json`, and
`voice.pt` packages under `kepler_vq_v2`. Their names and descriptions come
from the Persona tab and are synchronized to the Master List. Solemn Lantern
and Lilting Ripple remain excluded.

Andrew assigned all 12 catalog scores to aesthetics 1.0 and adherence 2.0;
these values are editorial defaults, not new human annotations. Source audio,
source metadata, generation model where supplied, encoding settings, and
checksums are preserved in the [selection manifest](manifold://speech_training_v2/tree/users/rosenberg/persona_new_three_20261028/persona_onboarding_selection_20261028.json).

## French Canadian conversions — November 11, 2026

The 15 `avocado_v2:*_fr_ca` voices are new entries based on the reviewed
French Canadian conversions in P2599542360. Their parent identities remain
unchanged. Names and descriptions come from the
[fr-CA sheet](https://docs.google.com/spreadsheets/d/1aONGT0FSwTXmDQHpd2i7VUT77NECjJddqmZhTjNVobU/edit#gid=227476259).
All 15 use `language: "fra"`. Andrew assigned aesthetics 1.0 and adherence 2.0
as editorial scores.

Normalized `audio.wav`, `voice.json`, and `voice.pt` packages are published
under their `_fr_ca` directories in `kepler_vq_v2`. Conversion provenance,
parent prompt references, transcripts, review decisions, normalization and
encoding settings, and verified checksums are in the
[batch manifest](manifold://speech_training_v2/tree/users/rosenberg/fr_ca_onboarding_20261110/manifest.json).

## Holiday voice onboarding (2026-12-04)

Sprightly Stocking (`avocado_v2:jolly_elf`) and Hearty Sleigh
(`avocado_v2:jolly_saint`) are public English voices from 1p voice design.
Their aesthetics_mean (1.33) and adherence_mean (2.0) are manually entered
scores from Andrew, not measured campaign means. Names and descriptions
match the master sheet. Packages contain normalized audio.wav, voice.json,
and voice.pt; source checksums and encoding provenance are recorded in
`manifold://speech_training_v2/tree/users/rosenberg/holiday_voices_onboarding_20261201/manifest.json`.

## Mexican Spanish onboarding (2026-12-04)

The 15 `_es_mx` entries are Spanish-language voice conversions, one approved
candidate per original Hatch target voice. The source review sheet marks each
selected clip as good. Their explicit language is `spa` and accent is
`Mexican Spanish`. Names and descriptions come from the finalized es-MX tab
in the canonical voice workbook. The finalized sheet assigns aesthetics
1.0 and adherence 1.5; these are editorial values rather than numerical
campaign averages.

Package provenance and selected review IDs are recorded in
`manifold://speech_training_v2/tree/users/rosenberg/es_mx_voices_onboarding_20261204/manifest.json`.

## Korean onboarding (2026-12-04)

The 16 `_ko_kr` entries are Korean-language voice conversions, one good-rated
candidate per original Hatch target voice (9 masculine, 7 feminine). Their
explicit language is `kor` and accent is `Korean`. UI and ranking descriptions
retain the parent's vocal qualities and demographic suffix, with the accent
adapted to Korean. The names follow the live naming guide. Aesthetics 1.0
and adherence 1.5 are editorial defaults matching this es-MX onboarding,
not numerical campaign averages. The selected Spirited Firecracker conversion
retains a reviewer note about robotic tone audible in parts.

Package provenance, original WAV checksums, selected review IDs, normalization
and encoding settings are recorded in
`manifold://speech_training_v2/tree/users/rosenberg/ko_kr_voices_onboarding_20261204/manifest.json`.

## Portuguese onboarding (2026-12-05)

The 26 Portuguese conversions are new catalog entries: 16 `_pt_pt` voices
with `European Portuguese` accents and 10 `_pt_br` voices with
`Brazilian Portuguese` accents. Both groups use `language: "por"`.
One good-rated candidate is selected per original target per locale.
Names and descriptions match the Portuguese staging tab. Aesthetics 1.0
and adherence 2.0 are editorial defaults supplied by Andrew, not numerical
campaign means. Parent catalog entries and persisted selections are unchanged.

Package provenance, source checksums, normalization and encoding settings,
review IDs, and verified artifacts are recorded in
`manifold://speech_training_v2/tree/users/rosenberg/pt_pt_pt_br_voices_onboarding_20261205/manifest-with-metadata.json`.

## fr-FR onboarding (2026-12-05)

The 11 `_fr_fr` conversions use `language: "fra"` and the `French` accent.
Each is a distinct target with a good native/conversational review. Five bad
and ten unrated candidates are excluded. Aesthetics 1.0 / adherence 2.0 are
editorial defaults; qualitative reviewer notes remain in the staging sheet.
Names are provisional pending native French naming review.

Normalization, source checksums, encoding settings, reviewer notes and all
verified launch artifacts are recorded in
`manifold://speech_training_v2/tree/users/rosenberg/fr_fr_voices_onboarding_20261205/manifest-with-metadata.json`.
One clip required a transient peak limiter to retain loudness without overflow;
the original audio and exact settings are retained in the manifest.

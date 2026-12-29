"""The spoken reminder for new episodes headed to a legacy RSS feed."""

NOTICE_TEXT = (
    "This podcast feed needs to be updated to continue working properly. "
    "Please ask Muse about it. "
    "If you've already migrated your legacy feed, please ignore this message."
)
COMMON_VOICES = (
    "avocado_v2:MAI_01",
    "avocado_v2:MAI_03",
    "avocado_v2:vdc_NOID87",
    "avocado_v2:vdc_2561",
)


def voice_key(voice):
    return voice.strip().rsplit(":", 1)[-1].casefold()


def notice_voice_is_distinct(rendered_speakers, notice_speaker):
    voices = {speaker["name"]: voice_key(speaker["voice_id"]) for speaker in rendered_speakers}
    notice_voice = voices.pop(notice_speaker, None)
    return bool(notice_voice and voices and notice_voice not in voices.values())


def append_legacy_feed_notice(script, speakers, language):
    """Return the spoken script and its extra speaker, or leave them unchanged."""
    if language.replace("_", "-").split("-", 1)[0].lower() != "en":
        return script, speakers
    names = set()
    voices = set()
    for mapping in speakers:
        name, _, voice = mapping.partition("=")
        names.add(name.strip().casefold())
        voices.add(voice_key(voice))
    voice = next((candidate for candidate in COMMON_VOICES if voice_key(candidate) not in voices), None)
    if voice is None:
        return script, speakers
    name = "Muse Feed Notice"
    while name.casefold() in names:
        name += "x"
    return f"{script.rstrip()}\n\n{name}: {NOTICE_TEXT}\n", [*speakers, f"{name}={voice}"]

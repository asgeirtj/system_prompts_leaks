"""Check a podcast script before synthesis: its length and the format problems that would be spoken wrong.

`generate` runs this before rendering, so the agent can write the script once and go straight to
`generate` instead of counting words or re-reading the file in extra turns. A problem stops the render
and comes back as one line; a clean script renders, and the check rides along in the result.

The speaker-tag rules mirror tts-cli's parser (crates/tts-cli/src/chunking.rs `parse_turns`): a turn
starts on a line whose text, after leading whitespace, begins with a mapped name, a colon and a space.
Text before the first turn is dropped, and any other line, including an unmapped "Name: " line, is
spoken as part of the turn before it.
"""

import re
import unicodedata

# Spoken rates of the podcast voices, measured on real renders (script counts over rendered audio
# length; cTTS and Shortwave are within a few percent of each other). English: about 183 words a
# minute (11-19, n=13, 170-199). Japanese, Korean and Chinese: 320, 308 and 268 characters a minute
# (11-27, n=141, 57 and 16). Cantonese and Thai are typical speaking rates, not measured.
WORDS_PER_MINUTE = 180
CHARACTERS_PER_MINUTE = {"ja": 320, "zh": 270, "yue": 250, "ko": 310, "th": 400}
# Around a single target: 80% to 125%. Around a range: 90% of its low end to 110% of its high end.
# Never tighter than 30 seconds either side, so a 1-minute target takes 30 to 90 seconds.
SINGLE_TARGET_BAND = (0.8, 1.25)
RANGE_TARGET_BAND = (0.9, 1.1)
TARGET_FLOOR_MINUTES = 0.5

# A line that looks like "Name: ..." or "Name：...": up to three short words before the colon.
_TAG_LIKE = re.compile(r"^(?P<name>[^\s:：][^:：]{0,39}?)\s*(?P<colon>[:：])(?P<space>\s?)")
_MARKUP = (
    (re.compile(r"\[[^\]]*\]"), "square brackets"),
    (re.compile(r"\*\*|__"), "markdown emphasis"),
    (re.compile(r"^\s*#{1,6}\s"), "a markdown heading"),
    (re.compile(r"^\s*([-*_=])\1{2,}\s*$"), "a separator line"),
    (re.compile(r"https?://\S+"), "a link"),
)


def parse_speakers(mappings):
    """Speaker names from `Name=voice_id` mappings, in order."""
    names = []
    for mapping in mappings or []:
        name = mapping.split("=", 1)[0].strip()
        if name and name not in names:
            names.append(name)
    return names


def parse_target(text):
    """`--minutes` as (low, high) minutes: "6" or "5-8". None when absent."""
    if text is None or not str(text).strip():
        return None
    parts = re.split(r"\s*[-–]\s*", str(text).strip())
    try:
        values = [float(part) for part in parts]
    except ValueError:
        raise ValueError(f'--minutes must be a number of minutes or a range such as "5-8", not "{text}"')
    if len(values) not in (1, 2) or any(value <= 0 for value in values) or values[0] > values[-1]:
        raise ValueError(f'--minutes must be a number of minutes or a range such as "5-8", not "{text}"')
    return values[0], values[-1]


def _tag_name(line):
    """The name in a line that looks like a speaker tag, or None. A name is up to three words, each
    capitalized, or up to twelve characters of a script without case (such as Japanese)."""
    tag = _TAG_LIKE.match(line)
    if not tag:
        return None
    name = tag.group("name").strip()
    words = name.split()
    # A name starts with a letter: "7:30" is a time, not a tag.
    if len(words) > 3 or not name[0].isalpha():
        return None
    if all(word[0].isupper() for word in words):
        return name
    if not any(c.isupper() or c.islower() for c in name) and len(name) <= 12:
        return name
    return None


def _base_language(language):
    return re.split(r"[_-]", (language or "").strip().lower())[0]


# Emoji blocks only: pictographs, symbols and dingbats, and the arrows and stars block. Other
# symbols such as "㎡" or "㎞" are spoken as units and stay.
_EMOJI_RANGES = ((0x1F000, 0x1FAFF), (0x2600, 0x27BF), (0x2B00, 0x2BFF))


def _is_emoji(char):
    code = ord(char)
    return unicodedata.category(char) == "So" and any(low <= code <= high for low, high in _EMOJI_RANGES)


class ScriptRefused(ValueError):
    """The check refused the script; its message is the one-line report."""


def _script(char):
    """The rate a character is counted at: "ko" for Hangul, "ja" for kana, "th" for Thai, "han" for
    Han characters (the episode language decides), or None for text counted in words."""
    code = ord(char)
    if 0xAC00 <= code <= 0xD7AF or 0x1100 <= code <= 0x11FF or 0x3130 <= code <= 0x318F:
        return "ko"
    if 0x3040 <= code <= 0x30FF or 0x31F0 <= code <= 0x31FF or 0xFF66 <= code <= 0xFF9F:
        return "ja"
    if (0x4E00 <= code <= 0x9FFF or 0x3400 <= code <= 0x4DBF or 0xF900 <= code <= 0xFAFF
            or 0x20000 <= code <= 0x3134F or 0x3005 <= code <= 0x3007):
        return "han"
    if 0x0E00 <= code <= 0x0E7F:
        return "th"
    return None


def measure(spoken_text, language):
    """(characters, words, minutes) for the text that will be spoken. Each run of text is counted in
    its own unit, so a script that mixes Japanese and English is measured right: Hangul, kana and
    Thai characters at their language's rate whatever `language` says, Han characters at the
    episode language's rate (Japanese when the text has kana, else Chinese), and the rest in words.
    Other text written without spaces between words is counted in characters."""
    base = _base_language(language)
    scripts = [_script(char) for char in spoken_text]
    han = base if base in ("ja", "zh", "yue") else ("ja" if "ja" in scripts else "zh")
    characters = {}
    rest = []
    for char, script in zip(spoken_text, scripts):
        if script is None:
            rest.append(char)
            continue
        rest.append(" ")
        if char.isalnum():
            rate = han if script == "han" else script
            characters[rate] = characters.get(rate, 0) + 1
    words = [word for word in "".join(rest).split() if any(c.isalnum() for c in word)]
    letters = sum(c.isalnum() for word in words for c in word)
    if words and len(words) * 8 < letters:
        characters[None] = characters.get(None, 0) + letters
        words = []
    minutes = sum(count / CHARACTERS_PER_MINUTE.get(rate, 300) for rate, count in characters.items())
    return sum(characters.values()), len(words), minutes + len(words) / WORDS_PER_MINUTE


def _aim(characters, words, estimate, target, language):
    """The counts the target asks for, in the units counted, so one rewrite lands in range."""
    if estimate:
        counts = ((characters, "characters"), (words, "words"))
        rates = [(count / estimate, unit) for count, unit in counts if count]
    elif _base_language(language) in CHARACTERS_PER_MINUTE:
        rates = [(CHARACTERS_PER_MINUTE[_base_language(language)], "characters")]
    else:
        rates = [(WORDS_PER_MINUTE, "words")]
    low, high = target
    return " and ".join(
        _about(low * rate) + ("" if low == high else f"-{_about(high * rate)}") + f" {unit}"
        for rate, unit in rates
    )


def _about(count):
    return f"{round(count, -1):.0f}" if count >= 10 else f"{max(1, round(count))}"


def check_script(script, speaker_mappings, language=None, minutes=None):
    """Measure the script and list what would be spoken wrong. Returns a dict with `ok`, `count`
    (characters plus words in a mixed script), `unit`, `minutes`, `estimate_ms`, `target`, `reason`,
    `problems` (these stop the render), `notes` (reported only) and `line` (the one-line report)."""
    names = parse_speakers(speaker_mappings)
    target = parse_target(minutes)
    problems = []
    spoken = []
    started = False
    leading = None
    used = set()
    unmapped = {}
    notes = []
    for number, raw in enumerate(script.splitlines(), start=1):
        line = raw.lstrip()
        speaker = next((name for name in names if line.startswith(f"{name}: ")), None)
        if speaker:
            started = True
            used.add(speaker)
            text = line[len(speaker) + 2:]
        else:
            text = line
            name = _tag_name(line)
            if name in names:
                problems.append(f'line {number}: write "{name}: " with an ASCII colon and a space')
            elif not started:
                if line.strip() and leading is None:
                    leading = number
            elif name:
                unmapped.setdefault(name, []).append(number)
        if not text.strip():
            continue
        if started:
            spoken.append(text)
        for pattern, what in _MARKUP:
            if pattern.search(text):
                problems.append(f"line {number}: {what} would be read aloud")
                break
        else:
            if any(_is_emoji(char) for char in text):
                problems.append(f"line {number}: an emoji would be read aloud or dropped")
    # An unmapped "Name: " on two or more lines is a missing --speaker (its lines would be spoken
    # by the host before them, name and all). Once is more likely an ordinary line such as
    # "Remember: ..." or "ポイント：...", so it is reported without stopping the render.
    mapped = ", ".join(names) or "none"
    for name, numbers in unmapped.items():
        where = "line " + str(numbers[0]) if len(numbers) == 1 else "lines " + ", ".join(map(str, numbers))
        if len(numbers) > 1:
            problems.append(f'{where}: "{name}" is not a --speaker (mapped: {mapped})')
        else:
            notes.append(f'{where}: "{name}:" is spoken as part of the turn before it')
    if leading is not None and started:
        problems.insert(0, f"line {leading}: text before the first speaker tag is not spoken")
    if not started:
        mapped = ", ".join(f'"{name}: "' for name in names) or "a mapped name"
        problems.insert(0, f"no line starts with a speaker tag such as {mapped}")

    characters, words, estimate = measure("\n".join(spoken), language)
    if characters and words:
        unit, counted = "characters and words", f"{characters} characters and {words} words"
    else:
        unit = "characters" if characters else "words"
        counted = f"{characters + words} {unit}"
    length = None
    if target and started:
        low, high = target
        band = SINGLE_TARGET_BAND if low == high else RANGE_TARGET_BAND
        wanted = f"{_fmt(low)}" if low == high else f"{_fmt(low)}-{_fmt(high)}"
        if estimate < min(low * band[0], low - TARGET_FLOOR_MINUTES):
            length = "under"
        elif estimate > max(high * band[1], high + TARGET_FLOOR_MINUTES):
            length = "over"
        if length:
            aim = _aim(characters, words, estimate, target, language)
            problems.append(f"{length} the {wanted}-minute target (about {aim})")

    unused = [name for name in names if name not in used]
    summary = f"{counted}, about {estimate:.1f} minutes"
    if target:
        summary += f" (target {_fmt(target[0])}" + (f"-{_fmt(target[1])}" if target[1] != target[0] else "") + ")"
    if problems:
        # Repeated problems of one kind are summarized so the line stays short.
        shown = problems[:6]
        more = f"; and {len(problems) - 6} more" if len(problems) > 6 else ""
        line = f"script check: {summary}; fix: " + "; ".join(shown) + more
    else:
        line = f"script check: {summary}; OK"
    if notes:
        line += "; note: " + "; ".join(notes[:3]) + (f"; and {len(notes) - 3} more" if len(notes) > 3 else "")
    return {
        "ok": not problems,
        "count": characters + words,
        "unit": unit,
        "minutes": round(estimate, 1),
        "estimate_ms": round(estimate * 60_000),
        "target": list(target) if target else None,
        # Why it refused, without the script: under_target, over_target or format.
        "reason": f"{length}_target" if length else "format" if problems else None,
        "problems": problems,
        "notes": notes,
        "unused_speakers": unused,
        "line": line,
    }


def _fmt(value):
    return f"{value:g}"


def telemetry_fields(result, language):
    """The check's content-free numbers for telemetry: the unit counted, the spoken-length estimate,
    the target, the language code and why it refused. Never the script, its names or problem lines."""
    observed = {
        "unit": "mixed" if result["unit"] == "characters and words" else result["unit"],
        "estimate_ms": min(2**32 - 1, result["estimate_ms"]),
    }
    base = _base_language(language)
    if re.fullmatch(r"[a-z]{2,3}", base):
        observed["language"] = base
    if result["target"]:
        low, high = result["target"]
        observed["target_low_ms"] = _milliseconds(low)
        observed["target_high_ms"] = _milliseconds(high)
    if result["reason"]:
        observed["reason"] = result["reason"]
    return observed


def _milliseconds(minutes):
    # The daemon takes 32-bit milliseconds; a target past 71,000 minutes is logged at the cap.
    return min(2**32 - 1, max(0, round(minutes * 60_000)))

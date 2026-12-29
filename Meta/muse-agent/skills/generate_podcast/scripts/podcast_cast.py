"""Cast podcast hosts for a non-English episode.

Catalog voices speak from an English reference sample, so on the cTTS engine
an English voice reading Japanese keeps its English accent. This module picks,
for each host, a voice that is native to the host's language when one is
available. Where voice design is available (``--design``) it otherwise plans a
native design; without it, the voice the skill would use anyway, with a
description that asks it to speak the language like a native speaker
(``style``; ``references/podcast_native_styles.json``). generate sends that
description with the voice on the cTTS route. This module only reads files and
never designs, saves or activates a voice itself.

Per host, the first matching rule wins:

1. ``user``: a voice the user named for this host (``current`` is Muse's voice).
2. ``series``: the series' established voice.
3. A host the user gave another language (``--host-language``, for a bilingual
   show) is planned by these same rules in that language; an English host
   keeps today's English choices.
4. ``current``: Muse's own voice hosts when it is native to the language
   (not when the user asked for new voices or described this host).
5. ``saved``: a saved voice tagged with the language and variety.
6. ``library``: a catalog voice whose conditioning prompt is in the language;
   a host the user described gets candidates to choose from by description.
   With design, a host the user described or gave an accent, and every host
   left after this rule, gets a ``design`` brief instead of the rules below
   (its ``fallback_voice_id`` comes from rules 7 and 8).
7. ``fallback``: a native voice of another variety of the language (Canadian
   French for French). A host the user asked to have an accent (``--accent``)
   gets a library voice with that accent when one exists; an accent no library
   voice has, such as "québécois" for French, is cast as if none was asked.
8. ``styled``: the skill's usual voice, Muse's voice for the main host and the
   podcast shortlist (``references/podcast_preferred_voices.json``) for the
   others, honouring the planned gender. A described host gets candidates among
   the American English library voices.

Every host whose voice doesn't speak its language natively gets ``style``: a
voice the user chose, a series voice, a ``styled`` voice. A host with a
requested accent and the English host of a bilingual show get none, and are
listed in ``no_style`` for generate.

An English episode keeps the skill's existing casting rules, except where the
request names an English variety or accent the library has voices for: a
region in ``--language`` or ``--locale`` (``en-SG`` for Singapore English or
Singlish, ``en-IN``, ``en-GB``, ``en-AU`` and the others in
``references/podcast_english_varieties.json``), or ``--accent`` for a host.
Those hosts get ``variety``: Muse's own voice when it already has that accent,
else the library voices with that accent label, in catalog order. Plain US English, and a region only the UI locale carries, keep
today's rules.

Without design the plan has no design fields at all.
"""

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import unicodedata
from pathlib import Path

# Base language -> (English name, default region, ISO 639-3 codes used by the
# catalog's `language` field). Matches tts-cli's ctts::SUPPORTED_LANGUAGES.
LANGUAGES = {
    "ar": ("Arabic", None, ("ara", "arb")),
    "bn": ("Bengali", "BD", ("ben",)),
    "de": ("German", "DE", ("deu", "ger")),
    "en": ("English", "US", ("eng",)),
    "es": ("Spanish", "MX", ("spa",)),
    "fr": ("French", "FR", ("fra", "fre")),
    "he": ("Hebrew", "IL", ("heb",)),
    "hi": ("Hindi", "IN", ("hin",)),
    "id": ("Indonesian", "ID", ("ind",)),
    "it": ("Italian", "IT", ("ita",)),
    "ja": ("Japanese", "JP", ("jpn",)),
    "kn": ("Kannada", "IN", ("kan",)),
    "ko": ("Korean", "KR", ("kor",)),
    "mr": ("Marathi", "IN", ("mar",)),
    "ms": ("Malay", "MY", ("msa", "zsm")),
    "nl": ("Dutch", "NL", ("nld", "dut")),
    "pl": ("Polish", "PL", ("pol",)),
    "pt": ("Portuguese", "BR", ("por",)),
    "ta": ("Tamil", "IN", ("tam",)),
    "te": ("Telugu", "IN", ("tel",)),
    "th": ("Thai", "TH", ("tha",)),
    "tl": ("Tagalog", "PH", ("tgl", "fil")),
    "tr": ("Turkish", "TR", ("tur",)),
    "vi": ("Vietnamese", "VN", ("vie",)),
    "zh": ("Chinese", "CN", ("zho", "cmn", "chi")),
}

# Other codes for supported languages (old ISO 639-1, ISO 639-3, macrolanguage).
ALIASES = {"fil": "tl", "iw": "he", "in": "id", "cmn": "zh", "zho": "zh", "jpn": "ja", "kor": "ko"}

ISO3_TO_BASE = {iso3: base for base, (_, _, codes) in LANGUAGES.items() for iso3 in codes}

# How the plan names the variety. Keys are (base, region); a missing
# region uses the (base, None) entry or the plain language name.
VARIETY = {
    ("ar", None): "Modern Standard Arabic",
    ("ar", "EG"): "Egyptian Arabic",
    ("ar", "SA"): "Gulf Arabic, as spoken in Saudi Arabia",
    ("ar", "AE"): "Gulf Arabic, as spoken in the Emirates",
    ("ar", "MA"): "Moroccan Arabic",
    ("ar", "LB"): "Levantine Arabic, as spoken in Lebanon",
    ("de", "DE"): "standard German, as spoken in Germany",
    ("de", "AT"): "Austrian German",
    ("de", "CH"): "Swiss Standard German",
    ("es", "MX"): "Mexican Spanish",
    ("es", "ES"): "Castilian Spanish, as spoken in Spain",
    ("es", "AR"): "Rioplatense Spanish, as spoken in Argentina",
    ("es", "CO"): "Colombian Spanish",
    ("es", "US"): "US Latino Spanish",
    ("fr", "FR"): "standard French, as spoken in France",
    ("fr", "CA"): "Quebec French",
    ("fr", "BE"): "Belgian French",
    ("fr", "CH"): "Swiss French",
    ("hi", "IN"): "standard Hindi, as spoken in North India",
    ("ja", "JP"): "standard Tokyo Japanese",
    ("ja", "KANSAI"): "Kansai Japanese (Osaka dialect)",
    ("ko", "KR"): "standard Seoul Korean",
    ("nl", "NL"): "Netherlands Dutch",
    ("nl", "BE"): "Belgian Dutch",
    ("pt", "BR"): "Brazilian Portuguese",
    ("pt", "PT"): "European Portuguese, as spoken in Portugal",
    ("zh", "CN"): "standard Mandarin Chinese (Putonghua)",
    ("zh", "TW"): "Taiwan Mandarin",
    ("zh", "SG"): "Singapore Mandarin",
    ("zh", "HK"): "Cantonese, as spoken in Hong Kong",
}

# Regions that a UI locale carries but that don't name a variety: hatch-i18n
# canonicalizes every Arabic UI to `ar-AR`, which means Arabic, not Argentina.
NO_VARIETY_REGIONS = {("ar", "AR")}

# Catalog native voices have no locale field yet; read the region from the
# accent label until they do.
ACCENT_REGION = {
    "Austrian German": ("de", "AT"),
    "German": ("de", "DE"),
    "French Canadian": ("fr", "CA"),
    "French": ("fr", "FR"),
    "Swiss French": ("fr", "CH"),
    "Mexican Spanish": ("es", "MX"),
    "European Spanish": ("es", "ES"),
    "Brazilian Portuguese": ("pt", "BR"),
    "European Portuguese": ("pt", "PT"),
    "Tamil (India)": ("ta", "IN"),
    "Malay (Malaysia)": ("ms", "MY"),
    "Chinese (China)": ("zh", "CN"),
    "Hindi (India)": ("hi", "IN"),
    "French (France)": ("fr", "FR"),
    "German (Germany)": ("de", "DE"),
    "German (Switzerland)": ("de", "CH"),
    "Dutch (Netherlands)": ("nl", "NL"),
    "Dutch (Belgium)": ("nl", "BE"),
    "Polish (Poland)": ("pl", "PL"),
    "Portuguese (Brazil)": ("pt", "BR"),
    "Portuguese (Portugal)": ("pt", "PT"),
    "Spanish (Spain)": ("es", "ES"),
    "Spanish (Mexico)": ("es", "MX"),
    "Italian (Italy)": ("it", "IT"),
    "Korean (South Korea)": ("ko", "KR"),
    "Malay (Singapore)": ("ms", "SG"),
}

# Writing systems that give a saved voice's preview language away on their
# own. Scripts shared by several languages are left untagged rather than
# guessed: Han alone (zh, kanji-only ja, Cantonese), Arabic script (ar, fa,
# ur), Devanagari (hi, mr), Bengali (bn, as), Cyrillic and Latin.
SCRIPT_LANGUAGES = (
    ("ja", re.compile(r"[぀-ヿ]")),
    ("ko", re.compile(r"[가-힯ᄀ-ᇿ]")),
    ("he", re.compile(r"[֐-׿]")),
    ("th", re.compile(r"[฀-๿]")),
    ("ta", re.compile(r"[஀-௿]")),
    ("te", re.compile(r"[ఀ-౿]")),
    ("kn", re.compile(r"[ಀ-೿]")),
)

MAX_HINT_CHARS = 120
# voice.design's `designs` takes at most 6 voices per call (MAX_CAST_DESIGNS); a larger story cast is
# designed in batches (`design_batches`).
MAX_DESIGNS_PER_CALL = 6
# A voice.design `designs` label: at most 40 characters (MAX_DESIGN_LABEL_CHARS), unique in any case.
MAX_DESIGN_LABEL_CHARS = 40
# Hosts whose voice the recast keeps as this plan gave it. The user's and the series' voices go back as `--voice`
# (their choice, which no exclusion overrides); Muse's current voice and a saved voice the plan picked go back as
# `--keep-voice`, which an exclusion or a refusal does replace.
CHOSEN_SOURCES = ("user", "series")
KEPT_SOURCES = ("current", "saved")

# voice.design refuses a brief over 512 characters (MAX_REQUEST_CHARS); a plan's brief keeps room for the
# sentence that tells apart two otherwise identical briefs.
MAX_BRIEF_CHARS = 512
DISTINCT_SENTENCE = " Voice {n} of the cast, distinct from the others."
BRIEF_CHARS = MAX_BRIEF_CHARS - len(DISTINCT_SENTENCE.format(n=999))
GENDERS = ("F", "M")
# Co-host pitch, by gender. A brief that only asked for "different from the
# other host in pitch" made the rewriter write a mid-high register for 16 of 18
# male co-hosts (median F0 160-290 Hz; Helio reads 126 Hz). Naming the range
# brought them to a 138 Hz median (the audio eval).
CO_HOST_VOICE = {
    "M": "Low to mid pitch with a fuller, relaxed voice.",
    "F": "Mid pitch, bright and clear.",
}
# A third or later voice of the same gender (a story cast) needs its own range, or the designs come
# out alike. These later ranges haven't been through the audio eval yet.
MORE_VOICES = {
    "M": ("Deep, low pitch with a slower, resonant delivery.", "Mid to high pitch, light and quick.",
          "Mid pitch with a slightly husky texture and a steady, measured pace."),
    "F": ("Low, warm alto with a calm delivery.", "High, light pitch with a lively delivery.",
          "Mid to low pitch with a soft, slightly husky texture and an unhurried pace."),
    None: ("Low pitch with a calm, unhurried delivery.", "High, light pitch with a lively delivery.",
           "Mid pitch with a steady, measured pace."),
}
# Past the four ranges, each further round of same-gender voices adds a texture, so any cast size
# gets distinct briefs (the plan's distinguishing sentence covers anything beyond).
TEXTURES = ("a crisp, precise articulation", "a gravelly edge", "a soft, breathy quality",
            "a bright, slightly nasal edge", "a rich, rounded resonance", "a gentle, slightly raspy warmth")


def pitch_sentence(gender, same_gender_before):
    """The pitch sentence for a co-host: the measured co-host range first, then the later ranges, then
    each range again with a texture."""
    ranges = (CO_HOST_VOICE.get(gender, "Sounds clearly different from the other voices."),
              *MORE_VOICES.get(gender, MORE_VOICES[None]))
    base = ranges[same_gender_before % len(ranges)]
    round_ = same_gender_before // len(ranges)
    if round_ == 0:
        return base
    return f"{base.rstrip('.')}, with {TEXTURES[(round_ - 1) % len(TEXTURES)]}."
FORMATS = ("podcast", "story")
# Voices are always adult. A child or teen character in a story is voiced by an adult, so no brief asks for
# a child's voice: the rewriter would answer with a soft refusal, and a chat-level rule may refuse the
# request. The list covers child, teen and age-under-18 words in the cast languages; the rewriter still
# keeps any voice adult as the backstop.
_UNDER_18 = r"(?<!\d)(?:[1-9]|1[0-7])"
_SPELLED_UNDER_18 = (r"(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen"
                     r"|sixteen|seventeen)")
CHILD_TERMS = re.compile(
    # English
    r"\b(?:child|children|kids?|boys?|girls?|baby|babies|toddlers?|infants?|youngsters?|tweens?"
    r"|teens?|teenagers?|teenaged?|adolescents?|schoolgirls?|schoolboys?|schoolchild(?:ren)?"
    r"|little (?:sister|brother|one)s?|preteens?|pre-teens?|(?:high|middle|grade) ?schoolers?"
    r"|(?:\d{1,2}(?:st|nd|rd|th)|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh"
    r"|twelfth)[ -]graders?|minors?(?! (?:character|role|part|figure|league|key|chord|detail|villain|god|noble"
    r"|official|player|planet|scale|change|injury|issue|problem)s?\b))\b"
    rf"|{_UNDER_18}(?:\s*|-)(?:years?|yrs?)(?:\s*|-)old\b|\baged\s+{_UNDER_18}\b|{_UNDER_18}\s*yo\b"
    rf"|(?<![\w-])(?<!ty )(?<!ty-){_SPELLED_UNDER_18}[ -]years?[ -]old\b"
    # French
    r"|\b(?:enfants?|garçons?|garçonnet|fillettes?|bébés?|gamin(?:e|s|es)?|ados?|adolescentes?"
    r"|écoli(?:er|ère)s?|petite fille|petit garçon)\b"
    rf"|{_UNDER_18}\s*ans\b"
    # Spanish and Portuguese
    r"|\b(?:niñ[oa]s?|nen[ea]s?|chiquill[oa]s?|colegial(?:a|es|as)?|crianças?|menin[oa]s?|garot[oa]s?)\b"
    rf"|{_UNDER_18}\s*(?:años|anos)\b"
    # German (Kind, Junge: see CHILD_TERMS_CASED)
    r"|\b(?:mädchen|jugendliche[nr]?|schulmädchen|schuljunge|kleinkind(?:er)?)\b"
    rf"|{_UNDER_18}\s*(?:jahre alt|-?jährig\w*)"
    # Italian
    r"|\b(?:bambin[oaie]|bimb[oaie]|ragazzin[oaie]|fanciull[oaie])\b"
    rf"|{_UNDER_18}\s*anni\b"
    # Russian
    r"|\b(?:ребён\w*|ребен\w*|дети|детей|детям|детьми|детях|девочк\w*|мальчик\w*|мальчишк\w*"
    r"|школьни\w*|подрост\w*|малыш\w*)\b"
    rf"|{_UNDER_18}\s*(?:лет|года?)\b|{_UNDER_18}-летн\w*"
    # Vietnamese
    r"|\b(?:đứa trẻ|trẻ em|trẻ con|bé gái|bé trai|cậu bé|cô bé|em bé|thiếu niên)\b"
    rf"|{_UNDER_18}\s*tuổi\b"
    # Japanese and Chinese
    r"|子供|子ども|こども|男の子|女の子|少年|少女|赤ちゃん|幼児|小学生|中学生|高校生|女子高生|男子高校生"
    r"|小孩|孩子|男孩|女孩|儿童|兒童|小朋友|宝宝|寶寶|婴儿|嬰兒|青少年|小學生|中學生"
    rf"|{_UNDER_18}\s*(?:歳|才|岁|歲)"
    # Korean: 아이 only as a word (not 아이디어 or 아이돌)
    r"|어린이|소년|소녀|아기|꼬마|청소년|초등학생|중학생|고등학생|(?<![가-힣])어린(?![가-힣])"
    r"|(?<![가-힣])아이(?:들)?(?:가|는|을|를|의|와|과|도|로|이)?(?![가-힣])"
    rf"|{_UNDER_18}\s*(?:살|세)(?![가-힣])"
    # Thai
    r"|เด็ก|วัยรุ่น|ทารก|\d+\s*ขวบ"
    # Hindi
    r"|बच्चा|बच्ची|बच्चे|बच्चों|लड़का|लड़की|बालक|बालिका|टीनएज|शिशु|छोटी बहन|छोटा भाई"
    rf"|{_UNDER_18}\s*(?:साल|वर्ष)\s*(?:का|की|के)",
    re.IGNORECASE,
)
# German nouns are capitalized, and lower-case "kind" / "junge" are an English word and an adjective.
CHILD_TERMS_CASED = re.compile(
    r"\b(?:ein|das|dem|des|kleines|als)\s+Kind\b|\bKinder\b|\bKindes\b"
    r"|\b(?:ein|der|den|dem|kleiner|als)\s+Jungen?\b"
)


# A role that names an adult occupation ("teen advice columnist", "children's book author") is an adult role
# even when it mentions a child. A possessive or "of / for" child word is about someone else ("the girl's
# grandfather", "father of two kids", "hosts a kids' show"), unless what it owns is a voice ("a girl's voice"
# asks for a child's voice). Family words, "host", "man" and "woman" don't count: "a teen co-host" or "a girl
# and her mother" still name a young character.
ADULT_NOUNS = re.compile(
    r"\b(?:teacher|professor|author|writer|novelist|journalist|columnist|editor|coach|trainer|nanny|babysitter"
    r"|librarian|doctor|pediatrician|nurse|principal|headmaster|headmistress|counsel?lor|therapist|psychologist"
    r"|presenter|maestr[oa]|profesora?|enseignante?|professeure?|lehrerin|lehrer|insegnante|professora?"
    r"|учител\w*|giáo viên)e?s?\b(?!['’]s)"
    r"|先生|老师|老師|선생님|शिक्षक|ครู",
    re.IGNORECASE,
)
_VOICE_WORDS = r"(?:voice|tone|timbre|register|pitch|sound|speech|laugh|way of speaking)"
_OWNED_VOICE = re.compile(rf"^(?:['’]s|s['’]|['’])\s+(?:\w+\s+)?{_VOICE_WORDS}\b", re.IGNORECASE)
_POSSESSIVE = re.compile(r"^(?:['’]s|s['’]|['’])(?!\w)")
_OF_FOR = re.compile(
    r"\b(?:of|for|to|with|de|da|do|des|du|di|del|della|von|für|для)\s+(?:(?:a|an|the|two|three|four|five|her|his"
    r"|their|my|our|young|little|small|la|le|les|el|los|las|una?|der|die|das|den)\s+)*$",
    re.IGNORECASE,
)
_PARTICLE_AFTER = re.compile(r"^\s*(?:の|的|의)")
_AGE = re.compile(rf"{_UNDER_18}|{_SPELLED_UNDER_18}", re.IGNORECASE)


def _child_mentions(text):
    for regex in (CHILD_TERMS, CHILD_TERMS_CASED):
        yield from regex.finditer(text)


def names_a_child(text):
    """True if a role or trait asks for a child's or teen's voice in a cast language: it names a child, and
    the child isn't someone the role relates to (possessive, "of / for", or an adult role)."""
    if not text:
        return False
    adult_role = bool(ADULT_NOUNS.search(text))
    for match in _child_mentions(text):
        after = text[match.end():]
        if _OWNED_VOICE.match(after):
            return True
        if _POSSESSIVE.match(after) or _PARTICLE_AFTER.match(after) or _OF_FOR.search(text[:match.start()]):
            continue
        # An age names the character itself ("a 10-year-old host"), so an adult noun doesn't excuse it.
        if adult_role and not _AGE.match(match.group(0)):
            continue
        return True
    return False


ADULT_FOR_CHILD = "a young character, voiced by an adult with a light, lively delivery"


class CastError(ValueError):
    """A request the cast rule cannot plan, reported as `ok: false`."""

    def __init__(self, code, message, **extra):
        super().__init__(message)
        self.code = code
        self.extra = extra


def parse_language(value):
    """`ja`, `ja-JP`, `pt_BR`, `zh-Hant-TW` -> (base, region or None)."""
    text = (value or "").strip().replace("_", "-")
    if not text:
        raise CastError("language_required", "pass --language with the script's language")
    parts = [p for p in text.split("-") if p]
    base = ALIASES.get(parts[0].lower(), parts[0].lower())
    rest = [p.upper() for p in parts[1:]]
    script = None
    if rest and rest[0] in ("HANS", "HANT", "LATN", "CYRL", "ARAB"):
        script = rest.pop(0)
    region = rest[0] if rest else None
    if region and region.isdigit():
        region = None  # es-419 and similar: no single country
    if region is None and base == "zh" and script in ("HANS", "HANT"):
        region = "CN" if script == "HANS" else "TW"
    if (base, region) in NO_VARIETY_REGIONS:
        region = None
    return base, region


def resolve_locale(language, locale=None, presentation_locale=None):
    """Pick the variety: explicit locale, then the language's own region, then
    the UI locale's region when it is the same language, then the default."""
    base, region = parse_language(language)
    if base not in LANGUAGES:
        raise CastError(
            "podcast_language_not_supported",
            f"podcast narration in '{base}' is not supported",
            supported=sorted(LANGUAGES),
        )
    if locale:
        loc_base, loc_region = parse_language(locale)
        if loc_base == base and loc_region:
            region = loc_region
    if not region and presentation_locale:
        ui_base, ui_region = parse_language(presentation_locale)
        if ui_base == base and ui_region:
            region = ui_region
    if not region:
        region = LANGUAGES[base][1]
    return base, region


def locale_tag(base, region):
    return f"{base}-{region}" if region else base


def variety_name(base, region):
    return VARIETY.get((base, region)) or VARIETY.get((base, None)) or LANGUAGES[base][0]


NEGATION = re.compile(r"\b(?:not|no|never|isn't|aren't|wasn't|without)\b(?:\s+(?:a|an|the|too|very|really))*\s+\w+")


def _text_gender(text):
    """F or M when English text names exactly one gender and doesn't negate
    one; otherwise None. Traits in other languages give None, so pass the
    gender explicitly with --gender."""
    lowered = (text or "").lower()
    if NEGATION.search(lowered):
        return None  # "not a woman", "no deep male voice": don't guess
    female = re.search(r"\b(female|woman|women|feminine|she|her|girl|lady|grandmother|mother)\b", lowered)
    male = re.search(r"\b(male|man|men|masculine|he|his|him|boy|gentleman|grandfather|father)\b", lowered)
    if female and not male:
        return "F"
    if male and not female:
        return "M"
    return None


def _text_age(text):
    match = re.search(r"\((?:[FMN]), ([^)]+)\)", text or "")
    if match:
        return match.group(1).strip().lower()
    match = re.search(r"\b(young adult|young|middle-aged|older|old|elderly|in (?:her|his) \w+)\b", (text or "").lower())
    return match.group(1) if match else None


_VARIETY_NAMES = sorted(((name.casefold(), key) for key, name in VARIETY.items()), key=lambda item: -len(item[0]))
_LANGUAGE_NAMES = sorted(((name.casefold(), base) for base, (name, _, _) in LANGUAGES.items()),
                         key=lambda item: -len(item[0]))
_SPEAKS = re.compile(r"\bspeaks\s+([^.;]+)", re.IGNORECASE)
_LEARNER_ACCENT = re.compile(r"\bwith (?:a|an|some|slight|light|noticeable|strong)\b[^,.;]*\baccent\b", re.IGNORECASE)


def description_language(text):
    """(base, region) from a design description's "Speaks <variety>" sentence,
    which every podcast host brief starts with and the rewriter keeps. A voice
    that speaks the language with a foreign accent isn't a native match."""
    match = _SPEAKS.search(text or "")
    if not match:
        return None, None
    phrase = match.group(1).strip().casefold()
    if _LEARNER_ACCENT.search(phrase):
        return None, None
    for name, (base, region) in _VARIETY_NAMES:
        if phrase.startswith(name):
            return base, region
    phrase = re.sub(r"^(?:standard|native|fluent)\s+", "", phrase)
    for name, base in _LANGUAGE_NAMES:
        if phrase.startswith(name):
            return base, None
    return None, None


def script_language(text):
    """The language a preview line's writing system gives away, if any."""
    for base, pattern in SCRIPT_LANGUAGES:
        if pattern.search(text or ""):
            return base
    return None


class Voice:
    """A catalog or saved voice as the rule sees it."""

    def __init__(self, voice_id, *, kind, name=None, base=None, region=None, gender=None, age=None,
                 tone=None, description="", origin=None, saved_voice_id=None, score=0.0,
                 language_inferred=False, order=0, accent=None):
        self.voice_id = voice_id
        self.name = name
        self.kind = kind
        self.base = base
        self.region = region
        self.gender = gender
        self.age = age
        self.tone = tone
        self.description = description
        self.origin = origin
        self.saved_voice_id = saved_voice_id
        self.score = score
        self.language_inferred = language_inferred
        self.order = order
        self.accent = accent

    def native_for(self, base, region):
        """Native to the variety. A voice with no region is a weak match: it
        counts only for the language's default variety, so an untagged or
        MSA (`ar`) voice is never reused for Egyptian Arabic or Kansai."""
        if self.base != base:
            return False
        if self.region is None:
            return region is None or region == LANGUAGES.get(base, (None, None))[1]
        return self.region == region

    def same_language(self, base):
        return self.base == base


def load_shortlist(path):
    """Voice IDs of ``references/podcast_preferred_voices.json``, in order."""
    if not path or not Path(path).is_file():
        return []
    return [v["id"] for v in json.loads(Path(path).read_text(encoding="utf-8"))]


def load_catalog(path, shortlist_path=None):
    """Catalog voices, with shortlist voices first in shortlist order."""
    raw = json.loads(Path(path).read_text(encoding="utf-8")) if path and Path(path).is_file() else []
    shortlist = load_shortlist(shortlist_path)
    voices = []
    for index, entry in enumerate(raw):
        iso3 = (entry.get("language") or "eng").lower()
        base = ISO3_TO_BASE.get(iso3)
        region = None
        locale = entry.get("locale")
        if locale:
            base, region = parse_language(locale)
        elif entry.get("accent") in ACCENT_REGION and ACCENT_REGION[entry["accent"]][0] == base:
            region = ACCENT_REGION[entry["accent"]][1]
        voices.append(Voice(
            entry["id"],
            kind="catalog",
            name=entry.get("name"),
            base=base,
            region=region,
            gender=entry.get("gender") if entry.get("gender") in GENDERS else None,
            age=_text_age(entry.get("long_description", "")),
            tone=entry.get("tone"),
            description=entry.get("long_description") or entry.get("description") or "",
            score=float(entry.get("aesthetics_mean") or 0.0),
            order=shortlist.index(entry["id"]) if entry["id"] in shortlist else len(shortlist) + index,
            accent=entry.get("accent"),
        ))
    return voices


def load_saved(path):
    """Saved voices from `~/user/voices.json`; a missing file means none."""
    if not path or not Path(path).is_file():
        return []
    raw = json.loads(Path(path).read_text(encoding="utf-8"))
    voices = []
    for index, entry in enumerate(raw if isinstance(raw, list) else []):
        voice_id = entry.get("voice_id")
        if not voice_id:
            continue
        base = region = None
        inferred = False
        if entry.get("language"):
            base, region = parse_language(entry["language"])
        else:
            # voice.design saves no language yet: read the brief's first
            # sentence, then a preview script only one language uses.
            base, region = description_language(entry.get("description", ""))
            if base is None:
                previews = " ".join(p.get("preview_text", "") for p in entry.get("profiles", []))
                base = script_language(previews)
            inferred = base is not None
        description = entry.get("description", "")
        gender = entry.get("gender") if entry.get("gender") in GENDERS else _text_gender(description)
        voices.append(Voice(
            voice_id,
            kind="saved",
            name=entry.get("voice_name"),
            base=base,
            region=region,
            gender=gender,
            age=_text_age(description),
            description=description,
            origin=entry.get("origin"),
            saved_voice_id=entry.get("saved_voice_id"),
            language_inferred=inferred,
            order=-index,  # newest (last) first
        ))
    return voices


def load_current(path, saved, catalog):
    """Muse's voice from `~/user/voice.json`, resolved to a Voice, or None."""
    if not path or not Path(path).is_file():
        return None
    selection = json.loads(Path(path).read_text(encoding="utf-8"))
    saved_id = (selection.get("saved_voice_id") or "").strip()
    if saved_id:
        match = [v for v in saved if v.saved_voice_id == saved_id]
        if not match:
            raise CastError("current_voice_unresolved", "the current saved voice is not in ~/user/voices.json")
        return match[0]
    voice_id = (selection.get("voice_id") or "").strip()
    if not voice_id:
        return None
    for voice in catalog + saved:
        if voice.voice_id == voice_id:
            return voice
    return Voice(voice_id, kind="unknown")


def clean_hint(text, limit=MAX_HINT_CHARS):
    """A short, single-line content hint for a brief."""
    text = unicodedata.normalize("NFKC", text or "")
    text = re.sub(r"\s+", " ", text).strip()
    return text[:limit]

def load_styles(path):
    """The native-speech descriptions (``references/podcast_native_styles.json``): a text per locale
    tag and a template for the others. A missing file means no styles."""
    if not path or not Path(path).is_file():
        return {}
    raw = json.loads(Path(path).read_text(encoding="utf-8"))
    return {"template": raw.get("template"), "locales": dict(raw.get("locales") or {})}


def style_text(base, region, styles):
    """The description asking a voice to speak this variety like a native speaker, or None for
    English or when there are no styles."""
    if base == "en" or not styles:
        return None
    text = (styles.get("locales") or {}).get(locale_tag(base, region))
    if text:
        return text
    template = styles.get("template")
    if not template:
        return None
    return template.format(variety=variety_name(base, region), language=LANGUAGES[base][0])


def needs_style(voice, base):
    """A known voice that doesn't speak the language: any voice of another language. A voice of
    another variety of the same language already speaks it natively, and an unknown voice is left
    alone."""
    return base != "en" and voice is not None and voice.kind != "unknown" and not voice.same_language(base)


def _default_voice(voice):
    """A voice the skill picks when nobody chose one: the American English library voices."""
    return voice.kind == "catalog" and voice.base == "en" and (voice.accent or "American") == "American"


def load_varieties(path, catalog):
    """English region -> (accent label, variety name, its listed library voices in catalog order), from
    ``references/podcast_english_varieties.json``. A listed voice missing from the catalog is skipped."""
    if not path or not Path(path).is_file():
        return {}
    by_id = {v.voice_id: v for v in catalog}
    raw = json.loads(Path(path).read_text(encoding="utf-8"))
    return {region: (entry["accent"], entry.get("variety") or f"{entry['accent']} English",
                     [by_id[v["id"]] for v in entry.get("voices", []) if v.get("id") in by_id])
            for region, entry in raw.items()}


def _accent_voices(accent, varieties, catalog, used):
    """Free English library voices with this accent: the listed voices of the variety that has it, or,
    for an accent no variety lists (Scottish, Southern American), every catalog voice with exactly
    that accent label. Catalog order."""
    listed = next((voices for label, _, voices in varieties.values() if label.casefold() == accent.casefold()), None)
    if listed is None:
        listed = sorted((v for v in catalog if v.base == "en" and (v.accent or "").casefold() == accent.casefold()),
                        key=lambda v: v.order)
    return [v for v in listed if v.voice_id not in used]


# Short forms people use for an accent, as the library's labels. The two-letter ones count only in capitals
# ("US", not the word "us").
_ACCENT_ABBREVIATIONS = {"US": "american", "USA": "american", "UK": "british", "NZ": "new zealand",
                         "SA": "south african"}
_ACCENT_ALIASES = {"america": "american", "britain": "british", "brit": "british", "england": "british",
                   "english accent": "british accent", "kiwi": "new zealand", "south africa": "south african",
                   "aussie": "australian", "australia": "australian", "scotland": "scottish", "scots": "scottish",
                   "ireland": "irish", "india": "indian", "singapore": "singaporean", "singlish": "singaporean",
                   "canada": "canadian", "jamaica": "jamaican", "nigeria": "nigerian", "kenya": "kenyan",
                   "philippines": "filipino", "malaysia": "malaysian", "zimbabwe": "zimbabwean",
                   "trinidad": "trinidadian"}
# Words that describe an accent without naming one ("a light accent", "British English").
_ACCENT_FILLER = {"a", "an", "the", "accent", "accents", "accented", "voice", "with", "and", "or", "of", "in",
                  "light", "slight", "mild", "soft", "strong", "heavy", "thick", "noticeable", "some", "bit",
                  "little", "very", "posh", "drawl", "english", "native", "sounding", "like", "speaker"}


def _accent_words(text):
    """The words of an accent label or request, short forms and place names spelled as the library's labels
    ("a US accent" -> a american accent). Whole words only, so "US" never matches inside "Russian"."""
    text = text or ""
    for dotted, plain in (("U.S.A.", "USA"), ("U.S.", "US"), ("U.K.", "UK")):
        text = text.replace(dotted, plain)
    words = re.findall(r"[^\W\d_]+(?:-[^\W\d_]+)*", text)
    phrase = " " + " ".join(_ACCENT_ABBREVIATIONS.get(w, w.casefold()) for w in words) + " "
    for alias, label in _ACCENT_ALIASES.items():
        phrase = phrase.replace(f" {alias} ", f" {label} ")
    return phrase.split()


def _accent_matches(label, wanted):
    """Whether the request names this accent label: every word of the label is a word of the request
    ("Southern American" in "a southern American drawl"), or every naming word of the request is a word of
    the label ("southern" for "Southern American")."""
    label_words, wanted_words = set(_accent_words(label)), set(_accent_words(wanted))
    naming = wanted_words - _ACCENT_FILLER
    return bool(label_words) and (label_words <= wanted_words or bool(naming) and naming <= label_words)


def _library_accent(accent, catalog):
    """The library's label for the accent the user asked for ("British" for "a British accent" or "UK"), else
    None. The label the request names exactly, then the longest label all of whose words it has ("Southern
    American" over "American"), then the shortest label that has all its naming words. Words match whole, so
    "US" means American, never Russian or Australian. An accent no library voice has (a variety of the
    episode's own language such as "québécois", "Asian", or a typo) can't be honoured with an accented voice,
    so the host is cast as if none was asked."""
    if not accent:
        return None
    labels = {v.accent for v in catalog if v.base == "en" and _accent_matches(v.accent, accent)}
    naming = set(_accent_words(accent)) - _ACCENT_FILLER

    def rank(label):
        words = set(_accent_words(label))
        if words == naming:
            return 0, 0, label
        if words <= naming:
            return 1, -len(words), label
        return 2, len(words), label

    return min(labels, key=rank) if labels else None


def design_brief(base, region, *, gender, age=None, tone=None, role=None, traits=None,
                 content_hint=None, accent=None, co_host=False, same_gender_before=0, story=False):
    """A server-written design brief. Its first sentence names the spoken
    language, as the rewriter's caption rules expect. It stays within
    BRIEF_CHARS: over that, the tone and topic go first, then the hints get
    shorter."""
    if names_a_child(traits):
        traits = None
        role = ADULT_FOR_CHILD
    if names_a_child(role):
        role = ADULT_FOR_CHILD
    who = {"F": "woman", "M": "man"}.get(gender, "person")
    phrase = f"{age} {who}" if age else who
    article = "An" if phrase[0].lower() in "aeiou" else "A"
    pitch = pitch_sentence(gender, same_gender_before) if co_host and not traits else None

    def build(limit, optional):
        if accent:
            sentences = [f"Speaks {variety_name(base, region)} with a noticeable {clean_hint(accent, limit)} accent."]
        else:
            sentences = [f"Speaks {variety_name(base, region)} as a native speaker, with no foreign accent."]
        sentences.append(f"{article} {phrase} who voices a character in an audio story" if story
                         else f"{article} {phrase} who hosts a podcast")
        if traits:
            sentences.append(f"Requested voice: {clean_hint(traits, limit)}.")
        if role:
            sentences.append(f"{'Character' if story else 'Role on the show'}: {clean_hint(role, limit)}.")
        if optional and tone:
            sentences.append(f"{tone.capitalize()} delivery.")
        if optional and content_hint:
            sentences.append(f"The episode is {clean_hint(content_hint, limit)}.")
        if pitch:
            sentences.append(pitch)
        return " ".join(s.rstrip(".") + "." for s in sentences)

    for limit, optional in ((MAX_HINT_CHARS, True), (MAX_HINT_CHARS, False), (80, False), (48, False)):
        brief = build(limit, optional)
        if len(brief) <= BRIEF_CHARS:
            return brief
    return brief[:BRIEF_CHARS].rsplit(" ", 1)[0].rstrip(".,;:") + "."


def resolve_voice_name(value, catalog, saved):
    """A voice ID as given, or the one voice whose display name matches it
    (`Aria` -> `avocado_v2:MAI_01`). Ambiguous or unknown names stay as given
    for tts-cli's own validation to report."""
    if any(v.voice_id == value for v in saved + catalog):
        return value
    wanted = value.strip().casefold()
    matches = {v.voice_id for v in saved + catalog if (v.name or "").casefold() == wanted}
    return matches.pop() if len(matches) == 1 else value


def _find(voice_id, catalog, saved):
    for voice in saved + catalog:
        if voice.voice_id == voice_id:
            return voice
    return None


def _best(voices, base, region, gender, used, prefer_origin=None):
    """The best unused native voice. When the host has a gender, only a voice
    known to have that gender fills it: saved designs carry no gender field,
    and an unknown one can put a woman's voice on "grandpa". Those hosts get
    a fallback or styled voice instead."""
    pool = [
        v for v in voices
        if v.native_for(base, region) and v.voice_id not in used
        and (gender is None or v.gender == gender)
    ]
    if not pool:
        return None
    return sorted(
        pool,
        key=lambda v: (
            v.region != region,  # an exact variety beats a weak, region-less match
            gender is not None and v.gender is None,
            prefer_origin is not None and v.origin != prefer_origin,
            -v.score,
            v.order,
        ),
    )[0]


def plan_cast(*, language, hosts, catalog, saved, current=None, locale=None,
              presentation_locale=None, voices=None, series=None, traits=None,
              genders=None, host_languages=None, accents=None, new_voices=False, no_saved=False,
              auto_saved=True, muse_gender=None, stand_ins=None, styles=None, varieties=None, unoffered=(),
              plan_english=False, roles=None, content_hint=None, design_available=False, story=False,
              kept=None):
    """Plan every host. `hosts` is the ordered host names (main host first);
    the other mappings go from a host name to a value. `styles` holds the
    native-speech descriptions (`load_styles`), `varieties` maps an English
    region to its accent and voices (`load_varieties`). With `no_saved` (saved
    designs can't speak here, so tts-cli would swap one for a stand-in) no saved
    voice is picked automatically. A saved design in `stand_ins` that tts refuses
    is not picked automatically either. Without `auto_saved` (saved designs speak,
    but the owner can't design voices) a host nobody named gets no saved voice,
    while Muse's current voice, a voice the user names, a series voice and a kept
    voice keep it. One the user asked for goes out as its
    stand-in from `stand_ins` (saved id to the voice tts renders it as, the
    standard voice of the same gender), as a voice note does, and the plan says
    so once; with no stand-in known, the user's voice goes through and tts swaps
    it at render. `muse_gender`, the gender of the voice tts renders for Muse's
    saved voice, still sets the main host's. A series voice passes through as
    recorded. `plan_english` plans an English episode that the skill's own rules would otherwise cast.
    With `design_available`, hosts no saved or native library voice fits get a
    design brief (`roles`, `content_hint` and `story` shape it). `kept` maps a host to the saved
    voice or Muse's current voice an earlier plan picked for it (`--keep-voice`): the host keeps it, with
    that source, unless `unoffered` (an exclusion or a refusal) names it, and is then planned again."""
    voices = voices or {}
    kept = kept or {}
    stand_ins = stand_ins or {}
    series = series or {}
    traits = traits or {}
    genders = genders or {}
    host_languages = host_languages or {}
    accents = accents or {}
    varieties = varieties or {}
    roles = roles or {}
    unoffered = frozenset(unoffered)
    offered = [v for v in catalog if v.voice_id not in unoffered]
    if not hosts:
        raise CastError("hosts_required", "pass at least one --host")
    if len(set(hosts)) != len(hosts):
        raise CastError("duplicate_host", "host names must differ")
    for name, gender in genders.items():
        if gender not in GENDERS:
            raise CastError("bad_argument", f"--gender for {name} must be F or M")
    base, region = resolve_locale(language, locale, presentation_locale)
    withheld = current if current is not None and current.kind == "saved" and (
        no_saved or current.voice_id in stand_ins) else None
    if withheld is not None:
        current = None
    playable = [] if no_saved else [v for v in saved if v.voice_id not in stand_ins]
    pickable = playable if auto_saved else []
    result = {
        "ok": True,
        "language": base,
        "locale": locale_tag(base, region),
        "variety": variety_name(base, region),
    }
    host_locales = {}
    for name in hosts:
        if host_languages.get(name):
            host_locales[name] = resolve_locale(host_languages[name], None, None)
        else:
            host_locales[name] = (base, region)
    # English hosts with an accent the request names: --accent for the host, else the region its
    # language names (in --language, --locale or --host-language; never the UI locale alone).
    named_region = None
    lang_base, lang_region = parse_language(language)
    if lang_base == "en":
        named_region = lang_region
        if locale and parse_language(locale)[0] == "en" and parse_language(locale)[1]:
            named_region = parse_language(locale)[1]
    english_accent = {}
    for name in hosts:
        if host_locales[name][0] != "en":
            continue
        asked = _library_accent(accents.get(name), catalog)
        own = parse_language(host_languages[name])[1] if host_languages.get(name) else named_region
        if asked:
            english_accent[name] = asked
        elif own in varieties:
            english_accent[name] = varieties[own][0]
    # Muse's saved voice that can't host still sets the main host's gender, so cast plans that
    # English episode too.
    if all(host_locales[n][0] == "en" for n in hosts) and not english_accent and withheld is None \
            and not plan_english:
        result["use_existing_rules"] = True
        return result
    if base == "en" and named_region in varieties:
        result["variety"] = varieties[named_region][1]

    used = set()
    planned = []
    withheld_swaps = []

    def speaks_as(name, voice_id):
        """The voice a saved design the user asked for goes out as when it can't speak here."""
        stand_in = stand_ins.get(voice_id)
        if stand_in is None:
            return voice_id
        withheld_swaps.append({"host": name, "requested": voice_id, "voice": stand_in})
        return stand_in

    # First pass: voices the user named, then series voices. A voice the user
    # asked for on this host beats the series' voice for it.
    for name in hosts:
        entry = {"name": name, "language": locale_tag(*host_locales[name])}
        explicit = voices.get(name)
        if explicit:
            if explicit == "current":
                if withheld is not None:
                    entry.update(source="user", voice_id=speaks_as(name, withheld.voice_id))
                elif current is None:
                    raise CastError("current_voice_unresolved", "Muse has no current voice to use")
                else:
                    entry.update(source="user", voice_id=current.voice_id)
            else:
                entry.update(source="user", voice_id=resolve_voice_name(explicit, catalog, saved))
                if any(v.voice_id == entry["voice_id"] for v in saved):
                    entry["voice_id"] = speaks_as(name, entry["voice_id"])
            if series.get(name) and series[name] != entry["voice_id"]:
                entry["note"] = "replaces the series voice for this host at the user's request"
            voice = _find(entry["voice_id"], catalog, saved)
            if voice is None or not voice.native_for(*host_locales[name]):
                entry["note"] = (entry.get("note", "") + "; " if entry.get("note") else "") + \
                    "user-chosen voice is not native to the language; honour it"
            used.add(entry["voice_id"])
        elif series.get(name):
            entry.update(source="series", voice_id=series[name])
            used.add(series[name])
        elif kept.get(name) and kept[name] not in unoffered and kept[name] not in used:
            keep = kept[name]
            pick = next((v for v in playable if v.voice_id == keep), None)
            if current is not None and keep == current.voice_id:
                entry.update(source="current", voice_id=keep)
            elif pick is not None:
                entry.update(source="saved", voice_id=keep, saved_voice_id=pick.saved_voice_id)
                if pick.language_inferred:
                    entry["language_inferred"] = True
            if entry.get("voice_id"):
                used.add(keep)
                if genders.get(name):
                    entry.update(gender=genders[name], gender_source="user")
        planned.append(entry)

    current_taken = current is not None and current.voice_id in used
    known = [(_find(e.get("voice_id"), catalog, saved) or Voice("", kind="unknown")).gender
             if e.get("voice_id") else None for e in planned]

    def candidates_for(pool, gender):
        """Up to 8 free voice IDs matching the planned gender, when known."""
        return [v.voice_id for v in sorted(
            (v for v in pool if gender is None or v.gender == gender),
            key=lambda v: (-v.score, v.order))[:8]]

    for index, entry in enumerate(planned):
        if "source" in entry:
            continue
        name = entry["name"]
        hbase, hregion = host_locales[name]
        trait = traits.get(name)
        accent = _library_accent(accents.get(name), catalog)
        described = bool(trait or accent)
        gender = genders.get(name)
        gender_source = "user" if gender else None
        if gender is None and trait:
            gender = _text_gender(trait)
            gender_source = "traits" if gender else "unspecified"
        twin = None
        if index == 0 and current is not None and not current_taken and not described:
            twin = current
        # Muse's saved voice that can't host still sets the main host's gender.
        twin_gender = twin.gender if twin is not None else (
            muse_gender if withheld is not None and index == 0 and not described else None)
        if gender is None and not trait:
            if twin_gender:
                gender, gender_source = twin_gender, "muse_voice"
            else:
                taken = [g for i, g in enumerate(known) if g and i != index]
                gender = ("M" if taken[-1] == "F" else "F") if taken else ("M" if index > 0 else "F")
                gender_source = "contrast"
        entry["gender"] = gender
        entry["gender_source"] = gender_source
        if accents.get(name):
            entry["accent"] = clean_hint(accents[name])
        known[index] = gender

        # An English host with a named variety or accent gets a library voice with that accent:
        # Muse's own voice when it has it, else the variety's voices (candidates for a described
        # host). With none of the planned gender left, today's English choice below.
        wanted = english_accent.get(name)
        if hbase == "en" and wanted:
            entry["accent"] = wanted
            pool = _accent_voices(wanted, varieties, offered, used | unoffered)
            candidates = candidates_for(pool, gender) if trait else []
            if candidates:
                entry.update(source="variety", voice_id=None, candidates=candidates, start_voice_id=candidates[0],
                             note="choose the candidate whose description fits the user's traits")
                used.add(candidates[0])
                continue
            if (index == 0 and current is not None and not current_taken and not trait and not new_voices
                    and (current.accent or "").casefold() == wanted.casefold()):
                entry.update(source="current", voice_id=current.voice_id)
                used.add(current.voice_id)
                current_taken = True
                known[index] = current.gender
                continue
            pick = next((v for v in pool if gender is None or v.gender == gender), None)
            if pick is not None:
                entry.update(source="variety", voice_id=pick.voice_id)
                used.add(pick.voice_id)
                known[index] = pick.gender
                continue

        # An English host in a bilingual show keeps today's English choices.
        if hbase == "en" and (wanted or not described):
            if index == 0 and current is not None and not current_taken:
                entry.update(source="current", voice_id=current.voice_id)
                used.add(current.voice_id)
                current_taken = True
            else:
                pick = next((v for v in sorted(offered, key=lambda v: v.order)
                             if v.base == "en" and v.voice_id not in used and v.gender in (gender, None)), None)
                entry.update(source="library", voice_id=pick.voice_id if pick else None)
                if pick:
                    used.add(pick.voice_id)
            known[index] = (_find(entry.get("voice_id"), catalog, saved) or Voice("", kind="unknown")).gender
            continue

        if not described and not new_voices and twin is not None and current.native_for(hbase, hregion):
            entry.update(source="current", voice_id=current.voice_id)
            used.add(current.voice_id)
            current_taken = True
            known[index] = current.gender
            continue
        if not described and not new_voices:
            pick = _best(pickable, hbase, hregion, gender, used | unoffered, prefer_origin="podcast_auto")
            if pick is not None:
                entry.update(source="saved", voice_id=pick.voice_id, saved_voice_id=pick.saved_voice_id)
                if pick.language_inferred:
                    entry["language_inferred"] = True
                used.add(pick.voice_id)
                known[index] = pick.gender
                continue
        library = [v for v in offered if v.native_for(hbase, hregion) and v.voice_id not in used]
        if library and not described and not new_voices:
            pick = _best(library, hbase, hregion, gender, used)
            if pick is not None:
                entry.update(source="library", voice_id=pick.voice_id)
                used.add(pick.voice_id)
                known[index] = pick.gender
                continue
        # A described host chooses among the native library voices, or else (without
        # design) among the American English library voices, which then get the style.
        # The first candidate is free (the pool leaves out voices other hosts hold); it is
        # reserved as this host's starting voice so no two hosts start on the same one.
        # Without design, the same order as for a host nobody described: native voices of another variety of
        # the language (Canadian French for French) come before the styled voices.
        if trait and not accent:
            pools = [(library, "library")]
            if not design_available:
                pools += [
                    ([v for v in offered if v.same_language(hbase) and v.voice_id not in used], "fallback"),
                    ([v for v in offered if _default_voice(v) and v.voice_id not in used], "styled"),
                ]
            for pool, source in pools:
                candidates = candidates_for(pool, gender)
                if candidates:
                    entry.update(
                        source=source,
                        voice_id=None,
                        candidates=candidates,
                        start_voice_id=candidates[0],
                        note="choose the candidate whose description fits the user's traits",
                    )
                    used.add(candidates[0])
                    break
            if entry.get("candidates"):
                continue
        if design_available:
            entry.update(
                source="design",
                voice_id=None,
                design_brief=design_brief(
                    hbase, hregion,
                    gender=gender,
                    age=twin.age if twin else None,
                    tone=twin.tone if twin else None,
                    role=roles.get(name),
                    traits=trait,
                    accent=accents.get(name),
                    content_hint=content_hint,
                    co_host=index > 0,
                    same_gender_before=sum(1 for e in planned[1:index] if e.get("gender") == gender),
                    story=story,
                ),
            )
            if twin is not None:
                entry["twin_of"] = twin.voice_id
            continue
        entry.update(source="fallback", voice_id=None)

    def closest(index, entry):
        """(voice_id, source) for a host no rule above filled: a library voice with
        the accent the user asked for, else a native voice of another variety of
        the language (`fallback`); then the skill's usual voices (`styled`): Muse's
        voice for the main host, then the shortlist, then the other American
        English voices. The planned gender where one was planned."""
        hbase = host_locales[entry["name"]][0]
        gender = entry.get("gender")
        accent = _library_accent(accents.get(entry["name"]), catalog)
        ordered = sorted(offered, key=lambda v: v.order)

        def fits(voice, strict=False):
            if voice.voice_id in used:
                return False
            return gender is None or voice.gender == gender or (not strict and voice.gender is None)

        if accent:
            for exact in (True, False):
                for voice in sorted(offered, key=lambda v: (-v.score, v.order)):
                    label = (voice.accent or "").casefold()
                    if voice.base == "en" and fits(voice, strict=True) and (
                            label == accent.casefold().strip() if exact else _accent_matches(voice.accent, accent)):
                        return voice.voice_id, "fallback"
        else:
            for voice in ordered:
                if voice.same_language(hbase) and fits(voice):
                    return voice.voice_id, "fallback"
        if index == 0 and current is not None and fits(current):
            return current.voice_id, "fallback" if current.same_language(hbase) else "styled"
        for strict in (True, False):
            for voice in ordered:
                if _default_voice(voice) and fits(voice, strict=strict):
                    return voice.voice_id, "styled"
        return None, "fallback"

    for index, entry in enumerate(planned):
        if entry.get("source") == "design":
            entry["fallback_voice_id"], _ = closest(index, entry)
            if entry["fallback_voice_id"]:
                used.add(entry["fallback_voice_id"])
        elif entry.get("source") == "fallback" and not entry.get("candidates"):
            entry["voice_id"], entry["source"] = closest(index, entry)
            if entry["voice_id"]:
                used.add(entry["voice_id"])

    # Native speech for every host whose voice doesn't speak the episode's language. generate
    # works the styles out again from its --language and voices, so the hosts it must leave
    # alone are listed in `no_style`: a host the user gave an accent, and a host speaking
    # another language than the episode's (the English host of a bilingual show).
    no_style = []
    for entry in planned:
        hbase, hregion = host_locales[entry["name"]]
        voice = _find(entry.get("voice_id") or entry.get("start_voice_id"), catalog, saved)
        accented_host = bool(_library_accent(accents.get(entry["name"]), catalog))
        if entry.get("source") == "design" and accents.get(entry["name"]):
            # A design with an accent the user asked for, or its fallback voice: never styled.
            no_style.append(entry["name"])
            continue
        other_language = (hbase, hregion) != (base, region)
        if needs_style(voice, hbase) and not accented_host and not other_language:
            text = style_text(hbase, hregion, styles)
            if text:
                entry["style"] = text
        elif needs_style(voice, base) and (accented_host or other_language):
            no_style.append(entry["name"])

    # Two hosts designed from one brief would sound alike, so no two briefs in a plan are alike. Pitch ranges and textures keep same-gender voices apart; this
    # covers hosts given the same traits.
    seen = set()
    for index, entry in enumerate(planned):
        brief = entry.get("design_brief")
        if not brief:
            continue
        if brief in seen:
            entry["design_brief"] = brief + DISTINCT_SENTENCE.format(n=index + 1)
        seen.add(entry["design_brief"])

    result["hosts"] = planned
    if withheld_swaps:
        result["saved_voice_withheld"] = withheld_swaps
        reason = ("Voice design is off, so the saved designed voice the user asked for" if no_saved else
                  "The saved designed voice the user asked for isn't available on this device, so it")
        result["saved_voice_note"] = (
            f"{reason} speaks as the standard voice of the same gender. Generate with this plan, and tell "
            "the user once that their designed voice isn't available.")
    if any(e["source"] == "fallback" and "style" not in e and host_locales[e["name"]][0] != "en" for e in planned):
        result["note"] = "non-English audio with these voices may sound a little accented; tell the user once"
    # Ready-to-run steps, so the agent follows the plan instead of re-deriving it:
    # `speakers` are generate's --speaker values for every host (a host picked by
    # traits starts on its first candidate), and `choose` lists those hosts'
    # candidates with their descriptions so the agent can swap in the one that fits.
    # A host whose saved design is withheld is planned on its stand-in, but `speakers` keeps the saved
    # id: tts swaps it at render and writes the one voice_saved_audio_withheld row for the episode.
    choices = [e for e in planned if e.get("candidates") and not e.get("voice_id")]
    described_by_id = {v.voice_id: v.description for v in catalog}
    requested = {swap["host"]: swap["requested"] for swap in withheld_swaps}
    result["speakers"] = [f"{e['name']}={requested.get(e['name']) or e.get('voice_id') or e['start_voice_id']}"
                          for e in planned if e.get("voice_id") or e.get("start_voice_id")]
    if no_style:
        result["no_style"] = no_style
    if choices:
        result["choose"] = [{"name": e["name"], "traits": traits.get(e["name"]),
                             "candidates": [{"voice_id": c, "description": _short(described_by_id.get(c, ""))}
                                            for c in e["candidates"]]} for e in choices]
    if design_available:
        # `next` says whether to design first; `design` lists the hosts to design, each with its
        # brief, the label its voice.design entry and result carry, and the voice to use if its
        # design fails.
        designs = [e for e in planned if e["source"] == "design"]
        result["next"] = "design" if designs else "generate"
        if designs:
            # The skill passes these to one voice.design call as `designs`, and maps each result's
            # label back to its host by this list.
            labels = design_labels([e["name"] for e in designs])
            result["design"] = [{"name": e["name"], "label": label, "brief": e["design_brief"],
                                 "fallback_voice_id": e.get("fallback_voice_id")}
                                for e, label in zip(designs, labels)]
            batches = design_batches([e["name"] for e in designs])
            if len(batches) > 1:
                result["design_batches"] = batches
            result["recast_args"] = recast_args(planned)
    return result


def recast_args(hosts):
    """`cast` arguments the recast adds so it keeps what this plan settled: each host's gender, `--voice` for a
    host in CHOSEN_SOURCES and `--keep-voice` for one in KEPT_SOURCES. A designed voice has no known gender, so
    without them the recast could plan the other hosts differently, such as moving a co-host off the saved voice
    this plan gave it. A kept voice that generate refuses is replaced by the rerun with `--exclude-voice`."""
    return ([arg for e in hosts if e.get("gender") in GENDERS for arg in ("--gender", f"{e['name']}={e['gender']}")]
            + [arg for e in hosts if e.get("voice_id") and e.get("source") in CHOSEN_SOURCES + KEPT_SOURCES
               for arg in ("--voice" if e["source"] in CHOSEN_SOURCES else "--keep-voice",
                           f"{e['name']}={e['voice_id']}")])


def design_labels(names):
    """One voice.design label per host name, in order: the name with its spaces collapsed, cut to
    MAX_DESIGN_LABEL_CHARS, and numbered (`Alex 2`) when an earlier label already has it in any case,
    so a long name or two names that differ only in case still make one valid call."""
    labels, taken = [], set()
    for name in names:
        base = " ".join(str(name).split())[:MAX_DESIGN_LABEL_CHARS].rstrip() or "Host"
        label, number = base, 2
        while label.casefold() in taken:
            suffix = f" {number}"
            label = base[:MAX_DESIGN_LABEL_CHARS - len(suffix)].rstrip() + suffix
            number += 1
        taken.add(label.casefold())
        labels.append(label)
    return labels


def design_batches(names, limit=None):
    """`names` split into voice.design calls of at most `limit` designs each (MAX_DESIGNS_PER_CALL), in
    order and as even as possible, so a 7-character story makes calls of 4 and 3, not 6 and 1."""
    limit = limit or MAX_DESIGNS_PER_CALL
    names = list(names)
    if len(names) <= limit:
        return [names]
    count = -(-len(names) // limit)
    size, extra = divmod(len(names), count)
    batches, start = [], 0
    for index in range(count):
        end = start + size + (1 if index < extra else 0)
        batches.append(names[start:end])
        start = end
    return batches


def _short(text, limit=160):
    """A catalog description cut at a word boundary, for the plan's `choose` entries."""
    text = " ".join(str(text).split())
    if len(text) <= limit:
        return text
    return text[:limit].rsplit(" ", 1)[0] + "..."


REFUSED_FILENAME = ".refused_voices.json"
# A refusal is forgotten after this long, so one bad day never drops a saved voice for good.
REFUSED_TTL_SECONDS = 30 * 24 * 3600


def refused_voice_from_error(text):
    """The saved voice tts-cli reports the podcast voice service refused as unknown: the
    `refused_voice_id` of a JSON line on its stderr, or None. tts-cli writes that line only for
    `ctts_unknown_voice` on a saved design's turn, so an error that may come from the turn
    (`invalid_params`) or any change to the error's wording never records a voice."""
    for line in (text or "").splitlines():
        line = line.strip()
        if not (line.startswith("{") and "refused_voice_id" in line):
            continue
        try:
            report = json.loads(line)
        except ValueError:
            continue
        if isinstance(report, dict) and isinstance(report.get("refused_voice_id"), str) and report["refused_voice_id"]:
            return report["refused_voice_id"]
    return None


def saved_voice_fingerprint(saved_path, voice_id):
    """A hash of the saved record for this voice in ~/user/voices.json, or None when it can't be read.
    A refusal holds only while the record is unchanged: a new design under the same voice is cast again."""
    try:
        records = json.loads(Path(saved_path).read_text(encoding="utf-8"))
    except (OSError, ValueError, TypeError):
        return None
    record = next((r for r in records if isinstance(r, dict) and r.get("voice_id") == voice_id), None) \
        if isinstance(records, list) else None
    if record is None:
        return None
    return hashlib.sha256(json.dumps(record, sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()[:16]


def _refused_entries(path):
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []
    return [e for e in data if isinstance(e, dict) and e.get("voice_id")] if isinstance(data, list) else []


def load_refused(path, saved_path=None, now=None):
    """Voice IDs the podcast voice service refused in the last 30 days (podcast-helper generate records
    them), leaving out any whose saved record changed since."""
    now = time.time() if now is None else now
    refused = set()
    for entry in _refused_entries(path):
        at = entry.get("refused_at")
        if not isinstance(at, (int, float)) or now - at > REFUSED_TTL_SECONDS:
            continue
        if saved_path is not None and entry.get("fingerprint") is not None and \
                saved_voice_fingerprint(saved_path, entry["voice_id"]) != entry["fingerprint"]:
            continue
        refused.add(str(entry["voice_id"]))
    return refused


def record_refused(path, voice_id, saved_path=None, now=None):
    """Remember one refused voice, with when and its saved record's fingerprint, so plans for the next 30
    days skip it while that record is unchanged. Expired entries are dropped. Never raises."""
    if not voice_id:
        return
    now = time.time() if now is None else now
    try:
        path = Path(path)
        kept = [e for e in _refused_entries(path)
                if e["voice_id"] != voice_id and isinstance(e.get("refused_at"), (int, float))
                and now - e["refused_at"] <= REFUSED_TTL_SECONDS]
        kept.append({"voice_id": voice_id, "refused_at": int(now),
                     "fingerprint": saved_voice_fingerprint(saved_path, voice_id) if saved_path else None})
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(kept), encoding="utf-8")
    except OSError:
        pass


def default_paths():
    home = Path(os.environ.get("JARVIS_HOME", os.path.expanduser("~")))
    assets = Path(os.environ.get("MUSE_VOICE_SELECTOR_DIR", "/opt/muse/assets/voice-selector"))
    skill = Path(__file__).resolve().parent.parent
    return {
        "catalog": assets / "voice_source.json",
        "shortlist": skill / "references" / "podcast_preferred_voices.json",
        "styles": skill / "references" / "podcast_native_styles.json",
        "varieties": skill / "references" / "podcast_english_varieties.json",
        "saved": home / "user" / "voices.json",
        "current": home / "user" / "voice.json",
        "refused": Path(os.environ["JARVIS_WRITABLE_WORKSPACE_DIR"]) / "podcasts" / REFUSED_FILENAME,
        "tts": Path(os.environ.get("HATCH_TTS_BIN", "/opt/hatch/bin/tts")),
    }


def load_unlisted(tts, voice_ids):
    """The voices `tts voices --unlisted` says no plan may offer, or None, logged to stderr, when it can't say."""
    try:
        run = subprocess.run([str(tts), "voices", "--unlisted"], input=json.dumps({"voice_ids": sorted(voice_ids)}),
                             capture_output=True, text=True, timeout=30)
        unlisted, failure = None, f"exit_{run.returncode}"
        if run.returncode == 0:
            unlisted, failure = json.loads(run.stdout)["voice_ids"], "malformed_response"
    except subprocess.TimeoutExpired:
        unlisted, failure = None, "timeout"
    except (OSError, subprocess.SubprocessError):
        unlisted, failure = None, "not_runnable"
    except (ValueError, KeyError, TypeError):
        unlisted, failure = None, "malformed_response"
    if isinstance(unlisted, list) and all(isinstance(voice_id, str) for voice_id in unlisted):
        return set(unlisted)
    print(f"podcast cast: tts voices --unlisted failed ({failure}); automatic voices come from the shortlist",
          file=sys.stderr)
    return None


def parse_mapping(values, flag):
    mapping = {}
    for value in values or []:
        if "=" not in value:
            raise CastError("bad_argument", f"{flag} takes NAME=VALUE, got {value!r}")
        name, _, rest = value.partition("=")
        name, rest = name.strip(), rest.strip()
        if not name or not rest:
            raise CastError("bad_argument", f"{flag} takes NAME=VALUE, got {value!r}")
        mapping[name] = rest
    return mapping


def voice_status(tts, voice_ids):
    """`tts voice-status` for these voices: whether saved designs speak here and the voice each id
    renders as. None when it fails."""
    cmd = [str(tts), "voice-status"] + [arg for voice_id in voice_ids for arg in ("--voice", voice_id)]
    try:
        run = subprocess.run(cmd, capture_output=True, text=True, timeout=60, check=False)
        status = json.loads(run.stdout) if run.returncode == 0 else None
    except (OSError, ValueError, subprocess.TimeoutExpired):
        return None
    return status if isinstance(status, dict) and status.get("ok") else None


def cmd_cast(args):
    """Entry point for `podcast-helper cast`; prints the plan as JSON.
    A host design is planned only with `--design`, which the skill adds where
    `voice.design` can make podcast hosts (text chat, voice design gates
    open)."""
    paths = default_paths()
    host_design = bool(getattr(args, "design", False))
    try:
        catalog = load_catalog(paths["catalog"], paths["shortlist"])
        saved = load_saved(paths["saved"])
        # Voices the podcast voice service refused (recorded by generate, or
        # named with --exclude-voice) are never picked automatically. A voice
        # the user names with --voice still goes through as their choice.
        excluded = set(getattr(args, "exclude_voice", None) or []) | load_refused(paths["refused"],
                                                                                   paths["saved"])
        current = load_current(paths["current"], saved, catalog)
        if current is not None and current.voice_id in excluded:
            current = None
        # tts-cli owns whether a saved design can speak here (voice design and the cTTS route) and
        # which voice speaks for one that can't. If it can't say, plan without saved voices.
        # Its answer also names the voice each saved design speaks as, for a host the user gives one.
        no_saved, muse_gender, unchecked = getattr(args, "no_saved_voices", False), None, False
        auto_saved = False
        stand_ins = {}
        if saved or (current is not None and current.kind == "saved"):
            ids = list(dict.fromkeys(([current.voice_id] if current is not None else [])
                                     + [v.voice_id for v in saved]))
            status = voice_status(paths["tts"], ids)
            unchecked = status is None
            no_saved = no_saved or unchecked or not status.get("saved_designs_speak")
            auto_saved = not no_saved and bool(status.get("saved_designs_auto_pick"))
            if not unchecked:
                speaks = status.get("voices") or {}
                stand_ins = {voice_id: speaks[voice_id] for voice_id in ids
                             if speaks.get(voice_id) and speaks[voice_id] != voice_id}
                if current is not None and (no_saved or current.voice_id in stand_ins):
                    speaks_as = _find(speaks.get(current.voice_id), catalog, [])
                    muse_gender = speaks_as.gender if speaks_as is not None else None
        unlisted = load_unlisted(paths["tts"], {v.voice_id for v in catalog + saved})
        tiers_unchecked = unlisted is None
        if tiers_unchecked:
            unlisted = {v.voice_id for v in catalog + saved} - set(load_shortlist(paths["shortlist"]))
        plan = plan_cast(
            language=args.language,
            locale=args.locale,
            presentation_locale=os.environ.get("JARVIS_PRESENTATION_LOCALE"),
            hosts=args.host,
            catalog=catalog,
            saved=saved,
            current=current,
            voices=parse_mapping(args.voice, "--voice"),
            series=parse_mapping(args.series_voice, "--series-voice"),
            kept=parse_mapping(args.keep_voice, "--keep-voice"),
            traits=parse_mapping(args.traits, "--traits"),
            genders={k: v.upper() for k, v in parse_mapping(args.gender, "--gender").items()},
            host_languages=parse_mapping(args.host_language, "--host-language"),
            accents=parse_mapping(args.accent, "--accent"),
            new_voices=args.new_voices,
            no_saved=no_saved,
            auto_saved=auto_saved,
            muse_gender=muse_gender,
            stand_ins=stand_ins,
            styles=load_styles(paths["styles"]),
            varieties=load_varieties(paths["varieties"], catalog),
            unoffered=unlisted | excluded,
            plan_english=tiers_unchecked,
            roles=parse_mapping(args.role, "--role"),
            content_hint=args.content_hint,
            design_available=host_design and not args.no_design,
            story=args.format == "story",
        )
        if tiers_unchecked:
            # A host to design is covered by its fallback, which comes from the shortlist too.
            missing_hosts = [host["name"] for host in plan["hosts"]
                             if not (host.get("voice_id") or host.get("start_voice_id")
                                     or host.get("fallback_voice_id"))]
            if missing_hosts:
                raise CastError("voice_shortlist_exhausted", "The preferred shortlist cannot cover every host.",
                                missing_hosts=missing_hosts)
        if excluded:
            plan["excluded_voices"] = sorted(excluded)
        if unchecked:
            plan["saved_voices"] = "left out: tts voice-status failed"
    except CastError as error:
        plan = {"ok": False, "error": error.code, "message": str(error), **error.extra}
    print(json.dumps(plan, ensure_ascii=False, separators=(",", ":")))
    return plan


def speaker_styles(language, speakers, no_style=(), paths=None):
    """generate's `--speaker-description` values: NAME=TEXT for each NAME=VOICE_ID speaker whose voice
    (for a saved design tts withholds, the voice it speaks as) doesn't speak the episode's language,
    except the hosts in `no_style`. Errors leave the episode unstyled rather than failing it."""
    paths = paths or default_paths()
    try:
        base, region = resolve_locale(language, None, None)
        styles = load_styles(paths["styles"])
        if base == "en" or not styles:
            return []
        catalog = load_catalog(paths["catalog"], paths["shortlist"])
        saved = load_saved(paths["saved"])
    except (CastError, OSError, ValueError):
        return []
    skip = set(no_style or [])
    text = style_text(base, region, styles)
    mappings = [tuple(part.strip() for part in mapping.partition("=")[::2]) for mapping in speakers or []]
    # A saved design tts withholds renders as its stand-in, so the stand-in decides the style.
    saved_ids = sorted({voice_id for _, voice_id in mappings if any(v.voice_id == voice_id for v in saved)})
    status = voice_status(paths["tts"], saved_ids) if text and saved_ids else None
    renders = (status.get("voices") or {}) if status else {}
    out = []
    for name, voice_id in mappings:
        if not name or not voice_id or name in skip:
            continue
        voice = _find(renders.get(voice_id), catalog, []) or _find(voice_id, catalog, saved)
        if text and needs_style(voice, base):
            out.append(f"{name}={text}")
    return out


def add_cast_parser(subparsers):
    sp = subparsers.add_parser(
        "cast",
        help="Choose native-language host voices for a non-English episode",
    )
    sp.add_argument("--language", required=True, help="Narration language, such as ja, pt_BR or fr-CA")
    sp.add_argument("--locale", help="Variety when the user asked for one, such as pt-PT or ja-KANSAI")
    sp.add_argument("--host", action="append", required=True,
                    help="Host or character name, main voice first (repeat, one per speaking character)")
    sp.add_argument("--voice", action="append", metavar="NAME=VOICE_ID",
                    help="A voice the user chose for this host; VOICE_ID 'current' is Muse's voice")
    sp.add_argument("--series-voice", action="append", metavar="NAME=VOICE_ID",
                    help="The series' established voice for this host")
    sp.add_argument("--keep-voice", action="append", metavar="NAME=VOICE_ID",
                    help="A saved or current voice an earlier plan picked for this host (from recast_args): kept "
                         "unless --exclude-voice or a refusal names it")
    sp.add_argument("--traits", action="append", metavar="NAME=TEXT",
                    help="Voice traits the user described for this host")
    sp.add_argument("--gender", action="append", metavar="NAME=F|M",
                    help="The host's gender when the user gave or implied one, in any language")
    sp.add_argument("--host-language", action="append", metavar="NAME=LANG",
                    help="This host speaks another language, as in a bilingual show")
    sp.add_argument("--accent", action="append", metavar="NAME=ACCENT",
                    help="The user wants this host to speak with this accent, such as 'American'")
    sp.add_argument("--role", action="append", metavar="NAME=TEXT",
                    help="The host's role, such as 'explains' or 'asks the listener's questions' (shapes a design)")
    sp.add_argument("--content-hint", help="Genre and register in a few words, no names, such as 'a lively tech news briefing'")
    sp.add_argument("--format", choices=FORMATS, default="podcast",
                    help="'story' for an audio story or drama: each --host is a character and its --role says who")
    sp.add_argument("--new-voices", action="store_true", help="The user asked for new voices: don't reuse saved ones")
    # Plans as if saved designs can't speak (tests); tts still names Muse's stand-in.
    sp.add_argument("--no-saved-voices", action="store_true", help=argparse.SUPPRESS)
    sp.add_argument("--design", action="store_true",
                    help="voice.design can make hosts here: plan a design where no saved or library voice fits")
    sp.add_argument("--no-design", action="store_true", help="Design is unavailable or failed: plan without it")
    sp.add_argument("--exclude-voice", action="append", metavar="VOICE_ID",
                    help="A voice the podcast voice service refused: plan without it (repeat)")
    return sp

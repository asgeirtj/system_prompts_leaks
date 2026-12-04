"""Text in fonts that draw a sign in place of the character stored, as Symbol draws m as μ."""

import re

SYMBOL_FONT = re.compile(r"Symbol|Wingdings( [23])?|Webdings", re.I)
_FONT_CODES = {0xF000 + c: c for c in range(256) if chr(c).isprintable()}
_GREEK = str.maketrans(
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
    "αβχδεφγηιϕκλμνοπθρστυϖωξψζΑΒΧΔΕΦΓΗΙϑΚΛΜΝΟΠΘΡΣΤΥςΩΞΨΖ",
)
_NOT_AS_STORED = re.compile("[\"$'@\\\\^`\xa0-\xaf\xb2-\xff\uf000-\uf0ff]+")


def as_drawn(stored: str, font: str) -> str:
    text = stored.translate(_FONT_CODES)
    if font.lower() == "symbol":
        text = _NOT_AS_STORED.sub(r"[Symbol font: \g<0>]", text.translate(_GREEK))
    else:
        text = f"[{font} font: {text}]"
    return re.sub("[\xa0\uf000-\uf0ff]", lambda m: f"U+{ord(m[0]):04X}", text)

"""Print the rows that hold text a symbol font draws as another sign.

Usage: python symbol_rows.py file.xlsx
"""

import os
import re
import sys
from itertools import accumulate
from pathlib import Path

from openpyxl import load_workbook
from openpyxl.cell.read_only import ReadOnlyCell
from openpyxl.worksheet._reader import WorkSheetParser
from openpyxl.xml.functions import fromstring

_FOLDER = str(Path(__file__).resolve().parent)
sys.path.insert(0, _FOLDER)
from office.symbol_fonts import SYMBOL_FONT, as_drawn

MAX_ROWS = 50
MAX_ROW_LENGTH = 1000
_THEME_FONT = "{*}themeElements/{*}fontScheme/{*}%sFont/{*}latin"
_FORMAT_CODES = re.compile(
    r'"([^"]*)"|\\(.)|\[(?!\$[^-])[^][]*]|\[\$([^][]*?)(?:-\w{1,8})?]|@|General'
)


def _theme_fonts(book) -> dict:
    theme = fromstring(book.loaded_theme or b"<none/>")
    found = {kind: theme.find(_THEME_FONT % kind) for kind in ("major", "minor")}
    return {kind: font.get("typeface") for kind, font in found.items() if font is not None}


def _symbol_font(font, name, theme) -> str:
    name = theme.get(font.scheme, name) or ""
    return name if SYMBOL_FONT.fullmatch(name) else ""


def _drawn(text, font) -> str:
    return as_drawn(text, font) if font and re.search(r"[\S\xa0]", text) else text


def _run_shown(run, cell_font, theme) -> str:
    text = str(run)
    if isinstance(run, str):
        return _drawn(text, cell_font)
    if theme.get(run.font.scheme, run.font.rFont):
        return _drawn(text, _symbol_font(run.font, run.font.rFont, theme))
    drawn = _drawn(text, cell_font)
    return text if drawn == text else f"[font unclear: {text} or {drawn}]"


def _format_note(cell, font) -> str:
    try:
        number_format = cell.number_format
    except IndexError:
        return ""
    is_text = isinstance(cell.value, (str, list))
    if is_text and "@" not in number_format and number_format.count(";") < 3:
        return ""
    added = _FORMAT_CODES.sub(r"\1\2\3", number_format)
    if _drawn(added, font) == added:
        return ""
    shown = _FORMAT_CODES.sub(
        lambda m: _drawn(m[m.lastindex], font) if m.lastindex in (1, 2) else m[0], number_format
    )
    return f" [number format in {font} font: {shown}]"


def _shown(cell, theme) -> str:
    font = _symbol_font(cell.font, cell.font.name, theme)
    if isinstance(cell.value, (str, list)):
        runs = [cell.value] if isinstance(cell.value, str) else cell.value
        text = "".join(_run_shown(run, font, theme) for run in runs)
    elif font and isinstance(cell.value, bool):
        text = as_drawn(str(cell.value).upper(), font)
    else:
        text = _drawn(str(cell.value), "" if font.lower() == "symbol" else font)
    return text + _format_note(cell, font) if font else text


def _one_line(text) -> str:
    return re.sub(r"[\s\0-\x1f\x7f-\x9f]+", " ", text).strip()


def _no_symbol_font_text(text) -> bool:
    return not re.search("[\u0391-\u03d6]|symbol font", text, re.I)


def _cut(text, length) -> str:
    return text[:length] + " [rest cut]" if len(text) > length else text


def _near_first_sign(cell, text) -> str:
    start = max(0, len(os.path.commonprefix([text, str(cell.value)])) - 40)
    return f"{cell.coordinate} {'...' if start else ''}{_cut(text[start:], 100)}"


def _row(cells, texts) -> str:
    row = _one_line(" | ".join(texts))
    if len(row) <= MAX_ROW_LENGTH:
        return row
    ends = accumulate(len(text) + len(" | ") for text in texts)
    late = [
        _near_first_sign(cell, text)
        for cell, text, end in zip(cells, texts, ends)
        if end > MAX_ROW_LENGTH and text != str(cell.value)
    ]
    listed = _one_line(" | ".join(sorted(late, key=_no_symbol_font_text))) or "none"
    row, listed = _cut(row, MAX_ROW_LENGTH), _cut(listed, MAX_ROW_LENGTH)
    return f"{row} Cut cells drawn as another sign: {listed}"


def _may_format_its_own_text(sheet) -> bool:
    with sheet._get_source() as source:
        tail = b""
        while chunk := source.read(1 << 20):
            if any(sign in tail + chunk for sign in (b"rPr", b"\0", b"<!D")):
                return True
            tail = chunk[-2:]
    return False


def symbol_rows(path) -> list[str]:
    book = load_workbook(path, read_only=True, rich_text=True, keep_links=False)
    theme = _theme_fonts(book)
    shared = book.worksheets[0]._shared_strings if book.worksheets else []
    runs = (run for text in shared if isinstance(text, list) for run in text)
    fonts = [(font, font.name) for font in book._fonts]
    fonts += [(run.font, run.font.rFont) for run in runs if not isinstance(run, str)]
    named = any(_symbol_font(font, name, theme) for font, name in fonts)
    first, last = [], []
    for sheet in book:
        if not (named or _may_format_its_own_text(sheet)):
            continue
        title = _cut(_one_line(sheet.title), 100)
        with sheet._get_source() as source:
            parser = WorkSheetParser(
                source,
                sheet._shared_strings,
                data_only=True,
                epoch=book.epoch,
                date_formats=book._date_formats,
                timedelta_formats=book._timedelta_formats,
                rich_text=True,
            )
            for number, found in parser.parse():
                cells = [ReadOnlyCell(sheet, **c) for c in found if c["value"] is not None]
                texts = [_shown(cell, theme) for cell in cells]
                signs = [text for cell, text in zip(cells, texts) if text != str(cell.value)]
                if signs:
                    rows = last if all(map(_no_symbol_font_text, signs)) else first
                    rows.append(f"{title} row {number}: {_row(cells, texts)}")
    return first + last


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("Usage: python symbol_rows.py file.xlsx")
    try:
        rows = symbol_rows(sys.argv[1])
    except Exception as e:
        error = _one_line(f"Error: cannot read {sys.argv[1]}: {str(e) or type(e).__name__}")
        sys.exit(error[:MAX_ROW_LENGTH])
    sys.stdout.reconfigure(errors="backslashreplace")
    end = "No other row has such text." if rows else "No cell text is drawn as another sign."
    if len(rows) > MAX_ROWS:
        end = (
            f"Affected rows not shown: {len(rows) - MAX_ROWS}. To list all, add {_FOLDER!r}"
            " to sys.path, import symbol_rows and call symbol_rows.symbol_rows(path)."
        )
    try:
        print(*rows[:MAX_ROWS], end, sep="\n", flush=True)
    except BrokenPipeError:
        os.dup2(os.open(os.devnull, os.O_WRONLY), sys.stdout.fileno())


if __name__ == "__main__":
    main()

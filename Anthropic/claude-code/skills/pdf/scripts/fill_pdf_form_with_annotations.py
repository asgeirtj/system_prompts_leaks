import json
import re
import sys
import unicodedata

from pypdf import PdfReader, PdfWriter, Transformation
from pypdf.annotations import FreeText
from pypdf.generic import (
    ArrayObject, DecodedStreamObject, DictionaryObject, FloatObject, NameObject, NumberObject, TextStringObject,
)



LINE_SPACING = 1.2

HELVETICA_WIDTHS = [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
    556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 761,
    556, 0, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 0, 611, 0,
    0, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 0, 500, 667,
    278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333,
    400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611,
    667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278,
    722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611,
    556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500,
]

LOOKALIKES = str.maketrans({
    "\u2010": "-", "\u2011": "-", "\u2212": "-", "\u03bc": "\u00b5",
    "\ufb00": "ff", "\ufb01": "fi", "\ufb02": "fl", "\ufb03": "ffi", "\ufb04": "ffl",
})

INVISIBLE = (
    "\u00ad\u200b\u200c\u200d\u2060\u200e\u200f\u061c\u202a\u202b\u202c\u202d\u202e\u2066\u2067\u2068\u2069"
    "\ufeff\ufe0e\ufe0f"
)


def without_controls(text):
    return "\n".join(
        "".join(c for c in line if c == "\t" or unicodedata.category(c) not in ("Cc", "Cs"))
        for line in text.splitlines()
    )


def lines_to_draw(text):
    lines = unicodedata.normalize("NFC", text).rstrip().splitlines()
    return ["".join(c for c in re.sub(r"\s", " ", line) if c not in INVISIBLE) for line in lines]


def refuse(problem):
    sys.exit(f"Error: {problem}. Nothing was written.")


def text_width(line, font_size):
    return sum(HELVETICA_WIDTHS[byte - 32] for byte in line) * font_size / 1000


def text_height(line_count, font_size):
    return font_size * (1.25 + LINE_SPACING * (line_count - 1))


def wrap(line, font_size, width):
    if text_width(line, font_size) <= width:
        return [line]
    lines = [b""]
    for word in line.split():
        joined = lines[-1] + b" " + word if lines[-1] else word
        if text_width(joined, font_size) <= width:
            lines[-1] = joined
            continue
        if lines[-1]:
            lines.append(b"")
        for i in range(len(word)):
            if lines[-1] and text_width(lines[-1] + word[i:i + 1], font_size) > width:
                lines.append(b"")
            lines[-1] += word[i:i + 1]
    return lines


def text_style(font_size, font_color):
    red, green, blue = (int(font_color[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return f"/Helv {font_size:.3f} Tf {red:.3f} {green:.3f} {blue:.3f} rg"


def appearance_stream(lines, width, height, turn, font_size, font_color, font):
    stream = DecodedStreamObject()
    stream.set_data(
        f"BT {text_style(font_size, font_color)} "
        f"{font_size * LINE_SPACING:.3f} TL 0 {height - font_size:.3f} Td ".encode()
        + b" T* ".join(b"<" + line.hex().encode() + b"> Tj" for line in lines)
        + b" ET"
    )
    stream.update({
        NameObject("/Type"): NameObject("/XObject"),
        NameObject("/Subtype"): NameObject("/Form"),
        NameObject("/BBox"): ArrayObject(FloatObject(v) for v in (0, 0, width, height)),
        NameObject("/Matrix"): ArrayObject(FloatObject(v) for v in (*turn, 0, 0)),
        NameObject("/Resources"): DictionaryObject({
            NameObject("/Font"): DictionaryObject({NameObject("/Helv"): font}),
        }),
    })
    return stream


def shown_page(page):
    box = page.mediabox
    left, right = sorted((float(box.left), float(box.right)))
    bottom, top = sorted((float(box.bottom), float(box.top)))
    width, height = right - left, top - bottom
    rotation = page["/Rotate"] if "/Rotate" in page else 0
    rotation = rotation % 360 if isinstance(rotation, (int, float)) else 0
    if rotation == 90:
        return height, width, (bottom, -left), Transformation((0, 1, -1, 0, right, bottom))
    if rotation == 180:
        return width, height, (left, -bottom), Transformation((-1, 0, 0, -1, right, top))
    if rotation == 270:
        return height, width, (bottom, -left), Transformation((0, -1, 1, 0, left, top))
    return width, height, (left, -bottom), Transformation((1, 0, 0, 1, left, bottom))


def transform_from_image_coords(bbox, image_width, image_height, pdf_width, pdf_height):
    x_scale = pdf_width / image_width
    y_scale = pdf_height / image_height

    left = bbox[0] * x_scale
    right = bbox[2] * x_scale

    top = pdf_height - (bbox[1] * y_scale)
    bottom = pdf_height - (bbox[3] * y_scale)

    return left, bottom, right, top


def transform_from_pdf_coords(bbox, pdf_height, pdfplumber_origin):
    left = bbox[0] - pdfplumber_origin[0]
    right = bbox[2] - pdfplumber_origin[0]

    top = pdf_height - (bbox[1] - pdfplumber_origin[1])
    bottom = pdf_height - (bbox[3] - pdfplumber_origin[1])

    return left, bottom, right, top


def fill_pdf_form(input_pdf_path, fields_json_path, output_pdf_path):
    
    with open(fields_json_path, "r") as f:
        fields_data = json.load(f)
    
    reader = PdfReader(input_pdf_path)
    writer = PdfWriter()
    
    writer.append(reader)

    helvetica = writer._add_object(DictionaryObject({
        NameObject("/Type"): NameObject("/Font"),
        NameObject("/Subtype"): NameObject("/Type1"),
        NameObject("/BaseFont"): NameObject("/Helvetica"),
        NameObject("/Encoding"): NameObject("/WinAnsiEncoding"),
    }))

    annotations = []
    left_to_viewers = []
    for field in fields_data["form_fields"]:
        name = field.get("description") or field.get("field_label") or "an entry with no description"
        page_num = field["page_number"]
        if type(page_num) is not int or not 1 <= page_num <= len(reader.pages):
            refuse(f"page_number of `{name}` must be a whole number from 1 to {len(reader.pages)}, not {page_num!r}")

        page_info = next(p for p in fields_data["pages"] if p["page_number"] == page_num)
        pdf_width, pdf_height, pdfplumber_origin, to_page = shown_page(reader.pages[page_num - 1])

        if "pdf_width" in page_info:
            transformed_entry_box = transform_from_pdf_coords(
                field["entry_bounding_box"],
                pdf_height, pdfplumber_origin
            )
        else:
            image_width = page_info["image_width"]
            image_height = page_info["image_height"]
            transformed_entry_box = transform_from_image_coords(
                field["entry_bounding_box"],
                image_width, image_height,
                pdf_width, pdf_height
            )
        
        if "entry_text" not in field or "text" not in field["entry_text"]:
            continue
        entry_text = field["entry_text"]
        text = entry_text["text"]
        if not text and (isinstance(text, bool) or not isinstance(text, (int, float))):
            continue
        text = without_controls(str(text))

        font_name = entry_text.get("font", "Arial")
        given_size = entry_text.get("font_size")
        try:
            font_size = 14 if given_size is None else float(given_size)
        except (TypeError, ValueError, OverflowError):
            font_size = 0
        if isinstance(given_size, bool) or not 0 < font_size < 1000:
            refuse(f"font_size of `{name}` must be a number of points above 0 and below 1000, not {given_size!r}")
        given_color = entry_text.get("font_color")
        font_color = "000000" if given_color is None else str(given_color).lstrip("#")
        if not re.fullmatch("[0-9a-fA-F]{6}", font_color):
            refuse(f"font_color of `{name}` must be six hex digits such as FF0000, not {given_color!r}")

        left, right = sorted(transformed_entry_box[0::2])
        bottom, top = sorted(transformed_entry_box[1::2])
        try:
            encoded = [line.translate(LOOKALIKES).encode("cp1252") for line in lines_to_draw(text)]
        except UnicodeEncodeError:
            appearance = None
            left_to_viewers.append(text)
            bottom = min(bottom, top - text_height(1, font_size))
        else:
            lines = [part for line in encoded for part in wrap(line, font_size, right - left)]
            bottom = min(bottom, top - text_height(len(lines), font_size))
            right = max(right, left + max((text_width(line, font_size) for line in lines), default=0))
            appearance = appearance_stream(
                lines, right - left, top - bottom, to_page.ctm[:4], font_size, font_color, helvetica
            )

        x0, y0 = to_page.apply_on((left, bottom))
        x1, y1 = to_page.apply_on((right, top))
        annotation = FreeText(
            text=text,
            rect=(min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)),
            font=font_name,
            font_size=f"{font_size:g}pt",
            font_color=font_color,
            border_color=None,
            background_color=None,
        )
        annotation[NameObject("/F")] = NumberObject(4)
        annotation[NameObject("/DA")] = TextStringObject(text_style(font_size, font_color))
        if appearance is not None:
            annotation[NameObject("/AP")] = DictionaryObject({NameObject("/N"): writer._add_object(appearance)})
        annotations.append(annotation)
        writer.add_annotation(page_number=page_num - 1, annotation=annotation)
        
    with open(output_pdf_path, "wb") as output:
        writer.write(output)
    
    print(f"Successfully filled PDF form and saved to {output_pdf_path}")
    print(f"Added {len(annotations)} text annotations")
    if left_to_viewers:
        print(
            "Warning: the font used (Helvetica) lacks some characters in these entries, so how they look "
            "is left to each PDF viewer. Chrome and poppler leave those characters out, or show nothing. "
            "Don't change the text without asking the user. Either tell the user, or fill the original PDF "
            "again without these entries and write them yourself with a font that has the characters. "
            f"The entries: {left_to_viewers}"
        )


if __name__ == "__main__":
    if len(sys.argv) != 4:
        print("Usage: fill_pdf_form_with_annotations.py [input pdf] [fields.json] [output pdf]")
        sys.exit(1)
    input_pdf = sys.argv[1]
    fields_json = sys.argv[2]
    output_pdf = sys.argv[3]
    
    sys.stdout.reconfigure(errors="backslashreplace")
    fill_pdf_form(input_pdf, fields_json, output_pdf)

"""Builds the figure review skill's deck so that no native parser or decompressor reads a figure file.

What must be unpacked is unpacked in Python, where a crafted file can raise an error but can't corrupt memory. The
rest is copied still compressed, so the deck holds the figure files' own bytes and is not sanitized. This file is
loaded by exec among a script's own names, so the names it defines start with deck_, DECK_ or Deck."""

import contextlib
import io
import itertools
import math
import re
import struct
import zlib
from unittest import mock

DECK_MOST_BYTES = 160_000_000  # the most that one picture, or a deck's PDFs together, may unpack to, but see deck_most_bytes
DECK_MOST_QUICK_BYTES = 420_000_000  # fits RGBA line art of 7.2 by 9.7 inches, a journal's full page, at 1200 dots an inch
DECK_QUICK_PACKED_BYTES = 40_000_000
DECK_TOO_MANY_PIXELS = 65_536  # along one side
DECK_MOST_PIXELS = 178_956_970  # Pillow's limit. A viewer of the page allocates by the size that a file claims.

# What each length and distance code stands for, and how many extra bits it takes (RFC 1951, 3.2.5).
DECK_LENGTH_BASE = (3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258)
DECK_LENGTH_EXTRA = (0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0)
DECK_DISTANCE_BASE = (1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577)
DECK_DISTANCE_EXTRA = (0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13)
DECK_CODE_LENGTH_ORDER = (16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15)
DECK_JPEG_MARKER = re.compile(rb"\xff[^\0\xd0-\xd7\xff]")  # the bytes left out can follow 0xFF inside a scan's data
DECK_TIFF_STARTS = (b"II*\0", b"MM\0*")
DECK_NO_OTHER_WAY = "Do not build the deck another way: go on as step 5 of the figure review skill says where no deck can be written."


class DeckRefused(BaseException):
    """Refuses a figure. It isn't an Exception because pypdf catches those and can go on with part of a page missing."""


def deck_huffman_table(lengths):
    """Lookup table indexed by the next max(lengths) bits of input. An entry is symbol << 4 | code length, or 0
    where no code matches."""
    longest = max(lengths)
    table = [0] * (1 << longest)
    code = previous = 0
    for length, symbol in sorted((n, s) for s, n in enumerate(lengths) if n):
        code <<= length - previous
        previous = length
        if code >> length:
            raise ValueError("damaged stream")
        first = int(format(code, f"0{length}b")[::-1], 2)  # the stream holds a code's bits in reverse order
        table[first::1 << length] = [symbol << 4 | length] * (1 << (longest - length))
        code += 1
    return table


DECK_FIXED_TABLES = deck_huffman_table([8] * 144 + [9] * 112 + [7] * 24 + [8] * 8), deck_huffman_table([5] * 30)


def deck_inflate(data, limit=DECK_MOST_BYTES):
    """What the zlib stream data holds (RFC 1950 and 1951). Raises ValueError or IndexError for a stream that is
    damaged, cut short or over limit bytes. The header and the checksum are not read."""
    pos, value, count = 2, 0, 0  # value holds count bits of input, and pos is the next byte to load
    out, blocks, last = bytearray(), 0, 0

    def take(n, table=None):
        """The next n bits, or with a table the next symbol."""
        nonlocal pos, value, count
        if count < 16:
            value |= int.from_bytes(data[pos:pos + 4], "little") << count
            pos += 4
            count += 32
        if table:
            result, n = divmod(table[value & (len(table) - 1)], 16)
        else:
            result = value & ((1 << n) - 1)
        value >>= n
        count -= n
        if not n or pos - (count >> 3) > len(data):
            raise ValueError("damaged stream")
        return result

    while not last:
        last, kind = take(1), take(2)
        if kind == 0:  # stored: whole bytes, from the next byte boundary
            pos -= count >> 3
            size = int.from_bytes(data[pos:pos + 2], "little")
            out += data[pos + 4:pos + 4 + size]
            pos, value, count = pos + 4 + size, 0, 0
            continue
        if kind == 1:
            literals, distances = DECK_FIXED_TABLES
        elif kind == 2:
            blocks += 1
            if blocks > 4 + len(data) // 256:  # each builds its own tables, so many tiny ones would take long
                raise ValueError("too many blocks")
            n_literals, n_distances, lengths = take(5) + 257, take(5) + 1, [0] * 19
            for i in DECK_CODE_LENGTH_ORDER[:take(4) + 4]:
                lengths[i] = take(3)
            table, lengths = deck_huffman_table(lengths), []
            while len(lengths) < n_literals + n_distances:
                symbol = take(0, table)
                if symbol < 16:
                    lengths.append(symbol)
                elif symbol == 16:
                    lengths += [lengths[-1]] * (3 + take(2))
                else:
                    lengths += [0] * (3 + take(3) if symbol == 17 else 11 + take(7))
            literals, distances = deck_huffman_table(lengths[:n_literals]), deck_huffman_table(lengths[n_literals:])
        else:
            raise ValueError("damaged stream")
        literal_mask, distance_mask = len(literals) - 1, len(distances) - 1
        while True:  # the hot loop, so it does the work of take() inline
            if count < 48:  # a length and distance pair takes at most 48 bits
                if len(out) > limit or pos - (count >> 3) > len(data):
                    raise ValueError("damaged or too large")
                value |= int.from_bytes(data[pos:pos + 8], "little") << count
                pos += 8
                count += 64
            entry = literals[value & literal_mask]
            symbol, n = entry >> 4, entry & 15
            value >>= n
            count -= n
            if symbol < 256:
                if not n:
                    raise ValueError("damaged stream")
                out.append(symbol)
                continue
            if symbol == 256:
                break
            n = DECK_LENGTH_EXTRA[symbol - 257]
            length = DECK_LENGTH_BASE[symbol - 257] + (value & ((1 << n) - 1))
            value >>= n
            count -= n
            entry = distances[value & distance_mask]
            symbol, n = entry >> 4, entry & 15
            value >>= n
            count -= n
            n = DECK_DISTANCE_EXTRA[symbol]
            distance = DECK_DISTANCE_BASE[symbol] + (value & ((1 << n) - 1))
            value >>= n
            count -= n
            start = len(out) - distance
            if not entry or start < 0:
                raise ValueError("damaged stream")
            if distance >= length:
                out += out[start:start + length]
            else:  # the copy overlaps its output, so the tail repeats
                out += (out[start:] * (length // distance + 1))[:length]
    if len(out) > limit or pos - (count >> 3) > len(data):
        raise ValueError("damaged or too large")
    return bytes(out)


def deck_lzw(data, limit, gif_bits=0):
    """What a TIFF strip packed with LZW holds (TIFF 6.0, section 13), up to about limit bytes. For a GIF frame (GIF89a,
    appendix F), gif_bits is its minimum code size and data is its blocks without their length bytes."""
    start = [bytes([i]) for i in range(1 << (gif_bits or 8))] + [b"", b""]
    reset, end = len(start) - 2, len(start) - 1  # the codes that reset the table and end the data
    early = not gif_bits  # a TIFF widens its codes one table entry early
    out, table, previous, width, value, count = bytearray(), start[:], b"", reset.bit_length(), 0, 0
    for byte in data:
        value = value | byte << count if gif_bits else value << 8 | byte  # a GIF fills each code from its low bit
        count += 8
        while count >= width:
            count -= width
            if gif_bits:
                code, value = value & ((1 << width) - 1), value >> width
            else:
                code, value = value >> count, value & ((1 << count) - 1)
            if code == reset:
                table, previous, width = start[:], b"", reset.bit_length()
                continue
            if code == end or len(out) > limit:
                return out
            entry = previous + previous[:1] if code == len(table) else table[code]
            out += entry
            if previous:
                table.append(previous + entry[:1])
                width = min(12, (len(table) + early).bit_length())
            previous = entry
    return out


def deck_packbits(data, limit):
    """What a TIFF strip packed with PackBits holds (TIFF 6.0, section 9), up to about limit bytes."""
    out, pos = bytearray(), 0
    while pos < len(data) and len(out) < limit:
        n = data[pos]
        out += data[pos + 1:pos + 2 + n] if n < 128 else data[pos + 1:pos + 2] * ((257 - n) % 129)
        pos += 2 + n if n < 128 else 1 if n == 128 else 2
    return out


def deck_most_bytes(depth, packed):
    """The most that a PNG or TIFF picture may unpack to, where depth is its bits a sample and packed is the bytes that
    its pixels take up in the file."""
    # Unpacking takes time for each packed byte and, where samples have over 8 bits, for each sample.
    return DECK_MOST_QUICK_BYTES if depth <= 8 and packed <= DECK_QUICK_PACKED_BYTES else DECK_MOST_BYTES


def deck_unfilter(rows, stride, first):
    """One byte of each 16-bit grey sample, the high byte (first is 1) or the low byte (2), with the PNG row filters
    undone (PNG, section 9)."""
    out, above = bytearray(), bytes(stride // 2)
    for pos in range(0, len(rows), stride):
        kind, row, left, corner = rows[pos], rows[pos + first:pos + stride:2], 0, 0
        if kind == 1:
            row = bytes([total & 255 for total in itertools.accumulate(row)])
        elif kind == 2:
            row = bytes([(byte + up) & 255 for byte, up in zip(row, above)])
        elif kind == 3:
            row = bytes([left := (byte + (left + up >> 1)) & 255 for byte, up in zip(row, above)])
        elif kind == 4:
            row, filtered = bytearray(), row
            for byte, up in zip(filtered, above):  # of three neighbours, the nearest to left + up - corner
                from_left, from_up, from_corner = abs(up - corner), abs(left - corner), abs(left + up - 2 * corner)
                nearest = left if from_left <= from_up and from_left <= from_corner else up if from_up <= from_corner else corner
                left, corner = (byte + nearest) & 255, up
                row.append(left)
        elif kind:
            raise ValueError("damaged")
        out += row
        above = row
    return out


def deck_top_bits(high, low):
    """8-bit greys for 16-bit greys given as their high bytes and their low bytes. Cameras fill 8 to 14 of the 16
    bits, so these are the top 8 bits in use."""
    used = max(high).bit_length()
    # For all pixels at once, the new byte is high << (8 - used) | low >> used.
    return bytearray((int.from_bytes(high.translate(bytes(i << 8 - used & 255 for i in range(256))), "big")
                      | int.from_bytes(low.translate(bytes(i >> used for i in range(256))), "big")
                      ).to_bytes(len(high), "big"))


def deck_image(width, height, colour_space, depth, entries, data):
    """A PDF image object. entries are more of its dictionary's entries."""
    head = (f"<</Subtype/Image/Width {width}/Height {height}/ColorSpace {colour_space}/BitsPerComponent {depth}"
            f"{entries}/Length {len(data)}>>stream\n")
    return head.encode() + data + b"\nendstream"


def deck_indexed(palette):
    """The PDF colour space of a palette given as red, green and blue bytes."""
    return f"[/Indexed/DeviceRGB {len(palette) // 3 - 1}<{palette.hex()}>]"


def deck_jpeg(data):
    """(width, height, PDF image objects) of a JPEG file's first picture, without its metadata (place, preview)."""
    kept, frame, marker, pos = bytearray(b"\xff\xd8"), None, None, 2
    while marker != 0xD9:  # the end marker
        start = DECK_JPEG_MARKER.search(data, pos).start()
        if marker == 0xDA:  # a scan's data runs up to the next marker
            kept += data[pos:start]
        marker = data[start + 1]
        pos = start + 2 + (marker != 0xD9) * int.from_bytes(data[start + 2:start + 4], "big")
        if (marker, data[start + 4:start + 9]) in ((0xE0, b"JFIF\0"), (0xEE, b"Adobe")):
            # A viewer reads from these how colour is stored, in the first 12 bytes. Two zeros give JFIF no preview.
            body = data[start + 4:pos][:12] + bytes(2 * (marker == 0xE0))
            kept += struct.pack(">BBH", 0xFF, marker, 2 + len(body)) + body
        elif marker in b"\xc0\xc1\xc2\xc4\xd9\xda\xdb\xdd":  # the frame types that PDF viewers decode, tables and scans
            kept += data[start:pos]
            if marker <= 0xC2:
                frame = frame or start
    if not frame:
        raise ValueError("another frame type")
    depth, height, width, channels = struct.unpack_from(">BHHB", data, frame + 4)
    if depth != 8:
        raise ValueError("not 8 bits a sample")
    # Adobe's programs store CMYK inverted, so /Decode inverts every CMYK file back, as Pillow does.
    colour_space = {1: "/DeviceGray", 3: "/DeviceRGB", 4: "/DeviceCMYK/Decode[1 0 1 0 1 0 1 0]"}[channels]
    return width, height, [deck_image(width, height, colour_space, 8, "/Filter/DCTDecode", bytes(kept))]


def deck_png(data):
    """(width, height, PDF image objects) of a PNG file."""
    chunks, pos, name = {}, 8, None
    while name != b"IEND":
        size, name = struct.unpack_from(">I4s", data, pos)
        chunks.setdefault(name, []).append(data[pos + 8:pos + 8 + size])
        pos += size + 12
    width, height, depth, kind, _, _, interlaced = struct.unpack(">IIBBBBB", chunks[b"IHDR"][0])
    if interlaced or depth not in {0: (1, 2, 4, 8, 16), 2: (8, 16), 3: (1, 2, 4, 8), 4: (8, 16), 6: (8, 16)}[kind]:
        raise ValueError("interlaced or damaged")
    colours = 3 if kind in (2, 6) else 1
    colour_space = "/DeviceRGB" if colours == 3 else "/DeviceGray"
    if kind == 3:
        colour_space = deck_indexed(chunks[b"PLTE"][0])

    def image(colour_space, colours, depth, rows, entries=""):
        return deck_image(width, height, colour_space, depth, f"{entries}/Filter/FlateDecode/DecodeParms<</Predictor 15"
                          f"/Colors {colours}/BitsPerComponent {depth}/Columns {width}>>", rows)

    rows, has_alpha = b"".join(chunks[b"IDAT"]), kind in (4, 6)
    if not has_alpha and (kind, depth) != (0, 16):
        return width, height, [image(colour_space, colours, depth, rows)]
    # Alpha and 16-bit grey need the rows unpacked: a PDF keeps alpha in an image of its own, and 8 bits a sample do.
    # Filtered rows can be split apart: a PNG filter predicts each byte only from the same byte of nearby pixels.
    step = depth // 8
    stride = 1 + width * (colours + has_alpha) * step
    if max(width, height) >= DECK_TOO_MANY_PIXELS or stride * height > deck_most_bytes(depth, len(rows)):
        raise ValueError("too large")
    rows = deck_inflate(rows, stride * height)
    if len(rows) != stride * height:
        raise ValueError("cut short")
    if not has_alpha:
        grey = deck_unfilter(rows, stride, 1)
        if max(grey) < 128:  # otherwise the high bytes are the top 8 bits in use
            grey = deck_top_bits(grey, deck_unfilter(rows, stride, 2))
        return width, height, [deck_image(width, height, colour_space, 8, "/Filter/FlateDecode", zlib.compress(grey))]
    colour, alpha = bytearray(), bytearray()
    for pos in range(0, len(rows), stride):
        row = bytearray(rows[pos + 1:pos + stride:step])
        alpha += rows[pos:pos + 1] + row[colours::colours + 1]
        del row[colours::colours + 1]
        colour += rows[pos:pos + 1] + row
    return width, height, [image(colour_space, colours, 8, zlib.compress(colour), "/SMask 6 0 R"),
                           image("/DeviceGray", 1, 8, zlib.compress(alpha))]


def deck_bmp(data):
    """(width, height, PDF image objects) of an uncompressed BMP file. Alpha is dropped."""
    start, head, width, height, _, depth, packing, count = struct.unpack_from("<IIiiHHI12xI", data, 10)
    order, height = (1, -height) if height < 0 else (-1, height)  # a positive height lists the rows from the bottom
    stride, used = (width * depth + 31) // 32 * 4, (width * depth + 7) // 8
    if (head not in (40, 52, 56, 108, 124) or depth not in {0: (1, 4, 8, 24, 32), 3: (24, 32)}[packing]
            or width < 1 or max(width, height) >= DECK_TOO_MANY_PIXELS or stride * height > DECK_MOST_BYTES):
        raise ValueError("not a plain BMP")
    rows = b"".join(data[pos:pos + used] for pos in range(start, start + stride * height, stride)[::order])
    if len(rows) < used * height:
        raise ValueError("cut short")
    # Colours, in the pixels or in the palette, are blue, green and red, unless packing 3 gives a mask for each.
    step = depth // 8 if depth > 8 else 4
    stored = rows if depth > 8 else data[14 + head:14 + head + 4 * min(count or 256, 1 << depth)].ljust(4 << depth, b"\0")
    masks = struct.unpack_from("<3I", data, 54) if packing else (0xFF0000, 0xFF00, 0xFF)
    colours = bytearray(len(stored) // step * 3)
    for channel, mask in enumerate(masks):
        colours[channel::3] = stored[(0xFF, 0xFF00, 0xFF0000, 0xFF000000).index(mask)::step]
    colour_space, rows = ("/DeviceRGB", colours) if depth > 8 else (deck_indexed(colours), rows)
    return width, height, [deck_image(width, height, colour_space, min(depth, 8), "/Filter/FlateDecode", zlib.compress(rows))]


def deck_gif(data):
    """(width, height, PDF image objects) of a GIF file's first frame, without any margin that the file sets around
    it. A transparent pixel shows its palette colour, as with Pillow's convert("RGB")."""
    pos, width = 13 + (data[10] >> 7) * (6 << (data[10] & 7)), None
    palette = data[13:pos]
    while width is None:  # each extension (0x21), then the frame (0x2C), has a header and blocks led by their length
        if data[pos] == 0x2C:
            width, height, flags = struct.unpack_from("<HHB", data, pos + 5)
            start, pos = pos + 10, pos + 9 + (flags >> 7) * (6 << (flags & 7))
            palette = data[start:pos + 1] or palette
        elif data[pos] != 0x21:
            raise ValueError("damaged")
        bits, pos, packed = data[pos + 1], pos + 3, bytearray()
        while data[pos - 1]:
            packed += data[pos:pos + data[pos - 1]]
            pos += 1 + data[pos - 1]
    if not palette or not 2 <= bits <= 8 or width * height > DECK_MOST_BYTES:
        raise ValueError("not a plain GIF")
    rows = deck_lzw(packed, width * height, bits)
    if len(rows) < width * height:
        raise ValueError("cut short")
    if flags & 64:  # interlaced: stored in four passes, each given as (first row, step)
        order = [row for first, step in ((0, 8), (4, 8), (2, 4), (1, 2)) for row in range(first, height, step)]
        rows = b"".join(rows[n * width:(n + 1) * width] for n in sorted(range(height), key=order.__getitem__))
    return width, height, [deck_image(width, height, deck_indexed(palette.ljust(768, b"\0")), 8, "/Filter/FlateDecode",
                                      zlib.compress(rows))]


def deck_greys(rows, form):
    """8-bit greys for rows of floating-point numbers, where form is one row's struct format. NaN is black."""
    def values():
        return itertools.chain.from_iterable(struct.iter_unpack(form, rows))

    # The range shown comes from up to about 100,000 pixels, less those with the lowest or the highest value, which may
    # mark "no data", and then the lowest and highest 0.5%, which may be stray. It starts at 0 or under and reaches at
    # least the lower of the highest value and 255, so nothing that Pillow's convert("RGB") draws in grey is clipped.
    highest = max(filter(math.isfinite, values()), default=0)
    seen = sorted([highest, *filter(math.isfinite, itertools.islice(values(), 0, None, len(rows) // 400_000 + 1))])
    seen = [value for value in seen if seen[0] < value < highest] or seen
    black, white = min(0, seen[len(seen) // 200]), max(seen[-1 - len(seen) // 200], min(highest, 255))
    span = white - black or 1
    # A span under 256 grows to a power of two, so data that fills 0 to 255 is drawn as it is and 0 to 1 fills the greys.
    scale = 256 / max(span, min(256, 2 ** math.ceil(math.log2(span))))
    return bytearray(int(grey) if 0 < (grey := (v - black) * scale) < 255 else 255 * (grey > 0) for v in values())


def deck_jpeg_strips(strips, tables, height, strip_height, is_ycbcr):
    """One JPEG file made of a TIFF's JPEG strips, joined by restart markers, where a decoder starts afresh. Raises for
    strips that can't be joined that way."""
    heads, scans = set(), bytearray()
    for number, strip in enumerate(strips):
        pos, marker = 2, None
        while marker != 0xDA:  # the scan's header, which the scan's data follows
            marker = strip[pos + 1]
            if marker in (0xC0, 0xC1):
                frame = pos
            pos += 2 + int.from_bytes(strip[pos + 2:pos + 4], "big")
        end = DECK_JPEG_MARKER.search(strip, pos).start()
        heads.add((strip[2:frame + 5], strip[frame + 7:pos], strip[end + 1]))  # all but the height, which can differ
        scans += strip[pos:end] + bytes([0xFF, 0xD0 + number % 8])
    ((before, after, last),) = heads  # strips whose headers differ can't be joined
    width, channels = struct.unpack_from(">HB", after)
    sampling = after[4:3 + 3 * channels:3] if channels > 1 else b"\x11"
    across, down = 8 * max(n >> 4 for n in sampling), 8 * max(n & 15 for n in sampling)  # pixels in one coded unit
    joined = len(strips) > 1
    # Viewers disagree on the colours of a strip that the TIFF calls RGB and its own JFIF header calls YCbCr.
    if (last != 0xD9 or len(strips) != -(-height // strip_height)
            or (channels == 3 and not is_ycbcr and b"JFIF\0" in before)
            or (joined and (strip_height % down or b"\xff\xdd\0\4" in tables + before + after))):
        raise ValueError("strips that can't be joined")
    restart = struct.pack(">3H", 0xFFDD, 4, -(-width // across) * strip_height // down) if joined else b""
    return (b"\xff\xd8\xff\xee\0\x0eAdobe\0d\0\0\0\0" + bytes([is_ycbcr]) + tables[2:-2] + restart + before
            + struct.pack(">H", height) + after + scans[:-2] + b"\xff\xd9")


def deck_tiff(data, copy_packed=False):
    """(width, height, PDF image objects) of a TIFF file's first page. Alpha is dropped, as Pillow's convert("RGB")
    does, unless grey or RGB colours are stored multiplied by it. With copy_packed, JPEG data and one strip of fax data
    are copied still compressed. Without it, such a file raises."""
    order = "<" if data[:2] == b"II" else ">"
    (pos,) = struct.unpack_from(order + "I", data, 4)
    (count,) = struct.unpack_from(order + "H", data, pos)
    tags = {}
    for pos in range(pos + 2, pos + 2 + 12 * count, 12):
        tag, kind, n, far = struct.unpack_from(order + "HHII", data, pos)
        if kind in (3, 4, 7) and 256 <= tag <= 347 and tag not in tags and n <= 65_536:
            form = f"{order}{n}{ {3: 'H', 4: 'I', 7: 'B'}[kind]}"
            tags[tag] = struct.unpack_from(form, data, far if struct.calcsize(form) > 4 else pos + 8)
    (width,), (height,), (kind,) = tags[256], tags[257], tags[262]
    depth, packing, samples, predictor = (tags.get(tag, (1,))[0] for tag in (258, 259, 277, 317))
    if packing in (1, 32773):  # no packing and PackBits have no predictor, whatever the tag says
        predictor = 1
    colours = {0: 1, 1: 1, 2: 3, 3: 1, 5: 4, 6: 3}[kind]
    floating = (depth, samples, tags.get(339)) == (32, 1, (3,))
    extra = (tags.get(338) or (0,))[0]  # what the first channel after the colours is: 1 multiplied alpha, 2 plain alpha
    # Further channels of a one-colour picture may be pictures of their own, which a page of the first would hide. So
    # at most one more is taken: any at 8 bits, alpha alone at 16.
    most_extras = 3 if colours > 1 else int(depth == 8 or extra in (1, 2))
    stride = (width * samples * depth + 7) // 8
    # Bit order, orientation, channels stored apart and, but for floating point, number format must hold their default,
    # 1. Some viewers misread a predictor on under 8 bits, and writers disagree on predictor 3 in big-endian files.
    # Strips that add up to more than the file share bytes, which could be unpacked over and over.
    if (any(set(tags.get(tag, (1,))) != {1} for tag in (266, 274, 284, 339)[:4 - floating])
            or set(tags.get(258, (1,))) != {depth} or (kind == 6 and packing != 7)
            or depth not in ((32,) if floating else (1, 2, 4, 8, 16) if samples == colours else (8, 16))
            or not 0 <= samples - colours <= most_extras
            or predictor not in ((1, 2, 3) if floating and order == "<" else (1, 2) if depth >= 8 else (1,))
            or max(width, height) >= DECK_TOO_MANY_PIXELS or stride * height > deck_most_bytes(depth, sum(tags[279]))
            or sum(tags[279]) > len(data)):
        raise ValueError("not a plain TIFF")
    strips = [data[start:start + size] for start, size in zip(tags[273], tags[279])]
    strip_height = min(height, tags.get(278, (0,))[0] or height)
    if copy_packed and packing == 7 and kind in (1, 2, 6) and samples == colours:
        return deck_jpeg(deck_jpeg_strips(strips, bytes(tags.get(347, ())), height, strip_height, kind == 6))
    if copy_packed and packing in (3, 4) and kind < 2 and (depth, len(strips)) == (1, 1):
        # /K is -1 where every row is coded from the row above, 1 where some are (bit 0 of tag 292) and 0 where none is.
        coding = -1 if packing == 4 else tags.get(292, (0,))[0] & 1
        entries = (f"/Filter/CCITTFaxDecode/DecodeParms<</K {coding}/Columns {width}/Rows {height}/EndOfBlock false>>"
                   + "/Decode[1 0]" * kind)
        return width, height, [deck_image(width, height, "/DeviceGray", 1, entries, strips[0])]
    unpack = {1: lambda strip, _: strip, 5: deck_lzw, 8: deck_inflate, 32946: deck_inflate,
              32773: deck_packbits}[packing]
    rows, strip_size = bytearray(), stride * strip_height
    for number, strip in enumerate(strips):
        if len(rows) == number * strip_size < stride * height:  # a short strip ends the read
            rows += unpack(strip, strip_size)[:strip_size]
    if len(rows) < stride * height:
        raise ValueError("cut short")
    del rows[stride * height:]
    if depth > 8 and predictor == 2:  # each sample is a difference from the pixel to its left: add the row up
        form, predictor, mask = f"{order}{width * samples}{'H' if depth == 16 else 'I'}", 1, (1 << depth) - 1
        for pos in range(0, len(rows), stride):
            row = list(struct.unpack_from(form, rows, pos))
            for channel in range(samples):
                row[channel::samples] = [value & mask for value in itertools.accumulate(row[channel::samples])]
            struct.pack_into(form, rows, pos, *row)
    if predictor == 3:  # a row holds every number's highest byte, then every number's next byte and so on, as differences
        order, predictor = ">", 1
        for pos in range(0, len(rows), stride):
            row = bytes(value & 255 for value in itertools.accumulate(rows[pos:pos + stride]))
            for byte in range(4):
                rows[pos + byte:pos + stride:4] = row[byte * width:(byte + 1) * width]
    if floating:
        rows, depth = deck_greys(rows, f"{order}{width}f"), 8
    if depth == 16:
        rows, low, depth = rows[order == "<"::2], rows[order == ">"::2], 8
        if samples == 1 and kind < 2:
            rows = deck_top_bits(rows, low)
    # Grey or RGB stored multiplied by alpha is the picture over black, so the alpha stays as a mask. Ink (white-is-zero
    # grey, CMYK) so multiplied is already the picture on white paper.
    alpha = rows[colours::samples] if extra == 1 and samples > colours and kind in (1, 2) else None
    for pixel in range(samples, colours, -1):
        del rows[colours::pixel]
    colour_space = {0: "/DeviceGray/Decode[1 0]", 1: "/DeviceGray", 2: "/DeviceRGB", 5: "/DeviceCMYK"}.get(kind)
    if kind == 3:
        size = len(tags[320]) // 3
        colour_space = deck_indexed(bytes(tags[320][i + size * colour] >> 8 for i in range(size) for colour in range(3)))

    def image(colour_space, colours, rows, entries=""):
        return deck_image(width, height, colour_space, depth, f"{entries}/Filter/FlateDecode/DecodeParms<</Predictor "
                          f"{predictor}/Colors {colours}/BitsPerComponent {depth}/Columns {width}>>", zlib.compress(rows))

    if alpha is None:
        return width, height, [image(colour_space, colours, rows)]
    return width, height, [image(colour_space, colours, rows, "/SMask 6 0 R"),
                           image("/DeviceGray", 1, alpha, f"/Matte[{' 0' * colours}]")]  # blended with black


def deck_page(width, height, images):
    """A one-page PDF that shows images[0] at one point a pixel, as Pillow does. The images are objects 5 and on."""
    if not (0 < width < DECK_TOO_MANY_PIXELS and 0 < height < DECK_TOO_MANY_PIXELS and width * height <= DECK_MOST_PIXELS):
        raise ValueError("no size, or a size that no figure has")
    draw = f"{width} 0 0 {height} 0 0 cm/I Do"
    objects = [b"<</Type/Catalog/Pages 2 0 R>>", b"<</Type/Pages/Kids[3 0 R]/Count 1>>",
               (f"<</Type/Page/Parent 2 0 R/MediaBox[0 0 {width} {height}]/Contents 4 0 R"
                "/Resources<</XObject<</I 5 0 R>>>>>>").encode(),
               f"<</Length {len(draw)}>>stream\n{draw}\nendstream".encode(), *images]
    out, offsets = bytearray(b"%PDF-1.5\n"), "0000000000 65535 f \n"
    for number, body in enumerate(objects, 1):
        offsets += f"{len(out):010} 00000 n \n"
        out += f"{number} 0 obj\n".encode() + body + b"\nendobj\n"
    size = len(objects) + 1
    out += f"xref\n0 {size}\n{offsets}trailer<</Size {size}/Root 1 0 R>>\nstartxref\n{len(out)}\n%%EOF".encode()
    return bytes(out)


def deck_view(path, out="view.pdf"):
    """Write to out a one-page PDF of a BMP file or a TIFF file's first page, which holds none of the file's own
    compressed data. Raises ValueError, and writes nothing, for a file that it can't unpack."""
    with open(path, "rb") as file:
        data = file.read()
    try:
        if not data.startswith((*DECK_TIFF_STARTS, b"BM")):
            raise ValueError("another format")
        page = deck_page(*(deck_bmp if data.startswith(b"BM") else deck_tiff)(data))
    except Exception:  # a damaged file can raise anything
        raise ValueError(f"{path!r} can't be shown because it isn't a TIFF or BMP in a form that can be read here. Don't "
                         "open it another way. Judge the figure from its caption.") from None
    with open(out, "wb") as file:
        file.write(page)


def deck_join(pypdf, figures):
    """(the deck's bytes, the figures left out of it). Call it only with deck_build's guards in place:
    without them pypdf hands figure data to native code."""
    deck, readers, refused = pypdf.PdfWriter(), {}, []
    for figure in figures:
        path, page = figure if isinstance(figure, (tuple, list)) else (figure, None)
        with open(path, "rb") as file:
            try:
                if path not in readers:
                    data = file.read()
                    if data.startswith(b"\xff\xd8"):
                        data = deck_page(*deck_jpeg(data))
                    elif data.startswith(b"\x89PNG\r\n\x1a\n"):
                        data = deck_page(*deck_png(data))
                    elif data.startswith(DECK_TIFF_STARTS):
                        data = deck_page(*deck_tiff(data, copy_packed=True))
                    elif data.startswith(b"BM"):
                        data = deck_page(*deck_bmp(data))
                    elif data.startswith((b"GIF87a", b"GIF89a")):
                        data = deck_page(*deck_gif(data))
                    elif b"%PDF-" not in data[:1024]:
                        raise ValueError("another format")
                    readers[path] = pypdf.PdfReader(io.BytesIO(data))
                if not 1 <= (1 if page is None else page) <= len(readers[path].pages):
                    raise ValueError("no such page")
                for writer in (pypdf.PdfWriter(), deck):  # a trial first: a figure can fail after some of its pages
                    writer.append(readers[path], pages=None if page is None else [page - 1])
            except (Exception, DeckRefused):  # a damaged file can raise anything
                refused.append(figure)
                readers.pop(path, None)  # a reader that failed can hold only some of the file's pages
    written = io.BytesIO()
    deck.write(written)
    return written.getvalue(), refused


def deck_build(figures, out="deck.pdf"):
    """Write the deck to out, and print the figures left out of it. A figure is a PDF, JPEG, PNG, TIFF, BMP or GIF
    file's path, or (path, page number from 1) for one page of a PDF. Writes nothing, and raises, where no figure can
    go in (ValueError), pypdf can't be kept from native code (RuntimeError) or a path can't be opened (OSError)."""
    import pypdf

    def refuse(*args, **kwargs):
        raise DeckRefused

    def inflate(data):
        nonlocal left
        try:
            data = deck_inflate(data, left)
        except Exception:
            raise DeckRefused from None
        left -= len(data)
        return data

    def decode_flate_only(stream):
        names = stream["/Filter"] if "/Filter" in stream else []
        if any(name != "/FlateDecode" for name in (names if isinstance(names, list) else [names])):
            raise DeckRefused  # pypdf hands some of the other filters to C or to a program
        return decode(stream)

    left = DECK_MOST_BYTES
    with contextlib.ExitStack() as guards:
        try:
            import pypdf.filters  # "import pypdf" alone doesn't load it in pypdf 7
            decode = pypdf.filters.decode_stream_data
            for guard in (mock.patch.multiple(pypdf.filters, decode_stream_data=decode_flate_only, decompress=inflate),
                          mock.patch.multiple(zlib, decompress=refuse, decompressobj=refuse)):
                guards.enter_context(guard)
            # decode_flate_only must refuse this stream. If it does not, this pypdf finds its decoder elsewhere.
            pypdf.generic.StreamObject.initialize_from_dictionary(
                {"/Filter": pypdf.generic.NameObject("/ASCIIHexDecode"), "/Length": 1, "__streamdata__": b">"}).get_data()
            guarded = False
        except (Exception, DeckRefused) as error:
            guarded = isinstance(error, DeckRefused)
        if not guarded:
            raise RuntimeError(f"No deck was written: this version of pypdf can't be used safely. {DECK_NO_OTHER_WAY}")
        deck, refused = deck_join(pypdf, figures)
    why = ("A figure must be a PDF, JPEG, PNG, TIFF, BMP or GIF file that isn't password-protected, damaged, very "
           "large or stored in a form that this builder can't read, and a page must be one that its PDF has.")
    if len(refused) == len(figures):
        raise ValueError(f"No deck was written: no figure can go in it. {why} {DECK_NO_OTHER_WAY}")
    with open(out, "wb") as file:
        file.write(deck)
    if refused:
        print(f"The deck was written without these figures: {refused!r}. {why} Do not add them another way: tell the "
              "user, as step 5 of the figure review skill says.")

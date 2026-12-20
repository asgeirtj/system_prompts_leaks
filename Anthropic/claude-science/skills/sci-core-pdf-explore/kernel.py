"""PDF helpers for the pdf-explore skill, which its SKILL.md loads by exec of
this file. pypdfium2 and pillow (or pypdf) are imported
inside the functions, so the file loads without them. The operations are
pdf_find, pdf_outline and pdf_pages; every other name is an internal. Every name
the file defines starts with pdf_ or PDF_, since the exec binds them among
the script's own names. No operation sends a request, but in a cloud chat
loading the file can: see pdf_update_pdfium.

A memory bug in pypdfium2 would let a PDF's author run code beside the session's
files, tokens and network. So on a hosted machine (pdf_hosted) whose image runs
poppler in a sandbox (pdf_poppler), no function loads pypdfium2: poppler reads
the text and draws the pages, and pypdf reads the outline and any text that
poppler cannot. pypdf is Python, but it inflates streams with zlib here. A hosted machine whose image lacks that sandbox
still loads pypdfium2, so that its chats keep their page pictures until a newer
image reaches them."""

import hashlib
import importlib.util
import os
import sys
import unicodedata


PDF_PAGE_CACHE = {}
"""(abs_path, mtime, mode, dpi) → [{page, text, n_chars, image_path?}].

Module-level so that a second call on the same file in the same Python run
skips the parse. It lives for one Python run; the PNG renders, on disk under
``./.cache/pdf-explore/``, outlast it."""


PDF_AUTO_IMAGE_CHARS_THRESHOLD = 80
"""Mean chars/page below which ``mode='auto'`` switches text→image.
Rasterized scans and image-only slide-deck exports land at 0; real
text-layer PDFs are typically 1000+ even on sparse pages."""


PDF_HOSTED_PATHS = ("/usr/local/bin/environment-manager", "/mnt/user-data/outputs", "/run/ccr",
                    "/home/claude/.claude/remote/.session_ingress_token",
                    "~/.claude/remote/.session_ingress_token")
"""Paths that mark a hosted session's machine; any one is enough. Some are links,
and one whose target is gone still counts. The comment above DOSSIER_HOSTED_PATHS,
in sci-chem-drug-research's services/indication_dossier.py, says why each is one."""


PDF_POPPLER_BOX = "/usr/local/lib/poppler-box/box"
"""The program that runs poppler in a sandbox, in an image that has one."""


PDF_POPPLER_FOLDER = "/usr/local/bin"
"""Where such an image links each poppler program's name to PDF_POPPLER_BOX."""


PDF_POPPLER_CHECK = {}
"""What pdf_poppler found, under "programs", for the rest of this Python run."""


PDF_POPPLER_SECONDS = 30
"""How long one run of a poppler program may take."""


PDF_MOST_TEXT_BYTES = 64 << 20
PDF_MOST_PICTURE_BYTES = 3 * 9999 * 9999 + 32
"""The most that pdftotext may print, and pdftoppm for a page of up to 9999 px a side."""


PDF_NO_PICTURES = (
    "pdf_pages: this machine's sandboxed PDF tools couldn't read this file whole, or "
    "couldn't start, so no page was drawn. mode='text', or mode='image' after "
    "mode='both', may still work. Otherwise ask the user for a screenshot of the page."
)


def pdf_resolve(path):
    """Return ``path`` with a leading ``~`` expanded. An internal of the
    helpers; raises ``TypeError`` when ``path`` is not a non-empty str.
    """
    if not isinstance(path, str) or not path:
        raise TypeError(
            "pdf_resolve: path must be a non-empty str "
            "(for a pathlib.Path, pass str(path))"
        )
    return os.path.expanduser(path)


def pdf_fold(text):
    """Return text in lower case without accents, spaces or punctuation, so
    that two spellings of one heading or file name compare equal."""
    return "".join(c for c in unicodedata.normalize("NFKD", text)
                   if c.isalnum()).lower()


def pdf_literal(text):
    """Return text as a Python string literal with every character escaped
    but spaces, . _ - / and letters, digits and accents. U+02B0 to U+02FF, where
    most letters that look like quotes are, is escaped too. So an exact copy can
    end no quote and start no command, in Python or in a shell."""
    return "'" + "".join(
        c if c in " ._-/" or (unicodedata.category(c)[0] in "LMN"
                              and not "\u02b0" <= c <= "\u02ff")
        else f"\\x{ord(c):02x}" if ord(c) < 0x100
        else f"\\u{ord(c):04x}" if ord(c) < 0x10000
        else f"\\U{ord(c):08x}"
        for c in text
    ) + "'"


def pdf_find(folder, *words, pick=None, skip=0):
    """Return the path of the one PDF in folder (dot files aside) whose name
    holds every word (letters and digits; case, accents, punctuation ignored),
    and print that name. A failed match lists up to 30 PDFs from skip on, each
    with its pick. Raises FileNotFoundError for no match or no such folder,
    OSError for a folder it cannot list, ValueError or TypeError otherwise."""
    if type(skip) is not int or skip < 0:
        raise ValueError("pdf_find: skip must be a whole number, 0 or more.")
    if not all(
        isinstance(w, str) and pdf_fold(w)
        and all(unicodedata.category(c)[0] in "LMN" for c in w)
        for w in words
    ):
        raise ValueError(
            "pdf_find: each word must be a string of letters and digits only. "
            "Pass each part of the name between spaces or punctuation as its "
            "own word: pdf_find(folder, 'trial', '2024')."
        )
    folder = pdf_resolve(folder)
    if not os.path.isdir(folder):
        raise FileNotFoundError(
            f"pdf_find: {pdf_literal(folder)} is not a folder. Pass the "
            "folder that holds the PDF, without the file's name."
        )
    try:
        entries = os.listdir(folder)
    except OSError as error:
        # "from None" drops Python's message, which shows the name unescaped.
        raise OSError(
            f"pdf_find: cannot list {pdf_literal(folder)}: {error.strerror}. "
            "Look in another folder, or ask the user for access to this one."
        ) from None
    pdfs = sorted(
        n for n in entries
        if n.lower().endswith(".pdf") and not n.startswith(".")
        and os.path.isfile(os.path.join(folder, n))
    )
    keys = [pdf_fold(w) for w in words]
    hits = [n for n in pdfs if all(k in pdf_fold(n[:-4]) for k in keys)]

    # A code made from the name, not a place in the list: each run repeats the
    # call, and a file added between two runs would shift every later place.
    def code(name):
        return hashlib.sha1(os.fsencode(name)).hexdigest()[:8]

    picked = hits if pick is None else [n for n in hits if code(n) == pick]
    if len(picked) == 1:
        # Letters that the output cannot encode are escaped too, not raised on.
        encoding = getattr(sys.stdout, "encoding", None) or "ascii"
        print(f"[pdf_find] took {pdf_literal(picked[0])}"
              .encode(encoding, "backslashreplace").decode(encoding))
        return os.path.join(folder, picked[0])

    def listed(names):
        rows = [f"  pick='{code(n)}': {pdf_literal(n)}"
                for n in names[skip:skip + 30]]
        if len(names) > skip + 30:
            rows.append(f"  and {len(names) - skip - 30} more: call again "
                        f"with skip={skip + 30} to list them")
        if not rows:
            rows.append(f"  none: skip={skip} leaves out all {len(names)}, so "
                        "call again with a smaller skip")
        return "\n".join(rows)

    where = f"in {pdf_literal(folder)}"
    if not pdfs:
        raise FileNotFoundError(
            f"pdf_find: no PDF {where}. Look in another folder, or ask the "
            "user where the file is."
        )
    if not hits:
        raise FileNotFoundError(
            f"pdf_find: no PDF {where} holds all of {', '.join(words)}. Call "
            "again with other or fewer words, or with no words and the right "
            "one's pick:\n" + listed(pdfs)
        )
    if not picked:
        raise ValueError(
            f"pdf_find: none of the PDFs {where} that match has this pick. "
            "Call again with the right one's pick, or with no words to list "
            "every PDF:\n" + listed(hits)
        )
    raise ValueError(
        f"pdf_find: {len(picked)} PDFs {where} match. Call again with one "
        "more word that only the right one holds, or with the right one's "
        "pick added:\n" + listed(picked)
    )


def pdf_hosted():
    """Whether this process shows a sign of a hosted session. The desktop app and
    Claude Code on a laptop show none."""
    return (os.environ.get("CLAUDE_CODE_REMOTE", "").lower() in ("1", "true", "yes", "on")
            or bool(os.environ.get("CLAUDE_SESSION_INGRESS_TOKEN_FILE"))
            or any(os.path.lexists(os.path.expanduser(p)) for p in PDF_HOSTED_PATHS))


def pdf_limited(command):
    """command with limits on its time and memory, which hold even if Python is killed."""
    return ["timeout", "-sKILL", str(PDF_POPPLER_SECONDS), "prlimit", f"--as={1 << 30}", *command]


def pdf_confined(program):
    """Whether this poppler program runs under the limits and is kept from the
    session's files: it must say that a file which exists is missing."""
    import re
    import subprocess
    import tempfile

    try:
        with tempfile.NamedTemporaryFile(dir=os.getcwd()) as empty:
            command = [program, "file://" + empty.name, *(["-"] if program.endswith("pdftotext") else [])]
            done = subprocess.run(pdf_limited(command), stdin=subprocess.DEVNULL, capture_output=True)
            missing = f"Couldn't open file '/.*{os.path.basename(empty.name)}': No such file"
            return done.returncode == 1 and bool(re.search(missing.encode(), done.stderr))
    except OSError:
        return False


def pdf_poppler():
    """None where pypdfium2 may be loaded: anywhere but a hosted machine whose image
    has the sandbox. Otherwise the paths of pdfinfo, pdftotext and pdftoppm, or []
    where one of them does not show that it is confined, since a check that fails
    must not let pypdfium2 back in."""
    if "programs" not in PDF_POPPLER_CHECK:
        programs = None
        if pdf_hosted() and os.path.exists(PDF_POPPLER_BOX):
            programs = [os.path.join(PDF_POPPLER_FOLDER, name)
                        for name in ("pdfinfo", "pdftotext", "pdftoppm")]
            if not all(pdf_confined(program) for program in programs):
                programs = []
        PDF_POPPLER_CHECK["programs"] = programs
    return PDF_POPPLER_CHECK["programs"]


def pdf_run(command, max_bytes):
    """What command prints, or b"" if it fails, takes too long or prints too much.
    A hostile PDF may choose every byte."""
    import subprocess

    with subprocess.Popen(pdf_limited(command), stdin=subprocess.DEVNULL,
                          stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as child:
        printed = child.stdout.read(max_bytes + 1)
        return printed if len(printed) <= max_bytes and child.wait() == 0 else b""


def pdf_png(ppm):
    """A PNG of pdftoppm's output, or None where that is not one whole picture. It
    is written here so that poppler's output decides only pixel values, and no byte
    that a program reading the PNG has to parse."""
    import re
    import struct
    import zlib

    head = re.match(rb"P6\n([1-9][0-9]{0,3}) ([1-9][0-9]{0,3})\n255\n", ppm)
    if not head or len(ppm) != head.end() + 3 * int(head[1]) * int(head[2]):
        return None
    width, height = int(head[1]), int(head[2])
    rows = b"".join(b"\0" + ppm[at:at + 3 * width] for at in range(head.end(), len(ppm), 3 * width))
    chunks = (b"IHDR" + struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0),
              b"IDAT" + zlib.compress(rows), b"IEND")
    return b"\x89PNG\r\n\x1a\n" + b"".join(
        struct.pack(">I", len(c) - 4) + c + struct.pack(">I", zlib.crc32(c)) for c in chunks)


def pdf_poppler_pages(abspath, programs, want, need_text, img_dir, dpi, cache):
    """pdf_pages's list, read with confined poppler, or None where poppler cannot
    read the file."""
    import re

    pdfinfo, pdftotext, pdftoppm = programs
    counts = re.findall(rb"(?m)^Pages: +([0-9]{1,5})$", pdf_run([pdfinfo, abspath], 1 << 20))
    if not counts:
        return None
    total = int(counts[-1])  # the title comes earlier, and can hold such a line
    numbers = range(1, total + 1) if want is None else sorted(p for p in want if 1 <= p <= total)
    if not numbers:
        return []
    first, last = numbers[0], numbers[-1]
    texts = []
    if need_text:
        # -raw keeps the file's own order: by default poppler joins a number wrapped
        # at a hyphen ("10-", "20 mg" reads "1020 mg"), and reads some tables by column.
        command = [pdftotext, "-f", str(first), "-l", str(last), "-raw", abspath, "-"]
        texts = pdf_run(command, PDF_MOST_TEXT_BYTES).split(b"\f")
        if len(texts) != last - first + 2 or texts.pop():
            return None
    out = []
    for n in numbers:
        ip = None
        if img_dir:
            ip = os.path.join(img_dir, f"p{n:03d}.png")
            if os.path.islink(ip):  # removed, so that nothing is read or written through it
                os.remove(ip)
            if not (cache and os.path.exists(ip)):
                png = pdf_png(pdf_run(
                    [pdftoppm, "-f", str(n), "-l", str(n), "-cropbox", "-r", str(int(dpi)), abspath],
                    PDF_MOST_PICTURE_BYTES))
                if png:
                    with open(ip, "wb") as f:
                        f.write(png)
                else:
                    ip = None
                    print(f"[pdf_pages] page {n} couldn't be drawn, so its image_path is "
                          "None. Try a lower dpi, or ask the user for a screenshot of it.")
        txt = texts[n - first].decode("utf-8", "replace").replace("\r\n", "\n") if texts else ""
        out.append({"page": n, "text": txt, "n_chars": len(txt), "image_path": ip})
    return out


def pdf_pypdf_outline(abspath):
    """[[level, title, 1-indexed page or 0], ...] from the outline the file embeds."""
    from pypdf import PdfReader

    reader = PdfReader(abspath)

    def walk(items, level):
        for item in items:
            if isinstance(item, list):
                yield from walk(item, level + 1)
            else:
                index = reader.get_destination_page_number(item)
                yield [level, item.title, 0 if index is None else index + 1]

    return list(walk(reader.outline, 1))


def pdf_marked_text(textpage):
    """Return the text of a pypdfium2 text page, with ^ before a small raised
    number that stands right after a digit: pdfium alone gives 10³ as 103.
    An internal of pdf_pages."""
    # Imported here, as a script's own `from sympy import *` can rebind re.
    import ctypes
    import math
    import re

    from pypdfium2 import raw

    # pdfium emits \r\n line endings; normalize them so that
    # a line ending counts as one character in n_chars.
    text = textpage.get_text_bounded().replace("\r\n", "\n")
    # A dict, as chr() raises for the codes of some characters without Unicode.
    wanted = {ord(c): c for c in "0123456789+-\u2212\u2013"}
    x, y, matrix = ctypes.c_double(), ctypes.c_double(), raw.FS_MATRIX()
    drawn = []
    for i in range(textpage.count_chars()):
        char = wanted.get(raw.FPDFText_GetUnicode(textpage, i))
        if char:
            raw.FPDFText_GetCharOrigin(textpage, i, x, y)
            raw.FPDFText_GetMatrix(textpage, i, matrix)
            size = raw.FPDFText_GetFontSize(textpage, i)
            # (c, d) points up the letter, on a turned page too.
            drawn.append((char, x.value, y.value, size * matrix.c, size * matrix.d))
    found = list(re.finditer("[0-9+\u2212\u2013-]", text))
    # The text leaves out some characters that pdfium lists, as off the page.
    if [f[0] for f in found] != [d[0] for d in drawn]:
        return text

    def place(n, m):
        """How far up and along from character n character m stands, and its
        size, all in sizes of n."""
        (_, x0, y0, c0, d0), (_, x1, y1, c1, d1) = drawn[n], drawn[m]
        size = math.hypot(c0, d0) or math.inf
        return (((x1 - x0) * c0 + (y1 - y0) * d0) / size**2,
                ((x1 - x0) * d0 - (y1 - y0) * c0) / size**2,
                math.hypot(c1, d1) / size)

    parts, end = [], 0
    for n, (a, b) in enumerate(zip(found, found[1:])):
        # pdfium can put a line ending before a raised number.
        if not a[0].isdigit() or text[a.end():b.start()] not in ("", "\n"):
            continue
        number = re.compile("([+\u2212\u2013-]?)[0-9]").match(text, b.start())
        if not number:
            continue
        digit = n + 1 + len(number[1])
        up, along, size = place(n, n + 1)
        if (0.15 < up < 0.8 and 0 < along < 0.8 and 0.5 < size < 0.9
                and place(n, digit)[0] > 0.15):
            parts += [text[end:a.end()], "^"]
            end = b.start()
    return "".join(parts) + text[end:]


def pdf_pages(path, mode="auto", pages=None, dpi=100, cache=True):
    """Parse a PDF into a per-page list. Cached on (path, mtime, mode, dpi).

    Returns ``[{"page": 1-indexed int, "text": str, "n_chars": int,
    "image_path": str|None}, ...]``.

    ``mode``:
        "auto"  — (default) try text extraction first; if the mean page
                  has fewer than :data:`PDF_AUTO_IMAGE_CHARS_THRESHOLD`
                  characters (i.e. a scanned/image-only PDF), switch to
                  image mode. No extra cost on text-layer PDFs.
        "text"  — text extraction only (cheap; misses figures/scans)
        "image" — render each page to
                  ``./.cache/pdf-explore/{sha8}-{mtime}/dpi{N}/p{NNN}.png``
                  at ``dpi`` (default 100; ~1200×1600 for letter-size)
        "both"  — text + image

    ``pages``: optional 1-indexed list/range to restrict to (e.g. ``[3,4,5]``
    or ``range(1,11)``). With ``cache=True`` only a FULL read populates the
    in-memory cache; a later subset read is served from it for free, but a
    cold subset read re-parses each time (page renders are still reused on
    disk via the ``.cache/pdf-explore`` dir).

    Reads with ``pypdfium2``, and renders with ``pillow`` too. Without
    ``pypdfium2``, text is read with ``pypdf``. Raises ``ImportError`` with
    the ``pip install`` line when a library that ``mode`` needs is missing.
    On a hosted machine whose image runs poppler in a sandbox, poppler reads the
    text and draws the pages, and ``pypdf`` reads the text where poppler cannot. A
    page that poppler cannot draw has ``image_path`` None, and a render of a file
    that poppler cannot read raises ``RuntimeError``.
    """
    path = pdf_resolve(path)
    if not os.path.isfile(path):
        raise FileNotFoundError(f"pdf_pages: {pdf_literal(path)} not found")
    if mode not in ("text", "image", "both", "auto"):
        raise ValueError(
            f"pdf_pages: mode must be 'text'|'image'|'both'|'auto', got {mode!r}"
        )
    # mode="auto" passes `pages` to two recursive calls — materialize a
    # one-shot iterable (generator/filter/iter) so the second call doesn't
    # see an exhausted object and silently return [].
    if pages is not None and not hasattr(pages, "__len__"):
        pages = list(pages)
    if mode == "auto":
        # Auto-detect scanned/image-only PDFs: parse text first, and if the
        # mean page has almost no extractable text (<80 chars — threshold
        # catches rasterized scans and slide-deck exports while leaving
        # sparse figure-pages alone), re-parse with rendering. Both parses
        # are cached independently so a re-scan is free.
        txt = pdf_pages(path, mode="text", pages=pages, dpi=dpi, cache=cache)
        if not txt:
            return txt
        mean_chars = sum(p["n_chars"] for p in txt) / len(txt)
        if mean_chars < PDF_AUTO_IMAGE_CHARS_THRESHOLD:
            return pdf_pages(path, mode="image", pages=pages, dpi=dpi,
                             cache=cache)
        return txt

    abspath = os.path.abspath(path)
    mtime = os.stat(abspath).st_mtime_ns
    key = (abspath, mtime, mode, int(dpi))
    want = None if pages is None else set(int(p) for p in pages)
    if cache and key in PDF_PAGE_CACHE:
        cached = PDF_PAGE_CACHE[key]
        if want is None:
            return [dict(p) for p in cached]
        hit = [dict(p) for p in cached if p["page"] in want]
        if len(hit) == len(want):
            return hit

    render = mode in ("image", "both")
    need_text = mode in ("text", "both")
    out = []
    img_dir = None
    if render:
        sha8 = hashlib.sha1(os.fsencode(abspath)).hexdigest()[:8]
        # Under .cache/ in the working folder, out of the way of the user's
        # own files; a later Python run finds the renders there.
        # Keyed on mtime + dpi so a re-render at a different dpi, or after
        # the PDF is modified in place, doesn't silently reuse stale PNGs
        # (the in-memory PDF_PAGE_CACHE already keys on both).
        img_dir = os.path.join(
            os.getcwd(), ".cache", "pdf-explore",
            f"{sha8}-{mtime}", f"dpi{int(dpi)}",
        )
        os.makedirs(img_dir, exist_ok=True)

    poppler = pdf_poppler()
    pdfium = None
    if poppler is None:
        try:
            import pypdfium2 as pdfium
        except ImportError:
            pass
    # pypdfium2's to_pil() imports PIL.Image only when called, so without this
    # check a render without pillow fails with a bare error, not the install
    # recipe below. Text mode needs no pillow, so it keeps pdfium.
    if pdfium is not None and render:
        try:
            import PIL.Image  # noqa: F401
        except ImportError:
            pdfium = None

    read = None
    if poppler:
        read = pdf_poppler_pages(abspath, poppler, want, need_text, img_dir, dpi, cache)

    if read is not None:
        out = read
    elif pdfium is not None:
        try:
            doc = pdfium.PdfDocument(abspath)
        except Exception as e:
            if "password" in str(e).lower():
                raise ValueError(
                    f"pdf_pages: {pdf_literal(path)} is password-protected. "
                    f"Ask the user for an unlocked copy. With the password pw, "
                    f"write one and pass that file: `pdf = pypdfium2.PdfDocument("
                    f"path, password=pw); pdf.save('unlocked.pdf', "
                    f"flags=pypdfium2.raw.FPDF_REMOVE_SECURITY)`, or with "
                    f"pypdf `r = pypdf.PdfReader(path); r.decrypt(pw); "
                    f"pypdf.PdfWriter(clone_from=r).write('unlocked.pdf')`."
                ) from e
            raise
        try:
            total = len(doc)
            idxs = (
                range(total) if want is None
                else sorted(i - 1 for i in want if 1 <= i <= total)
            )
            for i in idxs:
                pg = doc[i]
                txt = ""
                if need_text:
                    tp = pg.get_textpage()
                    txt = pdf_marked_text(tp)
                    tp.close()
                ip = None
                if render:
                    ip = os.path.join(img_dir, f"p{i + 1:03d}.png")
                    if not (cache and os.path.exists(ip)):
                        # dpi→scale: PDF native is 72dpi.
                        bmp = pg.render(scale=float(dpi) / 72.0)
                        bmp.to_pil().save(ip)
                out.append({
                    "page": i + 1,
                    "text": txt,
                    "n_chars": len(txt),
                    "image_path": ip,
                })
        finally:
            doc.close()
    else:
        if render and poppler is None:
            raise ImportError(
                "pdf_pages(mode='image'|'both') requires pypdfium2 and "
                "pillow (PNG encoding). Run "
                "`PYTHONSAFEPATH=1 python3 -m pip install pypdfium2 pillow` "
                "with the same python3 and call again."
            )
        try:
            from pypdf import PdfReader
        except ImportError as e:
            if poppler is not None:
                raise ImportError(
                    "pdf_pages requires pypdf here. Run "
                    "`PYTHONSAFEPATH=1 python3 -m pip install pypdf` "
                    "with the same python3 and call again."
                ) from e
            raise ImportError(
                "pdf_pages requires pypdfium2 or pypdf. Run "
                "`PYTHONSAFEPATH=1 python3 -m pip install pypdfium2 pillow` "
                "with the same python3 and call again "
                "(pillow is needed if you later render with mode='image')."
            ) from e
        reader = PdfReader(abspath)
        if reader.is_encrypted and not reader.decrypt(""):
            raise ValueError(
                f"pdf_pages: {pdf_literal(path)} is password-protected. Ask the user "
                f"for an unlocked copy. With the password pw, write one and pass that "
                f"file: `r = pypdf.PdfReader(path); r.decrypt(pw); "
                f"f = open('unlocked.pdf', 'xb'); pypdf.PdfWriter(clone_from=r).write(f); "
                f"f.close()`. If that name is taken, use another."
            )
        if render:
            raise RuntimeError(PDF_NO_PICTURES)
        total = len(reader.pages)
        idxs = (
            range(total) if want is None
            else sorted(i - 1 for i in want if 1 <= i <= total)
        )
        for i in idxs:
            txt = reader.pages[i].extract_text() or ""
            out.append({
                "page": i + 1,
                "text": txt,
                "n_chars": len(txt),
                "image_path": None,
            })

    if cache and want is None:
        PDF_PAGE_CACHE[key] = [dict(p) for p in out]
    return out


def pdf_outline(path):
    """Read the PDF's embedded outline: ``[{"page": int, "heading": str,
    "level": int}, ...]`` in page order, or ``[]`` when the file embeds no
    outline, or none of its entries resolves to a page.

    The embedded outline (most LaTeX-sourced arXiv PDFs have one) is read
    with ``pypdfium2``, or with ``pypdf`` where pypdfium2 stays unloaded.
    Nothing is guessed from the page text: on ``[]``,
    build the outline yourself from the first lines of each page, as step 1
    of SKILL.md says.

    Use this as the first step for navigating any structured document::

        toc = pdf_outline(path)
        for e in toc:
            print(f"p{e['page']:>3} {'  ' * (e['level'] - 1)}{e['heading']}")

    Raises ``FileNotFoundError`` when ``path`` is no file, ``ImportError``
    with the ``pip install`` line when that library is not installed, and
    what :func:`pdf_pages` raises for a file that cannot be opened
    (``ValueError`` for a password-protected one), so that ``[]`` always means
    a file that was read and has no usable outline.
    """
    abspath = os.path.abspath(pdf_resolve(path))
    if not os.path.isfile(abspath):
        raise FileNotFoundError(f"pdf_outline: {pdf_literal(path)} not found")
    poppler = pdf_poppler()
    if poppler is not None and not importlib.util.find_spec("pypdf"):
        raise ImportError(
            "pdf_outline requires pypdf here. Run "
            "`PYTHONSAFEPATH=1 python3 -m pip install pypdf` "
            "with the same python3 and call again."
        )
    # pdf_pages can read text with pypdf alone, but elsewhere this function reads
    # an outline with pypdfium2 only: without it [] would pass for "no outline".
    if poppler is None and not importlib.util.find_spec("pypdfium2"):
        raise ImportError(
            "pdf_outline requires pypdfium2 to read the embedded outline. "
            "Run `PYTHONSAFEPATH=1 python3 -m pip install pypdfium2 pillow` "
            "with the same python3 and call again; until then "
            "pdf_pages(path, mode='text') still works where pypdf is "
            "installed, so build the outline from the page text yourself."
        )
    toc = None
    try:
        if poppler is not None:
            toc = pdf_pypdf_outline(abspath)
        else:
            import pypdfium2 as pdfium
            doc = pdfium.PdfDocument(abspath)
            try:
                toc = []
                for bm in doc.get_toc():
                    dest = bm.get_dest()
                    idx = dest.get_index() if dest else None
                    # [level, title, 1-indexed page]; unresolvable destinations
                    # map to page 0 and are dropped below.
                    toc.append([bm.level + 1, bm.get_title(),
                                (idx + 1) if idx is not None else 0])
            finally:
                doc.close()
    except Exception:  # noqa: BLE001
        toc = None  # unreadable file or outline: handled at the function's end
    try:
        if toc:
            fast = [{"page": int(p), "heading": str(t), "level": int(lv)}
                    for lv, t, p in toc if p > 0]
            if fast:
                # Sanity check: embedded bookmarks sometimes point to
                # document-logical pages (e.g. a LaTeX thesis whose
                # hyperref anchors were generated before 20 pages of
                # front-matter were prepended), so page N in the TOC is
                # really PDF page N+offset. Verify 2-3 level-1 entries
                # against the actual page text; warn if none match.
                try:
                    probes = [e for e in fast if e["level"] == 1][:3] \
                             or fast[:3]
                    probe_pages = pdf_pages(
                        abspath, pages=[e["page"] for e in probes],
                        mode="text")
                    by_pg = {p["page"]: p["text"] for p in probe_pages}
                    hits = 0
                    for e in probes:
                        h = pdf_fold(e["heading"])[:40]
                        t = pdf_fold(by_pg.get(e["page"], "")[:1200])
                        if h and h in t:
                            hits += 1
                    # A scanned PDF (no text layer) yields empty probe
                    # text — that's "can't verify", not "offset
                    # bookmarks"; stay quiet rather than mis-diagnose.
                    # Same threshold pdf_pages uses for "this page has
                    # (almost) no text".
                    has_text_layer = any(
                        len(by_pg.get(e["page"], "").strip())
                        >= PDF_AUTO_IMAGE_CHARS_THRESHOLD
                        for e in probes
                    )
                    if probes and hits == 0 and has_text_layer:
                        print(
                            "[pdf_outline] ⚠ embedded TOC page numbers "
                            "don't match page text for any of "
                            f"{len(probes)} sampled entries — the PDF's "
                            "bookmarks likely use logical page numbers, "
                            "not file page numbers (front-matter "
                            "offset). Verify one entry against "
                            "pdf_pages(path, pages=[N])[0]['text'] "
                            "before navigating; or build the outline "
                            "from the page text yourself."
                        )
                except Exception:  # noqa: BLE001
                    pass  # best-effort sanity check only
                return fast
            # All entries had unresolvable destinations (page 0) —
            # fall through to the end of the function.
    except Exception:  # noqa: BLE001
        pass  # malformed outline entries → fall through to the end
    # No embedded outline was read. Parse one page, result unused, so that a
    # file that cannot be opened (password-protected, corrupt) raises
    # pdf_pages's own message here and is not taken for one with no outline.
    pdf_pages(abspath, pages=[1], mode="text")
    return []


def pdf_update_pdfium():
    """On a hosted machine whose pypdfium2 is older than 5.15, download 5.15.2 and
    put it first on the path. Remove this once those machines come with it."""
    if "pypdfium2" in sys.modules or not os.path.lexists("/usr/local/bin/environment-manager"):
        return
    # Not in the working folder: an unpacked archive could plant a copy there.
    folder = "/var/tmp/pdf-explore-pypdfium2-5.15.2"
    try:
        import importlib.metadata
        import subprocess
        import tempfile

        version = tuple(map(int, importlib.metadata.version("pypdfium2").split(".")[:2]))
        if version >= (5, 15) or os.statvfs("/var/tmp").f_flag & os.ST_NOEXEC:
            return
        if not os.path.isdir(folder):
            with tempfile.TemporaryDirectory(dir="/var/tmp") as new:
                subprocess.run(
                    [sys.executable, "-I", "-m", "pip", "install", "--no-deps", "--only-binary=:all:",
                     "--disable-pip-version-check", "--retries=0", "--timeout=5",
                     "--target", new + "/site", "-r", "/dev/stdin"],
                    input="pypdfium2==5.15.2"
                    " --hash=sha256:dc31aea5b0fb9fefc9b537a65f4113980b2c40798445736a7e6565bc85161e37"
                    " --hash=sha256:dd46e93c0c3a73f6cea8489baff6d77a5d0759dd53fbbce0aeb49c91830176fc",
                    text=True, capture_output=True, timeout=30, check=True,
                    cwd="/",  # even with -I, pip starts programs that read settings in or above this folder
                )
                os.rename(new + "/site", folder)
    except Exception:
        pass  # use another run's copy if there is one, else the machine's
    if os.path.isdir(folder) and os.lstat(folder).st_uid == os.getuid():
        sys.path.insert(0, folder)


pdf_update_pdfium()

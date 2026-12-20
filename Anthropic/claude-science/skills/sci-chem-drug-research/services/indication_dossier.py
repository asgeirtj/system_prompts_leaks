"""The indication dossier's one helper; standard library only. dossier_fetch_pdf(n) downloads the PDF whose
link stands, bare, on the first line of url-<n>.txt in the working folder, and saves it as file-<n>.pdf. The
page has Claude write that file with its file tool, a fresh one for each download, and call this a step later.

It does NOT go through the plugin's shared client, on purpose. The client sends only to the hosts that the
plugin declares ahead of time, and a paper's link is at whatever host the research found, which no file can
list. So this is an open download of a link the research found. Wherever a session shows a sign that dossier_hosted
reads, as a claude.ai chat does, no .pdf file is saved, because a parser could open it there with
the session's files and network. Where poppler is kept from the session's files, the call saves the PDF's text and page pictures
in file-<n>/. In any other such session it refuses before it fetches. Not every hosted machine shows a sign. A code cell (a
Python kernel of the Claude Science plugin, started with a clean environment) on a self-hosted runner normally shows no sign, so it can still
save the PDF. The network settings, where there are any, are the download's only boundary, and they don't cover Claude Code.
What keeps a page's text from doing anything but name that one download is in the code below, not in prose:
- only the first line of the file is ever used (the read ends a line at LF alone), so whatever stands after
  it has nowhere to act: there is no options file;
- that line is refused unless it is a plain https:// link of printable ASCII with no space; the refusal names
  the file and the line's length and repeats no character of the line;
- curl gets the link as ONE argument after "--", through a list: no shell, no options reader ever parses it;
- on Windows it is the curl that Windows ships, named by its full path, so a curl.exe left in the working folder does not run;
- before curl starts the call removes file-<n>.pdf, where the folder lets it, so that a link of that name is not written through;
- curl follows a redirect only to https (--proto =https --proto-redir =https), and -g switches its globbing off;
- -q, curl's first argument (it counts nowhere else), keeps curl from reading a curlrc, so nothing set there is sent
  or applied to a host that a page's author chose; a proxy or a CA file counts only where the environment names it;
- curl ends the download after 600 seconds in all (--max-time), at 64 MiB (--max-filesize; a curl older than 8.4.0
  holds only a declared length to that) and at a sixth redirect (--max-redirs 5): its exit code is then 28, 63 or
  47, and the call removes file-<n>.pdf, so that part of a file is not read as the paper;
- an answer whose status is 400 or more, where curl itself reports no error, is a failed download: the call says so
  in one fixed sentence and returns 22, and what was sent stays in file-<n>.pdf;
- when curl fails, the first line of its stderr that starts "curl: (NN)", NN being its exit code, is shown: that
  head and, after it, only whole words of at most 40 ASCII letters or at most 40 digits, exactly as written (a comma
  or colon between two such words is kept), ending before the first word that is anything else (a longer word
  counts as such), and of that only the first 70 characters, ending at a word's end: one row of a pane that folds at
  80 columns less 10, so that neither a name the link's author chose nor curl's own later words begin a row. That is curl's own error line:
  with -q no curlrc can make curl write anything before it. The line never holds a path
  with a separator in it, a host with a dot in it or a quote mark, though it can hold a one-word name of at most
  40 letters such as localhost; and pasted whole, it runs nothing;
- the download's number is an int that is 0 or more, or a string of digits; anything else, a link passed by mistake
  included, is refused in one fixed sentence that repeats nothing of it, not even its type's name;
- it returns curl's exit code (0: an answer came) and does not raise for a failed download, since
  Python's own error for a failed command repeats the command's arguments, the link among them. Its error for
  a command that runs too long does too, so a curl still running after DOSSIER_WAIT seconds is stopped, one fixed
  sentence says so, and the result is 28.
Internals: every other dossier_* function, and the DOSSIER_* constants."""

import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import time
import zlib
from pathlib import Path

# client.py's USER_AGENT, copied because this file does not load client.py.
DOSSIER_USER_AGENT = "Claude-User (+claude-user@anthropic.com)"
# What curl is run with, before "-o file-<n>.pdf -- <link>". -w writes the last answer's status to stdout, where
# nothing else goes: -f would save no page for the dossier's Errors table to read, and --fail-with-body needs curl 7.76.
DOSSIER_CURL = ("curl", "-q", "-sSgL", "--proto", "=https", "--proto-redir", "=https",
                "--max-time", "600", "--max-filesize", "67108864", "--max-redirs", "5", "-w", "%{http_code}", "-A", DOSSIER_USER_AGENT)
# Windows starts a bare name from the working folder before PATH, so a curl.exe left there would run. There the call names the
# curl that Windows ships, and nothing is searched.
if os.name == "nt":
    DOSSIER_CURL = (os.path.join(os.environ.get("SystemRoot") or r"C:\Windows", "System32", "curl.exe"), *DOSSIER_CURL[1:])
# How long the call itself waits for curl, in seconds: a little longer than curl's own --max-time.
DOSSIER_WAIT = 630
# Fixed sentences, with nothing of the link and nothing a site wrote in them: for that wait running out, and for a
# status of 400 or more (the status, then the file's name).
DOSSIER_STOPPED = ("stopped after %d seconds: curl had not finished, so it was ended. The call removes what came; "
                   "should this download's file still be there, it is not the paper: do not read it as one. Tell the "
                   "user, work from the text, and do not try again unless they ask") % DOSSIER_WAIT
DOSSIER_STATUS = "not the paper: the answer had HTTP status %s, and %s holds the page that came instead"
# What of curl's stderr is shown, curl's exit code standing for %d: "curl: (NN)" at the start of a line, then whole
# words of at most 40 ASCII letters alone or 40 digits alone, each after one space and with at most one "," or ":" behind
# it, ending before the first word that is anything else (a longer word counts as such). The first such line: curl normally writes its own error line first.
DOSSIER_SAID = r"(?m)^curl: \(%d\)(?: (?:[A-Za-z]{1,40}|[0-9]{1,40})[,:]?(?= |\n|$))*"
# The most characters of that line that are shown, ending at a word's end: one row of a pane that folds its lines at
# 80 columns less 10, so that curl's own later words never begin a row of their own.
DOSSIER_LINE = 70
# What a number that is none gets: one fixed sentence, with nothing of the value in it, not even its type's name.
DOSSIER_NO_NUMBER = "refused, nothing fetched: give the number of the download, a whole number like 1 and not below 0"
DOSSIER_PAGES_PER_CALL = 30
DOSSIER_READ_SECONDS = 30  # for each run of a poppler program
DOSSIER_PAGES_SECONDS = 60  # no further page is begun after this
DOSSIER_NO_OTHER_WAY = "Do not download the file another way, and say in the finding what was not read"
# Paths that mark a hosted session's machine. Any one of them is enough, and so is either variable that dossier_hosted reads.
# A hosted chat may have no token file, its code cells (see the top of this file) see neither variable, and where Anthropic's
# per-organization flag for the outputs mount is off, /mnt/user-data/outputs may not exist. environment-manager is the program that starts
# Claude Code in a container that Anthropic hosts, so a cell there still has that sign. If those containers stop shipping it, such a cell may have
# none. Some of these paths are links, and one whose target is gone still counts.
DOSSIER_HOSTED_PATHS = ("/usr/local/bin/environment-manager", "/mnt/user-data/outputs", "/run/ccr",
                        "/home/claude/.claude/remote/.session_ingress_token", "~/.claude/remote/.session_ingress_token")
# The refusal on such a machine: one fixed message that says what to do next.
DOSSIER_ON_HOSTED = ("refused, nothing fetched: a PDF from the web cannot be opened safely on this session's machine. Do not download "
                     "it another way, and do not call this again in this session: tell the user once that figures in PDFs from the web, "
                     "and any table that does not come as text, can't be read here, work from the text, and say in each finding that "
                     "rests on such a PDF that those were not read")


def dossier_hosted():
    """Whether this process shows a sign of a hosted session: a container that Anthropic hosts, or a self-hosted runner's shell. The
    desktop app and Claude Code on a laptop show no sign, and a bare ~/.claude/remote or /mnt/user-data, which such a computer can
    hold, is no sign."""
    return (os.environ.get("CLAUDE_CODE_REMOTE", "").lower() in ("1", "true", "yes", "on")
            or bool(os.environ.get("CLAUDE_SESSION_INGRESS_TOKEN_FILE"))
            or any(os.path.lexists(os.path.expanduser(path)) for path in DOSSIER_HOSTED_PATHS))


def dossier_number(n):
    """n as the download's number: an int (no bool) that is 0 or more, or a string of ASCII digits. Anything else raises a
    TypeError in one fixed sentence that repeats nothing of n, which may be a link passed by mistake, and not its type's
    name either, which a caller can choose."""
    if issubclass(type(n), int) and not issubclass(type(n), bool):  # type(n), which no object can lie about, not n.__class__
        plain = int.__int__(n)  # the plain int under any subclass: no method the caller wrote runs, so Python has no
        if plain >= 0:          # "__int__ returned non-int (type <a name the caller chose>)" to say
            return plain        # only digits reach the two files' names
    elif issubclass(type(n), str):
        text = str.__str__(n)   # the plain text under any subclass, for the same reason
        if text.isascii() and text.isdigit():
            return int(text)
    raise TypeError(DOSSIER_NO_NUMBER)


def dossier_first_line(n):
    """The first line of url-<n>.txt, stripped: a leading byte-order mark is dropped; only LF ends a line, so a
    CR or another separator inside it stays in it and gets it refused."""
    with open(f"url-{n}.txt", encoding="utf-8-sig", newline="\n") as f:
        return f.readline().strip()


def dossier_said(stderr, code):
    """What of curl's stderr may be shown: the first piece of it that DOSSIER_SAID finds for curl's exit code, as
    written, its first DOSSIER_LINE characters at most, ending at a word's end, without a "," or ":" at its end. ""
    when no line of it starts "curl: (<code>)"."""
    found = re.search(DOSSIER_SAID % code, stderr)
    if not found:
        return ""
    return re.match(r".{0,%d}(?= |$)" % DOSSIER_LINE, found.group()).group().rstrip(",:")


def dossier_drop(n):
    """Removes file-<n>.pdf. It runs before curl starts, so that, where the folder lets it, curl's -o cannot write through
    a link of that name, and after any result but 0 and 22, since what is there can be part of the file, and part of a PDF
    still begins %PDF. That nothing is there, or that it cannot be removed, is no error: before curl the call goes on, and
    after it the failure that came first is the one told. No message of the call says that the file is gone."""
    try:
        os.remove(f"file-{n}.pdf")  # only a file of this name in the working folder; a symbolic link of that name is removed, not followed
    except OSError:
        pass


def dossier_curl(link, to, shown, pass_fds=()):
    """Downloads link to the path to, which messages call shown, and returns dossier_fetch_pdf's result."""
    try:
        done = subprocess.run([*DOSSIER_CURL, "-o", to, "--", link], pass_fds=pass_fds,
                              capture_output=True, text=True, errors="replace", timeout=DOSSIER_WAIT)
    except subprocess.TimeoutExpired:  # its own text repeats curl's arguments, the link among them: none of it is shown
        print(DOSSIER_STOPPED, file=sys.stderr)
        return 28
    said = dossier_said(done.stderr, done.returncode)
    if said:
        print(said, file=sys.stderr)
    if done.returncode == 0 and re.fullmatch(r"[4-9][0-9][0-9]", done.stdout):
        print(DOSSIER_STATUS % (done.stdout, shown), file=sys.stderr)
        return 22
    return done.returncode


def dossier_limited(command):
    """command with limits on its time and memory, which hold even if Python is killed."""
    return ["timeout", "-sKILL", str(DOSSIER_READ_SECONDS), "prlimit", f"--as={1 << 30}", *command]


def dossier_confined(program):
    """Whether this poppler program runs under the limits and is kept from the session's files: it must say that a file
    which exists is missing."""
    try:
        with tempfile.NamedTemporaryFile(dir=os.getcwd()) as empty:
            command = [program, "file://" + empty.name, *(["-"] if program.endswith("pdftotext") else [])]
            done = subprocess.run(dossier_limited(command), stdin=subprocess.DEVNULL, capture_output=True)
            missing = f"Couldn't open file '/.*{os.path.basename(empty.name)}': No such file"
            return done.returncode == 1 and bool(re.search(missing.encode(), done.stderr))
    except OSError:
        return False


def dossier_run(command, pdf, max_bytes):
    """What command prints, or b"" if it fails, takes too long or prints too much. A hostile PDF may choose every byte."""
    with subprocess.Popen(dossier_limited(command), pass_fds=[pdf.fileno()], stdin=subprocess.DEVNULL,
                          stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as child:
        printed = child.stdout.read(max_bytes + 1)
        return printed if len(printed) <= max_bytes and child.wait() == 0 else b""


def dossier_png(ppm):
    """A PNG of pdftoppm's output, or None where that is not one whole picture. It is encoded here so that a PDF can
    choose only the pixels of a file that other programs open."""
    head = re.match(rb"P6\n([1-9][0-9]{0,3}) ([1-9][0-9]{0,3})\n255\n", ppm)
    if not head or len(ppm) != head.end() + 3 * int(head[1]) * int(head[2]):
        return None
    width, height = int(head[1]), int(head[2])
    rows = b"".join(b"\0" + ppm[at:at + 3 * width] for at in range(head.end(), len(ppm), 3 * width))
    chunks = b"IHDR" + struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0), b"IDAT" + zlib.compress(rows), b"IEND"
    return b"\x89PNG\r\n\x1a\n" + b"".join(struct.pack(">I", len(c) - 4) + c + struct.pack(">I", zlib.crc32(c)) for c in chunks)


def dossier_plain(data):
    """data as valid UTF-8, with a mark in place of each control character."""
    text = data.decode("utf-8", "replace").replace("\r\n", "\n")
    return re.sub(r"[\x00-\x08\x0b-\x1f\x7f-\x9f]", "\ufffd", text).encode()


def dossier_fetch_hosted(n, link, first_page, pdf, pdfinfo, pdftotext, pdftoppm):
    path, folder = f"/proc/self/fd/{pdf.fileno()}", Path(f"file-{n}")
    if folder.is_symlink():  # as in dossier_drop, a link is removed, not followed
        folder.unlink()
    folder.mkdir(exist_ok=True)
    for old in folder.iterdir():  # the number may have been used for another paper
        if (first_page == 1 or old.is_symlink()) and re.fullmatch(r"(text|answer)\.txt|page-[0-9]+\.png", old.name):
            old.unlink()
    result = dossier_curl(link, path, f"file-{n}/answer.txt", [pdf.fileno()])
    if result not in (0, 22):
        print(f"nothing was saved. {DOSSIER_NO_OTHER_WAY}", file=sys.stderr)
        return result
    until = time.monotonic() + DOSSIER_PAGES_SECONDS
    counts = [] if result else re.findall(rb"(?m)^Pages: +([0-9]{1,5})$", dossier_run([pdfinfo, path], pdf, 1 << 20))
    if not counts:
        (folder / "answer.txt").write_bytes(dossier_plain(pdf.read(4096)))
        print(f"no readable PDF came: file-{n}/answer.txt has the start of the answer. {DOSSIER_NO_OTHER_WAY}", file=sys.stderr)
        return result
    count = int(counts[-1])  # the title comes earlier, and can hold such a line
    texts = dossier_run([pdftotext, "-layout", path, "-"], pdf, 16 << 20).split(b"\f", count)[:-1]
    text = b"".join(b"--- page %d ---\n%s\n" % numbered for numbered in enumerate(texts, 1))
    (folder / "text.txt").write_bytes(dossier_plain(text) or b"(the text could not be read)\n")
    side = 5000 if count == 1 else 2400  # pixels; a single page may be a poster
    drawn, page = [], count
    for page in range(first_page, min(first_page + DOSSIER_PAGES_PER_CALL, count + 1)):
        command = [pdftoppm, "-f", str(page), "-l", str(page), "-cropbox", "-scale-to", str(side), path]
        png = dossier_png(dossier_run(command, pdf, 4 * side * side))
        if png:
            (folder / f"page-{page}.png").write_bytes(png)
            drawn.append(str(page))
        else:
            print(f"page {page} could not be drawn. {DOSSIER_NO_OTHER_WAY}", file=sys.stderr)
        if time.monotonic() > until:
            break
    print(f"The PDF itself is not saved on this machine. Pages in it: {count}. Text: file-{n}/text.txt. "
          f"Pages drawn as file-{n}/page-<k>.png: {', '.join(drawn) or 'none'}")
    if page < count:
        print(f"For pictures of later pages, call dossier_fetch_pdf({n}, first_page=k) with the first page you need")
    return 0


def dossier_fetch_pdf(n, first_page=1):
    """Downloads the link on the first line of url-<n>.txt to file-<n>.pdf and returns curl's exit code: 0 saved; 22
    for an HTTP status of 400 or more where curl itself reports no error (that page is saved instead); 28 for a curl
    stopped after DOSSIER_WAIT seconds. The call removes file-<n>.pdf before curl starts, where the folder lets it, so a
    file of that name is gone even where curl then cannot start, and again after any result but 0 and 22; should that
    second removal fail, what is left is not the paper. n is the download's number, an int that is 0 or more or a string
    of digits; TypeError otherwise. Fetches nothing and raises ValueError unless that line is a plain https:// link of
    printable ASCII, and FileNotFoundError when url-<n>.txt or curl is not there. Where dossier_hosted is true it saves no .pdf file:
    file-<n>/ gets the text, and pictures of the pages from first_page on, or the call fetches nothing and raises
    RuntimeError. Not through the shared client: see this file's first lines."""
    poppler = [shutil.which(name) for name in ("pdfinfo", "pdftotext", "pdftoppm")] if dossier_hosted() else []
    if not all(program and dossier_confined(program) for program in poppler):
        raise RuntimeError(DOSSIER_ON_HOSTED)
    n = dossier_number(n)
    if type(first_page) is not int or first_page < 1:
        raise TypeError("refused, nothing fetched: first_page must be a whole number, 1 or more")
    link = dossier_first_line(n)
    if not link.startswith("https://") or not all(33 <= ord(c) <= 126 for c in link):
        raise ValueError(f"refused, nothing fetched: the first line of url-{n}.txt, {len(link)} characters long, "
                         "is not a plain https:// link of printable ASCII")
    if poppler:
        with tempfile.TemporaryFile() as pdf:  # it has no name, so even a killed call leaves no PDF for another program to open
            return dossier_fetch_hosted(n, link, first_page, pdf, *poppler)
    dossier_drop(n)
    result = dossier_curl(link, f"file-{n}.pdf", f"file-{n}.pdf")
    if result not in (0, 22):
        dossier_drop(n)
    return result

"""The standard client of the science skills: every request a skill's helpers send goes through this
file, so that pacing, retries, redirects and refusals behave the same in every skill. Standard library only,
Python 3.8 and up, and nothing happens at import.

Every skill that sends through this file holds an identical copy of it, and each file in the egress/ folder
beside it is a copy of one in its plugin's own egress/ folder. These copies are kept by hand, so change them
together.

A helper makes one Client for each site, by the site's title, and then names only a method and a path
template: CBIO = Client("cBioPortal") and CBIO.get_json("/api/studies/{study_id}", path={"study_id": sid}).
The title's host and its settings are data, in client.json beside this file, so that a helper's code holds
no host. An address that came out of an answer (a next link, a download link) goes through follow(), and
a file is fetched with download(). Before each request, a
redirect's included, the client checks three things against the egress/ folder beside this file (the
skill's own cut of the declared-sites files): the host is a declared one, the address is https, and that
host's file declares the method. It doesn't compare paths or query names with those files, so a request
that passes here can still be refused by the network. The check is a clear early refusal, not a boundary.

The client takes, keeps and sends no secret, and has no argument for one."""

import errno
import gzip
import http.client
import io
import json
import math
import os
import re
import socket
import ssl
import stat
import string
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import zlib

# The one name every request gives. A caller cannot change it.
USER_AGENT = "Claude-User (+claude-user@anthropic.com)"
# The only headers a caller may pass, by their lower-case names, as they are sent. Every other name is
# refused, however it is spelt: the client takes, keeps and sends no secret. A list of what is NOT allowed
# can be passed by a spelling ("Authorization " with a space after it); a list of what is allowed cannot.
CALLERS_HEADERS = {"accept": "Accept", "content-type": "Content-Type"}
METHODS = ("GET", "HEAD", "POST", "PUT", "PATCH", "DELETE")
REDIRECT_STATUSES = (301, 302, 303, 307, 308)
MAX_REDIRECTS = 5
MAX_BYTES = 64 * 1024 * 1024  # the default bound on a body, as read and as decompressed
MAX_GZIP_LAYERS = 3           # the Content-Encoding layer and up to two more that a cache may have added
# What a site's entry in client.json may set beside its host, and the value of each when it does not.
SETTINGS = {"pace": 0.5, "timeout": 60.0, "deadline": 600.0, "attempts": 3, "backoff": 1.0, "backoff_cap": 8.0,
            "retry_after_cap": 10.0, "retry_on": [429, 500, 502, 503, 504], "honour_retry_after": True}
# The least and the most each may be (seconds, but for attempts).
BOUNDS = {"pace": (0, 60), "timeout": (1, 600), "deadline": (1, 3600), "attempts": (1, 10), "backoff": (0, 600),
          "backoff_cap": (0, 600), "retry_after_cap": (0, 600)}
# Left as they are in a path value: the spelling the network's proxy forwards, so a site sees the same path
# with the proxy and without. Only for a path: a query escapes them.
PATH_SAFE = "$&+,:=@"
# For tests. When this is a function, no request leaves: it is given each prepared request as a dict (method,
# url, headers, body, and the file, line and name of the helper that asked) in place of the network, and
# returns the answer to use, (status, headers, body).
INSTEAD_OF_SENDING = None

# Pacing across processes: one row for each host, holding the time (time.time()) of the last slot taken, and
# one for each pause (start_pause), holding the time it ends. Names and times only: never a path, a query, a
# header or a body.
PACE_DIR = "/tmp/claude-science-skills"
PACE_FILE = "pacing-v1.sqlite3"
PACE_TABLE = "CREATE TABLE pace (host TEXT PRIMARY KEY, at REAL NOT NULL) WITHOUT ROWID"
# A request waits at most longest_wait() seconds for its slot. One that would wait longer is not sent, and a
# time in the file further ahead than that is ignored.
PACE_WAIT_CAP = 60.0
PACE_QUEUE = 4
PACE_LOCK_WAIT = 10.0  # how long the file may stay locked, or one statement run, before it is given up
# This process's own state, by time.monotonic(): when to try the file again, each host's last slot and each
# pause's end. A thread holds PACE_GUARD while it changes a slot or a pause.
PACE = {"file_off_until": None, "slots": {}, "pauses": {}}
PACE_GUARD = threading.Lock()
# After a request ends in one of these statuses, nothing more goes to that service for PAUSE seconds, or for as
# long as its Retry-After asks, up to PAUSE_CAP.
PAUSE_ON = (429, 503)
PAUSE, PAUSE_CAP = 60.0, 600.0

# The skill's folder: client.json and egress/ are beside this file.
HERE = os.path.dirname(os.path.abspath(__file__))
GAP = re.compile(r"\{(\+?)([A-Za-z_][A-Za-z0-9_.-]*)\}")
SLASHED_PIECES, SLASHED_BYTES = 16, 1024  # the most a {+name} value may hold, as the network takes one
# What no declared request can carry in a path value, in any spelling: the network refuses it raw and escaped.
BAD_IN_A_SEGMENT = re.compile(r"[/\\%?#;\x00-\x1f\x7f]")
# A control character, a line break or a tab among them, and the second block (U+0080 to U+009F), whose
# NEL some parsers take for a line's end.
CONTROL = re.compile(r"[\x00-\x1f\x7f-\x9f]")


class ClientError(RuntimeError):
    """A request that could not be completed. Every error of this file is one, so "except RuntimeError"
    catches them all; ValueError is kept for a caller's own mistake."""


class NotDeclared(ClientError):
    """The host, scheme or method is not one the skill's egress/ folder declares. Nothing was sent."""


class NetworkRefused(ClientError):
    """The network's own proxy refused the site or this one request, or the site's 403 reads as if it had.
    read_from says how it was seen: "tunnel" when the proxy refused the connection to the site before there was one,
    which no site can forge; "answer" when a 403 came back in the words such a proxy uses, which a site can
    send too. Never tried again."""

    def __init__(self, message, read_from):
        super().__init__(message)
        self.read_from = read_from

    def __reduce__(self):  # a process pool pickles errors, and the default calls __init__ with the message alone
        return type(self), (self.args[0], self.read_from)


class NotNow(ClientError):
    """Nothing was sent: the service is paused (start_pause), or too many requests are waiting for it.
    The same call can pass after wait seconds."""

    def __init__(self, message, wait):
        super().__init__(message)
        self.wait = wait

    def __reduce__(self):  # as NetworkRefused's
        return type(self), (self.args[0], self.wait)


class HttpError(ClientError):
    """The site's own answer, with a status the caller did not ask for: status, headers, body, url (the
    address whole, for code) and shown (what a message may name the address by: see named())."""

    def __init__(self, message, status, headers, body, url, shown=None):
        super().__init__(message)
        self.status, self.headers, self.body, self.url = status, headers, body, url
        self.shown = cut(url) if shown is None else shown

    def __reduce__(self):  # as NetworkRefused's
        return type(self), (self.args[0], self.status, self.headers, self.body, self.url, self.shown)


class Response:
    """An answer: status, headers (get() ignores case), body (bytes, already decompressed unless the Client
    says decompress=False; empty for a download), url (the address that answered, whole, for code), shown (what
    a message may name that address by: see named()) and path (a download's file, else None)."""

    def __init__(self, method, url, status, headers, body, path=None, shown=None):
        self.method, self.url, self.status, self.headers, self.body = method, url, status, headers, body
        self.path = path
        self.shown = cut(url) if shown is None else shown  # the address as a message names it: see named()

    def __repr__(self):
        return f"<Response {self.status} {self.method} {self.shown}>"

    def text(self, content_type=None, not_starting=()):
        """The body as text (UTF-8, bad bytes replaced). A 200 is not always what was asked for: a site in
        trouble answers 200 with its outage page. So a caller can say what a good answer looks like:
        content_type, the type or types it may have (its Content-Type up to the first ";", in lower case:
        "text/plain", or several in a tuple), and not_starting, how it may NOT begin (leading white space
        and a byte-order mark aside: ("<html", "<!doctype html")); neither minds upper and lower case. A
        comment, an XML prolog or a NUL before a page still pass. ClientError for an answer that is not so."""
        text = self.body.decode("utf-8", "replace")
        wanted, unwanted = (tuple(x.lower() for x in ((given,) if isinstance(given, str) else given or ()))
                            for given in (content_type, not_starting))
        got = (self.headers.get("Content-Type") or "").split(";")[0].strip().lower() if self.headers else ""
        wrong = None
        if wanted and got not in wanted:
            wrong = f"its Content-Type is {quoted(got, 100)}, not {' or '.join(wanted)}, and it"
        elif unwanted and past_marks_and_space(text).lower().startswith(unwanted):
            wrong = "it"
        if wrong:
            begins = quoted(past_marks_and_space(text), 200)
            raise ClientError(f"{self.method} {self.shown} answered {self.status}, but not with what was "
                              f"asked for: {wrong} begins {begins}. A site in trouble may send its outage page "
                              "this way.")
        return text

    def json(self, empty_ok=False):
        """The body parsed as JSON. ClientError for a body that is not JSON, and for an empty one unless
        empty_ok, which makes it None."""
        if not self.body.strip():
            if empty_ok:
                return None
            raise ClientError(f"empty body from {self.method} {self.shown}")
        try:
            return json.loads(self.text())
        except (ValueError, RecursionError):  # RecursionError: a body nested thousands deep
            raise ClientError(f"non-JSON body from {self.method} {self.shown}: "
                              f"{quoted(self.text(), 200)}") from None


class NoRedirect(urllib.request.HTTPRedirectHandler):
    """Stops urllib from following a redirect by itself, or even parsing its Location (which raises for an
    unbalanced bracket in it): the 3xx comes back as an HTTPError, and send() follows it after checking its
    target."""

    def http_error_302(self, req, fp, code, msg, headers):
        return None

    http_error_301 = http_error_303 = http_error_307 = http_error_308 = http_error_302


# White space and byte-order marks, in any order.
MARKS_AND_SPACE = re.compile("[\\s" + chr(0xFEFF) + "]*")


def past_marks_and_space(text):
    """text from its first character that is neither white space nor a byte-order mark: the two in any order,
    since lstrip() does not take a mark for white space and a page can stand behind both."""
    return text[MARKS_AND_SPACE.match(text).end():]


def named(url, chosen):
    """How a message names the address of a request. The helper's own address is shown, cut; one that a SITE
    chose (a hop has been followed, or the address came out of an answer) is named as brief() names it, by
    scheme and host alone: its path and query are the site's words, and unlike a body they would stand in
    the message unquoted."""
    return brief(url) if chosen else cut(url)


def cut(url):
    """An address as a message shows it: its first 200 characters."""
    return url if len(url) <= 200 else url[:200] + "..."


def quoted(text, limit):
    """Text that a server supplied, as a message shows it: its first limit characters, in quotes, with
    every control character escaped (repr). A skill tells Claude to repeat a helper's message, so a
    stranger's words get no further than this."""
    return repr(str(text)[:limit])


def site_settings(folder, title):
    """(host, settings) of title, from folder's client.json: {"sites": {title: {"host": ..., and any of
    SETTINGS}}}. NotDeclared when the file is missing or is not that, names no such title, or gives a
    setting that setting_is_good refuses."""
    try:
        with open(os.path.join(folder, "client.json"), encoding="utf-8") as f:
            sites = json.load(f)["sites"]
        if title not in sites:
            raise LookupError(f"it names no site {title!r}, only {', '.join(sorted(sites)) or 'none'}")
        entry = dict(sites[title])
        host = entry.pop("host")
        bad = sorted(k for k, v in entry.items() if not setting_is_good(k, v))
        if not isinstance(host, str) or bad:
            known = ", ".join(f"{k} ({low} to {high})" for k, (low, high) in BOUNDS.items())
            raise ValueError("its host is not a string" if not isinstance(host, str) else
                             f"{', '.join(bad)}: a setting is one of {known}, and a number; or retry_on, a "
                             "list of statuses from 400 to 599; or honour_retry_after, true or false")
    except (OSError, ValueError, LookupError, TypeError, AttributeError) as exc:
        raise NotDeclared(f"{title}: client.json, beside client.py, cannot be used "
                          f"({exc.__class__.__name__}: {exc})") from None
    return host, {**SETTINGS, **entry}


def setting_is_good(key, value):
    """Whether client.json may give value for key: a number within its BOUNDS (which is false of a NaN and
    of true and false); for retry_on a list of whole statuses from 400 to 599, 429.0 among them; for
    honour_retry_after true or false."""
    if key == "honour_retry_after":
        return isinstance(value, bool)
    if key == "retry_on":
        return isinstance(value, list) and all(
            isinstance(s, (int, float)) and not isinstance(s, bool) and s in range(400, 600) for s in value)
    return key in BOUNDS and not isinstance(value, bool) and isinstance(value, (int, float)) \
        and BOUNDS[key][0] <= value <= BOUNDS[key][1]


def asked_from():
    """Where the helper that asked stands: the nearest caller outside this file."""
    frame = sys._getframe(1)
    while frame is not None and frame.f_code.co_filename == __file__:
        frame = frame.f_back
    if frame is None:
        return {}
    return {"file": frame.f_code.co_filename, "line": frame.f_lineno, "helper": frame.f_code.co_name}


def declared_sites(folder):
    """{host: the methods its file declares} for every <host>.json in folder, a skill's egress/ folder.
    NotDeclared when the folder is missing or empty, or when a file is not a declared-sites file for the
    host it is named after."""
    try:
        names = sorted(n for n in os.listdir(folder) if n.endswith(".json"))
    except OSError:
        names = []
    if not names:
        raise NotDeclared("this skill's folder declares no site (egress/ is missing or empty)")
    sites = {}
    for name in names:
        host = name[:-len(".json")]
        try:
            with open(os.path.join(folder, name), encoding="utf-8") as f:
                doc = json.load(f)
            if doc["servers"][0]["url"] != "https://" + host or host != host.lower():
                raise ValueError(f"its server is not https://{host}")
            methods = {m.upper() for item in doc["paths"].values() for m in item}
        except (OSError, ValueError, LookupError, TypeError, AttributeError) as exc:
            raise NotDeclared(f"egress/{name} cannot be read as a declared-sites file "
                              f"({exc.__class__.__name__}: {exc})") from None
        sites[host] = frozenset(methods.intersection(METHODS))
    return sites


def filled(template, values):
    """template with each gap filled from values, percent-encoded. {name} takes one piece of a path; {+name}
    takes several, joined by "/" (a DOI), which stay as they are. ValueError for a template that does not
    start with "/", holds "?" or "#", or holds a brace that is not such a gap; for a gap without a value or
    a value without a gap; and for a value of which a piece is empty or only dots, or holds \\ % ? # ; or a
    control character ("/" too, in a {name}): it would address another route, and a value that is already
    percent-encoded is refused with the rest. A {+name} value holds SLASHED_PIECES pieces and SLASHED_BYTES
    bytes at most."""
    values = dict(values or {})
    if not isinstance(template, str) or not template.startswith("/") or "?" in template or "#" in template:
        raise ValueError(f"a path template starts with '/' and holds no '?' or '#' (got {template!r}): "
                         "give the query as query=")
    used = set()

    def fill(match):
        slashed, name = match.group(1) == "+", match.group(2)
        if name not in values:
            raise ValueError(f"no value for {{{name}}} of {template!r}")
        used.add(name)
        if values[name] is None or isinstance(values[name], (list, tuple, set, dict)):
            raise ValueError(f"the path value of {name} is None or a list: a gap takes one value")
        text, gap = str(values[name]), match.group(0)
        pieces = text.split("/") if slashed else [text]
        if any(p.strip(".") == "" or BAD_IN_A_SEGMENT.search(p) for p in pieces):
            raise ValueError(f"invalid value {quoted(text, 200)} for {gap}: " + (
                "each piece between its slashes must hold something more than dots (so no slash first, last "
                "or doubled) and no \\ % ? # ; or control character" if slashed else
                "a value that is empty or only dots, or that holds / \\ % ? # ; or a control character, cannot "
                "form a URL path segment"))
        if slashed and (len(pieces) > SLASHED_PIECES or len(text.encode("utf-8")) > SLASHED_BYTES):
            raise ValueError(f"invalid value {quoted(text, 200)} for {gap}: it holds more than "
                             f"{SLASHED_PIECES} pieces or {SLASHED_BYTES} bytes")
        return "/".join(urllib.parse.quote(p, safe=PATH_SAFE) for p in pieces)

    path = GAP.sub(fill, template)
    if "{" in path or "}" in path:  # {} or {1x}: a URL path holds no raw brace
        raise ValueError(f"{template!r} holds a brace that is not a gap: a gap is {{name}} or {{+name}}")
    unused = sorted(set(values) - used)
    if unused:
        raise ValueError(f"path= gives a value for {', '.join(unused)}, and {template!r} has no {{name}} gap "
                         "of that name")
    return path


def listed(items):
    """items, for Repeated and Joined. ValueError for a string: its characters would be taken one by one."""
    if isinstance(items, (str, bytes)):
        raise ValueError("give Joined([...]) and Repeated([...]) a list, not a string, whose characters they "
                         f"would take one by one (got {quoted(items, 40)})")
    return items


class Repeated(tuple):
    """A list as a query value, sent as its name repeated: Repeated(["a", "b"]) under ids is ids=a&ids=b."""

    def __new__(cls, items):
        return super().__new__(cls, listed(items))


class Joined(tuple):
    """A list as a query value, sent as ONE value: its items, each escaped by itself, joined with commas
    that are not escaped. Joined(["a b", "c"]) under fields is fields=a%20b,c."""

    def __new__(cls, items):
        return super().__new__(cls, listed(items))


def escaped(value, form=False):
    """One name or value of a query, every reserved character percent-encoded; a space is %20, never "+".
    In a form body a space is "+", as a browser writes it."""
    quote = urllib.parse.quote_plus if form else urllib.parse.quote
    return quote(value if isinstance(value, bytes) else str(value), safe="")


def pairs_string(pairs, form=False):
    """"name=value&..." from a dict or a list of pairs: a query, or with form a form's body. A value of None
    is left out. Sites spell a list in two ways, so a call says which, Repeated([...]) or Joined([...]), and
    there is no default: ValueError for a bare list, an empty one, an item that is None or a list itself, and
    in a form for Repeated, since a form holds each name once."""
    what, parts, names = "form" if form else "query", [], set()
    try:
        if isinstance(pairs, (str, bytes)):
            raise TypeError
        pairs = [(name, value) for name, value in (pairs.items() if hasattr(pairs, "items") else pairs or [])]
    except (TypeError, ValueError):
        raise ValueError(f"a {what} is a dict or a list of (name, value) pairs, not a string written out "
                         f"already (got {quoted(pairs, 40)})") from None
    for name, value in pairs:
        if value is None:
            continue
        if form and name in names:
            raise ValueError(f"the form gives {name} twice: a form holds each name once")
        names.add(name)
        if isinstance(value, (list, tuple, set, dict)):
            if not isinstance(value, (Repeated, Joined)) or form and isinstance(value, Repeated):
                raise ValueError(f"the {what} value of {name} is a list: say how this site spells one, " + (
                    "Joined([...]) for one value joined with commas (a form holds each name once)" if form else
                    "Repeated([...]) for the name repeated or Joined([...]) for one value joined with commas"))
            if not value or any(v is None or isinstance(v, (list, tuple, set, dict)) for v in value):
                raise ValueError(f"the {what} value of {name} is an empty list, or holds None or a list")
            items = [escaped(v, form) for v in value]
            parts += [escaped(name, form) + "=" + ",".join(items)] if isinstance(value, Joined) else \
                [escaped(name, form) + "=" + item for item in items]
        else:
            parts.append(escaped(name, form) + "=" + escaped(value, form))
    return "&".join(parts)


def query_string(query):
    """"?name=value&..." for pairs_string's pairs, or "" for none."""
    pairs = pairs_string(query)
    return "?" + pairs if pairs else ""


def piece_of(fp, until):
    """The next piece of fp, as much as is there, up to 1 MiB. A timeout when the clock has passed until:
    the socket's own timeout bounds one read, and a site that sends a byte at a time never meets it."""
    if until is not None and time.monotonic() > until:
        raise socket.timeout("the answer took longer than the deadline set for this site")
    return (getattr(fp, "read1", None) or fp.read)(1 << 20)


def read_up_to(fp, limit, until=None):
    """fp's bytes, read in pieces; OverflowError past limit, so a stranger's endless body is not read
    whole, and a timeout past until (piece_of). An answer that ends before the length it gave is
    IncompleteRead, as a read in one piece says by itself and a read in pieces does not."""
    chunks, size = [], 0
    while True:
        chunk = piece_of(fp, until)
        if not chunk:
            if getattr(fp, "length", None):  # what an HTTP answer still owes of its Content-Length
                raise http.client.IncompleteRead(b"", fp.length)
            return b"".join(chunks)
        size += len(chunk)
        if size > limit:
            raise OverflowError(f"the body is over {limit} bytes")
        chunks.append(chunk)


def cannot_write(path, exc):
    """The ClientError for a file that cannot be written: no second try can cure it, and it is not the
    network's fault, so it is raised at once and never tried again. The path is the caller's own, and is
    still shown as every other value is: cut and between quotation marks."""
    why = getattr(exc, "strerror", None) or exc
    return ClientError(f"cannot write {quoted(path, 200)}: {why} ({exc.__class__.__name__})")


def opened_part(path, flags):
    """The opener of a download's .part: a link at the name is refused, not followed, a pipe there does
    not hold the open for ever, and the open itself empties nothing. Where the system has no O_NOFOLLOW
    (Windows), a link planted between saved()'s look at the name and the open is followed."""
    return os.open(path, (flags & ~os.O_TRUNC) | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0), 0o644)


def saved(fp, to, limit, until=None):
    """fp's bytes written to the file to, by way of to + ".part", which is renamed when whole and removed
    when not; a file already at to is replaced. A plain file of one name already at the part's name is
    taken for what a download that was cut off left behind, and emptied. Anything else there (a link, a
    pipe, a folder, a file with a second name) is refused and left as it is: only what this open took is
    ever removed. OverflowError past limit; a timeout past until; IncompleteRead for an answer cut short,
    as in read_up_to; cannot_write's ClientError when the part cannot be opened, written (unbuffered, so
    that a full disk fails the write and not the close) or renamed. An error in the reading is the
    network's, and is left as it is."""
    part, size, taken = to + ".part", 0, False
    try:
        try:
            try:  # by its name first: the opening of a pipe that someone reads would end their read
                named = os.lstat(part).st_mode
            except OSError:
                named = None  # nothing there yet, or no such folder: the open says which
            if named is not None and not stat.S_ISREG(named):
                raise OSError("not a plain file")
            out = open(part, "wb", buffering=0, opener=opened_part)
            try:
                held = os.fstat(out.fileno())  # then by what was opened, which is the check that counts
                if not stat.S_ISREG(held.st_mode) or held.st_nlink > 1:
                    raise OSError("not a plain file" if not stat.S_ISREG(held.st_mode) else
                                  "a file with another name (a hard link)")
                os.ftruncate(out.fileno(), 0)  # emptied only now that it is known to be a plain file of one name
            except OSError:
                out.close()
                raise
            taken = True  # from here on the file at the part's name is this download's
        except OSError as exc:
            raise cannot_write(part, exc) from None
        with out:
            while True:
                chunk = piece_of(fp, until)
                if not chunk:
                    if getattr(fp, "length", None):
                        raise http.client.IncompleteRead(b"", fp.length)
                    break
                size += len(chunk)
                if size > limit:
                    raise OverflowError(f"the body is over {limit} bytes")
                try:
                    rest = memoryview(chunk)
                    while rest:  # a full disk takes part of a write, and nothing of the next
                        written = out.write(rest)
                        if not written:
                            raise OSError(errno.ENOSPC, "no space left on the device")
                        rest = rest[written:]
                except OSError as exc:
                    raise cannot_write(part, exc) from None
        try:
            os.replace(part, to)
        except OSError as exc:
            raise cannot_write(to, exc) from None
    except BaseException:
        if taken:  # what the open refused (a link, a pipe, a file that may not be written) is not this download's
            try:
                os.remove(part)
            except OSError:
                pass
        raise


def decoded(raw, content_encoding, limit):
    """raw decompressed as Content-Encoding says, then out of any further gzip layers a cache may have
    added (MAX_GZIP_LAYERS in all), so a double-compressed body decodes and a plain one passes through.
    ClientError for a body that claims gzip and is not, or is cut short, or is over limit bytes."""
    try:
        body, claimed = raw, "gzip" in (content_encoding or "").lower()
        for layer in range(MAX_GZIP_LAYERS):
            if body[:2] != b"\x1f\x8b" and not (claimed and layer == 0):
                return body
            with gzip.GzipFile(fileobj=io.BytesIO(body)) as gz:
                body = read_up_to(gz, limit)
        if body[:2] == b"\x1f\x8b":
            raise ClientError(f"the body is still gzip-wrapped after {MAX_GZIP_LAYERS} layers")
        return body
    except OverflowError as exc:
        raise ClientError(f"{exc} once decompressed") from None
    except (OSError, EOFError, zlib.error) as exc:
        raise ClientError(f"undecodable compressed body ({exc.__class__.__name__}: {exc})") from None


def retry_after(value, fallback, cap):
    """Seconds to wait before the next try: a numeric Retry-After up to cap, else fallback."""
    try:
        seconds = float(value)
    except (TypeError, ValueError):
        return fallback
    if seconds != seconds or seconds < 0:
        return fallback
    return min(seconds, cap)


def brief(address):
    """Whose address it is, for a refusal of one that a SITE chose (a redirect's target, a next link): its
    scheme and host, quoted, and never its path, query or fragment, which a site could fill with words meant
    for the person who is told the message. Of an address with a scheme and no host (javascript:, mailto:,
    a made-up x:) the scheme alone; of what is no address at all (a stray bracket) its first ten characters:
    a site picks the road, so no road shows more."""
    try:
        parts = urllib.parse.urlsplit(address)
        if parts.scheme and parts.hostname:
            return quoted(parts.scheme + "://" + parts.hostname, 100)
        if parts.scheme:
            return quoted(parts.scheme + ":", 40)
    except (TypeError, ValueError, AttributeError):
        pass
    return quoted(address, 10)


def proxy_words(status, headers, body):
    """The words of this 403, cut and quoted, when they are those a network's proxy uses to refuse a site or
    a request, else None: an X-Proxy-Error header, or a body that starts "request blocked" or holds "Host not in
    allowlist". A site, or a block page in front of it, can send the same, so the message says what was
    seen and not whose it is."""
    if status != 403:
        return None
    text = body[:300].decode("utf-8", "replace").strip()
    header = headers.get("X-Proxy-Error") if headers is not None else None
    if header:
        return f"X-Proxy-Error: {quoted(header, 200)}" + (f"; {quoted(text, 300)}" if text else "")
    if text.startswith("request blocked") or "Host not in allowlist" in text:
        return quoted(text, 300)
    return None


def longest_wait(interval):
    """The longest a request waits for its slot: PACE_WAIT_CAP, or PACE_QUEUE of the site's own paces when
    that is more, so that requests made at once (threads, or several python3 steps close together) queue a
    pace apart and are not sent together. Past that depth a request is not sent."""
    return max(PACE_WAIT_CAP, PACE_QUEUE * interval)


def in_pacing_file(name, change):
    """Reads name's time in the pacing file (0.0 where it has none), calls change(that time, now), stores
    what change returns unless that is None, and returns it, all under the file's lock. The folder must be a
    real one of this user's that nobody else can write, and the file (and what sqlite keeps beside it) a
    regular file of this user's (a link is refused, not followed) in which sqlite_master holds exactly one row,
    PACE_TABLE; anything else raises, and so does a file that stays locked, or a statement that runs, for
    longer than PACE_LOCK_WAIT."""
    import sqlite3  # here, so that a Python built without it paces in the process like any other failure
    try:
        os.mkdir(PACE_DIR, 0o700)
    except FileExistsError:
        pass
    info = os.lstat(PACE_DIR)
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.geteuid() or info.st_mode & 0o022:
        raise OSError(f"{PACE_DIR} is not a folder of this user's alone")
    path = os.path.join(PACE_DIR, PACE_FILE)
    for beside in ("", "-journal", "-wal", "-shm"):  # sqlite opens these too, and the open of a FIFO never ends
        try:
            info = os.lstat(path + beside)
        except FileNotFoundError:
            continue
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.geteuid():
            raise OSError(f"{path + beside} is not a regular file of this user's")
    con = sqlite3.connect(path, timeout=PACE_LOCK_WAIT, isolation_level=None)
    try:
        give_up = time.monotonic() + PACE_LOCK_WAIT
        con.set_progress_handler(lambda: time.monotonic() > give_up, 1000)
        con.execute("BEGIN IMMEDIATE")
        # Read only now that the lock is held: a reading from before a long wait for it can put a real slot past
        # the limit below, and the queue would be thrown away.
        now = time.time()
        schema = con.execute("SELECT type, name, sql FROM sqlite_master").fetchall()
        if not schema:
            con.execute(PACE_TABLE)
        elif schema != [("table", "pace", PACE_TABLE)]:
            raise sqlite3.DatabaseError("not the pacing table")
        row = con.execute("SELECT at FROM pace WHERE host = ?", (name,)).fetchone()
        stored = row[0] if row and isinstance(row[0], (int, float)) and row[0] == row[0] else 0.0
        new = change(stored, now)
        if new is not None:
            con.execute("INSERT OR REPLACE INTO pace (host, at) VALUES (?, ?)", (name, new))
        con.execute("COMMIT")
        return new
    finally:
        con.close()


def from_file(name, change):
    """(True, in_pacing_file's value), or (False, None) when the file can't be used: this process then goes by
    its own requests only, and says nothing. A file that stayed locked is tried again PACE_LOCK_WAIT seconds
    later; after any other failure (the file is wrong, or a stranger's) it is not tried again."""
    off_until = PACE["file_off_until"]
    if off_until is None or time.monotonic() >= off_until:
        try:
            return True, in_pacing_file(name, change)
        except Exception as exc:
            locked = "database is locked" in str(exc)
            PACE["file_off_until"] = time.monotonic() + PACE_LOCK_WAIT if locked else float("inf")
    return False, None


def next_slot(last, now, interval):
    """The time of the slot after last, or None when it is further off than longest_wait(interval)."""
    if last > now + longest_wait(interval):
        last = 0.0  # no honest writer leaves a time so far ahead: a planted row, or a clock that jumped
    slot = max(now, last + interval)
    return slot if slot <= now + longest_wait(interval) else None


def not_now(message, wait):
    """The NotNow to raise, after a short sleep so that a loop that tries until it succeeds doesn't spin."""
    time.sleep(min(wait, 3.0))
    return NotNow(f"Nothing was sent: {message} Don't write other code to reach the site.", wait)


def wait_for_turn(host, interval):
    """Sleeps until this process may send to host: at least interval seconds after the last request to it
    from ANY process, by the pacing file, or from this process where the file can't be used. NotNow when the
    wait would be longer than longest_wait(interval)."""
    if interval <= 0:
        return
    shared, slot = from_file(host, lambda last, now: next_slot(last, now, interval))
    with PACE_GUARD:
        now = time.monotonic()
        if not shared:
            slot = next_slot(PACE["slots"].get(host, now - interval), now, interval)
        elif slot is not None:
            slot = now + min(max(slot - time.time(), 0.0), longest_wait(interval))
        if slot is not None:
            PACE["slots"][host] = max(slot, PACE["slots"].get(host, slot))
    if slot is None:
        wait = longest_wait(interval)
        raise not_now(f"too many requests to {host} are already waiting their turn. Wait {int(wait)} seconds, then "
                      "make one call at a time.", wait)
    if slot > now:
        time.sleep(slot - now)


def hold_back(host, seconds, interval):
    """Moves host's next slot seconds away (longest_wait at most), for requests that keep interval or more, so
    that while one request waits to be tried again after a 429, the others queue behind it."""
    ahead = min(seconds, longest_wait(interval)) - interval
    from_file(host, lambda last, now: max(now + ahead, last if last <= now + longest_wait(interval) else 0.0))
    with PACE_GUARD:
        PACE["slots"][host] = max(time.monotonic() + ahead, PACE["slots"].get(host, 0.0))


def start_pause(name, seconds):
    """Pauses name, for every process on this machine, for seconds (PAUSE_CAP at most). A longer pause that
    is already running stays. name holds a space, so that it is no host's row in the pacing file."""
    seconds = min(seconds, PAUSE_CAP)
    with PACE_GUARD:
        PACE["pauses"][name] = max(PACE["pauses"].get(name, 0.0), time.monotonic() + seconds)
    from_file(name, lambda until, now: max(now + seconds, until if until <= now + PAUSE_CAP else 0.0))


def pause_left(name):
    """Seconds until name's pause ends; 0.0 when it has none. An end further off than PAUSE_CAP is not believed."""
    now = time.monotonic()
    left = [PACE["pauses"].get(name, now) - now]
    from_file(name, lambda until, now: left.append(until - now))  # append gives None, so nothing is stored
    return max(seconds if 0 < seconds <= PAUSE_CAP else 0.0 for seconds in left)


def wait_to_send(host, interval, pause, site):
    """wait_for_turn, with NotNow while pause runs: it is read before the wait and again after it, since
    another request may have started it meanwhile. site is the site's name in the message."""
    for waited in (False, True):
        left = pause_left(pause)
        if left:
            raise not_now(f"{site} was busy (HTTP 429 or 503) or didn't answer in time, so requests to it are "
                          f"paused. Wait {math.ceil(left)} seconds, then call once more.", math.ceil(left))
        if not waited:
            wait_for_turn(host, interval)


class Client:
    """One site, as a skill's helpers reach it.

    title is the site's name as a person knows it; the network's refusal and a could-not-be-reached
    message name the site by its title and its host (a NotDeclared names the host or the address alone).
    The host and the settings are title's entry in client.json beside this file, and the host must have a
    file in the egress/ folder beside it (NotDeclared otherwise). The settings: pace, the least
    seconds between two requests to one host, across processes; timeout, seconds for each socket read;
    deadline, seconds for one try in all, the reading of its body included (a site that keeps sending a byte
    at a time meets this one; the reading of the answer's first lines is bounded by timeout alone);
    attempts, the most tries for one address;
    backoff, the first wait between tries, doubling up to backoff_cap; retry_after_cap, the longest
    Retry-After that a try waits for; retry_on, the statuses that are tried again; honour_retry_after, whether a
    Retry-After sets the wait between tries (it always counts for the pause after the last). How a site is
    tried again is the site's, in that one file: a call can say only that it is sent once.

    decompress=False asks the site for nothing compressed and hands back each answer's body as the site sent
    it, whatever its status: gzip here is C, and a helper whose site's bytes must not reach a C decoder says so."""

    def __init__(self, title, decompress=True):
        self.title = str(title)
        self.decompress = decompress
        self.host, settings = site_settings(HERE, self.title)
        self.pace, self.timeout = float(settings["pace"]), float(settings["timeout"])
        self.deadline = float(settings["deadline"])
        self.attempts = max(1, int(settings["attempts"]))
        self.backoff, self.backoff_cap = float(settings["backoff"]), float(settings["backoff_cap"])
        self.retry_after_cap = float(settings["retry_after_cap"])
        self.retry_on = tuple(int(s) for s in settings["retry_on"])
        self.honour_retry_after = settings["honour_retry_after"]
        try:
            self.sites = declared_sites(os.path.join(HERE, "egress"))
        except NotDeclared as exc:
            raise NotDeclared(f"{self.title}: {exc}") from None
        if self.host not in self.sites:
            raise NotDeclared(f"{self.title}: this skill's folder declares no site {self.host} (egress/"
                              f"{self.host}.json is missing; it declares {', '.join(sorted(self.sites))})")
        self.opener = None
        # What a 429 or a 503 pauses: this service alone, since one host can hold many (www.ebi.ac.uk).
        self.pauses_as = self.title

    def __repr__(self):
        return f"<Client {self.title} ({self.host})>"

    def address(self, template, *, path=None, query=None):
        """The https address send() would ask for, as a string. It sends nothing: it is for the sentence in
        which a skill hands Claude an address for the chat's own fetch tool, so that no SKILL.md spells a
        site's address."""
        return "https://" + self.host + filled(template, path) + query_string(query)

    def get_json(self, template, *, path=None, query=None, headers=None, ok=(200,), empty_ok=False,
                 attempts=None, max_bytes=MAX_BYTES):
        """send("GET", ...).json(empty_ok), asking for JSON unless headers has an Accept of its own."""
        return self.send("GET", template, path=path, query=query, headers=json_wanted(headers, ok),
                         attempts=attempts, max_bytes=max_bytes).json(empty_ok)

    def get_text(self, template, *, path=None, query=None, headers=None, content_type=None, not_starting=(),
                 attempts=None, max_bytes=MAX_BYTES):
        """send("GET", ...).text(content_type, not_starting): the body as text, refused when it is not
        what the call says a good answer looks like."""
        return self.send("GET", template, path=path, query=query, headers=headers, attempts=attempts,
                         max_bytes=max_bytes).text(content_type, not_starting)

    def download(self, template, to, *, max_bytes, path=None, query=None, headers=None, ok=(200,),
                 attempts=None):
        """A GET whose answer is streamed to the file to, as the site sends it (nothing is decompressed):
        written as to + ".part", renamed when whole, removed when not; a file already at to is replaced, and a
        plain file of one name at to + ".part" is taken for an earlier download's leftover (saved() says what
        becomes of it). to is a name of the helper's own choosing for a plain file, with no control character
        in it, never one that came out of an answer. max_bytes is the most the file may hold, and
        has no default. Returns a Response whose path is to and whose body is empty."""
        address = self.address(template, path=path, query=query)
        return self.run("GET", address, None, headers, ok, None, max_bytes, to=os.fspath(to), attempts=attempts)

    def post_json(self, template, *, repeatable, path=None, query=None, body=None, form=None, data=None,
                  headers=None, ok=(200,), empty_ok=False, attempts=None, max_bytes=MAX_BYTES):
        """send("POST", ...).json(empty_ok), asking for JSON unless headers has an Accept of its own."""
        return self.send("POST", template, repeatable=repeatable, path=path, query=query, body=body, form=form,
                         data=data, headers=json_wanted(headers, ok), attempts=attempts,
                         max_bytes=max_bytes).json(empty_ok)

    def send(self, method, template, *, path=None, query=None, body=None, form=None, data=None, headers=None,
             ok=(200,), repeatable=None, attempts=None, max_bytes=MAX_BYTES):
        """One request to this site: the method and the path template as literals, the values apart in
        path and query. What it carries is one of three: body, any JSON value, sent as application/json;
        form, a form's fields (a dict or a list of pairs), sent as application/x-www-form-urlencoded; data,
        bytes or text sent as they are, under the Content-Type the call gives in headers. Returns a Response
        when the status is in ok; raises HttpError for any other status, NetworkRefused, NotDeclared,
        NotNow or ClientError.
        A GET or a HEAD that fails is sent again (tried()). Any other method must say: repeatable=True for
        one that only reads (a search, a query, a batch look-up), False for one that starts a job or stores
        something, which is sent once. There is no default, so that nobody forgets. attempts=1 sends this one
        request once whatever it is; a call can say nothing else about trying again, which is the site's
        affair, in client.json.
        A redirect is followed, up to MAX_REDIRECTS times, only to an address that passes checked(): by 301,
        302, 303, 307 or 308 for a GET or a HEAD; by 301, 302 or 303 for a POST, which becomes a GET without
        its body or its Content-Type (urllib's own rule). A hop to another declared host takes none of the
        caller's headers and no body. Every try and every hop takes a pacing slot on its own host."""
        address = self.address(template, path=path, query=query)
        return self.run(str(method).upper(), address, body, headers, ok, repeatable, max_bytes, form, data,
                        attempts=attempts)

    def follow(self, url, *, base=None, headers=None, ok=(200,), max_bytes=None, to=None, attempts=None):
        """A GET of an address that came out of an answer (a next link, a download link): the only road for
        one, under a name of its own so that such requests stay in view. Give base, the address that
        answered (r.url), and url may be relative: the client joins the two itself, and a link that cannot
        be joined (an unbalanced bracket in it) is refused like any other address it does not know, not
        left to raise Python's own error in the helper. Without base, url must be absolute. The address is
        checked as a redirect's target is (a declared host of this skill's, https, a GET that host's file
        declares; an http address on a declared host is re-addressed to https; ftp:, javascript: and the
        rest are NotDeclared), and then it is a request like any other: tried again, paced on its own host,
        its redirects followed under the same check. With to, a file's name, the answer is streamed there as
        download() streams one, and max_bytes must be said, as it must to download(). Returns a Response."""
        # What is wrong may have come out of an answer: it is named, not repeated (a type and ten characters).
        if not isinstance(url, str):
            raise ValueError(f"follow takes an address as a string (got a {type(url).__name__}: "
                             f"{quoted(repr(url), 10)})")
        if base is not None and not isinstance(base, str):
            raise ValueError(f"follow's base is the address that answered, a string (got a "
                             f"{type(base).__name__}: {quoted(repr(base), 10)})")
        if base is not None:
            try:
                url = urllib.parse.urljoin(base, url)
            except ValueError:  # not a URL at all (an unbalanced bracket): checked() refuses it, quoting it
                pass
        elif not re.match(r"[A-Za-z][A-Za-z0-9+.-]*:", url):
            raise ValueError(f"follow takes an absolute address (got {quoted(url, 10)}, which is relative), or "
                             "a relative one with base=, the address that answered: follow(link, base=r.url)")
        if to is not None and max_bytes is None:
            raise TypeError("follow(url, to=...) needs max_bytes=: how much a file may hold is always said")
        return self.run("GET", url, None, headers, ok, None, MAX_BYTES if max_bytes is None else max_bytes,
                        to=to, attempts=attempts, chosen=True)

    def run(self, method, url, body, headers, ok, repeatable, max_bytes, form=None, data=None, to=None,
            attempts=None, chosen=False):
        """What send() and follow() share: one request, its redirects followed. chosen says that the
        address is a site's choice, not the helper's own: follow()'s always, and any address from the
        first hop on; every message then names it as named() does."""
        if attempts is not None and (type(attempts) is not int or attempts != 1):
            raise ValueError("a call can say attempts=1, that it is sent once, and nothing else: how a site is "
                             "tried again is in its client.json")
        once = attempts == 1
        if to is not None:
            to = os.fspath(to)
            folder = to.endswith(("/", os.sep)) or os.path.isdir(to) if isinstance(to, str) and to else True
            if folder or CONTROL.search(to):
                raise ValueError("to must name a plain file to write, with no control character in it, not a "
                                 f"folder (got {quoted(to, 200)})")
        if sum(x is not None for x in (body, form, data)) > 1:
            raise ValueError("give one of body (a JSON value), form (a form's fields) and data (bytes or text, "
                             "sent as they are), not two")
        if repeatable is None and method not in ("GET", "HEAD"):
            raise ValueError(f"a {method} must say repeatable=True (it only reads, and may be sent again when "
                             "it fails) or repeatable=False (it starts a job or stores something, and is sent "
                             "once)")
        theirs = {}
        for name, value in dict(headers or {}).items():
            if str(name).lower() not in CALLERS_HEADERS:
                raise ValueError(f"a caller may pass only these headers: {', '.join(CALLERS_HEADERS.values())} "
                                 f"(got {quoted(name, 40)}); this version takes, keeps and sends no secret")
            # A line break followed by a space is an old-style folded line, which http.client lets through: on
            # the wire it is a second line, and a lenient server reads a header of its own there.
            known = CALLERS_HEADERS[str(name).lower()]
            if not isinstance(value, str) or CONTROL.search(value):
                raise ValueError(f"the value of the {known} header must be a string that holds no line break "
                                 "and no other control character")
            theirs[known] = value
        payload = None
        if body is not None or form is not None:
            payload = (json.dumps(body) if form is None else pairs_string(form, True)).encode("utf-8")
            theirs["Content-Type"] = "application/json" if form is None else "application/x-www-form-urlencoded"
        elif data is not None:
            if not isinstance(data, (bytes, bytearray, str)) or "Content-Type" not in theirs:
                raise ValueError("data= is sent as it is, so the call must say what it is: give a Content-Type "
                                 "in headers (and data is bytes or text)")
            payload = data.encode("utf-8") if isinstance(data, str) else bytes(data)
        accepted = "gzip" if to is None and self.decompress else "identity"
        ours = {"User-Agent": USER_AGENT, "Accept-Encoding": accepted}
        ok = tuple(ok)
        url = self.checked(method, url)
        home, hops = urllib.parse.urlsplit(url).hostname, 0
        while True:
            attempts = self.attempts if not once and (repeatable or method in ("GET", "HEAD")) else 1
            shown = named(url, chosen)
            status, rh, raw = self.tried(method, url, payload, {**theirs, **ours}, ok, max_bytes, attempts, to,
                                         shown)
            location = rh.get("Location") if rh is not None else None
            followable = method in ("GET", "HEAD") or (method == "POST" and status in (301, 302, 303))
            if status in ok or status not in REDIRECT_STATUSES or not location or not followable:
                break
            if hops == MAX_REDIRECTS:
                raise ClientError(f"{method} {shown} redirected more than {MAX_REDIRECTS} times")
            hops += 1
            before, chosen = f"{method} {shown}", True  # from here on the address is a site's choice
            if method == "POST":
                method, payload = "GET", None
                theirs = {k: v for k, v in theirs.items() if k.lower() != "content-type"}
            # A relative target ("/api/studies/") is resolved against the address that answered, then
            # checked like any other.
            try:
                target = urllib.parse.urljoin(url, location)
            except ValueError:  # not a URL at all (an unbalanced bracket): checked() refuses it, quoting it
                target = location
            url = self.checked(method, target, f"{before} redirected to {brief(target)}. ")
            if urllib.parse.urlsplit(url).hostname != home:
                theirs, payload = {}, None  # no header and no body of the caller's goes to another host
        if status in ok:
            return Response(method, url, status, rh, raw, to, shown)
        raise HttpError(f"{method} {shown} -> HTTP {status}: {quoted(raw.decode('utf-8', 'replace'), 300)}",
                        status, rh, raw, url, shown)

    def checked(self, method, url, came_from=""):
        """url as it will be requested: https://<a declared host><path>?<query>, rebuilt from its parts, so
        that what is sent is what was checked: its own port, userinfo and fragment are not reused, and an
        http address on a declared host is re-addressed to https, never sent as http. NotDeclared for any
        other host or scheme, for a method the host's file does not declare, and for what is not a URL."""
        try:
            parts = urllib.parse.urlsplit(url)
            scheme, host = parts.scheme, parts.hostname or ""
        except (TypeError, ValueError, AttributeError):
            scheme, host = "", ""
        if scheme not in ("http", "https"):
            raise NotDeclared(f"{came_from}Not sent: {brief(url)} is neither https nor http; this "
                              "skill sends over https only.")
        if host not in self.sites:
            whose = quoted(host, 100) if host else brief(url)
            raise NotDeclared(f"{came_from}Not sent: {whose} is not a site this skill declares (it declares "
                              f"{', '.join(sorted(self.sites))}).")
        if method not in self.sites[host]:
            raise NotDeclared(f"{came_from}Not sent: this skill declares no {method} request to {host} (it "
                              f"declares {', '.join(sorted(self.sites[host])) or 'none'}).")
        rest = urllib.parse.quote(parts.path or "/", safe=string.punctuation)
        if parts.query:
            rest += "?" + urllib.parse.quote(parts.query, safe=string.punctuation)
        return "https://" + host + rest

    def tried(self, method, url, payload, headers, ok, max_bytes, attempts, to=None, shown=None):
        """One address, tried up to attempts times: (status, headers, body). A status in the site's retry_on
        (429, 500, 502, 503 and 504 unless client.json says otherwise; never one in ok), and a connection
        that is refused, reset, cut short or timed out, are tried again after a wait that doubles from
        backoff to backoff_cap, or that a numeric Retry-After gives, up to retry_after_cap, unless the site's
        honour_retry_after is false. Never tried again: the network proxy's refusal, a name that does not
        resolve, a certificate that does not verify, a body that is too big or cannot be decompressed, and a
        429 or 503 whose honoured Retry-After asks for more than retry_after_cap. A second timeout ends the
        tries. A last answer of 429 or 503 that ok
        doesn't list pauses the service. NotNow while it is paused or its queue is full. shown is the address
        as a message names it (named())."""
        shown = cut(url) if shown is None else shown
        host = urllib.parse.urlsplit(url).hostname
        site = f"{self.title} ({host})" if host == self.host else host
        if INSTEAD_OF_SENDING is not None:
            return INSTEAD_OF_SENDING({"method": method, "url": url, "headers": dict(headers), "body": payload,
                                       **asked_from()})
        last, wait, made, asked, timeouts = None, 0.0, 0, 0.0, 0
        pause = f"{host} {self.pauses_as}"
        for attempt in range(attempts):
            if attempt:
                time.sleep(wait)
            wait = min(self.backoff * 2 ** attempt, self.backoff_cap)
            try:
                wait_to_send(host, self.pace, pause, site)
            except NotNow:
                if not made:
                    raise
                break  # something was sent, so the error names its answer
            made += 1
            try:
                status, rh, raw = self.once(method, url, payload, headers, ok, max_bytes, to, shown)
            except (OSError, http.client.HTTPException) as err:
                reason = getattr(err, "reason", err)
                # The proxy refused the tunnel before any connection to the site existed. Told by its kind
                # and not by its words alone: a site whose answer's first line says the same raises an
                # HTTPException (BadStatusLine), which is tried again like any other broken answer.
                if isinstance(reason, OSError) and not isinstance(reason, http.client.HTTPException) \
                        and str(reason).startswith("Tunnel connection failed: 403"):
                    raise NetworkRefused(self.refused(host, quoted(reason, 300), "tunnel"), "tunnel") from None
                if isinstance(reason, socket.gaierror):
                    raise ClientError(f"{site} could not be reached: no address was found for it "
                                      f"({quoted(reason, 300)}). A retry cannot help.") from None
                if isinstance(reason, ssl.SSLCertVerificationError):
                    raise ClientError(f"{site} could not be reached: its certificate could not be verified "
                                      f"({quoted(reason, 300)}). A retry cannot help.") from None
                last = f"{err.__class__.__name__}: {quoted(err, 300)}"
                timeouts += isinstance(reason, (socket.timeout, TimeoutError))
                if timeouts == 2:  # each further try would cost a whole timeout more
                    break
                continue
            words = proxy_words(status, rh, raw)
            if words is not None:
                raise NetworkRefused(self.refused(host, words, "answer"), "answer")
            said = rh.get("Retry-After") if rh is not None else None
            asked = retry_after(said, 0.0, PAUSE_CAP)
            if status in ok or status not in self.retry_on:
                if status not in ok and status in PAUSE_ON:
                    start_pause(pause, max(PAUSE, asked))
                return status, rh, raw
            last = f"HTTP {status}"
            if self.honour_retry_after:
                wait = retry_after(said, wait, self.retry_after_cap)
                if status in PAUSE_ON and asked > self.retry_after_cap:
                    break
            if status == 429:  # a rate limit counts the whole host's requests; a 503 can be one service's outage
                hold_back(host, wait, self.pace)
        message = f"{method} {shown} failed after {made} attempt{'s' if made > 1 else ''} ({last})"
        if last.startswith("HTTP "):
            if status in PAUSE_ON:
                start_pause(pause, max(PAUSE, asked))
            raise HttpError(message, status, rh, raw, url, shown)
        raise ClientError(message)

    def refused(self, host, words, read_from):
        """NetworkRefused's words. The tunnel's refusal is stated as a fact; a 403 that only reads like the
        network's is stated as what was seen, since a site can send the same. A 403 from a proxy that accepts only
        the requests a plugin lists names this request, not the site, as what was refused."""
        site = self.title if host == self.host else host
        if read_from == "tunnel":
            return (f"{site} isn't reachable from this chat: the network refused {host} ({words}). "
                    "A retry cannot help.")
        # The network proxy's refusal of a request no plugin lists holds this phrase. If the proxy rewords it, this
        # branch stops matching and the message below is used.
        if "accepts only the requests that" in words:
            # Two of the proxy's texts refuse every request to the site, whatever the call's arguments: none of the
            # requests listed for it could be read, or the plugins declare more than the proxy can hold.
            closed = "could be read" in words or "can hold" in words
            advice = ("The quoted words say that no request to this site can pass: changing the call's arguments "
                      "won't help." if closed else "The quoted words say which part of the request was refused. "
                      "Check the call's arguments: a different value may pass, but the same request won't.")
            return (f"{site} is reachable, but not with this request: {host} answered 403 in the words of a network's "
                    f"proxy that accepts only the requests a plugin lists ({words}). A site can also answer so itself. "
                    + advice)
        return (f"{site} could not be read from this chat: {host} answered 403 in the words a network's proxy "
                f"uses to refuse a site ({words}). A site can also answer so itself. If it is the network, a "
                "retry cannot help.")

    def once(self, method, url, payload, headers, ok, max_bytes, to=None, shown=None):
        """One request, no retry, no redirect followed: (status, headers, body). With to, a body whose
        status is in ok goes to that file, undecoded, and the body handed back is empty."""
        shown = cut(url) if shown is None else shown
        if self.opener is None:  # built at the first request, so it reads the proxy settings of that moment
            self.opener = urllib.request.build_opener(NoRedirect)
        req = urllib.request.Request(url, data=payload, headers=headers, method=method)
        until = time.monotonic() + self.deadline
        try:
            resp = self.opener.open(req, timeout=self.timeout)
        except urllib.error.HTTPError as err:
            resp = err
        # A download's answer that is not the file (a 404's page, a redirect's) is read under the client's own bound
        # and not the file's, or a small max_bytes would turn it into "the body is over N bytes".
        limit = max_bytes if to is None else MAX_BYTES
        with resp:
            status, rh = resp.getcode(), resp.headers
            try:
                if to is not None and status in ok:
                    saved(resp, to, max_bytes, until)
                    return status, rh, b""
                raw = read_up_to(resp, limit, until)
            except OverflowError as exc:
                raise ClientError(f"{method} {shown}: {exc}") from None
        if not self.decompress:
            return status, rh, raw
        try:
            return status, rh, decoded(raw, rh.get("Content-Encoding"), limit)
        except ClientError as exc:
            if status in ok:
                raise ClientError(f"{method} {shown}: {exc}") from None
            return status, rh, raw  # an error's own status says more than its unreadable body


def json_wanted(headers, ok):
    """headers with "Accept: application/json" unless the caller gave an Accept. get_json and post_json
    hand back a body without its status, so they take ok=(200,) only."""
    if tuple(ok) != (200,):
        raise ValueError("get_json and post_json return a 200's body only: for an ok with any other status "
                         "use send, which returns the status too")
    headers = dict(headers or {})
    if not any(str(name).lower() == "accept" for name in headers):
        headers["Accept"] = "application/json"
    return headers

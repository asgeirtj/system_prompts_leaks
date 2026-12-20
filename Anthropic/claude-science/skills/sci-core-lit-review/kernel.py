"""Literature-review helpers (Crossref, OpenAlex and arXiv by client.py, doi.org by urllib,
and two checks of a text that send nothing) for the literature-review skill.
Its SKILL.md loads them by exec of this file, with LITREV_DIR set for client.py;
standard library only. The ten operations are verify_dois, crossref_lookup, crossref_search, crossref_references,
search_openalex, expand_citations, arxiv_papers, arxiv_pdf, extract_dois and style_pass. Every other name is an internal:
litrev_user_agent, litrev_filtered, litrev_pinned, litrev_arxiv_rest, litrev_get, litrev_head, litrev_while_busy, litrev_not_found, litrev_agency,
litrev_lifts_a_concern, litrev_name_words, litrev_by_author, quote_doi_path, litrev_client_if_any,
litrev_outcome, litrev_noted, litrev_print, litrev_prints_lookups, litrev_openalex_read, litrev_openalex_works, litrev_openalex_rows,
crossref_year, short_authors, crossref_authors, crossref_author_names, html_decode, litrev_client_module, litrev_arxiv_client, litrev_arxiv_id and the
DOI_PATTERN, ARXIV_* and LITREV_* constants. The top level holds only imports, constants and functions; whatever
touches the network happens inside a function body. litrev_paren_doi, which style_pass calls, is an internal too."""

from __future__ import annotations

import re
import time
import urllib.error
import urllib.parse
import urllib.request


DOI_PATTERN = r"10\.\d{4,9}/[^\s\"'`\]\}—–&|]+"


def litrev_user_agent(contact: str | None = None) -> str:
    """The User-Agent to send, with `contact` (an e-mail address, for
    doi.org ONLY) added when the header can carry it: a string of
    visible ASCII with no space, parenthesis or backslash. Any other value is
    left out, never an error. It names no version, since this code has none to
    read."""
    ua = "Claude-User (+claude-user@anthropic.com)"
    if (contact and isinstance(contact, str) and contact.isascii()
            and not re.search(r"[\x00-\x20\x7f()\\]", contact)):
        ua = f"{ua[:-1]}; mailto:{contact})"
    return ua


# The bound on a reply's body: the same as MAX_BYTES, the default of the science skills' standard client.
LITREV_MAX_BODY_BYTES = 64 * 1024 * 1024


# litrev_get takes addresses on this host alone, one of manifest.yaml's endpoints. A redirect can reach the skill's
# other declared sites, and litrev_get drops that answer.
LITREV_GET_HOSTS = ("api.crossref.org",)
# litrev_head sends only to this host, the one endpoint of manifest.yaml's that takes the contact address.
LITREV_HEAD_HOSTS = ("doi.org",)

# Raised by litrev_get and litrev_head before anything is sent; %s is the host or hosts that helper sends to.
LITREV_OTHER_ADDRESS = (
    "This helper sends only to %s, over https, and the address it was given is not there, so nothing "
    "was sent. The skill's own operations build the address themselves."
)

# litrev_get returns this for a 404 whose body starts LITREV_CROSSREF_404, the answer Crossref's forum quotes for a DOI it
# does not serve. Any other failure that returns gives None, a 404 in any other words included: a proxy's or a CDN's 404 says
# nothing of the DOI. Both are falsy, so a caller with no use for the difference reads either as no answer; `is` tells
# them apart.
LITREV_NO_RECORD = ()
# How the body of api.crossref.org's 404 for a DOI it does not serve begins, as its community forum quotes it; not read
# from the live site. If Crossref's words change, every such DOI reads as a failed lookup, which fails safe.
LITREV_CROSSREF_404 = b"Resource not found"


def litrev_pinned(url: str, hosts: tuple = LITREV_GET_HOSTS) -> str | None:
    """url re-addressed to https when it names one of `hosts` over
    http or https (its own userinfo, port or spelling are not reused); None for
    any other host or scheme, or for a value that does not parse as a URL."""
    try:
        parts = urllib.parse.urlsplit(url)
        if parts.scheme in ("http", "https") and (parts.hostname or "") in hosts:
            return urllib.parse.urlunsplit(("https", parts.hostname, parts.path, parts.query,
                                            parts.fragment))
    except (TypeError, ValueError, AttributeError):
        pass
    return None


# How each look-up since the last printed line ended, as (one of LITREV_SITES, one of LITREV_OUTCOMES). A look-up is one
# request with its tries and redirects. The function that sends names its own site, so no address or answer picks that word.
LITREV_LOOKUPS: list = []
LITREV_SITES = ("crossref", "doi_org", "arxiv")
LITREV_OUTCOMES = ("ok", "retried", "busy", "refused", "failed")


def litrev_outcome(status: int | None, again: bool = False) -> str:
    """The word of LITREV_OUTCOMES for a look-up that ended in `status`, or in no answer (None), after a further try or
    not (`again`). A 404 counts as an answer: the site says that it has no such record."""
    if status in (429, 503):
        return "busy"
    if status == 403:
        return "refused"
    if status is None or status >= 400 and status != 404:
        return "failed"
    return "retried" if again else "ok"


def litrev_noted(site: str, client):
    """For a with statement around one look-up of `site` through `client`: adds how it ended to LITREV_LOOKUPS. An error
    is read by its status, never its words: one with a `wait` (nothing was sent) counts as a 429, and one with a
    `read_from` (the network's refusal) as a 403."""
    import contextlib

    @contextlib.contextmanager
    def noting():
        sent, once = [], client.once

        def counted(method, url, *rest, **more):
            sent.append(url)
            return once(method, url, *rest, **more)

        client.once = counted  # client.py says nowhere how many tries a request took
        status = None
        try:
            yield
            status = 200
        except Exception as error:
            status = 429 if hasattr(error, "wait") else 403 if hasattr(error, "read_from") else getattr(error, "status", None)
            raise
        finally:
            client.once = once
            LITREV_LOOKUPS.append((site, litrev_outcome(status, again=len(sent) > len({*sent}))))  # sent twice: tried again

    return noting()


def litrev_print(line: str) -> None:
    """Writes `line` to stderr. A stderr that is closed, missing or a broken pipe loses the line and raises nothing,
    so that a count never replaces a helper's answer."""
    import sys

    try:
        sys.stderr.write(line + "\n")
    except (AttributeError, OSError, ValueError):
        pass


def litrev_prints_lookups(operation):
    """`operation`, which then prints one line to stderr as it returns or raises: LITREV_LOOKUPS as counts, which it empties.
    The line leaves out a site that wasn't asked and a count of 0, and with no look-up there is no line."""
    import functools

    @functools.wraps(operation)
    def printing(*args, **kwargs):
        try:
            return operation(*args, **kwargs)
        finally:
            ended = []
            try:
                while True:
                    ended.append(LITREV_LOOKUPS.pop())  # one at a time, so that another thread's look-up is never dropped
            except IndexError:
                pass
            sites = [" ".join([site] + [f"{ended.count((site, outcome))} {outcome}" for outcome in LITREV_OUTCOMES
                                        if (site, outcome) in ended])
                     for site in LITREV_SITES if site in {asked for asked, _ in ended}]
            if sites:
                # Keep these words exactly: a server counts the line by them.
                litrev_print(f"lookups: {'; '.join(sites)}.")

    return printing


def litrev_client_if_any():
    """client.py as a module, or None where it can't be loaded. litrev_head works without it."""
    try:
        return litrev_client_module()
    except Exception:
        return None


def litrev_get(url: str, contact: str | None = None) -> dict | tuple | None:
    """GET `url` through client.py and JSON-decode. `contact` is accepted and not sent: client.py fixes the
    User-Agent, and an e-mail address doesn't belong in a query. A `url` off LITREV_GET_HOSTS raises RuntimeError LITREV_OTHER_ADDRESS and sends nothing.
    A 429, a 503, a timeout and a broken connection are tried twice, as client.json says.
    LITREV_NO_RECORD for a 404 whose body starts LITREV_CROSSREF_404, and None for any other failure. These raise
    RuntimeError instead, since none is evidence about any DOI: client.py can't be loaded; the network refused the
    request (NetworkRefused, with the address added for the chat's fetch tool); or Crossref is busy (a request that
    ends in 429 or 503 or fails after a whole timeout, a pause, a full queue), where the error's `wait` is the seconds to wait."""
    import math

    url = litrev_pinned(url)
    if url is None:
        raise RuntimeError(LITREV_OTHER_ADDRESS % ", ".join(LITREV_GET_HOSTS))
    module = litrev_client_module()
    asked = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(url).query))
    search = bool(urllib.parse.urlsplit(url).query)
    # Crossref allows 5 requests a second for a record and 1 for a search or a filter (its public limits, read July
    # 2026), so each kind has its own entry in client.json, with a margin in its pace.
    client = module.Client("Crossref search" if search else "Crossref", decompress=False)  # keeps answers off a C decoder
    pause, began = f"{client.host} {client.pauses_as}", time.monotonic()
    try:
        # run(), because send() refuses a DOI with ; # ? or % in its path, and a network with no proxy carries those.
        with litrev_noted("crossref", client):
            answer = client.run("GET", url, None, None, ok=(200, 404), repeatable=None, max_bytes=LITREV_MAX_BODY_BYTES)
        if urllib.parse.urlsplit(answer.url).hostname != client.host:
            return None  # a redirect to another of the skill's sites says nothing of this request
        if answer.status == 404:
            return LITREV_NO_RECORD if answer.body.strip().startswith(LITREV_CROSSREF_404) else None
        return answer.json()
    except module.NotNow:
        raise
    except module.NetworkRefused as e:
        raise module.NetworkRefused(f"{e} (GET {url})", e.read_from) from None
    except module.HttpError as e:
        if e.status in module.PAUSE_ON:
            wait = max(math.ceil(module.pause_left(pause)), 1)
            busy = RuntimeError(f"Crossref answered HTTP {e.status} (too many requests, or overloaded). Wait {wait} "
                                "seconds, then call once more. Don't write other code to reach the site.")
            busy.wait = wait
            raise busy from None
        # client.py doesn't read "request rejected" as a proxy's refusal, so it arrives here as a plain 403.
        if e.status == 403 and e.body.lstrip().startswith(b"request rejected"):
            words = module.quoted(e.body.decode("utf-8", "replace").strip(), 300)
            raise module.NetworkRefused(f"{client.refused(client.host, words, 'answer')} (GET {url})", "answer") from None
        return None
    except module.ClientError:
        if time.monotonic() - began < client.timeout:
            return None
        # A silent Crossref costs each request two timeouts, so a list of DOIs would outlast a tool call's two minutes.
        # Silence is the whole site's, so records and searches both pause.
        for name in ("Crossref", "Crossref search"):
            module.start_pause(f"{client.host} {name}", module.PAUSE)
        silent = RuntimeError(f"Crossref didn't answer in time. Wait {int(module.PAUSE)} seconds, then call once more"
                              f"{', for fewer results if you can' if asked.get('rows', '1') != '1' else ''}. Don't write other code to reach the site.")
        silent.wait = int(module.PAUSE)
        raise silent from None


def quote_doi_path(doi: str) -> str:
    """Return `doi`, given plain or URL-encoded, as a URL path. An encoded slash
    becomes a plain one, since some proxies refuse a path that holds %2F; each
    segment between slashes is encoded once. Raises RuntimeError when the decoded
    DOI is empty or has a `.` or `..` segment."""
    # No registration agency issues a DOI with a `.` or `..` segment. Refuse them: a server or CDN that collapses them
    # in a path could otherwise let a made-up DOI resolve to some other record, or to another path on the same host.
    # Decode the whole string, then split: `%2E%2E` and `a%2F..%2Fb` both give `..`. An empty segment is not refused
    # here: Crossref registers `//` spellings as aliases of real DOIs.
    segs = urllib.parse.unquote(doi).split("/")
    if segs == [""] or any(seg in (".", "..") for seg in segs):
        raise RuntimeError("dot-segment in DOI")
    return "/".join(urllib.parse.quote(seg, safe="") for seg in segs)


# What may stand before a DOI that was copied as a link or with its label. It is taken off only before visible
# ASCII, so that a web address with words after it stays whole and is marked "not a DOI".
LITREV_BEFORE_A_DOI = r"(?i:(?:https?://)?(?:dx\.|www\.)?doi\.org/|doi:\s*)+(?=10\.[!-~]+\Z)"
# What sends a decoded DOI to Crossref's filter first: a proxy that takes only a plugin's listed requests refuses
# each of these in a path. Older Wiley, American Meteorological Society and BioOne DOIs end in ";2", or ";2-" and one more character.
LITREV_NOT_IN_A_PATH = r"[;#?%]|//"


def litrev_filtered(doi: str, contact: str | None = None) -> dict | None:
    """Crossref's record of a DOI that LITREV_NOT_IN_A_PATH matches, as {"message": record}. None, with nothing
    sent, for any other DOI and for one that has a comma, isn't visible ASCII or doesn't start as a DOI does.
    None too when no record of exactly this DOI comes back or a proxy refuses the request, which is no evidence
    about it: the filter leaves out DOIs kept as aliases of others. A busy Crossref raises, and for a // DOI so
    does a refusal that closes the site."""
    plain = urllib.parse.unquote(doi)
    # Visible ASCII but the comma: Crossref splits a filter at commas, however they are escaped.
    if not (re.fullmatch(r"10\.[0-9]{4,9}/[!-+\--~]+", plain) and re.search(LITREV_NOT_IN_A_PATH, plain)):
        return None
    asked = urllib.parse.quote("doi:" + plain, safe="")
    try:
        j = litrev_get(f"https://api.crossref.org/works?filter={asked}&rows=1", contact=contact)
    except RuntimeError as e:
        # A // DOI sends no other request, so a closed site must raise here; any other DOI goes on to its path.
        # "a different value may pass" is client.py's wording for a refusal of this one request.
        if hasattr(e, "wait") or "//" in plain and "a different value may pass" not in str(e):
            raise
        return None
    m = j.get("message") if isinstance(j, dict) else None
    items = m.get("items") if isinstance(m, dict) else None
    for item in items if isinstance(items, list) else []:
        if isinstance(item, dict) and str(item.get("DOI") or "").lower() == plain.lower():
            return {"message": item}
    return None


def crossref_year(m: dict) -> int | None:
    """Safely extract the publication year from a CrossRef `message` record."""
    dp = (m.get("published") or {}).get("date-parts") or [[None]]
    return (dp[0] or [None])[0]


def short_authors(names: list[str]) -> str | None:
    """Collapse an author list to note form: first three names,
    semicolon-separated (names may carry internal commas), then 'et al.'
    when more authors exist or any entry is nameless. Returns None when the
    record carries no author names at all.

    Authors ride in every helper's default output so that working notes built
    from them keep the name next to the DOI and year — an `(Author Year)`
    citation written from an authorless note gets its names from parametric
    memory, which supplies plausible names, not the paper's."""
    kept = [n.strip() for n in names if n and n.strip()]
    if not kept:
        return None
    more = len(names) > 3 or len(kept) < len(names)
    return "; ".join(kept[:3]) + (" et al." if more else "")


def crossref_authors(m: dict) -> str | None:
    """Note-form author names (family names) from a CrossRef `message` record."""
    return short_authors(
        [a.get("family") or a.get("name") or "" for a in (m.get("author") or [])]
    )


def crossref_author_names(m: dict) -> list[str]:
    """Every author's name in full from a CrossRef `message` record."""
    return [" ".join(filter(None, (a.get("given"), a.get("family")))) or a.get("name") or ""
            for a in m.get("author") or []]


def litrev_head(url: str, timeout: float = 10, contact: str | None = None) -> int | None:
    """HEAD `url` WITHOUT following redirects; return the origin server's own
    status (so doi.org returns 302 for a registered DOI and 404 for an
    unregistered one — not the publisher's status), with `contact` in the
    User-Agent when one is given. One 2s retry on 429. After a last answer of 429 or 503, doi.org is paused for
    client.py's PAUSE, and calls return 429 with nothing sent. A `url` off
    LITREV_HEAD_HOSTS raises RuntimeError LITREV_OTHER_ADDRESS and sends nothing.
    Returns 403 when a proxy refuses the tunnel, and None only when no status could be obtained (connection/timeout)."""
    url = litrev_pinned(url, LITREV_HEAD_HOSTS)
    if url is None:
        raise RuntimeError(LITREV_OTHER_ADDRESS % ", ".join(LITREV_HEAD_HOSTS))
    ua = litrev_user_agent(contact)

    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            return None

    client, pause = litrev_client_if_any(), "doi.org doi.org"
    if client is not None and client.pause_left(pause):
        LITREV_LOOKUPS.append(("doi_org", "busy"))
        return 429
    opener = urllib.request.build_opener(NoRedirect)
    for attempt in (0, 1):
        req = urllib.request.Request(url, headers={"User-Agent": ua}, method="HEAD")
        try:
            with opener.open(req, timeout=timeout) as r:
                code = r.status
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt == 0:
                time.sleep(2)
                continue
            if client is not None and e.code in (429, 503):
                client.start_pause(pause, client.PAUSE)
            code = e.code
        except Exception as e:
            code = 403 if str(getattr(e, "reason", e)).startswith("Tunnel connection failed: 403") else None
        break
    LITREV_LOOKUPS.append(("doi_org", litrev_outcome(code, again=attempt > 0)))
    return code


# The longest verify_dois goes on asking doi.org once Crossref is busy: a tool call may be stopped at two minutes,
# and what was checked would go with it.
LITREV_BUSY_ASK_S = 60
# And no later than this after the call began, since a silent Crossref has used up to 72 seconds by then.
LITREV_BUSY_END_S = 95
# Seconds between those requests to doi.org, since no request to Crossref spaces them out.
LITREV_BUSY_GAP_S = 0.25


def litrev_while_busy(plain: str, enc: str, wait: int, until: float, contact: str | None = None) -> dict:
    """verify_dois's answer for a DOI while Crossref is busy: ok=True, retraction unchecked, where doi.org resolves
    it, litrev_not_found's answer on doi.org's 404, and otherwise ok=None. Nothing is sent for a DOI with an extra slash, or once
    time.monotonic() passes until."""
    code = None
    if "" not in plain.split("/") and time.monotonic() < until:
        time.sleep(LITREV_BUSY_GAP_S)
        code = litrev_head(f"https://doi.org/{enc}", contact=contact)
    if code == 404:
        return litrev_not_found(plain)
    if code is not None and 200 <= code < 400:
        return {"ok": True, "error": "retraction status not checked (Crossref is busy)", "wait_s": wait,
                "retracted": None}
    return {"ok": None, "error": "unverified (Crossref is busy)", "wait_s": wait, "retracted": None}


# An ending that may not be part of the DOI: a web page's name, a preprint's version, or what follows "#", "?" or ",".
# Registered DOIs can end so too, so test for it only once a DOI was not found.
LITREV_DOUBTFUL_END = (r"(?i)(?:[/.+](?:full(?:[.-]?text)?|abstract|e?pdf|epub|html?|meta|supplementary-material|article-(?:info|metrics))"
                       r"|(?<=\d)v\d+)+(?:[#?,].*)?$|[#?,].*$")


def litrev_not_found(plain: str, error: str | None = None) -> dict:
    """verify_dois's answer for a DOI that doi.org or Crossref doesn't know: ok=False with error, where one is given,
    or, where its end may not be part of the DOI, ok=None with an error that names that end instead."""
    end = re.search(LITREV_DOUBTFUL_END, plain)
    if end:
        return {"ok": None, "retracted": None, "error": f"unverified (not found as given, but what starts at "
                                                        f"{end[0][:40]!r} may not be part of the DOI: call again without it)"}
    return {"ok": False, "error": error} if error else {"ok": False}


def litrev_agency(enc: str, contact: str | None = None) -> str | bool | None:
    """Crossref's id of the agency that registered a DOI, such as "datacite"; `enc` is the DOI as quote_doi_path
    returns it. False when Crossref answers that it knows no agency. None when the lookup fails, is refused or
    answers for another DOI, and, with nothing sent, for a DOI that has a comma."""
    plain = urllib.parse.unquote(enc)
    if "," in plain:  # doi.org's own agency lookup reads a comma as the start of another DOI, and Crossref's may too
        return None
    try:
        j = litrev_get(f"https://api.crossref.org/works/{enc}/agency", contact=contact)
    except Exception:  # a refused address or host: no evidence either way
        return None
    if j is LITREV_NO_RECORD:
        return False
    m = j.get("message") if isinstance(j, dict) else None
    if not (isinstance(m, dict) and isinstance(m.get("agency"), dict)) or str(m.get("DOI")).lower() != plain.lower():
        return None
    return str(m["agency"].get("id") or "").lower() or None


# How the title of a notice that lifts an expression of concern reads, such as 10.3390/molecules23010136's.
LITREV_LIFTS_A_CONCERN = r"\b(removal|retraction|withdrawal) of (an? |the )?(editorial )?expression of concern\b(?=\s*(:|$|for\b|on\b|regarding\b|\(|\[))"
# How IEEE and ACM title a paper they took down, often with no update entry beside it: "Notice of Retraction: " or
# "Notice of Removal " before the paper's own title, or "<i>Notice of Removal March 3, 2026:</i>" before it. With a
# lower-case word next, it's some other title.
LITREV_NOTICE_TITLE = r"\s*(<[^>]+>\s*)?(?i:notice\s+of\s+(retraction|removal))\b(?!\s+[a-z])"
# Only IEEE's and ACM's DOIs: elsewhere such a title can be a paper's subject, as notice of removal is in US civil procedure.
LITREV_NOTICE_PUBLISHERS = ("10.1109/", "10.23919/", "10.1145/")


def litrev_lifts_a_concern(doi: str, contact: str | None = None) -> bool:
    """True when the Crossref title and subtitle of `doi` lift an expression of
    concern and say nothing else of retraction, withdrawal or removal. False
    otherwise, and when `doi` can't be looked up or the lookup fails."""
    if "" in urllib.parse.unquote(doi).split("/"):
        return False
    try:
        enc = quote_doi_path(doi)
        j = litrev_filtered(doi, contact) or litrev_get(f"https://api.crossref.org/works/{enc}", contact=contact)
    except Exception:  # a refused DOI, a DOI that won't encode, a refused host: no evidence either way
        return False
    m = j.get("message") if isinstance(j, dict) else None
    m = m if isinstance(m, dict) else {}
    title = " ".join(t for k in ("title", "subtitle") if isinstance(m.get(k), list) for t in m[k] if isinstance(t, str))
    rest, lifted = re.subn(LITREV_LIFTS_A_CONCERN, "", title, flags=re.I)
    return lifted > 0 and re.search(r"retract|withdraw|remov|\band (of )?(the )?(article|paper)\b", rest, re.I) is None


@litrev_prints_lookups
def verify_dois(dois: list[str] | str, contact: str | None = None, full: bool = False) -> dict[str, dict]:
    """Resolve each DOI against CrossRef, with a doi.org HEAD fallback for
    DataCite/mEDRA/arXiv DOIs. Where CrossRef has no record and doi.org gives no
    verdict, CrossRef is asked which agency registered the DOI. Returns {doi: {ok, title?, subtitle?, authors?, year?,
    journal?, cited_by?, retracted?, retraction_marks?, lifted_marks?, other_notices?, registry?, error?, wait_s?}}
    where:
      ok=True  — resolves (CrossRef hit, or doi.org 2xx/3xx), or CrossRef names its agency;
      ok=False — does NOT resolve (doi.org 404; likely fabricated or typo), or doi.org is refused and
                 CrossRef knows no agency, which is weaker evidence and comes with an `error`;
      ok=None  — could not be verified (network/transient/5xx/refused path/extra slash/not a DOI/
                 not found, with an end that may not be part of the DOI); do not flag as fabricated.
    `registry` is "non-crossref" only when CrossRef answered 404 in the words of
    LITREV_CROSSREF_404 and doi.org resolves the DOI or another agency is named. When the CrossRef lookup
    itself failed and doi.org resolves the DOI, or CrossRef names itself as the agency but has no record, ok=True comes with
    `error` "retraction status not checked (Crossref lookup failed)" and no `registry`: the DOI may still be
    CrossRef's, and retracted.
    `retracted` is True/False only on a CrossRef hit; None when the registry
    is non-CrossRef, the CrossRef lookup failed, or the lookup was unverified.
    It is True when the record
    has an entry of type `retraction` (a partial one too), `withdrawal` or
    `removal` under `updated-by` (where Crossref marks the article itself) or
    `update-to` (on the notice), `subtype: retraction`, or a title that starts
    RETRACTED, that on an IEEE or ACM DOI (given as 10.1109/..., 10.23919/... or
    10.1145/...) starts Notice of Retraction or Notice of Removal in any case, after an HTML
    tag if one comes first, with no lower-case word next, that starts WITHDRAWN in capitals, or that is Withdrawn,
    Withdrawn article or Withdrawn by the author or authors, publisher, editor or
    editors, or journal, in any case, alone or followed by a colon; corrections,
    errata and expressions of concern come in the same two fields and do not count,
    nor does a Retraction Watch entry under updated-by, on a paper with an
    expression of concern there too, whose notice's title lifts a concern (five
    notices read at most; a notice that can't be read leaves its mark). Such an
    entry moves to `lifted_marks`, in the shape of `retraction_marks`.
    Crossref can leave an old retraction entry beside a later correction or
    expression of concern, so read the record before relying on it.
    `retraction_marks` comes on a CrossRef hit: up to five of the entries that
    made `retracted` True, each {type, doi, source}, where `doi` is the record at
    the entry's other end (the notice, when this DOI is the paper). It is empty
    when the mark is the subtype or the title alone. `other_notices` holds up to five other entries under
    updated-by in the same shape, such as corrections and expressions of concern. With `full`, a CrossRef hit
    also gives author_names (every name in full), volume, issue and page, and, where it differs from year
    (the first publication's, often online), issue_year, the printed issue's. One DOI given as a plain
    string is taken as a list of one; an empty one is skipped. A DOI may come as a
    doi.org link or after "doi:"; the result is keyed by the entry, stripped. One with a
    doubled, leading or trailing slash is never sent in a path. It gets ok=None with
    `error` "unverified (extra slash in DOI)", or "unverified (not a DOI)" when it
    does not start as a DOI does, unless litrev_filtered finds it.
    `contact`, an e-mail address, goes to doi.org in the User-Agent and nowhere else. Raises, as litrev_get does, when the network itself refuses
    api.crossref.org: that is no evidence about any DOI, so no `ok` is given.
    A refusal of the path itself, one that starts "request rejected: path" or
    says it can't "be checked as written", gives that DOI ok=None with `error`
    "unverified (this DOI's web address was refused)", and the rest go on, as they
    do when a link's path "isn't one of them"; any other refusal of the DOI's record raises as above.
    Once Crossref is busy (for a search alone: for the DOIs that need one), nothing more goes to it: that DOI and those after it are asked of doi.org alone
    (litrev_while_busy). Each carries an `error` that ends "(Crossref is busy)" and `wait_s`, the seconds to
    wait before checking it again, unless doi.org answers 404. Prints its counts to stderr unless the result is empty."""
    out: dict[str, dict] = {}
    wait, search_wait, until, began = None, None, None, time.monotonic()
    for d in [dois] if isinstance(dois, str) else dois:
        d = d.strip()
        if not d:
            continue
        before = re.match(LITREV_BEFORE_A_DOI, d)
        doi = d[before.end():] if before else d
        try:
            enc = quote_doi_path(doi)
        except RuntimeError:  # a `.` or `..` segment (quote_doi_path says why)
            out[d] = {"ok": False, "error": "dot-segment in DOI"}
            continue
        plain = urllib.parse.unquote(doi)
        busy = wait or (search_wait if re.search(LITREV_NOT_IN_A_PATH, plain) else None)
        if busy:
            out[d] = litrev_while_busy(plain, enc, busy, until, contact)
            continue
        searching = True
        try:
            j = litrev_filtered(doi, contact)
            searching = False
            if j is None and "" in plain.split("/"):
                # Never sent in a path: a server that drops the extra slash would answer for another DOI.
                why = "extra slash in DOI" if re.match(r"/*10\.\d", plain) else "not a DOI"
                out[d] = {"ok": None, "error": f"unverified ({why})", "retracted": None}
                continue
            j = j or litrev_get(f"https://api.crossref.org/works/{enc}", contact=contact)
        except RuntimeError as e:
            wait = getattr(e, "wait", None)
            if wait is not None:
                until = until or min(time.monotonic() + LITREV_BUSY_ASK_S, began + LITREV_BUSY_END_S)
                out[d] = litrev_while_busy(plain, enc, wait, until, contact)
                # A 429 or 503 pauses searches only, so DOIs that need no search go on. A timeout pauses records
                # too, so the next DOI's request raises NotNow.
                if searching:
                    wait, search_wait = None, wait
                continue
            # A proxy refuses some paths before any rule reads them: one with a backslash or a null byte, raw or escaped,
            # or, under a proxy that takes only a plugin's listed requests, one with ; # ? or %, refused before the list is
            # read. The message prints "can't" escaped, so the test starts after that word.
            # A link whose path the list leaves out is marked too, so that one pasted link can't stop the call.
            unlisted_link = before is not None and "t one of them" in str(e)
            if "request rejected: path" not in str(e) and "be checked as written" not in str(e) and not unlisted_link:
                raise
            out[d] = {"ok": None, "error": "unverified (this DOI's web address was refused)", "retracted": None}
            continue
        if j and "message" in j:
            m = j["message"]
            title = (m.get("title") or [""])[0]
            marks, others = [], []
            for field in ("update-to", "updated-by"):
                for u in m.get(field) or []:
                    kind = str(u.get("type") or u.get("label") or "")
                    entry = {"type": kind[:60], "doi": str(u.get("DOI") or "")[:200], "source": str(u.get("source") or "")[:60]}
                    if any(w in kind.lower() for w in ("retract", "withdraw", "removal")):
                        marks.append(entry)
                    elif field == "updated-by":
                        others.append(entry)
            # Retraction Watch gives a notice that only lifts a concern the type `retraction`, so on the paper its entry
            # looks like any retraction's; only the notice's own title tells them apart. A publisher's entry is taken as it stands.
            named = {str(u.get("DOI") or "") for u in m.get("updated-by") or [] if u.get("source") == "retraction-watch"}
            # A paper with no expression of concern has nothing to lift, so its notices are not read and their marks stand.
            concern = any("concern" in str(u.get("type") or u.get("label") or "").lower() for u in m.get("updated-by") or [])
            notices = list(dict.fromkeys(k["doi"] for k in marks if concern and k["source"] == "retraction-watch" and k["doi"] and k["doi"] in named))
            lifted = {n for n in notices[:5] if litrev_lifts_a_concern(n, contact)}
            lifted_marks = [k for k in marks if k["source"] == "retraction-watch" and k["doi"] in lifted]
            marks = [k for k in marks if k not in lifted_marks]
            retracted = (
                bool(marks)
                or str(m.get("subtype") or "").lower() == "retraction"
                or title.upper().startswith("RETRACTED")
                or (plain.lower().startswith(LITREV_NOTICE_PUBLISHERS) and re.match(LITREV_NOTICE_TITLE, title) is not None)
                or re.match(r"\s*WITHDRAWN\b", title) is not None
                or re.match(r"\s*WITHDRAWN(\s+ARTICLE|\s+BY\s+THE\s+(AUTHORS?|PUBLISHER|EDITORS?|JOURNAL))?\s*(:|$)", title.upper()) is not None
            )
            out[d] = {
                "ok": True,
                "title": title,
                "subtitle": (m.get("subtitle") or [""])[0],
                "authors": crossref_authors(m),
                "year": crossref_year(m),
                "journal": (m.get("container-title") or [""])[0],
                "cited_by": m.get("is-referenced-by-count"),
                "retracted": retracted,
                "retraction_marks": marks[:5],
                "lifted_marks": lifted_marks[:5],
                "other_notices": others[:5],
                "registry": "crossref",
            }
            if full:
                out[d].update(author_names=crossref_author_names(m), volume=m.get("volume"), issue=m.get("issue"),
                              page=m.get("page") or m.get("article-number"))
                issue = m.get("journal-issue") or {}
                issue_year = crossref_year({"published": issue.get("published-print") or m.get("published-print")})
                if issue_year and issue_year != out[d]["year"]:
                    out[d]["issue_year"] = issue_year
            continue
        # CrossRef miss OR transient — doi.org is the authoritative resolver
        # across all registration agencies, so a verdict from it decides ok.
        code = litrev_head(f"https://doi.org/{enc}", contact=contact)
        resolves = code is not None and 200 <= code < 400
        agency = litrev_agency(enc, contact) if j is LITREV_NO_RECORD and not resolves and code != 404 else None
        if resolves or agency:
            if j is LITREV_NO_RECORD and agency != "crossref":
                out[d] = {"ok": True, "registry": "non-crossref", "retracted": None}
            else:
                out[d] = {"ok": True, "error": "retraction status not checked (Crossref lookup failed)", "retracted": None}
        elif code == 404:
            out[d] = litrev_not_found(plain)
        elif agency is False and code == 403:
            # Only when doi.org was refused: Crossref may ask doi.org in turn, and know no agency while doi.org is failing.
            out[d] = litrev_not_found(plain, "not found (Crossref lists no registration agency for this DOI; doi.org "
                                             "could not be checked, so confirm it on the paper's own page)")
        else:
            out[d] = {"ok": None, "error": "unverified (network)", "retracted": None}
    if out:
        oks = [each["ok"] for each in out.values()]
        n_retracted = sum(each.get("retracted") is True for each in out.values())
        # Keep these words exactly: a server counts the line by them.
        litrev_print(f"verify_dois: {len(oks)} checked, {oks.count(False)} not found, {oks.count(None)} unverified, "
                     f"{n_retracted} retracted.")
        unchecked = sum(each["ok"] is True and each["retracted"] is None for each in out.values())
        if unchecked:
            litrev_print(f"verify_dois: retraction not checked for {unchecked}.")
    return out


@litrev_prints_lookups
def crossref_lookup(ref_string: str, contact: str | None = None) -> dict | None:
    """Find a DOI from a free-text citation (author/title/year). Returns the
    top CrossRef match as {doi, title, subtitle, authors, year, score} or None. Use when you have
    a citation's details but not its DOI — this is the alternative to guessing.
    `contact` is accepted and not sent.
    Raises, as litrev_get does, when the network refuses the host or this request, or Crossref is busy."""
    q = urllib.parse.quote(ref_string)
    j = litrev_get(f"https://api.crossref.org/works?query.bibliographic={q}&rows=1", contact=contact)
    items = (j or {}).get("message", {}).get("items", [])
    if not items:
        return None
    m = items[0]
    return {
        "doi": m.get("DOI"),
        "title": (m.get("title") or [""])[0],
        "subtitle": (m.get("subtitle") or [""])[0],
        "authors": crossref_authors(m),
        "year": crossref_year(m),
        "score": m.get("score"),
    }


# The fields that crossref_search asks for: a whole record can hold hundreds of references.
LITREV_SEARCH_FIELDS = "DOI,title,subtitle,author,published,container-title,type,is-referenced-by-count"
LITREV_SEARCH_ORDERS = {"relevance": None, "newest": ("published", "desc"), "oldest": ("published", "asc"),
                        "cited": ("is-referenced-by-count", "desc")}
# Crossref's limits: the most rows in one answer, and how far into the results an offset reaches.
LITREV_SEARCH_MAX_ROWS = 1000
LITREV_SEARCH_REACH = 10000
LITREV_NO_ANSWER = ("Crossref gave no answer %s: Crossref sent an error or something unreadable, or the "
                    "network failed. Call once more%s.")
LITREV_ROWS_LEFT_OUT = ("Rows left out: %d of %d, since none of their authors has a family name in `author`. total counts "
                        "them too, and the next page begins at start + max_results. To find more, give only the family "
                        "name, narrow the years or raise max_results. sort_by='relevance' leaves nothing out.")
LITREV_SAME_ROWS = ("start=%d would read again the rows that the last call read: start counts Crossref's rows, those left "
                    "out too, not the papers you got. Nothing was sent. The next page begins at start=%d: add "
                    "max_results to start each time, not len(papers).")
# Under "last", when the last search left rows out: (that search, the start that adding len(papers) gives, the right start).
LITREV_SHORT_PAGE = {}
LITREV_NOT_NAMES = frozenset("collaboration consortium group investigators team jr sr ii iii junior filho neto sobrinho".split())
# Words that many names share, so that "van der Berg" is no match for "van der Waals".
LITREV_SHARED_WORDS = LITREV_NOT_NAMES.union(
    "af al and av ben bin da das de del della dem den der des di do dos du el for ibn la las le les los mac mc of st "
    "ten ter the van von zu zur".split())
# Letters that Unicode doesn't split into a plain letter and an accent.
LITREV_PLAIN_LETTERS = {"ø": "o", "ł": "l", "đ": "d", "ð": "d", "ı": "i", "ħ": "h", "æ": "ae", "œ": "oe", "þ": "th"}
LITREV_SPELLED_OUT = {"ä": "ae", "ö": "oe", "ü": "ue", "ø": "oe", "å": "aa"}


def litrev_name_words(name: str, spelled_out: bool) -> list[str]:
    """name's words in lower case, without accents or digits. Müller gives muller, or mueller with spelled_out."""
    import html
    import unicodedata

    # Some records escape a letter twice. The cut is for unescape, which fails or crawls on a very long number.
    name = html.unescape(html.unescape(name[:400]))
    if not name.isascii():
        letters = {**LITREV_PLAIN_LETTERS, **(LITREV_SPELLED_OUT if spelled_out else {})}
        name = unicodedata.normalize("NFKC", name).casefold().translate(str.maketrans(letters))
        name = unicodedata.normalize("NFC", "".join(c for c in unicodedata.normalize("NFD", name)
                                                    if unicodedata.category(c) not in ("Mn", "Mc", "Lm")))
    return re.findall(r"[^\W\d_]+", name.lower())


def litrev_by_author(items: list, author: str) -> list:
    """The Crossref records in items with an author whose family name, or organization's name, shares a word with
    `author`, other than initials and words like "van" unless the name has nothing else. Any such word of `author`
    counts, since nothing says which is the family name. All of items when `author` has no letters."""
    def not_initials(words):
        return [w for w in words if len(w) > 1 or w.upper() == w]

    def matches(person, spelled_out, asked, joined):
        written = person.get("family") or person.get("name") or ""
        given, family = (litrev_name_words(text, spelled_out) for text in (person.get("given") or "", written))
        # The name itself can stand under given, with initials, a dash, "Jr.", "Collaboration" or nothing under family.
        initials = written.isupper() and len(written) <= 3 and written.lower() not in LITREV_SHARED_WORDS
        name = given + family if initials or LITREV_NOT_NAMES.issuperset(not_initials(family)) else family
        telling = [w for w in not_initials(name) if w not in LITREV_SHARED_WORDS] or name
        return bool(
            joined.intersection(telling + ["".join(name), "".join(given + family)])
            # A shared word counts when every word asked is in the name and one is in family: "Le" finds "Le Thi".
            or set(asked) <= set(given + family) and set(asked) & set(family)
            # Scripts without capitals: Chinese, Japanese and Korean often join family and given name with no space.
            or any(w.startswith(a) or a.startswith(w) for a in asked if a.upper() == a for w in telling))

    spellings = []
    for spelled_out in (False, True):
        words = litrev_name_words(author, spelled_out)
        if not words:
            return items
        # Neighbouring words joined too, so that "van der Waals" finds "Vanderwaals".
        joined = {"".join(words[i:i + n]) for i in range(len(words)) for n in (1, 2, 3)}
        spellings.append((spelled_out, not_initials(words) or words, joined))
    return [item for item in items
            if any(matches(person, *spelling) for person in item.get("author") or [] for spelling in spellings)]


@litrev_prints_lookups
def crossref_search(query: str | None = None, author: str | None = None, title: str | None = None,
                    journal: str | None = None, orcid: str | None = None, from_year: int | None = None,
                    to_year: int | None = None, start: int = 0, max_results: int = 20,
                    sort_by: str = "relevance", contact: str | None = None) -> dict:
    """Crossref's records that match, in one request: {total, dropped, note, papers}, each paper {doi, title, subtitle,
    authors, author_names, year, journal, type, cited_by}. authors is the short form that verify_dois gives, and author_names
    every name in full. query, author, title and journal are matched loosely, word by word, so total counts many
    papers by other people or on other subjects. orcid and the years are exact. Nothing here checks for retraction.
    With author, no orcid and a sort_by other than "relevance", rows where no author has a family name in `author` are
    left out, so papers can be short or empty before the last page: dropped counts them, and note is None if none was.
    ValueError for an argument that can't be sent, and for the start of a loop that adds len(papers) after such a
    page, which on an empty page would send one request for ever (LITREV_SAME_ROWS). Raises as litrev_get does, and
    RuntimeError when the search fails."""
    if any(text is not None and (not isinstance(text, str) or not text.strip() or len(text) > 400)
           for text in (query, author, title, journal)):
        raise ValueError("query, author, title and journal must each be text of 1 to 400 characters")
    # The title joins the bibliographic query: Crossref has at times refused its own query.title.
    words = {"query.bibliographic": " ".join(filter(None, (title, query))), "query.author": author,
             "query.container-title": journal}
    asked = {name: text for name, text in words.items() if text}
    filters = []
    if orcid is not None:
        found = re.fullmatch(r"(?:(?:https?://)?(?:www\.)?orcid\.org/)?([0-9]{4}-[0-9]{4}-[0-9]{4}-[0-9]{3}[0-9x])",
                             str(orcid).strip().lower())
        if not found:
            raise ValueError(f"not an ORCID iD: {str(orcid)[:60]!r}. Give one like '0000-0002-1825-0097'.")
        filters.append("orcid:" + found.group(1).upper())
    if not asked and not filters:
        raise ValueError("give at least one of query, author, title, journal or orcid")
    for name, year in (("from-pub-date", from_year), ("until-pub-date", to_year)):
        if year is not None:
            if not re.fullmatch(r"[0-9]{4}", str(year)):
                raise ValueError("from_year and to_year are years of four digits, such as 2015")
            filters.append(f"{name}:{year}")
    if from_year is not None and to_year is not None and int(from_year) > int(to_year):
        raise ValueError("from_year is after to_year")
    if type(max_results) is not int or not 1 <= max_results <= LITREV_SEARCH_MAX_ROWS:
        raise ValueError(f"max_results must be from 1 to {LITREV_SEARCH_MAX_ROWS}")
    if type(start) is not int or start < 0 or start + max_results > LITREV_SEARCH_REACH:
        raise ValueError(f"start must be 0 or more, and start + max_results at most {LITREV_SEARCH_REACH}: narrow "
                         "the search, for example by years, to reach further")
    if not isinstance(sort_by, str) or sort_by not in LITREV_SEARCH_ORDERS:
        raise ValueError("sort_by must be 'relevance', 'newest', 'oldest' or 'cited'")
    if filters:
        asked["filter"] = ",".join(filters)
    if LITREV_SEARCH_ORDERS[sort_by]:
        asked["sort"], asked["order"] = LITREV_SEARCH_ORDERS[sort_by]
    if start:
        asked["offset"] = start
    asked.update(rows=max_results, select=LITREV_SEARCH_FIELDS)
    search = {**asked, "offset": None}  # the search, wherever in its rows it begins
    last = LITREV_SHORT_PAGE.get("last")
    if last and last[:2] == (search, start):
        raise ValueError(LITREV_SAME_ROWS % last[1:])
    j = litrev_get("https://api.crossref.org/works?" + urllib.parse.urlencode(asked, quote_via=urllib.parse.quote),
                   contact=contact)
    try:
        items = j["message"]["items"]
        kept = litrev_by_author(items, author) if author and orcid is None and "sort" in asked else items
        dropped = len(items) - len(kept)
        LITREV_SHORT_PAGE["last"] = (search, start + len(kept), start + max_results) if dropped else None
        note = LITREV_ROWS_LEFT_OUT % (dropped, len(items)) if dropped else None
        return {"total": j["message"].get("total-results"), "dropped": dropped, "note": note, "papers": [{
            "doi": item.get("DOI"),
            "title": (item.get("title") or [""])[0],
            "subtitle": (item.get("subtitle") or [""])[0],
            "authors": crossref_authors(item),
            "author_names": crossref_author_names(item),
            "year": crossref_year(item),
            "journal": (item.get("container-title") or [""])[0],
            "type": item.get("type"),
            "cited_by": item.get("is-referenced-by-count"),
        } for item in kept]}
    except (AttributeError, LookupError, TypeError):  # no answer, or one in another shape
        raise RuntimeError(LITREV_NO_ANSWER % ("to this search", ", with fewer results if you asked for many")) from None


@litrev_prints_lookups
def crossref_references(doi: str, contact: str | None = None) -> list[dict] | None:
    """The reference list in Crossref's record of doi, each {key, doi, author, year, title, journal, text}, with
    None for what the publisher left out; text is the reference as printed. An entry's position may differ from its
    printed number, which key, the publisher's label, often holds. [] when the record holds no
    list, and None when Crossref has no record. ValueError for what is not a DOI or has an extra slash. Raises as
    litrev_get does, and RuntimeError when the lookup fails."""
    doi = re.sub("^" + LITREV_BEFORE_A_DOI, "", str(doi).strip())
    plain = urllib.parse.unquote(doi)
    if not re.match(r"10\.[0-9]{4,9}/", plain) or any(seg in (".", "..") for seg in plain.split("/")):
        raise ValueError(f"not a DOI: {plain[:60]!r}")
    j = litrev_filtered(doi, contact)
    if j is None and "" in plain.split("/"):
        raise ValueError("no record was found for this DOI with its extra slash: call again without the extra slash")
    try:
        j = j or litrev_get(f"https://api.crossref.org/works/{quote_doi_path(doi)}", contact=contact)
    except RuntimeError as e:
        # The two refusals of a path as it is written, which verify_dois explains.
        if "request rejected: path" not in str(e) and "be checked as written" not in str(e):
            raise
        raise RuntimeError("A proxy refused this DOI's web address, which says nothing of Crossref or the DOI. Take "
                           "the reference list from the paper itself.") from None
    if j is LITREV_NO_RECORD:
        return None
    try:
        return [{
            "key": entry.get("key"),
            "doi": entry.get("DOI"),
            "author": entry.get("author"),
            "year": entry.get("year"),
            "title": entry.get("article-title") or entry.get("volume-title"),
            "journal": entry.get("journal-title"),
            "text": entry.get("unstructured"),
        } for entry in j["message"].get("reference", [])]
    except (AttributeError, LookupError, TypeError):  # no answer, or one in another shape
        raise RuntimeError(LITREV_NO_ANSWER % ("for this DOI", "")) from None


LITREV_OPENALEX_FIELDS = "doi,title,publication_year,cited_by_count,authorships,primary_location,open_access"
# This code sends no API key: where the user has saved one in claude.ai, the network's proxy adds it on the way out.
# The proxy's refusal of a request that needs a key has these words. If it rewords them, the user isn't told to save one.
LITREV_PROXY_NEEDS_A_KEY = "needs an API key"
# The proxy puts these words in a header of the site's own 403 to a request that it added a key to.
LITREV_PROXY_SITE_DENIED = "upstream denied"
LITREV_OPENALEX_NEEDS_A_KEY = (
    "OpenAlex needs the user's API key, and none was added to this request. Go on without OpenAlex, and don't ask "
    "for the key in the chat. See the OpenAlex rows of references/errors.md. The refusal: %s"
)
LITREV_OPENALEX_ADVICE = {
    400: "Call once more without the sort order, if you passed one, and then once without the filters, if you passed "
         "any. If that fails too, go on without OpenAlex.",
    401: "OpenAlex didn't accept the API key, or got none. If the user saved one, they can replace it on claude.ai in "
         "Settings > Capabilities > Credentials, not in the chat. A new one comes from openalex.org/settings/api: don't "
         "offer to request it for them. Go on without OpenAlex.",
    403: "Call once more without the sort order, if you passed one, and then once without the filters, if you passed "
         "any. If that fails too, go on without OpenAlex.",
    429: "The daily allowance is used up, or too many requests were sent lately. Go on without OpenAlex. Tell the user "
         "once that if they saved an OpenAlex key, it isn't sent while api.openalex.org is in their allowed websites "
         "on claude.ai.",
}
LITREV_OPENALEX_UNREADABLE = "OpenAlex's answer couldn't be read as a list of papers. Go on without OpenAlex."


def litrev_openalex_read(ask) -> dict | None:
    """The JSON object that `ask(client)` gets from OpenAlex, or None for a 404. Every other failure raises
    RuntimeError. A site may repeat the user's key in an answer, so an error quotes only what reads as the proxy's."""
    import json

    module = litrev_client_module()
    openalex = module.Client("OpenAlex", decompress=False)  # keeps answers off a C decoder
    try:
        answer = ask(openalex)
    except (module.NetworkRefused, module.HttpError) as e:
        if isinstance(e, module.NetworkRefused) and LITREV_PROXY_SITE_DENIED not in str(e):
            if LITREV_PROXY_NEEDS_A_KEY in str(e):
                raise RuntimeError(LITREV_OPENALEX_NEEDS_A_KEY % e) from None
            raise
        status = getattr(e, "status", 403)
        advice = LITREV_OPENALEX_ADVICE.get(status, "Go on without OpenAlex.")
        raise RuntimeError(f"The request to OpenAlex ended in HTTP {status}. {advice}") from None
    if urllib.parse.urlsplit(answer.url).hostname != openalex.host:
        raise RuntimeError(LITREV_OPENALEX_UNREADABLE)  # redirected to another of the skill's sites
    if answer.status == 404:
        return None
    try:
        read = json.loads(answer.body)
    except (ValueError, RecursionError):
        read = None
    if not isinstance(read, dict):
        raise RuntimeError(LITREV_OPENALEX_UNREADABLE)
    return read


def litrev_openalex_works(n: int, select: str, filters: str | None, search: str | None = None,
                          sort: str | None = None) -> list:
    """The first n records that /works lists. Raises when the answer holds no list, so that a failed search never
    reads as a search with no results."""
    page = litrev_openalex_read(lambda openalex: openalex.send("GET", "/works", ok=(200, 404), query={
        "search": search, "filter": filters, "sort": sort, "per_page": n, "select": select}))
    results = (page or {}).get("results")
    if not isinstance(results, list):
        raise RuntimeError(LITREV_OPENALEX_UNREADABLE)
    return results


def litrev_openalex_rows(n: int, filters: str | None, sort: str | None, search: str | None = None) -> list[dict]:
    if n < 1:
        return []
    works = litrev_openalex_works(min(n, 100), LITREV_OPENALEX_FIELDS, filters, search, sort)
    try:
        return [{
            "doi": re.sub(r"^https://doi\.org/", "", w.get("doi") or "") or None,
            "title": w.get("title"),
            "authors": short_authors(
                [(a.get("author") or {}).get("display_name") or "" for a in w.get("authorships") or []]),
            "year": w.get("publication_year"),
            "cited_by": w.get("cited_by_count"),
            "venue": ((w.get("primary_location") or {}).get("source") or {}).get("display_name"),
            "oa_url": (w.get("open_access") or {}).get("oa_url"),
        } for w in works]
    except (AttributeError, TypeError):  # records in another shape
        raise RuntimeError(LITREV_OPENALEX_UNREADABLE) from None


def search_openalex(query: str, n: int = 10, filters: str = "", sort: str = "") -> list[dict]:
    """Up to n (at most 100) works that match `query`, as {doi, title, authors, year, cited_by, venue, oa_url}: best
    match first, or most cited first with no query, or in `sort`'s order, such as 'cited_by_count:desc'. `filters`
    is an OpenAlex filter, such as 'from_publication_date:2022-01-01'. Raises on any failure."""
    if not query and not filters:
        raise ValueError("give query, filters or both")
    sort = sort or ("" if query else "cited_by_count:desc")
    return litrev_openalex_rows(n, filters or None, sort or None, query or None)


def expand_citations(doi: str, n_backward: int = 50, n_forward: int = 15,
                     forward_sort: str = "cited_by_count:desc") -> dict | None:
    """{"references": the works that `doi` cites, most cited first, "cited_by": the works that cite it, in
    `forward_sort`'s order}, at most 100 each, with search_openalex's fields. None when OpenAlex doesn't have the
    DOI. ValueError for what can't be looked up as a DOI. Raises on any other failure."""
    doi = urllib.parse.unquote(re.sub("^" + LITREV_BEFORE_A_DOI, "", str(doi).strip()))
    # Visible ASCII but ",", "+" and "|", at which OpenAlex splits a filter.
    fits_a_filter = re.fullmatch(r"10\.[0-9]{4,9}/[!-*\--{}~]+", doi)
    if not fits_a_filter or {".", ".."} & set(doi.split("/")):
        raise ValueError(f"OpenAlex can't be asked about this DOI: {doi[:60]!r}. Check it, or leave OpenAlex out for "
                         "this paper.")
    work = next(iter(litrev_openalex_works(1, "id", f"doi:{doi}")), None)
    if work is None:
        return None
    found = re.search(r"(?:^|/)(W[0-9]+)\Z", str(work.get("id")) if isinstance(work, dict) else "")
    if not found:
        raise RuntimeError(LITREV_OPENALEX_UNREADABLE)
    return {
        "references": litrev_openalex_rows(n_backward, f"cited_by:{found[1]}", "cited_by_count:desc"),
        "cited_by": litrev_openalex_rows(n_forward, f"cites:{found[1]}", forward_sort),
    }


def html_decode(s: str) -> str:
    """Minimal HTML entity decode for DOI extraction (lt/gt/amp/nbsp/slash)."""
    for a, b in (("&lt;", "<"), ("&gt;", ">"), ("&amp;", "&"), ("&nbsp;", " "), ("&#x2F;", "/"), ("&#47;", "/")):
        s = s.replace(a, b)
    return s


ARXIV_ID_PATTERN = r"(?:[0-9]{2}(?:0[1-9]|1[0-2])\.[0-9]{4,5}|[a-z][a-z-]*(?:\.[A-Za-z-]+)?/[0-9]{2}(?:0[1-9]|1[0-2])[0-9]{3})(?:v[0-9]+)?"
ARXIV_MAX_RESULTS = 200
ARXIV_MAX_FEED_BYTES = 16 * 1024 * 1024
# Seconds for which a helper sends nothing after arXiv answers one of its calls with HTTP 403.
ARXIV_REFUSED_REST_S = 600


def litrev_client_module():
    """client.py in LITREV_DIR, loaded as a module."""
    # Imported here, as in the arXiv helpers: SKILL.md runs this file in the chat's own namespace, where a
    # variable named os would replace a top-level import.
    import os
    import sys
    import types

    name = "litrev_skill_client"
    folder = globals().get("LITREV_DIR")
    if not folder:
        raise RuntimeError("LITREV_DIR is not set, so the helpers cannot find their files. Load the helpers "
                           "again as SKILL.md's Helpers says.")
    # An error from opening a missing file would show the folder, whose path holds the user's account id in a cloud chat.
    for needed in ("client.py", "client.json", "egress"):
        if not os.path.exists(os.path.join(folder, needed)):
            raise RuntimeError(f"{needed} is missing from LITREV_DIR. Load the helpers again as SKILL.md's Helpers "
                               "says.")
    # An update can move the plugin's folder during a chat, and an older client would still read the old one. A client
    # from before NotNow lacks what this file calls.
    loaded = sys.modules.get(name)
    if loaded is None or loaded.HERE != os.path.abspath(folder) or not hasattr(loaded, "NotNow"):
        path = os.path.join(folder, "client.py")
        client = types.ModuleType(name)
        client.__file__ = path
        with open(path, encoding="utf-8") as f:
            # The name holds no folder, so tracebacks show none, and its angle brackets keep Python from quoting
            # lines of some other client.py in the working folder.
            exec(compile(f.read(), "<client.py>", "exec"), client.__dict__)
        # client.py takes its folder from __file__ as it loads. After that it matches its own stack frames against
        # __file__, and they are compiled as "<client.py>".
        client.__file__ = "<client.py>"
        sys.modules[name] = client
    return sys.modules[name]


def litrev_arxiv_client(helper: str):
    """The standard client for arXiv. Each helper is paused separately after a 429 or 503, so a refused search
    doesn't hold back a PDF."""
    client = litrev_client_module().Client("arXiv")
    client.pauses_as = helper
    return client


def litrev_arxiv_rest(helper: str):
    """For a with statement around a request to arXiv. After arXiv itself answers a request from `helper` with
    HTTP 403, its next ones raise without being sent for ARXIV_REFUSED_REST_S seconds, in every process on this
    machine, so a loop that catches the error stops asking."""
    import contextlib
    import time

    module = litrev_client_module()
    pause = f"arXiv 403 {helper}"
    left = module.pause_left(pause)
    if left:
        LITREV_LOOKUPS.append(("arxiv", "refused"))
        time.sleep(min(left, 3))  # so that a loop that retries until it succeeds doesn't spin
        raise RuntimeError(f"arXiv answered HTTP 403 to {helper}'s last request, so this one was not sent. Don't wait "
                           "or try again. See the arXiv row of references/errors.md.")

    @contextlib.contextmanager
    def watched():
        try:
            yield
        except module.HttpError as error:
            if error.status == 403:  # a proxy's 403 is NetworkRefused, which is no HttpError
                module.start_pause(pause, ARXIV_REFUSED_REST_S)
            raise

    return watched()


def litrev_arxiv_id(value: str) -> str:
    """value without a leading "arXiv:", when that is an arXiv ID; ValueError for anything else."""
    import re

    found = re.sub(r"^arxiv:", "", str(value).strip(), flags=re.I)
    if not re.fullmatch(ARXIV_ID_PATTERN, found):
        raise ValueError(f"not an arXiv ID: {str(value)[:60]!r}. Give one like '2101.00001' or 'hep-th/9901001'.")
    return found


@litrev_prints_lookups
def arxiv_papers(ids: str | list[str] | None = None, query: str | None = None, start: int = 0,
                 max_results: int = 10, sort_by: str = "relevance") -> dict:
    """arXiv's records for ids, or for a search in arXiv's query syntax, in one call: {total, papers}, each
    paper {id, title, authors, published, updated, summary, comment, journal_ref, doi, categories}. id holds the
    version, and comment, journal_ref and doi may be None. An ID absent from papers, or an empty answer, doesn't
    prove that arXiv lacks the paper. start, max_results and sort_by apply only to a search."""
    import html
    import re

    if (ids is None) == (query is None):
        raise ValueError("give ids or query: one of them, and not both")
    if not 1 <= max_results <= ARXIV_MAX_RESULTS:
        raise ValueError(f"max_results must be from 1 to {ARXIV_MAX_RESULTS}")
    if not 0 <= start < 30000:
        raise ValueError("start must be from 0 to 29999")
    if ids is not None:
        wanted = [litrev_arxiv_id(i) for i in ([ids] if isinstance(ids, str) else ids)]
        if not 1 <= len(wanted) <= 100 or len(",".join(wanted)) > 2000:
            raise ValueError("give from 1 to 100 IDs in one call, up to 2,000 characters in all")
        asked = {"id_list": ",".join(wanted), "max_results": len(wanted)}
    else:
        if not query.strip() or len(query) > 1000:
            raise ValueError("query must hold 1 to 1,000 characters")
        if sort_by not in ("relevance", "lastUpdatedDate", "submittedDate"):
            raise ValueError("sort_by must be 'relevance', 'lastUpdatedDate' or 'submittedDate'")
        asked = {"search_query": query, "start": start, "max_results": max_results, "sortBy": sort_by,
                 "sortOrder": "descending"}
    client = litrev_arxiv_client("arxiv_papers")

    # The feed is read by pattern, so that no XML parser meets an outside answer. arXiv escapes "<" in text, so
    # an element's words end at the next "<". A tag may carry a prefix, as in arxiv:doi.
    def opening(tag):
        return rf"<(?:[\w.-]{{1,40}}:)?{tag}(?:\s[^<>]*)?>"

    def every(parent, tag):
        return [" ".join(html.unescape(found).split()) for found in re.findall(opening(tag) + r"([^<]*)</", parent)]

    def words(parent, tag):
        return (every(parent, tag) or [""])[0]

    # arXiv sometimes sends no entries though its total says there are some, so that answer is asked for once more.
    for _ in range(2):
        with litrev_arxiv_rest("arxiv_papers"), litrev_noted("arxiv", client):
            answer = client.send("GET", "/api/query", query=asked, ok=(200, 400), max_bytes=ARXIV_MAX_FEED_BYTES)
        text = answer.text()
        not_records = ("arXiv sent a web page or other document instead of records. See the arXiv row of "
                       "references/errors.md.")
        if not re.match(r"\ufeff?\s*(?:<\?xml[^<>]*>\s*)?<feed\s[^<>]*http://www\.w3\.org/2005/Atom", text):
            raise RuntimeError(not_records)
        # A feed that was cut short would pass for a shorter list, the patterns can't read CDATA, and Python
        # refuses to convert a very long number.
        if not text.rstrip().endswith("</feed>") or "<![CDATA[" in text or re.search(r"&#\d{20}", text):
            raise RuntimeError(f"arXiv's answer (HTTP {answer.status}) could not be read as records. See the arXiv "
                               "row of references/errors.md.")
        papers = []
        _, *entries = re.split(opening("entry"), text)
        for entry in entries:
            where = words(entry, "id")
            if answer.status == 400 or "/api/errors" in where:
                raise RuntimeError(f"arXiv refused the request: {words(entry, 'summary')[:200]!r}")
            if "/abs/" not in where or not words(entry, "title"):
                continue
            papers.append({
                "id": where.split("/abs/", 1)[1],
                "title": words(entry, "title"),
                "authors": every(entry, "name"),
                "published": words(entry, "published"),
                "updated": words(entry, "updated"),
                "summary": words(entry, "summary"),
                "comment": words(entry, "comment") or None,
                "journal_ref": words(entry, "journal_ref") or None,
                "doi": words(entry, "doi") or None,
                "categories": [html.unescape(double or single) for tag in re.findall(opening("category"), entry)
                               for double, single in re.findall(r"""\sterm\s*=\s*(?:"([^"]*)|'([^']*))""", tag)],
            })
        if answer.status == 400:
            raise RuntimeError("arXiv refused the request and gave no reason.")
        found = words(text, "totalResults")
        total = int(found) if found.isdigit() else None
        if entries or (total is not None and total <= asked.get("start", 0)):
            return {"total": total, "papers": papers}
    raise RuntimeError("arXiv sent an empty answer twice. That doesn't show that it has no such papers: see the arXiv "
                       "row of references/errors.md.")


@litrev_prints_lookups
def arxiv_pdf(paper_id: str, folder: str = ".") -> str:
    """Saves the paper's PDF in folder under a name made from its ID and returns the path. Prints one line to stderr
    saying whether it was saved, unless an argument is refused."""
    import os

    found = litrev_arxiv_id(paper_id)
    to = os.path.join(folder, f"arxiv-{found.replace('/', '_')}.pdf")
    if os.path.isdir(to) or not os.path.isdir(os.path.dirname(to) or "."):
        raise ValueError(f"{os.path.basename(to)} can't be saved there: the folder to save in doesn't exist, or "
                         "holds a folder of that name. Give another folder.")
    new = to + ".new"  # so that a page sent in the PDF's place leaves a copy saved earlier alone
    # Keep the two printed lines' words exactly: a server counts the lines by them.
    try:
        client = litrev_arxiv_client("arxiv_pdf")
        with litrev_arxiv_rest("arxiv_pdf"), litrev_noted("arxiv", client):
            client.download("/pdf/{+id}", new, max_bytes=LITREV_MAX_BODY_BYTES, path={"id": found})
        with open(new, "rb") as f:
            is_pdf = b"%PDF-" in f.read(1024)
        if not is_pdf:
            os.remove(new)
            raise RuntimeError(f"arXiv sent no PDF for {found}, perhaps a web page in its place. Take the next route in "
                               "SKILL.md's rule 2.")
        os.replace(new, to)
    except Exception:
        litrev_print("arxiv_pdf: not saved.")
        raise
    litrev_print("arxiv_pdf: saved.")
    return to


LITREV_BETWEEN_DOIS = r"[,;](?=(?i:(?:https?://)?(?:dx\.|www\.)?doi\.org/|doi:\s*)?10\.\d{4,9}/)"


def extract_dois(text: str) -> list[str]:
    """Pull every DOI-looking string from `text` (for feeding to verify_dois).
    HTML-decoded, split at a "," or ";" before another DOI or its link, balanced-paren SICI, `</`-truncated, markdown/punct-stripped."""
    decoded = html_decode(text)
    out: set[str] = set()
    for m in re.findall(DOI_PATTERN, re.sub(LITREV_BETWEEN_DOIS, " ", decoded)):
        d = m.split("</")[0]
        if d.count("<") != d.count(">"):
            d = d.split("<")[0]
        # One pass from the end, so that no tail can make this slow: a mark goes, and
        # a closing bracket goes while the DOI has more of them than opening ones.
        opens, closes, end = d.count("("), d.count(")"), len(d)
        while end and (d[end - 1] in "_]*>`,;:?!." or (d[end - 1] == ")" and closes > opens)):
            if d[end - 1] == ")":
                closes -= 1
            end -= 1
        d = d[:end]
        if len(d) > 8:
            out.add(d)
    return sorted(out)


LITREV_LINK_END = re.compile(r"[)\s]")


def litrev_paren_doi(draft: str) -> bool:
    """True when the address of a markdown link to doi.org in `draft` holds a (
    and no white space before its first )."""
    # Searched link by link in one pass: a single pattern for the whole link takes time that grows with the
    # square of a run of ( or of links that never end.
    link = "](https://doi.org/"
    at = draft.find(link)
    while at >= 0:
        end = LITREV_LINK_END.search(draft, at + len(link))
        if end is None:
            return False
        if end.group() == ")" and "(" in draft[at + len(link):end.start()]:
            return True
        # A link that starts before `end` ends there too, and holds no ( that this one lacks.
        at = draft.find(link, end.start())
    return False


def style_pass(draft: str, model: str | None = None) -> dict:
    """Deterministic prose lint. Returns {ok, issues:[{code,note}]} where each
    code is one of EMDASH/HONEST/PROCNOTE/PARENDOI/LONGHEAD/FLATSTRUCT.

    No LLM call by design: drafts routinely quote web/paper-retrieved
    third-party text, and a free-text fix hint the agent is instructed to
    apply would be an indirect-injection channel. The deterministic regex
    codes are the load-bearing checks. `model` is accepted and ignored."""
    del model
    issues: list[dict] = []
    w = len(draft.split()) or 1
    em = draft.count("—")
    if em > 6 and 1000 * em / w > 8:
        issues.append({"code": "EMDASH", "note": f"{em} em-dashes ({1000*em/w:.0f}/1kw); replace most with comma/colon/period, keep at most one per paragraph"})
    m = re.search(r"\b(the\s+|an?\s+)?honest(ly)?\s+(answer|summary|read|reading|look|perspective|assessment|appraisal|take|view)\b", draft, re.I)
    if m:
        issues.append({"code": "HONEST", "note": f"{m.group(0)!r}: drop the framing, write the sentence it was guarding"})
    m = re.search(r"(DOIs?\s+(were\s+)?verif\w{0,12}|verified against (CrossRef|PubMed)|no retraction\w{0,2}|current as of)", draft, re.I)
    if m:
        issues.append({"code": "PROCNOTE", "note": f"process-narration line present ({m.group(0)!r}); delete it"})
    if litrev_paren_doi(draft):
        issues.append({"code": "PARENDOI", "note": "DOI href contains literal ( ); URL-encode as %28 %29 so the markdown link survives simpler renderers"})
    h2 = [ln for ln in draft.split("\n") if ln.startswith("## ")]
    long_h2 = [ln for ln in h2 if len(ln.split()) > 8]
    if len(long_h2) >= 2:
        issues.append({"code": "LONGHEAD", "note": f"{len(long_h2)} headings read as sentences; shorten to <=6-word noun phrases"})
    if len(h2) >= 7 and not any(ln.startswith("### ") for ln in draft.split("\n")):
        issues.append({"code": "FLATSTRUCT", "note": f"{len(h2)} top-level sections, no subsections; group related ## under a parent and demote to ###"})
    return {"ok": len(issues) == 0, "issues": issues}

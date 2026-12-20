"""Europe PMC's records for a list of papers given by PubMed ID, PubMed Central ID or DOI: one row for each, in the
order given, with its title, abstract, year and journal. Standard library only. Every request goes through EUROPE_PMC,
made from the skill's own copy of client.py, which kernel.py loads before this file: it paces, retries and sends only
to the site that client.json and the egress folder beside it declare. kernel.py imports the one public operation
(europepmc_abstracts); every other name here is internal."""

import csv
import html
import math
import os
import re
import time
import urllib.parse

from europe_pmc_skill_client import (
    Client,
    ClientError,
    NetworkRefused,
    NotDeclared,
    NotNow,
)

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
EUROPE_PMC = Client("Europe PMC")
SEARCH = "/europepmc/webservices/rest/search"
MAX_IDS = 2000  # distinct papers in one call
QUERY_MAX = 1000  # the longest query the egress file declares
PAGE_SIZE = 1000  # the most records Europe PMC gives in one answer, as declared; a batch holds far fewer ids
FAILED_IN_A_ROW = 3  # batches that fail one after another before the rest is not sent
NOT_NOW_WAIT = 120  # the longest hold-back that the call waits out, once in a call
COLUMNS = ("id", "title", "abstract", "year", "journal", "doi", "pmid", "pmcid", "why")

_LINK_TAIL = r"/?(?:[?#].*|[.,;]*)"
_DOI = re.compile(r"(?:doi\s*:?\s*)?(10\.[0-9]{4,9}/\S+)(?:\s.*)?", re.I | re.S)
# In a link, a ? or # ends the DOI, but for a # at its very end, as old Wiley DOIs have (";2-#").
_DOI_LINK = re.compile(
    r"(?:https?://)?(?:dx\.|www\.)?doi\.org/(10\.[0-9]{4,9}/[^\s?#]+(?:#(?=\s|$))?)(?:[?#]\S*)?(?:\s.*)?",
    re.I | re.S,
)
_LIST_NUMBER = re.compile(r"[0-9]{1,4}[.,;]+")  # "1." in a numbered list, not PMID 1
_DOI_START = re.compile(r"(?<![\w.])10\.[0-9]{4,9}/")
_PMCID = re.compile(
    r"(?:pmcid\s*:?\s*|(?:https?://)?(?:www\.)?(?:ncbi\.nlm\.nih\.gov/pmc/articles/|pmc\.ncbi\.nlm\.nih\.gov/articles/"
    r"|europepmc\.org/(?:(?:article|abstract)/PMC/|articles/)))?PMC\s*([0-9]{1,9})"
    + _LINK_TAIL,
    re.I,
)
_PMID = re.compile(
    r"(?:pmid\s*:?\s*|pubmed(?:\s*id)?\s*:?\s*|(?:https?://)?(?:www\.)?(?:pubmed\.ncbi\.nlm\.nih\.gov/"
    r"|ncbi\.nlm\.nih\.gov/pubmed/|europepmc\.org/(?:article|abstract)/MED/))?([0-9]{1,9})(?:\.0)?"
    + _LINK_TAIL,
    re.I,
)


def _parsed(given):
    """("pmid"|"pmcid"|"doi", key) for an identifier as people paste it, or None. The key is what a record is matched
    on: the PMID's digits, "PMC" and digits, or the DOI in lower case. A DOI ends at the first space, and words after
    it are dropped, never sent, and so are a closing ), ] or > with no opening one, a trailing / or quotation mark and
    trailing punctuation. An item that holds two DOIs is none, and so is a number of up to four digits with
    punctuation after it. A whole number read from a spreadsheet as a float (22745249.0) is a PMID."""
    if isinstance(given, float):
        if not math.isfinite(given) or not given.is_integer():
            return None
        given = int(given)
    text = str(given).strip()
    if (
        not text
        or len(text) > QUERY_MAX
        or re.search(r"[\x00-\x1f\x7f]", text.split()[0] if text.split() else "")
    ):
        return None
    found = _DOI_LINK.fullmatch(text) or _DOI.fullmatch(text)
    if found:
        if len(_DOI_START.findall(text)) > 1:
            return None  # two DOIs in one item: reading one would drop the other without a trace
        doi = urllib.parse.unquote(found.group(1)).lower()
        while True:
            doi = doi.rstrip('.,;:/"')
            for closing, opening in ((")", "("), ("]", "["), (">", "<")):
                if doi.endswith(closing) and doi.count(opening) < doi.count(closing):
                    doi = doi[:-1]
                    break
            else:
                break
        return (
            ("doi", doi)
            if re.fullmatch(r"10\.[0-9]{4,9}/[^\s\x00-\x1f\x7f]+", doi)
            else None
        )
    found = _PMCID.fullmatch(text)
    if found:
        return "pmcid", "PMC" + found.group(1)
    if _LIST_NUMBER.fullmatch(text):
        return None
    found = _PMID.fullmatch(text)
    if found:
        return "pmid", str(int(found.group(1)))
    return None


def _term(kind, key):
    if kind == "pmid":
        return "EXT_ID:" + key
    if kind == "pmcid":
        return "PMCID:" + key
    # A DOI is one quoted phrase; a quotation mark or a backslash in it is escaped with a backslash.
    return 'DOI:"' + key.replace("\\", "\\\\").replace('"', '\\"') + '"'


def _query(kind, terms):
    joined = " OR ".join(terms)
    return f"({joined}) AND SRC:MED" if kind == "pmid" else f"({joined})"


def _batches(kind, keys):
    """The keys of one kind cut into as few queries as fit QUERY_MAX: [(query, keys)]. A DOI that holds a quotation
    mark or a backslash goes alone, so that an escape Europe PMC reads otherwise can upset no other id. A key whose own
    query is too long is left out, for its row to say so."""
    out, terms, held = [], [], []
    for key in keys:
        one = _query(kind, [_term(kind, key)])
        if len(one) > QUERY_MAX:
            continue
        if kind == "doi" and ('"' in key or "\\" in key):
            out.append((one, [key]))
            continue
        if terms and len(_query(kind, terms + [_term(kind, key)])) > QUERY_MAX:
            out.append((_query(kind, terms), held))
            terms, held = [], []
        terms.append(_term(kind, key))
        held.append(key)
    if terms:
        out.append((_query(kind, terms), held))
    return out


# The tags taken out of a title or abstract: a paragraph or heading tag becomes a line break, an opening <sup> a ^,
# and the rest nothing. A "<" that opens no such tag, with name=value attributes at most, stays ("P<0.05", "n<p and n>p").
# A plain scan, where a regular expression over the attributes could take exponential time on a crafted record.
_BREAKS = {
    "p",
    "br",
    "div",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "li",
    "ul",
    "ol",
    "tr",
    "abstract",
    "sec",
    "title",
}
_INLINES = {
    "i",
    "b",
    "em",
    "strong",
    "u",
    "sc",
    "span",
    "a",
    "sub",
    "sup",
    "small",
    "big",
    "tt",
    "font",
    "math",
}
_TAG_START = re.compile(r"<(/?)([\w:.-]+)")
_NAME = re.compile(r"[\w:.-]+")
_SPACE = re.compile(r"\s*")
_VALUE = re.compile(r""""[^"<]*"|'[^'<]*'|[^\s"'<>=`][^\s<>`]*""")


def _tag_end(text, at):
    """Where a tag whose name ends at at closes, just after its >, or None where what follows is not name=value
    attributes and a >. An attribute needs a space before it, except after a quoted value."""
    quoted = False
    while True:
        space = _SPACE.match(text, at).end()
        if text.startswith(">", space):
            return space + 1
        if text.startswith("/>", space):
            return space + 2
        name = _NAME.match(text, space) if space > at or quoted else None
        equals = _SPACE.match(text, name.end()).end() if name else -1
        if not name or not text.startswith("=", equals):
            return None
        value = _VALUE.match(text, _SPACE.match(text, equals + 1).end())
        if not value:
            return None
        at, quoted = value.end(), value.group()[0] in "\"'"


def _untagged(text):
    out, done = [], 0
    for tag in _TAG_START.finditer(text):
        closing, name = tag.group(1), tag.group(2).lower()
        if tag.group(2) not in (name, name.upper()):
            continue  # a name in mixed case is text, as in "F<Cl<Br>I"
        if name in _BREAKS:
            put = "\n"
        elif name == "sup" and not closing:
            put = "^"
        elif name in _INLINES or name.startswith("mml:"):
            put = ""
        else:
            continue
        end = _tag_end(text, tag.end())
        if end is not None:
            out += [text[done : tag.start()], put]
            done = end
    return "".join(out) + text[done:]


_LONG_REFERENCE = re.compile(r"&#(?:[0-9]{8,}|[xX][0-9a-fA-F]{7,});?")


def _plain(value):
    """The words of a title or abstract as Europe PMC sends them: its tags taken out, a superscript marked with ^ (10^6),
    its entities read, and a heading or paragraph started on a line of its own."""
    if not isinstance(value, str) or not value.strip():
        return None
    text = html.unescape(_LONG_REFERENCE.sub("\ufffd", _untagged(value)))
    text = "".join(c for c in text if not 0xD800 <= ord(c) <= 0xDFFF)
    lines = (re.sub(r"[ \t\r\f\v]+", " ", line).strip() for line in text.split("\n"))
    return "\n".join(line for line in lines if line) or None


def _keys(kind, record):
    if kind == "pmid":
        return (
            [str(record.get("pmid") or "").strip()]
            if record.get("source") == "MED"
            else []
        )
    if kind == "pmcid":
        return [str(record.get("pmcid") or "").strip().upper()]
    return [str(record.get("doi") or "").strip().lower()]


def _rank(record):
    """Of two records for one key, the one with an abstract goes first, then the one from PubMed. Any record ranks
    above none."""
    return bool(_plain(record.get("abstractText"))), record.get("source") == "MED", True


def _search(query):
    """Every record that query matches, from one request: a list of dicts. RuntimeError for an answer in another shape,
    or one that holds fewer records than it counts."""
    answer = EUROPE_PMC.send(
        "GET",
        SEARCH,
        query={
            "query": query,
            "format": "json",
            "resultType": "core",
            "pageSize": PAGE_SIZE,
        },
    ).json()
    total = answer.get("hitCount") if isinstance(answer, dict) else None
    holder = answer.get("resultList") if type(total) is int else None
    page = (
        holder.get("result", [])
        if isinstance(holder, dict)
        else []
        if total == 0
        else None
    )
    if (
        not isinstance(page, list)
        or not all(isinstance(r, dict) for r in page)
        or answer.get("errCode")
    ):
        raise RuntimeError("Europe PMC's answer could not be read as a list of papers")
    if len(page) < total:
        raise RuntimeError(f"Europe PMC counted {total} papers but sent {len(page)}")
    return page


def _text(value):
    return value.strip() if isinstance(value, str) and value.strip() else None


def _row(item, record):
    info = record.get("journalInfo")
    journal = info.get("journal") if isinstance(info, dict) else None
    year = str(record.get("pubYear") or "").strip()
    abstract = _plain(record.get("abstractText"))
    return {
        "id": str(item),
        "title": _plain(record.get("title")),
        "abstract": abstract,
        "year": int(year)
        if len(year) == 4 and year.isascii() and year.isdecimal()
        else None,
        "journal": _text(journal.get("title")) if isinstance(journal, dict) else None,
        "doi": _text(record.get("doi")),
        "pmid": _text(record.get("pmid")),
        "pmcid": _text(record.get("pmcid")),
        "why": None if abstract else "no abstract",
    }


_FORMULA_AFTER_BREAK = re.compile(r"([;\n\r][ \t\"]*)(?=[=+\-@])")


def _cell(value):
    """A value as a CSV cell. A cell that begins with =, +, -, @, a tab or a carriage return, which a spreadsheet
    would run as a formula, starts with a ' instead. A spreadsheet set to split cells at ; starts a cell after each ; in
    a value, and may start a row at a line break in one, so a ' goes before =, +, - or @ there too."""
    if not isinstance(value, str):
        return value
    value = _FORMULA_AFTER_BREAK.sub(r"\1'", value)
    return "'" + value if value[:1] in ("=", "+", "-", "@", "\t", "\r") else value


def _write(rows, out_path):
    with open(out_path, "w", encoding="utf-8", errors="replace", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS, quoting=csv.QUOTE_ALL)
        writer.writeheader()
        writer.writerows({k: _cell(v) for k, v in row.items()} for row in rows)


def europepmc_abstracts(ids, out_path=None):
    """Europe PMC's record for each paper in ids, a list of PubMed IDs, PubMed Central IDs or DOIs as people paste them
    ("PMID: 22745249", "PMC3386462", "https://doi.org/10.1126/science.1225829", a bare number as a PMID), up to 2,000
    distinct papers. They are sent in as few search requests as the site's declared query length allows, about 50
    PMIDs or 25 DOIs a request. Returns a list of one row for each item of ids, in their order, repeats included:
    {id (as given), title, abstract (plain text), year, journal, doi, pmid, pmcid, why}. why is None where the row has
    an abstract, and otherwise says why not: "no abstract", "not found in Europe PMC", "not a PMID, PMCID or DOI",
    "too long to search", "request failed: ...", "refused: ..." or "not sent: ...". With out_path, the rows are also written there
    as a CSV file with these columns. Raises the client's error, and writes no file, when no request was answered."""
    if isinstance(ids, (str, bytes)) or not hasattr(ids, "__iter__"):
        raise ValueError(
            "ids must be a list of identifiers, such as ['22745249', 'PMC3386462', '10.1038/nature12373']"
        )
    if out_path is not None:
        out_path = os.fspath(out_path)
        if (
            not out_path
            or out_path.endswith(("/", os.sep))
            or os.path.isdir(out_path)
            or (os.path.islink(out_path) and not os.path.exists(out_path))
            or not os.path.isdir(os.path.dirname(os.path.abspath(out_path)))
        ):
            raise ValueError(
                f"out_path must name a file in a folder that exists (got {out_path[:200]!r})"
            )
    given = list(ids)
    parsed = [_parsed(i) for i in given]
    wanted = {}
    for p in parsed:
        if p is not None:
            wanted.setdefault(p[0], {}).setdefault(p[1], None)
    count = sum(map(len, wanted.values()))
    if count > MAX_IDS:
        raise ValueError(
            f"ids holds {count} distinct papers; give at most {MAX_IDS} a call, and call again for the rest"
        )
    found, ranks, why = {}, {}, {}
    batches = [
        (kind, query, keys)
        for kind in ("pmid", "pmcid", "doi")
        for query, keys in _batches(kind, list(wanted.get(kind, {})))
    ]
    answered, failed, waited, stop, last = False, 0, False, None, None
    for kind, query, keys in batches:
        if stop is not None:
            why.update({(kind, k): "not sent: " + stop for k in keys})
            continue
        while True:
            try:
                records = _search(query)
            except NotNow as exc:
                wait = getattr(exc, "wait", None)
                if (
                    not waited
                    and isinstance(wait, (int, float))
                    and 0 <= wait <= NOT_NOW_WAIT
                ):
                    waited = True  # held back: wait as the client says, once in a call
                    time.sleep(wait)
                    continue
                last, stop = exc, str(exc)
                why.update({(kind, k): "not sent: " + stop for k in keys})
            except (NetworkRefused, NotDeclared) as exc:
                last, stop = exc, str(exc)
                why.update({(kind, k): "refused: " + stop for k in keys})
            except (ClientError, RuntimeError) as exc:
                last, failed = exc, failed + 1
                why.update({(kind, k): "request failed: " + str(exc) for k in keys})
                if failed >= FAILED_IN_A_ROW or "A retry cannot help" in str(exc):
                    stop = f"the request before failed: {exc}"
            else:
                answered, failed = True, 0
                for record in records:
                    rank = _rank(record)
                    for key in _keys(kind, record):
                        if key in keys and rank > ranks.get(
                            (kind, key), (False, False, False)
                        ):
                            found[(kind, key)], ranks[(kind, key)] = record, rank
            break
    if batches and not answered:
        raise last
    rows = []
    for n, item in enumerate(given):
        p = parsed[n]
        if p is None:
            row = {
                **dict.fromkeys(COLUMNS),
                "id": str(item),
                "why": "not a PMID, PMCID or DOI",
            }
        elif p in found:
            row = _row(item, found[p])
        else:
            long = len(_query(p[0], [_term(*p)])) > QUERY_MAX
            row = {
                **dict.fromkeys(COLUMNS),
                "id": str(item),
                "why": why.get(p)
                or ("too long to search" if long else "not found in Europe PMC"),
            }
        rows.append(row)
    if out_path is not None:
        _write(rows, out_path)
    return rows

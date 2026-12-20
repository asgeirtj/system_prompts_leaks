"""HTTP bindings for this skill: UniProtKB entries. Standard library
only. Every request goes through UNIPROT, made from the skill's own copy of
client.py, which kernel.py loads by its path before this file: it paces,
retries and sends only to the site that client.json and the egress folder
beside it declare. kernel.py imports the one public operation
(get_uniprot_entries); every other name here is internal."""

import re

from uniprot_skill_client import Client, Joined

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
UNIPROT = Client("UniProt")


def _reject_blank(**named):
    """The blank-input guard: a provided but
    blank string, or a blank entry in a list, never reaches an upstream."""
    bad = []
    for name, value in named.items():
        if isinstance(value, str) and not value.strip():
            bad.append(name)
        elif isinstance(value, (list, tuple)):
            bad.extend(f"{name}[{i}]" for i, v in enumerate(value)
                       if isinstance(v, str) and not v.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


# ------------------------------------------------------------------- UniProt

# The documented UniProtKB accession format plus an optional "-<n>" isoform
# suffix. Values are interpolated into an accession: OR-query, so anything
# else is refused before a request goes out.
UNIPROT_ACCESSION_RE = re.compile(
    r"(?:[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2})(?:-[0-9]+)?",
    re.IGNORECASE | re.ASCII)
UNIPROT_BATCH = 100
UNIPROT_PAGE_SIZE = 500
UNIPROT_MAX_PAGES = 10  # per batch of 100 accessions at 500 a page, one page is expected
# Neither character class accepts "<": one that did would read on past the next link's start, and the time would grow
# with the square of a header of many "<".
_LINK_NEXT_RE = re.compile(r'<([^<>]+)>\s*;[^,<]*rel="?next"?')


def _checked_accessions(accessions):
    accs = [accessions] if isinstance(accessions, str) else list(accessions)
    bad = [a for a in accs if not (isinstance(a, str) and UNIPROT_ACCESSION_RE.fullmatch(a))]
    if bad:
        shown = ", ".join(repr(b) for b in bad[:5])
        more = f" (+{len(bad) - 5} more)" if len(bad) > 5 else ""
        raise ValueError(
            f"not valid UniProtKB accessions: {shown}{more} — accession values are "
            "interpolated into a UniProt search query, so only the documented accession "
            "format is accepted (e.g. 'P04637', 'A0A024R161', isoform 'P04637-2')")
    if not accs:
        raise ValueError("accessions list is empty")
    return accs


def _uniprot_search(accessions, fmt, fields=None):
    """accession: OR-queries of up to 100 accessions against /uniprotkb/search,
    following the Link header's next page (at most UNIPROT_MAX_PAGES a batch);
    the concatenated body text. fields is a list of return-field names, sent as
    one value joined by commas."""
    chunks = []
    for i in range(0, len(accessions), UNIPROT_BATCH):
        params = {"query": " OR ".join(f"accession:{a}" for a in accessions[i:i + UNIPROT_BATCH]),
                  "format": fmt, "size": str(UNIPROT_PAGE_SIZE)}
        if fields:
            params["fields"] = Joined(fields)
        resp, pages = UNIPROT.send("GET", "/uniprotkb/search", query=params), 1
        while True:
            chunks.append(resp.body.decode("utf-8"))
            match = _LINK_NEXT_RE.search(resp.headers.get("Link") or "")
            if not match:
                break
            pages += 1
            if pages > UNIPROT_MAX_PAGES:
                raise RuntimeError(f"UniProt search paged past {UNIPROT_MAX_PAGES} pages "
                                   "for one batch of accessions; stopping")
            # The next page's address is the site's own: follow() joins it to the address that
            # answered and checks it as it checks a redirect's target.
            resp = UNIPROT.follow(match.group(1), base=resp.url)
    return "".join(chunks)


def _split_fasta(text):
    records, header, lines = {}, None, []
    for line in text.splitlines() + [">"]:
        if line.startswith(">"):
            if header is not None:
                parts = header[1:].split("|")
                acc = parts[1] if len(parts) >= 3 and parts[0] in ("sp", "tr") \
                    else (header[1:].split() or [""])[0]
                records[acc] = "\n".join([header] + lines) + "\n"
            header, lines = line, []
        elif line:
            lines.append(line)
    return records


def _split_flatfile(text):
    records, entry = {}, []
    for line in text.splitlines():
        entry.append(line)
        if line.strip() == "//":
            acc = next((l[5:].strip().split(";")[0].strip() for l in entry
                        if l.startswith("AC   ")), None)
            if acc:
                records[acc] = "\n".join(entry) + "\n"
            entry = []
    return records


def get_uniprot_entries(accessions, format="fasta", fields=None):
    """UniProtKB records for a list of accessions, fetched as batched
    accession: OR-queries rather than one request each. Every accession is
    checked against the UniProtKB accession format first (ValueError
    otherwise). With fields (UniProt return-field names such as
    ["accession", "gene_names", "organism_name", "length"]): format=tsv with
    those fields; returns {accessions, fields, n_records, records: [one dict
    per row, keyed by the column titles UniProt puts in the TSV header]}.
    Without: format "fasta" (sequences) or "txt" (the full flat-file entry,
    which is large); returns {accessions, format, n_found, missing:
    [accessions with no record, where merged or deleted ones land],
    records: {accession: text}} in input order."""
    accs = _checked_accessions(accessions)
    if fields:
        fields = [fields] if isinstance(fields, str) else list(fields)
        _reject_blank(fields=fields)
        text = _uniprot_search(accs, "tsv", fields)
        records, header = [], None
        for line in text.splitlines():
            if not line.strip():
                continue
            cols = line.split("\t")
            if header is None:
                header = cols
            elif cols != header:
                records.append(dict(zip(header, cols)))
        return {"accessions": accs, "fields": fields, "n_records": len(records),
                "records": records}
    if format not in ("fasta", "txt"):
        raise ValueError(f"format must be 'fasta' or 'txt', got {format!r}")
    split = _split_fasta if format == "fasta" else _split_flatfile
    merged = split(_uniprot_search(accs, format))
    found = {a: merged[a] for a in accs if a in merged}
    return {"accessions": accs, "format": format, "n_found": len(found),
            "missing": [a for a in accs if a not in merged], "records": found}

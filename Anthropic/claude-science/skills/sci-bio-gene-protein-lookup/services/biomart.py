"""HTTP bindings for this skill: Ensembl BioMart marts, datasets, attributes
and filters, a dataset's rows, and identifier translation tables (Ensembl's
June 2026 archive; an archive serves one release and its data does not change).
Standard library, plus pandas imported inside get_data. Every request goes
through BIOMART, made from the skill's own copy of client.py, which kernel.py
loads by its path before this file: it paces, retries and sends only to the
site that client.json and the egress folder beside it declare. kernel.py
imports the eight public operations (batch_translate, get_data,
get_translation, list_all_attributes, list_common_attributes, list_datasets,
list_filters, list_marts); every other name here is internal."""

import hashlib
import html
import os
import re
import time

from biomart_skill_client import Client, HttpError as BiomartHttpError

# The site's host, pace, timeout and tries are data: client.json, beside client.py. The client
# tries a failed connection, a 429 and a 5xx again itself, 2 s then 4 s apart.
BIOMART = Client("Ensembl BioMart")
# What only this file can see is tried again here: HTTP 405 for a listing, an HTML page on a
# 200, a query's reply without its stamp. The sleeps before the second and third of those tries:
BIOMART_RETRY_WAITS_S = (2.0, 4.0)
BIOMART_MAX_GET_URL_BYTES = 6000     # many servers refuse URLs over about 8,000 bytes by default
BIOMART_MAX_BYTES = 52428800         # 50 MiB of decoded response; larger replies are refused
BIOMART_MAX_QUERY_CHARS = 15000      # the maxLength this plugin declares for a POST query
BIOMART_STAMP = "[success]"
BIOMART_TRANSLATIONS = {}   # tables by (dataset, from_attr, to_attr), least recently used first
BIOMART_TRANSLATIONS_KEPT = 4   # tables held; each can be tens of MB and is copied on pickling
# Chromosome names of the alternate haplotypes and patches, where a gene's copies have IDs of their own.
BIOMART_COPY_RE = re.compile(r"CHR_|HSCHR|HG\d|.*(_PATCH|CTG\d)")
BIOMART_SEQUENCES = frozenset((
    "transcript_exon_intron", "gene_exon_intron", "transcript_flank", "gene_flank",
    "coding_transcript_flank", "coding_gene_flank", "5utr", "3utr", "gene_exon", "cdna",
    "coding", "peptide"))
BIOMART_COMMON_ATTRIBUTES = (
    "ensembl_gene_id", "external_gene_name", "hgnc_symbol", "hgnc_id", "gene_biotype",
    "ensembl_transcript_id", "ensembl_peptide_id", "ensembl_exon_id", "description",
    "chromosome_name", "start_position", "end_position", "strand", "band",
    "transcript_start", "transcript_end", "transcription_start_site", "transcript_length")


def biomart_check_dataset(dataset):
    """Raise ValueError when a mart name was passed where a dataset belongs, or
    when the value is not a plain dataset identifier (letters, digits and
    underscores), since it becomes a URL parameter, an XML attribute and part
    of the default output file name."""
    if not dataset or str(dataset).upper().startswith("ENSEMBL_MART_"):
        raise ValueError(f"pass a dataset name such as 'hsapiens_gene_ensembl', not {dataset!r}; "
                         "the mart is inferred from the dataset")
    if not re.fullmatch(r"[A-Za-z0-9_]+", str(dataset)):
        raise ValueError(f"not a BioMart dataset name: {dataset!r} (names are letters, digits "
                         "and underscores, as in 'hsapiens_gene_ensembl')")
    return str(dataset)


def biomart_text(response):
    """The answer's text in the charset its Content-Type names (utf-8 when it
    names none, or one Python does not know), bad bytes replaced."""
    named = re.search(r"charset=\"?([\w.:-]+)", response.headers.get("Content-Type") or "", re.I)
    try:
        return response.body.decode(named.group(1) if named else "utf-8", "replace")
    except LookupError:
        return response.body.decode("utf-8", "replace")


def biomart_fetch(params=None, query=None):
    """Fetch a listing (params: GET ?type=...) or run a query (query: the
    <Query> XML, sent as GET ?query= when that address, as the client writes
    it, is at most BIOMART_MAX_GET_URL_BYTES long, otherwise as a POST of form
    field query=, which only reads: repeatable=True). The client tries network
    errors, HTTP 429 and 5xx again itself. Up to three tries here, 2 s then
    4 s apart, on HTTP 405 for a listing, an HTML maintenance page or a query
    reply missing the [success] stamp (so one call makes at most nine
    requests); the network's refusal, any other status and a BioMart query
    error are raised at once. Returns the body text, stamp removed."""
    if query is None:
        what, sent = "request", ""
    else:
        url_bytes = len(BIOMART.address("/biomart/martservice", query={"query": query})
                        .encode("utf-8"))
        by_get = url_bytes <= BIOMART_MAX_GET_URL_BYTES
        what = "GET request" if by_get else "POST request"
        sent = (" for a GET request" if by_get else
                " for a POST request (POST was used because the query would make a "
                f"{url_bytes}-byte URL; GET is used only up to "
                f"{BIOMART_MAX_GET_URL_BYTES} bytes)")
    last_error = None
    for attempt in range(1 + len(BIOMART_RETRY_WAITS_S)):
        if attempt:
            time.sleep(BIOMART_RETRY_WAITS_S[attempt - 1])
        try:
            if query is None:
                r = BIOMART.send("GET", "/biomart/martservice", query=params, ok=(200, 405),
                                 max_bytes=BIOMART_MAX_BYTES)
            elif by_get:
                r = BIOMART.send("GET", "/biomart/martservice", query={"query": query},
                                 max_bytes=BIOMART_MAX_BYTES)
            else:
                r = BIOMART.send("POST", "/biomart/martservice", repeatable=True,
                                 form={"query": query}, max_bytes=BIOMART_MAX_BYTES)
        except BiomartHttpError as err:
            if err.status == 405:   # a query: Ensembl refuses that method, and the note says which
                raise BiomartHttpError(str(err) + sent, err.status, err.headers, err.body,
                                       err.url) from None
            raise
        if r.status == 405:   # a listing: Ensembl answers so for a moment now and then
            last_error = RuntimeError("HTTP 405 from martservice")
            continue
        text = biomart_text(r)
        head = text[:2000]
        if head.lstrip().lower().startswith(("<html", "<!doctype html")):
            last_error = RuntimeError("martservice returned an HTML page "
                                      "(Ensembl outage/maintenance notice)")
            continue
        if (text.lstrip().startswith("Query ERROR") or "BioMart::Exception" in head
                or head.lstrip().startswith("Problem retrieving")):
            raise ValueError(repr(text[:1000].strip()))
        if query is None:
            return text
        stripped = text.rstrip("\r\n ")
        if not stripped.endswith(BIOMART_STAMP):
            last_error = RuntimeError("response missing the [success] completion stamp "
                                      "(truncated download)")
            continue
        return stripped[: -len(BIOMART_STAMP)].rstrip("\r\n")
    raise RuntimeError(f"martservice {what} failed after "
                       f"{1 + len(BIOMART_RETRY_WAITS_S)} attempts: {last_error!r}")


def biomart_metadata(kind, dataset):
    """GET ?type=attributes|filters&dataset=...; return the non-blank TSV
    lines split on tabs."""
    text = biomart_fetch(params={"type": kind, "dataset": biomart_check_dataset(dataset)})
    return [line.split("\t") for line in text.replace("\r\n", "\n").split("\n") if line.strip()]


def biomart_query_xml(dataset, attributes, filters=None):
    """Build the martservice <Query> document: TSV, header="0" (columns are
    the attribute names in request order), uniqueRows="1",
    completionStamp="1". A filter value is a string or number, a list/tuple
    (comma-joined, BioMart's several-values form), or, for an on-off filter,
    True / "only" / "included" (sent as excluded="0": keep rows that have the
    feature) or False / "excluded" (excluded="1": keep rows that lack it),
    BioMart's own wire form; a blank value raises ValueError,
    because an empty filter matches nothing, or everything if BioMart
    ignores it."""
    biomart_check_dataset(dataset)
    bad = sorted(name for name, value in (filters or {}).items()
                 if value is None or (isinstance(value, str) and not value.strip())
                 or (isinstance(value, (list, tuple))
                     and (not value or any(not str(x).strip() for x in value))))
    if bad:
        raise ValueError(f"filter(s) {', '.join(bad)} have empty values — an empty filter "
                         "matches nothing; omit the filter instead")
    def attr(v):
        # XML attribute escaping (&, <, >, ", ' and the whitespace ElementTree also
        # escapes); string assembly replaces ElementTree so this file imports no
        # XML parser for building.
        return (html.escape(str(v), quote=True)
                .replace("\n", "&#10;").replace("\r", "&#13;").replace("\t", "&#09;"))
    parts = ['<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE Query>'
             '<Query virtualSchemaName="default" formatter="TSV" header="0" uniqueRows="1" '
             'datasetConfigVersion="0.6" completionStamp="1">'
             f'<Dataset name="{attr(dataset)}" interface="default">']
    for name, value in (filters or {}).items():
        flag = value if isinstance(value, bool) else None
        if isinstance(value, str) and value.strip().lower() in ("only", "included", "excluded"):
            flag = value.strip().lower() != "excluded"
        if flag is not None:
            parts.append(f'<Filter name="{attr(name)}" excluded="{"0" if flag else "1"}" />')
            continue
        if isinstance(value, (list, tuple)):
            value = ",".join(str(v) for v in value)
        parts.append(f'<Filter name="{attr(name)}" value="{attr(value)}" />')
    for attribute in attributes:
        parts.append(f'<Attribute name="{attr(attribute)}" />')
    parts.append("</Dataset></Query>")
    return "".join(parts)


def biomart_queries(dataset, attributes, filters):
    """The <Query> documents for one call: one, unless it is longer than
    BIOMART_MAX_QUERY_CHARS and splitting a filter's list can bring it under that.
    Then the longest list is halved until each query fits."""
    xml = biomart_query_xml(dataset, attributes, filters)
    lists = [name for name, value in (filters or {}).items()
             if isinstance(value, (list, tuple)) and len(value) > 1]
    if len(xml) <= BIOMART_MAX_QUERY_CHARS or not lists:
        return [xml]
    shortest = {**filters, **{name: list(filters[name])[:1] for name in lists}}
    if len(biomart_query_xml(dataset, attributes, shortest)) > BIOMART_MAX_QUERY_CHARS:
        return [xml]  # the rest of the query is what is long, so parts can't help
    name = max(lists, key=lambda k: len(filters[k]))
    values = list(filters[name])
    half = len(values) // 2
    return [query for part in (values[:half], values[half:])
            for query in biomart_queries(dataset, attributes, {**filters, name: part})]


def biomart_parse_tsv(body, n_cols):
    """Split the query TSV into rows of n_cols strings; raise RuntimeError on
    a line with a different column count."""
    rows = []
    for line in body.replace("\r\n", "\n").split("\n"):
        if line == "":
            continue
        fields = line.split("\t")
        if len(fields) != n_cols:
            raise RuntimeError(f"malformed TSV line: expected {n_cols} columns, got "
                               f"{len(fields)}: {line[:200]!r}")
        rows.append(fields)
    return rows


def biomart_write(rows, columns, out_path, dataset, xml):
    """Write a header row plus rows as TSV to out_path, default
    ./biomart/{dataset}.{hash}.tsv (hash of the query XML, so the same query
    rewrites the same file); return (abspath, size_bytes)."""
    digest = hashlib.sha1(xml.encode("utf-8")).hexdigest()[:10]
    path = out_path or os.path.join("biomart", f"{biomart_check_dataset(dataset)}.{digest}.tsv")
    if os.path.dirname(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
    text = "\t".join(columns) + "\n" + "".join("\t".join(row) + "\n" for row in rows)
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)
    return os.path.abspath(path), len(text.encode("utf-8"))


def list_marts():
    """Marts from the registry XML (?type=registry), sorted by name. Returns
    [{name, display_name}]; display_name carries the Ensembl release, for
    example "Ensembl Genes 115"."""
    text = biomart_fetch(params={"type": "registry"})
    # The registry is a flat list of <MartURLLocation .../> elements, read by
    # regular expression so that this file loads no stdlib XML parser (defusedxml
    # is not in the analysis environment). Without the "<" in the first class and
    # the lookbehind, time grows with the square of a malformed reply's length.
    marts = []
    for element in re.finditer(r"<MartURLLocation\b([^<>]*)>", text):
        attrs = {key: html.unescape(dq or sq)
                 for key, dq, sq in re.findall(r'(?<![\w:.-])([\w:.-]+)\s*=\s*(?:"([^"]*)"|\'([^\']*)\')',
                                               element.group(1))}
        marts.append({"name": attrs.get("name"), "display_name": attrs.get("displayName")})
    return sorted(marts, key=lambda m: m["name"] or "")


def list_datasets(mart="ENSEMBL_MART_ENSEMBL"):
    """Datasets of one mart (?type=datasets&mart=...), sorted by name.
    Returns [{name, display_name}]; raises LookupError when the reply holds
    no dataset rows, which is what an unknown mart name produces."""
    text = biomart_fetch(params={"type": "datasets", "mart": mart})
    datasets = []
    for line in text.replace("\r\n", "\n").split("\n"):
        fields = line.split("\t")
        if len(fields) >= 3 and fields[0].strip() == "TableSet":
            datasets.append({"name": fields[1], "display_name": fields[2]})
    if not datasets:
        raise LookupError(f"BioMart listed no datasets for mart {mart!r}")
    return sorted(datasets, key=lambda d: d["name"])


def list_all_attributes(dataset, page=None, *, mart=None):
    """Every attribute of a dataset (?type=attributes&dataset=...), sorted by
    (name, page); pass page to keep one attribute page. Returns [{name,
    display_name, description, page}]; the same name can appear on several
    pages. The keyword mart is accepted for continuity and not used."""
    attributes = []
    for fields in biomart_metadata("attributes", dataset):
        if len(fields) < 4:
            raise RuntimeError(f"malformed attributes line: {fields!r}"[:240])
        record = {"name": fields[0], "display_name": fields[1],
                  "description": fields[2], "page": fields[3]}
        if page is None or record["page"] == page:
            attributes.append(record)
    if not attributes:
        raise LookupError(f"BioMart listed no attributes for dataset {dataset!r}"
                          + (f" page {page!r}" if page else ""))
    return sorted(attributes, key=lambda a: (a["name"], a["page"]))


def list_common_attributes(dataset, *, mart=None):
    """The 18 gene-mart staples in BIOMART_COMMON_ATTRIBUTES (identifiers,
    symbol, biotype, description, coordinates) that this dataset has, in
    that order, one row per name. Returns [{name, display_name, description,
    page}]; species-specific names such as hgnc_symbol are absent outside
    human."""
    chosen = {}
    for record in list_all_attributes(dataset):
        name = record["name"]
        if name in BIOMART_COMMON_ATTRIBUTES and (name not in chosen
                                                  or record["page"] == "feature_page"):
            chosen[name] = record
    return [chosen[name] for name in BIOMART_COMMON_ATTRIBUTES if name in chosen]


def list_filters(dataset, *, mart=None):
    """Every filter of a dataset (?type=filters&dataset=...), sorted by name.
    Returns [{name, display_name, type, description}]; type is BioMart's
    (text, list, boolean, id_list, ...). mart is accepted and not used."""
    filters = []
    for fields in biomart_metadata("filters", dataset):
        if len(fields) < 7:
            raise RuntimeError(f"malformed filters line: {fields!r}"[:240])
        filters.append({"name": fields[0], "display_name": fields[1],
                        "type": fields[5], "description": fields[3]})
    if not filters:
        raise LookupError(f"BioMart listed no filters for dataset {dataset!r}")
    return sorted(filters, key=lambda f: f["name"])


def get_data(dataset, attributes, filters=None, out_path=None, inline_limit=10000, *,
             mart=None):
    """Run one BioMart query, sent in parts when a filter's list is too long
    for one request (biomart_queries): attributes is a list of attribute names,
    filters a dict of filter name -> value (see biomart_query_xml for value
    forms). BioMart has no row limit or paging, so an unfiltered query
    returns the whole dataset. Up to inline_limit rows come back as a pandas
    DataFrame of strings with the attribute names as columns, a sequence
    moved to the front; more rows, or any result when out_path is given, are written as TSV (default
    ./biomart/{dataset}.{hash}.tsv) and {path, num_rows, columns,
    size_bytes} is returned instead. mart is accepted and not used."""
    attributes = [attributes] if isinstance(attributes, str) else list(attributes)
    if not attributes:
        raise ValueError("pass at least one attribute name")
    # BioMart sends a sequence as the first column, wherever it stands in the query.
    attributes.sort(key=lambda name: name not in BIOMART_SEQUENCES)
    queries = biomart_queries(dataset, attributes, filters)
    rows = []
    for query in queries:
        rows += biomart_parse_tsv(biomart_fetch(query=query), len(attributes))
    if len(queries) > 1:   # BioMart drops duplicate rows within one query, not across our parts
        rows = [list(row) for row in dict.fromkeys(map(tuple, rows))]
    xml = "".join(queries)
    if out_path is None and (inline_limit is None or len(rows) <= inline_limit):
        import pandas
        return pandas.DataFrame(rows, columns=attributes, dtype=str)
    path, size = biomart_write(rows, attributes, out_path, str(dataset), xml)
    return {"path": path, "num_rows": len(rows), "columns": attributes, "size_bytes": size}


def biomart_translation_table(dataset, from_attr, to_attr):
    """The dataset's whole two-column table [from_attr, to_attr] as {source:
    (values in sorted order,)}, rows with a blank cell dropped, from one
    unfiltered query. Gene IDs on alternate haplotypes and patches come after
    the others, which takes chromosome_name as a third column; a reply over
    BIOMART_MAX_BYTES raises RuntimeError. The last BIOMART_TRANSLATIONS_KEPT tables stay in BIOMART_TRANSLATIONS, so
    repeated translations between one pair of attributes cost one request;
    the returned dict is that cached object and must not be modified."""
    key = (biomart_check_dataset(dataset), str(from_attr), str(to_attr))
    values = BIOMART_TRANSLATIONS.pop(key, None)
    if values is None:
        columns = [key[1], key[2]]
        if (key[0].endswith("_gene_ensembl") and key[1] != "chromosome_name"
                and key[2] in ("ensembl_gene_id", "ensembl_gene_id_version")):
            columns.append("chromosome_name")
        xml = biomart_query_xml(dataset, columns)
        rows = biomart_parse_tsv(biomart_fetch(query=xml), len(columns))
        values = {}
        for _, source, value in sorted((bool(BIOMART_COPY_RE.match("".join(r[2:]))),
                                        r[0].strip(), r[1].strip()) for r in rows):
            if source and value and value not in values.setdefault(source, []):
                values[source].append(value)
        values = {source: tuple(found) for source, found in values.items()}
        while len(BIOMART_TRANSLATIONS) >= BIOMART_TRANSLATIONS_KEPT:
            BIOMART_TRANSLATIONS.pop(next(iter(BIOMART_TRANSLATIONS)))   # least recently used
    BIOMART_TRANSLATIONS[key] = values
    return values


def batch_translate(dataset, from_attr, to_attr, targets, *, mart=None):
    """Translate identifiers through the dataset's whole two-column table
    [from_attr, to_attr] (biomart_translation_table: fetched once, then
    reused), matching the targets locally, exactly and case-sensitively. A
    source can map to several values: translations keeps the first in sorted
    order (gene IDs on alternate haplotypes and patches come last) and multiple
    lists them all. Returns {translations: {target: value}, not_found: [targets
    with no value], found_count, not_found_count, multiple: {target: [values]}}. mart is accepted and not used."""
    wanted = [targets] if isinstance(targets, str) else [str(t) for t in targets]
    wanted = list(dict.fromkeys(wanted))
    values = biomart_translation_table(dataset, from_attr, to_attr)
    translations = {t: values[t][0] for t in wanted if t in values}
    not_found = [t for t in wanted if t not in values]
    return {"translations": translations, "not_found": not_found,
            "found_count": len(translations), "not_found_count": len(not_found),
            "multiple": {t: list(values[t]) for t in translations if len(values[t]) > 1}}


def get_translation(dataset, from_attr, to_attr, target, *, mart=None):
    """Translate one identifier (see batch_translate); returns the value as
    a string, the first that batch_translate lists when BioMart has several, and
    raises LookupError when it has none."""
    result = batch_translate(dataset, from_attr, to_attr, [target])
    if result["not_found"]:
        raise LookupError(f"BioMart returned no {to_attr} for {from_attr}={target!r} "
                          f"in {dataset}")
    return result["translations"][str(target)]

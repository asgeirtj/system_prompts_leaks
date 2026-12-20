"""HTTP bindings for this skill: Human Protein Atlas gene records and search,
asked at the Atlas's release 25 address. Standard library only. Every request
goes through HPA, made from the skill's own copy of client.py, which kernel.py
loads by its path before this file: it paces, retries and sends only to the
sites that client.json and the egress folder beside it declare. There are two:
the release 25 address, which every request is asked of, and the Atlas's main
site, which is reached only when the first answers with a redirect there; the
client follows such a redirect and one to no other host. kernel.py imports the
two public operations (get_protein_atlas_gene, search_protein_atlas); every
other name here is internal."""

import re

from human_protein_atlas_skill_client import Client, Joined

# The sites' hosts, pace, timeout and tries are data: client.json, beside client.py.
HPA = Client("Human Protein Atlas release 25")


def _reject_blank(**named):
    """The blank-input guard: a provided but blank string,
    or a blank entry in a list, never reaches an upstream."""
    bad = []
    for name, value in named.items():
        if isinstance(value, str) and not value.strip():
            bad.append(name)
        elif isinstance(value, (list, tuple)):
            bad.extend(f"{name}[{i}]" for i, v in enumerate(value)
                       if isinstance(v, str) and not v.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


# ------------------------------------------------------- Human Protein Atlas

ENSG_RE = re.compile(r"^ENSG\d{11}$")
DEFAULT_SEARCH_COLUMNS = "g,gs,eg,gd,up,chr,chrp,scl"
RESOLVE_COLUMNS = "g,gs,eg"
PROGNOSTICS_PREFIX = "Cancer prognostics - "
# Grouped summary subset: every name is a literal key of HPA's per-gene JSON
# (checked against release 25.1 in June 2026).
SUMMARY_FIELDS = (
    ("identity", (
        "Gene", "Gene synonym", "Ensembl", "Gene description", "Uniprot",
        "Chromosome", "Position", "Protein class", "Biological process",
        "Molecular function", "Disease involvement", "Evidence",
        "HPA evidence", "UniProt evidence", "NeXtProt evidence")),
    ("tissue_expression", (
        "RNA tissue specificity", "RNA tissue distribution",
        "RNA tissue specificity score", "RNA tissue specific nTPM",
        "RNA tissue cell type enrichment", "Tissue expression cluster",
        "Protein tissue specificity", "Protein tissue distribution",
        "Protein tissue specificity score", "Protein tissue specific Intensity")),
    ("single_cell_expression", (
        "RNA single cell type specificity", "RNA single cell type distribution",
        "RNA single cell type specificity score",
        "RNA single cell type specific nCPM", "Single cell expression cluster")),
    ("blood_expression", (
        "RNA blood cell specificity", "RNA blood cell distribution",
        "RNA blood cell specificity score", "RNA blood cell specific nTPM",
        "RNA blood lineage specificity", "RNA blood lineage distribution",
        "RNA blood lineage specific nTPM", "Blood expression cluster",
        "Blood concentration - Conc. blood IM [pg/L]",
        "Blood concentration - Conc. blood MS [pg/L]")),
    ("brain_expression", (
        "RNA brain regional specificity", "RNA brain regional distribution",
        "RNA brain regional specificity score",
        "RNA brain regional specific nTPM", "Brain expression cluster")),
    ("cancer_expression", (
        "RNA cancer specificity", "RNA cancer distribution",
        "RNA cancer specificity score", "RNA cancer specific pTPM")),
    ("subcellular", (
        "Subcellular location", "Subcellular main location",
        "Subcellular additional location", "Reliability (IF)",
        "Secretome location", "Secretome function",
        "CCD Protein", "CCD Transcript")),
    ("antibody", (
        "Antibody", "Antibody RRID", "Reliability (IH)",
        "Reliability (Mouse Brain)", "Reliability (IF)")),
)


def _hpa_search_download(query, columns):
    # columns is a comma-separated list of codes: one value, its commas left bare, as the site's
    # declared request writes it.
    resp = HPA.send("GET", "/api/search_download.php",
                    query={"search": query, "format": "json",
                           "columns": Joined(columns.split(",")), "compress": "no"})
    obj = resp.json()
    if not isinstance(obj, list):
        raise RuntimeError(f"expected a JSON array from {resp.shown}")
    return obj


def _hpa_resolve_symbol(symbol):
    """A gene symbol or synonym to its Ensembl gene id through search_download
    (columns g,gs,eg): exact case-insensitive match on Gene, else on Gene
    synonym; the match must be unique."""
    rows = _hpa_search_download(symbol, RESOLVE_COLUMNS)
    want = symbol.upper()
    exact = [r for r in rows
             if str(r.get("Gene", "")).upper() == want and r.get("Ensembl")]
    if not exact:
        exact = []
        for r in rows:
            synonyms = r.get("Gene synonym") or []
            if isinstance(synonyms, str):
                synonyms = [synonyms]
            if r.get("Ensembl") and any(str(s).upper() == want for s in synonyms):
                exact.append(r)
    ensgs = sorted({r["Ensembl"] for r in exact})
    if not ensgs:
        raise LookupError(f"no HPA gene with symbol or synonym {symbol!r}")
    if len(ensgs) > 1:
        candidates = [(r.get("Gene"), r["Ensembl"]) for r in exact]
        raise LookupError(f"symbol {symbol!r} matches multiple genes: {repr(candidates)[:300]}")
    return ensgs[0]


def _hpa_levels(value):
    """A "specific nTPM" field (or nCPM, pTPM, Intensity) with the levels that came as text made numbers."""
    if not isinstance(value, dict):
        return value
    levels = {}
    for name, level in value.items():
        try:
            levels[name] = float(level)
        except (TypeError, ValueError):
            levels[name] = level
    return levels


def _hpa_summary(record):
    """Group the stable subset of a per-gene record into sections. Keys absent
    from the record are omitted, present-but-null values kept, expression levels
    made numbers; the per-cancer "Cancer prognostics - <cancer>" keys fold into
    pathology.prognostics."""
    summary = {}
    for section, names in SUMMARY_FIELDS:
        summary[section] = {k: _hpa_levels(record[k]) if " specific " in k else record[k]
                            for k in names if k in record}
    summary["pathology"] = {"prognostics": {
        k[len(PROGNOSTICS_PREFIX):]: v
        for k, v in record.items() if k.startswith(PROGNOSTICS_PREFIX)}}
    return summary


def get_protein_atlas_gene(gene, full=False):
    """Human Protein Atlas per-gene record (release 25 address; an answer that
    came by its redirect to the main site may be of a later release) for an
    Ensembl gene id ("ENSG00000141510") or a gene symbol ("TP53"). A symbol is
    resolved by exact match on Gene, then on Gene synonym, through
    /api/search_download.php; an unknown or ambiguous symbol raises
    LookupError naming the candidates. Then GET /{ENSG}.json. full=False
    returns the grouped summary {identity, tissue_expression,
    single_cell_expression, blood_expression, brain_expression,
    cancer_expression, subcellular, antibody, pathology: {prognostics:
    {cancer: value}}} keyed by HPA's own field names (SUMMARY_FIELDS);
    full=True returns HPA's complete record of about 119 keys."""
    _reject_blank(gene=gene)
    gene = str(gene).strip()
    ensg = gene if ENSG_RE.match(gene) else _hpa_resolve_symbol(gene)
    resp = HPA.send("GET", "/{ensg}.json", path={"ensg": ensg}, ok=(200, 404))
    if resp.status == 404:
        raise LookupError(f"404 Not Found: {resp.shown}")
    record = resp.json()
    if not isinstance(record, dict):
        raise RuntimeError(f"expected a JSON object from {resp.shown}")
    return record if full else _hpa_summary(record)


def search_protein_atlas(query, columns=DEFAULT_SEARCH_COLUMNS):
    """Column-selected search over the Human Protein Atlas: GET
    /api/search_download.php?search=&format=json&columns=&compress=no.
    query is free text (a symbol, a description keyword); columns is a
    comma-separated list of HPA's column codes: g Gene, gs Gene synonym,
    eg Ensembl, gd Gene description, up Uniprot, chr Chromosome,
    chrp Position, scl Subcellular location, scml Subcellular main location,
    ab Antibody, pc Protein class, pe Evidence, di Disease involvement.
    Returns {query, columns, n_rows, rows}: HPA's rows unchanged, keyed by
    its column names for the codes passed (Gene, Gene synonym, Ensembl, ...)."""
    if not isinstance(query, str) or not query.strip():
        raise ValueError("query must be non-empty")
    _reject_blank(columns=columns)
    rows = _hpa_search_download(query, columns)
    return {"query": query, "columns": columns, "n_rows": len(rows), "rows": rows}

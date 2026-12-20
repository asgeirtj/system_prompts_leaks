"""HTTP bindings for this skill: curated associations, studies,
traits and variants from the NHGRI-EBI GWAS Catalog (REST API v2). Standard
library only; GET and JSON only. Every request goes through GWAS, made from
the skill's own copy of client.py, which kernel.py loads by its path before
this file: it paces, retries and sends only to the site that client.json and
the egress folder beside it declare. kernel.py imports the seven public
operations (gwas_associations_for_variant, gwas_associations_for_gene,
gwas_associations_for_trait, gwas_search_traits, gwas_search_studies,
gwas_get_study, gwas_get_variant); every other name here is internal."""

import unicodedata

from gwas_catalog_skill_client import Client, ClientError

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
GWAS = Client("GWAS Catalog")
# What the two look-ups by id hand GWAS.send: JSON is asked for; a 404 comes back for _gwas_record to read.
GWAS_RECORD = {"headers": {"Accept": "application/json"}, "ok": (200, 404)}


# ----------------------------------------------------------------- arguments

def _reject_blank(**named):
    """A provided but blank string argument never reaches an upstream, where an
    empty filter would widen the query."""
    bad = [name for name, value in named.items()
           if isinstance(value, str) and not value.strip()]
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


def _cap(name, value):
    """The output cap as an int; anything below 1 is refused before a request."""
    try:
        cap = int(value)
    except (TypeError, ValueError):
        raise ValueError(f"{name} must be an integer >= 1") from None
    if cap < 1:
        raise ValueError(f"{name} must be >= 1")
    return cap


def _trait_id(efo_id):
    """The catalog's form of a trait ID: EFO:0000305 becomes EFO_0000305."""
    text = str(efo_id).strip()
    return text if "/" in text else text.replace(":", "_")  # a term's web address is left as it is


def _plain_letters(text):
    """text with accents dropped, and with curly apostrophes, hyphens, en dashes and no-break spaces
    in their ASCII forms: the skill's egress file lists only ASCII for a trait search."""
    text = text.translate({0x2018: "'", 0x2019: "'", 0x2010: "-", 0x2011: "-", 0x2013: "-", 0xA0: " "})
    return "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))


# -------------------------------------------------------------- GWAS Catalog

GWAS_PAGE_SIZE = 500
GWAS_MAX_PAGES = 8  # paged requests per call, so one call returns at most 4,000 rows
# Filter names the v2 API honours per route (verified June 2026); it ignores
# any other parameter without an error, so no other name is ever sent.
ALLOWED_FILTERS = {
    "/associations": ("rs_id", "mapped_gene", "efo_id", "efo_trait"),
    "/studies": ("efo_id", "efo_trait", "pubmed_id"),
    "/efo-traits": ("trait",),
}
# Routes whose filters are identifiers or exact labels: a filtered total near
# the whole table proves the filter was ignored. /efo-traits is a substring
# search, where a broad query may match nearly everything, so it is exempt.
WHOLE_TABLE_GUARDED = ("/associations", "/studies")
WHOLE_TABLE_FRACTION = 0.9
# What stands in for a guarded table's size when the probe gives none: a floor set well under its real
# size, so that an ignored filter still trips the check.
TABLE_SIZE_FLOOR = {"/associations": 1_000_000, "/studies": 90_000}
_ROUTE_TOTALS = {}  # path -> unfiltered totalElements, probed once per process


def _associations_page(query):
    return GWAS.get_json("/gwas/rest/api/v2/associations", query=query)


def _studies_page(query):
    return GWAS.get_json("/gwas/rest/api/v2/studies", query=query)


def _efo_traits_page(query):
    return GWAS.get_json("/gwas/rest/api/v2/efo-traits", query=query)


# One page of a paged route, by the route's short name in ALLOWED_FILTERS and in the messages.
GWAS_PAGES = {"/associations": _associations_page, "/studies": _studies_page,
              "/efo-traits": _efo_traits_page}


def _gwas_record(response):
    """One record's parsed JSON, or None for the 404 that GWAS_RECORD lets through."""
    return None if response.status == 404 else response.json()


def _route_total(path):
    """Unfiltered size of a guarded route's table, from a one-row probe cached
    per process. Returns the route's floor, uncached, when the probe fails or
    has no positive totalElements, so that the search goes on, its filter is
    still checked, and the next search asks again."""
    if path not in _ROUTE_TOTALS:
        try:
            payload = GWAS_PAGES[path]({"size": 1, "page": 0})
        except ClientError:
            return TABLE_SIZE_FLOOR[path]
        page = (payload.get("page") if isinstance(payload, dict) else None) or {}
        total = page.get("totalElements", 0)
        if not isinstance(total, int) or isinstance(total, bool) or total <= 0:
            return TABLE_SIZE_FLOOR[path]
        _ROUTE_TOTALS[path] = total
    return _ROUTE_TOTALS[path]


def _gwas_walk(path, embed_key, params, max_records, sort=None):
    """Walk a paged v2 route; returns (rows, api_total, truncated). The request
    size is constant across the walk because page indexes pages of that size.
    On a guarded route a filtered total of at least 0.9 of the unfiltered
    table raises instead of returning the table's top rows as matches. A
    completed walk is verified against the API's own total."""
    max_records = _cap("max_records", max_records)
    allowed = ALLOWED_FILTERS.get(path, ())
    unknown = sorted(set(params) - set(allowed))
    if unknown:
        raise ValueError(f"filter(s) {unknown} are not on the verified list for {path} "
                         f"({list(allowed)}); the v2 API ignores unknown parameters")
    size = min(GWAS_PAGE_SIZE, max_records)
    rows = []
    api_total = 0
    page = 0
    while True:
        query = dict(params)
        query.update({"size": size, "page": page})
        if sort:
            query.update(sort)
        payload = GWAS_PAGES[path](query)
        if not isinstance(payload, dict):
            raise RuntimeError(f"unexpected {path} response: {str(payload)[:200]!r}")
        api_total = (payload.get("page") or {}).get("totalElements", 0)
        if not isinstance(api_total, int) or isinstance(api_total, bool):
            api_total = 0
        if page == 0 and params and path in WHOLE_TABLE_GUARDED:
            table = _route_total(path)
            if api_total >= WHOLE_TABLE_FRACTION * table:
                seen = (f"nearly the whole table ({table}), so" if path in _ROUTE_TOTALS else
                        f"at least nine tenths of the table's known minimum size ({table}; its "
                        "size today could not be read), which most likely means")
                raise RuntimeError(
                    f"{path} {params}: the filtered total ({api_total}) is {seen} the API "
                    "ignored the filter; refusing to return unrelated rows as matches")
        batch = (payload.get("_embedded") or {}).get(embed_key) or []
        rows.extend(batch)
        if len(rows) >= min(api_total, max_records):
            break
        if not batch:
            raise RuntimeError(f"{path} {params}: walked {len(rows)} rows but the "
                               f"API reports totalElements={api_total}")
        if page >= GWAS_MAX_PAGES - 1:
            break
        page += 1
    kept = rows[:max_records]
    truncated = api_total > len(kept)
    if not truncated and len(kept) != api_total:
        raise RuntimeError(f"{path} {params}: walked {len(kept)} rows but the API "
                           f"reports totalElements={api_total}")
    return kept, api_total, truncated


def _trait_list(traits):
    return [{"efo_id": t.get("efo_id"), "efo_trait": t.get("efo_trait")}
            for t in (traits or []) if isinstance(t, dict)]


def _association_row(rec):
    """Lean association row: statistics, traits, and the study and variant
    anchors; "-" placeholders for beta and range become None."""
    return {
        "association_id": rec.get("association_id"),
        "p_value": rec.get("p_value"),
        "pvalue_mantissa": rec.get("pvalue_mantissa"),
        "pvalue_exponent": rec.get("pvalue_exponent"),
        "pvalue_description": rec.get("pvalue_description") or None,
        "or_value": rec.get("or_per_copy_num"),
        "beta": None if rec.get("beta") in (None, "-") else rec.get("beta"),
        "ci_lower": rec.get("ci_lower"),
        "ci_upper": rec.get("ci_upper"),
        "range": None if rec.get("range") in (None, "-") else rec.get("range"),
        "risk_frequency": rec.get("risk_frequency"),
        "snp_effect_alleles": rec.get("snp_effect_allele") or [],
        "rs_ids": [a.get("rs_id") for a in rec.get("snp_allele") or []
                   if isinstance(a, dict)],
        "locations": rec.get("locations") or [],
        "mapped_genes": rec.get("mapped_genes") or [],
        "efo_traits": _trait_list(rec.get("efo_traits")),
        "bg_efo_traits": _trait_list(rec.get("bg_efo_traits")),
        "reported_trait": rec.get("reported_trait") or [],
        "multi_snp_haplotype": rec.get("multi_snp_haplotype"),
        "snp_interaction": rec.get("snp_interaction"),
        "study_accession_id": rec.get("accession_id"),
        "pubmed_id": rec.get("pubmed_id"),
        "first_author": rec.get("first_author"),
    }


def _study_row(rec):
    return {
        "accession_id": rec.get("accession_id"),
        "disease_trait": rec.get("disease_trait"),
        "efo_traits": _trait_list(rec.get("efo_traits")),
        "bg_efo_traits": _trait_list(rec.get("bg_efo_traits")),
        "pubmed_id": rec.get("pubmed_id"),
        "initial_sample_size": rec.get("initial_sample_size"),
        "replication_sample_size": rec.get("replication_sample_size"),
        "discovery_ancestry": rec.get("discovery_ancestry") or [],
        "replication_ancestry": rec.get("replication_ancestry") or [],
        "genotyping_technologies": rec.get("genotyping_technologies") or [],
        "platforms": rec.get("platforms"),
        "cohort": rec.get("cohort") or [],
        "full_summary_stats_available": rec.get("full_summary_stats_available"),
        "imputed": rec.get("imputed"),
        "gxe": rec.get("gxe"),
    }


def _snp_row(rec):
    return {
        "rs_id": rec.get("rs_id"),
        "merged": rec.get("merged"),
        "functional_class": rec.get("functional_class"),
        "most_severe_consequence": rec.get("most_severe_consequence"),
        "alleles": rec.get("alleles"),
        "mapped_genes": rec.get("mapped_genes") or [],
        "locations": [{"chromosome": loc.get("chromosome_name"),
                       "position": loc.get("chromosome_position"),
                       "region": (loc.get("region") or {}).get("name")}
                      for loc in rec.get("locations") or [] if isinstance(loc, dict)],
        "last_update_date": rec.get("last_update_date"),
    }


def _efo_trait_row(rec):
    return {"efo_id": rec.get("efo_id"), "efo_trait": rec.get("efo_trait"),
            "uri": rec.get("uri")}


def _gwas_associations(filters, max_records):
    rows, total, truncated = _gwas_walk("/associations", "associations", filters,
                                        max_records,
                                        sort={"sort": "p_value", "direction": "asc"})
    return {"api_total": total, "returned": len(rows), "truncated": truncated,
            "associations": [_association_row(r) for r in rows if isinstance(r, dict)]}


def gwas_associations_for_variant(rs_id, max_records=500):
    """GWAS Catalog associations reported for one rsID, most significant first
    (server-sorted by p_value ascending, so a capped result is the top-signal
    prefix). Returns {rs_id, api_total (the catalog's own count), returned,
    truncated, associations: [{association_id, p_value, pvalue_mantissa,
    pvalue_exponent, pvalue_description, or_value, beta, ci_lower, ci_upper,
    range, risk_frequency, snp_effect_alleles, rs_ids, locations,
    mapped_genes, efo_traits [{efo_id, efo_trait}], bg_efo_traits,
    reported_trait, multi_snp_haplotype, snp_interaction, study_accession_id,
    pubmed_id, first_author}]}. A merged or retired rsID, or an unknown one,
    gives api_total 0 rather than an error; p_value 0.0 is underflow, so read
    pvalue_mantissa and pvalue_exponent."""
    _reject_blank(rs_id=rs_id)
    rid = str(rs_id).strip()
    return {"rs_id": rid, **_gwas_associations({"rs_id": rid}, max_records)}


def gwas_associations_for_gene(gene_symbol, max_records=500):
    """GWAS Catalog associations whose variants the catalog maps to a gene
    (its own Ensembl-based mapping, which assigns intergenic variants to
    flanking genes), most significant first. The symbol is matched exactly and
    case-sensitively upstream, so pass the HGNC symbol in capitals; an unknown
    symbol gives api_total 0. Returns {gene_symbol, api_total, returned,
    truncated, associations} with gwas_associations_for_variant's rows."""
    _reject_blank(gene_symbol=gene_symbol)
    symbol = str(gene_symbol).strip()
    return {"gene_symbol": symbol,
            **_gwas_associations({"mapped_gene": symbol}, max_records)}


def gwas_associations_for_trait(efo_id=None, efo_trait=None, max_records=500):
    """GWAS Catalog associations annotated to one trait, most significant first.
    Pass exactly one of efo_id, the catalog's short form such as MONDO_0005010,
    EFO_0004340 or HP_0003124 (many historical EFO ids were migrated to MONDO
    or HP terms, so take the current id from gwas_search_traits), or efo_trait,
    the exact trait label. A blank string counts as not given. An unknown id
    or label gives api_total 0. Returns {efo_id or efo_trait, api_total,
    returned, truncated, associations}."""
    eid = "" if efo_id is None else _trait_id(efo_id)
    label = "" if efo_trait is None else str(efo_trait).strip()
    if bool(eid) == bool(label):
        raise ValueError("pass exactly one of efo_id / efo_trait")
    filters = {"efo_id": eid} if eid else {"efo_trait": label}
    return {**filters, **_gwas_associations(filters, max_records)}


def gwas_search_traits(query, max_records=500):
    """Search the GWAS Catalog's trait annotations by case-insensitive label
    substring: the way to resolve a disease or phenotype name to the ids that
    gwas_associations_for_trait and gwas_search_studies take. Ids mix EFO_,
    MONDO_, HP_ and OBA_ prefixes. Accents are dropped and curly apostrophes
    sent as straight ones. Returns {query (in that form), api_total, returned,
    truncated, efo_traits: [{efo_id, efo_trait, uri}]} sorted by label."""
    q = _plain_letters(query).strip() if isinstance(query, str) else ""
    if not q:
        raise ValueError("query must be non-empty")
    rows, total, truncated = _gwas_walk("/efo-traits", "efo_traits", {"trait": q},
                                        max_records)
    out = [_efo_trait_row(r) for r in rows if isinstance(r, dict)]
    out.sort(key=lambda t: (t["efo_trait"] or "", t["efo_id"] or ""))
    return {"query": q, "api_total": total, "returned": len(out),
            "truncated": truncated, "efo_traits": out}


def gwas_search_studies(efo_id=None, efo_trait=None, pubmed_id=None, max_records=500):
    """Search GWAS Catalog studies by trait id (efo_id, as from
    gwas_search_traits), exact trait label (efo_trait) or PubMed id; at least
    one is required and several combine with AND. Returns {filters, api_total,
    returned, truncated, studies: [{accession_id (GCST...), disease_trait (as
    the authors reported it), efo_traits, bg_efo_traits, pubmed_id,
    initial_sample_size, replication_sample_size, discovery_ancestry,
    replication_ancestry, genotyping_technologies, platforms, cohort,
    full_summary_stats_available, imputed, gxe}]}."""
    if pubmed_id is not None:
        pubmed_id = str(pubmed_id)
    _reject_blank(efo_id=efo_id, efo_trait=efo_trait, pubmed_id=pubmed_id)
    filters = {}
    if efo_id:
        filters["efo_id"] = _trait_id(efo_id)
    if efo_trait:
        filters["efo_trait"] = str(efo_trait).strip()
    if pubmed_id:
        filters["pubmed_id"] = pubmed_id.strip()
    if not filters:
        raise ValueError("pass at least one of efo_id / efo_trait / pubmed_id")
    rows, total, truncated = _gwas_walk("/studies", "studies", filters, max_records)
    return {"filters": filters, "api_total": total, "returned": len(rows),
            "truncated": truncated,
            "studies": [_study_row(r) for r in rows if isinstance(r, dict)]}


def gwas_get_study(accession_id):
    """One GWAS Catalog study by GCST accession (the study_accession_id of an
    association row). Returns {found, accession_id, study}; study has
    gwas_search_studies' row keys and is None, with found False, when the
    catalog has no such accession."""
    _reject_blank(accession_id=accession_id)
    acc = str(accession_id).strip()
    rec = _gwas_record(GWAS.send("GET", "/gwas/rest/api/v2/studies/{accession_id}",
                                 path={"accession_id": acc}, **GWAS_RECORD))
    if not isinstance(rec, dict):
        return {"found": False, "accession_id": acc, "study": None}
    return {"found": True, "accession_id": acc, "study": _study_row(rec)}


def gwas_get_variant(rs_id):
    """One GWAS Catalog variant record by rsID, lighter than fetching its
    associations. Returns {found, rs_id, variant}; variant is {rs_id, merged
    (1 when the rsID was merged into another upstream), functional_class,
    most_severe_consequence, alleles, mapped_genes, locations [{chromosome,
    position, region}] on GRCh38, last_update_date}, or None with found False
    when the catalog has no such rsID."""
    _reject_blank(rs_id=rs_id)
    rid = str(rs_id).strip()
    rec = _gwas_record(GWAS.send("GET", "/gwas/rest/api/v2/single-nucleotide-polymorphisms/{rs_id}",
                                 path={"rs_id": rid}, **GWAS_RECORD))
    if not isinstance(rec, dict):
        return {"found": False, "rs_id": rid, "variant": None}
    return {"found": True, "rs_id": rid, "variant": _snp_row(rec)}

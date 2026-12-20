"""HTTP bindings for FinnGen: PheWAS results from the public PheWeb
portal of FinnGen release 12 (GRCh38). Standard library only; GET and JSON
only. Every request goes through FINNGEN, made from the skill's own copy of
client.py, which kernel.py loads by its path before this file: it paces,
retries and sends only to the site that client.json and the egress folder
beside it declare. kernel.py imports the four public operations
(finngen_variant, finngen_gene, finngen_list_phenotypes,
finngen_search_phenotypes); every other name here is internal. Each is the
human-genetics connector's phewas_ operation of the same suffix (finngen_gene
is phewas_finngen_gene) with the portal fixed to FinnGen and no instance
argument. They are named for the portal because biobank_japan.py has two
of the same operations for BioBank Japan, and one Python run loads both."""

import math

from finngen_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
FINNGEN = Client("FinnGen R12 PheWeb")
# What every request hands FINNGEN.send: JSON is asked for; a 404 comes back for _pheweb_answer to read.
FINNGEN_SEND = {"headers": {"Accept": "application/json"}, "ok": (200, 404)}


# ----------------------------------------------------------------- arguments

def _reject_blank(**named):
    """A provided but blank string argument never reaches an upstream, where an
    empty filter would widen the query (the connector's dispatch rule)."""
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


# ------------------------------------------------------------ PheWeb portals

# Public PheWeb instances. capabilities name the JSON routes each exposes:
# "variant" /api/variant/<id>, "gene" /api/gene_phenos/<gene>, "phenotypes"
# /api/phenos, "autocomplete" /api/autocomplete.
INSTANCES = {
    "finngen": {
        "label": "FinnGen R12",
        "genome_build": "GRCh38",
        "capabilities": ["variant", "gene", "phenotypes", "autocomplete"],
        "notes": "~500k Finnish biobank participants, 2470 endpoints; "
                 "variant IDs are chrom-pos-ref-alt on GRCh38.",
    },
}
SUGGESTIONS = 10  # the most matches a PheWeb portal's search sends, with no count of the rest
GNOMAD_KEYS = ("AF", "AF_fin", "AF_nfe", "AF_popmax", "filters", "rsid")


def _instance(instance):
    _reject_blank(instance=instance)
    key = str(instance).strip().lower()
    row = INSTANCES.get(key)
    if row is None:
        raise ValueError(f"unknown PheWeb instance {instance!r}; known: {sorted(INSTANCES)}")
    return key, row


def _require(key, row, capability):
    if capability not in row["capabilities"]:
        raise ValueError(f"instance {key!r} ({row['label']}) has no {capability!r} "
                         f"endpoint; capabilities: {list(row['capabilities'])}")


def _pheweb_answer(row, response, missing="such record"):
    """One answer's parsed JSON; LookupError, in the portal's name, for the 404
    that FINNGEN_SEND lets through."""
    if response.status == 404:
        raise LookupError(f"GET {response.shown} -> HTTP 404: {row['label']} has no {missing}")
    return response.json()


def _whole_url(url):
    """A match's url as a whole address on the site that client.json names,
    when the portal sends a path of its own; None for anything else."""
    if isinstance(url, str) and url.startswith("/") and not url.startswith("//"):
        try:
            return FINNGEN.address("/{+p}", path={"p": url[1:]})
        except ValueError:
            pass
    return None


def _normalize_variant(variant):
    """Accept chrom-pos-ref-alt with -, :, _ or / separators and an optional
    chr prefix; return the route form chrom-pos-ref-alt."""
    v = str(variant).strip().replace(":", "-").replace("_", "-").replace("/", "-")
    if v.lower().startswith("chr"):
        v = v[3:]
    parts = v.split("-")
    if len(parts) != 4 or not parts[1].isdigit():
        raise ValueError(f"variant {variant!r} is not chrom-pos-ref-alt "
                         "(e.g. 19-44908822-C-T)")
    return "-".join(parts)


def _significance(row):
    """Best available -log10 p of a PheWAS row: FinnGen's mlogp first, since its
    pval saturates at 5e-324 and cannot rank the strongest hits; classic
    PheWeb rows carry only pval, where 0 counts as infinite."""
    mlogp = row.get("mlogp")
    if isinstance(mlogp, (int, float)) and not isinstance(mlogp, bool):
        return float(mlogp)
    pval = row.get("pval")
    if not isinstance(pval, (int, float)) or isinstance(pval, bool):
        return None
    if pval <= 0.0:
        return math.inf
    return -math.log10(pval)


def _rank_key(row):
    """Most significant first; rows without a statistic last."""
    sig = _significance(row)
    return (sig is None, -sig if sig is not None else 0.0)


def _capped(rows, cap):
    return {"total": len(rows), "returned": min(len(rows), cap),
            "truncated": len(rows) > cap, "rows": rows[:cap]}


def _lean_gnomad(gnomad):
    if not isinstance(gnomad, dict):
        return gnomad
    lean = {k: gnomad[k] for k in GNOMAD_KEYS if k in gnomad}
    return lean or None


def _assoc_row(r):
    """One association row in the same keys for FinnGen's fork and classic
    PheWeb; fields an instance does not publish are None."""
    return {
        "phenocode": r.get("phenocode"),
        "phenostring": r.get("phenostring"),
        "category": r.get("category"),
        "pval": r.get("pval"),
        "mlogp": r.get("mlogp"),
        "beta": r.get("beta"),
        "sebeta": r.get("sebeta"),
        "af": r.get("af"),
        "maf": r.get("maf"),
        "maf_case": r.get("maf_case"),
        "maf_control": r.get("maf_control"),
        "n_cases": r.get("n_case", r.get("num_cases")),
        "n_controls": r.get("n_control", r.get("num_controls")),
        "n_samples": r.get("n_sample", r.get("num_samples")),
    }


def finngen_variant(variant, max_phenos=200):
    """PheWAS of one variant in FinnGen release 12 (GRCh38): its statistics
    against every phenotype, most significant first, capped at max_phenos.
    variant is chrom-pos-ref-alt on GRCh38 (19-44908822-C-T; : _ / separators
    and a chr prefix are accepted). Returns {instance, genome_build, variant
    (normalised to chrom-pos-ref-alt, as requested from the portal),
    variant_meta {chrom, pos, ref, alt, rsids, gnomad (AF, AF_fin, AF_nfe,
    AF_popmax, filters, rsid), nearest_genes (None)}, total,
    returned, truncated, phenotypes: [{phenocode, phenostring, category, pval,
    mlogp, beta, sebeta, af, maf, maf_case, maf_control, n_cases, n_controls,
    n_samples}]}. An unknown variant raises LookupError."""
    key, row = _instance("finngen")
    _reject_blank(variant=variant)
    cap = _cap("max_phenos", max_phenos)
    vid = _normalize_variant(variant)
    _require(key, row, "variant")
    payload = _pheweb_answer(
        row, FINNGEN.send("GET", "/api/variant/{variant}", path={"variant": vid}, **FINNGEN_SEND),
        missing=f"variant {vid!r} (ids are chrom-pos-ref-alt on {row['genome_build']})")
    if not isinstance(payload, dict):
        raise RuntimeError(f"unexpected /api/variant response: {str(payload)[:200]!r}")
    if "results" in payload:  # FinnGen's fork nests rows and a variant block
        raw_rows = payload.get("results") or []
        var = payload.get("variant") or {}
        annotation = var.get("annotation") or {}
        meta = {"chrom": str(var.get("chr", "")), "pos": var.get("pos"),
                "ref": var.get("ref"), "alt": var.get("alt"),
                "rsids": annotation.get("rsids"),
                "gnomad": _lean_gnomad(annotation.get("gnomad")),
                "nearest_genes": None}
    else:  # classic PheWeb: top-level variant fields and "phenos"
        raw_rows = payload.get("phenos") or []
        meta = {"chrom": str(payload.get("chrom", "")), "pos": payload.get("pos"),
                "ref": payload.get("ref"), "alt": payload.get("alt"),
                "rsids": payload.get("rsids") or None, "gnomad": None,
                "nearest_genes": payload.get("nearest_genes")}
    rows = sorted((_assoc_row(r) for r in raw_rows if isinstance(r, dict)), key=_rank_key)
    capped = _capped(rows, cap)
    return {"instance": key, "genome_build": row["genome_build"], "variant": vid,
            "variant_meta": meta, "total": capped["total"], "returned": capped["returned"],
            "truncated": capped["truncated"], "phenotypes": capped["rows"]}


def finngen_gene(gene_symbol, max_phenos=200):
    """Gene-level PheWAS from FinnGen release 12: for every endpoint, the best
    associated variant in the padded gene region, most significant first,
    capped at max_phenos. Returns {instance, genome_build, gene_symbol, region
    (the window searched, as the portal gives it, or None), total, returned,
    truncated, phenotypes} with finngen_variant's row keys plus variant {chrom, pos, ref,
    alt, varid, rsids}. Most rows are null results, since every endpoint
    reports its best variant; filter on pval or mlogp.
    An unknown symbol raises LookupError."""
    if gene_symbol is None:
        raise ValueError("gene_symbol must be non-empty: give a gene symbol such as 'PCSK9'")
    _reject_blank(gene_symbol=gene_symbol)
    cap = _cap("max_phenos", max_phenos)
    key, row = _instance("finngen")
    _require(key, row, "gene")
    gene = str(gene_symbol).strip()
    payload = _pheweb_answer(
        row, FINNGEN.send("GET", "/api/gene_phenos/{gene}", path={"gene": gene}, **FINNGEN_SEND),
        missing=f"gene {gene!r}")
    raw_rows = (payload.get("phenotypes") or []) if isinstance(payload, dict) else payload
    if not isinstance(raw_rows, list):
        raise RuntimeError(f"unexpected /api/gene_phenos response: {str(payload)[:200]!r}")
    rows = []
    for item in raw_rows:
        if not isinstance(item, dict):
            continue
        lean = _assoc_row(item.get("assoc") or {})
        var = item.get("variant") or {}
        lean["variant"] = {"chrom": str(var.get("chr", "")), "pos": var.get("pos"),
                           "ref": var.get("ref"), "alt": var.get("alt"),
                           "varid": var.get("varid"),
                           "rsids": (var.get("annotation") or {}).get("rsids")}
        rows.append(lean)
    rows.sort(key=_rank_key)
    capped = _capped(rows, cap)
    return {"instance": key, "genome_build": row["genome_build"], "gene_symbol": gene,
            "region": payload.get("region") if isinstance(payload, dict) else None,
            "total": capped["total"], "returned": capped["returned"],
            "truncated": capped["truncated"], "phenotypes": capped["rows"]}


def finngen_list_phenotypes(max_records=3000):
    """FinnGen's complete phenotype catalogue with case and control counts,
    sorted by phenocode. Returns {instance, total, returned, truncated,
    phenotypes: [{phenocode, phenostring, category, num_cases, num_controls,
    num_gw_significant}]}; the default cap exceeds FinnGen's roughly 2,500
    endpoints, so it returns them all."""
    key, row = _instance("finngen")
    cap = _cap("max_records", max_records)
    _require(key, row, "phenotypes")
    payload = _pheweb_answer(row, FINNGEN.send("GET", "/api/phenos", **FINNGEN_SEND))
    if not isinstance(payload, list):
        raise RuntimeError(f"unexpected /api/phenos response: {str(payload)[:200]!r}")
    rows = [{"phenocode": r.get("phenocode"), "phenostring": r.get("phenostring"),
             "category": r.get("category"), "num_cases": r.get("num_cases"),
             "num_controls": r.get("num_controls"),
             "num_gw_significant": r.get("num_gw_significant")}
            for r in payload if isinstance(r, dict)]
    rows.sort(key=lambda r: str(r.get("phenocode") or ""))
    capped = _capped(rows, cap)
    return {"instance": key, "total": capped["total"], "returned": capped["returned"],
            "truncated": capped["truncated"], "phenotypes": capped["rows"]}


def finngen_search_phenotypes(query, max_records=500):
    """Search FinnGen's phenotypes by name through its autocomplete route, the
    way to turn a disease name into a phenocode; some PheWeb instances also
    match gene names and rsIDs. The portal sends at most ten, so at ten
    truncated is True and total counts only those. Returns {instance, query,
    total, returned, truncated, matches: [{display, phenocode, url (None unless the portal
    sends a link, then a whole address)}]}."""
    if not isinstance(query, str) or not query.strip():
        raise ValueError("query must be non-empty")
    key, row = _instance("finngen")
    cap = _cap("max_records", max_records)
    _require(key, row, "autocomplete")
    q = query.strip()
    payload = _pheweb_answer(
        row, FINNGEN.send("GET", "/api/autocomplete", query={"query": q}, **FINNGEN_SEND))
    if not isinstance(payload, list):
        raise RuntimeError(f"unexpected /api/autocomplete response: {str(payload)[:200]!r}")
    rows = [{"display": r.get("display"), "phenocode": r.get("pheno") or r.get("value"),
             "url": _whole_url(r.get("url"))} for r in payload if isinstance(r, dict)]
    capped = _capped(rows, cap)
    return {"instance": key, "query": q, "total": capped["total"],
            "returned": capped["returned"],
            "truncated": capped["truncated"] or len(rows) >= SUGGESTIONS,
            "matches": capped["rows"]}

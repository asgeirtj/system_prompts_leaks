"""HTTP bindings for this skill: bulk-tissue gene expression and
eQTLs from the GTEx Portal API v2. Standard library only. Every request goes
through GTEX, made from the skill's own copy of client.py, which kernel.py
loads by its path before this file: it paces, retries and sends only to the
site that client.json and the egress folder beside it declare. kernel.py
imports the twelve public operations, whose names the skill's SKILL.md lists
(gtex_tissue_sites, gtex_dataset_info, gtex_sample_info, gtex_resolve_genes,
gtex_median_expression, gtex_expression_summary, gtex_gene_expression,
gtex_top_expressed_genes, gtex_eqtl_genes, gtex_single_tissue_eqtls,
gtex_multi_tissue_eqtls, gtex_calculate_eqtl); every other name here is
internal. Each operation returns a dictionary whose rows are GTEx's own JSON
objects with GTEx's camelCase keys."""

import json
import re

from gtex_portal_skill_client import Client, Repeated

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
GTEX = Client("GTEx Portal")
DEFAULT_DATASET = "gtex_v8"
# A release's gene IDs come from one GENCODE version.
GENCODE_OF_RELEASE = {"gtex_v8": "v26", "gtex_v10": "v39"}
PAGE_SIZE = 1000           # itemsPerPage on paged routes
MAX_LISTED = 60            # a proxy takes 64 name=value pairs, and a call adds up to 4 of its own
GTEX_LAST_PAGE = 999       # the last page number the declared-sites files take
_UNVERSIONED_ENSG = re.compile(r"^ENSG\d+$")


def _reject_blank(**named):
    """The blank-input guard: a provided but blank string,
    or a blank entry in a list, never reaches GTEx."""
    bad = []
    for name, value in named.items():
        if isinstance(value, str) and not value.strip():
            bad.append(name)
        elif isinstance(value, (list, tuple)):
            bad.extend(f"{name}[{i}]" for i, v in enumerate(value)
                       if isinstance(v, str) and not v.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


def _as_list(value):
    """None -> [], one string -> [that string], any other sequence -> a list;
    a bare string is one identifier, never a sequence of characters."""
    return [] if value is None else [value] if isinstance(value, str) else list(value)


def _tissue_sites_page(query):
    return GTEX.get_json("/api/v2/dataset/tissueSiteDetail", query=query)


def _samples_page(query):
    return GTEX.get_json("/api/v2/dataset/sample", query=query)


def _genes_page(query):
    return GTEX.get_json("/api/v2/reference/gene", query=query)


def _medians_page(query):
    return GTEX.get_json("/api/v2/expression/medianGeneExpression", query=query)


def _gene_expression_page(query):
    return GTEX.get_json("/api/v2/expression/geneExpression", query=query)


def _top_expressed_page(query):
    return GTEX.get_json("/api/v2/expression/topExpressedGene", query=query)


def _egenes_page(query):
    return GTEX.get_json("/api/v2/association/egene", query=query)


def _single_tissue_eqtls_page(query):
    return GTEX.get_json("/api/v2/association/singleTissueEqtl", query=query)


def _metasoft_page(query):
    return GTEX.get_json("/api/v2/association/metasoft", query=query)


# One page of a paged route, by the route's short name in _walk's message.
GTEX_PAGES = {"/dataset/tissueSiteDetail": _tissue_sites_page, "/dataset/sample": _samples_page,
              "/reference/gene": _genes_page,
              "/expression/medianGeneExpression": _medians_page,
              "/expression/geneExpression": _gene_expression_page,
              "/expression/topExpressedGene": _top_expressed_page,
              "/association/egene": _egenes_page,
              "/association/singleTissueEqtl": _single_tissue_eqtls_page,
              "/association/metasoft": _metasoft_page}


def _slices(values, size):
    return [values[i:i + size] for i in range(0, len(values), size)]


def _parts(first, second=()):
    """One call's lists as pairs of slices, each pair at most MAX_LISTED entries, which
    together ask for every entry of first with every entry of second. One pair when both
    fit in one request; otherwise the sizes that make the fewest requests."""
    first, second = list(first), list(second)
    if len(first) + len(second) <= MAX_LISTED:
        return [(first, second)]
    if not second:
        return [(part, []) for part in _slices(first, MAX_LISTED)]
    size = min(range(1, MAX_LISTED),
               key=lambda n: len(_slices(first, n)) * len(_slices(second, MAX_LISTED - n)))
    return [(a, b) for a in _slices(first, size) for b in _slices(second, MAX_LISTED - size)]


def _walk(route, params, max_items=None):
    """Fetch every page of a paged route, or stop once max_items rows are
    held. itemsPerPage is PAGE_SIZE (max_items when that is smaller) and page
    counts up from 0 until page + 1 reaches paging_info.numberOfPages. The walk
    has a ceiling of its own, so that a site whose pages do not end cannot
    keep a helper fetching for ever: the site's own count allows pages 0 to
    totalNumberOfItems // maxItemsPerPage + 2 (the page size the site says it
    used, or the one asked for), and no page is past GTEX_LAST_PAGE; beyond
    that it raises RuntimeError "<route>: paged past n pages: the site's
    count and its pages disagree". The row count is then
    checked against paging_info.totalNumberOfItems (or against max_items when
    it capped the walk); a mismatch raises RuntimeError "<route>: retrieved n
    rows but API reports totalNumberOfItems=t (expected e)". Returns (rows,
    total)."""
    if max_items is not None:
        if isinstance(max_items, bool) or not hasattr(max_items, "__index__") or max_items < 1:
            raise ValueError(f"expected a positive integer row cap, got {max_items!r}")
        max_items = int(max_items)  # numpy and other __index__ integers become plain ints
    query = dict(params)
    query["itemsPerPage"] = min(PAGE_SIZE, max_items) if max_items else PAGE_SIZE
    rows, page = [], 0
    while True:
        query["page"] = page
        payload = GTEX_PAGES[route](query)
        info = payload["paging_info"]
        total = info["totalNumberOfItems"]
        if isinstance(total, bool) or not isinstance(total, int):
            raise RuntimeError(f"{route}: totalNumberOfItems is {str(total)[:200]!r}, not a count")
        rows.extend(payload["data"])
        if max_items is not None and len(rows) >= max_items:
            rows = rows[:max_items]
            break
        pages = info.get("numberOfPages")   # read only when another page may be wanted
        if isinstance(pages, bool) or not isinstance(pages, int):
            raise RuntimeError(f"{route}: numberOfPages is {str(pages)[:200]!r}, not a count")
        if page + 1 >= pages:
            break
        page += 1
        size = info.get("maxItemsPerPage")   # the page size the site used; else the one asked for
        size = size if type(size) is int and size > 0 else query["itemsPerPage"]
        if page > min(total // size + 2, GTEX_LAST_PAGE):
            raise RuntimeError(f"{route}: paged past {page} pages: the site's count and its "
                               "pages disagree")
    expected = min(total, max_items) if max_items is not None else total
    if len(rows) != expected:
        raise RuntimeError(f"{route}: retrieved {len(rows)} rows but API reports "
                           f"totalNumberOfItems={str(total)[:200]} (expected "
                           f"{str(expected)[:200]})")
    return rows, total


def _walk_parts(route, parts):
    """_walk for each part's params, as (rows, total). With several parts each row comes
    back once, since an entry repeated across parts would bring its rows twice, and total
    counts them. A part that fails raises, so no call returns part of a list."""
    if len(parts) == 1:
        return _walk(route, parts[0])
    rows = {}
    for params in parts:
        for row in _walk(route, params)[0]:
            rows.setdefault(json.dumps(row, sort_keys=True), row)
    return list(rows.values()), len(rows)


def _hint(result, gene_ids):
    """Return result with a "hint" key added when it is empty and an input
    looks like an unversioned Ensembl id (ENSG plus digits, no .N suffix);
    GTEx answers such ids with zero rows and no error."""
    unversioned = [g for g in gene_ids if g and _UNVERSIONED_ENSG.match(str(g))]
    total = result.get("total")
    if not unversioned or (total if isinstance(total, int) else len(result.get("data") or [])):
        return result
    return {**result, "hint": (
        f"GTEx requires versioned GENCODE ids (e.g. ENSG00000141510.19); unversioned "
        f"id(s) {unversioned} return zero rows. Call gtex_resolve_genes({unversioned!r}) "
        f"first and pass the returned gencodeId, or use gtex_expression_summary(gene=...), "
        f"which resolves the version itself.")}


# ---------------------------------------------------------------- operations

def gtex_tissue_sites(dataset_id=DEFAULT_DATASET):
    """Every tissue site of a release. Returns {dataset_id, total,
    tissue_sites: [rows sorted by tissueSiteDetailId]}; those ids ('Liver',
    'Brain_Cortex', 'Whole_Blood') are the tissue arguments of the other
    helpers, and the rows also carry display names, sample counts, eGene
    counts and colour codes."""
    _reject_blank(dataset_id=dataset_id)
    rows, total = _walk("/dataset/tissueSiteDetail", {"datasetId": dataset_id})
    rows.sort(key=lambda r: r["tissueSiteDetailId"])
    return {"dataset_id": dataset_id, "total": total, "tissue_sites": rows}


def gtex_dataset_info():
    """Every GTEx dataset release (unpaged route, no parameters). Returns
    {total, datasets: [rows sorted by datasetId, with GENCODE version, genome
    build, dbSNP build and sample, subject and tissue counts]}."""
    payload = GTEX.get_json("/api/v2/metadata/dataset")
    rows = payload if isinstance(payload, list) else payload["data"]
    rows = sorted(rows, key=lambda r: r["datasetId"])
    return {"total": len(rows), "datasets": rows}


def gtex_sample_info(tissue_site_detail_id=None, data_type=None, subject_id=None,
                     max_samples=None, dataset_id=DEFAULT_DATASET):
    """Sample records, optionally filtered by tissue, data_type ('RNASEQ',
    'WGS') or subject_id ('GTEX-14753'); every matching row is fetched unless
    max_samples caps the count, and an unfiltered call matches tens of
    thousands. Returns {dataset_id, total (the true match count), returned,
    samples: [rows sorted by sampleId], truncated (returned < total)}."""
    _reject_blank(tissue_site_detail_id=tissue_site_detail_id, data_type=data_type,
                  subject_id=subject_id, dataset_id=dataset_id)
    params = {"datasetId": dataset_id}
    if tissue_site_detail_id:
        params["tissueSiteDetailId"] = tissue_site_detail_id
    if data_type:
        params["dataType"] = data_type
    if subject_id:
        params["subjectId"] = subject_id
    rows, total = _walk("/dataset/sample", params, max_items=max_samples)
    rows.sort(key=lambda r: r["sampleId"])
    return {"dataset_id": dataset_id, "total": total, "returned": len(rows),
            "samples": rows, "truncated": len(rows) < total}


def gtex_resolve_genes(gene_ids, dataset_id=DEFAULT_DATASET):
    """Look gene symbols ('GAPDH') or bare Ensembl ids up in GTEx's gene
    reference. Returns {total, genes: [rows sorted by (geneSymbol, gencodeId),
    each with gencodeId (versioned), geneSymbol, geneSymbolUpper,
    gencodeVersion, genomeBuild, ...], matches: {each entry: the gencodeIds
    that its symbol or id names in dataset_id's GENCODE version (v26 for
    gtex_v8, v39 for gtex_v10; any for another), without _PAR_Y}}. The route
    is queried without a dataset: genes holds whatever versions it answers."""
    ids = _as_list(gene_ids)
    _reject_blank(gene_ids=ids, dataset_id=dataset_id)
    if not ids:
        raise ValueError("gene_ids is empty")
    rows, total = _walk_parts("/reference/gene", [{"geneId": Repeated(part)} for part, _ in _parts(ids)])
    rows.sort(key=lambda r: (r["geneSymbol"], r["gencodeId"]))
    wanted, named = GENCODE_OF_RELEASE.get(dataset_id), {}
    for r in rows:
        gencode_id = r["gencodeId"]
        if wanted in (None, r.get("gencodeVersion")) and not gencode_id.endswith("_PAR_Y"):
            for name in (r.get("geneSymbolUpper"), gencode_id, gencode_id.split(".")[0]):
                named.setdefault(name, set()).add(gencode_id)
    return {"total": total, "genes": rows,
            "matches": {i: sorted(named.get(str(i).upper(), ())) for i in ids}}


def gtex_median_expression(gencode_ids, tissue_site_detail_ids=None, dataset_id=DEFAULT_DATASET):
    """Median TPM for genes x tissues (every tissue when none is given);
    gencode_ids must be versioned for the release. Returns {dataset_id,
    total, medians: [rows sorted by (gencodeId, tissueSiteDetailId):
    gencodeId, geneSymbol, tissueSiteDetailId, median, unit, ...]}, plus hint
    when the result is empty and an id was unversioned."""
    ids, tissues = _as_list(gencode_ids), _as_list(tissue_site_detail_ids)
    _reject_blank(gencode_ids=ids, tissue_site_detail_ids=tissues, dataset_id=dataset_id)
    if not ids:
        raise ValueError("gencode_ids is empty")
    parts = []
    for genes, sites in _parts(ids, tissues):
        params = {"gencodeId": Repeated(genes), "datasetId": dataset_id}
        if sites:
            params["tissueSiteDetailId"] = Repeated(sites)
        parts.append(params)
    rows, total = _walk_parts("/expression/medianGeneExpression", parts)
    rows.sort(key=lambda r: (r["gencodeId"], r["tissueSiteDetailId"]))
    return _hint({"dataset_id": dataset_id, "total": total, "medians": rows}, ids)


def gtex_expression_summary(gene, dataset_id=DEFAULT_DATASET):
    """Resolve one symbol or Ensembl id, then rank every tissue by that gene's
    median TPM, highest first (two requests, more when paged). Returns
    {dataset_id, gene: {geneSymbol, gencodeId, gencodeVersion, genomeBuild},
    n_tissues, unit: "TPM", tissues_ranked: [{tissueSiteDetailId, median}]},
    plus other_matches: [{gencodeId, geneType, chromosome}] when the release
    gives the symbol to other genes too.
    Raises LookupError "gene ... not found in GTEx reference" when no
    reference record matches the symbol or id exactly."""
    _reject_blank(gene=gene, dataset_id=dataset_id)
    ref = gtex_resolve_genes([gene], dataset_id=dataset_id)
    exact = [g for g in ref["genes"] if g["geneSymbolUpper"] == gene.upper()
             or g["gencodeId"] == gene or g["gencodeId"].split(".")[0] == gene]
    if not exact:
        raise LookupError(f"gene {gene!r} not found in GTEx reference")
    wanted = GENCODE_OF_RELEASE.get(dataset_id)
    g = next((r for r in exact if wanted is not None and r.get("gencodeVersion") == wanted),
             exact[0])
    med = gtex_median_expression([g["gencodeId"]], dataset_id=dataset_id)
    ranked = sorted(med["medians"], key=lambda r: (-r["median"], r["tissueSiteDetailId"]))
    out = {"dataset_id": dataset_id,
           "gene": {"geneSymbol": g["geneSymbol"], "gencodeId": g["gencodeId"],
                    "gencodeVersion": g["gencodeVersion"], "genomeBuild": g["genomeBuild"]},
           "n_tissues": len(ranked), "unit": "TPM",
           "tissues_ranked": [{"tissueSiteDetailId": r["tissueSiteDetailId"],
                               "median": r["median"]} for r in ranked]}
    others = {r["gencodeId"]: {k: r.get(k) for k in ("gencodeId", "geneType", "chromosome")}
              for r in exact if r["gencodeId"] != g["gencodeId"]
              and r["gencodeVersion"] == g["gencodeVersion"]
              and not r["gencodeId"].endswith("_PAR_Y")}
    return {**out, "other_matches": list(others.values())} if others else out


def gtex_gene_expression(gencode_id, tissue_site_detail_ids=None, dataset_id=DEFAULT_DATASET):
    """Per-sample TPM values for one versioned gene, per tissue (every tissue
    when none is given: about 17,000 values). Returns {dataset_id, total,
    tissues: [{tissueSiteDetailId, gencodeId, geneSymbol, unit, n_samples,
    tpm: [floats]} sorted by tissue]}, plus hint as for medians."""
    tissues = _as_list(tissue_site_detail_ids)
    _reject_blank(gencode_id=gencode_id, tissue_site_detail_ids=tissues, dataset_id=dataset_id)
    parts = []
    for sites, _ in _parts(tissues):
        params = {"gencodeId": gencode_id, "datasetId": dataset_id}
        if sites:
            params["tissueSiteDetailId"] = Repeated(sites)
        parts.append(params)
    rows, total = _walk_parts("/expression/geneExpression", parts)
    out = [{"tissueSiteDetailId": r["tissueSiteDetailId"], "gencodeId": r["gencodeId"],
            "geneSymbol": r["geneSymbol"], "unit": r["unit"],
            "n_samples": len(r["data"]), "tpm": r["data"]}
           for r in sorted(rows, key=lambda r: r["tissueSiteDetailId"])]
    return _hint({"dataset_id": dataset_id, "total": total, "tissues": out}, [gencode_id])


def gtex_top_expressed_genes(tissue_site_detail_id, n=50, filter_mt_gene=True,
                             dataset_id=DEFAULT_DATASET):
    """The n genes with the highest median TPM in one tissue, ranked by GTEx
    and kept in GTEx's order; filter_mt_gene=True leaves mitochondrial genes
    out, which otherwise head every tissue. Returns {dataset_id,
    tissueSiteDetailId, filter_mt_gene, total_genes_in_ranking, returned,
    genes: [rows]}."""
    _reject_blank(tissue_site_detail_id=tissue_site_detail_id, dataset_id=dataset_id)
    params = {"tissueSiteDetailId": tissue_site_detail_id, "datasetId": dataset_id,
              "filterMtGene": "true" if filter_mt_gene else "false"}
    rows, total = _walk("/expression/topExpressedGene", params, max_items=n)
    return {"dataset_id": dataset_id, "tissueSiteDetailId": tissue_site_detail_id,
            "filter_mt_gene": filter_mt_gene, "total_genes_in_ranking": total,
            "returned": len(rows), "genes": rows}


def gtex_eqtl_genes(tissue_site_detail_id, max_genes=None, dataset_id=DEFAULT_DATASET):
    """Every eGene (a gene with at least one significant cis-eQTL) of a
    tissue: thousands of rows unless max_genes caps them. Returns
    {dataset_id, tissueSiteDetailId, total (exact), returned, egenes: [rows
    sorted by gencodeId, with empirical p-values, q-values and log2 allelic
    fold change], truncated (returned < total)}."""
    _reject_blank(tissue_site_detail_id=tissue_site_detail_id, dataset_id=dataset_id)
    params = {"tissueSiteDetailId": tissue_site_detail_id, "datasetId": dataset_id}
    rows, total = _walk("/association/egene", params, max_items=max_genes)
    rows.sort(key=lambda r: r["gencodeId"])
    return {"dataset_id": dataset_id, "tissueSiteDetailId": tissue_site_detail_id,
            "total": total, "returned": len(rows), "egenes": rows,
            "truncated": len(rows) < total}


def gtex_single_tissue_eqtls(gencode_id=None, variant_id=None, tissue_site_detail_id=None,
                             dataset_id=DEFAULT_DATASET):
    """Precomputed significant eQTLs for a versioned gene, a variant
    ('chr19_44908684_T_C_b38') or both, optionally in one tissue. Returns
    {dataset_id, total, eqtls: [rows sorted by (gencodeId, variantId,
    tissueSiteDetailId): pValue, nes, ...]}, plus hint as for medians.
    Raises ValueError "provide gencode_id and/or variant_id" given neither."""
    _reject_blank(gencode_id=gencode_id, variant_id=variant_id,
                  tissue_site_detail_id=tissue_site_detail_id, dataset_id=dataset_id)
    if not (gencode_id or variant_id):
        raise ValueError("provide gencode_id and/or variant_id")
    params = {"datasetId": dataset_id}
    if gencode_id:
        params["gencodeId"] = gencode_id
    if variant_id:
        params["variantId"] = variant_id
    if tissue_site_detail_id:
        params["tissueSiteDetailId"] = tissue_site_detail_id
    rows, total = _walk("/association/singleTissueEqtl", params)
    rows.sort(key=lambda r: (r["gencodeId"], r["variantId"], r["tissueSiteDetailId"]))
    return _hint({"dataset_id": dataset_id, "total": total, "eqtls": rows}, [gencode_id])


def gtex_multi_tissue_eqtls(gencode_id, variant_id=None, dataset_id=DEFAULT_DATASET):
    """METASOFT multi-tissue eQTL meta-analysis rows for a versioned gene, one
    per tested variant (hundreds) unless variant_id names one. Returns
    {dataset_id, gencodeId, total, associations: [rows sorted by variantId,
    each with per-tissue m-values, NES, p-values and standard errors]}, plus
    hint as for medians."""
    _reject_blank(gencode_id=gencode_id, variant_id=variant_id, dataset_id=dataset_id)
    params = {"gencodeId": gencode_id, "datasetId": dataset_id}
    if variant_id:
        params["variantId"] = variant_id
    rows, total = _walk("/association/metasoft", params)
    rows.sort(key=lambda r: r["variantId"])
    return _hint({"dataset_id": dataset_id, "gencodeId": gencode_id, "total": total,
                  "associations": rows}, [gencode_id])


def gtex_calculate_eqtl(gencode_id, variant_id, tissue_site_detail_id, dataset_id=DEFAULT_DATASET):
    """Have GTEx compute the eQTL for any gene, variant and tissue,
    significant or not (unpaged route). Returns {dataset_id, then GTEx's keys
    sorted: data (per-sample normalised expression, not TPM), genotypes, maf,
    nes, pValue, pValueThreshold (GTEx's cutoff for the gene in the tissue),
    tStatistic, ...}; GTEx shuffles data and genotypes on every call, so the
    pairs are re-sorted by (genotype, value) with the pairing preserved."""
    _reject_blank(gencode_id=gencode_id, variant_id=variant_id,
                  tissue_site_detail_id=tissue_site_detail_id, dataset_id=dataset_id)
    payload = GTEX.get_json("/api/v2/association/dyneqtl", query={
        "gencodeId": gencode_id, "variantId": variant_id,
        "tissueSiteDetailId": tissue_site_detail_id, "datasetId": dataset_id})
    out = {k: payload[k] for k in sorted(payload)}
    if (isinstance(out.get("genotypes"), list) and isinstance(out.get("data"), list)
            and len(out["genotypes"]) == len(out["data"])):
        pairs = sorted(zip(out["genotypes"], out["data"]))
        out["genotypes"] = [g for g, v in pairs]
        out["data"] = [v for g, v in pairs]
    return {"dataset_id": dataset_id, **out}

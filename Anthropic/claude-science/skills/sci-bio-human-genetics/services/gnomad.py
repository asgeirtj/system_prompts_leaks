"""gnomAD bindings for this skill: ten operations over the gnomAD
browser's GraphQL API, standard library only. Every call is one POST of
{"query": <document>, "variables": {...}} through GNOMAD, made from the
skill's own copy of client.py, which kernel.py loads by its path before this
file: it paces (gnomAD's published limit is ten queries per minute per IP
address), retries and sends only to the site that client.json and the egress
folder beside it declare. Every POST here only reads, so each says
repeatable=True. kernel.py imports the ten public operations (get_variant,
search_variants, gene_variants, gene_constraint, region_variants,
liftover_variant, clinvar_variants, structural_variants,
get_structural_variant, mitochondrial_variants); every other name here is
internal."""

import re

from gnomad_skill_client import Client

# The site's host, pace, timeout, tries and waits are data: client.json, beside client.py.
GNOMAD = Client("gnomAD")

# GraphQL error messages that mean "entity absent" rather than "request failed".
NOT_FOUND_MESSAGES = frozenset({
    "variant not found",
    "gene not found",
    "transcript not found",
    "structural variant not found",
    "copy number variant not found",
})

# The dataset enums the gnomAD API accepts for short variants and for SVs.
DATASETS = frozenset({
    "gnomad_r4", "gnomad_r4_non_ukb",
    "gnomad_r3", "gnomad_r3_controls_and_biobanks", "gnomad_r3_non_cancer",
    "gnomad_r3_non_neuro", "gnomad_r3_non_topmed", "gnomad_r3_non_v2",
    "gnomad_r2_1", "gnomad_r2_1_controls", "gnomad_r2_1_non_cancer",
    "gnomad_r2_1_non_neuro", "gnomad_r2_1_non_topmed", "exac",
})
SV_DATASETS = frozenset({"gnomad_sv_r4", "gnomad_sv_r2_1"})
DEFAULT_DATASET = "gnomad_r4"        # exomes + genomes, GRCh38
DEFAULT_SV_DATASET = "gnomad_sv_r4"
MAX_REGION_BP = 1_000_000


class NotFound(LookupError):
    """gnomAD reported that the requested variant, gene or SV does not exist."""


# ------------------------------------------------------- GraphQL documents
# Field selections are deliberately lean: the gnomAD API is complexity-limited.
# None of them requests the SpliceAI or Pangolin predictor fields.

VARIANT = """
query Variant($variantId: String!, $dataset: DatasetId!) {
  variant(variantId: $variantId, dataset: $dataset) {
    variant_id reference_genome chrom pos ref alt rsids
    exome { ac an af homozygote_count hemizygote_count filters }
    genome { ac an af homozygote_count hemizygote_count filters }
  }
}
"""

VARIANT_SEARCH = """
query VariantSearch($query: String!, $dataset: DatasetId!) {
  variant_search(query: $query, dataset: $dataset) { variant_id }
}
"""

GENE_LOOKUP_FIELDS = """
    gene_id symbol name canonical_transcript_id chrom start stop strand
"""

GENE_CONSTRAINT = """
query GeneConstraint($symbol: String, $geneId: String) {
  gene(gene_symbol: $symbol, gene_id: $geneId, reference_genome: GRCh38) {
    gene_id symbol canonical_transcript_id chrom start stop strand
    gnomad_constraint {
      exp_lof obs_lof oe_lof oe_lof_lower oe_lof_upper
      exp_mis obs_mis oe_mis oe_mis_lower oe_mis_upper
      exp_syn obs_syn oe_syn oe_syn_lower oe_syn_upper
      pli lof_z mis_z syn_z
    }
  }
}
"""

GENE_VARIANTS = """
query GeneVariants($symbol: String, $geneId: String, $dataset: DatasetId!) {
  gene(gene_symbol: $symbol, gene_id: $geneId, reference_genome: GRCh38) {
    gene_id symbol start stop chrom
    variants(dataset: $dataset) {
      variant_id pos ref alt rsids
      exome { ac an af } genome { ac an af }
    }
  }
}
"""

REGION_VARIANTS = """
query RegionVariants($chrom: String!, $start: Int!, $stop: Int!, $dataset: DatasetId!) {
  region(chrom: $chrom, start: $start, stop: $stop, reference_genome: GRCh38) {
    variants(dataset: $dataset) {
      variant_id pos ref alt rsids
      exome { ac an af } genome { ac an af }
    }
  }
}
"""

LIFTOVER = """
query Liftover($source: String!, $rg: ReferenceGenomeId!) {
  liftover(source_variant_id: $source, reference_genome: $rg) {
    source { variant_id reference_genome }
    liftover { variant_id reference_genome }
    datasets
  }
}
"""

CLINVAR_VARIANTS = """
query ClinvarVariants($symbol: String, $geneId: String) {
  meta { clinvar_release_date }
  gene(gene_symbol: $symbol, gene_id: $geneId, reference_genome: GRCh38) {
    gene_id symbol
    clinvar_variants {
      variant_id clinvar_variation_id clinical_significance gold_stars
      review_status major_consequence pos transcript_id
      in_gnomad
    }
  }
}
"""

STRUCTURAL_VARIANTS_GENE = """
query StructuralVariantsGene($symbol: String, $geneId: String, $dataset: StructuralVariantDatasetId!) {
  gene(gene_symbol: $symbol, gene_id: $geneId, reference_genome: GRCh38) {
    gene_id symbol
    structural_variants(dataset: $dataset) {
      variant_id consequence major_consequence ac an af homozygote_count
      hemizygote_count chrom pos end chrom2 pos2 type length filters
    }
  }
}
"""

STRUCTURAL_VARIANT = """
query StructuralVariant($variantId: String!, $dataset: StructuralVariantDatasetId!) {
  structural_variant(variantId: $variantId, dataset: $dataset) {
    variant_id chrom pos end chrom2 pos2 type length ac an af
    homozygote_count hemizygote_count filters qual
    consequences { consequence genes }
    algorithms evidence
  }
}
"""

MITOCHONDRIAL_VARIANTS_GENE = """
query MitochondrialVariantsGene($symbol: String, $geneId: String, $dataset: DatasetId!) {
  gene(gene_symbol: $symbol, gene_id: $geneId, reference_genome: GRCh38) {
    gene_id symbol
    mitochondrial_variants(dataset: $dataset) {
      variant_id pos ac_het ac_hom an max_heteroplasmy filters
    }
  }
}
"""

MITOCHONDRIAL_VARIANTS_REGION = """
query MitochondrialVariantsRegion($start: Int!, $stop: Int!, $dataset: DatasetId!) {
  region(chrom: "M", start: $start, stop: $stop, reference_genome: GRCh38) {
    mitochondrial_variants(dataset: $dataset) {
      variant_id pos ac_het ac_hom an max_heteroplasmy filters
    }
  }
}
"""


# ---------------------------------------------------------------- arguments

def _reject_blank(**named):
    """A provided but blank string argument never reaches gnomAD: it
    raises ValueError before any request."""
    bad = sorted(name for name, value in named.items()
                 if isinstance(value, str) and not value.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


def _check_dataset(dataset, allowed=DATASETS):
    if dataset not in allowed:
        raise ValueError(f"unknown dataset {dataset!r}; allowed: {sorted(allowed)}")
    return dataset


def _gene_args(gene_symbol, gene_id):
    if (gene_symbol is None) == (gene_id is None):
        raise ValueError("pass exactly one of gene_symbol / gene_id")
    if gene_id is not None:  # gnomAD's gene IDs have no version; GTEx's and GENCODE's end in one (.18)
        return {"symbol": None, "geneId": re.sub(r"\.\d+$", "", str(gene_id).strip())}
    return {"symbol": gene_symbol.strip() if isinstance(gene_symbol, str) else gene_symbol, "geneId": None}


_CHROM = r"(?:chr)?([0-9]{1,2}|[XY])"


def _chrom(chrom):
    named = re.fullmatch(_CHROM, str(chrom).strip(), re.IGNORECASE)
    return named[1].upper() if named else chrom


def _variant_id(variant_id):
    """chrom-pos-ref-alt in capitals, from an ID with a chr prefix or with :, _ or / between its
    parts. Any other ID is returned as given."""
    parts = re.fullmatch(_CHROM + r"[-:_/]([0-9]+)[-:_/]([ACGT]+)[-:_/]([ACGT]+)",
                         str(variant_id).strip(), re.IGNORECASE)
    return "-".join(parts.groups()).upper() if parts else variant_id


def _refuse_mitochondrial(text):
    if re.match(r"(chr)?MT?[-:_/]", str(text).strip(), re.IGNORECASE):
        raise ValueError(f"{str(text)[:60]!r} is mitochondrial: look it up with "
                         "mitochondrial_variants")


def _query(document, variables):
    """POST one GraphQL document and return its "data" mapping. Raises
    NotFound when every GraphQL error is an entity-not-found message and
    RuntimeError on other GraphQL errors. What the site supplied is cut and
    escaped in the second; the first can hold only the not-found phrases
    themselves. The client raises for everything else."""
    parsed = GNOMAD.post_json("/api", repeatable=True,
                              body={"query": document, "variables": variables})
    if not isinstance(parsed, dict):
        raise RuntimeError(f"unexpected response from gnomAD: {str(parsed)[:200]!r}")
    errors = parsed.get("errors")
    if errors:
        messages = [str(e.get("message", "")) if isinstance(e, dict) else str(e)
                    for e in errors]
        if all(m.strip().lower() in NOT_FOUND_MESSAGES for m in messages):
            raise NotFound("; ".join(m.strip() for m in messages[:10]))
        raise RuntimeError(f"gnomAD GraphQL errors: {[m[:200] for m in messages[:10]]}")
    return parsed.get("data") or {}


def _gene_query(document, gene_symbol, gene_id, dataset=None):
    """Run a gene-scoped document and return its "gene" mapping; an unknown
    gene raises LookupError whether gnomAD says so in "errors" or answers
    with a null gene."""
    args = _gene_args(gene_symbol, gene_id)
    if dataset is not None:
        args["dataset"] = dataset
    which = gene_symbol if gene_symbol is not None else gene_id
    try:
        data = _query(document, args)
    except NotFound as exc:
        raise LookupError(f"gene {which!r} not found ({exc})") from None
    gene = data.get("gene")
    if gene is None:
        raise LookupError(f"gene {which!r} not found")
    return gene, data


# ------------------------------------------------------------ record shapes

def _freq_block(block):
    if block is None:
        return None
    out = {k: block.get(k) for k in
           ("ac", "an", "af", "homozygote_count", "hemizygote_count", "filters")
           if k in block}
    if "filters" in out and out["filters"] is not None:
        out["filters"] = sorted(out["filters"])
    return out


def build_variant_record(v, dataset):
    return {
        "variant_id": v["variant_id"],
        "dataset": dataset,
        "reference_genome": v.get("reference_genome"),
        "chrom": v.get("chrom"),
        "pos": v.get("pos"),
        "ref": v.get("ref"),
        "alt": v.get("alt"),
        "rsids": sorted(v.get("rsids") or []),
        "exome": _freq_block(v.get("exome")),
        "genome": _freq_block(v.get("genome")),
    }


def build_short_variant_row(v):
    """Row shape for gene and region variant listings."""
    return {
        "variant_id": v["variant_id"],
        "pos": v.get("pos"),
        "ref": v.get("ref"),
        "alt": v.get("alt"),
        "rsids": sorted(v.get("rsids") or []),
        "exome": _freq_block(v.get("exome")),
        "genome": _freq_block(v.get("genome")),
    }


def build_constraint_record(g):
    c = g.get("gnomad_constraint") or {}
    return {
        "gene_id": g["gene_id"],
        "symbol": g.get("symbol"),
        "canonical_transcript_id": g.get("canonical_transcript_id"),
        "chrom": g.get("chrom"),
        "start": g.get("start"),
        "stop": g.get("stop"),
        "strand": g.get("strand"),
        "constraint": {k: c.get(k) for k in (
            "exp_lof", "obs_lof", "oe_lof", "oe_lof_lower", "oe_lof_upper",
            "exp_mis", "obs_mis", "oe_mis", "oe_mis_lower", "oe_mis_upper",
            "exp_syn", "obs_syn", "oe_syn", "oe_syn_lower", "oe_syn_upper",
            "pli", "lof_z", "mis_z", "syn_z")},
    }


def build_clinvar_row(v):
    return {
        "variant_id": v["variant_id"],
        "clinvar_variation_id": v.get("clinvar_variation_id"),
        "clinical_significance": v.get("clinical_significance"),
        "gold_stars": v.get("gold_stars"),
        "review_status": v.get("review_status"),
        "major_consequence": v.get("major_consequence"),
        "pos": v.get("pos"),
        "transcript_id": v.get("transcript_id"),
        "in_gnomad": v.get("in_gnomad"),
    }


def build_sv_row(v):
    out = dict(v)
    if out.get("filters") is not None:
        out["filters"] = sorted(out["filters"])
    if out.get("consequences") is not None:
        out["consequences"] = sorted(
            ({"consequence": c.get("consequence"), "genes": sorted(c.get("genes") or [])}
             for c in out["consequences"]),
            key=lambda c: c["consequence"] or "")
    if out.get("algorithms") is not None:
        out["algorithms"] = sorted(out["algorithms"])
    if out.get("evidence") is not None:
        out["evidence"] = sorted(out["evidence"])
    return out


def build_mito_row(v):
    out = {k: v.get(k) for k in ("variant_id", "pos", "ac_het", "ac_hom", "an",
                                 "max_heteroplasmy", "filters")}
    if out.get("filters") is not None:
        out["filters"] = sorted(out["filters"])
    return out


def sort_rows(rows):
    """Stable order for variant-row lists: (pos, variant_id)."""
    return sorted(rows, key=lambda r: (r.get("pos") or 0, r["variant_id"]))


# ---------------------------------------------------------------- operations

def get_variant(variant_id, dataset="gnomad_r4"):
    """Look up one gnomAD short variant and return its frequencies over all samples.
    variant_id is chrom-pos-ref-alt on the dataset's reference build (GRCh38
    for gnomad_r4 and gnomad_r3; GRCh37 for gnomad_r2_1 and exac), e.g.
    "19-44908822-C-T"; a chr prefix and : _ / separators are accepted, and the
    result gives the ID in chrom-pos-ref-alt form. An rsID raises ValueError before any
    request: resolve it with search_variants.
    dataset is one of: gnomad_r4 (default; exomes and genomes),
    gnomad_r4_non_ukb, gnomad_r3, gnomad_r3_controls_and_biobanks,
    gnomad_r3_non_cancer, gnomad_r3_non_neuro, gnomad_r3_non_topmed,
    gnomad_r3_non_v2 (the r3 sets are genomes only), gnomad_r2_1,
    gnomad_r2_1_controls, gnomad_r2_1_non_cancer, gnomad_r2_1_non_neuro,
    gnomad_r2_1_non_topmed, exac. Returns {found, variant_id, dataset,
    variant}: variant is None when gnomAD has no such variant in that
    dataset, else {variant_id, dataset, reference_genome, chrom, pos, ref,
    alt, rsids, exome, genome}, where exome and genome are each {ac, an, af,
    homozygote_count, hemizygote_count, filters} or None when the variant is
    not in that call set or the dataset has no such call set. A mitochondrial ID
    raises ValueError."""
    _reject_blank(variant_id=variant_id, dataset=dataset)
    _check_dataset(dataset)
    if str(variant_id).strip().lower().startswith("rs"):
        raise ValueError(f"{str(variant_id)[:60]!r} is an rsID, not a variant ID: "
                         "resolve it with search_variants")
    _refuse_mitochondrial(variant_id)
    variant_id = _variant_id(variant_id)
    try:
        data = _query(VARIANT, {"variantId": variant_id, "dataset": dataset})
    except NotFound:
        record = None
    else:
        v = data.get("variant")
        record = build_variant_record(v, dataset) if v else None
    return {"found": record is not None, "variant_id": variant_id,
            "dataset": dataset, "variant": record}


def search_variants(query, dataset="gnomad_r4"):
    """Variant ids in a dataset that match a query string: an rsID such as
    "rs7412", a variant id, or a prefix of one. Returns {query, dataset,
    n_matches, variant_ids} with variant_ids sorted; use it to resolve an
    rsID, which can cover several alleles, to chrom-pos-ref-alt ids for
    get_variant (datasets as there). A mitochondrial ID raises ValueError."""
    _reject_blank(query=query, dataset=dataset)
    _check_dataset(dataset)
    _refuse_mitochondrial(query)
    data = _query(VARIANT_SEARCH, {"query": query, "dataset": dataset})
    ids = sorted(r["variant_id"] for r in data.get("variant_search") or [])
    return {"query": query, "dataset": dataset, "n_matches": len(ids), "variant_ids": ids}


def gene_variants(gene_symbol=None, gene_id=None, dataset="gnomad_r4"):
    """The gnomAD short variants in or within 75 bases of a gene's coding exons,
    those with ac 0 or failed filters included: thousands of rows for a large
    gene. Pass exactly one of gene_symbol (HGNC, e.g. "APOE") or gene_id
    (Ensembl, e.g. "ENSG00000130203"); the gene is resolved on GRCh38.
    Returns {gene_id, symbol, chrom, start, stop, dataset, n_variants,
    variants}; each row is {variant_id, pos, ref, alt, rsids, exome, genome}
    with exome and genome {ac, an, af} or None, sorted by (pos, variant_id).
    An unknown gene raises LookupError, a mitochondrial one ValueError."""
    _reject_blank(gene_symbol=gene_symbol, gene_id=gene_id, dataset=dataset)
    _check_dataset(dataset)
    g, _ = _gene_query(GENE_VARIANTS, gene_symbol, gene_id, dataset)
    rows = sort_rows([build_short_variant_row(v) for v in g.get("variants") or []])
    if not rows and g.get("chrom") in ("M", "MT"):
        raise ValueError(f"{g.get('symbol')!r} is mitochondrial: look it up with "
                         "mitochondrial_variants")
    return {"gene_id": g["gene_id"], "symbol": g.get("symbol"),
            "chrom": g.get("chrom"), "start": g.get("start"), "stop": g.get("stop"),
            "dataset": dataset, "n_variants": len(rows), "variants": rows}


def gene_constraint(gene_symbol=None, gene_id=None):
    """gnomAD constraint metrics for a gene (exactly one of gene_symbol /
    gene_id): observed and expected loss-of-function, missense and synonymous
    counts with observed/expected ratios and their 90% bounds, pLI and the
    z-scores. Returns {gene_id, symbol, canonical_transcript_id, chrom,
    start, stop, strand, constraint: {exp_lof, obs_lof, oe_lof, oe_lof_lower,
    oe_lof_upper, exp_mis, obs_mis, oe_mis, oe_mis_lower, oe_mis_upper,
    exp_syn, obs_syn, oe_syn, oe_syn_lower, oe_syn_upper, pli, lof_z, mis_z,
    syn_z}}. pli >= 0.9 or oe_lof_upper (LOEUF) < 0.6 is usually read as
    loss-of-function intolerance. An unknown gene raises LookupError."""
    _reject_blank(gene_symbol=gene_symbol, gene_id=gene_id)
    g, _ = _gene_query(GENE_CONSTRAINT, gene_symbol, gene_id)
    return build_constraint_record(g)


def region_variants(chrom, start, stop, dataset="gnomad_r4"):
    """Every gnomAD short variant in a region of at most 1,000,000 bp, those with
    ac 0 or failed filters included: chrom with or without a "chr" prefix
    ("1".."22", "X", "Y"; chrM windows go through
    mitochondrial_variants), start and stop 1-based and inclusive, read as
    GRCh38 coordinates. Returns {chrom, start, stop, dataset, n_variants,
    variants} with the row shape of gene_variants."""
    _reject_blank(chrom=chrom, dataset=dataset)
    _check_dataset(dataset)
    if stop - start > MAX_REGION_BP:
        raise ValueError(f"region exceeds {MAX_REGION_BP} bp; split the query")
    chrom = _chrom(chrom)
    data = _query(REGION_VARIANTS, {"chrom": chrom, "start": start, "stop": stop,
                                    "dataset": dataset})
    region = data.get("region") or {}
    rows = sort_rows([build_short_variant_row(v) for v in region.get("variants") or []])
    return {"chrom": chrom, "start": start, "stop": stop, "dataset": dataset,
            "n_variants": len(rows), "variants": rows}


def liftover_variant(variant_id, source_build="GRCh37"):
    """Lift a GRCh37 variant id over to GRCh38 with gnomAD's liftover table
    (gnomAD v2 variants carried to v3/v4 coordinates). source_build ("GRCh37",
    the default, or "GRCh38") names the build variant_id is on and is sent as
    the query's reference_genome; gnomAD's table is keyed on GRCh37 source
    variants, so only "GRCh37" is expected to find mappings and "GRCh38" to
    return zero results. An id with no mapping yields zero results, not an
    error. Returns {source_variant_id, source_build, n_results, results};
    each result is {source: {variant_id, reference_genome}, liftover:
    {variant_id, reference_genome}, datasets}."""
    _reject_blank(variant_id=variant_id, source_build=source_build)
    if source_build not in ("GRCh37", "GRCh38"):
        raise ValueError("source_build must be GRCh37 or GRCh38")
    variant_id = _variant_id(variant_id)
    data = _query(LIFTOVER, {"source": variant_id, "rg": source_build})
    rows = [{"source": row.get("source"), "liftover": row.get("liftover"),
             "datasets": sorted(row.get("datasets") or [])}
            for row in data.get("liftover") or []]
    rows.sort(key=lambda r: (r["liftover"] or {}).get("variant_id") or "")
    return {"source_variant_id": variant_id, "source_build": source_build,
            "n_results": len(rows), "results": rows}


def clinvar_variants(gene_symbol=None, gene_id=None):
    """ClinVar variants in or within 75 bases of a gene's coding exons, as mirrored
    by gnomAD (exactly one of gene_symbol / gene_id), with clinvar_release_date
    naming the ClinVar release gnomAD copied. Returns {gene_id, symbol, clinvar_release_date,
    n_variants, variants}; each row is {variant_id, clinvar_variation_id,
    clinical_significance, gold_stars, review_status, major_consequence, pos,
    transcript_id, in_gnomad}, sorted by (pos, variant_id). An unknown gene
    raises LookupError."""
    _reject_blank(gene_symbol=gene_symbol, gene_id=gene_id)
    g, data = _gene_query(CLINVAR_VARIANTS, gene_symbol, gene_id)
    rows = sort_rows([build_clinvar_row(v) for v in g.get("clinvar_variants") or []])
    return {"gene_id": g["gene_id"], "symbol": g.get("symbol"),
            "clinvar_release_date": (data.get("meta") or {}).get("clinvar_release_date"),
            "n_variants": len(rows), "variants": rows}


def structural_variants(gene_symbol=None, gene_id=None, dataset="gnomad_sv_r4"):
    """gnomAD structural variants (deletions, duplications, insertions,
    inversions, CNVs and the rest) overlapping a gene (exactly one of
    gene_symbol / gene_id). dataset is "gnomad_sv_r4" (default, GRCh38) or
    "gnomad_sv_r2_1" (GRCh37); SV ids are specific to a release. Returns
    {gene_id, symbol, dataset, n_variants, variants}; each row carries the
    fields gnomAD returns (variant_id, consequence, major_consequence, ac,
    an, af, homozygote_count, hemizygote_count, chrom, pos, end, chrom2,
    pos2, type, length, filters), sorted by variant_id. An unknown gene
    raises LookupError."""
    _reject_blank(gene_symbol=gene_symbol, gene_id=gene_id, dataset=dataset)
    _check_dataset(dataset, SV_DATASETS)
    g, _ = _gene_query(STRUCTURAL_VARIANTS_GENE, gene_symbol, gene_id, dataset)
    rows = sorted((build_sv_row(v) for v in g.get("structural_variants") or []),
                  key=lambda r: r["variant_id"])
    return {"gene_id": g["gene_id"], "symbol": g.get("symbol"), "dataset": dataset,
            "n_variants": len(rows), "variants": rows}


def get_structural_variant(sv_id, dataset="gnomad_sv_r4"):
    """One gnomAD structural variant by its release-specific id (e.g.
    "DEL_chr17_599b1512" in gnomad_sv_r4); dataset must be the SV release
    the id came from ("gnomad_sv_r4" or "gnomad_sv_r2_1"). Returns {found,
    sv_id, dataset, structural_variant}: None when not found, else the
    fields gnomAD returns (variant_id, chrom, pos, end, chrom2, pos2, type,
    length, ac, an, af, homozygote_count, hemizygote_count, filters, qual,
    consequences: [{consequence, genes}], algorithms, evidence) plus
    dataset."""
    _reject_blank(sv_id=sv_id, dataset=dataset)
    _check_dataset(dataset, SV_DATASETS)
    try:
        data = _query(STRUCTURAL_VARIANT, {"variantId": sv_id, "dataset": dataset})
    except NotFound:
        record = None
    else:
        v = data.get("structural_variant")
        record = None
        if v is not None:
            record = build_sv_row(v)
            record["dataset"] = dataset
    return {"found": record is not None, "sv_id": sv_id, "dataset": dataset,
            "structural_variant": record}


def mitochondrial_variants(gene_symbol=None, gene_id=None, region_start=None,
                           region_stop=None, dataset="gnomad_r4"):
    """gnomAD mitochondrial variants with heteroplasmy-aware counts, for a
    mitochondrial gene (gene_symbol such as "MT-TL1", or gene_id) or for a
    chrM window (region_start and region_stop together, inclusive), one or
    the other. Returns {gene_id, symbol} or {region: "M:start-stop"}, then
    dataset, n_variants, variants: [{variant_id, pos, ac_het, ac_hom, an,
    max_heteroplasmy, filters}] sorted by (pos, variant_id). An unknown
    gene raises LookupError."""
    _reject_blank(gene_symbol=gene_symbol, gene_id=gene_id, dataset=dataset)
    _check_dataset(dataset)
    if (region_start is None) != (region_stop is None):
        raise ValueError("pass region_start and region_stop together")
    if region_start is not None:
        if gene_symbol or gene_id:
            raise ValueError("pass gene OR region, not both")
        data = _query(MITOCHONDRIAL_VARIANTS_REGION,
                      {"start": region_start, "stop": region_stop, "dataset": dataset})
        container = data.get("region") or {}
        scope = {"region": f"M:{region_start}-{region_stop}"}
    else:
        container, _ = _gene_query(MITOCHONDRIAL_VARIANTS_GENE, gene_symbol, gene_id,
                                   dataset)
        scope = {"gene_id": container["gene_id"], "symbol": container.get("symbol")}
    rows = sort_rows([build_mito_row(v)
                      for v in container.get("mitochondrial_variants") or []])
    return {**scope, "dataset": dataset, "n_variants": len(rows), "variants": rows}

"""HTTP bindings for this skill: Ensembl REST (1-based inclusive
coordinates on bare chromosome names, GRCh38 for human) answers gene,
transcript and protein lookups, cross-references, VEP variant consequences,
homology, sequence and region-overlap queries. Standard library only. Every
request goes through ENS, made from the skill's own copy of client.py, which
kernel.py loads by its path before this file: it paces, retries and sends only
to the site that client.json and the egress folder beside it declare.
kernel.py imports the six public operations (ensembl_lookup, ensembl_xrefs,
ensembl_vep_variant, ensembl_homology, ensembl_sequence,
ensembl_overlap_region); every other name here is internal."""

import json
import os
import re

from ensembl_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
ENS = Client("Ensembl REST")
# What every request hands ENS.send: JSON is asked for; a 400 comes back for _ens_answer to read,
# since Ensembl answers an unknown stable ID or symbol with 400, not 404.
ENS_SEND = {"headers": {"Accept": "application/json"}, "ok": (200, 400)}

DEFAULT_SPECIES = "homo_sapiens"
_HUMAN = ("homo_sapiens", "human", "hsapiens", "9606")

# Ensembl stable IDs: ENS + optional species code + a feature-type letter +
# a block of six or more digits (real IDs carry eleven), or LRG_N. The digit
# block keeps ENS-prefixed gene symbols (ENSA, ENSAP1) on the symbol route.
_STABLE_ID_RE = re.compile(r"^(ENS[A-Z]*[GTPER]\d{6,}|LRG_\d+)", re.IGNORECASE)

# VEP impact categories, most severe first.
_IMPACT_RANK = {"HIGH": 0, "MODERATE": 1, "LOW": 2, "MODIFIER": 3}

FASTA_WIDTH = 60


# ----------------------------------------------------------------- helpers

def _reject_blank(**named):
    """A provided but blank string never reaches an upstream."""
    bad = [name for name, value in named.items()
           if isinstance(value, str) and not value.strip()]
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


def _species(name):
    """Ensembl's spelling of a species name: "Homo sapiens" becomes homo_sapiens."""
    return "_".join(name.lower().split()) if isinstance(name, str) else name


def _region(region):
    """region without the commas that group a position's digits in threes (7:140,753,336-140,753,336).
    Any other comma stays."""
    return re.sub(r"(?<![\d,])\d{1,3}(?:,\d{3})+(?![\d,])", lambda m: m[0].replace(",", ""), str(region).strip())


def _require_cap(n, param):
    """Output caps must be >= 1: a negative cap would drop rows from the tail
    (Python slicing) or mean 'no limit' to UCSC, which also rejects 0."""
    n = int(n)
    if n < 1:
        raise ValueError(f"{param} must be >= 1 (got {n})")
    return n


def _error_message(body):
    """The upstream's own "error" string from a JSON body, else its first
    300 characters."""
    text = body.decode("utf-8", "replace")
    try:
        payload = json.loads(text)
    except ValueError:
        return text[:300]
    if isinstance(payload, dict) and payload.get("error"):
        return str(payload["error"])
    return text[:300]


def _ens_answer(response, soft=False):
    """Parsed JSON of one answer from Ensembl REST. With soft=True an HTTP
    400 whose message says "not found" or "no valid lookup found" gives None:
    Ensembl answers unknown stable IDs and symbols with 400, not 404. Any
    other 400 raises with Ensembl's message, cut and quoted."""
    if response.status == 400:
        message = _error_message(response.body)
        low = message.lower()
        if soft and ("no valid lookup found" in low or "not found" in low):
            return None
        raise RuntimeError(f"Ensembl REST {response.shown}: HTTP 400: {message[:300]!r}")
    return response.json()


# ----------------------------------------------------------------- Ensembl

def ensembl_lookup(query, species=DEFAULT_SPECIES, expand=False):
    """Look up an Ensembl gene, transcript or protein by stable ID, or a gene
    by symbol. Stable IDs (ENSG00000157764, ENST..., ENSP..., versions
    accepted, LRG_N) go to GET /lookup/id/{id}; anything else, including
    ENS-prefixed symbols such as ENSA, goes to GET
    /lookup/symbol/{species}/{symbol}, so species matters for symbols only.
    expand=True adds the child features (a gene's transcripts with their
    exons and translations). Returns {found, query, species, record}: record
    is Ensembl's dict or None; a gene's carries id, display_name,
    description, biotype, object_type, seq_region_name, start, end, strand
    (1-based inclusive), assembly_name, canonical_transcript and version."""
    _reject_blank(query=query, species=species)
    species = _species(species)
    q = str(query).strip()
    params = {"expand": 1 if expand else 0}
    if _STABLE_ID_RE.match(q):
        rec = _ens_answer(ENS.send("GET", "/lookup/id/{id}", path={"id": q}, query=params,
                                   **ENS_SEND), soft=True)
    else:
        rec = _ens_answer(ENS.send("GET", "/lookup/symbol/{species}/{symbol}",
                                   path={"species": species, "symbol": q}, query=params,
                                   **ENS_SEND), soft=True)
    return {"found": rec is not None, "query": q, "species": species, "record": rec}


def ensembl_xrefs(stable_id, external_db=None):
    """Cross-references of an Ensembl stable ID: GET /xrefs/id/{id}, with
    external_db (HGNC, EntrezGene, Uniprot_gn, MIM_GENE, RefSeq_mRNA, ...)
    as an exact database-name filter. Returns {stable_id, external_db,
    n_xrefs, xrefs}: the complete list sorted by (dbname, primary_id), each
    row Ensembl's dict with dbname, db_display_name, primary_id, display_id,
    description, synonyms, info_type and more. An ID Ensembl does not know
    gives n_xrefs 0, like an ID with no cross-references."""
    _reject_blank(stable_id=stable_id)
    sid = str(stable_id).strip()
    params = {"external_db": external_db} if external_db else None
    rows = _ens_answer(ENS.send("GET", "/xrefs/id/{id}", path={"id": sid}, query=params,
                                **ENS_SEND), soft=True) or []
    rows = sorted(rows, key=lambda r: (str(r.get("dbname", "")),
                                        str(r.get("primary_id", ""))))
    return {"stable_id": sid, "external_db": external_db,
            "n_xrefs": len(rows), "xrefs": rows}


def _summarize_vep_result(raw, max_consequences):
    tx = list(raw.get("transcript_consequences") or [])
    tx.sort(key=lambda t: (_IMPACT_RANK.get(t.get("impact"), 9), t.get("gene_id") or "",
                           t.get("transcript_id") or "", t.get("variant_allele") or ""))
    # An rsID's answer holds every alternate allele, and one allele's effect is not another's.
    genes = {}
    for t in tx:
        key = (t.get("gene_id") or "?", t.get("variant_allele") or "")
        g = genes.setdefault(key, {"gene_id": t.get("gene_id"),
                                   "gene_symbol": t.get("gene_symbol"),
                                   "variant_allele": t.get("variant_allele"),
                                   "worst_impact": t.get("impact"),
                                   "n_transcripts": 0})
        g["n_transcripts"] += 1
        if _IMPACT_RANK.get(t.get("impact"), 9) < _IMPACT_RANK.get(g["worst_impact"], 9):
            g["worst_impact"] = t.get("impact")
    capped = tx[:max_consequences]
    coloc = []
    for cv in raw.get("colocated_variants") or []:
        coloc.append({k: cv.get(k) for k in
                      ("id", "allele_string", "clin_sig", "clin_sig_allele",
                       "somatic", "phenotype_or_disease", "start", "end")
                      if cv.get(k) is not None})
    return {
        "input": raw.get("input"),
        "assembly_name": raw.get("assembly_name"),
        "seq_region_name": raw.get("seq_region_name"),
        "start": raw.get("start"), "end": raw.get("end"),
        "strand": raw.get("strand"),
        "allele_string": raw.get("allele_string"),
        "most_severe_consequence": raw.get("most_severe_consequence"),
        "genes": sorted(genes.values(),
                        key=lambda g: (_IMPACT_RANK.get(g["worst_impact"], 9),
                                       g["gene_id"] or "", g["variant_allele"] or "")),
        "n_transcript_consequences": len(tx),
        "transcript_consequences_truncated": len(tx) > len(capped),
        "transcript_consequences": capped,
        "n_regulatory_feature_consequences":
            len(raw.get("regulatory_feature_consequences") or []),
        "n_motif_feature_consequences":
            len(raw.get("motif_feature_consequences") or []),
        "colocated_variants": coloc,
    }


def ensembl_vep_variant(variant_id=None, region=None, allele=None,
                        species=DEFAULT_SPECIES, max_consequences=25):
    """Variant consequences from Ensembl VEP. Pass either variant_id (dbSNP
    rs7412, COSMIC COSV52986153, HGMD) for GET /vep/{species}/id/{id}, or
    region plus allele for GET /vep/{species}/region/{region}/{allele}:
    region is 1-based inclusive "chrom:start-end" on GRCh38 for human (SNV:
    start == end; insertion: start = end + 1; an optional :1 or :-1 strand
    suffix), allele the variant allele on the forward strand ("-" for a
    deletion). Returns {query, n_results, results}; each result has input,
    assembly_name, seq_region_name, start, end, strand, allele_string,
    most_severe_consequence (over every alternate allele of an rsID), genes
    [{gene_id, gene_symbol, variant_allele, worst_impact, n_transcripts}],
    n_transcript_consequences (the full count, over every allele),
    transcript_consequences_truncated, transcript_consequences (most severe
    first by impact HIGH > MODERATE > LOW > MODIFIER, at most
    max_consequences of VEP's dicts: transcript_id, variant_allele, gene_id,
    gene_symbol, consequence_terms, impact, biotype and, for coding changes,
    amino_acids, codons, protein_start, protein_end, sift_* and polyphen_*),
    n_regulatory_feature_consequences, n_motif_feature_consequences and
    colocated_variants [{id, allele_string, clin_sig, clin_sig_allele,
    somatic, phenotype_or_disease, start, end} with absent keys left out].
    An rsID Ensembl does not know raises RuntimeError with Ensembl's
    message."""
    if (variant_id is None) == (region is None and allele is None):
        raise ValueError("pass exactly one of: variant_id, or region + allele")
    max_consequences = _require_cap(max_consequences, "max_consequences")
    _reject_blank(variant_id=variant_id, region=region, allele=allele, species=species)
    species = _species(species)
    if variant_id is not None:
        vid = str(variant_id).strip()
        raws = _ens_answer(ENS.send("GET", "/vep/{species}/id/{id}",
                                    path={"species": species, "id": vid}, **ENS_SEND))
        query = {"variant_id": vid, "species": species}
    else:
        if region is None or allele is None:
            raise ValueError("the region route needs both region and allele")
        reg, alt = _region(region), str(allele).strip().upper()
        raws = _ens_answer(ENS.send("GET", "/vep/{species}/region/{region}/{allele}",
                                    path={"species": species, "region": reg, "allele": alt},
                                    **ENS_SEND))
        query = {"region": reg, "allele": alt, "species": species}
    results = [_summarize_vep_result(r, max_consequences) for r in raws or []]
    return {"query": query, "n_results": len(results), "results": results}


def ensembl_homology(gene_symbol=None, gene_id=None, homology_type="orthologues",
                     target_species=None, target_taxon=None,
                     species=DEFAULT_SPECIES, max_homologies=200):
    """Orthologues or paralogues of a gene from Ensembl Compara, as
    condensed rows without alignments. Pass exactly one of gene_symbol
    (resolved first with GET /lookup/symbol/{species}/{symbol}) or
    gene_id; then GET /homology/id/{species}/{id}?format=condensed&type=
    with homology_type orthologues, paralogues or projections and optional
    target_species (mus_musculus) or target_taxon (an NCBI taxon such as
    9443 for primates; the two combine as OR upstream). Returns {gene_id,
    gene_symbol (Ensembl's display_name when resolved), species,
    homology_type, target_species, target_taxon, n_total (the complete
    count), homologies_truncated, homologies}: at most max_homologies rows
    sorted by (species, id) (the default cap of 200 is about the size of a human
    gene's vertebrate orthologue set, so an unrestricted query is often
    truncated; narrow with target_species or target_taxon, or raise the cap),
    each {type (ortholog_one2one,
    ortholog_one2many, within_species_paralog, ...), species, id,
    protein_id, taxonomy_level, method_link_type}. A symbol Ensembl cannot
    resolve raises ValueError, and so does a gene_id that is human where
    species is not, or the reverse; an unknown or retired gene_id gives n_total
    0. The /homology/symbol route is not used because it stalls."""
    if (gene_symbol is None) == (gene_id is None):
        raise ValueError("pass exactly one of gene_symbol / gene_id")
    max_homologies = _require_cap(max_homologies, "max_homologies")
    _reject_blank(gene_symbol=gene_symbol, gene_id=gene_id, homology_type=homology_type,
                  target_species=target_species, species=species)
    species, target_species = _species(species), _species(target_species)
    symbol = gene_symbol
    if gene_id is None:
        sym = str(gene_symbol).strip()
        rec = _ens_answer(ENS.send("GET", "/lookup/symbol/{species}/{symbol}",
                                   path={"species": species, "symbol": sym},
                                   query={"expand": 0}, **ENS_SEND), soft=True)
        if rec is None:
            raise ValueError(f"no Ensembl gene found for symbol {sym!r} "
                             f"in species {species!r}")
        gene_id = rec["id"]
        symbol = rec.get("display_name", sym)
    gid = str(gene_id).strip()
    # Under another species Ensembl answers as if the gene had no homologues.
    human_id = re.match(r"ENSG\d|LRG_", gid, re.IGNORECASE) is not None
    if gene_symbol is None and human_id != (str(species) in _HUMAN):
        raise ValueError(f"{gid!r} is not a gene ID of species {species!r}: species is the ID's own, "
                         "and the species to find homologues in is target_species")
    params = {"format": "condensed", "type": homology_type}
    if target_species:
        params["target_species"] = target_species
    if target_taxon:
        params["target_taxon"] = target_taxon
    payload = _ens_answer(ENS.send("GET", "/homology/id/{species}/{id}",
                                   path={"species": species, "id": gid}, query=params,
                                   **ENS_SEND), soft=True)
    data = (payload.get("data") or []) if isinstance(payload, dict) else []
    rows = (data[0].get("homologies") or []) if data else []
    rows = sorted(rows, key=lambda r: (str(r.get("species", "")), str(r.get("id", ""))))
    capped = rows[:max_homologies]
    return {"gene_id": gid, "gene_symbol": symbol, "species": species,
            "homology_type": homology_type,
            "target_species": target_species, "target_taxon": target_taxon,
            "n_total": len(rows), "homologies_truncated": len(rows) > len(capped),
            "homologies": capped}


def _write_fasta(seq_id, description, seq, out_path):
    header = ">" + str(seq_id) + (" " + str(description) if description else "")
    lines = [seq[i:i + FASTA_WIDTH] for i in range(0, len(seq), FASTA_WIDTH)]
    text = header + "\n" + "\n".join(lines) + "\n"
    folder = os.path.dirname(out_path)
    if folder:
        os.makedirs(folder, exist_ok=True)
    with open(out_path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)
    return os.path.abspath(out_path), len(text.encode("utf-8"))


def ensembl_sequence(stable_id=None, region=None, species=DEFAULT_SPECIES,
                     seq_type="genomic", out_path=None):
    """Sequence from Ensembl. Pass exactly one of stable_id (GET
    /sequence/id/{id}?type= with seq_type genomic, the unspliced span,
    cdna, cds or protein; protein only for ENST and ENSP IDs) or region (GET
    /sequence/region/{species}/{region}, 1-based inclusive
    "chrom:start-end" or "chrom:start..end", at most 10 Mb, always genomic
    DNA, so seq_type is reported as "genomic"). Returns {found, query,
    seq_type, id, description (Ensembl's desc), molecule, length (bases or
    residues), seq}; with out_path the sequence is written there as FASTA
    (">id description", 60 columns a line) and path and size_bytes replace
    seq. An unknown stable ID gives found False with None fields; a
    malformed or oversized region raises RuntimeError with Ensembl's
    message. A gene's genomic span can be megabases: prefer cdna, cds or
    protein by transcript, or sub-regions."""
    if (stable_id is None) == (region is None):
        raise ValueError("pass exactly one of stable_id / region")
    _reject_blank(stable_id=stable_id, region=region, species=species,
                  seq_type=seq_type, out_path=out_path)
    species = _species(species)
    if stable_id is not None:
        sid = str(stable_id).strip()
        raw = _ens_answer(ENS.send("GET", "/sequence/id/{id}", path={"id": sid},
                                   query={"type": seq_type}, **ENS_SEND), soft=True)
        query = {"stable_id": sid}
    else:
        reg = _region(region)
        raw = _ens_answer(ENS.send("GET", "/sequence/region/{species}/{region}",
                                   path={"species": species, "region": reg}, **ENS_SEND))
        query = {"region": reg, "species": species}
        seq_type = "genomic"
    if raw is None:
        return {"found": False, "query": query, "seq_type": seq_type, "id": None,
                "description": None, "molecule": None, "length": None, "seq": None}
    seq = raw.get("seq") or ""
    result = {"found": True, "query": query, "seq_type": seq_type,
              "id": raw.get("id"), "description": raw.get("desc"),
              "molecule": raw.get("molecule"), "length": len(seq)}
    if out_path:
        path, size = _write_fasta(raw.get("id") or query.get("stable_id") or
                                  query.get("region"), raw.get("desc"), seq,
                                  str(out_path))
        result["path"] = path
        result["size_bytes"] = size
    else:
        result["seq"] = seq
    return result


def ensembl_overlap_region(region, feature="gene", species=DEFAULT_SPECIES,
                           max_features=500):
    """Ensembl features overlapping a region: GET
    /overlap/region/{species}/{region}?feature= for a 1-based inclusive
    "chrom:start-end" (GRCh38 for human; Ensembl rejects spans over 5 Mb
    with HTTP 400) and feature gene, transcript, exon, cds, regulatory (the
    Regulatory Build: enhancers, promoters, CTCF sites), motif, repeat,
    variation, structural_variation, band, simple or misc. Returns {region,
    species, feature, n_total (the complete count), features_truncated,
    features}: at most max_features of Ensembl's dicts sorted by (start,
    id); genes carry id, external_name, biotype, description, start, end,
    strand, canonical_transcript; regulatory features id, description,
    start, end, extended_start, extended_end. An empty region gives n_total
    0."""
    max_features = _require_cap(max_features, "max_features")
    _reject_blank(region=region, feature=feature, species=species)
    species = _species(species)
    reg = _region(region)
    rows = _ens_answer(ENS.send("GET", "/overlap/region/{species}/{region}",
                                path={"species": species, "region": reg},
                                query={"feature": feature}, **ENS_SEND)) or []
    rows = sorted(rows, key=lambda r: (r.get("start") or 0, str(r.get("id", ""))))
    capped = rows[:max_features]
    return {"region": reg, "species": species, "feature": feature,
            "n_total": len(rows), "features_truncated": len(rows) > len(capped),
            "features": capped}

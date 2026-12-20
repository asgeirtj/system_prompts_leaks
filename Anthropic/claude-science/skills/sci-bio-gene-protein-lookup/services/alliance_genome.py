"""HTTP bindings for this skill: curated model-organism gene data at the
Alliance of Genome Resources. Standard library only. Every request goes
through ALLIANCE, made from the skill's own copy of client.py, which kernel.py
loads by its path before this file: it paces, retries and sends only to the
site that client.json and the egress folder beside it declare. kernel.py
imports the six public operations; every other name here is internal."""

import re

from alliance_genome_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
# decompress=False asks for uncompressed answers, so that none goes through C decompression code.
ALLIANCE = Client("Alliance of Genome Resources", decompress=False)

# The forms that both copies of egress/www.alliancegenome.org.json declare: keep them in step.
_GENE_ID = re.compile(r"(AGRKB:\d{9,18}|FB:FBgn\d{7}|WB:WBGene\d{8}|SGD:S\d{9}|(MGI|RGD|HGNC):\d{1,9}"
                      r"|ZFIN:ZDB-[A-Z_]{1,20}-\d{6}-\d{1,6}|Xenbase:XB-GENE-\d{1,9}|RefSeq:YP_\d{9})",
                      re.ASCII)
_DISEASE_ID = re.compile(r"DOID:\d{1,8}", re.ASCII)
PAGE_MOST = 10000
OFFSET_MOST = 5000
ALLIANCE_SPECIES = ("Caenorhabditis elegans", "Danio rerio", "Drosophila melanogaster",
                    "Homo sapiens", "Mus musculus", "Rattus norvegicus",
                    "Saccharomyces cerevisiae", "Xenopus laevis", "Xenopus tropicalis")


def _gene_id(value):
    if not isinstance(value, str) or not _GENE_ID.fullmatch(value.strip()):
        raise ValueError("gene_id must be an Alliance gene ID such as FB:FBgn0000490 (find it with "
                         f"search_alliance_genes), got {value!r}")
    return value.strip()


def _checked_count(value, what, least, most):
    if type(value) is not int or not least <= value <= most:
        raise ValueError(f"{what} must be an integer from {least} to {most}, got {value!r}")
    return value


def _part(parent, key):
    """parent[key] when both are dicts, else an empty dict."""
    value = parent.get(key) if isinstance(parent, dict) else None
    return value if isinstance(value, dict) else {}


def _label(value):
    """The text of a label, which is sent as a string or as {displayText}."""
    return value.get("displayText") if isinstance(value, dict) else value


def _distinct(values):
    kept = [v for v in values if v]
    if not all(isinstance(v, str) for v in kept):
        raise _changed("text where a name or ID belongs")
    return list(dict.fromkeys(kept))


def _changed(what):
    return RuntimeError(f"the Alliance's answer has no {what}, so this call can't read it. "
                        "The site may have changed its format, or it has no such record.")


def _rows(answer, *needs):
    """The rows and total of a list's answer. A row with none of the keys in needs raises, so
    that a change of the site's form cannot read as rows of empty fields."""
    rows = answer.get("results") if isinstance(answer, dict) else None
    if not isinstance(rows, list) or type(answer.get("total")) is not int:
        raise _changed("'results' list with a 'total'")
    if not all(isinstance(row, dict) and any(row.get(key) for key in needs) for row in rows):
        raise _changed(f"{' or '.join(map(repr, needs))} in each row")
    return rows, answer["total"]


def _items(parent, key):
    """parent's list of dicts at key, empty when it is absent."""
    value = parent.get(key) or []
    if not isinstance(value, list) or not all(isinstance(item, dict) for item in value):
        raise _changed(f"list of records at {key!r}")
    return value


def _identified(records, key):
    """records, or an error where one has no ID at key: its row's inner form has changed."""
    if not all(record[key] for record in records):
        raise _changed(f"ID to read as {key} in each row")
    return records


def _paged(records, total, limit, page):
    return {"total": total, "n_records": len(records), "page": page,
            "next_page": page + 1 if records and page * limit < total and page < PAGE_MOST else None,
            "records": records}


def _note(gene, kind):
    """The text of the gene's notes of one type, or None."""
    texts = _distinct(note.get("freeText") for note in _items(gene, "relatedNotes")
                      if _part(note, "noteType").get("name") == kind)
    return "\n".join(texts) or None


def _id(record):
    """The database's own ID of a gene, allele or model, else the Alliance's."""
    return record.get("primaryExternalId") or record.get("modInternalId") or record.get("curie")


def _species(taxon):
    # The taxon's own name can carry a strain, which search's species names don't.
    return _part(taxon, "species").get("fullName") or taxon.get("name")


def _references(row):
    """The PubMed or database IDs of a row's references."""
    return _distinct(
        [r.get("referenceID") or r.get("curie") for r in _items(row, "references")]
        + [p.get("referencedCurie") or p.get("curie") or p.get("referenceID")
           for p in _items(row, "pubmedPublications")])


def search_alliance_genes(query, species=None, limit=20, offset=0):
    """Genes at the Alliance of Genome Resources that match a symbol, name or
    ID. species is None or a scientific name in ALLIANCE_SPECIES. Returns
    {query, species, total, n_records, next_offset, records: [{gene_id,
    symbol, name, species, gene_type, synonyms, description}]}."""
    if not isinstance(query, str) or not 0 < len(query.strip()) <= 200:
        raise ValueError("query must be 1 to 200 characters")
    if species is not None and species not in ALLIANCE_SPECIES:
        raise ValueError(f"species must be one of {ALLIANCE_SPECIES} or None, got {species!r}")
    _checked_count(limit, "limit", 1, 50)
    _checked_count(offset, "offset", 0, OFFSET_MOST)
    answer = ALLIANCE.get_json("/api/search", query={
        "q": query.strip(), "category": "gene_search_result", "species": species,
        "limit": limit, "offset": offset})
    rows, total = _rows(answer, "primaryExternalId", "curie")
    if any(r.get("category", "gene_search_result") != "gene_search_result" for r in rows):
        raise RuntimeError("the Alliance's search returned a hit that isn't a gene, so this call can't read it.")
    records = [{"gene_id": r.get("primaryExternalId") or r["curie"], "symbol": r.get("symbol"), "name": r.get("name"),
                "species": r.get("species"), "gene_type": r.get("soTermName"),
                "synonyms": r.get("synonyms") or [],
                "description": r.get("geneDescription") or r.get("automatedGeneDescription")}
               for r in rows]
    if records and not any(_GENE_ID.fullmatch(str(r["gene_id"])) for r in records):
        raise _changed("gene ID in a form the other calls take")
    after = offset + len(records)
    return {"query": query.strip(), "species": species, "total": total, "n_records": len(records),
            "next_offset": after if records and after < total and after <= OFFSET_MOST else None,
            "records": records}


def get_alliance_gene(gene_id):
    """One gene's summary by Alliance ID. Returns {gene_id, symbol, name,
    species, taxon_id, gene_type, synopsis, automated_synopsis, synonyms,
    secondary_ids, cross_references}."""
    gene_id = _gene_id(gene_id)
    gene = _part(ALLIANCE.get_json("/api/gene/{id}", path={"id": gene_id}), "gene")
    if not gene.get("primaryExternalId"):
        raise _changed("gene with a 'primaryExternalId'")
    taxon = _part(gene, "taxon")
    return {"gene_id": gene["primaryExternalId"], "symbol": _label(gene.get("geneSymbol")),
            "name": _label(gene.get("geneFullName")),
            "species": _species(taxon),
            "taxon_id": taxon.get("curie"), "gene_type": _part(gene, "geneType").get("name"),
            "synopsis": _note(gene, "MOD_provided_gene_description") or gene.get("geneSynopsis"),
            "automated_synopsis": (_note(gene, "automated_gene_description")
                                   or gene.get("automatedGeneSynopsis")),
            "synonyms": _distinct(_label(s) for s in gene.get("geneSynonyms") or []),
            "secondary_ids": _distinct(s.get("secondaryId")
                                       for s in _items(gene, "geneSecondaryIds")),
            "cross_references": _distinct(x.get("referencedCurie")
                                          for x in _items(gene, "crossReferences"))}


def get_alliance_phenotypes(gene_id, limit=20, page=1):
    """One page of a gene's curated phenotypes. Returns {gene_id, total,
    n_records, page, next_page, records: [{phenotype, terms: [{id, name}],
    observed_in, conditions, providers, references}]}; observed_in holds the
    IDs of the alleles, models or genes that the statement was made on."""
    gene_id = _gene_id(gene_id)
    _checked_count(limit, "limit", 1, 100)
    _checked_count(page, "page", 1, PAGE_MOST)
    answer = ALLIANCE.get_json("/api/gene/{id}/phenotypes", path={"id": gene_id},
                               query={"limit": limit, "page": page})
    rows, total = _rows(answer, "phenotypeStatement")
    records = []
    for row in rows:
        notes = _items(row, "primaryAnnotations")
        terms = {t["curie"]: t.get("name")
                 for n in notes for t in _items(n, "phenotypeTerms") if t.get("curie")}
        records.append({
            "phenotype": row["phenotypeStatement"],
            "terms": [{"id": i, "name": name} for i, name in terms.items()],
            "observed_in": _distinct(_id(_part(n, "phenotypeAnnotationSubject")) for n in notes),
            "conditions": _distinct(c.get("conditionSummary") for n in notes
                                    for rel in _items(n, "conditionRelations")
                                    for c in _items(rel, "conditions")),
            "providers": _distinct(_part(n, "dataProvider").get("abbreviation") for n in notes),
            "references": _references(row)})
    return {"gene_id": gene_id, **_paged(records, total, limit, page)}


def get_alliance_alleles(gene_id, limit=20, page=1):
    """One page of a gene's alleles and variants. Returns {gene_id, total,
    n_records, page, next_page, records: [{allele_id, symbol, category,
    alteration_type, has_disease, has_phenotype, variant_count, hgvs}]}."""
    gene_id = _gene_id(gene_id)
    _checked_count(limit, "limit", 1, 100)
    _checked_count(page, "page", 1, PAGE_MOST)
    answer = ALLIANCE.get_json("/api/gene/{id}/alleles", path={"id": gene_id},
                               query={"limit": limit, "page": page})
    rows, total = _rows(answer, "allele", "variantList")
    records = []
    for row in rows:
        allele, variants = _part(row, "allele"), _items(row, "variantList")
        # The site leaves the "allele" key out of a row for a variant with no allele.
        if (row.get("allele") or row.get("category") == "allele_summary") and not _id(allele):
            raise _changed("ID to read as allele_id in each row")
        records.append({
            "allele_id": _id(allele),
            "symbol": _label(allele.get("alleleSymbol")), "category": row.get("category"),
            "alteration_type": row.get("alterationType"), "has_disease": row.get("hasDisease"),
            "has_phenotype": row.get("hasPhenotype"), "variant_count": len(variants),
            "hgvs": _distinct(place.get("hgvs") for v in variants
                              for place in _items(v, "curatedVariantGenomicLocations"))})
    return {"gene_id": gene_id, **_paged(records, total, limit, page)}


def get_alliance_models(gene_id, limit=20, page=1):
    """One page of the strains and genotypes (models) that involve a gene.
    Returns {gene_id, total, n_records, page, next_page, records: [{model_id,
    name, subtype, phenotypes, diseases: [{id, name, association}]}]}."""
    gene_id = _gene_id(gene_id)
    _checked_count(limit, "limit", 1, 100)
    _checked_count(page, "page", 1, PAGE_MOST)
    answer = ALLIANCE.get_json("/api/gene/{id}/models", path={"id": gene_id},
                               query={"limit": limit, "page": page})
    rows, total = _rows(answer, "model")
    records = []
    for row in rows:
        model = _part(row, "model")
        diseases = []
        for item in _items(row, "diseaseModels"):
            disease = _part(item, "disease")
            # The name can stand beside an empty disease object, with no ID.
            diseases.append({"id": disease.get("curie"),
                             "name": disease.get("name") or item.get("diseaseModel"),
                             "association": item.get("associationType")})
        records.append({
            "model_id": _id(model),
            "name": _label(model.get("agmFullName")) or model.get("name"),
            "subtype": _part(model, "subtype").get("name"),
            "phenotypes": row.get("associatedPhenotype") or [], "diseases": diseases})
    return {"gene_id": gene_id, **_paged(_identified(records, "model_id"), total, limit, page)}


def get_alliance_disease_genes(disease_id, limit=20, page=1):
    """One page of the genes annotated to a Disease Ontology term, in every
    species the Alliance covers. Returns {disease_id, total, n_records, page,
    next_page, records: [{gene_id, symbol, species, taxon_id, disease_id, disease,
    association, relations, evidence, negated_count, annotation_count, providers,
    references}]}; negated_count counts annotations that say NOT, and is None
    when the row came without annotations."""
    if not isinstance(disease_id, str) or not _DISEASE_ID.fullmatch(disease_id.strip()):
        raise ValueError("disease_id must be a Disease Ontology ID such as DOID:14330, "
                         f"got {disease_id!r}")
    disease_id = disease_id.strip()
    _checked_count(limit, "limit", 1, 100)
    _checked_count(page, "page", 1, PAGE_MOST)
    answer = ALLIANCE.get_json("/api/disease/{id}/genes", path={"id": disease_id},
                               query={"limit": limit, "page": page})
    rows, total = _rows(answer, "subject")
    records = []
    for row in rows:
        gene, term = _part(row, "subject"), _part(row, "object")
        notes = _items(row, "primaryAnnotations")
        records.append({
            "gene_id": _id(gene),
            "symbol": _label(gene.get("geneSymbol")) or gene.get("symbol"),
            "species": _species(_part(gene, "taxon")),
            "taxon_id": _part(gene, "taxon").get("curie"),
            "disease_id": term.get("curie"), "disease": term.get("name"),
            "association": row.get("generatedRelationString"),
            "relations": _distinct(_part(n, "relation").get("name") for n in notes),
            "evidence": _distinct(e.get("abbreviation") or e.get("name")
                                  for n in notes for e in _items(n, "evidenceCodes")),
            # Unknown, not zero, where a row comes without its annotations.
            "negated_count": sum(1 for n in notes if n.get("negated")) if notes else None,
            "annotation_count": len(notes) or None,
            "providers": _distinct(_part(n, "dataProvider").get("abbreviation") for n in notes),
            "references": _references(row)})
    return {"disease_id": disease_id, **_paged(_identified(records, "gene_id"), total, limit, page)}

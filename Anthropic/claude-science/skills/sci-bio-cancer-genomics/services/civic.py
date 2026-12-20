"""HTTP bindings for this skill: CIViC genes, variants, evidence items,
assertions, molecular profiles, diseases and therapies over its GraphQL API
(Relay cursor pages walked to completion and checked against totalCount).
Standard library only. Every request goes through CIVIC, made from the
skill's own copy of client.py, which kernel.py loads by its path before this
file: it paces, retries and sends only to the site that client.json and the
egress folder beside it declare. kernel.py imports the twelve public operations
(civic_search_genes, civic_gene_variants, civic_get_variant,
civic_search_variants, civic_get_evidence_item, civic_search_evidence,
civic_get_assertion, civic_search_assertions, civic_get_molecular_profile,
civic_search_molecular_profiles, civic_search_diseases,
civic_search_therapies); every other name here is internal."""

import json

from civic_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
CIVIC = Client("CIViC")


def _reject_blank(**named):
    """The blank-input guard: a provided but
    blank string criterion never reaches an upstream."""
    bad = sorted(k for k, v in named.items() if isinstance(v, str) and not v.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


# --------------------------------------------------------------------- CIViC

CIVIC_PAGE_SIZE = 100  # the server caps first at 100 whatever is requested

GENE_FIELDS = """
  id
  name
  entrezId
  fullName
  featureAliases
  description
  link
"""

VARIANT_CORE_FIELDS = """
  id
  name
  link
  variantAliases
  variantTypes { id name soid }
  feature { id name }
  singleVariantMolecularProfileId
  ... on GeneVariant {
    alleleRegistryId
    clinvarIds
    hgvsDescriptions
    coordinates {
      chromosome
      start
      stop
      referenceBases
      variantBases
      referenceBuild
      ensemblVersion
      representativeTranscript
    }
  }
"""

EVIDENCE_FIELDS = """
  id
  name
  status
  evidenceLevel
  evidenceType
  evidenceDirection
  significance
  evidenceRating
  variantOrigin
  therapyInteractionType
  description
  link
  disease { id name doid displayName }
  therapies { id name ncitId }
  molecularProfile { id name }
  source { id sourceType citationId citation }
  phenotypes { id hpoId name }
"""

ASSERTION_FIELDS = """
  id
  name
  status
  assertionType
  assertionDirection
  significance
  ampLevel
  summary
  description
  link
  variantOrigin
  therapyInteractionType
  regulatoryApproval
  fdaCompanionTest
  nccnGuideline { id name }
  nccnGuidelineVersion
  acmgCodes { id code }
  clingenCodes { id code }
  disease { id name doid displayName }
  therapies { id name ncitId }
  molecularProfile { id name }
  phenotypes { id hpoId name }
  evidenceItemsCount
"""

MOLECULAR_PROFILE_FIELDS = """
  id
  name
  rawName
  link
  description
  molecularProfileScore
  isComplex
  isMultiVariant
  molecularProfileAliases
  variants { id name feature { id name } }
  evidenceCountsByStatus { acceptedCount submittedCount rejectedCount }
"""

DISEASE_FIELDS = """
  id
  name
  displayName
  doid
  diseaseUrl
  diseaseAliases
  link
"""

THERAPY_FIELDS = """
  id
  name
  ncitId
  therapyUrl
  therapyAliases
  link
"""

# python keyword -> (GraphQL argument, GraphQL type); enum values pass verbatim.
EVIDENCE_FILTERS = {
    "disease_name": ("diseaseName", "String"),
    "therapy_name": ("therapyName", "String"),
    "evidence_level": ("evidenceLevel", "EvidenceLevel"),
    "evidence_type": ("evidenceType", "EvidenceType"),
    "evidence_direction": ("evidenceDirection", "EvidenceDirection"),
    "significance": ("significance", "EvidenceSignificance"),
    "variant_origin": ("variantOrigin", "VariantOrigin"),
    "evidence_rating": ("evidenceRating", "Int"),
    "status": ("status", "EvidenceStatusFilter"),
    "molecular_profile_name": ("molecularProfileName", "String"),
    "molecular_profile_id": ("molecularProfileId", "Int"),
    "variant_id": ("variantId", "Int"),
    "disease_id": ("diseaseId", "Int"),
    "therapy_id": ("therapyId", "Int"),
    "phenotype_id": ("phenotypeId", "Int"),
    "source_id": ("sourceId", "Int"),
    "assertion_id": ("assertionId", "Int"),
}
ASSERTION_FILTERS = {
    "disease_name": ("diseaseName", "String"),
    "therapy_name": ("therapyName", "String"),
    "assertion_type": ("assertionType", "EvidenceType"),
    "assertion_direction": ("assertionDirection", "EvidenceDirection"),
    "significance": ("significance", "AssertionSignificance"),
    "amp_level": ("ampLevel", "AmpLevel"),
    "status": ("status", "EvidenceStatusFilter"),
    "molecular_profile_name": ("molecularProfileName", "String"),
    "molecular_profile_id": ("molecularProfileId", "Int"),
    "variant_id": ("variantId", "Int"),
    "variant_name": ("variantName", "String"),
    "disease_id": ("diseaseId", "Int"),
    "therapy_id": ("therapyId", "Int"),
    "phenotype_id": ("phenotypeId", "Int"),
    "evidence_id": ("evidenceId", "Int"),
    "summary": ("summary", "String"),
}

_LIST_SORT_KEYS = {
    "variantTypes": lambda d: (d.get("soid") or "", d.get("id") or 0),
    "therapies": lambda d: (d.get("id") or 0),
    "phenotypes": lambda d: (d.get("id") or 0),
    "acmgCodes": lambda d: (d.get("code") or ""),
    "clingenCodes": lambda d: (d.get("code") or ""),
    "variants": lambda d: (d.get("id") or 0),
}
_STRING_LIST_FIELDS = {
    "featureAliases", "variantAliases", "hgvsDescriptions", "clinvarIds",
    "molecularProfileAliases", "diseaseAliases", "therapyAliases",
}


def _whole_link(link):
    """A record's link as a whole address on the site that client.json names,
    when CIViC sent a path of its own ("/assertions/7"); None for anything else
    (a whole address of any host, no single leading slash, a piece that cannot
    go into an address)."""
    if isinstance(link, str) and link.startswith("/") and not link.startswith("//"):
        try:
            return CIVIC.address("/{+p}", path={"p": link[1:]})
        except ValueError:
            pass
    return None


def _normalize(obj, parent_key=None):
    """Sort CIViC's unordered collections so records are order-stable; the
    connection's node list itself keeps the server's order. Whatever stands
    under the key "link", at any depth, becomes a whole address or None
    (_whole_link)."""
    if isinstance(obj, dict):
        return {k: _whole_link(v) if k == "link" else _normalize(v, k) for k, v in obj.items()}
    if isinstance(obj, list):
        items = [_normalize(v, parent_key) for v in obj]
        if parent_key in _STRING_LIST_FIELDS:
            return sorted(items, key=lambda s: (s is None, s))
        if parent_key in _LIST_SORT_KEYS and all(isinstance(i, dict) for i in items):
            return sorted(items, key=_LIST_SORT_KEYS[parent_key])
        return items
    return obj


def _civic_execute(query, variables=None):
    """POST one GraphQL operation to CIViC and return its data object. A
    response carrying an errors array is deterministic (bad field, bad enum
    value), so it raises RuntimeError at once instead of being retried. The
    POST only reads, so it may be sent again when it fails: repeatable=True."""
    payload = CIVIC.post_json("/api/graphql", repeatable=True,
                              body={"query": query, "variables": variables or {}})
    if not isinstance(payload, dict):
        raise RuntimeError(f"unexpected CIViC response: {str(payload)[:200]!r}")
    if payload.get("errors"):
        raise RuntimeError(f"CIViC GraphQL error: {json.dumps(payload['errors'])[:300]!r}")
    return payload.get("data") or {}


def _civic_paged(field, arg_decls, arg_refs, variables, node_fields):
    """Walk one Relay connection to completion, 100 nodes a page, and verify
    the node count against the connection's totalCount."""
    query = f"""
        query Paged($first: Int, $after: String{arg_decls}) {{
          conn: {field}(first: $first, after: $after{arg_refs}) {{
            totalCount
            pageInfo {{ hasNextPage endCursor }}
            nodes {{ {node_fields} }}
          }}
        }}"""
    nodes, after, total, pages = [], None, None, 0
    while True:
        d = _civic_execute(query, {**variables, "first": CIVIC_PAGE_SIZE, "after": after})
        conn = d["conn"]
        total = conn["totalCount"]
        nodes.extend(conn["nodes"])
        pages += 1
        if not conn["pageInfo"]["hasNextPage"]:
            break
        after = conn["pageInfo"]["endCursor"]
    if len(nodes) != total:
        raise RuntimeError(f"{field}: retrieved {len(nodes)} nodes but totalCount={repr(total)[:60]}")
    return {"total_count": total, "pages_fetched": pages,
            "records": [_normalize(n) for n in nodes]}


def _civic_single(field, entity_id, node_fields):
    query = f"""
        query Single($id: Int!) {{
          node: {field}(id: $id) {{ {node_fields} }}
        }}"""
    d = _civic_execute(query, {"id": entity_id})
    rec = d.get("node")
    return {"query": {"mode": field, "id": entity_id}, "found": rec is not None,
            "record": _normalize(rec) if rec is not None else None}


def _civic_filtered(field, filters, allowed, node_fields, sort_type, mode):
    decls, refs, var = [], [], {}
    for key, value in filters.items():
        if key not in allowed:
            raise ValueError(f"unsupported filter {key!r}; allowed: {sorted(allowed)}")
        gql_arg, gql_type = allowed[key]
        vname = f"f_{gql_arg}"
        decls.append(f", ${vname}: {gql_type}")
        refs.append(f", {gql_arg}: ${vname}")
        var[vname] = value
    decls.append(f", $sb: {sort_type}")
    refs.append(", sortBy: $sb")
    var["sb"] = {"column": "ID", "direction": "ASC"}
    out = _civic_paged(field, "".join(decls), "".join(refs), var, node_fields)
    out["query"] = {"mode": mode, "filters": dict(filters)}
    return out


def _civic_name_search(field, name, node_fields, mode):
    if not isinstance(name, str) or not name.strip():
        raise ValueError("name must be non-empty")
    out = _civic_paged(field, ", $name: String", ", name: $name", {"name": name}, node_fields)
    out["query"] = {"mode": mode, "name": name}
    out["records"].sort(key=lambda r: r["id"])
    return out


def civic_search_genes(entrez_symbol):
    """CIViC gene records for an exact Entrez symbol ("BRAF"):
    genes(entrezSymbols: [symbol]). Returns {total_count, pages_fetched,
    records: [{id (the CIViC gene id civic_gene_variants takes), name,
    entrezId, fullName, featureAliases, description, link}], query}."""
    _reject_blank(entrez_symbol=entrez_symbol)
    out = _civic_paged("genes", ", $sym: [String!]", ", entrezSymbols: $sym",
                       {"sym": [entrez_symbol]}, GENE_FIELDS)
    out["query"] = {"mode": "search_genes", "entrez_symbol": entrez_symbol}
    return out


def civic_gene_variants(gene_id):
    """Every variant of one CIViC gene id: variants(geneId:), all pages.
    Returns {total_count, pages_fetched, records: [{id, name, link,
    variantAliases, variantTypes: [{id, name, soid}], feature: {id, name},
    singleVariantMolecularProfileId, and for gene variants alleleRegistryId
    (the ClinGen CAID), clinvarIds, hgvsDescriptions, coordinates:
    {chromosome, start, stop, referenceBases, variantBases, referenceBuild,
    ensemblVersion, representativeTranscript}}] sorted by id, query}."""
    out = _civic_paged("variants", ", $gid: Int", ", geneId: $gid", {"gid": gene_id},
                       VARIANT_CORE_FIELDS)
    out["query"] = {"mode": "gene_variants", "gene_id": gene_id}
    out["records"].sort(key=lambda r: r["id"])
    return out


def civic_get_variant(variant_id):
    """One CIViC variant by CIViC variant id: variant(id:). Returns {query:
    {mode, id}, found, record (the civic_gene_variants fields) | None}."""
    return _civic_single("variant", variant_id, VARIANT_CORE_FIELDS)


def civic_search_variants(name, gene_id=None):
    """CIViC variants whose name contains name ("V600"), optionally within one
    CIViC gene id: variants(name:, geneId:), all pages. Returns the
    civic_gene_variants shape, records sorted by id."""
    if not isinstance(name, str) or not name.strip():
        raise ValueError("name must be non-empty")
    decls, refs, var = ", $name: String", ", name: $name", {"name": name}
    if gene_id is not None:
        decls += ", $gid: Int"
        refs += ", geneId: $gid"
        var["gid"] = gene_id
    out = _civic_paged("variants", decls, refs, var, VARIANT_CORE_FIELDS)
    out["query"] = {"mode": "search_variants", "name": name, "gene_id": gene_id}
    out["records"].sort(key=lambda r: r["id"])
    return out


def civic_get_evidence_item(evidence_id):
    """One CIViC evidence item by id: evidenceItem(id:). Returns {query,
    found, record: {id, name (EID...), status, evidenceLevel (A-E),
    evidenceType, evidenceDirection, significance, evidenceRating,
    variantOrigin, therapyInteractionType, description, link, disease: {id,
    name, doid, displayName}, therapies: [{id, name, ncitId}],
    molecularProfile: {id, name}, source: {id, sourceType, citationId,
    citation}, phenotypes: [{id, hpoId, name}]} | None}."""
    return _civic_single("evidenceItem", evidence_id, EVIDENCE_FIELDS)


def civic_search_evidence(disease_name=None, therapy_name=None, evidence_level=None,
                          evidence_type=None, evidence_direction=None, significance=None,
                          variant_origin=None, evidence_rating=None, status=None,
                          molecular_profile_name=None, molecular_profile_id=None,
                          variant_id=None, disease_id=None, therapy_id=None,
                          phenotype_id=None, source_id=None, assertion_id=None):
    """CIViC evidence items matching any combination of filters:
    evidenceItems(..., sortBy: {column: ID, direction: ASC}), every page, count
    verified. Enum filters take CIViC's values verbatim: evidence_level
    "A".."E"; evidence_type PREDICTIVE | PROGNOSTIC | DIAGNOSTIC | PREDISPOSING
    | ONCOGENIC | FUNCTIONAL; evidence_direction SUPPORTS | DOES_NOT_SUPPORT;
    significance e.g. SENSITIVITYRESPONSE | RESISTANCE; variant_origin e.g.
    SOMATIC | RARE_GERMLINE; status ACCEPTED | SUBMITTED | REJECTED | ALL.
    Name filters are substrings; id filters are exact CIViC ids. With no
    filter this walks the whole evidence corpus (10k+ items, about a hundred
    requests). Returns {total_count, pages_fetched, records: [the
    civic_get_evidence_item fields], query: {mode, filters}}."""
    filters = {k: v for k, v in locals().items() if v is not None}
    _reject_blank(**{k: v for k, v in filters.items() if isinstance(v, str)})
    return _civic_filtered("evidenceItems", filters, EVIDENCE_FILTERS, EVIDENCE_FIELDS,
                           "EvidenceSort", "search_evidence")


def civic_get_assertion(assertion_id):
    """One CIViC assertion by id: assertion(id:). Returns {query, found,
    record: {id, name (AID...), status, assertionType, assertionDirection,
    significance, ampLevel (e.g. TIER_I_LEVEL_A), summary, description, link,
    variantOrigin, therapyInteractionType, regulatoryApproval,
    fdaCompanionTest, nccnGuideline: {id, name}, nccnGuidelineVersion,
    acmgCodes: [{id, code}], clingenCodes: [{id, code}], disease, therapies,
    molecularProfile, phenotypes, evidenceItemsCount} | None}."""
    return _civic_single("assertion", assertion_id, ASSERTION_FIELDS)


def civic_search_assertions(disease_name=None, therapy_name=None, assertion_type=None,
                            assertion_direction=None, significance=None, amp_level=None,
                            status=None, molecular_profile_name=None,
                            molecular_profile_id=None, variant_id=None, variant_name=None,
                            disease_id=None, therapy_id=None, phenotype_id=None,
                            evidence_id=None, summary=None):
    """CIViC assertions matching any combination of filters: assertions(...,
    sortBy ID ASC), every page, count verified. assertion_type PREDICTIVE |
    PROGNOSTIC | DIAGNOSTIC | PREDISPOSING | ONCOGENIC; assertion_direction
    SUPPORTS | DOES_NOT_SUPPORT; amp_level e.g. TIER_I_LEVEL_A; status
    ACCEPTED | SUBMITTED | REJECTED | ALL. Name and summary filters are
    substrings; id filters exact. No filter walks the whole corpus. Returns
    {total_count, pages_fetched, records: [the civic_get_assertion fields],
    query: {mode, filters}}."""
    filters = {k: v for k, v in locals().items() if v is not None}
    _reject_blank(**{k: v for k, v in filters.items() if isinstance(v, str)})
    return _civic_filtered("assertions", filters, ASSERTION_FILTERS, ASSERTION_FIELDS,
                           "AssertionSort", "search_assertions")


def civic_get_molecular_profile(mp_id):
    """One CIViC molecular profile by id: molecularProfile(id:). Returns
    {query, found, record: {id, name, rawName, link, description,
    molecularProfileScore, isComplex, isMultiVariant, molecularProfileAliases,
    variants: [{id, name, feature: {id, name}}], evidenceCountsByStatus:
    {acceptedCount, submittedCount, rejectedCount}} | None}."""
    return _civic_single("molecularProfile", mp_id, MOLECULAR_PROFILE_FIELDS)


def civic_search_molecular_profiles(name):
    """CIViC molecular profiles whose name contains name ("BRAF V600E"):
    molecularProfiles(name:), all pages. Returns {total_count, pages_fetched,
    records: [the civic_get_molecular_profile fields] sorted by id, query}."""
    return _civic_name_search("molecularProfiles", name, MOLECULAR_PROFILE_FIELDS,
                              "search_molecular_profiles")


def civic_search_diseases(name):
    """CIViC diseases whose name contains name ("melanoma"): diseases(name:),
    all pages. Returns {total_count, pages_fetched, records: [{id, name,
    displayName, doid, diseaseUrl, diseaseAliases, link}] sorted by id,
    query}."""
    return _civic_name_search("diseases", name, DISEASE_FIELDS, "search_diseases")


def civic_search_therapies(name):
    """CIViC therapies whose name contains name ("vemurafenib"):
    therapies(name:), all pages. Returns {total_count, pages_fetched, records:
    [{id, name, ncitId, therapyUrl, therapyAliases, link}] sorted by id,
    query}."""
    return _civic_name_search("therapies", name, THERAPY_FIELDS, "search_therapies")

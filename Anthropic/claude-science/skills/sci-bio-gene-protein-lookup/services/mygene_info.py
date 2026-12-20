"""HTTP bindings for this skill: gene identifier queries at MyGene.info.
Standard library only. Every request goes through MYGENE, made from the skill's
own copy of client.py, which kernel.py loads by its path before this file: it
paces, retries and sends only to the site that client.json and the egress
folder beside it declare. kernel.py imports the one public operation
(query_genes); every other name here is internal."""

import json

from mygene_info_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
MYGENE = Client("MyGene.info")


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


# -------------------------------------------------------------------- MyGene

MYGENE_BATCH = 1000
MYGENE_DROP = ("_score", "_version")


def query_genes(terms, scopes="symbol", fields="symbol,name,taxid,entrezgene,ensembl.gene",
                species="human"):
    """Resolve gene symbols or identifiers at MyGene.info: POST /v3/query with
    up to 1000 terms per request. scopes names the identifier namespaces the
    terms are matched against ("symbol", "entrezgene", "ensembl.gene",
    "symbol,alias"); fields the MyGene.info fields returned ("all" for every
    field); species a common name or NCBI taxon id. Returns {n_input,
    n_records, not_found: [terms with no match], records: [one dict per
    matching gene, carrying query (the input term), _id and the fields]};
    a term that matches several genes yields several records. Records are
    ordered by input position, then those whose symbol is the term (when
    fields holds symbol), then _id."""
    terms = [terms] if isinstance(terms, str) else [str(t) for t in terms]
    _reject_blank(terms=terms, scopes=scopes, fields=fields, species=species)
    if not terms:
        raise ValueError("terms list is empty")
    if any("," in t for t in terms):
        raise ValueError("terms must not contain commas (the batch is sent comma-joined)")
    scopes = scopes if isinstance(scopes, str) else ",".join(scopes)
    fields = fields if isinstance(fields, str) else ",".join(fields)
    records = []
    for i in range(0, len(terms), MYGENE_BATCH):
        form = {"q": ",".join(terms[i:i + MYGENE_BATCH]), "scopes": scopes,
                "fields": fields, "species": str(species)}
        # The POST only looks genes up, so it may be sent again when it fails: repeatable=True.
        payload = MYGENE.post_json("/v3/query", repeatable=True, form=form)
        if not isinstance(payload, list):
            raise RuntimeError(f"unexpected /query response: {str(payload)[:200]!r}")
        records.extend(payload)
    order = {t: i for i, t in enumerate(terms)}
    cleaned = [{k: v for k, v in r.items() if k not in MYGENE_DROP} for r in records]
    cleaned.sort(key=lambda r: (order.get(str(r.get("query")), len(order)),
                                str(r.get("symbol")).lower() != str(r.get("query")).lower(),
                                str(r.get("_id", "")),
                                json.dumps(r, sort_keys=True, default=str)))
    found = [r for r in cleaned if not r.get("notfound")]
    return {"n_input": len(terms), "n_records": len(found),
            "not_found": sorted({str(r.get("query")) for r in cleaned if r.get("notfound")}),
            "records": found}

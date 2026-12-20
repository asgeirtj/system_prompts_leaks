"""HTTP bindings for this skill: AlphaFold DB prediction metadata, and one model
file at a time. Standard library only. Every request goes through ALPHAFOLD, made from the skill's own
copy of client.py, which kernel.py loads by its path before this file: it
paces, retries and sends only to the site that client.json and the egress
folder beside it declare. kernel.py imports the two public operations
(alphafold_get_prediction, alphafold_check_coverage, alphafold_download_model);
every other name here is internal."""

import os
import re
import stat
import tempfile
import urllib.parse

from alphafold_db_skill_client import Client

# The site's host, pace, timeout and tries are data: client.json, beside client.py.
ALPHAFOLD = Client("AlphaFold DB")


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
        raise ValueError(f"{', '.join(bad)} must be non-empty")


def _as_list(value):
    if value is None:
        return []
    if isinstance(value, (str, int)):
        return [value]
    return list(value)


# -------------------------------------------------------------- AlphaFold DB

ALPHAFOLD_MAX_IDS = 40
ALPHAFOLD_URL_KEYS = {"cif": "cifUrl", "bcif": "bcifUrl", "pdb": "pdbUrl", "pae_image": "paeImageUrl",
                      "pae_json": "paeDocUrl", "plddt_json": "plddtDocUrl", "msa": "msaUrl",
                      "alphamissense_csv": "amAnnotationsUrl"}


# ALPHAFOLD_FILE_NAME and ALPHAFOLD_ACCESSION are the two patterns of egress/alphafold.ebi.ac.uk.json, kept in
# step by hand.
ALPHAFOLD_FILE_NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,299}\Z")
ALPHAFOLD_ACCESSION = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,19}\Z")
ALPHAFOLD_MODEL_FOLDER = "alphafold"
ALPHAFOLD_MODEL_MAX_BYTES = 64 * 1024 * 1024
ALPHAFOLD_MODEL_STARTS = {"cif": (b"data_",), "pdb": (b"HEADER ", b"TITLE ", b"REMARK ", b"MODEL ", b"CRYST1 ", b"ATOM ")}


def _alphafold_models(accession):
    """GET /api/prediction/{accession}: ("ok", [models]) on 200, ("none", None) on
    404 (no prediction), ("invalid", error text) on 400 (malformed accession)."""
    r = ALPHAFOLD.send("GET", "/api/prediction/{accession}", path={"accession": accession},
                       headers={"Accept": "application/json"}, ok=(200, 400, 404))
    if r.status == 404:
        return "none", None
    if r.status == 400:  # the site's own words, handed back in a record: cut, and escaped by repr
        return "invalid", repr(r.text()[:300])
    models = r.json()
    if not isinstance(models, list):
        raise RuntimeError(f"unexpected response shape from {r.shown}")
    return "ok", models


def _parse_alphafold_model(raw, include_sequence):
    record = {
        "model_entity_id": raw.get("modelEntityId"),
        "entry_id": raw.get("entryId"),
        "provider_id": raw.get("providerId"),
        "tool_used": raw.get("toolUsed"),
        "uniprot_accession": raw.get("uniprotAccession"),
        "uniprot_id": raw.get("uniprotId"),
        "uniprot_description": raw.get("uniprotDescription"),
        "gene": raw.get("gene"),
        "organism_scientific_name": raw.get("organismScientificName"),
        "tax_id": raw.get("taxId"),
        "is_uniprot_reviewed": raw.get("isUniProtReviewed"),
        "is_reference_proteome": raw.get("isReferenceProteome"),
        "is_complex": raw.get("isComplex"),
        "sequence_length": len(raw["sequence"]) if raw.get("sequence") else None,
        "uniprot_start": raw.get("uniprotStart"),
        "uniprot_end": raw.get("uniprotEnd"),
        "global_plddt": raw.get("globalMetricValue"),
        "fraction_plddt": {"very_low": raw.get("fractionPlddtVeryLow"), "low": raw.get("fractionPlddtLow"),
                           "confident": raw.get("fractionPlddtConfident"),
                           "very_high": raw.get("fractionPlddtVeryHigh")},
        "latest_version": raw.get("latestVersion"),
        "all_versions": raw.get("allVersions") or [],
        "model_created_date": raw.get("modelCreatedDate"),
        "urls": {k: raw[v] for k, v in ALPHAFOLD_URL_KEYS.items() if raw.get(v)},
    }
    if include_sequence:
        record["sequence"] = raw.get("sequence")
    return record


def alphafold_get_prediction(uniprot_accession, include_sequence=False):
    """AlphaFold DB metadata for one UniProt accession (GET
    /api/prediction/{accession}). Returns {uniprot_accession, has_model,
    n_models, models [{model_entity_id, entry_id, provider_id, tool_used,
    uniprot_accession, uniprot_id, uniprot_description, gene,
    organism_scientific_name, tax_id, is_uniprot_reviewed,
    is_reference_proteome, is_complex, sequence_length, uniprot_start,
    uniprot_end, global_plddt (0-100), fraction_plddt {very_low (<50), low
    (50-70), confident (70-90), very_high (>90)}, latest_version, all_versions,
    model_created_date, urls {cif, bcif, pdb, pae_image, pae_json, plddt_json,
    msa, alphamissense_csv: those present}, sequence (with
    include_sequence=True)}]}. One accession can carry several models
    (isoforms such as 'P04637-9', other providers: see provider_id and
    tool_used). No prediction gives has_model False with models [] and is not
    an error; a malformed accession adds error: "invalid_accession: ...". The
    URLs are returned, never fetched."""
    _reject_blank(uniprot_accession=uniprot_accession)
    accession = str(uniprot_accession).strip()
    kind, payload = _alphafold_models(accession)
    if kind == "none":
        return {"uniprot_accession": accession, "has_model": False, "n_models": 0, "models": []}
    if kind == "invalid":
        return {"uniprot_accession": accession, "has_model": False, "n_models": 0, "models": [],
                "error": f"invalid_accession: {payload}"}
    models = [_parse_alphafold_model(m, include_sequence) for m in payload]
    return {"uniprot_accession": accession, "has_model": True, "n_models": len(models), "models": models}


def _alphafold_check_link(link, fmt):
    """A model's link is the site's word: it must be a plain https address on this site, straight under
    /files/, with a name the egress row allows and fmt's own ending. Anything else raises, and the message
    does not repeat the link."""
    try:
        parts = urllib.parse.urlsplit(link) if isinstance(link, str) else None
    except ValueError:
        parts = None
    folder, _, name = parts.path.rpartition("/") if parts else ("", "", "")
    if (parts is None or parts.scheme != "https" or parts.netloc != ALPHAFOLD.host or parts.query
            or parts.fragment or folder != "/files" or not ALPHAFOLD_FILE_NAME.match(name)
            or not name.endswith("." + fmt)):
        raise RuntimeError(f"AlphaFold DB's {fmt} link for this model is not one this call fetches, "
                           "so nothing was downloaded")


def _alphafold_target(stem, fmt):
    """./alphafold/{stem}.{fmt}: the name is this call's, from the caller's words, and nothing in an
    answer reaches it. The folder must be a real folder: a link there would send the file elsewhere."""
    try:
        os.mkdir(ALPHAFOLD_MODEL_FOLDER)
    except FileExistsError:
        pass
    if not stat.S_ISDIR(os.lstat(ALPHAFOLD_MODEL_FOLDER).st_mode):
        raise RuntimeError(f"./{ALPHAFOLD_MODEL_FOLDER} is not a plain folder: move it away and call again")
    return os.path.join(ALPHAFOLD_MODEL_FOLDER, f"{stem}.{fmt}")


def alphafold_download_model(uniprot_accession, fmt="cif", model_entity_id=None):
    """One AlphaFold DB model's coordinate file, written to
    ./alphafold/{accession}.{fmt}, replacing a file already there only once the
    new one is whole. fmt is "cif" or "pdb". model_entity_id picks one of the
    accession's models and names the file in the accession's place; without it
    the first listed is taken. Costs 2 requests. Returns {uniprot_accession, has_model, n_models, model_entity_id,
    format, path, size_bytes, global_plddt, latest_version}. No prediction
    gives has_model False with n_models 0 and no file, and a malformed
    accession adds error: "invalid_accession: ..."; a model_entity_id the
    accession doesn't hold raises ValueError. A file over 64 MiB, one that
    doesn't start as its format does, or a link this call doesn't trust raises
    and keeps nothing of the answer."""
    _reject_blank(uniprot_accession=uniprot_accession)
    if fmt not in ALPHAFOLD_MODEL_STARTS:
        raise ValueError(f"unsupported model format {fmt!r}; use 'cif' or 'pdb'")
    accession = str(uniprot_accession).strip()
    if not ALPHAFOLD_ACCESSION.match(accession):
        raise ValueError("uniprot_accession must be one UniProt accession, such as 'P04637'")
    kind, payload = _alphafold_models(accession)
    if kind == "invalid":
        return {"uniprot_accession": accession, "has_model": False, "n_models": 0,
                "error": f"invalid_accession: {payload}"}
    models = [m for m in payload or [] if isinstance(m, dict)]
    if kind == "none" or not models:
        return {"uniprot_accession": accession, "has_model": False, "n_models": 0}
    wanted = models[0] if model_entity_id is None else next(
        (m for m in models if m.get("modelEntityId") == model_entity_id), None)
    if wanted is None or (model_entity_id is not None and not ALPHAFOLD_FILE_NAME.match(str(model_entity_id))):
        raise ValueError("model_entity_id is not one of this accession's models: "
                         "alphafold_get_prediction lists them")
    link = wanted.get(ALPHAFOLD_URL_KEYS[fmt])
    _alphafold_check_link(link, fmt)
    to = _alphafold_target(accession if model_entity_id is None else model_entity_id, fmt)
    # A folder of this run's own: nothing can be waiting at its names, and a run killed here blocks no later one.
    with tempfile.TemporaryDirectory(dir=ALPHAFOLD_MODEL_FOLDER, prefix=".download-") as spare:
        fresh = os.path.join(spare, "model")
        # The address is the site's, so it goes by follow(), whose messages name it by its host alone.
        ALPHAFOLD.follow(link, to=fresh, max_bytes=ALPHAFOLD_MODEL_MAX_BYTES)
        with open(fresh, "rb") as fh:
            head = fh.read(16)
        if not head.startswith(ALPHAFOLD_MODEL_STARTS[fmt]):
            raise RuntimeError(f"AlphaFold DB's answer for this model doesn't start as a {fmt} file, "
                               "so nothing was kept")
        os.replace(fresh, to)
    return {"uniprot_accession": accession, "has_model": True, "n_models": len(models),
            "model_entity_id": wanted.get("modelEntityId"), "format": fmt, "path": os.path.abspath(to),
            "size_bytes": os.path.getsize(to), "global_plddt": wanted.get("globalMetricValue"),
            "latest_version": wanted.get("latestVersion")}


def alphafold_check_coverage(uniprot_accessions):
    """Which of up to 40 unique UniProt accessions have an AlphaFold DB model,
    one GET each in input order; blank entries and duplicates are skipped and
    counted, so n_requested == n_unique + n_blank_skipped + n_duplicate_skipped.
    Returns {n_unique, n_blank_skipped, n_duplicate_skipped, records
    [{uniprot_accession, has_model, n_models, model_entity_id, latest_version,
    global_plddt, sequence_length} for the first-listed model, or
    {uniprot_accession, has_model: False}, or that plus error:
    "invalid_accession: ..."], n_requested}. More than 40 unique accessions
    raises ValueError; split the batch. Use it to triage a set before
    alphafold_get_prediction."""
    accs = _as_list(uniprot_accessions)
    cleaned = []
    seen = set()
    n_blank = 0
    n_duplicate = 0
    for raw in accs:
        acc = str(raw).strip()
        if not acc:
            n_blank += 1
        elif acc in seen:
            n_duplicate += 1
        else:
            seen.add(acc)
            cleaned.append(acc)
    if len(cleaned) > ALPHAFOLD_MAX_IDS:
        raise ValueError(f"{len(cleaned)} unique accessions requested; max {ALPHAFOLD_MAX_IDS} per call; "
                         "split the batch")
    records = []
    for acc in cleaned:
        kind, payload = _alphafold_models(acc)
        if kind == "none":
            records.append({"uniprot_accession": acc, "has_model": False})
        elif kind == "invalid":
            records.append({"uniprot_accession": acc, "has_model": False, "error": f"invalid_accession: {payload}"})
        else:
            primary = payload[0] if payload else {}
            records.append({
                "uniprot_accession": acc,
                "has_model": bool(payload),
                "n_models": len(payload),
                "model_entity_id": primary.get("modelEntityId"),
                "latest_version": primary.get("latestVersion"),
                "global_plddt": primary.get("globalMetricValue"),
                "sequence_length": len(primary["sequence"]) if primary.get("sequence") else None,
            })
    return {"n_unique": len(cleaned), "n_blank_skipped": n_blank, "n_duplicate_skipped": n_duplicate,
            "records": records, "n_requested": len(accs)}

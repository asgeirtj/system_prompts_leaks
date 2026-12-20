"""The one kernel of the sci-bio-human-genetics skill. SKILL.md loads it by exec at the top of a Python
run, after setting SKILL_DIR to the skill's folder. It loads client.py, the standard client, once, by its
path; then each service's file under services/, which sends every request through that client; and binds
each call under its own name (bbj_variant, gwas_search_traits). docs/<service>.md is each
service's reference page. A service whose file does not load leaves the others working: each of its calls
is bound to a function that says why, and SERVICES says which loaded. Standard library only. Nothing is
added to sys.path, so no other client.py or package called services, in the working folder or anywhere
else, can stand in for the skill's own."""

import importlib.util
import os
import sys

try:
    SKILL_DIR
except NameError:
    raise RuntimeError(
        "SKILL_DIR is not set. Set it to this skill's folder, the one that holds "
        "SKILL.md and kernel.py, before the exec of kernel.py: see Load the kernel in SKILL.md."
    ) from None
if globals() is not locals():
    raise RuntimeError(
        "kernel.py was exec'd inside a function, where the calls would not bind: "
        "exec it at the top level of the script."
    )

# Each service by its title, as SKILL.md and the messages below name it (client.json names the sites a
# service sends to, whose titles may differ): its file under services/, its page under docs/, and the
# calls its file must define; "client": False marks a guide's file, which is not given the client. Loading adds
# "loaded" and "error" to each.
SERVICES = {
    "BioBank Japan": {
        "file": "biobank_japan.py",
        "page": "docs/biobank_japan.md",
        "calls": [
            "bbj_variant",
            "bbj_search_phenotypes",
        ],
    },
    "ClinGen": {
        "file": "clingen.py",
        "page": "docs/clingen.md",
        "calls": [
            "clingen_gene_validity",
            "clingen_dosage_sensitivity",
            "clingen_actionability",
            "clingen_variant_classifications",
        ],
    },
    "FinnGen": {
        "file": "finngen.py",
        "page": "docs/finngen.md",
        "calls": [
            "finngen_variant",
            "finngen_gene",
            "finngen_search_phenotypes",
            "finngen_list_phenotypes",
        ],
    },
    "gnomAD": {
        "file": "gnomad.py",
        "page": "docs/gnomad.md",
        "calls": [
            "search_variants",
            "get_variant",
            "gene_variants",
            "region_variants",
            "gene_constraint",
            "clinvar_variants",
            "liftover_variant",
            "structural_variants",
            "get_structural_variant",
            "mitochondrial_variants",
        ],
    },
    "GWAS Catalog": {
        "file": "gwas_catalog.py",
        "page": "docs/gwas_catalog.md",
        "calls": [
            "gwas_search_traits",
            "gwas_associations_for_trait",
            "gwas_associations_for_variant",
            "gwas_associations_for_gene",
            "gwas_search_studies",
            "gwas_get_study",
            "gwas_get_variant",
        ],
    },
}


def load_services(folder, services, into):
    """Loads client.py once and each service's file after it, and binds the calls into the dictionary into
    (the names of the script that ran exec). A service's file imports the client as <file>_skill_client,
    the name it has where the service stands alone as a skill, so the one client is given that name
    before the file is loaded."""

    def loaded(name, path):
        spec = importlib.util.spec_from_file_location(name, path)
        sys.modules[name] = importlib.util.module_from_spec(spec)
        try:
            spec.loader.exec_module(sys.modules[name])
        except BaseException:
            sys.modules.pop(name, None)  # no half-loaded module stays behind
            raise
        return sys.modules[name]

    def stand_in(title, call, why):
        def not_loaded(*args, **kwargs):
            raise RuntimeError(
                f"{call} cannot run: {title}'s calls did not load ({why}). SERVICES says which of this "
                f"skill's services loaded. Tell the user so in these words, and do not reach {title} another way."
            )

        not_loaded.__name__ = not_loaded.__qualname__ = call
        not_loaded.__doc__ = f"Not loaded: {title}'s calls did not load ({why})."
        return not_loaded

    try:
        client = loaded("science_skill_client", os.path.join(folder, "client.py"))
    except Exception as exc:
        raise RuntimeError(
            f"client.py, the standard client, did not load from {folder!r} ({type(exc).__name__}: {exc}), "
            "and every service sends through it. SKILL_DIR must be the folder that holds SKILL.md, "
            "kernel.py and client.py: see Load the kernel in SKILL.md."
        ) from exc
    for title, service in services.items():
        stem = service["file"][: -len(".py")]
        if service.get("client", True):  # a guide's file, which does not send through the client, is not given it
            sys.modules[stem + "_skill_client"] = client
        try:
            module = loaded(stem + "_skill_helpers", os.path.join(folder, "services", service["file"]))
            missing = [c for c in service["calls"] if not callable(getattr(module, c, None))]
            if missing:
                raise ImportError(f"services/{service['file']} does not define {', '.join(missing)}")
        except Exception as exc:
            why = f"{type(exc).__name__}: {exc}"
            service["loaded"], service["error"] = False, why
            for call in service["calls"]:
                into[call] = stand_in(title, call, why)
            print(f"{title}: its calls did not load ({why}). SERVICES says which services loaded.",
                  file=sys.stderr)
            continue
        service["loaded"], service["error"] = True, None
        for call in service["calls"]:
            into[call] = getattr(module, call)


load_services(SKILL_DIR, SERVICES, globals())
del load_services

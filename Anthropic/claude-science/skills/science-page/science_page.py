""




import argparse
import codecs
import html.parser
import json
import os
import pathlib
import re
import secrets
import stat
import sys


LIBRARY = "/_runtime/science-view-2"

STYLE = "<style>:where(science-view:not([hidden])) { display: block; height: 520px; }</style>"

MISSING = "document.querySelectorAll('science-view').forEach(v => v.textContent = 'This viewer is not available here.')"
REPORT = "navigator.onLine && parent.postMessage({__frame_science_view: 'other'}, '*')"

WATCH = "document.querySelectorAll('science-view').forEach(v => new MutationObserver(() => v.children.length || parent.postMessage({__frame_science_view: true}, '*')).observe(v, {childList: true}));"

LOAD = f"""if (location.protocol === "file:") {MISSING};
else document.getElementById("science-viewers").content.querySelectorAll("script").forEach(tag => {{
  const script = document.importNode(tag);
  script.async = false;
  document.body.append(script);
}});"""
KINDS = {
    "structure": ("pdb", "cif", "mol2", "xyz"), "molecule": ("sdf", "mol"), "alignment": ("aln", "sto", "afa", "fasta"),
    "tracks": ("vcf", "bed", "narrowpeak", "broadpeak", "bedgraph", "gff3", "gtf"), "table": ("csv", "tsv"), "notebook": ("ipynb",),
}
FORMATS = {
    ".pdb": "pdb", ".ent": "pdb", ".cif": "cif", ".mmcif": "cif", ".mol2": "mol2", ".xyz": "xyz",
    ".sdf": "sdf", ".sd": "sdf", ".mol": "mol",
    ".aln": "aln", ".clustal": "aln", ".sto": "sto", ".stockholm": "sto", ".afa": "afa", ".mfa": "afa", ".fasta": "fasta", ".fa": "fasta",
    ".vcf": "vcf", ".bed": "bed", ".narrowpeak": "narrowpeak", ".broadpeak": "broadpeak", ".bedgraph": "bedgraph", ".bdg": "bedgraph", ".gff3": "gff3", ".gff": "gff3", ".gtf": "gtf",
    ".csv": "csv", ".tsv": "tsv", ".ipynb": "ipynb",
}
PROTEIN = ("pdb", "cif")
MOST_BYTES = 10 * 1024 * 1024
PLACE = re.compile(r"\s*([A-Za-z0-9]{1,4})\s*(?::\s*(-?\d+)(?:[A-Za-z]|\s*-\s*(-?\d+))?\s*)?")
CELL = re.compile(r"""'(?:[^']|'(?=\S))*'|"(?:[^"]|"(?=\S))*"|\S+""")
WATER = ("HOH", "WAT", "DOD")
LISTS = ("colors", "labels", "faint", "glass", "hidden")
OPTIONS = {"colors", "legend", "labels", "sticks", "faint", "glass", "hidden", "ligands", "start"}


codecs.register_error("cp1252", lambda bad: (bad.object[bad.start : bad.end].decode("cp1252", "replace"), bad.end))


class Views(html.parser.HTMLParser):
    ""

    def __init__(self, page: str) -> None:
        super().__init__()
        self.lines = [0, *(match.end() for match in re.finditer("\n", page))]
        self.found: list[dict] = []
        self.inside = self.reading = False
        self.style: int | None = None
        self.feed(page)

    def place(self) -> int:
        line, column = self.getpos()
        return self.lines[line - 1] + column

    def handle_startendtag(self, tag, attrs):
        if tag == "science-view":
            sys.exit("Close the element with </science-view>. A browser takes <science-view /> as its start alone.")

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "science-view":
            if self.inside:
                sys.exit("Close each <science-view> element before the next one.")
            if self.style is None:
                self.style = self.place()
            self.found.append({"file": attrs.get("file"), "options": "", "end": 0})
            self.inside = True
        elif tag == "script" and self.inside and attrs.get("type") == "application/json":
            self.reading = True

    def handle_endtag(self, tag):
        if tag == "science-view" and self.inside:
            self.found[-1]["end"] = self.place()
            self.inside = False
        elif tag == "script":
            self.reading = False
        elif tag == "head" and self.style is None:
            self.style = self.place()

    def handle_data(self, data):
        if self.reading:
            self.found[-1]["options"] += data


def cells(line: str) -> list[str]:
    return CELL.findall(line)


def atoms(text: str, form: str) -> str:
    ""
    lines = text.splitlines()
    if form == "pdb":
        return "\n".join(line[:80] for line in lines if line.startswith(("ATOM", "HETATM", "TER", "CONECT", "MODEL", "ENDMDL")))
    columns = [line.split()[0].split(".")[1] for line in lines if line.startswith("_atom_site.")]
    kept = [f"_atom_site.{name}" for name in columns]
    for line in lines:
        row = cells(line) if line.startswith(("ATOM ", "HETATM ")) else []
        if not columns or len(row) != len(columns):
            continue
        at = dict(zip(columns, row))
        chain, number = at.get("auth_asym_id", ""), at.get("auth_seq_id", "")
        if "label_asym_id" in at and re.fullmatch(r"\w+", chain):
            alone = row[0] == "HETATM" and at.get("label_seq_id", ".") in (".", "?")
            at["label_asym_id"] = chain if not alone else f"{chain}_w" if at.get("label_comp_id") in WATER else f"{chain}_{number}"
            if "label_entity_id" in at:
                at["label_entity_id"] = at["label_asym_id"]
        kept.append(" ".join(at.values()))
    return "\n".join(["data_structure", "loop_", *kept, "#", ""])


def numbers_in(text: str, form: str) -> tuple[dict[str, set[int]], set[str]]:
    ""
    chains: dict[str, set[int]] = {}
    polymers: set[str] = set()
    columns: list[str] = []
    for line in text.splitlines():
        if line.startswith("_atom_site."):
            columns.append(line.split(".")[1])
        if not line.startswith(("ATOM", "HETATM")):
            continue
        if form == "pdb":
            name, chain, number = line[17:20].strip(), line[21:22].strip(), line[22:26].strip()
        else:
            row = dict(zip(columns, cells(line)))
            name, chain, number = (row.get(f"auth_{part}") or row.get(f"label_{part}", "") for part in ("comp_id", "asym_id", "seq_id"))
        if name not in WATER and re.fullmatch(r"-?\d+", number):
            chains.setdefault(chain, set()).add(int(number))
            if line.startswith("ATOM"):
                polymers.add(chain)
    return chains, polymers


def faults(options: dict, chains: dict[str, set[int]], polymers: set[str]) -> list[str]:
    ""
    if options and set(chains) == {""}:
        return ["its chains have no names. Give them names in the file"]
    wrong = [f"there is no option {name!r}" for name in options if name not in OPTIONS]
    wrong += [f"{name} takes a list" for name in LISTS if not isinstance(options.get(name, []), list)]
    wrong += [f'{name} takes a place, such as "A:48"' for name in ("sticks", "start") if not isinstance(options.get(name, ""), str)]
    if wrong:
        return wrong
    if not all(isinstance(item, dict) and isinstance(item.get("at"), str) for name in ("colors", "labels") for item in options.get(name, [])):
        return ['each of its colors and labels needs an "at", such as "A:48"']
    places = [options.get("sticks"), options.get("start")]
    places += [item["at"] for name in ("colors", "labels") for item in options.get(name, [])]
    for place in ",".join(p for p in places if p).split(","):
        if not place.strip():
            continue
        match = PLACE.fullmatch(place)
        if match is None:
            wrong.append(f"{place.strip()!r} isn't a place such as A, A:48 or A:30-59")
        elif match[1] not in chains:
            wrong.append(f"{place.strip()!r}: the file's chains are {', '.join(sorted(chains))}")
        elif match[2] and not any(int(match[2]) <= n <= int(match[3] or match[2]) for n in chains[match[1]]):
            wrong.append(f"{place.strip()!r}: chain {match[1]} has no such number")
    for name in ("faint", "glass", "hidden"):
        wrong += [f"{name}: {c!r} isn't a chain of a protein or nucleic acid" for c in options.get(name, []) if str(c) not in polymers]
    wrong += [f"{c.get('color')!r} isn't a color such as #3f6fc4" for c in options.get("colors", []) if not re.fullmatch(r"#[0-9a-fA-F]{6}", str(c.get("color")))]
    wrong += [f"{c['name']!r} is over 30 characters" for c in options.get("colors", []) if len(str(c.get("name", ""))) > 30]
    if options.get("ligands", "spheres") != "spheres":
        wrong.append('ligands takes only "spheres"')
    return wrong


def contents(name: str) -> bytes:
    ""
    try:
        file = os.open(name, os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0) | getattr(os, "O_BINARY", 0))
    except OSError as error:
        sys.exit(f"{name} can't be opened ({error.strerror}). Give a file in the page's folder, not a link.")
    with open(file, "rb") as opened:
        if not stat.S_ISREG(os.fstat(file).st_mode) or os.fstat(file).st_nlink > 1:
            sys.exit(f"{name} isn't a file of its own. Copy what it holds to a new file.")
        data = opened.read(MOST_BYTES + 1)
    if len(data) > MOST_BYTES:
        sys.exit(f"{name} is over 10 MB. Cut it down to what the page is about.")
    return data


def write(name: str, text: str) -> None:
    ""
    made = f".{secrets.token_hex(8)}.html"
    with open(os.open(made, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o666), "w", encoding="utf-8") as opened:
        opened.write(text)
    os.replace(made, name)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("page", type=pathlib.Path)
    parser.add_argument("--out", type=pathlib.Path, required=True)
    args = parser.parse_args()
    if args.out.parent not in (pathlib.Path(), args.page.parent):
        sys.exit("The copy goes into the page's folder. Give --out a name alone.")
    if args.out.name == args.page.name:
        sys.exit("Give --out another name than the page has.")

    os.chdir(args.page.parent)
    page = contents(args.page.name).decode("utf-8")
    views = Views(page)
    if not views.found:
        sys.exit("The page has no <science-view> element.")
    if views.inside:
        sys.exit("A <science-view> element has no </science-view>.")
    if "/_runtime/science-view-" in page:
        sys.exit("This page already holds its files. Run this on the page that you wrote.")
    kinds = set()
    for view in reversed(views.found):
        name, end = view["file"], view["end"]
        if not name:
            sys.exit("A <science-view> element has no file attribute.")
        if pathlib.Path(name).name != name:
            sys.exit(f"{name}: put the file in the page's folder, and give its name alone.")
        form = FORMATS.get(pathlib.Path(name).suffix.lower())
        if form is None:
            sys.exit(f"{name}: give a file that ends in {', '.join(FORMATS)}.")
        data = contents(name)
        try:
            options = json.loads(view["options"] or "{}")
        except ValueError as error:
            sys.exit(f"{name}: its options aren't valid JSON ({error}).")
        if not isinstance(options, dict):
            sys.exit(f"{name}: its options aren't a JSON object.")
        text = data.decode("utf-8-sig", "cp1252")
        if form in PROTEIN:
            text = atoms(text, form)
            chains, polymers = numbers_in(text, form)
            if not chains:
                sys.exit(f"{name} holds no atoms that can be read. In mmCIF, each atom's line starts with ATOM or HETATM.")
            wrong = faults(options, chains, polymers)
            if wrong:
                sys.exit(f"{name}: " + "; ".join(wrong) + ".")
        elif options:
            sys.exit(f"{name}: only PDB and mmCIF files take options.")
        kinds.add(next(kind for kind, forms in KINDS.items() if form in forms))
        held = json.dumps({"format": form, "contents": text}).replace("<", "\\u003c")
        page = f'{page[:end]}<script type="application/json">{held}</script>\n{page[end:]}'
    bodies = [match.start() for match in re.finditer("</body>", page, re.IGNORECASE)]
    at = max(bodies[-1], views.style) if bodies else len(page)

    tags = "".join(f'<script src="{LIBRARY}-{kind}.js"></script>\n' for kind in sorted(kinds))
    tags += f'<script src="{LIBRARY}.js" onerror="{MISSING}; {REPORT}"></script>\n'
    tags = f'<template id="science-viewers">\n{tags}</template>\n<script>\n{WATCH}\n{LOAD}\n</script>\n'
    page = page[: views.style] + STYLE + page[views.style : at] + tags + page[at:]
    write(args.out.name, page)
    print(f"Wrote {args.page.parent / args.out.name} ({os.path.getsize(args.out.name) / 1e6:.1f} MB).")


if __name__ == "__main__":
    main()

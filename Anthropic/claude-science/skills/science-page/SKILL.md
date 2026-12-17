---
name: science-page
user-invocable: false
description: "Puts claude.ai's own interactive science viewers into an artifact or HTML page that you write: proteins in 3D, molecules, sequence alignments, genome tracks, long tables, notebooks. Open this (1) before you write any page, report, dashboard or artifact that shows one of these; (2) when the user asks for a figure or rendering of a structure with something marked in it, such as binding sites, residues or superposed structures. Use it in place of 3Dmol, Mol*, NGL, PyMOL, igv.js or a viewer of your own. Skip it where the user only asks to see one structure or file, with nothing marked and no page: send that file instead."
---

# Science viewers in a page

Write the page as usual, and put a `<science-view>` element where each file goes. Then run the script below. It writes a copy of your page with two additions: the contents of the files, and script tags that load the viewers from the artifact's own site. Publish that copy by its path.

```html
<science-view id="site" file="complex.cif" title="KRAS G12C with sotorasib" style="height:560px">
<script type="application/json">
{"colors": [{"name": "KRAS", "at": "A", "color": "#3f6fc4"}, {"name": "Sotorasib", "at": "A:303", "color": "#c2318f"}],
 "labels": [{"at": "A:303", "text": "Sotorasib"}]}
</script>
</science-view>
<button onclick="site.show('A:12')">Cys12</button>
<button onclick="site.reset()">Whole protein</button>

<science-view file="variants.vcf" title="Variants in TP53" style="height:420px"></science-view>
```

```bash
(cd / && python3 -I <this skill's folder>/science_page.py <your page's folder>/page.html --out page-with-files.html)
```

This skill's folder is the one that you read this page from. To change the page, edit `page.html` and run the script again.

| Shows | File |
|---|---|
| Protein, nucleic acid or complex | `.pdb`, `.cif` |
| Molecule | `.sdf`, `.mol` |
| Sequence alignment | `.aln`, `.sto`, aligned `.fasta` |
| Variants, regions, coverage or genes along a genome | `.vcf`, `.bed`, `.bedgraph`, `.gff3`, `.gtf` |
| Table | `.csv`, `.tsv` |
| Notebook | `.ipynb` |

- Put the files in the page's folder. Keep each to 10 MB, and cut a large one down to what the page is about.
- Anybody who opens the page can read each file whole, a notebook's code and outputs too. Look for keys, tokens and passwords first, take them out of a copy of the file, use that copy, and say that you did.
- Each viewer brings its own toolbar, search and color key, and tables round long numbers. Don't build these again. It shows no heading, so write one. Give it the height that its file fills: a protein 480px or more, most others 400px, and a few sequences or rows 220px.
- The viewers load only in a published artifact. In a file that you send, or in a browser on this machine, they only say that they aren't available. If you can't publish one, send the science files beside the page instead.

## Looks

These pages have a design system. Follow it before any other advice on design, unless the user asks for a look of their own.

- Make the background the viewers' own: `#fff`, or `#191919` where the reader has a dark theme. `data-theme` on `<html>` says which, or `prefers-color-scheme` if it isn't set. Put only text, viewers and thin lines on it. Don't add a banner, colored band, tinted panel, card, box, gradient or shadow.
- Set everything in one sans-serif, in `#191919` (dark: `#efefef`), with gray for what's secondary. Give the title 28px, headings 18px and text 16px. Leave plenty of space, with 24px at the sides.
- Use color only as a viewer does, such as for a dot beside a chain's name. Don't color numbers, headings or buttons.
- Open with the title, a sentence and the viewer. Put what moves the viewer right under it, as a row of small plain buttons or a list with a thin line between rows. Show each fact once, and don't repeat what a viewer shows.

## Proteins

The JSON inside the element marks what the page talks about. All of it is optional.

| Option | What it does |
|---|---|
| `colors` | Give up to 16 of `{"name", "at", "color"}`, which also make the color key. Keep names to 30 characters, and write colors as `#rrggbb`. Where places overlap, the later one's color shows. Left out, each chain gets a color. |
| `legend` | The color key's title, such as `"Domain"`. |
| `labels` | Give up to 24 of `{"at", "text"}`. Keep to the few that the page talks about. |
| `sticks` | A place whose side chains show all the time, in their residues' colors. |
| `faint`, `glass`, `hidden` | Lists of chains, such as `["D", "E"]`, to fade, to show as a clear envelope, or to leave out. Marks on a faint chain fade too. |
| `ligands` | `"spheres"` makes all ligands easy to see, in a large structure or where the page is about them. |
| `start` | The place that the view opens on. Left out, it shows everything. |

A place is `"A"` (a chain without its ligands), `"A:48"`, `"A:30-59"`, or several with commas: `"A:30-59, B:12"`. Chains and numbers are the file's own (in mmCIF, the `auth_` ones). A ligand has a number too.

- `element.show("A:48")` flies to a place and marks it. `element.show("A:48", {pick: false})` only flies there, so a ligand keeps its color. `element.reset()` goes back to the opening view.
- The event `pick` says what the person selected: `event.detail` is a list of `{chain, number, name}`, with names such as `HIS`, empty when they clear it. `show()` doesn't fire it.
- Link the page's tables and text to the structure with these, so that a click on a residue's row shows it. Call the methods from event handlers, not while the page loads.
- To lay structures over each other, superpose them first and save them in one file, in one model, with a different chain name for each chain.
- For a close-up of a site deep inside a large structure, add a second element with a file of only what lies within 8 Å of it.
- The viewer turns the structure to show its widest side, whatever its coordinates are.

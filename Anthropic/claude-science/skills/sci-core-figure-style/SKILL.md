---
name: sci-core-figure-style
description: 'Applies correctness and legibility rules to a scientific or technical figure. Use when: (1) such a plot, chart, schematic or diagram is for a paper, report, poster or talk, or wanted in final form; (2) the user brings their own plot or its script to restyle or rebuild, even when they list the changes; (3) the user wants such a quick-look, sanity-check or mid-analysis plot, from a file or typed numbers. Open this before you draw or edit their script, in any tool (code, SVG, an inline chart, a drawing tool), beside any other skill. Not for plotting-code questions or charts of everyday numbers.'
user-invocable: false
metadata:
  display-name: Publication-grade figures
  life-science: "false"
  listing: hidden
  keywords: publication-quality plot, final figure, matplotlib style, plot polish, colorblind-safe palette, colour palette, font sizes, axis labels, figure legibility, export pdf, chart choice
---

# Publication-grade figures

Changing a figure that this chat made: work from the code that drew it, not from memory or a summary. Unless that code is in view, make two previews before you write any code. First the figure's file: a `note:` line under the picture, never words in it, gives the ref of a cell's code. Then preview that ref; if the code drew the figure, copy its drawing code, load the helpers as this page says, and change only what was asked. With no such line or code, match the picture and say you drew it anew.

Make it ready for where it will be shown: right size and type. After saving,
look at the picture and fix anything clipped, overlapping or too small before
you hand it over.

Rules for one scientific figure, with matplotlib helpers; frame, font, sizes and
`focal_palette`'s base colours are parameters, so no house style is imposed.
Panels drawn in one script are this skill's job (`panel_letter`, `panel_crops`).

## Before you start

**Use first:** settle where the figure will be shown, and make `figsize` its
final width there: one journal column 89 mm (3.5 in), a full page width 183 mm
(7.2 in), a 16:9 slide 13.33 × 7.5 in, a poster panel its printed width. Then
pass `sizes` so that the smallest text is at least 7 pt in print, 18 pt on a
slide and 24 pt on a poster: `(9, 8, 7)`, `(24, 20, 18)`, `(32, 28, 24)` (but see  
**The chat's figure style** below).

**Scope:** every scientific or technical figure; "every plot" below means every
render of one. A chart of household or other everyday numbers is outside this
skill: if you opened it for one, draw the chart plainly and leave these rules
aside. A quick look (a sanity check, a plot in mid-analysis, a plot only to read
something off) takes a short lane, which is the rest of this paragraph. Skip
"Use first" and ask nothing. Draw it in code, not as an inline chart: load the
helpers, call `apply_figure_style()` with `sizes` left out, and draw at one
journal column (`figsize=(3.5, 2.6)`; 7.2 in wide for a long series or several
panels). Keep rule groups 1 to 5. Run rule 8.1's check in the same run, as
`check_figure(fig, path, final_width_in=3.5, min_pt=7, pictures=False)` (7.2 if
wide), and mend what it finds in one more run at most, then name what is left. In place of
rule 8.2's pictures, look once at the
whole picture: a preview in the run's result will do. If the user then wants to
keep or show it, settle the use and draw it again under every rule.

**A small molecule to draw:** asked to draw or show a small molecule, with no
use or format named and no file of theirs, save a 2D `.mol` file for each
molecule before any picture, under a short plain name such as `naproxen.mol`,
for the person to open and edit. For more than three, save one 2D `.sdf`
instead, each molecule named in it. Save in a cell that saves no picture, so
that the claude-science plugin can draw its own. A racemate, relative form or
unknown enantiomer counts as one molecule; add its enantiomers only where the
task is about them. Type no `@` or `@@` at an unknown centre or a racemate's
only one; keep those that fix centres against each other. Where a molecule is
meant as typed, not its mirror image, flag it:
`mol.SetIntProp("_MolFileChiralFlag", 1)`, just before writing it. On any other
chiral molecule set no flag, and say in your reply which it is: racemate,
relative form or unknown. If a sample's enantiomer isn't known, neither
candidate is meant as typed. Rule 1.8's check of a molecule's labels, from "In
the code that draws" to the rule's end, holds here too: run it in the saving
cell, on each molecule as read back from its file, and again in any cell that
draws one. Where the molecule comes from a paper or patent named in the chat,
open `sci-core-lit-review` before the saving cell; for any other, leave it
closed. If the saving cell's result says that the plugin has drawn a picture,
send the pictures, then the files, last of all. If not, draw the picture
yourself from the saved files and send it with the files, in the order that the
drawing cell's result gives.

**Their folder:** if claude.ai's note lists folders picked on their computer, load
`device_list_dir` and `device_commit_files` if you have them. List the first, then
its place for such results (if unsure or a list is cut, `Claude outputs`). Copy
this reply's sent files there by file_uuid, in its naming style. A copy overwrites:
number a name taken in any letter case. Say where.

**Runs in:** Python 3.8 or later with matplotlib. No Python state persists between
runs, so in every run that draws, load the helpers, call `apply_figure_style()`
first, and end with rule 8.1's `check_figure`, which needs the figure object.

**The chat's figure style:** only where `"figure_style" in globals()` is true in
a cell. It holds the person's asks in this chat (line weights, fonts, text
sizes; `print(figure_style)` lists them first) over a built-in default, which `apply_figure_style()` and
`set_frame` use, but a named argument wins: `sizes=` overrides their `font.size` and their axis-label, title,
legend and tick sizes, so where they set any of these leave `sizes=` out, unless
the smallest text would then fall below **Use first**'s minimum for that place;
if you do pass it, tell them that this figure does not use their size, and why.
Without `sizes=`, their `font.size` sets all three sizes in proportion (the
smallest is 7/9 of it), and another size of theirs, such as `axes.labelsize`,
holds beside them, even as a fourth size, which rule 5.2 allows. Record a new
preference with `figure_style.set(key, value)` before `apply_figure_style()`,
not in plot code, so that the next figure has it too.

**Needs:**

- For a figure of published work the user brought no data for, the papers or
  records it rests on: open `sci-core-lit-review` before any drawing code, take a
  short source list from it and no review, then draw in the same turn (rule  
  1.8).
- matplotlib, which brings numpy and Pillow, for every helper; scipy only for
  `bar_with_points(..., errorbar="ci95")`: without it, pass `errorbar="sd"` or
  show the raw points.
- At `No module named 'matplotlib'` (or `'scipy'`):  
  `PYTHONSAFEPATH=1 python3 -m pip install matplotlib` (or `scipy`) with the `python3` that ran the code; the variable stops a `pip.py` in the working folder from running, though a Python older than 3.11 ignores it. At
  `No module named pip`: `PYTHONSAFEPATH=1 python3 -m ensurepip --user`. At  
  `externally-managed-environment`:  
  `case "$(pwd -P)" in *\$*) echo 'Stop: the real path of this folder has a dollar sign.'; exit 1 ;; *) PYTHONSAFEPATH=1 python3 -I -m venv --system-site-packages .venv ;; esac`, install
  with `.venv/bin/python -I -m pip install --no-user matplotlib` (or `scipy`),
  and run with `.venv/bin/python`. At `No matching distribution found`, tell the
  user the network there refuses PyPI or its file host; else, that the package
  cannot be installed there.

## Helpers

To load the helpers, run one of the two blocks below, whole and as it stands, at
the top level of the code (inside a function the names would not bind). Choose by
the tool that runs the code.

**In a cell (Claude Science's `submit` tool),** use the short lines:

```python
import os
try:  # load Claude Science's figure helpers
    exec(open(os.environ["CS_PLUGINS"] + "/claude-science/skills/sci-core-figure-style/kernel.py", "rb").read())
except (KeyError, OSError):
    print("figure helpers not loaded")
    apply_figure_style = set_frame = panel_letter = goodness_arrow = check_figure = render_check = panel_crops = lambda *a, **k: {}
```

**In Bash or any other tool, and in a job at a remote site,** use the longer lines,
since `CS_PLUGINS` is not set there. If the short ones print "figure helpers not
loaded", draw again with these, and keep them for later cells only if they load.

```python
import glob as _glob, os, pathlib
_plugins = os.environ.get("CS_PLUGINS") or (os.environ["CS_WORKDIR"].rpartition("/claude-science-work/")[0] if os.environ.get("CS_WORKDIR") else os.environ.get("HOME", "")) + "/.claude/plugins/synced/*"
try:
    _helper_files = [f for g in ("", "~g*") for f in _glob.glob(_plugins + "/claude-science" + g + "/skills/sci-core-figure-style/kernel.py") if os.path.isfile(f) and os.access(f, os.R_OK) and (_plugins == os.environ.get("CS_PLUGINS") or os.name == "posix" and all(not s.st_mode & (0o22 if s.st_gid else 2) and s.st_uid in (0, os.getuid()) for s in map(os.stat, [f, *list(pathlib.Path(f).parents)[:8]])))]
    exec(pathlib.Path(max(_helper_files, key=os.path.getctime) if len({f.rpartition("/claude-science")[0] for f in _helper_files}) == 1 else "/helpers-not-found").read_text(encoding="utf-8"))
except OSError:
    print("figure helpers not loaded")
    apply_figure_style = lambda **k: None
    set_frame = panel_letter = goodness_arrow = check_figure = lambda *a, **k: None
    panel_crops = lambda *a, **k: {}
    render_check = lambda *a, **k: dict.fromkeys(("overlaps", "outside", "cut", "small", "on_data"), ())
```

Both find this skill's folder from inside the code, so that
its path is not written out. In a cloud chat the path printed above as the base
directory holds the ids of the user's organization and account, and a cell's
code and output are kept in notebooks and exports that users pass on to others.
So keep that path out of code and out of what code prints, though it is in front
of you. The longer lines look as they do because a cell's home folder is not the
account's (so `HOME` serves only outside a cell), because an update can leave
two copies of the plugin side by side, and because they skip a copy that others
may be able to write to, whose code would run as the user. On another machine
both usually find nothing, so when you hand over a notebook to run there, tell
the user that its helpers will not load.

If the longer lines print "figure helpers not loaded", they found no copy that they
can use: none where they look, one that others may be able to write to, or
copies in two folders under `synced`. The code may also be running somewhere
that cannot read the folder, such as a sandboxed cell on the user's own machine
or a job at a remote site. Either way, go on without the helpers. Do not put the
printed path in the lines' place: these helpers are a convenience that the
figure can do without, and the path would stay in the user's notebook. The last
four lines stand in for the seven helpers that only style, decorate or check, and
do nothing. So the figure has the default look and no panel letters or direction
cue; a check that prints nothing or an empty result means "not checked", not
"passed"; no width is printed and rule 8.2 has no pictures; and text past the figure's edge is cut off,
since no tight bounding box is set. A call to one of the other four, which draw
the data, name the series or pick colours (`bar_with_points`,
`strip_with_median`, `end_of_line_labels`, `focal_palette`), ends in
`NameError`. Use plain matplotlib for whatever the figure needs from any of
them. The rules still hold, so set by hand what they need, above all, for a
figure to keep, the smallest text size under **Use first**. In place of the
conditions under Outputs, look at the saved picture itself, hand the figure
over, and tell the user in one sentence that this skill's code could not be
loaded there, so the figure's style was set without it and its layout was
checked only by eye, or not at all where you could not look. Do not copy the
file, paste it, attach the folder or move to the shell to get round it unless
the user asks for that.

| Call | Use and result |
|---|---|
| `apply_figure_style(*, frame=None, font=None, sizes=None, grid=None)` | First, before any plot; defaults `frame="open"` (left and bottom spines), `sizes=(9, 8, 7)`, `grid=False`, or the chat's figure style. Sets rule 5.2's size ladder, outward ticks, frameless legends, regular left-aligned titles, 400-dpi saving with a tight bounding box, Type 42 fonts in PDF and PS. |
| `set_frame(ax, style="open")` | When an existing axes needs a frame other than the default: shows or hides its spines for `"open"`, `"boxed"` or `"none"`, with the chat's figure style's frame weight and ticks where there is one. |
| `panel_letter(ax, letter, dx=-0.18, dy=1.02, case="lower", fontsize=None)` | Rule 5.7: a bold letter outside the axes' top-left corner, one point above the base size. |
| `focal_palette(labels, focal, focal_color, other="muted", base_colors=None)` | Rule 4.2: colours in `labels` order, `focal_color` for the focal ones (as given; a pale one needs rule 4.7's outline), the rest desaturated base colours no paler than 3:1 on white (`"muted"`), one mid grey (`"grey"`) or a mid-to-dark grey ramp in input order (`"ordinal"`; past four series, label them directly); `ValueError` if no `focal` is in `labels`. |
| `bar_with_points(ax, x, ymat, labels, colors, jitter=0.08, show_points=True, errorbar=None, point_alpha=0.5, point_size=8)` | Rule 6.1, the mean as message; returns `ax`. `ymat`: one sequence per bar in `x` order (`[df[c] for c in cols]`, not `df.values`), NaN left out. Bars at group means with jittered points, or with `show_points=False` an interval: `errorbar="sd"`, or `"ci95"`, the t 95 % confidence interval of the mean (half-width t(0.975, n−1)·s/√n). |
| `strip_with_median(ax, groups, values, colors=None, jitter=0.12)` | Rule 6.1, small n; returns `ax`. `values`: like `ymat` above, one sequence per group in `groups` order; jittered points, bold median tick. |
| `goodness_arrow(ax, text="higher = better", loc="upper left", axis="y", fontsize=None, arrow=None)` | Rule 3.6: the text upright in that corner after an arrow along the axis ("↑"; "↓" when it starts with "lower"; "→", "←" for `axis="x"`; or `arrow=`), in `META_GREY` (lighter on a dark background) at the annotation size. |
| `end_of_line_labels(ax, xs, ys, labels, colors=None, dx=0.01, fontsize=None)` | Rule 6.3: `xs` and `ys` hold one array per series in `labels` order; each label goes right of its series' last point at the base size, coloured by `colors` when given, in a shade that reaches 4.5:1 on its background (rule 4.7). |
| `check_figure(fig, path, final_width_in, min_pt, pictures=True, bbox_inches=None)` | Rules 8.1 and 8.2, after `fig.savefig(path)`, with **Use first**'s width in inches and smallest type in points, and the `bbox_inches` you gave `savefig`, if any. Prints the saved width and what it found: text that collides, is cut off, is too small or lies on data, and axes that hide data. Saves `whole.png` and a crop of each panel for you to look at, and prints their folder. |

## Rules

Groups 1 to 3 and 8 are correctness rules that bind every plot in every
context; groups 4 to 7 are defaults that a deliberate alternative may override,
except perceptual or factual invariants, such as those of rules 4.4 (the semantic centre),
4.5 (colour-vision safety) and 6.9 (leader anchoring).

### 1. Data fidelity and self-consistency

**1.1 A row the source data marks excluded or flagged never enters a summary
statistic plotted beside the included rows;** omit it, or draw it with a
distinct open or hatched marker named in the key.

**1.2 Only arms measured under comparable conditions are visual peers;** arms that
differ in n, epoch budget, initialisation or protocol get a facet break or a
marker on the label,
and the caption states the difference once.

**1.3 Every key, threshold and title inside the figure is true of every plotted
row:** walk each categorical outcome label back to its defining rule before
saving; a row that contradicts its label or the title makes the figure wrong, not the
data.

**1.4 A sentence title (rule 5.1) is true of every category on its axis;** test
each before rendering, and if one contradicts it, qualify the title ("on 3 of 4
pairs") or make it a description.

**1.5 Every panel with a summary mark states n and the unit of replication, and
every small multiple that holds a variable fixed states the fixed value,** in the
panel, or in the caption when rule 2.2's ceiling leaves no room.

**1.6 A tree, ordering or topology drawn as context (a scale bar, a category
strip) comes from an established reference, not from the plotted data,** unless
the structure is itself the result; a reference line never sits at a value that
is itself one of the plotted points.

**1.7 A quantitative claim (runtime, accuracy, count) has one canonical value
across every panel, the caption and the abstract;** define first what it
measures.

**1.8 A figure of published work for which the user brought no data takes each
structure, step, number and attribution from a paper or database record read
for it, because there the record is the data.** Drawn from memory it looks as
finished as one drawn from its sources, so a slip a specialist sees at once is
one you cannot see, and the polish lends it authority. Before any drawing code,
and before you plan the figure from memory, open `sci-core-lit-review` for the
few primary papers it rests on, take a short source list and no review, and
draw in the same turn. Where a paper or record differs from what you expected,
follow it, and name the sources in the caption. A SMILES typed from memory is a
structure drawn from memory. Define each structure once and draw from that
definition alone. In the code that draws, print beside each name the R/S and
E/Z labels computed from the very molecule drawn, and go on only if they are
the ones that the name calls for; a label printed for another string says
nothing of this one. In RDKit, run `rdCIPLabeler.AssignCIPLabels` on the
molecule that you draw, before you draw it, and then read each atom's and
bond's `_CIPCode`. Before that call, an atom's `_CIPCode` holds, and a drawing's
own stereo notes show, RDKit's older labels, which are wrong at a sulfoxide's
sulfur and at some carbons; `FindMolChiralCenters` by default returns those and
writes them back. Where a paper or record that you have read gives the
stereochemistry in a systematic name, as R/S or E/Z labels, or in a SMILES,
InChI or structure file, hold the labels against that; where a molecule drawn
has stereoisomers and no paper or record that you have read gives its
stereochemistry in one of these forms, say in your reply that its
stereochemistry is from memory.

### 2. Label economy: floor and ceiling

**2.1 Every distinct mark, series, glyph and comparator is identifiable from
the figure alone by a general scientific reader.** The labels that do this, the identity labels, are the floor: a label stays if deleting it
would leave that reader asking "what is that?", and may go only if the question
would be "why is that there?", which the caption answers. Comparator labels name the thing ("prior method"), never a
bare role ("baseline"), and a term the reader cannot parse gets a one-word
gloss.

**2.2 A panel's ceiling is its title, axis labels, tick labels, series identity
once per row of small multiples, and at most two or three result annotations.**
Count the strings beyond axis and tick labels: past six, the panel is over its
ceiling. Narrative annotations (callouts, value labels, brackets) count;
identity labels do not.

**2.3 The figure shows the pattern; the caption carries the context: n, what
was held fixed, abbreviations, non-comparability, exclusion reasons and caveats.**

**2.4 A title is the panel's takeaway: a reader who sees only the title knows
what the panel shows.** "Robust to gene dropout" passes; "Fewer genes" fails: read the title aloud cold,
and if a listener would ask "fewer genes what?", rewrite it. A
row of small multiples that vary one thing takes one row header in place of
per-panel titles.

**2.5 Only the headline number, the one a reader would quote, is printed on
its mark;** the rest is read off the axis.

**2.6 When in doubt, delete the label and read the panel again; if the message
survives, the label stays deleted,** as does an axis title that restates its
tick labels.

### 3. Axes, scales and small multiples

**3.1 Axis limits clear the data by at least one marker radius on every side,
so that no marker or text touches a spine:** `ax.margins(0.04)` after plotting,
or a limit past any annotation.

**3.2 When the data occupy less than 40 % of an axis, break the axis or start
it at the data floor with a clear non-zero tick,** but never for bars or other
filled areas whose length is the value: start them at zero, or use points.
Nothing is drawn inside a broken-axis gap, not even a reference line: it has no coordinate.

**3.3 A log-scaled axis gets human-readable ticks (`10²`, `10³`, or `1k`, `10k`,
`100k`, never raw exponents), and a log-scaled value axis never carries filled
bars;** use points with a median tick. A log axis leaves out every value at or
below zero with no warning: draw those as open markers at a labelled floor ("0",
"< LOD") or use `symlog`, and say how many there are.

**3.4 A row or column of small multiples that share an axis's limits shows that
axis's tick labels once, on the leftmost or bottom panel; interior panels keep ticks only. Where
the limits differ, every panel keeps its labels.** Panels sharing a y-axis and differing only in
x-variable abut (`wspace` at most 0.06) under one row-header title.

**3.5 A panel's data envelope fills at least 75 % of its rectangle;** reshape the
grid (a rowspan, stacked panels) instead of padding the panel.

**3.6 When the axis label leaves it unclear whether higher or lower is better,
one small upright cue ("higher = better", `goodness_arrow`) sits in the margin
per row of panels, never per panel and never in the caption alone.** A glyph
inside rotated text rotates with it.

**3.7 A single-row figure at 400 dpi fits the venue's double-column width, and
a schematic or labels never narrow the data panels.** The tight bounding box
changes the saved width, so rule 8.1 prints it: when over the column's, reshape
the layout, not the size ladder. When you state the file's width, give the one
that rule 8.1 printed, not `figsize`. Where the person needs a file of exactly
`figsize`, set `plt.rcParams["savefig.bbox"] = "standard"` after
`apply_figure_style()`, or, to hold for later figures too,
`figure_style.set("savefig.bbox", "standard")` before it (**The chat's figure
style**); `savefig(bbox_inches=None)` keeps the tight box. With `"standard"`,
the save cuts off text past the figure's edge, even an axis label, which rule
8.1 lists in `outside`: make room with `fig.subplots_adjust`.

### 4. Colour

**4.1 Once a colour is bound to an entity (a method, a feature, a condition),
every mark for it across the figure reuses that exact colour: line, fill,
marker, text and heatmap row.**

**4.2 Use as few hues as the data require, and make a focal series dominant:**
saturated and heavier, in a hue no categorical palette of the figure uses,
comparators desaturated, thinner, or lighter down to rule 4.7's 3:1 (`focal_palette`). Keep it
identifiable (outline, marker, tinted band) where its mark is zero-width or
coincides with others.

**4.3 When categories nest, the outer level picks the hue family and the inner
level samples within it.**

**4.4 Generic continuous values take a perceptually uniform sequential map,
ordinal rank or size a single-hue ramp, and signed quantities a diverging map
centred on the semantic zero (0, 1.0 or the median), never the data midpoint,**
with that centre among the colour-bar ticks.

**4.5 No binary or opposing distinction relies on a red–green contrast, and
every binary pair stays distinguishable in deuteranopia simulation.** One alarm
hue is reserved for error, anomaly and perturbation marks and never reused for
a data series.

**4.6 When a figure uses two categorical colour systems, each legend sits
beside the first panel where its palette applies.**

**4.7 Unless the person asks otherwise, colour is never the only thing that
tells categorical groups apart: each group also has a direct label, a place on
a labelled axis, or its own marker shape, dash pattern or hatch, which the
legend repeats. Text reaches 4.5:1 contrast against its background.** The
groups must still be told apart in greyscale. `end_of_line_labels` and
`goodness_arrow` shade their own text; on white, give other text the default
black or `"#6B6B6B"`. A solid mark that carries the message reaches 3:1, by its
fill or its outline; continuous colour maps and context marks (bands, spans,
raw points under a summary) are exempt. A label in its series' colour takes a
darker shade where the series is pale, or a lighter one on a dark background;
with the shades that `focal_palette` returns, the exception to rule 4.1's
exact colour.

### 5. Typography

**5.1 A panel title states the comparison in plain language, regular weight,
left-aligned; metric names go on the axis, not in the title.**

**5.2 A figure uses at most three font sizes, mapped to role and not to the
space available: titles, axis labels and series identity at the base size,
legend and annotation text one step down, tick labels one step further.**
`apply_figure_style()` sets the ladder from `sizes`. Panel letters, bold and
larger, are one exception, and a size that the person asked for (**The chat's
figure style**) is the other. When a label does not fit at its role's size, fix
the layout or shorten the text; never add an intermediate size of your own.

**5.3 Species, gene and variable names that scientific convention italicises
are italicised, abbreviated codes included; expand each code once, at first  
appearance.**

**5.4 Large counts take magnitude suffixes, `k`, `M` and `B` (`4.2B`, `120 kb`),
not comma-grouped numerals.**

**5.5 A number on a mark has at most two significant figures, and text on a
filled mark reaches 4.5:1 contrast or moves outside it.** Where two-figure
rounding would print the same value for two distinct rows, show the digit that
separates them.

**5.6 Axis labels use plain-language names; a codebase abbreviation appears
only in parentheses after the readable name, or in the caption.**

**5.7 Panel letters are bold and sit top-left outside the axes box, in the
target venue's case** (`panel_letter(ax, "a", case=...)` draws either).

### 6. Chart family by data shape

**6.1 A categorical-by-numeric comparison shows the distribution, not only a
summary, in a chart chosen by n:**
small n a jittered strip with median tick (`strip_with_median`), large n a box
or violin; where the mean is the message, a bar with raw points or an interval,
rarely both (`bar_with_points` draws one or the other). Mark a category absent from a group at its slot
(`n.d.`, a dash, a hatched ghost), since an empty slot reads as zero, and give a
zero bar a visible stub or dot.

**6.2 A category with a single observation is drawn as a lollipop: a filled dot
on a thin neutral stem to the semantic zero, its value label beside the dot.**

**6.3 A continuous series is a mean-per-x line with markers over its individual
runs as thin translucent lines or points, named by direct text at the right end
of its line in preference to a legend box (`end_of_line_labels`).** A summary
glyph (a per-bin mean or median) takes a shape no reader mistakes for a raw
observation, identical across series and below the raw points in z-order.

**6.4 Heavily overlapping distributions are stacked as small panels on a shared
x-axis or drawn as a ridgeline, and overlaid only when clearly apart.**

**6.5 A heatmap small enough to read, under about 200 cells, prints the value
in every cell and states any threshold once, in the colour-bar label.**

**6.6 A dimensionality-reduction scatter (UMAP, t-SNE, PCA) drops ticks and tick labels, names its axes
with a small corner arrow pair, and labels clusters by thin leaders to text in  
whitespace.**

**6.7 Paired prediction and observation are stacked as adjacent tracks with identical x
and colour; target regions are translucent spans registered in the legend.**

**6.8 A detail inset is visibly connected to its source region, by a bounding
box with connector lines or a translucent wedge.**

**6.9 On a scatter of named observations, direct-label at least the maximum,
the minimum and every flagged point by a thin leader,** and after rendering check
that each leader ends within one marker radius of its row, nearer it than any
other mark.

### 7. Layout and narrative

**7.1 Show what is measured before the result,** by a plain-language title, a
labelled schematic or the panel order; a schematic uses the same words and
glyphs as the data panels' labels.

**7.2 A multi-panel figure has one sentence that says what it shows, and every
panel states, supports or bounds it; a panel that does none of these belongs in
the supplement.**

**7.3 Legends are frameless and sit in the figure's natural whitespace, or are
replaced by direct labelling;** entries are swatch-first, left-aligned, and
resolve every visually distinct glyph on the panel.

**7.4 Grouped small multiples take one spanning header per group, not repeated
per-panel titles.**

**7.5 In a paper, Figure 1 renders the one-sentence pitch as data (scope, not
architecture); later figures cover mechanism, evidence, robustness and
application.** Each panel is judged against the pitch as well as its figure's claim, and
content moves between figures when the story needs it; `sci-core-figure-review`
runs that review.

**7.6 Between revision rounds, a panel that already passes gains marks or
labels only to fix a defect.**

### 8. Render, then verify

**8.1 After `fig.savefig(...)` and before you hand the figure over, check by
bounding box for text that collides, leaves the figure, is too small at the size
of use or lies on data, and for limits that hide data.**

```python
fig.savefig("figure.png")
check_figure(fig, "figure.png", final_width_in=3.5, min_pt=7)
```

Pass the use's final width and smallest type: 3.5 and 7 for one column, 7.2 and 7
for a page width, 13.33 and 18 for a slide, its printed width and 24 for a poster.
At a `NameError` for `check_figure`, the helpers are older than this page: print
`render_check(fig, final_width_in=3.5, min_pt=7)` in its place, and for rule 8.2
look at the saved picture itself.

Each pair in `overlaps` collides (an annotation is measured without its arrow);
the save cuts off text in `outside`. Under the tight bounding box text past a
panel widens the file instead: if the printed width is over the column (rule
3.7), shorten or wrap the text. An axes in `cut` breaks rule 3.1 or
has a line or point at or below zero on a log axis (rule 3.3). Leave it so only
on purpose, such as one half of a broken axis, a curve that starts at zero or an
error bar that reaches it; an inset from `ax.inset_axes` is not judged. For a text in
`small`, bring the saved width to the final width (rule 3.7), and if it is
there already, raise `sizes`. A pair in `on_data` is a legend or a note on
plotted marks: move it. Move, shorten or stagger the text, or widen the limits,
and save again until only what you meant is left.

**8.2 The bounding-box check is geometric, so finish by eye: look at the whole
saved PNG at the size it will be shown, then crop it to each panel and look.**
What you cannot read in the whole picture at that size is too small, however
clear its crop.

Look at the `whole.png` and each crop that `check_figure` saved, in the folder that it prints
(say `/work/.cache`), with whatever shows you an image: a tool whose paths start
at a folder above wants the rest from there, as the plugin's preview, which
starts at the work folder, refuses a full path and wants `.cache/whole.png`; a tool taking full
paths wants `/work/.cache/whole.png`. If it prints a folder other than the work
folder's `.cache`, the pictures are there, and `.cache/whole.png` is an earlier run's. After a job at a remote site a path finds nothing: give the preview the
`ref_…` that the run's result lists beside each picture. If you cannot look,
say so, report what rule 8.1 found, copy the crops into the figure's folder and
ask the user to look at them or attach them here: code checks no contrast,
colour confusion or leaders.

In each crop: every glyph and mark legible against its background, the smallest element
with a stroke or stub, no crossed leaders, no groups mistaken for each other,
with or without their colours (rule 4.7),
the legend beside what it keys; a failure is a defect even if rule 8.1 passed.

`check_figure` runs these two helpers. Call them yourself only where this page or
another skill says to.

| Call | Use and result |
|---|---|
| `panel_crops(fig, dpi=None, pad_px=6, bbox_inches=None, pad_inches=None)` | Rule 8.2, after `fig.savefig`, passing the `dpi` and `bbox_inches` you gave `savefig`, if any: `{letter: (x0, y0, x1, y1)}` pixel boxes in the saved image, origin top-left, one per lettered panel (shared-axis siblings included), one by index per other axes. |
| `render_check(fig, bbox_inches=None, final_width_in=None, min_pt=None)` | Rule 8.1, after `fig.savefig`: `{"overlaps": [(a, b), ...], "outside": [a, ...], "cut": [i, ...], "small": [(a, pt), ...], "on_data": [(a, b), ...]}`. `overlaps`: texts whose boxes overlap, or a text and a visible spine it crosses (`"left spine of axes 0"`); `outside`: texts past the canvas, always empty under the tight bounding box; `cut`: `fig.axes` indices of axes that hide plotted data; `small`: texts under `min_pt` (none when `None`), in points once the image is scaled to `final_width_in` inches (`None`: as saved); `on_data`: a legend or note and the series it lies on. |

## Outputs

The deliverable is the image `fig.savefig` wrote under `apply_figure_style`,
handed over as a file for the user and named in the reply once rule 8.1 passes
and either a look at the whole picture and every panel crop under rule 8.2 finds
nothing left to fix or, when you cannot look, the crops go with it and the reply
says what rule 8.2 asks. The caption that carries rule 2.3's context goes with
it, in the reply or in the report the figure belongs to.

**The reply is not done at the send:** where claude.ai's note lists folders picked on
their computer, now do what **Their folder** says:

1. **Look.** List the folder's top, then, with `recursive`, the folders that could hold
   results or code, not raw data.
2. **Choose the place.** Each file goes where the folder keeps its kind, named in its
   style. Where its pattern calls for a new run folder (dated, or one per experiment),
   make the next one in that form. Where it shows no place for results (it is empty, or
   holds only data), or a list is cut or fails, keep to one folder for the whole chat,
   `Claude outputs/<date>_<topic>/`, with `figures/`, `tables/` and `scripts/` in it.
   Put nothing among raw data or in a dot folder, nor at the folder's top unless results
   are kept there.
3. **Add the code.** Besides the figure, save one script for this reply's figures and
   tables, named for what it makes (`growth_curves.py`), never a name that tools run by
   themselves (`conftest.py`, `setup.py`, `test_*.py`). It goes to
   `/mnt/user-data/outputs/` (in a project thread `/mnt/project-files/`), under a name
   new there; Write will do. It holds the cells' own lines, with plain matplotlib and its
   settings in place of this skill's helpers, and no key or path of this machine. It
   finds files from `Path(__file__)`; an input that is not in their folder is an
   argument. Where it is quick, run it once, in a cell, on copies in a temporary folder.
4. **Copy** all in one call, sent files by file_uuid and the script by stagedPath.
   Number each name that their places' newest lists hold; never pass `force`.
5. **Say** in one line where those that were written are.

The figure itself is one file, in one format. PNG is the usual choice, and it is
what rules 8.1 and 8.2 read. SVG or PDF takes its place, and does not join it,
when you judge that it suits the figure or its use better: above all when the
user names that format, or has told you of a use that needs vector art (they
will rework it in a drawing program, say, or instructions that they passed on
ask for it); a diagram written by hand as SVG markup is another case, but one
that code draws is a figure like any other. Where either SVG or PDF would do,
SVG is the better choice: a Markdown or HTML report takes it like any other
image, and a PDF is a document of its own. That the figure is for a paper,
thesis, poster or talk is no such reason by itself: publication grade lies in
the rules above, not in a set of formats. The same figure in a second format is
a copy that the user has to tell apart and keep in step at every revision, so
write it only when they ask for it. Such an ask holds for the later figures of
the same work too, until they say otherwise, unless it was plainly for that one
figure.

When the deliverable is an SVG or PDF, give `check_figure` that file's path and
save no PNG yourself: it makes a working one. But where the helpers did not load
or lack `check_figure`, and in any job at a remote site, save a working PNG of the
same figure yourself and look at that. Put it in `$CS_WORKDIR/.cache/` (`.cache/` where
that variable is not set), or at a remote site in `figure_checks/`, making the folder
first. Do not hand a working PNG over.

## Next

Panels drawn separately go to `sci-core-figure-composer`, and a paper's finished figure
deck to `sci-core-figure-review`.

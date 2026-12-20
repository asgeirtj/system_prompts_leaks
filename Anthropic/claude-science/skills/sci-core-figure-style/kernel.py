"""matplotlib helpers for the figure-style skill, which its SKILL.md loads by
exec of this file. Every third-party import (matplotlib, numpy, and scipy for
bar_with_points' "ci95" interval alone) is made inside the function that needs
it, so the file loads where none of them is installed and a missing package
shows as a ModuleNotFoundError at the first call that needs it. The eleven
helpers in the SKILL.md's tables are apply_figure_style, set_frame,
panel_letter, focal_palette, bar_with_points, strip_with_median (these two share the private _present),
goodness_arrow, end_of_line_labels (it and those two share the private _one_each), panel_crops, render_check (both use the private _renderer) and check_figure. The other
names are two_tier_label, the constant META_GREY and the private _chat_style,
_stated, _contrast, _readable and _Findings."""

META_GREY = "#6B6B6B"


def _chat_style():
    """The chat's figure style where Claude Science has loaded one into this kernel (cells have it as figure_style), else None."""
    import sys
    return sys.modules.get("_figure_style")


def _stated(key, otherwise):
    """The value of key (such as "axes.linewidth") in the chat's figure style: the person's own, or else the style's built-in default.
    Returns the argument otherwise if there is no style or it has no such line."""
    return _chat_style().get(key, otherwise) if _chat_style() else otherwise


def apply_figure_style(*, frame=None, font=None, sizes=None, grid=None):
    """Set matplotlib rcParams for publication-grade output. Call once before plotting.

    This sets mechanics (role-mapped font-size ladder, outward ticks, frameless
    legends, 400-dpi save, Type-42 embedded fonts) — not a house aesthetic.
    Frame, font and the size ladder are parameters. Where the chat has a figure
    style, a value that the person asked for there replaces this function's
    default, and an argument that the call names replaces both.

    frame : 'open' (bottom+left spines, default) | 'boxed' (all four) | 'none'
    font  : sans-serif family name; None = system default sans-serif
    sizes : (base, secondary, tick) — titles/axis-labels, legend/annotation, ticks;
            default (9, 8, 7), or the same proportions from the font.size that the person asked for
    grid  : whether to draw axes.grid (default False)
    """
    import matplotlib as mpl
    # the rcParams keys of each argument that this call names: they are set again after the person's own values
    named = [keys for argument, keys in (
        (frame, ("axes.spines.top", "axes.spines.right", "axes.spines.left", "axes.spines.bottom")),
        (font or None, ("font.family", "font.sans-serif")),
        (sizes, ("font.size", "axes.labelsize", "axes.titlesize", "legend.fontsize", "xtick.labelsize", "ytick.labelsize")),
        (grid, ("axes.grid",))) if argument is not None]
    if frame is None:
        frame = "open"
    if sizes is None:
        base = _stated("font.size", 9)
        sizes = (base, base * 8 / 9, base * 7 / 9)
    if frame not in ("open", "boxed", "none"):
        raise ValueError(f"frame must be 'open'|'boxed'|'none', got {frame!r}")
    # Register conda-installed fonts (mscorefonts lands in $CONDA_PREFIX/fonts, off mpl's scan path)
    try:
        import os, sys, glob, matplotlib.font_manager as fm
        fdir = os.path.join(os.environ.get("CONDA_PREFIX") or sys.prefix, "fonts")
        if os.path.isdir(fdir):
            known = {f.fname for f in fm.fontManager.ttflist}
            for f in glob.glob(os.path.join(fdir, "*.ttf")):
                if f not in known:
                    fm.fontManager.addfont(f)
    except Exception:
        pass
    base, secondary, tick = sizes
    boxed = (frame == "boxed")
    rc = {
        "font.family": "sans-serif",
        "font.size": base,
        "axes.labelsize": base,
        "axes.titlesize": base,
        "legend.fontsize": secondary,
        "xtick.labelsize": tick,
        "ytick.labelsize": tick,
        "axes.linewidth": 0.6,
        "xtick.direction": "out", "ytick.direction": "out",
        "xtick.major.size": 3, "ytick.major.size": 3,
        "xtick.major.width": 0.6, "ytick.major.width": 0.6,
        "axes.spines.top": boxed, "axes.spines.right": boxed,
        "axes.spines.left": frame != "none", "axes.spines.bottom": frame != "none",
        "axes.grid": bool(grid),
        "legend.frameon": False,
        "figure.dpi": 200,
        "savefig.dpi": 400,
        "savefig.bbox": "tight",
        "axes.titleweight": "normal",
        "axes.titlelocation": "left",
        "axes.labelweight": "normal",
        "lines.linewidth": 1.5,
        "patch.linewidth": 0.6,
        "pdf.fonttype": 42, "ps.fonttype": 42,
    }
    if font:
        rc["font.sans-serif"] = [font, "DejaVu Sans"]
    mpl.rcParams.update(rc)
    if _chat_style():
        _chat_style().apply(stated=True)
        mpl.rcParams.update({key: rc[key] for keys in named for key in keys})


def set_frame(ax, style="open"):
    """§3: set spine visibility on an existing axes. style ∈ {'open','boxed','none'}.
    The outline of a full-circle polar axes or of a map is hidden by 'none' alone.
    Frame weight and tick width, length and direction come from the chat's figure style where there is one."""
    show = {"open": (False, False, True, True),
            "boxed": (True, True, True, True),
            "none": (False, False, False, False)}[style]
    show = dict(zip(("top", "right", "bottom", "left"), show), polar=style != "none", geo=style != "none")
    for side, vis in show.items():
        if side not in ax.spines:
            continue
        ax.spines[side].set_visible(vis)
        if vis:
            ax.spines[side].set_linewidth(_stated("axes.linewidth", 0.6))
    for axis in ("x", "y"):
        ax.tick_params(axis=axis, direction=_stated(axis + "tick.direction", "out"), width=_stated(axis + "tick.major.width", 0.6),
                       length=0 if style == "none" else _stated(axis + "tick.major.size", 3))


def panel_letter(ax, letter, dx=-0.18, dy=1.02, case="lower", fontsize=None):
    """§5.7: bold panel letter outside top-left of axes. case ∈ {'lower','upper'}."""
    import matplotlib.pyplot as plt
    if fontsize is None:
        fontsize = plt.rcParams.get("font.size", 8) + 1  # §5.2: bold + one step above base
    s = letter.lower() if case == "lower" else letter.upper()
    write = getattr(ax, "text2D", ax.text)  # a 3D axes' own text takes x, y and z
    write(dx, dy, s, transform=ax.transAxes,
          fontweight="bold", fontsize=fontsize, va="bottom", ha="left")


def focal_palette(labels, focal, focal_color, other="muted", base_colors=None):
    """§4.2: map labels → colors with the focal series visually dominant.

    other='muted'   — desaturate base_colors (or a default cycle) toward gray, dark enough for 3:1 on white
    other='grey'    — uniform mid gray for all non-focal
    other='ordinal' — non-focal on a single mid→dark gray ramp (input order)
    """
    import matplotlib.colors as mcolors
    import matplotlib.pyplot as plt
    focal_set = {focal} if isinstance(focal, str) or not hasattr(focal, "__iter__") else set(focal)
    n = len(labels)
    if not focal_set & set(labels):
        raise ValueError(f"focal {focal!r} not found in labels")
    if base_colors is None:
        base_colors = plt.rcParams["axes.prop_cycle"].by_key().get("color", ["#444444"])
    base_colors = [base_colors[i % len(base_colors)] for i in range(n)]
    def darker(rgb, ratio):
        shades = (mcolors.to_hex([v * step / 50 for v in rgb]) for step in range(50, -1, -1))
        return next(s for s in shades if _contrast(mcolors.to_rgb(s), (1, 1, 1)) >= ratio)
    if other == "grey":
        rest = ["#929292"] * n
    elif other == "ordinal":
        nf = max(1, n - len(focal_set))
        ramp = [mcolors.to_hex((v, v, v)) for v in
                ([0.55] if nf == 1 else [0.57 - 0.21 * i / (nf - 1) for i in range(nf)])]
        rest, k = [], 0
        for l in labels:
            rest.append(ramp[min(k, nf - 1)]); k += (l not in focal_set)
    else:  # 'muted'
        def mute(c):
            r, g, b = mcolors.to_rgb(c)
            m = (r + g + b) / 3
            return darker((0.3 * r + 0.7 * m, 0.3 * g + 0.7 * m, 0.3 * b + 0.7 * m), 3)
        rest = [mute(c) for c in base_colors]
    return [focal_color if l in focal_set else rest[i] for i, l in enumerate(labels)]


def _present(values):
    """values as a flat array, without those that are NaN, None or masked, or that pandas counts as missing."""
    import numpy as np
    if hasattr(values, "isna"):
        values = np.asarray(values)[~np.asarray(values.isna())]
    elif hasattr(values, "toarray"):  # a sparse matrix
        values = values.toarray()
    v = np.asarray(values.compressed() if np.ma.isMaskedArray(values) else values).ravel()
    if v.dtype == object:
        v = v.astype(float)  # None becomes NaN
    return v[v == v]


def _one_each(values, n, name):
    """values as a list of n sequences. Refuses another number of them, and a dict or DataFrame, which would give its keys."""
    if isinstance(values, dict) or hasattr(values, "iterrows"):
        raise ValueError(f"{name} is a dict or DataFrame: pass a list, such as [{name}[k] for k in keys], with the keys in the order drawn")
    values = list(values)
    if len(values) != n:
        raise ValueError(f"{name} must hold one sequence per group, {n} in all, but its length is {len(values)}: from a wide table pass [df[c] for c in cols], not df.values")
    return values


def bar_with_points(ax, x, ymat, labels, colors, jitter=0.08, show_points=True,
                    errorbar=None, point_alpha=0.5, point_size=8):
    """§6.1: bar = mean; optionally overlay raw points or draw an interval.

    x        : bar positions, or group names (each name once)
    ymat     : one sequence of values per bar; a missing value (NaN, None, masked) is left out of the mean, the points and the interval
    colors   : per-label color list (e.g. from focal_palette)
    jitter   : the raw points' greatest sideways offset, in x units. A bar's offsets depend only on jitter, its index
               in x and its number of non-missing values, so the same call draws the same picture.
    errorbar : None | 'sd' | 'ci95' — drawn only when show_points is False.
               'ci95' is the t-distribution 95% CI of the mean
               (half-width t_{0.975,n-1} · s/√n); correct at small n where the
               z-approximation (1.96·s/√n) is markedly too narrow.
    """
    import numpy as np
    x = [*x]
    names = [xi for xi in x if isinstance(xi, (str, bytes))] if show_points else []
    if len({*names}) < len(names):
        raise ValueError("x repeats a group name, so those bars would overlap: pass positions, such as range(len(labels))")
    ymat = [_present(y) for y in _one_each(ymat, len(x), "ymat")]
    means = np.array([np.mean(y) for y in ymat], float)
    err = None
    if errorbar and not show_points:
        if errorbar == "sd":
            err = np.array([np.std(y, ddof=1) if y.size > 1 else 0 for y in ymat])
        elif errorbar == "ci95":
            from scipy.stats import t
            def _hw(y):
                n = y.size
                return t.ppf(0.975, n - 1) * np.std(y, ddof=1) / np.sqrt(n) if n > 1 else 0
            err = np.array([_hw(y) for y in ymat])
    ax.bar(x, means, color=colors, width=0.7, edgecolor="none",
           yerr=err, error_kw={"elinewidth": 0.8, "capsize": 0})
    if show_points:
        for i, (xi, ys) in enumerate(zip(ax.convert_xunits(x), ymat)):
            if ys.size > 1:
                jit = (np.random.default_rng(i).random(ys.size) - 0.5) * 2 * jitter
                ax.scatter(np.full(ys.size, xi) + jit, ys, s=point_size, color="black",
                           alpha=point_alpha, zorder=3, linewidths=0)
    ax.set_xticks(x); ax.set_xticklabels(labels)
    return ax


def strip_with_median(ax, groups, values, colors=None, jitter=0.12):
    """§6.1: jittered points + bold horizontal median tick per group. A missing value (NaN, None, masked) is left out.
    colors is one color per group, or one color name for all. jitter is the points' greatest sideways offset. A group's
    offsets depend only on jitter, its index in groups and its number of non-missing values, so the same call draws the
    same picture."""
    import numpy as np
    labs = list(groups)
    if colors is None or isinstance(colors, str):
        colors = [colors or "#444444"] * len(labs)
    colors = [c for c, _ in zip(colors, labs)]
    if len(colors) < len(labs):
        raise ValueError(f"{len(labs)} groups but only {len(colors)} colors: pass one color per group, or one color name for all")
    for i, (ys, c) in enumerate(zip(_one_each(values, len(labs), "values"), colors)):
        ys = _present(ys)
        jit = (np.random.default_rng(i).random(ys.size) - 0.5) * 2 * jitter
        ax.scatter(np.full(ys.size, i) + jit, ys, s=10, color=c, alpha=0.6, linewidths=0, zorder=2)
        m = np.median(ys)
        ax.plot([i - 0.22, i + 0.22], [m, m], color="black", lw=1.6, zorder=3)
    ax.set_xticks(range(len(labs))); ax.set_xticklabels(labs)
    return ax


def goodness_arrow(ax, text="higher = better", loc="upper left", axis="y", fontsize=None, arrow=None):
    """§3.6: small upright direction-of-goodness cue in the margin.

    The arrow points up the axis ("↑", or "→" for axis="x"), and down it ("↓",
    "←") when the text starts with "lower"; pass ``arrow`` to choose it yourself.
    """
    import matplotlib.pyplot as plt
    if fontsize is None:
        fontsize = plt.rcParams["legend.fontsize"]  # secondary / annotation role
    pos = {"upper left": (0.02, 0.98), "upper right": (0.98, 0.98),
           "lower left": (0.02, 0.02), "lower right": (0.98, 0.02)}[loc]
    ha = "left" if "left" in loc else "right"
    va = "top" if "upper" in loc else "bottom"
    if arrow is None:
        down = text.strip().lower().startswith("lower")
        arrow = ("↓" if down else "↑") if axis == "y" else ("←" if down else "→")
    write = getattr(ax, "text2D", ax.text)  # a 3D axes' own text takes x, y and z
    write(pos[0], pos[1], arrow + " " + text, transform=ax.transAxes,
          fontsize=fontsize, color=_readable(META_GREY, ax, inside=True), ha=ha, va=va)


def two_tier_label(name, meta):
    """§5: two-line label string (name / metadata). Meta line styled separately by caller."""
    return f"{name}\n{meta}"


def _contrast(*pair):
    """The WCAG contrast ratio of two (r, g, b) colors."""
    lit = [0.05 + sum(w * (v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
                      for w, v in zip((0.2126, 0.7152, 0.0722), c)) for c in pair]
    return max(lit) / min(lit)


def _readable(color, ax, inside=False):
    """§4.7: an opaque shade of color that reaches 4.5:1 as text on what lies behind the axes and
    just right of them. Where no shade suits both, it suits the first if inside, else the second."""
    import matplotlib.colors as mcolors
    def over(face, under):
        return tuple(v * face[3] + u * (1 - face[3]) for v, u in zip(face[:3], under))
    *rgb, alpha = mcolors.to_rgba(color)
    if alpha == 0:
        return color
    root = getattr(ax.figure, "figure", ax.figure)  # a subfigure lies on its root figure
    below = root.axes[:root.axes.index(ax)] if ax in root.axes else root.axes
    def ground(x, y):
        seen = (1, 1, 1)
        for figure in dict.fromkeys((root, ax.figure)):
            if figure.patch.get_visible():
                seen = over(figure.get_facecolor(), seen)
        for axes in below + [ax]:
            painted = axes.name == "3d" or (axes.axison and axes.get_frame_on())  # a 3D axes always paints its patch
            if painted and axes.patch.get_visible() and axes.bbox.contains(x, y):
                seen = over(axes.get_facecolor(), seen)
        return seen
    (left, bottom), (right, top) = ax.bbox.get_points()
    page, plot = ground(right + 1, (bottom + top) / 2), ground((left + right) / 2, (bottom + top) / 2)
    shades = [tuple(round((v * (20 - step) + end * step) * 12.75) / 255 for v in rgb)
              for step in range(21) for end in (0, 1)]
    for grounds in ((page, plot), (plot if inside else page,)):
        for shade in shades:
            if all(_contrast(shade, behind) >= 4.5 for behind in grounds):
                return color if alpha == 1 and shade == tuple(rgb) else shade


def end_of_line_labels(ax, xs, ys, labels, colors=None, dx=0.01, fontsize=None):
    """§6.3 / §7.3: label each line series at its right end instead of a legend box.

    The label goes right of the series' last point that has a value (on a log axis, one above zero);
    a series with none gets no label.
    colors is one color per series, or one color name for all.
    """
    import matplotlib.pyplot as plt
    import numpy as np
    if fontsize is None:
        fontsize = plt.rcParams["font.size"]  # base / series-identity role
    labels = list(labels)
    ys = _one_each(ys, len(labels), "ys")
    if colors is None or isinstance(colors, str):
        colors = [colors] * len(labels)

    def numbers(values, axis):
        # Positions on the axis, dates and names included, with NaN where a value has no position.
        if np.ndim(values) == 0:
            raise ValueError("xs and ys hold one array for each series: for one shared x, pass [x] * len(labels)")
        v = np.ma.asarray(axis.convert_units(np.asanyarray(values)), float).filled(np.nan).ravel()
        return np.where(v > 0, v, np.nan) if axis.get_scale() == "log" else v

    scale = ax.xaxis.get_transform()  # dx is a share of the x range as drawn, so on a log axis a step in log(x)
    left, right = scale.transform(ax.get_xlim())
    series = list(zip(xs, ys, labels, colors))
    if len(series) < len(labels):
        raise ValueError(f"xs or colors holds fewer entries than the {len(labels)} labels: for one shared x, pass [x] * len(labels)")
    for x, y, lab, c in series:
        x, y = numbers(x, ax.xaxis), numbers(y, ax.yaxis)
        n = np.minimum(x.size, y.size)  # paired from the end, as the edges and counts of ax.stairs need
        x, y = x[x.size - n:], y[y.size - n:]
        drawn = np.isfinite(x) & np.isfinite(y)
        if not drawn.any():
            continue
        (at,) = scale.inverted().transform(scale.transform(x[drawn][-1:]) + dx * (right - left))
        ax.text(at, y[drawn][-1], lab, color=c if c is None else _readable(c, ax), va="center", ha="left", fontsize=fontsize)


def _renderer(fig):
    """Draw fig and return the renderer that measured it. The figure keeps its own canvas."""
    own = canvas = fig.canvas
    # pdf and svg canvases have no get_renderer, nor does a closed figure's from matplotlib 3.11.
    # own.figure is the whole figure when fig is a subfigure.
    if not hasattr(own, "get_renderer"):
        from matplotlib.backends.backend_agg import FigureCanvasAgg
        canvas = FigureCanvasAgg(own.figure)
    try:
        canvas.draw()
    finally:
        own.figure.set_canvas(own)
    return canvas.get_renderer()


def panel_crops(fig, dpi=None, pad_px=6, bbox_inches=None, pad_inches=None):
    """§8.2: pixel-space crop boxes for each lettered panel in the SAVED PNG.

    Returns ``{letter: (x0, y0, x1, y1)}`` in image-space pixels (origin
    top-left, the ``(left, upper, right, lower)`` box that PIL's
    ``Image.crop`` takes). Panels are detected as bold single-character ``Text``
    objects placed by :func:`panel_letter`; each panel's crop is its axes'
    tightbbox mapped into the saved file's pixel space, padded by ``pad_px``.
    For §3.4 composites (abutting subplots sharing an axis, letter on the
    leftmost only) the crop unions in letterless ``sharex``/``sharey`` siblings
    on the same grid row/col so the whole composite is covered. Every other
    visible axes (a colorbar, a standalone plot, a panel drawn for
    figure-composer, one that repeats a letter) gets a crop keyed by its index.

    ``bbox_inches`` mirrors ``Figure.savefig`` semantics: ``None`` means
    *consult rcParams* (so under :func:`apply_figure_style` it resolves to
    ``'tight'``); pass an explicit ``Bbox`` only if you saved with one. The
    boxes are clamped to the saved image extent regardless.

        >>> from PIL import Image
        >>> fig.savefig("fig.png")            # bbox_inches='tight' via rcParams
        >>> for letter, box in panel_crops(fig).items():
        ...     Image.open("fig.png").crop(box).save(f"crop_{letter}.png")
    """
    import matplotlib as mpl
    import matplotlib.text
    if dpi is None:
        dpi = mpl.rcParams.get("savefig.dpi", fig.dpi)
        if dpi == "figure":
            dpi = fig.dpi
    dpi = float(dpi)
    if bbox_inches is None:
        bbox_inches = mpl.rcParams.get("savefig.bbox")
    r = _renderer(fig)
    # Saved-image frame in *inches*: origin (ox_in, oy_in), size (W_in, H_in).
    if bbox_inches == "tight":
        if pad_inches is None:
            pad_inches = mpl.rcParams.get("savefig.pad_inches", 0.1)
        tb = fig.get_tightbbox(r).padded(pad_inches)
        ox_in, oy_in = tb.x0, tb.y0
        W_in, H_in = tb.width, tb.height
    elif isinstance(bbox_inches, mpl.transforms.BboxBase):
        ox_in, oy_in = bbox_inches.x0, bbox_inches.y0
        W_in, H_in = bbox_inches.width, bbox_inches.height
    else:
        ox_in, oy_in = 0.0, 0.0
        W_in, H_in = fig.get_size_inches()
    W_px, H_px = int(round(W_in * dpi)), int(round(H_in * dpi))
    shown = [ax for ax in fig.axes if ax.get_visible()]  # a hidden axes has no tightbbox
    lettered = {}
    for ax in shown:
        # Text in data coordinates last: a bold letter there is more often a significance letter over a bar.
        for t in sorted(ax.findobj(matplotlib.text.Text),
                        key=lambda t: t.get_transform() is ax.transData or getattr(t, "xycoords", None) == "data"):
            s = (t.get_text() or "").strip()
            if len(s) == 1 and s.isalpha() and t.get_fontweight() in ("bold", 700):
                lettered[ax] = s
                break
    panels = {}
    for ax, letter in lettered.items():
        if letter in panels:
            continue
        panels[letter] = [ax]
        # §3.4: a composite panel (abutting subplots sharing an axis, letter on
        # the leftmost only) spans its letterless sharex/sharey siblings in the
        # same grid row/col — NOT the whole grid that `subplots(sharey=True)`
        # (== 'all') joins transitively.
        ss = ax.get_subplotspec()
        for sib in shown:
            if sib is ax or sib in lettered:
                continue
            ssib = sib.get_subplotspec()
            same_row = ss is None or ssib is None or ss.rowspan == ssib.rowspan
            same_col = ss is None or ssib is None or ss.colspan == ssib.colspan
            if ((ax.get_shared_y_axes().joined(ax, sib) and same_row)
                    or (ax.get_shared_x_axes().joined(ax, sib) and same_col)):
                panels[letter].append(sib)
    covered = {ax for members in panels.values() for ax in members}
    panels.update({str(i): [ax] for i, ax in enumerate(fig.axes) if ax in shown and ax not in covered})
    out = {}
    for letter, members in panels.items():
        bb = mpl.transforms.Bbox.union([ax.get_tightbbox(r) for ax in members])  # display px at fig.dpi
        # display-px → inches → saved-frame inches → saved px (y flipped)
        bx0 = (bb.x0 / fig.dpi - ox_in) * dpi
        bx1 = (bb.x1 / fig.dpi - ox_in) * dpi
        by0 = H_px - (bb.y1 / fig.dpi - oy_in) * dpi
        by1 = H_px - (bb.y0 / fig.dpi - oy_in) * dpi
        out[letter] = (
            max(int(bx0) - pad_px, 0),
            max(int(by0) - pad_px, 0),
            min(int(bx1) + pad_px, W_px),
            min(int(by1) + pad_px, H_px),
        )
    return out


class _Findings(dict):
    """A dict that prints as one labelled line."""

    def __repr__(self):
        found = {k: v for k, v in self.items() if v}
        return "layout check: " + (f"found {found}" if found else "nothing found")

    def __reduce__(self):
        # A plain dict, for pickle and so for copy: pickle looks a class up by its module and name,
        # and a class that an exec defined may not be found there.
        return dict, (dict(self),)


def render_check(fig, bbox_inches=None, final_width_in=None, min_pt=None):
    """§8.1: text that collides, is cut off, is too small or lies on data, and axes that hide data, in the figure as drawn.

    Returns ``{"overlaps": [(a, b), ...], "outside": [a, ...], "cut": [i, ...], "small": [(a, pt), ...], "on_data": [(a, b), ...]}``,
    a dict that prints as ``layout check: nothing found`` or ``layout check: found {...}`` with the lists that hold something.
    Each pair in ``overlaps`` names two texts whose boxes overlap, or a text
    and the spine it crosses, written ``"left spine of axes 0"`` (the index in
    ``fig.axes``); a tick label on a spine of its own axes is no finding, the
    box of a slanted text is slanted with it when two texts are compared, the
    tick labels of one 3D axes are not compared with each other, and
    an annotation is measured by its text alone, without its arrow.
    ``outside`` names the texts that reach past the canvas, which a save cuts
    off unless it takes the tight bounding box, so it stays empty under that
    box; ``bbox_inches`` is what you gave ``Figure.savefig`` (``None`` consults
    rcParams, ``'tight'`` under :func:`apply_figure_style`; any other value is
    judged as the whole canvas).
    ``cut`` holds the index in ``fig.axes`` of every axes whose limits hide part
    of what is plotted in it (§3.1), or where a line or scatter has a point at or
    below zero on a log axis, where it has no place (§3.3); only what is meant may be
    there, such as one half of a broken axis (§3.2). A log axis' limits are judged
    by its positive data, an inset drawn with ``ax.inset_axes`` (§6.8) is a zoom by
    design and is not judged, and an axes with nothing plotted along a direction
    is not judged along it.
    ``small`` holds each text more than a twentieth under ``min_pt``, which leaves
    room for the saved margin, with its size in points once the saved image is
    scaled to ``final_width_in`` inches wide (``None`` or 0: shown at the width it
    is saved at); it stays empty when ``min_pt`` is ``None``.
    Each pair in ``on_data`` names a legend, written ``"legend of axes 0"``, or a
    text placed in an axes, and the plotted series it lies on (its label, or the
    kind of mark). Judged inside the axes, against lines, markers, line segments
    such as error bars, and scatter points in data coordinates, and a legend
    against the bars of ``bar`` and ``hist`` too; a text on a bar (§5.5), a band,
    an image and a reference line from ``axhline`` or ``axvline`` are no finding.

    The figure is drawn first: a save at another dpi, or with the tight box,
    leaves each axis label where that save laid it out, overlapping its own
    tick labels. Text that matplotlib keeps and never draws is left out: a tick
    label whose tick lies outside the view, the labels of an axes switched off
    with ``axis("off")``, the spines of one whose frame is off, an annotation
    whose point lies outside its axes, and anything under an invisible artist.
    """
    import copy
    import functools
    import math
    import matplotlib as mpl
    import matplotlib.axis
    import matplotlib.text
    import matplotlib.spines
    import matplotlib.collections
    import matplotlib.container
    import matplotlib.path
    import matplotlib.transforms
    import numpy as np
    if bbox_inches is None:
        bbox_inches = mpl.rcParams.get("savefig.bbox")
    r = _renderer(fig)

    def shown(artist):
        # The artists matplotlib draws: an invisible artist hides its children, and an axis
        # draws only the ticks inside its view (the test Axis._update_ticks makes, in the
        # scale's own space).
        if not artist.get_visible():
            return
        yield artist
        kids = artist.get_children()
        if isinstance(artist, mpl.axis.Axis):
            try:
                to_scale = artist.get_transform().transform
                a, b = sorted(float(v) for v in to_scale(list(artist.get_view_interval())))
                slack = (b - a) * 1e-10
                ticks = [tk for tk in artist.get_major_ticks() + artist.get_minor_ticks()
                         if a - slack <= float(to_scale(tk.get_loc())) <= b + slack]
                kids = [artist.label, artist.offsetText] + ticks
            except Exception:
                pass
        elif hasattr(artist, "axison"):
            # As _AxesBase.draw: an axes switched off draws neither its axis objects nor its
            # spines, and one whose frame is off (ax.pie sets it so) draws no spines.
            # A 3D axes keeps axison off and has a switch of its own for its axis objects.
            axes_on = getattr(artist, "_axis3don", artist.axison)
            kids = [k for k in kids
                    if not (isinstance(k, mpl.axis.Axis) and not axes_on)
                    and not (isinstance(k, mpl.spines.Spine) and not (artist.axison and artist.get_frame_on()))]
        for kid in kids:
            yield from shown(kid)

    def name_of(ax):
        return "axes %d" % fig.axes.index(ax) if ax in fig.axes else "an inset axes"

    texts, spines = [], []
    for artist in shown(fig):
        if isinstance(artist, mpl.text.Text) and artist.get_text().strip():
            if isinstance(artist, mpl.text.Annotation):
                if artist.get_window_extent(r).bounds == (0.0, 0.0, 1.0, 1.0):
                    continue  # its point lies outside the axes, so it is not drawn
                box = mpl.text.Text.get_window_extent(artist, r)
            else:
                box = artist.get_window_extent(r)
            if hasattr(artist, "get_position_3d"):
                # matplotlib measures a 3D text at its x and y, and draws it where x, y and z project.
                x, y, _, w = artist.axes.M @ (*artist.get_position_3d(), 1)
                measured, drawn = artist.get_transform().transform([artist.get_position(), (x / w, y / w)])
                box = box.translated(*(drawn - measured))
            texts.append((artist, box))
        elif isinstance(artist, mpl.spines.Spine):
            spines.append((artist, artist.get_window_extent(r)))
    own_ticklabels = {}
    for s, _ in spines:
        if s.axes not in own_ticklabels:
            own_ticklabels[s.axes] = {lab for axis in (s.axes.xaxis, s.axes.yaxis)
                                      for tk in axis.get_major_ticks() + axis.get_minor_ticks()
                                      for lab in (tk.label1, tk.label2)}
    # 3D tick labels step along a slant, so their boxes meet at the corners where the digits stay apart.
    ticks_3d = {lab: axis.axes for axis in shown(fig) if isinstance(axis, mpl.axis.Axis) and axis.axes.name == "3d"
                for tk in axis.get_major_ticks() + axis.get_minor_ticks() for lab in (tk.label1, tk.label2)}

    @functools.lru_cache(maxsize=None)
    def outline(text, box):
        # The upright box of a slanted text also covers what lies clear beside it, such as a 3D axis' tick labels.
        level = copy.copy(text)
        level.set(rotation=0, transform_rotates_text=False)
        size = mpl.text.Text.get_window_extent(level, r).size
        place = (mpl.transforms.Affine2D().translate(-0.5, -0.5).scale(*size)
                 .rotate_deg(text.get_rotation()).translate(*box.get_points().mean(axis=0)))
        return place.transform_path(mpl.path.Path.unit_rectangle())

    def collide(a, box_a, b, box_b):
        if not box_a.overlaps(box_b) or (a in ticks_3d and ticks_3d[a] is ticks_3d.get(b)):
            return False
        upright = a.get_rotation() % 90 == 0 and b.get_rotation() % 90 == 0
        return upright or outline(a, box_a).intersects_path(outline(b, box_b))

    overlaps = [(a.get_text(), b.get_text()) for i, (a, ba) in enumerate(texts)
                for b, bb in texts[i + 1:] if collide(a, ba, b, bb)]

    def crosses(box, spine, spine_box):
        if spine.axes.name == "rectilinear":
            return box.overlaps(spine_box)
        # The box of a polar or map outline holds the whole plot, so the line itself is tested.
        return spine.get_transform().transform_path(spine.get_path()).intersects_bbox(box, filled=False)

    overlaps += [(t.get_text(), "%s spine of %s" % (s.spine_type, name_of(s.axes)))
                 for t, bt in texts for s, bs in spines
                 if t not in own_ticklabels[s.axes] and crosses(bt, s, bs)]
    outside = []
    if bbox_inches != "tight":
        fb = fig.bbox
        outside = [t.get_text() for t, b in texts
                   if b.x0 < fb.x0 - 0.5 or b.y0 < fb.y0 - 0.5 or b.x1 > fb.x1 + 0.5 or b.y1 > fb.y1 + 0.5]

    def at_or_below_zero(ax, along):
        # Only lines and scatters are looked at, without the caps of ax.errorbar and the baseline of ax.stem: those, a bar's
        # foot and a band's edge may lie there.
        aside = {ln for c in ax.containers if isinstance(c, mpl.container.ErrorbarContainer) for ln in c.lines[1]}
        aside |= {c.baseline for c in ax.containers if isinstance(c, mpl.container.StemContainer)}
        drawn = [ln.get_xydata() for ln in ax.lines
                 if ln not in aside and ln.get_visible() and ln.get_transform() == ax.transData]
        drawn += [co.get_offsets() for co in ax.collections if co.get_visible()
                  and isinstance(co, mpl.collections.PathCollection) and co.get_offset_transform() == ax.transData]
        for xy in drawn:
            xy = np.ma.asarray(xy, float).filled(np.nan)
            if (xy[np.isfinite(xy).all(axis=1), along] <= 0).any():
                return True
        return False

    cut = []
    for i, ax in enumerate(fig.axes):
        if not ax.get_visible() or ax.name != "rectilinear":
            continue
        d = ax.dataLim
        for along, lo, hi, minpos, view, scale in ((0, d.x0, d.x1, d.minposx, ax.get_xlim(), ax.get_xscale()),
                                                   (1, d.y0, d.y1, d.minposy, ax.get_ylim(), ax.get_yscale())):
            if scale == "log":
                lo = minpos
                if at_or_below_zero(ax, along):
                    cut.append(i)
                    break
            if not (math.isfinite(lo) and math.isfinite(hi)) or lo > hi:
                continue  # nothing is plotted along this direction
            vlo, vhi = sorted(view)
            slack = (vhi - vlo) * 1e-9
            if lo < vlo - slack or hi > vhi + slack:
                cut.append(i)
                break
    small = []
    if min_pt is not None:
        saved_w = fig.get_size_inches()[0]
        if bbox_inches == "tight":
            saved_w = fig.get_tightbbox(r).width + 2 * mpl.rcParams["savefig.pad_inches"]
        scale = (final_width_in / saved_w) if final_width_in else 1.0
        small = [(t.get_text(), round(float(t.get_fontsize() * scale), 1)) for t, _ in texts
                 if t.get_fontsize() * scale < 0.95 * min_pt]
    on_data = []
    for ax in fig.axes:
        if not ax.get_visible() or ax.name != "rectilinear":
            continue
        marks = []  # (artist, kind of mark, path in pixels, filled, points only)
        for ln in ax.lines:
            if ln.get_visible() and ln.get_transform() == ax.transData and len(ln.get_xydata()):
                xy = ln.get_path().transformed(ax.transData).vertices
                gaps = ~np.isfinite(xy).all(axis=1)  # a NaN breaks the drawn line
                for run in np.split(xy, np.flatnonzero(gaps)):
                    run = run[np.isfinite(run).all(axis=1)]
                    if len(run):
                        marks.append((ln, "a line", mpl.path.Path(run), False,
                                      ln.get_linestyle() in ("None", "none", " ", "")))
        for co in ax.collections:
            if not co.get_visible():
                continue
            if isinstance(co, mpl.collections.PathCollection) and co.get_offset_transform() == ax.transData:
                marks.append((co, "points", mpl.path.Path(ax.transData.transform(co.get_offsets())), False, True))
            elif isinstance(co, mpl.collections.LineCollection) and co.get_transform() == ax.transData:
                marks += [(co, "a line segment", mpl.path.Path(ax.transData.transform(seg)), False, False)
                          for seg in co.get_segments() if len(seg) > 1]
        in_bars = {p for c in ax.containers if isinstance(c, mpl.container.BarContainer) for p in c}
        bars = [(p, "a bar", p.get_path().transformed(p.get_transform()), True, False) for p in ax.patches
                if p in in_bars and p.get_visible() and p.get_data_transform() == ax.transData]
        boxes = [(t.get_text(), b, marks) for t, b in texts if t in ax.texts]
        if ax.get_legend() is not None and ax.get_legend().get_visible():
            boxes.append(("legend of " + name_of(ax), ax.get_legend().get_window_extent(r), marks + bars))
        for what, box, against in boxes:
            box = mpl.transforms.Bbox.intersection(box.padded(-1.0), ax.bbox)
            if box is None:
                continue  # outside the axes, where its marks are clipped
            for artist, kind, path, filled, points_only in against:
                v = path.vertices
                if points_only:
                    hit = bool(((v[:, 0] > box.x0) & (v[:, 0] < box.x1) & (v[:, 1] > box.y0) & (v[:, 1] < box.y1)).any())
                else:
                    hit = path.intersects_bbox(box, filled=filled)
                if hit:
                    label = str(artist.get_label() or "")
                    pair = (what, kind if label.startswith("_") or not label else label)
                    if pair not in on_data:
                        on_data.append(pair)
    return _Findings({"overlaps": overlaps, "outside": outside, "cut": cut, "small": small, "on_data": on_data})


def check_figure(fig, path, final_width_in, min_pt, pictures=True, bbox_inches=None):
    """§8.1 and §8.2, after ``fig.savefig(path)``: print the layout check, and save the pictures to look at.

    Prints one line with the saved width and what :func:`render_check` found.
    Unless ``pictures`` is false, it then saves ``whole.png`` (the figure at 100 px
    an inch of ``final_width_in``) and a ``crop_<panel>.png`` of each panel, and
    prints their folder. Where ``path`` is not a PNG, both steps read a working
    PNG that is saved from ``fig`` into that folder. ``bbox_inches`` is what you
    gave ``Figure.savefig``, if anything.
    """
    import os
    import pathlib
    from PIL import Image
    # Working pictures go to .cache/ at the top of the claude-science plugin's work
    # folder (CS_WORKDIR), or to .cache/ where the code runs. The plugin's job at a
    # remote site sends nothing under .cache back, so it uses figure_checks/; only
    # such a job has CS_RUN_ID in this path or .claude-science/run_id beside .cache.
    scratch = pathlib.Path(os.environ.get("CS_WORKDIR", ".")).absolute() / ".cache"
    if (os.environ.get("CS_RUN_ID") in scratch.parts
            or os.path.exists(scratch.with_name(".claude-science") / "run_id")):
        scratch = scratch.with_name("figure_checks")
    scratch.mkdir(parents=True, exist_ok=True)
    if pathlib.Path(path).suffix.lower() != ".png":
        path = scratch / "figure.png"
        fig.savefig(path, bbox_inches=bbox_inches)
    checked = render_check(fig, bbox_inches=bbox_inches, final_width_in=final_width_in, min_pt=min_pt)
    found = {k: v for k, v in checked.items() if v}
    with Image.open(path) as im:
        # The dpi that the save wrote into the PNG; 400, the style's default, if it wrote none or 0.
        dpi = round(im.info.get("dpi", (0,))[0], 1) or 400
        print(f"layout check: {round(im.width / dpi, 2)} in wide (target {final_width_in} in);",
              f"found {found}" if found else "nothing found")
        if not pictures:
            return
        for stale in (*scratch.glob("whole.png"), *scratch.glob("crop_*.png")):
            stale.unlink(missing_ok=True)  # never look at an earlier run's pictures
        w = round(final_width_in * 100)
        im.resize((w, round(im.height * w / im.width))).save(scratch / "whole.png")
        for letter, box in panel_crops(fig, dpi=dpi, bbox_inches=bbox_inches).items():
            im.crop(box).save(scratch / f"crop_{letter}.png")
    print(f"saved in {scratch}: whole.png", *sorted(p.name for p in scratch.glob("crop_*.png")))

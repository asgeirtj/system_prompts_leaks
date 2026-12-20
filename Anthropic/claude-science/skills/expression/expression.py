""

import contextlib
import json
import os
import re

import numpy as np
import pandas as pd
from scipy.cluster import hierarchy
from scipy.stats import hypergeom

_BYTES, _TEXT, _HEADLINE, _COMPARISONS, _ROWS, _LABELS, _NAMES = 9_500_000, 200, 120, 24, 60_000, 12, 60
_COLUMNS, _HEAT, _LEVELS, _CELLS, _PATHWAYS, _MEMBERS, _LOGGED, _EDGE, _AGREE = 400, 300, 1_000, 400_000, 500, 500, 40, 20, 0.75
_RESULT = {"gene": ("symbol", "gene_symbol", "SYMBOL", "Symbol", "gene_name", "hgnc_symbol", "external_gene_name", "names", "gene", "genes", "Gene", "Genes", "Gene names", "Gene.names",
                    "PG.Genes", "feature", "protein", "ID", "Protein"),
           "log2": ("log2FoldChange", "logFC", "logfoldchanges", "avg_log2FC", "log2FC", "log2"),
           "p": ("padj", "FDR", "adj.P.Val", "pvals_adj", "p_val_adj", "adj.pvalue", "qvalue"),
           "stacked": ("group", "cluster", "Label", "contrast", "comparison")}
_PATHWAY = {"name": ("Description", "Term", "pathway", "name", "term_name"), "source": ("source", "Gene_set", "ONTOLOGY"), "score": ("NES",), "way": ("way",),
            "p": ("padj", "p.adjust", "FDR q-val", "Adjusted P-value", "FDR", "entities_fdr", "p_value"), "size": ("size", "setSize", "term_size", "entities_total", "Tag %", "Overlap", "BgRatio"),
            "genes": ("Lead_genes", "leadingEdge", "core_enrichment", "geneID", "Genes", "intersections", "intersection")}
_CAPITALS = set(("AP CIT ESCRT NE PA PE PI RA TAT ABC ADME ADP AKT ALK AMP AMPA AMPK APC AR ATP ATR AURKA BRAF CENPA COPI COPII COV CREB DAG DAI DARPP DNA ECD ECM EDS EGFR EMT EPHA EPHB ER ERK "
                "ERQC ESR FCERI FOXO GABA GPI GPVI HIV HOX HRI I IFN IFNA IFNB IGF II III IIIA IKBKE IKK IL IRF IRS ITD IV JAK KIT KRAB KRAS LIPC LLO MAPK "
                "MET MITF MTOR MYC NAD NADE NADPH NCAM NER NHEJ NMDA NRAGE NRIF NTAL ORC PAK PCNA PERK PIWI PKA POLH POLK PTEN RAB RAC RAF RAS RET RHO RHOA RHOB RHOC "
                "RHOD RHOF RHOG RHOH RHOJ RHOQ RHOU RHOV RIP RNA RORA ROS SAHF SARS SASP SDSA SMO SOS SREBF SREBP SSA STAT STING SUMO TAZ TCA TNFA UCH UPR UV VEGF VENTX "
                "ZGA").split())
_SPELLED = {"G1 S": "G1/S", "G2 M": "G2/M", "yclin a ": "yclin A ", "umoylation": "UMOylation", "sUMO": "SUMO", "Rrna": "rRNA", "rrna": "rRNA", "mrna": "mRNA", "trna": "tRNA", "mirna": "miRNA", r"\bcoa\b": "CoA", r"\bP53": "p53", "Mrna": "mRNA", "Trna": "tRNA",
            r"\b(?:CA2|ca 2)\b": "Ca2+", "Ca dependent": "Ca-dependent", " K channels": " K+ channels", "Na CL dependent": "Na+/Cl- dependent", "cycle TCA cycle": "cycle (TCA cycle)", "PI 3K": "PI3K"}
_EXAMPLES = re.compile(r"(?:(?<![\w-])(?:such as|including|like|e\.g\.,?) |\(|: )((?:[\w-]+(?:, and |, | and | or ))*[\w-]+)(?=[.,;)]|$)", re.IGNORECASE)
_ENTREZ = {"ACTB": 60, "B2M": 567, "GAPDH": 2597, "MYC": 4609, "TP53": 7157, "Actb": 11461, "B2m": 12010, "Gapdh": 14433, "Myc": 17869, "Trp53": 22059}
_GROUPED = "cell|cond|group|clust|contrast|compar|treat|time|tissue"
_MEASURED = {"mode", "ion", "ionization", "polarity", "adduct", "charge", "peak", "probe", "peptide", "isoform", "exon", "transcript", "fraction", "rank", "guide", "guides", "sgrna", "grna", "biotype"}
_BLUE, _CLAY = "#1b64be", "#ba5b3c"
_FOR_PATHWAYS = 20


def _pick(table, among):
    return next((c for c in among if c in table), None)


def _round(values, digits=3):
    return [float(f"{v:.{digits}g}") if np.isfinite(v) else None for v in np.asarray(values, dtype=float)]


def _near(values, rounded, passes):
    ""
    return [r if r is None or passes(r) == passes(v) else float(v) for v, r in zip(values, rounded)]


def _dump(value):
    return json.dumps(value, separators=(",", ":"), allow_nan=False)


def _row_numbers(index, symbols):
    ""
    text = index.astype(str)
    if not (len(text) and text.str.fullmatch(r"\d{1,15}").all()):
        return None
    numbers = text.astype("int64").to_numpy()
    known = [n == _ENTREZ[g] for g, n in zip(symbols, numbers) if isinstance(g, str) and g in _ENTREZ]
    sparse_ids = numbers.max() >= max(1_000_000, 10 * len(numbers))
    return None if sparse_ids or (known and all(known)) else numbers


def _stack(table, named, numbers, taken):
    ""
    twice = named.duplicated()
    if twice.mean() <= 0.1:
        return None
    labels = {c: table[c].astype(str) for c in table if c not in taken}
    grouped = {c for c in labels if re.search(_GROUPED, str(c), re.IGNORECASE)}
    worded = {c for c in grouped if not pd.api.types.is_numeric_dtype(table[c])}
    parting = [c for c, v in labels.items() if 1 < v.nunique() <= min(100, len(v) / 5) and (c in worded or v.value_counts().median() >= named.nunique() / 4)
               and pd.concat([named, v], axis=1).duplicated().sum() < twice.sum() / 10]
    words = {c: set(re.split("[^a-z]+", f"{c} {re.sub('(?<=[a-z])(?=[A-Z])', ' ', str(c))}".lower())) for c in parting}
    sites = [c for c, w in words.items() if "site" in w]
    in_blocks = [c for c in sites if not pd.api.types.is_numeric_dtype(table[c]) or (table[c] != table[c].shift()).sum() <= table[c].nunique()]
    if in_blocks:
        return repr(in_blocks[0])
    if not worded & set(parting) and (sites or any(_MEASURED & w for w in words.values())):
        return None
    if parting or numbers is None:
        return repr(parting[0]) if parting else None
    ordered = named.iloc[np.argsort(numbers, kind="stable")].reset_index(drop=True)
    turn = ordered.groupby(ordered).cumcount()
    first, second = turn.index[(turn == 0) & ordered.duplicated(keep=False)], turn.index[turn == 1]
    times = named[named.duplicated(keep=False) | ~named.str.startswith("row ")].value_counts()
    even = times.median() > 1 and (times == times.median()).mean() > 0.9
    return "its rows, which repeat the genes" if even or (len(first) > 0.1 * named.nunique() and np.quantile(first, 0.95) < np.quantile(second, 0.05)) else None


def _results(name, table):
    gene, fold, p, stacked = (_pick(table, _RESULT[each]) for each in ("gene", "log2", "p", "stacked"))
    numbers = _row_numbers(table.index, table[gene] if gene else ())
    gene = None if gene == "Protein" and numbers is None else gene
    if fold is None or p is None or (gene is None and numbers is not None):
        raise ValueError(f"results for {name!r} need genes as the index or among {_RESULT['gene']}, and columns among {_RESULT['log2']} and {_RESULT['p']}")
    if stacked and table[stacked].nunique() > 1:
        raise ValueError(f"results for {name!r} hold several comparisons in {stacked!r}: pass one comparison's rows")
    ids = pd.Series(("" if numbers is None else "row ") + table.index.astype(str), index=table.index)
    named = table[gene].astype(object).where(table[gene].notna() & (table[gene].astype(str) != ""), ids).astype(str) if gene else ids
    several = _stack(table.reset_index(drop=True), named.reset_index(drop=True), numbers, {gene, fold, p})
    if several:
        raise ValueError(f"results for {name!r} hold several comparisons in {several}: pass one comparison's rows")

    once = named.drop_duplicates()
    stems = once.str.replace(r"(?:\.\.\.\d+|1)$", "", regex=True)
    if len(once) >= 20 and ((stems != once) & (stems.isin(once) | stems.duplicated(keep=False))).mean() > 0.25:
        raise ValueError(f"the names of the results for {name!r} look renamed by stacking tables, as TP53 to TP531: pass one comparison's rows")
    rows = pd.DataFrame({"gene": named.to_numpy(), "id": ids.to_numpy(), "log2": table[fold].to_numpy(dtype=float), "p": table[p].to_numpy(dtype=float)})
    if not rows["log2"][rows["p"].notna()].notna().mean() > 0.5:
        raise ValueError(f"most results for {name!r} have no fold change or no adjusted p: run the test on normalized values")
    if rows["id"].duplicated().any():
        raise ValueError(f"results for {name!r} list a row twice, such as {rows['id'][rows['id'].duplicated()].iloc[0]!r}: give each row its own index")
    rows = rows[rows["log2"].notna()].assign(log2=lambda r: r["log2"].clip(-_EDGE, _EDGE))
    rows["shown"] = rows["gene"].where(~rows["gene"].duplicated(keep=False), rows["gene"] + " (" + rows["id"] + ")")
    return rows.iloc[np.lexsort((-rows["log2"].abs().clip(upper=10), rows["p"].fillna(2)))].reset_index(drop=True)


def _tree(values):
    ""
    links = hierarchy.linkage(values, "ward", optimal_ordering=len(values) <= 200)
    order = hierarchy.leaves_list(links)
    place = np.argsort(order)
    tree = [[int(place[int(n)]) if n < len(values) else int(n) for n in row[:2]] + [round(float(row[2]), 4)] for row in links]
    return order, links, tree


def _heat(levels, mine, passes, up, most):
    ""
    chosen = np.flatnonzero(passes & (levels[:, mine].std(1) > 0))
    turn = np.where(up[chosen], up[chosen].cumsum(), (~up[chosen]).cumsum())
    chosen = chosen[np.argsort(turn, kind="stable")[:most]]
    if len(chosen) < 3 or len(mine) < 3:
        return None, None
    z = levels[chosen][:, mine]
    z = (z - z.mean(1, keepdims=True)) / z.std(1, keepdims=True)
    across, _, sample_tree = _tree(z.T)
    order, sizes, row_tree, roots = [], [], [], []
    for part in (p for p in (np.flatnonzero(up[chosen]), np.flatnonzero(~up[chosen])) if len(p)):
        first, joined = len(order), len(chosen) + len(row_tree)
        if len(part) == 1:
            order, sizes, roots = [*order, part[0]], [*sizes, 1], [*roots, first]
            continue
        within, links, tree = _tree(z[part])
        cuts = (hierarchy.fcluster(links, count, "maxclust")[within] for count in (2, 1))
        cut = next(c for c in cuts if np.bincount(c)[1:].min() >= min(5, len(c)))
        sizes += np.diff([0, *(np.flatnonzero(np.diff(cut)) + 1), len(cut)]).tolist()
        row_tree += [[n + first if n < len(part) else n - len(part) + joined for n in row[:2]] + [row[2]] for row in tree]
        order, roots = [*order, *part[within]], [*roots, len(chosen) + len(row_tree) - 1]
    if len(roots) == 2:
        row_tree.append([*roots, round(max([row[2] for row in row_tree], default=1) * 1.5, 4)])
    blocks = [{"name": f"Cluster {n + 1}", "size": int(size)} for n, size in enumerate(sizes)]
    return chosen[order], {"rows": len(chosen), "blocks": blocks, "order": [int(mine[n]) for n in across], "rowTree": row_tree, "sampleTree": sample_tree}


def _tables(given):
    ""
    for each in given if isinstance(given, (list, tuple)) else [given]:
        if isinstance(each, dict) and "batch_summary" in each:
            table, holds = pd.DataFrame(each["batch_summary"]["pathways"]), {}
            for gene, found in each["genes"].items():
                for pathway in found["pathways"]:
                    holds.setdefault(pathway["stId"], []).append(gene)
            yield "Reactome", table.assign(Genes=[holds.get(n, []) for n in table.get("stId", [])])
        else:
            yield from each.items() if isinstance(each, dict) else [("", each)]


def _pathways(tables, test, sets, rows, cutoff):
    if not test:
        raise ValueError("name the pathways' test: pathway_test=")
    at = {g.upper(): n for column in (rows["gene"].str.split(";").str[0], rows["id"], rows["gene"]) for n, g in reversed(list(enumerate(column)))}
    found, lines, fold = [], set(), rows["log2"].to_numpy()
    for given, table in _tables(tables):
        name, source, score, way, p, size, genes = (_pick(table, _PATHWAY[each]) for each in ("name", "source", "score", "way", "p", "size", "genes"))
        if len(table) and None in (name, p, genes):
            raise ValueError(f"pathways need columns among {_PATHWAY['name']}, {_PATHWAY['p']} and {_PATHWAY['genes']}")
        if len(table):
            lines.add("NES" if score else "p")
        passed, before = table[table[p].astype(float) < cutoff] if len(table) else table, len(found)
        for _, row in passed.iterrows():
            listed = row[genes] if isinstance(row[genes], (list, tuple, np.ndarray)) else re.split(r"[;,/|\s]+", str(row[genes]))
            hits = sorted({at[g] for g in (str(g).strip("\"'[]()").upper() for g in listed) if g in at})
            if not hits:
                continue
            up = (fold[hits] > 0).mean()
            side = int(row[score] > 0) if score else int(row[way] == "up") if way else 1 if up >= _AGREE else 0 if up <= 1 - _AGREE else None
            members = sorted({at[g.upper()] for g in (sets or {}).get(row[name], row.get("members", ())) if g.upper() in at})
            count = str(row[size]).split("/")[0 if size == "BgRatio" else -1] if size else len(hits)
            found.append({"name": str(row[name]).split("__")[-1][:_TEXT], "source": str(given or (row[source] if source else ""))[:_TEXT], "way": side,
                          "score": abs(float(row[score])) if score else None, "p": float(f"{float(row[p]):.3g}"), "size": int(float(count)), "hits": hits[:_MEMBERS],
                          **({"genes": sorted({*hits, *members})[:_MEMBERS]} if members else {}), "agrees": side is None or side == (up > 0.5)})
        if len(passed) and len(found) == before:
            raise ValueError("no gene of the pathways is in the results: use the same gene symbols in both. Row numbers name no gene")
    if len(lines) > 1:
        raise ValueError("the pathways mix GSEA's scores with over-representation: save one kind")
    if sum(each.pop("agrees") for each in found) < len(found) / 2:
        raise ValueError("the pathways' scores point against their genes' fold changes: rank the genes by the same comparison")
    least = min((each["p"] for each in found if each["p"] > 0), default=cutoff / 10)
    for each in found:
        each["score"] = round(-np.log10(each["p"] or least) if each["score"] is None else each["score"], 3)
    found = sorted(found, key=lambda each: (each["p"], -each["score"]))[:_PATHWAYS]
    leads = []
    for each in found:
        mine = set(each["hits"])
        near = next((lead for lead in leads if lead["way"] == each["way"] and len(mine & set(lead["hits"])) >= 0.5 * min(len(mine), len(lead["hits"]))), None)
        leads += [] if near else [each]
        twice = any(other is not each and other["name"] == each["name"] and other["way"] != each["way"] for other in found)
        each["theme"] = near["theme"] if near else each["name"] + (" (up)" if twice and each["way"] == 1 else " (down)" if twice else "")
    return {"test": str(test)[:_TEXT], "line": next(iter(lines), "p"), "list": found}


def _comparison(levels, samples, whole, room, name, sides, results, test, group=None, cutoff=0.05, fold=0, heat=60,
                pathways=None, pathway_test="", pathway_cutoff=0.05, sets=None):
    if len(sides) != 2 or not test:
        raise ValueError(f"{name!r} needs two sides and its test's name")
    tested = _results(name, results)
    rows = tested.head(_ROWS)
    passes = (rows["p"] < cutoff) & (rows["log2"].abs() >= fold)
    shown = [str(s)[:_TEXT] for s in (sides.values() if isinstance(sides, dict) else sides)]
    out = {"name": str(name)[:_TEXT], "sides": shown, "test": str(test)[:_TEXT], "cutoff": {"p": cutoff, "fold": fold},
           "tested": len(tested), "names": [g[:_TEXT] for g in rows["shown"]],
           "log2": _near(rows["log2"], rows["log2"].round(3).tolist(), lambda v: abs(v) >= fold), "p": _near(rows["p"], _round(rows["p"]), lambda v: v < cutoff)}
    if pathways is None and passes.sum() < _FOR_PATHWAYS:
        pathways = False
    if pathways is not None:
        out["pathways"] = pathways is not False and _pathways(pathways, pathway_test, sets, rows, pathway_cutoff)
    if levels is None:
        return out
    if group not in samples:
        raise ValueError(f"{name!r} needs group=, a column of samples")
    side = samples[group].astype(object).map({value: n for n, value in enumerate(sides)}).to_numpy(dtype=float)
    if not ((side == 0).any() and (side == 1).any()):
        raise ValueError(f"{group!r} must hold both of {list(sides)}, and holds {samples[group].dropna().unique().tolist()[:10]}")
    out["side"], out["n"] = [None if np.isnan(v) else int(v) for v in side], [int((whole[group].astype(object) == value).sum()) for value in sides]
    key = rows["id"].where(rows["id"].isin(levels.index), rows["gene"])
    held = rows.index[key.isin(levels.index) & ~key.duplicated(keep=False)].to_numpy()
    if not len(held):
        raise ValueError(f"no gene of the results for {name!r} is in levels, such as {rows['gene'].head(3).tolist()}: index both by symbol or Ensembl ID, since row numbers name no gene")
    out["bare"] = rows["shown"][passes & ~rows.index.isin(held)].tolist()
    values = levels.loc[key[held]].to_numpy(dtype=float)
    with np.errstate(all="ignore"):
        gap = np.nan_to_num(np.nanmean(values[:100, side == 1], 1) - np.nanmean(values[:100, side == 0], 1))
    agree = (np.sign(gap) == np.sign(rows["log2"].to_numpy()[held[:100]]))[(gap != 0) & (passes.to_numpy()[held[:100]] | ~passes.any())]
    if agree.sum() < len(agree) / 2:
        raise ValueError(f"the fold changes for {name!r} point the other way: they must be {shown[1]} over {shown[0]}. Swap the sides")
    mine = np.flatnonzero(~np.isnan(side))
    filled = np.where(np.isnan(values), np.nan_to_num(np.nanmean(values, 1, keepdims=True)), values)
    first, drawn = _heat(filled, mine, passes.to_numpy()[held], rows["log2"].to_numpy()[held] > 0, min(heat, _HEAT, room))
    led = [n for each in (out.get("pathways") or {}).get("list", [])[:30] for n in each["hits"][:8]]
    wanted = [*([] if first is None else first), *np.flatnonzero(np.isin(held, led)), *range(min(len(held), _LEVELS))]
    kept = list(dict.fromkeys(int(n) for n in wanted))[:room]
    out["levels"] = {"rows": [int(held[n]) for n in kept], "values": [[round(float(v), 3) if np.isfinite(v) else None for v in values[n]] for n in kept]}
    if drawn:
        out["heat"] = drawn
    return out


def _told(each):
    ""
    passes = [n for n, (p, v) in enumerate(zip(each["p"], each["log2"])) if p is not None and p < each["cutoff"]["p"] and abs(v) >= each["cutoff"]["fold"]]
    told = {"name": each["name"], "tested": each["tested"], "in the file": len(each["names"]), **{f"higher in {s}": sum((each["log2"][n] > 0) == bool(way) for n in passes) for way, s in enumerate(each["sides"])}}
    if "heat" in each:
        told["columns of the two sides"] = sum(side is not None for side in each["side"])
    at = 0
    for block in each.get("heat", {}).get("blocks", []):
        rows = each["levels"]["rows"][at:at + block["size"]]
        at += block["size"]
        told.setdefault("blocks", []).append({"higher in": each["sides"][int(each["log2"][rows[0]] > 0)], "genes": [each["names"][n] for n in rows[:25]]})
    listed = pd.DataFrame((each.get("pathways") or {}).get("list", []))
    if len(listed):
        told["themes"] = {theme: names.head(4).tolist() for theme, names in list(listed.groupby("theme", sort=False)["name"])[:12]}
    return told


def _still(path, each):
    ""
    import matplotlib
    from matplotlib.backends.backend_agg import FigureCanvasAgg
    from matplotlib.figure import Figure

    x, p = np.clip(each["log2"], -10, 10), np.array([np.nan if v is None else v for v in each["p"]])
    y, passes = -np.log10(np.where(p == 0, np.nanmin(p[p > 0], initial=1), p)), (p < each["cutoff"]["p"]) & (np.abs(x) >= each["cutoff"]["fold"])
    with matplotlib.rc_context():
        matplotlib.rcdefaults()
        figure = Figure(figsize=(4.8, 3.44), dpi=200, facecolor="white")
        FigureCanvasAgg(figure)
        axes = figure.add_axes((0.07, 0.1, 0.86, 0.74))
        axes.set_axis_off()
        axes.scatter(x[~passes], y[~passes], s=4, c="#c9c7c1", linewidths=0)
        for way, ink in enumerate((_BLUE, _CLAY)):
            mine = passes & ((x > 0) == bool(way))
            axes.scatter(x[mine], y[mine], s=float(np.clip(4000 / max(passes.sum(), 1), 6, 22)), c=ink, linewidths=0, alpha=0.9)
            figure.text((0.07, 0.93)[way], 0.91, each["sides"][way][:22], fontsize=10, color=ink, ha=("left", "right")[way], parse_math=False)
        reach = max(np.abs(x).max(), 1e-9) * 1.05
        axes.set_xlim(-reach, reach)
        figure.canvas.print_png(path)


def save_expression(path, comparisons, levels=None, samples=None, labels=(), title="", unit="log2 normalized counts", of="genes", columns="samples"):
    ""
    if not str(path).endswith(".genes.json"):
        raise ValueError("the file's name must end in .genes.json")
    comparisons = [comparisons] if isinstance(comparisons, dict) else list(comparisons)
    if not 0 < len(comparisons) <= _COMPARISONS or of not in ("genes", "proteins", "peaks", "metabolites"):
        raise ValueError(f"give 1 to {_COMPARISONS} comparisons, of genes, proteins, peaks or metabolites")
    out, room, total, whole = {"genes": 1, "title": str(title)[:_TEXT], "of": of, "unit": str(unit)[:_TEXT]}, 0, 0, None
    if levels is not None:
        samples = pd.DataFrame(samples).set_axis(pd.DataFrame(samples).index.astype(str))
        place = pd.Series(range(levels.shape[1]), index=levels.columns.astype(str))
        if samples.index.duplicated().any() or not samples.index.isin(place.index).all():
            raise ValueError("levels must be genes by samples, with a column for each row of samples, under the same names")
        total, whole = len(samples), samples
        if total > _COLUMNS:

            mixed = samples.iloc[np.random.default_rng(0).permutation(total)]
            turn = mixed.groupby([mixed[c].astype(str) for c in dict.fromkeys(e.get("group") for e in comparisons) if c in mixed] or np.zeros(total)).cumcount()
            samples = samples[samples.index.isin(turn.sort_values(kind="stable").index[:_COLUMNS])]
        levels = levels.iloc[:, place[~place.index.duplicated()][samples.index]].set_axis(samples.index, axis=1).set_axis(levels.index.astype(str))
        levels = levels[~levels.index.duplicated(keep=False)].astype(float).replace([np.inf, -np.inf], np.nan)
        if levels.empty:
            raise ValueError("every row of levels repeats its name: index it by an ID that results have too")
        if levels.max().max() > _LOGGED:
            raise ValueError("levels must be normalized and logged, such as vst, rlog, log CPM or log intensities")
        labels = dict(labels.items() if isinstance(labels, dict) else zip(labels, labels))
        groups = {c: c for c in (e.get("group") for e in comparisons) if c in samples and c not in labels.values() and c not in labels and 3 <= samples[c].nunique() <= 12}
        coded = {str(n): pd.Categorical(samples[c]).remove_unused_categories() for n, c in {**groups, **labels}.items()}
        out["samples"] = {"name": str(columns)[:_TEXT], "total": total, "names": [s[:_TEXT] for s in samples.index],
                          "labels": [{"name": n[:_TEXT], "names": [str(c)[:_TEXT] for c in v.categories], "of": [int(c) if c >= 0 else None for c in v.codes]}
                                     for n, v in coded.items() if len(v.categories) <= _NAMES][:_LABELS]}
        room = min(_LEVELS, _CELLS // len(samples), _BYTES // 3 // len(comparisons) // (7 * len(samples)))
    out["comparisons"] = [_comparison(levels, samples, whole, room, **each) for each in comparisons]
    bare = [each.pop("bare", []) for each in out["comparisons"]]
    text = _dump(out)
    if len(text) > _BYTES:
        raise ValueError("the file is too large: save fewer comparisons in it")
    with open(path, "w", encoding="utf-8") as file:
        file.write(text)
    picture = f"{path}.still.png"
    try:
        _still(picture, out["comparisons"][0])
        picture = os.path.basename(picture)
    except Exception:
        with contextlib.suppress(OSError):
            os.remove(picture)
        picture = None
    return {"file": os.path.basename(path), "picture": picture, "columns": len(out.get("samples", {}).get("names", [])), "columns_in_data": total,
            "comparisons": [{**_told(each), **({"passed, but no levels": [len(none), none[:10]]} if none else {})} for each, none in zip(out["comparisons"], bare)],
            "next": "call name_parts, then send the picture and the file"}


def check_data(adata):
    ""
    theirs = {}
    with open(f"{os.environ['CS_PLUGINS']}/claude-science/skills/cell-map/cell_map.py", "rb") as file:
        exec(file.read(), theirs)
    theirs["check_data"](adata)


def gene_sets(species="human"):
    ""
    sets = {}
    with open(f"{os.environ['CS_PLUGINS']}/claude-science/skills/expression/{dict(human='human', mouse='mouse')[species]}.sets.tsv", encoding="utf-8") as file:
        for name, *genes in (line.split() for line in file):
            source, *words = name.split("_")
            words = " ".join(w if w in _CAPITALS or not re.fullmatch("[A-Z]*[AEIOUY][A-Z]*", w) else w.lower() for w in words)
            words = words[0].upper() + words[1:]
            for plain, spelled in _SPELLED.items():
                words = re.sub(plain, spelled, words)
            sets.setdefault(source.capitalize(), {})[words] = genes
    return sets


def find_pathways(results, species="human", cutoff=0.05, fold=0):
    ""
    rows = _results("pathways", results).dropna(subset="p")
    rows["gene"] = rows["gene"].str.split(";").str[0]
    passes, found, sources = (rows["p"] < cutoff) & (rows["log2"].abs() >= fold), [], gene_sets(species)
    if passes.mean() > 0.9:
        raise ValueError("nearly all rows pass: give all tested genes, since they are the test's background")
    known = {source: set(rows["gene"]) & set().union(*sets.values()) for source, sets in sources.items()}
    if len(set().union(*known.values())) < 0.05 * rows["gene"].nunique():
        raise ValueError(f"few rows are {species} gene symbols: check species= (human or mouse), or map the IDs to symbols")
    for source, sets in sources.items():
        tested = known[source]
        ways = [(way, tested & set(rows["gene"][passes & mine])) for way, mine in (("up", rows["log2"] > 0), ("down", rows["log2"] < 0))]
        for name, genes in sets.items():
            held = tested & set(genes)
            for way, mine in ways if len(held) >= 5 else ():
                found.append((source, name, way, len(held), sorted(held & mine), hypergeom.sf(len(held & mine) - 1, len(tested), len(held), len(mine)), sorted(held)))
    if not found:
        raise ValueError(f"the results hold too few {species} gene symbols to test pathways")
    table = pd.DataFrame(found, columns=["source", "pathway", "way", "size", "Genes", "pval", "members"]).sort_values("pval", ignore_index=True)
    table["padj"] = np.minimum.accumulate((table["pval"] * len(table) / (table.index + 1))[::-1])[::-1].clip(upper=1)
    return table


def name_parts(path, comparison=0, blocks=(), themes=None, about=None, headlines=None):
    ""
    with open(path, encoding="utf-8") as file:
        out = json.load(file)
    each = out["comparisons"][comparison]
    held = each.get("heat", {}).get("blocks", [])
    if blocks and len(blocks) != len(held):
        raise ValueError(f"the heatmap has {len(held)} blocks")
    at, known, strays = 0, set(each["names"]), {}
    for block, given in zip(held, blocks):
        mine = {part for n in each["levels"]["rows"][at:at + block["size"]] for part in re.split(r"[; ()]+", each["names"][n])}
        at += block["size"]
        name, *says = [given] if given is None or isinstance(given, str) else given
        if not name:
            continue
        examples = re.findall(r"[\w-]{2,}", " ".join(_EXAMPLES.findall(str(name)) + _EXAMPLES.findall(str(*says[:1]))))
        if (set(examples) & known) - mine - {"and", "or"}:
            strays[name] = sorted((set(examples) & known) - mine)
        block.update(name=str(name)[:_TEXT], **{"says": str(s)[:_HEADLINE] for s in says[:1] if s})
    if strays:
        raise ValueError(f"these examples aren't in their blocks: {strays}. The file stands: give each block only its own genes, and call again")
    for pathway in (each.get("pathways") or {}).get("list", []):
        pathway["theme"] = str((themes or {}).get(pathway["theme"], pathway["theme"]))[:_TEXT]
        if pathway["name"] in (about or {}):
            pathway["says"] = str(about[pathway["name"]])[:_TEXT]
    each.setdefault("says", {}).update({k: str(v)[:_HEADLINE] for k, v in (headlines or {}).items() if k in ("heatmap", "volcano", "genes", "pathways")})
    text = _dump(out)
    with open(path, "w", encoding="utf-8") as file:
        file.write(text)
    return "named"


def genes_at(path, place):
    ""
    with open(path, encoding="utf-8") as file:
        each = json.load(file)["comparisons"][int((re.search(r"comparisons?[\[ ](\d+)", place) or (0, 0))[1])]
    numbers = lambda after: [int(n) for n in re.findall(r"\d+", re.search(after + r"([\d, ]+)", place)[1])]
    if re.search(r"pathways(\.list)? at", place):
        return [{"pathway": p["name"], "source": p["source"], "genes": [each["names"][g] for g in p["hits"]]} for p in (each["pathways"]["list"][n] for n in numbers(" at"))]
    if re.search("(names|genes) at", place):
        return [each["names"][n] for n in numbers(" at")]
    if "block" in place:
        sizes, at = [block["size"] for block in each["heat"]["blocks"]], numbers(r"blocks?[\[ ]")[0]
        return [each["names"][n] for n in each["levels"]["rows"][sum(sizes[:at]):sum(sizes[:at + 1])]]
    p, fold = (re.search(after + r" ([\d.]+(?:e-?\d+)?)", place) for after in ("under", "at least"))
    if p or fold or "own cutoffs" in place:
        p, fold = float(p[1].rstrip(".")) if p else each["cutoff"]["p"], float(fold[1].rstrip(".")) if fold else each["cutoff"]["fold"]
        return [g for g, v, q in zip(each["names"], each["log2"], each["p"]) if q is not None and q < p and abs(v) >= fold]
    return "the whole comparison"

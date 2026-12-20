""

import contextlib
import json
import os
import re

import numpy as np
import pandas as pd
from scipy import sparse

_BYTES, _CELLS, _GROUPS, _NAMES, _SAMPLES, _MEASURES, _TEXT = 9_500_000, 200_000, 12, 200, 2_000, 2_000, 200
_DIGITS = np.frombuffer(b"0123456789abcdefghijklmnopqrstuvwxyz", dtype="S1")
_BLOCK, _LOGGED = 5_000, 30
_SYMBOLS = ("feature_name", "gene_symbols", "gene_symbol", "gene_name", "symbol")

_COLORS = ("2f9d96 7fbdd2 3d6fd0 6d4bb1 d67fab e0a04e d0534f 6b8e3a b0a6e6 7a2c5e 75513c 5f9479 "
           "8f88d6 a8562e 5f7389 6cc4a1 eaa0a0 4a3fa0 c9b03a 2f6f62 b08aa8 4fa3e0 b48a58 9c2f4a").split()
_FLOWS = ([], [2], [2, 6], [0, 3, 6], [0, 2, 5, 6], [0, 2, 3, 5, 6], [0, 2, 3, 4, 5, 6], [0, 1, 2, 3, 4, 5, 6])
_LABELS, _TOP = 30, 25
_RESULT = {"name": ("group", "cluster", "cell_type"), "gene": ("names", "gene", "symbol", "genes", "feature"),
           "log2": ("logfoldchanges", "log2FoldChange", "logFC", "avg_log2FC"), "p": ("pvals_adj", "padj", "FDR", "adj.P.Val", "p_val_adj")}
_QUALITY = (("Genes", "genes detected in each cell", ("n_genes_by_counts", "n_genes", "nFeature_RNA")),
            ("Counts", "RNA counts in each cell", ("total_counts", "n_counts", "nCount_RNA")),
            ("Mito %", "% of counts from mitochondrial genes", ("pct_counts_mt", "pct_counts_mito", "percent.mt", "percent_mt", "percent.mito", "percent_mito")),
            ("Doublet", "doublet score", ("doublet_score", "scDblFinder.score")))

_KNOWN = (("PTPRC CD3D CD3E CD4 CD8A CD19 MS4A1 CD14 FCGR3A NCAM1 NKG7 FOXP3 PDCD1 CTLA4 MKI67 IL2RA IL7R CCR7 LYZ CD68 EPCAM PECAM1 COL1A1 ACTA2 HBB PPBP JCHAIN "
           "GZMB IFNG TOP2A").split(),
          ("CD2 CD5 CD7 CD8B CD3G TRAC TRBC1 TRDC TRGC1 CD27 CD28 CD44 CD69 SELL TCF7 LEF1 TOX LAG3 HAVCR2 TIGIT ICOS CXCR5 BCL6 CXCL13 TBX21 EOMES GATA3 RORC "
           "IKZF2 ITGAE ENTPD1 TNFRSF4 TNFRSF9 TNFRSF18 KLRB1 KLRD1 KLRF1 KLRG1 KLRC1 GNLY GZMA GZMH GZMK PRF1 CCL5 XCL1 SLC4A10 ZBTB16 CD79A CD79B CD22 CD24 CD38 "
           "IGHM IGHD IGHG1 IGHA1 IGKC MZB1 XBP1 SDC1 PRDM1 TCL1A AICDA PAX5 CD74 HLA-DRA HLA-DRB1 HLA-A B2M CD1C CLEC9A CLEC10A XCR1 LAMP3 FCER1A IL3RA CLEC4C "
           "LILRA4 IRF7 IRF8 ITGAM ITGAX CSF1R CD163 MRC1 C1QA APOE TREM2 SPP1 MARCO ADGRE1 S100A8 S100A9 FCN1 VCAN CST3 MS4A7 CD80 CD86 CD274 PDCD1LG2 CD40 "
           "CD40LG CD47 CCR2 CX3CR1 CXCR3 CXCR4 CCR4 CCR5 CCR6 FCGR3B CSF3R MPO ELANE CEACAM8 TPSAB1 CPA3 KIT GATA1 GATA2 HBA1 GYPA PF4 ITGA2B CD34 PROM1 TNF IL1B "
           "IL2 IL4 IL6 IL10 IL17A IL21 TGFB1 CXCL8 CXCL9 CXCL10 CCL2 ISG15 IFIT1 MX1 STAT1 KRT5 KRT7 KRT8 KRT14 KRT18 KRT19 KRT20 CDH1 CDH2 TP63 MUC1 MUC2 MUC5AC "
           "SCGB1A1 SFTPC AGER FOXJ1 LGR5 OLFM4 VIL1 CHGA ALB APOA1 INS GCG SST PRSS1 NPHS1 LRP2 UMOD VWF CDH5 KDR FLT1 PROX1 LYVE1 COL1A2 COL3A1 DCN LUM PDGFRA "
           "PDGFRB FAP POSTN VIM RGS5 MYH11 TAGLN DES TNNT2 MYH6 MYH7 PAX7 MYOD1 ADIPOQ PLIN1 SOX9 COL2A1 RUNX2 MLANA PMEL SOX10 RBFOX3 SNAP25 SYP MAP2 SLC17A7 "
           "SLC17A6 GAD1 GAD2 PVALB VIP TH CHAT DCX NES SOX2 PAX6 GFAP AQP4 ALDH1L1 OLIG1 OLIG2 MBP PLP1 CSPG4 P2RY12 TMEM119 AIF1 POU5F1 NANOG SOX17 TBXT CDK1 "
           "PCNA CCNB1 CCND1 CDKN1A CDKN2A TP53 MYC BCL2 EGFR ERBB2 ESR1 PGR AR MET HIF1A VEGFA CA9 FOS JUN HSPA1A ACTB GAPDH XIST "

           "IL8 IGJ EMR1 DARC ACKR1 GPR56 FAM129C TRP53 TRP63 CD8B1 H2-AA H2-AB1 H2-K1 LY6G LY6C2 LYZ2 FCGR3 FCGR4 KLRB1C NCR1 SIGLECH CD209A HBB-BS HBA-A1 INS1 INS2 CAR9 T").split())
_NO_MARKER = re.compile(r"^(?:mt-|rp[ls]\d|malat1$|xist$)", re.IGNORECASE)


def _named(columns):
    return dict(columns) if isinstance(columns, dict) else {str(c): c for c in ([columns] if isinstance(columns, str) else columns)}


def _coded(obs, name, column, most):
    if column not in obs:
        raise ValueError(f"adata.obs has no column {column!r}")
    values = pd.Categorical(obs[column]).remove_unused_categories()
    if len(values.categories) > most:
        raise ValueError(f"{column!r} has {len(values.categories)} values, and the map takes {most}")
    return {"name": str(name)[:_TEXT], "names": [str(c)[:_TEXT] for c in values.categories], "of": values.codes.tolist()}


def _levels(values, low, high):
    scaled = np.clip((np.nan_to_num(values, nan=low) - low) / (high - low), 0, 1) * 35
    digits = _DIGITS[np.where(scaled > 0, np.maximum(np.rint(scaled), 1), 0).astype(int)]
    digits[np.isnan(values)] = b"-"
    return digits.tobytes().decode()


def _packed(levels):
    ""
    def count(run):
        n, letters = len(run[0]), ""
        while n:
            n, letters = n // 26, chr(65 + n % 26) + letters
        return letters
    return re.sub("00+", count, levels)


def _score(name, values):
    if not np.isfinite(values).any():
        raise ValueError(f"the score {name!r} has no values")
    values = np.where(np.isfinite(values), values, np.nan)
    for ends in (np.nanpercentile(values, [0.5, 99.5]), [np.nanmin(values), np.nanmax(values)]):
        low, high = (float(f"{v:.4g}") for v in ends)
        if low < high:
            break
    high = high if low < high else low + 1
    return {"name": str(name)[:_TEXT], "min": low, "max": high, "levels": _levels(values, low, high)}


def _valid(matrix):
    ""
    if not (sparse.issparse(matrix) and matrix.format in ("csr", "csc")):
        return matrix
    data, indices, indptr = matrix.data, matrix.indices, matrix.indptr
    major, minor = matrix.shape[::1 if matrix.format == "csr" else -1]


    if not (data.dtype.kind in "biufc" and indices.dtype.kind in "iu" and indptr.dtype.kind in "iu"
            and indices.ndim == 1 and data.shape == indices.shape and indptr.shape == (major + 1,) and 2**31 - 1 not in matrix.shape
            and indptr[0] == 0 and (indptr[:-1] <= indptr[1:]).all() and indptr[-1] == len(indices)
            and (not len(indices) or 0 <= indices.min() and indices.max() < minor)):
        raise ValueError("the data has invalid sparse indices, so the input file is probably damaged. Stop using this data, "
                         "and tell the person that results from it can't be trusted")

    if len(indices) > np.iinfo(indices.dtype).max:
        matrix.indices = indices.astype(np.int32 if max(len(indices), minor) < 2**31 - 1 else np.int64)
    return matrix


def _in_order(name, value, cells):
    ""
    if not isinstance(value, pd.DataFrame):
        return value
    if not isinstance(value.index, pd.RangeIndex) and not value.index.equals(cells):
        raise ValueError(f"{name} doesn't have the cells of obs in the same order")
    return value.to_numpy()


def _read(adata, name, read):
    ""


    for of in (getattr(adata, "_adata_ref", None), adata):
        if of is not None:
            matrix = _valid(read(of))

            by_rows = of is adata and getattr(matrix, "format", None) == "csr"
            if hasattr(type(matrix), "to_memory") and not by_rows or sparse.issparse(getattr(matrix, "_meta", None)):
                raise ValueError(f"{name} is still on disk. If they asked for the map, read the whole file into memory, without backed=, call this "
                                 "on all of it first, and take a subset only after that call works. If not, only offer it")
    return _in_order(name, matrix, adata.obs.index)


def _rows(matrix, which):


    return sparse.csr_matrix(_valid(matrix[which]))


def _blocks(matrix, rows):
    ""
    whole = len(rows) == matrix.shape[0]
    for at in range(0, len(rows), _BLOCK):
        yield at, _rows(matrix, slice(at, at + _BLOCK) if whole else rows[at:at + _BLOCK])


def _expression(adata, layer, symbols):
    ""
    sources = {"raw": (lambda of: of.raw.X, getattr(adata, "raw", None)), "X": (lambda of: of.X, adata)}
    if sources["raw"][1] is None:
        del sources["raw"]
    if layer is not None:
        sources = {layer: sources.get(layer) or (lambda of: of.layers[layer], adata)}
    unfit = []
    for used, (read, owner) in sources.items():
        matrix, var = _read(adata, used, read), owner.var
        if matrix is not None and matrix.shape != (len(adata.obs), len(var)):
            raise ValueError(f"{used} is {matrix.shape}, and must be cells by genes: {len(adata.obs), len(var)}")
        seen = np.nan_to_num(_rows(matrix, slice(_BLOCK)).data) if matrix is not None else np.zeros(0)
        if not seen.size:
            unfit.append(f"{used} is empty")
        elif seen.min() < 0:
            unfit.append(f"{used} is scaled")
        elif (seen == np.rint(seen)).all():
            unfit.append(f"{used} holds counts")
        elif seen.max() > _LOGGED:
            unfit.append(f"{used} isn't logged")
        else:
            ids = pd.Index(var.index.astype(str))
            if symbols is None and (ids.str.isdigit().all() or ids.str.startswith("ENS").mean() > 0.5):
                symbols = next((c for c in _SYMBOLS if c in var or c in adata.var), None)
            if symbols is None and any(ids.equals(pd.RangeIndex(n, n + len(ids)).astype(str)) for n in (0, 1)):
                raise ValueError("var has no gene names: index it by gene, or pass symbols=")
            if symbols is None:
                return used, matrix, ids, ids
            named = (var if symbols in var else adata.var.loc[~adata.var.index.duplicated()].reindex(var.index))[symbols].astype(object)
            return used, matrix, pd.Index(np.where(named.isna(), ids, named.astype(str))), ids
    raise ValueError(f"no log-normalized values ({', '.join(unfit)}): normalize and log them into a layer, and pass layer=")


def _ranked(matrix, rows, genes, codes, count):
    ""
    sums, found = np.zeros((2, count, len(genes)))
    total, squares = np.zeros((2, len(genes)))
    for at, block in _blocks(matrix, rows):
        mine = codes[at:at + block.shape[0]]
        member = sparse.csr_matrix((np.ones((mine >= 0).sum()), (mine[mine >= 0], np.flatnonzero(mine >= 0))), shape=(count, len(mine)))
        sums += (member @ block).toarray()
        found += (member @ (block > 0).astype(np.float32)).toarray()
        total += np.asarray(block.sum(0)).ravel()
        squares += np.asarray(block.multiply(block).sum(0)).ravel()
    inside = np.maximum(np.bincount(codes[codes >= 0], minlength=count), 1)[:, None]
    outside = np.maximum((codes >= 0).sum() - inside, 1)
    gap = lambda part: np.maximum(part / inside - (part.sum(0) - part) / outside, 0)
    score = gap(sums) * gap(found)
    score[:, genes.str.contains(_NO_MARKER) | genes.duplicated()] = 0
    spread = squares / len(rows) - (total / len(rows)) ** 2
    return [[int(g) for g in np.argsort(-row)[:10] if row[g] > 0] for row in score], np.argsort(-spread)[:_MEASURES]


def _colors(places, codes, count):
    ""
    placed = np.isfinite(places).all(1)
    sizes = np.bincount(codes[placed & (codes >= 0)], minlength=count)
    cores = np.array([np.median(places[placed & (codes == n)], 0) if sizes[n] else (np.nan, np.nan) for n in range(count)])
    order = [int(n) for n in np.argsort(-sizes, kind="stable") if sizes[n]]
    apart = lambda a, b: float(np.hypot(*(cores[a] - cores[b])))
    first = order[:11]
    flowing = sorted(first, key=lambda n: min((apart(n, m) for m in first if m != n), default=0))[:7]
    chosen = [n % len(_COLORS) for n in range(count)]
    if flowing:
        spread = cores[flowing] - cores[flowing].mean(0)
        way = np.linalg.svd(spread)[2][0]
        way *= -np.sign(way[1]) if abs(way[1]) > abs(way[0]) else np.sign(way[0]) or 1
        for color, n in zip(_FLOWS[len(flowing)], sorted(flowing, key=lambda n: cores[n] @ way)):
            chosen[n] = color
    for color, n in enumerate((n for n in first if n not in flowing), 7):
        chosen[n] = color
    rgb = np.array([[int(c[at:at + 2], 16) for at in (0, 2, 4)] for c in _COLORS], dtype=float)
    for at, n in enumerate(order[11:], 11):
        near = [chosen[m] for m in sorted(order[:at], key=lambda m: apart(n, m))[:4]]
        uses = np.bincount([chosen[m] for m in order[:at]], minlength=len(rgb))
        chosen[n] = int(np.argmax(np.linalg.norm(rgb[:, None] - rgb[near], axis=2).min(1) - 200 * uses))
    return chosen, cores, order


def _still(path, places, codes, names, chosen, cores, order, downward):
    ""
    import matplotlib
    from matplotlib.backends.backend_agg import FigureCanvasAgg
    from matplotlib.figure import Figure
    from matplotlib.font_manager import findfont, get_font

    with matplotlib.rc_context():
        matplotlib.rcdefaults()
        figure = Figure(figsize=(4.8, 3.44), dpi=200, facecolor="white")
        pen = FigureCanvasAgg(figure).get_renderer()
        axes = figure.add_axes((0.1, 0.08, 0.8, 0.84), aspect="equal", adjustable="datalim")
        axes.set_axis_off()
        shown = np.random.default_rng(0).permutation(np.flatnonzero(np.isfinite(places).all(1)))[:60_000]
        inks = np.array(["#" + _COLORS[c] for c in chosen] + ["#dcdad5"])
        axes.scatter(*places[shown].T, c=inks[codes[shown]], s=float(np.clip(10000 / len(shown), 0.5, 9)), linewidths=0, alpha=0.9)
        if downward:
            axes.invert_yaxis()
        figure.canvas.draw()
        step = 8
        dots = axes.transData.transform(places[shown])
        busy = np.histogram2d(*dots.T, bins=(960 // step, 688 // step), range=((0, 960), (0, 688)))[0] > 0
        sums = np.pad(busy.cumsum(0).cumsum(1), ((1, 0), (1, 0))).astype(float)
        taken = np.zeros_like(busy)
        taken[:36, :12] = True
        letters = get_font(findfont("DejaVu Sans")).get_charmap()
        for n in order[:_LABELS]:
            name = names[n] if len(names[n]) <= 24 else names[n][:23] + "…"
            if any(ord(letter) not in letters for letter in name.replace("\n", "")):
                continue
            text = figure.text(0, 0, name, fontsize=9, color="#1f1e1d", va="center", parse_math=False, transform=None)
            box = text.get_window_extent(pen)
            wide, high = int(box.width + 56) // step + 1, int(box.height + 20) // step + 1
            if wide >= len(busy):
                text.remove()
                continue
            held = np.pad(taken.cumsum(0).cumsum(1), ((1, 0), (1, 0)))
            under = lambda s: s[wide:, high:] - s[:-wide, high:] - s[wide:, :-high] + s[:-wide, :-high]
            own = dots[codes[shown] == n] / step
            if not len(own):
                text.remove()
                continue
            own = own[np.argsort(np.hypot(*(own - axes.transData.transform(cores[n]) / step).T))[:max(1, int(len(own) * 0.8))]][::max(1, len(own) // 60)]
            left, low = np.meshgrid(np.arange(busy.shape[0] - wide + 1), np.arange(busy.shape[1] - high + 1), indexing="ij")
            gap = np.min([np.hypot(np.clip(x, left, left + wide) - x, np.clip(y, low, low + high) - y) for x, y in own], 0)
            cost = gap + 1.5 * under(sums) + 1e4 * under(held)
            x, y = np.unravel_index(np.argmin(cost), cost.shape)
            if cost[x, y] > 12:
                text.remove()
                continue
            taken[x:x + wide, y:y + high] = True
            text.set_position((x * step + 40, (y + high / 2) * step))
            figure.text(x * step + 24, (y + high / 2) * step, "●", fontsize=8, color=inks[n], ha="center", va="center", transform=None)
        figure.canvas.print_png(path)


def _quality(obs, taken):
    ""
    for name, unit, columns in _QUALITY:
        column = next((c for c in columns if c in obs and c not in taken and pd.api.types.is_numeric_dtype(obs[c])), None)
        values = None if column is None else obs[column].to_numpy(dtype=float, na_value=np.nan)
        if values is not None and np.isfinite(values).any():
            if "%" in name and column not in ("pct_counts_mt", "percent.mt") and np.nanmax(values) <= 1:
                name, unit = "Mito", f"mitochondrial share, as in {column}"
            yield name, values, {"quality": True, "unit": unit}


def _means(values, groups):
    ""
    values = pd.Series(np.where(np.isfinite(values), values, np.nan))
    each = (values.groupby(np.asarray(g["of"])).mean().reindex(range(len(g["names"]))) for g in groups)
    return [[None if pd.isna(v) else float(f"{v:.4g}") for v in means] for means in each]


def _tested(results, test, against, groups, cutoff, names, ids):
    ""
    if results is None:
        return []
    if not test:
        raise ValueError(f"name the test for the results against {against}")
    pick = lambda table, among: next((c for c in among if c in table), None)
    if not isinstance(results, dict):
        by = pick(results, _RESULT["name"])
        if by is None:
            raise ValueError(f"results need a column of names, one of {_RESULT['name']}, or a table for each name")
        results = dict(tuple(results.groupby(by, observed=True, sort=False)))
    asked = {str(name)[:_TEXT] for name in results}
    fits = [g for g, each in enumerate(groups) if asked <= each["all"]]
    if len(fits) != 1:
        raise ValueError(f"results against {against} must name cells of one group, and {len(fits)} groups hold {sorted(asked)[:10]}: run the test on a group of the map, or pass results_for=")
    symbol, found = dict(zip(ids, names)), []
    for name, table in results.items():
        if str(name)[:_TEXT] not in groups[fits[0]]["names"]:
            continue
        gene, fold, p = (pick(table, _RESULT[each]) for each in ("gene", "log2", "p"))
        if fold is None or p is None or (gene is None and pd.api.types.is_integer_dtype(table.index)):
            raise ValueError(f"results for {name!r} need genes as the index or among {_RESULT['gene']}, and columns among {_RESULT['log2']} and {_RESULT['p']}")
        kept = pd.DataFrame({"gene": [symbol.get(g, g) for g in (table[gene] if gene else table.index).astype(str)],
                             "log2": table[fold].to_numpy(dtype=float), "p": table[p].to_numpy(dtype=float)})
        named = pd.Series(table[gene] if gene else table.index).astype(object).replace("", np.nan).notna().to_numpy()
        again, again_passing = kept["gene"][named].duplicated(), kept["gene"][named & (kept["p"] < cutoff)].duplicated()
        if again.mean() > 0.1 or again_passing.sum() > max(2, 0.02 * len(again_passing)):
            raise ValueError(f"results for {name!r} list genes more than once, as if from several clusters: run the test on the group that names it")
        kept = kept[named & (kept["p"] < cutoff)].drop_duplicates("gene")
        passed, kept = len(kept), kept[np.isfinite(kept["log2"]) & (kept["log2"] != 0)]
        if len(kept) < passed / 2:
            raise ValueError(f"most results for {name!r} have no fold change: run the test on log-normalized values")
        if len(kept) and not kept["gene"].isin(names).any():
            raise ValueError(f"no gene of the results for {name!r} is in the data, such as {kept['gene'].head(3).tolist()}")
        sure = kept.iloc[np.lexsort((-kept["log2"].abs(), kept["p"]))]
        top = pd.concat([sure[sure["log2"] > 0].head(_TOP), sure[sure["log2"] < 0].head(_TOP)])
        found.append({"group": fits[0], "name": groups[fits[0]]["names"].index(str(name)[:_TEXT]), "against": against,
                      "test": f"{test}, adjusted p < {cutoff:g}"[:_TEXT], "passed": passed,
                      "genes": [g[:_TEXT] for g in top["gene"]], "log2": top["log2"].round(2).tolist(), "p": [float(f"{v:.3g}") for v in top["p"]]})
    return found


def _check_ways(tested, groups, side, sides, matrix, rows, names):
    ""
    genes = list(dict.fromkeys(g for t in tested for g in t["genes"] if g in names))
    columns = [int(np.flatnonzero(names == gene)[0]) for gene in genes]
    side, sums = np.full(len(rows), 2) if side is None else side.astype(int), {}
    for g in {t["group"] for t in tested}:
        part = 3 * (np.asarray(groups[g]["of"]) + 1) + side
        member = sparse.csr_matrix((np.ones(len(rows), np.float32), (part, np.arange(len(rows)))), shape=(3 * (len(groups[g]["names"]) + 1), len(rows))).tocsc()
        added = sum((member[:, at:at + block.shape[0]] @ block[:, columns]).toarray() for at, block in _blocks(matrix, rows))
        sums[g] = added.reshape(member.shape[0] // 3, 3, len(columns)), np.bincount(part, minlength=member.shape[0]).reshape(-1, 3)
    for t in tested:
        added, counts = sums[t["group"]]
        mine, held = added[t["name"] + 1], counts[t["name"] + 1]
        pair = ((mine[0], held[0]), (mine[1], held[1])) if t["against"] == "sides" else ((mine.sum(0), held.sum()), (added.sum((0, 1)) - mine.sum(0), len(rows) - held.sum()))
        gap = dict(zip(genes, pair[0][0] / max(pair[0][1], 1) - pair[1][0] / max(pair[1][1], 1)))
        agree = [np.sign(gap[g]) == np.sign(v) for g, v in zip(t["genes"], t["log2"]) if gap.get(g)]
        if sum(agree) < len(agree) / 2:
            way = f"{sides[0]} over {sides[1]}" if t["against"] == "sides" else "the name over all other cells"
            raise ValueError(f"the fold changes for {groups[t['group']]['names'][t['name']]!r} point the other way: they must be {way}")


def check_data(adata):
    ""
    reads = {"X": lambda of: of.X, **({"raw": lambda of: of.raw.X} if getattr(adata, "raw", None) is not None else {})}
    for part in ("layers", "obsm", "obsp"):
        reads.update({f"{part} {key}": lambda of, part=part, key=key: getattr(of, part)[key] for key in getattr(adata, part, ())})
    for name, read in reads.items():
        if hasattr(type(_read(adata, name, read)), "to_memory"):
            raise ValueError(f"{name} is still on disk. If they asked for the map, read the whole file into memory, without backed=, and call this again. If not, only offer it")


def save_cell_map(adata, path, groups, basis="X_umap", sample=None, compare=None, higher_in=None, test="",
                  markers=None, genes=(), scores=(), layer=None, symbols=None, title="", unit="log-normalized expression", max_mb=None,
                  vs_rest=None, rest_test="", vs_sides=None, sides_test="", results_for=None, cutoff=0.05):
    ""
    if not str(path).endswith(".cells.json"):
        raise ValueError("the file's name must end in .cells.json")
    if basis not in adata.obsm:
        check_data(adata)
        raise ValueError(f"adata.obsm has no {basis!r}: compute the map first")
    groups, total = _named(groups), len(adata.obs)
    if not 0 < len(groups) <= _GROUPS:
        raise ValueError(f"give 1 to {_GROUPS} groups")
    rows = np.arange(total) if total <= _CELLS else np.sort(np.random.default_rng(0).choice(total, _CELLS, replace=False))
    places = np.asarray(_read(adata, basis, lambda of: of.obsm[basis]), dtype=float)
    if len(places) != total:
        raise ValueError(f"adata.obsm[{basis!r}] has {len(places)} rows for {total} cells")
    obs, places = adata.obs.iloc[rows], places[rows, :2]
    places[~np.isfinite(places)] = np.nan
    if np.isnan(places).all():
        raise ValueError(f"adata.obsm[{basis!r}] has no finite values")
    given, samples = list(groups), [c for c in _named(sample or ()).values() if c in obs]
    if ("batch" in obs and "batch" not in {*groups.values(), *samples} and "Batch" not in groups and len(groups) < _GROUPS and 1 < obs["batch"].nunique() <= _NAMES
            and not any(len(obs[["batch", c]].drop_duplicates()) == obs["batch"].nunique() == obs[c].nunique() for c in samples)):
        groups["Batch"] = "batch"
    genes = [genes] if isinstance(genes, str) else list(genes)
    markers = {str(k): [v] if isinstance(v, str) else list(v) for k, v in (markers or {}).items()}
    higher_in = {str(k): v for k, v in (higher_in or {}).items()}
    digits = max(0, 4 - int(np.log10(max(np.nanmax(places) - np.nanmin(places), 1e-9))))
    xy = [[round(v, digits) if np.isfinite(v) else None for v in axis.tolist()] for axis in places.T]
    out = {"cells": 1, "title": str(title)[:_TEXT], "map": basis.removeprefix("X_").upper().replace("TSNE", "t-SNE")[:_TEXT // 2] + (f", random sample from {total:,}" if total > len(rows) else ""),
           "x": xy[0], "y": xy[1], "groups": [_coded(obs, n, c, _NAMES) for n, c in groups.items()], "unit": str(unit)[:_TEXT]}
    first = out["groups"][0]
    codes = np.asarray(first["of"])
    first["colors"], cores, order = _colors(places, codes, len(first["names"]))

    if sample is not None:
        (name, column), = _named(sample).items()
        out["samples"] = _coded(obs, name, column, _SAMPLES)
    if compare is not None:
        name, column, sides = compare
        if sample is None or len(sides) != 2:
            raise ValueError("compare needs sample=, and exactly two values")
        side = obs[column].astype(object).map({value: n for n, value in enumerate(sides)}).fillna(2)
        seen = side.groupby(np.asarray(out["samples"]["of"])).agg(["min", "max"]).drop(-1, errors="ignore")
        if (seen["min"] < seen["max"]).any():
            raise ValueError(f"a sample has several values of {column!r}, or cells with none: samples must each belong wholly to one side or to neither")
        of = seen["min"].where(seen["min"] < 2).reindex(range(len(out["samples"]["names"])))
        if set(of.dropna()) != {0, 1}:
            raise ValueError(f"compare needs samples on both sides, and {column!r} holds {obs[column].dropna().unique().tolist()[:10]}")
        out["compare"] = {"name": str(name)[:_TEXT], "names": [str(s)[:_TEXT] for s in sides.values()],
                          "of": [None if pd.isna(v) else int(v) for v in of]}
        unknown = [f"{k}: {v}" for k, v in higher_in.items() if k not in first["names"] or v not in sides]
        if unknown:
            raise ValueError(f"higher_in names what the first group or compare lacks: {unknown}")
        first["higherIn"] = [list(sides).index(higher_in[n]) if n in higher_in else None for n in first["names"]]
        first["test"] = str(test)[:_TEXT]
    elif higher_in or test or vs_sides is not None:
        raise ValueError("higher_in, test and vs_sides need compare= and sample=")

    quality = [each for each in _quality(obs, set(_named(scores).values())) if each[0] not in _named(scores)]
    measured = [*((name, obs[column].to_numpy(dtype=float), {}) for name, column in _named(scores).items()), *quality]
    out["scores"] = [{**_score(name, values), **more, "means": _means(values, out["groups"])} for name, values, more in measured]

    used, matrix, names, ids = _expression(adata, layer, symbols)

    open_to = [{"names": each["names"], "all": {str(v)[:_TEXT] for v in adata.obs[column].dropna().unique()} if name in given and results_for in (None, name) else set()}
               for (name, column), each in zip(groups.items(), out["groups"])]
    tested = [*_tested(vs_rest, rest_test, "rest", open_to, cutoff, names, ids), *_tested(vs_sides, sides_test, "sides", open_to, cutoff, names, ids)]
    if tested:
        _check_ways(tested, out["groups"], side.to_numpy() if compare else None, out.get("compare", {}).get("names"), matrix, rows, names)
        out["ranked"] = tested
    ranked, varied = _ranked(matrix, rows, names, np.asarray(first["of"]), len(first["names"]))
    first["markers"] = [[g for g in markers.get(n, ()) if g in names] or list(names[r[:3]]) for n, r in zip(first["names"], ranked)]
    by_turns = lambda lists: (each[n] for n in range(max(map(len, lists), default=0)) for each in lists if n < len(each))
    ways = [[g for g, v in zip(t["genes"], t["log2"]) if (v > 0) == up and g in names] for t in tested for up in (True, False)]
    spelled = {gene.upper(): gene for gene in reversed(names)}
    usual, known = ([spelled[g] for g in each if g in spelled] for each in _KNOWN)
    wanted = [*(g for g in genes if g in names), *by_turns(first["markers"]), *usual, *by_turns(ways), *names[list(by_turns(ranked))], *known, *names[varied]]
    dump = lambda value: json.dumps(value, separators=(",", ":"), allow_nan=False)
    most = _BYTES if max_mb is None else min(_BYTES, int(max_mb * 1e6))
    left = lambda: min(_MEASURES - len(out["scores"]), (most - len(dump(out)) - 20) // (len(rows) + 60))
    dropped = []
    while left() < 10 and quality:
        dropped.append(quality.pop()[0]), out["scores"].pop()
    if left() < 1:
        raise ValueError("the file has no room left for genes: use fewer groups or scores, or a larger max_mb")
    wanted, held, free = list(dict.fromkeys(wanted))[:_MEASURES - len(out["scores"])], [], most - len(dump(out)) - 40
    place, step, out["genes"] = {gene: n for n, gene in reversed(list(enumerate(names)))}, max(20, 20_000_000 // len(rows)), []

    packs = len(wanted) * (len(rows) + 60) > free
    for at in range(0, len(wanted), step):
        columns = [place[gene] for gene in wanted[at:at + step]]
        values = np.vstack([block[:, columns].toarray().astype(np.float32) for _, block in _blocks(matrix, rows)])
        for gene, each in zip(wanted[at:], values.T):
            high = float(f"{np.percentile(each[each > 0], 99.5):.4g}") if (each > 0).any() else 1.0
            levels = _levels(each, 0, high)
            entry = {"name": gene[:_TEXT], "max": high, **({"packed": _packed(levels)} if packs and len(held) >= 8 and "-" not in levels else {"levels": levels})}
            free -= len(dump(entry)) + 2
            if free < 0:
                break
            out["genes"].append(entry), held.append(gene)
        if free < 0:
            break
    out["asked"] = len({g for g in genes if g in held})
    first["markers"] = [[g for g in m if g in held] for m in first["markers"]]

    text = dump(out)
    with open(path, "w", encoding="utf-8") as file:
        file.write(text)
    picture = f"{path}.still.png"
    try:
        _still(picture, places, codes, first["names"], first["colors"], cores, order, out["map"].startswith("SPATIAL"))
        picture = os.path.basename(picture)
    except Exception:
        with contextlib.suppress(OSError):
            os.remove(picture)
        picture = None
    asked = [*genes, *(g for m in markers.values() for g in m)]
    return {"file": os.path.basename(path), "picture": picture, "cells": len(rows), "cells_in_data": total, "values_from": used, "genes": len(held), "quality": [name for name, *_ in quality], "quality_left_out": dropped,
            "genes_left_out": sorted({g for g in asked if g not in held}), "markers": dict(zip(first["names"], first["markers"])), "tests": len(tested),
            "colors": {**{str(v): "#c9c7c1" for v in pd.Categorical(adata.obs[next(iter(groups.values()))]).categories}, **{n: "#" + _COLORS[c] for n, c in zip(first["names"], first["colors"])}}}

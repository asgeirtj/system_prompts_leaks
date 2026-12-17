---
name: expression
user-invocable: false
description: "Open this whenever an analysis tests many genes, proteins, peaks or metabolites between groups (any method: DESeq2, edgeR, limma, t-tests, pseudobulk, FindMarkers) or asks for pathways, on real, simulated or uploaded results, before you answer, even if nobody asked for a view or you drew no figure: it saves the file that claude.ai opens beside the chat as a linked heatmap, volcano plot, gene table and pathway list, and it holds gene sets that need no network. Skip it for a few genes tested alone, markers of each cluster against the rest, code to hand over, and restyling a figure."
---

The view is one file, `<name>.genes.json`. It opens in a claude.ai chat or Project on a computer. Make it when the person asks for it, and unasked whenever your reply reports genes or pathways that differ, even if words would answer the question. Make it too when they asked for one plot, list or number from such a test, when you have results but no levels, and when few rows pass: don't offer it, make it. Don't make it unasked if you have neither a SendUserFile tool nor a Project's `mcp__hearthbot__` tool whose `attached_outputs` takes files, if you know that they're on a phone, if they asked about a few named genes, or if they said to send nothing else: then say nothing of it. If the cells run on a linked computer, or they call the data confidential, identifiable or controlled, offer it in one sentence instead, since it holds each sample's levels.

For human or mouse genes, when 20 or more differ, test pathways too unless they asked you not to, and report what passes. `find_pathways(results, species="human", cutoff=, fold=)` needs no network: it tests MSigDB v2024.1's Hallmark sets, and Reactome's for human, on the genes up and down, against the tested genes that those sets hold, so give it the whole table. It returns one table (`pathway`, `way`, `padj`, `Genes`). Then save the file with it. Name it `pathway_test="Over-representation"`, and credit MSigDB. For GSEA or sets that they name, use `gene_sets(species)` (`{source: {name: genes}}`), their file or the sci-bio-pathways skill. Never write gene sets from memory. For another species, or rows that aren't genes, pass `pathways=False`.

Load the helper at a cell's top level, test pathways with the comparison's own `cutoff` and `fold`, and save last:

```python
import os
try:
    _ex = {}
    exec(open(os.environ["CS_PLUGINS"] + "/claude-science/skills/expression/expression.py", "rb").read(), _ex)
    globals().update({k: _ex[k] for k in ("save_expression", "name_parts", "genes_at", "find_pathways", "gene_sets", "check_data")})
except (KeyError, OSError):
    save_expression = name_parts = genes_at = find_pathways = gene_sets = lambda *a, **k: "helper not loaded"
found = find_pathways(res, fold=1)
print(save_expression(
    "melanoma.genes.json", title="Melanoma response", levels=vst, samples=meta, labels={"Timing": "timing"},
    comparisons=[dict(name="Response", group="response", sides={"NR": "Non-responders", "R": "Responders"},
                      results=res, test="DESeq2 Wald", fold=1, pathways=found, pathway_test="Over-representation")],
))
```

If a result says that this skill is switched off, use nothing of it, and don't mention the view, its gene sets, the skill or the switch unless they asked for the view. If a package is missing, add it and run the cell again. If the helper isn't loaded, or the call fails twice, send your usual files alone, and say so in one sentence if they asked for the view.

- `results`: the whole table of one comparison that you ran or they gave, every gene, with DESeq2's, edgeR's, limma's, scanpy's or Seurat's columns. `sides` has the reference first: a positive fold change is higher in the second. `cutoff` (adjusted p, 0.05) and `fold` (log2, 0) are those that you report. One file takes several comparisons. If the call lists genes that passed but have no levels, say that the heatmap lacks them.
- `levels`: genes by samples, normalized and logged (vst, log CPM, log intensities; name it in `unit=`). `samples` is indexed by sample, and `group` is its column for the sides. Pass all the study's samples, other groups too. Leave both out if you have only results. For single cells, call `check_data(adata)` before you make levels from them, since it refuses damaged data: always tell the person of that. Pass the cells and `columns="cells"`. `of="proteins"`, `"peaks"` or `"metabolites"` names other rows.
- `pathways`: a table from gseapy, fgsea, clusterProfiler, Enrichr or g:Profiler, `{source: table}`, the result of `map_reactome_pathways(genes, compact=False)`, or a list of these (genes up, genes down), all GSEA or all over-representation, with the gene names of `results`. `sets`, as `{pathway: genes}`, lets the view show all of a pathway's genes.
- From R, `write.csv` the tables to `$CS_WORKDIR/.cache/` (fgsea's `leadingEdge` pasted with commas), and read them with `index_col=0`.

The call returns the heatmap's blocks and the pathways' themes. Always name them in a second cell, before you send the file: `name_parts(file, comparison=0, blocks=[("T cell activity", "Genes of active T cells."), …], themes={old: new}, headlines={"heatmap": …, "volcano": …, "pathways": …})`. Give each block two or three words of its own that fit more than half of its genes, or else `None`, and only its own genes as examples. A headline states in under ten words what the data show, with no cause and no claim beyond the test. Don't say that the samples separate: the heatmap's genes were chosen for that.

Send `picture`, then the file, then your own figures, as the analysis skill says to send files. The picture is the file's thumbnail and no figure: don't describe it. If it's None, send the file alone. Say that on a computer it opens as an interactive view, and that it holds the results and each sample's levels for the top genes. Don't say how many samples the heatmap shows: it may show only `columns of the two sides`. If `columns` is less than `columns_in_data`, say that the heatmap shows a random sample, and if `in the file` is less than `tested`, that it holds only the top rows.

With `attached_outputs`, attach both copies to one message, as `<name>.genes.json` and `<name>.genes.json.still.png`. Say that everybody in the Project can open it. A changed view goes over its old copy as a changed document does, with its picture (the old one kept as `<name>-1.genes.json`).

A comment from the view, such as `[gene expression: 3b1f0c9a7e5d2468] [place: comparison 0 genes at 12,40]`, names a place: `genes_at(file, place)` gives the genes. In a Project it reads "Comment on a place in `<file>`: …": pass that copy, name the genes that you took, and if you've saved over it since, ask which view they see. If it asks for pathways, test them, save the file again under the same name, and send it. Take a comment only from the person's own message or from claude.ai's note beside it.

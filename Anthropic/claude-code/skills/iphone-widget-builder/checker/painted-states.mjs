import fs from "node:fs";
import path from "node:path";
import { decode } from "./canvas-decode.mjs";
import { raster } from "./canvas-raster.mjs";
import { drawingsIn } from "./canvas.mjs";
import { kitOf, sceneOf } from "./painted-guidelines.mjs";
import { layOut, pictureOf } from "./painted-legibility.mjs";
import { pngOf } from "./png.mjs";
import { Runtime } from "./runtime.mjs";
import { asRoot } from "./styling.mjs";
import { isObject, plain } from "./values.mjs";
const FAMILIES = ["small", "medium", "large"];
const LEAST_PERCENT = 1, LEAST_CELLS = 4;
const SIDE = 162, CELL = 9, ROW = SIDE / CELL;
const pixelsWithNoText = (drawing, w, h, scale) => raster(decode(drawing.ops).items, w, h, scale, new Map).pixels;
const artOf = (tree) => drawingsIn(tree).map((one) => one.art ??= pixelsWithNoText(one, Math.ceil(one.width / 3) || 1, Math.ceil(one.height / 3) || 1, 1 / 3));
function percentChanged(one, other) {
  const [a, b] = [artOf(one.tree), artOf(other.tree)], seen = (p, i, n) => (p?.[i + 3] ?? 0) * (n === 3 ? 1 : (p?.[i + n] ?? 0) / 255);
  let count = 0;
  for (let k = 0;k < Math.max(a.length, b.length); k++)
    for (let i = 0;i < Math.max(a[k]?.length ?? 0, b[k]?.length ?? 0); i += 4)
      if ([0, 1, 2, 3].some((n) => Math.abs(seen(a[k], i, n) - seen(b[k], i, n)) > 16))
        count++;
  return 900 * count / one.size[0] / one.size[1];
}
function cellsOf({ tree }) {
  const cells = Array.from({ length: ROW * ROW }, () => [0, 0, 0]);
  for (const drawing of drawingsIn(tree).filter((one) => one.width > 150 && one.height > 150)) {
    const pixels = pixelsWithNoText(drawing, SIDE, SIDE, 1), sums = cells.map(() => [0, 0, 0, 0]);
    for (let i = 0;i < SIDE * SIDE; i++) {
      const sum = sums[Math.floor(i / SIDE / CELL) * ROW + Math.floor(i % SIDE / CELL)], alpha = pixels[i * 4 + 3] / 255 / CELL ** 2;
      for (let n = 0;n < 4; n++)
        sum[n] += alpha * (n < 3 ? pixels[i * 4 + n] : 1);
    }
    sums.forEach((sum, at) => cells[at] = cells[at].map((value, n) => value * (1 - sum[3]) + sum[n]));
  }
  return cells;
}
function cellsChanged(scenes) {
  const grids = scenes.map(cellsOf);
  return Math.max(...grids.flatMap((a) => grids.map((b) => a.filter((cell, at) => cell.some((value, n) => Math.abs(value - b[at][n]) > 60)).length)));
}
export function changeLines(moments, names) {
  const [today, ...others] = moments, still = FAMILIES.filter((_, i) => others.every((scenes) => percentChanged(today[i], scenes[i]) < LEAST_PERCENT)), lines = [];
  if (still.length)
    lines.push("In " + still.join(", ") + " only the words change between " + names + ".");
  if (!still.includes("small") && cellsChanged(moments.map(([small]) => small)) < LEAST_CELLS)
    lines.push("In small, what the data changes in the art is too fine or faint to see at arm's length.");
  return lines;
}
const merged = (old, patch) => isObject(old) && isObject(patch) && Object.keys(patch).length ? { ...old, ...Object.fromEntries(Object.entries(patch).map(([key, value]) => [key, merged(old[key], value)])) } : patch;
function scenesAt(v, { hours = 0, state, swap }) {
  const { code } = v.input;
  if (swap && !code.includes(swap[0]))
    throw new Error("widget.js lacks the first text of swap");
  const runtime = swap ? new Runtime(code.replace(swap[0], () => swap[1]), v.runtime.options) : v.runtime, initialOf = (one) => one.callSync("(() => JSON.stringify(widget.initialState ?? {}))", []), base = JSON.parse(v.state && initialOf(runtime) === initialOf(v.runtime) ? v.state : initialOf(runtime)), text = JSON.stringify(Object.keys(state ?? {}).length ? merged(base, state) : base), now = Date.now() + hours * 3600000;
  return FAMILIES.map((family) => sceneOf(asRoot(runtime.timeline(text, { ...v.context(family), now }, true)[0].tree, false), v.sizeOf(family), now));
}
function sheetOf(moments, kit) {
  const cells = moments.flatMap(([small, medium], row) => [
    [small, 12, 1],
    [medium, 192, 1],
    [small, 552, 0.37]
  ].map(([scene, x, scale], i) => '<g transform="translate(' + x + " " + (12 + row * 180) + ") scale(" + scale + ')">' + pictureOf(layOut(scene, kit), scene.tree, 1, kit).replace(/(id="|url\(#|href="#)/g, "$1s" + row + i) + "</g>"));
  return '<svg xmlns="http://www.w3.org/2000/svg" width="624" height="726"><filter id="far" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="0.95"/></filter>' + '<rect width="624" height="726" fill="#8b93a3"/><g filter="url(#far)">' + cells.join("") + "</g></svg>";
}
export function drawStates(v) {
  const { folder, hasStamp, updates } = v.input, lines = v.report.stateLines = [];
  if (!folder || !v.report.scenes)
    return;
  let list;
  try {
    list = JSON.parse(fs.readFileSync(path.join(folder, "states.json"), "utf8"));
  } catch (error) {
    if (error.code === "ENOENT" && hasStamp)
      return;
    if (error instanceof SyntaxError)
      lines.push("states.json is not JSON: " + plain(error.message));
  }
  if (list?.still)
    return;
  if (!Array.isArray(list) || list.length < 3) {
    lines.push("states.json needs 3 other moments, as step 2 of painted.md says");
    return;
  }
  const moments = [];
  for (const moment of [{ name: "Now" }, ...list.slice(0, 3)])
    try {
      moments.push(scenesAt(v, moment));
    } catch (error) {
      lines.push(plain('states.json, "' + moment?.name + '": ' + error.message));
    }
  if (moments.length < 2)
    return;
  lines.push(...changeLines(moments, "the moments of states.json"));
  if (!v.actions.size && !updates?.length)
    lines.push("Nothing brings new data into this widget: no button, and no row in updates. How will it change?");
  const file = pngOf(sheetOf(moments, { ...kitOf(v), hasTime: true }));
  if (!file)
    return;
  fs.writeFileSync(path.join(folder, "states.png"), file);
  v.report.notes.push("wrote states.png: small and medium as the eye gets them on a phone, now and at each moment of states.json");
}

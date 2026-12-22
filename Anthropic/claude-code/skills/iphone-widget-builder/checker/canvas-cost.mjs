import { SWIFT } from "./swift.mjs";
const MOST = { ...SWIFT.CanvasLimits, timelineBytes: SWIFT.CanvasDrawing.mostTimelineBytes, depth: SWIFT.CanvasDrawing.mostDepth }, BYTES = { draw: 70, point: 9, stop: 24, effect: 150, text: 1100, letter: 12 }, BLEND_AREA = SWIFT.CanvasDrawing.blendArea;
const outlineBytes = (font) => font.name === "chalkduster" ? 12000 : /bradley|papyrus|party/.test(font.name) ? 4000 : 700, ROOM = 0.87;
const CIRCLE = /^M[^A-Z]*(C[^A-Z]*){4}z$/;
function shapeOf(d) {
  const numbers = d.match(/-?[\d.]+/g)?.map(Number) ?? [0, 0], low = numbers.slice(0, 2), high = [...low];
  numbers.forEach((n, i) => {
    low[i % 2] = Math.min(low[i % 2], n);
    high[i % 2] = Math.max(high[i % 2], n);
  });
  return { points: CIRCLE.test(d) ? 2 : numbers.length / 2 + d.split("Z").length - 1, width: high[0] - low[0], height: high[1] - low[1] };
}
function lengthOf(d) {
  let length = 0;
  for (const part of d.split("M")) {
    const n = part.match(/-?[\d.]+/g) ?? [];
    for (let i = 2;i < n.length; i += 2)
      length += Math.hypot(n[i] - n[i - 2], n[i + 1] - n[i - 1]);
  }
  return length;
}
export function costOf(items, { width, height }) {
  const cost = { area: width * height, bytes: 0, draws: 0, effects: 0, paintedArea: 0, depth: 0, dashBytes: 0 };
  const addArea = (w, h, times = 1) => cost.paintedArea += times * Math.min(w, width) * Math.min(h, height);
  function addDraw({ op, d, text, font, paint, line, matrix, blend }) {
    const scale = Math.max(Math.hypot(matrix[0], matrix[1]), Math.hypot(matrix[2], matrix[3])), edge = (line?.width ?? 0) * scale;
    cost.draws += 1;
    cost.bytes += BYTES.draw + (paint.stops?.length ?? 0) * BYTES.stop;
    if (blend !== "source-over")
      cost.paintedArea += BLEND_AREA;
    if (op === "text") {
      cost.bytes += BYTES.text + text.length * (BYTES.letter + (line || font.size >= 30 ? outlineBytes(font) : 0));
      return addArea(font.size * scale + edge, font.size * scale + edge, text.length);
    }
    const shape = shapeOf(d), dashes = line?.dash.length && scale ? lengthOf(d) * line.dash.length / scale / line.dash.reduce((a, b) => a + b) : 0;
    cost.dashBytes += dashes * BYTES.point;
    cost.bytes += (shape.points + dashes) * BYTES.point;
    addArea(shape.width + edge, shape.height + edge);
  }
  (function visit(list, depth) {
    cost.depth = Math.max(cost.depth, depth);
    for (const item of list) {
      const effects = Math.max((item.filters?.length ?? 0) + (item.shadow ? 1 : 0), item.op === "layer" || item.op === "mask" ? 1 : 0);
      cost.effects += effects;
      cost.bytes += effects * BYTES.effect + (item.op === "clip" ? BYTES.draw + shapeOf(item.d).points * BYTES.point : 0);
      if (item.paint)
        addDraw(item);
      for (const inner of [item.mask, item.items])
        if (inner)
          visit(inner, depth + 1);
    }
  })(items, 0);
  return cost;
}
export const sumOf = (costs, key) => costs.reduce((sum, cost) => sum + cost[key], 0);
export const fitsTimeline = (costs) => sumOf(costs, "bytes") <= ROOM * MOST.timelineBytes;
export const percentOfBudget = (cost) => Math.round(100 * cost.bytes / (ROOM * MOST.bytes));
export function refusalOf(costs) {
  if (sumOf(costs, "bytes") > ROOM * MOST.bytes)
    return sumOf(costs, "dashBytes") > sumOf(costs, "bytes") / 2 ? "the drawing has too many dashes, and those outside the picture count too. Make the dashes longer or the lines shorter" : "the drawing is too large. Use fewer shapes, points, dashes and large letters, and call beginPath() before each new shape";
  if (costs.some((cost) => cost.depth > MOST.depth))
    return "layers, masks and clips are nested too deep. Call restore() after a clip";
  if (sumOf(costs, "effects") > MOST.effects)
    return "too many layers, masks, shadows and filters. Put shapes in 1 c.layer() that has the effect";
  if (sumOf(costs, "area") > MOST.area || sumOf(costs, "paintedArea") > MOST.paintedArea)
    return "too much area is painted. Use fewer and smaller canvases, and fewer large or blended shapes";
}

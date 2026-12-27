import { decode } from "./canvas-decode.mjs";
import { boundsOf, drawingsIn, placeOf, textProblems } from "./canvas.mjs";
import { kitOf, sceneOf } from "./painted-guidelines.mjs";
import { CAP, layOut } from "./painted-legibility.mjs";
import { asRoot } from "./styling.mjs";
import { SWIFT } from "./swift.mjs";
import { plain, prefix, quote, unique } from "./values.mjs";
const LEAST_SIZE = SWIFT.TextPages.smallestFont;
const readableTexts = (items, outerAlpha) => items.flatMap((item) => {
  const alpha = outerAlpha * (item.alpha ?? 1);
  if (item.filters?.some((filter) => filter.name === "blur" && filter.value > 1))
    return [];
  if (item.op !== "text")
    return readableTexts([...item.mask ?? [], ...item.items ?? []], alpha);
  return alpha * (item.paint.color?.[3] ?? 1) > 0.3 ? [{ ...item, ...placeOf(item) }] : [];
});
export const unfitTextsOf = (tree) => drawingsIn(tree).flatMap((drawing) => {
  const { items, letterings } = decode(drawing.recording), shaped = letterings.filter(({ isOrnament, text, frame: [, , width, height] }) => !isOrnament && text.trim() && width > 0 && height > 0).map(({ text, matrix, frame: [left, top, width, height] }) => ({ text, matrix, left, y: top + height, width, size: height / CAP }));
  return [...readableTexts(items, 1), ...shaped].flatMap(({ text, matrix: m, left, y, width, size }) => {
    const points = Math.round(size * Math.max(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3]))), [x0, y0, x1, y1] = boundsOf(m, left, y - CAP * size, left + width, y);
    if (Math.min(x0, y0, drawing.width - x1, drawing.height - y1) < 0)
      return quote(text, 20) + " is not inside the frame";
    return points < LEAST_SIZE ? quote(text, 20) + " comes out at " + points + " pt" : [];
  });
});
function nativeTextLines({ lines, font, truncated }) {
  const name = "the Text " + quote(lines.map((line) => line.text).join(" "), 20), points = Math.round(font.size);
  if (truncated)
    return [name + " is cut. Give it more room"];
  return points < LEAST_SIZE ? [name + " comes out at " + points + " pt, and needs " + LEAST_SIZE] : [];
}
function linesOf(v, family) {
  const now = Date.now(), [{ tree }] = v.runtime.timeline(v.state, { ...v.context(family), now, largeText: true }, true);
  if (unfitTextsOf(tree).length)
    return [];
  const { paint } = layOut(sceneOf(asRoot(tree, false), v.sizeOf(family), now), kitOf(v)), visible = paint.filter((op) => op.op === "text" && op.style !== "clear"), broken = drawingsIn(tree).flatMap((drawing) => textProblems(drawing).map(([, line]) => line));
  return [...visible.flatMap(nativeTextLines), ...unique(broken).slice(0, 3)];
}
export function checkLargeText(v) {
  if (!v.report.scenes || !v.runtime.info.paintsLargeText)
    return;
  for (const family of ["medium", "extraLarge"]) {
    let lines;
    try {
      lines = linesOf(v, family);
    } catch (error) {
      lines = ["render() failed: " + prefix(error.message, 200)];
    }
    v.report.stateLines.push(...lines.map((line) => family + " with largeText: " + plain(line)));
  }
}

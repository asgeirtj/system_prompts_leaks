import { exact } from "../layout.mjs";
import { n1, quote, rounded } from "./values.mjs";
import { join, meet } from "./paint.mjs";
export const LINE_LIMITS = { small: 7, medium: 9, large: 16, extraLarge: 24, extraWide: 32 };
export const DESIGN = {
  pieces: 6,
  controls: 2,
  controlFromEdge: 8,
  textFromEdge: 16,
  textLeast: 12,
  numberLeast: 6,
  concentricWithin: 12,
  cornerWithin: 20,
  fill: 0.6,
  emptyBand: 0.3,
  emptyArea: 0.25,
  emptySide: 0.45
};
export function designInLayout(tree, facts, layout, room, family, before = []) {
  const all = [], [W, H] = layout.size, int = (x) => Math.trunc(exact(x));
  const box = meet(Object.values(layout.marks).reduce(join, undefined), room);
  if (box && (exact(box[2] - room[2] * DESIGN.fill) < 0 || exact(box[3] - room[3] * DESIGN.fill) < 0)) {
    all.push({
      id: "D9",
      text: "the content fills " + int(box[2] / room[2] * 100) + "% of the width and " + int(box[3] / room[3] * 100) + "% of the height. Use the room: at least " + DESIGN.fill * 100 + "% of each"
    });
  }
  const gapOf = (t) => layout.paint.find((op) => op.op === "text" && op.path === t.path)?.lineGap ?? 0, linesOf = (t) => Math.max(1, int(rounded(((t.frame?.[3] ?? 0) + gapOf(t)) / (t.size * 1.22 + gapOf(t))))), strips = new Map;
  for (const t of facts.texts)
    if (!t.inList && t.frame) {
      const key = Math.round(t.frame[1]) + " " + t.size;
      strips.set(key, [...strips.get(key) ?? [], t]);
    }
  const inStrip = new Set([...strips.values()].filter((list) => list.length >= 2).flatMap((list) => list.slice(1)));
  const lines = facts.texts.filter((t) => !t.inList && !inStrip.has(t)).reduce((sum, t) => sum + linesOf(t), 0);
  if (LINE_LIMITS[family] !== undefined && lines > LINE_LIMITS[family])
    all.push({ id: "D9 lines", text: lines + " lines of text outside a List in " + family + ". At most " + LINE_LIMITS[family] });
  const edge = (f) => exact(Math.min(f[0], f[1], W - f[0] - f[2], H - f[1] - f[3]));
  const at = (f) => f.every(Number.isFinite) ? "x " + int(f[0]) + " y " + int(f[1]) + " " + int(f[2]) + "x" + int(f[3]) : "nowhere";
  const nearControl = layout.controls.map((c) => c.frame).find((f) => edge(f) > 0.5 && edge(f) < DESIGN.controlFromEdge - 0.5);
  if (nearControl)
    all.push({
      id: "D11",
      text: "a control is " + int(edge(nearControl)) + " pt from the edge (" + at(nearControl) + "). At least " + DESIGN.controlFromEdge
    });
  const nearText = facts.texts.find((t) => !t.inControl && t.frame && edge(t.frame) < (t.size >= 30 ? DESIGN.numberLeast : DESIGN.textLeast) - 0.5 && Number.isFinite(edge(t.frame)));
  if (nearText)
    all.push({
      id: "D11",
      text: quote(nearText.text, 24) + " is " + int(edge(nearText.frame)) + " pt from the edge. Loose text keeps " + DESIGN.textFromEdge
    });
  (function radii(node, path) {
    const frame = layout.marks[path], radius = node.props.cornerRadius;
    if (frame && node.props.background !== undefined && typeof radius === "number") {
      const d = edge(frame);
      if (d > 0.5 && d <= DESIGN.concentricWithin && exact(Math.abs(radius - (28 - d))) > 3 && ![...before, ...all].some((p) => p.text.includes("concentric"))) {
        all.push({
          id: "D11",
          text: "a box " + int(d) + " pt from the edge has a corner of " + n1(radius) + '. Use cornerRadius: "concentric"'
        });
      }
    }
    node.children.forEach((child, index) => radii(child, path + "." + index));
  })(tree, "0");
  const extent = (start) => Object.entries(layout.marks).reduce((part, [path, frame]) => path === start || path.startsWith(start + ".") ? join(part, frame) : part, undefined);
  (function tables(node, path) {
    const rows = node.children.map((child, offset) => ({ child, offset })).filter((r) => r.child.type === "HStack" && extent(path + "." + r.offset));
    const shape = rows[0]?.child.children.map((c) => c.type);
    if ((node.type === "VStack" || node.type === "List") && rows.length > 1 && shape.length > 1 && !rows.every((r) => r.child.children.every((c) => c.type === "Text" && c.props.font >= 17)) && rows.every((r) => r.child.children.map((c) => c.type).join() === shape.join()) && !all.some((p) => p.id === "D12 rows")) {
      for (let column = 0;column < shape.length; column++) {
        const parts = rows.map((r) => extent(path + "." + r.offset + "." + column)).filter(Boolean);
        if (parts.length !== rows.length)
          continue;
        const starts = parts.map((f) => f[0]), ends = parts.map((f) => f[0] + f[2]);
        if (!(exact(Math.max(...starts) - Math.min(...starts)) > 1.5 && exact(Math.max(...ends) - Math.min(...ends)) > 1.5))
          continue;
        all.push({
          id: "D12 rows",
          text: "rows of one kind are out of line: part " + (column + 1) + " starts at x " + starts.map(int).join(", ") + '. `maxWidth: "infinity"` centers what is narrower: add `frameAlign: "leading"`'
        });
        break;
      }
    }
    node.children.forEach((child, index) => tables(child, path + "." + index));
  })(tree, "0");
  if (tree.type === "VStack") {
    const starts = [];
    tree.children.forEach((_, index) => {
      const part = extent("0." + index);
      if (!part || Math.abs(part[0] + part[2] / 2 - W / 2) < 1.5 && part[0] > room[0] + 1.5)
        return;
      if (!starts.some((x) => exact(Math.abs(x - part[0])) <= 1.5))
        starts.push(part[0]);
    });
    if (starts.length > 2)
      all.push({
        id: "D12",
        text: "the parts start at x " + [...starts].sort((a, b) => a - b).map(int).join(", ") + ". One left edge for all"
      });
  }
  return all;
}

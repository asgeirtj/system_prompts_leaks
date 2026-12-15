import { CORNER } from '../android.mjs';
import { exact, n1, quote } from './values.mjs';
import { ROOM } from './limits.mjs';
import { isIn, nodeAt } from './node.mjs';
import { boxOf, isBackdrop, join, meet } from './paint.mjs';

export const LINE_LIMITS = { small: 7, wide: 9, tall: 12, large: 16 };

export const DESIGN = {
  pieces: 6,
  controls: 2,
  textFromEdge: 16,
  textLeast: 12,
  concentricWithin: 12,
  fill: 0.6,
  emptyBand: 0.3,
  emptyArea: 0.25,
  emptySide: 0.45,
  emptySideOnTablets: 0.33,
  softs: 2,
  shapes: 250,
  smallText: 4.5,
  largeText: 3,
  smallBelow: 18,
  smallBelowBold: 14,
};

export function designInLayout(tree, facts, layout, room, family) {
  const all = [],
    [W, H] = layout.size,
    int = x => Math.trunc(exact(x));
  const behind = new Set(layout.paint.filter(op => isBackdrop(op, layout.size) && !layout.controls.some(c => isIn(op.path, c.path))).map(op => op.path)),
    parts = layout.paint.filter(op => op.style && op.opacity >= 0.1 && behind.has(op.path) && !isBackdrop(op, layout.size)).map(boxOf),
    frames = [...Object.keys(layout.marks).filter(path => !behind.has(path)).map(path => layout.marks[path]), ...parts.map(([x0, y0, x1, y1]) => [x0, y0, x1 - x0, y1 - y0])],
    box = meet(frames.reduce(join, undefined), room);
  if (box && (exact(box[2] - room[2] * DESIGN.fill) < 0 || exact(box[3] - room[3] * DESIGN.fill) < 0)) {
    all.push({
      id: 'D9',
      text:
        'the content fills ' +
        int((box[2] / room[2]) * 100) +
        '% of the width and ' +
        int((box[3] / room[3]) * 100) +
        '% of the height. Use the room: at least ' +
        DESIGN.fill * 100 +
        '% of each',
    });
  }
  const strips = new Map();
  for (const t of facts.texts)
    if (!t.inList && t.frame) {
      const key = Math.round(t.frame[1]) + ' ' + t.size;
      strips.set(key, [...(strips.get(key) ?? []), t]);
    }
  const inStrip = new Set([...strips.values()].filter(list => list.length >= 2).flatMap(list => list.slice(1)));
  const lines = facts.texts.filter(t => !t.inList && !inStrip.has(t)).reduce((sum, t) => sum + t.lines, 0);
  if (LINE_LIMITS[family] !== undefined && lines > LINE_LIMITS[family])
    all.push({ id: 'D9 lines', text: lines + ' lines of text outside a list in ' + family + '. At most ' + LINE_LIMITS[family] });
  const edge = f => exact(Math.min(f[0], f[1], W - f[0] - f[2], H - f[1] - f[3]));
  const nearText = facts.texts.find(
    t => !t.inControl && !t.inList && edge(t.frame) < (t.size >= 30 ? ROOM.edge : DESIGN.textLeast) - 0.5 && Number.isFinite(edge(t.frame)),
  );
  if (nearText)
    all.push({
      id: 'D11',
      text:
        quote(nearText.text, 24) +
        ' is ' +
        int(edge(nearText.frame)) +
        ' dp from the ' + ['left', 'top', 'right', 'bottom'][[0, 1, 2, 3].find(i => exact(i < 2 ? nearText.frame[i] : [W, H][i - 2] - nearText.frame[i - 2] - nearText.frame[i]) === edge(nearText.frame))] + ' edge. Loose text keeps ' +
        DESIGN.textFromEdge,
    });
  for (const op of layout.paint) {
    if (op.op !== 'fill' || op.shape !== 'rrect' || nodeAt(tree, op.path).type === 'Canvas' || isIn(op.path, layout.listPath)) continue;
    const [x0, y0, x1, y1] = boxOf(op),
      d = edge([x0, y0, x1 - x0, y1 - y0]);
    if (!(d > 0.5 && d <= DESIGN.concentricWithin && Math.abs(op.radius - (CORNER - d)) > 5)) continue;
    all.push({ id: 'D11', text: 'a box ' + int(d) + ' dp from the edge has a corner of ' + n1(op.radius) + '. Use WidgetCornerShape' });
    break;
  }
  const extent = start =>
    Object.entries(layout.marks).reduce(
      (part, [path, frame]) => (isIn(path, start) ? join(part, frame) : part),
      undefined,
    );
  (function tables(node, path) {
    const rows = node.children
      .map((child, offset) => ({ child, offset }))
      .filter(r => r.child.type === 'Row' && extent(path + '.' + r.offset));
    const shape = rows[0]?.child.children.map(c => c.type);
    if (
      (node.type === 'Column' || (node.type === 'LazyColumn' && !node.props.columns)) &&
      rows.length > 1 &&
      shape.length > 1 &&
      !rows.every(r => r.child.children.every(c => c.type === 'Text' && (c.props.fontSize ?? c.props.style?.fontSize) >= 17)) &&
      rows.every(r => r.child.children.map(c => c.type).join() === shape.join()) &&
      !all.some(p => p.id === 'D12 rows')
    ) {
      for (let column = 0; column < shape.length; column++) {
        const parts = rows.map(r => extent(path + '.' + r.offset + '.' + column)).filter(Boolean);
        if (parts.length !== rows.length) continue;
        const starts = parts.map(f => f[0]),
          ends = parts.map(f => f[0] + f[2]);
        if (!(exact(Math.max(...starts) - Math.min(...starts)) > 1.5 && exact(Math.max(...ends) - Math.min(...ends)) > 1.5)) continue;
        all.push({
          id: 'D12 rows',
          text:
            'rows of one kind are out of line: part ' +
            (column + 1) +
            ' starts at x ' +
            starts.map(int).join(', ') +
            '. Give it and the parts before it a set `width` or `weight`, and the same alignment',
        });
        break;
      }
    }
    node.children.forEach((child, index) => tables(child, path + '.' + index));
  })(tree, '0');
  let top = '0';
  while (nodeAt(tree, top).type === 'Box' && nodeAt(tree, top).children.length === 1) top += '.0';
  if (nodeAt(tree, top).type === 'Column') {
    const starts = [];
    nodeAt(tree, top).children.forEach((_, index) => {
      const part = extent(top + '.' + index);
      if (!part || (Math.abs(part[0] + part[2] / 2 - W / 2) < 1.5 && part[0] > room[0] + 1.5)) return;
      if (!starts.some(x => exact(Math.abs(x - part[0])) <= 1.5)) starts.push(part[0]);
    });
    if (starts.length > 2)
      all.push({
        id: 'D12',
        text:
          'the parts start at x ' +
          [...starts]
            .sort((a, b) => a - b)
            .map(int)
            .join(', ') +
          '. One edge for words and one for plates',
      });
  }
  return all;
}

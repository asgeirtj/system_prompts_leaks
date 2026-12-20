import { reachOf } from '../picture.mjs';
import { color, isShade } from './colors.mjs';

export function placed(t = [1, 0, 0, 1, 0, 0], [x0, y0, x1, y1]) {
  const xs = [],
    ys = [];
  for (const [a, b] of [
    [x0, y0],
    [x1, y0],
    [x0, y1],
    [x1, y1],
  ]) {
    xs.push(t[0] * a + t[2] * b + t[4]);
    ys.push(t[1] * a + t[3] * b + t[5]);
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

export const strength = op => (isShade(op.style) ? 1 : color(op.style ?? '#000000').a) * (op.opacity ?? 1);

const letters = new WeakMap();
export function lettersOf(op) {
  if (!letters.has(op))
    letters.set(
      op,
      op.lines
        .filter(line => line.text.trim())
        .map(({ x, y, width, text }) => {
          const size = op.font.size,
            [up, down] = reachOf(text.replace(/[,;]/g, '.'), size),
            side = Math.min(size * 0.05, width / 4);
          return placed(op.t, [x + side, y - size * up, x + width - side, y + size * down]);
        }),
    );
  return letters.get(op);
}

export const boxOf = op => placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]]);

export const shownBox = op => boxOf(op).map((side, i) => (i < 2 ? Math.max(side - (op.lineWidth ?? 0) / 2, op.room[i]) : Math.min(side + (op.lineWidth ?? 0) / 2, op.room[i])));

export const wordsOf = op => op.lines.map(line => line.text).join(' ');

export const shared = (a, b) =>
  Math.max(Math.min(a[2], b[2]) - Math.max(a[0], b[0]), 0) * Math.max(Math.min(a[3], b[3]) - Math.max(a[1], b[1]), 0);

export const areaOf = b => Math.max(b[2] - b[0], 0) * Math.max(b[3] - b[1], 0);

export function isBackdrop(op, [W, H]) {
  if ((op.op !== 'fill' && op.op !== 'stroke') || op.isPicture || op.parts || op.lineWidth > 5 || (op.shape === 'path' && strength(op) > 0.25)) return false;
  const [x0, y0, x1, y1] = boxOf(op),
    [left, top, right, foot] = op.room;
  return Math.min(x1, right, W) - Math.max(x0, left, 0) >= W * 0.9 && Math.min(y1, foot, H) - Math.max(y0, top, 0) >= H * 0.9;
}

export const isScene = layout =>
  (layout?.paint ?? []).some(
    op =>
      op.op === 'fill' &&
      op.shape === 'path' &&
      Array.isArray(op.local) &&
      (op.local[2] >= layout.size[0] * 0.95 || op.local[2] * op.local[3] >= 0.3 * layout.size[0] * layout.size[1]),
  );

export const join = (a, b) =>
  !a
    ? b
    : !b
      ? a
      : [
          Math.min(a[0], b[0]),
          Math.min(a[1], b[1]),
          Math.max(a[0] + a[2], b[0] + b[2]) - Math.min(a[0], b[0]),
          Math.max(a[1] + a[3], b[1] + b[3]) - Math.min(a[1], b[1]),
        ];

export function meet(a, b) {
  if (!a || !b) return undefined;
  const x = Math.max(a[0], b[0]),
    y = Math.max(a[1], b[1]),
    r = Math.min(a[0] + a[2], b[0] + b[2]),
    t = Math.min(a[1] + a[3], b[1] + b[3]);
  return r < x || t < y ? undefined : [x, y, r - x, t - y];
}

import { chars, held, isObject } from './checker/values.mjs';
import { color } from './checker/colors.mjs';

const SAME = [1, 0, 0, 1, 0, 0];
const mix = (a, b, f) => ({ r: a.r + (b.r - a.r) * f, g: a.g + (b.g - a.g) * f, b: a.b + (b.b - a.b) * f, a: a.a + (b.a - a.a) * f });

function along(points, length, at) {
  const steps = held(Math.ceil(length / 3), 2, 48);
  for (let i = 1; i <= steps; i++) points.push(at(i / steps));
}
const far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function arc(points, cx, cy, rx, ry, from, to) {
  const steps = held(Math.ceil((Math.abs(to - from) / Math.PI) * Math.sqrt(Math.max(rx, ry)) * 4), 2, 400);
  for (let i = 0; i <= steps; i++) {
    const a = from + ((to - from) * i) / steps;
    points.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
}
function cubic(points, a, b, c, to) {
  along(points, far(a, b) + far(b, c) + far(c, to), t =>
    [0, 1].map(k => (1 - t) ** 3 * a[k] + 3 * t * (1 - t) ** 2 * b[k] + 3 * t * t * (1 - t) * c[k] + t ** 3 * to[k]),
  );
}

function drawn(steps) {
  const all = [];
  let piece;
  for (const [letter, ...n] of steps) {
    if (letter === 'Z') {
      if (piece) piece.isClosed = true;
      continue;
    }
    const points = [];
    if (letter === 'A') arc(points, n[0], n[1], n[2], n[3], (n[4] * Math.PI) / 180, ((n[4] + n[5]) * Math.PI) / 180);
    if (letter === 'M' || !piece || piece.isClosed)
      all.push((piece = { points: [letter === 'M' ? n : piece ? piece.points[0] : (points[0] ?? [0, 0])], isClosed: false }));
    const a = piece.points.at(-1),
      [b, c, to] = [n.slice(0, 2), n.slice(2, 4), n.slice(-2)];
    if (letter === 'L') piece.points.push(to);
    else if (letter === 'Q')
      along(piece.points, far(a, b) + far(b, to), t => [0, 1].map(k => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * to[k]));
    else if (letter === 'C') cubic(piece.points, a, b, c, to);
    piece.points.push(...points);
  }
  return all;
}

export function pieces({ shape, local: [x, y, w, h], steps, radius = 0, corners }) {
  if (steps) return drawn(steps);
  const points = [];
  if (shape === 'circle' || shape === 'ellipse') {
    arc(points, x + w / 2, y + h / 2, w / 2, h / 2, 0, 2 * Math.PI);
    points.pop();
  } else
    [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]].forEach(([cx, cy, sx, sy], i) => {
      const r = corners?.[i] ?? radius;
      if (r > 0.05) arc(points, cx + sx * r, cy + sy * r, r, r, ((i + 2) * Math.PI) / 2, ((i + 3) * Math.PI) / 2);
      else points.push([cx, cy]);
    });
  return [{ points, isClosed: true }];
}
const boxed = (shape, local) => pieces({ shape, local });

function cut(lines, from, to) {
  const out = [];
  let done = 0;
  for (const { points, isClosed } of lines) {
    const list = isClosed ? [...points, points[0]] : points;
    let piece;
    for (let i = 0; i + 1 < list.length && done < to; i++) {
      const [a, b] = [list[i], list[i + 1]],
        length = far(a, b),
        at = s => [a[0] + ((b[0] - a[0]) * (s - done)) / length, a[1] + ((b[1] - a[1]) * (s - done)) / length];
      if (length > 0 && done + length > from) {
        if (!piece) out.push((piece = { points: [at(Math.max(from, done))], isClosed: false }));
        piece.points.push(at(Math.min(to, done + length)));
      }
      done += length;
    }
  }
  return out;
}
const lengthOf = lines =>
  lines.reduce(
    (sum, { points, isClosed }) =>
      sum + points.reduce((s, p, i) => s + (i + 1 < points.length ? far(p, points[i + 1]) : isClosed ? far(p, points[0]) : 0), 0),
    0,
  );
export function trimmed(lines, trim) {
  if (!trim || (trim[0] <= 0 && trim[1] >= 1)) return lines;
  const all = lengthOf(lines);
  return trim[0] < trim[1] ? cut(lines, trim[0] * all, trim[1] * all) : [];
}
function dashed(lines, dash) {
  const out = [];
  for (const line of lines) {
    const all = lengthOf([line]);
    for (let s = 0, i = 0; s < all && out.length < 600; s += dash[i % dash.length], i++)
      if (i % 2 === 0) out.push(...cut([line], s, s + Math.max(dash[i % dash.length], 0.01)));
  }
  return out;
}
function stroked(lines, width, cap) {
  const half = width / 2,
    out = [],
    add = points => {
      let area = 0;
      for (let i = 0; i < points.length; i++) {
        const [a, b] = [points[i], points[(i + 1) % points.length]];
        area += a[0] * b[1] - b[0] * a[1];
      }
      out.push({ points: area < 0 ? points.reverse() : points });
    },
    disc = p => out.push(boxed('circle', [p[0] - half, p[1] - half, width, width])[0]);
  for (const line of lines) {
    const list = line.points.filter((p, i) => !i || far(p, line.points[i - 1]) > 1e-6),
      isClosed = line.isClosed && list.length > 2;
    if (isClosed && far(list[0], list.at(-1)) > 1e-6) list.push(list[0]);
    if (list.length < 2) {
      if (cap === 'round' && line.points.length > 1) disc(list[0]);
      continue;
    }
    const normals = [];
    for (let i = 0; i + 1 < list.length; i++) {
      const length = far(list[i], list[i + 1]),
        dx = ((list[i + 1][0] - list[i][0]) / length) * half,
        dy = ((list[i + 1][1] - list[i][1]) / length) * half,
        head = cap === 'square' && !isClosed && i === 0 ? 1 : 0,
        tail = cap === 'square' && !isClosed && i + 2 === list.length ? 1 : 0,
        a = [list[i][0] - dx * head, list[i][1] - dy * head],
        b = [list[i + 1][0] + dx * tail, list[i + 1][1] + dy * tail];
      normals.push([-dy, dx]);
      add([
        [a[0] - dy, a[1] + dx],
        [b[0] - dy, b[1] + dx],
        [b[0] + dy, b[1] - dx],
        [a[0] + dy, a[1] - dx],
      ]);
    }
    for (let i = isClosed ? 0 : 1; i + 1 < list.length; i++) {
      const p = list[i],
        a = normals.at(i - 1),
        b = normals[i],
        cross = a[0] * b[1] - a[1] * b[0],
        cos = (a[0] * b[0] + a[1] * b[1]) / (half * half);
      if (Math.abs(cross) < 1e-9 && cos > 0) continue;
      if (cap === 'round' && cos < 0.95) {
        disc(p);
        continue;
      }
      const s = cross > 0 ? -1 : 1,
        tip = 1 + cos > 1 / 8 ? [[p[0] + (s * (a[0] + b[0])) / (1 + cos), p[1] + (s * (a[1] + b[1])) / (1 + cos)]] : [];
      add([p, [p[0] + s * a[0], p[1] + s * a[1]], ...tip, [p[0] + s * b[0], p[1] + s * b[1]]]);
    }
    if (cap === 'round' && !isClosed) {
      disc(list[0]);
      disc(list.at(-1));
    }
  }
  return out;
}

function rampAt({ list, at }, k) {
  if (!(k > at[0])) return list[0];
  let [i, end] = [1, list.length];
  while (i < end) {
    const middle = (i + end) >> 1;
    if (at[middle] < k) i = middle + 1;
    else end = middle;
  }
  return i === list.length ? list[i - 1] : mix(list[i - 1], list[i], (k - at[i - 1]) / (at[i] - at[i - 1] || 1));
}
function shader(style) {
  if (!isObject(style)) return { flat: color(style) };
  const list = (style.linear ?? style.radial ?? style.sweep ?? style.mesh).map(color),
    [a, b, c, d] = style.place,
    ramp = { list, at: style.at };
  if (style.linear) return (x, y) => rampAt(ramp, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1));
  if (style.radial) return (x, y) => rampAt(ramp, Math.hypot(x - a, y - b) / (c || 1));
  if (style.sweep) return (x, y) => rampAt(ramp, (Math.atan2(y - b, x - a) / (2 * Math.PI) + 1) % 1);
  const across = style.columns,
    cell = (k, count) => [Math.min(Math.floor(held(k, 0, 1) * (count - 1)), count - 2), held(k, 0, 1) * (count - 1)];
  return (x, y) => {
    const [[left, u], [top, v]] = [cell((x - a) / c, across), cell((y - b) / d, list.length / across)],
      row = at => mix(list[at * across + left], list[at * across + left + 1], u - left);
    return mix(row(top), row(top + 1), v - top);
  };
}
export function inside(shape, x, y, w, h, radius) {
  if (x < 0 || y < 0 || x > w || y > h) return false;
  if (shape === 'rect') return true;
  if (shape === 'circle') {
    const r = Math.min(w, h) / 2;
    return Math.hypot(x - w / 2, y - h / 2) <= r;
  }
  if (shape === 'ellipse') return Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2)) <= 1;
  const r = Math.min(shape === 'capsule' ? Infinity : (radius ?? 0), w / 2, h / 2);
  const dx = Math.max(r - x, x - (w - r), 0),
    dy = Math.max(r - y, y - (h - r), 0);
  return dx * dx + dy * dy <= r * r;
}
const invert = t => {
  const d = t[0] * t[3] - t[1] * t[2];
  return [t[3] / d, -t[1] / d, -t[2] / d, t[0] / d, (t[2] * t[5] - t[3] * t[4]) / d, (t[1] * t[4] - t[0] * t[5]) / d];
};

const JOINS = '\u0620\u0622-\u064A\u066E-\u06D3\u06FA-\u06FF',
  arabic = (always, atEnd, more = '') => new RegExp('[' + always + ']|[' + atEnd + '](?![\u064B-\u065F]*[' + JOINS + '])' + more);
const SHORT = 'acemnorsuvwxzgpqyавг-еж-ик-ух-яαγεηι-κμ-νο-ω',
  UP = [
    [/[\u0E31\u0E34-\u0E37][\u0E47-\u0E4E]/, 1.1],
    [/\p{Lu}[\u0300-\u0315]|[\u0E42-\u0E44]/u, 0.93],
    [/[\u0901\u0902\u093F\u0940\u0945-\u094C\u0E31\u0E34-\u0E37\u0E47-\u0E4E\u2500-\u259F]/, 0.88],
    [/[$★\u05DC\u1100-\u11FF\u2E80-\uD7FF\uF900-\uFFEF]/, 0.8],
    [new RegExp('[^\\s' + SHORT + '+<>=:;×±.,…_~·•\\-–—\\u0323-\\u0333\\u0590-\\u05FF\\u0900-\\u0E7F]'), 0.73],
    [/[\u0900-\u0DFF]/, 0.66],
    [/[\u0590-\u05FF\u0E00-\u0E7F]/, 0.59],
    [/[^\s.,…_~·•\-–—]/, 0.53],
    [/[~·•\-–—]/, 0.38],
  ],
  DOWN = [
    [/[\u0941-\u0944\u094D\u0E38-\u0E3A\u2500-\u259F]/, 0.3],
    [arabic('\u064D\u0693-\u0696\u06E6\u06EA\u06ED\u06FE', '\u0645\u06B8\u06B9\u06BC\u06D0\u06D1'), 0.29],
    [
      arabic(
        '\u060F\u063C\u0655\u0656\u065F\u0673\u067B\u067E\u0680\u0684\u0686\u0687\u069B\u069C\u06A5\u06AE\u06B3\u06B8\u06BD\u06BF\u06C1\u06D0\u06D1\u06E3\u06FD',
        '\u062C-\u062E\u0639\u063A\u064A\u0681-\u0685\u06A0\u06FC',
      ),
      0.24,
    ],
    [/[\u0323-\u0333]/, 0.22],
    [/[gjpqy,;()[\]{}/\\|_друфцщДЦЩβγζημξρςφχψךןףץק\u2800-\u28FF]/, 0.18],
    [
      arabic(
        '\u060D\u061A\u061D\u0620\u0628\u062C\u0631\u0632\u063D-\u063F\u0648\u0650\u065C\u066B\u066C\u066F\u0676\u0677\u067C\u0683\u0689-\u068B\u068D' +
          '\u0691\u0692\u0697-\u069A\u069D\u06A2\u06A3\u06B2\u06B9\u06BC\u06C4-\u06CF\u06D2\u06DE\u06EF\u06FA-\u06FC',
        '\u0633-\u0636\u0642\u0644\u0646\u0649\u0678\u069E\u06A7\u06A8\u06B5-\u06B7\u06BA\u06BB\u06BE',
        '|\u064A(?!\u0654)|[' + JOINS + ']\u0647[' + JOINS + ']',
      ),
      0.16,
    ],
    [/[@Q$\u1100-\u11FF\u2E80-\uD7FF\uF900-\uFFEF]/, 0.1],
    [/[^\s"'*^°’‘“”™²³¹~·•\-–—=]/, 0.01],
    [/[~·•\-–—=]/, -0.2],
  ];
const EMOJI = /\p{Emoji_Presentation}|\p{Emoji}\uFE0F/u,
  FLAG = /\p{RI}{2}|🏴[\u{E0020}-\u{E007F}]+|🏳\uFE0F?\u200D./gu;
const EMOJI_TONE = '#B88F59',
  EMOJI_SIDE = 0.8;
export function reachOf(text, size = 16) {
  const rest = text.replace(FLAG, ''),
    plain = rest
      .normalize('NFD')
      .replace(/[\uD840-\uD8BF]./g, '字')
      .replace(/[\uD83C-\uD83E]./g, 'x'),
    up = UP.find(([fits]) => fits.test(plain))?.[1] ?? 0.14,
    down = DOWN.find(([fits]) => fits.test(plain))?.[1] ?? -0.38;
  const small = held((24 - size) / 8, 0, 1);
  if (EMOJI.test(rest)) return [Math.max(up, 0.85 + 0.12 * small), Math.max(down, 0.15 + 0.11 * small)];
  return rest === text ? [up, down] : [Math.max(up, 0.67 + 0.09 * small), Math.max(down, 0.07 * small - 0.04)];
}
const TALL = new RegExp('[^\\s.,' + SHORT + ']', 'g');
const INK = [0.1, 0.15, 0.25, 0.31, 0.37, 0.41, 0.46, 0.53, 0.58];
const COVER = { low: 1, high: 0.8, symbol: 0.24, solid: 0.66 };

function apart(line, size) {
  const runs = [];
  for (const c of chars(line.text.slice(0, 2000))) {
    const isEmoji = EMOJI.test(c);
    if (isEmoji || !runs.length || runs.at(-1).isEmoji) runs.push({ text: c, isEmoji });
    else runs.at(-1).text += c;
  }
  const letters = runs.reduce((all, run) => all + (run.isEmoji ? 0 : run.text.length), 0),
    count = runs.filter(run => run.isEmoji).length,
    room = letters ? Math.min(size * 1.25, line.width / count) : line.width / count;
  let x = line.x;
  return runs.map(run => {
    const width = run.isEmoji ? room : (run.text.length * (line.width - room * count)) / letters;
    x += width;
    return { ...run, x: x - width, y: line.y, width };
  });
}

function inGroups(paint, open, close, draw) {
  let now = [];
  for (const op of paint) {
    const next = op.fx ?? [];
    let same = 0;
    while (same < now.length && now[same] === next[same]) same++;
    for (let i = now.length; i > same; i--) close();
    for (let i = same; i < next.length; i++) open(next[i]);
    now = next;
    draw(op);
  }
  now.forEach(close);
}
function blurred(px, count, sigma, step, next, [first, last], [from, to]) {
  const r = Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2),
    n = last - first + 1;
  if (r < 1) return;
  let [a, b] = [new Float64Array(n), new Float64Array(n)];
  for (let j = from; j <= to; j++)
    for (let k = 0; k < count; k++) {
      const base = (j * next + first * step) * count + k;
      for (let i = 0; i < n; i++) a[i] = px[base + i * step * count];
      for (let pass = 0; pass < 3; pass++) {
        let sum = 0;
        for (let i = 0; i < Math.min(r, n); i++) sum += a[i];
        for (let i = 0; i < n; i++) {
          if (i + r < n) sum += a[i + r];
          if (i > r) sum -= a[i - r - 1];
          b[i] = sum / (2 * r + 1);
        }
        [a, b] = [b, a];
      }
      for (let i = 0; i < n; i++) px[base + i * step * count] = a[i];
    }
}

export function raster(m, side = 48, sub = 3, wanted) {
  const n = side * sub,
    [W, H] = m.size;
  const blank = count => ({ px: new Float32Array(n * n * count), left: n, top: n, right: -1, foot: -1 }),
    grow = (one, left, top, right, foot) => {
      one.left = Math.max(Math.min(one.left, left), 0);
      one.top = Math.max(Math.min(one.top, top), 0);
      one.right = Math.min(Math.max(one.right, right), n - 1);
      one.foot = Math.min(Math.max(one.foot, foot), n - 1);
    };
  let layer = blank(4),
    mask;
  const layers = [],
    masks = [];
  const isOut = (i, j) =>
    (mask !== undefined && !mask[j * n + i]) ||
    (wanted !== undefined && !layers.length && !wanted[((j / sub) | 0) * side + ((i / sub) | 0)]);
  const counts = wanted && new Int32Array((side + 1) ** 2);
  if (wanted)
    for (let j = 0; j < side; j++)
      for (let i = 0, row = 0; i < side; i++)
        counts[(j + 1) * (side + 1) + i + 1] = counts[j * (side + 1) + i + 1] + (row += wanted[j * side + i]);
  const isIdle = (t, [x, y, w, h], pad) => {
    if (!wanted || layers.length || t[1] || t[2]) return false;
    const cells = (a, b, length) => [
        held(Math.floor((Math.min(a, b) / length) * side), 0, side),
        held(Math.ceil((Math.max(a, b) / length) * side), 0, side),
      ],
      [i0, i1] = cells(t[0] * (x - pad) + t[4], t[0] * (x + w + pad) + t[4], W),
      [j0, j1] = cells(t[3] * (y - pad) + t[5], t[3] * (y + h + pad) + t[5], H);
    return counts[j1 * (side + 1) + i1] - counts[j0 * (side + 1) + i1] - counts[j1 * (side + 1) + i0] + counts[j0 * (side + 1) + i0] === 0;
  };
  const isRowIdle = j =>
    wanted !== undefined &&
    !layers.length &&
    counts[(((j / sub) | 0) + 2) * (side + 1) - 1] === counts[(((j / sub) | 0) + 1) * (side + 1) - 1];
  const blend = (i, c, alpha) => {
    const a = c.a * alpha,
      px = layer.px;
    px[i] += c.r * a - px[i] * a;
    px[i + 1] += c.g * a - px[i + 1] * a;
    px[i + 2] += c.b * a - px[i + 2] * a;
    px[i + 3] += a - px[i + 3] * a;
  };
  const turns = new Int32Array(n * (n + 1));
  const scan = (polygons, t, run) => {
    const [a, b, c, d, e, f] = [(t[0] / W) * n, (t[1] / H) * n, (t[2] / W) * n, (t[3] / H) * n, (t[4] / W) * n - 0.5, (t[5] / H) * n - 0.5];
    let [left, top, right, foot] = [n, n, -1, -1];
    for (const { points } of polygons) {
      const last = points.at(-1) ?? [0, 0];
      let ax = a * last[0] + c * last[1] + e,
        ay = b * last[0] + d * last[1] + f;
      for (const p of points) {
        const bx = a * p[0] + c * p[1] + e,
          by = b * p[0] + d * p[1] + f,
          j0 = Math.max(Math.ceil(Math.min(ay, by)), 0),
          j1 = Math.min(Math.ceil(Math.max(ay, by)) - 1, n - 1);
        if (j0 <= j1) {
          const slope = (bx - ax) / (by - ay),
            turn = by > ay ? 1 : -1;
          for (let j = j0; j <= j1; j++) {
            const i = held(Math.ceil(ax + (j - ay) * slope), 0, n);
            turns[j * (n + 1) + i] += turn;
            if (i < left) left = i;
            if (i > right) right = i;
          }
          if (j0 < top) top = j0;
          if (j1 > foot) foot = j1;
        }
        ax = bx;
        ay = by;
      }
    }
    grow(layer, left, top, right - 1, foot);
    for (let j = top; j <= foot; j++)
      for (let i = left, at = j * (n + 1) + left, sum = 0, from = 0; i <= right; i++, at++) {
        const turn = turns[at];
        if (!turn) continue;
        turns[at] = 0;
        if (!sum) from = i;
        sum += turn;
        if (!sum) run(j, from, i - 1);
      }
  };
  const each = (t, polygons, test) => {
    const back = invert(t);
    scan(polygons, t, (j, from, to) => {
      if (isRowIdle(j)) return;
      const Y = ((j + 0.5) / n) * H;
      for (let i = from; i <= to; i++) {
        if (isOut(i, j)) continue;
        const X = ((i + 0.5) / n) * W;
        test(back[0] * X + back[2] * Y + back[4], back[1] * X + back[3] * Y + back[5], (j * n + i) * 4);
      }
    });
  };
  const area = (t, polygons, style, alpha) => {
    const paint = shader(style);
    if (!paint.flat) return each(t, polygons, (x, y, i) => blend(i, paint(x, y), alpha));
    const { r, g, b } = paint.flat,
      a = paint.flat.a * alpha,
      rest = 1 - a;
    if (a > 0)
      scan(polygons, t, (j, from, to) => {
        if (isRowIdle(j)) return;
        const px = layer.px,
          isFree = !mask && (!wanted || layers.length);
        for (let i = from, at = (j * n + from) * 4; i <= to; i++, at += 4)
          if (isFree || !isOut(i, j)) {
            px[at] = r * a + px[at] * rest;
            px[at + 1] = g * a + px[at + 1] * rest;
            px[at + 2] = b * a + px[at + 2] * rest;
            px[at + 3] = a + px[at + 3] * rest;
          }
      });
  };
  const drawPart = (op, t, alpha) => {
    if (op.op === 'clip') {
      const next = new Uint8Array(n * n),
        last = mask;
      scan(pieces(op), t, (j, from, to) => {
        for (let i = j * n + from; i <= j * n + to; i++) next[i] = last ? last[i] : 1;
      });
      masks.push(mask);
      mask = next;
    } else if (op.op === 'unclip') mask = masks.pop();
    else if (op.shape && !op.steps && isIdle(t, op.local, op.lineWidth ?? 0)) return;
    else if (op.op === 'fill') area(t, pieces(op), op.style, alpha);
    else if (op.op === 'stroke') {
      const lines = trimmed(pieces(op), op.cut);
      area(t, stroked(op.dash?.length ? dashed(lines, op.dash) : lines, op.lineWidth, op.cap), op.style, alpha);
    } else if (op.op === 'text') {
      const paint = shader(op.style),
        c = paint.flat ?? paint(op.local[0] + op.local[2] / 2, op.local[1] + op.local[3] / 2),
        ink = INK[held(Math.round(op.font.weight / 100) - 1, 0, 8)],
        { size } = op.font,
        pitch = size * 0.3;
      const runs = line => (EMOJI.test(line.text) ? apart(line, size) : [line]);
      for (const line of op.lines.flatMap(runs)) {
        if (!line.text.trim()) continue;
        const text = line.text.slice(0, 400),
          [up, down] = reachOf(text, size);
        if (line.isEmoji) {
          const [w, h] = [line.width, size * (up + down)],
            inset = (1 - EMOJI_SIDE) / 2,
            box = [line.x + w * inset, line.y - size * up + h * inset, w * EMOJI_SIDE, h * EMOJI_SIDE];
          area(t, boxed('ellipse', box), EMOJI_TONE, alpha);
          continue;
        }
        const tails = /[\u0600-\u1DFF\u2500-\uFFFF]/.test(text) ? 0.06 : 0.02,
          box = [line.x, line.y - size * up, line.width, size * (up + Math.min(down, tails))],
          high = (COVER.high * (text.match(TALL)?.length ?? 0)) / Math.max(text.replace(/\s/g, '').length, 1);
        each(t, boxed('rect', box), (x, y, i) => {
          if (((x - box[0]) / pitch) % 1 < ink * (y - box[1] < size * (up - 0.53) ? high : COVER.low)) blend(i, c, alpha);
        });
      }
    } else if (op.op === 'symbol') {
      const [x, y, w, h] = op.local,
        isSolid = /Filled$/.test(op.name),
        k = isSolid ? COVER.solid : 0.8,
        ink = isSolid ? 1 : COVER.symbol * (op.isBold ? 1.25 : 1);
      area(
        t,
        boxed(isSolid ? 'ellipse' : 'rect', [x + (w * (1 - k)) / 2, y + (h * (1 - k)) / 2, w * k, h * k]),
        op.style,
        alpha * ink,
      );
    }
  };
  const soft = (one, count, sigma) => {
    const [sx, sy] = [(sigma * n) / W, (sigma * n) / H],
      { top, foot } = one;
    grow(one, one.left - Math.ceil(3 * sx), top - Math.ceil(3 * sy), one.right + Math.ceil(3 * sx), foot + Math.ceil(3 * sy));
    blurred(one.px, count, sx, 1, n, [one.left, one.right], [top, foot]);
    blurred(one.px, count, sy, n, 1, [one.top, one.foot], [one.left, one.right]);
  };
  const open = fx => {
    layers.push({ under: layer, outer: mask, fx });
    layer = blank(4);
    mask = undefined;
  };
  const close = () => {
    const group = layer,
      { under, outer, fx } = layers.pop(),
      { blur, shadow } = fx;
    mask = outer;
    layer = under;
    if (group.top > group.foot || group.left > group.right) return;
    if (shadow) {
      const cast = { ...group, px: new Float64Array(n * n) },
        dx = Math.round((shadow.x / W) * n),
        dy = Math.round((shadow.y / H) * n),
        { r, g, b, a } = color(shadow.color);
      for (let i = group.top * n; i < (group.foot + 1) * n; i++) cast.px[i] = group.px[i * 4 + 3];
      soft(cast, 1, shadow.radius);
      grow(group, cast.left + dx, cast.top + dy, cast.right + dx, cast.foot + dy);
      for (let j = Math.max(cast.top + dy, 0); j <= Math.min(cast.foot + dy, n - 1); j++)
        for (let i = Math.max(cast.left + dx, 0); i <= Math.min(cast.right + dx, n - 1); i++) {
          const at = (j * n + i) * 4,
            k = cast.px[(j - dy) * n + i - dx] * a * (1 - group.px[at + 3]);
          group.px[at] += r * k;
          group.px[at + 1] += g * k;
          group.px[at + 2] += b * k;
          group.px[at + 3] += k;
        }
    }
    if (blur) soft(group, 4, blur);
    grow(layer, group.left, group.top, group.right, group.foot);
    for (let j = group.top; j <= group.foot; j++)
      for (let i = group.left; i <= group.right; i++) {
        const at = (j * n + i) * 4,
          rest = 1 - group.px[at + 3];
        if (rest < 1 && !isOut(i, j)) for (let k = at; k < at + 4; k++) layer.px[k] = group.px[k] + layer.px[k] * rest;
      }
  };
  inGroups([...m.grounds, ...m.paint.flatMap(op => op.parts ?? op)], open, close, op => {
    const t = op.t ?? SAME;
    if (Math.abs(t[0] * t[3] - t[1] * t[2]) > 1e-12 || op.op === 'clip' || op.op === 'unclip') drawPart(op, t, op.opacity ?? 1);
  });
  const out = new Float64Array(side * side * 3),
    px = layer.px;
  for (let j = 0; j < n; j++)
    for (let i = isRowIdle(j) ? n : 0, from = j * n * 4; i < n; i++, from += 4) {
      const to = (((j / sub) | 0) * side + ((i / sub) | 0)) * 3;
      out[to] += px[from] / (sub * sub);
      out[to + 1] += px[from + 1] / (sub * sub);
      out[to + 2] += px[from + 2] / (sub * sub);
    }
  return out;
}

import { chars, dbl, finite, held, isObject, or, own, plotted, str } from "./checker/values.mjs";
import { color, luminance, over } from "./checker/contrast.mjs";
import { SWIFT } from "./checker/swift.mjs";
const POINTS = {
  center: [0.5, 0.5],
  leading: [0, 0.5],
  trailing: [1, 0.5],
  top: [0.5, 0],
  bottom: [0.5, 1],
  topLeading: [0, 0],
  topTrailing: [1, 0],
  bottomLeading: [0, 1],
  bottomTrailing: [1, 1]
};
const cornerOf = ([w, h]) => 0.17 * (h < 200 ? h : w > 2 * h ? h / 2.2 : w / 2.13);
const LEAST_CORNER = 10;
const SAME = [1, 0, 0, 1, 0, 0];
const PALETTE = ["blue", "orange", "green", "pink", "purple", "teal", "yellow"];
const toLinear = (x) => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4, toScreen = (x) => x <= 0.0031308 ? 12.92 * Math.max(x, 0) : 1.055 * Math.min(x, 1) ** (1 / 2.4) - 0.055;
function cones(c) {
  const [r, g, b] = [toLinear(c.r), toLinear(c.g), toLinear(c.b)];
  return [
    Math.cbrt(0.41222147 * r + 0.53633254 * g + 0.05144599 * b) * c.a,
    Math.cbrt(0.2119035 * r + 0.68069955 * g + 0.10739696 * b) * c.a,
    Math.cbrt(0.08830246 * r + 0.28171884 * g + 0.6299787 * b) * c.a,
    c.a
  ];
}
const between = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
function fromCones([l, m, s, a]) {
  [l, m, s] = [(l / (a || 1)) ** 3, (m / (a || 1)) ** 3, (s / (a || 1)) ** 3];
  return {
    r: toScreen(4.07674166 * l - 3.30771159 * m + 0.23096993 * s),
    g: toScreen(-1.268438 * l + 2.6097574 * m - 0.3413194 * s),
    b: toScreen(-0.00419609 * l - 0.70341861 * m + 1.7076147 * s),
    a
  };
}
const mix = (a, b, f) => ({ r: a.r + (b.r - a.r) * f, g: a.g + (b.g - a.g) * f, b: a.b + (b.b - a.b) * f, a: a.a + (b.a - a.a) * f });
const BLUR = 0.95, SHADOW = 1;

class Tone {
  constructor({ r, g, b, a }, k = 1) {
    Object.assign(this, { r, g, b, a: a * k });
  }
}
const faded = (c, k) => c && new Tone(c, k);
const tones = new WeakMap;
function toneBy(resolve, scheme) {
  if (!tones.has(resolve))
    tones.set(resolve, {});
  return tones.get(resolve)[scheme] ??= Object.assign((v) => v instanceof Tone ? v : faded(resolve(v, scheme), 1), { ramps: new WeakMap });
}
const n2 = (x) => String(Math.round(x * 100) / 100);
function along(points, length, at) {
  const steps = held(Math.ceil(length / 3), 2, 48);
  for (let i = 1;i <= steps; i++)
    points.push(at(i / steps));
}
const far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function arc(points, cx, cy, rx, ry, from, to) {
  const steps = held(Math.ceil(Math.abs(to - from) / Math.PI * Math.sqrt(Math.max(rx, ry)) * 4), 2, 400);
  for (let i = 0;i <= steps; i++) {
    const a = from + (to - from) * i / steps;
    points.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
}
function stepsOf(d) {
  const COUNT = { M: 2, L: 2, Q: 4, C: 6, A: 5, Z: 0 };
  return (Array.isArray(d) ? d.slice(0, 200) : []).flatMap((step) => {
    if (!Array.isArray(step))
      return [];
    const numbers = step.slice(1).map(dbl).filter((v) => v !== undefined);
    if (own(COUNT, str(step[0])) !== numbers.length)
      return [];
    const limit = (v, i) => step[0] !== "A" || i < 2 ? held(v, -100, 100) : i === 2 ? held(v, 0, 100) : held(v, -3600, 3600);
    return [[step[0], ...numbers.map(limit)]];
  });
}
function drawn([x, y, w, h], d, isForSvg) {
  const all = [], place = (u, v) => [x + u * w, y + v * h], note = (letter, ...points) => isForSvg && (all.text += letter + points.map((p) => n2(p[0]) + " " + n2(p[1])).join(" "));
  let piece, pen, start;
  if (isForSvg)
    all.text = "";
  const move = (to) => {
    all.push(piece = { points: [to], isClosed: false });
    note("M", pen = start = to);
  };
  const ready = () => {
    if (!pen)
      move([x, y]);
    else if (piece.isClosed)
      move(pen);
  };
  for (const [letter, ...n] of stepsOf(d)) {
    if (letter === "M")
      move(place(n[0], n[1]));
    else if (letter === "Z") {
      if (piece && !piece.isClosed)
        note("Z");
      if (piece)
        piece.isClosed = true;
      pen = start;
    } else if (letter === "A") {
      const [cx, cy] = place(n[0], n[1]), r = n[2] * Math.min(w, h), [from, to] = [n[3] * Math.PI / 180, n[4] * Math.PI / 180], points = [];
      arc(points, cx, cy, r, r, from, to);
      if (!pen)
        move(points[0]);
      else {
        ready();
        if (far(pen, points[0]) >= 0.5) {
          piece.points.push(points[0]);
          note("L", points[0]);
        }
      }
      piece.points.push(...points.slice(1));
      for (let i = 1, parts = isForSvg ? Math.ceil(Math.abs(to - from) / 2) : 0;i <= parts; i++) {
        const a = from + (to - from) * i / parts;
        note("A", [r, r], [0, 0], [to > from ? 1 : 0, cx + r * Math.cos(a)]);
        all.text += " " + n2(cy + r * Math.sin(a));
      }
      pen = points.at(-1);
    } else {
      ready();
      const a = pen, [b, c, to] = [place(n[0], n[1]), place(n[2], n[3]), place(n.at(-2), n.at(-1))];
      if (letter === "L")
        piece.points.push(to);
      else if (letter === "Q")
        along(piece.points, far(a, b) + far(b, to), (t) => [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * to[k]));
      else
        cubic(piece.points, a, b, c, to);
      note(letter, ...letter === "L" ? [to] : letter === "Q" ? [b, to] : [b, c, to]);
      pen = to;
    }
  }
  return all;
}
function cubic(points, a, b, c, to) {
  along(points, far(a, b) + far(b, c) + far(c, to), (t) => [0, 1].map((k) => (1 - t) ** 3 * a[k] + 3 * t * (1 - t) ** 2 * b[k] + 3 * t * t * (1 - t) * c[k] + t ** 3 * to[k]));
}
function corners([x, y, w, h], r) {
  const lead = (half) => {
    const reach = Math.min(1.5287 * r, half), k = (reach / r - 1) / 0.5287;
    return [reach, (0.96 + 0.1285 * k) * r, (0.82 + 0.0484 * k) * r];
  }, [across, down] = [lead(w / 2), lead(h / 2)], steps = [[[x + w, y + h / 2]]];
  for (const [cx, cy, sx, sy, isDownFirst] of [
    [x + w, y + h, -1, -1, true],
    [x, y + h, 1, -1, false],
    [x, y, 1, 1, true],
    [x + w, y, -1, 1, false]
  ]) {
    const at = (first, second) => isDownFirst ? [cx + sx * second, cy + sy * first] : [cx + sx * first, cy + sy * second], [a, b] = isDownFirst ? [down, across] : [across, down];
    steps.push([at(a[0], 0)], [at(a[1], 0), at(a[2], 0), at(0.6315 * r, 0.0749 * r)], [at(0.3728 * r, 0.1691 * r), at(0.1691 * r, 0.3728 * r), at(0.0749 * r, 0.6315 * r)], [at(0, b[2]), at(0, b[1]), at(0, b[0])]);
  }
  return steps;
}
const radiusOf = (shape, w, h, radius) => shape === "rect" ? 0 : Math.min(shape === "capsule" ? 1 / 0 : radius ?? 12, w / 2, h / 2);
export function pieces(shape, [x, y, w, h], d, radius) {
  if (shape === "path")
    return drawn([x, y, w, h], d);
  const points = [];
  if (shape === "circle" || shape === "ellipse") {
    const r = Math.min(w, h) / 2;
    arc(points, x + w / 2, y + h / 2, shape === "circle" ? r : w / 2, shape === "circle" ? r : h / 2, 0, 2 * Math.PI);
    points.pop();
  } else if (radiusOf(shape, w, h, radius) > 0.05)
    for (const step of corners([x, y, w, h], radiusOf(shape, w, h, radius)))
      if (step.length === 1)
        points.push(step[0]);
      else
        cubic(points, points.at(-1), ...step);
  else
    points.push([x, y], [x + w, y], [x + w, y + h], [x, y + h]);
  return [{ points, isClosed: true }];
}
function cut(lines, from, to) {
  const out = [];
  let done = 0;
  for (const { points, isClosed } of lines) {
    const list = isClosed ? [...points, points[0]] : points;
    let piece;
    for (let i = 0;i + 1 < list.length && done < to; i++) {
      const [a, b] = [list[i], list[i + 1]], length = far(a, b), at = (s) => [a[0] + (b[0] - a[0]) * (s - done) / length, a[1] + (b[1] - a[1]) * (s - done) / length];
      if (length > 0 && done + length > from) {
        if (!piece)
          out.push(piece = { points: [at(Math.max(from, done))], isClosed: false });
        piece.points.push(at(Math.min(to, done + length)));
      }
      done += length;
    }
  }
  return out;
}
const lengthOf = (lines) => lines.reduce((sum, { points, isClosed }) => sum + points.reduce((s, p, i) => s + (i + 1 < points.length ? far(p, points[i + 1]) : isClosed ? far(p, points[0]) : 0), 0), 0);
function trimmed(lines, trim) {
  if (!trim || trim[0] <= 0 && trim[1] >= 1)
    return lines;
  const all = lengthOf(lines);
  return trim[0] < trim[1] ? cut(lines, trim[0] * all, trim[1] * all) : [];
}
function dashOf(dash) {
  const list = (Array.isArray(dash) ? dash.slice(0, 8) : []).map(dbl).filter((v) => v !== undefined).map((v) => held(v, 0, 1000));
  return list.reduce((a, b) => a + b, 0) >= 1 ? list : undefined;
}
function dashed(lines, dash) {
  const out = [];
  for (const line of lines) {
    const all = lengthOf([line]);
    for (let s = 0, i = 0;s < all && out.length < 600; s += dash[i % dash.length], i++)
      if (i % 2 === 0)
        out.push(...cut([line], s, s + Math.max(dash[i % dash.length], 0.01)));
  }
  return out;
}
const capOf = (op) => ["round", "butt", "square"].includes(op.cap) ? op.cap : op.trim ? "round" : "butt";
function stroked(lines, width, cap) {
  const half = width / 2, out = [], add = (points) => {
    let area = 0;
    for (let i = 0;i < points.length; i++) {
      const [a, b] = [points[i], points[(i + 1) % points.length]];
      area += a[0] * b[1] - b[0] * a[1];
    }
    out.push({ points: area < 0 ? points.reverse() : points });
  }, disc = (p) => out.push(pieces("circle", [p[0] - half, p[1] - half, width, width])[0]);
  for (const line of lines) {
    const list = line.points.filter((p, i) => !i || far(p, line.points[i - 1]) > 0.000001), isClosed = line.isClosed && list.length > 2;
    if (isClosed && far(list[0], list.at(-1)) > 0.000001)
      list.push(list[0]);
    if (list.length < 2) {
      if (cap === "round" && line.points.length > 1)
        disc(list[0]);
      continue;
    }
    const normals = [];
    for (let i = 0;i + 1 < list.length; i++) {
      const length = far(list[i], list[i + 1]), dx = (list[i + 1][0] - list[i][0]) / length * half, dy = (list[i + 1][1] - list[i][1]) / length * half, head = cap === "square" && !isClosed && i === 0 ? 1 : 0, tail = cap === "square" && !isClosed && i + 2 === list.length ? 1 : 0, a = [list[i][0] - dx * head, list[i][1] - dy * head], b = [list[i + 1][0] + dx * tail, list[i + 1][1] + dy * tail];
      normals.push([-dy, dx]);
      add([
        [a[0] - dy, a[1] + dx],
        [b[0] - dy, b[1] + dx],
        [b[0] + dy, b[1] - dx],
        [a[0] + dy, a[1] - dx]
      ]);
    }
    for (let i = isClosed ? 0 : 1;i + 1 < list.length; i++) {
      const p = list[i], a = normals.at(i - 1), b = normals[i], cross = a[0] * b[1] - a[1] * b[0], cos = (a[0] * b[0] + a[1] * b[1]) / (half * half);
      if (Math.abs(cross) < 0.000000001 && cos > 0)
        continue;
      if (cap === "round" && cos < 0.95) {
        disc(p);
        continue;
      }
      const s = cross > 0 ? -1 : 1, tip = 1 + cos > 1 / 8 ? [[p[0] + s * (a[0] + b[0]) / (1 + cos), p[1] + s * (a[1] + b[1]) / (1 + cos)]] : [];
      add([p, [p[0] + s * a[0], p[1] + s * a[1]], ...tip, [p[0] + s * b[0], p[1] + s * b[1]]]);
    }
    if (cap === "round" && !isClosed) {
      disc(list[0]);
      disc(list.at(-1));
    }
  }
  return out;
}
const kindOf = (style) => ["linear", "radial", "angular", "mesh"].find((key) => Array.isArray(own(style, key)));
function rampOf(style, tone) {
  if (!isObject(style))
    return;
  if (!tone.ramps.has(style))
    tone.ramps.set(style, newRamp(style, tone));
  return tone.ramps.get(style);
}
function newRamp(style, tone) {
  const kind = kindOf(style);
  if (!kind)
    return;
  const list = style[kind].slice(0, 1000).map(tone).filter(Boolean);
  if (kind === "mesh")
    return [4, 6, 9].includes(list.length) ? { kind, list } : { kind: "flat", list: list.slice(0, 1) };
  const at = Array.isArray(style.at) ? style.at.map(dbl) : [], fits = at.length === list.length && at.length === style[kind].length && at.every((v, i) => v >= 0 && v <= 1 && (!i || at[i - 1] <= v));
  const ramp = { list, at: fits ? at : list.map((_, i) => i / Math.max(list.length - 1, 1)) };
  return { kind, ...list.length > 1 ? finer(ramp) : ramp };
}
function finer({ list, at }) {
  const out = { list: [list[0]], at: [at[0]] }, parts = list.length > 16 ? 1 : 8;
  for (let i = 1;i < list.length; i++) {
    const [a, b] = [cones(list[i - 1]), cones(list[i])];
    for (let k = 1;k <= parts; k++) {
      const c = fromCones(between(a, b, k / parts));
      out.list.push(c.a > 0 ? c : { ...out.list.at(-1), a: 0 });
      out.at.push(at[i - 1] + (at[i] - at[i - 1]) * k / parts);
    }
  }
  if (!(list[0].a > 0))
    out.list[0] = { ...out.list[1], a: 0 };
  return out;
}
function rampAt({ list, at }, k) {
  if (!(k > at[0]))
    return list[0];
  let [i, end] = [1, list.length];
  while (i < end) {
    const middle = i + end >> 1;
    if (at[middle] < k)
      i = middle + 1;
    else
      end = middle;
  }
  return i === list.length ? list[i - 1] : mix(list[i - 1], list[i], (k - at[i - 1]) / (at[i] - at[i - 1] || 1));
}
function meshOf(list) {
  const wide = list.length === 9 ? 3 : 2, cell = (k, count) => [Math.min(Math.floor(k * (count - 1)), count - 2), k * (count - 1)], blend = (colors, across, down, mixed) => (u, v) => {
    const [left, x] = cell(held(u || 0, 0, 1), across), [top, y] = cell(held(v || 0, 0, 1), down), row = (at) => mixed(colors[at * across + left], colors[at * across + left + 1], x - left);
    return mixed(row(top), row(top + 1), y - top);
  }, coarse = blend(list.map(cones), wide, list.length / wide, between);
  return blend(Array.from({ length: 81 }, (_, i) => fromCones(coarse(i % 9 / 8, Math.floor(i / 9) / 8))), 9, 9, mix);
}
function shader(style, resolve, fallback = "primary") {
  const flat = toneBy(resolve, "light");
  const ramp = rampOf(style, flat);
  if (ramp?.list.length > 1) {
    if (ramp.kind === "mesh")
      return ramp.mesh ??= meshOf(ramp.list);
    if (ramp.kind === "linear") {
      const from = own(POINTS, style.from) ?? POINTS.top, to = own(POINTS, style.to) ?? POINTS.bottom, dx = to[0] - from[0], dy = to[1] - from[1];
      let last, c;
      return (u, v, w, h) => {
        const k = (((u - from[0]) * dx * w * w || 0) + ((v - from[1]) * dy * h * h || 0)) / (dx * dx * w * w + dy * dy * h * h);
        if (Number.isNaN(k))
          return ramp.list.at(-1);
        return k === last ? c : c = rampAt(ramp, last = k);
      };
    }
    if (ramp.kind === "radial") {
      const [cx, cy] = own(POINTS, style.center) ?? POINTS.center, radius = dbl(style.radius) ?? 200;
      return (u, v, w, h) => rampAt(ramp, radius > 0 ? Math.hypot((u - cx) * w, (v - cy) * h) / radius : 0);
    }
    return (u, v, w, h) => rampAt(ramp, (Math.atan2((v - 0.5) * h, (u - 0.5) * w) / (2 * Math.PI) + 1) % 1);
  }
  const c = ramp ? ramp.list[0] : flat(style === undefined ? fallback : style);
  return Object.assign(() => c, { flat: c ?? { r: 0, g: 0, b: 0, a: 0 } });
}
export function inside(shape, x, y, w, h, radius) {
  if (x < 0 || y < 0 || x > w || y > h)
    return false;
  if (shape === "rect")
    return true;
  if (shape === "circle") {
    const r = Math.min(w, h) / 2;
    return Math.hypot(x - w / 2, y - h / 2) <= r;
  }
  if (shape === "ellipse")
    return Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2)) <= 1;
  const r = Math.min(shape === "capsule" ? 1 / 0 : radius ?? 12, w / 2, h / 2);
  const dx = Math.max(r - x, x - (w - r), 0), dy = Math.max(r - y, y - (h - r), 0);
  return dx * dx + dy * dy <= r * r;
}
const invert = (t) => {
  const d = t[0] * t[3] - t[1] * t[2];
  return [t[3] / d, -t[1] / d, -t[2] / d, t[0] / d, (t[2] * t[5] - t[3] * t[4]) / d, (t[1] * t[4] - t[0] * t[5]) / d];
};
const codesIn = (runs) => runs.split(" ").filter(Boolean).flatMap((run) => {
  const [a, b = a] = run.split("-").map((hex) => parseInt(hex, 16));
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
});
const tableOf = (rows, at) => new Map(rows.flatMap((row) => codesIn(row[at]).map((code) => [code, row[0]])));
const UP = tableOf([[1.03, "369-36a 1eb2 20f0"], [0.99, "1e0 22a 22c 230 365 1e4c 1e4e 1e66 1e78 1e7a 1ea8 1eaa 1eb4 1ec2 1ec4 1ed4 1ed6"], [0.97, "c5 13a 16e 1d5 1d7 1d9 1db 1de 1fa 34b 350 36d 46e 1e14 1e16 1e1f 1e2e 1e50 1e52 1e64 1ea2 1ea4 1ea6 1eae 1eb0 1eba 1ebe 1ec0 1ec8 1ece 1ed0 1ed2 1ede 1ee6 1eec 1ef6"], [0.91, "c0-c2 c8-ca cc-ce d2-d4 d9-db dd 106 108 10c 10e 11a 11c 124-125 134 143 147 150 154 158 15a 15c 160 164 170 174 176 179 17d 1c4 1cd 1cf 1d1 1d3 1e6 1e9 1f4 1f8 1fc 1fe 202 206 20a 20e 212 216 21e-21f 35d 360-361 363-364 366-368 36b-36c 36e-36f 400 403 40d 47c 4f2 1e08 1e31 1e39 1e3e 1e4d 1e54 1e79 1e80 1e82 1e90 1e9b 1eac 1ec6 1ed8 1ee8 1eea 1ef2"], [0.88, "c3-c4 cb cf d1 d5-d6 dc 100 102 10a 112 114 116 11e 120 128 12a 12c 130 139 14c 14e 168 16a 16c 178 17b 1d8 1da 1dc 1e2 1e8 1ec 1ee 200 204 208 20c 210 214 226 22d-22e 232 2b0-2b2 2c0-2c1 2e1 312-315 33d-33e 343-344 35e 3aa-3ab 3d4 401 407 40c 40e 419 476 47e 48a 490 4c1 4d0 4d2 4d6 4dc 4de 4e2 4e4 4e6 4ea 4ec 4ee 4f0 4f4 4f8 1e02-1e03 1e0a-1e0b 1e15 1e17 1e1c 1e1e 1e20 1e22-1e23 1e26-1e27 1e2f-1e30 1e40 1e44 1e4f 1e51 1e53 1e56 1e58 1e5c 1e60 1e65 1e67-1e68 1e6a 1e7b-1e7c 1e84 1e86 1e8a 1e8c 1e8e 1eb3 1eb6 1ebc 1eda 1edc 1ee0 1eee 1ef8 211f 2123 212b"], [0.84, "24 123 1d6 1df 1e1 22b 231 310 33f 346 34c 352 35b 4da 1e38 1ea9 1eab 1eb5 1ec3 1ec5 1ed5 1ed7 203e 27ec-27ef"], [0.81, "28-29 5b 5d e5 165 16f 1fb 2da 2df 309-30a 30d-30e 31a 351 357 384-386 388-38a 38c 38e-390 3b0 3d3 483-487 48d 1e6b 1e97-1e9a 1ea3 1ea5 1ea7 1eaf 1eb1 1ebb 1ebf 1ec1 1ec9 1ecf 1ed1 1ed3 1edf 1ee7 1eed 1ef7 203d 2045-2046 2071 207d-207e 20af 20db-20dc 214d 27e6-27eb"], [0.75, "22 27 60 62 64 66 68 6b-6c 7b 7d b4 d8 df-e3 e8-ea ec-ee f0-f5 f9-fb fd-fe 107 109 10d 10f 111 11b 11d 127 137 13c 13e 140 142 144 148-149 151 155 159 15b 15d 161 169 171 175 177 17a 17e-180 183 185 18c 192 195-196 199-19b 1a0 1a6 1aa 1ad 1af 1c6 1c9 1ce 1d0 1d2 1d4 1e7 1f3 1f5 1f9 1fd 1ff 203 207 20b 20f 213 217 221 223 234 238 23a-23b 23e 246 2b9-2bd 2c6-2c8 2ca-2cb 2dd 2ed-2ee 2f9-2fa 300-303 306 30b-30c 311 31b 338 340-341 34a 374 3ac-3af 3b4 3bb 3cc-3ce 3d0 3d5 3e1 3f8 424 431 444 450 452 45b 463 46f 47a 47d 49f 4bb 4f3 501 503 527 e3f 1e05 1e07 1e09 1e0d 1e0f 1e11 1e13 1e25 1e29 1e2b 1e33 1e35 1e37 1e3b 1e3d 1e3f 1e55 1e81 1e83 1e91 1e96 1e9c-1e9d 1e9f 1ead 1ebd 1ec7 1ed9 1edb 1edd 1ee1-1ee2 1ef0 1ef3 1ef9 1efb 1efd 2018-2019 201b-201d 201f 2032-2037 2040 2050 2057 20a0-20a1 20ab 20b0 20b2 20b5-20b6 2113 217c 217e 2202 222b 2b5a-2b5e"], [0.71, "21 23 25-26 2a 2f-39 3f 41-5a 5c 5e 69-6a 7c a3 a5-aa ae-b0 b2-b3 b6 b9-ba bc-be c6-c7 d0 de e4 eb ef f6 fc ff 101 103-104 10b 110 113 115 117-118 11f 121-122 126 129 12b 12d-12f 132-133 135-136 13b 13d 13f 141 145 14a 14d 14f 152 156 15e 162 166 16b 16d 172 17c 181-182 184 186-187 189-18b 18e-191 193-194 197-198 19c-19d 19f 1a2 1a4 1a7 1a9 1ac 1ae 1b1-1b3 1b5 1b7-1b8 1bb-1bc 1c0-1c3 1c5 1c7-1c8 1ca-1cc 1e3-1e4 1ea 1ed 1ef-1f2 1f6-1f7 201 205 209 20d 211 215 218 21a 21c 220 222 224 227-228 22f 233 23c-23d 241 243-245 247-24a 24c 24e 2b3-2b8 2be-2bf 2c9 2d8-2d9 2dc 2e0 2e2-2e9 2f8 304-305 307-308 30f 342 370 372-373 376 37f 391-3a1 3a3-3a9 3b2 3b6 3b8 3be 3ca-3cb 3cf 3d1-3d2 3d8 3da 3dc 3de-3e0 3f3-3f4 3f7 3f9-3fa 3fd-3ff 402 404-406 408-40b 40f-418 41a-423 425-42f 439 451 453 456-458 45c-45e 460 462 464 466 468 46a 46c 470 472 474 477-478 47f-480 488-489 48b-48c 48e 492 494 496 498 49a 49c 49e 4a0 4a2 4a4 4a6 4a8 4aa 4ac 4ae 4b0 4b2 4b4 4b6 4b8 4ba 4bc 4be 4c0 4c2-4c3 4c5 4c7 4c9 4cb 4cd 4cf 4d1 4d3-4d4 4d7-4d8 4db 4dd 4df-4e0 4e5 4e7-4e8 4eb 4ed 4ef 4f1 4f5-4f6 4f9-4fa 4fc 4fe 500 502 504 506 508 50a 50c 50e 510 512 514 516 518 51a 51c 51e 520 522 524 526 528 52a 52c 52e 1e00 1e04 1e06 1e0c 1e0e 1e10 1e12 1e18 1e1a 1e1d 1e21 1e24 1e28 1e2a 1e2c-1e2d 1e32 1e34 1e36 1e3a 1e3c 1e41-1e42 1e45-1e46 1e48 1e4a 1e57 1e59-1e5a 1e5d-1e5e 1e61-1e62 1e69 1e6c 1e6e 1e70 1e72 1e74 1e76 1e7d-1e7e 1e85 1e87-1e88 1e8b 1e8d 1e8f 1e92 1e94 1e9e 1ea0 1eb7-1eb8 1eca-1ecc 1ee4 1ee9 1eeb 1eef 1ef4 1efa 1efc 1efe 2016 2020-2021 2030-2031 203c 2047-2049 204b 2051-2052 2070 2074-2079 207f 20a2-20a4 20a6-20a9 20ac-20ae 20b1 20b3-20b4 20b7-20bb 20bd-20be 2100-2101 2103 2105-2106 2109 2116-2117 211e 2120-2122 2125-2126 212a 2132 213b 2150-2173 2175-2178 217a-217b 2180-2183 2185-2189 2206 220f 2211 221a 25ca"], [0.67, "40 1a5 1b4 358 491 4e3 205a-205b 205d-205e 207a"], [0.66, "74 a2 163 167 1ab 1be 21b 236 2c2-2c5 482 1e6d 1e6f 1e71 2042 2044 20a5"], [0.59, "2b a4 b1 f7-f8 1a1 337 47b 1ee3 203b 207c 2260"], [0.56, "d7 188 1b0 1ef1 2023 2265"], [0.53, "3a-3c 3e 61 63 65 67 6d-73 75-7a a1 b5 bf e6-e7 105 119 131 138 146 14b 153 157 15f 173 18d 19e 1a3 1a8 1b6 1b9-1ba 1bd 1bf 1dd 1e5 1eb 219 21d 225 229 235 237 239 23f-240 242 24b 24d 24f 2d0-2d1 316-319 31c-336 339-33c 345 347-349 34d-34f 353-356 359-35a 35c 35f 362 371 377 37b-37e 3b1 3b3 3b5 3b7 3b9-3ba 3bc-3bd 3bf-3c9 3d6-3d7 3d9 3db 3dd 3f0-3f2 3f5-3f6 3fb-3fc 430 432-438 43a-443 445-44f 454-455 459-45a 45f 461 465 467 469 46b 46d 471 473 475 479 481 48f 493 495 497 499 49b 49d 4a1 4a3 4a5 4a7 4a9 4ab 4ad 4af 4b1 4b3 4b5 4b7 4b9 4bd 4bf 4c4 4c6 4c8 4ca 4cc 4ce 4d5 4d9 4e1 4e9 4f7 4fb 4fd 4ff 505 507 509 50b 50d 50f 511 513 515 517 519 51b 51d 51f 521 523 525 529 52b 52d 52f 1e01 1e19 1e1b 1e43 1e47 1e49 1e4b 1e5b 1e5f 1e63 1e73 1e75 1e77 1e7f 1e89 1e93 1e95 1ea1 1eb9 1ecd 1ee5 1ef5 1eff 204a 204f 207b 20aa 20bc 20e8 212e 2174 2179 217d 217f 2184 221e 2264 2b4e-2b4f 2b5f"], [0.47, "3d ab bb 2022 2039-203a 2043 204c-204d 2055-2056 2058-2059 205c 2248"], [0.44, "2ea-2eb 2053 214f"], [0.39, "7e ac b7 2de 387 2012-2015 2212"], [0.36, "2027 2095-2097"], [0.34, "2d 2010-2011"], [0.28, "2d5-2d6 2041 208d-208e 209c"], [0.25, "2d2-2d4 2f4-2f6"], [0.21, "2d7 204e 2080-2089 2090-2094 2098-209b"], [0.18, "208a"], [0.1, "2c 2e 201e 2024-2026"], [0.09, "2ff 201a 208c 2423"], [0.03, "2db 208b"], [0, "5f b8 2017"], [-0.04, "2cc 2ce-2cf 2ef-2f3 2fb-2fe 375 37a 2038 203f 2054"], [-0.08, "2cd 2ec 2f7"]], 1);
const DOWN_ROWS = [[0.4, "362", ""], [0.38, "35c", ""], [0.32, "35f", ""], [0.26, "2ef-2f2 326 34d-34e 354-356 2038 208d-208e", ""], [0.24, "28-29 40 a7 122 13b-13c 145-146 156-157 1e5 218-21b 2cc 2fb-2fe 31c 31f 325 329-32a 333 339-33b 345 347-349 353 359-35a 37a 3c6 3c8 3f1 471 1e10-1e11 1ef5 203f 2041 2050 2054 209a 20e8", ""], [0.21, "67 6a 70-71 79 b5 b8 bf c7 e7 fd-ff 104-105 118-119 11d 11f 121 123 12e-12f 133 135-137 14a-14b 15e-15f 162-163 172-173 177 18d 191-192 194 19d-19e 1a2-1a3 1a5 1aa 1ae 1b4 1b7-1ba 1bf 1c8-1c9 1cb-1cc 1e7 1ea-1f0 1f5 1f7 21c-21d 220-221 228-229 233-235 237 239 23c 23f-240 247 249-24b 24f 2db 2ec 2f3 2f7 2ff 316-319 31d-31e 321-322 327-328 32c-32d 375 3ae 3b2-3b3 3b6-3b7 3bc 3be 3c1-3c2 3c7 3d5 3d7-3db 3dd 3e0-3e1 3f3 3f8 3fb-3fc 440 443-444 452 458 45e 46e-46f 478-479 480-481 489 48f 498-499 4aa-4ab 4af 4b1 4be-4bf 4c7-4c8 4e1 4ef 4f1 4f3 4fa-4fd 512-513 517 51b 520-523 528-529 1e00-1e01 1e08-1e09 1e12-1e13 1e18-1e19 1e1b-1e1d 1e21 1e28-1e29 1e3c-1e3d 1e4a-1e4b 1e55 1e57 1e70-1e71 1e74-1e77 1e8f 1e99 1ef3 1ef7 1ef9 1eff 2017 2021 204a 204e 2051 2080 2083 2085-2086 2088-2089 2090-2099 209b-209c 20af-20b0 2125 222b", ""], [0.17, "2c 3b 5b 5d 7b 7d a1 1a6 1ab 2cd-2cf 320 323-324 32b 32e-332 33c 37e 3cf 40f 414 426 429 434 446 449 45f 488 48a-48b 494 496-497 49a-49b 4a2-4a3 4a6 4ac-4ad 4b2-4b7 4c3 4c5-4c6 4c9-4ce 4f6-4f7 506-507 524-527 52a-52f 1e04-1e07 1e0c-1e0f 1e1a 1e24-1e25 1e2a-1e2d 1e36-1e3b 1e42-1e43 1e46-1e49 1e5a-1e5e 1e62-1e63 1e68-1e69 1e6c-1e6f 1e72-1e73 1e7e-1e7f 1e88-1e89 1e92-1e96 1ea0-1ea1 1eac-1ead 1eb6-1eb9 1ec6-1ec7 1eca-1ecd 1ed8-1ed9 1ee2-1ee5 1ef0-1ef1 1ef4 201e 2045-2046 204f 2081-2082 2084 2087 208a 20ab 211f 2123 2185 2423 27e6-27ef", ""], [0.13, "24 51 7c a2 a6 224-225 495 4a7 4c4 51a 1e32-1e35 1e5f 2016 201a 220f 2211", ""], [0.06, "2f 5c 5f f8 1ff 23a-23b 23e 246 337 47a 2052 208c 20a1 20a5 20b2 20b5", ""], [0.05, "d8 1fe 338 424 47b e3f 205c 208b 20b7", ""], [0, "21 23 25-26 2e 30-3a 3f 41-50 52-5a 61-66 68-69 6b-6f 72-78 7a a3-a5 a9 ae b1 b6 bc-be c0-c6 c8-d6 d9-e6 e8-f6 f9-fc 100-103 106-117 11a-11c 11e 120 124-12d 130-132 134 138-13a 13d-144 147-149 14c-155 158-15d 160-161 164-171 174-176 178-18c 18e-190 193 195-19c 19f-1a1 1a4 1a7-1a9 1ac-1ad 1af-1b3 1b5-1b6 1bb-1be 1c0-1c7 1ca 1cd-1e4 1e6 1e8-1e9 1f1-1f4 1f6 1f8-1fd 200-217 21e-21f 222-223 226-227 22a-232 236 238 23d 241-245 248 24c-24e 2d0 2e5-2eb 300-315 31a-31b 334-336 33d-344 346 34a-34c 34f-352 357-358 35b 35d-35e 360-361 363-373 376-377 37b-37d 37f 386 388-38a 38c 38e-3a1 3a3-3ad 3af-3b1 3b4-3b5 3b8-3bb 3bd 3bf-3c0 3c3-3c5 3c9-3ce 3d0-3d4 3d6 3dc 3de-3df 3f0 3f2 3f4-3f7 3f9-3fa 3fd-40e 410-413 415-423 425 427-428 42a-433 435-43f 441-442 445 447-448 44a-451 453-457 459-45d 460-46d 470 472-477 47c-47f 482-487 48c-48e 490-493 49c-4a1 4a4-4a5 4a8-4a9 4ae 4b0 4b8-4bd 4c0-4c2 4cf-4e0 4e2-4ee 4f0 4f2 4f4-4f5 4f8-4f9 4fe-505 508-511 514-516 518-519 51c-51f 1e02-1e03 1e0a-1e0b 1e14-1e17 1e1e-1e20 1e22-1e23 1e26-1e27 1e2e-1e31 1e3e-1e41 1e44-1e45 1e4c-1e54 1e56 1e58-1e59 1e60-1e61 1e64-1e67 1e6a-1e6b 1e78-1e7d 1e80-1e87 1e8a-1e8e 1e90-1e91 1e97-1e98 1e9a-1e9f 1ea2-1eab 1eae-1eb5 1eba-1ec5 1ec8-1ec9 1ece-1ed7 1eda-1ee1 1ee6-1eef 1ef2 1ef6 1ef8 1efa-1efe 2020 2024-2026 2030-2031 203c-203d 2047-2049 204b 2056 2058-205b 205d-205e 20a0 20a2-20a4 20a6-20aa 20ac-20ae 20b1 20b3-20b4 20b6 20b8-20be 20db-20dc 20f0 2100-2101 2103 2105-2106 2109 2113 2116-2117 211e 2126 212a-212b 212e 2132 214d 214f-215e 2160-2184 2186-2189 2202 2206 221a 221e 2264-2265 25ca 2b4e-2b4f 2b5a-2b5f", ""], [-0.05, "2044 215f", ""], [-0.07, "2b 3c 3e ab bb f7 2d2-2d6 2023 2039-203b 2042 2055 2260", ""], [-0.11, "d7 2d7 2e0 2f4-2f6 204c-204d 2248", ""], [-0.16, "2b2 2b5 2b8 2de", ""], [-0.19, "3d 7e ac 2f8 207d-207e", ""], [-0.25, "2027", ""], [-0.27, "2a 2d 2c2-2c5 2010-2011 2022 2043 2053 2071", ""], [-0.32, "aa b2-b3 b7 b9-ba 2b0-2b1 2b3-2b4 2b6-2b7 2c0-2c1 2e1-2e4 387 2012-2015 2070 2074-207a 207f 2212", ""], [-0.36, "5e", ""], [-0.4, "207c", ""], [-0.45, "2d1 2120-2122 213b", ""], [-0.49, "b0 2bb 2bd 2ee 201f 207b", ""], [-0.51, "22 27 2bc 2018-2019 201b-201d 2032-2033", ""], [-0.56, "2be-2bf 2c8 2df 2f9-2fa 2040", ""], [-0.6, "60 a8 b4 2b9-2ba 2c6-2c7 2ca-2cb 2d8-2da 2dc-2dd 2ed 374 384-385 2034-2037 2057", ""], [-0.64, "af 2c9", ""], [-0.77, "203e", ""]];
const DOWN = tableOf(DOWN_ROWS, 1), DOWN_AT_END = tableOf(DOWN_ROWS, 2);
const SHORT = String.fromCharCode(...codesIn("61 63 65 67 6d-73 75-7a b5 e6-e7 105 119 131 138 146 14b 153 157 15f 173 18d 19e 1a3 1a8 1b6 1b9-1ba 1bd 1bf 1dd 1e5 1eb 219 21d 225 229 235 237 239 23f-240 242 24b 24d 24f 345 371 377 37a-37d 3b1 3b3 3b5 3b7 3b9-3ba 3bc-3bd 3bf-3c9 3d6-3d7 3d9 3db 3dd 3f0-3f2 3f5 3fb-3fc 430 432-438 43a-443 445-44f 454-455 459-45a 45f 461 465 467 469 46b 46d 471 473 475 479 481 48f 493 495 497 499 49b 49d 4a1 4a3 4a5 4a7 4a9 4ab 4ad 4af 4b1 4b3 4b5 4b7 4b9 4bd 4bf 4c4 4c6 4c8 4ca 4cc 4ce 4d5 4d9 4e1 4e9 4f7 4fb 4fd 4ff 505 507 509 50b 50d 50f 511 513 515 517 519 51b 51d 51f 521 523 525 529 52b 52d 52f"));
const EAST = /[\u1100-\u11FF\u2E80-\uD7FF\uF900-\uFFEF\u{20000}-\u{3FFFF}]/u, NO_INK = /[\s\p{Cc}\p{Cf}\uFE00-\uFE0F]/u;
const GOES_ON = /^[\u064B-\u065F]*[\u0620\u0622-\u064A\u066E-\u06D3\u06FA-\u06FF]/, STACKED = /[\u0E31\u0E34-\u0E37][\u0E47-\u0E4E]/;
function lettersReach(text) {
  let up = STACKED.test(text) ? 1.2 : /\p{Lu}[\u0300-\u0315]/u.test(text) ? UP.get(201) : UP.get(46), down = DOWN.get(34), at = 0;
  for (const c of text) {
    at += c.length;
    if (NO_INK.test(c))
      continue;
    const code = c.codePointAt(0), [high, low] = EAST.test(c) ? [0.81, 0.09] : code >= 126976 && code < 130048 ? [0.53, 0] : /[\p{L}\p{M}]/u.test(c) ? [0.9, 0.3] : [UP.get(72), 0];
    up = Math.max(up, UP.get(code) ?? high);
    down = Math.max(down, DOWN.get(code) ?? low, DOWN_AT_END.has(code) && !GOES_ON.test(text.slice(at, at + 8)) ? DOWN_AT_END.get(code) : -1);
  }
  return [up, down];
}
const EMOJI = /\p{Emoji}\uFE0F|[\d#*]\u20E3|(?![\0-\x7F\u00A9\u00AE\u2122\u2194-\u2199\u25B6\u25C0\u2660-\u2667])\p{Emoji}(?!\uFE0E)|\p{Emoji_Presentation}/u, emojiIn = () => EMOJI, FLAG = /\p{RI}{2}|🏴[\u{E0020}-\u{E007F}]+|🏳\uFE0F?\u200D./gu;
const EMOJI_TONE = new Tone({ r: 0.75, g: 0.5, b: 0.25, a: 1 }), EMOJI_SIDE = 0.75;
export function reachOf(text, size = 17, design) {
  const rest = text.replace(FLAG, ""), [up, down] = lettersReach(rest.normalize("NFC"));
  if (emojiIn(design).test(rest))
    return [Math.max(up, 0.95), Math.max(down, 0.25)];
  return rest === text ? [up, down] : [Math.max(up, 0.71), Math.max(down, 0)];
}
const TALL = new RegExp("[^\\s.," + SHORT + "]", "g");
const INK = { ultraLight: 0.12, light: 0.24, regular: 0.35, medium: 0.44, bold: 0.5, black: 0.56, thin: 0.18, semibold: 0.47, heavy: 0.53 };
const COVER = { low: 1, high: 0.95, symbol: 0.24, solid: 0.66 };
export function chartDomain(kind, values, asked, goal) {
  const ends = Array.isArray(asked) ? asked.map(plotted).filter((v) => v !== undefined) : [];
  if (ends.length === 2 && ends[0] < ends[1])
    return ends;
  if (!values.length)
    return;
  const low = Math.min(...values), high = Math.max(...values);
  const range = low === 0 && high === 0 ? [0, 1] : kind !== "bar" && low === high ? [low - Math.abs(low) / 2, high + Math.abs(high) / 2] : kind !== "bar" && low > 0 && high - low < high / 2 ? [low - (high - low) / 5, high + (high - low) / 10] : undefined;
  return range && goal !== undefined ? [Math.min(range[0], goal), Math.max(range[1], goal)] : range;
}
function ticksOf(low, high, grows) {
  let best = [];
  if (!(high > low && Number.isFinite(high - low)))
    return best;
  for (let power = Math.floor(Math.log10(high - low)) - 1, n = 0;n < 3; n++, power++)
    for (const k of power < 1 ? [1, 2, 5] : [1, 2, 2.5, 5]) {
      const step = k * 10 ** power, first = grows ? Math.floor(low / step + 0.000000001) : Math.ceil(low / step - 0.000000001), count = (grows ? Math.ceil(high / step - 0.000000001) : Math.floor(high / step + 0.000000001)) - first + 1;
      if (count < 60 && (!best.length || Math.abs(count - 4) < Math.abs(best.length - 4)))
        best = Object.assign(Array.from({ length: count }, (_, i) => (first + i) * step), { step, digits: Math.max(-power, 0) });
    }
  return best;
}
function tickText(v, ticks) {
  if (Math.abs(v) < ticks.step / 1e6)
    return "0";
  if (ticks.step >= 1e6 || ticks.step < 0.000001)
    return v.toExponential(1).replace(/e\+?/, "E");
  const [whole, part] = Math.abs(v).toFixed(ticks.digits).split(".");
  return (v < 0 ? "-" : "") + whole.replace(/\B(?=(\d{3})+$)/g, ",") + (part ? "." + part : "");
}
const NAME_LINES = 60;
const CAPTION2 = { size: 11, weight: "regular", design: "default" };
const shown = (op, text) => op.hide?.(text) ?? text;
const widthIn = (op, text, font) => op.widthOf(shown(op, text), font);
const tallOf = (font) => font.size * 1.2;
function indexOf(at, points) {
  const whole = typeof at === "number" ? Math.trunc(at) : 0, n = typeof at === "string" ? points.findIndex((p) => p.label === at) : typeof at !== "number" ? -1 : whole < 0 ? points.length + whole : whole;
  return n >= 0 && n < points.length ? n : undefined;
}
export function chartPlot(op) {
  const [x, y, w, h] = op.local, kind = op.kind;
  const points = (Array.isArray(op.data) ? op.data.slice(0, 200) : []).flatMap((item, i) => {
    const fields = isObject(item) ? item : { x: i, y: item }, value = plotted(own(fields, "y")), at = own(fields, "x");
    return value === undefined ? [] : [
      {
        label: str(at) ?? String(i),
        x: typeof at === "number" ? plotted(at) : undefined,
        y: value,
        series: str(own(fields, "series")),
        color: own(fields, "color")
      }
    ];
  });
  const hasNames = points.some((p) => p.x === undefined), hasSeries = points.some((p) => p.series !== undefined), isStacked = hasSeries && (kind === "bar" || kind === "area"), values = points.map((p) => p.y), isAllZero = points.length > 0 && values.every((v) => v === 0), asked = plotted(op.goal), set = isStacked ? undefined : chartDomain(kind, values, op.domain, asked), goal = asked !== undefined && (!set || asked >= set[0] && asked <= set[1]) ? asked : undefined, floor = set ? held(0, set[0], set[1]) : 0;
  const yAxis = !!op.yAxis && (!isAllZero || asked !== undefined);
  const split = hasSeries ? undefined : indexOf(op.split, points), lit = new Set((Array.isArray(op.highlight) ? op.highlight.slice(0, 200) : [op.highlight]).map((at) => indexOf(at, points)).filter((i) => i !== undefined)), isLine = points.length > 1 && kind === "line", isArea = points.length > 1 && kind === "area", tops = new Map;
  points.forEach((p, i) => {
    if (set)
      p.y = isAllZero && kind === "bar" && set[0] <= 0 && set[1] >= 0 ? 0.03 * (set[1] - set[0]) : held(p.y, set[0], set[1]);
    p.isLater = i > split;
    p.opacity = isArea || hasSeries ? 1 : (p.isLater ? 0.45 : 1) * (isLine ? 1 : (isAllZero ? 0.3 : 1) * (!lit.size || lit.has(i) ? 1 : 0.35));
    p.base = floor;
    if (!isStacked)
      return;
    const key = (hasNames ? p.label : p.x) + (p.y < 0 ? "-" : "+");
    p.base = tops.get(key) ?? 0;
    p.y += p.base;
    tops.set(key, p.y);
    p.isTop = () => tops.get(key) === p.y;
  });
  const thirds = (a, b) => b > a && Number.isFinite(b - a) ? [a, a + (b - a) / 3, b - (b - a) / 3, b] : [], markText = (v, ticks) => op.hide ? "00" : tickText(v, ticks);
  const scale = (fixed, seen, hasAxis) => {
    const [a, b] = fixed ?? [Math.min(0, ...seen), Math.max(0, ...seen)], ticks = !hasAxis ? [] : op.hide ? thirds(a, b) : ticksOf(a, b, !fixed);
    return { ticks, low: fixed || !ticks.length ? a : ticks[0], high: fixed || !ticks.length ? b : ticks.at(-1) };
  };
  const names = hasNames ? [...new Set(points.map((p) => p.label))] : [], xs = hasNames ? [] : points.map((p) => p.x), isSet = (kind === "line" || kind === "area") && Math.min(...xs) < Math.max(...xs), up = scale(set, [...points.map((p) => p.y), goal ?? 0], yAxis), across = scale(isSet ? [Math.min(...xs), Math.max(...xs)] : undefined, xs, op.xAxis && !hasNames), font = op.axisFont ?? CAPTION2, tall = tallOf(font), texts = up.ticks.map((v) => markText(v, up.ticks));
  const series = [...new Set(points.map((p) => p.series ?? ""))], legend = [];
  let rows = 0;
  if (hasSeries && op.legend === true) {
    const wide = series.map((name) => 13 + Math.ceil(widthIn(op, name, font) * 3) / 3 + 8);
    for (let count = series.length;count > 0 && !rows; count--) {
      const columns = Array.from({ length: count }, (_, c) => Math.max(...wide.filter((_, i) => i % count === c)));
      if (count > 1 && columns.reduce((a, b) => a + b) - 8 > w)
        continue;
      rows = Math.ceil(series.length / count);
      series.forEach((text, i) => legend.push({
        text,
        px: x + columns.slice(0, i % count).reduce((a, b) => a + b, 0),
        py: y + h - (rows - Math.floor(i / count)) * (tall + 8) + 8 + tall / 2
      }));
    }
  }
  const plot = [
    x,
    y,
    Math.max(w - (texts.length ? 4 + Math.ceil(Math.max(...texts.map((text) => widthIn(op, text, font)))) : 0), 1),
    Math.max(h - (op.xAxis && (names.length || across.ticks.length) ? 4 + Math.ceil(tall * Math.max(1, ...names.map((name) => name.split(`
`, NAME_LINES).length))) : 0) - (rows ? rows * (tall + 8) - 4 : 0), 1)
  ];
  const mark = isObject(op.mark) ? op.mark : undefined, marked = mark && indexOf(or(mark.at, -1), points), dot = held(dbl(mark?.dot) ?? 8, 2, 40), room = isSet && marked !== undefined ? dot : 0, part = (v, a, b) => b > a && Number.isFinite(b - a) ? (v - a) / (b - a) : 0.5, band = plot[2] / Math.max(names.length, 1), px = (v) => plot[0] + room + (plot[2] - 2 * room) * part(v, across.low, across.high), py = (v) => plot[1] + plot[3] * (1 - part(v, up.low, up.high));
  for (const p of points) {
    p.px = hasNames ? plot[0] + (names.indexOf(p.label) + 0.5) * band : px(p.x);
    p.py = py(p.y);
    p.pBase = py(p.base);
  }
  const labels = !op.xAxis ? [] : hasNames ? names.map((text, i) => ({ text, px: plot[0] + (i + 0.5) * band, isName: true })) : across.ticks.map((v) => ({ text: markText(v, across.ticks), px: px(v), isName: false })).filter((one) => one.px + 4 + widthIn(op, one.text, font) / 2 <= plot[0] + plot[2]);
  const share = dbl(op.barWidth), bar = share !== undefined ? hasNames ? held(share, 0.05, 1) * band : 0 : points.length === 1 ? 28 : hasNames ? band * 0.7 : 8;
  let note;
  if (marked !== undefined) {
    const p = points[marked], span = set ?? [Math.min(0, ...values), Math.max(0, ...values)], along = Math.min(...xs) < Math.max(...xs) ? part(p.x, Math.min(...xs), Math.max(...xs)) : hasSeries || points.length === 1 ? 0.5 : marked / (points.length - 1), value = p.y - (isStacked ? p.base : 0);
    note = {
      px: p.px,
      py: py(value),
      color: p.color,
      dot,
      hasRule: mark.rule === true,
      label: str(mark.label),
      isBelow: part(value, ...span) > 0.75,
      side: along > 0.8 ? 1 : along < 0.2 ? 0 : 0.5
    };
  }
  return {
    plot,
    points,
    domain: [up.low, up.high],
    ticks: texts.map((text, i) => ({ text, py: py(up.ticks[i]) })),
    labels,
    legend,
    bar,
    split,
    note,
    series: hasSeries ? series : undefined,
    goal: goal === undefined ? undefined : py(goal)
  };
}
export function dotsOf(op, resolve, scheme) {
  const [x, y, w, h] = op.local, { across, down, gap } = op, side = Math.min(w / (across + (across - 1) * gap), h / (down + (down - 1) * gap));
  if (!(side > 0.25 && Number.isFinite(side)))
    return [];
  const tone = toneBy(resolve, scheme), full = firstOf(op.style, tone) ?? tone("accent"), ink = firstOf(op.ink, tone) ?? tone("primary"), empty = tone(op.empty) ?? faded(ink, 0.12), radius = side * (own({ square: 0, rounded: 0.28 }, op.shape) ?? 0.5), today = typeof op.today !== "number" ? undefined : Math.trunc(op.today) + (op.today <= -1 ? op.data.length : 0), line = Math.max(1, side * 0.12);
  return op.data.flatMap((item, i) => {
    if (item === null)
      return [];
    const [column, row] = op.byColumns ? [Math.floor(i / down), i % down] : [i % across, Math.floor(i / across)], color = typeof item !== "number" ? tone(item) ?? full : item > 0 ? faded(full, 0.25 + 0.75 * Math.min(item, 1)) : empty;
    return [
      {
        box: [x + column * side * (1 + gap), y + row * side * (1 + gap), side, side],
        radius,
        color,
        ring: i === today && side > line * 2 ? line : 0,
        ink
      }
    ];
  });
}
function smooth(list) {
  const out = [list[0]], handle = (before, a, b) => {
    const [p, q] = [before ? Math.sqrt(far(before, a)) : 0, Math.sqrt(far(a, b))];
    return p > 0.000001 ? [0, 1].map((k) => (a[k] * (2 * p * p + 3 * p * q + q * q) - before[k] * q * q + b[k] * p * p) / (3 * p * (p + q))) : a;
  };
  for (let i = 0;i + 1 < list.length; i++)
    cubic(out, list[i], handle(list[i - 1], list[i], list[i + 1]), handle(list[i + 2], list[i + 1], list[i]), list[i + 1]);
  return out;
}
function words(op, text, x, middle, side, font, style, most = 1 / 0, least = 0) {
  text = shown(op, text).slice(0, 2000);
  for (let kept = [...text.slice(0, 200)];op.widthOf(text, font) * least > most && kept.pop(); )
    text = kept.join("").trimEnd() + "…";
  const free = op.widthOf(text, font), width = Math.min(free, most), size = font.size * width / (free || 1);
  return {
    op: "text",
    lines: [{ text, x: x - side * width, y: middle + size * (0.95 - 1.2 / 2), width }],
    font: { ...font, size },
    style
  };
}
const lineOf = (points, style, lineWidth, more) => ({ op: "stroke", lines: [{ points, isClosed: false }], style, lineWidth, ...more });
const firstOf = (style, tone) => faded(rampOf(style, tone)?.list[0], 1) ?? tone(style);
function chartParts(op, tone) {
  const { plot, points, ticks, labels, legend, bar, split, note, series, goal } = chartPlot(op), [x, y, w, h] = plot, font = op.axisFont ?? CAPTION2, ink = tone(op.axisColor) ?? tone("secondary"), first = firstOf(op.style, tone) ?? tone("accent"), styleOf = (p) => series ? PALETTE[series.indexOf(p.series ?? "") % PALETTE.length] : tone(p.color) ?? op.style, curve = (list) => op.smooth === false || list.length < 3 ? list : smooth(list), parts = [];
  const fill = (shape, local, style, more) => parts.push({ op: "fill", shape, local, style, ...more }), disc = (cx, cy, r, style, more) => fill("circle", [cx - r, cy - r, 2 * r, 2 * r], style, more), rule = (a, b, c, d, alpha, width, more) => parts.push(lineOf([
    [a, b],
    [c, d]
  ], faded(ink, alpha), width, more));
  for (const tick of ticks) {
    rule(x, tick.py, x + w, tick.py, 0.25, 0.5);
    parts.push(words(op, tick.text, x + w + 4, tick.py, 0, font, ink));
  }
  for (const { text, px, isName } of labels)
    text.split(`
`, NAME_LINES).forEach((line, i) => parts.push(words(op, line, isName ? px : px + 4, y + h + 4 + tallOf(font) * (i + 0.5), isName ? 0.5 : 0, font, ink)));
  legend.forEach(({ text, px, py }, i) => {
    disc(px + 4, py, 4, PALETTE[i % PALETTE.length]);
    parts.push(words(op, text, px + 13, py, 0, font, "secondary"));
  });
  const area = (list, style) => {
    if (!list.length)
      return;
    const edge = (pick) => curve(list.map((p) => [p.px, series ? pick(p.py, p.pBase, true) : pick(p.py, p.pBase)])), [upper, lower] = series ? [(a) => a, (_, b) => b] : [Math.min, Math.max];
    parts.push({ op: "fill", lines: [{ points: [...edge(upper), ...edge(lower).reverse()], isClosed: true }], style });
  };
  if (op.kind === "bar")
    for (const p of bar > 0 ? points : []) {
      const box = [p.px - bar / 2, Math.min(p.py, p.pBase), bar, Math.abs(p.pBase - p.py)], radius = held(dbl(op.barRadius) ?? 3, 0, 100);
      if (!series)
        fill(op.barRadius === "capsule" ? "capsule" : "rrect", box, styleOf(p), { radius, dim: p.opacity });
      else {
        const r = p.isTop() ? Math.min(radius, bar / 2, box[3] / 2) : 0;
        if (r)
          fill("rrect", box, styleOf(p), { radius: r });
        fill("rect", [box[0], box[1] + (p.py < p.pBase && r ? box[3] / 2 : 0), bar, r ? box[3] / 2 : box[3]], styleOf(p));
      }
    }
  else if (points.length === 1 || op.kind === "point")
    for (const p of points)
      disc(p.px, p.py, points.length === 1 ? Math.sqrt(90 / Math.PI) : 4, styleOf(p), { dim: p.opacity });
  else
    for (const name of points.length ? series ?? [""] : []) {
      const list = points.filter((p) => (p.series ?? "") === name), style = series ? styleOf(list[0]) : op.style;
      if (op.kind === "area") {
        area(list, style);
        continue;
      }
      const width = held(dbl(op.lineWidth) ?? 2.5, 0.5, 20), body = op.fill === true ? {} : isObject(op.fill) ? op.fill : undefined, end = split === undefined ? list.length : split + 1, line = (part, more) => parts.push(lineOf(curve(part.map((p) => [p.px, p.py])), style, width, { cap: "round", ...more }));
      if (body && !series)
        area(list, { linear: [faded(first, held(finite(body.from) ?? 0.35, 0, 1)), faded(first, held(finite(body.to) ?? 0, 0, 1))] });
      line(list.slice(0, end));
      if (end < list.length)
        line(list.slice(end - 1), { dash: [width * 0.1, width * 2.4], dim: 0.45 });
    }
  if (goal !== undefined)
    rule(x, goal, x + w, goal, 0.6, 1, { cap: "round", dash: [3, 4] });
  if (note) {
    const { px, py, dot, side } = note, color = tone(note.color) ?? first;
    if (note.hasRule)
      rule(px, y, px, y + h, 0.5, 1);
    disc(px, py, dot, faded(color, 0.25));
    disc(px, py, dot / 2, color);
    if (note.label)
      parts.push(words(op, note.label, px + (side - 0.5) * dot, py + (note.isBelow ? 1 : -1) * (dot + 2 + tallOf(font) / 2), side, { ...font, weight: "semibold" }, ink));
  }
  return parts;
}
function meterParts(op, tone) {
  const [x, y, w, h] = op.local, k = held(op.op === "progress" ? op.value : (op.value - op.low) / Math.max(op.high - op.low, 0.0001), 0, 1), tint = tone(op.tint) ?? tone("accent"), [cx, cy] = [x + w / 2, y + h / 2], font = (size, weight, design = "default") => ({ size, weight, design }), fill = (shape, local, style) => ({ op: "fill", shape, local, style }), parts = [];
  const dotted = (track, px, py, r, gap) => {
    const hole = pieces("circle", [px - gap, py - gap, 2 * gap, 2 * gap])[0];
    parts.push({ op: "clip", lines: [...pieces("rect", [x - 1, y - 1, w + 2, h + 2]), { points: hole.points.reverse(), isClosed: true }] }, track, { op: "unclip" }, fill("circle", [px - r, py - r, 2 * r, 2 * r], tint));
  };
  if (op.circular || op.style === "circular" || op.style === "circularCapacity") {
    const line = Math.min(w, h) * 2 / 21, r = (Math.min(w, h) - line) / 2, round = (from, to, style) => {
      const points = [];
      arc(points, cx, cy, r, r, from * Math.PI, to * Math.PI);
      return lineOf(points, style, line, { cap: "round" });
    };
    if (op.style === "circular") {
      const a = (0.75 + 1.5 * k) * Math.PI;
      dotted(round(0.75, 2.25, tint), cx + r * Math.cos(a), cy + r * Math.sin(a), line / 2, r * 10.75 * Math.PI / 180);
      if (op.valueLabel)
        parts.push(words(op, op.valueLabel, cx, cy, 0.5, font(24, "medium"), "primary", 40.67));
      if (op.label)
        parts.push(words(op, op.label, cx, y + 49.3, 0.5, font(11, "medium"), "primary", 35, 0.8));
      return parts;
    }
    parts.push({ op: "stroke", shape: "circle", local: [cx - r, cy - r, 2 * r, 2 * r], style: faded(tint, 0.35), lineWidth: line });
    if (k > 0)
      parts.push(round(-0.5, 2 * k - 0.5, tint));
    if (op.valueLabel)
      parts.push(words(op, op.valueLabel, cx, cy, 0.5, font(29 / 1.2, "medium"), op.ink, 40.67));
    return parts;
  }
  if (op.style === "linear") {
    const value = op.valueLabel ? words(op, op.valueLabel, x, cy, 0, font(17, "semibold", "rounded"), op.ink) : undefined, start = x + 8 + Math.ceil((value?.lines[0].width ?? 0) * 3) / 3, wide = Math.max(x + w - start, 8);
    dotted(fill("capsule", [start, cy - 4, wide, 8], tint), start + 4 + (wide - 8) * k, cy, 4, 8);
    return value ? [...parts, value] : parts;
  }
  const [above, , below] = op.rows ?? [], top = op.rows ? y + above + 4 : cy - 2;
  if (op.rows && op.label)
    parts.push(words(op, op.label, x, y + above / 2, 0, op.font ?? font(17, "regular"), op.ink, w, 1));
  if (op.rows && op.valueLabel)
    parts.push(words(op, op.valueLabel, x, y + h - below / 2, 0, font(below / 1.2, "regular"), op.ink, w, 1));
  return [...parts, fill("capsule", [x, top, w, 4], TRACK), fill("capsule", [x, top, w * k, 4], tint)];
}
const TRACK = { light: "#7676801F", dark: "#7676803D" };
function partsOf(op, resolve, scheme, size, tintFor) {
  op = tintFor(op);
  const [x, y, w, h] = op.local, tone = toneBy(resolve, scheme), fill = (shape, local, style, more) => ({ op: "fill", shape, local, style, ...more });
  if (op.op === "switch")
    return [
      fill("capsule", op.local, op.isOn ? op.tint : op.off ?? "fill"),
      fill("circle", [op.isOn ? x + w - h + 2 : x + 2, y + 2, h - 4, h - 4], "white")
    ];
  if (op.op === "dots")
    return dotsOf(op, resolve, scheme).flatMap(({ box, radius, color, ring, ink }) => [
      fill(radius * 2 < box[2] ? "rrect" : "circle", box, color, { radius }),
      ...ring ? [
        {
          op: "stroke",
          shape: radius * 2 < box[2] ? "rrect" : "circle",
          local: [box[0] + ring / 2, box[1] + ring / 2, box[2] - ring, box[3] - ring],
          radius: Math.max(radius - ring / 2, 0),
          style: ink,
          lineWidth: ring
        }
      ] : []
    ]);
  if (op.op === "chart")
    return chartParts(op, tone);
  if (op.op === "progress" || op.op === "gauge")
    return meterParts(op, tone);
  if ((op.op === "fill" || op.op === "stroke") && !(w > 0 && h > 0))
    return [];
  if (op.shape === "concentric") {
    const t = op.t ?? SAME, [left, top, right, foot] = [t[0] * x + t[4], t[3] * y + t[5], t[0] * (x + w) + t[4], t[3] * (y + h) + t[5]], radius = Math.max(cornerOf(size) - Math.max(Math.min(left, top, size[0] - right, size[1] - foot), 0), op.trim ? 0 : LEAST_CORNER);
    op = { ...op, shape: "rrect", radius, isBorder: op.op === "stroke" && !op.trim };
  }
  if (op.op === "stroke" && op.isBorder)
    return [{ ...op, op: "clip" }, { ...op, lineWidth: op.lineWidth * 2 }, { op: "unclip" }];
  return [op];
}
const groundOf = (root, tone) => [
  { light: "white", dark: "black" },
  firstOf(root.props.containerBackground, tone) ? root.props.containerBackground : "background"
];
function tintsOf(m, root, tone) {
  let tint;
  const usual = () => {
    if (tint)
      return tint;
    const ground = root.props.containerBackground, strength = (c) => Math.max(c.r, c.g, c.b) > 0 ? (1 - Math.min(c.r, c.g, c.b) / Math.max(c.r, c.g, c.b)) * c.a : 0, kind = kindOf(ground), all = (kind ? ground[kind].slice(0, 1000) : [ground]).filter((stop) => color(stop, "light")), stops = kind === "mesh" && ![4, 6, 9].includes(all.length) ? all.slice(0, 1) : all, strengths = stops.map((stop) => strength(color(stop, "light"))), most = Math.max(...strengths);
    return tint = tone(root.props.tint) ?? tone(most >= 0.25 ? stops[strengths.indexOf(most)] : "blue");
  };
  const asked = (path) => {
    let node = m.fitted, found;
    for (const i of [undefined, ...path.split(".").slice(1)]) {
      node = i === undefined ? node : node?.children[i];
      if (node?.type === "Button" || node?.type === "Toggle")
        found = node.props.tint;
    }
    return found;
  };
  return (op) => {
    const style = op.op === "switch" ? op.tint : op.style;
    if (style === undefined || typeof op.path !== "string" || tone(style) && !kindOf(style))
      return op;
    const lost = asked(op.path);
    if (lost === undefined)
      return op;
    if (style === lost)
      return { ...op, [op.op === "switch" ? "tint" : "style"]: tone(lost) ?? usual() };
    if (style?.light?.color !== lost || style.dark?.color !== lost)
      return op;
    const black = (side) => ({ color: "black", opacity: side.opacity });
    return { ...op, style: faded(usual(), tone({ light: black(style.light), dark: black(style.dark) }).a) };
  };
}
const linesOf = (part) => part.lines ?? pieces(part.shape, part.local, part.d, part.radius);
function boxOf(part) {
  if (!part.lines)
    return part.local;
  const all = part.lines.flatMap((line) => line.points), [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])], [x, y] = [Math.min(...xs), Math.min(...ys)];
  const span = (v) => v < 0.005 ? 0 : v;
  return [x, y, span(Math.max(...xs) - x), span(Math.max(...ys) - y)];
}
function effectOf(fx, tone) {
  const s = isObject(fx.shadow) ? fx.shadow : undefined;
  return {
    blur: Math.max(fx.blur ?? 0, 0),
    shadow: s && {
      c: tone(s.color) ?? { r: 0, g: 0, b: 0, a: 0.25 },
      radius: Math.max(dbl(s.radius) ?? 4, 0),
      x: dbl(s.x) ?? 0,
      y: dbl(s.y) ?? 2
    }
  };
}
export const groupOpacity = (list = [], end) => list.slice(0, end).findLast((fx) => (isObject(fx.shadow) || fx.isWhole) && fx.opacity > 0)?.opacity ?? 1;
function inGroups(paint, open, close, draw) {
  let now = [];
  for (const op of paint) {
    const next = op.fx ?? [];
    let same = 0;
    while (same < now.length && now[same] === next[same])
      same++;
    for (let i = now.length;i > same; i--)
      close();
    for (let i = same;i < next.length; i++)
      open(next[i], op, groupOpacity(next, i + 1) / groupOpacity(next, i));
    now = next;
    draw(op, (op.opacity ?? 1) / (next.length ? groupOpacity(next) : 1));
  }
  now.forEach(close);
}
function blurred(px, count, sigma, step, next, [first, last], [from, to]) {
  const r = Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2), n = last - first + 1;
  if (r < 1)
    return;
  let [a, b] = [new Float64Array(n), new Float64Array(n)];
  for (let j = from;j <= to; j++)
    for (let k = 0;k < count; k++) {
      const base = (j * next + first * step) * count + k;
      for (let i = 0;i < n; i++)
        a[i] = px[base + i * step * count];
      for (let pass = 0;pass < 3; pass++) {
        let sum = 0;
        for (let i = 0;i < Math.min(r, n); i++)
          sum += a[i];
        for (let i = 0;i < n; i++) {
          if (i + r < n)
            sum += a[i + r];
          if (i > r)
            sum -= a[i - r - 1];
          b[i] = sum / (2 * r + 1);
        }
        [a, b] = [b, a];
      }
      for (let i = 0;i < n; i++)
        px[base + i * step * count] = a[i];
    }
}
export function raster(m, root, resolve, side = 48, sub = 3, cover = COVER, wanted) {
  const n = side * sub, [W, H] = m.size;
  const blank = (count) => ({ px: new Float32Array(n * n * count), left: n, top: n, right: -1, foot: -1 }), grow = (one, left, top, right, foot) => {
    one.left = Math.max(Math.min(one.left, left), 0);
    one.top = Math.max(Math.min(one.top, top), 0);
    one.right = Math.min(Math.max(one.right, right), n - 1);
    one.foot = Math.min(Math.max(one.foot, foot), n - 1);
  };
  let layer = blank(4), mask, spreading = 0;
  const layers = [], masks = [];
  const isOut = (i, j) => mask !== undefined && !mask[j * n + i] || wanted !== undefined && !spreading && !wanted[(j / sub | 0) * side + (i / sub | 0)];
  const counts = wanted && new Int32Array((side + 1) ** 2);
  if (wanted)
    for (let j = 0;j < side; j++)
      for (let i = 0, row = 0;i < side; i++)
        counts[(j + 1) * (side + 1) + i + 1] = counts[j * (side + 1) + i + 1] + (row += wanted[j * side + i]);
  const isIdle = (t, [x, y, w, h], pad) => {
    if (!wanted || spreading || t[1] || t[2])
      return false;
    const cells = (a, b, length) => [
      held(Math.floor(Math.min(a, b) / length * side), 0, side),
      held(Math.ceil(Math.max(a, b) / length * side), 0, side)
    ], [i0, i1] = cells(t[0] * (x - pad) + t[4], t[0] * (x + w + pad) + t[4], W), [j0, j1] = cells(t[3] * (y - pad) + t[5], t[3] * (y + h + pad) + t[5], H);
    return counts[j1 * (side + 1) + i1] - counts[j0 * (side + 1) + i1] - counts[j1 * (side + 1) + i0] + counts[j0 * (side + 1) + i0] === 0;
  };
  const isRowIdle = (j) => wanted !== undefined && !spreading && counts[((j / sub | 0) + 2) * (side + 1) - 1] === counts[((j / sub | 0) + 1) * (side + 1) - 1];
  const blend = (i, c, alpha) => {
    const a = c.a * alpha, px = layer.px;
    px[i] += c.r * a - px[i] * a;
    px[i + 1] += c.g * a - px[i + 1] * a;
    px[i + 2] += c.b * a - px[i + 2] * a;
    px[i + 3] += a - px[i + 3] * a;
  };
  const turns = new Int32Array(n * (n + 1));
  const scan = (polygons, t, run) => {
    const [a, b, c, d, e, f] = [t[0] / W * n, t[1] / H * n, t[2] / W * n, t[3] / H * n, t[4] / W * n - 0.5, t[5] / H * n - 0.5];
    let [left, top, right, foot] = [n, n, -1, -1];
    for (const { points } of polygons) {
      const last = points.at(-1) ?? [0, 0];
      let ax = a * last[0] + c * last[1] + e, ay = b * last[0] + d * last[1] + f;
      for (const p of points) {
        const bx = a * p[0] + c * p[1] + e, by = b * p[0] + d * p[1] + f, j0 = Math.max(Math.ceil(Math.min(ay, by)), 0), j1 = Math.min(Math.ceil(Math.max(ay, by)) - 1, n - 1);
        if (j0 <= j1) {
          const slope = (bx - ax) / (by - ay), turn = by > ay ? 1 : -1;
          for (let j = j0;j <= j1; j++) {
            const i = held(Math.ceil(ax + (j - ay) * slope), 0, n);
            turns[j * (n + 1) + i] += turn;
            if (i < left)
              left = i;
            if (i > right)
              right = i;
          }
          if (j0 < top)
            top = j0;
          if (j1 > foot)
            foot = j1;
        }
        ax = bx;
        ay = by;
      }
    }
    grow(layer, left, top, right - 1, foot);
    for (let j = top;j <= foot; j++)
      for (let i = left, at = j * (n + 1) + left, sum = 0, from = 0;i <= right; i++, at++) {
        const turn = turns[at];
        if (!turn)
          continue;
        turns[at] = 0;
        if (!sum)
          from = i;
        sum += turn;
        if (!sum)
          run(j, from, i - 1);
      }
  };
  const each = (t, polygons, box, test) => {
    const back = invert(t);
    scan(polygons, t, (j, from, to) => {
      if (isRowIdle(j))
        return;
      const Y = (j + 0.5) / n * H;
      for (let i = from;i <= to; i++) {
        if (isOut(i, j))
          continue;
        const X = (i + 0.5) / n * W;
        test(back[0] * X + back[2] * Y + back[4] - box[0], back[1] * X + back[3] * Y + back[5] - box[1], (j * n + i) * 4);
      }
    });
  };
  const area = (t, polygons, box, style, alpha) => {
    const paint = shader(style, resolve), [, , w, h] = box;
    if (!paint.flat)
      return each(t, polygons, box, (x, y, i) => blend(i, paint(x / w, y / h, w, h), alpha));
    const { r, g, b } = paint.flat, a = paint.flat.a * alpha, rest = 1 - a;
    if (a > 0)
      scan(polygons, t, (j, from, to) => {
        if (isRowIdle(j))
          return;
        const px = layer.px, isFree = !mask && (!wanted || spreading);
        for (let i = from, at = (j * n + from) * 4;i <= to; i++, at += 4)
          if (isFree || !isOut(i, j)) {
            px[at] = r * a + px[at] * rest;
            px[at + 1] = g * a + px[at + 1] * rest;
            px[at + 2] = b * a + px[at + 2] * rest;
            px[at + 3] = a + px[at + 3] * rest;
          }
      });
  };
  const tone = toneBy(resolve, "light"), tintFor = tintsOf(m, root, tone);
  for (const style of groundOf(root, tone))
    area(SAME, pieces("rect", [0, 0, W, H]), [0, 0, W, H], style, 1);
  const drawPart = (op, t, alpha) => {
    if (op.op === "clip") {
      const next = new Uint8Array(n * n), last = mask;
      scan(linesOf(op), t, (j, from, to) => {
        for (let i = j * n + from;i <= j * n + to; i++)
          next[i] = last ? last[i] : 1;
      });
      masks.push(mask);
      mask = next;
    } else if (op.op === "unclip")
      mask = masks.pop();
    else if (op.shape && op.shape !== "path" && isIdle(t, op.local, op.lineWidth ?? 0))
      return;
    else if (op.op === "fill")
      area(t, linesOf(op), boxOf(op), op.style, alpha);
    else if (op.op === "stroke") {
      const dash = dashOf(op.dash), lines = trimmed(linesOf(op), op.trim);
      area(t, stroked(dash ? dashed(lines, dash) : lines, op.lineWidth, capOf(op)), boxOf(op), op.style, alpha);
    } else if (op.op === "text") {
      const c = shader(op.style, resolve)(0.5, 0.5, 1, 1) ?? resolve("primary", "light"), ink = own(INK, op.font.weight) ?? INK.regular, { size, design } = op.font, pitch = size * 0.36;
      const runs = (line) => emojiIn(design).test(line.text) ? apart(line, size, (text) => text.length, emojiIn(design)) : [line];
      for (const line of op.lines.flatMap(runs)) {
        if (!line.text.trim())
          continue;
        const text = line.text.slice(0, 400), [up, down] = reachOf(text, size, design);
        if (line.isEmoji) {
          const [w, h] = [line.width, size * (up + down)], inset = (1 - EMOJI_SIDE) / 2, box = [line.x + w * inset, line.y - size * up + h * inset, w * EMOJI_SIDE, h * EMOJI_SIDE];
          area(t, pieces("ellipse", box), box, EMOJI_TONE, alpha);
          continue;
        }
        const tails = /[\u0600-\u1DFF\u2500-\uFFFF]/.test(text) ? 0.06 : 0.02, box = [line.x, line.y - size * up, line.width, size * (up + Math.min(down, tails))], high = cover.high * (text.match(TALL)?.length ?? 0) / Math.max(text.replace(/\s/g, "").length, 1);
        each(t, pieces("rect", box), box, (x, y, i) => {
          if (x / pitch % 1 < ink * (y < size * (up - 0.53) ? high : cover.low))
            blend(i, c, alpha);
        });
      }
    } else if (op.op === "symbol") {
      const [x, y, w, h] = op.local, isSolid = ICON_STYLES.includes(op.look) ? op.look === "fill" : /filled$/i.test(op.name), isBold = op.look === "bold" || op.isBold && !ICON_STYLES.includes(op.look), k = isSolid ? cover.solid : 0.8, ink = isSolid ? 1 : cover.symbol * (/[^\w-]/.test(op.name) ? 0.5 : 1) * (isBold ? op.isPart ? 1.25 : 1.5 : 1);
      if (op.look === "duotone") {
        const k = cover.solid;
        area(t, pieces("ellipse", [x + w * (1 - k) / 2, y + h * (1 - k) / 2, w * k, h * k]), op.local, op.fill ?? op.style, alpha * (op.fill === undefined ? 0.2 : 1));
      }
      area(t, pieces(isSolid ? "ellipse" : "rect", [x + w * (1 - k) / 2, y + h * (1 - k) / 2, w * k, h * k]), op.local, op.style, alpha * ink);
    }
  };
  const soft = (one, count, sigma) => {
    const [sx, sy] = [sigma * n / W, sigma * n / H], { top, foot } = one;
    grow(one, one.left - Math.ceil(3 * sx), top - Math.ceil(3 * sy), one.right + Math.ceil(3 * sx), foot + Math.ceil(3 * sy));
    blurred(one.px, count, sx, 1, n, [one.left, one.right], [top, foot]);
    blurred(one.px, count, sy, n, 1, [one.top, one.foot], [one.left, one.right]);
  };
  const open = (fx, op, alpha) => {
    layers.push({ under: layer, outer: mask, fx, t: op.t ?? SAME, alpha });
    if (isObject(fx.shadow) || fx.blur)
      spreading++;
    layer = blank(4);
    mask = undefined;
  };
  const close = () => {
    const group = layer, { under, outer, fx, t, alpha } = layers.pop(), { blur, shadow } = effectOf(fx, tone), zoom = Math.sqrt(Math.abs(t[0] * t[3] - t[1] * t[2]));
    if (isObject(fx.shadow) || fx.blur)
      spreading--;
    mask = outer;
    layer = under;
    if (group.top > group.foot || group.left > group.right)
      return;
    if (shadow) {
      const cast = { ...group, px: new Float64Array(n * n) }, dx = Math.round((t[0] * shadow.x + t[2] * shadow.y) / W * n), dy = Math.round((t[1] * shadow.x + t[3] * shadow.y) / H * n), { r, g, b, a } = shadow.c;
      for (let i = group.top * n;i < (group.foot + 1) * n; i++)
        cast.px[i] = group.px[i * 4 + 3];
      soft(cast, 1, shadow.radius * SHADOW * zoom);
      grow(group, cast.left + dx, cast.top + dy, cast.right + dx, cast.foot + dy);
      for (let j = Math.max(cast.top + dy, 0);j <= Math.min(cast.foot + dy, n - 1); j++)
        for (let i = Math.max(cast.left + dx, 0);i <= Math.min(cast.right + dx, n - 1); i++) {
          const at = (j * n + i) * 4, k = cast.px[(j - dy) * n + i - dx] * a * (1 - group.px[at + 3]);
          group.px[at] += r * k;
          group.px[at + 1] += g * k;
          group.px[at + 2] += b * k;
          group.px[at + 3] += k;
        }
    }
    if (blur)
      soft(group, 4, blur * BLUR * zoom);
    grow(layer, group.left, group.top, group.right, group.foot);
    for (let j = group.top;j <= group.foot; j++)
      for (let i = group.left;i <= group.right; i++) {
        const at = (j * n + i) * 4, rest = 1 - group.px[at + 3] * alpha;
        if (rest < 1 && !isOut(i, j))
          for (let k = at;k < at + 4; k++)
            layer.px[k] = group.px[k] * alpha + layer.px[k] * rest;
      }
  };
  inGroups(m.paint, open, close, (op, alpha) => {
    const t = op.t ?? SAME;
    if (!(Math.abs(t[0] * t[3] - t[1] * t[2]) > 0.000000000001) && op.op !== "clip" && op.op !== "unclip")
      return;
    for (const part of partsOf(op, resolve, "light", m.size, tintFor))
      drawPart(part, t, alpha * (part.dim ?? 1));
  });
  const out = new Float64Array(side * side * 3), px = layer.px;
  for (let j = 0;j < n; j++)
    for (let i = isRowIdle(j) ? n : 0, from = j * n * 4;i < n; i++, from += 4) {
      const to = ((j / sub | 0) * side + (i / sub | 0)) * 3;
      out[to] += px[from] / (sub * sub);
      out[to + 1] += px[from + 1] / (sub * sub);
      out[to + 2] += px[from + 2] / (sub * sub);
    }
  return out;
}
export function colors(m, root, resolve, cover) {
  const side = 48, px = raster(m, root, resolve, side, 3, cover), counts = new Map;
  let hits = 0;
  for (let i = 0;i < px.length; i += 3) {
    const [r, g, b] = [px[i], px[i + 1], px[i + 2]].map((x) => Math.min(255, Math.max(0, Math.round(x * 255))));
    const high = Math.max(r, g, b), low = Math.min(r, g, b);
    if (high > 0 && (high - low) / high > 0.25)
      hits++;
    const key = r >> 4 << 8 | g >> 4 << 4 | b >> 4;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const all = side * side, hex = (x) => x.toString(16).toUpperCase();
  const palette = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([key, count]) => ["#" + hex(key >> 8) + "8" + hex(key >> 4 & 15) + "8" + hex(key & 15) + "8", count / all]);
  return { colored: hits / all, palette };
}
const escapeText = (s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const WEIGHT_NUMBERS = {
  ultraLight: 100,
  thin: 200,
  light: 300,
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  heavy: 800,
  black: 900
};
const FAMILIES = {
  default: "Inter, Arial, sans-serif",
  rounded: "Nunito, Inter, Arial, sans-serif",
  serif: 'Georgia, "DejaVu Serif", serif',
  monospaced: '"DejaVu Sans Mono", monospace'
};
const pathOf = (lines) => lines.map(({ points, isClosed }) => points.map((p, i) => (i ? "L" : "M") + n2(p[0]) + " " + n2(p[1])).join("") + (isClosed ? "Z" : "")).join("");
const n3 = (x) => String(Math.round(x * 1000) / 1000);
function apart(line, size, free, pattern) {
  const runs = [];
  for (const c of chars(line.text.slice(0, 2000))) {
    const isEmoji = pattern.test(c);
    if (isEmoji || !runs.length || runs.at(-1).isEmoji)
      runs.push({ text: isEmoji ? c.replace(/^(\P{Emoji_Presentation})(?!\uFE0F)\uFE0E?/u, "$1️") : c, isEmoji });
    else
      runs.at(-1).text += c;
  }
  const sum = (isEmoji) => runs.reduce((all, run) => all + (run.isEmoji === isEmoji ? free(run.text) : 0), 0), count = runs.filter((run) => run.isEmoji).length, room = sum(false) > 0 ? Math.min(size * 1.2, line.width / count) : line.width / count, k = (line.width - room * count) / sum(false);
  if (Number.isNaN(sum(false)))
    return [line];
  let x = line.x;
  return runs.map((run) => {
    const width = run.isEmoji ? room : free(run.text) * k;
    x += width;
    return { ...run, x: x - width, y: line.y, width };
  });
}
const tag = (name, attributes, inner) => "<" + name + Object.entries(attributes).map(([key, v]) => v === undefined ? "" : " " + key + '="' + (typeof v === "number" ? n2(v) : escapeText(String(v))) + '"').join("") + (inner === undefined ? "/>" : ">" + inner + "</" + name.split(" ")[0] + ">");
const SHEEN = { linear: ["#FFFFFF20", "#FFFFFF0B"] }, RAISED = { background: "#1C1C1E", secondaryBackground: "#2C2C2E", tertiaryBackground: "#3A3A3C" };
const raised = (v) => own(RAISED, v) ?? (isObject(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === "light" ? x : raised(x)])) : v);
function offsetSeen(c, share) {
  const { minimumWhiteTextRatio, mostOffsetBlack } = SWIFT.Contrast, isLight = 1.05 / (luminance(c) + 0.05) < minimumWhiteTextRatio, less = isLight ? share : Math.min(share, [c.r, c.g, c.b].sort((a, b) => a - b)[1]), part = (x, black) => held((x - less) / (1 - share), 0, x) * (1 - black), seen = (black) => over({ r: 1, g: 1, b: 1, a: share }, { r: part(c.r, black), g: part(c.g, black), b: part(c.b, black) });
  let black = 0;
  while (!isLight && black < mostOffsetBlack && luminance(seen(black)) > luminance(c) * 1.001)
    black += 0.01;
  return new Tone(seen(black));
}
function underSheen([base, ground], tone) {
  const hasName = (v) => !isObject(v) ? !str(v).startsWith("#") : tone(v.light) && tone(v.dark) ? hasName(v.light) || hasName(v.dark) : hasName(v.color), kind = rampOf(ground, tone)?.kind, stops = (kind ? ground[kindOf(ground)].slice(0, 1000) : [ground]).filter(tone).slice(0, kind === "flat" ? 1 : undefined), [top, bottom] = SHEEN.linear.map((white) => tone(white).a);
  if (stops.length > SWIFT.Contrast.mostOffsetColors || stops.some((v) => tone(v).a < 1 || hasName(v)))
    return [base, ground, SHEEN];
  if (stops.length === 1)
    return [{ linear: [offsetSeen(tone(stops[0]), top), offsetSeen(tone(stops[0]), bottom)] }];
  return [{ ...ground, [kind]: ground[kind].map((v) => tone(v) && offsetSeen(tone(v), (top + bottom) / 2)) }];
}
export const ICON_STYLES = ["regular", "bold", "fill", "duotone"];
export function phosphorOf(icons, name) {
  if (!icons || name.length > 40)
    return;
  const key = name.toLowerCase().replaceAll("-", ""), alias = name.includes("-") ? undefined : icons.aliases.get(key), row = icons.drawings.get(alias ? alias[1].replaceAll("-", "") : key);
  return row && { row, flag: alias?.[2] };
}
export function svg(m, root, colorOf, zoom = 2, { scheme = "light", icons, widthOf, imageOf } = {}) {
  const [W, H] = m.size, resolve = scheme === "dark" ? (v) => colorOf(raised(v), scheme) : colorOf, defs = [], body = [];
  const css = (c) => "rgb(" + [c.r, c.g, c.b].map((x) => Math.round(x * 255)).join(",") + ")";
  const tone = toneBy(resolve, scheme), tintFor = tintsOf(m, root, tone);
  const stop = (c, at) => tag("stop", { offset: n3(at), "stop-color": css(c), "stop-opacity": c.a === 1 ? undefined : c.a });
  let written = 0, hasPhosphor = false;
  const isFull = (more) => (written += more) > 20000;
  const rampStops = (ramp) => isFull(ramp.list.length) && ramp.list.length > 9 ? ramp.few ??= Array.from({ length: 9 }, (_, i) => stop(rampAt(ramp, i / 8), i / 8)).join("") : ramp.list.map((c, i) => stop(c, ramp.at[i])).join("");
  const define = (name, attributes, inner) => "url(#d" + (defs.push(tag(name, { id: "d" + defs.length, ...attributes }, inner)) - 1) + ")";
  const paint = (style = "primary", key, [x, y, w, h] = [0, 0, 0, 0]) => {
    const ramp = rampOf(style, tone), kind = ramp?.list.length > 1 ? ramp.kind : undefined, radius = dbl(style?.radius) ?? 200, flat = (c, name) => c ? { [name]: css(c), [name + "-opacity"]: c.a } : { [name]: "none" };
    if (kind === "linear" || kind === "radial" && radius > 0) {
      const at = (name, usual) => (own(POINTS, name) ?? usual).map((k, i) => i ? y + k * h : x + k * w), [[x1, y1], [x2, y2], [cx, cy]] = [at(style.from, POINTS.top), at(style.to, POINTS.bottom), at(style.center, POINTS.center)], stops = rampStops(ramp);
      if (kind === "linear" && n2(x1) === n2(x2) && n2(y1) === n2(y2))
        return flat(ramp.list.at(-1), key);
      return {
        [key]: define(kind + "Gradient", { gradientUnits: "userSpaceOnUse", ...kind === "linear" ? { x1, y1, x2, y2 } : { cx, cy, r: radius } }, stops)
      };
    }
    if (!(kind === "mesh" || kind === "angular") || !(w > 0 && h > 0))
      return flat(ramp ? ramp.list[0] : tone(style), key);
    const pad = key === "stroke" ? 100 : 0, wedge = (points, c) => tag("path", { d: pathOf([{ points, isClosed: true }]), ...flat(c, "fill"), "shape-rendering": "crispEdges" }), slices = [];
    if (kind === "mesh") {
      const mesh = ramp.mesh ??= meshOf(ramp.list), fine = held(Math.ceil(h / 6), 1, 32), down = isFull(9 * fine) ? 1 : fine;
      for (let j = 0;j < down; j++) {
        const stops = Array.from({ length: 9 }, (_, i) => stop(mesh(i / 8, (j + 0.5) / down), i / 8)), strip = { x: pad, y: pad + j * h / down, width: w, height: h / down, "shape-rendering": "crispEdges" };
        slices.push(tag("rect", { ...strip, fill: define("linearGradient", {}, stops.join("")) }));
      }
    } else {
      const fine = held(Math.ceil(w + h), 12, 120), count = isFull(fine) ? 12 : fine, rim = (k, r) => [pad + w / 2 + r * Math.cos(2 * k * Math.PI / count), pad + h / 2 + r * Math.sin(2 * k * Math.PI / count)];
      for (let i = 0, r = w + h + 2 * pad;i < count; i++)
        slices.push(wedge([rim(0, 0), rim(i, r), rim(i + 1, r)], rampAt(ramp, (i + 0.5) / count)));
    }
    const room = { x: x - pad, y: y - pad, width: w + 2 * pad, height: h + 2 * pad };
    return { [key]: define("pattern", { patternUnits: "userSpaceOnUse", ...room }, slices.join("")) };
  };
  const outline = (op, more) => {
    if (op.lines || op.trim)
      return tag("path", { d: pathOf(trimmed(linesOf(op), op.trim)), ...more });
    if (op.shape === "path")
      return tag("path", { d: drawn(op.local, op.d, true).text, ...more });
    const [x, y, w, h] = op.local, r = radiusOf(op.shape, w, h, op.radius);
    if (op.shape === "circle")
      return tag("circle", { cx: x + w / 2, cy: y + h / 2, r: Math.max(Math.min(w, h) / 2, 0), ...more });
    if (op.shape === "ellipse")
      return tag("ellipse", { cx: x + w / 2, cy: y + h / 2, rx: w / 2, ry: h / 2, ...more });
    if (!(r > 0.05))
      return tag("rect", { x, y, width: Math.max(w, 0), height: Math.max(h, 0), ...more });
    const steps = corners(op.local, r).map((step, i) => (step.length > 1 ? "C" : i ? "L" : "M") + step.flat().map(n2).join(" "));
    return tag("path", { d: steps.join("") + "Z", ...more });
  };
  const matrix = (t) => t.every((v, i) => v === SAME[i]) ? undefined : "matrix(" + t.map((v) => Math.round(v * 1e4) / 1e4).join(" ") + ")";
  const draw = (op) => {
    if (op.drawing && imageOf) {
      const [x, y, width, height] = op.local;
      return tag("image", { x, y, width, height, preserveAspectRatio: "none", href: imageOf(op.drawing, zoom) });
    }
    if (op.op === "fill")
      return outline(op, paint(op.style, "fill", boxOf(op)));
    if (op.op === "stroke") {
      const cap = capOf(op);
      return outline(op, {
        fill: "none",
        ...paint(op.style, "stroke", boxOf(op)),
        "stroke-width": op.lineWidth,
        "stroke-linecap": cap,
        "stroke-linejoin": cap === "round" ? cap : undefined,
        "stroke-dasharray": dashOf(op.dash)?.map(n2).join(" ")
      });
    }
    if (op.op === "text") {
      const family = own(FAMILIES, op.font.design) ?? FAMILIES.default, weight = own(WEIGHT_NUMBERS, op.font.weight) ?? 400, { size, italic } = op.font, tracking = op.tracking ?? 0, box = op.local, pattern = emojiIn(op.font.design), free = (text) => widthOf?.(text, family, weight, !!italic) * size;
      return op.lines.filter((line) => line.text).flatMap((line) => widthOf && pattern.test(line.text) && !/[\u0590-\u08FF]/.test(line.text) ? apart(line, size, free, pattern) : [line]).map(({ x, y, width, text, isEmoji }) => {
        const k = held((width - tracking * [...text].length) / free(text), 0.3, 3);
        return tag("text font-family='" + family + "'", {
          ...k > 0 ? {
            transform: "translate(" + n2(x) + " " + n2(y) + ") scale(" + n3(k) + " " + (isEmoji ? n3(k) : 1) + ")",
            "letter-spacing": tracking ? tracking / k : undefined
          } : { x, y, textLength: width, lengthAdjust: "spacingAndGlyphs" },
          "font-size": size,
          "font-weight": weight,
          "font-style": italic ? "italic" : undefined,
          "text-decoration": op.strike ? "line-through" : undefined,
          "xml:space": "preserve",
          ...paint(op.style, "fill", k > 0 && box ? [(box[0] - x) / k, box[1] - y, box[2] / k, box[3]] : box)
        }, escapeText(text));
      }).join("");
    }
    if (op.op !== "symbol")
      return "";
    const [x, y, w, h] = op.local, [cx, cy] = [x + w / 2, y + h / 2], r = op.size > 0 ? op.size * 0.6 : Math.min(w, h) / 2, phosphor = phosphorOf(icons, String(op.name)) ?? phosphorOf(icons, String(own(icons?.own, op.name) ?? "placeholder")), shape = own(icons?.own, op.name) ?? own(icons?.own, "placeholder"), title = tag("title", {}, escapeText(String(op.name)));
    if (phosphor) {
      const [, , regular, , filled, lines, back] = phosphor.row, look = [op.look, phosphor.flag].find((one) => ICON_STYLES.includes(one)) ?? (op.isBold ? "bold" : "regular"), [flip, grid, ink, half] = [phosphor.flag === "flip" ? -1 : 1, [0, 0, 256, 256], op.style, r * 0.92];
      hasPhosphor = true;
      return tag("g", { transform: "translate(" + n2(cx - flip * half) + " " + n2(cy - half) + ") scale(" + [flip, 1].map((k) => +(k * half / 128).toFixed(5)).join(" ") + ")" }, title + (look === "duotone" && back ? tag("path", { d: back, ...paint(op.fill ?? ink, "fill", grid), opacity: op.fill === undefined ? 0.2 : undefined }) : "") + tag("path", {
        d: look === "fill" ? filled : look === "duotone" && lines || regular,
        ...paint(ink, "fill", grid),
        ...look === "bold" ? { "stroke-width": 8, "stroke-linejoin": "round", ...paint(ink, "stroke", grid) } : {}
      }));
    }
    if (typeof shape !== "string")
      return tag("g", paint(op.style, "fill", op.local), title + tag("circle", { cx, cy, r: r * 0.86, opacity: 0.35 }) + tag("circle", { cx, cy, r: r * 0.4 }));
    const grid = [0, 0, 20, 20];
    return tag("g", {
      transform: "translate(" + n2(cx - r) + " " + n2(cy - r) + ") scale(" + n3(r / 10) + ")",
      ...paint(op.style, "fill", grid),
      ...op.isBold ? { "stroke-width": 0.31, ...paint(op.style, "stroke", grid) } : {}
    }, title + tag("path", { d: shape }));
  };
  const begin = (attributes) => body.push(tag("g", attributes).replace(/\/>$/, ">")), end = () => body.push("</g>");
  const open = (fx, op, alpha) => {
    const { blur, shadow } = effectOf(fx, tone), t = op.t ?? SAME, k = Math.sqrt(Math.abs(t[0] * t[3] - t[1] * t[2])), steps = [tag("feOffset", { in: shadow ? "SourceAlpha" : undefined })];
    if (shadow)
      steps.push(shadow.radius ? tag("feGaussianBlur", { stdDeviation: shadow.radius * SHADOW * k }) : "", tag("feOffset", { dx: t[0] * shadow.x + t[2] * shadow.y, dy: t[1] * shadow.x + t[3] * shadow.y, result: "s" }), tag("feFlood", { "flood-color": css(shadow.c), "flood-opacity": shadow.c.a }), tag("feComposite", { in2: "s", operator: "in" }), tag("feMerge", {}, tag("feMergeNode", {}) + tag("feMergeNode", { in: "SourceGraphic" })));
    if (blur)
      steps.push(tag("feGaussianBlur", { stdDeviation: blur * BLUR * k }));
    const room = { filterUnits: "userSpaceOnUse", x: 0, y: 0, width: W, height: H, "color-interpolation-filters": "sRGB" };
    begin({ filter: shadow || blur ? define("filter", room, steps.join("")) : undefined, opacity: alpha === 1 ? undefined : alpha });
  };
  inGroups(m.paint, open, end, (op, alpha) => {
    const transform = matrix(op.t ?? SAME);
    for (const part of partsOf(op, resolve, scheme, m.size, tintFor)) {
      const opacity = alpha * (part.dim ?? 1);
      if (part.op === "clip")
        begin({ "clip-path": define("clipPath", {}, outline({ ...part, trim: undefined }, { transform })) });
      else if (part.op === "unclip")
        end();
      else if (!transform && opacity === 1)
        body.push(draw(part));
      else
        body.push(tag("g", { transform, opacity: opacity === 1 ? undefined : opacity }, draw(part)));
    }
  });
  const all = [0, 0, W, H], ground = underSheen(groundOf(root, tone), tone).map((style) => draw({ op: "fill", shape: "rect", local: all, style })), edge = define("clipPath", {}, outline({ shape: "rrect", local: all, radius: cornerOf(m.size) }));
  return tag("svg", { xmlns: "http://www.w3.org/2000/svg", width: W * zoom, height: H * zoom, viewBox: all.map(n2).join(" ") }, (hasPhosphor ? "<!-- Phosphor Icons. " + escapeText(icons.license.trim().replace(/\s+/g, " ")) + " -->" : "") + tag("defs", {}, defs.join("")) + tag("g", { "clip-path": edge }, ground.join("") + body.join("")));
}

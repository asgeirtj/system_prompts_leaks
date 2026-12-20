const { min, max, abs, floor, ceil, sqrt, PI } = Math;
const SUB = 4;
export const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
function inverse([a, b, c, d, e, f]) {
  const det = a * d - b * c || 0.000000000001;
  return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det];
}
function moved(points, m) {
  for (let i = 0;i < points.length; i += 2) {
    const x = points[i], y = points[i + 1];
    points[i] = m[0] * x + m[2] * y + m[4];
    points[i + 1] = m[1] * x + m[3] * y + m[5];
  }
  return points;
}
const surface = ({ x, y, w, h }, channels = 4) => ({ x, y, w, h, data: new Float32Array(w * h * channels) });
const grown = (b, by) => ({ x: b.x - by, y: b.y - by, w: b.w + 2 * by, h: b.h + 2 * by });
function within(a, b) {
  const x = max(a.x, b.x), y = max(a.y, b.y);
  return { x, y, w: max(min(a.x + a.w, b.x + b.w) - x, 0), h: max(min(a.y + a.h, b.y + b.h) - y, 0) };
}
function joined(a, b) {
  if (!a)
    return b;
  const x = min(a.x, b.x), y = min(a.y, b.y);
  return { x, y, w: max(a.x + a.w, b.x + b.w) - x, h: max(a.y + a.h, b.y + b.h) - y };
}
function flatten(d, scale) {
  const lines = [];
  let line;
  for (const [, step, rest] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/gi)) {
    const n = (rest.match(/-?[\d.]+(?:e[-+]?\d+)?/g) ?? []).map((v) => v * scale);
    if (step === "Z" || step === "z") {
      if (line)
        line.isClosed = true;
      continue;
    }
    if (step === "M" || !line)
      lines.push(line = { points: n.slice(0, 2) });
    else if (line.isClosed)
      lines.push(line = { points: line.points.slice(0, 2) });
    if (step === "M")
      continue;
    const p = line.points, x = p[p.length - 2], y = p[p.length - 1];
    if (step === "L") {
      p.push(n[0], n[1]);
      continue;
    }
    const [ax, ay, bx, by, cx, cy] = step === "C" ? n : [(x + 2 * n[0]) / 3, (y + 2 * n[1]) / 3, (n[2] + 2 * n[0]) / 3, (n[3] + 2 * n[1]) / 3, n[2], n[3]], count = min(ceil(sqrt(4 * (abs(x - 2 * ax + bx) + abs(y - 2 * ay + by) + abs(ax - 2 * bx + cx) + abs(ay - 2 * by + cy)))) + 1, 64);
    for (let i = 1;i <= count; i++) {
      const t = i / count, u = 1 - t;
      p.push(u * u * u * x + 3 * u * t * (u * ax + t * bx) + t * t * t * cx, u * u * u * y + 3 * u * t * (u * ay + t * by) + t * t * t * cy);
    }
  }
  return lines;
}
function dashed({ points, isClosed }, given, offset) {
  const dash = given.length % 2 ? [...given, ...given] : given, total = dash.reduce((a, b) => a + b), p = isClosed ? [...points, points[0], points[1]] : points, lines = [];
  let at = 0, left = dash[0] - (offset % total + total) % total;
  while (left < 0)
    left += dash[++at % dash.length];
  if (at % 2 === 0)
    lines.push({ points: [p[0], p[1]] });
  for (let i = 2;i < p.length; i += 2) {
    const dx = p[i] - p[i - 2], dy = p[i + 1] - p[i - 1], length = sqrt(dx * dx + dy * dy);
    for (;left < length && at < 40000; left += dash[++at % dash.length]) {
      if (at % 2)
        lines.push({ points: [] });
      lines.at(-1).points.push(p[i - 2] + dx * left / length, p[i - 1] + dy * left / length);
    }
    left -= length;
    if (at % 2 === 0)
      lines.at(-1).points.push(p[i], p[i + 1]);
  }
  return lines;
}
function stroked(lines, { width, cap, join, miter, dash, dashOffset }, m) {
  const back = inverse(m), r = width / 2, pixels = r * sqrt(abs(m[0] * m[3] - m[1] * m[2])), out = [], sides = min(ceil(4 + 5 * sqrt(pixels)), 64);
  const disc = (x, y) => {
    const p = [];
    for (let i = 0;i < sides; i++)
      p.push(x + r * Math.cos(2 * PI * i / sides), y + r * Math.sin(2 * PI * i / sides));
    out.push(p);
  };
  const bar = (x, y, u, v, dx, dy) => out.push([x + dy * r, y - dx * r, u + dy * r, v - dx * r, u - dy * r, v + dx * r, x - dy * r, y + dx * r]);
  const corner = (x, y, ax, ay, bx, by) => {
    const cross = ax * by - ay * bx, dot = ax * bx + ay * by, s = cross > 0 ? r : -r;
    if (dot > 0 && abs(cross) * pixels < 0.03)
      return;
    if (join === "round" && (1 - dot) * pixels > 0.3)
      return disc(x, y);
    const from = [x + ay * s, y - ax * s], to = [x + by * s, y - bx * s], tip = join === "miter" && 2 / (1 + dot) <= miter * miter && dot > -1 ? [x + (ay + by) * s / (1 + dot), y - (ax + bx) * s / (1 + dot)] : [];
    out.push(cross > 0 ? [x, y, ...from, ...tip, ...to] : [x, y, ...to, ...tip, ...from]);
  };
  const end = (x, y, dx, dy) => cap === "round" ? disc(x, y) : cap === "square" && bar(x, y, x + dx * r, y + dy * r, dx, dy);
  for (const line of lines)
    moved(line.points, back);
  for (const { points: p, isClosed } of dash.some((n) => n > 0) ? lines.flatMap((line) => dashed(line, dash, dashOffset)) : lines) {
    if (p.length < 4)
      continue;
    if (isClosed)
      p.push(p[0], p[1]);
    let x = p[0], y = p[1], first, lastX = 1, lastY = 0;
    for (let i = 2;i < p.length; i += 2) {
      const length = sqrt((p[i] - x) ** 2 + (p[i + 1] - y) ** 2), dx = (p[i] - x) / length, dy = (p[i + 1] - y) / length;
      if (!(length > 0.000001))
        continue;
      if (first)
        corner(x, y, lastX, lastY, dx, dy);
      else
        first = [dx, dy];
      bar(x, y, p[i], p[i + 1], dx, dy);
      x = p[i], y = p[i + 1], lastX = dx, lastY = dy;
    }
    if (isClosed && first)
      corner(x, y, lastX, lastY, ...first);
    else
      end(x, y, lastX, lastY), end(p[0], p[1], -(first?.[0] ?? 1), -(first?.[1] ?? 0));
  }
  return out.map((p) => moved(p, m));
}
function coverOf(polygons, evenOdd, room) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of polygons)
    for (let i = 0;i < p.length; i += 2)
      x0 = min(x0, p[i]), x1 = max(x1, p[i]), y0 = min(y0, p[i + 1]), y1 = max(y1, p[i + 1]);
  const box = within({ x: floor(x0), y: floor(y0), w: ceil(x1) - floor(x0), h: ceil(y1) - floor(y0) }, room);
  if (!(box.w && box.h))
    return;
  const cover = surface(box, 1), { w, data } = cover, rows = new Array(box.h * SUB);
  for (const p of polygons)
    for (let i = 0, j = p.length - 2;i < p.length; j = i, i += 2) {
      const a = (p[j + 1] - box.y) * SUB - 0.5, b = (p[i + 1] - box.y) * SUB - 0.5, slope = (p[i] - p[j]) / (b - a);
      for (let row = max(ceil(min(a, b)), 0), last = min(ceil(max(a, b)), rows.length);row < last; row++)
        (rows[row] ??= []).push(min(max(p[j] - box.x + (row - a) * slope, 0), w) * 64 << 1 | (b > a ? 1 : 0));
    }
  rows.forEach((list, row) => {
    const crossings = list.length > 16 ? Int32Array.from(list).sort() : list.sort((a, b) => a - b), at = floor(row / SUB) * w;
    for (let i = 0, winding = 0;i < crossings.length - 1; i++) {
      winding += crossings[i] & 1 ? 1 : -1;
      if (!(evenOdd ? winding & 1 : winding))
        continue;
      const from = (crossings[i] >> 1) / 64, to = (crossings[i + 1] >> 1) / 64;
      for (let x = from | 0;x < to; x++)
        data[at + x] += (min(to, x + 1) - max(from, x)) / SUB;
    }
  });
  return cover;
}
const premultiplied = (c) => [c[0] / 255 * c[3], c[1] / 255 * c[3], c[2] / 255 * c[3], c[3]];
function shader(paint, m) {
  if (!paint.kind)
    return { colors: Float32Array.from(premultiplied(paint.color)), at: () => 0 };
  const stops = paint.stops.map(([t, c]) => [t, premultiplied(c)]), colors = new Float32Array(1024), [a, b, c, d, e, f] = inverse(m);
  for (let i = 0, k = 0;i < 256; i++) {
    while (k < stops.length && stops[k][0] <= max(i / 255, 0.000000001))
      k++;
    const from = stops[max(k - 1, 0)], to = stops[min(k, stops.length - 1)], t = from === to ? 0 : (i / 255 - from[0]) / (to[0] - from[0]);
    for (let n = 0;n < 4; n++)
      colors[i * 4 + n] = from[1][n] + (to[1][n] - from[1][n]) * t;
  }
  const kind = ["linear", "radial", "conic"].indexOf(paint.kind), ox = paint.x0 ?? paint.x, oy = paint.y0 ?? paint.y, dx = paint.x1 - ox, dy = paint.y1 - oy, span = kind ? paint.r1 - paint.r0 : dx * dx + dy * dy, { r0, angle } = paint;
  return {
    colors,
    at(px, py) {
      const x = a * (px + 0.5) + c * (py + 0.5) + e - ox, y = b * (px + 0.5) + d * (py + 0.5) + f - oy;
      let t = kind === 0 ? (x * dx + y * dy) / span : kind === 1 ? (sqrt(x * x + y * y) - r0) / span : (Math.atan2(y, x) - angle) / (2 * PI);
      if (kind === 2)
        t -= floor(t);
      return t > 0 ? t < 1 ? (t * 255 + 0.5 | 0) * 4 : 1020 : 0;
    }
  };
}
const hardLight = (b, s) => s <= 0.5 ? 2 * b * s : 1 - 2 * (1 - b) * (1 - s), lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], sat = (c) => max(...c) - min(...c), withSat = (c, s) => c.map((v) => (v - min(...c)) * s / (sat(c) || 1)), withLum = (c, l) => c.map((v) => min(max(v + l - lum(c), 0), 1));
const EACH = {
  multiply: (b, s) => b * s,
  overlay: (b, s) => hardLight(s, b),
  darken: min,
  lighten: max,
  "color-dodge": (b, s) => min(1, b / max(1 - s, 0.000001)),
  "color-burn": (b, s) => 1 - min(1, (1 - b) / max(s, 0.000001)),
  "hard-light": hardLight,
  "soft-light": (b, s) => s <= 0.5 ? b - (1 - 2 * s) * b * (1 - b) : b + (2 * s - 1) * (sqrt(max(b, 0)) - b),
  difference: (b, s) => abs(b - s),
  exclusion: (b, s) => b + s - 2 * b * s
}, WHOLE = {
  hue: (b, s) => withLum(withSat(s, sat(b)), lum(b)),
  saturation: (b, s) => withLum(withSat(b, sat(s)), lum(b)),
  color: (b, s) => withLum(s, lum(b)),
  luminosity: (b, s) => withLum(b, lum(s))
}, SHARES = {
  "source-over": [1, 0, 1, -1],
  lighter: [1, 0, 1, 0],
  "source-in": [0, 1, 0, 0],
  "source-out": [1, -1, 0, 0],
  "source-atop": [0, 1, 1, -1],
  "destination-over": [1, -1, 1, 0],
  "destination-in": [0, 0, 0, 1],
  "destination-out": [0, 0, 1, -1],
  "destination-atop": [1, -1, 0, 1],
  xor: [1, -1, 1, -1]
};
function lay(target, source, shade, alpha, blend, clip) {
  const box = within(within(source, target), clip ?? target), D = target.data, S = shade ? shade.colors : source.data, each = EACH[blend], whole = WHOLE[blend], isScreen = blend === "screen", [p, q, r, t] = SHARES[blend] ?? SHARES["source-over"], cover = source.data, isFlat = S.length === 4;
  if (!box.w || !box.h)
    return;
  target.used = joined(target.used, box);
  for (let y = box.y;y < box.y + box.h; y++) {
    const from = (y - source.y) * source.w - source.x, to = (y - target.y) * target.w - target.x, masked = clip ? (y - clip.y) * clip.w - clip.x : 0;
    for (let x = box.x, last = box.x + box.w;x < last; x++) {
      let k = shade ? cover[from + x] : 1;
      if (k === 0 || clip && (k *= clip.data[masked + x]) === 0)
        continue;
      const s = shade ? isFlat ? 0 : shade.at(x, y) : (from + x) * 4, d = (to + x) * 4, sa = S[s + 3] * alpha * k, da = D[d + 3], a = alpha * k;
      if (sa < 0.0001 && r)
        continue;
      if (isScreen)
        for (let n = 0;n < 4; n++)
          D[d + n] += S[s + n] * a * (1 - D[d + n]);
      else if ((each || whole) && da > 0.0001) {
        const mixed = whole?.([D[d] / da, D[d + 1] / da, D[d + 2] / da], [S[s] / S[s + 3], S[s + 1] / S[s + 3], S[s + 2] / S[s + 3]]);
        for (let n = 0;n < 3; n++)
          D[d + n] = S[s + n] * a * (1 - da) + D[d + n] * (1 - sa) + sa * da * (mixed ? mixed[n] : each(D[d + n] / da, S[s + n] / S[s + 3]));
        D[d + 3] = sa + da - sa * da;
      } else {
        const own = (p + q * da) * a, kept = 1 - k + r * k + t * sa;
        for (let n = 0;n < 4; n++) {
          const v = S[s + n] * own + D[d + n] * kept;
          D[d + n] = v > 1 ? 1 : v;
        }
      }
    }
  }
}
function blur({ w, h, data }, sigma, channels) {
  if (sigma < 0.3)
    return;
  const k = max(floor(sigma / 1.5), 1), W = ceil(w / k), H = ceil(h / k), s = k > 1 ? sqrt((sigma / k) ** 2 - 0.25) : sigma, reach = ceil(s * 2.7), raw = Float32Array.from({ length: 2 * reach + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * s * s))), sum = raw.reduce((a, b) => a + b), weights = raw.map((v) => v / sum), one = new Float32Array(W * H), two = new Float32Array(W * H), places = (n, N) => Float32Array.from({ length: n }, (_, i) => min(max((i + 0.5) / k - 0.5, 0), N - 1)), xs = places(w, W), ys = places(h, H);
  const turned = (from, to, across, down) => {
    to.fill(0);
    for (let y = 0;y < down; y++)
      for (let x = 0;x < across; x++) {
        const v = from[y * across + x];
        if (v !== 0)
          for (let i = max(x - reach, 0), last = min(x + reach, across - 1);i <= last; i++)
            to[i * down + y] += v * weights[i - x + reach];
      }
  };
  for (let n = 0;n < channels; n++) {
    one.fill(0);
    for (let y = 0;y < h; y++)
      for (let x = 0, row = (y / k | 0) * W;x < w; x++) {
        const v = data[(y * w + x) * channels + n];
        if (v !== 0)
          one[row + (x / k | 0)] += v / (k * k);
      }
    turned(one, two, W, H);
    turned(two, one, H, W);
    for (let y = 0;y < h; y++) {
      const j = ys[y] | 0, v = ys[y] - j, top = j * W, low = v ? top + W : top;
      for (let x = 0;x < w; x++) {
        const i = xs[x] | 0, u = xs[x] - i, next = u ? i + 1 : i;
        data[(y * w + x) * channels + n] = (one[top + i] * (1 - u) + one[top + next] * u) * (1 - v) + (one[low + i] * (1 - u) + one[low + next] * u) * v;
      }
    }
  }
}
function filter(image, { name, value, color }, scale) {
  if (name === "blur")
    return blur(image, value * scale, 4);
  const D = image.data, flat = premultiplied(color), turn = name === "hue-rotate" ? value * PI / 180 : 0, kept = name === "saturate" ? value : name === "grayscale" ? 1 - value : Math.cos(turn), side = Math.sin(turn), SIDE = [-0.213, -0.715, 0.928, 0.143, 0.14, -0.283, -0.787, 0.715, 0.072], [gain, lift] = { brightness: [value, 0], contrast: [value, (1 - value) / 2], invert: [1 - 2 * value, value] }[name] ?? [1, 0];
  for (let i = 0;i < D.length; i += 4) {
    const r = D[i], g = D[i + 1], b = D[i + 2], a = D[i + 3], grey = 0.213 * r + 0.715 * g + 0.072 * b;
    if (a === 0)
      continue;
    if (name === "threshold")
      for (let n = 0;n < 4; n++)
        D[i + n] = flat[n] * min(max((a - value) * 30 + 0.5, 0), 1);
    else
      for (let n = 0;n < 3; n++)
        D[i + n] = min(max((grey + (D[i + n] - grey) * kept + side * (SIDE[n * 3] * r + SIDE[n * 3 + 1] * g + SIDE[n * 3 + 2] * b)) * gain + lift * a, 0), a);
  }
}
function alphaOf(image) {
  const cover = surface(image, 1);
  for (let i = 0;i < cover.data.length; i++)
    cover.data[i] = image.data[i * 4 + 3];
  return cover;
}
export function raster(items, w, h, scale, glyphs) {
  const frame = { x: 0, y: 0, w, h }, outermost = grown(frame, ceil(40 * scale));
  function draw(list, target, clip) {
    for (const item of list) {
      const seen = clip ? within(clip, target) : target;
      if (item.op === "clip" || item.op === "mask") {
        const cover = item.op === "clip" ? coverOf(flatten(item.d, scale).map((line) => line.points), item.evenOdd, seen) : alphaOf(draw(item.mask, surface(seen)));
        if (!cover)
          continue;
        for (let y = 0, i = 0;y < cover.h && (clip || item.invert); y++)
          for (let x = 0;x < cover.w; x++, i++)
            cover.data[i] = (item.invert ? 1 - cover.data[i] : cover.data[i]) * (clip ? clip.data[(cover.y + y - clip.y) * clip.w + cover.x + x - clip.x] : 1);
        draw(item.items, target, cover);
        continue;
      }
      const { shadow, filters, alpha, blend } = item, m = item.matrix?.map((v) => v * scale), spread = ceil(2.7 * scale * filters.reduce((sum, f) => sum + (f.name === "blur" ? f.value : 0), shadow ? shadow.blur / 2 : 0)), room = within(grown(seen, spread + (shadow ? ceil(scale * max(abs(shadow.x), abs(shadow.y))) : 0)), outermost);
      let source = item.op === "layer" ? draw(item.items, surface(room)) : item.op === "text" ? glyphs.get(item) : item.op === "fill" ? coverOf(flatten(item.d, scale).map((line) => line.points), item.evenOdd, room) : coverOf(stroked(flatten(item.d, scale), item.line, m), false, room);
      if (!source || item.op === "layer" && !source.used)
        continue;
      let shade = source.data.length === source.w * source.h ? shader(item.paint, m) : undefined;
      if (shadow || filters.length) {
        const image = surface(within(grown(source.used ?? source, spread), room));
        lay(image, source, shade, 1, "source-over");
        for (const one of filters)
          filter(image, one, scale);
        if (shadow) {
          const cast = alphaOf(image);
          blur(cast, shadow.blur / 2 * scale, 1);
          cast.x += Math.round(shadow.x * scale), cast.y += Math.round(shadow.y * scale);
          lay(target, cast, shader({ color: shadow.color }), alpha, blend, clip);
        }
        source = image, shade = undefined;
      }
      lay(target, source, shade, alpha, blend, clip);
    }
    return target;
  }
  const { data } = draw(items, surface(frame)), pixels = new Uint8ClampedArray(data.length);
  for (let i = 0;i < data.length; i += 4) {
    pixels[i + 3] = data[i + 3] * 255;
    if (pixels[i + 3])
      for (let n = 0;n < 3; n++)
        pixels[i + n] = data[i + n] / data[i + 3] * 255;
  }
  return { w, h, pixels };
}

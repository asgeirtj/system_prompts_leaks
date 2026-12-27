import vm from 'node:vm';
import { advances } from './android-text.mjs';
import { freeFontWidths } from './fonts.mjs';
import { jpeg, picturesOf, png } from './pixels.mjs';
import { skillFile } from './root.mjs';

const PRELUDE = skillFile('checker/prelude.js'),
  ofPrelude = pattern => vm.runInNewContext('(' + pattern.exec(PRELUDE)[1] + ')'),
  FAMILIES = Object.entries(ofPrelude(/const FAMILIES = (\{[^]*?\});\n/)),
  METRICS = FAMILIES.map(([, numbers]) => numbers.slice(1)),
  USUAL = ofPrelude(/const WIDTHS = (\[.*\]);\n/),
  NAMES = FAMILIES.map(([name]) => name),
  PLAIN = 'source-over';
const MOST = ofPrelude(/const MOST = (\{.*?\});/);

const FREE = [
  'Roboto, Inter, sans-serif', '"Roboto Condensed", Roboto, sans-serif', 'Gelasio, "Liberation Serif", serif', '"Noto Serif", Lora, "DejaVu Serif", serif', '"JetBrains Mono", "DejaVu Sans Mono", monospace',
  '"Cutive Mono", "Courier 10 Pitch", "Liberation Mono", monospace', '"Dancing Script", "TeX Gyre Chorus", cursive', '"Coming Soon", "Comic Relief", sans-serif', '"Carrois Gothic SC", "Fira Sans", Roboto, sans-serif',
];
const SAME = [1, 0, 0, 1, 0, 0],
  on = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]],
  inverse = ([a, b, c, d, e, f], det = a * d - b * c) => [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det],
  zoomOf = m => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])),
  around = points => [Math.min, Math.max].flatMap(pick => [0, 1].map(axis => pick(...points.map(point => point[axis])))),
  placed = (m, [x0, y0, x1, y1]) => around([on(m, x0, y0), on(m, x1, y0), on(m, x0, y1), on(m, x1, y1)]);

const row = (face, design, isCondensed) =>
  [[400], [700], [400, true], [700, true]].map(([weight, italic]) =>
    String.fromCharCode(...Array.from({ length: 95 }, (_, i) => Math.round(advances(String.fromCharCode(32 + i), { face, weight, italic, design, isCondensed, size: 640, tracking: 0 })[0] / 10)).map(v => v + (v > 56 ? 36 : 35))));
let measured;
export const widths = () => (measured ??= { 'sans-serif': row('System'), 'sans-serif-condensed': row('System', 16, true), 'serif 16': row('Serif', 16), 'serif 28': row('Serif', 20), 'serif 48': row('Serif', 48) });

function widthOf(text, { family, weight, isItalic, size, stretch, spacing }) {
  const [name, [by]] = FAMILIES[family],
    [light, bold] = widths()[name === 'serif' ? 'serif ' + (size < 20 ? 16 : size < 28 ? 28 : 48) : name]?.slice(2 * isItalic) ?? [],
    at = (widths, k) => widths.charCodeAt(k) - (widths.charCodeAt(k) > 92 ? 36 : 35),
    share = Math.max(-1, Math.min(1.7, (weight - 400) / 300));
  let sum = 0;
  for (const letter of text.replace(/[À-ɏ]/g, one => one.normalize('NFD')[0])) {
    const k = letter.charCodeAt(0) - 32,
      isKnown = bold && k >= 0 && k < 95,
      usual = isKnown || USUAL.find(([of]) => of.test(letter))[1];
    if (usual) sum += (isKnown ? (at(light, k) + (at(bold, k) - at(light, k)) * share) / 64 : by > 10 && usual < 1 ? by / 100 : usual * (by > 10 ? 1 : by)) * size * stretch + spacing;
  }
  return sum;
}

const cleared = stops => stops.flatMap(([at, color], i) => (color >= 0x1000000 || stops.length < 2 ? [[at, color]] : [stops[i - 1], stops[i + 1]].flatMap(other => (other ? [[at, other[1] % 0x1000000]] : []))));

export function decode(ops) {
  let at = 2,
    isOrnament = false,
    x, y, steps, s;
  const reset = () => ([x, y, steps, s] = [0, 0, [], { paint: { color: 0xff000000 }, m: SAME, alpha: 1, blend: PLAIN, shadow: [0], blur: 0, line: { width: 1, dash: [] }, font: { family: 0, weight: 400, size: 10, stretch: 1, spacing: 0 } }]),
    digit = () => (at < ops.length ? ops.charCodeAt(at++) - (ops.charCodeAt(at - 1) > 92 ? 36 : 35) : 0),
    whole = () => {
      let sum = 0;
      for (let by = 1, v = 45; v >= 45 && by < 45 ** 7; by *= 45) sum += ((v = digit()) % 45) * by;
      return sum;
    },
    signed = (n = whole()) => (n % 2 ? -(n + 1) / 2 : n / 2),
    fine = () => signed() / 1024,
    some = (count, read, most = 200) => Array.from({ length: Math.min(count, most) }, read),
    points = (kind, count) => {
      steps.push(kind);
      while (count--) steps.push((x += signed()) / 16, (y += signed()) / 16);
    },
    letters = () => String.fromCharCode(...some(whole(), whole)),
    shadow = () => [whole(), fine(), fine(), fine()],
    cost = { length: ops.length, draws: 0, 'path segments': 0, texts: 0, samples: 0 },
    letterings = [];
  reset();
  function play(depth) {
    const items = [],
      saved = [];
    let clips = [];
    const add = item => (cost.draws++, items.push({ ...s, clips, ...item }));
    while (at < ops.length && depth < 10 && cost.samples <= MOST.samples) {
      const op = digit();
      if (op >= 1 && op <= 7) cost['path segments']++;
      if (op === 0) steps = [];
      else if (op <= 5) points('.MLQCZ'[op], op < 3 ? 1 : (op - 1) % 4);
      else if (op === 6) points('O', 1), steps.push(signed() / 16);
      else if (op === 7) {
        points('M', 2);
        const [a, b, c, d] = steps.splice(-4);
        steps.push(a, b, 'L', c, b, 'L', c, d, 'L', a, d, 'L', a, b, 'Z');
      } else if (op <= 9) add({ op: 'fill', steps, count: steps.length, isEvenOdd: op === 9 });
      else if (op === 10 || op === 32) add({ op: 'stroke', steps, count: steps.length, isFlat: op === 32 });
      else if (op <= 12) clips = [...clips, { steps, count: steps.length, isEvenOdd: op === 12 }];
      else if (op === 13) saved.push(clips);
      else if (op === 14) clips = saved.pop() ?? clips;
      else if (op === 15) s.paint = { color: whole() };
      else if (op <= 18) s.paint = { kind: op, place: some([4, 6, 3][op - 16], fine), stops: cleared(some(whole(), () => [whole() / 8192, whole()], 128)) };
      else if (op === 19) s.m = some(6, (_, i) => signed() / (i < 4 ? 65536 : 1024));
      else if (op === 20) s.alpha = whole() / 255;
      else if (op === 21) s.blend = letters();
      else if (op === 22) s.line = { cap: whole(), join: whole(), width: fine(), miter: fine(), offset: fine(), dash: some(whole(), fine, 16) };
      else if (op === 23) s.shadow = shadow();
      else if (op === 24) s.blur = fine();
      else if (op === 25) s.font = { family: Math.max(NAMES.indexOf(letters()), 0), weight: whole(), isItalic: whole() === 1, size: fine(), stretch: fine(), spacing: fine() };
      else if (op === 26) {
        const [isLine, tx, ty, align, baseline, most, text] = [whole(), fine(), fine(), whole(), whole(), fine(), letters()],
          [, up, down] = METRICS[s.font.family],
          wide = widthOf(text, s.font),
          fit = most > 0 && wide > most ? most / wide : 1;
        cost.texts++;
        add({ op: 'text', isLine: isLine === 1, text, isOrnament, fit, align, width: (wide - s.font.spacing) * fit, x: tx - ((align * wide - s.font.spacing) * fit) / 2, y: ty + s.font.size * [0, up / (up + down), (up - down) / (up + down) / 2, -down / (up + down), 0.8 * up, -down][baseline] });
      } else if (op === 27) items.push({ op: 'layer', clips, alpha: whole() / 255, blend: letters(), blur: fine(), shadow: shadow(), box: some(4, fine), items: play(depth + 1) });
      else if (op === 28) {
        if (depth) break;
      } else if (op === 29) {
        const [place, width, height, isClear] = [some(4, fine), whole(), whole(), whole()],
          data = new Uint8Array(Math.min(width * height, MOST.samples) * 4);
        for (let i = 0; i < data.length; i += 4) {
          const n = digit() + 90 * (digit() + 90 * (digit() + 90 * (digit() + (isClear ? 90 * digit() : 0))));
          [data[i], data[i + 1], data[i + 2], data[i + 3]] = [n >> 16, n >> 8, n, isClear ? n / 0x1000000 : 255];
        }
        cost.samples += width * height;
        if (cost.samples <= MOST.samples) add({ op: 'shade', place, picture: { width, height, data }, shadow: [0] });
      } else if (op === 30) reset();
      else if (op === 31) {
        const [kind, [a, b, w, h], text] = [whole(), some(4, fine), letters()];
        if (kind) isOrnament = kind === 1;
        else letterings.push({ text, box: placed(s.m, [a, b, a + w, b + h]), size: (h * zoomOf(s.m)) / 0.72 });
      } else break;
    }
    return items;
  }
  return { items: play(0), letterings, cost };
}

const known = new Map(),
  decoded = ops => known.get(ops) ?? (known.size > 40 && known.clear(), known.set(ops, decode(ops)).get(ops)),
  flat = items => items.flatMap(item => (item.items ? (item.blur > 0.5 || item.alpha < 0.3 ? [] : flat(item.items).filter(one => !(one.isLine && /^destination-(in|out)/.test(item.blend)))) : item));

const inkOf = ({ text, x, y, width, font, m }) => placed(m, [x, y - font.size * METRICS[font.family][0], x + width, y + (/[gjpqyQ,;]/.test(text) ? 0.2 * font.size : 0)]),
  sides = ([x0, y0, x1, y1]) => [x0, y0, x1 - x0, y1 - y0],
  middle = ([x0, y0, x1, y1]) => [(x0 + x1) / 2, (y0 + y1) / 2];

const PAINT = { run: 4000, soft: 32, dashes: 50000, once: 1000, edges: 30000, meetings: 400e6, dashed: 5000, length: 240000 },
  PIXELS = 2.6,
  BANDS = 256,
  IN_ONE = ' in 1 path: split it',
  SAID = { length: 'points and samples', run: 'length of lines', soft: 'layers, blurs and shadows', once: 'length of lines' + IN_ONE, edges: 'steps' + IN_ONE, meetings: 'shapes side by side' + IN_ONE, dashed: 'dashes' + IN_ONE };

function courseOf({ steps, count }, height, wide) {
  const box = [1e9, 1e9, -1e9, -1e9],
    [begun, ended] = [new Float64Array(BANDS), new Float64Array(BANDS)],
    band = row => Math.max(0, Math.min(BANDS - 1, Math.trunc((row * BANDS) / height))),
    each = wide === undefined ? 1 : 6,
    near = band(wide ?? 0) + 1;
  let [run, edges, meetings, x, y] = [0, 0, 0, 0, 0];
  for (let i = 0; i < count; ) {
    const kind = steps[i++],
      added = { Q: 2, C: 3, O: 8 }[kind] ?? 1;
    let [top, foot] = kind === 'O' || kind === 'M' ? [1e9, -1e9] : [y, y];
    for (; typeof steps[i] === 'number' && i < count; i += 2) {
      const r = kind === 'O' ? Math.abs(steps[i + 2]) : 0;
      run += kind === 'O' || kind === 'M' ? 8 * r : Math.abs(steps[i] - x) + Math.abs(steps[i + 1] - y);
      [x, y] = [steps[i], steps[i + 1]];
      [top, foot] = [Math.min(top, y - r), Math.max(foot, y + r)];
      [box[0], box[1], box[2], box[3]] = [Math.min(box[0], x - r), Math.min(box[1], top), Math.max(box[2], x + r), Math.max(box[3], foot)];
      if (kind === 'O') i++;
    }
    run++;
    edges += added;
    begun[band(top)] += added;
    ended[band(foot)] += added;
  }
  for (let i = 0, open = begun.slice(0, near).reduce((a, v) => a + v); edges * each >= 2000 && i < BANDS; i++) meetings += begun[i] * (open += (begun[i + near] ?? 0) - (ended[i - near] ?? 0)) * each * each;
  return { run, edges, meetings, box };
}

export function budgetOf(ops, [width, height], over = []) {
  const { cost } = decoded(ops),
    spent = { run: 0, soft: [ops, ...over].filter(one => one[1] === '$').length, dashes: 0, once: 0, edges: 0, meetings: 0, dashed: 0 },
    most = (name, v = 0) => (spent[name] = Math.max(spent[name], v)),
    runs = (points, { edges, meetings }, times) => ((spent.run += points / Math.sqrt(width * height)), most('once', points / Math.sqrt(width * height)), most('edges', edges), most('meetings', meetings && meetings * times)),
    boxes = new Map(),
    share = ([x0, y0, x1, y1], more = 0) => (Math.max(x1 - x0 + 2 * more, 0) * Math.max(y1 - y0 + 2 * more, 0)) / (width * height),
    within = (a, b) => a.map((v, i) => (i < 2 ? Math.max : Math.min)(v, b[i])),
    blurred = deviation => (deviation * PIXELS < 0.7 ? 0 : 6 / Math.max(1, (deviation * PIXELS) / 3) ** 2);
  (function add(some, outer, shrink) {
    for (const item of some) {
      for (const clip of item.clips) if (!boxes.has(clip)) boxes.set(clip, courseOf(clip, height)), runs(2 * boxes.get(clip).run, boxes.get(clip), shrink);
      const box = item.clips.reduce((a, clip) => within(a, boxes.get(clip).box), outer),
        [color, soft = 0, dx = 0, dy = 0] = item.shadow,
        casts = color >= 0x1000000,
        more = item.blur || casts ? 3 * (item.blur + soft / 2) + Math.max(Math.abs(dx), Math.abs(dy)) : 0,
        isWide = /^(destination-in|source-in|source-out|destination-atop)/.test(item.blend);
      if (item.items) {
        spent.soft += share(isWide ? box : within(box, item.box), more) * (1 + blurred(item.blur) + (casts ? blurred(soft / 2 + item.blur) : 0));
        add(item.items, [box[0] - more, box[1] - more, box[2] + more, box[3] + more], Math.max(shrink, (item.blur * PIXELS) / 3));
        continue;
      }
      const { width: wide, dash } = item.line,
        by = item.isFlat ? 1 : zoomOf(item.m),
        course = item.steps ? courseOf(item, height, item.op === 'stroke' ? wide * by : undefined) : { box: item.text ? placed(item.m, [item.x + (item.align / 2 - 1) * item.width, item.y - 2 * item.font.size, item.x + (item.align / 2 + 1) * item.width, item.y + 2 * item.font.size]) : box },
        { run, edges, box: own } = course,
        round = dash.reduce((a, v) => a + v, 0);
      spent.soft += share(within(box, item.op === 'stroke' ? own.map((v, i) => v + (i < 2 ? -wide : wide) * by) : own), more) * ((casts && soft / 2 + item.blur > 0.5 * by) + (item.blur > 0.5 * by)) + share(box) * isWide;
      runs((casts ? 2 : 1) * (item.op === 'fill' ? run : item.op === 'stroke' ? 2 * run + edges * wide * by : item.op === 'text' ? item.text.length * (item.font.size + (item.isLine ? 20 * wide : 0)) * by * 8 : 0), course, (casts ? 2 : 1) * shrink);
      const pieces = item.op === 'stroke' && round ? (run / by / round) * dash.length * Math.max(1, (wide / round) * dash.length) : 0;
      spent.dashes += pieces;
      most('dashed', pieces);
    }
  })([ops, ...over].flatMap(one => decoded(one).items), [0, 0, width, height], 1);
  return Object.entries({ ...cost, ...spent }).map(([name, v]) => ({ name: SAID[name] ?? name, share: v / (PAINT[name] ?? MOST[name]) })).reduce((a, one) => (one.share > a.share ? one : a));
}


export function wordsOf(ops) {
  const { items, letterings } = decoded(ops),
    all = [];
  for (const item of flat(items)) {
    if (item.op !== 'text' || item.isOrnament || item.blur > 0.5 || item.alpha * (item.paint.stops ? 1 : item.paint.color / 0xff000000) < 0.2) continue;
    const box = inkOf(item),
      size = item.font.size * zoomOf(item.m) * Math.sqrt(item.fit),
      far = other => Math.hypot(...middle(other).map((v, i) => v - middle(box)[i])),
      twin = all.flatMap(word => word.parts).findLast(part => part.item.text === item.text && far(part.box) < 0.3 * size),
      before = all.at(-1);
    if (twin) Object.assign(twin, { box, item: item.isLine && !twin.item.isLine ? twin.item : item }).all.push(item);
    else if ([...item.text].length === 1 && before?.isSpelled && Math.abs(before.size - size) < 0.1 * size && far(before.parts.at(-1).box) < 1.8 * size) {
      before.text += item.text;
      before.parts.push({ box, item, all: [item] });
    } else if (item.text.trim()) all.push({ text: item.text, size, isSpelled: [...item.text].length === 1, parts: [{ box, item, all: [item] }] });
  }
  for (const item of flat(items)) if (item.isOrnament && item.isLine) for (const { parts } of all) for (const part of parts) if (part.item.text === item.text) part.all.push(item);
  return [
    ...all.filter(word => !letterings.some(one => one.text === word.text)).map(({ text, size, parts }) => ({ text: text.trim(), size, parts, box: sides(around(parts.filter(part => part.item.text.trim()).flatMap(part => [part.box.slice(0, 2), part.box.slice(2)]))) })),
    ...letterings.map(({ text, box, size }) => ({ text, size, box: sides(box), isLettering: true, parts: [] })),
  ];
}


const n = v => String(Math.round(v * 100) / 100),
  rgb = argb => '#' + (argb % 0x1000000).toString(16).padStart(6, '0'),
  part = v => String(Math.round(v * 1e4) / 1e4),
  alphaOf = argb => Math.trunc(argb / 0x1000000) / 255,
  matrix = m => 'matrix(' + m.map(v => Math.round(v * 1e5) / 1e5) + ')',
  escaped = text => text.replace(/[&<>]/g, c => '&' + { '&': 'amp', '<': 'lt', '>': 'gt' }[c] + ';').replace(/[\0-\x1f\ufffe\uffff]|\p{Cs}/gu, ' '),
  dataOf = picture => 'data:image/png;base64,' + png(picture).toString('base64'),
  freeWidth = freeFontWidths();

function pathOf({ steps, count }, m) {
  const box = [1e9, 1e9, -1e9, -1e9],
    pair = (x, y, r = 0) => {
      [box[0], box[1], box[2], box[3]] = [Math.min(box[0], x - r), Math.min(box[1], y - r), Math.max(box[2], x + r), Math.max(box[3], y + r)];
      return m ? on(m, x, y).map(v => Math.round(v * 1e4) / 1e4).join(' ') : n(x) + ' ' + n(y);
    };
  let d = '';
  for (let i = 0; i < count; ) {
    const kind = steps[i++];
    if (kind === 'O') {
      const [x, y, r] = steps.slice(i, (i += 3)),
        turn = 'A' + n(Math.abs(r)) + ' ' + n(Math.abs(r)) + ' 0 0 ' + (r > 0 ? 1 : 0) + ' ';
      pair(x, y, Math.abs(r));
      d += 'M' + pair(x + Math.abs(r), y) + turn + pair(x - Math.abs(r), y) + turn + pair(x + Math.abs(r), y) + 'Z';
    } else for (d += kind; typeof steps[i] === 'number' && i < count; i += 2) d += pair(steps[i], steps[i + 1]) + ' ';
  }
  return { d, box };
}

function colorAt(stops, t) {
  const next = stops.findIndex(([at]) => at >= t),
    [[from, a], [to, b]] = next < 0 ? [stops.at(-1), stops.at(-1)] : [stops[Math.max(next - 1, 0)], stops[next]];
  return [0x10000, 0x100, 1, 0x1000000].map(by => (Math.trunc(a / by) % 256) + ((Math.trunc(b / by) % 256) - (Math.trunc(a / by) % 256)) * ((t - from) / (to - from || 1)));
}

export function svgOf(ops, width, height, { zoom = 1, isLowest, isBare, only } = {}) {
  let marks = 0;
  const defs = [],
    ids = new Map(),
    define = (name, attributes, inner) => 'url(#d' + (defs.push('<' + name + ' id="d' + defs.length + '" ' + attributes + '>' + inner + '</' + name + '>') - 1) + ')',
    whole = 'x="0" y="0" width="' + n(width) + '" height="' + n(height) + '"',
    region = (box, by) => ['x', 'y', 'width', 'height'].map((name, i) => name + '="' + n(i < 2 ? Math.max(box[i] - by, -by) : Math.min(box[i] + by, [width, height][i - 2] + by) - Math.max(box[i - 2] - by, -by)) + '"').join(' '),
    flatIn = v => define('filter', 'filterUnits="userSpaceOnUse" ' + whole, '<feColorMatrix values="0 0 0 0 ' + v + ' 0 0 0 0 ' + v + ' 0 0 0 0 ' + v + ' 0 0 0 1 0"/>'),
    clipOf = clip => ids.get(clip) ?? ids.set(clip, define('clipPath', '', '<path d="' + pathOf(clip).d + '"' + (clip.isEvenOdd ? ' clip-rule="evenodd"' : '') + '/>')).get(clip),
    clipped = (clips, inner) => clips.map(clip => '<g clip-path="' + clipOf(clip) + '">').join('') + inner + '</g>'.repeat(clips.length);

  function paintOf({ color, kind, place, stops }, key, to, box) {
    if (!stops?.length || stops.length < 2) return ' ' + key + '="' + rgb(color ?? stops[0]?.[1] ?? 0) + '" ' + key + '-opacity="' + part(alphaOf(color ?? stops[0]?.[1] ?? 0)) + '"';
    if (kind === 18) {
      const [x, y, w, h] = sides(box),
        back = inverse(to),
        side = Math.max(8, Math.min(128, Math.ceil(Math.max(w, h) * zoom))),
        data = new Uint8Array(side * side * 4);
      for (let i = 0; i < side * side; i++) {
        const [u, v] = on(back, x + ((i % side) + 0.5) * (w / side), y + (Math.trunc(i / side) + 0.5) * (h / side));
        data.set(colorAt(stops, ((Math.atan2(v - place[1], u - place[0]) - place[2]) / (2 * Math.PI) + 2) % 1), i * 4);
      }
      return ' ' + key + '="' + define('pattern', 'patternUnits="userSpaceOnUse" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"', '<image width="' + w + '" height="' + h + '" preserveAspectRatio="none" href="' + dataOf({ width: side, height: side, data }) + '"/>') + '"';
    }
    const names = kind === 16 ? ['x1', 'y1', 'x2', 'y2'] : ['fx', 'fy', 'fr', 'cx', 'cy', 'r'],
      isTurned = kind === 17 && place[2] > place[5],
      values = isTurned ? [...place.slice(3), ...place.slice(0, 3)] : place,
      list = isTurned ? stops.map(([at, one]) => [1 - at, one]).reverse() : stops;
    return ' ' + key + '="' + define(kind === 16 ? 'linearGradient' : 'radialGradient', 'gradientUnits="userSpaceOnUse" gradientTransform="' + matrix(to) + '" ' + names.map((name, i) => name + '="' + values[i] + '"').join(' '),
      list.map(([at, one]) => '<stop offset="' + at + '" stop-color="' + rgb(one) + '" stop-opacity="' + part(alphaOf(one)) + '"/>').join('')) + '"';
  }

  const lineOf = ({ width: wide, cap, join, miter, offset, dash }, by = 1) =>
    ' fill="none" stroke-width="' + wide * by + '" stroke-linecap="' + ['butt', 'round', 'square'][cap] + '" stroke-linejoin="' + ['miter', 'round', 'bevel'][join] + '" stroke-miterlimit="' + Math.max(miter, 1) + '"' +
    (dash.some(Boolean) ? ' stroke-dasharray="' + dash + '" stroke-dashoffset="' + offset + '"' : '');

  function drawn(item) {
    const { op, m, paint, line, font } = item;
    if (op === 'layer') return [sequence(item.items, false), item.box];
    if (op === 'shade') {
      const [x, y, w, h] = item.place;
      return ['<image transform="' + matrix(m) + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" preserveAspectRatio="none" href="' + dataOf(enlarged(item.picture)) + '"/>', placed(m, [x, y, x + w, y + h])];
    }
    if (op === 'text') {
      const { text } = item,
        family = FREE[font.family],
        box = placed(m, [item.x - font.size, item.y - 1.2 * font.size, item.x + item.width + font.size, item.y + 0.6 * font.size]),
        free = (font.family === 8 ? [...text].reduce((sum, c) => sum + freeWidth(c.toUpperCase(), family, font.weight, font.isItalic) * (c === c.toUpperCase() ? 1 : 0.8), 0) : freeWidth(text, family, font.weight, font.isItalic)) * font.size,
        across = free > 0 ? Math.max(0.3, (item.width / item.fit - ([...text].length - 1) * font.spacing) / free) * item.fit : font.stretch * item.fit,
        anchor = free > 0 || Math.abs((Math.hypot(m[0], m[1]) * across) / Math.hypot(m[2], m[3]) - 1) > 0.02 ? 0 : item.align,
        own = [across, 0, 0, 1, item.x + (anchor * item.width) / 2, item.y],
        ink = only ? (item.isLine ? lineOf(line) + ' stroke' : ' fill') + '="#fff"' : item.isLine ? lineOf(line) + paintOf(paint, 'stroke', inverse(own), [0, -font.size, item.width / across, font.size]) : paintOf(paint, 'fill', inverse(own), [0, -font.size, item.width / across, font.size]);
      if (isBare) return ['', box];
      return ['<g transform="' + matrix(m) + '"><text xml:space="preserve" text-anchor="' + ['start', 'middle', 'end'][anchor] + '" transform="' + matrix(own) + "\" font-family='" + family + "' font-size=\"" + font.size + '" font-weight="' + font.weight + '"' + (font.isItalic ? ' font-style="italic"' : '') + (font.family === 8 ? ' font-variant="small-caps"' : '') +
        (font.spacing ? ' letter-spacing="' + (font.spacing * item.fit) / across + '"' : '') + ink + '>' + escaped(text) + '</text></g>', box];
    }
    const isUnder = op === 'stroke' && !item.isFlat && zoomOf(m) > 0,
      { d, box } = pathOf(item, isUnder && inverse(m)),
      reach = op === 'fill' ? 0 : line.width * (isUnder ? Math.max(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])) : 1),
      grown = [box[0] - reach, box[1] - reach, box[2] + reach, box[3] + reach];
    if (op === 'fill') return ['<path d="' + d + '"' + (item.isEvenOdd ? ' fill-rule="evenodd"' : '') + paintOf(paint, 'fill', m, box) + '/>', box];
    return ['<path d="' + d + '"' + (isUnder ? ' transform="' + matrix(m) + '"' : '') + lineOf(line) + paintOf(paint, 'stroke', isUnder ? SAME : m, isUnder ? placed(inverse(m), grown) : grown) + '/>', grown];
  }

  function finished(item) {
    const [inner, box] = drawn(item),
      [color, soft = 0, dx = 0, dy = 0] = item.shadow,
      reach = 3 * item.blur + 1.5 * soft + Math.abs(dx) + Math.abs(dy) + 1,
      filter = steps => ' filter="' + define('filter', 'filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB" ' + region(box, reach), steps) + '"',
      alpha = item.alpha < 1 ? ' opacity="' + part(item.alpha) + '"' : '',
      blur = item.blur > 0 ? filter('<feGaussianBlur stdDeviation="' + item.blur + '"/>') : '',
      cast = alphaOf(color) > 0 ? '<g' + filter('<feGaussianBlur in="SourceAlpha" stdDeviation="' + (soft / 2 + item.blur) + '"/><feOffset dx="' + dx + '" dy="' + dy + '" result="s"/><feFlood flood-color="' + rgb(color) + '" flood-opacity="' + part(alphaOf(color)) + '"/><feComposite in2="s" operator="in"/>') + alpha + '>' + inner + '</g>' : '',
      plain = () => inner.replace(/(fill|stroke)-opacity="([\d.]+)"|(?=\/>$)/, (all, key, own) => (key ? key + '-opacity="' + part(own * item.alpha) + '"' : ' ' + item.op + '-opacity="' + part(item.alpha) + '"')),
      own = item.op === 'layer' ? '<g style="isolation:isolate"' + blur + alpha + '>' + inner + '</g>' : !blur && alpha && inner.startsWith('<path') ? plain() : blur || alpha ? '<g' + blur + alpha + '>' + inner + '</g>' : inner;
    return [[box[0] - reach, box[1] - reach, box[2] + reach, box[3] + reach], cast, own];
  }

  function sequence(items, isOpaque) {
    const mark = '<!--' + marks++ + '-->';
    let out = '',
      open = [],
      under;
    const enter = clips => {
        let same = 0;
        while (same < clips.length && open[same] === clips[same]) same++;
        out += '</g>'.repeat(open.length - same) + clips.slice(same).map(clip => '<g clip-path="' + clipOf(clip) + '">').join('');
        open = clips;
      },
      maskOf = by => define('mask', 'maskUnits="userSpaceOnUse" ' + whole, by),
      masked = (inner, mask) => '<g mask="' + mask + '">' + inner + '</g>',
      all = color => '<rect ' + whole + ' fill="' + color + '"/>',
      as = (v, inner) => '<g filter="' + flatIn(v) + '">' + inner + '</g>';
    for (let i = 0; i < items.length; ) {
      const { blend, clips } = items[i];
      if (blend !== 'source-atop') under = undefined;
      if (blend === PLAIN || (blend === 'source-atop' && isOpaque)) {
        enter(clips);
        out += finished(items[i++]).slice(1).join('');
        continue;
      }
      if (!/^(source|destination|xor|clear)/.test(blend)) {
        const groups = [],
          isFree = /^(multiply|screen|lighter)$/.test(blend);
        for (; items[i]?.blend === blend; i++) {
          const [[x0, y0, x1, y1], ...parts] = finished(items[i]);
          for (const one of parts.filter(Boolean)) {
            const group = (isFree ? groups : groups.slice(-1)).find(({ boxes }) => groups.length > 200 || !boxes.some(box => x0 < box[2] && box[0] < x1 && y0 < box[3] && box[1] < y1)) ?? groups[groups.push({ svg: '', boxes: [] }) - 1];
            group.svg += clipped(items[i].clips, one);
            group.boxes.push([x0, y0, x1, y1]);
          }
        }
        enter([]);
        for (const { svg } of groups) out += '<g style="mix-blend-mode:' + (blend === 'lighter' ? 'screen' : blend) + '">' + svg + '</g>';
        continue;
      }
      let run = '';
      do run += clipped(items[i].clips, finished(items[i]).slice(1).join(''));
      while (items[++i]?.blend === blend && /out|clear|atop/.test(blend));
      enter([]);
      isOpaque &&= !/out|clear|-in$/.test(blend);
      if (blend === 'destination-out' || blend === 'clear') out = masked(out, maskOf(all('#fff') + as(0, run)));
      else if (blend === 'destination-in') out = masked(out, maskOf(all('#fff') + clipped(clips, all('#000')) + as(1, run)));
      else if (blend === 'destination-over') out = run + out;
      else if (blend === 'source-atop') out += mark + masked(run, (under ??= maskOf(as(1, out.split(mark).filter((_, k) => k % 2 === 0).join(''))))) + mark;
      else if (blend === 'source-in') out = (clips.length ? masked(out, maskOf(all('#fff') + clipped(clips, all('#000')))) : '') + masked(run, maskOf(as(1, out)));
      else out += run;
    }
    enter([]);
    return out;
  }

  const { items } = decoded(ops),
    body = only ? '<rect ' + whole + '/>' + [...only].map(item => drawn(item)[0]).join('') : isLowest ? '<rect ' + whole + ' fill="' + rgb(items[0]?.paint?.color ?? 0x808080) + '"/><g style="isolation:isolate">' + sequence(items, true) + '</g>' : sequence(items, false);
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + Math.round(width * zoom) + '" height="' + Math.round(height * zoom) + '" viewBox="0 0 ' + n(width) + ' ' + n(height) + '" preserveAspectRatio="none"><defs>' + defs.join('') + '</defs>' + body + '</svg>';
}

function enlarged({ width, height, data }) {
  const by = 3,
    out = new Uint8Array(width * height * by * by * 4);
  for (let j = 0; j < height * by; j++) {
    const v = Math.max(0, Math.min(height - 1, (j + 0.5) / by - 0.5)),
      [top, foot] = [Math.floor(v), Math.ceil(v)];
    for (let i = 0; i < width * by; i++) {
      const u = Math.max(0, Math.min(width - 1, (i + 0.5) / by - 0.5)),
        [left, right] = [Math.floor(u), Math.ceil(u)];
      const cells = [top * width + left, top * width + right, foot * width + left, foot * width + right],
        shares = cells.map((cell, q) => (q & 1 ? u - left : 1 - u + left) * (q & 2 ? v - top : 1 - v + top) * data[cell * 4 + 3]),
        alpha = shares[0] + shares[1] + shares[2] + shares[3];
      for (let k = 0; k < 3; k++) out[(j * width * by + i) * 4 + k] = (shares[0] * data[cells[0] * 4 + k] + shares[1] * data[cells[1] * 4 + k] + shares[2] * data[cells[2] * 4 + k] + shares[3] * data[cells[3] * 4 + k]) / (alpha || 1);
      out[(j * width * by + i) * 4 + 3] = Math.round(alpha);
    }
  }
  return { width: width * by, height: height * by, data: out };
}

export function imagesOf(paintings, { zoom = 2, isLowest, isSmall } = {}) {
  return picturesOf(paintings.map(({ ops, size }) => svgOf(ops, ...size, { zoom, isLowest })))?.map(picture => picture && (isSmall ? 'data:image/jpeg;base64,' + jpeg(picture).toString('base64') : dataOf(picture)));
}

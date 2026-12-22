import zlib from 'node:zlib';
import { layOutAsTheApp, readAsTheApp } from './android-layout.mjs';
import { pieces, trimmed } from './picture.mjs';
import { advances, breaks, extent, unsure } from './checker/android-text.mjs';
import { exact, finite, held, intervalOf, isObject, jsonText, own, quote, shareOf } from './checker/values.mjs';
import { MARGINS, ROOM } from './checker/limits.mjs';
import { controlOf, isIn, isList, nameOf, nodeAt, walk } from './checker/node.mjs';
import { join, meet, placed } from './checker/paint.mjs';
import { paintingOf } from './checker/paintings.mjs';

export const CORNER = 24;
const ROLES = Object.entries({
  primary: '6750A4 D0BCFF', onPrimary: 'FFFFFF 381E72', primaryContainer: 'EADDFF 4F378B', onPrimaryContainer: '21005D EADDFF', inversePrimary: 'D0BCFF 6750A4',
  secondary: '625B71 CCC2DC', onSecondary: 'FFFFFF 332D41', secondaryContainer: 'E8DEF8 4A4458', onSecondaryContainer: '1D192B E8DEF8',
  tertiary: '7D5260 EFB8C8', onTertiary: 'FFFFFF 492532', tertiaryContainer: 'FFD8E4 633B48', onTertiaryContainer: '31111D FFD8E4',
  error: 'B3261E F2B8B5', onError: 'FFFFFF 601410', errorContainer: 'F9DEDC 8C1D18', onErrorContainer: '410E0B F9DEDC',
  background: 'FEF7FF 141218', onBackground: '1D1B20 E6E0E9', surface: 'FEF7FF 141218', onSurface: '1D1B20 E6E0E9', surfaceVariant: 'E7E0EC 49454F',
  onSurfaceVariant: '49454F CAC4D0', surfaceTint: '6750A4 D0BCFF', inverseSurface: '322F35 E6E0E9', inverseOnSurface: 'F5EFF7 322F35', outline: '79747E 938F99',
  outlineVariant: 'CAC4D0 49454F', scrim: '000000 000000', surfaceBright: 'FEF7FF 3B383E', surfaceDim: 'DED8E1 141218', surfaceContainerLowest: 'FFFFFF 0F0D13',
  surfaceContainerLow: 'F7F2FA 1D1B20', surfaceContainer: 'F3EDF7 211F26', surfaceContainerHigh: 'ECE6F0 2B2930', surfaceContainerHighest: 'E6E0E9 36343B',
  widgetBackground: 'F6EDFF 332D41',
}).map(([name, pair]) => [name, ...pair.split(' ').map(hex => parseInt('FF' + hex, 16) | 0)]);
const NUMBER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });

const formats = new Map();

function formatOf(options) {
  const key = JSON.stringify(options);
  if (formats.size >= 500) formats.clear();
  return formats.get(key) ?? formats.set(key, new Intl.DateTimeFormat('en-US', options)).get(key);
}

function clock(pattern, timeZone, ms) {
  const part = (options, type) => formatOf({ ...options, timeZone: timeZone?.replace(/^GMT(?=[+-])/, '') ?? undefined }).formatToParts(ms).find(one => one.type === type).value,
    words = n => (n > 3 ? 'long' : 'short');
  return pattern.replace(/([hHmsaEdMy])\1*/g, (run, letter) => {
    const n = run.length,
      [options, type] = {
        h: [{ hour: 'numeric', hour12: true }, 'hour'], H: [{ hour: 'numeric', hourCycle: 'h23' }, 'hour'], m: [{ minute: 'numeric' }, 'minute'], s: [{ second: 'numeric' }, 'second'],
        a: [{ hour: 'numeric', hour12: true }, 'dayPeriod'], E: [{ weekday: words(n) }, 'weekday'], d: [{ day: 'numeric' }, 'day'],
        M: [{ month: n > 2 ? words(n) : 'numeric' }, 'month'], y: [{ year: n === 2 ? '2-digit' : 'numeric' }, 'year'],
      }[letter],
      text = part(options, type);
    return /^\d+$/.test(text) && letter !== 'y' ? String(+text).padStart(n, '0') : text;
  });
}

let read = [];
const asRead = root => (read[0] === root ? read : (read = [root, readAsTheApp(root)]))[1];

export const laidOut = (root, { size, now = Date.now(), wider = 1, scheme = 'light', growth = 1, isRightToLeft = false }) =>
  layOutAsTheApp(asRead(root), size[0], size[1], CORNER, now, scheme, growth, isRightToLeft, ROLES, {
    wider,
    advances: (text, font) => advances(text, font, wider),
    extent,
    breaks,
    number: value => NUMBER.format(value),
    clock,
  });

const hex = argb => '#' + ((argb & 0xffffff) * 256 + (argb >>> 24)).toString(16).toUpperCase().padStart(8, '0'),
  styleOf = ({ colors, places, columns, ...where }) => {
    const [kind] = Object.keys(where);
    return kind ? { [kind]: [...colors].map(hex), at: places && [...places], place: [...where[kind]], columns } : hex(colors[0]);
  },
  times = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]],
  corners = ([x, y, w, h]) => [x, y, x + w, y + h],
  sides = ([x0, y0, x1, y1]) => [x0, y0, x1 - x0, y1 - y0];

const widths = new Map();

function widthOfLine(text, font, wider = 1) {
  const key = Object.values(font).join(' ') + ' ' + wider + ' ' + text;
  if (widths.size >= 20000) widths.clear();
  return widths.get(key) ?? widths.set(key, advances(text.trimEnd(), font, wider).reduce((a, b) => a + b, 0)).get(key);
}

function shapeOf({ box, radius, corners: four, isOval, steps }) {
  const [, , w, h] = box;
  if (!steps) return { shape: isOval || (w === h && radius >= w / 2) ? (w === h ? 'circle' : 'ellipse') : radius >= Math.min(w, h) / 2 ? 'capsule' : radius > 0 ? 'rrect' : 'rect', local: [...box], radius, corners: four };
  const [, x, y, rx, ry, start, sweep] = /^M?AZ?$/.test(steps.map(step => step[0]).join('')) ? steps.find(step => step[0] === 'A') : [];
  if (rx > 0 && rx === ry) {
    const from = ((((sweep < 0 ? start + sweep : start) / 360) % 1) + 1) % 1,
      share = Math.min(Math.abs(sweep) / 360, 1);
    return { shape: 'circle', local: [x - rx, y - rx, 2 * rx, 2 * rx], steps, share, trim: share < 1 ? [from, from + share] : undefined };
  }
  const points = pieces({ local: box, steps }).flatMap(piece => piece.points),
    [xs, ys] = [0, 1].map(axis => points.map(point => point[axis]));
  return { shape: 'path', local: points.length ? sides([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]) : [0, 0, 0, 0], steps };
}

function flat(ops, state, wider, out = []) {
  for (const op of ops) {
    const at = { t: state.t, opacity: state.opacity, fx: state.fx, path: op.path },
      zoom = Math.sqrt(Math.abs(state.t[0] * state.t[3] - state.t[1] * state.t[2]));
    if (op.clip) {
      out.push({ op: 'clip', ...shapeOf(op.clip), ...at });
      flat(op.parts, state, wider, out).push({ op: 'unclip', fx: state.fx });
    } else if (op.parts) {
      const [color, radius, x, y] = op.shadow ?? [],
        fx = op.shadow ? { shadow: { color: hex(color), radius, x, y } } : op.blur ? { blur: op.blur * zoom } : undefined,
        from = out.length;
      flat(op.parts, { t: op.transform ? times(state.t, op.transform) : state.t, opacity: state.opacity * (op.fade ?? 1), fx: fx ? [...state.fx, fx] : state.fx }, wider, out);
      const inside = op.fade === undefined ? [] : out.slice(from).filter(part => part.style);
      if (inside.length > 1) for (const part of inside) part.groupFade = (part.groupFade ?? 1) * op.fade;
    } else if (op.outline) {
      const { width: lineWidth, cap, dash, trim } = op.stroke ?? {},
        shape = shapeOf(op.outline);
      if (trim && shape.shape === 'circle') Object.assign(shape, { trim: [...trim], share: trim[1] - trim[0] });
      out.push({ op: op.stroke ? 'stroke' : 'fill', ...shape, style: styleOf(op.fill), lineWidth, cap, dash, cut: trim, ...at });
    } else if (op.painting !== undefined) out.push({ op: 'fill', shape: 'rect', local: [...op.box], radius: 0, style: '#808080FF', painting: op.painting, ...at });
    else if (op.icon !== undefined) out.push({ op: 'symbol', name: op.icon, local: [...op.box], style: styleOf(op.fill), isBold: op.isBold, ...at });
    else {
      const line = { text: op.text.trimEnd(), x: op.x, y: op.y, width: widthOfLine(op.text, op.font, wider) },
        last = out.at(-1);
      if (last?.op === 'text' && last.path === op.path && last.t === at.t && last.lines.at(-1).y < line.y) last.lines.push(line);
      else out.push({ op: 'text', lines: [line], font: op.font, isStruck: op.isStruck, style: styleOf(op.fill), local: [line.x, line.y - op.font.size, line.width, op.font.size * 1.2], ...at });
    }
  }
  return out;
}

function pointsOf(kind, parts, count) {
  const lines = parts.filter(op => op.steps && op.op === (kind === 'area' ? 'fill' : 'stroke') && !op.dash?.length).flatMap(op => (kind === 'area' ? op.steps.slice(1, -2) : op.steps)),
    points = kind === 'bar' ? parts.filter(op => op.op === 'fill').map(op => [op.local[0] + op.local[2] / 2, op.local[1]]) : lines.map(step => step.slice(-2));
  return points.length === count ? points.map(([px, py]) => ({ px, py })) : [];
}

function asOne(node, seen, parts, now) {
  const p = node.props,
    at = { path: parts[0]?.path ?? seen.path, local: [...seen.local], t: [...seen.t], opacity: parts[0]?.opacity ?? 1, style: '#000000', parts };
  if (node.type === 'Chart') {
    const kind = ['line', 'area', 'point'].includes(p.kind) ? p.kind : 'bar',
      data = Array.isArray(p.data) ? p.data.slice(0, 200) : [],
      values = data.map(d => finite(isObject(d) ? d.y : d)).filter(v => v !== undefined);
    return { op: 'chart', kind, values, points: data.some(d => typeof d?.series === 'string') ? [] : pointsOf(kind, parts, values.length), ...at };
  }
  if (node.type === 'Dots') {
    const data = Array.isArray(p.data) ? p.data.slice(0, 2000).map(v => (typeof v === 'boolean' ? +v : (finite(v) ?? v))) : [],
      rows = finite(p.rows);
    return { op: 'dots', data, across: Math.max(rows ? Math.ceil(data.length / held(Math.trunc(rows), 1, 60)) : held(Math.trunc(finite(p.columns) ?? 7), 1, 120), 1), gap: held(finite(p.gap) ?? 0.3, 0, 2), ...at, local: parts.reduce((box, op) => join(box, op.local), undefined) ?? at.local };
  }
  const range = intervalOf(p.during);
  return { op: 'progress', value: range ? held((now - range[0]) / (range[1] - range[0]), 0, 1) : (shareOf(p.progress) ?? 0), circular: p.circular === true, ...at };
}

function paintedWords({ painting, local: [left, top, w, h], t, path, room }) {
  const { words, size } = paintingOf(painting),
    [across, down] = [w / size[0], h / size[1]],
    gap = (a, b, axis) => Math.max(a[axis] - b[axis] - b[axis + 2], b[axis] - a[axis] - a[axis + 2]),
    stacks = words.map((_, i) => i);
  words.forEach((one, i) =>
    words.slice(0, i).forEach((other, k) => {
      const [from, to] = [stacks[i], stacks[k]];
      if (from !== to && [0, 1].every(axis => gap(one.box, other.box, axis) < Math.min(one.size, other.size))) stacks.forEach((stack, at) => stack === from && (stacks[at] = to));
    }),
  );
  return words.map(({ text, box: [x, y, width, height], size: letters }, i) => {
    const local = [left + x * across, top + y * down, width * across, height * down],
      font = { size: letters * down, design: letters * down, weight: 400, face: 'System' },
      stack = stacks.filter(one => one === stacks[i]).length > 3 ? words.length + i : stacks[i];
    return { op: 'text', lines: [{ text, x: local[0], y: local[1] + local[3], width: local[2] }], whole: text, full: font.size, font, local, t, path: [path, stack, 0, i].join('.'), room, style: '#000000FF', opacity: 1, fx: [], isPainted: true };
  });
}

export function measure(root, options, laid = laidOut(root, options)) {
  const { size, now = Date.now(), wider = 1, margins: asksMargins = true } = options,
    { list } = laid,
    start = { t: [1, 0, 0, 1, 0, 0], opacity: 1, fx: [] },
    nodes = new Map([...laid.nodes].map(node => [node.path, node]));
  const rows = [...(list?.rows ?? [])].map(row => ({ ...row, shift: [1, 0, 0, 1, list.box[0], row.top], shows: row.top < list.box[1] + list.box[3] - 1 })),
    inRows = shows => rows.filter(row => row.shows === shows).flatMap(row => flat(row.ops, { ...start, t: row.shift }, wider));
  const all = flat(laid.ops, start, wider),
    grounds = all.splice(0, [0, 1].filter(i => all[i]?.op === 'fill' && all[i].path === undefined).length);
  if (list) all.push({ op: 'clip', shape: 'rect', local: [...list.box], ...start }, ...inRows(true), { op: 'unclip', fx: [] });
  const onWidget = seen => ({ ...seen, t: seen.row === undefined ? seen.t : times(rows[seen.row].shift, seen.t) });
  const told = (op, getsNear) => {
    const seen = nodes.get(op.path),
      node = nodeAt(root, op.path ?? '0');
    if (op.op !== 'text' || !seen) return Object.assign(op, { isPicture: (node.type === 'Image' || node.type === 'Painting') && op.op === 'fill' });
    const words = op.lines.map(line => line.text).join(' '),
      margins = seen.isCut || !getsNear ? [] : op.lines.length === 1 ? MARGINS : MARGINS.slice(0, 1);
    return Object.assign(op, {
      local: [...seen.local], whole: node.text, truncated: seen.isCut, split: seen.isSplit, full: op.font.design, isLive: node.type === 'Chronometer' || node.type === 'TextClock', unsure: unsure(words),
      near: margins.length && seen.isCutAt(margins.at(-1)) ? margins.find(share => seen.isCutAt(share)) : undefined,
    });
  };
  const paint = [],
    whole = new Map();
  walk(root, (node, _, path) => ['Chart', 'Dots', 'Progress'].includes(node.type) && nodes.has(path) && rows[nodes.get(path).row]?.shows !== false && whole.set(path, node));
  for (const op of all) {
    const node = whole.get(op.path),
      isCore = node && !(op.op === 'clip' || op.op === 'unclip');
    if (!isCore) paint.push(told(op, asksMargins));
    else if (paint.at(-1)?.parts && paint.at(-1).path === op.path) paint.at(-1).parts.push(op);
    else paint.push({ parts: [op], path: op.path });
  }
  paint.forEach((op, i) => op.parts && (paint[i] = asOne(whole.get(op.path), onWidget(nodes.get(op.path)), op.parts, now)));
  for (const [path, node] of whole) if (!paint.some(op => op.path === path && op.parts)) paint.push({ ...asOne(node, onWidget(nodes.get(path)), [], now), path });
  for (const op of [...paint]) if (op.circular && op.parts[0]) paint.splice(paint.indexOf(op) + 1, 0, { op: 'stroke', shape: 'circle', local: op.parts[0].local, t: op.t, path: op.path, lineWidth: op.parts[0].lineWidth, style: '#00000060', parts: [] });

  const marks = {},
    inks = [],
    clips = [[-1e5, -1e5, 2e5, 2e5]];
  for (const op of paint) {
    if (op.op === 'clip') clips.push(meet(clips.at(-1), sides(placed(op.t, corners(op.local)))) ?? [0, 0, 0, 0]);
    else if (op.op === 'unclip') clips.pop();
    else {
      const left = op.lines && Math.min(...op.lines.map(line => line.x)),
        local = op.lines ? [left, op.local[1], Math.max(...op.lines.map(line => line.x + line.width)) - left, op.local[3]] : op.local,
        shown = box => meet(sides(placed(op.t, corners(box))), clips.at(-1)),
        frame = shown(local);
      op.room = corners(clips.at(-1));
      if (!frame || op.opacity < 0.1 || (op.lines && !op.lines.some(line => line.text.trim()))) continue;
      marks[op.path] = join(marks[op.path], frame);
      const ink = op.lines ? shown([left, op.lines[0].y - op.font.size * 0.72, local[2], op.lines.at(-1).y - op.lines[0].y + op.font.size * 0.72]) : op.op === 'symbol' ? frame : undefined;
      if (ink) inks.push({ frame: ink, inList: nodes.get(op.path)?.row !== undefined });
    }
  }
  const taps = [...laid.taps, ...rows.flatMap(row => [...row.taps].map(tap => ({ ...tap, box: sides(placed(row.shift, corners(tap.box))), inList: true, shows: row.shows })))].map(tap => {
    const node = nodeAt(root, tap.path),
      { action, args, url, checked, role } = controlOf(node);
    return {
      ...tap, type: url !== undefined ? 'link' : (/Button|Switch|Checkbox|Card|Surface/.test(nameOf(node)) ? '' : 'clickable ') + nameOf(node), action: action ?? url, args: args == null ? '' : jsonText(args), checked, role,
      frame: [...tap.box], face: Object.entries(marks).reduce((face, [path, frame]) => (isIn(path, tap.path) ? join(face, frame) : face), undefined) ?? [...tap.box],
    };
  });
  let listPath;
  walk(root, (node, _, path) => isList(node) && (listPath ??= path));
  return {
    size, inset: ROOM.margin, grounds, ground: grounds.at(-1), paint, marks, inks, listPath, list: list && { box: [...list.box], rows: rows.length },
    read: paint.flatMap(op => (op.painting ? [op, ...paintedWords(op)] : op)),
    below: inRows(false).filter(op => op.op === 'text').map(op => told(op, false)),
    taps,
    controls: taps.filter(tap => !tap.isOff && tap.shows !== false),
    dimmed: taps.filter(tap => tap.isOff && tap.shows !== false),
    spoken: [...laid.spoken, ...rows.filter(row => row.shows).flatMap(row => [...row.spoken].map(said => ({ ...said, box: sides(placed(row.shift, corners(said.box))) })))],
    repairs: [...laid.repairs].map(one => ({ ...one, node: nodeAt(root, one.path ?? '0'), was: hex(one.was), now: hex(one.now), ground: hex(one.ground) })),
    squeezed: [...laid.squeezed].map(path => ({ path, node: nodeAt(root, path) })),
    notes: [...laid.notes],
    cuts: [...laid.cuts],
    isCutWhenWider: isCutWhenWider.bind(undefined, root, options),
    inDark: laid.inDark && (() => measure(root, { ...options, scheme: 'dark', margins: false }, laid.inDark())),
  };
}

function isCutWhenWider(root, options, op, share) {
  const m = measure(root, { ...options, wider: (options.wider ?? 1) / (1 - share), margins: false });
  return [...m.paint, ...m.below].some(one => one.path === op.path && (one.truncated || one.split));
}

const up = Math.ceil,
  near = Math.round,
  nameOfControl = c => c.type + (c.type === 'link' ? '' : ' ' + c.action + (c.args ? '(' + quote(c.args, 60) + ')' : '')),
  sizeOf = node => (node.props.modifier ?? []).filter(step => step[0] === 'size').slice(0, 1).map(step => ' of ' + [step[1], step[3]].map(side => (side == null ? '?' : near(side))).join('x')).join(''),
  worstOf = list => list.reduce((best, item) => (best === undefined || item[1] > best[1] ? item : best), undefined);

export function problems(m, isFree) {
  const texts = [...m.paint, ...m.below].filter(op => op.op === 'text'),
    tight = m.squeezed.filter(({ path }) => !texts.some(op => op.path === path && op.split && isFree(op))).map(({ node }) => node),
    all = m.cuts
      .filter(({ text }) => text == null || !texts.some(op => (op.truncated || op.split) && text.startsWith(op.lines[0].text.replace('…', ''))))
      .map(({ fault, text }) => ({ subject: fault, amount: 1, isCut: true, text: (text == null ? '' : quote(text) + ' ') + fault })),
    [W, H] = m.size,
    drawnAt = m.notes.map(note => /overflows and is drawn at (\d+)%/.exec(note)?.[1]).find(Boolean);
  if (tight.length)
    all.push({
      subject: 'room', amount: 100 - (drawnAt ?? 60), isCut: !(drawnAt >= 88),
      text: 'the content does not fit: ' + tight.slice(0, 3).map(node => (node.text ? quote(node.text) : 'a ' + nameOf(node) + sizeOf(node))).join(', ') + (tight.length > 1 ? ' get' : ' gets') + ' less room than needed' +
        (drawnAt ? ', so the phone draws all at ' + drawnAt + '%' : '') + '. A Row or Column serves its children in order, and the last get what is left: show less in this size, or give the part that can give way weight(1)',
    });
  const e = ROOM.edge - 0.5,
    past = (f, inList) => [['top', e - f[1]], ['left', e - f[0]], ['right', f[0] + f[2] - W + e], ...(inList ? [] : [['bottom', f[1] + f[3] - H + e]])];
  for (const c of m.controls) {
    const worst = worstOf(past(c.face, c.inList).filter(([, by]) => by > 0 && (by < e - 0.5 || by > e + 0.5))),
      short = exact(ROOM.target - Math.min(c.frame[2], c.frame[3]));
    if (worst) all.push({ subject: c.type + ' ' + c.action + ' edge', amount: worst[1], isCut: true, text: nameOfControl(c) + ' is ' + up(worst[1]) + ' dp past the ' + worst[0] + ' limit: a control stays ' + ROOM.edge + ' dp inside the widget' });
    if (short > 0.5) all.push({ subject: c.type + ' ' + c.action + ' size', amount: short, text: nameOfControl(c) + ' is ' + near(c.frame[2]) + 'x' + near(c.frame[3]) + ' dp, the smallest tap target is ' + ROOM.target + 'x' + ROOM.target });
  }
  const ink = worstOf(m.inks.flatMap(one => past(one.frame, one.inList)));
  if (ink?.[1] > 1)
    all.push({
      subject: 'ink edge', amount: ink[1], isCut: true,
      text: 'a text or an icon is ' + up(ink[1]) + ' dp past the ' + ink[0] + ' limit, so the edge or a round corner of the widget cuts it. The root has no padding of its own: words and icons stay ' + ROOM.edge + ' dp inside',
    });
  m.controls.forEach((a, index) => {
    for (const b of m.controls.slice(index + 1)) {
      const faces = isIn(a.path, b.path) || isIn(b.path, a.path) ? undefined : meet(a.face, b.face),
        both = a.inList === b.inList ? faces : meet(faces, m.list.box);
      if (both && exact(Math.min(both[2], both[3])) > ROOM.overlap)
        all.push({ subject: a.type + ' ' + a.action + ' over ' + b.type + ' ' + b.action, amount: Math.min(both[2], both[3]), isBug: true, text: nameOfControl(a) + ' and ' + nameOfControl(b) + ' overlap by ' + near(both[2]) + 'x' + near(both[3]) + ' dp. Give each its own room' });
    }
  });
  return all;
}

export function shift(now, action, args, before) {
  const of = m => m.controls.filter(c => c.action === action && c.type !== 'link' && !c.inList),
    was = of(before),
    is = of(now);
  const old = was.find(c => c.args === args) ?? (was.length === 1 ? was[0] : undefined);
  const fresh = is.find(c => c.args === args) ?? (was.length === 1 && is.length === 1 ? is[0] : undefined);
  if (!old || !fresh) return undefined;
  const a = old.frame,
    b = fresh.frame,
    moves = a.map((x, i) => Math.abs(x - b[i]));
  if (!moves.some(d => d > 1)) return undefined;
  const text = r => 'x ' + near(r[0]) + ' y ' + near(r[1]) + ' ' + near(r[2]) + 'x' + near(r[3]);
  return {
    subject: fresh.type + ' ' + fresh.action + ' moved',
    amount: Math.max(...moves),
    text: nameOfControl(fresh) + ' moved under the finger, from ' + text(a) + ' to ' + text(b) + '. Give what comes and goes a fixed size',
  };
}


const n = x => String(Math.round(x * 100) / 100),
  escaped = text => text.replace(/[&<>"]/g, c => '&' + { '&': 'amp', '<': 'lt', '>': 'gt', '"': 'quot' }[c] + ';').replace(/[\0-\x1f\ufffe\uffff]|\p{Cs}/gu, ' '),
  FAMILIES = {
    System: 'Roboto, Inter, Helvetica, Arial, sans-serif',
    Serif: 'Georgia, "DejaVu Serif", serif',
    Monospaced: '"DejaVu Sans Mono", monospace',
  },
  parts = argb => [(argb >> 16) & 255, (argb >> 8) & 255, argb & 255, (argb >>> 24) / 255],
  tone = (argb, key, alpha = key + '-opacity') => ` ${key}="rgb(${parts(argb).slice(0, 3)})" ${alpha}="${n(parts(argb)[3])}"`,
  mixed = (a, b, k) => parts(a).map((v, i) => v + (parts(b)[i] - v) * k);

function png(side, at) {
  const chunk = (type, data) => {
      const body = Buffer.concat([Buffer.from(type), data]),
        sum = zlib.gzipSync(body).subarray(-8, -4).reverse();
      return Buffer.concat([Buffer.from([0, 0, data.length >> 8, data.length]), body, sum]);
    },
    rows = Array.from({ length: side }, (_, j) => [0, ...Array.from({ length: side }, (_, i) => at(i / (side - 1), j / (side - 1)).map((v, k) => Math.round(k < 3 ? v : v * 255))).flat()]);
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.from([0, 0, 0, side, 0, 0, 0, side, 8, 6, 0, 0, 0])),
    chunk('IDAT', zlib.deflateSync(Buffer.from(rows.flat()))),
    chunk('IEND', Buffer.alloc(0)),
  ]).toString('base64');
}

function stepsOf({ box: [x, y, w, h], radius, corners: [a, b, c, d] = [radius, radius, radius, radius], steps }) {
  if (steps) return steps;
  const [right, foot] = [x + w, y + h];
  if (!radius) return [['M', x, y], ['L', right, y], ['L', right, foot], ['L', x, foot], ['Z']];
  const turn = (cx, cy, r, from) => ['A', cx, cy, r, r, from, 90];
  return [['M', x, foot - d], turn(x + a, y + a, a, 180), turn(right - b, y + b, b, 270), turn(right - c, foot - c, c, 0), turn(x + d, foot - d, d, 90), ['Z']];
}

function pathOf(outline, trim) {
  const [x, y, w, h] = outline.box;
  if (trim)
    return trimmed(pieces(outline.isOval ? { shape: 'ellipse', local: outline.box } : { local: outline.box, steps: stepsOf(outline) }), trim)
      .reduce((text, line) => text + 'M' + line.points.map(point => point.map(n).join(' ')).join('L') + (line.isClosed ? 'Z' : ''), '');
  if (outline.isOval) return `M${n(x + w)} ${n(y + h / 2)}` + [x, x + w].map(to => `A${n(w / 2)} ${n(h / 2)} 0 0 1 ${n(to)} ${n(y + h / 2)}`).join('') + 'Z';
  return stepsOf(outline).reduce((d, [kind, ...v]) => {
    if (kind !== 'A') return d + kind + v.map(n).join(' ');
    const [cx, cy, rx, ry, start, sweep] = v,
      on = a => n(cx + rx * Math.cos((a * Math.PI) / 180)) + ' ' + n(cy + ry * Math.sin((a * Math.PI) / 180));
    return d + (d && !d.endsWith('Z') ? 'L' : 'M') + on(start) + [0.5, 1].map(k => `A${n(rx)} ${n(ry)} 0 0 ${sweep > 0 ? 1 : 0} ${on(start + k * sweep)}`).join('');
  }, '');
}

export function svg(root, options, zoom, { scheme, icons, widthOf: freeWidth }) {
  const { ops, list } = laidOut(root, { ...options, scheme }),
    [W, H] = options.size,
    defs = [],
    define = (name, attributes, inner) => 'url(#d' + (defs.push(`<${name} id="d${defs.length}" ${attributes}>${inner}</${name}>`) - 1) + ')';
  const paint = (fill, key, box, back = '') => {
    const { colors, places, linear, radial, sweep, mesh, columns } = fill,
      stops = () => colors.map((c, i) => `<stop offset="${n(places[i])}"${tone(c, 'stop-color', 'stop-opacity')}/>`).join(''),
      named = (names, values) => `gradientUnits="userSpaceOnUse" gradientTransform="${back}" ` + names.map((name, i) => `${name}="${n(values[i])}"`).join(' ');
    if (linear) return ` ${key}="${define('linearGradient', named(['x1', 'y1', 'x2', 'y2'], linear), stops())}"`;
    if (radial) return ` ${key}="${define('radialGradient', named(['cx', 'cy', 'r'], radial), stops())}"`;
    if (!sweep && !mesh) return tone(colors[0], key);
    const [x, y, w, h] = mesh ?? box,
      rows = colors.length / columns;
    const at = mesh
      ? (u, v) => {
          const [left, top] = [Math.min(Math.trunc(u * (columns - 1)), columns - 2), Math.min(Math.trunc(v * (rows - 1)), rows - 2)],
            [a, b] = [top, top + 1].map(row => mixed(colors[row * columns + left], colors[row * columns + left + 1], u * (columns - 1) - left));
          return a.map((one, i) => one + (b[i] - one) * (v * (rows - 1) - top));
        }
      : (u, v) => {
          const turn = (Math.atan2(y + v * h - sweep[1], x + u * w - sweep[0]) / (2 * Math.PI) + 1) % 1,
            next = held(places.findIndex(place => place >= turn), 0, places.length);
          return next < 1 ? parts(colors.at(turn > places[0] ? -1 : 0)) : mixed(colors[next - 1], colors[next], (turn - places[next - 1]) / (places[next] - places[next - 1] || 1));
        };
    const place = `x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"`,
      image = `<image width="${n(w)}" height="${n(h)}" preserveAspectRatio="none" href="data:image/png;base64,${png(mesh ? 32 : 64, at)}"/>`;
    return ` ${key}="${define('pattern', `patternUnits="userSpaceOnUse" patternTransform="${back}" ${place}`, image)}"`;
  };
  const draw = (op, t) => {
    const inner = (by = t) => op.parts.map(part => draw(part, by)).join(''),
      [a, b, c, d, dx, dy] = t,
      area = a * d - b * c,
      k = Math.sqrt(Math.abs(area)),
      back = [d / area, -b / area, -c / area, a / area, (c * dy - d * dx) / area, (b * dx - a * dy) / area],
      filter = steps => {
        const room = sides(placed(back, [-100, -100, W + 100, H + 100])).map((v, i) => `${['x', 'y', 'width', 'height'][i]}="${n(v)}"`);
        return `<g filter="${define('filter', `filterUnits="userSpaceOnUse" ${room.join(' ')} color-interpolation-filters="sRGB"`, steps)}">${inner()}</g>`;
      };
    if (op.transform) {
      const [e, f, g, h, x, y] = op.transform;
      return `<g transform="matrix(${op.transform.map(v => Math.round(v * 1e4) / 1e4)})">${inner([a * e + c * f, b * e + d * f, a * g + c * h, b * g + d * h, a * x + c * y + dx, b * x + d * y + dy])}</g>`;
    }
    if (op.clip) return `<g clip-path="${define('clipPath', '', `<path d="${pathOf(op.clip)}"/>`)}">${inner()}</g>`;
    if (op.fade !== undefined) return `<g opacity="${n(op.fade)}">${inner()}</g>`;
    if (op.blur !== undefined) return filter(`<feGaussianBlur stdDeviation="${n(op.blur / k)}"/>`);
    if (op.shadow) {
      const [argb, radius, x, y] = op.shadow;
      return filter(
        `<feGaussianBlur in="SourceAlpha" stdDeviation="${n(Math.max(radius / 2 / k, 0.01))}"/>` +
          `<feOffset dx="${n(back[0] * x + back[2] * y)}" dy="${n(back[1] * x + back[3] * y)}" result="s"/>` +
          `<feFlood${tone(argb, 'flood-color', 'flood-opacity')}/><feComposite in2="s" operator="in"/>` +
          '<feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>',
      );
    }
    if (op.painting !== undefined) {
      const [x, y, w, h] = op.box.map(n),
        { images, isLowest } = paintingOf(op.painting),
        place = `x="${x}" y="${y}" width="${w}" height="${h}"`;
      return images?.[zoom] ? `<image ${place} preserveAspectRatio="none" href="${images[zoom]}"/>` : isLowest ? `<rect ${place} fill="#808080"/>` : '';
    }
    if (op.icon !== undefined) {
      const [x, y, side] = op.box,
        bold = op.isBold ? paint(op.fill, 'stroke') + ' stroke-width="0.45" stroke-linejoin="round"' : '';
      return `<path transform="translate(${n(x)} ${n(y)}) scale(${side / 20})" d="${escaped(own(icons, op.icon) ?? own(icons, 'placeholder') ?? '')}"${paint(op.fill, 'fill')}${bold}/>`;
    }
    if (op.font) {
      const { size, face, italic, tracking } = op.font,
        weight = op.font.weight - (face === 'Monospaced' && op.font.weight > 400 ? 100 : 0),
        width = widthOfLine(op.text, op.font),
        squeeze = held((width - tracking * size * [...op.text].length) / (freeWidth?.(op.text, FAMILIES[face], weight, italic) * size), 0.3, 3),
        place =
          squeeze > 0
            ? `transform="translate(${n(op.x)} ${n(op.y)}) scale(${squeeze.toFixed(3)} 1)" letter-spacing="${n((tracking * size) / squeeze)}"`
            : `x="${n(op.x)}" y="${n(op.y)}" textLength="${n(width)}" lengthAdjust="spacingAndGlyphs"`,
        look = (italic ? ' font-style="italic"' : '') + (op.isStruck ? ' text-decoration="line-through"' : op.isUnderlined ? ' text-decoration="underline"' : ''),
        unsqueezed = squeeze > 0 ? `scale(${(1 / squeeze).toFixed(3)} 1) translate(${n(-op.x)} ${n(-op.y)})` : '',
        ink = paint(op.fill, 'fill', [op.x, op.y - size, width, size * 1.2], unsqueezed),
        type = `font-family='${FAMILIES[face]}' font-size="${n(size)}" font-weight="${weight}"`;
      return `<text ${place} ${type} xml:space="preserve"${look}${ink}>${escaped(op.text)}</text>`;
    }
    const { outline, stroke } = op,
      [x, y, w, h] = outline.box;
    if (!stroke) return `<path d="${pathOf(outline)}"${paint(op.fill, 'fill', outline.box)}/>`;
    const around = [x - stroke.width, y - stroke.width, w + 2 * stroke.width, h + 2 * stroke.width],
      dash = stroke.dash.length ? ` stroke-dasharray="${stroke.dash.map(n)}"` : '',
      ends = `stroke-linecap="${stroke.cap}" stroke-linejoin="${stroke.cap === 'round' ? 'round' : 'miter'}"`;
    return `<path d="${pathOf(outline, stroke.trim)}" fill="none"${paint(op.fill, 'stroke', around)} stroke-width="${n(stroke.width)}" ${ends}${dash}/>`;
  };
  const all = some => some.map(op => draw(op, [1, 0, 0, 1, 0, 0])).join(''),
    clip = (box, radius) => define('clipPath', '', `<path d="${pathOf({ box, radius })}"/>`);
  const rows = [...(list?.rows ?? [])].filter(row => row.top < list.box[1] + list.box[3]).map(row => `<g transform="translate(${n(list.box[0])} ${n(row.top)})">${all(row.ops)}</g>`);
  const body = `<g clip-path="${clip([0, 0, W, H], CORNER)}">${all(ops)}${list ? `<g clip-path="${clip(list.clip, list.clipRadius)}"><g clip-path="${clip(list.box, 0)}">${rows.join('')}</g></g>` : ''}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${n(W * zoom)}" height="${n(H * zoom)}" viewBox="0 0 ${n(W)} ${n(H)}"><defs>${defs.join('')}</defs>${body}</svg>`;
}

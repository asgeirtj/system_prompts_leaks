import { fixed } from './values.mjs';
import { colorsOf, distance, luminance, over, ratio, rgba } from './colors.mjs';
import { isIn } from './node.mjs';
import { areaOf, boxOf, placed, shared, strength, wordsOf } from './paint.mjs';

const APART = 2.95;

const CYCLES = ['en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'ru', 'he', 'ar', 'hi', 'ja', 'ko', 'zh'].flatMap(locale =>
  ['narrow', 'short', 'long'].flatMap(style =>
    [['weekday', 7, 1], ['month', 12, 31]].map(([part, length, days]) => {
      const format = new Intl.DateTimeFormat(locale, { [part]: style, timeZone: 'UTC' });
      return Array.from({ length }, (_, i) => format.format(i * days * 864e5).toLowerCase().replace('.', ''));
    }),
  ),
).filter(names => isNaN(names[0]));

const middle = box => [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2],
  sides = box => [box[2] - box[0], box[3] - box[1]],
  holds = (box, [x, y], slack = 0) => x >= box[0] - slack && x <= box[2] + slack && y >= box[1] - slack && y <= box[3] + slack,
  gap = (a, b, axis) => Math.max(a[axis] - b[axis + 2], b[axis] - a[axis + 2]),
  groupBy = (list, keyOf) => [...list.reduce((groups, item) => (groups.get(keyOf(item))?.push(item) ? groups : groups.set(keyOf(item), [item])), new Map()).values()],
  chromaOf = ({ r, g, b }) => Math.max(r, g, b) - Math.min(r, g, b),
  hueOf = ({ r, g, b }) => Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b),
  isShade = (a, b) => {
    const [least, most] = [chromaOf(a), chromaOf(b)].sort((x, y) => x - y);
    return most < 0.08 || (Math.cos(hueOf(a) - hueOf(b)) > 0.96 && (least >= 0.08 || (least >= 0.03 && ratio(a, b) >= 1.5)));
  },
  pairsOf = list => list.flatMap((a, i) => list.slice(i + 1).map(b => [a, b]));

function inkOf(op) {
  const stops = colorsOf(op.style);
  return rgba(...['r', 'g', 'b', 'a'].map(key => (stops.reduce((sum, c) => sum + c[key], 0) / stops.length) * (key === 'a' ? op.opacity : 1)));
}

function shapeOf({ op, name, shape, steps, local: [x, y, w, h], radius, lineWidth, dash, share, t }) {
  const place = point => point.map((v, i) => Math.round((4 * (v - [x, y][i])) / [w, h][i])),
    outline = steps?.map(([kind, ...at]) => kind + (kind === 'A' ? [place(at.slice(0, 2)), at.slice(-2).map(angle => Math.round(angle / 15))] : place(at.slice(-2)))),
    corner = Math.min(w, h) < 7 ? 0 : /circle|ellipse/.test(shape) ? 2 : Math.round((4 * (radius ?? 0)) / Math.min(w, h));
  return [op, name ?? outline ?? corner, Math.round(lineWidth ?? 0), dash?.length, share, Math.round(4 * Math.atan2(t[1], t[0])), t[0] * t[3] < t[1] * t[2]].join();
}

function bandsOf(values, width) {
  const starts = [...values].sort((a, b) => a - b).reduce((all, v) => (v - all.at(-1) <= width ? all : [...all, v]), []);
  return values.map(v => starts.findLastIndex(start => start <= v));
}

function namesPlaces(words) {
  const next = words.slice(1).map((word, i) => [words[i], word]),
    isMost = follows => next.filter(follows).length >= 0.6 * next.length;
  return (
    (next.every(([a, b]) => +b > +a || b === '1') && [1, 7].some(step => isMost(([a, b]) => b - a === step))) ||
    (new Set(words).size > 3 && CYCLES.some(names => isMost(([a, b]) => names.some((name, i) => name === a && names[(i + 1) % names.length] === b))))
  );
}

function weakPair(a, b) {
  if (![...a, ...b].every(Boolean) || a.every((tone, i) => distance(tone, b[i]) < 0.03)) return undefined;
  const [most] = a.map((tone, i) => ({ tones: [tone, b[i]], apart: ratio(tone, b[i]) })).sort((x, y) => y.apart - x.apart || distance(...y.tones) - distance(...x.tones));
  return most.apart < APART ? { ...most, isHeld: most.apart < 1.95 && !isShade(...most.tones) } : undefined;
}

const worstFirst = (a, b) => b.isHeld - a.isHeld || a.apart - b.apart;

function partsOf(layout) {
  const all = layout.paint
      .flatMap(op => (op.op === 'dots' ? op.parts.map(part => ({ ...part, room: op.room, isDot: part.op === 'fill' })) : op.parts || !op.style || strength(op) < 0.04 ? [] : [op]))
      .map((op, at) => ({ op, at, box: boxOf(op) })),
    others = all.filter(one => !one.op.isDot),
    isUnder = (under, one) => under.at < one.at && under.op.op === 'fill' && holds(under.box, middle(one.box)) && (!under.op.steps || areaOf(under.box) > 4 * areaOf(one.box)),
    toneOf = one => [...layout.grounds, ...others.filter(under => isUnder(under, one)).map(under => under.op), one.op].reduce((tone, op) => tone && !op.isPicture && over(inkOf(op), tone), rgba(1, 1, 1)),
    taken = new Set(),
    marks = [];
  for (const base of all.length > 2500 ? [] : all) {
    const [w, h] = sides(base.box);
    if (taken.has(base) || base.op.op === 'text' || Math.min(w, h) < 3.9 || Math.max(w, h) > 96 || shared(base.box, base.op.room) < 0.9 * w * h || layout.dimmed.some(off => isIn(base.op.path, off.path))) continue;
    const on = others.filter(one => one.at > base.at && holds(base.box, middle(one.box)) && sides(one.box)[0] <= w + 7 && sides(one.box)[1] <= h + 7),
      shapes = [base, ...on.filter(one => one.op.op !== 'text')],
      texts = on.filter(one => one.op.op === 'text');
    if (shapes.length > 5) continue;
    for (const one of on) taken.add(one);
    marks.push({
      box: base.box, w, h, shapes, texts,
      form: [base.op.isDot && base.op.path, ...shapes.map(one => shapeOf(one.op) + Math.round((4 * sides(one.box)[0]) / w)), ...texts.map(({ op }) => [op.font.size, op.font.weight >= 600, op.isStruck])].join(),
      paint: JSON.stringify(shapes.map(one => inkOf(one.op))),
    });
  }
  return { marks, others, loose: others.filter(one => one.op.op === 'text' && !taken.has(one)), toneOf };
}

function mixedIn(alike, { marks, loose, toneOf }) {
  const [columns, rows] = [0, 1].map(axis => bandsOf(alike.map(mark => middle(mark.box)[axis]), 1.5)),
    [across, down] = [columns, rows].map(bands => Math.max(...bands) + 1),
    [inColumn, inRow] = [columns, rows].map(bands => bands.reduce((counts, band) => ((counts[band] = (counts[band] ?? 0) + 1), counts), [])),
    cells = alike.map((mark, i) => ({ ...mark, column: columns[i], row: rows[i] })).filter(cell => Math.max(inColumn[cell.column], inRow[cell.row]) >= 3),
    paints = groupBy(cells, cell => cell.paint),
    kinds = paints.filter(([cell]) => strength(cell.shapes[0].op) >= 0.04 || cell.shapes.length > 1),
    touch = axis => cells.slice(0, 60).some(a => cells.some(b => Math.abs(b.box[axis] - a.box[axis + 2]) < 0.3 && Math.abs(b.box[1 - axis] - a.box[1 - axis]) < 0.3)),
    inOrder = [...cells].sort((a, b) => a.row - b.row || a.column - b.column);
  if (kinds.length < 2 || cells.length < Math.max(4, (across * down) / 2) || (touch(0) && touch(1))) return undefined;
  if ([2, 3, 4, 5].some(step => cells.length >= 2 * step && inOrder.every((cell, i) => i < step || cell.paint === inOrder[i - step].paint))) return undefined;

  const members = new Set(alike),
    strangers = marks.filter(mark => !members.has(mark));
  for (const cell of cells) {
    cell.beside = [];
    cell.near = strangers.filter(mark => mark.w * mark.h < 1.5 * cell.w * cell.h && holds(cell.box, middle(mark.box), Math.min(0.6 * Math.max(cell.w, cell.h), 10))).map(mark => mark.form + mark.paint).join();
  }
  for (const text of loose) {
    const [near] = inOrder
      .map(cell => ({ cell, x: gap(text.box, cell.box, 0), y: gap(text.box, cell.box, 1) }))
      .filter(({ cell, x, y }) => (y <= 0 ? x <= 20 || across === 1 : y <= 8 && x <= 0 && sides(text.box)[0] <= 2 * cell.w + 10))
      .sort((a, b) => Math.round(Math.max(a.x, a.y) - Math.max(b.x, b.y)));
    near?.cell.beside.push(text);
  }
  const said = ['texts', 'beside'].map(key => cells.map(cell => cell[key].flatMap(text => wordsOf(text.op).toLowerCase().replace('.', '').split(/\s+|(?<=\d)(?=\p{L})/u)).filter(Boolean))),
    tells = words => words.length >= 0.8 * cells.length && new Set(words).size > 1 && !namesPlaces(words);
  if (said.some(all => [0, 1, 2, -1].some(place => tells(all.map(words => words.at(place)).filter(Boolean))))) return undefined;

  const isScale = paints.length >= 5 && cells.length >= 12,
    mixed = kinds.slice(0, 40).map(kind => ({ kind, tones: kind[0].shapes.map(toneOf) })),
    toneBy = new Map(paints.slice(0, 41).map(([cell]) => [cell.paint, toneOf(cell.shapes[0])])),
    turnsIn = line => line.map(cell => toneBy.get(cell.paint)).filter(Boolean).map(luminance).filter((light, i, all) => (light - all[i - 1]) * (all[i + 1] - light) < 0).length,
    isRamp = line => !turnsIn(line.filter((cell, i) => cell.paint !== line[i - 1]?.paint));
  if (isScale && (turnsIn(inOrder) < 3 || ['row', 'column'].every(axis => groupBy(inOrder, cell => cell[axis]).every(isRamp)))) return undefined;
  const lineOf = cell => (across >= 4 ? cell.row : cell.column),
    haveSame = (a, b, keyOf) => a.some(cell => b.some(other => keyOf(cell) === keyOf(other))),
    isSorted = (a, b) => {
      const turns = groupBy(inOrder.filter(cell => cell.paint === a[0].paint || cell.paint === b[0].paint), lineOf).map(line => line.filter((cell, i) => i && cell.paint !== line[i - 1].paint).map(cell => cell.paint));
      return turns.every(some => some.length < 2) && new Set(turns.flat()).size < 2;
    },
    isWeekend = kind => across % 7 === 0 && (!isScale || kind.length > down) && /^(01|12|23|34|45|56|06)$/.test([...new Set(kind.map(cell => cell.column % 7))].sort().join('')),
    isChess = (a, b) => across > 1 && down > 1 && !haveSame(a, b, cell => (cell.row + cell.column) % 2),
    isSingle = (a, b, tones) => Math.min(a.length, b.length) === 1 && (paints.length === 2 || isShade(...tones)),
    isTold = (a, b, tones) =>
      (isScale ? !haveSame(a, b, lineOf) : isSingle(a, b, tones) || isSorted(a, b) || isChess(a, b)) ||
      ((isWeekend(a) || isWeekend(b)) && !haveSame(a, b, cell => cell.column % 7)) ||
      !haveSame(a, b, cell => cell.near) ||
      !haveSame(a, b, cell => cell.beside.map(text => text.op.font.weight >= 600).join());
  return pairsOf(mixed)
    .map(([a, b]) => ({ a: a.kind, b: b.kind, ...weakPair(a.tones, b.tones) }))
    .filter(pair => pair.tones)
    .sort(worstFirst)
    .find(pair => !isTold(pair.a, pair.b, pair.tones));
}

function curvesIn({ others, loose, toneOf }, [W]) {
  const curves = others.filter(({ op, box }) => op.op === 'stroke' && op.steps?.length > 3 && op.steps.at(-1)[0] !== 'Z' && op.lineWidth >= 1.5 && sides(box)[0] >= 0.3 * W),
    namesOf = ({ op }) => loose.filter(text => /\p{L}/u.test(wordsOf(text.op)) && [op.steps[0], op.steps.at(-1)].some(step => holds(text.box, placed(op.t, [...step.slice(-2), ...step.slice(-2)]), 20))),
    areNamed = (a, b) => a.length && b.length && new Set([...a, ...b]).size > 1,
    areParallel = (a, b) => a.steps.length === b.steps.length && new Set(a.steps.map((step, i) => Math.round((step.at(-1) - b.steps[i].at(-1)) / 4))).size === 1;
  return groupBy(curves, ({ op, box }) => [op.path, Math.round(op.lineWidth), op.dash, Math.round(box[0] / 12), Math.round(box[2] / 12)].join())
    .flatMap(group => pairsOf(group.slice(0, 12)))
    .map(([a, b]) => !areNamed(namesOf(a), namesOf(b)) && !areParallel(a.op, b.op) && weakPair([toneOf(a)], [toneOf(b)]))
    .filter(Boolean);
}

const hex = ({ r, g, b }) => '#' + [r, g, b].map(part => Math.round(part * 255).toString(16).padStart(2, '0').toUpperCase()).join('');

export function colorAloneLine(layout, where) {
  const parts = partsOf(layout),
    groups = groupBy(parts.marks, mark => mark.form).flatMap(form => {
      const [wide, high] = ['w', 'h'].map(side => bandsOf(form.map(mark => mark[side]), 2.5));
      return groupBy(form.map((mark, i) => [mark, wide[i] + ' ' + high[i]]), ([, size]) => size).map(alike => alike.map(([mark]) => mark));
    }),
    [worst] = [
      ...groups.filter(alike => alike.length >= 4).map(alike => ({
        ...mixedIn(alike, parts),
        what: 'some of ' + alike.length + ' marks of the same shape',
        mend: 'Keep the marks and add one of these: the value or a letter on or under each; a shape or size for each kind or level (filled, ring, smaller by 3 dp or more: Dots cannot, use Box or Canvas), which a legend repeats; only 2 tones, with contrast 3 to 1 (K.accent and K.track)',
      })),
      ...curvesIn(parts, layout.size).map(pair => ({ ...pair, what: '2 lines', mend: 'Give each line its own dash or width, or put its name at its end' })),
    ]
      .filter(found => found.tones)
      .sort(worstFirst);
  if (!worst) return undefined;
  return {
    id: worst.isHeld ? 'G36' : 'G37',
    text: worst.what + ' differ by color alone in ' + where + ' (' + worst.tones.map(hex).join(' and ') + ', contrast ' + fixed(worst.apart, 1) + ' to 1). Some people cannot tell them apart. ' + worst.mend,
  };
}

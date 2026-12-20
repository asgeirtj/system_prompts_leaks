import { quote, unique } from './values.mjs';
import { isShade } from './colors.mjs';
import { isIn, nodeAt, walk } from './node.mjs';
import { areaOf, boxOf, isBackdrop, shared, strength, wordsOf } from './paint.mjs';
import { DESIGN } from './design-layout.mjs';

export const SYSTEM = { sizes: [13, 15, 17, 20, 28, 34, 48], most: 4, hero: 28, gap: 4, edge: 20, narrowEdge: 16 };

export function systemLines(tree, facts, layout, { archetype, move }) {
  const all = [],
    [W, H] = layout.size,
    texts = layout.paint.filter(op => op.op === 'text' && op.opacity >= 0.1 && wordsOf(op).trim()),
    sizes = unique(texts.filter(op => !nodeAt(tree, op.path).props.autoSize).map(op => Math.round(op.full))).sort((a, b) => a - b),
    odd = sizes.filter(size => !SYSTEM.sizes.includes(size));
  if (odd.length || sizes.length > SYSTEM.most)
    all.push({ id: 'T1', text: 'text at ' + sizes.join(', ') + ' sp. Take ' + SYSTEM.most + ' sizes at most, out of ' + SYSTEM.sizes.join(', ') + '. Write each Text by `say` and each button by `pill`' });
  const isOff = op => op.font.weight < 400 || op.font.weight > 700 || op.font.italic || op.font.isCondensed || /serif/i.test(op.font.face) || (/mono/i.test(op.font.face) && (op.full >= SYSTEM.hero || /\p{L}{3}/u.test(wordsOf(op)))),
    off = texts.find(isOff);
  if (off) all.push({ id: 'T2', text: quote(wordsOf(off), 24) + ' is set outside the type: FontFamily.Default from Normal to Bold, no italics, Monospace only for small digits' });
  const least = (W < 150 || H < 130 ? SYSTEM.narrowEdge : SYSTEM.edge) - 2,
    near = facts.texts.find(t => !t.inControl && t.frame && (Math.min(t.frame[0], W - t.frame[0] - t.frame[2]) < least || (t.size < 28 && t.frame[1] < (t.inList ? 10 : least))));
  if (near) all.push({ id: 'T3', text: quote(near.text, 24) + ' stands nearer than ' + (least + 2) + ' dp to a side or the top. Pad by `edge(ctx)`' });
  const loose = facts.texts.filter(t => !t.inList && !t.inControl && t.frame);
  const isValue = t => /^[\d.,:%–-]{1,5}$/.test(t.text.trim()) && /^(number|level|dots|chart|picture)$/.test(archetype),
    isWord = t => W >= 250 && !layout.list && t.size === facts.largest && t.text.length <= 14 && !/^(board|tiles|color-coded list)$/.test(archetype);
  if (W >= 160 && H >= 160 && facts.largest < SYSTEM.hero && loose.some(t => isValue(t) || isWord(t)))
    all.push({ id: 'T7', text: 'no hero: the largest text has ' + Math.round(facts.largest) + ' sp. Set the key value or word at 34 or 28' });
  const buttons = [...layout.controls, ...layout.dimmed].filter(c => c.frame[3] <= 48 && c.frame[2] < (c.inList ? 0.6 * layout.list.box[2] : W)),
    isLabel = t => buttons.some(c => isIn(t.path, c.path)),
    words = facts.texts.filter(t => !isLabel(t) && t.frame),
    step = t => SYSTEM.sizes.findLastIndex(size => size <= Math.round(t.size)),
    pairs = words.flatMap(a => words.filter(b => b !== a && Math.max(a.size, b.size) < Math.min(facts.largest, SYSTEM.hero)).map(b => [a, b])),
    foot = t => t.frame[1] + t.frame[3],
    isUnder = (a, b) => Math.min(Math.abs(a.frame[0] - b.frame[0]), Math.abs(a.frame[0] + a.frame[2] - b.frame[0] - b.frame[2])) < 2 && b.frame[1] - foot(a) > -1 && b.frame[1] - foot(a) < 8,
    isBeside = (a, b) => Math.abs(foot(a) - foot(b)) < 6 && b.frame[0] - a.frame[0] - a.frame[2] > -1 && b.frame[0] - a.frame[0] - a.frame[2] < 12,
    jump = pairs.find(([a, b]) => (isUnder(a, b) && Math.abs(step(a) - step(b)) > 1) || (isBeside(a, b) && step(a) !== step(b))),
    noun = words.find(b => /\p{L}{3}/u.test(b.text) && b.size < SYSTEM.hero && words.some(a => a.size >= SYSTEM.hero && isBeside(a, b))),
    isInRow = (a, b) => b.frame[1] < foot(a) + 12 && foot(b) > a.frame[1] - 12,
    loud = facts.texts.find(a => a.inList && isLabel(a) && a.frame && words.some(b => b.inList && isInRow(a, b)) && words.every(b => !b.inList || !isInRow(a, b) || b.text.length < 3 || b.size < a.size - 0.5)),
    tight = pairs.find(([a, b]) => isUnder(a, b) && b.frame[1] - foot(a) < SYSTEM.gap - 0.5);
  if (jump)
    all.push({ id: 'T9', text: quote(jump[0].text, 20) + ' (' + Math.round(jump[0].size) + ' sp) and ' + quote(jump[1].text, 20) + ' (' + Math.round(jump[1].size) + ' sp) belong together and jump in size. 1 size on a line and in a row, 1 step at most from a title to the line under it' });
  else if (noun) all.push({ id: 'T9', text: quote(noun.text, 20) + ' stands small beside the hero. Put it into the hero ("17 days"), or 4 dp under it' });
  if (loud) all.push({ id: 'T12', text: 'the button ' + quote(loud.text, 20) + ' has larger text than its row. Give both 1 size' });
  if (tight) all.push({ id: 'T10', text: quote(tight[1].text, 20) + ' stands too close under ' + quote(tight[0].text, 20) + '. ' + SYSTEM.gap + ' dp between lines' });
  const below = a => words.filter(b => Math.abs(a.frame[0] - b.frame[0]) < 2 && b.frame[1] >= foot(a) - 1).sort((x, y) => x.frame[1] - y.frame[1])[0],
    packed = words.find(a => {
      const b = below(a),
        c = b && below(b),
        [inside, between] = c ? [b.frame[1] - foot(a), c.frame[1] - foot(b)] : [];
      return c && a.weight >= 600 && b.weight < 600 && c.weight === a.weight && c.size === a.size && inside <= 8.5 && between >= inside - 1 && between < 2 * inside - 0.5 && between < 11.5;
    });
  if (packed) all.push({ id: 'T14', text: 'the row ' + quote(packed.text, 20) + ' stands as near to the next row as to its own second line. Rows stand twice as far apart: fewer rows in view, or 13 over 13' });
  let lead;
  walk(tree, (node, depth, path) => (lead ??= node.type === 'Row' && !isLabel({ path }) ? node.children.find((c, k, row) => c.type === 'Icon' && /^(arrow(Up|Down)(Left|Right)?|warning\w*)$/.test(c.props.name) && row[k + 1]?.type === 'Text') : undefined));
  if (lead) all.push({ id: 'T15', text: 'the icon ' + quote(lead.props.name, 20) + ' stands before its words. Put it after them, so that the text keeps its start line' });
  const marks = unique(layout.paint.filter(op => op.op === 'symbol' && op.opacity >= 0.1).map(op => Math.round(layout.marks[op.path]?.[2] ?? 0)).filter(side => side >= 16 && side <= 30));
  if (marks.length > 1) all.push({ id: 'T11', text: 'icons of ' + marks.join(', ') + ' dp. 1 size for all: 20' });
  const atStart = loose.filter(t => Math.min(t.frame[0], W - t.frame[0] - t.frame[2]) < 40);
  if (H >= 160 && atStart.length && Math.min(...loose.map(t => t.frame[1])) > 34 && !/^(ring|arc|picture|board|tiles)$/.test(archetype))
    all.push({ id: 'T8', text: 'the head does not begin at the top. Put the label 20 dp from the top, the hero under it' });
  const fills = layout.paint.filter(op => op.op === 'fill' && op.style && !op.isPicture);
  if (layout.paint.some(op => op.isPicture)) fills.length = 0;
  if (layout.paint.some(op => op.fx?.length) || [layout.ground, ...fills].some(op => op && isShade(op.style) && (op === layout.ground || areaOf(boxOf(op)) > 400)))
    all.push({ id: 'T4', text: 'a gradient, blur or shadow. The finish is flat: solid colors only' });
  const isNear = ([x0, y0, x1, y1]) => [x0, y0, W - x1, H - y1].some(d => d > 1 && d < SYSTEM.narrowEdge - 2.5),
    box = fills.find(op => op.shape === 'rrect' && !isIn(op.path, layout.listPath) && areaOf(boxOf(op)) > 4000 && isNear(boxOf(op)));
  if (box && W >= 150 && H >= 130) all.push({ id: 'T13', text: 'a box stands nearer than ' + SYSTEM.narrowEdge + ' dp to the edge. Keep ' + SYSTEM.narrowEdge + ' at each side' });
  const holds = (op, t) => t.frame[0] >= boxOf(op)[0] - 1 && t.frame[1] >= boxOf(op)[1] - 1 && t.frame[0] + t.frame[2] <= boxOf(op)[2] + 1 && foot(t) <= boxOf(op)[3] + 1,
    heroes = loose.filter(t => t.size >= SYSTEM.hero),
    boxed = heroes.length === 1 && !/^(digits|plate|leaf)$/.test(move) && fills.some(op => op.shape === 'rrect' && areaOf(boxOf(op)) < (W * H) / 4 && holds(op, heroes[0]) && !words.some(t => t !== heroes[0] && t.text.length > 2 && holds(op, t)));
  if (boxed) all.push({ id: 'T17', text: quote(heroes[0].text, 20) + ' stands alone in a box. Set the hero on the ground, under its label' });
  const drawn = Object.entries(layout.marks).flatMap(([path, frame]) => (nodeAt(tree, path)?.type === 'Canvas' ? [Math.max(...frame.slice(2))] : [])),
    wanted = W < 250 && H < 280 ? 44 : 56;
  if (move === 'symbol' && H >= 160 && !(layout.list && W < 250) && Math.max(0, ...drawn) < 0.72 * wanted)
    all.push({ id: 'T18', text: 'the symbol is ' + (drawn.length ? 'only ' + Math.round(Math.max(...drawn)) + ' dp' : 'missing') + '. Draw it once, ' + wanted + ' to 96 dp, beside or under the hero' });
  const shown = layout.paint.filter(op => op.style && layout.marks[op.path] && strength(op) >= 0.05 && !isBackdrop(op, layout.size)),
    toSide = ([x, , width]) => Math.min(x, W - x - width),
    inset = [...layout.controls, ...layout.dimmed].find(({ path, frame, face, inList }, at, taps) => {
      const [icon, ...more] = shown.filter(op => isIn(op.path, path)),
        isInCorner = frame[2] <= 48 && toSide(frame) < least + 7 && Math.min(face[1], H - face[1] - face[3]) < 48,
        hasTwin = taps.some((other, i) => i !== at && Math.abs(other.face[1] - face[1]) < 2 && Math.abs(other.face[0] + other.face[2] + face[0] - W) < 2);
      if (inList || icon?.op !== 'symbol' || icon.path === path || more.length || face[2] > 24 || !isInCorner || hasTwin) return false;
      return toSide(face) > least + 5 && !shown.some(op => op !== icon && shared(boxOf(op), boxOf(icon)) > 0.5 * areaOf(boxOf(icon)));
    });
  if (inset)
    all.push({ id: 'T19', text: 'the icon of ' + quote(inset.label, 20) + ' stands ' + Math.round(toSide(inset.face)) + ' dp from the side, and the edge is at ' + (least + 2) + '. On this button alone, not on its Icon, write `.size(20).requiredSize(32)` in place of its size: after a padding of `edge(ctx)` if it has one, and before `clickable`. It takes the room of the icon and has a tap of 32. Keep 4 dp to the next control' });
  const spans = shown.map(op => [boxOf(op)[1], Math.min(boxOf(op)[3], op.room[3])]).concat(layout.list ? [[layout.list.box[1], layout.list.box[1] + layout.list.box[3]]] : []);
  let end = 0,
    widest = 0;
  for (const [from, to] of spans.sort((a, b) => a[0] - b[0])) [widest, end] = [Math.max(widest, from - end), Math.max(end, to)];
  const air = H - end;
  if (H >= 280 && air >= 3 * SYSTEM.edge && air - SYSTEM.edge > widest + 4 && air - layout.inset < DESIGN.emptyBand * (H - 2 * layout.inset))
    all.push({ id: 'T20', text: 'the content ends ' + Math.round(air) + ' dp above the bottom edge. Let a part take the height by `weight(1)`, move the last part down to the bottom padding, or add what the person wants next' });
  const cut = texts.find(op => isIn(op.path, layout.listPath) && op.room && boxOf(op)[1] < op.room[3] - 1 && boxOf(op)[3] > op.room[3] + 1);
  if (layout.list && cut && !texts.some(op => isIn(op.path, layout.listPath) && op.lines.length > 2))
    all.push({ id: 'T5', text: 'the list ends in the middle of ' + quote(wordsOf(cut), 24) + '. End it on a whole row: `fillParentMaxHeight(1 / k)` on each row, k by `fits`, no spacing or contentPadding' });
  return all;
}

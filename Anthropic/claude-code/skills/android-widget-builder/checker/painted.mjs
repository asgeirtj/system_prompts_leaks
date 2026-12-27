import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ZONE } from './limits.mjs';
import { boxOf, meet, wordsOf } from './paint.mjs';
import { linesOn } from './painted-words.mjs';
import { budgetOf } from './painting.mjs';
import { MARK, paintingsIn } from './paintings.mjs';
import { lostPictures } from './pixels.mjs';
import { controlOf, isIn, nodeAt, stepsOf, walk } from './node.mjs';
import { quote, unique } from './values.mjs';

export const STAYS = /^(G2[14-7]|G3[2-58]|S1[357]|T23|D1|P\d+)$/;

const LIVE = '// LIVE PART: all below\n';

const SLOW = 300,
  SOON = 20 * 60000,
  LATER = 4000;

const isLate = () => process.uptime() > 30,
  LATE = 'the time ran out, so some pictures were not measured (a later size, after taps, no data, other days). Look at these in the art yourself',
  tellLate = ({ notes }) => notes.includes(LATE) || notes.push(LATE);

function whole(drawing, ctx, onlyFirst) {
  const cpu = process.cpuUsage(),
    entries = drawing.v.runtime.timeline(drawing.state, ctx, onlyFirst, true),
    ms = process.cpuUsage(cpu).user / 1000;
  drawing.whole = entries[0].tree;
  const frontOf = entry => paintingsIn(entry.tree)[1]?.ops.length ?? 0,
    unlike = new Map((onlyFirst ? entries : entries.slice(1)).toSorted((a, b) => frontOf(a) - frontOf(b)).map(entry => [paintingsIn(entry.tree)[0], entry]));
  for (const { tree, date } of unlike.values())
    for (const [i, { ops, size }] of paintingsIn(tree).entries()) {
      const { name, share } = budgetOf(ops, size, i ? [] : paintingsIn(tree).slice(1).map(one => one.ops)),
        when = onlyFirst ? '' : ' of ' + new Date(date).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: ZONE });
      if (share <= 0.95) continue;
      drawing.fails('the picture' + when + " is too near to the phone's limit (" + name + '). Paint with fewer points, samples, layers or shadows');
      return { entries, ms };
    }
  return { entries, ms };
}

export function drawFirstWhole(drawing) {
  const { v, state, family } = drawing,
    ctx = v.context(family),
    first = v.input.hours ? undefined : whole(drawing, ctx, true);
  drawing.entries = v.runtime.timeline(state, ctx);
  if (v.input.light) return;
  const ms = first.ms > SLOW ? whole(drawing, ctx, true).ms : first.ms,
    fit = whole(drawing, ctx, false).entries.length,
    lost = drawing.entries[fit];
  if (ms > SLOW) drawing.fails('1 picture takes ' + Math.round(ms) + ' ms here, and longer on a phone, at each tap. At most ' + SLOW + ': fewer samples in c.shade, or less work for each', 'slow');
  if (lost && (fit < 2 || lost.date - ctx.now < SOON))
    drawing.fails('only ' + fit + ' of the ' + drawing.entries.length + ' entries of the timeline fit, since unlike pictures are heavy. Make the art lighter (fewer points and samples), keep out of `d` what it does not show, and put what moves each minute into `d.now`', 'heavy');
}

export function drawLaterWhole(drawing) {
  const { v, family, label } = drawing,
    [name] = paintingsIn(drawing.entries[0].tree),
    isMany = /^ after (?!.* (x6|items)$)| later$| so far\)$/.test(label);
  drawing.whole = v.drawnWhole.get(name);
  if (v.input.light || !name || drawing.whole || (isMany && (v.wholeMs > LATER || !/small|large/.test(family)))) return;
  if (isLate()) return tellLate(v.report);
  const { ms } = whole(drawing, v.context(family), true);
  v.drawnWhole.set(name, drawing.whole);
  if (isMany) v.wholeMs += ms;
}

export function wholeAfterTaps(v, { saved: [state, storage], size }) {
  v.runtime.storage = storage;
  try {
    return v.runtime.timeline(state, v.context(size.family), true, true)[0].tree;
  } catch {}
}

const isBug = ({ id, text }) => id === 'P5' || (id === 'P4' && /stands (\d+) dp/.exec(text)[1] > 8) || (id === 'P6' && /contrast of ([\d.]+)/.exec(text)[1] < 2);

export function checkPainting(drawing) {
  const { v, family, layout, isFirst, size } = drawing,
    own = layout.paint.filter(op => (op.op === 'text' || op.op === 'symbol') && typeof op.style === 'string'),
    kind = family + own.map(op => op.path + op.style),
    isEnd = / x6$| initial state/.test(drawing.label) || (/ x\d$/.test(drawing.label) && !drawing.isFresh),
    lost = lostPictures(),
    isSeen = v.input.design === true && !!drawing.whole && ((isFirst && !(lost && isLate())) || (!isLate() && ((family === 'large' && isEnd) || (!v.kindsSeen.has(kind) && v.kindsSeen.size < 8)))),
    layers = paintingsIn(isSeen ? drawing.whole : drawing.tree);
  if (isSeen) v.kindsSeen.add(kind);
  if (v.input.design === true) checkAfterTap(drawing);
  if (!layers.length || !(drawing.isFresh || isSeen)) return;
  if (layers.length > 2 || Math.max(...layers.flatMap(one => one.size)) > 1000) return drawing.fails('only painted() calls Painting, as check.mjs wrote it');
  const k = layers[0].size[0] / size.width,
    sides = ([x0, y0, x1, y1]) => [x0, y0, x1 - x0, y1 - y0],
    places = [
      ...layout.controls.filter(c => !layout.paint.some(op => isIn(op.path, c.path))).map(c => ({ name: c.label, box: c.frame })),
      ...own.map(op => ({ name: op.name ?? wordsOf(op), box: sides(boxOf(op)), color: op.style.slice(0, 7) })),
    ].map(place => ({ ...place, box: place.box.map(side => side * k) }));
  for (const line of linesOn(layers.map(one => one.ops), layers[0].size, isSeen ? places : [], isSeen ? undefined : null).filter(one => !/^P(1|8|9|10)$/.test(one.id)))
    if (isBug(line)) drawing.noteBug({ ...line, amount: 1 });
    else if (v.input.design === true && !v.weak.some(old => old.id === line.id && old.family === family)) v.weak.push({ ...line, text: line.text + (isFirst ? '' : ' (' + drawing.label.trim() + ')'), family });
  if (lostPictures() > lost) v.weak.unshift({ id: 'P30', family, text: 'the picture could not be drawn here, so its contrast was not measured. Paint with fewer layers, blurs and blends' });
  else if (isFirst && lost && !isSeen) tellLate(v.report);
  let controls = 0;
  walk(drawing.tree, node => (controls += !!controlOf(node)));
  if (controls > layout.taps.length && !layout.list) drawing.noteBug({ id: 'P23', amount: 1, text: 'a control takes no tap on the phone: its place lies outside the picture or under another one, or it has no contentDescription' });
  const { long, fed } = v.replyTexts,
    placeIn = (text, part, at = (' ' + text).indexOf(' ' + part)) => (/\d[.,:]?$/.test(part) && /^[.,:]?\d/.test(text.slice(at + part.length)) ? -1 : at),
    isTheirs = part => long.some(text => placeIn(text, part) === 0) || (part.length > 5 && /\p{L}{3}/u.test(part) && [...long, ...fed].some(text => placeIn(text, part) >= 0)),
    cut = layout.read.find(op => op.isPainted && op.whole.endsWith('…') && !v.replyTexts.isFromConnector(op) && !isTheirs(op.whole.slice(0, -1).trim()));
  if (cut && /\d[:.,]?…$/.test(cut.whole)) drawing.noteBug({ id: 'P22', amount: 1, text: quote(cut.whole, 30) + ' is cut in a number. Give the art a shorter text' });
  else if (cut && isFirst) v.note(family + ' P22', 1, drawing.faultOf('layout', quote(cut.whole, 30) + ' is cut. Give the art a shorter text, or the text more room', { id: 'P22', wasBug: true }));
  if (v.input.design === true) checkSaid(drawing, layout.read.filter(op => op.isPainted));
}

const holds = ([x, y, w, h], [a, b, c, d]) => a + c / 2 > x && a + c / 2 < x + w && b + d / 2 > y && b + d / 2 < y + h,
  note = ({ v, family }, id, text) => v.weak.some(old => old.id === id) || v.weak.push({ id, family, text });

const inLatin = text =>
  text.normalize('NFKC').replace(/(?![0-9])\p{Nd}/gu, digit => {
    let n = 0;
    while (n < 9 && /\p{Nd}/u.test(String.fromCodePoint(digit.codePointAt(0) - n - 1))) n++;
    return n;
  });

const numbersIn = (text, isJoined = true) => (isJoined ? text.replace(/(?<=\d)[,.\s](?=\d{3}\b)/g, '') : text).replace(/:00\b|(?<!\d)0+(?=\d)/g, '').match(/\d+/g) ?? [];

function isOnScale(text, all) {
  const valueOf = one => (/^[-−+]?\d{1,4}\D{0,2}$/.test(one) ? parseInt(one.replace('−', '-'), 10) : NaN),
    [own, values] = [valueOf(text), all.map(valueOf)];
  return values.some(other => Math.abs(other - own) > +/[^\d.)]$/.test(text) && [-3, -2, -1, 0].some(from => [0, 1, 2, 3].every(i => values.includes(own + (from + i) * (other - own)))));
}

function checkSaid(drawing, painted) {
  const { layout, tree } = drawing,
    isNamed = path => path.includes('.') && [nodeAt(tree, path)].some(node => controlOf(node) || (stepsOf(node, 'semantics').length && !/offset/i.test(node.props.modifier.map(step => step[0]))) || isNamed(path.replace(/\.\d+$/, '')));
  let said = '',
    bare = 0;
  walk(tree, (node, _, path) => {
    if (node.type === 'Painting') said += stepsOf(node, 'semantics').flat().join(' ');
    if (/^(TextClock|Chronometer)$/.test(node.type)) bare += !isNamed(path.replace(/\.\d+$/, ''));
  });
  const words = painted.filter(op => /\p{Nd}/u.test(op.whole) && !layout.taps.some(c => c.frame[2] * c.frame[3] < 6000 && holds(c.frame, op.local))),
    hero = words.toSorted((a, b) => b.full - a.full)[0],
    spoken = inLatin([...layout.spoken.map(one => one.text), ...layout.taps.map(c => c.label)].join(' ; ')),
    heard = [...numbersIn(spoken), ...numbersIn(spoken, false)],
    isHeroLost = hero && !numbersIn(inLatin(hero.whole)).some(n => heard.includes(n)),
    texts = unique(words.filter(op => op.local[2] < 0.85 * op.full * op.whole.length || op.whole.length < 2).map(op => inLatin(op.whole.trim()))),
    lost = texts.filter(text => numbersIn(text.replace(/(?<![\d,.])(?:19|20)\d\d\b/g, '')).some(n => !heard.includes(n)) && !isOnScale(text, texts)),
    has = (text, part) => text.toLowerCase().includes(part.toLowerCase()),
    twice = unique(layout.taps.flatMap(c => (c.type === 'link' ? [] : (painted.find(op => /\p{L}{4}/u.test(op.whole) && holds(c.frame, op.local) && has(c.label, op.whole) && has(said, op.whole))?.whole ?? []))));
  if (!/[\p{L}\p{N}]/u.test(said) || said.includes(MARK)) return drawing.noteBug({ id: 'P20', amount: 1, text: 'TalkBack has no line for the picture. The third value of painted() says in 1 line what it shows' });
  if (isHeroLost || lost.length > 2)
    note(drawing, 'P21', 'the picture shows ' + unique([...(isHeroLost ? [hero.whole] : []), ...lost]).slice(0, 6).map(text => quote(text, 20)).join(', ') + ', and TalkBack says only ' + quote(said.trim(), 60) + '. Put each number, in the same digits, into the third value of painted() or the name of its tap (around a scale or ornament: c.ornament in the art)');
  if (bare > 1) note(drawing, 'P24', 'TalkBack says bare times. Put each clock or timer into a Box with its name, inside the Box of `m`, as painted.md shows');
  if (twice.length > 2) note(drawing, 'P25', 'the third value of painted() repeats what taps name (' + twice.slice(0, 3).map(text => quote(text, 20)).join(', ') + '), and is said again when a tap changes it. Leave these items out of it');
}

function checkAfterTap(drawing) {
  const { layout, tapped, v } = drawing,
    old = drawing.before?.drawn?.[drawing.family],
    isTapped = c => c.action === tapped.action && c.args === tapped.shown,
    was = tapped && old?.layout?.controls.find(isTapped),
    [[picture], [before]] = [drawing.tree, was ? old.tree : drawing.tree].map(paintingsIn);
  if (!was || !picture || !before) return;
  const [x, y, w, h] = was.frame,
    now = layout.taps.findLast(c => meet(c.frame, [x + w / 2, y + h / 2, 0, 0])),
    isTick = was.checked !== undefined,
    name = quote(was.label, 24),
    heard = m => m.spoken.map(one => one.text).join(),
    [oldName, newName] = [was, now].map(c => c?.label.replace(/\S*\s?[\p{Nd}:.]*\p{Nd}\s?\S*/gu, '').trim());
  if (was.action === 'more' && was.args.includes('"by"') && JSON.parse(drawing.state)?.from > 0 && !layout.taps.some(c => c.action === 'more' && !c.isOff))
    note(drawing, 'P31', 'after its tap no "more" acts here, so the first items are out of reach. Keep it on each page, enabled: on the last page it sets `from` to 0');
  else if (!now && !isTick && old.layout.taps.filter(c => c.action === was.action).length === 1)
    note(drawing, 'P28', 'after its tap the control ' + name + ' is gone, so TalkBack loses its place. Keep its place in the art and its node, with `enabled: false`. Acts that take turns share 1 place, but for one that removes data');
  else if (isTick && !layout.taps.some(isTapped) && now?.label !== was.label && !/move ticked rows/i.test(v.input.prompt))
    note(drawing, 'P29', 'after a tick ' + name + ' leaves its place, so the next tap hits another item. A ticked item stays where it is (if they ask to move it, add "move ticked rows" to their request in widget.json)');
  else if (isTick && now && isTapped(now) && !now.isOff && oldName && newName && oldName !== newName) note(drawing, 'P27', 'a tick changes its name from ' + name + ' to ' + quote(now.label, 24) + '. Name only the item: the phone says the state');
  else if (!isTick && now?.label === was.label && heard(layout) === heard(old.layout) && picture !== before)
    note(drawing, 'P26', 'after a tap on ' + name + ' the picture changes, and TalkBack says nothing. Say what changed in the third value of painted() (for "more": `shown => ...`)');
}

export function asRows(read) {
  const rows = [];
  let foot = -Infinity;
  for (const op of read.filter(one => one.op === 'text').sort((a, b) => boxOf(a)[1] - boxOf(b)[1])) {
    const [, top, , end] = boxOf(op);
    if (top > foot + op.font.size / 2) rows.push({ type: 'Row', children: [] });
    rows.at(-1).children.push({ type: 'Text', text: wordsOf(op) });
    foot = Math.max(foot, end);
  }
  return { type: 'Column', children: rows };
}

function nodesIn(live) {
  const from = live.search(/\(\{[^{}]*\bm\b[^{}]*\}\) *=>/),
    plain = live.replace(/(["'])(?:\\.|(?!\1)[^\\\n])*\1/g, text => ' '.repeat(text.length));
  let at = live.indexOf('=>', from);
  for (let depth = 0; from >= 0 && at < live.length && depth >= 0 && !(plain[at] === ';' && !depth); at++) depth += '([{'.includes(plain[at]) - ')]}'.includes(plain[at]);
  return live.slice(from, at);
}

export function checkPlaces(v) {
  if (!v.isPainted || v.input.light || v.hasFaults) return;
  const [art, live = ''] = v.input.code.split(LIVE),
    spells = (code, name) => [...'"\'`'].some(mark => code.includes(mark + name + mark)),
    list = names => unique(names).map(name => quote(name, 20)).join(', '),
    lost = [...nodesIn(live).matchAll(/(?<![\w$.])name\s*===?\s*(["'])(\w+)\1/g)].map(m => m[2]).filter(name => !spells(art, name)),
    untaken = v.runtime.callSync('__untaken', []).split('\n').filter(name => name && !spells(live, name));
  if (lost.length || untaken.length)
    v.report.add('code', (lost.length ? 'the art has no place named ' + list(lost) : 'the live part gives no node for ' + list(untaken)) + '. Read places() of the art. Make the names the same, or take a part that has no use out of the art', { head: 'places' });
}

export const effort = () => (/^(high|xhigh|max)$/.test(process.env.CLAUDE_EFFORT ?? '') ? 'high' : 'medium');

export function addParts(folder, all) {
  const file = ['live.js', 'widget.js'].map(name => path.join(folder, name)).find(fs.existsSync),
    text = file ? fs.readFileSync(file, 'utf8') : '',
    from = file?.endsWith('live.js') ? 0 : text.indexOf(LIVE) + LIVE.length;
  if (from === LIVE.length - 1) return;
  const plain = code => code.replace(/(^|\s)\/\/.*$/gm, ''),
    live = plain(text.slice(from)),
    calls = (part, code) => new RegExp('(?<![\\w$"\'])(?<![^.]\\.)(?:' + part.names.join('|') + ')(?![\\w$"\':])').test(code),
    compiles = code => {
      try {
        return !!new vm.Script(code);
      } catch {
        return false;
      }
    },
    wanted = new Set();
  if (!compiles(text.slice(from))) return;
  const want = code => {
    for (const part of all) if (!wanted.has(part) && calls(part, code) && compiles('let ' + part.names + ';\n' + text.slice(from))) want(plain(wanted.add(part) && part.code));
  };
  want(live);
  if (wanted.size) fs.writeFileSync(file, text.slice(0, from) + all.filter(part => wanted.has(part)).map(part => plain(part.code).trimEnd() + '\n').join('') + text.slice(from));
}

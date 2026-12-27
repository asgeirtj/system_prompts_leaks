import { problems, svg } from '../android.mjs';
import { colorsOf } from './colors.mjs';
import { DAY } from './dates.mjs';
import { iconLine } from './icons.mjs';
import { APP, STEPS } from './limits.mjs';
import { controlOf, isIn, isList, lint, nameOf, tapOf, walk } from './node.mjs';
import { boxOf, meet, wordsOf } from './paint.mjs';
import { quote } from './values.mjs';
import { lazily, wordsOn } from './words.mjs';

const SIZES = { circular: [[68, 68], [56, 56], 1], rectangular: [[154, 68], [124, 56], 2] };

const CLEAR = 0.55;

const GROWTHS = [2, 1.8, 1.5, 1.3, 1.15];

const inked = tree => ({ ...tree, props: { ...tree.props, provides: [{ colorScheme: { widgetBackground: '#000000', onSurface: '#FFFFFF' } }, ...(tree.props.provides ?? [])] } });

const inksOf = op => (op.isLive ? [1] : colorsOf(op.style).map(c => (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) * c.a * op.opacity));

function past([x, y, w, h], [W, H]) {
  const r = H / 2;
  return Math.max(...[x, x + w].flatMap(px => [y, y + h].map(py => Math.hypot(px - Math.min(Math.max(px, r), W - r), py - r) - r)));
}

function spills(m) {
  const rings = m.paint.filter(op => op.circular && op.parts[0]).map(op => [boxOf(op), op.parts[0].lineWidth]);
  return m.inks.some(
    ({ frame: [x, y, w, h] }) =>
      past([x, y, w, h], m.size) > -2 || rings.some(([[x0, y0, x1, y1], line]) => x > x0 && x + w < x1 && y > y0 && y + h < y1 && past([x - x0, y - y0, w, h], [x1 - x0, y1 - y0]) > 1 - line),
  );
}

function picture(v, tree, size) {
  const { art, widthOf, hide } = v.input.pictures,
    [W, H] = size,
    own = svg(inked(hide ? hide(tree) : tree), { size, now: Date.now() + v.ahead }, 1, { scheme: 'dark', icons: art, widthOf });
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${3 * W + 48}" height="${3 * H + 48}" viewBox="0 0 ${W + 16} ${H + 16}"><rect width="100%" height="100%" fill="#33415C"/>` +
    '<filter id="ink" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 .2126 .7152 .0722 0 0"/></filter>' +
    `<rect x="8" y="8" width="${W}" height="${H}" rx="${H / 2}" fill="#FFF" opacity=".18"/><g transform="translate(8 8)" filter="url(#ink)">${own}</g></svg>`
  );
}

function* faultsOf(v, tree, size, most) {
  if (nameOf(tree) === 'Spacer') return yield ['empty', 'it returns ONE node, in each state'];
  for (const line of lint(tree, v.actions)) yield [line, line];
  const icons = new Set();
  let foreign;
  walk(tree, node => {
    if (node.type === 'Icon') icons.add(node.props.name);
    if (node.type === 'Image' || node.type === 'Painting' || isList(node) || controlOf(node)?.url !== undefined) foreign = node;
  });
  if (foreign) return yield ['foreign', 'no Image, painting, list or link here'];
  if (iconLine(icons)) yield ['icon', iconLine(icons)];
  const root = inked(tree),
    at = growth => v.layOut(root, { width: size[0], height: size[1] }, { scheme: 'dark', margins: false, growth }),
    m = at(1),
    fills = [...m.grounds, ...m.paint.filter(op => op.op === 'fill')],
    marks = m.paint.filter(op => (op.op === 'text' || op.op === 'symbol') && m.marks[op.path]),
    room = ' in ' + size.join('x');
  if (fills.some(op => op.shape !== 'path' && !op.trim && op.local[2] > size[0] - 4 && op.local[3] > size[1] - 4 && Math.max(...inksOf(op)) > 0.02)) yield ['ground', 'the phone draws the ground. Take out the Surface or background'];
  if (!m.dimmed.length && !m.paint.flatMap(op => op.parts ?? [op]).some(op => op.style && m.marks[op.path] && Math.max(...inksOf(op)) >= CLEAR)) yield ['blank', 'nothing shows in 1 ink. Draw in white'];
  for (const { subject, isCut, isBug, text } of problems(m, op => v.replyTexts.isFromConnector(op))) if ((isCut || isBug || subject.endsWith(' size')) && !subject.endsWith('edge')) yield [subject, text + room];
  if (spills(m)) yield ['edge', 'a text or an icon reaches the round edge or the ring' + room + '. Move it in, or make it shorter'];
  else {
    let large;
    if (GROWTHS.some(growth => (large = at(growth)).cuts.length + large.notes.length <= m.cuts.length + m.notes.length) && spills(large)) yield ['large', 'large text reaches the round edge or the ring' + room + '. Give the words more padding'];
  }
  if (m.inks.some((ink, i) => m.inks.slice(i + 1).some(other => Math.min(...(meet(ink.frame, other.frame) ?? [0, 0, 0, 0]).slice(2)) > 1))) yield ['over', 'texts or icons lie over each other' + room + '. Put them in a Column or a Row'];
  for (const op of m.paint.filter(one => one.op === 'progress' && one.value > 0.05 && one.value < 0.95 && one.parts.length > (one.circular ? 1 : 2))) {
    const inks = op.parts.flatMap(inksOf);
    if (Math.max(...inks) - Math.min(...inks) < CLEAR) yield ['track', 'a ring or bar does not stand out from its track. Take white, and a faint white for the track'];
  }
  for (const op of marks) {
    const [x0, y0, x1, y1] = boxOf(op),
      name = quote(op.lines ? wordsOf(op) : op.name, 30),
      under = fills.findLast(fill => boxOf(fill).every((side, i) => (i < 2 ? side <= [x0 + x1, y0 + y1][i] / 2 : side >= [x0 + x1, y0 + y1][i - 2] / 2)));
    if (!m.dimmed.some(tap => isIn(op.path, tap.path)) && inksOf(op).some(ink => (under ? inksOf(under) : [0]).some(behind => Math.abs(ink - behind) < CLEAR))) yield ['faint', name + ' is too faint in 1 ink. Leave its color out, or take white'];
    if (!op.lines) continue;
    if ((op.truncated || op.split) && !v.replyTexts.isFromConnector(op)) yield ['cut', quote(op.whole ?? wordsOf(op), 30) + ' is cut' + room + '. Say less, or go by ctx.width'];
    if (op.font.size < APP.smallestFont - 0.5) yield ['small', name + ' is under ' + APP.smallestFont + ' sp' + room];
    if (/\b(NaN|undefined|null|Infinity|Invalid Date)\b|\[object /.test(op.whole ?? '')) yield ['dud', name + ' lacks a value'];
  }
  if (m.taps.length > most) yield ['many', 'at most ' + most + (most > 1 ? ' controls' : ' control')];
  for (const { action } of m.taps) if (!Object.values(v.held).some(actions => actions.has(action))) yield ['lone', 'no control in the widget runs the action ' + quote(action, 40)];
  if (m.taps.some(tap => !tap.label) || !/\p{L}[\p{L}\p{M}]|[\p{sc=Han}\p{sc=Hangul}\p{sc=Hiragana}\p{sc=Katakana}]/u.test([...m.spoken.map(said => said.text), ...m.taps.map(tap => tap.label)].join())) yield ['spoken', 'TalkBack cannot say what this is. Give it a contentDescription'];
}

export async function checkLockSizes(v) {
  if (v.input.light) return;
  const [said, seen] = [new Set(), new Set()],
    isNew = key => !seen.has(key) && seen.add(key),
    fails = (name, kind, text, isSoft) => said.has(name + kind) || (said.add(name + kind), v.report.add(isSoft ? 'layout' : 'code', text, { head: 'lockScreen' + name }));
  let names, first;
  try {
    const typeOf = what => v.runtime.evaluate('typeof widget.lockScreen' + what, 'host.js');
    if (typeOf('') === 'undefined') return;
    names = Object.keys(SIZES).filter(name => typeOf('?.' + name) === 'function');
    if (!names.length || v.runtime.evaluate('(() => { let n = 0; for (const key in widget.lockScreen) n++; return n; })()', 'host.js') > names.length) fails('', 'shape', 'it is an object with the functions circular and rectangular, and no other');
    first = v.state ?? v.runtime.firstState();
  } catch (error) {
    return void fails('', 'throws', error.message);
  }
  for (const name of names) {
    const [usual, least, most] = SIZES[name],
      part = '.' + name,
      states = [first, null, ...v.afterTaps],
      draw = (state, [width, height]) => v.runtime.timeline(state, { ...v.context('small'), part: 'lockScreen' + part, width, height }),
      check = (state, when = '') => {
        for (const size of [usual, least])
          for (const { tree } of draw(state, size).filter(entry => isNew(size + JSON.stringify(entry.tree))))
            for (const [kind, text] of faultsOf(v, tree, size, most)) if (!said.has(part + kind)) fails(part, size === usual ? kind : kind + size, text + when, size === least || kind === 'large');
      };
    let [last, left] = [first, STEPS];
    for (const [index, state] of states.entries()) {
      const unanswered = v.runtime.unanswered;
      try {
        check(state);
        const { tree } = draw(state, usual)[0],
          [taps, own] = [[], []];
        if (index === 0) {
          v.report.notes.push(name + ' says: ' + wordsOn(v.layOut(tree, { width: usual[0], height: usual[1] })).map(row => quote(row, 40)).join(' / '));
          if (v.input.pictures) v.report.pictures.push(lazily({ family: name, scheme: 'light' }, () => picture(v, tree, usual)));
          for (const days of v.runtime.info.hasLoad ? [] : [30, 365]) {
            v.moveClock(days * DAY);
            check(state, ' (' + days + ' days later)');
          }
          v.moveClock(0);
        }
        if (state === null) continue;
        walk(tree, node => taps.push(...[tapOf(node, v.actions)].filter(tap => tap && !tap.isOff)));
        for (const family of v.families) walk(v.runtime.timeline(state, v.context(family), true)[0].tree, node => own.push(...[tapOf(node, v.actions)].filter(Boolean)));
        for (const tap of taps) {
          const after = await v.runAction(tap.action, tap.args, state, 'small'),
            same = own.filter(one => one.action === tap.action);
          if (after !== state && same.length && same.every(one => one.isOff)) fails(part, 'off', 'the widget has ' + quote(tap.action, 40) + ' off in a state where this size still runs it. Turn it off here too');
          if (state === last && after !== state && left-- > 0) states.push((last = after));
        }
      } catch (error) {
        v.moveClock(0);
        if (v.runtime.unanswered === unanswered) fails(part, error.message, error.message);
      }
    }
  }
  if (v.report.faults.some(fault => fault.kind === 'code' && fault.line.startsWith('lockScreen'))) v.report.notes.push('if a line on lockScreen stays after 2 rounds, and you added lockScreen unasked in this turn, take it out');
}

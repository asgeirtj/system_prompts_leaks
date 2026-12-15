import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './root.mjs';
import { held } from './values.mjs';

let profile;
const tables = new Map();
function tableOf(name, weight) {
  profile ??= JSON.parse(fs.readFileSync(path.join(ROOT, 'profiles', 'android.json'), 'utf8'));
  if (!tables.has(name + weight)) {
    const { at, texts, widths } = profile[name],
      steps = widths.map((step, i) => [step.split(' '), i ? held((weight - at[i - 1]) / (at[i] - at[i - 1]), 0, 1) : 1]),
      table = new Map(texts.split('\t').map((text, k) => [text, steps.reduce((sum, [step, share]) => sum + step[k] * share, 0) / 1000]));
    tables.set(name + weight, text => table.get(text));
  }
  return tables.get(name + weight);
}

const CLUSTERS = new Intl.Segmenter('en', { granularity: 'grapheme' }),
  WORDS = new Intl.Segmenter('en', { granularity: 'word' }),
  EMOJI = /\p{Emoji_Presentation}|\p{Emoji}\uFE0F/u,
  EMOJI_WIDTH = 1.25,
  JOINS = /[\u0620\u0622-\u064A\u066E-\u06D3]/,
  ENDS = /[\u0622-\u0625\u0627\u0629\u062F-\u0632\u0648\u0671-\u0677\u0688-\u0699\u06C0-\u06CB\u06CD\u06CF\u06D2\u06D3]/,
  STICKY = /[!,\-.:;?\u00A0]/,
  ROUGH = /[\p{sc=Arab}\u0900-\u0DFF\u1000-\u109F\u1780-\u17FF]/u,
  bare = c => c.normalize('NFD')[0];

export function advances(text, font, wider = 1) {
  const { face, weight, italic, tnum, tracking, size } = font,
    isSerif = face === 'Serif',
    cut = font.design >= 28 ? 48 : font.design >= 20 ? 28 : 16,
    asked = isSerif && weight > 400 ? 400 + ((weight - 400) * 3) / 4 : weight,
    slant = italic && face !== 'Monospaced' ? ' italic' : '',
    system = tableOf('System' + (face === 'System' && font.isCondensed ? ' narrow' : '') + slant, asked),
    mine = isSerif ? tableOf('Serif ' + cut + slant, weight) : face === 'System' ? system : tableOf(face, weight),
    others = tableOf('others', asked >= 600 ? 700 : 400),
    out = new Float32Array(text.length);
  let last,
    table,
    joinedTo = 0;
  for (const { segment, index } of CLUSTERS.segment(text)) {
    if (index < joinedTo) continue;
    const c = String.fromCodePoint(segment.codePointAt(0)),
      before = table;
    table = (STICKY.test(c) && before) || ((mine(c) ?? mine(bare(c))) !== undefined ? mine : system);
    const ligature = Math.abs(tracking) > 0.03 ? undefined : [3, 2].find(length => table(text.substr(index, length) + '=') !== undefined);
    let wide = EMOJI.test(segment) ? EMOJI_WIDTH : ((tnum ? table('tnum' + c) : undefined) ?? table(c) ?? table(bare(c)));
    if (wide === undefined) {
      const [isLed, leads] = [JOINS.test(last?.c) && !ENDS.test(last.c), JOINS.test(text[index + segment.length]) && !ENDS.test(c)],
        form = JOINS.test(c) ? (isLed ? '\u200D' : '') + c + (leads ? '\u200D' : '') : c;
      wide = others(form) ?? (/\p{sc=Hang}/u.test(c) ? 0.95 : /\p{Cc}|\p{Cf}/u.test(c) ? 0 : 1);
      wide += 0.25 * (segment.match(/\p{Mc}/gu)?.length ?? 0);
    } else if (last && table === before && !(tnum && /\d/.test(last.c + c)))
      out[last.index] += (table(last.c + c) ?? table(bare(last.c) + bare(c)) ?? 0) * wider * size;
    if (ligature) wide = table(text.substr(index, ligature) + '=');
    joinedTo = index + (ligature ?? 0);
    out[index] = wide ? Math.round(wide * wider * size * 64) / 64 + (ROUGH.test(c) ? 0 : tracking * size) : 0;
    last = { c: ligature ? text[joinedTo - 1] : c, index };
  }
  for (const index of last && tracking < 0 ? [0, last.index] : []) out[index] -= (tracking * size) / 2;
  return out;
}

export const extent = ({ face, size }) => Float32Array.from({ System: [0.927734, 0.244141], Serif: [0.9925, 0.2575], Monospaced: [1.05, 0.3] }[face], share => share * size);

export const unsure = text => [...text].filter(c => ROUGH.test(c) && /\p{L}/u.test(c));

const THAI = /[\p{sc=Thai}\p{sc=Laoo}\p{sc=Khmr}\p{sc=Mymr}]/u;
const CLASSES = Object.entries({
  end: /[\n\v\f\r\u0085\u2028\u2029]/,
  space: / /,
  zero: /\u200B/,
  glue: /[\u00A0\u2007\u2011\u202F\u2060\uFEFF]/,
  open: /[\p{Ps}¡¿]/u,
  paren: /[)\]]/,
  close: /[\p{Pe}、。，．｡､]/u,
  quote: /["'\p{Pi}\p{Pf}]/u,
  stop: /[!?؟！？]/,
  infix: /[,.:;،]/,
  slash: /\//,
  dots: /[․‥…⋯]/,
  hyphen: /-/,
  after: /[\t|\u00AD\u05BE\u0964\u0965\u2000-\u200A\u2010\u2012\u2013\u2027\u3000]/,
  dash: /—/,
  small: /[‼⁇-⁉：；・々〜ゝゞヽヾ]/,
  digit: /(?![０-９])\p{Nd}/u,
  suffix: /[%¢°‰′″℃℉％]/,
  prefix: /[\p{Sc}+\\±−№]/u,
  wide: /[\p{Emoji_Presentation}\p{Emoji_Modifier_Base}\p{sc=Han}\p{sc=Hira}\p{sc=Kana}\p{sc=Hang}ー！-｠☀-☃☔-☟☹-☻♨♿⚽-⛈⛏-⛔✈-✍❤\u{1F000}-\u{1FAFF}]/u,
  thai: THAI,
});
const classOf = c => CLASSES.find(([, members]) => members.test(c))?.[0] ?? 'letter',
  isOf = (one, ...names) => names.includes(one);

function mayBreak(a, b, isSpaced, before) {
  if (a === 'end' || a === 'zero') return true;
  if (isOf(b, 'end', 'space', 'zero', 'close', 'paren', 'stop', 'slash') || a === 'open') return false;
  if (isSpaced) return !(b === 'infix' || (a === 'dash' && b === 'dash'));
  if (a === 'glue' || (b === 'glue' && !isOf(a, 'after', 'hyphen'))) return false;
  if (isOf(b, 'infix', 'quote', 'after', 'hyphen', 'small', 'dots') || a === 'quote' || (a === 'dash' && b === 'dash')) return false;
  const [x, y] = [a, b].map(one => (one === 'thai' ? 'letter' : one));
  if (x === 'hyphen' && (y === 'digit' || (y === 'letter' && !before))) return false;
  if (x === 'slash' && y === 'digit' && before === 'digit') return false;
  if (isOf(x, 'letter', 'digit', 'prefix', 'suffix') && isOf(y, 'letter', 'digit', 'open')) return false;
  if (isOf(x, 'letter', 'digit', 'close', 'paren') && isOf(y, 'prefix', 'suffix')) return false;
  if (isOf(x, 'infix', 'paren') && isOf(y, 'letter', 'digit')) return false;
  return !((x === 'prefix' && y === 'wide') || (x === 'wide' && y === 'suffix'));
}

export function breaks(text) {
  const out = [],
    words = THAI.test(text) && new Set(Array.from(WORDS.segment(text), word => word.index));
  let a, isSpaced, before;
  for (const { segment, index } of CLUSTERS.segment(text)) {
    const b = classOf(String.fromCodePoint(segment.codePointAt(0)));
    if (index && (a === 'thai' && b === 'thai' && !isSpaced ? words.has(index) : mayBreak(a, b, isSpaced, before))) out.push(index);
    if (b === 'space' && a !== 'end') isSpaced = true;
    else [before, a, isSpaced] = [isSpaced || a === 'end' ? undefined : a, b, false];
  }
  return Int32Array.from(text ? [...out, text.length] : out);
}

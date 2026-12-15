export const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);

const numberText = n => String(Object.is(n, -0) ? 0 : n);

export const str = v =>
  typeof v === 'string' ? v : typeof v === 'number' ? numberText(v) : typeof v === 'boolean' ? String(v) : undefined;

export const held = (v, low, high) => Math.min(Math.max(v, low), high);

export const finite = v => {
  const n = typeof v === 'string' && /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(v) ? Number(v) : v;
  return Number.isFinite(n) ? n : undefined;
};

export const shareOf = v => {
  const n = finite(v);
  return n === undefined ? undefined : held(n, 0, 1);
};

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/;
export const dateOf = v =>
  typeof v === 'number' ? v : typeof v === 'string' && ISO.test(v) && !Number.isNaN(Date.parse(v)) ? Date.parse(v) : undefined;

export function intervalOf(value) {
  const range = Array.isArray(value) && value.length === 2 ? value.map(dateOf) : [];
  return range[0] < range[1] ? range : undefined;
}

export const obj = v => (isObject(v) ? v : undefined);

export const own = (table, key) =>
  table !== undefined &&
  table !== null &&
  (typeof key === 'string' || typeof key === 'number') &&
  Object.prototype.hasOwnProperty.call(table, key)
    ? table[key]
    : undefined;

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export const chars = s => Array.from(segmenter.segment(s), part => part.segment);

export const firstChars = (s, n) => (s.length <= n ? s : chars(s).slice(0, n).join(''));

export const plain = s => s.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ');

export const prefix = (s, n) => plain(firstChars(s, n));

export const sorted = list => [...list].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

export const unique = list => [...new Set(list)];

export const fixed = (x, digits) => x.toFixed(digits);

export const exact = x => Math.round(x * 1e6) / 1e6;

const stringText = JSON.stringify;

export function jsonText(v) {
  if (v === null) return 'null';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number') return numberText(v);
  if (typeof v === 'string') return stringText(v);
  if (Array.isArray(v)) return '[' + v.map(jsonText).join(',') + ']';
  return (
    '{' +
    sorted(Object.keys(v))
      .map(k => stringText(k) + ':' + jsonText(v[k]))
      .join(',') +
    '}'
  );
}

export const or = (a, b) => (a !== undefined ? a : b);

export const rounded = x => Math.sign(x) * Math.round(Math.abs(x));

export const n1 = value => (value === rounded(value) ? String(value) : fixed(value, 1));

const SINGLE = "['‘’‚‛`´ʹʻʼʽʾʿˈˊˋ˴΄՚՛՝׳ߴߵᑊᛌ᾽᾿῾′‵❛❜❟Ꞌꞌ＇｀\\u0374\\u1fef\\u1ffd]",
  SINGLES = new RegExp(SINGLE + '(?:[\\p{M}\\p{C}\\p{DI}\\u2000-\\u200a\\u202f\\u2800]*' + SINGLE + ')+', 'gu');

export const noQuotes = s =>
  s.replace(/["“”„‟⹂＂″‴⁗‶‷ʺˮ˝˵˶᳓῍῎῝῞〃〝〞〟❝❞❠🙶🙷🙸]|(?<![א-ת]\p{M}*)״|״(?![א-ת])/gu, "'").replace(SINGLES, "'");

export const quote = (s, n = 24) => '"' + noQuotes(prefix(String(s ?? ''), n)) + '"';

export const whyUnread = error => prefix(error.message.replace(/,? ?(\.\.\.)?".*is not valid JSON$/s, ' (a file is no JSON)'), 300);

export const points = x => String(Math.round(x * 100) / 100);

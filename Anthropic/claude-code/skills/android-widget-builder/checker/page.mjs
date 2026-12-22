import { chars, isObject, own as entryOf } from './values.mjs';

const SIZES = { small: 'Small', wide: 'Wide', tall: 'Tall', large: 'Large' };

export const PAGE_FILES = ['index.html', 'preview.json'];

const plain = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function page(name, pictures = [], code) {
  const own = code === undefined ? undefined : ownOf(code);
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<!-- check.mjs of the skill android-widget-builder writes this page from widget.js. To change the widget, also for a comment on this page, use that skill. An edit of this page changes nothing on the phone. -->',
    '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
      plain(name) +
      '</title><style>:root { color-scheme: light dark; background: Canvas; color: CanvasText } figure { margin: 1.5em 0 } figcaption { font-size: 15px; margin-bottom: .4em } ' +
      'svg { display: block; max-width: 100%; height: auto; filter: drop-shadow(0 1px 3px #0005) }</style></head>',
    '<body style="font: 17px system-ui, sans-serif; margin: 2em auto; padding: 0 1em; max-width: 34em">',
    '<h1>' + plain(name) + '</h1>',
    ...inOrder(pictures).map(
      (p, i) => '<figure><figcaption>' + SIZES[p.family] + '</figcaption>' + inline(p.svg, i, own) + '</figure>',
    ),
    '<p>This widget works in the Claude app on Android (12 or later): open this page in that app. Its code is in <a href="widget.js">widget.js</a>.' +
      (pictures.length ? ' ' + noteOf(own) : '') +
      '</p>',
    '</body>',
    '</html>',
  ].join('\n');
}

export function preview(name, pictures = [], code) {
  const own = code === undefined ? undefined : ownOf(code);
  return JSON.stringify({
    v: 1,
    name,
    note: pictures.length ? noteOf(own) : '',
    pictures: inOrder(pictures).map((p, i) => {
      const svg = inline(p.svg, i, own).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '),
        [, width, height] = /width="([\d.]+)" height="([\d.]+)"/.exec(svg);
      return {
        caption: SIZES[p.family],
        width: Number(width),
        height: Number(height),
        src: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'),
        alt: [...(p.words ?? []), ...[...svg.matchAll(/>([^<]+)<\/text>/g)].map(([, words]) => unescaped(words))]
          .filter(words => !/^[\u200E\u200F]?•/.test(words))
          .join(' '),
      };
    }),
  });
}

export function withoutData(code) {
  const own = ownOf(code).before,
    names = new Map(),
    hidden = text => blank(text, own, '1');
  const named = text => {
    if (typeof text !== 'string' || hidden(text) === text) return text;
    if (!names.has(text)) names.set(text, hidden(text).slice(0, 150) + names.size.toString(2).replace(/./g, bit => '\u200B\u2060'[bit]));
    return names.get(text);
  };
  const caption = value => named(typeof value === 'number' ? String(value) : value);
  const chart = props => {
    const hasNames = props.data.some(d => typeof d?.x === 'string'),
      place = at => (!hasNames ? at : Array.isArray(at) ? at.map(named) : named(at)),
      point = d => changed(d, { x: x => (hasNames ? caption(x) : x), series: caption }),
      mark = one => changed(one, { at: place, label: caption }),
      parts = { data: all => all.map(point), highlight: place, split: place, mark };
    return { ...changed(props, parts), xAxis: hasNames && props.xAxis, yAxis: false };
  };
  const format = text => (own.pieces.has(text?.trim?.()) ? text.trim() : '');
  const propsOf = {
    Chart: chart,
    TextClock: props => ({ ...changed(props, { format12Hour: format, format24Hour: format }), timeZone: undefined }),
    Chronometer: props => ({ ...props, base: Date.now() + (props.countDown ? 18e5 : -18e5) }),
  };
  const hide = node => ({
    ...node,
    text: node.text && hidden(node.text),
    props: entryOf(propsOf, node.type)?.(node.props) ?? node.props,
    children: node.children.map(hide),
  });
  return hide;
}

const changed = (value, by) =>
  isObject(value) ? Object.fromEntries(Object.entries(value).map(([key, one]) => [key, entryOf(by, key)?.(one) ?? one])) : value;

const unescaped = text => text.replaceAll('&quot;', '"').replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&amp;', '&');

const inOrder = pictures => Object.keys(SIZES).flatMap(family => pictures.filter(p => p.family === family));

const noteOf = own => (own === undefined ? 'The pictures show sample values.' : 'The pictures hide the words and numbers of its data.');

function inline(svg, i, own) {
  return svg
    .replace(/^<svg [^>]* viewBox="0 0 ([\d.]+) ([\d.]+)">/, '<svg width="$1" height="$2" viewBox="0 0 $1 $2">')
    .replace(/ id="|="url\(#/g, start => start + 'p' + i + '_')
    .replace(
      /font-family='(Georgia|"DejaVu Sans Mono")/g,
      (all, first) => "font-family='" + DEVICE_FONTS[first] + ', ' + first,
    )
    .replace(/(<text [^>]*>)([^<]+)/g, (all, tag, text) => {
      if (own === undefined) return all;
      const [, mark, words] = /^([\u200E\u200F]?)([^]*?)[\u200B\u2060]*$/.exec(unescaped(text)),
        shown = blank(words, own.after, '0');
      return (shown === zeroed(words) ? tag : tag.replace(/ textLength="[^"]*" lengthAdjust="\w+"/, '')) + mark + plain(shown);
    })
    .replace(/(<text [^>]*>)[\u200E\u200F]?([^<]+)<\/text>/g, (all, tag, text) => (own !== undefined && DOTS.test(text) ? barFor(tag, text) : all));
}

const DOTS = /^[\s…]*\u2043[\s\u2043…]*$/;

function barFor(tag, dots) {
  const [x, y, size, width = dots.length * size * 0.45] = ['x', 'y', 'font-size', 'textLength'].map(name => new RegExp(' ' + name + '="([^"]*)"').exec(tag)?.[1]),
    box = { x, y: y - size * 0.72, width, height: size * 0.72, rx: size * 0.2 };
  return '<rect' + Object.entries(box).map(([name, value]) => ' ' + name + '="' + Number(value).toFixed(1) + '"').join('') + tag.match(/ fill[\w-]*="[^"]*"/g).join('') + ' opacity=".25"/>';
}

const DEVICE_FONTS = { Georgia: 'ui-serif', '"DejaVu Sans Mono"': 'ui-monospace' };

const zeroed = (text, digit = '0') => text.replace(/\p{N}/gu, digit);

const seen = text =>
  (/^[ -~]*$/.test(text) ? text : chars(text.replaceAll('\r\n', '\n')).map(inked).join(''))
    .replace(/(?![\s\u200C\u200D\uFE0F])[\p{DI}\p{C}]/gu, '')
    .replace(/[^\S\n]+/g, ' ');
const inked = c => (/^(?!\s)[\p{DI}\p{C}\p{M}\p{EMod}\u2800\uFFFC\u{1D159}]/u.test(c) ? '' : /^[\p{L}\p{ExtPict}\p{RI}]/u.test(c) ? c : [...c][0]);

export function drawsLetters(code) {
  const kit = '(seg7|sign|matrix|blocks|pixels|flaps?)',
    { literals, names } = read(code.replace(/(?<![\w$.])Math\.sign\(/g, '(')) ?? {},
    isKit = new RegExp('^#?' + kit + '$');
  return !names || [...names, ...literals.flat()].some(name => isKit.test(name)) || new RegExp('(?<![\\w.$])' + kit + '\\(').test(code);
}

function read(code) {
  const found = [],
    names = new Set(),
    braces = [],
    heads = [];
  let at = 0,
    last = ';';
  const take = pattern => {
    pattern.lastIndex = at;
    const match = pattern.exec(code);
    if (match) at = pattern.lastIndex;
    return match;
  };
  while (at < code.length) {
    const [gap] = take(/(?:\s+|(?:\/\/|<!--|^#!).*|\/\*[^]*?(?:\*\/|$))*/y),
      isAfterValue = /^([.#]*[\p{IDC}$]|[)\]])/u.test(last) && !/^(return|typeof|instanceof|case|in|do|void|else|new|delete|throw|extends)$/.test(last),
      isUnsure = /^(\}|of|yield|await|\+\+|--)$/.test(last) || (isAfterValue && /[\n\r\u2028\u2029]/.test(gap));
    if (at === code.length) break;
    if (take(/-->|\\/y) || (code[at] === '/' && isUnsure)) return;
    if (code[at] === '/' && !isAfterValue) {
      if (!take(/\/(?:[^/\\[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\//y)) return;
      last = ')';
      continue;
    }
    const template = code[at] === '`' ? found[found.push([]) - 1] : code[at] === '}' && braces.pop(),
      quoted = template ? take(/.((?:[^`\\$]|\\[^]|\$(?!\{))*)(`|\$\{|\\?$)/y) : take(/"((?:[^"\\\n]|\\\r\n|\\[^])*)"|'((?:[^'\\\n]|\\\r\n|\\[^])*)'/y);
    if (quoted) {
      const opens = template && quoted[2] === '${';
      if (template) template.push(quoted[1]);
      else found.push([quoted[1] ?? quoted[2]]);
      if (opens) braces.push(template);
      last = opens ? ';' : ')';
      continue;
    }
    const [token] = take(/\.\.\.|0[xXbBoO]\w+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?[\d_]+)?n?|#?[\p{IDC}$\u200C\u200D]+|\+\+|--|<<|[^]/uy),
      head = token === ')' ? heads.pop() : '';
    names.add(token);
    if (token === '{') braces.push(undefined);
    if (token === '(') heads.push(last);
    last = /^(if|while|for|with)$/.test(head) ? ';' : head === 'await' ? head : last === '.' ? '.' + token : token;
  }
  return { literals: found, names };
}

function ownOf(code) {
  const isPath = line => /^[MLHVCSQTAZ][\d .,-]*$/.test(line),
    isCode = word => /\p{L}/u.test(word) && /[/\\@#&=_{}[\]<>|^~*+$%]|[\p{L}\p{N}][.:?][\p{L}\p{N}("']|^[.-]\p{L}/u.test(word),
    isProse = line => !line.split(/\s+/).some(isCode),
    literals = read(code)?.literals ?? [],
    linesOf = some => some.flat().flatMap(part => part.split(/(?<!\\)\\n|\n/)).map(line => seen(line).trim()),
    wordsOf = lines => lines.join('\n').toLowerCase(),
    pieces = new Set(linesOf(literals).filter(line => !isPath(line))),
    all = wordsOf([...pieces]);
  return {
    before: { pieces, all, whole: pieces, words: wordsOf(linesOf(literals.filter(parts => linesOf([...parts, parts.join('0')]).every(isProse)))) },
    after: { pieces, all, whole: new Set([...pieces].map(piece => zeroed(piece, '1'))), words: all },
  };
}

function isOwn(line, { pieces, all, whole, words }) {
  if (/^\p{L}$/u.test(line.replace(/[\p{P}\p{M}\p{C}\s]/gu, ''))) return false;
  const inWord = '[\\p{L}\\p{N}\\p{M}\\p{EMod}\\u200C\\u200D]',
    asWords = part => new RegExp('(?<!' + inWord + ')' + part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?!' + inWord + ')', 'u'),
    isSigns = part => /^(?:(?![<>&])[\p{P}\p{Sm}\p{Sc}\p{Sk}\s])*$/u.test(part),
    isShort = part => [1, 2].includes(part.match(/\p{L}/gu)?.length),
    isWhole = whole.has(line.trim()),
    isPiece = part => pieces.has(part) || (!isShort(part) && ('\n' + all + '\n').includes('\n' + part.toLowerCase() + '\n')),
    isHeld = part => isSigns(part) || isPiece(part) || ((isWhole || !isShort(part)) && asWords(part.toLowerCase()).test(isWhole ? all : words));
  return line.split(/\p{N}+/u).every(part => isHeld(part.trim()));
}

function dotsFor(line) {
  const { length } = chars(line.trim());
  return length < 3 ? '\u2043' : length < 6 ? '\u2043\u2043\u2043' : '\u2043\u2043\u2043\u2043\u2043\u2043 '.repeat((length + 1) / 7).trimEnd();
}

const blank = (text, own, digit) =>
  seen(text.slice(0, 2000))
    .split('\n')
    .map(line => (isOwn(line, own) ? zeroed(line, digit) : dotsFor(line)))
    .join('\n');

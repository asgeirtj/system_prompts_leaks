import { skillFile } from "./root.mjs";
import { WALLPAPER } from "./sizes.mjs";
import { chars } from "./values.mjs";
const SIZES = { small: "Small", medium: "Medium", large: "Large", extraLarge: "Extra large (iOS 27 or later)", extraWide: "iPad extra large" };
export const PAGE_FILES = ["index.html", "preview.json"];
const plain = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
export function page(name, pictures = [], code) {
  const own = code === undefined ? undefined : ownOf(code).after;
  return [
    "<!doctype html>",
    '<html lang="en">',
    "<!-- check.mjs of the skill iphone-widget-builder writes this page from widget.js. To change the widget, also for a comment on this page, use that skill. An edit of this page changes nothing on the iPhone. -->",
    '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + plain(name) + "</title><style>:root { color-scheme: light dark; background: Canvas; color: CanvasText } figure { margin: 1.5em 0 } figcaption { font-size: 15px; margin-bottom: .4em } " + "figure > svg { display: block; max-width: 100%; height: auto; filter: drop-shadow(0 1px 3px #0005) }</style></head>",
    '<body style="font: 17px system-ui, sans-serif; margin: 2em auto; padding: 0 1em; max-width: 34em">',
    "<h1>" + plain(name) + "</h1>",
    ...figures(pictures, own).map((p) => "<figure><figcaption>" + p.caption + "</figcaption>" + p.svg + "</figure>"),
    '<p>Beta. This Home Screen widget works in the Claude app on its owner’s iPhone or iPad (iOS or iPadOS 26.4 or later). Its code is in <a href="widget.js">widget.js</a>.' + (pictures.length ? " " + noteOf(own) : "") + "</p>",
    "</body>",
    "</html>"
  ].join(`
`);
}
export function preview(name, pictures = [], code) {
  const own = code === undefined ? undefined : ownOf(code).after;
  return JSON.stringify({
    v: 1,
    name,
    note: pictures.length ? noteOf(own) : "",
    pictures: figures(pictures, own).map((p) => {
      const svg = p.svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '), [, width, height] = /width="([\d.]+)" height="([\d.]+)"/.exec(svg);
      return {
        caption: p.caption,
        last: p.last,
        width: Number(width),
        height: Number(height),
        src: "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64"),
        alt: [...svg.matchAll(/>([^<]+)<\/text>/g)].map(([, words]) => unescaped(words)).join(" ")
      };
    })
  });
}
const unescaped = (text) => text.replaceAll("&quot;", '"').replaceAll("&gt;", ">").replaceAll("&lt;", "<").replaceAll("&amp;", "&");
const inOrder = (pictures) => Object.keys(SIZES).flatMap((family) => pictures.filter((p) => p.family === family));
const figures = (pictures, own) => [
  ...inOrder(pictures).map((p, i) => ({ caption: SIZES[p.family], svg: inline(p.svg, i, own) })),
  ...lockScreen(pictures, own),
  ...control(pictures, own)
];
const LOCK_PLACES = { inline: 'x="54" y="16"', rectangular: 'x="23" y="136"', circular: 'x="187" y="136"' };
const LOCK_PLACEHOLDER = '<rect x="261" y="136" width="58" height="58" rx="14" fill="#fff" opacity=".1"/><g opacity=".3"><circle cx="290" cy="165" r="7.5" fill="#fff"/>' + '<circle cx="290" cy="165" r="12" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="2 7.425" stroke-dashoffset="1"/></g>';
const faintText = (text, attributes) => "<text " + attributes + ' fill="#fff" text-anchor="middle" font-family="system-ui, sans-serif"><tspan>' + text + "</tspan></text>";
function lockScreen(pictures, own) {
  const parts = Object.entries(LOCK_PLACES).flatMap(([family, place]) => pictures.filter((p) => p.family === family).map((p) => inline(p.svg, family, own).replace("<svg ", "<svg " + place + " ")));
  if (!parts.length)
    return [];
  const svg = [
    '<svg width="342" height="214" viewBox="0 0 342 214"><rect width="342" height="214" rx="28" fill="' + WALLPAPER + '"/>',
    faintText("9:41", 'x="171" y="120" opacity=".2" font-size="92" font-weight="600"'),
    ...parts,
    LOCK_PLACEHOLDER,
    "</svg>"
  ].join("");
  return [{ caption: "Lock Screen", svg, last: true }];
}
const CONTROL_PLACES = { "Control Center": 268, "Lock Screen button": 426, "Action button": 584 };
function control(pictures, own) {
  const names = Object.entries(CONTROL_PLACES).map(([name, y]) => faintText(name, 'x="171" y="' + y + '" opacity=".7" font-size="13"'));
  return pictures.filter((p) => p.family === "control").map((p) => ({ caption: "Control", svg: inline(p.svg, "control", own).replace(/<\/svg>\s*$/, names.join("") + "</svg>"), last: true }));
}
const noteOf = (own) => own === undefined ? "The pictures show sample values." : "The pictures hide the words and numbers of its data.";
function inline(svg, i, own) {
  return svg.replace(/^<svg [^>]* viewBox="0 0 ([\d.]+) ([\d.]+)">/, '<svg width="$1" height="$2" viewBox="0 0 $1 $2">').replace(/ id="|="url\(#/g, (start) => start + "p" + i + "_").replace(/font-family='(Inter|Nunito|Georgia|"DejaVu Sans Mono")/g, (all, first) => "font-family='" + DEVICE_FONTS[first] + ", " + first).replace(/>([^<]+)(<\/(?:text|title)>)/g, (all, text, end) => own === undefined ? all : ">" + (end === "</title>" && zeroOf(text) || plain(blank(unescaped(text), own))) + end).replace(/<text [^>]*? x="([-\d.]+)" y="([-\d.]+)" textLength="([\d.]+)"[^>]*? font-size="([\d.]+)"[^>]*? (fill=[^>]*)>(\u2022[\u2022\u2026 ]*)<\/text>/g, (all, x, y, width, size, paint, dots) => own === undefined ? all : bar([x, y, width, size].map(Number), paint, dots));
}
function bar([x, baseline, width, size], paint, dots) {
  const isShort = dots.length <= 2, middle = isShort ? Math.round(x + width / 2 - 0.25) : x + width / 2, length = isShort ? dots.length * size / 2 : width, box = { x: middle - length / 2, y: baseline - size * 0.75, width: length, height: size * 0.8, rx: size * 0.2 };
  return "<rect " + Object.entries(box).map(([name, value]) => name + '="' + value.toFixed(2) + '" ').join("") + paint + ' opacity=".25"/>';
}
const DEVICE_FONTS = { Inter: "system-ui", Nunito: "ui-rounded", Georgia: "ui-serif", '"DejaVu Sans Mono"': "ui-monospace" };
const zeroOf = (name) => /^(number(?:circle|square)?)(?:zero|one|two|three|four|five|six|seven|eight|nine)$/.exec(name.toLowerCase().replaceAll("-", ""))?.[1].concat("zero");
export const withZeros = (art) => art && { ...art, drawings: new Map([...art.drawings].map(([key, row]) => [key, art.drawings.get(zeroOf(key)) ?? row])) };
export function withBlankShapes(code) {
  const kit = skillFile("kit.js"), tables = [/SEG7 = (\{.*?\})/, /F35 = (\{.*?\})/, /F57 = "(.*?)"/, /K57 = "(.*?)"/].map((pattern) => pattern.exec(kit)), [segments, pixels, lamps, keys] = tables.map(([, value]) => value), zeros = (table) => FREEZE + "({ __proto__: null," + table.slice(1).replace(/(?<=\d: )"\w+"/g, /"\w+"/.exec(table)[0]) + ")", lamp = (drawn, at) => /\d/.test(keys[at / 7]) ? lamps.slice(7, 14) : /[A-Z]/.test(keys[at / 7]) ? "00eee00" : drawn, blanked = code.replaceAll(segments, zeros).replaceAll(pixels, zeros).replaceAll(lamps, lamps.replace(/.{7}/g, lamp));
  if (/abged|afgcd|["'`](26227|74717)["'`]|4c4444e|vgu11he/.test(blanked))
    return;
  if (tables.some(([table, value]) => !code.includes(value) && new RegExp("(?<![\\w#])" + table.split(" ")[0] + "\\s*[[=]").test(code)))
    return;
  if (blanked === code)
    return code;
  const rest = tables.reduce((text, [table]) => text.replaceAll(table, (all, at) => /^\s*[+.[]/.test(text.slice(at + all.length)) ? all : ""), code);
  return /(?<![\w#])(SEG7|F35|F57|K57)\b(?!\[[\w +]+\]|\.indexOf\()/.test(rest) || code.includes(FREEZE) ? undefined : "const " + FREEZE + " = Object.freeze; " + blanked;
}
const FREEZE = "__freezeTable";
const seen = (text) => (/^[ -~]*$/.test(text) ? text : chars(text).map(inked).join("")).replace(/(?![\s\u200C\u200D\uFE0F])[\p{DI}\p{C}]/gu, "").replace(/[^\S\xA0\u202F]/g, " ").replace(/\s{3,}/g, "  ");
const inked = (c) => /^(?!\s)[\p{DI}\p{C}\p{M}\p{EMod}\u2800\uFFFC\u{1D159}]/u.test(c) ? "" : /^[\p{L}\p{So}]/u.test(c) ? c : /^(\p{ExtPict}\uFE0F|[^])/u.exec(c)[0];
function read(code) {
  const found = [], braces = [], heads = [];
  let at = 0, last = ";";
  const take = (pattern) => {
    pattern.lastIndex = at;
    const match = pattern.exec(code);
    if (match)
      at = pattern.lastIndex;
    return match;
  };
  while (at < code.length) {
    const [gap] = take(/(?:\s+|(?:\/\/|<!--|^#!).*|\/\*[^]*?(?:\*\/|$))*/y), isAfterValue = /^([.#]*[\p{IDC}$]|[)\]])/u.test(last) && !/^(return|typeof|instanceof|case|in|do|void|else|new|delete|throw|extends)$/.test(last), isUnsure = /^(\}|of|yield|await|\+\+|--)$/.test(last) || isAfterValue && /[\n\r\u2028\u2029]/.test(gap);
    if (at === code.length)
      break;
    if (take(/-->|\\/y) || code[at] === "/" && isUnsure)
      return;
    if (code[at] === "/" && !isAfterValue) {
      if (!take(/\/(?:[^/\\[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\//y))
        return;
      last = ")";
      continue;
    }
    const template = code[at] === "`" ? found[found.push([]) - 1] : code[at] === "}" && braces.pop(), quoted = template ? take(/.((?:[^`\\$]|\\[^]|\$(?!\{))*)(`|\$\{|\\?$)/y) : take(/"((?:[^"\\\n]|\\\r\n|\\[^])*)"|'((?:[^'\\\n]|\\\r\n|\\[^])*)'/y);
    if (quoted) {
      const opens = template && quoted[2] === "${";
      if (template)
        template.push(quoted[1]);
      else
        found.push([quoted[1] ?? quoted[2]]);
      if (opens)
        braces.push(template);
      last = opens ? ";" : ")";
      continue;
    }
    const [token] = take(/\.\.\.|0[xXbBoO]\w+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?[\d_]+)?n?|#?[\p{IDC}$\u200C\u200D]+|\+\+|--|<<|[^]/uy), head = token === ")" ? heads.pop() : "";
    if (token === "{")
      braces.push(undefined);
    if (token === "(")
      heads.push(last);
    last = /^(if|while|for|with)$/.test(head) ? ";" : head === "await" ? head : last === "." ? "." + token : token;
  }
  return found;
}
function ownOf(code) {
  const isCode = (word) => /\p{L}/u.test(word) && /[/\\@#&=_{}[\]<>|^~*+$%]|[\p{L}\p{N}][.:?][\p{L}\p{N}("']|^[.-]\p{L}/u.test(word), isProse = (line) => !/^(?=\S*$).+-.|\s=\s/.test(line) && !line.split(/\s+/).some(isCode), literals = read(code) ?? [], linesOf = (some) => some.flat().flatMap((part) => part.split(/(?<!\\)\\n|\n/)).map((line) => seen(line).trim().toLowerCase()), lines = linesOf(literals), both = {
    strings: new Set(literals.filter((parts) => parts.length === 1).map(([text]) => text.toLowerCase())),
    lines: new Set(lines.flatMap((line) => [line, ...line.split(/(?<!\S)\p{N}+(?=[:,.;)]?(?!\S))/u).map((part) => part.trim())])),
    all: lines.join(`
`)
  };
  return {
    before: { ...both, words: linesOf(literals.filter((parts) => linesOf([...parts, parts.join("0")]).every(isProse))).join(`
`) },
    after: { ...both, words: both.all }
  };
}
function blank(whole, own, dots = () => "•".repeat(8)) {
  const text = seen(whole), short = text.trim().toLowerCase();
  if (/^\p{P}*\p{L}\p{M}*\p{P}*$/u.test(short))
    return "•";
  if (/^\p{L}{2}$/u.test(short))
    return own.strings.has(short) ? text : "•".repeat(2);
  const inWord = "[\\p{L}\\p{N}\\p{M}\\p{EMod}\\u200C\\u200D]", asWords = (run) => new RegExp("(?<!" + inWord + ")" + run.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?!" + inWord + ")", "u"), words = own.lines.has(short) ? own.all : own.words;
  const isWords = (run) => own.lines.has(run) || words.includes(run) && asWords(run).test(words);
  const isOwn = text.split(/\p{N}+/u).every((run) => !/[\p{L}\p{So}]/u.test(run) || isWords(run.trim().toLowerCase()));
  return isOwn ? text.replace(/\p{N}/gu, "0") : dots(text);
}
export function hiderOf(code) {
  const own = ownOf(code).before, known = new Map;
  const hidden = (line) => {
    if (/^[\u2022 ]+$/.test(line))
      return line.replaceAll("•", "·");
    if (!known.has(line))
      known.set(line, blank(line, own, (text) => dotsFor(chars(text.trim()).length)));
    return known.get(line);
  };
  return (text) => text.slice(0, 2000).replace(/[^\n\r\f\x85\u2028\u2029]+/g, hidden);
}
const dotsFor = (count) => count < 6 ? "•".repeat(Math.min(count, 3)) : Array(Math.floor((count + 1) / 7)).fill("•".repeat(6)).join(" ");

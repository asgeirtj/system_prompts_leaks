import { SWIFT } from "./checker/swift.mjs";
import { bool, dateOf, dbl, held, intervalOf, isObject, jsonText, own, shareOf, str, zoneOf } from "./checker/values.mjs";
import { CONTROLS, MAX_DEPTH, MAX_ROWS, SHAPES } from "./checker/kinds.mjs";
import { allowedLink, hasControls } from "./checker/node.mjs";
import { color } from "./checker/contrast.mjs";
const MAX_TEXT = 2000, MAX_WORK = 3000000;
const LIST_SPACING = SWIFT.Node.listSpacing;
export const MAX_ROWS_ON_PAGE = SWIFT.Node.maxRowsOnPage;
export const M = { ...SWIFT.LayoutMeasurement, overlap: 4, cornerReach: 44 };
export const MARGINS = [0.01, 0.03, 0.07, 0.11];
export const marginsFor = (text) => /\p{Ll}/u.test(text) ? MARGINS : [MARGINS[0], MARGINS[1], 0.09, 0.13];
const STYLE_NAMES = [
  "largeTitle",
  "title",
  "title2",
  "title3",
  "headline",
  "subheadline",
  "body",
  "callout",
  "footnote",
  "caption",
  "caption2"
];
function numbersOf(text, isSigned = false) {
  const out = new Int32Array(text.length);
  let count = 0, sum = 0, place = 1;
  for (let i = 0;i < text.length; i++) {
    const code = text.charCodeAt(i), digit = code - (code > 92 ? 36 : 35);
    sum += digit * place;
    if (digit >= 60)
      place *= 31;
    else {
      out[count++] = isSigned ? sum & 1 ? -(sum + 1) / 2 : sum / 2 : sum;
      sum = 0;
      place = 1;
    }
  }
  return out.subarray(0, count);
}
function codesOf(text) {
  const runs = numbersOf(text), out = [];
  for (let i = 0, code = 0;i < runs.length; i += 2) {
    code += runs[i];
    for (let k = 0;k < runs[i + 1]; k++)
      out.push(code++);
  }
  return out;
}
function forwards(list, next = 0) {
  for (let i = 0;i < list.length; i++)
    list[i] = list[i] === 0 ? next++ : next - list[i];
  return list;
}
function along(points, x) {
  if (x <= points[0][0])
    return points[0][1];
  for (let i = 1;i < points.length; i++) {
    const [x0, y0] = points[i - 1], [x1, y1] = points[i];
    if (x <= x1)
      return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  }
  return points[points.length - 1][1];
}

class Family {
  constructor(data) {
    this.data = data;
    this.index = new Map(codesOf(data.codes).map((code, i) => [code, i]));
    this.glyphs = forwards(numbersOf(data.glyphs));
    this.columns = { wide: [], kern: [] };
  }
  column(kind, place) {
    return this.columns[kind][place] ??= numbersOf(this.data[kind][place], true);
  }
  pair(i, j) {
    if (!this.data.kern)
      return -1;
    if (!this.table) {
      this.left = forwards(numbersOf(this.data.left), 1);
      this.right = forwards(numbersOf(this.data.right), 1);
      const rows = numbersOf(this.data.rows), gaps = numbersOf(this.data.gaps), pairs = forwards(numbersOf(this.data.pairs));
      this.across = this.right.reduce((most, x) => Math.max(most, x), 0) + 1;
      this.table = new Uint16Array((rows.length + 1) * this.across);
      for (let a = 0, at = 0;a < rows.length; a++)
        for (let k = 0, b = 0;k < rows[a]; k++, at++)
          this.table[(a + 1) * this.across + (b += gaps[at] + 1)] = pairs[at] + 1;
    }
    return this.table[this.left[i] * this.across + this.right[j]] - 1;
  }
}
const isMark = (c) => c > "˿" && /\p{M}/u.test(c);
function stepOf(x, from, to, points) {
  const way = Math.floor(Math.min(Math.max((Math.floor(x * 65536) / 65536 - from) / (to - from), 0), 1) * 65536) / 4, bent = points ? along(points, way) : way;
  return (to > from ? Math.round(bent) : -Math.round(-bent)) / 16384;
}

class Font {
  constructor(profile, name, size) {
    const [family, width, weight, optical = size] = profile.fonts.names[name], data = profile.fonts.families[family], families = profile.__families ??= new Map;
    if (!families.has(family))
      families.set(family, new Family(data));
    this.name = name;
    this.family = families.get(family);
    this.unit = size / data.upem;
    this.across = this.unit * (profile.fonts.stretch?.[name] ?? 1);
    this.mix = [[0, 1, 1]];
    this.track = 0;
    if (!data.places)
      return;
    const home = data.places[0];
    this.mix = data.places.map(([w, g, o, scale, wideScale = scale], k) => {
      const wide = w === home[0] || w === width ? 1 : w > home[0] && width > home[0] ? stepOf(width, home[0], w) : 0, heavy = g === home[1] ? 1 : stepOf(weight, home[1], g);
      const part = wide * heavy * (o === home[2] ? 1 : data.steps ? stepOf(optical, home[2], o, data.steps[o]) : along(data.way[o], optical));
      return [k, part / scale, part / wideScale];
    }).filter(([, part]) => part !== 0);
    this.track = along(data.track, size);
  }
  sum(kind, row) {
    let sum = 0;
    for (const part of this.mix)
      sum += this.family.column(kind, part[0])[row] * part[kind === "wide" ? 2 : 1];
    return sum;
  }
  has(code) {
    return this.family.index.has(code);
  }
  wide(code, isTabular = false) {
    const { data, glyphs, index } = this.family, tracked = data.counts?.[code]?.[0] ?? (isMark(String.fromCodePoint(code)) ? 0 : 1);
    return (this.sum("wide", isTabular ? data.digits[code] : glyphs[index.get(code)]) + tracked * this.track) * this.across;
  }
  kern(a, b) {
    const i = this.family.index.get(a), j = this.family.index.get(b), row = i === undefined || j === undefined ? -1 : this.family.pair(i, j);
    return row < 0 ? 0 : this.sum("kern", row) * this.across;
  }
}
const UNSEEN = /[\0-\x08\x0e-\x1f\x7f-\x84\x86-\x9f\u00ad\u034f\u200b\u200e\u200f\u2060-\u2064\ufeff\ufe00-\ufe0f]/;
const LINE_END = /[\n\r\u0085\u2028\u2029]/;

class Face {
  constructor(profile, font) {
    this.profile = profile;
    this.font = font;
    [this.cascade, ...this.names] = profile.fonts.faces[font.face];
    this.fonts = new Map;
    this.base = this.fontNamed(this.names[0]);
    const [ascent, descent, leading, capHeight, bareAscent] = this.base.family.data.line.map((v) => v * this.base.unit);
    Object.assign(this, { ascent, descent, leading, capHeight, bareAscent, lineHeight: ascent + descent + leading });
    this.cache = new Map;
    this.pairs = new Map;
  }
  fontNamed(name) {
    if (!this.fonts.has(name))
      this.fonts.set(name, this.profile.fonts.names[name] ? new Font(this.profile, name, this.font.size) : undefined);
    return this.fonts.get(name);
  }
  fontOf(c) {
    const code = c.codePointAt(0);
    if (code < 128 || this.base.has(code))
      return;
    const p = this.profile, at = (p.__recorded ??= new Map(codesOf(p.fonts.all).map((x, i) => [x, i]))).get(code);
    if (at === undefined)
      return UNSEEN.test(c) || LINE_END.test(c) ? undefined : code >= 8304 && code < 11264 && !isEmoji(code) ? "NoGlyph" : null;
    const slots = (p.__cascades ??= [])[this.cascade] ??= (() => {
      const runs = numbersOf(p.fonts.cascades[this.cascade]), out = new Uint8Array(p.__recorded.size);
      for (let i = 0, from = 0;i < runs.length; from += runs[i], i += 2)
        out.fill(runs[i + 1], from, from + runs[i]);
      return out;
    })();
    return slots[at] ? this.names[slots[at]] : undefined;
  }
  covers(name, c) {
    return name !== "NoGlyph" && (this.fontNamed(name)?.has(c.codePointAt(0)) ?? false);
  }
  isTabular(code) {
    return this.font.monoDigit && this.base.family.data.digits?.[code] !== undefined;
  }
  advance(c) {
    let a = this.cache.get(c);
    if (a === undefined)
      this.cache.set(c, a = this.advanceIn(this.fontOf(c), c));
    return a;
  }
  advanceIn(name, c) {
    const code = c.codePointAt(0), font = name === undefined ? this.base : name === null ? undefined : this.fontNamed(name);
    if (font?.has(code))
      return font.wide(code, font === this.base && this.isTabular(code));
    if (code === 9)
      return this.advance(" ");
    return code < 32 || UNSEEN.test(c) || LINE_END.test(c) || isMark(c) ? 0 : this.other(c, name);
  }
  other(c, name) {
    if (isEmoji(c.codePointAt(0)) || name?.includes("Emoji"))
      return emojiAdvance(this.font.size, this.profile, name);
    return this.font.size * (this.profile.fallback?.other ?? 0.6);
  }
  kern(a, b) {
    return this.kernOf(a.codePointAt(0), b.codePointAt(0));
  }
  kernOf(a, b) {
    const key = a * 2097152 + b;
    let k = this.pairs.get(key);
    if (k === undefined)
      this.pairs.set(key, k = this.isTabular(a) || this.isTabular(b) ? 0 : this.base.kern(a, b));
    return k;
  }
  set(list, forms, fonts, levels, tracking, isKerned) {
    const cells = [], glyphsOf = (font, code, a) => {
      const [wide, all] = font?.family.data.counts?.[code] ?? [1, 1];
      return tracking < 0 ? Math.min(Math.max(wide, 1), a / -tracking) : all;
    };
    let last = -1, lastCode = 0, letter = -1, letterCode = 0;
    for (let i = 0;i < list.length; i++) {
      const c = list[i], name = fonts[i], cell = { c, a: 0, k: 0, n: 0 };
      let code = c.codePointAt(0);
      cells.push(cell);
      if (forms[i] !== undefined) {
        cell.a = forms[i];
        cell.n = forms[i] === 0 || letter >= 0 && isMark(c) ? 0 : 1;
        last = -1;
        [letter, letterCode] = [i, code];
      } else if ((code < 32 || code > 126) && UNSEEN.test(c)) {
        if (code === 65039)
          last = -1;
      } else if (code < 32 || code === 133 || code === 8232 || code === 8233) {
        if ([9, 10, 11, 12, 13, 133].includes(code) && last >= 0 && fonts[last] === undefined && this.base.family.data.places)
          cells[last].a += this.kernOf(lastCode, 32);
        if (!LINE_END.test(c))
          [cell.a, cell.n] = [this.advance(c), 1];
        last = letter = -1;
      } else if (letter >= 0 && isMark(c) && name !== "NoGlyph" && (!name || isMark(list[i - 1]) || !UNSEEN.test(list[i - 1]))) {
        if (name && name !== fonts[letter] && this.covers(name, String.fromCodePoint(letterCode))) {
          fonts[letter] = name;
          Object.assign(cells[letter], { a: this.advanceIn(name, String.fromCodePoint(letterCode)), k: 0, after: undefined });
        }
        const one = last >= 0 && !UNSEEN.test(list[i - 1]) && !UNSEEN.test(list[i + 1] ?? "") ? (String.fromCodePoint(lastCode) + c).normalize("NFC") : "", font = fonts[letter] === undefined ? this.base : this.fontNamed(fonts[letter]);
        if (one.length === 1 && font?.has(one.charCodeAt(0))) {
          const before = cells[last].after;
          lastCode = letterCode = one.charCodeAt(0);
          cells[last].a = this.advanceIn(fonts[last], one);
          cells[last].k = before === undefined ? 0 : font === this.base ? this.kernOf(before, lastCode) : font.kern(before, lastCode);
        } else
          last = -1;
      } else if (name === undefined) {
        const joins = last >= 0 && fonts[last] === undefined && levels?.[last] === levels?.[i];
        cell.a = this.advance(c);
        cell.n = glyphsOf(this.base, code, cell.a);
        if (joins) {
          cell.k = this.kernOf(lastCode, code);
          cell.after = lastCode;
        }
        last = letter = i;
        lastCode = letterCode = code;
        i = cells.length - 1;
      } else {
        const font = name === null ? undefined : this.fontNamed(name);
        cell.a = this.advanceIn(name, c);
        cell.n = glyphsOf(font, code, cell.a);
        if (font && last >= 0 && fonts[last] === name && levels?.[last] === levels?.[i]) {
          cell.k = font.kern(lastCode, code);
          cell.after = lastCode;
        }
        last = letter = i;
        lastCode = letterCode = code;
      }
    }
    return cells;
  }
}
const emojiAdvance = (size, profile) => Math.ceil(size * along(profile.fallback.emoji, size));
const FLAGS = new Set("ACADAEAFAGAIALAMAOAQARASATAUAWAXAZBABBBDBEBFBGBHBIBJBLBMBNBOBQBRBSBTBVBWBYBZCACCCDCFCGCHCICKCLCMCNCOCPCQCRCUCVCWCXCYCZDEDGDJDKDMDODZEAECEEEGEHERESETEUFIFJFKFMFOFRGAGBGDGEGFGGGHGIGLGMGNGPGQGRGSGTGUGWGYHKHMHNHRHTHUICIDIEILIMINIOIQIRISITJEJMJOJPKEKGKHKIKMKNKPKRKWKYKZLALBLCLILKLRLSLTLULVLYMAMCMDMEMFMGMHMKMLMMMNMOMPMQMRMSMTMUMVMWMXMYMZNANCNENFNGNINLNONPNRNUNZOMPAPEPFPGPHPKPLPMPNPRPSPTPWPYQARERORSRURWSASBSCSDSESGSHSISJSKSLSMSNSOSRSSSTSVSXSYSZTATCTDTFTGTHTJTKTLTMTNTOTRTTTVTWTZUAUGUMUNUSUYUZVAVCVEVGVIVNVUWFWSXKYEYTZAZMZW".match(/../g));
function emojiLength(list, i) {
  const code = (at) => list[at]?.codePointAt(0) ?? 0, isFlagLetter = (x) => x >= 127462 && x <= 127487, isPicture = (at) => at < list.length && /\p{Extended_Pictographic}/u.test(list[at]);
  if (isFlagLetter(code(i)))
    return FLAGS.has(String.fromCharCode(code(i) - 127397, code(i + 1) - 127397)) ? 2 : 1;
  if (/^[0-9#*]$/.test(list[i]))
    return code(i + 1) === 8419 ? 2 : code(i + 1) !== 65039 ? 0 : code(i + 2) === 8419 ? 3 : 2;
  if (!isPicture(i))
    return 0;
  let at = i + 1;
  for (;; ) {
    if (code(at) === 65039)
      at++;
    if (code(at) >= 127995 && code(at) <= 127999)
      at++;
    while (code(at) >= 917536 && code(at) <= 917631)
      at++;
    if (code(at) !== 8205 || !isPicture(at + 1))
      return at - i;
    at += 2;
  }
}
const isEmoji = (code) => /\p{Emoji_Presentation}/u.test(String.fromCodePoint(code));
const TIGHTER_IN_A_WIDGET = 2;
function sizedFace(mods) {
  let asked = {}, slanted, digits = false, noFace = false, kept, fixed = false, stays = false;
  const isWide = () => asked.w !== undefined && asked.w !== "standard", isMissing = () => false;
  for (const mod of mods) {
    const kind = mod[0], value = mod.slice(1);
    if (kind === "M")
      digits = true;
    else if (fixed || stays && kind === "d")
      continue;
    else if (noFace) {
      if (kind === "I")
        [asked, digits] = [{ x: ["ultraLight", "thin", "light"].includes(asked.x) ? "light" : "regular", italic: true }, false];
      else if (kind !== "d")
        asked = { [kind]: value };
      else {
        asked.d = value;
        noFace = false;
        if (asked.italic && value !== "default")
          stays = true;
      }
    } else if (kept && (kind === "I" ? !asked.d || isMissing() : kind === "d" && !asked.d && !asked.x && !asked.w)) {
      asked = {};
      fixed = true;
    } else if (kind === "I") {
      if (!slanted && asked.d && asked.d !== "default") {
        const missing = isMissing();
        kept = [asked.d, "standard", missing && asked.x === "black" ? "medium" : asked.x ?? "regular", true];
        fixed = !missing || asked.d === "monospaced";
        digits &&= !missing;
        asked = {};
      } else {
        slanted ??= asked.x ?? "regular";
        kept = undefined;
        asked = isWide() && ((asked.d ?? "default") === "default" || isMissing()) ? { w: asked.w } : {};
      }
    } else if (kind !== "d") {
      if (isMissing() && !slanted && !kept)
        [asked, noFace] = [{}, true];
      asked[kind] = value;
    } else if (slanted && asked.italic && (isMissing() || isWide() && asked.d === "default"))
      asked = { w: asked.w };
    else {
      if (slanted && !asked.w && !asked.x && !asked.d)
        asked = { x: slanted, italic: true };
      asked.d = value;
    }
  }
  const face = kept && (!asked.d || isMissing()) ? kept : noFace || isMissing() && !slanted ? ["noFace", "standard", "regular", false] : isMissing() || !asked.d && !asked.x ? ["default", asked.w ?? "standard", slanted ?? "regular", slanted !== undefined] : [asked.d ?? "default", asked.w ?? "standard", asked.x ?? "regular", asked.italic === true];
  return [...face, digits];
}
function namedFace(mods, style, weight) {
  let [design, width, italic, digits] = ["default", "standard", false, false], state = "plain", canReturn = true;
  const own = weight, isBold = own !== "regular";
  for (const mod of mods) {
    const kind = mod[0], value = mod.slice(1);
    if (kind === "M")
      digits = true;
    else if (kind === "I") {
      italic = true;
      state = state === "locked" ? "free" : design === "default" && width === "standard" && canReturn ? "plain" : state;
    } else if (kind === "w") {
      width = value;
      if (state !== "locked")
        state = "free";
    } else if (kind === "x") {
      weight = value;
      canReturn = false;
      if (state !== "locked")
        state = "free";
    } else if (italic && style === "largeTitle")
      continue;
    else if (state !== "locked") {
      design = value;
      canReturn &&= state !== "plain";
      state = state === "plain" ? "locked" : "free";
    } else if (isBold && design === "default" && width === "standard")
      design = value;
    else {
      state = "free";
      if (isBold)
        weight = own;
    }
  }
  return [design, width, weight, italic, digits];
}
const modsOf = (weight, design, width, italic, monoDigit) => [
  ...monoDigit ? ["M"] : [],
  ...italic ? ["I"] : [],
  ...width ? ["w" + width] : [],
  ...design ? ["d" + design] : [],
  ...weight ? ["x" + weight] : []
];
const NO_FACE = "sized|serif|condensed|light|0";
const WEIGHT_OF_NAME = /(Ultralight|Thin|Light|Regular|Medium|Semibold|Bold|Heavy|Black)/;
function resolveFont(env, profile) {
  const styles = profile.styles[env.textSize] ?? profile.styles.large;
  const f = env.font ?? { style: "body", weight: env.isInStyledButton ? "regular" : undefined };
  const style = f.style ? styles[f.style] : undefined;
  const mods = env.mods ?? modsOf(env.weight, env.design, env.fontWidth, env.italic, env.monoDigit), key = (f.style ?? "") + "|" + (f.design ?? "") + "|" + (f.weight ?? "") + "|" + mods.join(), known = profile.__resolved ??= new Map;
  let face = known.get(key);
  if (!face) {
    const all = [...modsOf(f.weight, f.design), ...mods], [design, width, weight, italic, monoDigit] = style ? namedFace(all, f.style, style.weight) : sizedFace(all), rest = [design, design === "default" ? width : "standard", weight, italic ? 1 : 0].join("|"), name = design === "noFace" ? NO_FACE : "sized|" + rest, names = profile.fonts.faces[name], weightOf = (text) => {
      const word = WEIGHT_OF_NAME.exec(text)?.[1].toLowerCase() ?? "regular";
      return word === "ultralight" ? "ultraLight" : word;
    };
    face = {
      face: name,
      weight: weightOf(names[1]),
      design: design === "noFace" ? "default" : design,
      width: design === "default" ? width : "standard",
      italic: names[1].includes("Italic"),
      monoDigit
    };
    known.set(key, face);
  }
  return {
    ...face,
    size: style ? style.size : f.size,
    asked: env.weight ?? f.weight ?? style?.weight ?? "regular",
    monoDigit: face.monoDigit || env.monoDigit === true && !mods.includes("M"),
    gap: (style?.leading ?? 0) - (style && env.font && env.home ? TIGHTER_IN_A_WIDGET : 0)
  };
}
const faceOf = (env, profile, scale = 1) => {
  const font = resolveFont(env, profile);
  if (scale !== 1)
    font.size = Math.round(font.size * scale * 1e9) / 1e9;
  font.gap *= scale;
  const key = font.face + (font.monoDigit ? "#" : "|") + font.size + "|" + font.gap, cache = profile.__faces ??= new Map;
  let face = cache.get(key);
  if (!face)
    cache.set(key, face = new Face(profile, font));
  return face;
};
function capitals(text) {
  if (!/[\u0370-\u03ff\u1f00-\u1fff]/.test(text))
    return text.toUpperCase();
  let lostAccent = false;
  return text.replace(/(\P{M})(\p{M}*)/gsu, (all, first, _, at) => {
    const wasLost = lostAccent;
    lostAccent = false;
    if (!/[\u0370-\u03ff\u1f00-\u1fff\u2126]/.test(first) || !/[\p{Lu}\p{Ll}\p{Lt}]/u.test(first))
      return all.toUpperCase();
    const [letter, ...marks] = all.normalize("NFD"), capital = letter.toUpperCase(), has = (pattern) => marks.some((mark) => pattern.test(mark)), hasAccent = has(/[\u0300-\u0303\u0311\u0342]/), isCased = (c) => /[\p{Lu}\p{Ll}\p{Lt}]/u.test(c ?? ""), skip = /[\p{M}\p{Cf}\p{Lm}\p{Sk}'.:^\x60·’‘․‧]/u, beside = (from, step) => {
      while (skip.test(text[from] ?? ""))
        from += step;
      return text[from];
    };
    if (capital === "Η" && hasAccent && !has(/\u0345/) && !isCased(beside(at - 1, -1)) && !isCased(beside(at + all.length, 1)))
      return "Ή";
    const dots = has(/\u0308/) || wasLost && "ΙΥ".includes(capital) ? "̈" : "", rest = marks.filter((mark) => !/[\u0300-\u0304\u0306\u0308\u0311\u0313\u0314\u0342-\u0345]/.test(mark));
    lostAccent = hasAccent && !dots && "ΑΕΗΙΟΥΩ".includes(capital);
    return (capital + dots).normalize("NFC") + rest.join("") + (has(/\u0345/) ? "Ι" : "");
  });
}
const isSpace = (c) => c === " " || c > "" && /[\u00a0\u1680\u2000-\u2006\u2008-\u200a\u205f\u3000]/.test(c);
const TAB = 28, SOFT_HYPHEN = "­";
const settleTab = (cell, x) => {
  const stop = Math.floor(x / TAB + 0.000000001) + 1;
  cell.isPast = stop > 12;
  cell.a = cell.isPast ? 0 : stop * TAB - x;
  cell.k = 0;
};
const LINE_CLASSES = {
  SP: "20",
  ZW: "200b",
  WJ: "2060 feff",
  ZWJ: "200d",
  SY: "2f",
  HY: "2d",
  CB: "fffc",
  CP: "29 5d 2e56 2e58 2e5a 2e5c",
  GL: "a0 35c-362 f08 f0c f12 fd9 fda 180e 2007 2011 202f",
  QU: "22 27 275b-2760 2e00 2e01 2e06-2e08 2e0b 1f676-1f678",
  OP: "a1 bf 2018 201c 2e18",
  CL: "201d 3001 3002 fe10-fe12 fe50 fe52 ff0c ff0e ff61 ff64",
  EX: "21 3f 5c6 61b 61d-61f 6d4 7f9 f0d-f11 f14 1802 1803 1808 1809 1944 1945 2762 2763 2cf9 2cfe 2e2e 2e53 2e54 a60e a876 a877 fe15 fe16 fe56 fe57 ff01 ff1f",
  IS: "2c 2e 3a 3b 37e 589 60c 60d 7f8 2044",
  HH: "58a 5be 1400 2010 2012 2013 2e17 2e40 2e5d",
  NS: "17d6 203c 203d 2047-2049 3005 301c 303b 303c 3041 3043 3045 3047 3049 3063 3083 3085 3087 308e 3095 3096 309b-309e 30a0 30a1 30a3 30a5 30a7 30a9 30c3 30e3 30e5 30e7 30ee 30f5 30f6 30fb-30fe 31f0-31ff a015 fe13 fe14 fe54 fe55 ff1a ff1b ff65 ff67-ff70 ff9e ff9f 1f679-1f67b",
  IN: "2024-2026 22ef fe19",
  B2: "2014 2e3a 2e3b",
  BB: "b4 2c8 2cc 2df c77 c84 f01-f04 f06 f07 f09 f0a fd0 fd1 fd3 1806 1ffd a874 a875 a8fc 111db",
  BA: "9 b 7c ad 10100-10102 1039f 11047 11048 964 965 e5a e5b f0b f34 f85 fbe fbf fd2 104a 104b 1361 1680 16eb-16ed 1735 1736 17d4 17d5 17d8 17da 1804 1805 1b4e 1b4f 1b5a 1b5b 1b5d-1b60 1b7d-1b7f 1c3b-1c3f 1c7e 1c7f 2000-2006 2008-200a 2027 2056 2058-205b 205d-205f 2800 2cfa-2cfc 2cff 2d70 2e0e-2e15 2e19 2e2a-2e2d 2e30 2e31 2e33 2e34 2e3c-2e3e 2e41 2e43-2e4a 2e4c 2e4e 2e4f 3000 a4fe a4ff a60d a60f a6f3-a6f7 a8ce a8cf a92e a92f a9c7-a9c9 a9cf aa40-aa4b aa5d-aa5f aaf0 aaf1 abeb",
  PR: "2b 5c b1 2116 2212 2213",
  PO: "25 a2 b0 609-60b 66a 9f2 9f3 9f9 d79 2030-2037 2057 20a7 20b6 20bb 20be 20c0 2103 2109 a838 fdfc fe6a ff05 ffe0",
  NU: "600-605 66b 66c 6dd 890 891 8e2",
  HL: "5d0-5ea 5ef-5f2 fb1d fb1f-fb28 fb2a-fb4f",
  AL: "70f 2061-2064 3248-324f 4dc0-4dff",
  CM: "3035",
  EM: "1f3fb-1f3ff",
  RI: "1f1e6-1f1ff",
  H: "1100-11ff 3131-318e a960-a97c ac00-d7fb ffa0-ffdc",
  ID: "1b05-1b33 1b45-1b4c 1b50-1b59 1b5c 1b61-1b6a 1b74-1b7c 1bc0-1be5 231a 231b 23f0-23f3 2600-2603 2614 2615 2618 261a-261f 2639-263b 2668 267f 26bd-26c8 26cd 26cf-26d1 26d3 26d4 26d8 26d9 26dc 26df-26e1 26ea 26f1-26f5 26f7-26fa 26fd-2704 2708-270d 2764 a984-a9b2 a9c1-a9c6 a9ca-a9cd a9d0-a9df aa00-aa28 aa50-aa5c"
};
const IDEOGRAPHIC = /[\u2e80-\ua4cf\uf900-\ufaff\ufe30-\ufe6b\uff01-\uff9f\uffe2-\uffe4\u{17000}-\u{18aff}\u{1b000}-\u{1b2ff}\u{1f000}-\u{1f0ff}\u{1f1ae}-\u{1f39b}\u{1f39e}-\u{1f3b4}\u{1f3b7}-\u{1f3bb}\u{1f3bd}-\u{1f49f}\u{1f4a1}\u{1f4a3}\u{1f4a5}-\u{1f4ae}\u{1f4b0}\u{1f4b3}-\u{1f4ff}\u{1f507}-\u{1f516}\u{1f525}-\u{1f531}\u{1f54a}-\u{1f5d3}\u{1f5dc}-\u{1f5f3}\u{1f5fa}-\u{1f64f}\u{1f680}-\u{1f6ff}\u{1f774}-\u{1f776}\u{1f77b}-\u{1f77f}\u{1f7d5}-\u{1f7ff}\u{1f90c}-\u{1f9ff}\u{1fa58}-\u{1faff}\u{20000}-\u{3ffff}]/u;
const EAST_ASIAN = /[\u1100-\u115f\u20a9\u2329\u232a\u2e80-\u303e\u3041-\ua4cf\ua960-\ua97f\uac00-\ud7a3\uf900-\ufaff\ufe10-\ufe19\ufe30-\ufe6f\uff01-\uffee\u{1b000}-\u{1b2ff}\u{1f200}-\u{1f2ff}\u{20000}-\u{3ffff}\p{Emoji_Presentation}]/u;
let lineClasses;
function lineClassOf(c) {
  if (!lineClasses) {
    lineClasses = new Map;
    for (const [name, list] of Object.entries(LINE_CLASSES))
      for (const part of list.split(" ")) {
        const [from, to = from] = part.split("-").map((hex) => parseInt(hex, 16));
        for (let code = from;code <= to && to - from < 999; code++)
          lineClasses.set(String.fromCodePoint(code), name);
      }
  }
  let found = lineClasses.get(c);
  if (found === undefined) {
    found = /[\uac00-\ud7fb]/.test(c) ? "H" : /[\p{M}\p{Cc}\p{Cf}]/u.test(c) ? "CM" : /\p{Ps}/u.test(c) ? "OP" : /\p{Pe}/u.test(c) ? "CL" : /\p{Pi}/u.test(c) ? "Pi" : /\p{Pf}/u.test(c) ? "Pf" : /\p{Sc}/u.test(c) ? "PR" : IDEOGRAPHIC.test(c) ? "ID" : /\p{Nd}/u.test(c) ? "NU" : "AL";
    lineClasses.set(c, found);
  }
  return found;
}
const among = (...names) => new Set(names);
const LETTER = among("AL", "HL"), LETTER_OR_DIGIT = among("AL", "HL", "NU"), AFFIX = among("PR", "PO"), PICTURE = among("ID", "EM", "H"), NEVER_FIRST = among("CL", "CP", "EX", "SY", "WJ"), STICKS_BACK = among("BA", "HH", "HY", "NS", "IN"), BEFORE_OPENING = among("OP", "QU", "Pi", "Pf", "GL", "SP", "ZW", undefined), AFTER_CLOSING = among("SP", "GL", "WJ", "CL", "QU", "Pi", "Pf", "CP", "EX", "IS", "SY", "ZW", undefined), BEFORE_WORD = among("SP", "ZW", "CB", "GL", undefined);
function markBreaks(list, can, offset) {
  const kinds = [], starts = [], joined = [];
  for (let i = 0;i < list.length; i++) {
    const kind = lineClassOf(list[i]), last = kinds.length - 1, isMark = kind === "CM" || kind === "ZWJ";
    if (isMark && last >= 0 && kinds[last] !== "SP" && kinds[last] !== "ZW")
      joined[last] = kind === "ZWJ";
    else {
      kinds.push(isMark ? "AL" : kind);
      starts.push(i);
      joined.push(kind === "ZWJ");
    }
  }
  const isWide = (i) => i >= 0 && i < kinds.length && kinds[i] !== "RI" && EAST_ASIAN.test(list[starts[i]]);
  let before = -1, inNumber = false, closedNumber = false, flags = 0;
  const breaks = (i) => {
    const a = kinds[i - 1], b = kinds[i], p = kinds[before], next = kinds[i + 1];
    if (b === "SP" || b === "ZW")
      return false;
    if (list[starts[i]] === "\t")
      return true;
    if (p === "ZW")
      return true;
    if (joined[i - 1] || a === "WJ" || a === "GL" || NEVER_FIRST.has(b))
      return false;
    if (b === "GL" && a !== "SP" && a !== "BA" && a !== "HY" && a !== "HH")
      return false;
    if (p === "OP" || p === "Pi" && BEFORE_OPENING.has(kinds[before - 1]))
      return false;
    if (b === "Pf" && AFTER_CLOSING.has(next))
      return false;
    if (b === "IS")
      return a === "SP" && next === "NU";
    if (b === "NS" && (p === "CL" || p === "CP") || b === "B2" && p === "B2")
      return false;
    if (a === "SP")
      return true;
    if (b === "QU" || b === "Pf" || a === "QU" || a === "Pi")
      return false;
    if (b === "Pi" && !(isWide(i - 1) && isWide(i + 1)))
      return false;
    if (a === "Pf" && !(isWide(i) && isWide(i - 2)))
      return false;
    if (a === "CB" || b === "CB")
      return true;
    const isHyphen = a === "HY" || a === "HH";
    if (isHyphen && LETTER.has(b) && BEFORE_WORD.has(kinds[i - 2]))
      return false;
    if (STICKS_BACK.has(b) || a === "BB")
      return false;
    if (isHyphen && kinds[i - 2] === "HL" && b !== "HL" || a === "SY" && b === "HL")
      return false;
    if (LETTER_OR_DIGIT.has(a) && LETTER_OR_DIGIT.has(b))
      return false;
    if (a === "PR" && PICTURE.has(b) || PICTURE.has(a) && b === "PO")
      return false;
    if (AFFIX.has(a) && LETTER.has(b) || LETTER.has(a) && AFFIX.has(b))
      return false;
    if (AFFIX.has(b) && (inNumber || closedNumber))
      return false;
    if (b === "NU" && (inNumber || AFFIX.has(a) || a === "HY" || a === "IS"))
      return false;
    if (AFFIX.has(a) && b === "OP" && (next === "NU" || next === "IS" && kinds[i + 2] === "NU"))
      return false;
    if (b === "H" && /\p{Script=Hangul}/u.test(list[starts[i] - 1]))
      return false;
    if (a === "IS" && LETTER.has(b))
      return false;
    if (LETTER_OR_DIGIT.has(a) && b === "OP" && !isWide(i) || a === "CP" && LETTER_OR_DIGIT.has(b))
      return false;
    if (a === "RI" && b === "RI")
      return flags % 2 === 0;
    return !(b === "EM" && /\p{Extended_Pictographic}/u.test(list[starts[i - 1]]));
  };
  for (let i = 0;i < kinds.length; i++) {
    if (i > 0 && breaks(i))
      can[offset + starts[i]] = 1;
    const kind = kinds[i];
    if (kind !== "SP")
      before = i;
    closedNumber = inNumber && (kind === "CL" || kind === "CP");
    inNumber = kind === "NU" || inNumber && (kind === "SY" || kind === "IS");
    flags = kind === "RI" ? flags + 1 : 0;
  }
}
const EXTENDS = /[\p{M}\u200c\u200d\uff9e\uff9f\u1160-\u11ff\p{Emoji_Modifier}\u{e0020}-\u{e007f}]/u, LINKER = /[\u094d\u09cd\u0acd\u0b4d\u0c4d\u0d4d\u1039\u17d2]/, CONSONANT = /[\u0915-\u0939\u0958-\u095f\u0978-\u097f\u0995-\u09b9\u09dc-\u09df\u09f0\u09f1\u0a95-\u0ab9\u0af9\u0b15-\u0b39\u0b5c-\u0b5f\u0b71\u0c15-\u0c39\u0c58-\u0c5a\u0d15-\u0d3a\u1000-\u102a\u1780-\u17b3]/;
function markClusters(list, glued) {
  let linked = false, flags = 0;
  for (let i = 0;i < list.length; i++) {
    const c = list[i], isFlag = c >= "\uD83C\uDDE6" && c <= "\uD83C\uDDFF";
    if (c < "̀")
      [linked, flags] = [false, 0];
    else {
      const isExtend = EXTENDS.test(c);
      if (i > 0 && list[i - 1] !== `
`)
        glued[i] = isExtend || linked && CONSONANT.test(c) || isFlag && flags % 2 === 1 || list[i - 1] === "‍" && /\p{Extended_Pictographic}/u.test(c);
      linked = LINKER.test(c) || linked && isExtend && c !== "‌";
      flags = isFlag ? flags + 1 : 0;
    }
  }
}
const NO_SPACES = /[\u0e01-\u0e3a\u0e40-\u0e4e\u0e81-\u0ece\u1000-\u103f\u1050-\u108f\u1780-\u17d3]/;
let segmenter;
const wordsOf = (text) => typeof Intl === "undefined" || !Intl.Segmenter ? undefined : (segmenter ??= new Intl.Segmenter("en", { granularity: "word" })).segment(text);
function markWords(list, text, can) {
  const starts = new Set(Array.from(wordsOf(text) ?? [], (part) => part.index));
  for (let i = 0, at = 0;i < list.length; at += list[i++].length)
    if (i > 0 && starts.has(at) && NO_SPACES.test(list[i]) && NO_SPACES.test(list[i - 1]))
      can[i] = 1;
}
const breaksByText = new Map;
function breaksOf(cells) {
  const list = cells.map((cell) => cell.c), text = list.join("");
  let found = breaksByText.get(text);
  if (found)
    return found;
  const can = new Uint8Array(list.length + 1), glued = new Uint8Array(list.length + 1);
  for (let from = 0, to;from < list.length; from = to + 1) {
    to = list.indexOf(`
`, from);
    if (to < 0)
      to = list.length;
    markBreaks(list.slice(from, to), can, from);
  }
  markClusters(list, glued);
  if (NO_SPACES.test(text))
    markWords(list, text, can);
  if (breaksByText.size >= 4096)
    breaksByText.clear();
  breaksByText.set(text, found = { can, glued });
  return found;
}
const advanceAt = (cells, i, from) => cells[i].a + (i > from ? cells[i].k : 0);
const kernAfter = (cells, i) => i + 1 < cells.length && cells[i + 1].c !== `
` ? cells[i + 1].k : 0;
const SLACK = 0.0002, NO_SLACK = 0.00000000001;
const spareOf = (cells, tracking) => cells.isKerned ? 0 : Math.max(tracking, 0);
const endsParagraph = (cells, i) => {
  while (++i < cells.length && cells[i].c !== `
` && /\s/.test(cells[i].c))
    ;
  return i === cells.length || cells[i].c === `
`;
};
function breakLines(cells, width, tracking, face, isNamed, limit) {
  const lines = [], n = cells.length, { can, glued } = breaksOf(cells), spare = spareOf(cells, tracking);
  let start = 0, paragraph = 0;
  while (start < n || lines.length === 0) {
    let x = 0, i = start, lastBreak = -1, breakBefore = -1, lastResort = -1, full = -1, hard = false;
    for (;i < n; i++) {
      const cell = cells[i];
      if (cell.c === `
`) {
        hard = true;
        break;
      }
      if (cell.c === "\t") {
        settleTab(cell, x);
        if (cell.isPast && limit > 1)
          break;
      }
      const isPart = cell.share !== undefined, step = advanceAt(cells, i, start) + (isPart ? cell.share - cell.a : 0), over = x + step + kernAfter(cells, i) - width - SLACK - (cells.isKerned ? givenBack(cells, start, i + 1, tracking) : 0), isTight = (cell.isTurned || (cell.share === 0 ? cells[start].share !== undefined : isPart && cell.share !== cell.a)) && lastBreak <= start && !(start === paragraph && endsParagraph(cells, i));
      if (i > start && (cell.a !== 0 || isPart) && over > 0 && (over > spare || isTight)) {
        if (full < 0)
          full = i;
        if (!isSpace(cell.c) && !(/\s/.test(cell.c) && (cell.c !== "\t" || start === paragraph) && endsParagraph(cells, i)))
          break;
      }
      x += step;
      if (can[i + 1])
        [breakBefore, lastBreak] = [lastBreak, i + 1];
      else if (cell.c === " ")
        lastResort = i + 1;
    }
    let end = i, split = false, hyphen;
    if (!hard && i < n) {
      if (lastBreak > start) {
        end = sharesLastWord(cells, start, breakBefore, lastBreak, width) ? breakBefore : lastBreak;
        if (cells[end - 1].c === SOFT_HYPHEN) {
          hyphen = hyphenated(cells, start, end === lastBreak ? i : end, width, tracking, face, end);
          if (!hyphen && end === lastBreak && breakBefore > start) {
            end = breakBefore;
            if (cells[end - 1].c === SOFT_HYPHEN)
              hyphen = hyphenated(cells, start, lastBreak - 1, width, tracking, face, end);
          } else if (!hyphen && isNamed)
            hyphen = hyphenated(cells, start, end - 1, width, tracking, face);
          if (hyphen)
            end = hyphen.to;
          else
            split = cells[end - 1].c === SOFT_HYPHEN;
        }
      } else if (lastResort > start)
        end = lastResort;
      else {
        split = true;
        end = full;
        if (isNamed)
          hyphen = hyphenated(cells, start, i, width, tracking, face);
        if (hyphen)
          end = hyphen.to;
        else
          while (end > start && glued[end])
            end--;
        if (end === start) {
          end = full;
          while (end < n && glued[end])
            end++;
          if (can[end] || end === n || cells[end].c === `
` || isSpace(cells[end].c)) {
            split = false;
            while (end < n && isSpace(cells[end].c))
              end++;
            hard = cells[end]?.c === `
`;
          }
        }
      }
    }
    const isTorn = (at) => cells[at]?.share !== undefined && cells[at].a === 0;
    while (!hyphen && (isTorn(start) || isTorn(end) || start > paragraph && cells[start]?.leans)) {
      const anew = cells.setAnew(start, end), line = lineOf(anew, 0, anew.length);
      let before = start + line.end - 1;
      while (before > start && (glued[before] || cells[before].a === 0 && !isTorn(before)))
        before--;
      const needsAll = isTorn(end) ? cells[start].share !== undefined : !isTorn(start);
      if (before <= start || cells[start].c === "ำ" || line.ink - (needsAll ? 0 : spare) <= width + SLACK) {
        anew.forEach((cell, k) => cells[start + k] = { ...cell, level: cells[start + k].level, fromRight: cells[start + k].fromRight });
        break;
      }
      [end, split, hard] = [before, true, false];
    }
    lines.push(hyphen ?? lineOf(cells, start, end, tracking));
    if (split)
      lines[lines.length - 1].split = true;
    start = hard ? end + 1 : end;
    if (hard)
      paragraph = start;
    if (hard && start === n) {
      lines.push(lineOf(cells, n, n));
      break;
    }
    if (n === 0)
      break;
  }
  return lines;
}
function hyphenated(cells, from, full, width, tracking, face, soft = 0) {
  if (full - from < 2 && !soft)
    return;
  let to = full;
  while (to < cells.length && cells[to].c !== `
` && cells[to].c !== " ")
    to++;
  const places = hyphensUpTo(cells.slice(from, to).map((cell) => cell.c), full - from, face.profile).map((place) => from + place);
  for (const end of soft ? [...places.filter((place) => place > soft), soft] : places) {
    let last = end - 1;
    while (last > from && cells[last].c === SOFT_HYPHEN)
      last--;
    const wide = lineOf(cells, from, end).width - kernAfter(cells, end - 1) + face.kern(cells[last].c, "-") + face.advance("-") + tracking;
    if (wide <= width + NO_SLACK)
      return { from, to: end, end, width: wide, ink: wide - spareOf(cells, tracking), hyphen: true };
  }
}
const hyphensUpTo = () => [];
function sharesLastWord(cells, from, before, to, width) {
  if (before <= from || from > 0 && cells[from - 1].c !== `
`)
    return false;
  let stop = to;
  while (stop < cells.length && cells[stop].c !== `
`)
    stop++;
  const lone = lineOf(cells, to, stop).ink, now = lineOf(cells, from, to).width / lone, then = lineOf(cells, from, before).width / lineOf(cells, before, stop).ink;
  if (cells[before].c === "\t" && TAB + lone > width)
    return false;
  if (stop - to > 10 || then < 0.6 || Math.abs(then - 1) > Math.abs(now - 1))
    return false;
  const text = (a, b) => cells.slice(a, b).map((cell) => cell.c).join("");
  if (stop < cells.length && /[\u05d0-\u05ea]['\u05f3]$/.test(text(to, stop)))
    return false;
  return text(to, stop).length <= 10 && startsNoWord(text(to, stop));
}
function startsNoWord(rest) {
  if (!/^[\p{L}\p{N}]/u.test(rest[0]))
    return false;
  const words = wordsOf(rest.replace(/:/g, "/"));
  if (!words)
    return /^(?:[\p{L}\p{N}\p{M}]|[.'\u2019](?=[\p{L}\p{N}])|,(?=\p{N}))+[^\p{L}\p{N}]*$/u.test(rest);
  for (const part of words)
    if (part.index > 0 && (part.isWordLike || /^[\p{L}\p{N}]|\ufe0f/u.test(part.segment)))
      return false;
  return true;
}
function givenBack(cells, from, to, tracking) {
  if (!cells.hasSaraAm)
    return 0;
  let sum = 0;
  for (let i = from + 1;i < to && tracking > 0; i++) {
    if (cells[i].c !== "ำ" || cells[i].n !== 2)
      continue;
    let [a, b] = [i, i];
    while (a > from && cells[a - 1].font === cells[i].font)
      a--;
    while (b < to && cells[b].font === cells[i].font)
      b++;
    if (a < i && cells.slice(a, b).some((cell) => isMark(cell.c)))
      sum += tracking;
  }
  return sum;
}
function lineOf(cells, from, to, tracking = 0) {
  const spare = spareOf(cells, tracking);
  let end = to;
  const isLast = to === cells.length || cells[to].c === `
`;
  if (end - 1 > from && /[\u200E\u200F]/.test(cells[end - 1].c) && /\s/.test(cells[end - 2].c))
    end--;
  while (end > from && /\s/.test(cells[end - 1].c) && (isLast || cells[end - 1].c !== "\t"))
    end--;
  let width = 0, full = 0;
  for (let i = from;i < to; i++) {
    full += advanceAt(cells, i, from) + (i === to - 1 ? kernAfter(cells, i) : 0);
    if (i < end)
      width = full + (i + 1 < to ? cells[i + 1].k : 0);
  }
  const back = givenBack(cells, from, to, tracking);
  return { from, to, end, width: full - back, ink: end > from ? width - spare - back : 0 };
}
function directionOf(c) {
  const x = c.codePointAt(0);
  if (/[0-9\u00B2\u00B3\u00B9\u06F0-\u06F9\u2070\u2074-\u2079\u2080-\u2089\u2488-\u249B\uFF10-\uFF19]/.test(c))
    return "EN";
  if (/[\u0600-\u0605\u0660-\u0669\u066B\u066C\u06DD\u0890\u0891\u08E2]/.test(c))
    return "AN";
  if (/[+\-\u207A\u207B\u208A\u208B\u2212\uFB29\uFE62\uFE63\uFF0B\uFF0D]/.test(c))
    return "ES";
  if (/[,./:\u00A0\u060C\u202F\u2044\uFE50\uFE52\uFE55\uFF0C\uFF0E\uFF0F\uFF1A]/.test(c))
    return "CS";
  if (/[#%\u00B0\u00B1\u0609\u060A\u066A\u2030-\u2034\u212E\u2213\uFE5F\uFE6A\uFF03\uFF05]|(?![\u060B\uFDFC])\p{Sc}/u.test(c))
    return "ET";
  if (/[\p{Mn}\p{Me}]/u.test(c))
    return "NSM";
  if (x === 8206 || x === 8207 || x === 1564)
    return x === 8206 ? "L" : x === 8207 ? "R" : "AL";
  if (/(?![\u0600-\u08FF])\p{Cf}/u.test(c))
    return "BN";
  if (/[\t\p{Zs}]/u.test(c))
    return "WS";
  if (/[\u0606\u0607\u060E\u060F\u06DE\u06E9\uFD3E-\uFD4F\uFDCF\uFDFD-\uFDFF]/.test(c))
    return "ON";
  if (/[\u0600-\u07BF\u0860-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(c))
    return "AL";
  if (/[\u0590-\u08FF\uFB1D-\uFB4F\u{10800}-\u{10FFF}\u{1E800}-\u{1EFFF}]/u.test(c))
    return "R";
  return /[\p{L}\p{Mc}\p{Nd}\p{Nl}\p{Co}\u0964-\u0970\u0E4F-\u0E5B\u249C-\u24E9\u3200-\u324F\u3260-\u32B0\u32C0-\u33FF\u{1F110}-\u{1F169}\u{1F170}-\u{1F25F}]/u.test(c) ? "L" : "ON";
}
const BRACKETS = "()[]{}⁅⁆⁽⁾₍₎⌈⌉⌊⌋⟨⟩〈〉《》「」『』【】〔〕〖〗（）［］｛｝", MIRRORED = BRACKETS + "<>«»‹›≤≥";
function levelsOf(list) {
  if (list.every((c) => /[\u0660-\u0669\u066B\u066C\u06F0-\u06F9]/.test(c)))
    return Object.assign(list.map(() => 2), { base: 0 });
  const all = list.map(directionOf), at = all.flatMap((type, i) => type === "BN" ? [] : [i]), t = at.map((i) => all[i]), n = t.length, base = /R|AL/.test(t.find((x) => x === "L" || x === "R" || x === "AL") ?? "L") ? 1 : 0, edge = base ? "R" : "L";
  let strong = edge;
  for (let i = 0;i < n; i++) {
    if (t[i] === "NSM")
      t[i] = i ? t[i - 1] : edge;
    if (t[i] === "L" || t[i] === "R" || t[i] === "AL")
      strong = t[i];
    else if (t[i] === "EN" && strong === "AL")
      t[i] = "AN";
  }
  for (let i = 0;i < n; i++)
    if (t[i] === "AL")
      t[i] = "R";
  for (let i = 1;i + 1 < n; i++)
    if (t[i - 1] === t[i + 1] && (t[i] === "ES" && t[i - 1] === "EN" || t[i] === "CS" && (t[i - 1] === "EN" || t[i - 1] === "AN")))
      t[i] = t[i - 1];
  const rows = (type, use) => {
    for (let i = 0, j = 0;i < n; i = Math.max(j, i + 1)) {
      for (j = i;t[j] === type; )
        j++;
      if (j > i)
        use(i, j);
    }
  };
  rows("ET", (i, j) => (t[i - 1] === "EN" || t[j] === "EN") && t.fill("EN", i, j));
  strong = edge;
  for (let i = 0;i < n; i++) {
    if (t[i] === "L" || t[i] === "R")
      strong = t[i];
    else if (t[i] === "EN" && strong === "L")
      t[i] = "L";
    else if (t[i] !== "EN" && t[i] !== "AN")
      t[i] = "N";
  }
  const side = (type) => type === "N" ? undefined : type === "L" ? "L" : "R", open = [], pairs = [];
  for (let i = 0;i < n; i++) {
    const b = t[i] === "N" ? BRACKETS.indexOf(list[at[i]]) : -1, k = b % 2 === 1 ? open.findLastIndex((o) => o[0] === b - 1) : -1;
    if (b % 2 === 0)
      open.push([b, i]);
    else if (k >= 0) {
      pairs.push([open[k][1], i]);
      open.length = k;
    }
  }
  for (const [a, b] of pairs.sort((x, y) => x[0] - y[0])) {
    const inside = t.slice(a + 1, b).map(side);
    if (inside.some(Boolean))
      t[a] = t[b] = inside.includes(edge) ? edge : side(t.slice(0, a).findLast(side) ?? edge);
  }
  rows("N", (i, j) => {
    const before = i ? side(t[i - 1]) : edge;
    t.fill(before === (j < n ? side(t[j]) : edge) ? before : edge, i, j);
  });
  const out = list.map(() => base);
  t.forEach((type, k) => out[at[k]] = type === "R" ? 1 : type === "L" && !base ? 0 : 2);
  for (let i = 1;i < list.length; i++)
    if (all[i] === "BN")
      out[i] = out[i - 1];
  let end = list.length;
  while (end > 0 && (all[end - 1] === "WS" || all[end - 1] === "BN"))
    end--;
  while (all[end] === "BN")
    end++;
  out.fill(base, end);
  return Object.assign(out, { base });
}
const HAS_DIRECTIONS = /[\u0590-\u08FF\u200F\uFB1D-\uFDFF\uFE70-\uFEFF]|[\u{10800}-\u{10FFF}\u{1E800}-\u{1EFFF}]/u;
const EMOJI = "Emoji", UNKNOWN = "?", FORMS = 983040;
const isHangul = (code) => code >= 44032 && code <= 55203;
const JOINS = "‍", PARTS = "‌", isHidden = (c) => UNSEEN.test(c) || /[\u061C\u202A-\u202E\u2066-\u206F]/.test(c);
function ellipsis(face, cell) {
  const name = cell?.font;
  return name && face.covers(name, "…") ? face.advanceIn(name, "…") : face.advance("…");
}
const PLAIN_SIGNS = /[\u00A9\u00AE\u2122\u2194-\u2199\u25B6\u25C0\u2660-\u2667]/u, VIRAMAS = /[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0BCD\u0C4D\u0CCD\u0D4D\u0DCA]/, formOf = (code, form) => FORMS + form * 4096 + code;
function openForms(list, face, forms, fonts) {
  const { size } = face.font, { wide, sign } = face.profile.fallback, squareOf = (c) => isHangul(c.codePointAt(0)) ? "hangul" : /[\u3041-\u30FF]/.test(c) ? "kana" : EAST_ASIAN.test(c) && !/[\uFF61-\uFFDC]/.test(c) ? "han" : undefined;
  let square, last;
  for (let i = 0;i < list.length; i++) {
    const c = list[i], code = c.codePointAt(0), length = emojiLength(list, i);
    if (length > 1 || length === 1 && list[i + 1] !== "︎" && /\p{Emoji}/u.test(c) && !PLAIN_SIGNS.test(c)) {
      for (let k = 0;k < length; k++)
        [forms[i + k], fonts[i + k]] = [k ? 0 : emojiAdvance(size, face.profile), EMOJI];
      i += length - 1;
      last = undefined;
      continue;
    }
    if (c === JOINS || c === PARTS || isHidden(c)) {
      if (!UNSEEN.test(c))
        forms[i] = 0;
      if (c === PARTS)
        last = undefined;
      continue;
    }
    const name = face.fontOf(c), font = name ? face.fontNamed(name) : undefined, isMissing = !font && !face.base.has(code) && !isMark(c) && !isEmoji(code), kind = isMissing ? squareOf(c) : undefined;
    square = kind && (kind === "hangul" || !square ? kind : square);
    if (square)
      forms[i] = size * along(wide[square], size);
    if (!font) {
      if (isMissing && !square && code >= 8304 && code < 11264)
        forms[i] = size * sign;
      else if (isMissing && !square && /\p{L}/u.test(c))
        fonts[i] = UNKNOWN;
      if (!isMark(c))
        last = undefined;
      continue;
    }
    fonts[i] = name;
    const { joins } = font.family.data, before = last?.font === font ? last : undefined;
    if (joins === "letters" && !isMark(c)) {
      const isJoined = before && font.has(formOf(before.code, 1)) && font.has(formOf(code, 3));
      if (isJoined) {
        const shape = formOf(before.code, before.isJoined ? 2 : 1);
        forms[before.at] = font.wide(shape) + font.kern(shape, formOf(code, 3));
      }
      forms[i] = font.wide(isJoined ? formOf(code, 3) : code, face.font.monoDigit && font.family.data.digits[code] !== undefined);
      last = { font, code, at: i, isJoined };
    } else if (joins === "syllables") {
      const isBound = isMark(c) || VIRAMAS.test(list[i - 1]) && font.has(FORMS + code);
      forms[i] = font.wide(code) + (isBound && before ? font.kern(before.code, isMark(c) ? code : FORMS + code) : 0);
      if (!isMark(c))
        last = { font, code };
    } else if (!isMark(c))
      last = undefined;
  }
}
function cellsOf(text, face, tracking, isKerned = false) {
  const list = Array.from(text), forms = [], fonts = [], kerns = [], fromRight = [], joints = [], ligatures = [], leaning = [], counts = [], turned = [], size = face.font.size;
  let levels, shown = list;
  const findDirections = () => {
    if (!HAS_DIRECTIONS.test(text))
      return;
    levels = [];
    for (let i = 0, j;i <= list.length; i = j + 1) {
      for (j = i;j < list.length && !LINE_END.test(list[j]); )
        j++;
      const own = levelsOf(list.slice(i, j));
      levels.push(...own, 0);
      if (own.base)
        for (let k = i;k <= j; k++)
          fromRight[k] = true;
    }
    shown = list.map((c, i) => levels[i] % 2 && MIRRORED.includes(c) ? MIRRORED[MIRRORED.indexOf(c) ^ 1] : c);
  };
  if (/[^\0-\x7F]/.test(text)) {
    findDirections();
    openForms(list, face, forms, fonts);
  }
  const cells = face.set(shown, forms, fonts, levels, tracking, isKerned);
  for (let i = 0;i < cells.length; i++) {
    const cell = cells[i];
    cell.c = list[i];
    if (fonts[i])
      cell.font = fonts[i];
    if (kerns[i])
      cell.k = kerns[i];
    if (joints[i])
      cell.joint = joints[i];
    if (leaning[i])
      cell.leans = true;
    if (turned[i])
      cell.isTurned = true;
    if (levels)
      cell.level = levels[i];
    if (fromRight[i])
      cell.fromRight = true;
    if (counts[i] !== undefined)
      cell.n = counts[i];
    if (tracking)
      cell.a += cell.n * tracking;
  }
  cells.setAnew = (from, to) => cellsOf(list.slice(from, to).join(""), face, tracking, isKerned);
  cells.isKerned = isKerned;
  cells.hasSaraAm = text.includes("ำ");
  return cells;
}
function typeset(text, env, profile, pw, ph) {
  const q = profile.quirks ?? {};
  if (!(env.tracking > 0))
    text = text.replace(/(?<=[^\s\x85])[\u2028\u2029]/g, `‌
`);
  text = text.replace(/\r\n?|[\f\x85\u2028\u2029]/g, `
`);
  const limit = env.lineLimit !== undefined && env.lineLimit > 0 ? env.lineLimit : 1 / 0;
  const width = pw === null ? 1 / 0 : Math.max(pw, 0), tracking = env.tracking ?? 0, isKerned = tracking !== 0 && /[\n\v]/.test(text), spare = isKerned ? 0 : Math.max(tracking, 0);
  const attempt = (scale) => {
    const face = faceOf(env, profile, scale), cells = cellsOf(text, face, tracking, isKerned);
    const lines = breakLines(cells, width, tracking, face, env.font?.size === undefined, limit), pitch = lineHeightOf(face, text, profile);
    const gap = Math.max(face.font.gap, env.lineGap ?? 0) + Math.min(face.font.gap, 0);
    const byHeight = ph === null || ph === 1 / 0 ? 1 / 0 : Math.max(1, Math.floor((ph + gap + (q.textHeightSlack ?? 0.001)) / (pitch + gap)));
    const allowed = Math.min(limit, byHeight);
    const shown = Math.min(lines.length, limit), isLow = ph !== null && shown * pitch + (shown - 1) * gap > ph + NO_SLACK;
    const fits = !isLow && (limit === 1 ? reported([text.includes(`
`) ? cut(cells, 0, face, 1 / 0, tracking) : lineOf(cells, 0, cells.length, tracking)], env.textAlign, null, true, cells, spare) <= width + NO_SLACK : lines.length <= allowed && !((scale < 1 || limit !== 1 / 0) && lines.some((line) => line.split && !line.hyphen)));
    return { face, cells, lines, pitch, gap, allowed, fits, scale };
  };
  let best = attempt(1);
  const least = env.minScale > 0 ? Math.min(env.minScale, 1) : 1;
  if (!best.fits && least < 1) {
    const size = best.face.font.size, step = q.minScaleStep ?? 0.25, at = (scale) => attempt(Math.round(size * scale / step) * step / size || 1), FINE = 0.01;
    let low = least, high = 1, found;
    const smallest = at(least);
    while ((smallest.fits || smallest.scale === 1) && high - low > (found ? FINE : 0.0001)) {
      const middle = (low + high) / 2, tried = at(middle);
      if (tried.fits)
        [low, found] = [middle, tried];
      else
        high = middle;
    }
    best = found ?? smallest;
  }
  let { lines } = best, truncated = false;
  {
    if (lines.length === best.allowed + 1 && best.allowed < limit && lines[best.allowed].from === best.cells.length)
      lines = lines.slice(0, -1);
    else if (lines.length > best.allowed) {
      const last = lines[best.allowed - 1];
      lines = lines.slice(0, best.allowed);
      lines[best.allowed - 1] = cut(best.cells, last.from, best.face, width, tracking, limit === 1 && !text.includes(`
`));
      truncated = true;
    }
  }
  return {
    width: Math.min(reported(lines, env.textAlign, width === 1 / 0 ? null : width, best.lines.length === 1, best.cells, spare), width),
    height: lines.length * best.pitch + (lines.length - 1) * best.gap,
    lines,
    cells: best.cells,
    scale: best.scale,
    truncated,
    face: best.face,
    pitch: best.pitch,
    gap: best.gap
  };
}
function reported(lines, align, width, isOneLine, cells, spare) {
  const side = align === "center" ? 0.5 : align === "trailing" ? 1 : 0;
  let left = 0, right = 0;
  lines.forEach((line, i) => {
    const isLast = i === lines.length - 1;
    const next = line.to + (cells[line.to]?.c === `
` ? 1 : 0), first = cells[!line.dots && cells[next - 1]?.c === `
` ? next : line.from];
    const isAgainst = (cell) => cell.fromRight ? cell.level % 2 === 0 : cell.level > 0;
    let edge = line.end - 1;
    while (edge > line.from && isAgainst(cells[edge - 1]) && cells[edge - 1].font === cells[edge].font && cells[edge - 1].level === cells[edge].level)
      edge--;
    const keeps = line.dots ? line.keepsTracking : edge >= line.from && isAgainst(cells[edge]) && (line.end < line.to || edge > line.from && isAgainst(cells[edge - 1])), kept = keeps ? spare : 0, hang = isLast && !isOneLine && !line.dots ? kept : line.width - line.ink;
    if (first?.fromRight && first.c !== `
` && line.from < line.to) {
      left = Math.max(left, line.ink * side);
      right = Math.max(right, line.ink * (1 - side) + Math.min(Math.max(hang, kept), kept + (side && ((width ?? 1 / 0) - line.ink) * side)));
      return;
    }
    left = Math.max(left, (line.from === line.to && !isLast && width !== null ? width : line.ink) * side || 0);
    right = Math.max(right, line.ink * (1 - side) + hang);
  });
  return left + right;
}
function cut(cells, from, face, width, tracking, byLimit = false) {
  let to = from;
  while (to < cells.length && cells[to].c !== `
`)
    to++;
  const spare = spareOf(cells, tracking);
  const reachWith = (settle, stretches) => {
    const list = [0];
    for (let i = from, x = 0;i < to; i++) {
      if (cells[i].c === "\t")
        settle(cells[i], x);
      x += advanceAt(cells, i, from) + (stretches ? cells[i].joint ?? 0 : 0);
      list.push(x + kernAfter(cells, i) - (cells.isKerned ? givenBack(cells, from, i + 1, tracking) : 0));
    }
    return list;
  };
  let reach = reachWith(settleTab);
  const clean = (end) => {
    while (end > from && end < to && cells[end].a === 0)
      end--;
    while (end > from && /\s/.test(cells[end - 1].c))
      end--;
    return end;
  };
  let room = from;
  while (room < to && reach[room + 1 - from] - spare <= width + SLACK)
    room++;
  if (room >= clean(to) && to < cells.length) {
    reach = reachWith(room === to ? (cell) => cell.a = face.advance(" ") + tracking : settleTab, tracking > 0);
    while (room > from && reach[room - from] - spare > width + SLACK)
      room--;
  }
  let tight = from;
  while (tight < room && reach[tight + 1 - from] <= width + SLACK)
    tight++;
  const isWhole = room === to;
  let dots = ellipsis(face, isWhole ? undefined : cells[clean(tight)]) + tracking;
  const kernToDots = () => cells[to - 1].c === "‌" && to - 1 > from ? face.kern(cells[to - 2].c, "…") : face.kern(cells[to - 1].c, "…") - face.kern(cells[to - 1].c, " ");
  const withDots = (end) => reach[end - from] + dots + (end === to && end > from && !cells[end - 1].fromRight ? kernToDots() : 0);
  if (isWhole && from < to && withDots(to) > width + SLACK)
    dots = ellipsis(face, cells[clean(tight) < to ? clean(tight) : from]) + tracking;
  if (from === to)
    return lineOf(cells, from, to);
  if (dots > width)
    return { from, to, end: from, width, ink: width, dots: true };
  let end = room;
  while (end > from && withDots(end) - spare > width + SLACK)
    end--;
  const next = end < tight && end === clean(tight) ? tight : end;
  if (end < to)
    end = clean(end);
  const goesAgainst = (cell) => cell.level !== undefined && cell.level % 2 === (cell.fromRight ? 0 : 1), isInside = end > from && next < to && goesAgainst(cells[end - 1]) && goesAgainst(cells[next]), noEndTracking = !byLimit && !isInside, ink = withDots(end) - spare - givenBack(cells, from, end, spare);
  return { from, to, end, width: noEndTracking ? ink : ink + spare, ink, dots: true, keepsTracking: isInside || clean(to) <= next };
}
const lineHeightOf = (face) => face.lineHeight;
const upToPixel = (v, pixels) => Math.ceil(v / (1 / pixels)) * (1 / pixels), nearPixel = (v, pixels) => Math.round(v / (1 / pixels)) * (1 / pixels);
const less = (p, d) => p === null ? null : Math.max(p - d, 0);
const H = { leading: 0, center: 0.5, trailing: 1 }, V = { top: 0, center: 0.5, bottom: 1 };
const ALIGNMENTS = {
  center: ["center", "center"],
  leading: ["leading", "center"],
  trailing: ["trailing", "center"],
  top: ["center", "top"],
  bottom: ["center", "bottom"],
  topLeading: ["leading", "top"],
  topTrailing: ["trailing", "top"],
  bottomLeading: ["leading", "bottom"],
  bottomTrailing: ["trailing", "bottom"]
};
const PLAIN = { plain: true }, SPACER = { spacer: true }, EMPTY = { spacer: true };
function framed(edges, child) {
  let v = child;
  while (v instanceof Probe)
    v = v.child;
  return v instanceof SpacerView ? edges : [PLAIN];
}
const work = { count: 0 };

class Memo {
  few = [];
  get(pw, ph) {
    const few = this.few;
    for (let i = 0;i < few.length; i += 3)
      if (few[i] === pw && few[i + 1] === ph)
        return few[i + 2];
    return this.many?.get(pw + "/" + ph);
  }
  set(pw, ph, value) {
    if (this.few.length < 30)
      this.few.push(pw, ph, value);
    else
      (this.many ??= new Map).set(pw + "/" + ph, value);
    return value;
  }
}

class View {
  constructor(child) {
    this.child = child;
    this.memo = new Memo;
    this.priority = child?.priority ?? 0;
    this.columns = child?.columns ?? 1;
    this.row = child?.row;
    this.top = child?.top ?? [PLAIN];
    this.bottom = child?.bottom ?? [PLAIN];
    this.left = child?.left ?? [PLAIN];
    this.right = child?.right ?? [PLAIN];
  }
  size(pw, ph) {
    const s = this.memo.get(pw, ph);
    if (s)
      return s;
    if (++work.count > MAX_WORK)
      throw new Error("the tree takes too long to lay out: too many stacks and Grids in each other");
    return this.memo.set(pw, ph, this.fit(pw, ph));
  }
  fit(pw, ph) {
    return this.child.size(pw, ph);
  }
  place(ctx, x, y, pw, ph, own) {
    const s = own ? this.size(pw, ph) : undefined;
    this.child.place(ctx, s ? x + (own[0] - s[0]) / 2 : x, s ? y + (own[1] - s[1]) / 2 : y, pw, ph);
  }
  baseline(name, pw, ph) {
    return this.child ? this.child.baseline(name, pw, ph) : null;
  }
  x(name, pw, ph) {
    return this.size(pw, ph)[0] * H[name];
  }
  y(name, pw, ph) {
    const h = this.size(pw, ph)[1];
    return name in V ? V[name] === 0 ? 0 : h * V[name] : this.baseline(name, pw, ph) ?? h;
  }
}

class Padding extends View {
  constructor(child, i) {
    super(child);
    this.i = i;
    this.priority = 0;
    if (i.top !== 0)
      this.top = [PLAIN];
    if (i.bottom !== 0)
      this.bottom = [PLAIN];
    if (i.leading !== 0)
      this.left = [PLAIN];
    if (i.trailing !== 0)
      this.right = [PLAIN];
  }
  inner(pw, ph) {
    return [less(pw, this.i.leading + this.i.trailing), less(ph, this.i.top + this.i.bottom)];
  }
  fit(pw, ph) {
    const s = this.child.size(...this.inner(pw, ph));
    return [Math.max(s[0] + (this.i.leading + this.i.trailing), 0), Math.max(s[1] + (this.i.top + this.i.bottom), 0)];
  }
  place(ctx, x, y, pw, ph) {
    this.child.place(ctx, x + this.i.leading, y + this.i.top, ...this.inner(pw, ph));
  }
  baseline(name, pw, ph) {
    const b = this.child.baseline(name, ...this.inner(pw, ph));
    return b === null ? null : b + this.i.top;
  }
}

class Box extends View {
  constructor(child, align = ["center", "center"]) {
    super(child);
    this.align = align;
    this.priority = 0;
  }
  inner(pw, ph) {
    return [pw, ph];
  }
  placing(pw, ph) {
    return this.inner(pw, ph);
  }
  origin(pw, ph, own = this.size(pw, ph)) {
    const p = this.placing(pw, ph, own);
    const top = V[this.align[1]] === 0 ? 0 : own[1] * V[this.align[1]];
    return [own[0] * H[this.align[0]] - this.child.x(this.align[0], ...p), top - this.child.y(this.align[1], ...p)];
  }
  place(ctx, x, y, pw, ph, own) {
    const o = this.origin(pw, ph, own);
    this.child.place(ctx, x + o[0], y + o[1], ...this.placing(pw, ph, own));
  }
  baseline(name, pw, ph) {
    const b = this.child.baseline(name, ...this.placing(pw, ph));
    return b === null ? null : b + this.origin(pw, ph)[1];
  }
}

class Frame extends Box {
  constructor(child, w, h, align) {
    super(child, align);
    this.w = w;
    this.h = h;
    if (h !== undefined)
      [this.top, this.bottom] = [framed(this.top, child), framed(this.bottom, child)];
    if (w !== undefined)
      [this.left, this.right] = [framed(this.left, child), framed(this.right, child)];
  }
  inner(pw, ph) {
    return [this.w ?? pw, this.h ?? ph];
  }
  fit(pw, ph) {
    if (this.w !== undefined && this.h !== undefined)
      return [this.w, this.h];
    const s = this.child.size(...this.inner(pw, ph));
    return [this.w ?? s[0], this.h ?? s[1]];
  }
}

class Flex extends Box {
  constructor(child, limits, align) {
    super(child, align);
    this.set = limits;
    if (limits.minW !== undefined && limits.maxW !== undefined && limits.maxW < limits.minW)
      limits = { ...limits, maxW: limits.minW };
    if (limits.minH !== undefined && limits.maxH !== undefined && limits.maxH < limits.minH)
      limits = { ...limits, maxH: limits.minH };
    this.l = limits;
    if (limits.minH !== undefined || limits.maxH !== undefined) {
      this.top = framed(this.top, child);
      this.bottom = framed(this.bottom, child);
    }
    if (limits.minW !== undefined || limits.maxW !== undefined) {
      this.left = framed(this.left, child);
      this.right = framed(this.right, child);
    }
  }
  inner(pw, ph) {
    const clamp = (p, low, high) => p === null ? null : Math.min(Math.max(p, low ?? -1 / 0), high ?? 1 / 0);
    return [clamp(pw, this.set.minW, this.set.maxW), clamp(ph, this.set.minH, this.set.maxH)];
  }
  placing(pw, ph, own = this.size(pw, ph)) {
    const content = this.child.size(...this.inner(pw, ph)), between = (length, low, high) => !(length <= low) && !(length >= high);
    return [
      pw === null && between(content[0], this.l.minW, this.l.maxW) ? null : own[0],
      ph === null && between(content[1], this.l.minH, this.l.maxH) ? null : own[1]
    ];
  }
  fit(pw, ph) {
    const p = this.inner(pw, ph), s = this.child.size(...p);
    const one = (content, offer, low, high, set) => {
      if (offer === null && set < low)
        high = undefined;
      let r = content;
      if (low !== undefined)
        r = Math.max(low, offer === null ? r : Math.min(r, offer));
      if (high !== undefined)
        r = Math.min(high, offer === null ? r : Math.max(r, offer));
      return r;
    };
    return [one(s[0], p[0], this.l.minW, this.l.maxW, this.set.maxW), one(s[1], p[1], this.l.minH, this.l.maxH, this.set.maxH)];
  }
}

class InOwnSize extends Box {
  placing(pw, ph) {
    const own = this.size(pw, ph);
    return [pw === null ? null : own[0], ph === null ? null : own[1]];
  }
  fit(pw, ph) {
    return this.child.size(pw, ph);
  }
  place(ctx, x, y, pw, ph) {
    super.place(ctx, x, y, pw, ph);
  }
}

class Ideal extends View {
  constructor(child, w, h) {
    super(child);
    this.ideal = [w ?? null, h ?? null];
  }
  fit(pw, ph) {
    return this.child.size(pw ?? this.ideal[0], ph ?? this.ideal[1]);
  }
  place(ctx, x, y, pw, ph, own) {
    this.child.place(ctx, x, y, pw ?? this.ideal[0], ph ?? this.ideal[1], own);
  }
  baseline(name, pw, ph) {
    return this.child.baseline(name, pw ?? this.ideal[0], ph ?? this.ideal[1]);
  }
}

class FixedSize extends Box {
  constructor(child, h = true, v = true) {
    super(child);
    this.h = h;
    this.v = v;
  }
  inner(pw, ph) {
    return [this.h ? null : pw, this.v ? null : ph];
  }
  fit(pw, ph) {
    return this.child.size(...this.inner(pw, ph));
  }
}

class Aspect extends Box {
  constructor(child, ratio) {
    super(child);
    this.ratio = ratio;
  }
  inner(pw, ph) {
    const r = this.ratio;
    if (pw === null && ph === null)
      return [null, null];
    if (pw === null)
      return [ph * r, ph];
    if (ph === null)
      return [pw, pw / r];
    const k = Math.min(pw / r, ph);
    return [k * r, k];
  }
  fit(pw, ph) {
    return this.child.size(...this.inner(pw, ph));
  }
}

class Effect extends View {
  constructor(child, matrixOf) {
    super(child);
    this.matrixOf = matrixOf;
  }
  place(ctx, x, y, pw, ph, own = this.size(pw, ph)) {
    const saved = ctx.t, pixel = 1 / ctx.pixels, near = (v) => Math.floor((v + pixel / 2) / pixel) * pixel, [left, top] = [near(x), near(y)], s = [near(x + own[0]) - left, near(y + own[1]) - top];
    ctx.t = multiply(multiply(saved, [1, 0, 0, 1, left, top]), this.matrixOf(s[0] / 2, s[1] / 2));
    this.child.place(ctx, 0, 0, pw, ph, s);
    ctx.t = saved;
  }
}

class Offset extends Effect {
  constructor(child, dx, dy) {
    super(child);
    this.by = [dx, dy];
  }
  place(ctx, x, y, pw, ph, own) {
    this.child.place(ctx, x + this.by[0], y + this.by[1], pw, ph, own);
  }
}
const UNMOVED = [1, 0, 0, 1, 0, 0];
const multiply = (m, n) => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5]
];
const about = (cx, cy, a, b, c, d) => [a, b, c, d, cx - a * cx - c * cy, cy - b * cx - d * cy];
function rectIn(t, x, y, w, h) {
  x = x + w * 0.5 - w * 0.5;
  y = y + h * 0.5 - h * 0.5;
  if (t === UNMOVED)
    return [x, y, x + w - x, y + h - y];
  const xs = [], ys = [];
  for (const [px, py] of [
    [x, y],
    [x + w, y],
    [x, y + h],
    [x + w, y + h]
  ]) {
    xs.push(t[0] * px + t[2] * py + t[4]);
    ys.push(t[1] * px + t[3] * py + t[5]);
  }
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  return [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0];
}

class Probe extends View {
  size(pw, ph) {
    return this.child.size(pw, ph);
  }
  constructor(child, note, late = false) {
    super(child);
    this.note = note;
    this.late = late;
  }
  place(ctx, x, y, pw, ph, own) {
    const s = own ?? this.size(pw, ph), tell = () => this.note(ctx.log, rectIn(ctx.t, x, y, s[0], s[1]), s, { t: ctx.t, local: [x, y, s[0], s[1]] });
    if (!this.late)
      tell();
    this.child.place(ctx, x, y, pw, ph, own);
    if (this.late)
      tell();
  }
}

class Overlay extends View {
  constructor(child, over, align = ["center", "center"]) {
    super(child);
    this.over = over;
    this.align = align;
  }
  place(ctx, x, y, pw, ph) {
    const s = this.size(pw, ph);
    this.child.place(ctx, x, y, pw, ph);
    this.over.place(ctx, x + s[0] * H[this.align[0]] - this.over.x(this.align[0], s[0], s[1]), y + s[1] * V[this.align[1]] - this.over.y(this.align[1], s[0], s[1]), s[0], s[1]);
  }
}

class Leaf extends View {
  place() {}
  baseline() {
    return null;
  }
}

class Filler extends Leaf {
  constructor(ideal = [10, 10], least = [0, 0]) {
    super();
    this.ideal = ideal;
    this.least = least;
  }
  fit(pw, ph) {
    return [Math.max(pw ?? this.ideal[0], this.least[0]), Math.max(ph ?? this.ideal[1], this.least[1])];
  }
}

class Round extends Leaf {
  constructor() {
    super();
  }
  fit(pw, ph) {
    const side = pw === null ? ph ?? 10 : ph === null ? pw : Math.min(pw, ph);
    return [side, side];
  }
}

class Sized extends Leaf {
  constructor(w, h, base) {
    super();
    this.s = [w, h];
    this.base = base;
  }
  fit() {
    return this.s;
  }
  baseline() {
    return this.base ?? null;
  }
}

class Bar extends Leaf {
  constructor(h, w) {
    super();
    this.h = h;
    this.w = w;
  }
  fit(pw) {
    return [this.w ?? pw ?? 0, this.h];
  }
  baseline(name) {
    return name === "firstTextBaseline" ? 0 : this.h;
  }
}

class SpacerView extends Leaf {
  constructor(axis, least) {
    super();
    this.axis = axis;
    this.least = least;
    this.top = this.bottom = axis === "h" ? [] : [SPACER];
    this.left = this.right = axis === "v" ? [] : [SPACER];
  }
  fit(pw, ph) {
    const along = (p) => p === null ? this.least : Math.max(p, this.least);
    return [this.axis === "v" ? 0 : along(pw), this.axis === "h" ? 0 : along(ph)];
  }
}

class DividerView extends Leaf {
  constructor(axis, thickness) {
    super();
    this.axis = axis;
    this.t = thickness;
  }
  fit(pw, ph) {
    return this.axis === "h" ? [this.t, ph ?? 10] : [pw ?? 10, this.t];
  }
}

class TextView extends Leaf {
  constructor(text, env, profile, scale) {
    super();
    const c = env.textCase;
    if (text.length > MAX_TEXT)
      text = text.slice(0, MAX_TEXT);
    this.text = c === "uppercase" ? capitals(text) : c === "lowercase" ? text.toLowerCase() : text;
    this.env = env;
    this.profile = profile;
    this.scale = scale;
    this.top = this.bottom = [{ text: faceOf(env, profile), pixels: scale }];
  }
  set(pw, ph) {
    const key = pw + "/" + ph, sets = this.sets ??= new Map;
    let t = sets.get(key);
    if (!t) {
      if (sets.size >= 32)
        sets.clear();
      sets.set(key, t = typeset(this.text, this.env, this.profile, pw, ph));
    }
    return t;
  }
  fit(pw, ph) {
    if (pw !== null && pw <= 0 && ph !== null && ph <= 0)
      return [0, 0];
    if (this.text === "")
      return [0, 14];
    return this.answer(pw, ph).size;
  }
  answer(pw, ph) {
    const within = (asked, offer, size) => asked === offer || asked !== null && offer !== null && asked >= Math.min(offer, size) && asked <= Math.max(offer, size), kept = this.answers ??= [];
    for (const old of kept)
      if (within(pw, old.pw, old.size[0]) && within(ph, old.ph, old.size[1]))
        return old;
    const t = this.set(pw, ph), up = (v) => upToPixel(v, this.scale);
    const found = { pw, ph, t, size: [up(t.width), up(t.height)] };
    if (kept.length >= 32)
      kept.shift();
    kept.push(found);
    return found;
  }
  nearAt(t, pw, ph) {
    if (t.truncated || pw === null || pw === 1 / 0)
      return 0;
    const shares = t.lines.length === 1 && /\d/.test(this.text) ? marginsFor(this.text) : MARGINS.slice(0, 1);
    return shares.find((share) => t.width > pw * (1 - share) && this.set(pw * (1 - share), ph).truncated) ?? 0;
  }
  isLow(t, pw) {
    const free = this.set(pw, null);
    return free.face.font.size > t.face.font.size || free.lines.length > t.lines.length;
  }
  place(ctx, x, y, pw, ph) {
    if (this.text === "" || this.env.hidden)
      return;
    const { t } = this.answer(pw, ph), own = this.size(pw, ph), side = this.env.textAlign === "center" ? 0.5 : this.env.textAlign === "trailing" ? 1 : 0;
    const lines = t.lines.map((line, i) => ({
      x: x + (t.width - line.ink) * side,
      y: y + i * (t.pitch + t.gap) + t.face.ascent,
      width: line.ink,
      text: t.cells.slice(line.from, line.end).map((cell) => cell.c).join("") + (line.dots ? "…" : line.hyphen ? "-" : "")
    }));
    ctx.log.paint.push({
      op: "text",
      path: this.path,
      t: ctx.t,
      local: [x, y, own[0], own[1]],
      lines,
      font: t.face.font,
      style: this.env.color,
      opacity: this.env.opacity ?? 1,
      tracking: this.env.tracking ?? 0,
      lineGap: this.env.lineGap ?? 0,
      truncated: t.truncated,
      split: t.lines.some((line) => line.split),
      unsure: t.cells.filter((cell) => {
        const data = t.face.fontNamed(cell.font)?.family.data;
        return (cell.font === UNKNOWN || data?.isRough) && /\p{L}/u.test(cell.c);
      }).map((cell) => cell.c),
      full: t.scale < 1 ? t.face.font.size / t.scale : t.face.font.size,
      near: this.nearAt(t, pw, ph),
      isLow: (t.truncated || t.scale < 1) && ph !== null && ph !== 1 / 0 && this.isLow(t, pw),
      fx: this.env.fx,
      strike: this.env.strike
    });
  }
  baseline(name, pw, ph) {
    const near = (v) => nearPixel(v, this.scale);
    if (this.text === "")
      return near(11);
    const { t } = this.answer(pw, ph);
    const first = near(t.face.ascent);
    if (name === "firstTextBaseline" || t.lines.length < 2)
      return first;
    return Math.ceil((first + (t.lines.length - 1) * (t.pitch + t.gap)) * this.scale - 0.001) * (1 / this.scale);
  }
}
function defaultGap(a, b, axis, profile) {
  const table = profile.spacing ?? {}, plain = table.default ?? 8, upper = axis === "h" ? a.right : a.bottom, lower = axis === "h" ? b.left : b.top;
  const step = (edge) => edge.text.lineHeight + edge.text.font.gap, texts = lower.filter((edge) => edge.text), longest = Math.max(...texts.map(step)), counting = texts.find((edge) => step(edge) === longest);
  const asked = [];
  for (const above of upper)
    for (const below of lower)
      if ((above.text || below.text) && !above.spacer && !below.spacer && !(above.text && below.text && below !== counting))
        asked.push(textGap(above, below));
  return asked.length ? Math.max(...asked) : [...upper, ...lower].some((edge) => edge.spacer) ? 0 : plain;
}
function textGap(above, below) {
  const { text: face, pixels } = below.text ? below : above, up = (length) => upToPixel(length, pixels);
  if (above.text && below.text)
    return up(face.font.gap);
  const high = face.bareAscent + face.descent + face.leading;
  return high + up(high * 0.1) - (above.text ? face.capHeight : face.bareAscent);
}
const edgesOf = (views, side) => views.length ? [...new Set(views.flatMap((view) => view[side]))] : [EMPTY];
function rankOf(view) {
  let v = view;
  while (v instanceof Probe || v instanceof Effect)
    v = v.child;
  return isIdle(v) ? -1 / 0 : view.priority;
}
function isIdle(view) {
  let v = view;
  while (v instanceof Probe || v instanceof Effect)
    v = v.child;
  return v instanceof SpacerView || (v instanceof Stack || v instanceof ZStackView) && !v.children.length || v instanceof GridView && !v.rows.length;
}

class Stack extends View {
  constructor(axis, children, spacing, align, profile) {
    super(undefined);
    this.axis = axis;
    this.children = children;
    this.spacing = spacing;
    this.align = align;
    this.profile = profile;
    this.plans = new Memo;
    const isH = axis === "h", first = children.slice(0, 1), last = children.slice(-1);
    this.top = edgesOf(isH ? children : first, "top");
    this.bottom = edgesOf(isH ? children : last, "bottom");
    this.left = edgesOf(isH ? first : children, "left");
    this.right = edgesOf(isH ? last : children, "right");
  }
  gaps() {
    return this.gapList ??= this.children.slice(1).map((b, i) => this.spacing ?? defaultGap(this.children[i], b, this.axis, this.profile));
  }
  plan(pw, ph) {
    let plan = this.plans.get(pw, ph);
    if (plan)
      return plan;
    const isH = this.axis === "h", kids = this.children, n = kids.length;
    const major = isH ? pw : ph, minor = isH ? ph : pw;
    const ask = (kid, m) => isH ? kid.size(m, minor) : kid.size(minor, m);
    const along = (s) => isH ? s[0] : s[1];
    const gaps = this.gaps(), gapSum = gaps.reduce((a, b) => a + b, 0);
    const offers = new Array(n).fill(null);
    if (major !== null && n === 1)
      offers[0] = Math.max(major, 0);
    else if (major !== null) {
      const least = kids.map((kid) => along(ask(kid, 0)));
      const flex = kids.map((kid, i) => {
        const most = along(ask(kid, 1 / 0));
        return most === 1 / 0 ? 1 / 0 : Math.max(most - least[i], 0);
      });
      const ranks = kids.map(rankOf), levels = [...new Set(ranks)].sort((a, b) => b - a);
      let left = major - gapSum - kids.reduce((sum, _, i) => sum + (ranks[i] === levels[0] ? 0 : least[i]), 0);
      levels.forEach((level, at) => {
        if (at > 0)
          left += kids.reduce((sum, _, i) => sum + (ranks[i] === level ? least[i] : 0), 0);
        const group = kids.map((_, i) => i).filter((i) => ranks[i] === level).sort((i, j) => flex[i] !== flex[j] ? flex[i] < flex[j] ? -1 : 1 : flex[i] === 1 / 0 && least[i] !== least[j] ? least[j] - least[i] : i - j);
        group.forEach((i, done) => {
          const offer = left === 1 / 0 ? 1 / 0 : Math.max(left / (group.length - done), 0);
          offers[i] = offer;
          const took = along(ask(kids[i], offer));
          if (left !== 1 / 0)
            left -= took;
        });
      });
    }
    const sizes = kids.map((kid, i) => ask(kid, offers[i]));
    const proposals = kids.map((_, i) => isH ? [offers[i], minor] : [minor, offers[i]]);
    const across = (s) => isH ? s[1] : s[0];
    const endless = sizes.some((s) => across(s) === 1 / 0);
    const guides = kids.map((kid, i) => endless ? 0 : isH ? kid.y(this.align, ...proposals[i]) : kid.x(this.align, ...proposals[i]));
    let before = Math.max(0, ...guides), after = before + Math.max(0, ...sizes.map((s, i) => across(s) - guides[i]));
    if (isH && minor === 1 / 0 && !(this.align in V)) {
      let above = 0, below = 0;
      kids.forEach((kid, i) => {
        if (this.leavesOut(kid, proposals[i]))
          return;
        const h = across(sizes[i]), line = kid.baseline(this.align, ...proposals[i]) ?? h;
        if (h === 1 / 0 || line === 1 / 0)
          above = 1 / 0;
        else if (Number.isFinite(line))
          [above, below] = [Math.max(above, line), Math.max(below, h - line)];
      });
      before = 0;
      after = above + below;
    }
    let at = 0;
    const origins = kids.map((_, i) => {
      const o = isH ? [at, before - guides[i]] : [before - guides[i], at];
      at += along(sizes[i]);
      at += gaps[i] ?? 0;
      return o;
    });
    plan = { size: isH ? [at, after] : [after, at], origins, proposals };
    this.plans.set(pw, ph, plan);
    return plan;
  }
  fit(pw, ph) {
    return this.plan(pw, ph).size;
  }
  placed(pw, ph) {
    const plan = this.plan(pw, ph);
    if (this.axis === "h")
      return ph === null ? this.plan(pw, plan.size[1]) : plan;
    return pw === null ? this.plan(plan.size[0], ph) : plan;
  }
  place(ctx, x, y, pw, ph) {
    const plan = this.placed(pw, ph);
    const isH = this.axis === "h", gaps = this.gaps();
    let at = isH ? x : y;
    this.children.forEach((kid, i) => {
      kid.place(ctx, isH ? at : x + plan.origins[i][0], isH ? y + plan.origins[i][1] : at, ...plan.proposals[i]);
      at += kid.size(...plan.proposals[i])[isH ? 0 : 1];
      at += gaps[i] ?? 0;
    });
  }
  baseline(name, pw, ph) {
    const plan = this.placed(pw, ph);
    if (this.axis !== "h" || ph !== 1 / 0)
      return baselineOf(this.children, plan, name);
    const isFirst = name === "firstTextBaseline", lines = this.children.map((kid, i) => kid.y(this.align, ...plan.proposals[i]));
    let found = isFirst ? 1 / 0 : -1 / 0, any = false;
    this.children.forEach((kid, i) => {
      const b = kid.baseline(name, ...plan.proposals[i]);
      if (b === null)
        return;
      any = true;
      if (b === -1 / 0 && !(bare(kid) instanceof Stack))
        return;
      const d = b - lines[i];
      if (!Number.isNaN(d))
        found = isFirst ? Math.min(found, d) : Math.max(found, d);
    });
    return !any ? null : Math.abs(found) === 1 / 0 ? found : Math.max(0, ...lines.filter((c) => !Number.isNaN(c))) + found;
  }
  leavesOut(kid, proposal) {
    const v = bare(kid);
    if (!(v instanceof Stack))
      return false;
    const line = v.baseline(this.align, ...proposal);
    return line === -1 / 0 || Number.isNaN(line);
  }
}
function bare(view) {
  let v = view;
  while (v instanceof Probe || v instanceof Effect || v.constructor === View && !v.isRanked)
    v = v.child;
  return v;
}
function baselineOf(children, plan, name) {
  let found = null;
  children.forEach((kid, i) => {
    const b = kid.baseline(name, ...plan.proposals[i]);
    if (b === null)
      return;
    const y = b + plan.origins[i][1];
    found = found === null ? y : name === "firstTextBaseline" ? y < found ? y : found : y >= found ? y : found;
  });
  return found;
}

class ZStackView extends View {
  constructor(children, align) {
    super(undefined);
    this.children = children;
    this.align = align;
    this.plans = new Memo;
    const rank = (child) => isIdle(child) ? -1 / 0 : child.priority, most = Math.max(...children.map(rank)), part = children.filter((child) => rank(child) === most);
    for (const side of ["top", "bottom", "left", "right"])
      this[side] = edgesOf(part, side);
  }
  plan(pw, ph) {
    let plan = this.plans.get(pw, ph);
    if (plan)
      return plan;
    const kids = this.children;
    let [l, t, r, b] = kids.length ? [1 / 0, 1 / 0, -1 / 0, -1 / 0] : [0, 0, 0, 0];
    const ranks = kids.map(rankOf), top = Math.max(...ranks);
    for (const kid of kids.filter((_, i) => ranks[i] === top)) {
      const s = kid.size(pw, ph), gx = s[0] === 1 / 0 ? 0 : kid.x(this.align[0], pw, ph), gy = s[1] === 1 / 0 ? 0 : kid.y(this.align[1], pw, ph);
      l = Math.min(l, -gx);
      t = Math.min(t, -gy);
      r = Math.max(r, s[0] - gx);
      b = Math.max(b, s[1] - gy);
    }
    const size = [r - l, b - t], proposals = kids.map(() => [pw, ph]), origins = kids.map((kid, i) => [-l - kid.x(this.align[0], ...proposals[i]), -t - kid.y(this.align[1], ...proposals[i])]);
    plan = { size, proposals, origins };
    this.plans.set(pw, ph, plan);
    return plan;
  }
  fit(pw, ph) {
    return this.plan(pw, ph).size;
  }
  place(ctx, x, y, pw, ph, own = this.size(pw, ph)) {
    const plan = this.plan(...own);
    this.children.forEach((kid, i) => kid.place(ctx, x + plan.origins[i][0], y + plan.origins[i][1], ...plan.proposals[i]));
  }
  baseline(name, pw, ph) {
    const b = baselineOf(this.children, this.plan(...this.size(pw, ph)), name);
    return Number.isNaN(b) || b === -1 / 0 ? null : b;
  }
}
const ENDLESS = 2 ** 20;
const bend = (view, wide = true, tall = true) => {
  const most = view.size(1 / 0, 1 / 0), least = view.size(0, 0), sides = [wide ? 0 : -1, tall ? 1 : -1].filter((side) => side >= 0), all = sides.every((side) => most[side] >= ENDLESS);
  return Math.round(sides.reduce((sum, side) => sum + (most[side] >= ENDLESS ? ENDLESS - (all ? least[side] : 0) : most[side] - least[side]), 0) * 1000) / 1000;
};

class GridView extends View {
  constructor(rows, align, hGap, vGap, profile) {
    super(undefined);
    this.rows = rows;
    this.align = align;
    this.plans = new Memo;
    const viewsOf = (row) => row.cells ?? [row.whole], edges = (row, side) => edgesOf(row ? viewsOf(row) : [], side);
    this.top = edges(rows[0], "top");
    this.bottom = edges(rows[rows.length - 1], "bottom");
    const spanOf = (row) => row.whole ? 1 : row.cells.reduce((sum, view) => sum + view.columns, 0), count = Math.max(1, ...rows.map(spanOf));
    this.left = edgesOf(rows.map((row) => viewsOf(row)[0]), "left");
    this.right = edgesOf(rows.filter((row) => row.whole || spanOf(row) === count).map((row) => viewsOf(row).at(-1)), "right");
    this.across = count;
    this.cells = rows.flatMap((row, r) => {
      if (row.whole)
        return [{ view: row.whole, r, c: 0, n: count }];
      let c = 0;
      return row.cells.map((view) => {
        const cell = { view, r, c, n: view.columns };
        c += cell.n;
        return cell;
      });
    });
    const cells = this.cells, meet = (a, b) => a.c < b.c + b.n && b.c < a.c + a.n, widest = (pairs, axis) => Math.max(0, ...pairs.map(([a, b]) => defaultGap(a.view, b.view, axis, profile)));
    this.hGaps = Array.from({ length: count - 1 }, (_, c) => hGap ?? widest(cells.flatMap((a) => a.c + a.n - 1 === c ? cells.filter((b) => b.r === a.r && b.c === c + 1).map((b) => [a, b]) : []), "h"));
    this.vGaps = Array.from({ length: Math.max(rows.length - 1, 0) }, (_, r) => vGap ?? widest(cells.flatMap((a) => a.r === r ? cells.filter((b) => b.r === r + 1 && meet(a, b)).map((b) => [a, b]) : []), "v"));
  }
  lengths(pw, ph) {
    const { cells, across: n, hGaps, vGaps } = this, m = this.rows.length, sum = (list) => list.reduce((a, b) => a + b, 0), gapsIn = (cell) => sum(hGaps.slice(cell.c, cell.c + cell.n - 1)), limited = (total) => total !== null && total !== 1 / 0, isWhole = (cell) => n > 1 && cell.n === n, widths = new Array(n).fill(0), heights = new Array(m).fill(0), credit = new Array(n).fill(0), sizes = new Map, offers = new Map, lacks = new Map, meet = (a, b) => a.c < b.c + b.n && b.c < a.c + a.n;
    let leftX = limited(pw) ? pw - sum(hGaps) : 0, leftY = limited(ph) ? ph - sum(vGaps) : 0;
    const settled = () => {
      const out = [...widths], added = [];
      for (const cell of sizes.keys()) {
        const more = lacks.get(cell);
        if (!(more > 0))
          continue;
        const over = Array.from({ length: cell.n }, (_, i) => cell.c + i);
        const none = over.filter((c) => widths[c] + sum(added.filter(([other]) => !isWhole(other)).map(([, much]) => much[c])) === 0), to = none.length ? none : over, much = new Array(n).fill(0);
        for (const c of to) {
          out[c] += more / to.length;
          much[c] = more / to.length;
        }
        added.push([cell, much]);
      }
      return out;
    };
    const rank = (cell) => rankOf(cell.view);
    const turnOf = (cell) => bend(cell.view, pw !== null, ph !== null);
    [...new Set(cells.map(rank))].sort((a, b) => b - a).forEach((now, at) => {
      const level = cells.filter((cell) => rank(cell) === now);
      const parts = level.map((cell) => ({ cell, c: isWhole(cell) ? null : cell.c, turn: turnOf(cell) }));
      const waitX = new Array(n).fill(0), waitY = new Array(m).fill(0), nowX = new Array(n).fill(0), nowY = new Array(m).fill(0), shutX = new Array(n).fill(false), inRow = new Array(m).fill(0), inColumn = new Array(n).fill(0);
      for (const { cell, c } of parts) {
        if (c !== null)
          for (let k = c;k < c + cell.n; k++)
            waitX[k]++;
        waitY[cell.r]++;
      }
      for (const cell of level) {
        inRow[cell.r] += cell.n;
        for (let c = cell.c;c < cell.c + cell.n; c++)
          inColumn[c]++;
      }
      const sharesX = Math.max(1, ...inRow), sharesY = Math.max(1, ...inColumn), roomX = leftX + sum(hGaps), bare = (c) => !at && n > 1 && !cells.some((cell) => !isWhole(cell) && cell.c <= c && c < cell.c + cell.n), linesX = waitX.filter((wait, c) => wait || bare(c)).length, linesY = waitY.filter((wait) => wait).length;
      let nextX = leftX / sharesX, nextY = leftY / sharesY, doneX = 0, doneY = 0;
      let twice = 0;
      const shut = (c, offer) => {
        const own = Math.max(nowX[c], widths[c]);
        let took = own;
        shutX[c] = true;
        for (const [cell, lack] of lacks) {
          if (!(lack > 0) || !meet(cell, { c, n: 1 }))
            continue;
          const more = took === own ? Math.max(lack, offer - own) : lack;
          took += more;
          let open = 0;
          for (let k = cell.c;k < cell.c + cell.n; k++)
            if (!shutX[k]) {
              credit[k] += more;
              open++;
            }
          twice += more * Math.max(open - 1, 0);
        }
        if (bare(c))
          took = Math.max(took, offer);
        nextX += (nextX - (took - credit[c])) / Math.max(linesX - ++doneX, 1);
      };
      if (limited(pw)) {
        const first = Math.max(nextX, 0);
        for (let c = 0;c < n; c++)
          if (bare(c))
            shut(c, first);
      }
      for (const turn of [...new Set(parts.map((part) => part.turn))].sort((a, b) => a - b)) {
        const group = parts.filter((part) => part.turn === turn), shareX = nextX, shareY = nextY, wide = (c) => limited(pw) ? Math.max(credit[c] + shareX, 0) : pw, tall = (r) => limited(ph) ? Math.max(shareY, nowY[r], heights[r], 0) : ph;
        for (const { cell, c } of group) {
          if (c !== null)
            waitX[c]--;
          waitY[cell.r]--;
          let w = cell.n === 1 && limited(pw) ? Math.max(wide(cell.c), nowX[cell.c], widths[cell.c]) : wide(cell.c);
          if (isWhole(cell) && limited(pw))
            w = roomX + twice;
          else if (limited(pw))
            for (let k = cell.c + 1;k < cell.c + cell.n; k++)
              w += wide(k) + hGaps[k - 1];
          if (cell.n > 1 && limited(pw)) {
            let has = gapsIn(cell);
            for (let k = cell.c;k < cell.c + cell.n; k++)
              has += Math.max(widths[k], nowX[k]);
            w = Math.max(w, has);
          }
          const size = cell.view.size(w, tall(cell.r));
          offers.set(cell, [w, tall(cell.r)]);
          if (cell.n > 1) {
            let has = gapsIn(cell);
            for (let k = cell.c;k < cell.c + cell.n; k++)
              has += Math.max(widths[k], nowX[k]);
            const lack = Math.max(size[0] - has - sum([...lacks].filter(([other]) => meet(other, cell)).map(([, much]) => much)), 0), twin = [...lacks.keys()].find((other) => other.c === cell.c && other.n === cell.n && lacks.get(other) > 0);
            lacks.set(twin ?? cell, (lacks.get(twin) ?? 0) + lack);
          } else {
            let grown = size[0] - Math.max(widths[cell.c], nowX[cell.c]);
            for (const [other, lack] of lacks) {
              if (!(grown > 0) || !meet(other, cell))
                continue;
              lacks.set(other, Math.max(lack - grown, 0));
              grown -= lack;
            }
          }
          sizes.set(cell, size);
          if (cell.n === 1)
            nowX[cell.c] = Math.max(nowX[cell.c], size[0]);
          nowY[cell.r] = Math.max(nowY[cell.r], size[1]);
        }
        if (limited(pw)) {
          const closing = [...new Set(group.map((part) => part.c))].filter((c) => c !== null && !waitX[c] && !shutX[c]).sort((a, b) => a - b);
          for (const c of closing)
            shut(c, Math.max(credit[c] + nextX, 0));
        }
        if (limited(ph)) {
          for (const r of new Set(group.map((part) => part.cell.r)))
            if (!waitY[r]) {
              nextY += (nextY - Math.max(nowY[r], heights[r])) / Math.max(linesY - ++doneY, 1);
            }
        }
      }
      for (let c = 0;c < n; c++)
        widths[c] = Math.max(widths[c], nowX[c]);
      for (let r = 0;r < m; r++)
        heights[r] = Math.max(heights[r], nowY[r]);
      if (limited(pw))
        leftX = pw - sum(hGaps) - sum(settled());
      if (limited(ph))
        leftY = ph - sum(vGaps) - sum(heights);
      credit.fill(0);
    });
    return [settled(), heights, sizes, offers];
  }
  plan(pw, ph) {
    let plan = this.plans.get(pw, ph);
    if (plan)
      return plan;
    const { cells, hGaps, vGaps } = this, sum = (list) => list.reduce((a, b) => a + b, 0), [widths, heights, sizes, offers] = this.lengths(pw, ph), spanned = (cell) => sum(widths.slice(cell.c, cell.c + cell.n)) + sum(hGaps.slice(cell.c, cell.c + cell.n - 1)), before = (list, gaps, n) => list.slice(0, n).reduce((at, length, i) => at + length + (gaps[i] ?? 0), 0);
    const placed = cells.map((cell) => {
      const room = [spanned(cell), heights[cell.r]], had = sizes.get(cell), same = Math.abs(had[0] - room[0]) < 0.000000001 && Math.abs(had[1] - room[1]) < 0.000000001, offer = same ? offers.get(cell) : room, s = cell.view.size(...offer);
      return [
        cell.view,
        before(widths, hGaps, cell.c) + (room[0] - s[0]) * H[this.align[0]],
        before(heights, vGaps, cell.r) + (room[1] - s[1]) * V[this.align[1]],
        offer
      ];
    });
    plan = { size: cells.length ? [before(widths, hGaps, widths.length), before(heights, vGaps, heights.length)] : [0, 0], placed };
    this.plans.set(pw, ph, plan);
    return plan;
  }
  fit(pw, ph) {
    return this.plan(pw, ph).size;
  }
  place(ctx, x, y, pw, ph) {
    for (const [view, dx, dy, offer] of this.plan(pw, ph).placed)
      view.place(ctx, x + dx, y + dy, ...offer);
  }
  baseline(name, pw, ph) {
    const { placed } = this.plan(pw, ph);
    return baselineOf(placed.map((cell) => cell[0]), { proposals: placed.map((cell) => cell[3]), origins: placed.map((cell) => [cell[1], cell[2]]) }, name);
  }
}

class ClearOfCorner extends View {
  constructor(child, room, side) {
    super(child);
    this.room = room;
    this.side = side;
  }
  narrowed(pw, ph) {
    if (pw === null || !Number.isFinite(pw) || !(pw > this.room * 2))
      return null;
    const own = this.child.size(pw, ph)[0];
    const reach = this.side === "leading" ? own : this.side === "trailing" ? pw : (pw + own) / 2;
    return reach > pw - this.room + 0.5 ? this.child.size(pw - this.room, ph) : null;
  }
  fit(pw, ph) {
    const s = this.narrowed(pw, ph);
    return s ? [pw, s[1]] : this.child.size(pw, ph);
  }
  place(ctx, x, y, pw, ph) {
    const bounds = this.size(pw, ph), s = this.narrowed(pw, ph);
    if (!s)
      return this.child.place(ctx, x, y, bounds[0], bounds[1]);
    const free = bounds[0] - this.room - s[0];
    this.child.place(ctx, x + (this.side === "leading" ? 0 : this.side === "trailing" ? free : free / 2), y, bounds[0] - this.room, bounds[1]);
  }
  baseline() {
    return null;
  }
}

export class Zoom extends View {
  constructor(child, k, room) {
    super(child);
    this.k = k;
    this.room = room;
  }
  fit(pw, ph) {
    const s = this.child.size((pw ?? this.room[0]) / this.k, (ph ?? this.room[1]) / this.k);
    let h = s[1] * this.k;
    const slack = this.room[1] > 0 ? M.tolerance : 0.5;
    if (ph === null && h <= this.room[1] + slack)
      h = Math.min(h, this.room[1]) - 0.01;
    if (ph === null && this.room[0] > 0 && s[0] * this.k > this.room[0] + slack)
      h = Math.max(h, this.room[1] + 1);
    return [s[0] * this.k, h];
  }
  place(ctx, x, y, pw, ph) {
    const b = this.size(pw, ph), p = [b[0] / this.k, b[1] / this.k], s = this.child.size(...p);
    this.child.place(ctx, x + b[0] / 2 - s[0] / 2, y + b[1] / 2 - s[1] / 2, ...p);
  }
  baseline(name, pw, ph) {
    const b = this.size(pw, ph), p = [b[0] / this.k, b[1] / this.k], line = this.child.baseline(name, ...p);
    return line === null ? null : line + b[1] / 2 - this.child.size(...p)[1] / 2;
  }
}
function insetsOf(v) {
  if (v === undefined)
    return;
  const n = dbl(v);
  if (n !== undefined)
    return { top: n, leading: n, bottom: n, trailing: n };
  if (!isObject(v))
    return;
  const h = dbl(v.horizontal) ?? 0, vert = dbl(v.vertical) ?? 0;
  return { top: dbl(v.top) ?? vert, leading: dbl(v.leading) ?? h, bottom: dbl(v.bottom) ?? vert, trailing: dbl(v.trailing) ?? h };
}
const intOf = (v) => Math.abs(dbl(v)) < 1e9 ? Math.trunc(dbl(v)) : undefined;
function isPaint(v) {
  const stops = isObject(v) ? [v.linear, v.radial, v.angular, v.mesh].find(Array.isArray) : undefined;
  return stops ? stops.some((stop) => color(stop, "light")) : v !== undefined && v !== null && color(v, "light") !== undefined;
}
const faded = (ink, opacity) => color(ink, "light") ? { color: ink, opacity } : { light: "#3C3C432E", dark: "#EBEBF529" };
const hasBorder = (p) => isObject(p.border) && isPaint(p.border.color);
const isFilled = (p) => isPaint(p.background) || hasBorder(p);
const hasText = (node) => ["Text", "Chart", "Gauge"].includes(node.type) || node.children.some(hasText);
const CHART_PROPS = ["data", "domain", "goal", "mark", "split", "highlight", "fill", "smooth", "lineWidth", "barWidth", "barRadius", "legend", "axisColor"];
const maxLength = (v) => str(v) === "infinity" ? 1 / 0 : dbl(v);
const horizontal = (s) => s === "leading" || s === "trailing" ? s : "center";
const vertical = (s) => s === "top" || s === "bottom" || s === "lastTextBaseline" ? s : s === "firstTextBaseline" || s === "baseline" ? "firstTextBaseline" : "center";
const alignment = (s) => typeof s === "string" && Object.prototype.hasOwnProperty.call(ALIGNMENTS, s) ? ALIGNMENTS[s] : undefined;
const rowsOf = (node) => node.children[0]?.type === "Header" ? node.children.slice(1) : node.children;
const WEIGHTS = new Set(["ultraLight", "thin", "light", "regular", "medium", "semibold", "bold", "heavy", "black"]);
const BOLD = new Set(["semibold", "bold", "heavy", "black"]);
const one = (views, make = (list) => new ZStackView(list, ["center", "center"])) => views.length === 1 ? views[0] : make(views);

class Builder {
  constructor(options) {
    Object.assign(this, options);
  }
  build(node, env, path = "0", depth = 0) {
    const p = node.props;
    if (bool(p.__gone) === true)
      return [];
    const has = Object.keys(p).length > 0, isControl = CONTROLS.has(node.type);
    let out = has && bool(p.hidden) === true && node.type !== "Button" ? { ...env, hidden: true, unseen: true } : env;
    const dim = (shareOf(p.opacity) ?? 1) * (bool(p.hidden) === true && node.type === "Button" && !p.__dimmed ? 0.3 : 1);
    if (dim !== 1)
      out = { ...out, opacity: (out.opacity ?? 1) * dim };
    if (bool(p.hidden) === true && node.type === "Button")
      out = { ...out, isDimmed: true };
    if (p.tint !== undefined)
      out = { ...out, tint: p.tint };
    const fades = env.isFaded === true || dim !== 1 && shareOf(p.opacity) !== undefined && !hasText(node), handsDown = node.type === "Group" || node.type === "GridRow", isWhole = fades && !handsDown && (node.children.length > 0 || isFilled(p));
    if (fades)
      out = { ...out, isFaded: handsDown };
    if (isObject(p.shadow) || dbl(p.blur) !== undefined || isWhole)
      out = { ...out, fx: [...out.fx ?? [], { shadow: p.shadow, blur: dbl(p.blur), opacity: out.opacity ?? 1, isWhole }] };
    const own = has ? this.innerEnv(node, out) : out;
    let views = this.base(node, own, path, depth);
    if (!isControl)
      views = views.map((v) => this.inner(node, v, own, path));
    const isMark = node.children.length === 0 && node.type !== "Spacer" || isFilled(p);
    views = views.map((v) => new Probe(v, (log, frame, _, where) => {
      (log.frames[path] ??= {}).box = where.t === UNMOVED ? where.local : frame;
      if (!isMark || out.hidden || !(frame[2] > 0.5 && frame[3] > 0.5))
        return;
      log.marks[path] = frame;
      const part = own.listPart;
      if (!part)
        return;
      const starts = log.starts[part.list] ??= { header: null, rows: {} };
      if (part.row === null)
        starts.header = Math.min(starts.header ?? 1 / 0, frame[0]);
      else
        starts.rows[part.row] = Math.min(starts.rows[part.row] ?? 1 / 0, frame[0]);
    }));
    if (has)
      views = views.map((v) => new Probe(this.outer(node, v, path, out), (log, frame, _, where) => {
        (log.frames[path] ??= {}).out = where.t === UNMOVED ? where.local : frame;
      }));
    return views;
  }
  kids(node, env, path, depth) {
    return node.children.flatMap((child, i) => this.build(child, env, path + "." + i, depth + 1));
  }
  innerEnv(node, env) {
    const p = node.props, e = { ...env };
    if (p.font !== undefined) {
      if (typeof p.font === "number")
        e.font = { size: Math.max(dbl(p.font) ?? 0, SWIFT.Modifiers.minimumFontSize) };
      else if (STYLE_NAMES.includes(str(p.font)))
        e.font = { style: str(p.font) };
    }
    if (WEIGHTS.has(str(p.weight)))
      e.weight = str(p.weight);
    if (["rounded", "serif", "monospaced", "default"].includes(str(p.design)))
      e.design = str(p.design);
    if (["compressed", "condensed", "expanded", "standard"].includes(str(p.fontWidth)))
      e.fontWidth = str(p.fontWidth);
    if (dbl(p.tracking) !== undefined)
      e.tracking = dbl(p.tracking);
    if (dbl(p.lineGap) !== undefined)
      e.lineGap = held(dbl(p.lineGap), 0, 12);
    if (str(p.textCase) !== undefined)
      e.textCase = str(p.textCase);
    if (bool(p.italic) === true)
      e.italic = true;
    if (bool(p.monospacedDigit) === true)
      e.monoDigit = true;
    const isItalic = bool(p.italic) === true, set = (name, key) => str(p[name]) !== undefined && e[key] === str(p[name]) ? e[key] : undefined, mods = modsOf(set("weight", "weight"), isItalic ? e.design : set("design", "design"), set("fontWidth", "fontWidth"), isItalic, bool(p.monospacedDigit));
    if (mods.length || !e.mods)
      e.mods = [...env.mods ?? [], ...mods];
    if (intOf(p.lineLimit) !== undefined)
      e.lineLimit = Math.max(intOf(p.lineLimit), 1);
    if (dbl(p.minScale) !== undefined)
      e.minScale = dbl(p.minScale) > 0 ? dbl(p.minScale) : 1;
    if (bool(p.fixedSize) === true)
      e.hugs = true;
    if (isPaint(p.color) && node.type !== "Dots")
      e.color = p.color;
    if (str(p.textAlign) !== undefined)
      e.textAlign = str(p.textAlign);
    return e;
  }
  text(string, env, path) {
    const more = path !== undefined && path === this.wider?.path ? { ...env, tracking: (env.tracking ?? 0) + this.wider.tracking } : env, v = new TextView(this.hide?.(string) ?? string, more, this.profile, this.scale);
    v.path = path;
    return v;
  }
  widthOf = (text, { size, weight, design }) => typeset(text.slice(0, MAX_TEXT), { font: { size, weight, design } }, this.profile, null, null).width;
  painted(view, env, op, late = false) {
    if (env.hidden)
      return view;
    return new Probe(view, (log, _, __, { t, local: [x, y, w, h] }) => {
      const local = [Math.round(x * 1024) / 1024, Math.round(y * 1024) / 1024, w, h];
      log.paint.push({ ...op, t, local, opacity: env.opacity ?? 1, fx: env.fx, isDimmed: env.isDimmed });
    }, late);
  }
  square(side, size) {
    return new Sized(side, side, (side + faceOf({ font: { size } }, this.profile).capHeight) / 2);
  }
  icon(p, env, path) {
    const { size, asked: weight } = resolveFont(env, this.profile);
    return this.painted(this.square(size * M.iconSide, size), env, {
      op: "symbol",
      name: str(p.name) ?? "placeholder",
      isPart: str(p.name) === undefined,
      look: p.style || undefined,
      fill: isPaint(p.fill) ? p.fill : undefined,
      style: env.color,
      size,
      weight,
      isBold: BOLD.has(env.weight),
      path
    });
  }
  base(node, env, path, depth) {
    if (depth > MAX_DEPTH)
      return [];
    if (env.gridRows && node.type !== "Group" && node.type !== "GridRow")
      env = { ...env, gridRows: false };
    const p = node.props, num = (key) => dbl(p[key]), c = this.profile.controls ?? {};
    const kids = (axis) => this.kids(node, { ...env, axis, gridRows: false }, path, depth);
    switch (node.type) {
      case "VStack":
        return [new Stack("v", kids("v"), num("spacing"), horizontal(str(p.align)), this.profile)];
      case "HStack":
        return [
          new Stack("h", [...kids("h"), ...bool(p.__packed) === true ? [new SpacerView("h", 0)] : []], num("spacing"), vertical(str(p.align)), this.profile)
        ];
      case "Header":
        return [
          new Stack("h", [
            ...kids("h"),
            ...this.turner(env.turner, { ...env, axis: "h" }),
            ...bool(p.__packed) === true ? [new SpacerView("h", 0)] : []
          ], num("spacing"), vertical(str(p.align)), this.profile)
        ];
      case "ZStack":
        return [new ZStackView(kids(null), alignment(str(p.align)) ?? ["center", "center"])];
      case "Grid": {
        const rows = [];
        for (const view of this.kids(node, { ...env, axis: null, gridRows: true }, path, depth)) {
          if (!view.row)
            rows.push({ whole: view });
          else if (rows.length && rows[rows.length - 1].mark === view.row)
            rows[rows.length - 1].cells.push(view);
          else
            rows.push({ mark: view.row, cells: [view] });
        }
        return [
          new GridView(rows, alignment(str(p.align)) ?? ALIGNMENTS.center, num("hSpacing") ?? num("spacing"), num("vSpacing") ?? num("spacing"), this.profile)
        ];
      }
      case "GridRow": {
        if (!env.gridRows)
          return this.kids(node, env, path, depth);
        const mark = {};
        return this.kids(node, { ...env, gridRows: false }, path, depth).map((view) => Object.assign(view, { row: mark }));
      }
      case "Group":
        return this.kids(node, env, path, depth);
      case "Spacer":
        return [new SpacerView(env.axis, num("minLength") ?? c.spacerMin ?? 8)];
      case "Divider":
        return [
          this.painted(new DividerView(env.axis, c.divider?.[String(this.scale)] ?? 1 / this.scale), env, {
            op: "fill",
            shape: "rect",
            style: { light: "#3C3C434A", dark: "#54545899" },
            path
          })
        ];
      case "Text":
        return [this.textNode(node, env, path)];
      case "Icon":
        return [this.icon(p, env, path)];
      case "Image":
        return [this.painted(new Filler, env, { op: "fill", shape: "rect", style: faded(env.color, 0.18), isPicture: true, drawing: p.drawing, path })];
      case "Rectangle":
      case "RoundedRectangle":
      case "Capsule":
      case "Circle":
      case "Ellipse":
      case "Path": {
        const isRound = node.type === "Circle" || node.type === "Capsule" && num("width") !== undefined && num("width") === num("height"), shape = isRound ? "circle" : { Rectangle: "rect", Capsule: "capsule", Ellipse: "ellipse", Path: "path" }[node.type] ?? (str(p.radius) === "concentric" ? "concentric" : "rrect");
        const trim = Array.isArray(p.trim) && p.trim.length === 2 && p.trim.every((x) => dbl(x) !== undefined) ? p.trim.map(dbl) : undefined;
        const op = trim || isPaint(p.stroke) ? { op: "stroke", trim, lineWidth: held(num("lineWidth") ?? (trim ? 6 : 1), 0, 200), dash: p.dash, cap: p.lineCap } : { op: "fill" };
        return [
          this.painted(isRound && !env.unseen ? new Round : new Filler, env, {
            ...op,
            style: isPaint(p.stroke) ? p.stroke : isPaint(p.fill) ? p.fill : env.color,
            shape,
            radius: num("radius") ?? 12,
            d: p.d,
            path
          })
        ];
      }
      case "Gauge": {
        const style = ["linear", "linearCapacity", "circular"].includes(str(p.style)) ? str(p.style) : "circularCapacity";
        const low = num("min") ?? 0, high = Math.max(num("max") ?? 1, low + 0.0001), [label, valueLabel] = [str(p.label) ?? "", str(p.valueLabel) ?? ""], look = { tint: env.tint, ink: env.color, font: resolveFont(env, this.profile), widthOf: this.widthOf, hide: this.hide }, op = { op: "gauge", style, value: held(num("value") ?? 0, low, high), low, high, ...look, label, valueLabel, path };
        return [this.gauge(op, env)];
      }
      case "Progress": {
        const g = c.progress?.[str(p.style) === "circular" ? "circular" : "linear"] ?? (str(p.style) === "circular" ? { w: 20, h: 20 } : { h: 4 });
        const ring = () => {
          const side = this.grown(g.w, "body", env);
          const free = new Flex(new Bar(side, side), { minW: 0, maxW: 1 / 0, minH: 0, maxH: 1 / 0 });
          const pad = insetsOf(p.padding) ?? { top: 0, leading: 0, bottom: 0, trailing: 0 }, set = [num("width") - pad.leading - pad.trailing, num("height") - pad.top - pad.bottom].filter((length) => !Number.isNaN(length)), ideal = Math.max(0, set.length ? Math.min(...set) : g.w);
          return new FixedSize(new Aspect(new Ideal(free, ideal, ideal), 1), num("width") === undefined, num("height") === undefined);
        };
        const range = intervalOf(p.timerInterval), isTimer = range !== undefined, gone = isTimer ? (this.now - range[0]) / (range[1] - range[0]) : 0, bar = () => isTimer && !env.app ? new Ideal(new Flex(new Bar(g.h), { minH: 10, maxH: 10 }), 10) : new Bar(g.h);
        return [
          this.painted(g.w === undefined ? bar() : ring(), env, {
            op: "progress",
            circular: str(p.style) === "circular",
            value: held(!isTimer ? (num("value") ?? 0) / Math.max(num("total") ?? 1, 0.0001) : bool(p.countsDown) === true ? 1 - gone : gone, 0, 1),
            tint: env.tint,
            isTimer,
            path
          })
        ];
      }
      case "Chart":
        return [
          this.painted(new Filler(c.chart?.ideal ?? [100, 100], c.chart?.least ?? [1, 1]), env, {
            ...Object.fromEntries(CHART_PROPS.map((key) => [key, p[key]])),
            op: "chart",
            kind: ["line", "area", "point"].includes(str(p.type)) ? str(p.type) : "bar",
            style: isPaint(p.color) ? p.color : "accent",
            ink: env.color,
            widthOf: this.widthOf,
            hide: this.hide,
            axisFont: resolveFont({ ...env, font: { style: "caption2" } }, this.profile),
            xAxis: bool(p.xAxis) !== false,
            yAxis: bool(p.yAxis) !== false,
            path
          })
        ];
      case "Dots": {
        const data = Array.isArray(p.data) ? p.data.slice(0, 2000) : [], byColumns = intOf(p.columns) === undefined && intOf(p.rows) !== undefined, line = held(intOf(p.columns) ?? intOf(p.rows) ?? 7, 1, 100), lines = Math.ceil(Math.max(data.length, 1) / line), [across, down] = byColumns ? [lines, line] : [line, lines], gap = held(num("gap") ?? 0.25, 0, 2), op = { op: "dots", data, across, down, byColumns, gap, shape: p.shape, style: p.color, ink: env.color, empty: p.empty, today: p.today, path };
        return [new Aspect(this.painted(new Filler, env, op), (across + (across - 1) * gap) / (down + (down - 1) * gap))];
      }
      case "Button":
        return [this.button(node, env, path, depth)];
      case "Toggle":
        return [this.toggle(node, env, path, depth)];
      case "Link": {
        const isLink = allowedLink(str(p.url)) !== undefined, label = this.label(node, env, path, depth, isLink);
        return [isLink ? this.probed(node, this.held(label), env, path) : label];
      }
      case "List":
        return [this.list(node, env, path, depth)];
      default:
        return [];
    }
  }
  textNode(node, env, path) {
    const p = node.props, side = env.textAlign === "center" || env.textAlign === "trailing" ? env.textAlign : "leading", live = (sample, value, valueEnv = env) => {
      if (env.hugs) {
        const shown = this.text(value, { ...valueEnv, lineLimit: 1, minScale: 0.6 }, path);
        return new Overlay(this.text(sample, { ...env, hidden: true }, path), shown, ["leading", "center"]);
      }
      const text = this.text(value, valueEnv, path);
      return env.app ? text : new Flex(text, { minW: 0, maxW: 1 / 0 }, [side, "center"]);
    };
    const clock = (s) => Math.abs(s) >= 36000 ? "00:00:00" : Math.abs(s) >= 3600 ? "0:00:00" : "00:00";
    const range = intervalOf(p.timerInterval) && (this.hide ? [this.now, this.now] : intervalOf(p.timerInterval));
    const two = (n) => String(n).padStart(2, "0"), count = (s) => {
      const t = Math.max(Math.floor(Math.abs(s)), 0), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60;
      return h ? h + ":" + two(m) + ":" + two(t % 60) : m + ":" + two(t % 60);
    };
    const UNITS = [
      ["yr", "yrs", "year"],
      ["mth", "mths", "month"],
      ["day", "days", "day"],
      ["hr", "hr", "hour"],
      ["min", "min", "minute"],
      ["sec", "sec", "second"]
    ];
    const between = (date) => {
      const way = date > this.now ? -1 : 1, stepped = (months) => {
        const d = new Date(date), day = d.getUTCDate();
        d.setUTCMonth(d.getUTCMonth() + way * months, 1);
        return d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
      };
      let months = Math.floor(Math.abs(this.now - date) / (31 * 86400000));
      while (way * (this.now - stepped(months + 1)) >= 0)
        months++;
      const s = Math.floor(way * (this.now - stepped(months)) / 1000), counts = [Math.floor(months / 12), months % 12, Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60], first = counts.findIndex((n) => n > 0);
      return [counts, first < 0 ? 5 : first];
    };
    const relative = (date) => {
      const [counts, at] = between(date);
      return [at, at + 1].filter((i) => i === at || counts[i] > 0).map((i) => counts[i] + " " + UNITS[i][counts[i] === 1 ? 0 : 1]).join(", ");
    };
    const offset = (date) => {
      const [counts, at] = between(date);
      return (date < this.now ? "−" : "+") + counts[at] + " " + UNITS[at][2] + (counts[at] === 1 ? "" : "s");
    };
    if (range) {
      const left = bool(p.countsDown) === false ? this.now - range[0] : range[1] - this.now;
      return live(clock((range[1] - range[0]) / 1000), count(Math.min(Math.max(left, 0), range[1] - range[0]) / 1000), { ...env, monoDigit: true });
    }
    const given = dateOf(p.date), date = given !== undefined && this.hide && ["timer", "relative", "offset"].includes(str(p.style)) ? this.now : given;
    if (date !== undefined) {
      switch (str(p.style)) {
        case "timer":
          return live(clock((date - this.now) / 1000), count((date - this.now) / 1000));
        case "relative":
          return live("00 min, 00 sec", relative(date));
        case "offset":
          return live("+00 minutes", offset(date));
        case "date":
          return this.text(new Date(date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: this.timeZone }), env, path);
        default:
          return this.text(new Date(date).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: this.timeZone }).replace(" ", " "), env, path);
      }
    }
    const zone = zoneOf(p.liveClock);
    if (zone !== undefined) {
      const say = (at, timeZone) => {
        const [digits, half] = new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone }).split(/\s/);
        return str(p.style) === "digits" ? digits : digits + " " + half;
      }, sample = say(22 * 3600000, "UTC");
      return live(sample, this.hide ? sample : say(this.now, zone));
    }
    return this.text(node.text ?? "", bool(p.strikethrough) === true ? { ...env, strike: true } : env, path);
  }
  label(node, env, path, depth, isHeld = true) {
    const content = node.children.length === 1 ? one(this.kids(node, { ...env, axis: isHeld ? "h" : env.axis }, path, depth)) : new Stack("h", this.kids(node, { ...env, axis: "h" }, path, depth), undefined, "center", this.profile);
    return this.inner(node, content, env, path);
  }
  held(label) {
    return new Stack("h", [label], undefined, "center", this.profile);
  }
  probed(node, view, env, path, control, list = "controls") {
    if (env.hidden)
      return view;
    const p = node?.props ?? {};
    const c = control ?? { type: node.type, action: str(p.action) ?? "", args: p.args === undefined ? "" : jsonText(p.args) };
    return new Probe(view, (log, frame) => {
      log[list][path] = { path, ...c, frame };
    });
  }
  button(node, env, path, depth) {
    const p = node.props, isOff = bool(p.hidden) === true, asked = str(p.style) === "borderedProminent" ? "prominent" : str(p.style), style = asked !== "prominent" && asked !== "bordered" ? "plain" : isOff ? "bordered" : asked, isFilled = style === "prominent";
    const tint = p.tint ?? "accent";
    if (style !== "plain")
      env = { ...env, isInStyledButton: true };
    const tone = env.color !== undefined ? env : isFilled ? { ...env, color: "white" } : style === "bordered" ? { ...env, color: tint } : env;
    let view = this.held(this.label(node, style === "plain" || p.textAlign !== undefined ? tone : { ...tone, textAlign: "center" }, path, depth));
    if (style !== "plain") {
      const b = this.profile.controls?.button?.[style === "bordered" ? "bordered" : "prominent"] ?? { pad: [7, 12, 7, 12] };
      view = new Padding(view, { top: b.pad[0], leading: b.pad[1], bottom: b.pad[2], trailing: b.pad[3] });
      view = new InOwnSize(view);
      view = this.painted(view, env, {
        op: "fill",
        shape: "capsule",
        style: isFilled ? tint : { light: { color: tint, opacity: 0.12 }, dark: { color: tint, opacity: 0.32 } },
        path
      });
    }
    return this.probed(node, view, env, path, undefined, isOff ? "dimmed" : "controls");
  }
  toggle(node, env, path, depth) {
    const p = node.props, e = { ...env, axis: "h" }, kids = this.kids(node, e, path, depth);
    const parts = str(p.style) === "check" ? [this.checkmark(bool(p.isOn) === true, p.tint ?? "green", e, path), ...kids] : [
      ...kids,
      new SpacerView("h", 4),
      this.painted(new Frame(new Filler, 44, 27), env, {
        op: "switch",
        isOn: bool(p.isOn) === true,
        tint: p.tint ?? "green",
        off: faded(env.color, 0.18),
        path
      })
    ];
    return this.probed(node, this.inner(node, new Stack("h", parts, 8, "center", this.profile), env, path), env, path);
  }
  checkmark(isOn, tint, env, path) {
    const { size, asked: weight } = resolveFont(env, this.profile), style = isOn ? tint : env.color === undefined ? "tertiary" : faded(env.color, 0.25), op = { op: "symbol", name: isOn ? "checkCircleFilled" : "circle", isPart: true, style, size, weight, path };
    return this.painted(this.square(size * 1.17, size), env, op);
  }
  grown(length, style, env) {
    const pitch = (textSize) => {
      const face = faceOf({ font: { style }, textSize }, this.profile);
      return Math.round(face.lineHeight + face.font.gap);
    };
    return nearPixel(length * pitch(env.textSize) / pitch("large"), this.scale);
  }
  gauge(op, env) {
    const g = this.profile.controls?.gauge?.[op.style] ?? { w: 58, h: 58 };
    if (g.w !== undefined)
      return this.painted(new Sized(g.w, g.h), env, op);
    const unseen = { ...env, hidden: true };
    if (op.style === "linear") {
      const grown = (length) => this.grown(length, "title", env), font = { size: grown(17), weight: "semibold", design: "rounded" }, row = new Stack("h", [this.text(op.valueLabel, { ...unseen, font }), new Filler], 8, "center", this.profile);
      return this.painted(new Frame(row, undefined, grown(g.h)), env, op);
    }
    const rows = [this.text(op.label, unseen), new Bar(g.h ?? 4), this.text(op.valueLabel, { ...unseen, font: { style: "caption" }, home: false, monoDigit: true })];
    return this.painted(new Stack("v", rows, g.gap ?? 4, "leading", this.profile), env, { ...op, rows: rows.map((row) => row.size(null, null)[1]) });
  }
  inner(node, view, env, path) {
    const p = node.props, num = (key) => dbl(p[key]);
    const inked = (of) => (node.type === "Text" || node.type === "Icon") && !isFilled(p) && !env.hidden ? new Probe(of, (log, frame) => {
      if (frame[2] > 0.5 && frame[3] > 0.5)
        log.inks[path] = frame;
    }) : of;
    let v = view;
    if (bool(p.fixedSize) === true)
      v = new FixedSize(v);
    if (num("aspectRatio") >= 0)
      v = new Aspect(v, held(num("aspectRatio"), 0.001, 1000));
    v = inked(v);
    const insets = insetsOf(p.padding);
    if (insets)
      v = new Padding(v, insets);
    const side = node.type !== "VStack" ? undefined : str(p.align) === "leading" ? ALIGNMENTS.leading : str(p.align) === "trailing" ? ALIGNMENTS.trailing : undefined;
    const align = alignment(str(p.frameAlign)) ?? side ?? ALIGNMENTS.center;
    const clip = own({ circle: "circle", capsule: "capsule", rectangle: "rect" }, str(p.clip)) ?? (str(p.cornerRadius) === "concentric" ? "concentric" : num("cornerRadius") !== undefined ? "rrect" : "rect"), isClipped = clip !== "rect" || str(p.clip) === "rectangle";
    const length = (v) => v === undefined ? v : Math.max(v, 0), [w, h] = [length(num("width")), length(num("height"))];
    if (w !== undefined || h !== undefined) {
      if (!env.hidden) {
        v = new Probe(v, (log, _, needs) => {
          const has = [num("width") ?? needs[0], num("height") ?? needs[1]];
          if (needs[1] > has[1] + 1 || needs[0] > has[0] + 1)
            log.spills[path] = { path, type: node.type, needs, has, isClipped };
          else
            delete log.spills[path];
        });
      }
      v = new Frame(v, w, h, align);
    }
    const limits = { minW: num("minWidth"), maxW: length(maxLength(p.maxWidth)), minH: num("minHeight"), maxH: length(maxLength(p.maxHeight)) };
    if (Object.values(limits).some((x) => x !== undefined))
      v = new Flex(v, limits, align);
    const edge = { shape: clip, radius: num("cornerRadius"), path };
    if (isPaint(p.background))
      v = this.painted(v, env, { op: "fill", ...edge, style: p.background });
    if (isClipped)
      v = this.painted(this.painted(v, env, { op: "unclip" }, true), env, { op: "clip", ...edge });
    if (hasBorder(p))
      v = this.painted(v, env, { op: "stroke", ...edge, style: p.border.color, lineWidth: dbl(p.border.width) ?? 1, isBorder: true }, true);
    return v;
  }
  clearOfCorner(node, v, path, env) {
    const room = dbl(node.props.__cornerRoom);
    if (room === undefined)
      return v;
    if (room === 0 && env.unseen)
      return v;
    return room === 0 ? new Probe(v, (log, frame) => {
      log.corners[path] = frame;
    }) : new ClearOfCorner(v, room, str(node.props.__cornerSide) ?? "center");
  }
  outer(node, view, path, env) {
    const p = node.props, num = (key) => dbl(p[key]);
    let v = view;
    const s = num("scale") === undefined ? undefined : held(num("scale"), -100, 100), r = num("rotation");
    if (s !== undefined)
      v = new Effect(v, (cx, cy) => about(cx, cy, s, 0, 0, s));
    if (r !== undefined) {
      const a = r * Math.PI / 180;
      v = new Effect(v, (cx, cy) => about(cx, cy, Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a)));
    }
    if (isObject(p.offset))
      v = new Offset(v, dbl(p.offset.x) ?? 0, dbl(p.offset.y) ?? 0);
    const margin = insetsOf(p.margin);
    if (margin)
      v = new Padding(v, margin);
    if (node.type !== "List" || num("__cornerRoom") === 0)
      v = this.clearOfCorner(node, v, path, env);
    if (num("layoutPriority") !== undefined) {
      v = new View(v);
      v.priority = num("layoutPriority");
      v.isRanked = true;
    }
    if (intOf(p.gridColumns) !== undefined)
      v.columns = held(intOf(p.gridColumns), 1, 100);
    if (/^scale(:|$)/.test(str(p.transition)))
      v = new Effect(v, () => UNMOVED);
    return v;
  }
  list(node, env, path, depth) {
    const p = node.props, rows = rowsOf(node), first = node.children.length - rows.length, count = Math.min(rows.length, MAX_ROWS);
    const child = (i, e) => this.build(node.children[i], e, path + "." + i, depth + 1);
    const header = (e) => first > 0 ? child(0, { ...e, listPart: { list: path, row: null } }) : [];
    const row = (i, e) => {
      const views = child(first + i, { ...e, listPart: { list: path, row: i } }), k = dbl(p.__scale);
      return k === undefined ? views : [new Zoom(one(views.map((v) => new Effect(v, (cx, cy) => about(cx, cy, k, 0, 0, k)))), k, [0, 0])];
    };
    const top = ["center", "top"], fill = (v) => new Flex(v, { maxW: 1 / 0, maxH: 1 / 0 }, top);
    const e = { ...env, axis: "v" };
    if (count <= 0)
      return fill(new Stack("v", header(e), 0, "center", this.profile));
    let view;
    if (p.rows !== undefined)
      view = this.page(node, Math.max(1, Math.min(intOf(p.rows) ?? 1, count)), count, e, path, header, row);
    else {
      const hidden = { ...e, hidden: true };
      const part = (views, at) => views.map((v) => new Probe(new FixedSize(v, false, true), (log, _, size) => {
        if (env.unseen)
          return;
        const sizes = log.lists[path] ??= { room: [0, 0], header: 0, rows: {} };
        if (at === null)
          sizes.header = size[1];
        else
          sizes.rows[at] = size[1];
      }));
      const parts = [...part(header({ ...hidden, turner: { page: 0, pages: count, path, list: str(p.id) } }), null)];
      for (let i = 0;i < count; i++)
        parts.push(...part(row(i, hidden), i));
      view = new Overlay(new Probe(new Filler, (log, _, size) => {
        if (!env.unseen)
          (log.lists[path] ??= { room: [0, 0], header: 0, rows: {} }).room = size;
      }), new Stack("v", parts, 0, "center", this.profile), top);
    }
    const out = new View(fill(view));
    out.priority = 1;
    out.isRanked = true;
    return out;
  }
  page(node, rows, count, env, path, header, row) {
    const p = node.props, hasHeader = node.children[0]?.type === "Header";
    const pages = Math.floor((count + rows - 1) / rows), current = ((intOf(p.page) ?? 0) % pages + pages) % pages;
    const e = { ...env, turner: { page: current, pages, path, list: str(p.id) } };
    const wide = dbl(p.spacing) ?? LIST_SPACING, tight = dbl(p.__spacing) ?? dbl(p.spacing) ?? LIST_SPACING;
    const parts = header(e).map((v) => new Padding(v, { top: 0, leading: 0, trailing: 0, bottom: wide - tight }));
    const tall = (v) => new Flex(v, { maxH: 1 / 0 });
    const first = Math.min(current * rows, count - rows);
    for (let slot = 0;slot < rows; slot++) {
      const corner = (views) => slot === 0 ? views.map((v) => this.clearOfCorner(node, v, path, env)) : views;
      const views = corner(row(first + slot, e));
      parts.push(...pages === 1 ? views : views.map(tall));
    }
    if (!hasHeader)
      parts.push(...this.turner(e.turner, e));
    return new Stack("v", parts, tight, "center", this.profile);
  }
  turner(turner, env) {
    if (!turner || turner.pages <= 1)
      return [];
    const isSmall = this.family === "small", e = { ...env, axis: "h" };
    const small = { ...e, font: { style: "caption2", weight: "medium" }, monoDigit: true, lineLimit: 1 };
    const caret = (width) => new Frame(new Sized(16, 16, 14), width, undefined);
    const arrow = (name, ink) => {
      const op = { op: "symbol", name, isPart: true, look: "regular", style: e.color, size: M.refreshFontSize * 192 / 176 };
      return new Frame(this.painted(new Sized(16, 16, 14), { ...e, opacity: (e.opacity ?? 1) * ink }, op), M.minimumTarget, undefined);
    };
    const count = () => new FixedSize(this.text(turner.pages + "/" + turner.pages, { ...small, hidden: true }));
    const button = (by, label) => {
      const args = jsonText({ by, list: turner.list ?? "list" });
      const control = { type: "Button", action: "__page", args }, probed = this.probed(undefined, this.held(new Frame(label, undefined, M.minimumTarget)), env, turner.path + ".turn" + by, control);
      const pad = (M.pageControlHeight - M.minimumTarget) / 2;
      return new Padding(probed, { top: pad, bottom: pad, leading: 0, trailing: 0 });
    };
    const parts = [];
    if (!isSmall)
      parts.push(button(-1, caret(36)), new Flex(count(), { minW: 30 }));
    parts.push(button(1, new Flex(new Stack("h", [...isSmall ? [count()] : [], caret(9)], 3, "center", this.profile), { minW: 36 })));
    const row = new Stack("h", parts, 0, "center", this.profile), arrows = new FixedSize(new Stack("h", [arrow("caretLeft", turner.page ? 0.6 : 0.4), arrow("caretRight", 0.6)], 0, "center", this.profile));
    return [new Overlay(isSmall ? new Flex(row, { minW: 42 }) : row, arrows, isSmall ? ALIGNMENTS.center : ALIGNMENTS.trailing)];
  }
}
const withNode = (node, props, children) => ({ ...node, props, children });
const hasList = (node) => node.type === "List" || node.children.some(hasList);
function edgeSlot(node, last, depth = 0) {
  if (!(depth < 4) || !node.children.length)
    return;
  const index = last ? node.children.length - 1 : 0;
  if (node.type === "HStack" && node.children.length > 1)
    return [index];
  if (node.children.length !== 1)
    return;
  const rest = edgeSlot(node.children[index], last, depth + 1);
  return rest && [index, ...rest];
}
const nodeAt = (node, place) => place.reduce((n, i) => n.children[i], node);
function marking(node, place) {
  if (!place.length)
    return withNode(node, { ...node.props, __gone: true }, node.children);
  const children = [...node.children];
  children[place[0]] = marking(children[place[0]], place.slice(1));
  return withNode(node, node.props, children);
}
function withoutEmptySlots(node) {
  if (!hasList(node))
    return node;
  const children = node.children.map(withoutEmptySlots);
  if (node.type === "List") {
    const first = node.children[0]?.type === "Header" ? 1 : 0, indices = node.children.map((_, i) => i).slice(first);
    for (const last of [false, true]) {
      const places = indices.flatMap((index) => {
        const place = edgeSlot(children[index], last);
        return place ? [{ index, place }] : [];
      });
      if (!places.length || places.length !== indices.length || !places.every((x) => bool(nodeAt(children[x.index], x.place).props.hidden) === true))
        continue;
      for (const { index, place } of places)
        children[index] = marking(children[index], place);
    }
  }
  return withNode(node, node.props, children);
}
function withFit(node, fit, path = "0") {
  if (!hasList(node))
    return node;
  const props = { ...node.props };
  if (node.type === "List") {
    const f = fit(path, node);
    for (const key of ["rows", "__spacing", "__scale", "__free", "__room"])
      delete props[key];
    if (f) {
      props.rows = f.rows;
      props.__spacing = f.spacing;
      if (f.scale < 1)
        props.__scale = f.scale;
      props.__free = f.free;
      props.__room = f.room;
    }
  }
  return withNode(node, props, node.children.map((child, i) => withFit(child, fit, path + "." + i)));
}
function clearOfCorner(node, o) {
  const { room, gap = 0, side = "center", path = "0", depth = 0, keep = () => true } = o;
  const inner = (index, s) => clearOfCorner(node.children[index], { room, gap, side: s, path: path + "." + index, depth: depth + 1, keep });
  const withChild = (index, s) => {
    const children = [...node.children];
    children[index] = inner(index, s);
    return withNode(node, node.props, children);
  };
  const marked = (s) => {
    if (!keep(path))
      return node;
    const props = { ...node.props };
    let children = node.children;
    const hasButtons = hasControls(node) || node.type === "Header";
    props.__cornerRoom = room === 0 ? 0 : room + (hasButtons ? gap : 0);
    props.__cornerSide = s;
    if (room > 0 && hasButtons && (node.type === "HStack" || node.type === "Header")) {
      props.__packed = true;
      children = children.map((child) => {
        const own = { ...child.props };
        if (child.type === "Spacer")
          own.__gone = true;
        if (!hasControls(child) && str(own.maxWidth) === "infinity")
          delete own.maxWidth;
        return withNode(child, own, child.children);
      });
    }
    return withNode(node, props, children);
  };
  const columns = new Set(["VStack", "List", "Group"]), type = node.type, last = node.children[node.children.length - 1];
  if (depth > 6)
    return node;
  if (type === "List" && node.children[0]?.type !== "Header")
    return marked("leading");
  if (columns.has(type)) {
    if (!node.children.length || node.children[0].type === "Spacer")
      return node;
    return withChild(0, type === "List" ? "leading" : str(node.props.align) ?? (type === "Group" ? side : "center"));
  }
  if (type === "HStack" && last && columns.has(last.type))
    return withChild(node.children.length - 1, "trailing");
  if (type === "ZStack")
    return withNode(node, node.props, node.children.map((child, i) => columns.has(child.type) || child.type === "HStack" ? inner(i, side) : child));
  if (["Spacer", "Divider", "Grid", "GridRow", "Image"].includes(type) || SHAPES.has(type))
    return node;
  return marked(side);
}
const { tightSpacing: TIGHT, minimumScale: SMALLEST_SCALE } = M;
function listFit(sizes, count, spacing, hasHeader) {
  const heights = Array.from({ length: count }, (_, i) => sizes.rows[i] ?? 0), top = hasHeader ? sizes.header + spacing : 0;
  const blank = { scale: 1, free: 0, room: 0 };
  if (count <= MAX_ROWS_ON_PAGE && top + heights.reduce((a, b) => a + b, 0) + spacing * (count - 1) <= sizes.room[1] + 0.5)
    return { rows: count, spacing, ...blank };
  const room = sizes.room[1] + 0.5 - (hasHeader ? top : M.pageControlHeight + spacing), most = Math.min(MAX_ROWS_ON_PAGE, count);
  const tallest = Math.max(...heights, -1 / 0);
  if (!(tallest > 0))
    return { rows: 1, spacing, ...blank };
  const number = (height, gap) => {
    const [length, slot] = [room + gap, height + gap];
    return slot > 0 && Number.isFinite(slot) && Number.isFinite(length) ? Math.trunc(Math.max(1, Math.min(length / slot, most))) : 1;
  };
  let fit = { rows: number(tallest, spacing), spacing, ...blank };
  const tight = Math.min(spacing, TIGHT);
  if (number(tallest, tight) > fit.rows)
    fit = { rows: number(tallest, tight), spacing: tight, ...blank };
  else if (number(tallest * SMALLEST_SCALE, tight) > fit.rows) {
    const rows = fit.rows + 1;
    fit = { rows, spacing: tight, ...blank, scale: Math.max((room - 0.5 - tight * (rows - 1)) / (tallest * rows), 0.01) };
  }
  fit.room = room;
  fit.free = Math.max(0, room - tallest * fit.scale * fit.rows - fit.spacing * (fit.rows - 1));
  return fit;
}

class FittedView extends View {
  constructor(make) {
    super(undefined);
    this.make = make;
  }
  fit(pw, ph) {
    return [pw ?? 10, ph ?? 10];
  }
  place(ctx, x, y, pw, ph) {
    const room = this.size(pw, ph);
    let chosen;
    for (const k of [1, M.firstScaleStep, 0.84, 0.76, 0.68]) {
      const content = this.make();
      chosen = new Zoom(k === 1 ? content : new Effect(content, (cx, cy) => about(cx, cy, k, 0, 0, k)), k, room);
      if (chosen.size(room[0], null)[1] <= room[1])
        break;
    }
    const s = chosen.size(...room);
    chosen.place(ctx, x + (room[0] - s[0]) / 2, y + (room[1] - s[1]) / 2, ...room);
  }
  baseline() {
    return null;
  }
}
const insetOf = (root) => bool(root.props.fullBleed) === true ? 0 : 16;
const newLog = () => ({ content: [0, 0, 0, 0], controls: {}, dimmed: {}, spills: {}, lists: {}, corners: {}, starts: {}, marks: {}, inks: {}, frames: {}, paint: [] });
const TEXT_SIZES = ["xSmall", "small", "medium", "large", "xLarge", "xxLarge", "xxxLarge", ...[1, 2, 3, 4, 5].map((n) => "accessibility" + n)];
const homeScreenTextSize = (textSize, step) => TEXT_SIZES[Math.min(Math.max(TEXT_SIZES.indexOf(textSize) + step, TEXT_SIZES.indexOf("large")), TEXT_SIZES.indexOf("xxxLarge"))];
function asOneView(node, type) {
  if (node.type !== "Group")
    return node;
  if (node.children.length === 1)
    return withNode(node, node.props, [asOneView(node.children[0], type)]);
  const { align, spacing, ...props } = node.props;
  return node.children.length ? { ...node, type, props } : node;
}
function asDecoded(node) {
  let children = node.children.map(asDecoded);
  if (node.type === "List")
    children = children.map((child) => asOneView(child, "VStack"));
  else if ((node.type === "Button" || node.type === "Link") && children.length === 1)
    children = [asOneView(children[0], "HStack")];
  const props = Object.values(node.props).includes(null) ? Object.fromEntries(Object.entries(node.props).filter(([, v]) => v !== null)) : node.props;
  return withNode(node, props, children);
}
export function draw(root, options) {
  work.count = 0;
  const log = newLog(), builder = new Builder({ now: Date.now(), timeZone: "UTC", ...options, scale: options.scale ?? 3 }), textSize = options.textSize ?? "large", env = { textSize: options.app ? textSize : homeScreenTextSize(textSize, options.step ?? 0), axis: null, app: options.app, home: !options.app };
  const tree = () => new Probe(one(builder.build(root, env)), (l, frame) => {
    l.content = frame;
  });
  const inset = insetOf(root), [w, h] = options.size;
  const padded = new Padding(options.fits ? new FittedView(tree) : tree(), { top: inset, leading: inset, bottom: inset, trailing: inset }), view = new Frame(new Flex(padded, { maxW: 1 / 0, maxH: 1 / 0 }), w, h);
  view.place({ t: UNMOVED, log, pixels: builder.scale }, 0, 0, w, h);
  return log;
}
const intersects = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
const cornerOf = (size) => [size[0] - M.cornerReach, 0, M.cornerReach, M.cornerReach];
const cornerSlack = (size) => size[0] < 200 ? 16 : 8;
const cornerGap = (width) => width < 200 ? 8 : 24;
function fitted(start, options) {
  const root = withoutEmptySlots(start), cog = bool(root.props.__cog) === true;
  if (!cog && !hasList(root))
    return { tree: root, sizing: { lists: {}, corners: {} } };
  const plain = withFit(root, () => {
    return;
  });
  const log = draw(cog ? clearOfCorner(plain, { room: 0 }) : plain, { ...options, fits: false });
  const c = cornerOf(options.size), slack = cornerSlack(options.size), corner = [c[0] + 0.5, c[1] + slack, c[2] - 1, c[3] - 2 * slack];
  const tree = withFit(root, (path, list) => {
    const spacing = dbl(list.props.spacing) ?? LIST_SPACING, rows = rowsOf(list);
    return log.lists[path] ? listFit(log.lists[path], Math.min(rows.length, MAX_ROWS), spacing, rows.length < list.children.length) : { rows: 1, spacing, scale: 1, free: 0, room: 0 };
  });
  const sizing = { lists: log.lists, corners: log.corners };
  if (!cog)
    return { tree, sizing };
  return {
    tree: clearOfCorner(tree, {
      room: M.cornerReach - insetOf(root),
      gap: cornerGap(options.size[0]),
      keep: (path) => log.corners[path] !== undefined && intersects(log.corners[path], corner)
    }),
    sizing
  };
}
function numericCompare(a, b) {
  const x = a.match(/\d+|\D/g) ?? [], y = b.match(/\d+|\D/g) ?? [];
  for (let i = 0;i < Math.min(x.length, y.length); i++) {
    if (x[i] === y[i])
      continue;
    const digits = /^\d/.test(x[i]) && /^\d/.test(y[i]);
    if (digits && Number(x[i]) !== Number(y[i]))
      return Number(x[i]) - Number(y[i]);
    if (!digits)
      return x[i] < y[i] ? -1 : 1;
  }
  return x.length - y.length;
}
export function measure(root, options) {
  const { tree, sizing } = fitted(asOneView(asDecoded(root), "VStack"), options), log = draw(tree, options);
  const fits = [];
  (function walk(node) {
    if (node.type === "List" && dbl(node.props.rows) !== undefined && Math.trunc(dbl(node.props.rows)) < rowsOf(node).length) {
      fits.push({
        rows: Math.trunc(dbl(node.props.rows)),
        spacing: 0,
        scale: 1,
        free: dbl(node.props.__free) ?? 0,
        room: dbl(node.props.__room) ?? 0
      });
    }
    node.children.forEach(walk);
  })(tree);
  const byPath = (o) => Object.keys(o).sort(numericCompare).map((k) => o[k]);
  const asRead = { content: log.content, controls: byPath(log.controls).map((c) => c.frame), inks: byPath(log.inks) }, step = (v) => Math.round(v * 2 ** 20) / 2 ** 20, clean = (f) => [step(f[0]), step(f[1]), step(f[0] + f[2]) - step(f[0]), step(f[1] + f[3]) - step(f[1])];
  log.content = clean(log.content);
  for (const frames of [log.marks, log.inks])
    for (const at in frames)
      frames[at] = clean(frames[at]);
  for (const control of [...Object.values(log.controls), ...Object.values(log.dimmed)])
    control.frame = clean(control.frame);
  for (const list of Object.values(log.starts)) {
    if (list.header !== null)
      list.header = step(list.header);
    for (const row in list.rows)
      list.rows[row] = step(list.rows[row]);
  }
  return {
    asRead,
    size: options.size,
    inset: insetOf(root),
    hasCorner: bool(root.props.__cog) === true,
    content: log.content,
    controls: byPath(log.controls),
    dimmed: byPath(log.dimmed),
    spills: byPath(log.spills),
    starts: Object.keys(log.starts).sort().map((k) => log.starts[k]),
    startsByPath: log.starts,
    fits,
    marks: { ...log.marks, ...log.inks },
    rawMarks: log.marks,
    inkByPath: log.inks,
    inks: byPath(log.inks),
    frames: log.frames,
    fitted: tree,
    sizing,
    paint: log.paint,
    isCutWhenWider(op, share) {
      const sum = (of) => op.lines.reduce((all, line) => all + of(line), 0), tracking = sum((line) => line.width) / Math.max(sum((line) => [...line.text].length), 1) * (share / (1 - share));
      return measure(root, { ...options, wider: { path: op.path, tracking } }).paint.some((other) => other.op === "text" && other.path === op.path && other.truncated);
    }
  };
}
const up = (x) => Math.ceil(x), whole = (x) => Math.trunc(x), near = (x) => Math.sign(x) * Math.round(Math.abs(x));
export const exact = (x) => Math.round(x * 1e6) / 1e6;
const subjectOf = (c) => c.action === "__page" ? "a List's page button" : c.type === "Link" ? "Link" : c.type + " " + c.action;
const nameOf = (c) => subjectOf(c) + (c.action === "__page" || c.type === "Link" || c.args === "" ? "" : "(" + c.args + ")");
function intersection(a, b) {
  const x = Math.max(a[0], b[0]), y = Math.max(a[1], b[1]), r = Math.min(a[0] + a[2], b[0] + b[2]), t = Math.min(a[1] + a[3], b[1] + b[3]);
  return r < x || t < y ? undefined : [x, y, r - x, t - y];
}
const worstOf = (list) => list.reduce((best, item) => best === undefined || item[1] > best[1] ? item : best, undefined);
export function problems(m) {
  const all = [], [W, Ht] = m.size, room = [W - 2 * m.inset, Ht - 2 * m.inset], { content, controls, inks } = m.asRead ?? { content: m.content, controls: m.controls.map((c) => c.frame), inks: m.inks };
  if (content[3] > room[1] + M.tolerance) {
    all.push({
      subject: "height",
      amount: content[3] - room[1],
      isCut: true,
      text: "the content needs " + up(content[3]) + " pt of height and has " + whole(room[1]) + " pt, so its top and bottom are cut off. Show less in this family"
    });
  }
  if (content[2] > room[0] + M.tolerance) {
    all.push({
      subject: "width",
      amount: content[2] - room[0],
      isCut: true,
      text: "the content needs " + up(content[2]) + " pt of width and has " + whole(room[0]) + " pt, so its sides are cut off"
    });
  }
  const e = M.minimumEdgeInset - 0.5, safe = { minX: e, minY: e, maxX: W - e, maxY: Ht - e };
  const past = (f) => [
    ["top", safe.minY - f[1]],
    ["bottom", f[1] + f[3] - safe.maxY],
    ["leading", safe.minX - f[0]],
    ["trailing", f[0] + f[2] - safe.maxX]
  ];
  for (const [at, c] of m.controls.entries()) {
    const f = c.frame, worst = worstOf(past(controls[at]).filter((x) => x[1] > 0));
    if (worst) {
      all.push({
        subject: subjectOf(c) + " edge",
        amount: worst[1],
        isCut: true,
        text: nameOf(c) + " is " + up(worst[1]) + " pt past the " + worst[0] + " limit: a control stays " + M.minimumEdgeInset + " pt inside the widget"
      });
    }
    const short = exact(Math.max(M.minimumTarget - f[2], M.minimumTarget - f[3]));
    if (short > 0.5) {
      all.push({
        subject: c.type + " " + c.action + " size",
        amount: short,
        isCut: false,
        text: nameOf(c) + " is " + near(f[2]) + "x" + near(f[3]) + " pt, the smallest tap target is " + M.minimumTarget + "x" + M.minimumTarget
      });
    }
  }
  const cutInk = worstOf(inks.flatMap(past));
  if (cutInk && cutInk[1] > 1) {
    all.push({
      subject: "ink edge",
      amount: cutInk[1],
      isCut: true,
      text: "a text or a symbol is " + up(cutInk[1]) + " pt past the " + cutInk[0] + " limit, so the edge or a round corner of the widget cuts it. Only a picture or a fill goes to the edge: words and symbols stay " + M.minimumEdgeInset + " pt inside"
    });
  }
  const corner = cornerOf(m.size), slack = cornerSlack(m.size);
  for (const c of m.hasCorner ? m.controls : []) {
    const both = intersection(c.frame, corner);
    if (!(both && Math.min(both[2], both[3]) > slack)) {
      const beside = intersection(c.frame, [corner[0] - cornerGap(W), corner[1], corner[2], corner[3]]);
      if (beside && beside[2] > 1 && beside[3] > slack) {
        all.push({
          subject: c.type + " " + c.action + " corner",
          amount: beside[2],
          isCut: false,
          text: nameOf(c) + " is next to the host's settings button. Only that button is in the top right corner. Put yours right after the title, or at the bottom"
        });
      }
      continue;
    }
    all.push({
      subject: c.type + " " + c.action + " corner",
      amount: Math.min(both[2], both[3]),
      isCut: false,
      text: nameOf(c) + " is under the host's settings button. The top right " + M.cornerReach + "x" + M.cornerReach + " pt of each widget are the host's. Put a row above it, or move it"
    });
  }
  m.controls.forEach((a, index) => {
    for (const b of m.controls.slice(index + 1)) {
      const both = intersection(a.frame, b.frame);
      if (!(both && exact(Math.min(both[2], both[3])) > M.overlap))
        continue;
      all.push({
        subject: a.type + " " + a.action + " over " + b.type + " " + b.action,
        amount: Math.min(both[2], both[3]),
        isCut: false,
        text: nameOf(a) + " and " + nameOf(b) + " overlap by " + near(both[2]) + "x" + near(both[3]) + " pt. Give each its own room"
      });
    }
  });
  for (const list of m.starts) {
    const rows = Object.values(list.rows);
    if (list.header === null || list.header === undefined || !rows.length)
      continue;
    const d = exact(Math.min(...rows) - list.header);
    if (!(d > 2))
      continue;
    all.push({
      subject: "List start",
      amount: d,
      isCut: false,
      text: "the rows of the List start " + near(d) + " pt to the right of its Header, with nothing to see in that room. Line them up: take the padding or the empty slot out of the start of the rows, or give the rows a background"
    });
  }
  for (const fit of m.fits) {
    if (!(exact(fit.free) > exact(Math.max(24, fit.room * 0.3))))
      continue;
    const better = whole((fit.room - TIGHT * fit.rows) / (fit.rows + 1));
    all.push({
      subject: "List room",
      amount: fit.free,
      isCut: false,
      text: "a page of the List has " + fit.rows + " row" + (fit.rows === 1 ? "" : "s") + " and leaves " + whole(fit.free) + " of " + whole(fit.room) + " pt empty, with more rows to show. Rows of " + better + " pt or less give " + (fit.rows + 1) + ". Compute the height of a row from ctx.height"
    });
  }
  for (const spill of m.spills) {
    const over = exact(Math.max(spill.needs[1] - spill.has[1], spill.needs[0] - spill.has[0]));
    if (!(over > M.tolerance))
      continue;
    const text = (s) => up(s[0]) + "x" + up(s[1]);
    all.push({
      subject: spill.type + " spill",
      amount: over,
      isCut: false,
      path: spill.path,
      wide: spill.needs[0] - spill.has[0],
      tall: spill.needs[1] - spill.has[1],
      isClipped: spill.isClipped,
      text: "a " + spill.type + " with a set size of " + text(spill.has) + " pt holds " + text(spill.needs) + " pt, so its content covers what is next to it. Do not add up heights by hand: let the stack size itself, and put rows in a List"
    });
  }
  return all;
}
export function shift(now, action, args, before) {
  const of = (m) => m.controls.filter((c) => c.action === action && c.type !== "Link"), was = of(before), is = of(now);
  const old = was.find((c) => c.args === args) ?? (was.length === 1 ? was[0] : undefined);
  const fresh = is.find((c) => c.args === args) ?? (was.length === 1 && is.length === 1 ? is[0] : undefined);
  if (!old || !fresh)
    return;
  const a = old.frame, b = fresh.frame, moves = a.map((x, i) => Math.abs(x - b[i]));
  if (!moves.some((d) => d > 1))
    return;
  const text = (r) => "x " + near(r[0]) + " y " + near(r[1]) + " " + near(r[2]) + "x" + near(r[3]);
  return {
    subject: fresh.type + " " + fresh.action + " moved",
    amount: Math.max(...moves),
    isCut: false,
    text: nameOf(fresh) + " moved under the finger, from " + text(a) + " to " + text(b) + ". Give what comes and goes a fixed slot"
  };
}
export const __face = faceOf;
export const __capitals = capitals;
export const __stepOf = stepOf;
export const __width = (text, env, profile) => typeset(text, env, profile, null, null).width;
export const __lines = (text, env, profile) => typeset(text, env, profile, null, null);
export function joined(part, base) {
  const table = (theirs, t) => {
    const out = { ...theirs, ...t.changed };
    for (const key of t.gone)
      delete out[key];
    return out;
  };
  const { like, fonts, ...rest } = part, out = { ...base, ...rest };
  for (const key of Object.keys(rest))
    if (rest[key] === null)
      delete out[key];
  for (const key of Object.keys(out))
    if (key.startsWith("__"))
      delete out[key];
  if (fonts)
    out.fonts = fonts.families.changed ? { ...base.fonts, ...fonts, families: table(base.fonts.families, fonts.families) } : fonts;
  return out;
}
export function sameLayout(m, a, b) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((key) => key === "ios" || key.startsWith("__") || a[key] === b[key] || JSON.stringify(a[key]) === JSON.stringify(b[key]));
}

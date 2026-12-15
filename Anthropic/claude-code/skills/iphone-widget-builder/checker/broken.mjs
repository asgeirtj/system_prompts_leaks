import { MARGINS, marginsFor } from "../layout.mjs";
import { raster, chartPlot, inside, pieces } from "../picture.mjs";
import { chars, firstChars, held, isObject, quote, unique } from "./values.mjs";
import { color, luminance, over, rgba } from "./contrast.mjs";
import { areaOf, isScene, isShade, lettersOf, placed, shared, strength } from "./paint.mjs";
import { onWords } from "./fault.mjs";
const nameOfControl = (control) => control.type + (control.action ? " " + quote(control.action) : "");
export function faintWords(layout, root, scheme) {
  if (!layout?.paint)
    return [];
  const side = 128, [W, H] = layout.size, under = layout.paint.filter((op) => op.op !== "text" && op.op !== "symbol");
  const wanted = new Uint8Array(side * side);
  for (const op of layout.paint)
    if (op.op === "symbol" && Array.isArray(op.local)) {
      const b = placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]]);
      for (let j = Math.max(Math.floor(b[1] / H * side), 0);j <= Math.min(Math.floor(b[3] / H * side), side - 1); j++)
        for (let i = Math.max(Math.floor(b[0] / W * side), 0);i <= Math.min(Math.floor(b[2] / W * side), side - 1); i++)
          wanted[j * side + i] = 1;
    }
  for (const op of layout.paint)
    if (op.op === "text" && op.lines.length)
      for (const box of lettersOf(op))
        for (let j = Math.max(Math.floor(box[1] / H * side), 0);j <= Math.min(Math.floor(box[3] / H * side), side - 1); j++)
          for (let i = Math.max(Math.floor(box[0] / W * side), 0);i <= Math.min(Math.floor(box[2] / W * side), side - 1); i++)
            wanted[j * side + i] = 1;
  const px = raster({ ...layout, paint: under }, root, (v) => color(v, scheme), side, 1, undefined, wanted), found = [];
  for (const op of layout.paint) {
    if (op.op !== "text" || !op.lines.length || isShade(op.style))
      continue;
    if (/^(?:\s|\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F|\u200D)+$/u.test(op.lines.map((line) => line.text).join("")))
      continue;
    const ink = color(op.style ?? "primary", scheme);
    if (!ink || ink.a * (op.opacity ?? 1) <= 0.5)
      continue;
    for (const box of lettersOf(op)) {
      let all = 0, low = 0, lastR, lastG, lastB, tone = 0, isLow = false;
      const tones = [], columns = new Map, strong = ink.a * (op.opacity ?? 1);
      for (let j = Math.max(Math.floor(box[1] / H * side), 0);j <= Math.min(Math.floor(box[3] / H * side), side - 1); j++)
        for (let i = Math.max(Math.floor(box[0] / W * side), 0);i <= Math.min(Math.floor(box[2] / W * side), side - 1); i++) {
          const k = (j * side + i) * 3;
          all += 1;
          if (px[k] !== lastR || px[k + 1] !== lastG || px[k + 2] !== lastB) {
            const back = rgba(lastR = px[k], lastG = px[k + 1], lastB = px[k + 2]), inked = luminance(over(rgba(ink.r, ink.g, ink.b, strong), back));
            tone = luminance(back);
            isLow = (Math.max(inked, tone) + 0.05) / (Math.min(inked, tone) + 0.05) < 2.2;
          }
          tones.push(tone);
          const column = columns.get(i);
          if (column)
            column.push(tone);
          else
            columns.set(i, [tone]);
          if (isLow)
            low += 1;
        }
      if (all >= 2 && low / all >= 0.25) {
        found.push({ text: op.lines.map((line) => line.text).join(" "), share: low / all });
        break;
      }
      tones.sort((a, b) => a - b);
      const dark = tones[Math.floor(tones.length * 0.2)], bright = tones[Math.floor(tones.length * 0.8)];
      if (all >= 8 && (bright + 0.05) / (dark + 0.05) >= 1.6) {
        found.push({ text: op.lines.map((line) => line.text).join(" "), share: 0, isSplit: true });
        break;
      }
      const middle = tones[Math.floor(tones.length / 2)], keys = [...columns.keys()].sort((a, b) => a - b), wide = Math.max(Math.round(op.font.size * 1.5 / W * side), 2);
      const isOther = (tone) => Math.max(tone + 0.05, middle + 0.05) / Math.min(tone + 0.05, middle + 0.05) >= 1.6;
      const sizes_ = keys.map((k) => columns.get(k).length), others = keys.map((k) => columns.get(k).filter(isOther).length);
      if (keys.some((_, at) => {
        if (at + wide > keys.length)
          return false;
        let n = 0, other = 0;
        for (let c = at;c < at + wide; c++) {
          n += sizes_[c];
          other += others[c];
        }
        return n >= 4 && other / n >= 0.2;
      })) {
        found.push({ text: op.lines.map((line) => line.text).join(" "), share: 0, isSplit: true });
        break;
      }
    }
  }
  for (const op of layout.paint) {
    if (op.op !== "symbol" || !Array.isArray(op.local) || (op.opacity ?? 1) <= 0.5)
      continue;
    const b = placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]]), dx = (b[2] - b[0]) * 0.12, dy = (b[3] - b[1]) * 0.12, tones = [];
    for (let j = Math.max(Math.floor((b[1] + dy) / H * side), 0);j <= Math.min(Math.floor((b[3] - dy) / H * side), side - 1); j++)
      for (let i = Math.max(Math.floor((b[0] + dx) / W * side), 0);i <= Math.min(Math.floor((b[2] - dx) / W * side), side - 1); i++) {
        const k = (j * side + i) * 3;
        tones.push(luminance(rgba(px[k], px[k + 1], px[k + 2])));
      }
    tones.sort((x, z) => x - z);
    if (tones.length >= 9 && (tones[Math.floor(tones.length * 0.75)] + 0.05) / (tones[Math.floor(tones.length * 0.25)] + 0.05) >= 1.6)
      found.push({ text: "the icon " + quote(op.name), share: 0, isSplit: true, isSymbol: true });
  }
  return found;
}
export function marginOf(text, code = "") {
  const share = marginOfWords(text, code);
  return share && code.toUpperCase().includes(text.toUpperCase()) ? 0 : share;
}
const DAY_FIRST = "(?<![\\d.,])\\d{1,2} ", THEN_TIME = "(?: \\d{4})?, \\d{1,2}:\\d\\d", ENGLISH = "(?:Jan|Feb|Mar|Apr|May|June?|July?|Aug|Sept?|Oct|Nov|Dec) ";
const MONTH_FIRST = new RegExp("\\b" + ENGLISH + "\\d{1,2}, \\d{4}, \\d{1,2}:\\d\\d", "i"), [BRITISH, BRITISH_IN_ANY_CASE] = ["", "i"].map((flags) => new RegExp("\\b" + ENGLISH + "\\d{4}, \\d{1,2}:\\d\\d", flags)), FRENCH_OR_POLISH = new RegExp(DAY_FIRST + "(?:(?:(?:janv|févr|avr|juil|sept|oct|nov|déc)\\.|mars|mai|juin|août|sty|lut|kwi|maj|cze|lip|sie|wrz|paź|lis|gru)" + THEN_TIME + "|(?:stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia)(?: \\d{4})?,? \\d{1,2}:\\d\\d)", "iu"), RUSSIAN = /\d (?:(?:янв|февр?|мар|апр|июн|июл|авг|сент?|окт|нояб?|дек)\.|(?:январ|феврал|апрел|ма|июн|июл|сентябр|октябр|ноябр|декабр)я|марта|августа)(?!\p{L})/iu;
function marginOfWords(text, code) {
  const [, TIME, DATE, BOTH] = marginsFor(text);
  const isBritish = BRITISH.test(text) || BRITISH_IN_ANY_CASE.test(text) && /["'`]en-(?!US|CA)[A-Z]{2}/.test(code);
  if (isBritish || MONTH_FIRST.test(text) || FRENCH_OR_POLISH.test(text))
    return BOTH;
  if (RUSSIAN.test(text))
    return DATE;
  return /\d:\d\d\s?[ap]\.?m\b/i.test(text) ? TIME : 0;
}
export function brokenLines(family, layout, isFree = () => false, code = "") {
  const all = [], add = (id, amount, text, more) => {
    if (!all.some((p) => p.id === id))
      all.push({ id, amount, text, ...more });
  };
  const addWords = (id, found, words, one, many, more) => {
    const { text, ...said } = onWords(words, found.length, one, many);
    add(id, found.length, text, { ...said, ...more });
  };
  if (!layout?.paint)
    return all;
  const [W, H] = layout.size;
  const room = new Map, open = [];
  for (const op of layout.paint) {
    if (op.op === "clip" && Array.isArray(op.local)) {
      const b = placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]]), top = open.at(-1);
      open.push(top ? [Math.max(b[0], top[0]), Math.max(b[1], top[1]), Math.min(b[2], top[2]), Math.min(b[3], top[3])] : b);
    } else if (op.op === "unclip")
      open.pop();
    else if (open.length)
      room.set(op, open.at(-1));
  }
  const within = (op, b) => {
    const c = room.get(op);
    return c ? [Math.max(b[0], c[0]), Math.max(b[1], c[1]), Math.min(b[2], c[2]), Math.min(b[3], c[3])] : b;
  };
  const boxOf = (op) => within(op, placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]]));
  const back = (t = [1, 0, 0, 1, 0, 0], x, y) => {
    const d = t[0] * t[3] - t[1] * t[2] || 1, u = x - t[4], v = y - t[5];
    return [(t[3] * u - t[2] * v) / d, (t[0] * v - t[1] * u) / d];
  };
  const onRing = (op, x, y, slack = 1, outer = slack) => {
    const [u, v] = back(op.t, x, y), mx = op.local[0] + op.local[2] / 2, my = op.local[1] + op.local[3] / 2, r = Math.min(op.local[2], op.local[3]) / 2, half = (op.lineWidth ?? 1) / 2, d = Math.hypot(u - mx, v - my);
    if (!(d > r - half + slack && d < r + half - outer))
      return false;
    if (!op.trim)
      return true;
    const turn = (Math.atan2(v - my, u - mx) / (2 * Math.PI) + 1) % 1;
    return turn >= Math.min(...op.trim) && turn <= Math.max(...op.trim);
  };
  const seen = layout.paint.filter((op) => op.op !== "clip" && op.op !== "unclip" && Array.isArray(op.local) && strength(op) >= 0.3);
  const place = new Map(layout.paint.map((op, i) => [op, i]));
  const panels = layout.paint.filter((op) => op.op === "fill" && !op.isPicture && Array.isArray(op.local) && strength(op) >= 0.8).map((op) => ({ at: place.get(op), box: boxOf(op) }));
  const hidden = (under, over, box) => {
    const from = place.get(under), to = place.get(over);
    return panels.some((p) => p.at > from && p.at < to && shared(p.box, box) >= 0.9 * areaOf(box));
  };
  const meetOf = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
  const texts = seen.filter((op) => op.op === "text" && op.lines.length);
  const wordsOf = (op) => op.lines.map((line) => line.text).join(" ");
  const short = unique(layout.paint.filter((op) => op.op === "text" && op.truncated && !isFree(op)).map((op) => op.lines.at(-1)?.text ?? ""));
  if (short.length) {
    const rest = " in dots. Each text must be whole: fewer words, one more line, smaller type, one part less beside it, or for a single value `minScale: 0.7`. Long text from the web (a headline has up to 100 characters): show fewer items, each with the lines that it needs, in smaller type, and never 1 text split over 2 rows. Do not cut it in the code: a headline that stops in its middle is a bug too";
    addWords("B1", short, short.slice(0, 3).map((s) => quote(s.length > 30 ? firstChars(s, 14) + " ... " + chars(s).slice(-14).join("") : s, 33)), "ends" + rest, "end" + rest);
  }
  const slivers = unique(layout.paint.filter((op) => op.op === "text" && !op.truncated && Array.isArray(op.local) && op.lines.some((line) => line.width > op.local[2] + 2)).map(wordsOf));
  if (slivers.length) {
    const said = (verb, what) => verb + " less room than the letters are wide, so the iPhone cuts " + what + ". The row is too full: one part less in it, smaller type, or `minScale`";
    addWords("B1", slivers, slivers.slice(0, 3).map((s) => quote(s, 30)), said("has", "it"), said("have", "them"));
  }
  const [ANY] = MARGINS, near = layout.paint.filter((op) => op.op === "text" && op.near && !op.truncated && !isFree(op));
  let tries = held(Math.floor(800 / layout.paint.length), 2, 8);
  const isTight = (op, share) => op.near <= share && tries-- > 0 && layout.isCutWhenWider(op, share), tight = unique(near.filter((op) => op.lines.length === 1 && isTight(op, marginOf(wordsOf(op), code))).map(wordsOf));
  if (tight.length) {
    const rest = " by less than " + Math.round(Math.max(...tight.map((s) => marginOf(s, code))) * 100) + "% of the width. The iPhone's own words for a date or a time can be longer than this sandbox's, and then the end is cut. Leave room: fewer words, one more line, or a lower `minScale`";
    addWords("B2", tight, tight.slice(0, 3).map((s) => quote(s, 30)), "fits" + rest, "fit" + rest, { isMargin: true });
  }
  const full = unique(near.filter((op) => op.lines.length > 1 && isTight(op, ANY)).map(wordsOf));
  if (full.length) {
    const rest = " all lines, with less than " + ANY * 100 + "% of the width to spare. On the iPhone a word can go to the next line, and then the end is cut. Leave room: one more line, fewer words, smaller type, or `minScale`";
    addWords("B2", full, full.slice(0, 3).map((s) => quote(s, 30)), "fills" + rest, "fill" + rest, { isMargin: true });
  }
  const halves = layout.paint.find((op) => op.op === "text" && op.split);
  if (halves)
    add("B3", 1, quote(halves.lines.map((line) => line.text).join(" / "), 30) + ": a word is broken in its middle, since its place is too narrow. Give it `lineLimit: 1` and more width, smaller type, a shorter word or an icon");
  const isArt = (op) => /^[\s\u2500-\u259F\u2800-\u28FF]*$/.test(wordsOf(op));
  const marks = [
    ...texts.filter((op) => !isArt(op)).flatMap((op) => lettersOf(op).map((box) => ({ op, box: within(op, box) }))),
    ...seen.filter((op) => op.op === "symbol").map((op) => {
      const b = boxOf(op), dx = (b[2] - b[0]) * 0.12, dy = (b[3] - b[1]) * 0.12;
      return { op, box: [b[0] + dx, b[1] + dy, b[2] - dx, b[3] - dy] };
    })
  ];
  const nameOfMark = (op) => op.op === "text" ? quote(wordsOf(op)) : "the icon " + quote(op.name);
  outer:
    for (let i = 0;i < marks.length; i++) {
      for (let j = i + 1;j < marks.length; j++) {
        const a = marks[i], b = marks[j];
        if (a.op === b.op)
          continue;
        if (a.op.op === "symbol" && b.op.op === "symbol") {
          const [p, q] = [a, b].map((mark) => {
            const m = boxOf(mark.op), dx = (m[2] - m[0]) * 0.05, dy = (m[3] - m[1]) * 0.05;
            return [m[0] + dx, m[1] + dy, m[2] - dx, m[3] - dy];
          }), least = Math.min(areaOf(p), areaOf(q));
          if (least > 4 && least * 4 > Math.max(areaOf(p), areaOf(q)) && shared(p, q) >= 0.12 * least && shared(p, q) <= 0.8 * least && !hidden(a.op, b.op, meetOf(p, q))) {
            add("B4", shared(p, q), nameOfMark(b.op) + " lies half on " + nameOfMark(a.op) + ". Give each its own room");
            break outer;
          }
          continue;
        }
        if (a.op.op === "text" && b.op.op === "text" && wordsOf(a.op) === wordsOf(b.op) && Math.hypot(a.box[0] - b.box[0], a.box[1] - b.box[1]) < 3)
          continue;
        const [low, high] = place.get(a.op) < place.get(b.op) ? [a, b] : [b, a];
        if (shared(a.box, b.box) >= 0.15 * Math.min(areaOf(a.box), areaOf(b.box)) && Math.min(areaOf(a.box), areaOf(b.box)) > 4 && !hidden(low.op, high.op, meetOf(a.box, b.box))) {
          add("B4", shared(a.box, b.box), nameOfMark(high.op) + " lies on " + nameOfMark(low.op) + ". Give each its own room");
          break outer;
        }
      }
    }
  for (const op of seen) {
    if (op.op === "stroke" && op.shape === "circle" && (op.lineWidth ?? 1) >= 3) {
      const r = Math.min(op.local[2], op.local[3]) / 2, half = op.lineWidth / 2;
      const along = (box) => {
        const all = [];
        const step = Math.max(2, (box[2] - box[0]) / 500), steps = Math.min(Math.ceil((box[2] - box[0]) / step), 500);
        for (let k = 0;k <= steps; k++)
          for (const y of [box[1], (box[1] + box[3]) / 2, box[3]])
            all.push([Math.min(box[0] + k * step, box[2]), y]);
        return all;
      };
      const margin = (text) => Math.max(1.5, 3 - 0.05 * text.font.size);
      const hit = texts.find((text) => place.get(text) > place.get(op) && lettersOf(text).some((box) => !hidden(op, text, box) && along(box).some(([x, y]) => onRing(op, x, y, -margin(text), -1.5))));
      if (hit)
        add("B5", 1, quote(wordsOf(hit)) + " runs onto the line of a ring. Inside a ring of " + Math.round(2 * r) + " pt with a line of " + Math.round(op.lineWidth) + " a text has " + Math.round(2 * (r - half) * 0.8) + " pt of width: give it that as `width`, with `lineLimit: 1` and `minScale`, or write fewer digits");
    }
    if (op.op === "chart" && (op.kind === "line" || op.kind === "area")) {
      const line = chartPlot(op).points;
      if (line.length < 2 || line.some((point) => point.series !== undefined))
        continue;
      const values = line, at = (i) => placed(op.t, [line[i].px, line[i].py, line[i].px, line[i].py]);
      const after = layout.paint.indexOf(op);
      const hit = texts.find((text) => layout.paint.indexOf(text) > after && lettersOf(text).some((box) => {
        if (hidden(op, text, box))
          return false;
        let inside = 0;
        for (let i = 0;i + 1 < values.length; i++) {
          const a = at(i), b = at(i + 1);
          for (let k = 0;k < 4; k++) {
            const x = a[0] + (b[0] - a[0]) * k / 4, y = a[1] + (b[1] - a[1]) * k / 4;
            if (x > box[0] && x < box[2] && y > box[1] + 1 && y < box[3] - 1)
              inside++;
          }
        }
        return inside >= 2;
      }));
      if (hit)
        add("B6", 1, "the line of a Chart runs through " + quote(wordsOf(hit)) + ". Give the chart room of its own under or beside the text, or keep it lower than the text (a smaller `height`)");
    }
  }
  const every = layout.paint.filter((op) => op.op !== "clip" && op.op !== "unclip" && Array.isArray(op.local) && strength(op) >= 0.05).map((op) => ({ op, box: boxOf(op) })).filter((d) => d.box[2] - d.box[0] > 0.5 && d.box[3] - d.box[1] > 0.5);
  const flat = layout.paint.find((op) => ["dots", "chart", "gauge", "progress"].includes(op.op) && Array.isArray(op.local) && (op.local[2] < 4 || op.local[3] < (op.op === "progress" ? 1 : 4)));
  if (flat) {
    const stack = typeof flat.path === "string" ? flat.path.split(".").slice(0, -1).join(".") : undefined, head = layout.paint.find((op) => op.op === "text" && op.lines.length && typeof op.path === "string" && stack !== undefined && op.path.split(".").slice(0, -1).join(".") === stack);
    add("B17", 1, "the " + { dots: "Dots", chart: "Chart", gauge: "Gauge", progress: "Progress" }[flat.op] + (head ? " at " + quote(head.lines.map((line) => line.text).join(" ")) : "") + " has " + Math.round(flat.local[2]) + " x " + Math.round(flat.local[3]) + " pt, so nobody sees it: " + (flat.op === "dots" && flat.local[2] >= 100 ? flat.across + " columns in that width make dots of " + Math.round(flat.local[2] / (flat.across + (flat.across - 1) * flat.gap)) + " pt. A Dots keeps the shape of its grid: give it fewer columns and more rows, or fewer values in this family" : 'a List, a Spacer or a part with `maxHeight: "infinity"` beside it took the room. Give it a `height`, or show fewer parts in this state'));
  }
  const grids = every.filter(({ op }) => op.op === "dots" && op.across >= 5 && Math.abs(op.t?.[1] ?? 0) < 0.01).map(({ op, box }) => {
    const side = (box[2] - box[0]) / (op.across + (op.across - 1) * op.gap), rows = new Map;
    for (const { op: text, box: at } of every) {
      if (text.op !== "text" || text.lines.length !== 1 || typeof text.path !== "string" || !wordsOf(text).trim() || at[3] - at[1] < 4)
        continue;
      const edge = at[3] <= box[1] + 4 && at[3] >= box[1] - 16 ? "over" : at[1] >= box[3] - 4 && at[1] <= box[3] + 16 ? "under" : undefined;
      if (!edge)
        continue;
      for (const up of [1, 2]) {
        const key = edge + " " + up + " " + text.path.split(".").slice(0, -up).join(".");
        if (!rows.has(key))
          rows.set(key, []);
        rows.get(key).push(text);
      }
    }
    const pitch = side * (1 + op.gap);
    return {
      box,
      rows: [...rows.values()].filter((row) => row.length === op.across && row.every((text) => [...wordsOf(text).trim()].length <= 3)).map((row) => {
        const middles = row.map((text) => lettersOf(text)[0]).map((b) => (b[0] + b[2]) / 2).sort((a, b) => a - b), step = (middles.at(-1) - middles[0]) / (row.length - 1);
        return {
          row,
          fits: middles.every((x, i) => Math.abs(x - (box[0] + side / 2 + i * pitch)) < pitch / 2),
          isOwn: Math.min(middles.at(-1), box[2]) - Math.max(middles[0], box[0]) >= (box[2] - box[0]) / 2 && step >= pitch / 2 && step < pitch * (op.across === 7 ? 8 : 3)
        };
      })
    };
  });
  const fitting = new Set(grids.flatMap((grid) => grid.rows.filter((one) => one.fits).map((one) => one.row[0])));
  for (const { box, rows } of grids) {
    const missed = rows.find((one) => one.isOwn && !fitting.has(one.row[0]));
    if (!missed || rows.some((one) => one.fits))
      continue;
    add("B20", 1, "the labels " + quote(missed.row.map((text) => wordsOf(text).trim()).join(" ")) + " do not stand at their columns: the Dots is " + Math.round(box[2] - box[0]) + " x " + Math.round(box[3] - box[1]) + " pt. Give the labels and the Dots the same `width`, and the Dots a `height` of at least width x rows / columns: with less height it gets narrower");
    break;
  }
  for (const { op } of every) {
    if (op.op !== "stroke" || strength(op) < 0.12 || !["path", "circle", "ellipse"].includes(op.shape) || op.shape === "circle" && (op.lineWidth ?? 1) >= 3)
      continue;
    const dense = [];
    for (const piece of pieces(op.shape, op.local, op.d)) {
      const points = piece.isClosed ? [...piece.points, piece.points[0]] : piece.points;
      for (let i = 0;i + 1 < points.length && dense.length < 4000; i++) {
        const [a, b] = [points[i], points[i + 1]], steps = Math.min(Math.max(Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2), 1), 200);
        for (let k = 0;k < steps; k++)
          dense.push([a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps]);
      }
    }
    const [from, to] = Array.isArray(op.trim) ? [Math.min(...op.trim), Math.max(...op.trim)] : [0, 1];
    const line = dense.slice(Math.floor(from * dense.length), Math.ceil(to * dense.length)).map(([x, y]) => placed(op.t, [x, y, x, y])).filter((p) => {
      const c = room.get(op);
      return !c || p[0] >= c[0] && p[0] <= c[2] && p[1] >= c[1] && p[1] <= c[3];
    });
    const crosses = (box) => line.filter((p) => p[0] > box[0] && p[0] < box[2] && p[1] > box[1] + 1 && p[1] < box[3] - 1).length >= 2;
    const kin = (other) => typeof op.path === "string" && typeof other.path === "string" && (other.path.startsWith(op.path + ".") || op.path.startsWith(other.path + "."));
    const word = texts.find((text) => !kin(text) && lettersOf(text).some((box) => !hidden(op, text, box) && crosses(box)));
    if (word) {
      add("B14", 1, "a drawn line runs through " + quote(wordsOf(word)) + ". Give each its own room: move the words, or make the drawing smaller");
      break;
    }
  }
  for (const control of [...layout.controls ?? [], ...layout.dimmed ?? []]) {
    const [, , cw, ch] = control.frame, mine = (path) => typeof path === "string" && (path === control.path || path.startsWith(control.path + ".") || control.path.startsWith(path + "."));
    if (!(cw > 0 && ch > 0) || control.action === "__page")
      continue;
    const faces = every.filter(({ op }) => typeof op.path === "string" && (op.path === control.path || op.path.startsWith(control.path + "."))).map((d) => d.box);
    if (!faces.length)
      continue;
    const face = faces.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
    const top = every.find(({ op }) => typeof op.path === "string" && (op.path === control.path || op.path.startsWith(control.path + "."))).op;
    const under = every.find(({ op, box }) => {
      if (mine(op.path) || place.get(op) > place.get(top) || hidden(op, top, meetOf(box, face)))
        return false;
      if (op.op === "text")
        return strength(op) >= 0.3 && lettersOf(op).some((b) => shared(b, face) >= 0.15 * Math.min(areaOf(b), areaOf(face)));
      if (op.op === "symbol")
        return strength(op) >= 0.3 && shared(box, face) >= 0.2 * Math.min(areaOf(box), areaOf(face));
      if (op.op !== "stroke" || op.shape !== "circle" || (op.lineWidth ?? 1) < 4)
        return false;
      const fx = (face[0] + face[2]) / 2, fy = (face[1] + face[3]) / 2, fr = Math.min(face[2] - face[0], face[3] - face[1]) / 2 * 0.8;
      return onRing(op, fx, fy, 0) || Array.from({ length: 12 }, (_, k) => k * Math.PI / 6).filter((a) => onRing(op, fx + fr * Math.cos(a), fy + fr * Math.sin(a), 0)).length >= 2;
    });
    if (under) {
      add("B7", 1, nameOfControl(control) + " lies over " + (under.op.op === "text" ? quote(under.op.lines[0]?.text, 20) : under.op.op === "symbol" ? "the icon " + quote(under.op.name) : "the line of a ring") + ". Give the control room of its own: a row or a column beside it" + (under.op.op === "stroke" ? ", or a smaller ring" : "") + ". Only over a panel that hides what is under it can a control lie on the content");
      break;
    }
  }
  const inControl = (op) => typeof op.path === "string" && [...layout.controls ?? [], ...layout.dimmed ?? []].some((c) => op.path === c.path || op.path.startsWith(c.path + "."));
  for (const control of [...layout.controls ?? [], ...layout.dimmed ?? []]) {
    if (!(control.frame[2] > 0 && control.frame[3] > 0) || control.action === "__page")
      continue;
    const own_ = ({ op }) => typeof op.path === "string" && (op.path === control.path || op.path.startsWith(control.path + "."));
    const faces = every.filter(own_);
    if (!faces.length)
      continue;
    const face = faces.map((d) => d.box).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]), top = faces[0].op;
    const fx = (face[0] + face[2]) / 2, fy = (face[1] + face[3]) / 2, rx = (face[2] - face[0]) / 2 * 0.8, ry = (face[3] - face[1]) / 2 * 0.8;
    const points = [
      [fx, fy],
      ...Array.from({ length: 12 }, (_, k) => [fx + rx * Math.cos(k * Math.PI / 6), fy + ry * Math.sin(k * Math.PI / 6)])
    ];
    const part = every.find(({ op, box }) => {
      if (op.op !== "fill" || op.shape === "path" || op.isPicture || strength(op) < 0.5 || place.get(op) > place.get(top))
        return false;
      if (typeof op.path === "string" && (control.path.startsWith(op.path + ".") || inControl(op)))
        return false;
      const isDisc = (op.shape === "circle" || op.shape === "ellipse") && box[0] >= 0 && box[1] >= 0 && box[2] <= W && box[3] <= H && Math.max(box[2] - box[0], box[3] - box[1]) < 1.3 * Math.min(box[2] - box[0], box[3] - box[1]);
      if (!isDisc && (box[2] - box[0] >= W * 0.75 || box[3] - box[1] >= H * 0.75) || Math.min(box[2] - box[0], box[3] - box[1]) < 8 || hidden(op, top, meetOf(box, face)))
        return false;
      if (isDisc && (box[2] - box[0] >= W * 0.75 || box[3] - box[1] >= H * 0.75) && face[2] - face[0] >= (box[2] - box[0]) / 2)
        return false;
      const hits = points.filter(([x, y]) => {
        const [u, v] = back(op.t, x, y);
        return inside(op.shape === "concentric" ? "rrect" : op.shape, u - op.local[0], v - op.local[1], op.local[2], op.local[3], op.radius);
      }).length;
      if (hits >= 3 && hits <= 10)
        return true;
      if (areaOf(box) >= areaOf(face))
        return false;
      const mx = (box[0] + box[2]) / 2, my = (box[1] + box[3]) / 2, sx = (box[2] - box[0]) / 2 * 0.8, sy = (box[3] - box[1]) / 2 * 0.8;
      const covered = [
        [mx, my],
        ...Array.from({ length: 12 }, (_, k) => [mx + sx * Math.cos(k * Math.PI / 6), my + sy * Math.sin(k * Math.PI / 6)])
      ].filter(([x, y]) => inside("capsule", x - face[0], y - face[1], face[2] - face[0], face[3] - face[1])).length;
      return covered >= 3 && covered <= 10;
    });
    if (part) {
      add("B13", 1, nameOfControl(control) + " lies half on a drawn shape of " + Math.round(part.box[2] - part.box[0]) + "x" + Math.round(part.box[3] - part.box[1]) + " pt. Give the control room of its own beside the drawing, or make the drawing smaller");
      break;
    }
  }
  for (const { op, box } of every) {
    const isRound = (op.shape === "circle" || op.shape === "ellipse") && (op.op === "fill" || op.op === "stroke") && strength(op) >= 0.08;
    if (isScene(layout) && op.shape === "path" || op.isPicture || Math.max(box[2] - box[0], box[3] - box[1]) < 12 || !(isRound || op.op === "fill" && strength(op) >= 0.5))
      continue;
    const w = box[2] - box[0], h = box[3] - box[1];
    if (w > W * 0.6 || h > H * 0.6)
      continue;
    const isFaint = strength(op) < 0.5 || op.op === "stroke";
    if ((isRound || op.shape === "path") && op.t && (Math.abs(op.t[1]) > 0.000001 || Math.abs(op.t[2]) > 0.000001))
      continue;
    if (isObject(op.style) && Array.isArray(op.style.radial) && (color(op.style.radial.at(-1), "light")?.a ?? 1) <= 0.05)
      continue;
    const [out, points, side] = [
      [-box[0] / w, -box[0], "left"],
      [-box[1] / h, -box[1], "top"],
      [(box[2] - W) / w, box[2] - W, "right"],
      [(box[3] - H) / h, box[3] - H, "bottom"]
    ].sort((a, b) => b[0] - a[0])[0];
    const [gap, where] = [
      [box[0], "left"],
      [box[1], "top"],
      [W - box[2], "right"],
      [H - box[3], "bottom"]
    ].sort((a, b) => a[0] - b[0])[0];
    const near = out > 0.01 ? side : where, strip = near === "left" ? [box[0], box[1], Math.min(box[2], 10), box[3]] : near === "top" ? [box[0], box[1], box[2], Math.min(box[3], 10)] : near === "right" ? [Math.max(box[0], W - 10), box[1], box[2], box[3]] : [box[0], Math.max(box[1], H - 10), box[2], box[3]];
    if (every.slice(every.findIndex((d) => d.op === op) + 1).some((d) => d.op.op === "fill" && !d.op.isPicture && strength(d.op) >= 0.9 && d.box[0] <= Math.max(strip[0], 0) + 1 && d.box[1] <= Math.max(strip[1], 0) + 1 && d.box[2] >= Math.min(strip[2], W) - 1 && d.box[3] >= Math.min(strip[3], H) - 1))
      continue;
    if (out <= 0.01 && gap > 0.5 && gap < 5 && !isFaint)
      add("B8", 0.01, "a shape of " + Math.round(w) + "x" + Math.round(h) + " pt stands " + Math.round(gap) + " pt from the " + where + " edge of the widget, which looks like a cut. A drawing stays 8 pt inside: make it smaller, and mind what `offset`, `rotation` and `scale` add to its box. Or, if it rises from behind the edge, end it AT the edge or let it leave by a tenth or more");
    if (out > 0.01 && out < 0.08 && !(isFaint && side === "bottom"))
      add("B8", out, "a shape of " + Math.round(w) + "x" + Math.round(h) + " pt sticks " + Math.ceil(points) + " pt out of the widget at the " + side + ", so the edge cuts it. A drawing stays 8 pt inside: make it smaller, and mind what `offset`, `rotation` and `scale` add to its box. Or, if it rises from behind the edge, end it AT the edge or let it leave by a tenth or more");
  }
  for (const { op, box } of every) {
    const w = box[2] - box[0], h = box[3] - box[1];
    if (op.op !== "fill" || op.isPicture || strength(op) < 0.3 || Math.max(w, h) > 14 || Math.min(w, h) < 3)
      continue;
    const stackOf = (o) => typeof o.path === "string" ? o.path.split(".").slice(0, -1).join(".") : undefined, isSpeck = (d) => d.op.op === "fill" && Math.max(d.box[2] - d.box[0], d.box[3] - d.box[1]) <= 14;
    const isOwn = (text) => stackOf(op) !== undefined && stackOf(text) === stackOf(op) && every.filter((d) => isSpeck(d) && stackOf(d.op) === stackOf(op)).length <= 2;
    const isPlate = (text, letters) => op.path === text.path || box[0] <= letters[0] + 0.5 && box[1] <= letters[1] + 0.5 && box[2] >= letters[2] - 0.5 && box[3] >= letters[3] - 0.5;
    const word = layout.paint.find((text) => text.op === "text" && text.lines.length && strength(text) >= 0.3 && !isOwn(text) && Math.min(w, h) >= 0.2 * text.font.size && lettersOf(text).some((letters) => shared(box, letters) >= 0.5 * w * h && !isPlate(text, letters)));
    if (word) {
      add("B18", 1, "a speck of " + Math.round(w) + " x " + Math.round(h) + " pt lies on the letters of " + quote(word.lines.map((line) => line.text).join(" ")) + ". Keep stars, sparkles and confetti out of the room of the words: give them only the open part of the ground, or another seed");
      break;
    }
  }
  const bars = every.filter(({ op, box }) => op.op === "fill" && !op.isPicture && !isShade(op.style) && !inControl(op) && strength(op) <= 0.25 && box[3] - box[1] <= 14 && box[2] - box[0] >= 24 && (box[2] - box[0]) / (box[3] - box[1]) >= 2.5 && !every.some((o) => o.op !== op && o.op.op !== "fill" ? shared(o.box, box) > 1 : o.op !== op && strength(o.op) > 0.25 && areaOf(o.box) <= areaOf(box) * 1.05 && shared(o.box, box) > 1));
  const rowsOfWords = texts.flatMap(lettersOf), lone = bars.filter((b) => !rowsOfWords.some((t) => Math.min(t[3], b.box[3]) - Math.max(t[1], b.box[1]) > 1));
  const middles = lone.map((b) => Math.round((b.box[0] + b.box[2]) / 2)), stacked = lone.filter((_, i) => middles.filter((m) => Math.abs(m - middles[i]) <= 1).length >= 5 && new Set(lone.map((b) => Math.round(b.box[0]))).size > lone.length / 2);
  const ghosts = lone.filter((b) => !stacked.includes(b));
  if (ghosts.length >= 6 && ghosts.length <= 24 && new Set(ghosts.map((b) => Math.round(b.box[1] / 4))).size >= 3)
    add("B9", ghosts.length, ghosts.length + " faint bars stand where words belong, which looks like a list that did not load. With nothing to list yet, show 1 calm icon and 2 or 3 words, or what comes next, and give the room to what is true already");
  return all;
}

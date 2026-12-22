import path from "node:path";
import fs from "node:fs";
import { chartPlot } from "../picture.mjs";
import { ROOT } from "./root.mjs";
import { dateOf, dbl, finite, intervalOf, isObject, jsonText, prefix, quote, str, zoneOf } from "./values.mjs";
import { walk } from "./node.mjs";
import { placed, strength } from "./paint.mjs";
import {
  BARE_DATE,
  COUNT_AT_DATE,
  DAY,
  HOURS_TOO,
  ONE_MANY,
  ONLY_MANY,
  WEEKDAYS,
  WORD_AT_DATE,
  clockTimesIn,
  datedIn,
  dayCountIn,
  daysBetween,
  monthDaysIn,
  namesOfCalendar,
  weekdaysOf,
  weeksOf
} from "./dates.mjs";
import { designProblems } from "./design.mjs";
import { DAYS } from "./limits.mjs";
import { isLive } from "./updates.mjs";
export function wordsOn(layout) {
  const items = [], share = (k) => Math.round(Math.min(Math.max(k, 0), 1) * 100) + "%", short = (v) => String(Math.round(v * 100) / 100);
  for (const op of layout?.paint ?? []) {
    if (!Array.isArray(op.local) || strength(op) < 0.05)
      continue;
    const box = placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]]);
    let text;
    if (op.op === "text")
      text = op.lines.map((line) => line.text).join(" ").trim();
    else if (op.op === "symbol")
      text = "[" + op.name + "]";
    else if (op.op === "gauge")
      text = "[gauge " + share((op.value - op.low) / Math.max(op.high - op.low, 0.000000001)) + "]" + [op.label, op.valueLabel].filter(Boolean).map((s) => " " + s).join("");
    else if (op.op === "progress")
      text = "[bar " + share(op.value) + "]";
    else if (op.op === "switch")
      text = "[switch " + (op.isOn ? "on" : "off") + "]";
    else if (op.op === "stroke" && op.trim && (op.lineWidth ?? 1) >= 3)
      text = "[ring " + share(Math.abs(op.trim[1] - op.trim[0])) + "]";
    else if (op.op === "chart") {
      const values = (Array.isArray(op.data) ? op.data.slice(0, 200) : []).map((d) => isObject(d) ? finite(d.y) : finite(d)).filter((v) => v !== undefined);
      text = "[" + op.kind + " chart, " + values.length + " values" + (values.length ? ": " + (values.length <= 8 ? values.map(short).join(", ") : values.slice(0, 3).map(short).join(", ") + " ... " + values.slice(-2).map(short).join(", ") + ", from " + short(Math.min(...values)) + " to " + short(Math.max(...values))) : "") + "]";
    } else if (op.op === "dots")
      text = "[" + op.data.length + " dots, " + op.data.filter((d) => typeof d === "number" ? d > 0 : d !== null).length + " of them filled]";
    if (text)
      items.push({ text, x: box[0], y: (box[1] + box[3]) / 2 });
  }
  for (const bar of barsOf(layout))
    if (bar.made)
      items.push({ text: "[bar " + share(bar.k) + "]", x: bar.box[0], y: (bar.box[1] + bar.box[3]) / 2 });
  items.sort((a, b) => a.y - b.y);
  const rows = [];
  for (const item of items) {
    const row = rows.at(-1);
    if (row && item.y - row.y < 6)
      row.items.push(item);
    else
      rows.push({ y: item.y, items: [item] });
  }
  const lines = rows.map((row) => row.items.sort((a, b) => a.x - b.x).map((item) => item.text).join("  "));
  const out = [];
  for (const line of lines) {
    const last = out.at(-1);
    if (last && last.line === line)
      last.times += 1;
    else
      out.push({ line, times: 1 });
  }
  const all = out.map((o) => prefix(o.line, 160) + (o.times > 1 ? "  (x" + o.times + ")" : ""));
  return all.length > 30 ? [...all.slice(0, 28), "... " + (all.length - 28) + " more rows"] : all;
}
function groupsOf(values, gap) {
  const out = [];
  for (const v of [...values].sort((a, b) => a - b)) {
    const last = out.at(-1);
    if (last && v - last.at(-1) <= gap)
      last.push(v);
    else
      out.push([v]);
  }
  return out.map((g) => g.reduce((a, b) => a + b, 0) / g.length);
}
const closest = (list, v) => list.reduce((best, c, i) => Math.abs(c - v) < Math.abs(list[best] - v) ? i : best, 0);
const middle = (box) => [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
function monthGridOf(texts) {
  let cells = texts.filter((t) => /^\d{1,2}$/.test(t.text.trim()) && Number(t.text) >= 1 && Number(t.text) <= 31).map((t) => ({ n: Number(t.text), x: middle(t.box)[0], y: middle(t.box)[1], h: t.box[3] - t.box[1] }));
  if (cells.length < 28)
    return;
  const usual = cells.map((c) => c.h).sort((a, b) => a - b)[cells.length >> 1];
  cells = cells.filter((c) => c.h <= usual * 1.8 && c.h >= usual * 0.55);
  let ys = groupsOf(cells.map((c) => c.y), 3);
  const steps = ys.slice(1).map((y, i) => y - ys[i]), pitch = [...steps].sort((a, b) => a - b)[steps.length >> 1];
  let best = [0, 0];
  for (let i = 0, from = 0;i <= steps.length; i++) {
    if (i - from > best[1] - best[0])
      best = [from, i];
    if (i < steps.length && Math.abs(steps[i] - pitch) > pitch * 0.25)
      from = i + 1;
  }
  ys = ys.slice(best[0], best[1] + 1);
  cells = cells.filter((c) => ys.some((y) => Math.abs(y - c.y) <= 3));
  const xs = groupsOf(cells.map((c) => c.x), 5);
  if (cells.length < 28 || cells.length > 42 || xs.length !== 7 || ys.length < 4 || ys.length > 6)
    return;
  cells = cells.map((c) => ({ n: c.n, at: closest(ys, c.y) * 7 + closest(xs, c.x) })).sort((a, b) => a.at - b.at);
  if (new Set(cells.map((c) => c.at)).size !== cells.length)
    return;
  const rowOf = (r) => cells.filter((c) => Math.floor(c.at / 7) === r), runs = (r) => {
    const row = rowOf(r);
    return row.slice(1).every((c, i) => c.n === row[i].n + (c.at - row[i].at) || c.n <= 7 && row[i].n >= 28);
  };
  let top = 0, bottom = ys.length - 1;
  while (top < bottom && !runs(top))
    top += 1;
  while (bottom > top && !runs(bottom))
    bottom -= 1;
  cells = cells.filter((c) => c.at >= top * 7 && c.at < (bottom + 1) * 7).map((c) => ({ n: c.n, at: c.at - top * 7 }));
  ys = ys.slice(top, bottom + 1);
  const pairs = cells.slice(1).filter((c, i) => Math.floor(c.at / 7) === Math.floor(cells[i].at / 7));
  if (cells.length < 28 || ys.length < 4 || pairs.filter((c, i) => c.n === cells[cells.indexOf(c) - 1].n + 1).length < pairs.length * 0.8)
    return;
  const heads = xs.map((x) => texts.filter((t) => weekdaysOf(t.text).length && Math.abs(middle(t.box)[0] - x) <= 5 && middle(t.box)[1] < ys[0] && ys[0] - middle(t.box)[1] < 60));
  return { cells, xs, ys, head: heads.every((h) => h.length === 1) ? heads.map((h) => weekdaysOf(h[0].text)) : undefined };
}
function barsOf(layout) {
  const bars = [];
  const fills = layout.paint.filter((op) => op.op === "fill" && !op.isPicture && Array.isArray(op.local) && strength(op) >= 0.05 && op.local[2] > 0 && op.local[3] > 0 && op.local[3] <= 24 && op.local[2] / op.local[3] >= 1).map((op) => ({ op, box: placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]]) }));
  for (const op of layout.paint) {
    if (!Array.isArray(op.local) || strength(op) < 0.05)
      continue;
    const box = placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]]);
    if (op.op === "progress")
      bars.push({ box, k: op.value, round: op.circular });
    else if (op.op === "gauge")
      bars.push({
        box,
        k: (op.value - op.low) / Math.max(op.high - op.low, 0.000000001),
        round: op.style !== "linear" && op.style !== undefined && !op.rows
      });
    else if (op.op === "stroke" && op.shape === "circle" && op.trim && Math.min(...op.trim) === 0 && (op.lineWidth ?? 1) >= 3)
      bars.push({ box, k: Math.max(...op.trim), round: true });
  }
  fills.forEach((track, i) => {
    const w = track.box[2] - track.box[0];
    if (w < 39.99 || w / (track.box[3] - track.box[1]) < 4)
      return;
    const fill = fills.slice(i + 1).find((f) => Math.abs(f.box[0] - track.box[0]) < 1 && Math.abs(f.box[1] - track.box[1]) < 1 && Math.abs(f.box[3] - track.box[3]) < 1 && f.box[2] <= track.box[2] + 1);
    if (fill)
      bars.push({ box: track.box, k: (fill.box[2] - fill.box[0]) / w, round: false, made: true });
  });
  return bars;
}
export function overList(root) {
  const found = [];
  const texts = (node, at, out) => {
    if (node.props?.height !== undefined || node.props?.fixedSize !== undefined)
      return;
    if (node.type === "Text")
      out.push(at);
    (node.children ?? []).forEach((child, i) => texts(child, at + "." + i, out));
  };
  const visit = (node, at) => {
    const list = node.type === "VStack" ? (node.children ?? []).findIndex((child) => child.type === "List") : -1;
    if (list > 0)
      node.children.slice(0, list).forEach((child, i) => texts(child, at + "." + i, found));
    (node.children ?? []).forEach((child, i) => visit(child, at + "." + i));
  };
  visit(root, "0");
  return found;
}
export function wrongLines(layout, now, sources = [], isLater = false, items = new Map, asked = []) {
  const all = [], add = (id, text) => {
    if (!all.some((p) => p.id === id))
      all.push({ id, amount: 1, text });
  };
  if (!layout?.paint)
    return all;
  for (const op of layout.paint) {
    if (op.op !== "text" || !op.lines.length)
      continue;
    const shown = op.lines.map((line) => line.text).join(" ").replace(/\s+/g, " ").trim();
    if (!sources.includes(shown) && !items.has(shown) && /^(?!your? )(?:\p{L}+ ){0,2}\p{L}+s (?:plot|land|appear|show up|will appear|will show(?: up)?) here\.?$|\bplaceholder\b|\blorem ipsum\b|^an? (?:sample|dummy) (?:text|explanation|description|title|item|entry|value)\b/iu.test(shown))
      add("W15", quote(shown, 40) + ` reads as a builder's note, not as words for the person. An empty part says what the person can do next ("Log your first reading"), or shows its empty form with no words`);
  }
  for (const op of layout.paint) {
    if (op.op !== "text" || !op.lines.length || op.truncated)
      continue;
    const shown = op.lines.map((line) => line.text).join(" ").replace(/\s+/g, " ").replace(/(…|\.\.\.)$/, "").trim();
    if (shown.length < 24 || /[.!?:;]$/.test(shown))
      continue;
    if (!sources.includes(shown) && sources.some((s) => s.length >= shown.length + 10 && s.startsWith(shown) && !/^\s*[|\u00B7\u2022\u2013\u2014,:;()\[\]<\/-]/.test(s.slice(shown.length))))
      add("W5", quote(shown, 40) + " is the start of a longer text of the reply, cut in the code. Show the whole text: fewer items, more lines for each, smaller type");
  }
  const texts = layout.paint.filter((op) => op.op === "text" && op.lines.length && strength(op) >= 0.05).map((op) => ({
    op,
    text: op.lines.map((line) => line.text).join(" "),
    box: placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]])
  }));
  const times = new Map;
  for (const { text } of texts) {
    const s = text.replace(/\s+/g, " ").trim();
    if (s.length >= 10 && items.has(s))
      times.set(s, (times.get(s) ?? 0) + 1);
  }
  for (const [s, n] of times)
    if (n >= 3 && n > items.get(s))
      add("W16", quote(s, 30) + " stands " + n + " times in this picture: several calls got the same reply. In replies.json give each call of that address a sample of its own (a mark in the query tells the calls apart, and the key with * gets none of them). In the code drop an item that the list has already");
  const today = new Date(now), year = today.getFullYear();
  const offset = today.getTimezoneOffset(), shown = asked.length && offset ? texts.flatMap((t) => clockTimesIn(t.text)) : [];
  for (const a of asked) {
    const off = shown.some((s) => s.at === a.at) ? undefined : shown.find((s) => [offset, -offset].some((o) => ((s.at - a.at - o) % 1440 + 1440) % 1440 === 0));
    if (off)
      add("W17", quote(off.said) + " is " + Math.abs(offset) / 60 + " hours from the " + quote(a.said) + " of the request: the time was made in UTC and is shown in the zone of the person. Make it from the parts of the local day: new Date(year, month - 1, day, hour, minute)");
  }
  for (const { text } of texts) {
    const dud = /\bNaN\b|\bInvalid Date\b|\[object Object\]/.exec(text) ?? (text.trim().length <= 16 ? /\b(undefined|Infinity|null)\b/.exec(text) : null);
    if (dud)
      add("W1", quote(text, 30) + " shows " + dud[0] + ": a value is missing or no number. Guard it in the code, and show a dash or leave the part out");
    const dated = datedIn(text);
    if (dated) {
      const near = dated.days.flatMap((day) => [year - 1, year, year + 1, year + 2, year + 3, year + 4].map((y) => new Date(y, dated.month, day, 12))).filter((d) => d.getMonth() === dated.month && d - today > -200 * DAY && d - today < 1300 * DAY).sort((a, b) => Math.abs(a - today) - Math.abs(b - today));
      if (near.length && !near.some((d) => d.getDay() === dated.weekday))
        add("W2", quote(text, 40) + ": that date is a " + new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(near[0]) + " in " + near[0].getFullYear() + ". Take the weekday and the date from ONE Date object, by code, never from your head");
    }
  }
  const weeks = weeksOf(today), word = "(?:week|wk|kw|woche|semana|semaine)", isWeek = new RegExp("^(?:iso\\s+|calendar\\s+)?" + word + "\\.?$", "i"), whole = new RegExp("^(?:iso\\s+|calendar\\s+)?" + word + "\\.?\\s*#?(\\d{1,2})$", "i");
  const stackOf = (op) => typeof op.path === "string" ? op.path.split(".").slice(0, -1).join(".") : undefined;
  const named = texts.map((t) => {
    const n = whole.exec(t.text.trim())?.[1];
    if (n !== undefined)
      return Number(n);
    if (!isWeek.test(t.text.trim()))
      return;
    const beside = texts.filter((o) => /^\d{1,2}$/.test(o.text.trim()) && stackOf(o.op) !== undefined && stackOf(o.op) === stackOf(t.op));
    return beside.length === 1 ? Number(beside[0].text) : undefined;
  }).filter((n) => n !== undefined);
  const off = named.find((n) => Math.abs(n - weeks.iso) <= 2);
  if (!isLater && off !== undefined && !named.some((n) => n === weeks.iso || n === weeks.us))
    add("W3", "the widget says week " + off + ". Today is in week " + weeks.iso + " (ISO 8601" + (weeks.us !== weeks.iso ? "; " + weeks.us + " as the US counts" : ", and as the US counts") + "). Copy `weekNumber` from parts.js");
  const bars = barsOf(layout);
  for (const t of texts) {
    const shares = [];
    const alone = /^(\d+(?:\.\d+)?)\s?%$/.exec(t.text.trim());
    if (alone)
      shares.push(Number(alone[1]));
    if (!shares.length)
      continue;
    const mx = (t.box[0] + t.box[2]) / 2, my = (t.box[1] + t.box[3]) / 2;
    const near = bars.filter((b) => b.round ? mx > b.box[0] && mx < b.box[2] && my > b.box[1] && my < b.box[3] : Math.min(t.box[2], b.box[2]) - Math.max(t.box[0], b.box[0]) > 0 && Math.max(b.box[1] - t.box[3], t.box[1] - b.box[3]) <= 12 || Math.min(t.box[3], b.box[3]) - Math.max(t.box[1], b.box[1]) > 0 && Math.max(b.box[0] - t.box[2], t.box[0] - b.box[2]) <= 14);
    const inRow = (b) => !b.round && Math.min(t.box[3], b.box[3]) - Math.max(t.box[1], b.box[1]) > 0 && Math.max(b.box[0] - t.box[2], t.box[0] - b.box[2]) <= 40;
    if (near.length === 1 && !inRow(near[0]) && bars.some(inRow))
      continue;
    if (near.length !== 1)
      continue;
    const fits = (p, k) => {
      const shown = Math.min(Math.max(k, 0), 1) * 100, said = Math.min(Math.max(p, 0), 100);
      return Math.abs(shown - said) <= 7 || Math.abs(100 - shown - said) <= 7 || said <= 5 && shown <= 12;
    };
    if (!shares.some((p) => near.some((b) => fits(p, b.k))))
      add("W4", quote(t.text, 30) + " stands at a bar or ring that is " + Math.round(Math.min(Math.max(near[0].k, 0), 1) * 100) + "% full. The words and the bar must come from the same 2 numbers");
  }
  const above = (path, k) => path.split(".").slice(0, -k).join("."), pathed = texts.filter((t) => typeof t.op.path === "string");
  const within = (t, k) => k === 0 ? [t] : pathed.filter((o) => {
    const root = above(t.op.path, k);
    return root === "" || o.op.path.startsWith(root + ".");
  });
  const spoken = (d) => new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" }).format(d);
  for (const t of pathed) {
    if (t.op.truncated)
      continue;
    let count = dayCountIn(t.text);
    if (!count && /^\d{1,3}$/.test(t.text.trim()) && within(t, 1).filter((o) => /^days? (left|to go|away|until|till|remaining)\b/i.test(o.text.trim())).length === 1)
      count = { n: Number(t.text), back: false };
    if (!count)
      continue;
    for (let level = 0;level <= (count.isWord ? 0 : 1); level++) {
      const group = within(t, level), dated = group.filter((o) => monthDaysIn(o.text).length && (o === t || BARE_DATE.test(o.text.trim()))), dates = [];
      for (const o of dated)
        for (const d of monthDaysIn(o.text))
          if (!dates.some((f) => f.month === d.month && f.day === d.day))
            dates.push(d);
      if (!dates.length)
        continue;
      if (dates.length > 1)
        break;
      if (count.isWord && !WORD_AT_DATE.test(t.text.replace(/\b(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*\b/gi, " ").replace(/[\s,.·•:;()–-]+/g, " ")))
        break;
      if (!count.isWord && dated[0] === t && !COUNT_AT_DATE.test(t.text.replace(/\b(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*\b/gi, " ").replace(/[\s,.·•:;()–-]+/g, " ")))
        break;
      const spans = [year - 1, year, year + 1].map((y) => new Date(y, dates[0].month, dates[0].day, 12)).filter((d) => d.getMonth() === dates[0].month).map((d) => daysBetween(today, d) * (count.back ? -1 : 1));
      const right = spans.find((s) => (s >= 0 || count.isWord) && Math.abs(s - count.n) <= 2);
      if (right === undefined || right === count.n || right === 0 && level > 0 || right === count.n + 1 && group.some((o) => HOURS_TOO.test(o.text)))
        break;
      add("W6", quote(t.text, 30) + (dated[0] === t ? "" : " at " + quote(dated[0].text, 30)) + ": today is " + spoken(today) + ", so that date is " + (right === 0 ? "today" : Math.abs(right) + (Math.abs(right) === 1 ? " day " : " days ") + (right < 0 !== count.back ? "back" : "ahead")) + ". Count calendar days, not spans of 24 hours: copy `daysUntil` and `sayIn` from parts.js");
      break;
    }
  }
  const inWords = new Set(texts.flatMap((t) => (t.text.toLowerCase().match(/\p{L}{3,}/gu) ?? []).flatMap((w) => namesOfCalendar().flatMap(({ months }) => months.has(w) ? [months.get(w)] : []))));
  const columns = texts.filter((t) => typeof t.op.path === "string" && /^\d{1,2}$/.test(t.text.trim()) && Number(t.text) >= 1 && Number(t.text) <= 31).flatMap((t) => {
    const mates = pathed.filter((o) => o !== t && weekdaysOf(o.text).length && Math.abs(middle(o.box)[0] - middle(t.box)[0]) <= 4 && [above(o.op.path, 1), above(o.op.path, 2)].some((p) => p === above(t.op.path, 1) || p === above(t.op.path, 2)));
    return mates.length === 1 ? [{ n: Number(t.text), days: weekdaysOf(mates[0].text), label: mates[0].text.trim(), x: middle(t.box)[0], y: middle(t.box)[1] }] : [];
  });
  for (const y of isLater ? [] : groupsOf(columns.map((c) => c.y), 3)) {
    const strip = columns.filter((c) => Math.abs(c.y - y) <= 3).sort((a, b) => a.x - b.x);
    const turns = (a, b) => b.n < a.n && a.n >= 28 && b.n <= 7, steps = strip.slice(1).filter((c, i) => c.n === strip[i].n + 1 || c.n === 1 && turns(strip[i], c)).length;
    if (strip.length < 3 || strip[0].n === 1 || steps < strip.length / 2 || strip.slice(1).some((c, i) => c.n <= strip[i].n && !turns(strip[i], c)))
      continue;
    const from = (first) => {
      let d = first;
      return strip.every((c, i) => {
        for (let k = i ? 1 : 0;k <= 31; k++) {
          const e = new Date(d.getFullYear(), d.getMonth(), d.getDate() + k, 12);
          if (e.getDate() === c.n) {
            d = e;
            return c.days.includes(e.getDay());
          }
        }
        return false;
      });
    };
    if (!Array.from({ length: 446 }, (_, k) => new Date(year, today.getMonth(), today.getDate() + k - 45, 12)).some((d) => (Math.abs(d - today) <= 45 * DAY || inWords.has(d.getMonth())) && from(d)))
      add("W7", "the row " + quote(strip.map((c) => c.label + " " + c.n).join(", "), 60) + " has a weekday that does not belong to its number: today is " + spoken(today) + ". Copy `daysFrom` or `weekOf`, `partsOf` and `sayDay` from parts.js, and make each column from 1 day");
  }
  const grid = monthGridOf(texts);
  if (grid) {
    const { cells, head } = grid, firsts = head ? [0, 1, 6].filter((f) => head.every((set, column) => set.includes((f + column) % 7))) : [];
    const dateAt = (first, at) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + at - cells[0].at, 12), half = cells[cells.length >> 1].at;
    const starts = Array.from({ length: 1201 }, (_, k) => new Date(year, today.getMonth(), today.getDate() + k - 400, 12)).filter((d) => d.getDate() === cells[0].n && cells.every((c) => dateAt(d, c.at).getDate() === c.n));
    const years = new Set(texts.flatMap((t) => t.text.match(/\b20\d\d\b/g) ?? []).map(Number));
    const fitting = starts.filter((d) => (inWords.has(dateAt(d, half).getMonth()) && (years.size ? years.has(dateAt(d, half).getFullYear()) : Math.abs(dateAt(d, half) - today) <= 200 * DAY) || Math.abs(dateAt(d, half) - today) <= 45 * DAY) && (firsts.length !== 1 || d.getDay() === (firsts[0] + cells[0].at) % 7));
    const markAt = (at) => {
      const x = grid.xs[at % 7], y = grid.ys[Math.floor(at / 7)] ?? grid.ys.at(-1) + grid.ys[1] - grid.ys[0];
      return layout.paint.some((op) => (op.op === "symbol" || op.op === "text" && op.lines.some((line) => line.text.trim())) && Array.isArray(op.local) && strength(op) >= 0.05 && Math.hypot(...middle(placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]])).map((v, k) => v - [x, y][k])) <= 6);
    };
    const last = cells.at(-1), isCut = (d) => (head || inWords.size > 0) && cells[0].n === 1 && last.n > 20 && last.at % 7 !== 6 && dateAt(d, last.at + 1).getDate() !== 1 && !markAt(last.at + 1);
    if (!starts.length)
      add("W8", "the grid of days reads " + quote(cells.map((c) => c.n).join(" "), 100) + ": no month goes so. A day is missing, comes twice or leaves a hole, or the month has another length. Copy `monthGrid` and `weekdayLabels` from parts.js");
    else if (!fitting.length)
      add("W8", "the grid of days has " + cells[0].n + " as its first day" + (firsts.length === 1 ? ", under " + WEEKDAYS[(firsts[0] + cells[0].at) % 7].replace(/^./, (c) => c.toUpperCase()) : "") + ", which is not so in the month that it shows. Copy `monthGrid` and `weekdayLabels` from parts.js, with the same first weekday for both");
    else if (fitting.every(isCut))
      add("W8", "the grid of days stops at " + last.n + ", before the end of the month. Copy `monthGrid` from parts.js");
  }
  const plain = (t) => /^[-−]?\d+(?:\.\d+)?\s?[°%]?$/.exec(t.text.trim()) && {
    v: Number(t.text.trim().replace("−", "-").replace(/\s?[°%]$/, "")),
    places: (/\.(\d+)/.exec(t.text)?.[1] ?? "").length,
    x: middle(t.box)[0],
    y: middle(t.box)[1]
  };
  const figures = texts.flatMap((t) => plain(t) || []);
  for (const op of layout.paint) {
    if (op.op !== "chart" || !Array.isArray(op.local) || !["line", "area", "bar"].includes(op.kind))
      continue;
    const points = chartPlot(op).points, values = (Array.isArray(op.data) ? op.data.slice(0, 200) : []).map((d) => isObject(d) ? d.y : d).map((y) => y !== null && typeof y === "object" ? NaN : Number(y)).filter(Number.isFinite);
    if (values.length < 4 || values.length !== points.length || points.some((point) => point.series !== undefined))
      continue;
    const box = placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]]), width = box[2] - box[0];
    const placeOf = (i) => placed(op.t, [points[i].px, points[i].py, points[i].px, points[i].py])[0];
    const beside = figures.filter((f) => f.x >= box[0] - 8 && f.x <= box[2] + 8 && (f.y < box[1] ? box[1] - f.y : f.y - box[3]) > 0 && (f.y < box[1] ? box[1] - f.y : f.y - box[3]) <= 48);
    for (const y of groupsOf(beside.map((f) => f.y), 3)) {
      const row = beside.filter((f) => Math.abs(f.y - y) <= 3).sort((a, b) => a.x - b.x);
      if (row.length < 5 || row.at(-1).x - row[0].x < width * 0.6 || new Set(row.map((f) => f.v)).size < 4)
        continue;
      const starts = row.length < values.length && row.every((f, j) => Number(values[j].toFixed(f.places)) === f.v) ? [0] : [];
      if (starts.length && starts.every((s) => row.some((f, j) => Math.abs(placeOf(s + j) - f.x) > Math.max(width / row.length * 0.75, 20))))
        add("W9", "the chart has " + values.length + " values, and the row " + quote(row.map((f) => f.v).join(", "), 40) + " at it names " + row.length + " of them, but not where the chart has them: the curve and the numbers disagree. Give the chart just the values of the row, or put each number at its point");
    }
  }
  const labels = pathed.filter((t) => /^\d{1,2}$/.test(t.text.trim()) && within(t, 1).every((o) => o === t || /^[-−]?\d+\s?°[CF]?$/.test(o.text.trim())) && within(t, 1).some((o) => o !== t && /^[-−]?\d+\s?°[CF]?$/.test(o.text.trim()) && Math.abs(middle(o.box)[0] - middle(t.box)[0]) <= 6));
  for (const y of groupsOf(labels.map((t) => middle(t.box)[1]), 4)) {
    const row = labels.filter((t) => Math.abs(middle(t.box)[1] - y) <= 4).sort((a, b) => a.box[0] - b.box[0]).map((t) => Number(t.text));
    if (row.length >= 3 && Math.max(...row) >= 7 && row.every((n, i) => i === 0 || n === row[i - 1] + 1 || n <= 1 && row[i - 1] >= 23))
      add("W10", "the columns of the forecast are named " + quote(row.join(", "), 30) + ': nobody can tell if these are hours or days. Write an hour as "4 PM" or "16:00", by ctx.units.hours, and a day as "Mon" or "Mon 16"');
  }
  const one = texts.find((t) => ONE_MANY.test(t.text.trim())) ?? pathed.find((t) => t.text.trim() === "1" && within(t, 1).length === 2 && within(t, 1).some((o) => ONLY_MANY.test(o.text.trim()) && o.box[0] >= t.box[2] - 1 && Math.min(o.box[3], t.box[3]) - Math.max(o.box[1], t.box[1]) > 0));
  if (one)
    add("W11", quote(one.text.trim() === "1" ? "1 " + within(one, 1).find((o) => o !== one).text : one.text, 30) + ': after 1 the word has no s. Copy `count` from parts.js: count(n, "day")');
  for (const t of pathed) {
    const pair = /(?:^|[^\d.,])\$?(\d[\d,]*(?:\.\d+)?) ?(?:of|\/) ?\$?(\d[\d,]*(?:\.\d+)?)(?![\d/])/.exec(t.text);
    if (!pair)
      continue;
    const part = Number(pair[1].replace(/,/g, "")), whole = Number(pair[2].replace(/,/g, "")), slack = (s) => 1 / 10 ** (/\.(\d+)/.exec(s)?.[1] ?? "").length;
    if (!(whole > 1) || part > whole)
      continue;
    const low = (part - slack(pair[1])) / (whole + slack(pair[2])) * 100, high = (part + slack(pair[1])) / (whole - slack(pair[2])) * 100;
    for (const o of [...within(t, 0), ...within(t, 1), ...within(t, 2)]) {
      const said = /(?:^|[^\d.,])(\d{1,3})\s?%/.exec(o.text), p = Number(said?.[1]);
      if (said && p !== 99 && p !== 1 && (p + 0.5 <= low || p - 0.5 > high) && Math.abs(p - part / whole * 100) < 1) {
        add("W12", quote(said[1] + "%", 8) + " stands at " + quote(pair[0].trim(), 24) + ", which is " + (part / whole * 100).toFixed(1) + "%. Round the share, do not cut it off: copy `share` from parts.js");
        break;
      }
    }
  }
  return all;
}
export function spillShows(layout, path) {
  const frame = layout.frames?.[path]?.out ?? layout.frames?.[path]?.box;
  if (typeof path !== "string" || !Array.isArray(frame))
    return true;
  const H = layout.size[1], top = frame[1], bottom = frame[1] + frame[3], boxOf = (op) => placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]]);
  const drawn = layout.paint.filter((op) => ["text", "symbol", "fill", "stroke", "chart", "dots", "gauge", "progress"].includes(op.op) && Array.isArray(op.local) && typeof op.path === "string" && strength(op) >= 0.1 && (op.op !== "text" || op.lines.some((line) => line.text.trim())));
  const isIn = (op) => op.path === path || op.path.startsWith(path + ".");
  const spilt = drawn.filter(isIn).flatMap((op) => {
    const b = boxOf(op);
    return [
      ...b[1] < top - 1 ? [{ op, box: [b[0], b[1], b[2], Math.min(b[3], top)] }] : [],
      ...b[3] > bottom + 1 ? [{ op, box: [b[0], Math.max(b[1], bottom), b[2], b[3]] }] : []
    ];
  });
  if (spilt.some(({ op, box }) => (op.op === "text" || op.op === "symbol") && (box[1] < 0 || box[3] > H)))
    return true;
  const others = drawn.filter((op) => !isIn(op) && !path.startsWith(op.path + ".")).map(boxOf).filter((b) => !(b[0] <= frame[0] + 1 && b[1] <= top + 1 && b[2] >= frame[0] + frame[2] - 1 && b[3] >= bottom - 1));
  return spilt.some(({ box: a }) => others.some((b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) >= 2 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) >= 2));
}
export const lazily = (picture, make) => {
  let made;
  return Object.defineProperty(picture, "svg", { enumerable: true, get: () => made ??= make() });
};
export function laterDays(text, now) {
  const today = new Date(now), noon = (y, m, d) => new Date(y, m, d, 12), from = noon(today.getFullYear(), today.getMonth(), today.getDate()), named = [noon(today.getFullYear() + 1, 0, 1)];
  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], month = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b\\.?";
  for (const m of text.matchAll(/\b(20\d\d)-(\d\d)-(\d\d)\b/g))
    named.push(noon(+m[1], +m[2] - 1, +m[3]));
  for (const m of text.matchAll(/\b(?:new Date|Date\.UTC)\(\s*(20\d\d)\s*,\s*(\d{1,2})\s*,\s*(\d{1,2})\b/g))
    named.push(noon(+m[1], +m[2], +m[3]));
  for (const m of text.matchAll(/\bdayAt\(\s*(20\d\d)\s*,\s*(\d{1,2})\s*,\s*(\d{1,2})\b/g))
    named.push(noon(+m[1], +m[2] - 1, +m[3]));
  const spoken = (d, name, y) => {
    const at = MONTHS.indexOf(name.toLowerCase().slice(0, 3));
    if (!(+d >= 1 && +d <= 31))
      return;
    if (y)
      return noon(+y, at, +d);
    const next = noon(from.getFullYear(), at, +d);
    return next >= from ? next : from - next <= 90 * 86400000 ? undefined : noon(from.getFullYear() + 1, at, +d);
  };
  for (const m of text.matchAll(new RegExp("\\b(\\d{1,2})(?:st|nd|rd|th)? " + month + "(?:,? (20\\d\\d))?", "gi")))
    named.push(spoken(m[1], m[2], m[3]));
  for (const m of text.matchAll(new RegExp("\\b" + month + " (\\d{1,2})(?:st|nd|rd|th)?\\b(?:,? (20\\d\\d))?", "gi")))
    named.push(spoken(m[2], m[1], m[3]));
  const all = new Set([
    ...Array.from({ length: DAYS }, (_, i) => i + 1),
    ...DAYS ? Array.from({ length: 20 }, (_, i) => DAYS + 3 * (i + 1)) : []
  ]);
  for (const date of DAYS ? named.filter(Boolean) : []) {
    const ahead = Math.round((date - from) / 86400000);
    for (const day of [ahead - 1, ahead, ahead + 1])
      if (day >= 1 && day <= 400 && all.size < 90)
        all.add(day);
  }
  return [...all].sort((a, b) => a - b);
}
export function wordsAfterLive(tree) {
  const parts = (node, around = {}) => (node.children ?? []).filter(isObject).flatMap((child) => {
    const own = child.props ?? {}, props = { ...around, ...own, fixedSize: around.fixedSize === true || own.fixedSize };
    if (around.hidden === true)
      props.hidden = true;
    if (props.hidden === true && !["Spacer", "Button", "Group"].includes(child.type))
      return [];
    const isBlank = !isLive(child) && dateOf(own.date) === undefined && !/[\p{L}\p{N}]/u.test(str(child.text) ?? "");
    if (child.type === "Text" && isBlank)
      return [];
    if (child.type === "Group")
      return parts(child, props);
    const inside = ["VStack", "HStack", "ZStack"].includes(child.type) ? parts(child, props) : [];
    return inside.length === 1 && inside[0].type === "Text" ? inside : [{ ...child, props }];
  });
  const isBounded = (p) => dbl(p.width) !== undefined || dbl(p.maxWidth) !== undefined, fillsItsSample = (p, range = intervalOf(p.timerInterval)) => range ? range[1] - range[0] < 3600000 : p.style === "timer" || zoneOf(p.liveClock) !== undefined;
  let found;
  (function visit(node, side, hugs) {
    const p = node.props ?? {};
    if (found || p.hidden === true)
      return;
    side = p.textAlign ?? side;
    hugs ||= p.fixedSize === true;
    const row = ["HStack", "Header", "Button", "Link"].includes(node.type) ? parts(node) : [];
    row.forEach((live, i) => {
      const q = live.props, next = row[i + 1], r = next?.props ?? {};
      if (live.type !== "Text" || !isLive(live) || isBounded(q) || (q.textAlign ?? side) === "trailing")
        return;
      if ((hugs || q.fixedSize === true) && fillsItsSample(q))
        return;
      if (next?.type !== "Text" || isLive(next) || !/\p{L}/u.test(str(next.text) ?? ""))
        return;
      if (r.textAlign === "trailing" || /trailing/i.test(str(r.frameAlign) ?? ""))
        return;
      found ??= next.text;
    });
    for (const child of (node.children ?? []).filter(isObject))
      visit(child, side, hugs);
  })(tree);
  return found === undefined ? [] : [
    {
      id: "B19",
      amount: 1,
      text: quote(found) + ' stands far from the live date or timer before it: on the Home Screen a live text takes all the width of its row, and with `fixedSize` alone that of its longest words. Give the live Text `textAlign: "trailing"` (and `fixedSize: true`, if the 2 must not stand at the end of the row), or put the word before it. If the word belongs at the far end, put a `Spacer()` between the 2'
    }
  ];
}
export function timerClocks(tree, now, code = "") {
  const midnights = new Set;
  for (const name of new Set((code.match(/["'`](?:Africa|America|Antarctica|Asia|Atlantic|Australia|Europe|Indian|Pacific)\/[A-Za-z_\/-]+["'`]/g) ?? []).map((s) => s.slice(1, -1)))) {
    try {
      const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: name, hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" }).formatToParts(new Date(now)).map((x) => [x.type, Number(x.value)]));
      midnights.add(Math.floor(now / 1000) * 1000 - (p.hour % 24 * 3600 + p.minute * 60 + p.second) * 1000);
    } catch {}
  }
  const starts = new Set;
  (function visit(node) {
    if (!node)
      return;
    const p = node.props ?? {}, from = Array.isArray(p.timerInterval) && p.countsDown === false ? p.timerInterval[0] : p.style === "timer" ? p.date : undefined, ms = typeof from === "number" ? from : typeof from === "string" ? Date.parse(from) : NaN;
    if (node.type === "Text" && midnights.has(ms))
      starts.add(ms);
    (node.children ?? []).forEach(visit);
  })(tree);
  return starts.size >= 2 ? [
    {
      id: "W21",
      amount: 1,
      text: 'the clocks are made of live timers that count up from midnight. A timer is no clock: in the hour after midnight iOS prints "5:29" for 0:05:29, and it knows no AM and PM. Use Text with `liveClock`: run `check.mjs --updates`'
    }
  ] : [];
}
export function stillClocks(tree) {
  const found = [];
  walk(tree, (node) => {
    const zone = node.props?.liveClock;
    if (node.type === "Text" && zone !== undefined && zoneOf(zone) === undefined)
      found.push({ id: "W23", amount: 1, text: "`liveClock` is " + jsonText(zone) + ', so this clock stands still. Give it an IANA time zone, such as "Asia/Tokyo"' });
  });
  return found;
}
export function stillDots(layout, old) {
  const textsOf = (m) => new Map(m.paint.filter((op) => op.op === "text" && op.lines.length && typeof op.path === "string").map((op) => [
    op.path,
    op.lines.map((line) => line.text).join(" ").trim()
  ]));
  const now = textsOf(layout), was = textsOf(old), leading = (text) => Number(/^(\d{1,3})(?![\d.,:/])/.exec(text ?? "")?.[1] ?? NaN);
  for (const op of layout.paint) {
    if (op.op !== "dots" || !Array.isArray(op.data) || op.data.length < 3 || typeof op.path !== "string")
      continue;
    const before = old.paint.find((other) => other.op === "dots" && other.path === op.path);
    if (!before || JSON.stringify(before.data) !== JSON.stringify(op.data) || op.data.some((v) => typeof v === "number" ? v > 0 : v !== null && v !== false && v !== undefined))
      continue;
    const stack = op.path.split(".").slice(0, -1).join(".");
    for (const [path, text] of now) {
      if (stack !== "" && !path.startsWith(stack + ".") || !was.has(path) || was.get(path) === text)
        continue;
      const n = leading(text), last = leading(was.get(path));
      if (n >= 1 && /^\d+ \p{L}/u.test(text) && (Number.isNaN(last) || n > last))
        return [
          {
            id: "W14",
            amount: 1,
            text: "the tap made " + quote(was.get(path), 30) + " into " + quote(text, 30) + ", and the " + op.data.length + " dots beside it are all empty as before. The count and the dots must come from the same list: give what was tapped a dot (a tap at an hour or on a day that the dots do not show counts too), or count only what the dots show"
          }
        ];
    }
  }
  return [];
}
let partsText;
export function ownSums(code) {
  try {
    partsText ??= fs.readFileSync(path.join(ROOT, "parts.js"), "utf8");
  } catch {
    return [];
  }
  const flat = (s) => s.replace(/\s+\/\/ .*$/gm, "").replace(/\s+/g, " ").trim(), mine = flat(code), all = [];
  const partOf = (name) => flat(new RegExp("^const " + name + " = [^]*?(?=\\n(?:const |//)|$(?![^]))", "m").exec(partsText)?.[0] ?? "\x00");
  const has = (name) => mine.includes(partOf(name)), rest = ["moonPhase", "MOON_0", "MOON_NAMES", "nextMoonPhases", "moonAt", "moon", "SKY_GLYPHS", "skyGlyph"].reduce((left, name) => left.split(partOf(name)).join(" "), mine);
  if (/moon|lunar|\bluna\b|synodic|lunation/i.test(rest.replace(/(["'`])moon(?:Filled|Stars|-stars)?\1/g, " ")) && /[-+=%/*(,:]\s*(?:29\.5(?:3(?:0(?:5\d*|6)?)?)?|255144\d(?:\.\d+)?)(?![\d.])/.test(rest) && !(has("moonPhase") && /\b(?:moonPhase|nextMoonPhases|moonAt)\(/.test(rest)))
    all.push({
      id: "W13",
      amount: 1,
      text: 'the code works out the moon by itself. A mean month of 29.53 days is up to 19 hours off, so a phase falls on a wrong day. Copy the last part of parts.js as it is, from the line "// The moon" to the end of the file, with DAY, dayAt, formatOf and dayOf. Call `moonAt` and `nextMoonPhases`, and draw with the part `moon`'
    });
  return all;
}
export const layoutDesign = (raw, tree, layout, family) => designProblems(raw, tree, family, undefined, layout).filter((p) => !p.isOwn).map((p) => [p.id, p.text]);
export function designAcross(facts) {
  const all = [];
  for (const [smaller, larger] of [
    ["small", "medium"],
    ["medium", "large"]
  ]) {
    const a = facts[smaller]?.signature, b = facts[larger]?.signature;
    if (a && b && a.size && [...b].every((x) => a.has(x)))
      all.push({ family: larger, id: "D7", text: larger + " shows what " + smaller + " shows. Add a layer of content, not air" });
  }
  const [medium, large] = [facts.medium?.texts, facts.large?.texts], parts = (t) => t.text.toLowerCase().match(/\p{L}{2,}|[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]|\p{N}+(?:[.,:]\p{N}+)*/gu) ?? [], hasOwnData = facts.large?.graphics.some((type) => ["Chart", "Dots", "Image"].includes(type));
  if (medium?.length > 3 && large && large.length - medium.length < 3 && !hasOwnData && !all.some((line) => line.family === "large")) {
    const said = new Set(medium.flatMap(parts));
    if (large.every((t) => parts(t).every((part) => said.has(part))))
      all.push({
        family: "large",
        id: "T20",
        text: "large has no word or number that medium lacks. Add a layer of data, also if the request names none: the next days, history, a breakdown, more rows. Get it in load()"
      });
  }
  return all;
}

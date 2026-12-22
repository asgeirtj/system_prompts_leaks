import { costOf, fitsTimeline, refusalOf, sumOf } from "./canvas-cost.mjs";
import { decode } from "./canvas-decode.mjs";
import { jpeg, png, readPng } from "./canvas-files.mjs";
import { apply, raster } from "./canvas-raster.mjs";
import { walk } from "./node.mjs";
import { pngOf } from "./png.mjs";
import { freeFontWidths } from "./profiles.mjs";
import { asRoot } from "./styling.mjs";
import { SWIFT } from "./swift.mjs";
import { quote } from "./values.mjs";
export const drawings = new Map;
export function drawingsIn(tree) {
  const found = [];
  walk(tree, (node) => node.type === "Image" && drawings.has(node.props.drawing) && found.push(drawings.get(node.props.drawing)));
  return found;
}
const allOf = (items) => items.flatMap((item) => [item, ...allOf(item.mask ?? []), ...allOf(item.items ?? [])]);
function factsOf(drawing) {
  if (drawing.facts)
    return drawing.facts;
  const { items } = decode(drawing.recording);
  return drawing.facts = { texts: allOf(items).filter((item) => item.op === "text"), cost: costOf(items, drawing) };
}
export function placeOf({ x, y, anchor, width, maxWidth, font }) {
  const fit = maxWidth > 0 && width > maxWidth ? maxWidth / width : 1;
  return { left: x - anchor * width * fit, y, width: width * fit, size: font.size * fit, spacing: font.spacing * fit };
}
export const upScale = (m) => (m[0] * m[3] - m[1] * m[2]) / (Math.hypot(m[0], m[1]) || 1);
export function boundsOf(m, x0, y0, x1, y1) {
  const corners = [apply(m, x0, y0), apply(m, x1, y0), apply(m, x0, y1), apply(m, x1, y1)];
  return [Math.min, Math.max].flatMap((pick) => [0, 1].map((axis) => pick(...corners.map((corner) => corner[axis]))));
}
const BARE_SIGN = /(?![\d#*©®™\p{Emoji_Presentation}])\p{Emoji}(?![\uFE0E\uFE0F\u200D\p{Emoji_Modifier}])/u;
export function textProblems(drawing) {
  const { texts } = factsOf(drawing), found = [];
  for (const { text } of texts)
    if (/\b(NaN|Invalid Date)\b|\[object /.test(text) || text.trim().length <= 16 && /\b(undefined|null)\b/.test(text))
      found.push(["value", "a Canvas writes " + quote(text) + ": a value is missing"]);
  for (const sign of texts.flatMap(({ text }) => BARE_SIGN.exec(text) ?? []))
    found.push(["emoji", "iOS can draw the " + sign + " of a Canvas as a colored emoji. Write \\uFE0E after it, or draw it as a shape"]);
  const boxes = texts.filter((t) => !t.isOrnament && t.text.trim().length > 1 && t.alpha * (t.paint.color?.[3] ?? 1) > 0.35 && Math.abs(t.matrix[1]) < 0.05 && t.matrix[3] > 0).slice(0, 200).map((t) => {
    const { left, y, width, size } = placeOf(t);
    return { text: t.text, box: boundsOf(t.matrix, left, y - 0.7 * size, left + width, y) };
  });
  boxes.forEach(({ text, box: a }, i) => {
    const out = Math.max(-a[0], -a[1], a[2] - drawing.width, a[3] - drawing.height);
    if (out > 1)
      found.push(["edge", quote(text) + " runs " + Math.ceil(out) + " pt over the edge of its Canvas"]);
    for (const { text: other, box: b } of boxes.slice(0, i)) {
      const [across, down] = [0, 1].map((n) => Math.min(a[n + 2], b[n + 2]) - Math.max(a[n], b[n])), ratio = (a[3] - a[1]) / (b[3] - b[1]);
      if (other !== text && across > 2 && down > 2 && ratio < 4 && ratio > 0.25)
        found.push(["overlap", quote(text) + " lies on " + quote(other) + " in a Canvas"]);
    }
  });
  return found;
}
const costsOf = (list) => list.map((drawing) => factsOf(drawing).cost);
function checkSize(list) {
  const refusal = refusalOf(costsOf(list));
  if (refusal)
    throw new Error("Canvas: " + refusal);
}
function checkTimelineSize(entries) {
  const lists = entries.map((entry) => drawingsIn(entry.tree));
  lists.forEach(checkSize);
  if (!fitsTimeline(costsOf([...new Set(lists.flat())])))
    throw new Error("Canvas: the pictures of the timeline are too large together. Give it fewer entries, or the heavy art a key that seldom changes");
}
let readingMs = 1500;
export function checkCanvases(picture) {
  const { v, family, tree, isFirst, look } = picture, own = drawingsIn(tree), began = performance.now();
  if (isFirst && !v.input.light)
    checkTimelineSize(picture.entries);
  if (!own.length)
    return;
  if (isFirst || readingMs > 0 || /Error|empty|yet|nothing|read-only/.test(picture.label)) {
    checkSize(own);
    for (const drawing of own) {
      for (const { text } of factsOf(drawing).texts)
        (look.texts[family] ??= new Set).add(text);
      const problems = drawing.problems ??= textProblems(drawing);
      for (const id of new Set(problems.map(([kind]) => kind))) {
        const lines = [...new Set(problems.filter(([kind]) => kind === id).map(([, line]) => line))];
        picture.noteBug({ id: "canvas " + id, amount: 1, text: lines.slice(0, 3).join("; ") });
      }
    }
  }
  if (!isFirst)
    readingMs -= performance.now() - began;
  if (isFirst && !v.input.light)
    noteCost(picture, own);
  if (isFirst && family === "medium" && v.input.pictures && !v.input.pictures.isForPage)
    addLaterHour(picture);
}
function addLaterHour({ v, entries, tree, size }) {
  const entry = entries[entries.length >> 1], at = new Date(entry.date).toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" });
  if (JSON.stringify(entry.tree) === JSON.stringify(tree))
    return;
  const kept = v.ahead;
  v.ahead = entry.date - Date.now();
  v.addPicture(asRoot(entry.tree, false), size, "light", { at });
  v.ahead = kept;
}
export const SLOW_MS = 250;
function keptCount(entries) {
  const lists = entries.map((entry) => drawingsIn(entry.tree));
  let bytes = 0;
  const end = lists.findIndex((list, i) => {
    bytes += 3 * sumOf(costsOf(list.filter((drawing) => !lists[i - 1]?.includes(drawing))), "bytes");
    return i >= 2 && bytes > SWIFT.Limits.timelineArtBytes;
  });
  return end < 0 ? entries.length : end;
}
function noteCost(picture, own) {
  const { v, family, entries, state } = picture, sum = (key) => sumOf(own.map((drawing) => factsOf(drawing).cost), key), ctx = v.context(family);
  const ms = Math.min(...[0, 1].map(() => {
    const began = performance.now(), cpu = process.cpuUsage();
    v.runtime.timeline(state, ctx, true);
    return Math.min(performance.now() - began, process.cpuUsage(cpu).user / 1000);
  }));
  if (ms > SLOW_MS)
    picture.fails("1 picture takes " + Math.round(ms) + " ms here, and many times that on the iPhone. At most " + SLOW_MS + ": compute less in the Canvas", "slow");
  const asked = v.runtime.evaluate("(ctx => ((ctx.state ??= JSON.parse(JSON.stringify(widget.initialState ?? {}))), (widget.timeline?.(ctx) || []).slice(0, 60).filter(e => +e.at > ctx.now).length + 1))(" + JSON.stringify({ ...ctx, state: JSON.parse(state ?? "null") }) + ")", "host.js");
  v.report.notes.push(family + ": " + sum("draws") + " draws, " + sum("effects") + " effects, " + entries.length + " timeline entries");
  const kept = keptCount(entries);
  if (typeof asked === "number" && kept < Math.min(asked - 1, 0.8 * asked) && entries[kept - 1].date - ctx.now < 3600000)
    picture.noteBug({
      id: "canvas timeline",
      amount: 1,
      text: "only " + kept + " of " + asked + " timeline entries fit the iPhone's budget. Put the heavy art in a Canvas whose key seldom changes and what moves in a light one over it, or ask for fewer entries"
    });
}
const SANS = "Inter, Arial, sans-serif", STAND_INS = [
  [/mono|courier|typewriter/i, '"Liberation Mono", "DejaVu Sans Mono", monospace'],
  [/snell|savoye|zapfino/i, '"TeX Gyre Chorus", "Liberation Serif", serif'],
  [/didot|bodoni/i, '"Latin Modern Roman", "Liberation Serif", serif'],
  [/rockwell/i, 'Bitter, "Roboto Slab", "Liberation Serif", serif'],
  [/impact/i, "Anton, " + SANS],
  [/futura|avenir/i, "Poppins, Montserrat, " + SANS],
  [/chalk|marker|noteworthy|bradley/i, '"Comic Relief", "Comic Neue", ' + SANS],
  [
    /serif|georgia|times|baskerville|palatino|hoefler|cochin|copperplate|academy|mincho/i,
    '"Liberation Serif", Georgia, "DejaVu Serif", serif'
  ],
  [/round/i, "Nunito, " + SANS]
];
const escaped = (text) => text.replace(/[\p{Cc}\p{Cs}\uFFFE\uFFFF]/gu, " ").replace(/[&<>]/g, (sign) => "&#" + sign.charCodeAt(0) + ";");
let freeWidth;
export function pixelsOf(svg) {
  const file = pngOf(svg);
  return file && readPng(file);
}
function thinned(data, w, stroke) {
  let area = 0, edge = 0;
  for (let i = 0;i < data.length - w; i++) {
    area += data[i];
    edge += Math.hypot(data[i + 1] - data[i], data[i + w] - data[i]);
  }
  for (let left = Math.min((2 * area / edge - stroke) / 2, 0.6 * area / edge, 50);left > 0.08; left--) {
    const old = data.slice(), share = Math.min(left, 1);
    for (let i = w;i < data.length - w; i++)
      data[i] += share * (Math.min(old[i], old[i - 1], old[i + 1], old[i - w], old[i + w]) - old[i]);
  }
  return data;
}
export function glyphsOf(texts, w, h, scale) {
  const SIDE = Math.max(w, 1600), cells = [], glyphs = new Map;
  let body = "", atX = 0, atY = 0, rowHeight = 0;
  freeWidth ??= freeFontWidths();
  for (const item of texts) {
    const { text } = item, { name, weight } = item.font, count = [...text].length, italic = !!item.font.italic || /snell|savoye|zapfino/i.test(name), family = STAND_INS.find(([names]) => names.test(name))?.[1] ?? SANS, heavy = name === "impact" ? 700 : family === SANS || name === ".rounded" ? Math.round(weight / 100) * 100 : weight < 600 ? 400 : 700, free = freeWidth(text, family, heavy, italic), { left, y, width, size, spacing } = placeOf(item), stretch = Math.min(Math.max((width - spacing * count) / (free * size), 0.3), 3) || 1, squeeze = /1/.test(text) && !/\p{L}{2}/u.test(text) ? Math.min(stretch, 1.1) : stretch, spare = (stretch - squeeze) * free * size / count || 0, m = item.matrix.map((n) => n * scale), pad = size * 0.3 + (item.line?.width ?? 0), bounds = boundsOf(m, left - pad, y - size * 0.8 - pad, left + width * (free ? 1 : 1.3) + pad, y + pad), cell = { x: Math.max(Math.floor(bounds[0]), 0), y: Math.max(Math.floor(bounds[1]), 0) };
    cell.w = Math.min(Math.ceil(bounds[2]), w) - cell.x;
    cell.h = Math.min(Math.ceil(bounds[3]), h) - cell.y;
    if (!(cell.w > 0 && cell.h > 0) || atY > 12000)
      continue;
    if (atX + cell.w > SIDE)
      [atX, atY, rowHeight] = [0, atY + rowHeight, 0];
    const ink = item.line ? 'fill="none" stroke="#fff" stroke-linejoin="round" stroke-width="' + item.line.width + '"' : 'fill="#fff"';
    body += `<svg x="${atX}" y="${atY}" width="${cell.w}" height="${cell.h}">` + `<text transform="translate(${-cell.x} ${-cell.y}) matrix(${m.join(" ")}) translate(${left} ${y}) scale(${squeeze} 1)" ` + `font-family='${family}' font-size="${size}" font-weight="${heavy}" font-style="${italic ? "italic" : "normal"}" ` + `x="${spare / 2 / squeeze}" letter-spacing="${(spacing + spare) / squeeze}" xml:space="preserve" ${ink}>${escaped(text)}</text></svg>`;
    cells.push([item, cell, atX, atY]);
    atX += cell.w;
    rowHeight = Math.max(rowHeight, cell.h);
  }
  const sheet = cells.length && pixelsOf('<svg xmlns="http://www.w3.org/2000/svg" width="' + SIDE + '" height="' + (atY + rowHeight + 1) + '">' + body + "</svg>");
  for (const [item, cell, left, top] of sheet ? cells : []) {
    const data = new Float32Array(cell.w * cell.h);
    for (let y = 0, i = 0;y < cell.h; y++)
      for (let x = 0;x < cell.w; x++)
        data[i++] = sheet.pixels[((top + y) * SIDE + left + x) * 4 + 3] / 255;
    const stroke = item.font.stroke * item.font.size * Math.abs(upScale(item.matrix)) * scale;
    glyphs.set(item, { ...cell, data: item.line || /[^\x20-\u024f]/.test(item.text) ? data : thinned(data, cell.w, stroke) });
  }
  return glyphs;
}
export function canvasImage(hash, zoom, { isForPage, hasTime, isBare }) {
  const drawing = drawings.get(hash);
  if (!drawing)
    return;
  if (drawing.image?.zoom === zoom && !isBare)
    return drawing.image.address;
  const { items } = decode(drawing.ops), texts = isBare ? [] : allOf(items).filter((item) => item.op === "text");
  let address, scale;
  for (const wanted of isForPage ? [2, 1, 0.5] : [zoom]) {
    scale = Math.min(wanted, hasTime ? 3 : process.uptime() > 60 ? 0.5 : process.uptime() > 35 ? 1 : 3, 1700 / Math.max(drawing.width, drawing.height));
    const [w, h] = [drawing.width, drawing.height].map((side) => Math.max(Math.floor(side * scale), 1)), image = raster(items, w, h, scale, glyphsOf(texts, w, h, scale));
    let seams = 0;
    for (let i = 3;i < image.pixels.length; i += 4)
      if (image.pixels[i] < 250)
        seams += image.pixels[i] < 128 ? 100 : 1;
    const isOpaque = seams < w * h / 100;
    const file = isOpaque ? jpeg(image, isForPage ? 6 : 1) : png(image);
    address = "data:image/" + (isOpaque ? "jpeg" : "png") + ";base64," + file.toString("base64");
    if (file.length < 30000 + drawing.width * drawing.height)
      break;
  }
  if (!isBare)
    drawing.image = { zoom, scale, address };
  return address;
}

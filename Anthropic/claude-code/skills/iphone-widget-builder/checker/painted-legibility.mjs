import { measure } from "../layout.mjs";
import { svg } from "../picture.mjs";
import { decode } from "./canvas-decode.mjs";
import { boundsOf, canvasImage, drawings, glyphsOf, pixelsOf, placeOf, upScale } from "./canvas.mjs";
import { faceOf as fontOf } from "./canvas-fonts.mjs";
import { raster } from "./canvas-raster.mjs";
import { color } from "./contrast.mjs";
import { ZONE } from "./limits.mjs";
import { walk } from "./node.mjs";
import { areaOf, shared } from "./paint.mjs";
import { ZOOM as CROSSING_ZOOM, isCrossed, markedShare } from "./painted-crossings.mjs";
const { min, max, abs, hypot, round, floor, ceil } = Math, SAME = [1, 0, 0, 1, 0, 0];
export const CAP = 0.7;
const times = (m, n) => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5]
], union = (a, b) => [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3])], apart = (a, b) => hypot(a[0] + a[2] - b[0] - b[2], a[1] + a[3] - b[1] - b[3]) / 2, isRead = (text) => /[\p{L}\p{N}]/u.test(text);
export const gapOf = (a, b) => max(a[0] - b[2], b[0] - a[2], a[1] - b[3], b[1] - a[3]);
export const layOut = ({ family, size, tree, now }, { profile }) => measure(tree, { family, size, step: 0, scale: 3, profile, timeZone: ZONE, now, fits: true });
export const pictureOf = (m, tree, zoom, kit, canvasZoom = zoom) => svg(m, tree, color, zoom, { scheme: kit.scheme, icons: kit.art, widthOf: kit.widthOf, imageOf: (hash) => canvasImage(hash, canvasZoom, kit) });
function pathBox(d, m) {
  const box = [1e9, 1e9, -1e9, -1e9];
  d.match(/-?[\d.]+/g)?.forEach((n, i) => (box[i % 2] = min(box[i % 2], n), box[i % 2 + 2] = max(box[i % 2 + 2], n)));
  return boundsOf(m, ...box);
}
function passesOf(op) {
  const drawing = drawings.get(op.drawing), { width, height } = drawing, { items: all, letterings } = decode(drawing.ops), found = [], base = times(op.t ?? SAME, [op.local[2] / width, 0, 0, op.local[3] / height, op.local[0], op.local[1]]);
  (function visit(items, outer, isBlurred, clips, outerBlur) {
    for (const item of items) {
      const alpha = outer * (item.alpha ?? 1), blur = outerBlur + (item.filters?.find((f) => f.name === "blur")?.value ?? 0), isSoft = !item.filters?.some((f) => f.name === "threshold") && (isBlurred || !!item.filters?.some((f) => f.name === "blur" && f.value > 1));
      if (item.mask)
        visit(item.mask, item.invert ? 0.3 : alpha, isSoft, clips, blur);
      if (item.items)
        visit(item.items, alpha, isSoft, item.op === "clip" ? [...clips, item] : clips, blur);
      if (item.op !== "text")
        continue;
      const {
        font: { cap },
        isOrnament
      } = item, matrix = times(base, item.matrix), k = upScale(matrix), at = placeOf(item), box = boundsOf(matrix, at.left, at.y - min(cap, 0.8) * at.size, at.left + at.width - at.spacing, at.y);
      if (k <= 0 || isSoft || !shared(box, boundsOf(base, 0, 0, width, height)) || clips.some((clip) => shared(box, clip.box ??= pathBox(clip.d, base)) < 0.6 * areaOf(box)))
        continue;
      found.push({
        kind: "canvas",
        text: item.text.trim(),
        box,
        size: at.size * k,
        asked: item.font.size * k,
        isOrnament,
        blur,
        font: item.font.name,
        isBold: item.font.weight >= 700 || /^(impact|din |bradley)/.test(item.font.name),
        alpha: alpha * (item.paint.color?.[3] ?? 1),
        item: { ...item, matrix }
      });
    }
  })(all, op.opacity ?? 1, false, [], 0);
  for (const {
    text,
    frame: [x, y, w, h],
    matrix: own,
    isOrnament
  } of letterings) {
    const matrix = times(base, own), size = h * upScale(matrix) / CAP, box = boundsOf(matrix, x, y, x + w, y + h);
    if (size > 0 && w > 0 && !found.some((pass) => pass.item && text.includes(pass.text) && shared(pass.box, box) > 0.5 * areaOf(pass.box) && isRead(pass.text)))
      found.push({ kind: "lettering", text: text.trim(), box, size, asked: size, isOrnament, isBold: true, alpha: 1 });
  }
  return found;
}
function textsOf(m) {
  const groups = [], texts = [];
  for (const op of m.paint) {
    const t = op.t ?? SAME, passes = drawings.has(op.drawing) ? passesOf(op) : op.op !== "text" || op.style === "clear" ? [] : op.lines.map(({ x, y, width, text }) => ({
      kind: "native",
      text: text.trim(),
      box: boundsOf(t, x, y - CAP * op.font.size, x + width, y),
      size: op.font.size * upScale(t),
      asked: (op.full ?? op.font.size) * upScale(t),
      alpha: op.opacity ?? 1,
      isBold: /^(bold|heavy|black)$/.test(op.font.weight)
    }));
    for (const pass of passes) {
      const same = groups.findLast((group) => group[0].text === pass.text && abs(group[0].size / pass.size - 1) < 0.2 && group.some((old) => apart(old.box, pass.box) < max(0.22 * pass.size, 3)));
      same ? same.push(pass) : groups.push([pass]);
    }
  }
  for (const group of groups) {
    const alpha = max(...group.map((pass) => pass.alpha)), passes = group.filter((pass) => pass.alpha >= alpha / 2), { item, ...face } = passes.at(-1), last = texts.at(-1);
    if (alpha < 0.05)
      continue;
    face.isOrnament = group.every((pass) => pass.isOrnament) || alpha < (face.size >= 28 ? 0.3 : 0.15);
    const before = last?.parts.at(-1).at(-1);
    if (face.text.length === 1 && before?.text.length === 1 && last.kind === face.kind && last.isOrnament === face.isOrnament && abs(before.size / face.size - 1) < 0.15 && gapOf(before.box, face.box) < min(0.55 * face.size, 14))
      Object.assign(last, { text: last.text + face.text, box: union(last.box, face.box), parts: [...last.parts, passes] });
    else
      texts.push({ ...face, parts: [passes] });
  }
  return texts.slice(0, 400);
}
const boxOf = ({ t = SAME, local: [x, y, w, h] }) => boundsOf(t, x, y, x + w, y + h);
function faceOf(m, box) {
  const op = areaOf(box) < 15000 && m.paint.find((one) => drawings.has(one.drawing) && boxOf(one).every((side, i) => abs(side - box[i]) < 1));
  if (!op)
    return min(box[2] - box[0], box[3] - box[1]) < 43.5 ? box : box.map((side, i) => side + (i < 2 ? 4 : -4));
  const drawing = drawings.get(op.drawing), { w, h, pixels } = raster(decode(drawing.ops).items, ceil(drawing.width), ceil(drawing.height), 1, new Map);
  let face;
  for (let i = 0;i < w * h; i++) {
    const x = box[0] + i % w, y = box[1] + floor(i / w);
    if (pixels[i * 4 + 3] > 150)
      face = union(face ?? [x, y, x, y], [x, y, x + 1, y + 1]);
  }
  return face ?? box;
}
function controlsOf(m) {
  const all = [...m.controls, ...m.dimmed].filter((control) => control.action !== "__page");
  return all.map(({ frame: [x, y, w, h], action }) => {
    const isLink = !action || /^(https?:|link$)/i.test(action), isRepeated = all.filter((other) => other.action === action).length > 1 || all.filter(({ frame }) => abs(frame[2] - w) + abs(frame[3] - h) < 1).length > 3;
    return {
      action: isLink ? "Link" : action,
      box: [x, y, x + w, y + h],
      face: faceOf(m, [x, y, x + w, y + h]),
      hasIcon: m.paint.some((op) => op.op === "symbol" && shared(boxOf(op), [x, y, x + w, y + h]) > 0),
      w,
      h,
      isRow: isLink || w >= 200 || isRepeated && w >= (h < 43.5 ? 80 : 110) || w > 3.7 * h && w >= 110,
      isRepeated,
      isArea: w * h > 0.3 * m.size[0] * m.size[1] || min(w, h) > 90
    };
  });
}
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => i <= 10 ? i / 3294.6 : ((i / 255 + 0.055) / 1.055) ** 2.4), luminanceAt = (pixels, i) => 0.2126 * LINEAR[pixels[i]] + 0.7152 * LINEAR[pixels[i + 1]] + 0.0722 * LINEAR[pixels[i + 2]], lightnessOf = (luminance) => luminance > 0.008856 ? 116 * Math.cbrt(luminance) - 16 : 903 * luminance, share = (sorted, p) => sorted[floor(p * (sorted.length - 1))], ordered = (list) => Float32Array.from(list).sort(), mean = (list) => list.reduce((a, b) => a + b, 0) / list.length, fullOf = (cover) => 0.92 * cover.reduce((a, b) => max(a, b), 0.3);
function ratioOf(inks, grounds, inkShare = 0.7, groundShare = 0.84) {
  if (inks.length < 4 || grounds.length < 12)
    return;
  const ink = ordered(inks), ground = ordered(grounds), light = (share(ink, inkShare) + 0.05) / (share(ground, groundShare) + 0.05), dark = (share(ground, 1 - groundShare) + 0.05) / (share(ink, 1 - inkShare) + 0.05);
  return max(light, dark, 1);
}
function distances(cover, w, h) {
  const d = cover.map((v) => v > 0.15 ? 0 : 999);
  for (let y = 1;y < h; y++)
    for (let x = 1, i = y * w + 1;x < w - 1; x++, i++)
      d[i] = min(d[i], d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + 1.4, d[i - w + 1] + 1.4);
  for (let y = h - 2;y >= 0; y--)
    for (let x = w - 2, i = y * w + x;x > 0; x--, i--)
      d[i] = min(d[i], d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + 1.4, d[i + w - 1] + 1.4);
  return d;
}
function inkOf(covers, tones) {
  const parts = covers.map((cover) => {
    const full = fullOf(cover), inks = tones.filter((tone, i) => cover[i] >= full && !isNaN(tone)).sort(), [dark, light] = [share(inks, 0.15), share(inks, 0.85)], tone = -dark > light ? dark : light;
    return { tone, solid: mean(inks.map((ink) => min(max(ink / tone, 0), 1))) };
  }).filter((part) => part.solid > 0);
  return parts.length ? { tone: mean(parts.map((part) => part.tone)), solid: mean(parts.map((part) => part.solid)) } : undefined;
}
function mainInk(inks) {
  const strongest = max(...inks.map((ink) => abs(ink.tone)));
  return inks.filter((ink) => abs(ink.tone) >= strongest / 3).sort((a, b) => b.solid - a.solid)[0];
}
function readPixels(texts, m, tree, zoom, kit) {
  const image = pixelsOf(pictureOf(m, tree, zoom, kit));
  if (!image || m.paint.some((op) => drawings.get(op.drawing)?.image?.scale < 2))
    return;
  const { w: W, h: H, pixels } = image, passes = texts.flatMap((text) => text.parts.flat()), glyphs = glyphsOf(texts.flatMap((text) => text.parts.flatMap((part) => part.length > 7 ? [part[0], part[part.length >> 2], part[part.length >> 1], ...part.slice(-4)] : part)).flatMap((pass) => pass.item ?? []), W, H, zoom), plain = m.paint.filter((op) => op.op === "text").map(({ op, t, lines, font, tracking, local, path }) => ({ op, t, lines, font, tracking, local, path, style: "#FFFFFF" })), native = plain.length && pixelsOf(pictureOf({ ...m, paint: plain }, { ...tree, props: { containerBackground: "#000000" } }, zoom, kit));
  const cellOf = (box, pad) => {
    const x = max(floor((box[0] - pad) * zoom), 0), y = max(floor((box[1] - pad) * zoom), 0);
    return { x, y, w: max(min(ceil((box[2] + pad) * zoom), W) - x, 0), h: max(min(ceil((box[3] + pad) * zoom), H) - y, 0) };
  };
  const cut = (cell, read) => {
    const data = new Float32Array(cell.w * cell.h);
    for (let y = 0, i = 0;y < cell.h; y++)
      for (let x = 0;x < cell.w; x++)
        data[i++] = read(((cell.y + y) * W + cell.x + x) * 4);
    return { ...cell, data };
  };
  for (const pass of passes)
    pass.cover = pass.item ? glyphs.get(pass.item) : pass.kind === "lettering" ? cut(cellOf(pass.box, 0), () => 1) : native && cut(cellOf(pass.box, 0.22 * pass.size), (i) => max(native.pixels[i + 1] - 40, 0) / 215);
  for (const text of texts) {
    if (text.isOrnament || !isRead(text.text))
      continue;
    const cell = cellOf(text.box, 8 + 0.2 * text.size), { w, h } = cell, light = cut(cell, (i) => pixels[i + 3] < 250 ? -1 : luminanceAt(pixels, i)).data;
    const coverOf = (list) => {
      const data = new Float32Array(w * h);
      for (const { cover: c } of list.filter((pass) => pass.cover))
        for (let y = max(c.y, cell.y);y < min(c.y + c.h, cell.y + h); y++)
          for (let x = max(c.x, cell.x), i = (y - cell.y) * w + x - cell.x;x < min(c.x + c.w, cell.x + w); x++, i++)
            data[i] = max(data[i], c.data[(y - c.y) * c.w + x - c.x]);
      return data;
    };
    const own = text.parts.flat(), whole = coverOf(own), fromWhole = distances(whole, w, h), fromOthers = distances(coverOf(texts.filter((other) => other !== text && !other.isOrnament).flatMap((other) => other.parts.flat())), w, h), isGround = (i) => light[i] >= 0 && fromOthers[i] > 0.75 * zoom, width = text.box[2] - text.box[0], count = max(round(width / ((text.kind === "lettering" ? 3 : 1.8) * text.size)), 1), stretchAt = Uint16Array.from({ length: w }, (_, x) => min(max(floor(((cell.x + x) / zoom - text.box[0]) / width * count), 0), count - 1));
    const tried = [], attempt = (ink, from, near, far, ...shares) => {
      const stretches = Array.from({ length: count }, () => [[], []]), full = fullOf(ink);
      for (let i = 0;i < light.length; i++) {
        if (ink[i] >= full && light[i] >= 0)
          stretches[stretchAt[i % w]][0].push(light[i]);
        if (from[i] >= near * zoom && from[i] <= far * zoom && isGround(i))
          stretches[stretchAt[i % w]][1].push(light[i]);
      }
      tried.push(stretches.map(([inks, grounds]) => ratioOf(inks, grounds, ...shares)).filter(Boolean).sort((a, b) => a - b)[0]);
    };
    const lightness = light.map(lightnessOf), isNear = (i) => fromWhole[i] >= 1.25 * zoom && fromWhole[i] <= 4.5 * zoom && isGround(i);
    let seen = 0, edges = 0;
    for (let i = 0;i < light.length - zoom * w; i++)
      if (isNear(i) && isNear(i + zoom) && isNear(i + zoom * w))
        seen += 1, edges += hypot(lightness[i] - lightness[i + zoom], lightness[i] - lightness[i + zoom * w]) > 9;
    if (seen > 40)
      text.busy = edges / seen;
    const isLarge = text.size >= 24, ground = share(lightness.filter((_, i) => isNear(i)).sort(), 0.5), tones = lightness.map((v) => v < 0 ? NaN : v - ground), faceInks = [];
    if (text.kind === "lettering") {
      attempt(whole, fromWhole, 1, 3.5, 0.92, 0.75);
      if (isLarge)
        attempt(whole, fromWhole, 0, 1.5, 0.88, 0.25);
    } else
      for (let back = 1;back <= min(3, text.parts[0].length); back++) {
        const faces = text.parts.map((part) => part.at(-back) ?? part[0]), face = coverOf(faces), fromFace = own.length > faces.length ? distances(face, w, h) : fromWhole;
        if (!isLarge && faces[0].item?.line && own.some((pass) => !pass.item?.line))
          continue;
        faceInks.push(inkOf(faces.map((pass) => coverOf([pass])), tones));
        attempt(face, fromFace, 0.75, 3);
        if (fromFace !== fromWhole)
          attempt(face, fromWhole, 0.75, 3);
        if (!isLarge && text.busy < 0.15 && own.some((pass) => pass.item?.line?.width >= 2.5))
          attempt(face, fromFace, 0.5, 1.1);
        if (isLarge)
          attempt(face, fromFace, 0.5, 1.5), attempt(face, fromWhole, 3, 6);
      }
    text.contrast = tried.filter(Boolean).sort((a, b) => b - a)[0];
    Object.assign(text, mainInk(faceInks.filter(Boolean)));
  }
}
function weightOf({ kind, text, size, parts, isBold }) {
  if (kind === "lettering")
    return { stroke: size / 8, look: size };
  const items = parts[0].flatMap((pass) => pass.item ?? []), fill = items.findLast((item) => !item.line), system = fontOf([], isBold ? 700 : 550), { name, stroke, x, cap, digit } = items[0]?.font ?? system, outlines = items.filter((item) => item.line && (!fill || JSON.stringify(item.paint) === JSON.stringify(fill.paint))), hasLowerCase = /[a-z]{2}/.test(text) && name !== "copperplate", height = hasLowerCase ? (x / system.x + cap / CAP) / 2 : (/\p{L}/u.test(text) ? cap : digit) / CAP;
  return {
    stroke: size * stroke + max(0, ...outlines.map((item) => item.line.width * upScale(item.matrix))),
    look: size * height * (name.includes("condensed") && text.includes("%") ? 0.7 : 1)
  };
}
function readCrossings(texts, m, tree, zoom, kit) {
  const images = [
    pictureOf({ ...m, paint: m.paint.filter((op) => op.op !== "text") }, tree, CROSSING_ZOOM, { ...kit, isBare: true }),
    pictureOf(m, tree, CROSSING_ZOOM, kit, zoom)
  ].map(pixelsOf);
  if (!images.every(Boolean))
    return;
  const [bare, shown] = images.map(({ w, h, pixels }) => new Float32Array(w * h).map((_, i) => lightnessOf(luminanceAt(pixels, i * 4)))), picture = { bare, shown, width: images[0].w };
  for (const text of texts) {
    text.isCrossed = isCrossed(text, picture);
    text.marked = markedShare(text, picture);
  }
}
export function measureScene(scene, kit) {
  const zoom = scene.size[1] > 200 ? 2 : 3, m = layOut(scene, kit), all = textsOf(m), [W, H] = scene.size, labels = [], edgesOf = (box) => [box[0], box[1], W - box[2], H - box[3]], placed = ({ parts, ...one }) => ({ ...one, edges: edgesOf(one.face ?? one.box) });
  for (const text of all)
    Object.assign(text, weightOf(text));
  if (all.length)
    readPixels(all, m, scene.tree, zoom, kit);
  if (all.length && !scene.when && (scene.family === "small" || scene.family === "medium"))
    readCrossings(all, m, scene.tree, zoom, kit);
  walk(scene.tree, (node) => node.props.drawing && typeof node.props.label === "string" && labels.push(node.props.label));
  return {
    family: scene.family,
    when: scene.when,
    label: labels.join(". "),
    controls: controlsOf(m).map(placed),
    texts: all.filter((text) => !text.isOrnament && isRead(text.text)).map(placed)
  };
}

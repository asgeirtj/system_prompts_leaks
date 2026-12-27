import { svgOf, wordsOf } from './painting.mjs';
import { picturesOf } from './pixels.mjs';
import { quote } from './values.mjs';
import { missingIn } from './words.mjs';

export const ZOOM = 2;
const EDGE = 16,
  CORNER = 26,
  linear = Float32Array.from({ length: 256 }, (_, v) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4)),
  lightAt = (data, at) => 0.2126 * linear[data[at]] + 0.7152 * linear[data[at + 1]] + 0.0722 * linear[data[at + 2]] + 0.05,
  ratio = (a, b) => Math.max(a, b) / Math.min(a, b),
  ranked = (values, share) => values.sort((a, b) => a - b)[Math.trunc((values.length - 1) * share)],
  meet = (a, b) => [0, 1].map(i => Math.min(a[i] + a[i + 2], b[i] + b[i + 2]) - Math.max(a[i], b[i])),
  isUpright = word => word.isLettering || word.parts.every(({ item }) => Math.abs(item.m[1]) < 0.05 * Math.abs(item.m[0]));

function past([x, y, w, h], [W, H], inside) {
  const corner = Math.max(...[x, x + w].flatMap(px => [y, y + h].map(py => Math.hypot(Math.max(CORNER - Math.min(px, W - px), 0), Math.max(CORNER - Math.min(py, H - py), 0)) - CORNER + inside / 2)));
  return Math.max(inside - x, inside - y, x + w - W + inside, y + h - H + inside, corner);
}

function* pixelsIn([x, y, w, h], { width, height }, more = 0) {
  const [x0, y0, x1, y1] = [Math.max((x - more) * ZOOM, 0), Math.max((y - more) * ZOOM, 0), Math.min((x + w + more) * ZOOM, width), Math.min((y + h + more) * ZOOM, height)].map(Math.round);
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) yield [i, j];
}

function contrastOf(word, picture, mask) {
  const { width, height, data } = picture,
    ink = [],
    beside = [];
  if (word.isLettering) {
    for (const [i, j] of pixelsIn(word.box, picture, 1)) ink.push(lightAt(data, (j * width + i) * 4));
    return { contrast: ratio(ranked(ink, 0.1), ranked(ink, 0.9)), near: 0 };
  }
  const isInk = (i, j) => i >= 0 && j >= 0 && i < width && j < height && mask.data[(j * width + i) * 4] > 200,
    far = Math.round(Math.min(Math.max(word.size / 8, 1.5), 4) * ZOOM);
  for (const { box } of word.parts)
    for (const [i, j] of pixelsIn([box[0], box[1], box[2] - box[0], box[3] - box[1]], picture, 4)) {
      const at = (j * width + i) * 4;
      if (mask.data[at] > 200) ink.push(lightAt(data, at));
      else if (mask.data[at] < 20 && (isInk(i - far, j) || isInk(i + far, j) || isInk(i, j - far) || isInk(i, j + far))) beside.push(lightAt(data, at));
    }
  if (!ink.length || !beside.length) return undefined;
  const tone = ranked(ink, 0.5),
    ground = ranked(beside, 0.5),
    all = beside.map(light => ratio(light, tone));
  return { contrast: ranked(all, 0.4), near: all.filter(one => one < 2).length / all.length, lost: ink.filter(light => ratio(light, ground) < 1.5).length / ink.length };
}

function faceOf({ item, all }) {
  const light = ({ paint: { color, stops } }, argb = color ?? stops[stops.length >> 1]?.[1] ?? 0) => lightAt([(argb >> 16) & 255, (argb >> 8) & 255, argb & 255], 0);
  return all.filter(one => one === item || (one.isLine && ratio(light(one), light(item)) < 1.7 && Math.hypot(one.x - item.x, one.y - item.y, one.m[4] - item.m[4], one.m[5] - item.m[5]) < 0.5));
}

export function sheetsFor(layers, size) {
  const whole = layers.map((ops, i) => svgOf(ops, ...size, { zoom: ZOOM, isLowest: !i })),
    words = layers.map(ops => svgOf(ops, ...size, { zoom: ZOOM, only: new Set(wordsOf(ops).flatMap(word => word.parts.flatMap(faceOf))) }));
  return [...whole, ...words];
}

export function laid(under, over, add) {
  for (let i = 0; i < under.data.length; i += 4) {
    const alpha = over.data[i + 3] / 255;
    for (let k = 0; k < 3; k++) under.data[i + k] = add ? Math.max(under.data[i + k], over.data[i + k]) : under.data[i + k] + (over.data[i + k] - under.data[i + k]) * alpha;
  }
  return under;
}

export const joined = pictures => (pictures?.every(Boolean) ? [pictures.slice(0, pictures.length / 2).reduce((a, b) => laid(a, b)), pictures.slice(pictures.length / 2).reduce((a, b) => laid(a, b, true))] : undefined);

export function linesOn(layers, size, places = [], pictures = joined(picturesOf(sheetsFor(layers, size))), sources = []) {
  const words = layers.flatMap(wordsOf).filter(word => word.size > 0),
    [picture, mask] = pictures ?? [],
    row = size[0] < 250 ? 42 : 32,
    lines = [],
    add = (id, text) => lines.push({ id, text });
  for (const [i, word] of words.entries()) {
    const said = quote(word.text, 24),
      font = word.parts[0]?.item.font,
      least = (size[1] < 260 ? 13 : 12) + (font?.family === 6 ? 5 : font?.weight < 500 ? 2 : 0),
      over = Math.max(...(word.parts.length > 1 ? word.parts.map(({ box }) => [box[0], box[1], box[2] - box[0], box[3] - box[1]]) : [word.box]).map(box => past(box, size, EDGE - 2))),
      narrow = word.parts.find(({ item }) => item.fit < 0.72),
      other = words.slice(0, i).find(one => isUpright(one) && isUpright(word) && Math.min(...meet(one.box, word.box)) > 1.5 && !(one.isLettering ^ word.isLettering));
    if (missingIn(word.text, sources)) add('P1', said + ': a value is missing');
    if (word.size < least - 0.6) add('P2', said + ' has ' + Math.round(word.size) + ' dp. In this face and weight it needs ' + least + ' (a glyph that is only ornament: c.ornament)');
    else if (narrow) add('P3', said + ' is pressed to ' + Math.round(narrow.item.fit * 100) + '% of its width. Wrap it, shorten it with "…", or give it more room');
    if (over > 0) add('P4', said + ' stands ' + Math.ceil(over + 2) + ' dp too near to the edge or a round corner');
    if (other) add('P5', said + ' lies on ' + quote(other.text, 24));
    const seen = picture && contrastOf(word, picture, mask),
      needs = word.size >= 18 ? 3 : 4.5;
    if (seen?.contrast < needs - 0.4) add('P6', said + ' has a contrast of ' + seen.contrast.toFixed(1) + ' to what lies beside it, and needs ' + needs);
    else if (seen?.lost > (word.size < 24 ? 0.15 : 0.3)) add('P13', said + ' is covered in part, or fades into its ground');
    else if (seen?.near > 0.22) add('P7', said + ' stands on a busy ground, in part of its own tone. Give it a quiet part of the piece');
  }
  for (const [i, { name, box, color }] of places.entries()) {
    const said = 'the place ' + quote(name, 20),
      other = places.slice(0, i).find(one => Math.min(...meet(one.box, box)) > 1);
    if (!color && (box[2] < 43.5 || box[3] < (box[2] > 2 * box[3] ? row - 0.5 : 43.5))) add('P8', said + ' is ' + Math.round(box[2]) + 'x' + Math.round(box[3]) + ': a finger needs 44x44 (a row: ' + row + ' high)');
    if (past(box, size, 9.5) > 0) add('P9', said + ' stands less than 10 dp inside the edge or in a round corner');
    if (other) add('P10', said + ' overlaps ' + quote(other.name, 20));
    const isOdd = color != null && !/^#[\da-f]{6}$/i.test(color);
    if (isOdd) add('P12', said + ' needs its color as "#RRGGBB"');
    if (!picture || isOdd) continue;
    const lights = Array.from(pixelsIn(box, picture), ([x, y]) => lightAt(picture.data, (y * picture.width + x) * 4)),
      [dark, bright] = [ranked(lights, 0.05), ranked(lights, 0.95)],
      ink = color && lightAt([1, 3, 5].map(at => parseInt(color.slice(at, at + 2), 16)), 0);
    if (!color && ratio(dark, bright) < 1.6 && !words.some(word => Math.min(...meet(word.box, box)) > word.size / 2)) add('P11', said + ' shows nothing to tap. Paint its part, with a sign or its word');
    if (color && (Math.min(ratio(ink, dark), ratio(ink, bright)) < 4.1 || (ink > dark && ink < bright))) add('P12', said + ' is blank for words in ' + color + ', which need a quiet ground and a contrast of 4.5');
  }
  return lines;
}

export function looksAlike(recordings, size) {
  const [first, ...others] = picturesOf(recordings.map(ops => svgOf(ops, ...size, { zoom: 0.5, isLowest: true, isBare: true })))?.filter(Boolean) ?? [],
    differs = other => first.data.reduce((sum, v, i) => sum + (i % 4 === 1 && Math.abs(v - other.data[i]) + Math.abs(first.data[i - 1] - other.data[i - 1]) + Math.abs(first.data[i + 1] - other.data[i + 1]) > 40), 0) > first.data.length / 400;
  return others.length ? !others.some(differs) : undefined;
}

export function bareBand(picture) {
  const [w, h] = [picture.width / ZOOM, picture.height / ZOOM],
    isBare = top => {
      const lights = Array.from(pixelsIn([0.15 * w, top * h, 0.7 * w, 0.2 * h], picture), ([x, y]) => lightAt(picture.data, (y * picture.width + x) * 4));
      return ratio(ranked(lights, 0.02), ranked(lights, 0.98)) < 1.6;
    };
  return Object.entries({ top: 0.08, 'upper middle': 0.25, middle: 0.4, 'lower middle': 0.55, bottom: 0.72 }).find(([, top]) => isBare(top))?.[0];
}

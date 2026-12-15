import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './root.mjs';

export function icons() {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, 'icons.json'), 'utf8'));
  } catch {
    return undefined;
  }
}

export function advancesOf(bytes, index = 0) {
  try {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
      tag = at => String.fromCharCode(view.getUint8(at), view.getUint8(at + 1), view.getUint8(at + 2), view.getUint8(at + 3));
    const start = tag(0) === 'ttcf' ? view.getUint32(12 + 4 * Math.min(index, view.getUint32(8) - 1)) : 0,
      tables = {};
    for (let i = 0, n = view.getUint16(start + 4); i < n; i++) tables[tag(start + 12 + 16 * i)] = view.getUint32(start + 12 + 16 * i + 8);
    if (['head', 'hhea', 'hmtx', 'cmap'].some(name => !(tables[name] > 0))) return undefined;
    const unitsPerEm = view.getUint16(tables.head + 18),
      metrics = view.getUint16(tables.hhea + 34),
      advance = glyph => view.getUint16(tables.hmtx + 4 * Math.min(glyph, metrics - 1)) / unitsPerEm;
    let best;
    for (let i = 0, n = view.getUint16(tables.cmap + 2); i < n; i++) {
      const at = tables.cmap + view.getUint32(tables.cmap + 4 + 8 * i + 4),
        format = view.getUint16(at);
      if ((format === 12 || format === 4) && !(best?.format >= format)) best = { at, format };
    }
    if (!best || !(unitsPerEm > 0) || !(metrics > 0) || tables.hmtx + 4 * metrics > view.byteLength) return undefined;
    const glyphOf = code => {
      if (best.format === 12) {
        for (let i = 0, n = view.getUint32(best.at + 12); i < n; i++) {
          const g = best.at + 16 + 12 * i,
            first = view.getUint32(g);
          if (code >= first && code <= view.getUint32(g + 4)) return view.getUint32(g + 8) + code - first;
        }
        return 0;
      }
      const count = view.getUint16(best.at + 6) / 2,
        ends = best.at + 14,
        starts = ends + 2 * count + 2,
        deltas = starts + 2 * count,
        ranges = deltas + 2 * count;
      for (let i = 0; i < count; i++) {
        if (code > view.getUint16(ends + 2 * i)) continue;
        const first = view.getUint16(starts + 2 * i),
          range = view.getUint16(ranges + 2 * i);
        if (code < first || code > 0xffff) return 0;
        if (!range) return (code + view.getUint16(deltas + 2 * i)) & 0xffff;
        const glyph = view.getUint16(ranges + 2 * i + range + 2 * (code - first));
        return glyph ? (glyph + view.getUint16(deltas + 2 * i)) & 0xffff : 0;
      }
      return 0;
    };
    const known = new Map();
    return code => {
      if (!known.has(code)) {
        let wide;
        try {
          const glyph = glyphOf(code);
          wide = glyph ? advance(glyph) : undefined;
        } catch {
          wide = undefined;
        }
        known.set(code, wide);
      }
      return known.get(code);
    };
  } catch {
    return undefined;
  }
}

const CLUSTERS = new Intl.Segmenter('en', { granularity: 'grapheme' });

const EMOJI = 1.25;

export function widthBy(advances, text) {
  let sum = 0;
  for (const { segment } of CLUSTERS.segment(text)) {
    if (
      /\p{Emoji_Presentation}|\uFE0F/u.test(segment) ||
      (/\p{Extended_Pictographic}/u.test(segment) && advances(segment.codePointAt(0)) === undefined)
    ) {
      sum += EMOJI;
      continue;
    }
    for (const c of segment) {
      const wide = advances(c.codePointAt(0));
      if (wide === undefined && !/\p{M}|\p{Cf}/u.test(c)) return undefined;
      sum += wide ?? 0;
    }
  }
  return sum;
}

export function freeFontWidths() {
  const fonts = new Map(),
    WEIGHTS = { 100: 0, 200: 40, 300: 50, 400: 80, 500: 100, 600: 180, 700: 200, 800: 205, 900: 210 };
  let isDead = false;
  const widthOf = (text, family, weight, isItalic) => {
    const key = family + ' ' + weight + ' ' + isItalic;
    if (!fonts.has(key) && isDead) return undefined;
    if (!fonts.has(key)) {
      const found = spawnSync(
        'fc-match',
        [
          '-f',
          '%{file}\n%{index}',
          family.replace(/"/g, '').replace(/, /g, ',') + ':weight=' + (WEIGHTS[weight] ?? 80) + (isItalic ? ':slant=100' : ''),
        ],
        { encoding: 'utf8', timeout: fonts.size ? 1000 : 3000 },
      );
      if (found.status !== 0) isDead = true;
      const [file, index] = found.status === 0 ? found.stdout.split('\n') : [];
      let advances;
      try {
        advances = file ? advancesOf(fs.readFileSync(file), Number(index) || 0) : undefined;
      } catch {
        advances = undefined;
      }
      fonts.set(key, advances);
    }
    const advances = fonts.get(key);
    if (!advances) return undefined;
    return widthBy(advances, text);
  };
  widthOf.hasFailed = () => isDead;
  return widthOf;
}

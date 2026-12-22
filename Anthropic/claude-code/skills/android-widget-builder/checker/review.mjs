import { createHash } from 'node:crypto';
import { text } from './texts.mjs';
import { EDGES } from './look.mjs';

export const lettersHash = (print, name, letters) =>
  createHash('sha256')
    .update(print + ' ' + name + ' ' + letters)
    .digest('hex')
    .slice(0, 16);

const SEEN =
  '(?: (?:visible|seen|noted|found|observed|apparent|detected|spotted|here|at all|really|that i (?:can )?(?:see|find)|i can see))?';

const NONE = new RegExp(
  '^(?:(?:none|nothing|nope|nil)' +
    SEEN +
    '|no|ok|okay|fine|all fine|all good|n/?a|nothing (?:wrong|to (?:mend|fix|report|note))|no (?:visible |real |obvious |clear |actual )?(?:fault|bug|issue|problem|defect)s?' +
    SEEN +
    '|not a (?:fault|bug))$',
);

export const saysNone = text => {
  const [head = '', ...rest] = text
    .toLowerCase()
    .replace(/["'\u201C\u201D\u2018\u2019`]/g, '')
    .split(/[.,;:!?()\n\u2013\u2014\u2026]| --? /)
    .map(part => part.trim())
    .filter(Boolean);
  return (
    NONE.test(head) &&
    !rest.some(part => /\b(?:but|except|though|however|apart from|other than|only that)\b/.test(part)) &&
    (head !== 'no' || !rest.length || NONE.test(rest[0]))
  );
};

export const SAMPLE_HELP = text('sample-help');

export const REVIEW_HELP = text('review-help', { edges: EDGES });

export const PAINTED_REVIEW = text('painted-review');

export const lookHelp = (isFlat, play) => text('look-help', { isFlat, play });

export const READ_HELP = text('read-help');

export const PHONE_HELP = text('phone');


export const printOf = (input, replies) =>
  createHash('sha256')
    .update(JSON.stringify([input, replies ?? null]))
    .digest('hex');

export const lettersFor = (print, name) =>
  [
    ...createHash('sha256')
      .update(print + ' ' + name)
      .digest(),
  ]
    .slice(0, 3)
    .map(b => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[b % 24])
    .join('');

const SHEET = 2000;

export function sheetsOf(pictures, lettersOf) {
  const GAP = 12,
    STRIP = 40,
    sheets = [];
  const parts = pictures.map((p, i) => {
    const head =
      /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="(\d+(?:\.\d+)?)" height="(\d+(?:\.\d+)?)" viewBox="([\d. ]+)">/.exec(p.svg);
    return {
      ...p,
      w: Math.ceil(head[1]),
      h: Math.ceil(head[2]),
      open: ' width="' + head[1] + '" height="' + head[2] + '" viewBox="' + head[3] + '">',
      body: p.svg.slice(head[0].length).replace(/ id="|="url\(#/g, start => start + 'p' + i + '_'),
    };
  });
  const groupOf = p => (p.isSmallest ? 2 : p.later ? 1 : p.scheme === 'dark' ? 3 : 0),
    isLow = p => ['small', 'wide'].includes(p.family);
  for (const group of [0, 1, 2, 3]) {
    const rows = [];
    for (const low of [true, false]) {
      let row;
      for (const p of parts.filter(one => groupOf(one) === group && isLow(one) === low)) {
        if (!row || row.w + 2 * GAP + p.w > SHEET) rows.push((row = { w: 0, h: 0, items: [] }));
        row.items.push({ p, x: row.w + GAP });
        row.w += GAP + p.w;
        row.h = Math.max(row.h, p.h + STRIP);
      }
    }
    let sheet;
    for (const row of rows) {
      if (!sheet || sheet.h + GAP + row.h > SHEET) sheets.push((sheet = { w: 0, h: 0, names: [], body: '' }));
      for (const { p, x } of row.items) {
        sheet.names.push(p.name);
        sheet.body +=
          '<svg x="' +
          x +
          '" y="' +
          (sheet.h + GAP) +
          '"' +
          p.open +
          p.body +
          '<text x="' +
          (x + 8) +
          '" y="' +
          (sheet.h + GAP + p.h + 30) +
          '" font-family="sans-serif" font-size="28" fill="#000000">' +
          p.name +
          ' ' +
          lettersOf(p.name) +
          '</text>';
      }
      sheet.w = Math.max(sheet.w, row.w + GAP);
      sheet.h += GAP + row.h;
    }
  }
  return sheets.map(({ w, h, names, body }) => ({
    names,
    w,
    h,
    svg:
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      w +
      '" height="' +
      h +
      '" viewBox="0 0 ' +
      w +
      ' ' +
      h +
      '"><rect width="' +
      w +
      '" height="' +
      h +
      '" fill="#B4B8C0"/>' +
      body +
      '</svg>',
  }));
}

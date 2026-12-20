import { skillFile } from './root.mjs';
import { text } from './texts.mjs';
import { namesDoses } from './dates.mjs';
import { isObject } from './values.mjs';

const CRAFT = text('craft');

const SPARKS = text('sparks');

const ROOM_NOTES = CRAFT.split('\n').filter(line => /^- (Small|To pass)/.test(line)).join('\n'),
  CRAFT_MANNER = text('craft-manner').trim() + '\n' + ROOM_NOTES;

const PALETTES = skillFile('texts/palettes.json', JSON.parse);

const hashOf = words => {
  let hash = 2166136261;
  for (const c of words) hash = Math.imul(hash ^ c.codePointAt(0), 16777619) >>> 0;
  return Math.imul(hash ^ (hash >>> 15), 2654435761) >>> 0;
};

const drawn = (list, seed, n, isFirst = () => false) =>
  list
    .map((entry, i) => [isFirst(entry) ? -1 : hashOf(seed + '.' + i), entry])
    .sort((a, b) => a[0] - b[0])
    .slice(0, n)
    .map(([, entry]) => entry);

const STATIONERY = /\b(ledger|index card|memo|clipboard|legal pad|letterhead|planner|sheet|tray|notebook|notepad|chalk)\b/i;

const SAID = ['body', 'move', 'holds', 'detail', 'ground', 'type', 'rows'],
  said = value => (typeof value === 'string' ? value : value === undefined ? '' : JSON.stringify(value));

const isSilent = asked => /^[\s\p{P}]*(none|nothing|null|n\/?a)?[\s\p{P}]*$/iu.test(said(asked).slice(0, 300));

const namesTheme = theme => typeof theme === 'string' && /\p{L}/u.test(theme) && !/^[\s\p{P}\p{S}]*(no(ne|thing|t)?|null|nil|false|n\W?a)(?!\p{L})/iu.test(theme);

export const PLAYS = {
  object: { noun: 'object', offer: 'a real object', drawn: ['seg7', 'flaps', 'stampRim'], more: ['tear', 'barcode'], edge: 'no part of the object runs along an edge. A shell with insets is no object yet: draw its known parts, and 1 of them along a whole side, within 12 dp of it, by band() or framed()' },
  character: { noun: 'character', offer: 'a character', drawn: [], more: [], edge: 'nothing runs along an edge. Put floor() at the foot, or a known part of the character along a whole side by band()' },
  pixel: { noun: 'game screen', offer: 'pixel art', drawn: ['pixels'], more: [], edge: 'nothing runs along an edge. Put tiles8() along a whole side' },
};

const GRAVE = /\b(ill(ness)?|disease|diagnos\w+|cancer|tumou?r|chemo\w*|hospice|dementia|epilep\w+|hiv|migraine|pain(?! au)|symptom|seizure|blood (pressure|sugar)|glucose|diabet\w+|dialysis|\w*therap(y|ies)|\w*depress\w+|anxiety|miscarr\w+|surger(y|ies)|died|death|funeral|grief|memorial(?! day)|passed away|debt|credit card|overdra(ft|wn)|(?<!library )loan|mortgage|owed?|bankrupt\w*|evict\w+|foreclosure|probation|custody|lawsuit|divorce|court (date|case|hearing)|pray\w*)(e?s)?\b/i,
  playOf = value => Object.keys(PLAYS).find(kind => kind === said(value.play).trim().toLowerCase()),
  mayPlay = value => playOf(value) !== undefined && said(value.level) !== '1' && !namesDoses(said(value.core)) && !GRAVE.test(said(value.core)),
  isGraveBuild = value => /\b(meds|mortgage)\b/i.test(said(value.build)),
  isPlayful = value => mayPlay(value) && !isGraveBuild(value);

export const hasManner = value => (value.manner === true || namesTheme(value.manner) || isPlayful(value)) && !isSilent(value.asked);

export const MOVES = ['plate', 'tag', 'leaf', 'tiles', 'digits', 'lane', 'symbol', 'colors', 'level', 'curve', 'keys', 'dots', 'bars', 'split'],
  moveOf = idea => said(idea.move).toLowerCase().match(/[a-z]+/g)?.find(word => MOVES.includes(word));

const SIGNED = /\b(prices?|fuel|gas|fares?|scores?|odometer|meter)\b/i;

const OWN_MOVES = [
  [/\b(glass(es)?|cups?|drinks?|hydration|intake)\b/i, 'level'],
  [/\b(vocabulary|translation|(spanish|french|german|italian) words?)\b/i, 'tiles'],
  [/\b(miles|mileage|marathon)\b/i, 'lane'],
];

const RING = /\b(ring|arc|donut|dial|gauge)s?\b/i,
  RUNS = /\b(timer|stopwatch|steep|brew|pomodoro|focus|fast(ing)?)\b/i;

const NO_HUE = /\b(?:dark|night|light|bright|pastel|minimal\w*|colou?rful|style)\b/giu,
  KNOWN = [
    [/\b(plants|garden|golf|lawn|hikes?)\b/i, ['deep green', 'light green']],
    [/\b(surf|tide|ocean|sea|beach)\b/i, ['deep sky', 'light sky']],
    [/\b(water|rain|weather|forecast|swims?|sky)\b/i, ['light sky', 'deep blue']],
  ];

function paletteFor(value, idea, level, seed) {
  const asked = said(value.asked),
    known = KNOWN.find(([words]) => words.test(said(value.core) + (value.build === 'weather' ? ' weather' : '')))?.[1],
    lot = hashOf(seed + '.tone') % 10,
    isQuiet = idea.calm === true || value.use === 'office' || /minimal/i.test(asked),
    byLot = level === 1 ? (lot < 5 ? 'light' : 'deep') : lot < (isQuiet ? 3 : 2) ? 'light' : lot < (isQuiet ? 7 : 6) ? 'deep' : 'bright',
    wish = /\b(not?|too|both)\b/i.test(asked) ? '' : asked,
    tone = /\b(dark|night)\b/i.test(wish) ? 'deep' : /\b(light|bright|pastel|colou?rful)\b/i.test(wish) ? (level === 1 ? 'light' : 'bright') : byLot,
    fit = PALETTES.filter(p => level > 1 || (p.tone !== 'bright' && !/red|yellow|purple|pink/.test(p.name))),
    first = drawn(fit.filter(p => p.tone === tone), seed, 1)[0];
  if (level > 1) return known ? drawn(PALETTES.filter(p => known.includes(p.name)), seed, 1, p => p.tone === tone) : [first];
  return [first, PALETTES.find(p => p.name === (first.name === 'black and orange' ? 'deep blue' : 'black and orange'))];
}

const codeOf = (name, palette) =>
  'const ' + name + ' = { ' + Object.entries(palette.colors).map(([key, [day, night]]) => key + ': ColorProvider("' + day + '", "' + night + '")').join(', ') + ' };   // ' + palette.name;

export function colorsFor({ palettes, isOwn, hasRoles }) {
  if (hasRoles)
    return "// COLORS: the phone's own.\nconst C = MaterialTheme.colorScheme, K = { ground: C.primaryContainer, ink: C.onPrimaryContainer, soft: C.onPrimaryContainer, muted: C.onPrimaryContainer, accent: C.primary, onAccent: C.onPrimary, track: C.inversePrimary, mate: C.tertiaryContainer, mate2: C.secondaryContainer, onMate: C.onSurface, paper: C.surface, box: C.surfaceContainerLow, line: C.outline, band: C.surfaceContainerHigh, onBand: C.onSurface, softOnBand: C.onSurfaceVariant, markOnBand: C.primary };";
  return isOwn
    ? '// COLORS. Build your K like this one, from your own ground.\n' + codeOf('K', palettes[0])
    : '// COLORS. Take K' + (palettes[1] ? ', or K2 (name it K) if K reads wrong for the subject' : '') + '.\n' + palettes.map((palette, i) => codeOf(i ? 'K2' : 'K', palette)).join('\n');
}

const FIXES_LOOK =
  /#[0-9a-f]{3,8}\b|\b(?:dark|light|bright|night|black|white|gr[ae]y|red|orange|yellow|green|blue|purple|violet|pink|brown|beige|cream|ivory|sand|navy|teal|mint|lime|olive|cyan|turquoise|indigo|magenta|lavender|maroon|burgundy|coral|peach|gold|golden|silver|charcoal|neon|pastel|monochrome|paper|oled|amoled|space|midnight|minimal\w*|colou?r\w*|retro|vintage|like an?|looks? like|style)\b|[^\p{ASCII}\p{P}]/iu;

export function pickDirection(value) {
  if (!isObject(value)) return { faults: ['look.json is not an object: {"level", "ideas": [...]}'] };
  const ideas = (Array.isArray(value.ideas) ? value.ideas : [])
    .filter(idea => isObject(idea) && typeof idea.name === 'string')
    .slice(0, 5)
    .map(idea => ({ ...idea, ...Object.fromEntries(SAID.map(key => [key, said(idea[key])])) }));
  if (ideas.length < 2) return { faults: ['"ideas" needs 4 ideas, each with a "name"'] };
  const level = [1, 2, 3, 4, 5].find(n => String(n) === said(value.level)) ?? 3,
    isFree = !FIXES_LOOK.test(said(value.asked)),
    manner = hasManner(value),
    hasTheme = level > 1 && namesTheme(value.theme),
    seed = hashOf(ideas.map(idea => idea.name).join('|')),
    fitOf = idea => Number(/\d/.exec(said(idea.fit))?.[0] ?? 3);
  const calm = ideas.find(idea => idea.calm === true),
    bold = ideas.filter(idea => idea !== calm),
    best = Math.max(...bold.map(fitOf)),
    isPlain = idea => !manner && (/^(dots|bars|keys|split)$/.test(moveOf(idea) ?? 'bars') || (moveOf(idea) === 'digits' && !SIGNED.test(said(value.core)))),
    near = bold.filter(idea => fitOf(idea) >= best - 1),
    pool = near.every(isPlain) ? [...near, ...bold.filter(idea => !isPlain(idea) && fitOf(idea) >= 3)] : near;
  const lots = pool.map(idea => {
    let lot = (fitOf(idea) === best ? 1.5 : 1) * (idea === ideas[0] && !hasTheme ? 0.7 : 1);
    if (isFree && STATIONERY.test(idea.name)) lot *= 0.15;
    if (isPlain(idea)) lot *= moveOf(idea) === 'digits' ? 0.03 : 0.2;
    if (!manner && moveOf(idea) === 'lane') lot *= 0.3;
    if (!manner && hasTheme && moveOf(idea) === 'symbol') lot *= 3;
    if (!manner && RING.test(idea.name + ' ' + idea.body) && !RUNS.test(said(value.core))) lot *= 0.15;
    return lot;
  });
  let left = ((seed % 100003) / 100003) * lots.reduce((a, b) => a + b, 0);
  const calmShare = hasTheme || manner ? 0 : level === 1 || /minimal|plain|simple/i.test(said(value.asked)) ? 0.4 : 0,
    isCalm = calm && (((seed >>> 9) % 1000) / 1000 < calmShare || best <= 2),
    own = manner || hasTheme ? undefined : OWN_MOVES.find(([words]) => words.test(said(value.core)))?.[1],
    pick = isCalm ? calm : (bold.find(idea => own && moveOf(idea) === own) ?? pool[lots.findIndex(lot => (left -= lot) < 0)] ?? pool[0]);
  const move = manner || pick.calm === true ? undefined : hasTheme ? 'symbol' : moveOf(pick),
    palettes = paletteFor(value, pick, level, seed),
    isOwn = FIXES_LOOK.test(said(value.asked).replace(NO_HUE, '')) || (pick.own === true && hasTheme),
    ground = manner || isOwn ? pick.ground : 'take K of start.js (' + palettes.map(palette => palette.name).join(', or K2: ') + '). Your own was ' + pick.ground;
  return { faults: [], at: ideas.indexOf(pick), idea: { ...pick, ground, move: move ?? '' }, level, showsTheme: hasTheme && pick.calm !== true, move, manner, play: manner && isPlayful(value) && playOf(value), isHeldByBuild: mayPlay(value) && isGraveBuild(value), palettes, isOwn };
}

function sparksFor(value, idea) {
  const about = [said(value.core), idea.name, idea.body, idea.holds].join(' '),
    count = wordsIn({ about }, ['about']),
    far = SPARKS.trim()
      .split('\n')
      .map(line => line.split(': '))
      .filter(([words]) => !count(words));
  return (
    'THE LEVEL, from other subjects. So bold, and so exact a part holds the value:\n' +
    drawn(far, hashOf(about), 4)
      .map(([, spark]) => '- ' + spark)
      .join('\n')
  );
}

const BANDS = [
  'the rows stand on the ground, each with a tile or tick before it',
  'under or beside a hero the rows stand together in 1 box, under a head of 1 line on the ground',
  'the rows stand on the ground beside a narrow head (a day, a count); only events of a calendar get a box each, 8 apart',
  'the rows stand on the ground, parted by hairlines in K.track, the key value at their end',
];

function craftFor(value, idea) {
  const [head, ...lines] = (hasManner(value) ? CRAFT_MANNER : CRAFT).trim().split('\n'),
    isCalm = idea.calm === true,
    isFixed = line => /^- (Head|Band|Shape|Body|Type|Small|Lean|To pass|Calm)/.test(line),
    about = [idea.name, idea.body, idea.move, idea.holds, idea.detail, idea.rows].join(' ').toLowerCase(),
    isNamed = line => (line.split(':')[0].toLowerCase().match(/[a-z]{3,}/g) ?? []).some(word => word.length > 3 && about.includes(word));
  const isMove = line => new RegExp('^- [^:]*\\b' + idea.move + '\\b', 'i').test(line) && idea.move !== '',
    free = lines.filter(line => !isFixed(line)),
    some = [...free.filter(isMove), ...drawn(free.filter(line => !isMove(line)), hashOf(about + said(value.core)), isCalm ? 2 : 3, isNamed)];
  const band = hasManner(value) ? [] : ['- Here, if the idea has rows or a second part: ' + drawn(BANDS, hashOf(about), 1)[0] + '.'];
  return [head, ...band, ...lines.filter(line => (isFixed(line) ? isCalm || !line.startsWith('- Calm') : some.includes(line)))].join('\n');
}

const KIT = (source =>
  skillFile('texts/kit.json', JSON.parse).map(({ fn, says, words }) => [
    fn,
    fn + '(' + new RegExp('^const ' + fn + ' = \\((.*?)\\) =>', 'm').exec(source)[1] + ')',
    says,
    words,
  ]))(skillFile('kit.js'));

const wordsIn = (idea, keys) => {
  const said =
    ' ' +
    keys
      .map(key => idea[key])
      .join(' ')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}-]+/gu, ' ') +
    ' ';
  return words => words.split(' ').filter(word => [' ', 's ', 'es '].some(end => said.includes(' ' + word + end))).length;
};

function toolsFor(idea, manner) {
  if (!manner) return [];
  const count = wordsIn(idea, ['name', 'body', 'holds', 'detail']);
  return KIT.map(([fn, sig, says, words]) => ({ fn, sig, says, n: count(words) }))
    .filter(k => k.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 4);
}

export function kitFor(idea, manner) {
  const tools = toolsFor(idea, manner);
  return tools.length
    ? 'TOOLS FOR THIS DIRECTION. Their code is in start.js. Copy 1 or 2 as they are, and let them carry the key values, large, in each size:\n' +
        tools.map(k => '  ' + k.sig + ': ' + k.says).join('\n') +
        '\n'
    : '';
}

export { ROOM_NOTES, SAID, craftFor, isSilent, said, sparksFor, toolsFor, wordsIn };

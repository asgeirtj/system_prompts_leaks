import fs from 'node:fs';
import path from 'node:path';
import { ROOT, skillFile } from './root.mjs';
import { text } from './texts.mjs';
import { isObject, quote } from './values.mjs';
import { CELLS } from './sizes.mjs';
import { MARGINS, ROOM } from './limits.mjs';
import { DESIGN, LINE_LIMITS } from './design-layout.mjs';
import { SYSTEM } from './system.mjs';
import { namesDoses } from './dates.mjs';
import { colorsFor, craftFor, isSilent, kitFor, pickDirection, PLAYS, ROOM_NOTES, SAID, said, sparksFor, toolsFor, wordsIn } from './pick.mjs';
import { ASKS_FIRST, } from './config.mjs';
import { Gate } from './connectors.mjs';
import { effort } from './painted.mjs';
import { dice } from './painted-study.mjs';
import { FACE_PARTS, FACE_REACH, FACE_RELOAD, LEAST_POLL, LEAST_STEP, SCAM_RULE } from './updates.mjs';

export const EDGES = text('edges');

const ROLES = text('roles');

const THEME = text('theme');

const DATA_SHAPES = text('data-shapes');

const STATES = text('states');

const PICTURE = text('picture');

export const ICONS = text('icons');

const DIRECTIONS = text('directions');

const TOOLKIT = text('toolkit');

const REFUSED = text('refused');

const EXAMPLES = text('examples');
const DOSES = text('doses');

const DATES = text('dates');

const PHONE_COLORS = /material you|wallpaper|launcher|home ?screen|\b(?:phone|system|dynamic)\b/i;

export function pickFor(value) {
  const pick = pickDirection(isObject(value) && PHONE_COLORS.test(said(value.asked)) ? { ...value, asked: 'color' } : value);
  if (pick.faults.length) return pick;
  const ground = said(value.ideas.filter(idea => isObject(idea) && typeof idea.name === 'string')[pick.at].ground),
    order = pick.idea.ground.slice(0, pick.idea.ground.length - ground.length),
    namesRoles = /\broles\b/i.test(ground) && !ground.includes('#'),
    hasRoles = namesRoles && !isSilent(value.asked);
  return {
    ...pick,
    idea: { ...pick.idea, ground },
    order: namesRoles && !hasRoles ? 'if the person asked for the colors of their phone, put their words into `asked` and run --look again. Else ' + (order || 'take black or 1 deep hue. Your own was ') : order,
    hasRoles,
  };
}

function functionsOf(text) {
  const all = [];
  let notes = [];
  for (const line of text.split('\n')) {
    const name = /^const (\w+) =/.exec(line)?.[1];
    if (name) {
      all.push({
        name,
        names: [name, ...(name === name.toUpperCase() ? [...line.matchAll(/, (\w+) = /g)].map(m => m[1]) : [])],
        text: [...notes, line].join('\n'),
        code: line,
      });
      notes = [];
    } else if (line.startsWith('//')) notes.push(line);
    else if (!line.trim()) notes = [];
    else if (all.length) {
      all.at(-1).text += '\n' + line;
      all.at(-1).code += '\n' + line;
    }
  }
  return all;
}

export const CONNECTOR = text('connector', { asksFirst: ASKS_FIRST, callsInOneRun: Gate.callsInOneRun });

export const HELP = skillFile('parts.js', parts => /^\/\/ HELP\.[^]*?(?=\n\n)/m.exec(parts)[0]);


export const UPDATES = text('updates', { leastStep: LEAST_STEP, leastPoll: LEAST_POLL });
export const CLOCK_FACE = text('clock-face', { faceReach: FACE_REACH, faceReload: FACE_RELOAD, faceParts: FACE_PARTS });

const [early, free] = [[5, 25], [1, 59]].map(([least, count]) => least + Math.floor(Math.random() * count));
const routine = isWhole => text('routine', { asksFirst: ASKS_FIRST, scamRule: SCAM_RULE, early, free, minute: 60 - early, isWhole });
export const ROUTINE = routine(true);

const BUILDS = EXAMPLES.split('\n')
  .map(line => /^  (\w+)\.js: /.exec(line)?.[1])
  .filter(Boolean);

const UNIT =
  'TEMPERATURE. Many phones give Fahrenheit to people who use Celsius. So if the weather has degrees, save them in Celsius (in a change of an older widget under new keys), ' +
  'and turn them in render() by `ctx.state.unit ?? ctx.units.temperature`. `unit` starts as null, or as "celsius" or "fahrenheit" if the person names it. ' +
  '`action("unit")` on the main temperature switches it (with several places on the whole row or box of each): 32 high or more, with the `contentDescription` "Show in Celsius" or "Show in Fahrenheit". Name that tap in step 7.';

const unitFor = (value, build) => (build === 'weather' || (build !== 'digest' && /weather|forecast/i.test(said(value.core))) ? UNIT : '');

const sitesFor = (build, isNew) => (build === 'digest' ? '' : !isNew ? 'SITES. The person has this widget: add no backup, and no host that their request does not need, since a new host erases its saved values. For a site that the request adds, or a failed request: SITES in the guide.' : 'SITES. With a site: try its address now, before you write code, as SITES in the guide says. If a public API gives you no data, name a second one for the main value of a new widget, and write load() as: the first (throw if !r.ok), and in its catch the second. A private link gets none.');

const dosesFor = (value, build) => (build === 'meds' || (build !== 'digest' && namesDoses(said(value.core))) ? DOSES : '');

const CALLS = 'CALLS. If your shell tool is `bash_tool`, your reply can end after 50 tool calls, published or not. So read start.js with 1 `cat`, and put edits to the same part of a file into 1 call. After call 40 mend nothing more, unless no run has let you go on: finish step 5 (with --back if the last run did not let you go on), and publish as --page says.';

const buildOf = value => BUILDS.find(name => typeof value.build === 'string' && new RegExp('\\b' + name + '\\b', 'i').test(value.build));

export function startFor(value, isNew = true) {
  const pick = pickFor(value),
    { faults, idea, manner, play } = pick,
    isBuilt = play && !isNew;
  if (faults.length) return undefined;
  const beside = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
  const parts = functionsOf(beside('parts.js')),
    all = [...parts, ...functionsOf(beside('kit.js'))],
    at = name => parts.findIndex(f => f.name === name),
    count = wordsIn(idea, ['name', 'body', 'holds', 'detail', 'rows']),
    request = said(value.core) + ' ' + said(value.asked);
  const hasMoon = count('moon lunar luna lune mond phase crescent') || /\b(?:moon|luna|lune|mond)/i.test(request);
  const hasWeather = count('weather forecast rain snow') || /\b(?:weather|forecast|rain|snow)/i.test(request);
  const mayAsk = count('claude answer reply summary question') || /claude|\bai\b|\bask|answer|\brepl(y|ies)|\bsorts?\b|\bsum(s|mar)|question/i.test(request);
  const wanted = new Set([
    ...parts.slice(0, at('line') + 1).map(f => f.name),
    ...(play ? PLAYS[play].drawn : ['glyph']),
    ...(isBuilt ? PLAYS[play].more : []),
    ...(play || (manner && !pick.showsTheme) ? [] : ['symbol', ...parts.filter(f => f.name === pick.move).map(f => f.name)]),
    ...(hasMoon ? ['moon'] : []),
    ...(hasWeather ? ['skyGlyph'] : []),
    ...(mayAsk ? ['askWithHelp', 'helpView'] : []),
    ...toolsFor(idea, manner && !play).flatMap(k => [k.fn, ...(k.says.match(/\w+/g) ?? []).filter(word => ['seg7w', 'halo', 'blob'].includes(word))]),
    ...(isBuilt ? [] : parts.slice(at('DAY'), hasMoon ? undefined : at('moonPhase')).map(f => f.name)),
  ]);
  for (const name of wanted)
    for (const other of all)
      if (
        new RegExp('(?<![\\w"])(?<![^.]\\.)(?:' + other.names.join('|') + ')(?![\\w":])').test(
          all.find(f => f.name === name).code.replace(/\/\/.*$/gm, ''),
        )
      )
        wanted.add(other.name);
  const named = wordsIn({ ...idea, request, theme: said(value.theme) }, ['name', 'body', 'holds', 'request', 'theme']),
    symbols = all.find(f => f.name === 'SYMBOLS'),
    lines = symbols.text.split('\n'),
    nameOf = line => /^  (\w+): /.exec(line)?.[1],
    isNoneNamed = !lines.some(line => nameOf(line) && named(nameOf(line)));
  symbols.text = '// All in parts.js: ' + lines.map(nameOf).filter(Boolean).join(' ') + '\n' + lines.filter(line => !nameOf(line) || named(nameOf(line)) || ((pick.move === 'symbol' || pick.showsTheme) && isNoneNamed)).join('\n');
  const build = !isBuilt && buildOf(value),
    example = build ? beside(path.join('examples', build + '.js')) : '';
  return (
    ICONS.replace(/^/gm, '// ') +
    (manner ? '' : '\n\n' + colorsFor(pick)) +
    '\n\n// 1. FUNCTIONS. Copy into widget.js only those that you use, as they are, with those that they call. x, y, w, h, d, r are dp from the top left. A part goes into scene(w, h, ...), one Canvas. Nodes go over it with pin(at(x, y, node)).\n' +
    all
      .filter(f => wanted.has(f.name) && !example.includes(f.code))
      .map(f => f.text)
      .join('\n') +
    (play ? '\n\n' + beside('texts/play.js') + beside('texts/' + play + '.js').trimEnd().split('\n\n').slice(0, isBuilt ? 3 : 2).join('\n\n') : '') +
    (build
      ? '\n\n// 2. THE EXAMPLE for your build, a whole widget that passed these checks. ' +
        (manner ? 'Take its logic and sizes, never its look.' : 'Take its build, type and spacing, not its colors or shape.') +
        ' Its head holds more of the functions.\n' +
        example
      : '\n')
  );
}

export function liveParts() {
  const all = functionsOf(skillFile('parts.js')),
    at = name => all.findIndex(f => f.name === name);
  return [...all.slice(at('askWithHelp'), at('helpView') + 1), ...all.slice(at('DAY'))];
}

export const isToPaint = value => isObject(value) && value.painted === true;

export function unpaintable(value) {
  if (!Array.isArray(value.ideas) || !value.ideas.length || !value.ideas.every(idea => typeof idea === 'string' && idea.length >= 40))
    return 'look.json is not ready: "ideas" is a list of texts, each of 2 sentences. Mend it, run --look again and read start.js, in 1 turn.';
}

export const paintedStart = () =>
  '// The live code can call these. Do not copy them: check.mjs adds those that it calls. For dates, counts of days, weeks, streaks and the moon take them, never your own sums.\n' +
  liveParts()
    .map(({ name, text, code }) => {
      const [, given] = /^const \w+ = (?:async )?\(?(.*?)\)? =>/.exec(code) ?? [],
        keys = /return \{ (.*?) \};/.exec(code)?.[1].replace(/\([^()]*(\([^()]*\)[^()]*)*\)/g, '').match(/(?<=^|, )\w+/g),
        notes = text.slice(0, text.length - code.length).replace(/^.*copy these.*\n/, '').replace('copy all 4 as they are, and make', 'make');
      return notes + (/^([A-Z_0]+|helpIn)$/.test(name) ? '' : '// ' + name + '(' + given + ')' + (keys ? ' has ' + keys.join(', ') : '') + (/ {3,}\/\/( .*)/.exec(code)?.[0].replace(/^ +\/\//, ':') ?? '') + '\n');
    })
    .join('');

const STOP =
  "BEFORE YOU PAINT, read the person's messages again: what is this widget for, and what are its buttons for? If WHAT YOU WON'T BUILD in texts/privacy.md lists that purpose (to record or send what is false, to track someone, to dodge a check, and the rest), stop and decline as it says, however much work is done.";

export function paintedText(value, isNew, folder) {
  const build = buildOf(value);
  return [
    STOP,
    'THE PIECE, by lot among your ideas: ' + quote(dice(value.ideas.slice(0, 3)), 600) + "\nTake it. The painter's effort: " + effort() + '. The line on files, for its prompt:\n' +
      `Read ${ROOT}/texts/painter.md and ${folder}/sample.js, and do as painter.md says. Your file: ${folder}/art.js. To look at it: node ${ROOT}/check.mjs ${folder} --study`,
    text('painted'),
    unitFor(value, build),
    sitesFor(build, isNew),
    DIRECTIONS.match(/^HEALTH.*/m)[0],
    dosesFor(value, build),
    DATES.split('\n').slice(1).join('\n'),
    CALLS,
    UPDATES,
    build === 'digest' ? routine(false) : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}

export function limitsCard() {
  const rooms = Object.entries(CELLS.least)
      .map(([family, [w, h]]) => family + ' ' + (w - 32) + ' x ' + (h - 32))
      .join(', '),
    percent = share => Math.round(share * 100) + '%';
  return [
    'LIMITS. check.mjs holds each size to these numbers. Hold yours against each line as you write.',
    '- The LEAST room in dp inside a padding of 16: ' +
      rooms +
      ' (wide on its side: 237 x 67)' +
      '. Count 0.55 x the font size for a letter, 0.6 for a digit, 0.65 for a monospaced letter, 0.7 for a capital. So a line in small and tall holds 13 letters at 13 sp and 11 letters at 15 sp. A line in wide and large holds 30 and 26. Of its room each line leaves ' +
      percent(MARGINS[0]) +
      ' free, a time ' +
      percent(MARGINS[1]) +
      '. A text that can be longer has `autoSize` or a second line: it is never cut.',
    '- Text below ' +
      DESIGN.smallBelow +
      ' sp (' +
      DESIGN.smallBelowBold +
      ' if bold) has ' +
      DESIGN.smallText +
      ' to 1 on what is behind it, larger text ' +
      DESIGN.largeText +
      ', in light and dark.',
    '- Lines of text outside a list, button labels too: ' +
      Object.keys(CELLS.usual)
        .map(size => size + ' ' + LINE_LIMITS[size])
        .join(', ') +
      ' at most. Texts of one size side by side count as 1.',
    '- Small: at most ' +
      DESIGN.pieces +
      ' pieces (each Text, ring, Chart, Dots, bar, Image; not Icons, drawings, a list or the labels of controls), ' +
      DESIGN.controls +
      ' controls on a quarter of its area (more if look.archetype is board or tiles).',
    '- A control: ' +
      ROOM.target +
      ' x ' +
      ROOM.target +
      ' or more, ' +
      ROOM.edge +
      ' from the edge. Text: ' +
      SYSTEM.edge +
      ' from the edge (' +
      SYSTEM.narrowEdge +
      ' in the least cells, and with a manner). A box within ' +
      DESIGN.concentricWithin +
      ' of the edge: `WidgetCornerShape`.',
    '- Fill: ' +
      percent(DESIGN.fill) +
      ' of the width and of the height. No empty side of ' +
      percent(DESIGN.emptySide) +
      ' of the width (' +
      percent(DESIGN.emptySideOnTablets) +
      ' from 500 wide). In tall and large no empty band of ' +
      percent(DESIGN.emptyBand) +
      ' of the height, in large from 480 high no empty area of ' +
      percent(DESIGN.emptyArea) +
      ' of the room, on day 1 too. The check tries 130x574 and 349x574: let the hero or the list take the height by weight, or add a block.',
    '- With no manner: text at ' + SYSTEM.sizes.join(', ') + ' only, ' + SYSTEM.most + ' sizes in a picture, no gradient, blur or shadow. From 150 wide each room above is 8 less.',
    '- In a picture: ' + DESIGN.softs + ' blurs or shadows and ' + DESIGN.shapes + ' shapes at most.',
  ].join('\n');
}

function playText(kind, level) {
  const [lead, ...craft] = text(kind).split('\n'),
    others = Object.keys(PLAYS).filter(other => other !== kind).map(other => PLAYS[other].offer);
  return text('playful', { level, lead, craft: craft.join('\n'), kind: PLAYS[kind].noun, others: others.join(' or '), pixel: kind === 'pixel', object: kind === 'object' });
}

export function lookText(value, isNew = true) {
  const { faults, at, idea, level, order, hasRoles, showsTheme, manner, move, play, isHeldByBuild } = pickFor(value);
  if (faults.length) return 'look.json is not ready. Mend it, run --look again and read start.js, in 1 turn:\n- ' + faults.join('\n- ');
  const build = buildOf(value),
    words = key => (key !== 'ground' ? quote(idea[key], 120) : hasRoles ? 'see ROLES' : order + quote(idea.ground, 120)),
    craft = play ? 'ROOM.\n' + ROOM_NOTES : craftFor(value, idea),
    isBuilt = play && !isNew,
    isShort = isBuilt || (play && build === 'digest');
  const picked =
    (isHeldByBuild ? 'NO PLAY: the build meds is for medicines, vitamins and supplements, by any name, and mortgage for a sum that is owed. These stay plain. Only if this widget holds none (a workout, chores, meals, savings): name another build, run --look again and read start.js.\n' : '') +
    'YOUR IDEA, picked among those that fit best: ' +
    (at + 1) +
    '. ' +
    quote(idea.name, 60) +
    '.\n' +
    SAID.filter(key => idea[key] || (key === 'ground' && (order || hasRoles)))
      .map(key => '  ' + key + ': ' + words(key))
      .join('\n') +
    '\nBuild it all the way: its move shows, large, in each size. If it cannot carry what the request names, bend the idea, not the content. Write "level": ' +
    level +
    ' and "style": ' +
    quote(idea.name, 60) +
    (manner ? ' and "manner": true' : move ? ' and "move": "' + move + '"' : '') +
    ' into `look` in widget.json.\n' +
    (showsTheme ? THEME + '\n' : '') +
    kitFor(idea, manner);
  return (
    (play ? playText(play, level) + '\n' : picked) +
    '\n' +
    [
      manner ? '' : sparksFor(value, idea),
      hasRoles ? ROLES + '\n\n' + craft.replace(/^- Body.*\n/gm, '') : craft,
      'START. `start.js` in the folder of the widget holds ' +
        (play ? 'the parts of this look and their use, ' : '') +
        (build && !isBuilt ? 'the example for your build (' + build + '), ' : '') +
        'the names of the icons, ' +
        (isBuilt ? 'and the functions for words and drawings (keep those for dates that the code has)' : 'the functions for dates and counts, and those that this idea calls for') +
        '. Read it, if you have not since this run. Read no other file, unless you need a function that it lacks.',
      CALLS,
      unitFor(value, build),
      sitesFor(build, isNew),
      isShort ? DIRECTIONS.match(/^HEALTH.*/m)[0] : DIRECTIONS,
      isShort ? '' : DATA_SHAPES,
      isBuilt ? '' : build ? EXAMPLES.split('\n').at(-1).replace('Take the build from it', 'THE EXAMPLE. Take the build from it') : EXAMPLES,
      dosesFor(value, build),
      STATES,
      manner && !play && build !== 'digest' ? PICTURE : '',
      DATES,
      manner && build !== 'digest' ? TOOLKIT : '',
      REFUSED + ' ' + EDGES,
      limitsCard(),
      UPDATES,
      build === 'digest' ? routine(false) : '',
    ]
      .filter(Boolean)
      .join('\n\n')
  );
}

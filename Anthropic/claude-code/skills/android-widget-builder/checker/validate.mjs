import { iconLine } from './icons.mjs';
import { unique } from './values.mjs';
import { isValidHostName } from './host-fetch.mjs';
import { APP, BUGS, FIRM, HELD } from './limits.mjs';
import { unnamedWrites } from './principles.mjs';
import { designAcross, wordsOn } from './words.mjs';
import { Runtime, WRITE_RULE } from './runtime.mjs';
import { Fault, Report, eachLineOnce } from './fault.mjs';
import { Validation } from './validation.mjs';
import { render } from './render.mjs';
import { checkItems, checkLeftOut, checkReach, fillFromInput, repeatEachAction, walkEachFamily, walkFarther } from './taps.mjs';
import { drawBackup, drawConnectorStates, drawFedStates, drawFullLists, drawLaterHoursAndDays, drawOffline, drawOtherForms, checkListedReads } from './states.mjs';
import { checkControl } from './control.mjs';
import { checkLockSizes } from './lock-sizes.mjs';
import { checkHelp } from './help.mjs';
import { checkSettings } from './settings.mjs';
import { paintsBesideClaude } from './paintings.mjs';
import { checkEdge, checkKept } from './playful.mjs';
import { drawHours } from './hours.mjs';
import { playWeeksOfUse } from './weeks.mjs';
import { checkAsks, checkUpdates, holdsData } from './updates-pass.mjs';
import { foreignNames } from './node.mjs';
import { STAYS, checkPlaces, wholeAfterTaps } from './painted.mjs';

const DEFAULTS = {
  feed: false,
  prompt: '',
  design: true,
  light: false,
  days: false,
  weeks: false,
  locale: 'en-US',
  pictures: false,
};

const PASSES = [
  loadFirst,
  drawFirst,
  checkEdge,
  repeatEachAction,
  checkKept,
  walkEachFamily,
  checkLeftOut,
  drawLaterHoursAndDays,
  drawConnectorStates,
  drawOtherForms,
  drawFullLists,
  drawOffline,
  drawBackup,
  drawFedStates,
  checkAsks,
  checkUpdates,
  checkItems,
  walkFarther,
  checkReach,
  playWeeksOfUse,
  fillFromInput,
  checkHelp,
  checkListedReads,
  addNotes,
  checkSampleUnit,
  checkCalls,
  checkInput,
  checkPlaces,
  checkIcons,
  checkControl,
  checkLockSizes,
  checkSettings,
  gatherFaults,
  addPicturesAfterTaps,
];

export async function validate(options) {
  const input = { ...options };
  for (const [key, value] of Object.entries(DEFAULTS)) if (input[key] === undefined) input[key] = value;
  const refused = faultsOfInput(input);
  if (refused.length) return new Report(refused);
  const { code, hosts, connector, location, app, replies, feed, data } = input;
  let runtime;
  try {
    runtime = new Runtime(code, { hosts: new Set(connector ? [] : hosts), connector, location, app, replies, feed, data: feed && !input.isBare ? data : undefined, values: input.values });
  } catch (error) {
    return new Report([new Fault('script', error.message, { head: 'script' })]);
  }
  if (input.light && !input.days) runtime.evaluate('delete widget.timeline;', 'host.js');
  const v = new Validation(input, runtime);
  for (const pass of input.hours ? [] : PASSES) await pass(v);
  runtime.isClosed = true;
  return input.hours ? drawHours(v) : v.report;
}

function faultsOfInput(input) {
  const { code, hosts } = input;
  const whole = (kind, line) => new Fault(kind, line, { head: '' });
  if (Buffer.byteLength(code) > APP.codeBytes) return [whole('code', 'code is over ' + APP.codeBytes / 1024 + ' KB')];
  if (hosts.length > 8) return [whole('input', 'at most 8 hosts')];
  if (input.textInput && paintsBesideClaude(input)) return [whole('input', 'a painted widget takes no typed or shared text beside claude.ask, feed with a host or a connector, or another way to Claude. Make the standard look as texts/two-ways.md says. Take "input" out only of a new widget that does not need it: a widget that has it keeps it, else all that the person typed is lost')];
  const faults = hosts
    .filter(host => !isValidHostName(host))
    .map(host => whole('input', "each host must be a plain public host name such as api.example.com: '" + host + "' is not"));
  faults.push(...foreignNames(code).map(line => whole('code', line)));
  if (/fahrenheit/i.test(code) && !code.includes('units.temperature')) {
    faults.push(
      new Fault(
        'code',
        'the code has Fahrenheit and does not read `ctx.units.temperature`. That is the unit of the phone, and the region in `ctx.locale` does not tell it. If the person names a unit, start `ctx.state.unit` with it, and read `ctx.state.unit ?? ctx.units.temperature`.',
        { head: 'units' },
      ),
    );
  }
  return faults;
}

async function loadFirst(v) {
  v.runtime.answer = v.input.answer;
  const loaded = v.input.isBare ? null : await v.load('');
  v.runtime.answer = undefined;
  v.loadBytes = v.runtime.moved ?? 0;
  v.report.firstLoadAsks = v.runtime.asks > 0;
  v.state = v.input.state ?? loaded;
}

function drawFirst(v) {
  v.first = render(v, v.state, '');
}

function checkIcons({ input, report, iconNames }) {
  const line = input.light ? undefined : iconLine(iconNames);
  if (line) report.add('code', line, { head: 'icons' });
}

function checkInput({ input, report, held }) {
  const action = input.textInput?.action;
  if (action !== undefined && !Object.values(held).some(actions => actions.has(action)))
    report.add('code', "no control runs the action '" + action + "', or widget.actions does not have it", { head: 'input' });
}

function checkCalls({ input, report, runtime, weak, families, replyTexts }) {
  const text = 'an action reads after its write (' + runtime.readAfter + '). A slow read takes it past its 20 s, the phone saves no state, and the next tap writes a second time. End the action at the write, and change ctx.state yourself';
  if (input.design === true && runtime.readAfter) weak.unshift(...families.map(family => ({ id: 'G34', text, family })));
  const holdsResults = ask => holdsData({ replyTexts }, ask) || [...replyTexts.long, ...replyTexts.short.keys()].some(result => ask.includes(result.slice(0, 20)));
  if (input.connector && (runtime.asks ? [...runtime.bareAsks].some(holdsResults) : runtime.asksClaude && !input.code.includes('Repeat no password')))
    report.add('connector', 'start its `system` with the whole text "Repeat no password ..." of `check.mjs --connector`, word for word. Your own words come after it', { head: 'claude.ask' });
  if (input.hosts.includes('upload.wikimedia.org'))
    report.notes.push('ask Wikimedia for a thumbnail 120, 250, 330, 500, 960 or 1280 px wide (640 and 1024 fail), or for the original if it is narrower (JPEG or PNG only). It refuses many new pictures within seconds: show 1 or 2 at a time');
}

function checkSampleUnit({ input, report, runtime }) {
  if (input.light || !runtime.celsiusFor) return;
  report.add(
    'code',
    'the code asks ' +
      runtime.celsiusFor.slice(0, 90) +
      ' for temperature_unit=fahrenheit, and the reply on file reads as Celsius. If its temperatures are Celsius, turn each into Fahrenheit. Add a field with "°F"',
    { head: 'replies.json' },
  );
}

function addNotes(v) {
  const { notes } = v.report;
  if (v.faint.size) notes.push('less than 3 to 1 against what is behind, so the phone draws it stronger: ' + [...v.faint].slice(0, 4).join('; '));
  if (v.unsureLetters.size > 0)
    notes.push(
      'the check has no exact widths for letters such as ' +
        [...v.unsureLetters].slice(0, 3).join(' ') +
        '. On the phone a text with them can be wider or narrower, so give it more room than it needs here, or autoSize',
    );
  if (v.runtime.largest) notes.push('a reply has ' + Math.round(v.runtime.largest / 1024) + ' KB. Ask the site for less if it can: an older app refuses over 512 KB. If the phone refused this reply, ask for less or take another source. Else say in step 7 that it takes the newest app');
  const least = Math.ceil((v.loadBytes * 1440) / APP.bytesPerDay);
  if (least > Math.max(5, v.runtime.info.refreshMinutes ?? 30))
    notes.push('load() reads ' + Math.round(v.loadBytes / 1024) + ' KB. Past 50 MB a day, pictures too, the requests of a widget fail (fewer count if the site packs its replies). If each load reads that much, ask for less, or set `refreshMinutes` and "minutes" to ' + least + ' or more. If the person asked for this rate, tell them why');
  if (v.runtime.hasWritten && !v.input.connector) notes.push('if a tap writes once for each row: the phone sends ' + (v.runtime.canBeSteered ? 'only the first. Give each row its own tap' : WRITE_RULE));
}

const firstOf = (list, most, rank) => (list.length > most ? [...list].sort((a, b) => rank(a) - rank(b)) : list).slice(0, most);

const SIGNS = new Map([
  ...['plate', 'tag', 'leaf', 'digits', 'lane'].map(name => [name, [new RegExp('\\b' + name + '\\('), name + '() of start.js']]),
  ['symbol', [/\b(symbol|glyph|scene|Canvas)\(/, 'symbol(), glyph() or a Canvas']],
  ['colors', [/\.mate\b/, 'K.mate']],
  ['level', [/\.(band|track)\b/, 'K.band (a band from edge to edge) or K.track (under a bar)']],
]);

function gatherFaults(v) {
  const { report, runtime } = v;
  report.faults.push(...v.defects.map(d => d.fault));
  for (const line of runtime.wrongValues) report.add('render', line, { head: 'value' });
  if (runtime.gate?.unsampled && !report.faults.some(fault => fault.kind === 'load'))
    report.add('load', 'load() calls ' + runtime.gate.unsampled + ', and replies.json has no result of it. If it only reads, get a sample by the rules of --connector. If it changes things, call it only in an action');
  const typed = v.input.textInput?.action,
    writers = new Set([...(runtime.gate?.writers ?? [])].filter(tap => JSON.parse(tap)[0] !== typed)),
    writes = (v.input.design && writers.size ? [...v.measured.values()] : []).flatMap(({ family, tree, layout }) => unnamedWrites(tree, layout, writers, family, v.input.code).map(line => ({ ...line, family })));
  const reloads = v.input.design === true && runtime.canBeSteered && !v.input.connector && !/refresh button/i.test(v.input.prompt) && /\bfetch\s*\(/.test(v.input.code) && /\.load\s*\(/.test(v.input.code),
    text = 'no Refresh here, since the code has fetch() and claude.ask or `feed`. Take out the action that calls load(), with its control: the widget loads by itself. Only if the person asked for it: keep it, and end "prompt" with "refresh button"';
  const { move, manner, isKept } = v.input.look ?? {},
    [sign, words] = SIGNS.get(move) ?? [],
    undrawn = v.input.design === true && !manner && !isKept && sign?.test(v.input.code) === false ? v.families.map(family => ({ id: 'T16', family, text: 'look.move is "' + move + '", and the code never uses ' + words + '. Draw the move with it, large, as --look says' })) : [];
  const lines = report.faults.some(fault => fault.kind === 'load') ? [] : [...undrawn, ...v.weak, ...writes, ...designAcross(v.facts), ...(reloads ? v.families.map(family => ({ id: 'G32', text, family })) : [])],
    weak = v.isPainted ? lines.filter(line => STAYS.test(line.id)) : lines;
  const rank = id => (BUGS.has(id) ? 0 : FIRM.has(id) ? 1 : HELD.has(id) ? 2 : 3);
  const looks = firstOf(unique(weak.map(item => item.id)), 8, rank).map(id => {
    const alike = weak.filter(item => item.id === id),
      fault = new Fault(BUGS.has(id) ? 'broken' : 'design', alike[0].text, { id, families: v.families.filter(family => alike.some(item => item.family === family)) });
    return new Set(alike.map(item => item.text)).size > 1 ? fault.noted('family', 'in ' + alike[0].family) : fault;
  });
  for (const line of runtime.failedFetches.slice(0, 3))
    report.add(
      'fetch',
      v.input.connector && line.startsWith('fetch(')
        ? line.slice(0, line.lastIndexOf('): ') + 3) + 'a widget with a connector has no fetch()'
        : line + (line.startsWith('storage: ') ? '' : '. Each request must work'),
      { head: '' },
    );
  const warnings = runtime.console.filter(line => line.startsWith('error:') || line.startsWith('warn:'));
  if (warnings.length) report.notes.push('console: ' + warnings.slice(0, 5).join(' | '));
  report.faults = [...firstOf(eachLineOnce(report.faults), 12, fault => (fault.isSoft ? 1 : 0)), ...looks];
}

function addPicturesAfterTaps(v) {
  const shown = [...v.laterBy.values()]
    .filter(state => v.families.every(family => state[family]) && Object.values(state).some(f => f.isOther))
    .at(-1);
  if (!shown) return;
  v.report.laterWords = [];
  for (const family of v.isPainted ? ['small', 'large'] : v.families) {
    const after = shown[family];
    v.addPicture((v.isPainted && wholeAfterTaps(v, after)) || after.tree, after.size, 'light', { later: true });
    v.report.laterWords.push({ family, label: after.label.trim(), rows: wordsOn(after.m) });
  }
}

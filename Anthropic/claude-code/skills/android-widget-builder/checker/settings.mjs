import fs from 'node:fs';
import path from 'node:path';
import { Fault } from './fault.mjs';
import { mixesAlphabets, readsAsOurs, signInWords } from './input.mjs';
import { tapOf, walk } from './node.mjs';
import { paintsBesideClaude } from './paintings.mjs';
import { Runtime } from './runtime.mjs';
import { validate } from './validate.mjs';
import { Validation } from './validation.mjs';
import { isObject, own, prefix, quote, unique } from './values.mjs';

const TIME = 15000;

const LONG = 'A very long name that a person can type here, '.repeat(3).slice(0, 100),
  RAW = 'Kra&ko#w',
  LOST = 'Zzqxj',
  COMPANY = /^(google|microsoft|samsung|amazon|facebook|paypal|apple|meta|okta|bank)$/i;

const isShown = text => typeof text === 'string' && text.length <= 40 && text === text.split(/[\s\p{Z}]+/u).filter(Boolean).join(' ') && !/[\p{Cc}\p{Cf}`]/u.test(text.replace(/[\u200C\u200D]/g, '')),
  isWhole = s => Number.isInteger(s.step) && Number.isInteger(s.min),
  isRange = s => [s.min, s.max, s.default, s.step ?? 1].every(Number.isFinite) && s.min >= -1e12 && s.min < s.max && s.max <= 1e12 && !(s.step <= 0) && s.min <= s.default && s.default <= s.max,
  stepsTo = (s, value) => (value - s.min) / (s.step ?? (s.max - s.min) / 100),
  told = error => quote(error instanceof Error ? error.message : '', 80),
  dayAfter = days => new Date(Date.now() + days * 864e5).toJSON().slice(0, 10);

const TYPES = {
  list: {
    more: ['choices'],
    fits: s => Array.isArray(s.choices) && s.choices.every(one => one && isShown(one)) && unique(s.choices).length === s.choices.length && s.choices.length > 1 && s.choices.length <= 50 && s.choices.includes(s.default),
    wants: '2 to 50 different choices of 40 plain characters at most, and 1 of them as default',
    others: s => s.choices.filter(one => one !== s.default).sort((a, b) => b.length - a.length),
  },
  toggle: { more: [], fits: s => typeof s.default === 'boolean', wants: 'true or false as default', others: s => [!s.default] },
  text: { more: [], fits: s => isShown(s.default), wants: 'a default of 40 plain characters at most', others: () => [LONG, RAW] },
  number: {
    more: ['min', 'max', 'step'],
    fits: s => isRange(s) && (!isWhole(s) || Number.isInteger(s.default)),
    wants: 'min, a larger max, and a default between them',
    others: s => [s.max, s.min, ...(isWhole(s) ? [] : [Math.round((s.min + (s.max - s.min) / 3) * 100) / 100])],
  },
  slider: {
    more: ['min', 'max', 'step'],
    fits: s => isRange(s) && stepsTo(s, s.max) >= 2 && stepsTo(s, s.max) <= 200 && (!s.step || Math.abs(stepsTo(s, s.default) - Math.round(stepsTo(s, s.default))) < 1e-3),
    wants: 'min, a larger max, 2 to 200 steps between them, and a default on a step',
    others: s => [s.max, s.min],
  },
  date: {
    more: [],
    fits: s => s.default === null || (/^\d{4}-\d\d-\d\d$/.test(s.default) && new Date(s.default).toJSON()?.slice(0, 10) === s.default),
    wants: 'a day such as "2027-03-14", or null, as default',
    others: () => [300, 0, -40].map(dayAfter),
  },
};

function atInstall(code, connector, ahead) {
  try {
    const grants = Array.isArray(connector) ? connector.map(one => ({ ...one, calledAs: one.calledAs ?? one.name })) : connector,
      runtime = /\bsettings\b/.test(code) && new Runtime(code, { hosts: new Set(), connector: grants, ahead });
    if (runtime) runtime.isClosed = true;
    return runtime.info?.settings ?? undefined;
  } catch {}
}

const typesIn = (code, connector) => Object.values(JSON.parse(atInstall(code, connector) ?? 'null') ?? {}).map(s => s?.type);

export const hasSettings = (code, { connector }) => typesIn(code, connector).length > 0;

export function writeMark(folder) {
  const file = path.join(folder, 'widget.json'),
    { textSettings, ...rest } = JSON.parse(fs.readFileSync(file, 'utf8')) ?? {},
    hasText = typesIn(fs.readFileSync(path.join(folder, 'widget.js'), 'utf8'), rest.connector).includes('text');
  if (rest.platform === 'android' && hasText !== (textSettings === true)) fs.writeFileSync(file, JSON.stringify(hasText ? { ...rest, textSettings: true } : rest, null, 1) + '\n');
}

function formProblems(declared, { named = '', hasMark, holdsWords, oldCode, feed, hosts, connector, code }) {
  const count = isObject(declared) ? Object.keys(declared).length : 0;
  if (count < 1 || count > 6) return ['widget.settings is an object with 1 to 6 keys. Give data of your own another name'];
  const unfit = Object.entries(declared).map(([key, s]) => {
    if (!/^[a-z][A-Za-z0-9]{0,23}$/.test(key)) return quote(key, 30) + ' is no key: a small letter first, then letters and digits, 24 at most';
    const type = own(TYPES, s?.type);
    if (!type) return key + ' needs a type: ' + Object.keys(TYPES).join(', ') + '. Data of your own takes another name';
    const strange = Object.keys(s).find(name => ![...type.more, 'title', 'type', 'default', 'reload'].includes(name));
    if (strange) return key + ' takes no ' + quote(strange, 24);
    if (!isShown(s.title) || !s.title || s.title.length > 24) return key + ' needs a title of 24 plain characters at most';
    return ![undefined, true, false].includes(s.reload) ? key + ' takes true or false as reload' : !type.fits(s) && key + ' needs ' + type.wants;
  });
  if (unfit.some(Boolean)) return unfit.filter(Boolean);
  const all = Object.values(declared),
    has = type => all.some(s => s.type === type),
    reloads = all.some(s => s.reload),
    asWords = text => ' ' + text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ',
    inName = holdsWords && all.find(s => s.default?.length > 2 && asWords(named).includes(asWords(s.default))),
    asking = [...all.map(s => s.title), named],
    values = all.flatMap(s => [s.choices ?? [], s.default].flat()).filter(one => typeof one === 'string'),
    [word] = [...asking.flatMap(signInWords).filter(one => has('text') || has('number') || !COMPANY.test(one)), ...values.flatMap(signInWords).filter(one => !COMPANY.test(one))];
  return [
    unique(all.map(s => s.title)).length < count && 'each needs a title of its own',
    inName && 'take ' + quote(inName.default, 40) + ' out of the name in widget.json: a copy can have another value',
    word && 'take ' + quote(word, 40) + ' out. No name, title or value holds a word of a sign-in or a payment, and beside a text or a number no name or title names a company',
    [...asking, ...values].some(one => mixesAlphabets(one) || readsAsOurs(one)) && 'write each word in one alphabet, with no Claude or Anthropic',
    has('text') && hasMark === false && 'a text needs "textSettings": true in widget.json. A run with no flag writes it',
    (has('text') || has('number')) && paintsBesideClaude({ code, oldCode, feed, hosts, connector }) && 'a painted widget takes no typed text or number beside claude.ask, feed with a host or a connector, or another way to Claude. A new setting can be a list or a slider. One that their widget has stays: go by texts/two-ways.md',
    has('text') && code.includes('claude.ask') && 'a widget that asks Claude takes no text. Give it a list',
    reloads && !code.includes('perSettings') && 'with reload: true, list the keys that load() writes in widget.perSettings',
  ].filter(Boolean);
}

const WATCH = `{
  const seen = (globalThis.__seen = { read: {}, readBy: {}, load: {}, tap: {} });
  const watched = (run, wrote, read) => async function (ctx, args) {
    const values = ctx.settings, state = ctx.state, before = JSON.stringify(state);
    if (values) ctx.settings = Object.create(null, Object.fromEntries(Object.keys(values).map(key => [key, { enumerable: true, get() { read[key] = 1; return values[key]; } }])));
    if (state && typeof state === 'object') ctx.state = new Proxy(state, { set(to, key, value) { wrote[key] = 1; to[key] = value; return true; } });
    try {
      const patch = await run.call(this, ctx, args), old = JSON.parse(before) ?? {};
      for (const key of Object.keys({ ...ctx.state, ...patch })) if ((patch && key in Object(patch)) || JSON.stringify(ctx.state?.[key]) !== JSON.stringify(old[key])) wrote[key] = 1;
      return patch;
    } finally { ctx.settings = values; }
  };
  if (typeof widget.load === 'function') widget.load = watched(widget.load, seen.load, seen.read);
  for (const [name, run] of Object.entries(widget.actions ?? {})) widget.actions[name] = watched(run, seen.tap, (seen.readBy[name] = {}));
}`;

function forEachInput({ replies, connector }) {
  const bare = results => ({ ...Object.fromEntries(Object.entries(results ?? {}).map(([key, result]) => [key.split(' ')[0], result])), ...results });
  return Array.isArray(connector) ? Object.fromEntries(Object.entries(replies ?? {}).map(([name, results]) => [name, bare(results)])) : bare(replies);
}

async function play(v, values, usual, missing) {
  const played = { urls: [], sent: [] },
    { replies, connector, textInput } = v.input,
    onFile = url => (typeof replies === 'function' ? replies(url) : own(replies ?? {}, url) ?? own(replies ?? {}, Object.keys(replies ?? {}).filter(key => key.endsWith('*') && url.startsWith(key.slice(0, -1))).sort((a, b) => b.length - a.length)[0])),
    answer = url => {
      const filed = onFile(url),
        reply = filed ?? usual?.sent[played.sent.length];
      played.isGuess ||= filed === undefined;
      played.urls.push(url);
      played.sent.push(reply);
      return url.toLowerCase().includes(LOST.toLowerCase()) ? missing(reply) : reply;
    },
    runtime = new Runtime(v.input.code, { ...v.runtime.options, replies: connector ? forEachInput(v.input) : answer, values }),
    there = new Validation({ ...v.input, state: undefined }, runtime);
  try {
    runtime.evaluate(WATCH, 'host.js');
    played.state = runtime.info.hasLoad ? await there.runLoad() : null;
    played.stored = [...runtime.storage.keys()].filter(key => key !== 'data');
    const timelines = there.families.map(family => there.timeline(played.state, family)),
      here = new Map(),
      note = ([{ tree }], state) =>
        walk(tree, node => {
          const tap = tapOf(node, there.actions);
          if (tap && !tap.isOff && !here.has(tap.action)) here.set(tap.action, { args: tap.args, state });
        });
    played.shown = JSON.stringify(timelines.map(entries => entries.map(entry => entry.tree)));
    for (const entries of timelines) note(entries, played.state);
    const offered = [...v.offers].filter(([, offers]) => offers.length);
    for (const [action, [offer]] of [...offered, ...offered.filter(([name]) => textInput?.share === true && name === textInput.action)])
      await there.runAction(action, (here.get(action) ?? offer).args, (here.get(action) ?? offer).state, 'large').then(after => note(there.timeline(after, 'large'), after)).catch(error => {
        if (/^((Type|Range|Reference)Error|timed out)/.test(error.message) && (here.has(action) || !Object.keys(values ?? {}).length)) throw error;
      });
  } catch (error) {
    played.error = prefix(error.message, 200);
  }
  played.seen = JSON.parse(runtime.evaluate('JSON.stringify(__seen)', 'host.js'));
  played.isGuess ||= connector && Object.keys(values ?? {}).some(key => key in played.seen.read);
  played.answer = url => onFile(url) ?? played.sent[played.urls.indexOf(url)];
  runtime.isClosed = true;
  return played;
}

async function gathered(v, { answer, urls, sent }) {
  let day;
  const bare = url => url.replace(/\d+/g, ''),
    later = url => JSON.parse(JSON.stringify(answer(url) ?? sent[urls.findIndex(one => bare(one) === bare(url))] ?? null).replace(/\d{4}-\d\d-\d\d/g, at => new Date(Date.parse(at) + day * 864e5).toJSON()?.slice(0, 10) ?? at)) ?? undefined,
    runtime = new Runtime(v.input.code, { ...v.runtime.options, replies: v.input.connector ? forEachInput(v.input) : later, values: {} }),
    there = new Validation({ ...v.input, state: undefined }, runtime),
    isDeep = value => value && typeof value === 'object',
    size = value => Object.values(isDeep(value) ? value : {}).reduce((sum, one) => sum + size(one), 1),
    parts = value => Object.values(value).map(one => JSON.stringify(one)),
    holds = (more, fewer, all = new Set(more)) => fewer.length < more.length && fewer.every(one => all.has(one)),
    grew = (old, now) => isDeep(old) && isDeep(now) && (holds(parts(now), parts(old)) || Object.keys(old).some(key => grew(old[key], now[key]))),
    monday = 8 - new Date().getDay(),
    states = [];
  try {
    for (const [more, from] of [[0], [1, 0], [2, 1], [2]]) {
      day = monday + more;
      runtime.replies.clear();
      there.moveClock(day * 864e5);
      states.push(await there.runLoad('wide', states[from] ?? null));
    }
    const [first, second, third, anew] = states.map(state => JSON.parse(state));
    return Object.keys(third).filter(key => grew(first[key], second[key]) && grew(second[key], third[key]) && size(anew[key]) < size(third[key]));
  } catch (error) {
    v.report.notes.push('load() failed on a later day, so a history was not looked for: ' + told(error));
    return [];
  } finally {
    runtime.isClosed = true;
  }
}

async function valueProblems(v, declared) {
  const { input, report } = v,
    usual = await play(v, {}),
    plays = [usual],
    problems = /only a getter/.test(usual.error) ? ['no code writes ctx.settings. What a tap changes is in ctx.state'] : [];
  if (usual.error && !problems.length) report.notes.push('a run with the defaults failed, so the settings are checked in part: ' + quote(usual.error, 80));
  const bare = !usual.error && (await play(v, null, usual)),
    again = bare && (await play(v, {}, usual)),
    differs = part => String(bare[part]) !== String(usual[part]) && String(again[part]) === String(usual[part]);
  if (bare && (bare.error || ['urls', 'state', 'shown'].some(differs))) problems.push('ctx.settings can be missing. Read each value through settingsOf(ctx)');
  const began = Date.now();
  for (const [index, [key, s]] of Object.entries(declared).entries()) {
    const tried = [],
      others = TYPES[s.type].others(s),
      until = began + (TIME * (index + 1)) / Object.keys(declared).length;
    for (const value of others) if (!tried.length || Date.now() < until) tried.push({ key, value, ...(await play(v, { [key]: value }, usual)), answer: null });
    if (tried.length < others.length) report.notes.push('the time was up after ' + tried.length + ' of the other values of ' + key);
    plays.push(...tried);
    const [failed] = tried.filter(one => one.error && one.error !== usual.error && !one.error.includes('no reply on file')).sort((a, b) => !!a.isGuess - !!b.isGuess),
      line = failed && 'with ' + key + ' = ' + quote(failed.value, 30) + ': ' + failed.error;
    if (failed?.isGuess) report.notes.push(line + ' (on a reply for another value, so mend it only if a true reply gives it too)');
    else if (failed) problems.push(line);
    if (tried.some(one => one.urls.some(url => /kra&ko|ko#w/i.test(url)))) problems.push(key + ' stands in an address as it was typed. Use encodeURIComponent');
    if (input.code.split(RegExp('\\b' + key + '\\b')).length < 3) problems.push('no code uses ' + key);
    if (s.type !== 'text' || !s.reload || input.connector || usual.error) continue;
    const lost = [await play(v, { [key]: LOST }, usual, like => (Array.isArray(like) ? [] : typeof like === 'string' ? '' : {})), await play(v, { [key]: LOST }, usual, () => ({ __status: 404, __body: {} }))];
    if (lost.every(one => one.error)) problems.push('with a name that the site does not know: ' + lost[0].error + '. Save that, and draw "Not found"');
  }
  const seen = kind => unique(plays.flatMap(one => Object.keys(one.seen[kind]))),
    [read, loaded, tapped] = ['read', 'load', 'tap'].map(seen),
    named = keys => keys.slice(0, 12).map(key => quote(key)).join(', ');
  for (const [key, s] of Object.entries(declared)) {
    if (read.includes(key) && !s.reload) problems.push('load() reads ' + key + '. Give it reload: true, or use' + ' it only in render() and actions');
    if (!read.includes(key) && s.reload) report.notes.push('no load() here read ' + key + '. If none does, take its reload out');
  }
  const inShare = input.textInput?.share === true ? Object.keys(usual.seen.readBy[input.textInput.action] ?? {}) : [];
  if (inShare.length) problems.push('the action of `input` reads ' + named(inShare) + ', and a share names no copy. Take that out of it, or send "share": false');
  if (!Object.values(declared).some(s => s.reload)) return problems;
  const listed = JSON.parse(v.runtime.evaluate('JSON.stringify(widget.perSettings) ?? "null"', 'host.js'));
  if (!Array.isArray(listed)) return [...problems, 'widget.perSettings is a list of keys: ' + named(loaded)];
  const left = loaded.filter(key => !listed.includes(key)),
    theirs = listed.filter(key => tapped.includes(key) && !loaded.includes(key)),
    history = (usual.error ? [] : await gathered(v, usual)).filter(key => listed.includes(key)),
    shared = usual.stored?.filter(name => Object.keys(declared).some(key => declared[key].reload && plays.every(one => one.key !== key || one.stored?.includes(name) !== false))) ?? [];
  if (left.length) problems.push('load() writes ' + named(left) + '. List what it loads in widget.perSettings, else one copy shows the data of another. What the person counts stays out: reset it in the action and in render(), not in load(), which returns no copy of the state');
  if (theirs.length) problems.push('only a tap writes ' + named(theirs) + '. Take it out of perSettings, which a new value or version empties');
  if (history.length) problems.push('load() adds to ' + named(history) + ' each day, and a new version empties it. Keep that history in storage, with the value of the setting in its key');
  if (shared.length) report.notes.push('load() saves ' + named(shared) + ' in storage, which all copies share. Put the value of the setting into the key of what hangs on it');
  if (Buffer.byteLength(JSON.stringify(listed.map(key => JSON.parse(usual.state ?? '{}')?.[key]))) > 8000) problems.push('the keys of perSettings hold over 8,000 bytes, and the copies share 64 KB. Keep only what is drawn');
  return problems;
}

async function bugsWithValues(v, declared) {
  const known = new Set([...v.report.faults, ...v.defects.map(one => one.fault)].map(fault => fault.keyAcrossFamilies)),
    usual = await play(v, {}),
    until = Date.now() + TIME,
    found = [];
  for (const [turn, cells] of [[0, 'least'], [1, 'least'], [2, 'usual'], [3, 'usual'], [0, 'usual']]) {
    if (Date.now() > until) {
      v.report.notes.push('the time was up before all values were drawn');
      break;
    }
    const nth = others => others[turn % others.length],
      values = Object.fromEntries(Object.entries(declared).map(([key, s]) => [key, nth(TYPES[s.type].others(s))])),
      typed = Object.keys(values).filter(key => declared[key].type === 'text').map(key => values[key]),
      there = await play(v, values, usual);
    if (there.error) continue;
    const { faults } = await validate({ ...v.input, cells, values, typed, replies: v.input.connector ? forEachInput(v.input) : there.answer, state: undefined, updates: undefined, design: v.input.design && 'sized', light: true, pictures: false });
    for (const fault of faults.filter(one => (one.kind === 'render' || one.isBug) && (!one.isWrong || one.id === 'W1') && !one.isMargin && !known.has(one.keyAcrossFamilies))) {
      known.add(fault.keyAcrossFamilies);
      found.push(fault.noted('settings', 'with ' + prefix(JSON.stringify(values), 140) + (cells === 'least' ? ', in the smallest cells' : '')));
    }
  }
  return found.sort((a, b) => (a.isBug && !a.isWrong) - (b.isBug && !b.isWrong)).slice(0, 4);
}

export async function checkSettings(v) {
  const text = v.runtime.info.settings;
  if (v.input.light || !text || v.report.faults.some(one => one.text.startsWith('timed out'))) return;
  let problems;
  try {
    const declared = JSON.parse(text),
      { code, connector } = v.input,
      isFixed = text === atInstall(code, connector) && text === (atInstall(code, connector, 565.5 * 864e5) ?? text);
    problems = isFixed ? formProblems(declared, v.input) : ['the phone reads them at install, with nothing saved. Write fixed values'];
    if (!problems.length) problems = await valueProblems(v, declared);
    if (!problems.length) v.report.faults.push(...(await bugsWithValues(v, declared)));
  } catch (error) {
    problems = ['they could not be tried (' + told(error) + '). Write widget.settings, perSettings and the state as plain JSON'];
  }
  v.report.faults.unshift(...problems.map(line => new Fault('code', line + '. See texts/settings.md', { head: 'settings' })));
}

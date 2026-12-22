import { DAY } from './dates.mjs';
import { APP, DAYS } from './limits.mjs';
import { nthText } from './input.mjs';
import { lint, tapOf, walk } from './node.mjs';
import { Runtime, } from './runtime.mjs';
import { laterDays } from './words.mjs';
import { FORMS, isHit, isOfMicrosoft, readsByName } from './connectors.mjs';
import { cronOf, emptied } from './updates.mjs';
import { onlyReadsFeed, recordsOf } from './updates-pass.mjs';
import { render } from './render.mjs';
import { textsOf } from './paintings.mjs';

export async function drawLaterHoursAndDays(v) {
  const { days, hosts, connector, feed, prompt, code } = v.input,
    isAsked = days && !hosts.length && !connector && !feed;
  const hours = (
    isAsked && DAYS
      ? [
          [0, 0],
          [9, 59],
          [12, 0],
          [23, 59],
        ]
      : []
  ).map(([h, m]) => {
    const at = new Date();
    at.setHours(h, m, 0, 0);
    return {
      ahead: (at.getTime() - Date.now() + DAY) % DAY,
      daysLater: 0,
      label: ' at ' + new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(at),
    };
  });
  const later = (isAsked ? laterDays(prompt + '\n' + code, Date.now()) : []).map(day => ({
    ahead: day * DAY,
    daysLater: day,
    label: ' ' + day + (day === 1 ? ' day' : ' days') + ' later',
  }));
  for (const { ahead, daysLater, label } of [...hours, ...later]) {
    if (v.hasFaults) break;
    v.moveClock(ahead);
    v.daysLater = daysLater;
    try {
      render(v, v.runtime.info.hasLoad ? await v.runLoad() : v.state, label);
    } catch (error) {
      v.report.add('load', error.message, { state: label });
    }
  }
  v.daysLater = 0;
  v.moveClock(0);
}

async function drawFailedLoad(v, cutOff) {
  cutOff(true);
  try {
    await v.runLoad();
  } catch (error) {
    v.loadError = error.message;
  }
  cutOff(false);
  if (v.loadError === undefined) return;
  render(v, null, ' with ctx.loadError and the initial state');
  v.moveClock(Math.max(5, v.runtime.info.refreshMinutes ?? 30) * 60000);
  render(v, v.state, ' with ctx.loadError and the last state');
  v.moveClock(0);
  v.loadError = undefined;
}


export async function drawConnectorStates(v) {
  const { gate, info } = v.runtime;
  if (!v.input.connector || !info.hasLoad || v.hasFaults) return;
  await drawFailedLoad(v, isOut => {
    gate.isOut = isOut;
  });
  if (v.hasFaults) return;
  const label = ' with each list of replies.json empty';
  gate.isBare = true;
  try {
    render(v, await v.runLoad(), label);
  } catch (error) {
    if (/^(?:Type|Range|Reference)Error\b/.test(error.message)) {
      v.report.add(
        'load',
        error.message +
          '. The person can have nothing there now: load() must end well on empty lists, and render() says so in words of its own',
        { state: label },
      );
    }
  }
  gate.isBare = false;
  if (!gate.leavesListsOut && !gate.isMicrosoft) return;
  const load = findsNothing => ((gate.findsNothing = findsNothing), v.runLoad().catch(error => error));
  const picture = state => {
    try {
      return JSON.stringify(v.families.map(family => v.timeline(state, family)[0]?.tree)).replace(/\d+/g, '');
    } catch {}
  };
  const looksFailed = (state, failed, other) => typeof failed === 'string' && picture(state) === picture(failed) && picture(state) !== picture(other),
    good = await load(null);
  for (const [at, { tool, isInBlocks }] of gate.searches.entries()) {
    if (isInBlocks) {
      const failed = gate.grants.size > 1 && (await load({ at, fails: true })),
        isGone = !/^outlook|message/.test(tool) && /^Error\b/.test((await load({ at, blocks: () => [{ truncated: false }, { totalResultCount: 0 }] }))?.message);
      for (const [result, blocks, other = good] of [
        failed && ['1 object in each block', all => all, await load({ at, asKept: true })],
        !isGone && ['an empty text', () => []],
        !isGone && /^outlook|^sharepoint.*search/.test(tool) && ['only a note in words', () => ['Note: dates with no offset were read as UTC.']],
        !isGone && ['1 object', all => (all.some(block => block?.totalResultCount) ? all : all.filter(isHit).slice(0, 1))],
        ['the objects and then one with totalResultCount', all => [...all.filter(isHit), { totalResultCount: all.filter(isHit).length }]],
      ].filter(Boolean)) {
        if (v.hasFaults) break;
        const state = await load({ at, blocks }),
          found = ' when ' + tool + ' sends ' + result;
        if (!(state instanceof Error)) render(v, state, found);
        if (state instanceof Error || looksFailed(state, failed, other)) v.report.add('load', (state.message ?? 'the picture is that of a failed call') + '. The person would see a failed load: parse the lines of text that begin with {, leave out the page mark, and take no row for an empty list', { state: found });
      }
      continue;
    }
    const kept = !v.hasFaults && (await load({ at, keepsLists: true }));
    if (!kept || kept instanceof Error) continue;
    const state = await load({ at, keepsLists: false }),
      found = ' when ' + tool + ' finds nothing and leaves its list out',
      failed = gate.grants.size > 1 && (await load({ at, fails: true }));
    if (!(state instanceof Error)) render(v, state, found);
    if (state instanceof Error || looksFailed(state, failed, kept))
      v.report.add(
        'load',
        (state.message ?? 'the picture is that of a failed call') +
          '. The result is then ' +
          (tool === 'list_events' ? 'only the calendar\'s own keys, such as "timeZone", with no nextPageToken' : '{}') +
          '. The person would see a failed load: take this result for an empty list, and throw only for another shape',
        { state: found },
      );
  }
  gate.findsNothing = null;
}

const MARKS_READS = /^(gmail|google |microsoft 365|notion|slack|todoist|hubspot|atlassian|clickup|trello|airtable|sentry|monday)/i;

export function checkListedReads(v) {
  const { gate, canBeSteered } = v.runtime;
  if (!gate || gate.unsampled || v.input.light || v.report.faults.some(fault => /^(load|render)$/.test(fault.kind))) return;
  const isChange = v.input.holdsWords === false || v.input.isOwned;
  for (const grant of gate.grants.values()) {
    const fits = tool => !canBeSteered && grant.tools.includes(tool) && readsByName(tool, grant.name) && !gate.toldToWrite.has(tool) && ((!gate.reads.size && isChange) || gate.hasSample(tool, grant.calledAs)),
      listed = grant.reads ?? [],
      wrong = listed.find(tool => !fits(tool)),
      wanted = MARKS_READS.test(grant.name) ? [] : [...(gate.loaded.get(grant) ?? [])].filter(fits),
      text = '"reads": ' + JSON.stringify([...new Set([...listed, ...wanted])]) + ' inside the connector ' + grant.name + ' in widget.json, beside its "tools"';
    if (wrong !== undefined) v.report.add('connector', 'take ' + wrong + ' out of "reads". It is for listed tools with a sample, whose name and input only read, in a widget with no claude.ask and no feed', { head: 'connector' });
    else if (wanted.every(tool => listed.includes(tool))) continue;
    else if (v.input.holdsWords && !isChange) v.report.add('connector', 'write ' + text + '. If the person has this widget already, say that the phone asks for Allow again and drops the saved data', { head: 'connector' });
    else v.report.notes.push('If the widget loads only by a tap and the person wants it to load by itself, write ' + text + '. The phone then asks for Allow again and drops the saved data');
  }
}

const KNOWN_FORM = /^(gmail|google |notion|slack)/i;

export async function drawOtherForms(v) {
  const { gate, info } = v.runtime,
    hadFaults = v.hasFaults;
  await drawUnmarkedReads(v);
  const names = gate?.doubt(one => isOfMicrosoft(one) || KNOWN_FORM.test(one.name));
  if (!names || !info.hasLoad || hadFaults) return;
  const said = { wrongValues: new Set(v.runtime.wrongValues), failedFetches: [...v.runtime.failedFetches], console: [...v.runtime.console], storage: new Map(v.runtime.storage), readAfter: v.runtime.readAfter },
    shown = async () => {
      const state = await v.runLoad(),
        words = [];
      for (const family of v.families) walk(v.timeline(state, family)[0].tree, node => words.push(...textsOf(node)));
      return words.join('\n');
    },
    { frozen } = v,
    { unsampled } = gate;
  v.frozen ??= Date.now();
  const usual = await shown().catch(() => undefined),
    isSteady = usual === (await shown().catch(() => undefined));
  let fault;
  for (gate.form of usual === undefined ? [] : Object.keys(FORMS)) {
    gate.formed = undefined;
    fault = await shown().then(
      words => isSteady && gate.formed && !gate.formed.plain && words !== usual && 'the widget shows other words',
      error => error.message,
    );
    if (fault && gate.formed?.plain) fault = await ((gate.isPlain = true), shown()).then(() => fault, () => undefined);
    gate.isPlain = false;
    if (fault) break;
  }
  const state = ' when ' + names + ' sends ' + gate.form;
  Object.assign(gate, { form: undefined, unsampled });
  v.frozen = frozen;
  Object.assign(v.runtime, said);
  if (!fault) return;
  const mend = 'You see only the text of a result, so you cannot tell if it does. Read each result by seen() of the rules of --connector';
  if (v.input.design === true && v.input.holdsMarks !== false) v.report.add('load', fault + '. ' + mend, { state });
  else v.report.notes.push('If the phone refused this widget at load(): it fails' + state + ' (' + fault + '). ' + mend);
}

async function drawUnmarkedReads(v) {
  const { gate, info } = v.runtime,
    names = gate?.doubt(one => MARKS_READS.test(one.name));
  if (!names || !info.hasLoad || v.hasFaults || !gate.reads.size) return;
  const label = ' when the server of ' + names + ' does not mark its reads',
    kept = { writes: gate.writes, writers: new Set(gate.writers), armed: gate.armed },
    said = { wrongValues: new Set(v.runtime.wrongValues), failedFetches: [...v.runtime.failedFetches], console: [...v.runtime.console], storage: new Map(v.runtime.storage), readAfter: v.runtime.readAfter },
    holds = v.input.design === true && v.input.holdsMarks !== false;
  let fault, again;
  Object.assign(gate, { isUnmarked: true, byTap: new Set(), refused: new Set() });
  try {
    const state = await v.runLoad(),
      taps = new Map();
    for (const family of v.families)
      walk(v.timeline(state, family)[0].tree, node => {
        const tap = tapOf(node, v.actions);
        if (tap && !tap.isOff && tap.action !== v.input.textInput?.action) taps.set(tap.action + tap.shown, { ...tap, family });
      });
    const callers = [];
    for (const { action, args, family } of [...taps.values()].slice(0, 6 * gate.doubted.length)) {
      const called = gate.byTap.size;
      for (let after = state, tap = 0; tap < 8; tap++) after = await v.runAction(action, args, after, family);
      if (gate.byTap.size > called) callers.push(from => v.runAction(action, args, from, family));
    }
    const [first] = gate.refused,
      [lost] = gate.doubted.map(one => [...gate.refused].filter(id => gate.grants.size === 1 || id.startsWith(one.calledAs + '/'))).find(ids => !ids.some(id => gate.byTap.has(id)) && ids.length) ?? [];
    if (lost) fault = 'no control gets to call ' + lost;
    else if (holds) render(v, state, label);
    for (const tap of first && !fault ? callers : []) {
      let loaded = state;
      for (const isSecond of [false, true, false, true]) {
        Object.assign(gate, { isUnmarked: !isSecond, armed: isSecond ? gate.armed : null });
        loaded = await tap(loaded).catch(() => loaded);
      }
      Object.assign(gate, { isUnmarked: true, refused: new Set() });
      await v.runtime.run('load', '', null, loaded, v.context('wide')).catch(() => {});
      [again] = gate.refused.size ? gate.refused : [again];
    }
  } catch (error) {
    fault = error.message;
  }
  fault ??= [...v.runtime.wrongValues].find(line => !said.wrongValues.has(line));
  Object.assign(v.runtime, said);
  Object.assign(gate, kept, { isUnmarked: false, byTap: undefined });
  if (again && !fault) {
    const words = 'after a Load by taps load() calls ' + again + ' again, and the app then says "Couldn’t update". Keep byTap true: NO MARK in the rules of --connector';
    return holds ? v.report.add('load', words, { state: label }) : v.report.notes.push(label.trim() + ': ' + words);
  }
  if (!fault) return;
  const text = fault + '. You cannot see if it does, and the phone then installs no such widget. Follow NO MARK in the rules of --connector';
  if (holds) v.report.add('load', text, { state: label });
  else v.report.notes.push('If the phone refused this widget at load(): it fails' + label + ' (' + fault + '). Follow NO MARK in the rules of --connector');
}

export async function drawFullLists(v) {
  const { code, connector, replies, feed, data, light, textInput } = v.input;
  if (!connector || !v.runtime.info.hasLoad || light || v.hasFaults) return;
  const runtime = new Runtime(code, { hosts: new Set(), connector, replies, feed, data: feed ? data : undefined }),
    told = new Map(),
    until = Date.now() + 8000;
  runtime.gate.isFull = true;
  const tell = (kind, text, after, family) => {
    if (!/the cap is|The caps are|hold 1 KB|400,000 characters|state is over|storage: not saved|calls in one run|the phone cuts/.test(text)) return;
    const id = text.replace(/\d+/g, '');
    if (told.has(id)) return family && !told.get(id).includes(family) && told.get(id).push(family);
    told.set(id, family ? [family] : []);
    const mend = family ? 'slice the items once in load(), to 90 with the headings of a list, fewer for heavy rows' : 'take fewer items';
    v.report.add(kind, text + '. The person can have this much: ' + mend + '. Leave replies.json as it is', {
      ...(family ? { families: told.get(id) } : { head: kind }),
      state: ' with the rows of replies.json repeated' + after,
    });
  };
  const run = async (kind, name, args, from, after) => {
    const state = await runtime.run(kind, name, args, from, v.context('wide')).catch(error => tell(kind, error.message, after));
    for (const line of runtime.failedFetches) tell(kind, line, after);
    for (const { prompt = '', system } of runtime.asked.map(text => JSON.parse(text)))
      if (prompt.length > APP.askPrompt || system?.length > APP.askSystem)
        tell(kind, 'claude.ask gets a prompt of ' + prompt.length + ' and a system of ' + (system?.length ?? 0) + ' characters, and the phone cuts them at 8,000 and 4,000. Put the question first, then sums, then the rows that fit', after);
    return state;
  };
  const draw = (state, after) => {
    const taps = new Map();
    for (const family of v.families) {
      let entries = [];
      for (const onlyFirst of [false, true])
        try {
          entries = runtime.timeline(state, v.context(family), onlyFirst);
          break;
        } catch (error) {
          if (onlyFirst) tell('render', error.message, after, family);
        }
      for (const { tree } of entries) for (const problem of lint(tree, v.actions)) tell('render', problem, after, family);
      if (entries.length)
        walk(entries[0].tree, node => {
          const tap = tapOf(node, v.actions);
          if (tap && !tap.isOff && [...taps.values()].filter(other => other.action === tap.action).length < 4) taps.set(tap.action + tap.shown, tap);
        });
    }
    return taps;
  };
  const loaded = await run('load', '', null, v.input.state ?? null, '');
  for (const [key, { action, args }] of loaded === undefined ? [] : draw(loaded, '')) {
    const sent = action === textInput?.action ? nthText(v.input, args, 0).args : args;
    for (let state = loaded, round = 0; round < 2 && Date.now() < until; round++) {
      state = await run('action', action, sent, state, ', after ' + action);
      if (state === undefined || !draw(state, ', after ' + action).has(key)) break;
    }
  }
  runtime.isClosed = true;
}

export async function drawOffline(v) {
  if (v.input.connector || !v.runtime.loadCalls.has('fetch') || v.input.light || v.hasFaults) return;
  await drawFailedLoad(v, isOffline => {
    v.runtime.isOffline = isOffline;
  });
}




export async function drawBackup(v) {
  const { runtime } = v,
    { storage, unanswered } = runtime,
    asked = [...runtime.loadHosts],
    notesOnly = v.input.holdsWords === false || v.input.isOwned,
    asksNoOther = () => [...runtime.loadHosts].every(host => asked.includes(host)),
    heard = () => ({ wrongValues: new Set(runtime.wrongValues), failedFetches: [...runtime.failedFetches], console: [...runtime.console], celsiusFor: runtime.celsiusFor }),
    play = (gone, goneBody) => {
      Object.assign(runtime, { gone, goneBody, loadHosts: new Set(), isOpen: false, storage: new Map([...storage].filter(([key]) => key === 'data')) });
      return v.runLoad().catch(error => error);
    },
    withRoughTimes = data => JSON.stringify(data).replace(/(?<=(?<![\d.])\d{7})\d{6}(?!\d)|(?<=T\d\d:\d)[\d:.]+Z/g, '');
  if (v.input.light || v.hasFaults) return;
  let usual;
  for (const gone of asked.length > 1 ? [undefined, ...asked] : asked) {
    const label = gone ? ' when ' + gone + ' answers 404' : ' at a second load',
      said = heard();
    let state = await play(gone, notesOnly ? '' : '{"error":"not found"}');
    const isLate = /timed out/.test(state?.message),
      skips = gone && !notesOnly && !isLate && asksNoOther();
    if (skips) state = await play(gone, '');
    const saved = runtime.storage,
      lines = runtime.failedFetches.slice(said.failedFetches.length),
      left = { data: withRoughTimes([state, [...runtime.storage]]), fetches: runtime.fetches, failed: state instanceof Error || lines.length > 0 };
    usual ??= left;
    Object.assign(runtime, { gone: undefined, storage });
    if (asksNoOther()) {
      Object.assign(runtime, said);
      if (isLate) return;
      const samplesAnswer = !usual.failed && !said.failedFetches.length && runtime.unanswered === unanswered;
      if (gone && runtime.loadHosts.has(gone) && !runtime.isOpen && samplesAnswer && left.data === usual.data && left.fetches <= usual.fetches)
        v.report.notes.push('load() leaves the same data' + label + '. If that is a first source, see that its code ends well on its sample: a backup or a catch can hide that it throws or finds nothing. If it does end well, or this is only a backup, leave it');
      continue;
    }
    if (skips) {
      Object.assign(runtime, said);
      return v.report.add('load', 'the backup is not asked if the 404 has a body, as most have. Ask it whenever !r.ok', { state: label });
    }
    const threw = state instanceof Error,
      fault = threw ? state.message : runtime.isOpen && 'the phone takes a backup only if the code asks for it after each request to the first source has failed (Promise.allSettled waits for all), and it works';
    if (notesOnly || (fault && !lines.length && (!threw || /^Error\b/.test(fault)))) {
      Object.assign(runtime, said);
      if (lines.length || fault) v.report.notes.push('load()' + label + ': ' + (lines[0] ?? fault).split('. ')[0]);
    } else if (lines.length) runtime.failedFetches = [...said.failedFetches, ...lines.map(line => line.replace('): ', ')' + label + ': '))];
    else if (fault) v.report.add('load', fault, { state: label });
    else {
      runtime.storage = new Map([...storage, ...saved]);
      render(v, state, label);
      runtime.storage = storage;
    }
    if (v.hasFaults || lines.length) return;
  }
}

export async function drawFedStates(v) {
  const { feed, data, light, updates } = v.input,
    { runtime } = v,
    { storage } = runtime;
  if (!feed || typeof data !== 'string' || light || v.hasFaults) return;
  const routine = (updates ?? []).find(row => row.kind === 'routine'),
    gap = cronOf(routine?.cron).gap ?? 1440,
    value = JSON.parse(data);
  for (const [text, label] of [
    [undefined, ' with no data.json yet'],
    [JSON.stringify(emptied(value)), ' with the data.json of a run that found nothing'],
  ]) {
    if (text === undefined) storage.delete('data');
    else storage.set('data', text);
    render(v, await v.load(label), label);
  }
  if (!routine) return storage.set('data', data);
  v.frozen = Date.now();
  const stamped = ms => JSON.stringify({ ...value, at: new Date(v.frozen + ms).toISOString().slice(0, 19) + 'Z' });
  const loadApart = async text => {
    const before = { ...recordsOf(runtime), storage };
    runtime.storage = new Map(storage).set('data', text);
    const state = await v.runLoad().catch(() => null);
    Object.assign(runtime, before);
    return state;
  };
  v.ageless = await loadApart(stamped(40 * 86400000));
  const fresh = await loadApart(data);
  storage.set('data', data);
  v.moveClock((2 * gap + 60) * 60000);
  const since = Math.round(v.ahead / 3600000) + ' hours after the last run',
    label = ' ' + since,
    old = await v.load(label);
  render(v, old, label);
  storage.set('data', stamped(v.ahead));
  const young = v.hasFaults ? null : await v.load(label + ', with new data');
  const treeOf = (state, family) => JSON.stringify(v.timeline(state, family)[0]?.tree ?? null, (_, one) => (v.isPainted && one?.[0] === 'semantics' ? null : one));
  const same =
    v.hasFaults || !runtime.loadCalls.has('data') ? [] : v.families.filter(family => treeOf(old, family) === treeOf(young, family));
  v.moveClock((gap + 70) * 60000);
  const oldIn = (state, family) => {
    try {
      return treeOf(state, family).match(/\b(old|stale|outdated|out of date|not updated)\b/gi)?.length ?? 0;
    } catch {
      return NaN;
    }
  };
  const before = recordsOf(runtime);
  const early = gap !== 1440 && gap <= 7 * 1440 && onlyReadsFeed(v) && !v.hasFaults ? v.families.filter(family => oldIn(fresh, family) > oldIn(v.ageless, family)) : [];
  Object.assign(runtime, before);
  storage.set('data', data);
  v.moveClock(0);
  v.frozen = undefined;
  if (early.length)
    v.report.add('updates', 'the widget calls its data old too soon. Say so only from ' + ((2 * gap) / 60 + 1) + ' h after "at" (2 times the longest wait between runs, plus 1 hour). If the person asked to see the age sooner, give it with no such word ("13 h ago")', { id: 'routine', families: early });
  if (same.length) {
    v.report.add(
      'updates',
      since +
        ', 2 runs missed, the widget looks as it would with data of that hour. A run can fail, and the person must not take old words for new: show the day or the time of the "at" of the data, or, from 2 waits and 1 hour after it, its age in words ("2 days old") in the meta line',
      { id: 'routine', families: same },
    );
  }
}

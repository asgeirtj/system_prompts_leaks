import { DAY } from './dates.mjs';
import { APP, DAYS } from './limits.mjs';
import { nthText } from './input.mjs';
import { lint, tapOf, walk } from './node.mjs';
import { Runtime } from './runtime.mjs';
import { laterDays } from './words.mjs';
import { FORMS, isHit } from './connectors.mjs';
import { cronOf, emptied } from './updates.mjs';
import { render } from './render.mjs';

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
  await load(null);
  for (const [at, tool] of gate.searches.entries()) {
    if (gate.isMicrosoft) {
      const isGone = !/^outlook|message/.test(tool) && /^Error\b/.test((await load({ at, blocks: () => [{ truncated: false }, { totalResultCount: 0 }] }))?.message);
      for (const [result, blocks] of [
        !isGone && ['an empty text', () => []],
        !isGone && /^outlook|^sharepoint.*search/.test(tool) && ['only a note in words', () => ['Note: dates with no offset were read as UTC.']],
        !isGone && ['1 object', all => (all.some(block => block?.totalResultCount) ? all : all.filter(isHit).slice(0, 1))],
        ['the objects and then one with totalResultCount', all => [...all.filter(isHit), { totalResultCount: all.filter(isHit).length }]],
      ].filter(Boolean)) {
        if (v.hasFaults) break;
        const state = await load({ at, blocks }),
          found = ' when ' + tool + ' sends ' + result;
        if (!(state instanceof Error)) render(v, state, found);
        else v.report.add('load', state.message + '. The person would see a failed load: parse the lines of text that begin with {, leave out the page mark, and take no row for an empty list', { state: found });
      }
      continue;
    }
    if (v.hasFaults || (await load({ at, keepsLists: true })) instanceof Error) continue;
    const state = await load({ at, keepsLists: false }),
      found = ' when ' + tool + ' finds nothing and leaves its list out';
    if (!(state instanceof Error)) render(v, state, found);
    else
      v.report.add(
        'load',
        state.message +
          '. The result is then ' +
          (tool === 'list_events' ? 'only the calendar\'s own keys, such as "timeZone", with no nextPageToken' : '{}') +
          '. The person would see a failed load: take this result for an empty list, and throw only for another shape',
        { state: found },
      );
  }
  gate.findsNothing = null;
}

const MARKS_READS = /^(gmail|google |microsoft 365|notion|slack|linear|todoist|hubspot|atlassian|clickup|trello|airtable|sentry|monday)/i;

const KNOWN_FORM = /^(gmail|google |notion|slack)/i;

export async function drawOtherForms(v) {
  const { gate, info } = v.runtime,
    hadFaults = v.hasFaults;
  await drawUnmarkedReads(v);
  if (!v.input.connector || !info.hasLoad || hadFaults || gate.isMicrosoft || KNOWN_FORM.test(gate.name)) return;
  const said = { wrongValues: new Set(v.runtime.wrongValues), failedFetches: [...v.runtime.failedFetches], console: [...v.runtime.console], storage: new Map(v.runtime.storage), readAfter: v.runtime.readAfter },
    shown = async () => {
      const state = await v.runLoad(),
        words = [];
      for (const family of v.families) walk(v.timeline(state, family)[0].tree, node => node.type === 'Text' && words.push(node.text));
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
  const state = ' when ' + gate.name + ' sends ' + gate.form;
  Object.assign(gate, { form: undefined, unsampled });
  v.frozen = frozen;
  Object.assign(v.runtime, said);
  if (!fault) return;
  const mend = 'You see only the text of a result, so you cannot tell if it does. Read each result by seen() of the rules of --connector';
  if (v.input.design === true && v.input.holdsMarks !== false) v.report.add('load', fault + '. ' + mend, { state });
  else v.report.notes.push('If the phone refused this widget at load(): it fails' + state + ' (' + fault + '). ' + mend);
}

async function drawUnmarkedReads(v) {
  const { gate, info } = v.runtime;
  if (!v.input.connector || !info.hasLoad || v.hasFaults || MARKS_READS.test(gate.name) || !gate.reads.size) return;
  const label = ' when the server of ' + gate.name + ' does not mark its reads',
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
    for (const { action, args, family } of [...taps.values()].slice(0, 6)) {
      const called = gate.byTap.size;
      for (let after = state, tap = 0; tap < 8; tap++) after = await v.runAction(action, args, after, family);
      if (gate.byTap.size > called) callers.push(from => v.runAction(action, args, from, family));
    }
    const [first] = gate.refused;
    if (first && ![...gate.refused].some(tool => gate.byTap.has(tool))) fault = 'no control gets to call ' + first;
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
  storage.set('data', data);
  v.moveClock((2 * gap + 60) * 60000);
  const since = Math.round(v.ahead / 3600000) + ' hours after the last run',
    label = ' ' + since,
    old = await v.load(label);
  render(v, old, label);
  storage.set('data', JSON.stringify({ ...value, at: new Date(v.frozen + v.ahead).toISOString().slice(0, 19) + 'Z' }));
  const young = v.hasFaults ? null : await v.load(label + ', with new data');
  const treeOf = (state, family) => JSON.stringify(v.timeline(state, family)[0]?.tree ?? null);
  const same =
    v.hasFaults || !runtime.loadCalls.has('data') ? [] : v.families.filter(family => treeOf(old, family) === treeOf(young, family));
  storage.set('data', data);
  v.moveClock(0);
  v.frozen = undefined;
  if (same.length) {
    v.report.add(
      'updates',
      since +
        ', 2 runs missed, the widget looks as it would with data of that hour. A run can fail, and the person must not take old words for new: show the day or the time of the "at" of the data, or, when `ctx.now` is more than 2 waits after it, its age in words ("2 days old") in the meta line',
      { id: 'routine', families: same },
    );
  }
}

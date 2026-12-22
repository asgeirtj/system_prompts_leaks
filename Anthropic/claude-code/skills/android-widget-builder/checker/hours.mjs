import { eachLineOnce } from './fault.mjs';
import { walk } from './node.mjs';
import { newLook, renderFamily } from './render.mjs';
import { Runtime } from './runtime.mjs';
import { isLive } from './updates.mjs';
import { str } from './values.mjs';

const STEP = 7;
const PARTS = 5000;
const TIME = new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });

export async function drawHours(v) {
  const { input, report } = v,
    isOver = () => (report.isShort ||= !input.hasTime());
  v.hasOldData = report.hasOldData = !!(input.connector || input.feed || (input.hosts.length && input.code.includes('fetch')));
  report.hours = [];
  if (isOver()) return report;
  const pick = input.hours === true ? await picker(v) : undefined,
    failures = [];
  for (const [i, { at, families }] of (pick ? halfHours() : input.hours).entries()) {
    if ((report.isShort = pick?.parts >= PARTS) || isOver()) break;
    const label = ' at ' + TIME.format(at),
      drawn = [];
    let state;
    v.runtime = undefined;
    try {
      state = await start(v, at);
    } catch (error) {
      report.add(v.runtime ? 'load' : 'script', error.message, { state: label, head: v.runtime ? undefined : 'script' });
    }
    for (const family of families ?? v.families) {
      if (v.hasFaults || isOver()) break;
      if (pick && !pick(state, family, i < STEP, label)) continue;
      drawn.push(family);
      renderFamily(v, { state, family, label, look: newLook() });
    }
    for (const line of v.runtime?.wrongValues ?? []) report.add('render', line, { head: 'value', state: label });
    if (drawn.length) report.hours.push({ at, families: drawn });
    const [failure] = report.faults.splice(0);
    if (failure) failures.push(failure);
    if (failure && (!v.hasOldData || failure.text.startsWith('timed out'))) {
      report.hours = [];
      break;
    }
  }
  report.faults = eachLineOnce([...failures.slice(0, 1), ...v.defects.map(defect => defect.fault)]);
  return report;
}

function halfHours() {
  return Array.from({ length: 24 }, (_, i) => {
    const clock = new Date();
    clock.setHours((i * STEP) % 24, 30, 0, 0);
    if (clock < Date.now()) clock.setDate(clock.getDate() + 1);
    return { at: clock.getTime() };
  });
}

async function start(v, at) {
  const { code, hosts, connector, location, app, replies, feed, data } = v.input,
    ahead = v.hasOldData ? 0 : at - Date.now(),
    runtime = new Runtime(code, { hosts: new Set(connector ? [] : hosts), connector, location, app, replies, feed, data, ahead });
  runtime.evaluate('delete widget.timeline;', 'host.js');
  v.runtime = runtime;
  v.moveClock(ahead);
  try {
    await runtime.settle();
    return runtime.info.hasLoad ? await v.runLoad() : null;
  } finally {
    runtime.isClosed = true;
    if (v.hasOldData) v.moveClock(at - Date.now());
  }
}

async function picker(v) {
  const trees = new Set(),
    words = new Set();
  const pick = (state, family, isSpread, label) => {
    const shown = [];
    let tree;
    try {
      tree = v.timeline(state, family)[0].tree;
    } catch {
      return true;
    }
    let ticks = false;
    walk(tree, node => {
      ticks ||= isLive(node);
      shown.push(family + ' ' + node.type + ' ' + (str(node.text) ?? str(node.props.name) ?? node.props.words?.join() ?? '').replace(/\d/g, '0'));
    });
    const key = family + (ticks ? label : '') + JSON.stringify(tree);
    if (trees.has(key) || (!isSpread && shown.every(word => words.has(word)))) return false;
    trees.add(key);
    for (const word of shown) words.add(word);
    pick.parts += shown.length;
    return true;
  };
  const now = await start(v, Date.now()).catch(() => null);
  for (const family of v.families) pick(now, family, true, '');
  words.clear();
  pick.parts = 0;
  return pick;
}

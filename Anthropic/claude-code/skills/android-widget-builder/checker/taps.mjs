import { own, sorted } from './values.mjs';
import { tapOf, walk } from './node.mjs';
import { LOTS, REPEATS, STEPS, VITAL } from './limits.mjs';
import { itemGaps } from './items.mjs';
import { moreTexts } from './input.mjs';
import { Fault } from './fault.mjs';
import { paintingsIn } from './paintings.mjs';
import { newLook, render, renderFamily } from './render.mjs';

const MASK = (1n << 64n) - 1n;

export class Lots {
  constructor(seed) {
    this.seed = seed;
  }

  leastTried(taps, tried, key) {
    const fewest = Math.min(...taps.map(tap => tried.get(key(tap)) ?? 0)),
      next = taps.filter(tap => (tried.get(key(tap)) ?? 0) === fewest);
    this.seed ^= (this.seed << 13n) & MASK;
    this.seed ^= this.seed >> 7n;
    this.seed ^= (this.seed << 17n) & MASK;
    const tap = next[Number(this.seed % BigInt(next.length))];
    tried.set(key(tap), (tried.get(key(tap)) ?? 0) + 1);
    return tap;
  }
}

const byAction = look => sorted(look.taps.keys()).map(action => look.taps.get(action));

const headOf = tap => 'action ' + tap.action + '(' + (tap.args ?? '') + ')';

const noteReach = (v, family, what, amount, text, state = '') =>
  v.note(family + ' ' + what, amount, new Fault('reach', text, { families: [family], state }));

export async function repeatEachAction(v) {
  const { runtime, ran, afterTaps } = v;
  const queue = byAction(v.first).map(tap => ({ tap, state: v.state, look: v.first }));
  const queued = new Set(v.first.taps.keys());
  while (queue.length && ran.size < 12) {
    let { tap, state: current, look: now } = queue.shift();
    for (let round = 1, most = REPEATS; round <= most; round++) {
      const next = now.taps.get(tap.action);
      if (!next) break;
      tap = next;
      const before = runtime.unanswered;
      try {
        const draws = runtime.draws();
        const after = await v.runAction(tap.action, tap.args, current, 'wide');
        if (runtime.draws() > draws) most = LOTS;
        ran.add(tap.action);
        if (afterTaps.length < 12 && !afterTaps.includes(after)) afterTaps.push(after);
        now = render(v, after, ' after ' + tap.action + (round > 1 ? ' x' + round : ''), tap, now);
        for (const fresh of byAction(now))
          if (!queued.has(fresh.action)) {
            queued.add(fresh.action);
            queue.push({ tap: fresh, state: after, look: now });
          }
        if (after === current) break;
        current = after;
      } catch (error) {
        v.thrown(new Fault('action', error.message, { head: headOf(tap) }), before);
        break;
      }
    }
  }
  await tapEachItem(v, v.state, v.first, ' after ');
  v.report.notes.push('actions run: ' + sorted(ran).join(', '));
}

async function tapEachItem(v, from, look, label) {
  if (v.input.connector || v.hasFaults) return;
  for (const action of sorted(look.taps.keys())) {
    const done = new Set();
    let state = from;
    try {
      for (let next = true; next && done.size < 40; ) {
        next = undefined;
        walk(v.timeline(state, 'large')[0].tree, node => {
          const tap = tapOf(node, v.actions);
          if (tap?.action === action && !tap.isOff && !done.has(tap.shown)) next ??= tap;
        });
        if (next) state = await v.runAction(action, next.args, state, 'large');
        done.add(next?.shown);
      }
    } catch {
      continue;
    }
    if (done.size > 3) render(v, state, label + action + ' on ' + (done.size - 1) + ' items');
  }
}

export async function fillFromInput(v) {
  const { textInput, hosts, connector, feed } = v.input,
    tap = v.first.taps.get(textInput?.action);
  if (!tap || hosts.length || connector || v.hasFaults || /https:\S+\s*$/.test(textInput.sample)) return;
  const before = v.runtime.unanswered,
    known = v.defects.map(defect => ({ ...defect }));
  if (!feed) v.runtime.storage.clear();
  let state = v.state,
    taken = 0;
  try {
    if (!feed && v.runtime.info.hasLoad) await v.runLoad();
    for (const text of moreTexts(textInput.sample)) {
      const after = await v.runtime.run('action', tap.action, JSON.stringify({ ...JSON.parse(tap.args ?? 'null'), text }), state, v.context('wide'));
      if (after !== state) taken += 1;
      state = after;
    }
  } catch (error) {
    if (!/^Error: /.test(error.message)) return v.thrown(new Fault('action', error.message, { head: headOf(tap), state: ' with ' + taken + ' more typed texts' }), before);
  }
  const label = ' with ' + taken + ' more typed texts';
  if (taken) await tapEachItem(v, state, render(v, state, label), label + ', then ');
  v.defects = [...known, ...v.defects.slice(known.length).map(defect => (defect.fault.isBug ? { ...defect, fault: defect.fault.with({ kind: 'layout', wasBug: true }) } : defect))];
}

export async function walkEachFamily(v) {
  const lots = new Lots(88172645463325252n);
  for (const family of v.families) {
    if (v.hasFaults || (v.input.light && !v.input.days)) continue;
    await walkFamily(v, family, lots);
  }
  if (v.isPainted && v.input.design === true && !v.hasFaults) await checkPaging(v);
}

async function checkPaging(v) {
  const sizes = [];
  for (const family of v.families) {
    const seen = new Map(),
      pages = new Set();
    let state = v.state,
      isPaged = false;
    while (pages.size < 30) {
      const taps = tapsIn(v, state, family),
        items = taps.filter(tap => tap.action !== 'more' && tap.args),
        page = items.map(tap => tap.args).join(),
        more = taps.find(tap => tap.action === 'more' && tap.args?.includes('"by"'));
      if (pages.has(page)) break;
      pages.add(page);
      for (const tap of items) seen.set(tap.action + tap.args, tap.action);
      if (!more) break;
      isPaged = true;
      state = await v.runAction('more', more.args, state, family);
    }
    sizes.push({ family, seen, isPaged });
  }
  for (const { family, seen, isPaged } of sizes)
    if (isPaged && sizes.some(other => [...other.seen].some(([item, action]) => !seen.has(item) && [...seen.values()].includes(action))))
      v.weak.push({ id: 'P32', family, text: '"more" never comes to some items that another size offers. Give the art the items from `from` on and not `from` itself, let `from` and `total` count the items that take taps (in a chart, the jobs), and move on by `shown`' });
}

async function walkFamily(v, family, lots) {
  const reach = (v.reach[family] = new Set()),
    seen = (v.seen[family] = new Set());
  const tried = new Map(),
    key = tap => tap.action + ' ' + tap.shown;
  let current = v.state,
    now = v.first,
    idle = new Set(),
    moved = false,
    wrote = false;
  for (let step = 1; step <= STEPS; step++) {
    const shown = now.shown[family] ?? [];
    for (const tap of shown) reach.add(tap.action);
    for (const text of now.texts[family] ?? []) seen.add(text);
    const label = step === 1 ? '' : ' after ' + (step - 1) + ' taps';
    if (!shown.length) {
      if (step > 1 && !wrote && !(now.links[family] ?? 0))
        noteReach(v, family, 'stuck', 1, 'no control is left, so the person cannot go on. Show a button that starts again', label);
      break;
    }
    const open = shown.filter(tap => !idle.has(key(tap)));
    if (!open.length) {
      if (moved && !wrote)
        noteReach(
          v,
          family,
          'stuck',
          1,
          'none of the ' + shown.length + ' controls on screen changes anything, so the person cannot go on',
          label,
        );
      break;
    }
    const tap = lots.leastTried(open, tried, key),
      before = v.runtime.unanswered,
      writes = v.runtime.gate?.writes;
    try {
      const after = await v.runAction(tap.action, tap.args, current, family);
      if (after === current) {
        idle.add(key(tap));
        continue;
      }
      idle = new Set();
      moved = moved || current !== null;
      wrote ||= v.runtime.gate?.writes !== writes;
      const fresh = newLook();
      renderFamily(v, {
        state: after,
        family,
        label: ' after ' + step + ' taps, the last one ' + tap.action + '(' + tap.shown + ')',
        look: fresh,
        tapped: tap,
        before: now,
      });
      current = after;
      now = fresh;
    } catch (error) {
      v.thrown(new Fault('action', error.message, { head: headOf(tap) + ' in ' + family, families: [family] }), before);
      break;
    }
  }
}

export function checkLeftOut(v) {
  for (const family of sorted(Object.keys(v.leftOut))) {
    const names = v.leftOut[family];
    if (!v.families.includes(family)) v.report.add('code', "'" + family + "' is not a family of ctx.size", { head: 'leftOut' });
    for (const action of names)
      if (!v.actions.has(action)) v.report.add('code', "widget.actions has no '" + action + "'", { head: 'leftOut.' + family });
    for (const action of names)
      if (VITAL.test(action))
        noteReach(v, family, 'vital ' + action, 1, 'leftOut names ' + action + '. The way to start again stays in each size');
  }
}

export function checkItems(v) {
  for (const gap of v.isPainted ? [] : itemGaps(v.state, v.seen)) {
    noteReach(
      v,
      gap.family,
      'items ' + gap.list,
      gap.missing,
      gap.missing +
        ' of the ' +
        gap.total +
        ' items of state.' +
        gap.list +
        ' that other sizes show never come up here, whatever ' +
        'the person taps. A small size shows fewer items at a time, not fewer items: put all the rows in a LazyColumn',
    );
  }
}

function lacking(v, family) {
  const everywhere = new Set([...v.ran, ...Object.values(v.reach).flatMap(set => [...set])]);
  return [...everywhere].filter(
    action =>
      !v.reach[family]?.has(action) &&
      !v.held[family]?.has(action) &&
      !(own(v.leftOut, family) ?? []).includes(action),
  );
}

function tapsIn(v, state, family) {
  const taps = [];
  walk(v.timeline(state, family)[0]?.tree ?? { type: 'Box', props: {}, children: [] }, node => {
    const tap = tapOf(node, v.actions);
    if (tap && !tap.isOff) taps.push(tap);
  });
  return taps;
}

export async function walkFarther(v) {
  if (!Object.keys(v.reach).length || v.hasFaults || v.input.light) return;
  const start = Date.now();
  let leftInAll = 240;
  for (const family of v.families) {
    if (!lacking(v, family).length) continue;
    let leftHere = 120;
    const tapOnce = () => leftHere > 0 && leftInAll > 0 && Date.now() - start < 3000 && ((leftHere -= 1), (leftInAll -= 1), true);
    await findTwins(v, family, tapOnce);
    await walkBlind(v, family, tapOnce);
  }
}

async function findTwins(v, family, tapOnce) {
  for (const action of lacking(v, family))
    for (const offer of v.offers.get(action) ?? [])
      try {
        if (v.held[family]?.has(action) || !tapOnce()) break;
        const goal = await v.runAction(action, offer.args, offer.state, family);
        if (goal === offer.state) continue;
        if (action === 'more' && v.isPainted && !v.runtime.info.hasLoad && new Set([goal, offer.state].map(state => paintingsIn(v.timeline(state, family)[0].tree)[0])).size === 1) {
          (v.held[family] ??= new Set()).add(action);
          break;
        }
        for (const tap of tapsIn(v, offer.state, family).slice(0, 12)) {
          if (tapOnce() && (await v.runAction(tap.action, tap.args, offer.state, family)) === goal) {
            (v.held[family] ??= new Set()).add(action);
            break;
          }
        }
      } catch {
      }
}

async function walkBlind(v, family, tapOnce) {
  const lots = new Lots(2463534242n);
  let current = v.state;
    try {
      const tried = new Map();
      while (lacking(v, family).length && tapOnce()) {
        const shown = tapsIn(v, current, family);
        if (!shown.length) break;
        for (const tap of shown) (v.held[family] ??= new Set()).add(tap.action);
        const tap = lots.leastTried(shown, tried, one => one.action + ' ' + one.args);
        current = await v.runAction(tap.action, tap.args, current, family);
      }
    } catch {
    }
}

export function checkReach(v) {
  if (!Object.keys(v.reach).length) return;
  for (const family of v.families) {
    const missing = sorted(lacking(v, family));
    if (!missing.length) continue;
    noteReach(
      v,
      family,
      'missing',
      missing.length,
      'no control for ' +
        missing.join(', ') +
        '. Each size keeps what the person needs to go on: start again, retry, ' +
        'next, the main action. Add a control, also if it shows only when it is needed. Name what this size can truly do without in ' +
        'widget.leftOut = { ' +
        family +
        ': [...] }',
    );
  }
}

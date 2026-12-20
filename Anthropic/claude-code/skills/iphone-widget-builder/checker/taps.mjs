import { own, sorted } from "./values.mjs";
import { walk } from "./node.mjs";
import { LOTS, REPEATS, STEPS, VITAL } from "./limits.mjs";
import { itemGaps } from "./items.mjs";
import { Fault } from "./fault.mjs";
import { newLook, render, renderFamily, tapOf } from "./render.mjs";
const MASK = (1n << 64n) - 1n;

export class Lots {
  constructor(seed) {
    this.seed = seed;
  }
  leastTried(taps, tried, key) {
    const fewest = Math.min(...taps.map((tap) => tried.get(key(tap)) ?? 0)), next = taps.filter((tap) => (tried.get(key(tap)) ?? 0) === fewest);
    this.seed ^= this.seed << 13n & MASK;
    this.seed ^= this.seed >> 7n;
    this.seed ^= this.seed << 17n & MASK;
    const tap = next[Number(this.seed % BigInt(next.length))];
    tried.set(key(tap), (tried.get(key(tap)) ?? 0) + 1);
    return tap;
  }
}
const byAction = (look) => sorted(look.taps.keys()).map((action) => look.taps.get(action));
const headOf = (tap) => "action " + tap.action + "(" + (tap.args ?? "") + ")";
const noteReach = (v, family, what, amount, text, state = "") => v.note(family + " " + what, amount, new Fault("reach", text, { families: [family], state }));
export async function repeatEachAction(v) {
  const { runtime, ran, afterTaps } = v;
  const queue = byAction(v.first).map((tap) => ({ tap, state: v.state, look: v.first }));
  const queued = new Set(v.first.taps.keys());
  while (queue.length && ran.size < 12 && !(v.input.light && runtime.paintingMs > 500)) {
    let { tap, state: current, look: now } = queue.shift();
    for (let round = 1, most = REPEATS;round <= (runtime.paintingMs > 3000 ? 2 : most); round++) {
      const next = now.taps.get(tap.action);
      if (!next)
        break;
      tap = next;
      const before = runtime.unanswered;
      try {
        const draws = runtime.draws();
        const after = await v.runAction(tap.action, tap.args, current, "medium");
        if (runtime.draws() > draws)
          most = LOTS;
        ran.add(tap.action);
        if (afterTaps.length < 12 && !afterTaps.includes(after))
          afterTaps.push(after);
        now = render(v, after, " after " + tap.action + (round > 1 ? " x" + round : ""), tap, now);
        for (const fresh of byAction(now))
          if (!queued.has(fresh.action)) {
            queued.add(fresh.action);
            queue.push({ tap: fresh, state: after, look: now });
          }
        if (after === current)
          break;
        current = after;
      } catch (error) {
        v.thrown(new Fault("action", error.message, { head: headOf(tap) }), before);
        break;
      }
    }
  }
  v.report.notes.push("actions run: " + sorted(ran).join(", "));
}
export async function walkEachFamily(v) {
  const lots = new Lots(88172645463325252n);
  for (const family of v.families) {
    if (v.hasFaults || v.input.light && (!v.input.days || v.runtime.canvas))
      continue;
    await walkFamily(v, family, lots);
  }
  if (v.input.light && !v.input.days)
    return;
  for (const { family } of v.lockScreen)
    if (!v.hasFaults)
      await walkLockScreen(v, family, lots);
}
async function walkLockScreen(v, family, lots) {
  const tried = new Map;
  let state = v.state;
  for (let step = 0;step < STEPS && !v.hasFaults; step++) {
    const look = newLook();
    renderFamily(v, { state, family, label: " after " + step + " taps", look });
    if (!look.shown[family]?.length)
      return;
    const tap = lots.leastTried(look.shown[family], tried, (tap) => tap.action + " " + tap.shown), before = v.runtime.unanswered;
    try {
      state = await v.runAction(tap.action, tap.args, state, family);
    } catch (error) {
      return v.thrown(new Fault("action", error.message, { head: headOf(tap) + " in " + family, families: [family] }), before);
    }
  }
}
async function walkFamily(v, family, lots) {
  const reach = v.reach[family] = new Set, seen = v.seen[family] = new Set;
  const tried = new Map, key = (tap) => tap.action + " " + tap.shown;
  let { state: current, first: now } = v, idle = new Set, moved = false, wrote = false;
  for (let step = 1;step <= (v.runtime.paintingMs > 3500 ? 2 : STEPS); step++) {
    const shown = now.shown[family] ?? [];
    for (const tap of shown)
      reach.add(tap.action);
    for (const text of now.texts[family] ?? [])
      seen.add(text);
    const label = step === 1 ? "" : " after " + (step - 1) + " taps";
    if (!shown.length) {
      if (step > 1 && !wrote && !(now.links[family] ?? 0))
        noteReach(v, family, "stuck", 1, "no control is left, so the person cannot go on. Show a button that starts again", label);
      break;
    }
    const open = shown.filter((tap) => !idle.has(key(tap)));
    if (!open.length) {
      if (moved && !wrote && !(v.runtime.canvas && family === "small" && v.runtime.info.refreshMinutes))
        noteReach(v, family, "stuck", 1, "none of the " + shown.length + " controls on screen changes anything, so the person cannot go on", label);
      break;
    }
    const tap = lots.leastTried(open, tried, key), before = v.runtime.unanswered, writes = v.runtime.gate?.writes;
    try {
      const after = await v.runAction(tap.action, tap.args, current, family);
      if (after === current) {
        idle.add(key(tap));
        continue;
      }
      idle = new Set;
      moved = moved || current !== null;
      wrote ||= v.runtime.gate?.writes !== writes;
      const fresh = newLook();
      renderFamily(v, {
        state: after,
        family,
        label: " after " + step + " taps, the last one " + tap.action + "(" + tap.shown + ")",
        look: fresh,
        tapped: tap,
        before: now
      });
      current = after;
      now = fresh;
    } catch (error) {
      v.thrown(new Fault("action", error.message, { head: headOf(tap) + " in " + family, families: [family] }), before);
      break;
    }
  }
}
const leftOutKey = (family) => family === "extraWide" ? "large" : family;
export function checkLeftOut(v) {
  for (const family of sorted(Object.keys(v.leftOut))) {
    const names = v.leftOut[family];
    if (family === "extraWide")
      v.report.add("code", "take out the key extraWide: that of large holds for it", { head: "leftOut" });
    else if (!v.families.includes(family))
      v.report.add("code", "'" + family + "' is not a family", { head: "leftOut" });
    for (const action of names)
      if (!v.actions.has(action))
        v.report.add("code", "widget.actions has no '" + action + "'", { head: "leftOut." + family });
    for (const action of names)
      if (VITAL.test(action) && !(v.runtime.canvas && family === "small"))
        noteReach(v, family, "vital " + action, 1, "leftOut names " + action + ". The way to start again stays in each family");
  }
}
export function checkItems(v) {
  for (const gap of itemGaps(v.state, v.seen)) {
    noteReach(v, gap.family, "items " + gap.list, gap.missing, gap.missing + " of the " + gap.total + " items of state." + gap.list + " that other families show never come up here, whatever " + "the person taps. A small family shows fewer items at a time, not fewer items: put all the rows in a List");
  }
}
function lacking(v, family) {
  const everywhere = new Set([...v.ran, ...Object.values(v.reach).flatMap((set) => [...set])]);
  return [...everywhere].filter((action) => !action.startsWith("__") && !v.reach[family]?.has(action) && !v.held[family]?.has(action) && !(own(v.leftOut, leftOutKey(family)) ?? []).includes(action));
}
function tapsIn(v, state, family) {
  const taps = [];
  walk(v.timeline(state, family)[0]?.tree ?? { type: "Spacer", props: {}, children: [] }, (node) => {
    const tap = tapOf(node, v.actions);
    if (tap)
      taps.push(tap);
  });
  return taps;
}
export async function walkFarther(v) {
  if (!Object.keys(v.reach).length || v.hasFaults || v.input.light)
    return;
  const start = Date.now();
  let leftInAll = 240;
  for (const family of v.families) {
    if (!lacking(v, family).length)
      continue;
    let leftHere = 120;
    const tapOnce = () => leftHere > 0 && leftInAll > 0 && Date.now() - start < 3000 && (leftHere -= 1, leftInAll -= 1, true);
    await findTwins(v, family, tapOnce);
    await walkBlind(v, family, tapOnce);
  }
}
async function findTwins(v, family, tapOnce) {
  for (const action of lacking(v, family))
    for (const offer of v.offers.get(action) ?? [])
      try {
        if (v.held[family]?.has(action) || !tapOnce())
          break;
        const goal = await v.runAction(action, offer.args, offer.state, family);
        if (goal === offer.state)
          continue;
        for (const tap of tapsIn(v, offer.state, family).slice(0, 12)) {
          if (tapOnce() && await v.runAction(tap.action, tap.args, offer.state, family) === goal) {
            (v.held[family] ??= new Set).add(action);
            break;
          }
        }
      } catch {}
}
async function walkBlind(v, family, tapOnce) {
  const { runtime } = v, starts = [v.state];
  if (v.input.location && runtime.info.hasLoad) {
    runtime.hasNoLocation = true;
    try {
      starts.push(await v.runLoad(family));
    } catch {}
    runtime.hasNoLocation = false;
  }
  const lots = new Lots(2463534242n);
  for (let current of starts)
    try {
      const tried = new Map;
      while (lacking(v, family).length && tapOnce()) {
        const shown = tapsIn(v, current, family);
        if (!shown.length)
          break;
        for (const tap of shown)
          (v.held[family] ??= new Set).add(tap.action);
        const tap = lots.leastTried(shown, tried, (one) => one.action + " " + one.args);
        current = await v.runAction(tap.action, tap.args, current, family);
      }
    } catch {}
}
export function checkReach(v) {
  if (!Object.keys(v.reach).length)
    return;
  for (const family of v.families) {
    const missing = sorted(lacking(v, family));
    if (!missing.length)
      continue;
    noteReach(v, family, "missing", missing.length, "no control for " + missing.join(", ") + ". Each family keeps what the person needs to go on: start again, retry, " + "next, the main action. Add a control, also if it shows only when it is needed. Name what this family can truly do without in " + "widget.leftOut = { " + leftOutKey(family) + ": [...] }");
  }
}

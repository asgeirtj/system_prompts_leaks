import { DAY } from "./dates.mjs";
import { GOOGLE_LISTS, loadsByTap } from "./connectors.mjs";
import { DAYS, SOFT_ROUNDS } from "./limits.mjs";
import { laterDays } from "./words.mjs";
import { DATA_LIMIT, FEED_RELOAD, LEAST_STEP, cronOf, emptied, isNewFed } from "./updates.mjs";
import { render } from "./render.mjs";
import { Runtime } from "./runtime.mjs";
import { LongLists, repeated } from "./long-lists.mjs";
import { lint, rows, walk } from "./node.mjs";
import { MAX_NODES, MAX_ROWS } from "./kinds.mjs";
export async function drawLaterHoursAndDays(v) {
  const { days, hosts, connector, feed, prompt, code } = v.input, isAsked = days && !hosts.length && !connector && !feed;
  const hours = (isAsked && DAYS ? [
    [0, 0],
    [9, 59],
    [12, 0],
    [23, 59]
  ] : []).map(([h, m]) => {
    const at = new Date;
    at.setHours(h, m, 0, 0);
    return {
      ahead: (at.getTime() - Date.now() + DAY) % DAY,
      daysLater: 0,
      label: " at " + new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(at)
    };
  });
  const later = (isAsked ? laterDays(prompt + `
` + code, Date.now()) : []).map((day) => ({
    ahead: day * DAY,
    daysLater: day,
    label: " " + day + (day === 1 ? " day" : " days") + " later"
  }));
  for (const { ahead, daysLater, label } of [...hours, ...later]) {
    if (v.hasFaults || v.runtime.paintingMs > 2500)
      break;
    v.moveClock(ahead);
    v.daysLater = daysLater;
    try {
      render(v, v.runtime.info.hasLoad ? await v.runLoad() : v.state, label);
    } catch (error) {
      v.report.add("load", error.message, { state: label });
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
  if (v.loadError === undefined)
    return;
  render(v, null, " with ctx.loadError and the initial state");
  v.moveClock(Math.max(5, v.runtime.info.refreshMinutes ?? 30) * 60000);
  render(v, v.state, " with ctx.loadError and the last state");
  v.moveClock(0);
  v.loadError = undefined;
}
export async function drawConnectorStates(v) {
  const { gate, info } = v.runtime;
  if (!v.input.connector || !info.hasLoad || v.hasFaults)
    return;
  await drawFailedLoad(v, (isOut) => {
    gate.isOut = isOut;
  });
  if (v.hasFaults)
    return;
  const label = " with each list of replies.json empty";
  gate.isBare = true;
  try {
    render(v, await v.runLoad(), label);
  } catch (error) {
    if (gate.isBareKnown && !error.message.startsWith("Error: connector:")) {
      v.report.add("load", error.message + ". With no hit an Outlook search sends an empty text. Take that for an empty list, or the person sees a failed load", {
        state: label
      });
    } else if (/^(?:Type|Range|Reference)Error\b/.test(error.message)) {
      v.report.add("load", error.message + ". The person can have nothing there now: load() must end well on empty lists, and render() says so in words of its own", { state: label });
    }
  }
  gate.isBare = false;
}
const KNOWN_RESULTS = /^(gmail|google|microsoft|outlook|slack|notion|linear|asana)\b/i;
export function checkDataAsSeen({ runtime: { gate }, input: { code, newLook }, report }) {
  if (newLook && gate?.calledInLoad.size && !KNOWN_RESULTS.test(gate.name) && !/\bconnector\.call\s*=[^=]/.test(code))
    report.add("load", "on the iPhone `data` can have another shape than your sample. Add the line of DATA AS SEEN from the rules of --connector");
}
const TAP_ROUNDS = 4;
const dataOf = (state) => JSON.stringify({ ...JSON.parse(state), tapUntil: undefined, tapInput: undefined });
const WELL_KNOWN = /^(gmail|google|microsoft|outlook|meetings|slack|notion|linear|atlassian|jira|asana|todoist|clickup|monday|airtable|hubspot|shopify|github|sentry|figma|canva|zoom|granola)\b/i;
export async function drawUnmarkedReads(v) {
  const { runtime, input } = v, { gate, info, storage } = runtime;
  if (!gate || !info.hasLoad || input.pastRounds >= (input.newLook ? TAP_ROUNDS : SOFT_ROUNDS))
    return;
  if (!loadsByTap(input.code)) {
    if (input.newLook && gate.calledInLoad.size && !WELL_KNOWN.test(gate.name))
      v.report.add("load", "this connector may not mark its tools as read-only, and then the iPhone refuses the widget. Add all of LOAD BY TAP from the rules of --connector");
    return;
  }
  if (v.hasFaults)
    return;
  const label = " with a connector that marks no tool as read-only", saved = { unmarked: null, armed: gate.armed, writes: gate.writes, writers: new Set(gate.writers) }, fail = (text) => v.report.add("load", text, { state: label });
  const draw = (state, when, before) => {
    const look = render(v, state, label + when);
    const need = (text, holds) => {
      const families = v.families.filter((family) => !holds(family));
      if (families.length && !v.hasFaults)
        v.report.add("render", text, { state: label + when, families });
    };
    need("no Button with the action refresh, so the person cannot load the data", (family) => look.shown[family]?.some((tap) => tap.action === "refresh"));
    if (before)
      need('the Button must say "Tap again"', (family) => [...look.texts[family] ?? []].some((text) => !before.texts[family]?.has(text)));
    return look;
  };
  for (const answer of ["sent", "blank"]) {
    Object.assign(gate, { unmarked: answer, armed: null });
    runtime.storage = new Map(input.feed ? [["data", input.data]] : []);
    try {
      let state = await v.runLoad(), look = draw(state, "");
      const unloaded = dataOf(state);
      for (let tap = 1;tap <= 3 && !v.hasFaults; tap++) {
        state = await v.runAction("refresh", null, state, "medium");
        if (gate.count !== 1)
          fail("refresh makes " + gate.count + " calls. It must set ctx.isTap, and while byTap is set load() must make exactly 1 call");
        else if (!JSON.parse(state)?.byTap)
          fail("load() drops byTap. Set keys of ctx.state, and do not replace it");
        else if (answer === "sent" && tap === 2 && dataOf(state) === unloaded)
          fail("the second tap puts no data into ctx.state. refresh must return what widget.load(ctx) returns");
        const when = ", at tap " + tap + " on refresh" + (answer === "blank" ? " with an empty answer" : "");
        look = draw(state, when, tap === 2 ? undefined : look);
      }
      for (const { action, args } of v.hasFaults ? [] : look.taps.values())
        await v.runAction(action, args, state, "medium").then((armed) => v.runAction(action, args, armed, "medium")).catch((error) => fail("action " + action + ": " + error.message + ". While byTap is set, only refresh can read"));
    } catch (error) {
      fail(error.message + ". The first call of load() must go through read(), and on null load() must return");
    }
    if (v.hasFaults)
      break;
  }
  Object.assign(gate, saved);
  runtime.storage = storage;
}
const OVER = /^(tree|List) has \d+/;
function roomIn(tree) {
  const size = (node) => node.children.reduce((sum, child) => sum + size(child), 1);
  let outside = size(tree), perRow = 0;
  walk(tree, (node) => {
    if (node.type !== "List")
      return;
    const sizes = rows(node).map(size);
    outside -= sizes.reduce((sum, one) => sum + one, 0);
    perRow += Math.max(0, ...sizes) + 1;
  });
  return { outside, fit: perRow ? Math.min(MAX_ROWS, Math.floor((MAX_NODES - outside) / perRow)) : 0 };
}
export async function drawLongLists(v) {
  const { input } = v;
  if (input.replies === undefined || !v.runtime.info.hasLoad || input.light || input.mayBeDataOnly)
    return;
  if (v.state === null || v.report.faults.some((fault) => OVER.test(fault.text)))
    return;
  const label = " with long lists in place of those of replies.json", why = ". The person can have many more items than the sample, and then the iPhone refuses the widget or drops rows. ", end = '. Compute totals before that cut, but "Archive all 5" counts only the rows of the List. Leave replies.json as it is';
  let runtime, loaded;
  for (const most of [MAX_NODES, MAX_ROWS + 5]) {
    runtime = new Runtime(input.code, { ...v.runtime.options, long: new LongLists(most) });
    try {
      loaded = await runtime.run("load", "", null, input.state ?? null, v.context("medium"));
      break;
    } catch (error) {
      const limit = /state is over \d+ KB|at most \d+ (calls|requests|groups)( of \d+)? in one (run|load\(\))/.exec(error.message);
      if (limit && (limit[1] || input.connector || most < MAX_NODES))
        return v.report.add("load", limit[0] + why + (limit[1] ? "Cap the items or the pages before these calls" : "Keep only the first items in load()") + end, {
          state: label
        });
    }
  }
  if (loaded === undefined)
    return;
  const states = new Map([[loaded, ""]]), until = Date.now() + 5000;
  for (const [action, offers] of v.offers)
    for (const { args } of offers) {
      if (Date.now() > until)
        break;
      const state = await runtime.run("action", action, args, loaded, v.context("medium")).catch(() => loaded);
      if (!states.has(state))
        states.set(state, ", after " + action);
    }
  const treesOf = (state, family) => {
    try {
      return runtime.timeline(state, v.context(family), true).map((entry) => entry.tree);
    } catch {
      return [];
    }
  };
  const over = [];
  for (const family of v.families) {
    const before = Math.max(0, ...treesOf(v.state, family).map((tree) => roomIn(tree).outside));
    for (const [state, tap] of states)
      for (const tree of treesOf(state, family)) {
        const line = lint(tree, v.actions).findLast((text) => OVER.test(text)), { outside, fit } = roomIn(tree);
        if (line)
          over.push({ family, line, tap, fit: outside > before + MAX_ROWS ? 0 : fit });
      }
  }
  if (!over.length)
    return;
  const { line, tap, fit } = over.reduce((a, b) => b.fit < a.fit ? b : a);
  v.report.add("render", line + why + (fit > 0 ? "The rows of all pages count. Cap the items in load(), and in each action that loads or adds some, so that a List has " + fit + " rows at most, dividers too, the same for each family" + (fit < MAX_ROWS ? " (more fit if a row has fewer nodes)" : "") : "In load(), cap all that is drawn 1 time for each item, also outside a List") + end, { state: label + tap, families: v.families.filter((family) => over.some((one) => one.family === family)) });
}
export async function checkGoogleResults(v) {
  const { runtime, input } = v, { gate, info, storage } = runtime;
  if (!gate?.isGoogle || !info.hasLoad || input.light || input.mayBeDataOnly || v.hasFaults)
    return;
  const saved = { storage, console: [...runtime.console] }, draws = runtime.draws();
  const load = () => {
    runtime.setDraws(draws);
    runtime.storage = new Map(input.feed ? [["data", input.data]] : []);
    return v.runLoad().catch((error) => error);
  };
  v.frozen = Date.now();
  if (!(await load() instanceof Error)) {
    await drawListLeftOut(v, gate, load);
    if (gate.noSubjects.size)
      await checkSubjects(v, gate, load);
  }
  v.frozen = undefined;
  runtime.setDraws(draws);
  Object.assign(runtime, saved);
}
const noTimes = (state) => String(state).replace(/\d{10,}|[\d:.]{8,}Z/g, "");
async function drawListLeftOut(v, gate, load) {
  const calls = gate.lists.map((key) => key.split(" ")[0]);
  for (const at of calls.length > 1 ? [...calls.keys(), undefined] : calls.keys()) {
    gate.nothing = { at, leavesOut: false };
    const empty = await load();
    if (empty instanceof Error)
      continue;
    gate.nothing.leavesOut = true;
    const state = await load(), tools = [...new Set(at === undefined ? calls : [calls[at]])], label = " with " + tools.map((tool) => 'no "' + GOOGLE_LISTS[tool] + '" from ' + tool).join(" and ");
    if (state instanceof Error)
      v.report.add("load", state.message + ". With nothing there, " + tools.map((tool) => tool + (tool === "list_events" ? ' sends only "timeZone" and its other keys' : " sends {}")).join(", and ") + ". The person would see a failed load. Take that result for an empty list, and still throw for each other shape", { state: label });
    else if (noTimes(state) !== noTimes(empty))
      render(v, state, label);
    if (v.hasFaults)
      break;
  }
  gate.nothing = null;
}
async function checkSubjects(v, gate, load) {
  const before = noTimes(await load());
  gate.cutsSubjects = true;
  const cut = noTimes(await load());
  gate.cutsSubjects = false;
  if (cut !== before && noTimes(await load()) === before)
    v.report.add("load", [...gate.noSubjects].join(" or ") + ' with METADATA_ONLY gives no subject, snippet or body, but the code takes these from the sample. Take METADATA_ONLY out of that call, or save the real result of that input in replies.json, under "tool {the input}"');
}
export async function drawOffline(v) {
  if (v.input.connector || !v.runtime.loadCalls.has("fetch") || v.input.light || v.hasFaults)
    return;
  await drawFailedLoad(v, (isOffline) => {
    v.runtime.isOffline = isOffline;
  });
}
function checkWhenOld(v, fresh, gap, oldAfter, noon) {
  const drawn = (state, family, ms, onlyFirst) => {
    v.moveClock(noon + ms);
    try {
      return v.runtime.timeline(state, v.context(family), onlyFirst).map((entry) => ({
        ms: Number(entry.date) - v.frozen - noon,
        picture: JSON.stringify(entry.tree, (_, node) => node?.props?.hidden === true ? undefined : node)
      }));
    } catch {
      return [];
    }
  };
  const young = (family, ms) => drawn(v.ageless, family, ms, true)[0]?.picture, signs = /\b(old|stale|outdated)\b/i.test(v.input.data) ? /"style":"relative"/g : /"style":"relative"|\b(old|stale|outdated)\b/gi, ages = (picture) => picture.match(signs)?.length ?? 0;
  const showsAge = (family, entry) => ages(entry.picture) > Math.max(...[drawn(fresh, family, 0, true)[0]?.picture, young(family, entry.ms)].map((picture) => ages(picture ?? entry.picture))), isEarly = (family) => drawn(fresh, family, (gap + 70) * 60000, true).some((entry) => showsAge(family, entry));
  const hasEarlyEntry = (family) => {
    const byClock = new Set(drawn(v.ageless, family, 0).map((entry) => entry.ms));
    return drawn(fresh, family, 0).some((entry) => entry.ms < DAY - 60000 && !byClock.has(entry.ms) && showsAge(family, entry));
  };
  const isUnseen = (family) => {
    if (v.input.updates.some((row) => row.every < LEAST_STEP))
      return false;
    const entries = drawn(fresh, family, oldAfter - 2 * FEED_RELOAD * 60000).filter((entry) => entry.ms <= Math.max(oldAfter, DAY) + DAY);
    return entries.length > 0 && entries.every((entry) => entry.picture === young(family, entry.ms));
  };
  const rule = "Data is old " + oldAfter / 3600000 + ' hours after its "at" (2 times the longest wait between runs, plus 1 hour): let render() show the age from then on (>=)', ahead = ", and give `timeline` 1 entry for it " + Math.max(oldAfter, DAY) / 3600000 + ' hours after "at"';
  for (const [test, line] of [
    [isEarly, "render() says too soon that the data is old. " + rule + '. If the person asked to always see the age, show `Text({ date, style: "relative" })` from the start'],
    [hasEarlyEntry, "an entry of `timeline` says too soon that the data is old. " + rule + ahead + ", not sooner: iOS shows an entry with no check for new data, so good data would look old"],
    [isUnseen, "if iOS runs no code for days, old data goes on looking new. " + rule + ahead]
  ]) {
    const families = v.families.filter(test);
    if (families.length)
      v.report.add("updates", line, { id: "routine", families });
  }
}
export async function drawFedStates(v) {
  const { feed, data, light, updates } = v.input, { runtime } = v, { storage } = runtime;
  if (!feed || typeof data !== "string" || light || v.hasFaults)
    return;
  const routine = (updates ?? []).find((row) => row.kind === "routine"), gap = cronOf(routine?.cron).gap ?? 1440, value = JSON.parse(data);
  for (const [text, label] of [
    [undefined, " with no data.json yet"],
    [JSON.stringify(emptied(value)), " with the data.json of a run that found nothing"]
  ]) {
    if (text === undefined)
      storage.delete("data");
    else
      storage.set("data", text);
    render(v, await v.load(label), label);
  }
  if (!routine)
    return storage.set("data", data);
  const growing = Object.entries(routine.most ?? {}).filter(([key, n]) => Array.isArray(value[key]) && value[key].length && value[key].length < n);
  if (growing.length) {
    const label = ' with as many items as "most" allows', lists = growing.map(([key, n]) => [key, repeated(value[key], n)]);
    let full = data;
    for (let more = 1;lists.some(([key, list]) => value[key].length + more <= list.length); more++) {
      const text = JSON.stringify({ ...value, ...Object.fromEntries(lists.map(([key, list]) => [key, list.slice(0, value[key].length + more)])) });
      if (Buffer.byteLength(text) > DATA_LIMIT)
        break;
      full = text;
    }
    storage.set("data", full);
    render(v, await v.load(label), label);
  }
  v.frozen = Date.now();
  const oldAfter = (2 * gap + 60) * 60000, before = new Map(storage), stamped = (ms) => JSON.stringify({ ...value, at: new Date(v.frozen + ms).toISOString().slice(0, 19) + "Z" });
  const stateOf = async (ms) => {
    const { failedFetches, celsiusFor, unanswered } = runtime, saved = { storage, failedFetches: [...failedFetches], console: [...runtime.console], celsiusFor, unanswered }, draws = runtime.draws();
    runtime.storage = new Map(before).set("data", stamped(ms));
    try {
      const state = await v.runLoad();
      for (const family of v.families)
        runtime.timeline(state, v.context(family), true);
      return state;
    } catch {
      return;
    } finally {
      Object.assign(runtime, saved);
      runtime.setDraws(draws);
    }
  };
  storage.set("data", data);
  v.moveClock(oldAfter);
  const since = Math.round(v.ahead / 3600000) + " hours after the last run", label = " " + since, old = await v.load(label);
  render(v, old, label);
  storage.set("data", stamped(oldAfter));
  const young = v.hasFaults ? null : await v.load(label + ", with new data");
  const treeOf = (state, family) => JSON.stringify(v.timeline(state, family)[0]?.tree ?? null);
  const same = v.hasFaults || !runtime.loadCalls.has("data") ? [] : v.families.filter((family) => treeOf(old, family) === treeOf(young, family));
  storage.set("data", data);
  if (runtime.info.hasLoad && !v.hasFaults) {
    const noon = new Date(v.frozen).setHours(36, 0, 0, 500) - v.frozen;
    v.moveClock(noon);
    const fresh = isNewFed(v.input) && gap <= 7 * 1440 && !same.length ? await stateOf(noon) : undefined;
    v.ageless = await stateOf(noon + 45 * DAY + 7 * 3600000);
    if (fresh !== undefined && v.ageless !== undefined)
      checkWhenOld(v, fresh, gap, oldAfter, noon);
  }
  v.moveClock(0);
  v.frozen = undefined;
  if (same.length) {
    v.report.add("updates", since + ', 2 runs missed, the widget looks as it would with data of that hour. A run can fail, and the person must not take old words for new: show the day or the time of the "at" of the data, or, from that hour on, its age (`Text({ date: Date.parse(d.at), style: "relative" })` in the meta line)', { id: "routine", families: same });
  }
}

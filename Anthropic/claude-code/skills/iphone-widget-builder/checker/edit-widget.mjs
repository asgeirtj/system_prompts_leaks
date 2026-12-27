import fs from "node:fs";
import path from "node:path";
import { Fault } from "./fault.mjs";
import { LIMITED, NOT_LISTED } from "./host-fetch.mjs";
import { walk } from "./node.mjs";
import * as painted from "./painted.mjs";
import { tapOf } from "./render.mjs";
import { Runtime } from "./runtime.mjs";
import { SETS, TITLES } from "./setting-titles.mjs";
import { Validation } from "./validation.mjs";
import { isObject, quote } from "./values.mjs";
const FIELDS = {
  list: ["choices"],
  toggle: [],
  text: [],
  number: ["min", "max", "step"],
  date: [],
  slider: ["min", "max", "step"]
};
const FALLBACKS = ["text", "number", "date", "amount", "enabled", "option"];
const CLOCK_TIMES = ["time", "dayStart", "dayEnd", "resetTime", "reminderTime", "arriveBy"];
const TRY_TIME = 15000;
const dayIn = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const isDay = (text) => /^\d{4}-\d\d-\d\d$/.test(text) && new Date(text).toJSON()?.startsWith(text);
const fault = (text) => new Fault("code", text + ". See texts/settings.md", { head: "settings" });
function problemOf(given, taken) {
  if (!isObject(given) || !Object.hasOwn(FIELDS, given.type))
    return "its type is one of " + Object.keys(FIELDS).join(", ");
  const { type, title, choices, min, max } = given, unknown = Object.keys(given).find((name) => !["title", "type", "default", "reload", "hidden", ...FIELDS[type]].includes(name));
  if (unknown)
    return "a " + type + " has no field " + quote(unknown, 24);
  if (typeof title !== "string" || !title.trim() || title.length > 24)
    return "its title has 1 to 24 characters";
  if (FIELDS[type].includes("min") && !(Number.isFinite(min) && Number.isFinite(max) && min < max))
    return "it needs min and a larger max";
  if (type === "list" && !(choices?.length > 1 && JSON.stringify(choices) === JSON.stringify(taken?.choices ?? choices) && typeof choices[0] === "string"))
    return "its choices are 2 to 50 different texts";
  if (!taken)
    return "its key has up to 24 letters and digits, the first a small letter";
  if (!Object.hasOwn(TITLES, taken.key))
    return "checker/setting-titles.mjs has no such key";
  const [, fixedType, on] = TITLES[taken.key];
  if (type !== fixedType)
    return "this key is a " + fixedType;
  if (type === "toggle" && !taken.isHidden && given.default !== !!on)
    return "this toggle has default: " + !!on;
  if (taken.isHidden && !taken.reload)
    return "a hidden setting keeps reload: true. Delete one that never had it";
  if (type === "slider" && !taken.isHidden)
    return Math.abs(given.default - taken.defaultValue) < 0.000000001 ? undefined : "a slider starts in the middle, so its default is " + taken.defaultValue;
  if (FIELDS[type].includes("min") && !(Number.isFinite(given.default) && given.default >= min && given.default <= max))
    return "its default is a number from min to max";
  if (type === "date" && given.default !== null && !isDay(given.default))
    return 'its default is "YYYY-MM-DD" or null';
  if (given.default !== taken.defaultValue)
    return "it needs a default that is one of its values";
}
function setProblems(keys) {
  const fit = ([, most, all]) => Math.min(most, keys.filter((key) => all.split(" ").includes(key)).length), best = [...SETS].sort((a, b) => fit(b) - fit(a)).slice(0, 3);
  if (fit(best[0]) === keys.length)
    return [];
  return ["no set shows these keys together. The closest: " + best.map(([, most, all]) => "up to " + most + " of " + all).join("; ")];
}
const usualValues = (s) => ({
  list: s.choices.filter((choice) => choice !== s.defaultValue).sort((a, b) => b.length - a.length),
  toggle: [true, false],
  text: CLOCK_TIMES.includes(s.key) ? ["7:30 pm", "19:30", "7"] : /^[A-Z\d]{2,5}$/.test(s.defaultValue) ? ["WXYZ"] : ["Rio de Janeiro", "Oslo"],
  date: [dayIn(300), dayIn(0), dayIn(-40)]
})[s.type] ?? [s.max, s.min];
const oddValues = (s) => ({ text: ['東京 "&?/%(', "word ".repeat(20).trim()], number: s.step ? [] : [s.min + (s.max - s.min) / 7.3] })[s.type] ?? [];
function looseReplies({ replies, connector }) {
  if (!isObject(replies))
    return replies;
  const starts = (key) => connector ? [key.split(" ")[0]] : [...key.matchAll(/[/?&=]/g)].slice(2).map((m) => key.slice(0, m.index + 1) + "*");
  return { ...Object.fromEntries(Object.keys(replies).reverse().flatMap((key) => starts(key).map((start) => [start, replies[key]]))), ...replies };
}
const beforeEachCall = (statement) => "for (const owner of [widget, widget.actions ?? {}, widget.lockScreen ?? {}]) for (const [name, f] of Object.entries(owner))" + " if (typeof f === 'function') owner[name] = function (ctx) { if (ctx?.settings) { " + statement + " } return f.apply(this, arguments); };";
const NOTE_READS = "globalThis.__reads = new Set();" + beforeEachCall("ctx.settings = new Proxy(ctx.settings, { get: (all, key) => (__reads.add(String(key)), all[key]) });");
async function play({ input, runtime: { options } }, settings, now, setup = NOTE_READS) {
  const { code, connector } = input, runtime = new Runtime(code, { ...options, replies: looseReplies(input), hasState: false }), v = Object.assign(new Validation({ ...input, state: undefined, settings }, runtime), { frozen: now }), reads = () => JSON.parse(runtime.evaluate("JSON.stringify([...(globalThis.__reads ?? [])])", "host.js")), trace = [], taps = new Map, result = {};
  runtime.evaluate(setup, "host.js");
  runtime.refusal = (asked) => void trace.push(asked);
  let state = null;
  try {
    if (runtime.info.hasLoad)
      state = await v.runLoad();
  } catch (error) {
    v.loadError = result.loadError = error.message;
    if (error.message.startsWith("ReferenceError"))
      result.error = error.message;
  }
  Object.assign(result, { loadReads: reads(), state: JSON.parse(state ?? "{}") });
  const draw = (state) => {
    for (const family of new Set([...v.families, ...runtime.info.layouts])) {
      const entries = runtime.timeline(state, { ...v.context(family), family });
      trace.push(entries);
      walk(entries[0].tree, (node) => {
        const tap = tapOf(node, v.actions), wrong = node.type === "Text" && /\b(NaN|undefined|Infinity|Invalid Date)\b/.exec(JSON.stringify(node));
        if (tap && !taps.has(tap.action))
          taps.set(tap.action, { ...tap, family });
        if (wrong)
          throw new Error(family + ' shows "' + wrong[0] + '"');
      });
    }
  };
  try {
    draw(state);
    if (!result.loadError && !connector)
      for (const tap of [...taps.values()])
        draw(await v.runAction(tap.action, tap.args, state, tap.family));
  } catch (error) {
    if (!runtime.failedFetches.length)
      result.error = error.message;
  }
  result.error ??= runtime.failedFetches.find((line) => line.includes(NOT_LISTED) || line.includes("): " + LIMITED));
  return { ...result, reads: reads(), trace: JSON.stringify([trace, [...runtime.replies.keys()]]) };
}
export async function checkSettings(v, validate) {
  if (v.input.light)
    return;
  const { report, runtime } = v, declared = JSON.parse(runtime.evaluate('JSON.stringify(widget.settings ?? {}) ?? "{}"', "host.js")), given = Object.entries(declared), { settings } = runtime.info, shown = settings.filter((s) => !s.isHidden);
  if (!given.some(([, one]) => Object.hasOwn(FIELDS, one?.type)) && !/\bctx\.settings\b/.test(v.input.code))
    return;
  const problems = !isObject(declared) || given.length > 6 ? ["widget.settings is an object with 6 entries at most"] : given.flatMap(([key, one]) => [problemOf(one, settings.find((s) => s.key === key)) ?? []].flat().map((text) => quote(key, 30) + ": " + text));
  if (new Set(shown.map((s) => s.title)).size < shown.length)
    problems.push("2 settings have the same title");
  if (!problems.length)
    problems.push(...setProblems(shown.map((s) => s.key)));
  if (problems.length)
    return void report.faults.unshift(...problems.map(fault));
  if (!settings.length || report.faults.some((one) => !one.isSoft && !one.isBug))
    return;
  const input = { ...v.input, replies: looseReplies(v.input) }, now = Date.now(), first = await play(v, {}, now), older = await play(v, {}, now, beforeEachCall("delete ctx.settings;")), plays = [first];
  if (older.error !== first.error || older.loadError !== first.loadError)
    problems.push("it fails with no ctx.settings, as in an older app: read each value by settingsOf(ctx)");
  const idle = [];
  for (const s of shown) {
    const tries = [];
    for (const value of [...usualValues(s), ...oddValues(s)])
      if (tries.length < 2 || Date.now() - now < TRY_TIME)
        tries.push({ value, ...await play(v, { [s.key]: value }, now) });
    const failed = tries.find((one) => one.error && one.error !== first.error), unloaded = first.loadError ? [] : tries.filter((one) => one.loadError);
    if (failed)
      problems.push("with " + s.key + " = " + quote(String(failed.value), 30) + ": " + failed.error);
    else if (s.defaultValue === "" && unloaded.length === tries.length)
      problems.push("load() fails with each typed " + s.key + ": " + tries[0].loadError);
    else if (unloaded.length)
      report.notes.push("with " + s.key + " = " + quote(String(unloaded[0].value), 30) + " load() failed: " + quote(unloaded[0].loadError, 120) + ". Mend it, unless the cause is that the reply on file is for another value");
    if (tries.every((one) => one.trace === first.trace))
      idle.push(s);
    plays.push(...tries);
  }
  const hasTask = input.updates?.some((row) => row.kind === "routine");
  if (settings.some((s) => s.reload)) {
    const [listed, initial] = JSON.parse(runtime.evaluate("JSON.stringify([widget.perSettings, widget.initialState])", "host.js")), written = new Set(plays.flatMap(({ state }) => Object.keys(state).filter((key) => JSON.stringify(state[key]) !== JSON.stringify(initial?.[key]))));
    if (!Array.isArray(listed) || [...written].some((key) => !listed.includes(key)))
      problems.push("widget.perSettings lists each key that load() writes: " + [...written].slice(0, 20).map((key) => quote(key, 24)).join(", ") + ". The person's own data stands in other keys");
    else if (plays.some(({ state }) => Buffer.byteLength(JSON.stringify(listed.map((key) => state[key]))) > 8192))
      problems.push("the keys in perSettings hold over 8 KB: keep only what is drawn");
  }
  if (hasTask && shown.some((s) => s.reload))
    problems.push("a scheduled task gets no settings, so none has reload: follow A SCHEDULED TASK");
  for (const s of shown) {
    const isLoaded = plays.some((one) => one.loadReads.includes(s.key));
    if (isLoaded && !s.reload)
      problems.push("load() reads " + s.key + ": give it reload: true, or read it only outside load()");
    if (s.reload && !isLoaded)
      problems.push("load() does not read " + s.key + ": take out its reload");
    if (!idle.includes(s))
      continue;
    if (!plays.some((one) => one.reads.includes(s.key)) && input.code.split(new RegExp("\\b" + s.key + "\\b")).length < 3)
      problems.push("nothing reads " + s.key + ": use it, or take it out");
    else
      report.notes.push("no value of the setting " + s.key + " changed a picture, an address or a first tap here. Keep it only if it acts with other data or later");
  }
  const unknown = plays.flatMap((one) => one.reads).find((key) => /^\w+$/.test(key) && key !== "toJSON" && !(key in declared));
  if (unknown)
    problems.push("the code reads " + quote(unknown, 30) + ", which widget.settings lacks");
  report.faults.unshift(...problems.map(fault));
  const known = new Set(report.faults.map((one) => one.keyAcrossFamilies));
  for (const end of [0, -1]) {
    const values = Object.fromEntries(shown.map((s) => [s.key, usualValues(s).at(end)])), there = await validate({ ...input, settings: values, updates: undefined, design: input.design && "sized", light: true, pictures: false });
    const bugs = there.faults.filter((one) => (one.kind === "render" || one.isBug) && !one.isWrong && !one.isMargin && !known.has(one.keyAcrossFamilies));
    report.faults.push(...bugs.slice(0, 4).map((one) => one.noted("settings", "with the settings " + JSON.stringify(values))));
  }
}
function declaredIn(code) {
  if (!/\bsettings\b/.test(code))
    return [];
  try {
    const CanvasHost = painted.isPainted(code) ? painted.CanvasHost : undefined;
    if (CanvasHost)
      code = painted.withParts(code);
    return new Runtime(code, { CanvasHost, hosts: new Set }).info.settings;
  } catch {
    return [];
  }
}
export function writeInput(folder) {
  const file = path.join(folder, "widget.json"), value = JSON.parse(fs.readFileSync(file, "utf8")), input = declaredIn(fs.readFileSync(path.join(folder, "widget.js"), "utf8")).some((s) => !s.isHidden && ["text", "number"].includes(s.type)) || undefined;
  if (!isObject(value) || value.input === input)
    return;
  fs.writeFileSync(file, JSON.stringify({ ...value, input }, null, 1) + `
`);
  console.log('note: the checker keeps "input" in widget.json up to date. Read the file again before you edit it');
}
export function settingsLine(code) {
  const titles = declaredIn(code).filter((s) => !s.isHidden).map((s) => {
    const own = s.title.replace(/[^\p{L}\p{M}\p{N} ()%°'’$€£,-]/gu, " "), shown = TITLES[s.key]?.[0] ?? own;
    return FALLBACKS.includes(s.key) && own !== shown ? shown + " (" + own + ")" : shown;
  });
  return titles.length > 0 && "- **Settings** (needs the newest Claude app): " + titles.join(", ") + ". Touch and hold the widget, then tap Edit Widget, or tell me what to set. Don't see the settings? Remove the widget from your Home Screen and add it again. If you made it before you updated the app, first ask me to update it.";
}

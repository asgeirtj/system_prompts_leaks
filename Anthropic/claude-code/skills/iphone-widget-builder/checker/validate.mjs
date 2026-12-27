import { iconLine, styleLine } from "./icons.mjs";
import { unique } from "./values.mjs";
import { TEXT_RATIO } from "./contrast.mjs";
import { LIMITED, isValidHostName } from "./host-fetch.mjs";
import { ACCESS, BUGS, FRAMES, OWN_LOOK, SPOKEN, SYSTEM_LINES } from "./limits.mjs";
import { unnamedWrites } from "./principles.mjs";
import { designAcross, wordsOn } from "./words.mjs";
import { Runtime } from "./runtime.mjs";
import { Fault, Report, eachLineOnce } from "./fault.mjs";
import { Validation } from "./validation.mjs";
import { render } from "./render.mjs";
import { checkItems, checkLeftOut, checkReach, repeatEachAction, walkEachFamily, walkFarther } from "./taps.mjs";
import { checkDataAsSeen, checkGoogleResults, drawConnectorStates, drawFedStates, drawLaterHoursAndDays, drawLongLists, drawOffline, drawUnmarkedReads } from "./states.mjs";
import { drawBackups } from "./backups.mjs";
import { playWeeksOfUse } from "./weeks.mjs";
import { checkAsks, checkPrivacyText, checkRetries, checkSteadyAddresses, checkUpdates } from "./updates-pass.mjs";
import * as painted from "./painted.mjs";
import { majors } from "./profiles.mjs";
import { SWIFT } from "./swift.mjs";
import { checkSettings } from "./edit-widget.mjs";
const DEFAULTS = {
  location: false,
  feed: false,
  prompt: "",
  design: true,
  light: false,
  days: false,
  weeks: false,
  locale: "en-US",
  profiles: [],
  pictures: false
};
const PASSES = [
  loadFirst,
  drawFirst,
  repeatEachAction,
  walkEachFamily,
  checkLeftOut,
  drawLaterHoursAndDays,
  drawConnectorStates,
  checkGoogleResults,
  drawOffline,
  drawFedStates,
  drawBeforeLoad,
  checkAsks,
  checkRetries,
  checkSteadyAddresses,
  checkUpdates,
  checkItems,
  walkFarther,
  checkReach,
  playWeeksOfUse,
  checkPrivacyText,
  drawLongLists,
  drawUnmarkedReads,
  checkDataAsSeen,
  drawBackups,
  addNotes,
  checkCanvasIsDrawn,
  checkSampleUnit,
  checkIcons,
  gatherFaults,
  (v) => checkSettings(v, validate),
  addPicturesAfterTaps
];
const PAINTED_PASSES = [
  ...PASSES.filter((pass) => ![checkItems, walkFarther, checkReach, playWeeksOfUse].includes(pass)),
  (v) => painted.drawStates(v),
  (v) => painted.checkLargeText(v)
];
export async function validate(options) {
  const input = { ...options };
  for (const [key, value] of Object.entries(DEFAULTS))
    if (input[key] === undefined)
      input[key] = value;
  const refused = faultsOfInput(input);
  if ((input.design || input.folder) && (input.hosts.some((host) => ["meme-api.com", "redd.it", "reddit-image.s3.us-east-1.amazonaws.com", "reddit.com", "redditgifts.com", "redditinc.com", "redditmedia.com", "redditspace.com", "redditstatic.com"].some((one) => host === one || host.endsWith("." + one))) || /reddit\.com(\/|%2F)[^\n]*\.(json|rss)\b(?!\()/i.test(input.code)))
    refused.push(new Fault("input", "No widget or scheduled task can use Reddit: no data and no picture, also not through a proxy or a service that passes on its posts. Tell the person so plainly, and offer another source. Take it out of widget.js and `hosts`", { head: "" }));
  if (refused.length)
    return new Report(refused);
  const { code, hosts, location, connector, replies, feed, data } = input;
  let runtime;
  try {
    const CanvasHost = painted.isPainted(code) ? painted.CanvasHost : undefined;
    runtime = new Runtime(code, { CanvasHost, hosts: new Set(connector ? [] : hosts), location, connector, replies, feed, hasState: !!input.state, data: feed ? data : undefined });
  } catch (error) {
    return new Report([new Fault("script", error.message, { head: "script" })]);
  }
  const usesClaude = runtime.asksClaude || /\/\/(www\.)?claude\.(ai|com)\b/i.test(code) || feed && (hosts.length || connector);
  if (runtime.canvas && usesClaude && runtime.info.settings?.some((s) => !s.isHidden && ["text", "number"].includes(s.type)))
    return new Report([new Fault("code", "a painted widget with claude.ask or a Link to Claude, or with feed beside a host or a connector, has no text or number setting. Follow texts/two-ways.md: write a new one as a constant, and ask before you take out one that their widget has. If it does not need the Canvas, or that claude.ask, Link, feed, host or connector, keep the setting and take that code out, also from comments", { head: "settings" })]);
  if (input.light && !input.days)
    runtime.evaluate("delete widget.timeline;", "host.js");
  const v = new Validation(input, runtime);
  for (const pass of runtime.canvas ? PAINTED_PASSES : PASSES)
    await pass(v);
  return v.report;
}
function faultsOfInput({ code, hosts, location, connector }) {
  const whole = (kind, line) => new Fault(kind, line, { head: "" });
  if (Buffer.byteLength(code) > SWIFT.Limits.codeBytes)
    return [whole("code", "code is over " + SWIFT.Limits.codeBytes / 1024 + " KB")];
  if (hosts.length > 8)
    return [whole("input", "at most 8 hosts")];
  const faults = hosts.filter((host) => !isValidHostName(host)).map((host) => whole("input", "each host must be a plain public host name such as api.example.com: '" + host + "' is not"));
  if (connector && location)
    faults.push(whole("input", "a widget has a connector or the location, not the two"));
  if (painted.isPainted(code) && /\.lettering\s*\(/.test(code))
    faults.push(whole("code", 'write c.lettering?.(...), with "?.": an older app has no such function'));
  if (/fahrenheit/i.test(code) && !code.includes("units.temperature")) {
    faults.push(new Fault("code", 'the code has Fahrenheit and does not read `ctx.units.temperature`. That is what the person set in iOS, and the region in `ctx.locale` does not tell it. Use it with no setting for units, and for the "Automatic" option of such a setting', { head: "units" }));
  }
  return faults;
}
async function loadFirst(v) {
  v.runtime.answer = v.input.answer;
  const loaded = await v.load("");
  v.report.loadAsks = v.runtime.loadCalls.has("ask");
  v.state = v.input.state ?? loaded;
  if (v.runtime.gate)
    v.report.loadTools = [...v.runtime.gate.calledInLoad].sort();
}
function drawFirst(v) {
  v.first = render(v, v.state, "");
}
function checkIcons({ input, report, iconsDrawn }) {
  if (input.light)
    return;
  const drawn = [...iconsDrawn.values()];
  for (const line of [iconLine(drawn.map((op) => op.name), input.code), styleLine(drawn)])
    if (line)
      report.add("code", line, { head: "icons" });
}
function drawBeforeLoad(v) {
  const { light, replies, feed, connector } = v.input;
  if (v.runtime.canvas && !light && (replies !== undefined || feed || connector))
    render(v, null, " with no load() yet, for its web page");
}
function checkCanvasIsDrawn(v) {
  if (v.runtime.canvas && !v.runtime.canvas.isDrawn && !v.input.light && !v.hasFaults)
    v.report.add("code", "no picture has a Canvas. Take the unused Canvas code out, also from comments", { head: "widget.js" });
}
function checkSampleUnit({ input, report, runtime }) {
  if (input.light || !runtime.celsiusFor)
    return;
  report.add("code", "the code asks " + runtime.celsiusFor.slice(0, 90) + ' for temperature_unit=fahrenheit, and the reply on file reads as Celsius. If its temperatures are Celsius, turn each into Fahrenheit. Add a field with "°F"', { head: "replies.json" });
}
function addNotes(v) {
  const { notes } = v.report;
  if (v.input.hosts.includes("upload.wikimedia.org"))
    notes.push("ask Wikimedia for a thumbnail 120, 250, 330, 500, 960 or 1280 px wide (640 and 1024 fail), or for the original if it is narrower (JPEG or PNG only). It refuses many new pictures within seconds: show 1 or 2 at a time");
  for (const line of [...v.runtime.replacedFetches].slice(0, 3))
    notes.push(line + ". A later request worked, so only an older app refuses the widget for this. If this request always fails, take it out of the code");
  if ([...v.runtime.replies.values()].some((reply) => reply.extraBlocks))
    notes.push("a site sends over 512 KB, which an older app refuses. Say in step 7, also after such a refusal, that this widget needs the newest Claude app");
  if (v.runtime.paintingMs > 1500)
    notes.push("painting took long, so only some of the taps and later days were drawn");
  if (v.faintCount > 0)
    notes.push(v.faintCount + " texts or symbols had less than " + TEXT_RATIO.toFixed(1) + " to 1 against what is behind them. The runtime draws them stronger");
  if (v.unsureLetters.size > 0)
    notes.push("the check has no exact widths for letters such as " + [...v.unsureLetters].slice(0, 3).join(" ") + ". On the iPhone a text with them can be wider or narrower, so give it more room than it needs here, or a minScale");
}
const firstOf = (list, most, rank) => (list.length > most ? [...list].sort((a, b) => rank(a) - rank(b)) : list).slice(0, most);
function gatherFaults(v) {
  const { report, runtime, sizes } = v, { profiles } = v.input;
  const onlyOn = (fault, versions) => versions.size && versions.size < profiles.length ? fault.noted("ios", "on some versions of iOS") : fault;
  report.faults.push(...v.defects.map((d) => onlyOn(d.fault, d.versions)));
  if (profiles.length)
    report.notes.push("layout worked out at " + sizes.map((s) => Math.trunc(s.width) + "x" + Math.trunc(s.height)).join(", ") + ", as iOS " + majors(profiles) + " lays it out");
  const writes = Object.entries(v.first?.trees ?? {}).flatMap(([family, tree]) => unnamedWrites(runtime.canvas ? painted.visiblePart(tree) : tree, runtime.gate?.writers ?? new Set, family).map((line) => ({ ...line, family })));
  const weak = (runtime.canvas ? [...v.weak.filter((item) => SPOKEN.has(item.id)), ...writes] : [...v.weak, ...writes, ...designAcross(v.facts)]).filter((item) => !(v.input.keepsFrame && FRAMES.has(item.id)) && !(SYSTEM_LINES.has(item.id) && (!v.input.newLook || v.input.newLook.ownLook === true && OWN_LOOK.has(item.id))));
  const rank = (id) => BUGS.has(id) ? 0 : SPOKEN.has(id) ? 1 : ACCESS.has(id) ? 2 : FRAMES.has(id) || SYSTEM_LINES.has(id) ? 3 : 4;
  const looks = firstOf(unique(weak.map((item) => item.id)), 8, rank).map((id) => {
    const alike = weak.filter((item) => item.id === id).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), versions = new Set(alike.map((item) => item.ios).filter((ios) => ios !== undefined));
    const families = v.families.filter((family) => alike.some((item) => item.family === family));
    const fault = onlyOn(new Fault(BUGS.has(id) ? "broken" : "design", alike[0].text, {
      id,
      families: families.length ? families : unique(alike.map((item) => item.family))
    }), versions);
    return new Set(alike.map((item) => item.text)).size > 1 ? fault.noted("family", "in " + alike[0].family) : fault;
  });
  for (const line of runtime.failedFetches.slice(0, 3))
    report.add("fetch", v.input.connector ? line.slice(0, line.lastIndexOf("): ") + 3) + "a widget with a connector has no fetch()" : line + (line.includes("): " + LIMITED) || line.includes("): the action does not read") ? "" : ". With the defaults and the listed options, each request must work"), { head: "" });
  const warnings = runtime.console.filter((line) => line.startsWith("error:") || line.startsWith("warn:"));
  if (warnings.length)
    report.notes.push("console: " + warnings.slice(0, 5).join(" | "));
  report.faults = [...firstOf(eachLineOnce(report.faults), 12, (fault) => fault.isSoft || runtime.canvas && painted.isAdvice(fault) ? 1 : 0), ...looks];
}
function addPicturesAfterTaps(v) {
  const shown = [...v.laterBy.values()].filter((state) => v.families.every((family) => state[family]) && Object.values(state).some((f) => f.isOther)).at(-1);
  if (!shown)
    return;
  v.report.laterWords = [];
  for (const family of v.families) {
    const after = shown[family];
    if (!v.runtime.canvas || family === "small" || family === "medium")
      v.addPicture(after.styled, after.size, "light", { later: true });
    v.report.laterWords.push({ family, label: after.label.trim(), rows: wordsOn(after.m) });
  }
  for (const size of v.lockScreen) {
    const after = shown[size.family];
    if (after)
      v.addPicture(after.styled, after.size ?? size, "light", { later: true });
  }
  if (shown.control)
    v.report.laterWords.push({ family: "control", label: shown.control.label, rows: shown.control.rows });
}

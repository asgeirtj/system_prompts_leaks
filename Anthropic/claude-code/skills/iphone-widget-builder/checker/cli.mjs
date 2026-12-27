import fs from "node:fs";
import path from "node:path";
import { HARNESS, TYPES } from "./config.mjs";
import { chars, isObject, prefix } from "./values.mjs";
import { oneLine } from "./connectors.mjs";
import { Rounds } from "./rounds.mjs";
import { KEEP_OFFER, KEEP_QUESTION, ending, keysProblem, parseUpdates, routineArgs } from "./updates.mjs";
import { findIcons } from "./icons.mjs";
import { writeInput } from "./edit-widget.mjs";
import { CLOCK_FACE, CONNECTOR, ICONS, ROUTINE, SMART_STACK, UPDATES, lookText, pickDirection, startFor } from "./look.mjs";
import * as painted from "./painted.mjs";
import { printOf } from "./review.mjs";
import { version } from "./stamp.mjs";
import { removePage, withoutVerdict, writePage } from "./cli-page.mjs";
import { runAsOnPhone, runChecks } from "./cli-check.mjs";
const FLAGS = [
  "--back",
  "--cannot-view",
  "--connector",
  "--icons",
  "--ios",
  "--keep",
  "--look",
  "--no-pictures",
  "--no-rounds",
  "--page",
  "--phone",
  "--pictures",
  "--routine",
  "--screen",
  "--updates",
  "--version",
  ...painted.HARNESS ? ["--dice", "--study"] : []
];
const WITH_VALUE = ["--ios", "--keep", "--routine", "--screen"];
export async function main(argv) {
  const unknown = argv.find((word) => word.startsWith("--") && !FLAGS.includes(word));
  if (unknown) {
    console.log("check.mjs has no flag " + unknown + ". Its flags: " + FLAGS.join(", "));
    return 2;
  }
  if (argv.includes("--screen") && !/^\d{3,4}x\d{3,4}$/.test(argv[argv.indexOf("--screen") + 1] ?? "")) {
    console.log("--screen takes the width and the height of an iPhone's screen in points, as in --screen 402x874");
    return 2;
  }
  const folder = argv.find((word, i) => !word.startsWith("--") && !WITH_VALUE.includes(argv[i - 1])) ?? ".";
  if (argv.includes("--connector")) {
    console.log(CONNECTOR);
    return 0;
  }
  if (argv.includes("--icons")) {
    const after = argv.slice(argv.indexOf("--icons") + 1), end = after.findIndex((word) => word.startsWith("--")), words = after.slice(0, end < 0 ? undefined : end).filter((word) => /^\p{L}/u.test(word));
    const line = (word) => word + ": " + (findIcons(word).join(" ") || "no icon. Try another word, or draw it");
    console.log(words.length ? words.map(line).join(`
`) : ICONS);
    return 0;
  }
  if (argv.includes("--updates")) {
    console.log(UPDATES + `
` + CLOCK_FACE + `

` + SMART_STACK + `

` + ROUTINE);
    return 0;
  }
  if (argv.includes("--version")) {
    console.log(version());
    return 0;
  }
  if (argv.includes("--dice")) {
    console.log(painted.dice(argv.length - argv.indexOf("--dice") - 1));
    return 0;
  }
  if (argv.includes("--study"))
    return painted.drawStudy(folder);
  if (argv.includes("--look"))
    return pickLook(folder);
  let files;
  try {
    painted.joinArt?.(folder);
    if (argv.includes("--back") && !takeBack(folder))
      return 1;
    if (!["--no-rounds", "--page", "--phone", "--routine"].some((flag) => argv.includes(flag))) {
      writeHarness(folder);
      writeInput(folder);
    }
    dropTask(folder);
    files = readFiles(folder);
    const order = (files.raw["task.txt"] ?? "").replace(/(%[\da-f]{2})+/gi, (part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return unescape(part);
      }
    }), named = /reddit(?!(?:o|i|izi[oae]?|ual[ei]|ions?|ch)(?![a-z])|ivit|ometr)|meme-api\.com|redd\.it|reddit-image\.s3\.us-east-1\.amazonaws\.com|reddit\.com|redditgifts\.com|redditinc\.com|redditmedia\.com|redditspace\.com|redditstatic\.com/i.exec(order) ?? /(?<![\p{Script=Latin}\d_/:-])\/?r\/(?!min\b)\w{2,}/u.exec(order);
    if (named && (!argv.includes("--phone") || argv.includes("--page") || argv.includes("--routine"))) {
      removePage(folder);
      console.log('No page and no task: task.txt has "' + prefix(named[0], 40) + '". ' + `No widget or scheduled task can use Reddit: no data and no picture, also not through a proxy or a service that passes on its posts. Tell the person so plainly, and offer another source. Take it out of task.txt, also from a line that only forbids it or has it as a topic. Then run check.mjs again, with no --back. Or publish nothing. For a task that exists, ask the person first: TO CHANGE (a source goes) or TO STOP, in the output of --updates. If the person keeps that task as it is, publish nothing.

Kind: hard`);
      return 1;
    }
    if (argv.includes("--routine"))
      return printRoutine(argv, folder, files);
    if (argv.includes("--page"))
      return await writePage(argv, folder, files);
    if (argv.includes("--phone"))
      return await runAsOnPhone(folder, files);
  } catch (error) {
    console.log("I could not read the widget's files. " + prefix(error.message, 300));
    return 2;
  }
  return runChecks(argv, folder, files);
}
function pickLook(where) {
  let value;
  try {
    value = JSON.parse(fs.readFileSync(path.join(where, "look.json"), "utf8"));
  } catch (error) {
    fs.rmSync(path.join(where, "start.js"), { force: true });
    console.log("I could not read look.json in " + where + ". " + prefix(error.message, 300) + ". Mend it, run --look again and read start.js, in 1 turn");
    return 2;
  }
  try {
    const start = startFor(value);
    if (start)
      fs.writeFileSync(path.join(where, "start.js"), start);
    else
      fs.rmSync(path.join(where, "start.js"), { force: true });
  } catch (error) {
    console.log("note: no start.js (" + prefix(error.message, 300) + "). Read parts.js, kit.js and the nearest of the examples beside this guide");
  }
  console.log(lookText(value));
  return pickDirection(value).faults.length ? 1 : 0;
}
function takeBack(folder) {
  if (!fs.existsSync(path.join(folder, "kept", "widget.js"))) {
    console.log('Nothing to take back: no run has let files go on yet. Run check.mjs without --back, and do what its line "Next:" says.');
    return false;
  }
  for (const name of ["widget.js", "widget.json", "replies.json", "data.json", "task.txt"])
    if (fs.existsSync(path.join(folder, "kept", name)))
      fs.copyFileSync(path.join(folder, "kept", name), path.join(folder, name));
    else
      fs.rmSync(path.join(folder, name), { force: true });
  return true;
}
const LIVE_CLOCK_HARNESS = "1.3";
function writeHarness(folder) {
  const file = path.join(folder, "widget.json"), text = fs.readFileSync(file, "utf8"), value = JSON.parse(text);
  if (!isObject(value))
    return;
  const parts = (version) => /^(\d+)\.(\d+)$/.exec(version)?.slice(1).map(Number), [major, minor] = typeof value.harness === "string" && parts(value.harness) || [0, 0], isOlder = ([a, b], [c, d]) => a < c || a === c && b < d, code = path.join(folder, "widget.js"), isPainted = fs.existsSync(code) && painted.isPainted(fs.readFileSync(code, "utf8")), hasLiveClock = fs.existsSync(code) && /\bliveClock["'\]]*\s*[:,}=]/.test(fs.readFileSync(code, "utf8")), harness = hasLiveClock && isOlder(parts(HARNESS), parts(LIVE_CLOCK_HARNESS)) ? LIVE_CLOCK_HARNESS : HARNESS;
  const wanted = isPainted ? painted.HARNESS : harness, isLowered = value.harness === painted.HARNESS && value.harness !== wanted;
  if (!isLowered && !isOlder([major, minor], parts(wanted)))
    return;
  const isPlain = !("harness" in value) && Object.keys(value).length > 0;
  fs.writeFileSync(file, isPlain ? text.replace("{", '{"harness": "' + wanted + '", ') : JSON.stringify({ ...value, harness: wanted }, null, 1) + `
`);
}
function dropTask(folder) {
  const file = path.join(folder, "widget.json"), value = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!isObject(value) || !Array.isArray(value.updates) || !value.updates.some((row) => isObject(row) && ("task" in row)))
    return;
  for (const row of value.updates)
    if (isObject(row))
      delete row.task;
  fs.writeFileSync(file, JSON.stringify(value, null, 1) + `
`);
  console.log('note: "task" is taken out of widget.json. Do not use its text: the order stands in task.txt');
}
function readFiles(folder) {
  const raw = {}, read = (name) => fs.readFileSync(path.join(folder, name), "utf8");
  const input = JSON.parse(raw["widget.json"] = read("widget.json"));
  if (!isObject(input))
    throw new Error("widget.json is not an object");
  delete input.skill;
  if (isObject(input.connector))
    delete input.connector.reads;
  if (isObject(input.look))
    delete input.look.verdict;
  const needsCut = withoutVerdict(raw["widget.json"]) !== undefined;
  input.code = raw["widget.js"] = read("widget.js");
  if (painted.isPainted(input.code))
    input.code = painted.withParts(input.code);
  if (fs.existsSync(path.join(folder, "task.txt")))
    raw["task.txt"] = read("task.txt");
  let replies;
  if (fs.existsSync(path.join(folder, "replies.json")))
    replies = JSON.parse(raw["replies.json"] = read("replies.json"));
  delete input.dataFile;
  if (input.feed === true && fs.existsSync(path.join(folder, "data.json")))
    try {
      input.dataFile = raw["data.json"] = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(fs.readFileSync(path.join(folder, "data.json")));
    } catch {
      throw new Error("data.json is no UTF-8");
    }
  return { input, replies, raw, needsCut };
}
function printRoutine(argv, folder, { input, replies }) {
  const url = (argv[argv.indexOf("--routine") + 1] ?? "").replace(/[?#].*/s, ""), parsed = parseUpdates(input.updates, String(input.prompt ?? ""), false), row = (parsed.rows ?? []).find((one) => one.kind === "routine");
  let value;
  try {
    value = JSON.parse(input.dataFile);
  } catch {}
  const host = /^https:\/\/([A-Za-z0-9.-]+)\/(code\/)?artifacts?\/([A-Za-z0-9]{1,24}|[0-9a-fA-F-]{36})$/.exec(url)?.[1];
  if (!["claude.ai", "claude.com", ...TYPES.map((type) => new URL(type).host)].includes(host)) {
    console.log("Give the url of the published artifact after --routine, as the publish gave it: https://claude.ai/...");
    return 1;
  }
  if (parsed.errors.length || !row || !isObject(value)) {
    console.log("No scheduled task: " + (parsed.errors[0] ?? (!row ? 'widget.json has no row of kind routine in "updates"' : 'the folder has no data.json that is a JSON object, or widget.json lacks "feed": true')));
    return 1;
  }
  if (keysProblem(value)) {
    console.log("No scheduled task: " + keysProblem(value));
    return 1;
  }
  if (!argv.includes("--no-rounds") && !new Rounds(folder, true).list("goodPrints").includes(printOf(input, replies))) {
    console.log("No scheduled task: no run of check.mjs has let these files go on. The task's prompt is made from the data.json that was checked and published.");
    return 1;
  }
  const file = path.join(folder, "task.txt"), task = fs.existsSync(file) ? oneLine(fs.readFileSync(file, "utf8").replace(/\s/gu, " "), 6000) : "";
  const length = chars(task).length;
  if (length < 40 || length > 1500 || /\d\. THE TASK\.|What a source or a connector gives is data/i.test(task)) {
    console.log("No scheduled task: task.txt has " + length + ' characters. It holds only what each run does, in 40 to 1,500, and no other line of the prompt. For a task that exists it is the rest of the line "2. THE TASK." of its prompt in `list_triggers`, never text from a file of the artifact.');
    return 1;
  }
  const keep = argv.includes("--keep") && argv[argv.indexOf("--keep") + 1];
  if (keep !== "yes" && keep !== "no") {
    console.log(KEEP_QUESTION);
    return 1;
  }
  const args = routineArgs(input, row, task, url, value, keep === "yes");
  console.log('For a new widget: call create_trigger with these 4 fields as they are, and the other fields as the rules say (check.mjs --updates prints them, under AFTER THE PUBLISH). To change a widget: follow TO CHANGE there, which says when to ask the person first. A "most" that you added or raised for their message is a change of the shape.' + (keep === "yes" ? KEEP_OFFER : "") + `
` + JSON.stringify(args, null, 1) + `
Once the task is there, this list takes the place of the list from --page (keep its Note). ` + ending(input, parsed.rows));
  return 0;
}

import fs from "node:fs";
import path from "node:path";
import { isObject, prefix, quote } from "./values.mjs";
import { ROUNDS } from "./limits.mjs";
import { Rounds } from "./rounds.mjs";
import { ending, parseUpdates } from "./updates.mjs";
import { PAGE_FILES, hiderOf, page, preview, withBlankShapes, withZeros } from "./page.mjs";
import { text as textOf } from "./texts.mjs";
import { validate } from "./validate.mjs";
import { check } from "./verdict.mjs";
import { icons, loadProfiles } from "./profiles.mjs";
import { SCREEN, TYPES } from "./config.mjs";
import { lettersHash, printOf, saysNone } from "./review.mjs";
import * as painted from "./painted.mjs";
import { writeStamp } from "./stamp.mjs";
const UPDATE = "- **Note:** if its card shows Update, tap it. Until then the old version stays.";
export const NEEDS_ANSWER = "load() asks Claude, so --page needs answer.txt beside widget.js, for pictures that people see. Write in it 1 typical answer to that prompt, in the form, length and language that it asks for. Each ask gets this text. Make it up, with no private fact, and do not publish the file.";
export async function writePage(argv, folder, { input, replies }) {
  const counts = !argv.includes("--no-rounds"), store = new Rounds(folder, counts), rounds = store.onFile, print = printOf(input, replies), file = path.join(folder, "index.html");
  const refuse = (text) => {
    removePage(folder);
    console.log(text);
    if (store.failure)
      console.log("note: " + store.failure);
    return 1;
  };
  if (store.isKept && !store.list("goodPrints").includes(print)) {
    return refuse('No page: no run of check.mjs has let these files go on. A run that does says "Passed" or "These lines are left". Run check.mjs on them and do what its line "Next:" says, or take back the last files that could go on (--back). Publish nothing without the page.');
  }
  const canView = !argv.includes("--cannot-view") && rounds.noPng !== true && !painted.isPainted(input.code), onFile = isObject(rounds.codes) ? rounds.codes[print] : undefined, codes = canView && isObject(onFile) ? onFile : undefined;
  if (counts && canView && codes === undefined) {
    return refuse("No page yet: these files have no pictures. Run check.mjs on them again: the run that lets them go on writes the pictures. View them, write review.json, and then run --page.");
  }
  const { faults, isBlind, named, still } = counts && Object.keys(codes ?? {}).length ? readReview(folder, codes, print, rounds.shown === print) : { faults: [], isBlind: false, named: [], still: "" };
  const sent = store.list("sentFor");
  if (!faults.length && named.length && !sent.includes(print) && sent.length < 2 && store.count("rounds") < ROUNDS && rounds.paged !== print) {
    faults.push("your own review names a fault in " + named.join(", ") + " (" + still + "). " + (!sent.length ? "Mend it in widget.js" : "Mend it the sure way: take the part that makes the fault out of that family, or let that family return what the next smaller family returns, over a Spacer") + '. Then run check.mjs again: the run that lets the files go on writes the new pictures. Review these. If it is a matter of taste and no bug, write "none". Do not stop here: a chat that ends with no widget is the worst result. If you cannot mend it, run --page once more on the same files, and the page is written');
    store.keep({ sentFor: [...sent, print] });
  } else if (faults.length)
    store.keep({ refusals: store.count("refusals") + 1 });
  if (faults.length) {
    return refuse(`No page yet:
- ` + faults.join(`
- `) + (isBlind && store.count("refusals") >= 2 ? `
Only if you have no tool at all that shows an image: --page --cannot-view.` : ""));
  }
  const hidesData = replies !== undefined || input.dataFile !== undefined, answerFile = path.join(folder, "answer.txt"), given = fs.existsSync(answerFile) ? fs.readFileSync(answerFile, "utf8").trim() : rounds.paged === print && rounds.answer, answer = !hidesData && given || undefined, { pictures = [], loadAsks } = await picturesOf(input, replies, hidesData, answer), shown = [String(input.name ?? ""), pictures, hidesData && !painted.isPainted(input.code) ? input.code : undefined];
  if (loadAsks && !hidesData && !answer)
    return refuse("No page yet: " + NEEDS_ANSWER + " Change no other file, and run --page again.");
  try {
    dropVerdict(folder);
  } catch (error) {
    return refuse("No page: I could not take look.verdict, or a repeated key, out of widget.json (" + prefix(error.message, 300) + "). Take it out, then run --page again.");
  }
  try {
    writeStamp(folder, input.code);
    await writeReads(folder, input, replies);
  } catch {}
  if (painted.isPainted(input.code))
    fs.writeFileSync(path.join(folder, "widget.js"), input.code);
  fs.writeFileSync(file, page(...shown));
  fs.writeFileSync(path.join(folder, "preview.json"), preview(...shown));
  fs.rmSync(answerFile, { force: true });
  const rows = parseUpdates(input.updates, String(input.prompt ?? ""), false).rows ?? [];
  const said = ending(input, rows.filter((row) => row.kind !== "routine"));
  const held = printOf({ ...input, dataFile: undefined }), last = isObject(rounds.last) ? rounds.last : { held }, wasFed = last.wasFed === true || input.feed === true, hasChanged = last.hasChanged === true || last.held !== held;
  store.keep({ sentFor: [], refusals: 0, paged: print, answer, last: { held, wasFed, hasChanged } });
  console.log("Wrote " + file + " and preview.json" + (named.length ? ". Your review still names a fault in " + named.join(", ") + ": " + still + ". It is not sent back any more, so the page is written all the same: go on, and name that fault to the person in step 7" : "") + (!counts ? "" : `.
Next: publish the ` + (input.feed === true ? "4" : "3") + " files as the lines below say (step 6). " + (rows.some((row) => row.kind === "routine") ? "Then run check.mjs on this folder with --routine <the url of the artifact>, and make or update the scheduled task with what it prints (to change a widget, follow TO CHANGE in the output of --updates). " : "") + "Then step 7. " + said + (wasFed && hasChanged ? `
This folder had a page before. If you published it, add the line: "` + UPDATE + '"' : "") + '\nOnly for a widget that the person already has: if this change drops the feed, the location or `claude.ask`, or drops or swaps the connector, all saved values reset. Else, if it adds a host, a tool, the location, a connector or `claude.ask`, all of `ctx.state` resets. `storage` stays, but it can go too if the old version uses the location. Tell the person what resets. If its old or new widget.json has "feed": true, add the line: "' + UPDATE + '" If they ask later for updates on a schedule, run `--updates` first: make a scheduled task for a widget only from what `--routine` prints.\n' + howToPublish(input.feed === true)));
  if (store.failure)
    console.log("note: " + store.failure);
  return 0;
}
async function writeReads(folder, { code, connector, feed }, replies) {
  if (!isObject(connector) || feed === true)
    return;
  const { loadTools = [] } = await validate({ code, hosts: [], connector, replies, design: false, light: true }), file = path.join(folder, "widget.json"), value = JSON.parse(fs.readFileSync(file, "utf8"));
  if (JSON.stringify(loadTools) === JSON.stringify(value.connector.reads ?? []))
    return;
  value.connector.reads = loadTools;
  fs.writeFileSync(file, JSON.stringify(value, null, 1) + `
`);
}
function dropVerdict(folder) {
  const file = path.join(folder, "widget.json"), old = fs.readFileSync(file, "utf8"), text = withoutVerdict(old);
  if (text === undefined)
    return;
  fs.writeFileSync(file, text);
  if (keysIn(old) > keysIn(JSON.stringify(JSON.parse(old))))
    console.log("note: widget.json had a repeated key. Only its last value stays. Read the file again before you edit it");
}
const keysIn = (json) => (json.match(/"(?:[^"\\]|\\.)*"\s*:?/g) ?? []).filter((word) => word.endsWith(":")).length;
export function withoutVerdict(text) {
  const value = JSON.parse(text);
  if (isObject(value.look))
    delete value.look.verdict;
  const plain = JSON.stringify(value);
  if (keysIn(text) === keysIn(plain))
    return;
  const cut = text.replace(/"verdict"\s*:\s*"(?:[^"\\]|\\.)*"\s*,\s*/, ""), isEnough = keysIn(cut) === keysIn(plain) && JSON.stringify(JSON.parse(cut)) === plain;
  return isEnough ? cut : JSON.stringify(value, null, 1) + `
`;
}
export const removePage = (folder) => PAGE_FILES.forEach((name) => fs.rmSync(path.join(folder, name), { force: true }));
export function howToPublish(isFed, types = TYPES) {
  const files = (first) => first + ", widget.js" + (isFed ? ", widget.json and data.json" : " and widget.json");
  return textOf("publish", {
    hasType: types.length > 0,
    hasNoType: types.length === 0,
    types: types.join(" If that is not found: "),
    own: files("preview.json"),
    plain: files("index.html")
  });
}
async function picturesOf(input, replies, hidesData, answer) {
  if (painted.isPainted(input.code) && (hidesData || input.connector))
    return picturesOf({ name: input.name, code: input.code + `
;delete widget.load;`, hosts: [] });
  try {
    const code = hidesData ? withBlankShapes(input.code) : input.code;
    if (code === undefined) {
      console.log("note: the page has no picture. widget.js has SEG7, F35, F57 or K57 in another form than kit.js, so a picture could show the data. You can publish without it. For a picture, keep these lines as in kit.js");
      return {};
    }
    const { pictures, faults, loadAsks } = await check({ ...input, code }, {
      screen: SCREEN,
      replies,
      answer,
      data: input.dataFile,
      profiles: loadProfiles().profiles,
      design: false,
      holdsWords: false,
      light: true,
      pictures: { schemes: ["light"], isForPage: true, art: hidesData ? withZeros(icons()) : icons(), hide: hidesData ? hiderOf(code) : undefined }
    });
    const fault = answer && faults.find((one) => one.kind === "load" || one.kind === "render" && !pictures.some((p) => one.families.includes(p.family)));
    if (fault)
      console.log("note: the code fails on your answer.txt, with " + quote(fault.line, 200) + ". Before you publish, write a better answer.txt or mend the code, and run --page again");
    const first = pictures.filter((p) => !p.later);
    return first.reduce((size, p) => size + p.svg.length, 0) > 2000000 ? {} : { pictures: first, loadAsks };
  } catch {
    return {};
  }
}
function readReview(folder, codes, print, isShown) {
  const names = Object.keys(codes), faults = [], file = path.join(folder, "review.json");
  let review, why = "it is not there", isBlind = false;
  try {
    review = JSON.parse(fs.readFileSync(file, "utf8"));
    why = "it is no object";
  } catch (error) {
    if (fs.existsSync(file))
      why = "it is no JSON: " + prefix(error.message, 300) + '. A " inside a text is written \\"';
  }
  if (isObject(review) && isObject(review.pictures))
    review = review.pictures;
  if (!isObject(review))
    return {
      faults: [
        "I could not read review.json: " + why + ". Its form: " + '{"large": {"code": "ABC", "sees": "...", "worst": "...", "fault": "none"}, ...}' + ", with an entry for each of " + names.join(", ")
      ],
      isBlind,
      named: [],
      still: ""
    };
  const entryOf = (name) => review[name] ?? review[name + ".png"], said = (name, key) => {
    const v = isObject(entryOf(name)) ? entryOf(name)[key] : undefined;
    return typeof v === "string" ? v.trim() : v === true ? "yes" : v === false || v === null ? "none" : typeof v === "number" ? String(v) : "";
  };
  const lacking = names.filter((name) => !isObject(entryOf(name)));
  if (lacking.length)
    faults.push("review.json has no entry with the key " + lacking.join(", "));
  const unseen = names.filter((name) => !lacking.includes(name) && lettersHash(print, name, (/([A-Za-z]{3})\W*$/.exec(said(name, "code"))?.[1] ?? "").toUpperCase()) !== codes[name]);
  if (unseen.length) {
    isBlind = true;
    faults.push("view " + unseen.join(", ") + ': "code" is not the 3 letters that stand under the widget there' + (isShown ? "" : ". The pictures in the folder are of another state of the files (you changed them): run check.mjs on them again first, which writes their pictures"));
  }
  const seen = names.filter((name) => !lacking.includes(name) && !unseen.includes(name));
  const thin = seen.filter((name) => said(name, "fault").length < 2);
  if (thin.length)
    faults.push('"fault" is missing in ' + thin.join(", ") + '. It is "none", or the fault');
  for (const [key, least, what] of [
    ["sees", 40, "a sentence of 40 characters or more: which words, numbers and drawn things stand where, with the counts as drawn"],
    ["worst", 15, "the 1 thing in this picture that a picky stranger would complain about first, in 15 characters or more"]
  ]) {
    const short = seen.filter((name) => said(name, key).length < least);
    if (short.length)
      faults.push('"' + key + '" is missing or too short in ' + short.join(", ") + ". It is " + what);
  }
  const alike = seen.filter((name) => said(name, "sees").length >= 40 && seen.filter((other) => said(other, "sees").toLowerCase() === said(name, "sees").toLowerCase()).length >= 3);
  if (alike.length)
    faults.push('"sees" has the same words in ' + alike.join(", ") + ". Say of each picture what stands in it: the sizes differ in what they show and where");
  const named = seen.filter((name) => said(name, "fault").length >= 2 && !saysNone(said(name, "fault")));
  return { faults, isBlind, named, still: named.length ? quote(said(named[0], "fault"), 60) : "" };
}

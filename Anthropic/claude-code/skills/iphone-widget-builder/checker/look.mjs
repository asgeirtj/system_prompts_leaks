import fs from "node:fs";
import path from "node:path";
import { M, MARGINS, marginsFor } from "../layout.mjs";
import { ROOT, skillFile } from "./root.mjs";
import { text } from "./texts.mjs";
import { isObject, plain } from "./values.mjs";
import { REFERENCE } from "./sizes.mjs";
import { color } from "./contrast.mjs";
import { DESIGN, LINE_LIMITS } from "./design-layout.mjs";
import { SYSTEM } from "./system.mjs";
import { ASKS_FIRST } from "./config.mjs";
import { Gate } from "./connectors.mjs";
import { ASK_TRIES, FACE_PARTS, FACE_REACH, FACE_RELOAD, FEED_RELOAD, LEAST_POLL, LEAST_STEP } from "./updates.mjs";
export const EDGES = text("edges");
const CRAFT = text("craft");
const THEME = text("theme");
const TYPE_AND_GRID = text("system", {
  words: SYSTEM.words.join(", "),
  numbers: SYSTEM.numbers.join(", "),
  margin: SYSTEM.margin
});
const SPARKS = text("sparks");
const DATA_SHAPES = text("data-shapes");
const STATES = text("states");
const PICTURE = text("picture");
export const ICONS = text("icons");
const DIRECTIONS = text("directions");
const TOOLKIT = text("toolkit");
const REFUSED = text("refused");
const EXAMPLES = text("examples");
const DATES = text("dates");
const DOSES = text("doses");
const LIMITS = text("limits");
const SITES = text("sites");
const hashOf = (words) => {
  let hash = 2166136261;
  for (const c of words)
    hash = Math.imul(hash ^ c.codePointAt(0), 16777619) >>> 0;
  return Math.imul(hash ^ hash >>> 15, 2654435761) >>> 0;
};
const drawn = (list, seed, n, isFirst = () => false) => list.map((entry, i) => [isFirst(entry) ? -1 : hashOf(seed + "." + i), entry]).sort((a, b) => a[0] - b[0]).slice(0, n).map(([, entry]) => entry);
function toneOf(idea) {
  const c = color((/#[0-9a-f]{6}\b/i.exec(idea.ground) ?? ["#3070F0"])[0], "light"), high = Math.max(c.r, c.g, c.b), low = Math.min(c.r, c.g, c.b), l = (high + low) / 2, s = high === low ? 0 : (high - low) / (1 - Math.abs(2 * l - 1));
  const isMuddy = high - low > 0.08 && l >= 0.12 && l <= 0.8 && (high < 0.6 || high < 0.8 && s < 0.5), isCream = l > 0.85 && c.r > c.b + 0.03 && c.r - c.b < 0.17;
  return {
    isWhite: l > 0.88 && high - low < 0.13,
    isWarm: c.r > 0.8 && c.g > 0.45 && c.b < 0.5 && c.r - c.b > 0.4,
    isDull: isMuddy || isCream
  };
}
const STATIONERY = /\b(ledger|index card|memo|clipboard|legal pad|letterhead|planner|sheet|tray|notebook|notepad|chalk)\b/i;
const PALETTES = skillFile("texts/palettes.json", JSON.parse), INKS = ["ground", "well", "ink", "gray", "accent", "muted"];
const MOVES = [
  "LARGE ICON: the Icon of the subject, fill or duotone, font 64 to 100 in medium and larger (44 in small), in the accent or the well color, alone in its third of the widget",
  "SPLIT: the well color fills a third or a half from edge to edge (a side in medium, the top or bottom in small and large), the hero on it, words 16 from the seam",
  "EDGE CHART: the history or the level as 1 filled area or thick bars that run from edge to edge along the bottom, a third to a half of the height, the words over it",
  "RING: 1 thick ring or arc, as tall as the room, the value in its middle, the words beside it",
  "FIELD: the days, items or units as an even field of large dots or tiles that fills half of the widget",
  "TILES: 2 to 6 equal boxes fill the widget, each with its name and value, the one that matters now in the accent",
  "LINE: 1 line of time or route across the width or down the side, the items as dots on it",
  "RAIL: a narrow column at the left holds the day or the count under its label, the items stand at the right",
  "TILE ROWS: a title line, then rows that each start with an icon tile and end with a quiet button or a value",
  "CARD: an Icon of 28 or more and the hero at the top, what comes next at the bottom left, the main button at the bottom right"
];
const FACES = ["default", "default", "rounded"];
const SAID = ["body", "holds", "detail", "ground", "type", "rows"], said = (value) => typeof value === "string" ? value : value === undefined ? "" : JSON.stringify(value);
const FIXES_LOOK = /#[0-9a-f]{3,8}\b|\b(?:dark|light|bright|night|black|white|gr[ae]y|red|orange|yellow|green|blue|purple|violet|pink|brown|beige|cream|ivory|sand|navy|teal|mint|lime|olive|cyan|turquoise|indigo|magenta|lavender|maroon|burgundy|coral|peach|gold|golden|silver|charcoal|neon|pastel|monochrome|paper|oled|amoled|space|midnight|minimal\w*|colou?r\w*|retro|vintage|like an?|looks? like|style)\b|[^\p{ASCII}\p{P}]/iu;
const ASKS_FOR_MANNER = /\b(?:retro|vintage|like an?|looks? like|(?<!\b(?:clean|simple|plain|flat|calm|sleek|elegant|professional|modern|dark|light|minimal\w*)[ -])style|mid-?century|neon|led|lcd|pixel\w*|8-?bit|arcade|flaps?|board|scoreboard|comic|paper|wood\w*|glass|metal|glossy|3d|skeuo\w*|ticket|stamp|terminal|serif|handmade)\b/iu;
const mayAskForManner = (asked) => ASKS_FOR_MANNER.test(asked) || /[^\P{L}\p{ASCII}]/u.test(asked);
const fixesLook = (asked) => FIXES_LOOK.test(asked) || ASKS_FOR_MANNER.test(asked);
export function pickDirection(value) {
  if (!isObject(value))
    return { faults: ['look.json is not an object: {"level", "ideas": [...]}'] };
  const ideas = (Array.isArray(value.ideas) ? value.ideas : []).filter((idea) => isObject(idea) && typeof idea.name === "string").slice(0, 5).map((idea) => ({ ...idea, ...Object.fromEntries(SAID.map((key) => [key, said(idea[key])])) }));
  if (ideas.length < 2)
    return { faults: ['"ideas" needs 4 ideas, each with a "name"'] };
  const level = [1, 2, 3, 4, 5].find((n) => String(n) === said(value.level)) ?? 3, isFree = !fixesLook(said(value.asked)), isOffice = value.use === "office", hasTheme = level > 1 && value.theme === true, seed = hashOf(ideas.map((idea) => idea.name).join("|")), fitOf = (idea) => Number(/\d/.exec(said(idea.fit))?.[0] ?? 3);
  const calm = ideas.find((idea) => idea.calm === true), bold = ideas.filter((idea) => idea !== calm), best = Math.max(...bold.map(fitOf)), pool = bold.filter((idea) => fitOf(idea) >= best - 1);
  const lots = pool.map((idea) => {
    const tone = toneOf(idea);
    let lot = (fitOf(idea) === best ? 1.5 : 1) * (idea === ideas[0] && !hasTheme ? 0.7 : 1);
    if (isFree && STATIONERY.test(idea.name))
      lot *= 0.15;
    if (isFree && tone.isWhite)
      lot *= 0.4;
    if (isFree && tone.isWarm && !hasTheme)
      lot *= isOffice ? 0.3 : 0.6;
    return lot;
  });
  let left = seed % 100003 / 100003 * lots.reduce((a, b) => a + b, 0);
  const calmShare = hasTheme && isFree ? 0 : level === 1 ? 0.4 : isOffice ? 0.2 : 0.1, isCalm = calm && ((seed >>> 9) % 1000 / 1000 < calmShare || best <= 2), pick = isCalm ? calm : pool[lots.findIndex((lot) => (left -= lot) < 0)] ?? pool[0];
  return {
    faults: [],
    at: ideas.indexOf(pick),
    idea: { ...pick, asked: said(value.asked), ...isFree && { ground: groundFor(pick, isOffice && !hasTheme, level, seed) } },
    level,
    showsTheme: value.theme === true && pick.calm !== true
  };
}
function systemOf({ name, light, dark }) {
  const pair = (ink, at) => ink + ': {light: "' + light[at] + '", dark: "' + dark[at] + '"}';
  return name + ", `system({" + INKS.map(pair).join(", ") + "})`";
}
function groundFor(idea, isOffice, level, seed) {
  const tone = toneOf(idea);
  if (idea.calm !== true && level > 1 && (idea.own !== true || isOffice && tone.isWarm))
    return "in place of your own, this palette, unless it reads wrong for the thing or its state: " + systemOf(drawn(PALETTES, seed, 1)[0]) + ". States keep a symbol. Lay no white page, card or tiles on it";
  return tone.isDull ? "NOT dull: the same hue made fresh and clean, flat, or the bright color of the thing. Your own was " + idea.ground : idea.ground;
}
function sparksFor(value, idea) {
  const about = [said(value.core), said(value.things), idea.name, idea.body, idea.holds].join(" "), count = wordsIn({ about }, ["about"]), far = SPARKS.trim().split(`
`).map((line) => line.split(": ")).filter(([words]) => !count(words));
  return `THE LEVEL, from other subjects. So simple, and so exact a shape holds the value. Take none of them:
` + drawn(far, hashOf(about), 5).map(([, spark]) => "- " + spark).join(`
`);
}
function craftFor(value, idea) {
  const [head, ...lines] = CRAFT.trim().split(`
`), isCalm = idea.calm === true, isFixed = (line) => /^- (Body|Type|Small|Lean|To pass|Calm)/.test(line), about = [idea.name, idea.body, idea.holds, idea.detail, idea.rows].join(" ").toLowerCase(), isNamed = (line) => (line.split(":")[0].toLowerCase().match(/[a-z]{4,}/g) ?? []).some((word) => about.includes(word));
  const some = drawn(lines.filter((line) => !isFixed(line)), hashOf(about + said(value.core)), isCalm ? 3 : 5, isNamed);
  return [head, ...lines.filter((line) => isFixed(line) ? isCalm || !line.startsWith("- Calm") : some.includes(line))].join(`
`);
}
const KIT = ((source) => skillFile("texts/kit.json", JSON.parse).map(({ fn, says, words }) => [
  fn,
  fn + "(" + new RegExp("^const " + fn + " = \\((.*?)\\) =>", "m").exec(source)[1] + ")",
  says,
  words
]))(skillFile("kit.js"));
const wordsIn = (idea, keys) => {
  const said = " " + keys.map((key) => idea[key]).join(" ").toLowerCase().replace(/[^\p{L}\p{N}-]+/gu, " ") + " ";
  return (words) => words.split(" ").filter((word) => [" ", "s ", "es "].some((end) => said.includes(" " + word + end))).length;
};
function toolsFor(idea) {
  if (!ASKS_FOR_MANNER.test(idea.asked))
    return [];
  const count = wordsIn(idea, ["name", "body", "holds", "detail"]), asked = wordsIn(idea, ["asked"]);
  return KIT.map(([fn, sig, says, words]) => ({ fn, sig, says, n: 3 * asked(words) + count(words) })).filter((k) => k.n > 0).sort((a, b) => b.n - a.n).slice(0, 3);
}
export function kitFor(idea) {
  const tools = toolsFor(idea);
  return tools.length ? `TOOLS FOR THIS DIRECTION. Their code is in start.js. An offer, no duty: copy 1 as it is, if it carries the value or names the subject:
` + tools.map((k) => "  " + k.sig + ": " + k.says).join(`
`) + `
` : "";
}
function functionsOf(text) {
  const all = [];
  let notes = [];
  for (const line of text.split(`
`)) {
    const name = /^const (\w+) =/.exec(line)?.[1];
    if (name) {
      all.push({
        name,
        names: [name, ...name === name.toUpperCase() ? [...line.matchAll(/, (\w+) = /g)].map((m) => m[1]) : []],
        text: [...notes, line].join(`
`),
        code: line
      });
      notes = [];
    } else if (line.startsWith("//"))
      notes.push(line);
    else if (!line.trim())
      notes = [];
    else if (all.length) {
      all.at(-1).text += `
` + line;
      all.at(-1).code += `
` + line;
    }
  }
  return all;
}
export const CONNECTOR = text("connector", { asksFirst: ASKS_FIRST, callsInOneRun: Gate.callsInOneRun });
export const UPDATES = text("updates", { leastStep: LEAST_STEP, leastPoll: LEAST_POLL, askTries: ASK_TRIES, feedReload: FEED_RELOAD });
export const CLOCK_FACE = text("clock-face", { faceReach: FACE_REACH, faceReload: FACE_RELOAD, faceParts: FACE_PARTS });
const lead = 5 + Math.floor(Math.random() * 25);
export const ROUTINE = text("routine", { asksFirst: ASKS_FIRST, lead, minute: 60 - lead, feedReload: FEED_RELOAD, faceReload: FACE_RELOAD });
export const SMART_STACK = text("smart-stack");
const BUILDS = EXAMPLES.split(`
`).map((line) => /^  (\w+)\.js: /.exec(line)?.[1]).filter(Boolean);
const buildOf = (value) => BUILDS.find((name) => typeof value.build === "string" && new RegExp("\\b" + name + "\\b", "i").test(value.build));
export function startFor(value) {
  const { faults, idea } = pickDirection(value);
  if (faults.length)
    return;
  const beside = (name) => fs.readFileSync(path.join(ROOT, name), "utf8");
  const parts = functionsOf(beside("parts.js")), all = [...parts, ...functionsOf(beside("kit.js"))], at = (name) => parts.findIndex((f) => f.name === name), count = wordsIn(idea, ["name", "body", "holds", "detail", "rows"]), request = said(value.core) + " " + said(value.asked);
  const hasMoon = count("moon lunar luna lune mond phase crescent") || /\b(?:moon|luna|lune|mond)/i.test(request);
  const hasWeather = count("weather forecast rain snow") || /\b(?:weather|forecast|rain|snow)/i.test(request);
  const hasClock = /\b(?:clock|time ?zone|(?:current|local) time\b)/i.test(request);
  const wanted = new Set([
    "pin",
    "box",
    "dice",
    "draw",
    "line",
    "system",
    ...hasWeather ? ["skyGlyph"] : [],
    ...toolsFor(idea).flatMap((k) => [k.fn, ...(k.says.match(/\w+/g) ?? []).filter((word) => ["seg7w", "halo", "blob"].includes(word))]),
    ...parts.slice(at("DAY"), hasMoon ? undefined : at("moonPhase")).map((f) => f.name)
  ]);
  for (const name of wanted)
    for (const other of all)
      if (new RegExp('(?<![\\w"])(?<![^.]\\.)(?:' + other.names.join("|") + ')(?![\\w":])').test(all.find((f) => f.name === name).code.replace(/\/\/.*$/gm, "")))
        wanted.add(other.name);
  const build = buildOf(value), shown = (f) => build && f.name === "system" ? f.text.slice(0, f.text.indexOf(`
`)) + " Its code is in the example." : f.text;
  return (build === "digest" ? (TYPE_AND_GRID + `
` + STATES).replace(/^/gm, "// ") + `

` : "") + (hasClock ? CLOCK_FACE.replace(/^/gm, "// ") + `

` : "") + ICONS.replace(/^/gm, "// ") + `

// 1. FUNCTIONS. Copy into widget.js only those that you use, as they are, with those that they call. x, y, w, h, d, r are points from the top left. A part with x and y goes into pin(...).
` + all.filter((f) => wanted.has(f.name)).map(shown).join(`
`) + (build ? `

// 2. THE EXAMPLE for your build. Take its build and its finish (type, gaps, parts, calm), not its colors. For the very same subject keep its motif too.
` + beside(path.join("examples", build + ".js")) : `
`);
}
export function limitsCard() {
  const rooms = Object.entries(REFERENCE).map(([family, [w, h]]) => family + " " + (w - 2 * SYSTEM.margin) + " x " + (h - 2 * SYSTEM.margin)).join(", "), percent = (share) => Math.round(share * 100) + "%";
  return [
    "LIMITS. check.mjs holds each family to these numbers. Hold yours against each line as you write.",
    "- `layout: 2` is the first field of `widget`. Room in pt inside the margins: " + rooms + ". Count 0.6 x the font size for a letter, 0.7 for a digit, 0.65 for a monospaced letter, 0.7 for a capital. So a line in small holds 15 letters at font 13 and 13 letters at font 15. A line in the other families holds 38 and 33. Of its room each line leaves " + percent(MARGINS[0]) + " free, a time " + percent(MARGINS[1]) + ", a date with a time " + percent(MARGINS[3]) + " (in capitals " + percent(marginsFor("")[3]) + "). A text that can be longer has `lineLimit` with `minScale`, or a second line: it never ends in dots.",
    "- Lines of text outside a List, button labels too: " + Object.entries(LINE_LIMITS).map(([family, n]) => family + " " + n).join(", ") + " at most. Texts of one size side by side count as 1.",
    "- Small: at most " + DESIGN.pieces + " pieces (each Text, stroked Circle, Chart, Dots, Gauge, Progress, Image; not Icons, Paths, a List or the labels of controls), " + DESIGN.controls + " controls on a quarter of its area (more on a board or tiles).",
    "- A control: " + M.minimumTarget + " x " + M.minimumTarget + " or more. Buttons and boxes: " + SYSTEM.boxMargin + ", text and icons: " + SYSTEM.margin + " from the edge, also with `fullBleed`. A card within " + DESIGN.cornerWithin + ' of 2 edges: `cornerRadius: "concentric"`, and the same gap to both.',
    "- Fill: " + percent(DESIGN.fill) + " of the width and of the height. No empty side of " + percent(DESIGN.emptySide) + " of the width. In large and extraLarge no empty band of " + percent(DESIGN.emptyBand) + " of the height, in extraLarge no empty area of " + percent(DESIGN.emptyArea) + " of the room, on day 1 too."
  ].join(`
`);
}
export function lookText(value) {
  const whole = wholeLookText(value);
  return whole.length < 29900 ? whole : whole.replace(DATA_SHAPES, "DATA SHAPES. For dots, a fill in a track or a history, also read `texts/data-shapes.md` beside check.mjs, as an exception to START.");
}
function wholeLookText(value) {
  const { faults, at, idea, level, showsTheme } = pickDirection(value);
  if (faults.length)
    return `look.json is not ready. Mend it, run --look again and read start.js, in 1 turn:
- ` + faults.join(`
- `);
  const build = buildOf(value);
  return "YOUR IDEA, picked among those that fit best: " + (at + 1) + ". " + plain(idea.name) + `.
` + SAID.filter((key) => idea[key]).map((key) => "  " + key + ": " + plain(idea[key])).join(`
`) + (ASKS_FOR_MANNER.test(idea.asked) ? "" : `
  where the motif can stand, if your idea does not say it: ` + drawn(MOVES, hashOf(idea.name + said(value.core)), 2).join(". Else ")) + (level > 1 && !fixesLook(idea.asked) ? `
  face: ` + FACES[hashOf(said(value.core)) % (value.use === "office" ? 2 : FACES.length)] : "") + `
Build it all the way: a stranger who cannot read the words names the subject. If it cannot carry what the request names, bend the idea, not the content. Write "level": ` + level + ' and "style": ' + JSON.stringify(idea.name) + " into `look` in widget.json.\n" + (showsTheme ? THEME + `
` : "") + (mayAskForManner(idea.asked) ? `THEIR LOOK WINS. Where the person's words ask for another face, capitals, a material, depth or glow, build it well and add "ownLook": true to look.json. Sizes and the margin stay.
` : "") + kitFor(idea) + `
` + [
    build === "digest" ? "TYPE AND GRID and STATES stand at the top of start.js. Hold to them." : TYPE_AND_GRID,
    build === "digest" ? "" : sparksFor(value, idea),
    craftFor(value, idea),
    "START. `start.js` in the folder of the widget holds " + (build ? "the example for your build (" + build + "), " : "") + "the names of the icons, the functions for dates and counts, and those that this direction calls for. Read it, if you have not since this run. Read no other file, unless you need a function that it lacks.",
    "CALLS. If your shell tool is `bash_tool`, your reply can end after 50 tool calls, published or not. So read start.js with 1 `cat`, and put edits to the same part of a file into 1 call. After call 40 mend nothing more, unless no run has let you go on: finish step 5 (with --back if the last run did not let you go on), and publish as --page says.",
    DIRECTIONS,
    DATA_SHAPES,
    build === "digest" ? "" : SITES,
    build ? EXAMPLES.split(`
`).at(-1).replace("Take the build from it", "THE EXAMPLE. Take the build from it") : EXAMPLES,
    build === "digest" ? "" : STATES,
    level >= 4 && ASKS_FOR_MANNER.test(idea.asked) && build !== "digest" ? PICTURE : "",
    DATES,
    build === "digest" ? "" : LIMITS,
    build === "meds" || (build !== "digest" && /\b(?:medic(?!al)|(?:dose|pill|med|tablet)s?\b)/i.test(said(value.core))) ? DOSES : "",
    build === "digest" ? "" : SMART_STACK,
    ASKS_FOR_MANNER.test(idea.asked) && build !== "digest" ? TOOLKIT : "",
    REFUSED,
    limitsCard(),
    UPDATES,
    build === "digest" ? ROUTINE : ""
  ].filter(Boolean).join(`

`);
}

import fs from "node:fs";
import path from "node:path";
import { costOf, percentOfBudget, refusalOf } from "./canvas-cost.mjs";
import { decode } from "./canvas-decode.mjs";
import { CanvasHost } from "./canvas-host.mjs";
import { SLOW_MS, canvasImage, drawings, textProblems } from "./canvas.mjs";
import { walk } from "./node.mjs";
import { guidelineLines, sceneOf } from "./painted-guidelines.mjs";
import { unfitTextsOf } from "./painted-large-text.mjs";
import { measureScene } from "./painted-legibility.mjs";
import { withParts } from "./painted-parts.mjs";
import { changeLines } from "./painted-states.mjs";
import { pngOf } from "./png.mjs";
import { freeFontWidths, icons, loadProfiles } from "./profiles.mjs";
import { skillFile } from "./root.mjs";
import { Runtime } from "./runtime.mjs";
import { REFERENCE } from "./sizes.mjs";
import { asRoot } from "./styling.mjs";
import { plain, prefix, unique } from "./values.mjs";
const FRAMES = ["small", "medium", "large", "tall"];
const WITH_LARGE_TEXT = { medium: "medium with largeText", tall: "tall with largeText" };
const familyOf = (frame) => frame.split(" ")[0].replace("tall", "extraLarge");
const MOST_LOOKS = 8, MOST_LOOKS_WITH_LARGE_TEXT = 10;
const MOST_ART_BYTES = 46000;
const DAYS = ["SAMPLE", "LOW", "HIGH", "NONE"];
const FIRST_SHEET = {
  size: [1398, 1098],
  cells: [
    ["large", "SAMPLE", 12, 12, 3],
    ["large", "LOW", 1050, 12, 0.98],
    ["large", "HIGH", 1050, 373, 0.98],
    ["large", "NONE", 1050, 734, 0.98]
  ]
}, FULL_SHEET = {
  size: [1548, 1596],
  cells: [
    ["small", "SAMPLE", 12, 12, 3],
    ["medium", "SAMPLE", 510, 12, 3],
    ["large", "SAMPLE", 12, 510, 3],
    ["small", "SAMPLE", 1048, 510, 1],
    ["small", "LOW", 1214, 510, 1],
    ["small", "HIGH", 1380, 510, 1],
    ["medium", "SAMPLE", 1048, 682, 1],
    ["small", "NONE", 1396, 682, 0.9],
    ["medium", "HIGH", 1048, 854, 1],
    ["tall", "SAMPLE", 1048, 1026, 1]
  ]
}, LARGE_TEXT_SHEET = {
  size: [1548, 2162],
  cells: [
    ...FULL_SHEET.cells,
    [WITH_LARGE_TEXT.medium, "SAMPLE", 12, 1596, 2],
    [WITH_LARGE_TEXT.medium, "LOW", 708, 1596, 1],
    [WITH_LARGE_TEXT.medium, "HIGH", 708, 1768, 1],
    [WITH_LARGE_TEXT.medium, "NONE", 708, 1940, 1],
    [WITH_LARGE_TEXT.tall, "SAMPLE", 1060, 1596, 1]
  ]
};
const wrapped = (art) => skillFile("checker/painted-art.js").replace("// ART", () => art);
const hasTall = (art) => /^(\s*function tall\b|(const|let) tall\s*=)/m.test(art);
export function joinArt(folder) {
  const [art, live] = ["art.js", "live.js"].map((name) => path.join(folder, name));
  if (!fs.existsSync(live))
    return;
  if (!fs.existsSync(art) || !hasTall(fs.readFileSync(art, "utf8")))
    throw new Error("live.js has no finished art.js beside it. Wait for the painter. If widget.js has the art, edit it and remove live.js");
  fs.writeFileSync(path.join(folder, "widget.js"), wrapped(fs.readFileSync(art, "utf8")) + `
` + fs.readFileSync(live, "utf8"));
  for (const file of [art, live, path.join(folder, ".looks")])
    fs.rmSync(file, { force: true });
  console.log("note: art.js and live.js have moved into widget.js. Read it before you edit it");
}
function messageOf(error) {
  const before = skillFile("checker/painted-art.js").split("// ART")[0].split(`
`).length;
  return plain(prefix(error.message, 300)).replace(/(?<=\(line )\d+/, (line) => Math.max(line - before, 1));
}
const studyOf = (art, sample) => `var small, medium, tall;
${wrapped(art)}
const days = (() => {
${sample}
;return { ${DAYS} };
})();
widget = { layout: 2, initialState: {}, render(ctx) {
  const day = days[ctx.state.day], d = ctx.largeText ? { ...day, largeText: true } : day;
  const placeNames = places(ctx, d).map(({ name, index }) => [name, index]).join();
  return ZStack({ align: "topLeading", fullBleed: true, containerBackground: GROUND, placeNames },
    Canvas((c, w, h) => { c.save(); picture(c, w, h, d); c.restore(); front(c, w, h, d); }),
    places(ctx, d).filter(place => !place.color).map(({ name, offset, width, height }) =>
      Button({ action: name, offset }, Rectangle({ fill: "clear", width, height }))));
} };`;
function draw(runtime, frame, day) {
  const [width, height] = REFERENCE[familyOf(frame)], size = { family: familyOf(frame), width, height }, largeText = Object.values(WITH_LARGE_TEXT).includes(frame), ctx = { ...size, now: Date.now(), isPreview: false, locale: "en-US", timeZone: "UTC", units: {}, process: "app", largeText }, began = performance.now(), cpu = process.cpuUsage(), [{ tree }] = runtime.timeline(JSON.stringify({ day }), ctx, true), ms = Math.round(Math.min(performance.now() - began, process.cpuUsage(cpu).user / 1000)), boxes = [];
  let hash;
  walk(tree, ({ type, props, children }) => {
    hash ??= props.drawing;
    if (type === "Button")
      boxes.push([props.offset.x, props.offset.y, children[0].props.width, children[0].props.height].map(Number));
  });
  const drawing = drawings.get(hash), cost = costOf(decode(drawing.ops).items, drawing), refusal = refusalOf([cost]), percent = percentOfBudget(cost);
  if (day === "SAMPLE" || refusal)
    console.log(`${frame} (${day}): ${percent}% of the drawing budget, ${ms} of ${SLOW_MS} ms` + (refusal ? ". The iPhone would refuse it: " + refusal : ""));
  return { hash, boxes, refusal, scene: sceneOf(asRoot(tree, false), size, ctx.now) };
}
function cellOf({ hash, boxes }, [frame, day, left, top, scale], id) {
  const [w, h] = REFERENCE[familyOf(frame)], image = canvasImage(hash, day === "SAMPLE" && frame !== "tall" ? 3 : 1, { hasTime: true }), outlines = (scale > 1 ? [] : boxes).map(([x, y, width, height]) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="none" stroke="#f0f" stroke-dasharray="3"/>`);
  return `<g transform="translate(${left} ${top}) scale(${scale})"><clipPath id="c${id}"><rect width="${w}" height="${h}" rx="26"/></clipPath>` + `<image clip-path="url(#c${id})" width="${w}" height="${h}" href="${image}"/>${outlines.join("")}</g>`;
}
const brokenWordsOf = (drawn) => DAYS.flatMap((day) => Object.entries(drawn[day]).flatMap(([frame, { hash }]) => textProblems(drawings.get(hash)).map(([, line]) => `${frame} (${day}): ${plain(line)}`)));
const largeTextLines = (frames, kit) => Object.entries(WITH_LARGE_TEXT).flatMap(([frame, name]) => {
  if (!frames[name] || frames[name].hash === frames[frame].hash)
    return [];
  const { scene } = frames[name], unfit = unique(unfitTextsOf(scene.tree)).slice(0, 7), hasSamePlaces = scene.tree.props.placeNames === frames[frame].scene.tree.props.placeNames;
  return [
    ...unfit.length ? ["Every text is 24 pt or larger and inside the frame, ornament too: " + plain(unfit.join("; "))] : [],
    ...hasSamePlaces ? [] : ["It needs the places of " + frame + ", in the same order."],
    ...guidelineLines([measureScene(scene, kit)])
  ].map((line) => name + ": " + line);
});
function verdictOf(drawn, { mustChange, isLast, drawsLargeText }) {
  try {
    const kit = { scheme: "light", art: icons(), widthOf: freeFontWidths(), profile: loadProfiles().profiles[0], hasTime: true }, scenesOf = (day) => FRAMES.flatMap((frame) => drawn[day][frame]?.scene ?? []), lines = [
      ...unique(brokenWordsOf(drawn)).slice(0, 5),
      ...guidelineLines(scenesOf("SAMPLE").map((scene) => measureScene(scene, kit))),
      ...mustChange ? changeLines(["SAMPLE", "LOW", "HIGH"].map(scenesOf), "SAMPLE, LOW and HIGH") : [],
      ...largeTextLines(drawn.SAMPLE, kit)
    ];
    if (isLast && !drawsLargeText)
      return "Mend no more. Go on to the step with d.largeText, or answer if the facts cannot fit.";
    if (isLast)
      return "That was your last look. Mend no more: answer.";
    return lines.length ? `Measured on the picture. Mend these with your next repaint, with room to spare:
- ` + lines.join(`
- `) : "The words pass.";
  } catch (error) {
    return "The words could not be measured: " + plain(prefix(error.message, 200));
  }
}
export function drawStudy(file) {
  const beside = (name) => path.join(path.dirname(file), name);
  let art, sample, runtime;
  try {
    art = fs.readFileSync(file, "utf8");
    fs.rmSync(beside("study.png"), { force: true });
    sample = fs.readFileSync(beside("sample.js"), "utf8");
    runtime = new Runtime(withParts(studyOf(art, sample)), { CanvasHost, hosts: new Set, location: false });
  } catch (error) {
    console.log("I could not load the file after --study, and sample.js beside it. " + messageOf(error));
    return 2;
  }
  const hasAllFrames = hasTall(art) || /^\s*function small\b/m.test(art), drawsLargeText = hasAllFrames && /\blargeText\b/.test(art), frames = drawsLargeText ? [...FRAMES, ...Object.values(WITH_LARGE_TEXT)] : hasAllFrames ? FRAMES : ["large"], drawn = Object.fromEntries(DAYS.map((day) => [day, {}]));
  let hasFailed = false;
  for (const day of DAYS)
    for (const frame of frames)
      try {
        drawn[day][frame] = draw(runtime, frame, day);
      } catch (error) {
        hasFailed = true;
        console.log(`${frame} (${day}) failed: ` + messageOf(error));
      }
  const { size, cells } = drawsLargeText ? LARGE_TEXT_SHEET : hasAllFrames ? FULL_SHEET : FIRST_SHEET, body = cells.map((cell, id) => drawn[cell[1]][cell[0]] ? cellOf(drawn[cell[1]][cell[0]], cell, id) : "").join(""), png = pngOf(`<svg xmlns="http://www.w3.org/2000/svg" width="${size[0]}" height="${size[1]}"><rect width="100%" height="100%" fill="#B4B8C0"/>${body}</svg>`);
  if (png)
    fs.writeFileSync(beside("study.png"), png);
  fs.appendFileSync(beside(".looks"), ".");
  const isRefused = DAYS.some((day) => Object.values(drawn[day]).some((one) => one.refusal)), mostLooks = drawsLargeText ? MOST_LOOKS_WITH_LARGE_TEXT : MOST_LOOKS, isLast = hasAllFrames && !isRefused && fs.statSync(beside(".looks")).size >= mostLooks;
  if (Buffer.byteLength(art) > MOST_ART_BYTES)
    console.log("The file is too long to publish. Cut it to 40 KB.");
  else if (!hasFailed)
    console.log(verdictOf(drawn, { mustChange: hasAllFrames && !/\bSTILL\b/.test(sample), isLast, drawsLargeText }));
  console.log(png ? "wrote " + beside("study.png") : "This sandbox can make no picture, so contrast was not measured. Go by the lines above.");
  return hasFailed ? 1 : 0;
}

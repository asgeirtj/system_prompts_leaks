import { repaired, stronger } from "./contrast.mjs";
import { areaOf, shared } from "./paint.mjs";
import { CAP, gapOf, measureScene } from "./painted-legibility.mjs";
import { plain, quote, unique } from "./values.mjs";
const { min, max, abs, round, ceil } = Math, tenth = (n) => round(n * 10) / 10;
const FAMILIES = ["small", "medium", "large", "extraLarge", "extraWide"], AWAY = ["right", "down", "left", "up"];
const MEND_ROUNDS = 2, HELD_ROUNDS = 3;
const LEAST_LOOK = 11.5, MOST_BUSY = 0.28, LEAST_SOLID = 0.83, MOST_MARKED = 0.025, MOST_CLOSE_LINES = 4, MOST_CLOSE_COLUMNS = 3;
const RULES = {
  lettering: "Letters that you build from shapes need c.lettering?.(text, x, y, width, height), and the main value is written out",
  size: "Text is 11 pt or larger",
  margin: "Text stands 16 pt or more from the edges, and a button 11",
  contrast: "Contrast to the pixels around the letters is 4.5, and 3 from 18 pt or in bold",
  button: "A button is 44x44 or larger, 12 from its neighbor and as high, and clear of other text. A row or Link is 32 high",
  icon: "Refresh, undo and reset show an Icon or a word in their Button, not a drawn arrow",
  spacing: "Items stand further apart than the lines or words of 1 item. Show fewer if there is no room"
};
const needOf = (text) => text.size >= 17.9 || text.isBold ? 3 : 4.5, isButton = (control) => !control.isRow && !control.isArea, isOn = (text, control) => shared(text.box, control.box) > 0.8 * areaOf(text.box);
function lacksLettering({ texts, label }) {
  const number = label.match(/\d+/)?.[0], digits = texts.map((text) => text.text.replace(/\D/g, "")).join("");
  return !texts.length || !!number && !digits.includes(number) && texts.every((text) => text.size < 20 && !(text.kind === "native" && /\d/.test(text.text)));
}
const hasDigit = (text) => /\d/.test(text.text) && text.text.length > 2, isClose = (gap, a, b, share) => max(a.size, b.size) < 20 && gap > -2 && gap < share * min(a.size, b.size), isCloseUnder = (a, b) => min(a.box[2], b.box[2]) - max(a.box[0], b.box[0]) > 8 && isClose(b.box[1] - a.box[3], a, b, 0.54), isCloseAfter = (a, b) => abs(a.box[3] - b.box[3]) < 2 && isClose(b.box[0] - a.box[2], a, b, 0.5);
function longestChain(texts, follows) {
  const from = (chain) => {
    const next = texts.find((text) => !chain.includes(text) && follows(chain.at(-1), text));
    return next ? from([...chain, next]) : chain;
  };
  return texts.map((text) => from([text])).reduce((a, b) => b.length > a.length ? b : a, []);
}
function faultsOf(measured) {
  const { texts, controls, when } = measured, found = [], buttons = controls.filter(isButton), nameOf = (one) => one.text ? quote(one.text, 20) : one.action === "Link" ? "a Link" : "button " + one.action, add = (rule, one, how) => found.push({ rule, name: one ? nameOf(one) : "", how, box: one?.box });
  const margin = (one, least, slack) => one.edges.forEach((edge, i) => edge < least - slack && add("margin", one, "move " + ceil(least - edge) + " " + AWAY[i]));
  for (const text of texts) {
    if (text.size < 10.75)
      add("size", text, text.kind === "lettering" ? tenth(text.size * CAP) + " high, needs 8" : tenth(text.size) + " pt" + (text.asked > text.size + 0.2 ? " after it shrank to fit" : ""));
    margin(text, buttons.some((button) => isOn(text, button)) ? 11 : 16, max(1.5, 0.06 * text.size));
    if (text.contrast < (when ? 0.62 : 0.95) * needOf(text))
      add("contrast", text, tenth(text.contrast) + ", needs " + needOf(text));
    for (const button of buttons)
      if (gapOf(text.box, button.face) < -3 && shared(text.box, button.box) < 0.6 * areaOf(text.box) && controls.filter((one) => one.action === button.action).length < 3)
        add("button", text, "runs into " + nameOf(button));
  }
  for (const control of controls) {
    const canBeLow = control.action === "Link" || control.isRow && control.isRepeated;
    if (min(control.w, control.h) < (canBeLow ? 27.5 : 43.5))
      add("button", control, round(control.w) + "x" + round(control.h));
  }
  buttons.forEach((button, i) => {
    const isInSet = buttons.filter((other) => other.action === button.action).length > 2;
    if (!isInSet)
      margin(button, 11, 0.5);
    const hasWord = texts.some((text) => isOn(text, button) && /\p{L}{2}|\d/u.test(text.text));
    if (/^(refresh|reload|undo|reset)/i.test(button.action) && !button.hasIcon && !hasWord)
      add("icon", button, "has no Icon or word");
    for (const other of buttons.slice(0, i)) {
      const gap = gapOf(button.face, other.face);
      if (gap < 9.5 && !(isInSet && other.action === button.action))
        add("button", button, round(gap) + " from " + nameOf(other));
      const isBeside = gap < 24 && min(button.box[3], other.box[3]) - max(button.box[1], other.box[1]) > 20;
      if (isBeside && abs(button.h - other.h) > 2)
        add("button", button, round(button.h) + " high beside " + round(other.h));
    }
  });
  if (!when && (measured.family === "small" || measured.family === "medium")) {
    const lines = longestChain(texts, isCloseUnder), columns = longestChain(texts.filter(hasDigit), isCloseAfter), styles = lines.map(({ font, size, isBold }) => [font, round(size), isBold].join()), isList = styles.filter((style, i) => i > 0 && style !== styles[i - 1]).length > 2;
    if (lines.length > MOST_CLOSE_LINES && isList)
      add("spacing", lines[0], "and the " + (lines.length - 1) + " lines under it run together");
    if (columns.length > MOST_CLOSE_COLUMNS)
      add("spacing", columns[0], "and the " + (columns.length - 1) + " beside it run together");
  }
  if (!when && lacksLettering(measured))
    add("lettering", undefined, "no text shows the value");
  return found;
}
function ruleLines(all) {
  const faults = all.flatMap((measured) => faultsOf(measured).map((fault) => ({ ...fault, family: measured.family, when: measured.when })));
  return Object.keys(RULES).flatMap((rule) => {
    const own = faults.filter((fault) => fault.rule === rule), places = new Map, rows = new Map;
    for (const { family, when, name, how, box } of own) {
      if (when && own.some((first) => !first.when && first.family === family && first.box && shared(first.box, box)))
        continue;
      const place = family + (when ? " " + when : "");
      places.set(place, (places.get(place) ?? new Set).add((name + " " + how).trim()));
    }
    for (const [place, set] of places) {
      const list = [...set], shown = list.length > 6 ? [0, 1, 2, 3, 4, 5].map((i) => list[round(i * (list.length - 1) / 5)]) : list, row = shown.join("; ") + (list.length > 6 ? "; and " + (list.length - 6) + " more" : "");
      rows.set(row, [...rows.get(row) ?? [], place]);
    }
    return rows.size ? RULES[rule] + "." + [...rows].map(([row, where]) => `
    ` + where.join(", ") + ": " + plain(row)).join("") : [];
  });
}
function leastStroke({ stroke, size, font }) {
  if (stroke / size < 0.056)
    return 2.2;
  if (/didot|bodoni|snell/.test(font))
    return 1.7;
  return /palatino|baskerville|cochin|hoefler|times|georgia|serif/.test(font) ? 1.3 : 0.95;
}
function whyHard(text) {
  const { stroke, size, look, contrast, busy, kind, blur = 0, solid, marked } = text, least = leastStroke(text), weak = [stroke < least && "thin", look < LEAST_LOOK && "tiny"].filter(Boolean).join(" and "), sturdiness = stroke > 3.5 || kind === "lettering" ? 2 : stroke > 1.6 && contrast > 7 ? 1.5 : 1, isEaten = solid < LEAST_SOLID && stroke * solid < least, isClogged = size < 24 && (stroke + blur) / size > 0.19, isMarked = marked > MOST_MARKED && stroke < 2.4 && text.text.length > 2;
  return [
    weak && weak + " (this face carries from " + ceil(size * max(least / stroke, LEAST_LOOK / look)) + " pt, and has " + round(size) + ")",
    isEaten && "too thin because an effect (bevel, mask, texture) eats into its strokes",
    isClogged && "so heavy for its size that the letters close up",
    busy > MOST_BUSY * sturdiness && "tangles with the marks around it",
    stroke < 1.6 && contrast < 3.6 && "too close to its ground in tone",
    (text.isCrossed || isMarked) && "has lines or marks of the art through it"
  ].filter(Boolean).join(", ");
}
function readingLines(all) {
  const rows = all.filter(({ family, when }) => (family === "small" || family === "medium") && !when).flatMap(({ family, texts }) => {
    const found = unique(texts.filter(whyHard).map((text) => quote(text.text, 20) + " " + whyHard(text)));
    return found.length ? `
    ` + family + ": " + plain(found.slice(0, 7).join("; ")) + (found.length > 7 ? "; and more" : "") : [];
  });
  return rows.length ? ["At arm's length these are hard to read. The fix is yours." + rows.join("")] : [];
}
export const guidelineLines = (scenes) => [...readingLines(scenes), ...ruleLines(scenes)];
export const kitOf = ({ input }) => ({ ...input.pictures, profile: input.profiles[0] });
export const sceneOf = (styled, size, now, when, scheme = "light") => ({
  family: size.family,
  size: [size.width, size.height],
  tree: repaired(stronger(styled), scheme, true),
  now,
  when
});
const hasNativeText = (node) => node.type === "Text" && node.props.color !== "clear" || node.children.some(hasNativeText);
export function addScene(v, styled, size, scheme, { at, later } = {}) {
  const isDark = scheme === "dark";
  if (isDark && !hasNativeText(styled) || v.input.pictures.isForPage || !FAMILIES.includes(size.family))
    return;
  const scene = sceneOf(styled, size, Date.now() + v.ahead, at ? "at " + at : later ? "after taps" : isDark ? "in dark mode" : undefined, scheme);
  try {
    (v.report.scenes ??= []).push(measureScene(scene, { ...kitOf(v), scheme }));
  } catch {
    v.report.notes.push(size.family + " could not be measured: judge its sizes, margins and contrast by the sheet");
  }
}
export function judge({ scenes = [], stateLines = [] }, past, print, { canHold, keepsArt }) {
  if (past.guidedAfter !== past.paged)
    Object.assign(past, { guided: [], unread: [], guidedAfter: past.paged });
  const unread = readingLines(scenes), lines = [...unread, ...ruleLines(scenes), ...stateLines];
  if (!lines.length)
    return;
  past.guided = unique([...past.guided ?? [], print]);
  if (canHold && unread.length)
    past.unread = unique([...past.unread ?? [], print]);
  const holds = canHold && unread.length > 0 && past.unread.length <= HELD_ROUNDS;
  return {
    holds,
    text: `Widget guidelines, measured on the picture:
- ` + lines.join(`
- `),
    next: keepsArt ? "these lines do not stop the publish. Mend only those that your change caused, then run --page." : holds ? "it cannot be published until its words read. View the pictures, and mend ALL these lines with room to spare: all edits and the check in 1 turn." : past.guided.length > MEND_ROUNDS ? "these lines do not stop the publish. Mend no more: run --page." : "view sheet-1.png if you have not. Then mend ALL guideline lines with room to spare, and keep the art as rich: all edits and the check in 1 turn."
  };
}

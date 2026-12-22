import { bool, jsonText, quote, str, zoneOf } from "./values.mjs";
import { CONTROLS, SHAPES } from "./kinds.mjs";
import { hasControls } from "./node.mjs";
const SPEAK = new Set(["Chart", "Dots", "Gauge", "Progress"]), NOT_DRAWN = new Set(["label", "args", "id", "animation", "transition", "contentTransition", "effect"]);
const isSilent = (n) => bool(n.props.hidden) === true || bool(n.props.privacy) === true;
const labelOf = (n) => n.type === "Gauge" ? undefined : str(n.props.label) || undefined;
const isLive = (n) => n.type === "Text" && (n.props.date !== undefined || n.props.timerInterval !== undefined || zoneOf(n.props.liveClock) !== undefined);
const SIGNS = new Map([
  ["add", "+"],
  ["addbold", "+"],
  ["addsmall", "+"],
  ["plus", "+"],
  ["minus", "−"],
  ["minussmall", "−"]
]);
const signOf = (n) => n.type === "Icon" ? SIGNS.get(str(n.props.name)?.toLowerCase()) : undefined;
const some = (n, is) => !isSilent(n) && (is(n) || n.children.some((child) => some(child, is)));
function isOneElement(n) {
  if (labelOf(n) === undefined || hasControls(n))
    return false;
  if (n.type === "ZStack" || SHAPES.has(n.type))
    return true;
  return ["VStack", "HStack", "Grid"].includes(n.type) && !n.children.some((child) => some(child, (part) => part.type === "Text" || SPEAK.has(part.type) || labelOf(part) !== undefined));
}
const partsOf = (n) => isSilent(n) ? [] : isOneElement(n) ? [n] : [n, ...n.children.flatMap(partsOf)];
const said = (n) => partsOf(n).map((part, i, all) => {
  if (labelOf(part) !== undefined)
    return labelOf(part);
  if (SPEAK.has(part.type) || isLive(part))
    return jsonText(part.props);
  return /^[\p{N}\p{Sc}]/u.test(part.text ?? "") && i > 0 ? (signOf(all[i - 1]) ?? "") + part.text.trim() : part.text?.trim();
}).filter(Boolean).join(", ");
const withoutStackLabels = (n) => ({
  ...n,
  props: /Stack$|^Grid|^Group$/.test(n.type) && !isOneElement(n) ? { ...n.props, label: "" } : n.props,
  children: n.children.map(withoutStackLabels)
});
function twice(button) {
  const parts = partsOf(button).slice(1), labels = parts.filter((part) => part.type !== "Text").map((part) => labelOf(part)?.toLowerCase() ?? "");
  return parts.map((part) => part.type === "Text" ? labelOf(part) ?? part.text?.trim() ?? "" : "").find((text) => text.length > 2 && labels.some((label) => label.length > text.length && label.startsWith(text.toLowerCase())));
}
const drawing = (n, hasWords = true) => jsonText(hasWords || n.type !== "Text" ? [n.type, Object.entries(n.props).filter(([key]) => !NOT_DRAWN.has(key)), n.text ?? ""] : [n.props.background ?? null]) + "(" + n.children.map((child) => drawing(child, hasWords)).join() + ")";
const hasPrivate = (n) => bool(n.props.privacy) === true || n.children.some(hasPrivate);
const icons = (n) => isSilent(n) ? "" : (n.type === "Icon" ? str(n.props.name) + " " + str(n.props.style) + " " : "") + n.children.map(icons).join("");
function controlsOf(tree) {
  const all = new Map;
  (function visit(n) {
    if (isSilent(n))
      return;
    if (n.type !== "Button" && n.type !== "Toggle")
      return n.children.forEach(visit);
    const key = str(n.props.action) + " " + (n.props.args === undefined ? "" : jsonText(n.props.args));
    if (!all.has(key))
      all.set(key, n);
  })(tree);
  return all;
}
const isBlank = (n) => n.type === "Button" && labelOf(n) === undefined && (n.props.style ?? "plain") === "plain" && !n.props.background && !n.props.border && n.children.length > 0 && n.children.every((child) => bool(child.props.hidden) === true);
const firstBlank = (n) => bool(n.props.hidden) === true ? undefined : isBlank(n) ? n : n.children.map(firstBlank).find(Boolean);
export function invisibleButton(tree) {
  const blank = firstBlank(tree);
  if (!blank)
    return [];
  return [
    {
      id: "G31",
      text: "the button for " + quote(str(blank.props.action) ?? "", 24) + " is invisible but still takes taps: only its content is `hidden`. If it cannot act now, move `hidden` to the Button itself (it is then drawn dim). If it should take taps (an empty cell), give the Button a `label`"
    }
  ];
}
function withoutLostLabels(n, code, lost) {
  const label = isSilent(n) ? undefined : labelOf(n), isLost = label !== undefined && !['"', "'", "`"].some((mark) => code.includes(mark + label + mark));
  if (isLost)
    lost.push(label);
  return {
    ...n,
    props: isLost ? { ...n.props, label: "" } : n.props,
    children: isSilent(n) ? n.children : n.children.map((child) => withoutLostLabels(child, code, lost))
  };
}
function strip(tree) {
  const isMark = (n) => SHAPES.has(n.type) || n.type === "Icon" || n.props.background !== undefined, isRow = (n) => (n?.type === "HStack" || n?.type === "GridRow") && !isSilent(n) && !isOneElement(n), cellsOf = (row) => row.children.filter((cell) => cell.type !== "Spacer"), differ = (cells) => new Set(cells.map((cell) => drawing(cell, false))).size > 1;
  let found;
  (function visit(n) {
    if (found || isSilent(n) || isOneElement(n) || CONTROLS.has(n.type))
      return;
    n.children.forEach((row, i) => {
      if (found || !isRow(row))
        return;
      const cells = cellsOf(row), letters = cells.map((cell) => said(withoutStackLabels(cell)));
      if (cells.length < 5 || !letters.every((text) => /^\p{L}{1,2}$/u.test(text)) || some(row, (part) => CONTROLS.has(part.type)))
        return;
      const isOfMarks = (other) => isRow(other) && cellsOf(other).length === cells.length && !said(other) && some(other, isMark) && differ(cellsOf(other));
      if (cells.every((cell) => some(cell, isMark)) && differ(cells) || [n.children[i - 1], n.children[i + 1]].some(isOfMarks))
        found = letters;
    });
    n.children.forEach(visit);
  })({ type: "Group", props: {}, children: [tree] });
  return found;
}
function silentMarks(tree) {
  const PAINTS = new Set(["fill", "stroke", "color", "background", "border", "opacity", "lineWidth", "name", "shadow"]), form = (n) => jsonText([n.type, Object.entries(n.props).filter(([key]) => !NOT_DRAWN.has(key) && !PAINTS.has(key))]) + "(" + n.children.map(form).join() + ")";
  let found;
  (function visit(n) {
    if (found || isSilent(n) || isOneElement(n) || CONTROLS.has(n.type))
      return;
    const cells = n.children.filter((cell) => cell.type !== "Spacer" && !isSilent(cell)), looks = cells.map((cell) => drawing(cell));
    if ((n.type === "HStack" || n.type === "GridRow") && cells.length >= 4 && !hasControls(n) && !said(withoutStackLabels(n)) && new Set(cells.map(form)).size === 1 && new Set(looks).size <= 3 && looks.filter((look, i) => i > 0 && look !== looks[i - 1]).length >= new Set(looks).size)
      found = cells.length;
    n.children.forEach(visit);
  })(tree);
  return found;
}
export function spokenProblems(tree, { before, tap, code }) {
  const out = [], lost = [], asRead = (n) => code === undefined ? n : withoutLostLabels(n, code, lost), now = asRead(tree), controls = controlsOf(now);
  if (lost.length)
    out.push({
      id: "G23",
      text: "VoiceOver does not get the label " + quote(lost[0], 24) + ': with location, a connector or a feed a label must stand whole in quotes in the code. Choose among whole texts (`label: on ? "Done" : "Not done"`), and show a number in a Text'
    });
  if (code === undefined) {
    const names = [...controls.values()].filter((n) => !hasPrivate(n)).map(said), name = names.find((one, i) => names.indexOf(one) < i);
    if (name !== undefined)
      out.push({
        id: "G24",
        text: names.filter((one) => one === name).length + " controls have " + (name ? "the same VoiceOver name, " + quote(name, 24) : "no VoiceOver name") + '. Name what each one acts on in its `label`: "Done, " + item.name, for a private name its place ("Done, 2 of 3"), or for a cell "Row 2, column 3"'
      });
    const letters = strip(now);
    if (letters)
      out.push({
        id: "G26",
        text: "VoiceOver reads only " + quote(letters.join(", "), 24) + ': the marks beside the letters say nothing. Give each letter a `label` with its state ("Monday, done"), or put the strip into a ZStack with 1 `label` ("3 of 7 days done")'
      });
    const marks = letters ? undefined : silentMarks(now);
    if (marks)
      out.push({
        id: "G26",
        text: "VoiceOver skips a row of " + marks + ' marks that show a state. Put the row, or all its rows, into a ZStack with 1 `label` ("3 of 7 done")'
      });
  }
  const repeated = [...controls.values()].filter((n) => n.type === "Button").map(twice).find(Boolean);
  if (repeated)
    out.push({
      id: "G27",
      text: "VoiceOver says " + quote(repeated, 24) + ' twice: the button shows these words, and a `label` in it repeats them. Leave only the state in that label ("Done")'
    });
  if (before && tap) {
    const key = tap.action + " " + tap.shown, earlier = controlsOf(asRead(before)), old = earlier.get(key), tapped = controls.get(key);
    const mates = [...earlier].filter(([other, n]) => other !== key && str(n.props.action) === tap.action && controls.has(other));
    if (old?.type === "Button" && tapped?.type === "Button" && !hasPrivate(tapped) && said(old) === said(tapped) && (icons(old) !== icons(tapped) || drawing(old) !== drawing(tapped) && mates.some(([other, n]) => drawing(n) === drawing(controls.get(other)))))
      out.push({
        id: "G25",
        text: "after a tap on " + quote(tap.action, 24) + ' the button looks different, but VoiceOver says the same. Say the state in a `label` on the button or on its mark: `label: on ? "Done" : "Not done"`'
      });
  }
  return out;
}

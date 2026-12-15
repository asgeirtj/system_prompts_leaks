import { problems } from "../layout.mjs";
import { brokenLines } from "./broken.mjs";
import { WALLPAPER } from "./sizes.mjs";
import { asRoot } from "./styling.mjs";
import { bool, chars, quote } from "./values.mjs";
const INLINE_CHARACTERS = 28;
const BUGS = new Set(["B1", "B3", "B4"]);
export const onLockScreen = (tree) => asRoot({ ...tree, props: { ...tree.props, fullBleed: true, containerBackground: WALLPAPER, color: "white", tint: "white" } }, false);
export function checkLockScreen(drawing) {
  const { v, family, size } = drawing, isInline = family === "inline", tree = isInline ? inlineText(drawing) : drawing.tree;
  if (!tree || !v.input.profiles.length)
    return;
  if (!isInline) {
    const layout = v.layOut(onLockScreen(tree), size);
    drawing.noteUnsure(layout);
    for (const p of problems(layout).filter((p) => p.subject === "height" || p.subject === "width"))
      v.note(family + " " + p.subject, p.amount, drawing.faultOf("cut", p.text));
    for (const p of brokenLines(family, layout, (op) => v.replyTexts.isFromConnector(op), v.input.code))
      if (BUGS.has(p.id))
        drawing.noteBug(p);
  }
  if (!v.input.pictures)
    return;
  const round = { type: "ZStack", props: { width: size.width, height: size.height, clip: "circle" }, children: [tree] }, styled = onLockScreen(family === "circular" ? round : tree), later = v.laterBy.get(drawing.label);
  if (drawing.isFirst)
    v.addPicture(styled, size, "light");
  if (later)
    later[family] = { styled };
}
const shownTexts = (node) => bool(node.props.hidden) ? [] : node.type === "Text" ? [node] : node.children.flatMap(shownTexts);
function fitsInline({ tree }) {
  const texts = shownTexts(tree);
  return texts.length >= 1 && texts.length <= 8 && texts.every((node) => node.props.liveClock === undefined);
}
function inlineText(drawing) {
  if (!drawing.entries.every(fitsInline))
    return drawing.fails("inline takes 1 to 8 Text nodes, and no liveClock");
  const texts = shownTexts(drawing.tree), line = texts.map(({ props, text }) => (props.date ?? props.timerInterval) === undefined ? text : "10:00 AM").join(" "), over = chars(line).length - INLINE_CHARACTERS;
  if (over > 0 && !drawing.v.input.connector)
    drawing.noteBug({ id: "B1", amount: over, text: quote(line, 40) + " ends in dots after the date. Write fewer words" });
  return { type: "Text", props: { font: 17, weight: "semibold", lineLimit: 1 }, children: [], text: line };
}

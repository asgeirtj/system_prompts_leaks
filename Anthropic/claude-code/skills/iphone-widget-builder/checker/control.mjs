import { onWords } from "./fault.mjs";
import { onLockScreen } from "./lock-screen.mjs";
import { skillFile } from "./root.mjs";
import { chars, quote } from "./values.mjs";
const ICONS = skillFile("texts/lock-screen.md", (text) => /1 of these Phosphor names: ([^.]+)\./.exec(text)[1].split(", "));
const CHARACTERS = 14;
const LINE_ICONS = ["plus", "minus", "check", "arrow-clockwise", "arrow-right", "shuffle", "power"];
const SIZES = { family: "control", width: 376, height: 195 }, PLACES = { family: "control", width: 342, height: 600 };
const FAINT = "#FFFFFF1A", DIM = "#FFFFFF4D";
const node = (type, props, ...children) => ({ type, props, children });
const line = (text, props) => ({ ...node("Text", { font: 14, ...props }), text });
const iconOf = (name, font, props) => node("Icon", { name, font, style: LINE_ICONS.includes(name) ? "regular" : "fill", ...props });
const tile = (width, height, radius, fill, ...content) => node("ZStack", { width, height }, node("RoundedRectangle", { radius, fill }), ...content);
const wordsOf = (title, value, font) => node("VStack", { align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, line(title, { font, weight: "medium", lineLimit: 2 }), line(value, { font, color: "#FFFFFFB3", lineLimit: 1, minScale: 0.8 }));
function sizes(name, title, value) {
  const icon = iconOf(name, 42, { width: 38, height: 42 }), words = wordsOf(title, value, 14), glass = "#FFFFFF33";
  return node("HStack", { spacing: 16 }, tile(165, 165, 34, glass, node("VStack", { align: "leading", spacing: 0, padding: 19 }, icon, node("Spacer", {}), words)), node("VStack", { align: "leading", spacing: 15 }, tile(165, 75, 37.5, glass, node("HStack", { spacing: 12, padding: { leading: 18, trailing: 10 } }, icon, words)), tile(75, 75, 37.5, glass, icon)));
}
function places(name, title, value) {
  const at = (x, y, part) => {
    const offset = { x: x + (part.props.width - PLACES.width) / 2, y: y + (part.props.height - PLACES.height) / 2 };
    return { ...part, props: { ...part.props, offset } };
  }, other = (x, y, side, icon, height = side) => at(x, y, tile(side, height, side / 2, FAINT, node("ZStack", { opacity: 0.3, offset: { y: (height - side) / 2 } }, iconOf(icon, 22)))), phone = (y, shift) => at(22, y, node("ZStack", { width: 298, height: 96, cornerRadius: 1 }, node("RoundedRectangle", { width: 298, height: 192, radius: 44, fill: FAINT, offset: { y: shift } }))), row = (...parts) => node("HStack", { spacing: 8, padding: { leading: 14, trailing: 10 } }, ...parts);
  return node("ZStack", { width: PLACES.width, height: PLACES.height }, at(22, 22, tile(142, 142, 32, FAINT)), other(35, 35, 52, "airplane"), other(99, 35, 52, "broadcast"), other(35, 99, 52, "wifi-high"), other(99, 99, 52, "moon"), other(178, 22, 64, "sun", 142), other(256, 22, 64, "speaker-high", 142), at(22, 178, tile(142, 64, 32, DIM, row(iconOf(name, 24), wordsOf(title, value, 13)))), other(178, 178, 64, "flashlight"), other(256, 178, 64, "timer"), phone(304, -48), at(54, 320, tile(54, 54, 27, DIM, iconOf(name, 24))), other(234, 320, 54, "camera"), at(116, 388, tile(110, 4, 2, DIM)), phone(462, 48), at(14, 520, tile(6, 28, 3, "white")), at(76, 474, tile(190, 38, 19, "black", row(iconOf(name, 18), node("Spacer", {}), line(value, { weight: "semibold", lineLimit: 1 })))));
}
export function checkControl(drawing) {
  const { v, tree } = drawing, [icon, title, value] = tree.children[0].children.map((node) => node.props.name ?? node.text ?? "");
  if (!ICONS.includes(icon))
    drawing.fails("icon must be 1 of: " + ICONS.join(", "));
  if (!title.trim() || !value.trim())
    drawing.fails("title and value are plain strings, never empty");
  const long = v.input.connector ? [] : [title, value].filter((text) => chars(text).length > CHARACTERS);
  if (long.length) {
    const rest = " in dots. At most " + CHARACTERS + " characters", said = onWords(long.map((text) => quote(text, 40)), long.length, "ends" + rest, "end" + rest);
    drawing.noteBug({ id: "B1", amount: chars(long.join("")).length - long.length * CHARACTERS, ...said });
  }
  if (!v.input.pictures || !v.input.profiles.length)
    return;
  const rows = ["[" + icon + "]  " + title, value], [size, draw] = v.input.pictures.isForPage ? [PLACES, places] : [SIZES, sizes], styled = onLockScreen(draw(icon, title, value)), later = v.laterBy.get(drawing.label);
  if (drawing.isFirst) {
    (v.report.words ??= {}).control = rows;
    v.addPicture(styled, size, "light");
  }
  if (later)
    later.control = { label: drawing.label.trim(), rows, styled, size };
}

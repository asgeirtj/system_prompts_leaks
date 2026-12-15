import { ICON_STYLES, phosphorOf } from "../picture.mjs";
import { icons } from "./profiles.mjs";
const INSTEAD_OF_SYMBOL = {};
import { SWIFT } from "./swift.mjs";
import { own, quote } from "./values.mjs";
export const isIcon = (name) => !icons() || phosphorOf(icons(), name) !== undefined || Object.hasOwn(icons().own, name);
export function iconPaths(node) {
  const row = node.type === "Icon" && typeof node.props.name === "string" ? phosphorOf(icons(), node.props.name)?.row : undefined, other = node.type === "Icon" && icons() ? SWIFT.Limits.fontIconCharacters : 0;
  return node.children.reduce((sum, child) => sum + iconPaths(child), row ? Math.max(...row.slice(2, 6).map((d) => d.length)) + row[6].length : other);
}
export function findIcons(word, most = 24) {
  const wanted = word.toLowerCase().replaceAll(" ", "-"), meant = icons()?.aliases.get(wanted)?.[1], rows = [...icons()?.words.values() ?? []].filter(([name]) => phosphorOf(icons(), name)?.row[0] === name.replaceAll("-", "")), rank = ([name, words]) => [
    name === wanted || name === meant,
    ("-" + name + "-").includes("-" + wanted + "-"),
    words.split(",").includes(wanted.replaceAll("-", " ")),
    (name + "," + words).split(/[-, ]/).some((part) => part.startsWith(wanted))
  ].indexOf(true);
  return rows.filter((row) => rank(row) >= 0).sort((a, b) => rank(a) - rank(b) || a[0].length - b[0].length).slice(0, most).map((row) => row[0]);
}
const BY_FIRST_WORD = {
  ...Object.fromEntries("airplane bag basket bed bicycle bird car drop fish flame leaf medal pill trophy umbrella wind".split(" ").map((name) => [name, name])),
  bike: "bicycle",
  birthday: "cake",
  cart: "shopping-cart",
  dice: "dice-five",
  die: "dice-five",
  dumbbell: "barbell",
  figure: "person-simple-walk",
  fork: "fork-knife",
  humidity: "drop",
  music: "music-note",
  paw: "paw-print",
  pills: "pill",
  plane: "airplane",
  sparkles: "sparkle",
  water: "waves"
};
function iconFor(name, has) {
  if (typeof name !== "string" || name.length > 120)
    return;
  if (has(name))
    return name;
  const all = name.split(".");
  for (const words = all.filter((word) => word !== "fill");words.length; words.pop()) {
    const start = words.join("."), same = has(words.join("-")) ? words.join("-") : undefined, icon = words.length > 1 ? same ?? own(INSTEAD_OF_SYMBOL, start) : own(INSTEAD_OF_SYMBOL, start) ?? same;
    if (icon && all.includes("slash") && !words.includes("slash"))
      return [icon + "-slash", icon + "Slash"].find(has) ?? "prohibit";
    if (icon)
      return icon;
  }
  return;
}
function named(icon, style) {
  const found = phosphorOf(icons(), icon);
  if (!found)
    return '"' + icon + '"';
  const name = [...icons().words.keys()].find((one) => one.replaceAll("-", "") === found.row[0]), isSame = name !== undefined && found.flag !== "flip" && phosphorOf(icons(), name).row === found.row, look = style ?? (ICON_STYLES.includes(found.flag) ? found.flag : undefined);
  return '"' + (isSame ? name : icon) + '"' + (look ? ' with style: "' + look + '"' : "");
}
function insteadOf(name) {
  const [, plain, end] = /^(.*?)(?:[.\-_ ]?(fill|filled|bold|duotone))?$/is.exec(name), same = plain.replace(/[._ ]/g, "-"), style = end?.toLowerCase().replace("filled", "fill");
  if (phosphorOf(icons(), same))
    return named(same, style);
  if (/^cloud\.(?!fill$)/.test(name))
    return "skyGlyph of parts.js";
  if (/^(\d{1,2}|[a-z])\.(circle|square)/.test(name))
    return "a Text on a Circle";
  const first = name.split(".")[0].toLowerCase(), other = Object.keys(icons().own).find((one) => one.toLowerCase() === same.toLowerCase().replaceAll("-", "")), icon = other ?? own(BY_FIRST_WORD, plain) ?? own(BY_FIRST_WORD, first) ?? iconFor(name, isIcon);
  if (icon)
    return named(icon, style);
  const found = first.length > 2 ? findIcons(first, 3) : [];
  return found.length ? found.map((one) => '"' + one + '"').join(" or ") : "another icon, a word, or draw it";
}
const DOTTED = /(["'`])([a-z]+(?:\.[a-z0-9]+)+)\1/g, SECOND_WORDS = /(?!)/;
const isSymbol = (text) => Object.hasOwn(INSTEAD_OF_SYMBOL, text) || SECOND_WORDS.test(text) || /\.fill\b/.test(text) && (iconFor(text, isIcon) !== undefined || Object.hasOwn(BY_FIRST_WORD, text.split(".")[0]));
export function iconLine(drawn, code) {
  const texts = [...code.replace(/(^|\s)\/\/.*$/gm, "").matchAll(DOTTED)].map((m) => m[2]), wrong = [...new Set([...drawn, ...texts.filter(isSymbol)])].filter((name) => !isIcon(name));
  if (!wrong.length)
    return;
  return "no icon has the name " + wrong.slice(0, 12).map((name) => quote(name, 40) + " (take " + insteadOf(name) + ")").join(", ") + (wrong.length > 12 ? " and " + (wrong.length - 12) + " more" : "") + ". Icon takes the names of Phosphor Icons, not SF Symbols: `check.mjs --icons <word>` finds them";
}
export function styleLine(drawn) {
  const why = ({ name, look, fill }) => look !== undefined && !ICON_STYLES.includes(look) ? 'style must be "regular", "bold", "fill" or "duotone"' : fill !== undefined && look !== "duotone" ? '`fill` is the second color of style: "duotone". For a solid icon take style: "fill" and `color`' : look !== undefined && icons() && isIcon(name) && !phosphorOf(icons(), name) ? "this icon has no styles: take another icon, or drop style" : undefined;
  const wrong = [...new Set(drawn.filter(why).map((op) => "Icon " + quote(op.name, 40) + ": " + why(op)))];
  return wrong.length ? wrong.slice(0, 4).join("; ") : undefined;
}

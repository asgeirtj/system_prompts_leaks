import { arr, bool, isObject, jsonText, quote } from "./values.mjs";
import { SHAPES } from "./kinds.mjs";
import { colors, distance } from "./contrast.mjs";
import { hasControls } from "./node.mjs";
const PAINTS = new Set(["background", "fill", "stroke", "color", "tint"]), NOT_SEEN = new Set(["label", "action", "args", "id", "animation", "transition", "contentTransition", "effect", "accentable", "shadow"]);
const first = (paint) => colors(paint, "dark")?.[0];
const left = (paint, isGround) => {
  const opacity = first(paint)?.a ?? 1;
  return isGround ? opacity > 0.08 : Math.round(opacity * 4);
};
const shows = (n) => bool(n.props.hidden) !== true;
const words = (n) => (n.text ?? "") + n.children.filter(shows).map(words).join(" ");
const hasWordsOver = (layers, i) => layers.slice(i + 1).some((over) => words(over).trim());
const form = (n, isCovered = false) => jsonText([
  n.type,
  Object.entries(n.props).filter(([key]) => !NOT_SEEN.has(key) && !(key === "fill" && n.type === "Icon")).map(([key, value]) => [
    key,
    PAINTS.has(key) ? left(value, key === "background" || key === "fill" && isCovered) : key === "border" ? isObject(value) && first(value.color)?.a > 0.3 && (value.width ?? 1) : value
  ])
]) + "(" + n.children.filter(shows).map((child, i, all) => form(child, isCovered || n.type === "ZStack" && hasWordsOver(all, i))).join() + ")";
const grounds = (n, isCovered = false) => [n.props.background ?? (isCovered && SHAPES.has(n.type) ? n.props.fill : undefined)].map(first).filter((c) => c && c.a > 0.08).concat(n.children.filter(shows).flatMap((child, i, all) => grounds(child, isCovered || n.type === "ZStack" && hasWordsOver(all, i))));
const tokens = (n) => words(n).toLowerCase().match(/\p{L}+|[+−↑↓-](?=\s?\p{N})/gu) ?? [];
const alike = (a, b) => a.length === b.length && a.every((c, i) => distance(c, b[i]) < 0.15 && Math.abs(c.a - b[i].a) < 0.3);
function byColor(all) {
  const groups = [];
  for (const one of all)
    (groups.find((group) => alike(group[0], one)) ?? groups[groups.push([]) - 1]).push(one);
  return groups;
}
function byColorOnly(tree, inControls) {
  let found;
  (function visit(n) {
    if (found !== undefined || !shows(n))
      return;
    if (n.type === "Dots") {
      const data = arr(n.props.data) ?? [], solid = data.map((v) => first(v === 1 ? n.props.color ?? "primary" : typeof v === "number" ? undefined : v)).filter((c) => c?.a > 0.9), count = byColor(solid.map((c) => [c])).length;
      if (!inControls && count > 1 && count < 4 && data.filter((v) => v === null).length < data.length * 0.15)
        found = "";
      return;
    }
    const cells = n.type === "ZStack" ? [] : n.children.filter((cell) => shows(cell) && hasControls(cell) === inControls && words(cell).trim() && grounds(cell).length), forms = cells.map((cell) => form(cell));
    for (const one of new Set(forms)) {
      const same = cells.filter((_, i) => forms[i] === one), groups = byColor(same.map((cell) => grounds(cell)));
      if (same.length < 3 || groups.length !== 2)
        continue;
      const fewer = groups[0].length < groups[1].length ? groups[0] : groups[1];
      const [odd, others] = [true, false].map((is) => same.filter((cell) => alike(grounds(cell), fewer[0]) === is));
      if (tokens(others[0]).some((word) => others.every((cell) => tokens(cell).includes(word)) && !tokens(odd[0]).includes(word)))
        continue;
      found = words(odd[0]).trim();
      return;
    }
    n.children.forEach(visit);
  })(tree);
  return found;
}
export function tintedProblems(tree, before) {
  const button = before && byColorOnly(tree, true), found = byColorOnly(tree, false) ?? (button !== undefined && button !== byColorOnly(before, true) ? button : undefined);
  if (found === undefined)
    return [];
  return [
    {
      id: "G28",
      text: (found ? quote(found, 24) + " differs from the cells beside it" : "the marks of a Dots differ") + " by color only, so on a tinted Home Screen they look the same. " + (found ? "If the color shows a state, add a `border` of 2 pt, a tick or another shape" : "If the color shows a state, use strengths (0.3, 1) in place of colors, or `today`")
    }
  ];
}

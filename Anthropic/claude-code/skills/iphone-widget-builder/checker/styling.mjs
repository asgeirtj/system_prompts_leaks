import { SWIFT } from "./swift.mjs";
import { isObject, str } from "./values.mjs";
import { color, fontSize, gradient, hexColor, luminance, over, recolor } from "./contrast.mjs";
export const SMALLEST_FONT = SWIFT.Modifiers.minimumFontSize;
const GREYS = { secondary: 0.72, tertiary: 0.5, separator: 0.2, fill: 0.16 };

export { fontSize };
export function saturation(c) {
  const high = Math.max(c.r, c.g, c.b), low = Math.min(c.r, c.g, c.b);
  return high === 0 ? 0 : (high - low) / high;
}
export const stopsOf = (v) => v === undefined ? [] : gradient(v) ?? [v];
const hasOwnGround = (root) => root.props.containerBackground !== undefined || root.props.color !== undefined;
function inkOf(root) {
  if (root.props.color !== undefined)
    return root.props.color;
  const ground = stopsOf(root.props.containerBackground);
  if (!ground.length)
    return "primary";
  const tone = (scheme) => {
    const base = scheme === "light" ? hexColor(16777215) : hexColor(0);
    const all = ground.map((stop) => color(stop, scheme)).filter(Boolean).map((c) => luminance(over(c, base)));
    if (!all.length)
      all.push(luminance(base));
    return all.reduce((a, b) => a + b, 0) / all.length > 0.36 ? "#111111" : "#FFFFFF";
  };
  return { light: tone("light"), dark: tone("dark") };
}
function tintOf(root) {
  if (root.props.tint !== undefined && str(root.props.tint) !== "accent")
    return root.props.tint;
  let strongest;
  for (const stop of stopsOf(root.props.containerBackground)) {
    const c = color(stop, "light");
    if (c && (!strongest || strongest[1] < saturation(c) * c.a))
      strongest = [stop, saturation(c) * c.a];
  }
  return strongest && strongest[1] >= 0.25 ? strongest[0] : "blue";
}
export function asRoot(root, cog) {
  const ink = inkOf(root), tint = tintOf(root);
  const names = new Map([["accent", tint]]);
  if (hasOwnGround(root))
    for (const [name, opacity] of Object.entries(GREYS))
      names.set(name, { color: ink, opacity });
  const recolored = (v) => typeof v === "string" ? names.has(v) ? names.get(v) : v : Array.isArray(v) ? v.map(recolored) : isObject(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, recolored(x)])) : v;
  const style = (node, isRoot) => {
    const props = recolor(node, recolored);
    if (typeof props.font === "number" && props.font < SMALLEST_FONT)
      props.font = SMALLEST_FONT;
    const hasSeries = Array.isArray(props.data) && props.data.some((p) => isObject(p) && typeof p.series === "string");
    if ((node.type === "Dots" || node.type === "Chart" && !hasSeries) && props.color === undefined) {
      props.color = props.tint ?? tint;
      props.__marks = true;
    }
    if (isRoot) {
      props.tint = tint;
      if (hasOwnGround(root))
        props.color = ink;
    } else if (props.tint === undefined && (node.type === "Button" || node.type === "Toggle")) {
      props.tint = tint;
    }
    return { type: node.type, props, children: node.children.map((child) => style(child, false)), text: node.text };
  };
  const styled = style(root, true);
  if (cog)
    styled.props.__cog = true;
  else
    delete styled.props.__cog;
  delete styled.props.__waiting;
  delete styled.props.__slow;
  return styled;
}

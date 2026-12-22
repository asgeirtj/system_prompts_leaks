import { NAMED_COLORS, SWIFT } from "./swift.mjs";
import { arr, bool, dateOf, dbl, fixed, intervalOf, isObject, jsonText, or, own, shareOf, sorted, str, zoneOf } from "./values.mjs";
import { CONTROLS, SHAPES } from "./kinds.mjs";
export const TEXT_RATIO = SWIFT.Contrast.minimumTextRatio;
const SMALL_TEXT_RATIO = SWIFT.Contrast.smallTextRatio, FILL_RATIO = SWIFT.Contrast.minimumFillRatio, STATES_RATIO = SWIFT.Contrast.minimumStateRatio, SAME_SIDE = SWIFT.Contrast.minimumWhiteTextRatio, OTHER_SIDE = SWIFT.Contrast.invertedTextRatio, AXIS_INK = SWIFT.Contrast.axisLabelOpacity, { homeScreenShine, decorationOpacity, stateOpacity, deepeningStep, deepeningSteps, lightestMiddleTone, darkestMiddleTone } = SWIFT.Contrast;
const BOLD = new Set(["semibold", "bold", "heavy", "black"]), NOT_BOLD = new Set(["ultraLight", "thin", "light", "regular", "medium"]);
const DIM_FILL = 0.12, DIM_INK = 0.55;
const FONT_NAMES = new Map(Object.entries({
  largeTitle: 34,
  title: 28,
  title2: 22,
  title3: 20,
  headline: 17,
  body: 17,
  callout: 16,
  subheadline: 15,
  footnote: 13,
  caption: 12,
  caption2: 11
}));
export const fontSize = (v) => typeof v === "number" ? v : v === undefined ? undefined : FONT_NAMES.get(str(v));
export const rgba = (r, g, b, a = 1) => ({ r, g, b, a });
export const hexColor = (n, a = 1) => rgba((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, a);
export const over = (c, back) => rgba(c.r * c.a + back.r * (1 - c.a), c.g * c.a + back.g * (1 - c.a), c.b * c.a + back.b * (1 - c.a));
export function luminance(c) {
  const linear = (x) => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  return 0.2126 * linear(c.r) + 0.7152 * linear(c.g) + 0.0722 * linear(c.b);
}
function ratio(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export const distance = (a, b) => Math.max(Math.abs(a.r - b.r), Math.abs(a.g - b.g), Math.abs(a.b - b.b));
const same = (a, b) => a.r === b.r && a.g === b.g && a.b === b.b && a.a === b.a;
export const hexText = (c) => "#" + [c.r, c.g, c.b].map((x) => Math.round(x * 255).toString(16).toUpperCase().padStart(2, "0")).join("");
const NAMED = new Map(Object.entries(NAMED_COLORS).map(([name, pair]) => [name, pair.map((one) => hexColor(...one))]));
export function color(v, scheme) {
  if (v === undefined)
    return;
  if (isObject(v)) {
    const light = color(own(v, "light"), scheme), dark = light && color(own(v, "dark"), scheme);
    if (dark)
      return scheme === "light" ? light : dark;
    const base = color(own(v, "color"), scheme);
    if (!base)
      return;
    return rgba(base.r, base.g, base.b, base.a * (shareOf(own(v, "opacity")) ?? 1));
  }
  const s = str(v);
  if (s === undefined)
    return;
  if (!s.startsWith("#")) {
    const pair = NAMED.get(s);
    return pair && { ...pair[scheme === "light" ? 0 : 1] };
  }
  let text = s.slice(1);
  if (text.length === 3)
    text = text.split("").map((c) => c + c).join("");
  if (text.length !== 6 && text.length !== 8 || !/^[0-9a-fA-F]+$/.test(text))
    return;
  return text.length === 8 ? hexColor(parseInt(text.slice(0, 6), 16), parseInt(text.slice(6), 16) / 255) : hexColor(parseInt(text, 16));
}
const COLOR_PROPS = ["color", "background", "fill", "stroke", "tint", "containerBackground", "border", "shadow", "axisColor", "empty"];
export function recolor(node, change) {
  const props = { ...node.props };
  for (const key of COLOR_PROPS)
    if (props[key] !== undefined)
      props[key] = change(props[key]);
  if (node.type === "Dots" && props.data !== undefined)
    props.data = change(props.data);
  if (node.type === "Chart" && Array.isArray(props.data))
    props.data = props.data.map((p) => isObject(p) && p.color !== undefined ? { ...p, color: change(p.color) } : p);
  return props;
}
export const gradient = (v) => isObject(v) ? arr(or(own(v, "linear"), or(own(v, "radial"), or(own(v, "angular"), own(v, "mesh"))))) : undefined;
export function colors(v, scheme) {
  const stops = gradient(v);
  if (stops) {
    const all = stops.map((stop) => color(stop, scheme)).filter(Boolean);
    return all.length ? all : undefined;
  }
  const one = color(v, scheme);
  return one && [one];
}
export const least = (top, back) => back.length ? Math.min(...back.map((b) => ratio(over(top, b), b))) : 21;
const covers = (shape, aLeaf) => shape.type !== "Path" && !["offset", "scale", "rotation", "margin", "padding", ...aLeaf ? [] : ["width", "height", "maxWidth", "maxHeight", "aspectRatio"]].some((key) => shape.props[key] !== undefined && shape.props[key] !== "infinity" && !(key === "aspectRatio" && shape.props[key] < 0));
function paints(node, scheme, above) {
  const p = node.props;
  if (bool(p.hidden) === true)
    return [];
  const alpha = above * (shareOf(p.opacity) ?? 1), isFilled = SHAPES.has(node.type) && p.stroke === undefined && p.trim === undefined;
  return [colors(p.background, scheme), isFilled ? colors(or(p.fill, "primary"), scheme) : undefined].filter(Boolean).map((fills) => ({ fills, alpha })).concat(node.children.flatMap((child) => paints(child, scheme, alpha)));
}
const ALONE = ["padding", "scale", "minWidth", "maxWidth", "minHeight", "maxHeight", "aspectRatio", "fixedSize", "frameAlign", "label", "background", "border", "opacity", "blur", "layoutPriority", "id", "transition", "animation", "contentTransition"];
function dimmed(button, back, scheme) {
  const ground = back ?? [hexColor(scheme === "light" ? 16777215 : 0)];
  const base = least(hexColor(0), ground) >= least(hexColor(16777215), ground) ? "#000000" : "#FFFFFF";
  const tone = (a) => ({ ...color(base, scheme), a }), plates = ground.map((behind) => over(tone(DIM_FILL), behind));
  let share = DIM_INK;
  while (share < 1 && least(tone(share), plates) < TEXT_RATIO)
    share += 0.05;
  const plate = { color: base, opacity: DIM_FILL }, ink = { color: base, opacity: Math.min(share, 1) };
  const pale = (node) => {
    const { shadow, ...p } = node.props;
    const fill = p.trim !== undefined ? ink : plate;
    for (const [key, now] of [
      ["background", plate],
      ["fill", fill]
    ])
      if (p[key] !== undefined && !colors(p[key], scheme)?.every((c) => c.a === 0))
        p[key] = now;
    if (node.type === "Icon")
      delete p.fill;
    if (SHAPES.has(node.type) && p.fill === undefined && p.stroke === undefined)
      p.fill = fill;
    for (const key of ["color", "tint", "stroke"])
      if (p[key] !== undefined)
        p[key] = ink;
    if (isObject(p.border) && p.border.color !== undefined)
      p.border = { ...p.border, color: ink };
    const children = node.children.map(pale);
    return { ...node, props: p, children: node.type === "ZStack" ? joined(node, children) : children };
  };
  const isPlate = (n) => SHAPES.has(n.type) && n.props.fill === plate && n.props.stroke === undefined && bool(n.props.hidden) !== true && ALONE.every((key) => n.props[key] === undefined);
  const isNear = (a, b) => dbl(a) === undefined || dbl(b) === undefined ? dbl(a) === dbl(b) : Math.min(a, b) > 16 && Math.abs(a - b) <= Math.min(8, 0.2 * Math.max(a, b));
  const areOne = (a, b) => jsonText(a.props.margin ?? 0) === jsonText(b.props.margin ?? 0) && bool(a.props.accentable) === true === (bool(b.props.accentable) === true) && (dbl(a.props.width) !== undefined && dbl(a.props.height) !== undefined || a.type === "Circle" === (b.type === "Circle")) && isNear(a.props.width, b.props.width) && isNear(a.props.height, b.props.height) && (a.type !== "Path" && b.type !== "Path" || a.type === b.type && jsonText(a.props.d ?? 0) === jsonText(b.props.d ?? 0));
  const joined = (stack, parts) => {
    const out = [...parts];
    for (let first = 0, end;first < parts.length; first = end) {
      for (end = first + 1;end < parts.length && isPlate(parts[first]) && isPlate(parts[end]) && areOne(parts[first], parts[end]); )
        end++;
      if (end - first < 2)
        continue;
      out.fill({ type: "Group", props: {}, children: [] }, first, end);
      const solid = parts.slice(first, end).map((part) => ({ ...part, props: { ...part.props, fill: base } }));
      out[first] = { type: "ZStack", props: { align: stack.props.align, opacity: DIM_FILL }, children: solid };
    }
    return out;
  };
  const whole = pale(button);
  return { ...whole, props: { ...whole.props, color: ink, __dimmed: true } };
}
const hasSmallFont = ({ font, weight }) => (fontSize(font) ?? 17) < ((weight ? BOLD.has(weight) : font === "headline") ? 14 : 18);
const rounded = (c) => rgba(Math.round(c.r * 255) / 255, Math.round(c.g * 255) / 255, Math.round(c.b * 255) / 255, c.a);
const hasLettersOrDigits = (node) => node.type !== "Text" || dateOf(node.props.date) !== undefined || intervalOf(node.props.timerInterval) || zoneOf(node.props.liveClock) || /[\p{L}\p{N}]/u.test(node.text ?? "");
function opacityOfWords(node) {
  const p = node.props, opacity = shareOf(p.opacity) ?? 1;
  return opacity >= decorationOpacity && [p.background, p.border, p.shadow].every((v) => v === undefined) && hasLettersOrDigits(node) ? opacity : 1;
}
function smallText(own, ink, ownOpacity, place) {
  const shiny = place.perhaps.length ? undefined : raisedText(own, ink, ownOpacity, { ...place, back: [...place.back, ...place.shiny] });
  return shiny && !shiny.staysFaint ? shiny : raisedText(own, ink, ownOpacity, place);
}
function raisedText(own, ink, ownOpacity, { back, perhaps, alpha }) {
  if ([back, ...perhaps].some((ground) => least({ ...ink, a: ink.a * alpha }, ground) >= SMALL_TEXT_RATIO))
    return {};
  const seen = { ...ink, a: ink.a * alpha }, layers = [back, ...perhaps], best = layers.reduce((a, b) => least(seen, b) > least(seen, a) ? b : a), worst = worstFor(ink, best), readable = layers.filter((ground) => least(seen, ground) >= TEXT_RATIO).flat();
  const kept = (next, under) => next && least({ ...next, a: under }, readable) >= TEXT_RATIO ? next : undefined, strong = (tone, under) => raised(tone, layers.flat(), under) ?? kept(raised(tone, best, under), under);
  const near = strong(ink, alpha);
  if (near)
    return { ink: near };
  const groupOpacity = alpha / ownOpacity, whole = ownOpacity < 1 ? strong({ ...ink, a: ink.a * ownOpacity }, groupOpacity) : undefined;
  const undimmedRatio = Math.max(ratio(over(own, worst), worst), SMALL_TEXT_RATIO);
  if (whole && (ownOpacity >= stateOpacity || undimmedRatio >= ratio(whole, worst) * STATES_RATIO))
    return { ink: whole, groupOpacity };
  const isLight = luminance(over(ink, worst)) > luminance(worst), light = !isLight && alpha === 1 && steps(worst, hexColor(16777215)).find((next) => least(rounded(next), best) >= SMALL_TEXT_RATIO);
  if (light && kept(light, 1))
    return { ink: light };
  return { staysFaint: true, showsState: ownOpacity < stateOpacity, wantsDeeperGround: ownOpacity >= stateOpacity && isLight && groupOpacity === 1 };
}
function contrastWalk(node, place, scheme, plate, ink, chart, off, marks, fades) {
  const p = node.props;
  if (bool(p.hidden) === true) {
    if (node.type === "Button" && off)
      off(node, place.back && [...place.back, ...place.perhaps.flat()]);
    return;
  }
  const here = { ...place };
  const laid = (fills, alpha, old) => fills.flatMap((top) => old.map((b) => over(rgba(top.r, top.g, top.b, top.a * alpha), b))).slice(0, 9);
  const lay = (fills, alpha, at = here) => {
    if (!fills || !at.back) {
      at.back = undefined;
      at.perhaps = [];
      return;
    }
    at.back = laid(fills, alpha, at.back);
    at.shiny = laid(fills, alpha, at.shiny);
    at.perhaps = fills.every((c) => c.a * alpha > 0.98) ? [] : at.perhaps.map((old) => laid(fills, alpha, old));
  };
  const layPerhaps = (fills, alpha, at) => {
    if (!fills || !at.back || at.perhaps.length >= 6)
      return;
    const ground = laid(fills, alpha, at.back);
    if (!at.perhaps.some((old) => old.length === ground.length && old.every((c, i) => same(c, ground[i]))))
      at.perhaps = [...at.perhaps, ground];
  };
  const faintOn = (top) => !here.back || [here.back, ...here.perhaps].some((ground) => least(top, ground) >= TEXT_RATIO) ? undefined : [...here.back, ...here.perhaps.flat()];
  here.alpha *= shareOf(p.opacity) ?? 1;
  if (fontSize(p.font) !== undefined)
    here.font = p.font;
  if (BOLD.has(p.weight) || NOT_BOLD.has(p.weight))
    here.weight = p.weight;
  if (p.color !== undefined)
    here.ink = p.color;
  if (CONTROLS.has(node.type)) {
    here.control = node.type + " " + (str(p.action) ?? str(p.url) ?? "");
    const style = node.type === "Button" ? str(p.style) : undefined;
    if (style === "prominent" || style === "borderedProminent") {
      lay([color(p.tint, scheme) ?? color("accent", scheme)], here.alpha);
      if (p.color === undefined)
        here.ink = "white";
      here.control = undefined;
    } else if (style === "bordered") {
      const tint = color(p.tint, scheme) ?? color("accent", scheme);
      if (p.color === undefined)
        here.ink = or(p.tint, "accent");
      tint.a *= 0.15;
      lay([tint], here.alpha);
      here.control = undefined;
    }
  }
  const found = (fills, alpha) => {
    if (here.control === undefined || !fills || fills.length !== 1 || !here.back || here.back.length !== 1 || !(fills[0].a * alpha > 0.02))
      return;
    const top = fills[0], behind = here.back[0];
    plate({ control: here.control, color: over(rgba(top.r, top.g, top.b, top.a * alpha), behind), behind });
  };
  const fills = colors(p.background, scheme);
  if (fills) {
    found(fills, here.alpha);
    here.control = undefined;
    lay(fills, here.alpha);
  }
  if (node.type === "Text" || node.type === "Icon") {
    const tone = colors(or(here.ink, "primary"), scheme);
    if (tone && tone.length === 1 && (node.type === "Icon" || (node.text ?? "") !== "" || dateOf(p.date) !== undefined || intervalOf(p.timerInterval) || zoneOf(p.liveClock))) {
      const top = rgba(tone[0].r, tone[0].g, tone[0].b, tone[0].a * here.alpha), back = faintOn(top), mended = back ? legible(tone[0], back, here.alpha) : tone[0];
      const grounds = here.raisesSmallText && node.type === "Text" && hasSmallFont(here) && here.back ? [...here.back, ...here.perhaps.flat()] : undefined, more = grounds ? smallText(tone[0], mended, opacityOfWords(node), here) : {};
      const ground = here.back?.[0] ?? hexColor(scheme === "light" ? 16777215 : 0), second = node.type === "Icon" && fades ? colors(p.fill, scheme)?.map((c) => over(c, ground)) : undefined;
      if (second && least(mended, second) < SWIFT.Contrast.iconFillRatio)
        fades(node);
      here.leftover.glyphCount += 1;
      if (hasLettersOrDigits(node)) {
        if (grounds ? more.staysFaint : faintOn({ ...mended, a: mended.a * here.alpha })) {
          here.leftover.faintWords.add(here.leftover.glyphCount);
          if (!more.showsState)
            here.leftover.faintCount += 1;
          if (grounds && !more.showsState)
            here.leftover.faintTexts.push(node);
        }
        if (more.wantsDeeperGround)
          here.leftover.wantsDeeperGround = true;
      }
      if (more.ink || back)
        ink(node, top, back ?? grounds, more.ink ?? mended, more.groupOpacity ?? here.alpha, more.groupOpacity !== undefined);
    }
  }
  if (p.__marks && marks) {
    const own = color(p.color, scheme), back = own && faintOn(rgba(own.r, own.g, own.b, own.a * here.alpha));
    if (own)
      marks(node, back ? legible(own, back, here.alpha) : own);
  }
  if (node.type === "Chart" && chart) {
    const tone = colors(or(p.axisColor, or(place.ink, "primary")), scheme);
    let axis;
    if (tone?.length === 1) {
      axis = rgba(tone[0].r, tone[0].g, tone[0].b, tone[0].a * (p.axisColor === undefined ? AXIS_INK : 1));
      const seen = rgba(axis.r, axis.g, axis.b, axis.a * here.alpha), back = faintOn(seen);
      if (back)
        axis = legible(axis, back, here.alpha);
    }
    chart(node, here.back, axis);
  }
  const leaf = { ...here };
  for (const child of node.children) {
    const isLeaf = node.type === "ZStack" && (child.type === "Text" || child.type === "Icon") && child.props.offset === undefined;
    contrastWalk(child, isLeaf ? leaf : here, scheme, plate, ink, chart, off, marks, fades);
    if (node.type !== "ZStack" || bool(child.props.hidden) === true)
      continue;
    if (SHAPES.has(child.type) && child.props.stroke === undefined && child.props.trim === undefined) {
      const shape = colors(or(child.props.fill, "primary"), scheme);
      const alpha = here.alpha * (shareOf(child.props.opacity) ?? 1);
      found(shape, alpha);
      here.control = leaf.control = undefined;
      for (const at of [here, leaf])
        (covers(child, at === leaf) ? lay : layPerhaps)(shape, alpha, at);
    } else if (child.type === "Image") {
      for (const at of [here, leaf])
        lay(undefined, 1, at);
    } else {
      for (const paint of paints(child, scheme, here.alpha))
        for (const at of [here, leaf])
          layPerhaps(paint.fills, paint.alpha, at);
    }
  }
}
function contrastStart(root, scheme, raisesSmallText = false) {
  const base = scheme === "light" ? hexColor(16777215) : hexColor(0);
  const back = (colors(root.props.containerBackground, scheme) ?? [base]).map((c) => over(c, base));
  return {
    back,
    shiny: back.map((c) => over(hexColor(16777215, homeScreenShine), c)),
    perhaps: [],
    leftover: { glyphCount: 0, faintWords: new Set, faintTexts: [], faintCount: 0, wantsDeeperGround: false },
    ink: undefined,
    alpha: 1,
    control: undefined,
    font: undefined,
    weight: undefined,
    raisesSmallText
  };
}
export function faint(root) {
  return Math.max(...["light", "dark"].map((scheme) => {
    let count = 0;
    contrastWalk(root, contrastStart(root, scheme), scheme, () => {}, (_, top, back) => {
      if (least(top, back) < TEXT_RATIO)
        count += 1;
    });
    return count;
  }));
}
export function stronger(root) {
  const weak = new Set;
  for (const scheme of ["light", "dark"])
    contrastWalk(root, contrastStart(root, scheme), scheme, () => {}, (node, top, back, now) => {
      if (!same(now, top))
        weak.add(node);
    });
  const copy = (node) => ({
    ...node,
    props: weak.has(node) && !Object.keys(node.props).length ? { __stronger: true } : node.props,
    children: node.children.map(copy)
  });
  return weak.size ? copy(root) : root;
}
const steps = (start, end) => Array.from({ length: 20 }, (_, i) => {
  const t = (i + 1) / 20;
  return rgba(start.r + (end.r - start.r) * t, start.g + (end.g - start.g) * t, start.b + (end.b - start.b) * t);
});
const worstFor = (ink, back) => back.reduce((a, b) => ratio(over(ink, b), b) < ratio(over(ink, a), a) ? b : a);
function raised(ink, back, alpha) {
  const worst = worstFor(ink, back), from = over(ink, worst);
  return steps(from, hexColor(luminance(from) > luminance(worst) ? 16777215 : 0)).find((next) => least({ ...rounded(next), a: alpha }, back) >= SMALL_TEXT_RATIO);
}
export function legible(top, back, alpha = 1) {
  if (!back.length)
    return top;
  const seen = (ink) => least({ ...ink, a: alpha }, back);
  const worst = back.reduce((a, b) => ratio(over(top, b), b) < ratio(over(top, a), a) ? b : a), from = over(top, worst);
  const ends = [hexColor(0), hexColor(16777215)];
  if (least(ends[1], back) > least(ends[0], back))
    ends.reverse();
  if (ratio(from, worst) >= 1.15 && luminance(from) > luminance(worst) !== luminance(ends[0]) > luminance(worst))
    ends.reverse();
  const near = steps(from, ends[0]).find((next) => seen(next) >= TEXT_RATIO);
  if (near)
    return near;
  if (least(ends[0], back) >= (ends[0].r === 1 ? SAME_SIDE : TEXT_RATIO))
    return ends[0];
  const shades = steps(worst, ends[1]);
  return shades.find((next) => seen(next) >= OTHER_SIDE) ?? [...ends, ...shades].reduce((best, next) => seen(next) > seen(best) ? next : best);
}
export function repairs(root, scheme, raisesSmallText) {
  const all = [];
  contrastWalk(root, contrastStart(root, scheme, raisesSmallText), scheme, () => {}, (node, top, back, now, alpha, dropsOpacity) => {
    const worst = worstFor(top, back);
    if (!same(now, top))
      all.push({ node, was: over(top, worst), now, seen: over({ ...now, a: alpha }, worst), ratio: least(top, back), dropsOpacity });
  });
  return all;
}
function recolored(root, scheme, change) {
  const each = (v) => {
    const own = typeof v === "string" ? color(v, scheme) : undefined;
    if (own)
      return change(own) ?? v;
    return Array.isArray(v) ? v.map(each) : isObject(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, each(x)])) : v;
  };
  const copy = (node) => ({ ...node, props: recolor(node, each), children: node.children.map(copy) });
  return copy(root);
}
function deepened(root, scheme) {
  const ground = colors(root.props.containerBackground, scheme), white = ground && least(hexColor(16777215), ground), isPrivate = (node) => bool(node.props.privacy) === true || node.children.some(isPrivate);
  if (!ground || ground.some((c) => c.a !== 1) || white < lightestMiddleTone || white >= darkestMiddleTone || isPrivate(root))
    return root;
  const leftover = (tree) => {
    const start = contrastStart(tree, scheme, true);
    contrastWalk(tree, start, scheme, () => {}, () => {});
    return start.leftover;
  };
  const before = leftover(root);
  if (!before.wantsDeeperGround)
    return root;
  const visible = [], see = (v) => {
    const whole = color(v, scheme);
    if (whole)
      least(whole, ground) >= FILL_RATIO && visible.push(whole);
    else if (Array.isArray(v) || isObject(v))
      Object.values(v).forEach(see);
  }, walk = (node) => {
    recolor(node, see);
    node.children.forEach(walk);
  };
  walk({ ...root, props: { ...root.props, containerBackground: undefined } });
  const names = new Set(ground.map(hexText));
  let best = { tree: root, faint: before.faintCount };
  for (let step = 1;step <= deepeningSteps && best.faint; step++) {
    const darker = (c) => rgba(c.r * (1 - step * deepeningStep), c.g * (1 - step * deepeningStep), c.b * (1 - step * deepeningStep));
    if (visible.some((c) => least(c, ground.map(darker)) < FILL_RATIO))
      break;
    const tree = recolored(root, scheme, (c) => names.has(hexText(c)) ? { color: hexText(darker(c)), opacity: c.a } : undefined), { faintWords, faintCount } = leftover(tree);
    if (faintCount < best.faint && [...faintWords].every((at) => before.faintWords.has(at)))
      best = { tree, faint: faintCount };
  }
  return best.tree;
}
export function faintSmallTexts(root, scheme) {
  const start = contrastStart(root, scheme, true);
  contrastWalk(root, start, scheme, () => {}, () => {});
  return start.leftover.faintTexts;
}
export function repaired(tree, scheme, raisesSmallText) {
  const root = raisesSmallText ? deepened(tree, scheme) : tree;
  const now = new Map(repairs(root, scheme, raisesSmallText).map((r) => [
    r.node,
    { color: hexText(r.now), ...r.dropsOpacity ? { opacity: 1 } : {} }
  ]));
  const axes = new Map, off = new Map, marks = new Map, fading = new Set;
  contrastWalk(root, contrastStart(root, scheme), scheme, () => {}, () => {}, (node, _, axis) => {
    if (axis)
      axes.set(node, { color: hexText(axis), opacity: axis.a });
  }, (node, back) => off.set(node, dimmed(node, back, scheme)), (node, tone) => marks.set(node, { color: hexText(tone), opacity: tone.a }), (node) => fading.add(node));
  const faded = (c) => ({ color: c, opacity: 0.3 }), fadedPaint = (v) => gradient(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x === gradient(v) ? x.map(faded) : x])) : faded(v);
  for (const node of fading)
    now.set(node, { ...now.get(node), fill: fadedPaint(node.props.fill) });
  const copy = (node) => off.get(node) ?? {
    ...node,
    children: node.children.map(copy),
    props: now.has(node) ? { ...node.props, ...now.get(node) } : axes.has(node) || marks.has(node) ? {
      ...node.props,
      ...marks.has(node) ? { color: marks.get(node) } : {},
      ...axes.has(node) ? { __axisInk: axes.get(node) } : {}
    } : node.props
  };
  return now.size || axes.size || off.size || marks.size ? copy(root) : root;
}
export function contrastProblems(root) {
  const all = [];
  const two = (x) => fixed(x, 2);
  for (const scheme of ["light", "dark"]) {
    const plates = [];
    contrastWalk(root, contrastStart(root, scheme), scheme, (plate) => plates.push(plate), () => {});
    const seen = [];
    for (const plate of plates) {
      if (!seen.some((s) => distance(s.color, plate.color) < 0.02 && same(s.behind, plate.behind) && s.control === plate.control))
        seen.push(plate);
    }
    for (const plate of seen) {
      const r = ratio(plate.color, plate.behind);
      if (r < FILL_RATIO && distance(plate.color, plate.behind) < 0.15) {
        all.push({
          subject: "fill " + hexText(plate.color),
          amount: FILL_RATIO - r,
          scheme,
          text: "the fill " + hexText(plate.color) + " of " + plate.control + " is almost the color behind it, " + hexText(plate.behind) + ": " + two(r) + " to 1. Use " + two(FILL_RATIO) + " or more"
        });
      }
    }
    seen.forEach((a, index) => {
      for (const b of seen.slice(index + 1)) {
        if (!same(a.behind, b.behind) || a.control !== b.control)
          continue;
        const r = ratio(a.color, b.color);
        if (r < STATES_RATIO && distance(a.color, b.color) < 0.15) {
          all.push({
            subject: "states " + sorted([hexText(a.color), hexText(b.color)]).join(" "),
            amount: STATES_RATIO - r,
            scheme,
            text: "two states of " + a.control + " look almost the same: " + hexText(a.color) + " and " + hexText(b.color) + ", " + two(r) + " to 1. " + "Use " + two(STATES_RATIO) + " or more, or a different hue"
          });
        }
      }
    });
  }
  return all;
}

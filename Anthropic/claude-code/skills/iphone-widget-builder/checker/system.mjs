import { n1, quote, unique } from "./values.mjs";
import { colors, distance } from "./contrast.mjs";
import { walk } from "./node.mjs";
import { areaOf, isShade, lettersOf, placed, strength } from "./paint.mjs";
import { SWIFT } from "./swift.mjs";
export const SYSTEM = {
  words: [13, 15, 17, 20],
  numbers: [28, 34, 48],
  weights: ["regular", "medium", "semibold", "bold"],
  sizesInFamily: { small: 4, medium: 4, large: 5, extraLarge: 5, extraWide: 5 },
  margin: 20,
  boxMargin: 16,
  partner: { 15: 13, 17: 15, 20: 15, 28: 15, 34: 15, 48: 15 },
  lineGap: [4, 6],
  icons: [17, 20, 28]
};
const IF_ASKED = `. Only if the person's own words ask for it: keep it, and add "ownLook": true to look.json`;
const hasType = (node, type) => node.type === type || node.children.some((child) => hasType(child, type));
const names = (texts) => unique(texts.map((t) => quote(t.text, 20))).slice(0, 2).join(", ");
function face(texts) {
  const say = (found, words) => found.length ? [names(found) + " " + words] : [], designs = unique(texts.map((t) => t.design)).filter((design) => design !== "monospaced");
  const all = [
    ...say(texts.filter((t) => t.design === "serif"), "is serif: take default or rounded"),
    ...say(texts.filter((t) => t.width !== "standard"), "has a `fontWidth`: take it out"),
    ...say(texts.filter((t) => !SYSTEM.weights.includes(t.weight)), "has a weight outside regular, medium, semibold and bold"),
    ...say(texts.filter((t) => t.design === "monospaced" && (t.text.match(/\p{L}{3,}/gu) ?? []).length > 2), "is monospaced: keep that for digits, codes and short labels"),
    ...say(texts.filter((t) => (t.evenDigits || t.design === "monospaced") && t.size >= SYSTEM.numbers[0]), "has digits of 1 width (`monospacedDigit`, monospaced), which space a large number badly: take it out"),
    ...designs.includes("default") && designs.includes("rounded") ? ["default and rounded are mixed: set 1 `design` on the root"] : []
  ];
  if (all.length)
    return { id: "T1", text: all.join("; ") + IF_ASKED };
}
function sizes(texts, family, archetype, layout) {
  const counted = texts.filter((t) => !(archetype === "board" && t.inControl)), scale = [...SYSTEM.words, ...SYSTEM.numbers], off = unique(counted.map((t) => t.size)).filter((size) => !scale.includes(size)), nearest = (size) => scale.reduce((best, step) => Math.abs(step - size) < Math.abs(best - size) ? step : best), count = unique(counted.map((t) => nearest(t.size))).length;
  if (off.length)
    return {
      id: "T2",
      text: "font sizes off the scale: " + off.slice(0, 4).map((size) => n1(size) + " (take " + nearest(size) + ")").join(", ") + ". Only " + scale.join(", ")
    };
  const shrunk = (layout?.paint ?? []).find((op) => op.op === "text" && op.font.size < op.full && op.font.size < SYSTEM.words[0] - 0.5);
  if (shrunk)
    return {
      id: "T2",
      text: quote(shrunk.lines.map((line) => line.text).join(" "), 24) + " is drawn at " + n1(shrunk.font.size) + " pt. Give it room or fewer words: nothing below " + SYSTEM.words[0]
    };
  if (count > SYSTEM.sizesInFamily[family])
    return { id: "T2", text: count + " font sizes in " + family + ". At most " + SYSTEM.sizesInFamily[family] };
}
function capitals(texts) {
  const found = texts.filter((t) => t.textCase === "uppercase" && /\p{L}{3}/u.test(t.text) || Math.abs(t.tracking) > 0 || (!t.inList || t.inHeader) && /\p{Lu}{4}/u.test(t.text) && /^(?:\p{Lu}{2,}[\s·]+)+\p{Lu}{3,}$/u.test(t.text.trim()));
  if (found.length)
    return { id: "T3", text: names(found) + ": capitals or `tracking`. Write it in sentence case, with no tracking" + IF_ASKED };
}
function margin(layout) {
  const [W, H] = layout.size, gaps = (box) => [box[0], box[1], W - box[2], H - box[3]], sides = ["left", "top", "right", "bottom"], isFace = (op) => layout.controls.some((control) => (op.path + ".").startsWith(control.path + "."));
  for (const op of layout.paint ?? []) {
    if (!Array.isArray(op.local) || strength(op) < 0.08 || op.t?.[1] || op.t?.[2])
      continue;
    const [x, y, w, h] = op.local, frame = placed(op.t, [x, y, x + w, y + h]), isBox = op.op === "fill" && !op.isPicture && (["rrect", "concentric", "capsule"].includes(op.shape) || isFace(op)) && w >= 28 && h >= 28;
    const [what, boxes, least, from] = op.op === "text" ? [quote(op.lines.map((line) => line.text).join(" "), 24), lettersOf(op), SYSTEM.margin - 1.5, -1 / 0] : op.op === "symbol" && !op.isPart && op.size < 40 ? ["an icon", [frame], SYSTEM.margin - 1.5 - w * 0.15, -1 / 0] : isBox ? ["a button or card", [frame], SYSTEM.boxMargin - 1.5, 3] : [undefined, []];
    for (const box of boxes) {
      const at = gaps(box).findIndex((gap) => gap > from && gap < least);
      if (at >= 0)
        return {
          id: "T4",
          text: what + " is " + Math.round(gaps(box)[at]) + " pt from the " + sides[at] + " edge. Text and icons keep " + SYSTEM.margin + ", buttons and boxes " + SYSTEM.boxMargin
        };
    }
  }
}
function pairs(tree, texts, family) {
  const headers = [], seen = texts.filter((t) => t.frame?.every(Number.isFinite) && !t.inButton && !t.isChip), scale = [...SYSTEM.words, ...SYSTEM.numbers], named = (t) => quote(t.text, 16) + " at " + t.size, isInRow = (t) => t.inList && !t.inHeader && family !== "small", found = new Set;
  (function visit(node, path) {
    if (node.type === "Header")
      headers.push(path + ".");
    node.children.forEach((child, index) => visit(child, path + "." + index));
  })(tree, "0");
  for (const a of seen)
    for (const b of seen) {
      const [large, small] = a.size >= b.size ? [a, b] : [b, a], isHero = large.size >= SYSTEM.numbers[0], down = b.frame[1] - a.frame[1] - a.frame[3], across = b.frame[0] - a.frame[0] - a.frame[2], isUnder = down > -0.25 * large.size && down < 11 && b.frame[1] > a.frame[1] && across < 0 && a.frame[0] < b.frame[0] + b.frame[2], isNear = across < 12 || headers.some((header) => a.path.startsWith(header) && b.path.startsWith(header)), isBeside = across >= -1 && isNear && Math.abs(a.frame[1] + a.frame[3] - b.frame[1] - b.frame[3]) < 0.3 * large.size, gap = SYSTEM.lineGap[large.size > SYSTEM.words[0] && family !== "small" ? 1 : 0], wanted = SYSTEM.partner[large.size], least = family === "small" && isHero ? scale[scale.indexOf(wanted) - 1] : wanted;
      if (a === b || !(isUnder || isBeside))
        continue;
      if (isBeside && !isHero && a.size !== b.size)
        found.add(named(a) + " and " + named(b) + " share a line: give them 1 size");
      else if (isUnder && !isHero && isInRow(a) && isInRow(b) && a.size !== b.size)
        found.add(named(a) + " and " + named(b) + " stand in 1 row: 15 over 15, or 13 over 13");
      else if (small.size < least && a.inHeader === b.inHeader)
        found.add(named(large) + " and " + named(small) + " jump too far: " + least + " or more for the small one, or the large one lower");
      else if (isUnder && a.size === b.size && a.weight === "regular" && b.weight === "semibold" && seen.some((c) => c.weight === "semibold" && c.size === a.size && c.frame[0] === a.frame[0] && c.frame[1] < a.frame[1]) && down < 2 * gap - 1.6)
        found.add(quote(b.text, 16) + " starts a row too close under " + quote(a.text, 16) + ": " + 2 * gap + " pt between rows");
      else if (isUnder && !isHero && a.size >= b.size && down < gap - 0.6)
        found.add(quote(a.text, 16) + " and " + quote(b.text, 16) + " stand too close: " + gap + " pt between them");
    }
  if (found.size)
    return { id: "T6", text: [...found].slice(0, 3).join("; ") };
}
function squeezedList(layout) {
  let found;
  walk(layout.fitted, ({ type, props }) => {
    if (type === "List" && (props.__scale < 1 || props.__spacing < (props.spacing ?? SWIFT.Node.listSpacing) - 1.5))
      found = true;
  });
  if (found)
    return {
      id: "T4",
      text: "the app moves the rows of the List closer, or draws them smaller, to fit 1 more. Give the List `spacing` 2 at most (with none it is " + SWIFT.Node.listSpacing + "), put the air inside the row, and compute its height so that whole rows fill the room"
    };
}
function rows(tree, texts, family) {
  const found = [];
  (function visit(node, path) {
    node.children.forEach((child, index) => {
      const at = path + "." + index, sizes = unique(texts.filter((t) => (t.path + ".").startsWith(at + ".") && !(t.isChip && t.size === SYSTEM.words[1])).map((t) => t.size));
      if (node.type === "List" && child.type !== "Header" && family !== "small" && sizes.length > 1)
        found.push("a row of the List has the sizes " + sizes.join(", ") + ": 1 size for its title, lines, value and button");
      visit(child, at);
    });
  })(tree, "0");
  if (found.length)
    return { id: "T6 rows", text: unique(found).slice(0, 2).join("; ") };
}
function besideButton(texts, layout, family) {
  const seen = texts.filter((t) => t.frame && t.inList && !t.inHeader);
  for (const { frame: [x, y, , height], path } of family === "small" ? [] : layout.controls) {
    if (height > 44 || !seen.some((t) => t.inButton && (t.path + ".").startsWith(path + ".")))
      continue;
    const alone = seen.find((t) => {
      const [left, top, width, tall] = t.frame, before = seen.filter((u) => u !== t && Math.abs(u.frame[1] - top) < 2 && u.frame[0] < left), isInColumn = (u) => u !== t && !u.inButton && Math.abs(u.frame[0] + u.frame[2] - left - width) < 20 && u.frame[0] > before[0].frame[0] + 12 && u.frame[1] < y + height && u.frame[1] + u.frame[3] > y;
      return !t.inButton && t.text.length <= 12 && x - left - width > -1 && x - left - width < 20 && top < y + height && top + tall > y && Math.abs(top + tall / 2 - y - height / 2) > 3 && before.length && before.every((u) => left - u.frame[0] - u.frame[2] > 12) && !seen.some(isInColumn);
    });
    if (alone)
      return {
        id: "T16",
        text: quote(alone.text, 16) + ' stands beside the button, above or below its middle. Put it right after the text at its left, as a 2nd Text with fixedSize ("Ana · 9:20"), or center it in the row'
      };
  }
}
function columns(texts) {
  const large = texts.filter((t) => t.frame && t.size > SYSTEM.words[1] && t.size < SYSTEM.numbers[0] && !t.inButton), onLine = (a) => large.filter((b) => b.size === a.size && Math.abs(b.frame[1] - a.frame[1]) < 2), wide = large.find((a) => unique(onLine(a).map((b) => Math.round(b.frame[0] / 4))).length >= 3);
  if (wide)
    return {
      id: "T6 columns",
      text: "3 or more texts at " + wide.size + " stand side by side: 13 for columns, steps and labels of a graphic, 15 at most" + IF_ASKED
    };
}
function wordsOnButton(texts, layout) {
  for (const {
    frame: [x, y, width, height],
    path
  } of layout.controls)
    for (const t of height >= 32 && width < layout.size[0] ? texts : []) {
      const gap = y - t.frame?.[1] - t.frame?.[3];
      if (t.inButton && (t.path + ".").startsWith(path + "."))
        continue;
      if (!t.inControl && gap > -2 && gap < 6.4 && t.frame[0] < x + width && x < t.frame[0] + t.frame[2] && texts.some((u) => u.inButton && (u.path + ".").startsWith(path + ".")))
        return {
          id: "T6 button",
          text: quote(t.text, 20) + " almost touches the button under it. 8 pt between them: fewer lines, or a button of 36"
        };
    }
}
function largeButton(texts, layout, family) {
  const tall = layout.controls.find(({ frame, path }) => frame[3] > 40.5 && frame[3] < 56 && texts.filter((t) => t.inButton && !t.inList && (t.path + ".").startsWith(path + ".")).length === 1);
  if (tall && ["small", "medium"].includes(family))
    return { id: "T9", text: "a button is " + Math.round(tall.frame[3]) + " pt tall. 40 at most in small and medium, 36 beside text" };
}
function iconButton(texts, layout) {
  const symbols = (layout.paint ?? []).filter((op) => op.op === "symbol");
  for (const {
    frame: [x, , width, height],
    path
  } of layout.controls) {
    const isIn = (part) => (part.path + ".").startsWith(path + "."), words = texts.filter((t) => t.inButton && t.frame && isIn(t)), icons = symbols.filter(isIn);
    if (words.length !== 1 || icons.length !== 1 || height > 48 || width > 200)
      continue;
    const icon = placed(icons[0].t, [
      icons[0].local[0],
      icons[0].local[1],
      icons[0].local[0] + icons[0].local[2],
      icons[0].local[1] + icons[0].local[3]
    ]), [left, , across] = words[0].frame, gap = left - icon[2], more = x + width - left - across - (icon[0] - x);
    if (gap > -1 && Math.abs(more) < 20 && (gap < 3.4 || gap > 8.6 || more < 1.4))
      return {
        id: "T10",
        text: "the button " + quote(words[0].text, 16) + ": 4 to 8 pt between icon and word, and 4 more padding after the word. Take `main` or `quiet` with `icon`"
      };
  }
}
function trendFirst(tree) {
  let found;
  (function visit(node) {
    const [first, second] = node.children;
    if (node.type === "HStack" && node.props.background === undefined && first?.type === "Icon" && /^(trend|arrow|caret)-(up|down)/.test(first.props.name) && second?.type === "Text")
      found = first.props.name;
    if (node.type !== "Button")
      node.children.forEach(visit);
  })(tree);
  if (found !== undefined)
    return { id: "T11", text: "the icon " + quote(found, 20) + " before its words breaks their left edge. Put it after them" };
}
function smallHero(tree, texts, layout, family) {
  const seen = texts.filter((t) => t.frame && !t.inButton), lead = seen.reduce((best, t) => t.size > (best?.size ?? 0) ? t : best, undefined);
  const known = new Set(texts.map((t) => t.path)), hasHero = texts.some((t) => t.inButton && t.size >= SYSTEM.numbers[0] && /\d|\p{L}{2}/u.test(t.text)) || (layout.paint ?? []).some((op) => op.op === "text" && !known.has(op.path) && strength(op) >= 0.08 && (op.full ?? op.font.size) >= SYSTEM.numbers[0]);
  if (family === "small" || !lead || hasHero || lead.size >= SYSTEM.numbers[0] || hasType(tree, "Header") || hasType(tree, "Dots"))
    return;
  if (seen.some((t) => t.inList && t.size === lead.size))
    return;
  const [x, y, width, height] = lead.frame, beside = [...texts.map((t) => t.frame), ...layout.controls.map((control) => control.frame)].filter((frame) => frame && frame[0] >= x + width && frame[1] < y + height + 8 && frame[1] + frame[3] > y), room = Math.min(layout.size[0] - SYSTEM.margin, ...beside.map((frame) => frame[0] - 12)) - x;
  if (lead.size < SYSTEM.words.at(-1) || lead.text.length * 0.6 * SYSTEM.numbers[0] <= room)
    return {
      id: "T12",
      text: "the largest text, " + quote(lead.text, 20) + ", is " + lead.size + ". The key value or word leads: 28 or 34, 20 only if it is long" + IF_ASKED
    };
}
function noMotif(tree, layout, family) {
  const ground = colors(tree.props.containerBackground, "light")?.[0], boxOf = (op) => placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]]), isFace = (box) => layout.controls.some(({ frame: [x, y, width, height] }) => height <= 48 && Math.abs(box[0] - x) < 1.5 && Math.abs(box[1] - y) < 1.5 && Math.abs(box[2] - x - width) < 1.5), shows = (op) => {
    if (["chart", "gauge", "dots", "progress"].includes(op.op) || op.op === "stroke" && op.trim)
      return true;
    if (op.op === "symbol")
      return !op.isPart && op.size >= SYSTEM.icons[2];
    if (op.op !== "fill" || !Array.isArray(op.local) || areaOf(boxOf(op)) < 600 || isFace(boxOf(op)))
      return false;
    const area = areaOf(boxOf(op));
    if (area >= 2500 && area < 0.6 * layout.size[0] * layout.size[1])
      return true;
    return op.shape === "path" || strength(op) > 0.8 && (colors(op.style, "light") ?? []).some((fill) => distance(fill, ground) > 0.25);
  };
  if (ground && family === "medium" && !hasType(tree, "List") && !(layout.paint ?? []).some(shows))
    return {
      id: "T13",
      text: "the motif does not show. Let 1 flat thing of the subject carry data: its own sign or tag, a level, a ring, a bar, a chart, a large Icon. A box round the number is no motif" + IF_ASKED
    };
}
function touching(layout) {
  const boxOf = ({ t, local: [x, y, w, h] }) => placed(t, [x, y, x + w, y + h]), painted = (layout.paint ?? []).filter((op) => Array.isArray(op.local) && strength(op) >= 0.08), middles = [
    ...painted.filter((op) => ["text", "symbol"].includes(op.op) || op.isPicture).map(boxOf),
    ...layout.controls.map(({ frame }) => boxOf({ local: frame }))
  ].map((box) => [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2]);
  const plates = painted.filter((op) => ["fill", "stroke"].includes(op.op) && op.shape !== "path").map(boxOf).filter((box) => box[3] - box[1] >= 28 && box[3] - box[1] <= 48 && box[2] - box[0] <= 120).filter((box) => middles.some(([x, y]) => x > box[0] && x < box[2] && y > box[1] && y < box[3]));
  for (const a of plates)
    for (const b of plates)
      if (Math.abs(a[0] - b[0]) < 1.5 && Math.abs(a[2] - b[2]) < 1.5 && b[1] - a[3] > -1 && b[1] - a[3] < 6.4)
        return {
          id: "T14",
          text: "chips or buttons of 2 rows stand " + Math.max(0, Math.round(b[1] - a[3])) + " pt apart. 8 or more: make them lower (32 or 36), or the rows taller"
        };
}
const REFRESH = /^arrows?-clockwise$/;
function refreshOffLine(layout) {
  const pages = layout.controls.find((control) => control.action === "__page"), icon = (layout.paint ?? []).find((op) => op.op === "symbol" && REFRESH.test(op.name));
  if (!pages || !icon)
    return;
  const [, top, , bottom] = placed(icon.t, [icon.local[0], icon.local[1], icon.local[0] + icon.local[2], icon.local[1] + icon.local[3]]), off = Math.abs((top + bottom) / 2 - pages.frame[1] - pages.frame[3] / 2);
  if (off > 1.5 && off < 24)
    return {
      id: "T15",
      text: "the icon of Refresh is " + Math.round(off) + ' pt off the line of the page buttons. The same top and height as the Header, frameAlign "trailing"'
    };
}
function cornerIcon(tree, layout) {
  const [W, H] = layout.size, gaps = (box) => [box[0], box[1], W - box[2], H - box[3]], boxOf = ({ t, local: [x, y, w, h] }) => placed(t, [x, y, x + w, y + h]), middleOf = (box) => (box[1] + box[3]) / 2, painted = (layout.paint ?? []).filter((op) => Array.isArray(op.local)), boxes = painted.filter((op) => ["fill", "stroke"].includes(op.op) && strength(op) >= 0.04).map(boxOf).filter((box) => gaps(box).every((gap) => gap > 3)), words = painted.filter((op) => op.op === "text").flatMap((op) => op.lines.map(({ x, y }) => placed(op.t, [x, y - 0.35 * op.font.size, x, y - 0.35 * op.font.size])[1])), rows = [];
  (function visit(node, path) {
    node.children.forEach((child, index) => {
      if (node.type === "List" && child.type !== "Header")
        rows.push(path + "." + index + ".");
      else
        visit(child, path + "." + index);
    });
  })(tree, "0");
  for (const control of layout.controls) {
    const [x, y, width, height] = control.frame, others = layout.controls.filter((other) => other !== control), parts = painted.filter((op) => (op.path + ".").startsWith(control.path + ".") && !["clip", "unclip"].includes(op.op)), [symbol] = parts;
    if (parts.length !== 1 || symbol.op !== "symbol" || symbol.isPart || symbol.size >= SYSTEM.icons[2] || symbol.t?.[1] || symbol.t?.[2])
      continue;
    if (rows.some((row) => (control.path + ".").startsWith(row)))
      continue;
    if (others.some((other) => other.action === control.action && Math.abs(other.frame[0] - x) < 1))
      continue;
    const icon = boxOf(symbol), gap = gaps(icon), own = gaps([x, y, x + width, y + height]), across = gap[0] < gap[2] ? 0 : 2, down = gap[1] < gap[3] ? 1 : 3, isNear = (line, within = 2.5) => Math.abs(line - middleOf(icon)) < within;
    if (gap[across] > SYSTEM.margin + 12 || gap[down] > SYSTEM.margin + (REFRESH.test(symbol.name) ? 24 : 12))
      continue;
    if (boxes.some((box) => box[0] <= icon[0] && box[1] <= icon[1] && box[2] >= icon[2] && box[3] >= icon[3]))
      continue;
    const isLevel = words.some((line) => isNear(line)) || painted.some((op) => op !== symbol && op.op === "symbol" && isNear(middleOf(boxOf(op)))) || others.some(({ action, frame }) => isNear(frame[1] + frame[3] / 2, action === "__page" ? 24 : 2.5)), off = [...isLevel ? [] : [down], across].filter((side) => gap[side] > SYSTEM.margin + 3);
    if (!off.length)
      continue;
    const [v, h] = [down, across].map((side) => off.includes(side) || gap[side] - own[side] < 1 && gap[(side + 2) % 4] - own[(side + 2) % 4] > 2 ? ["Leading", "top", "Trailing", "bottom"][side] : ""), steps = [
      off.some((side) => gap[side] - own[side] >= 1) && 'Write Icon(name, { width: 32, height: 32, frameAlign: "' + (v ? v + h : h.toLowerCase()) + '" }). With `round` it is the 5th value, after args: round(name, label, action, {}, { frameAlign }). On the Button or a stack frameAlign does not move the icon. No padding or size on the Button',
      off.some((side) => Math.abs(own[side] - SYSTEM.margin) > 2) && "Move the Button to " + SYSTEM.margin + " from that edge"
    ];
    return {
      id: "T17",
      text: "the icon " + quote(symbol.name, 24) + " is " + off.map((side) => Math.round(gap[side]) + " pt from the " + ["left", "top", "right", "bottom"][side] + " edge").join(" and ") + ". An icon in a corner keeps " + SYSTEM.margin + ". " + steps.filter(Boolean).join(". ")
    };
  }
}
const TICK = /^(check-)?(circle|square)$/;
function icons(tree) {
  const off = new Set, marks = new Set, [plain, inTile, picture] = SYSTEM.icons;
  walk(tree, (node) => {
    const { type, props } = node, all = node.children.filter((child) => child.type === "Icon");
    for (const icon of all)
      if (all.filter((other) => other.props.name === icon.props.name).length >= 3)
        marks.add(icon);
    if (type === "Icon" && !marks.has(node) && props.hidden !== true && props.font < picture && props.font !== plain && !(props.font === inTile && (props.width === 36 || TICK.test(props.name))))
      off.add(props.font);
  });
  if (off.size)
    return {
      id: "T7",
      text: "icons at " + [...off].join(", ") + ". 1 size: " + plain + " (" + inTile + " in a tile of 36 or as a tick, " + picture + " or more as a picture)"
    };
}
function crowdedHeader(tree, layout) {
  const pages = layout.controls.filter((control) => control.action === "__page"), onLine = ([, y, , height]) => pages.some(({ frame }) => Math.abs(frame[1] + frame[3] / 2 - y - height / 2) < 12), start = Math.min(...pages.map(({ frame }) => frame[0]));
  if (!pages.length)
    return;
  let hasIcon = false;
  walk(tree, (node) => {
    if (node.type === "Header")
      hasIcon ||= node.children.some((part) => part.type !== "Button" && hasType(part, "Icon"));
  });
  if (hasIcon || layout.controls.filter((control) => control.action !== "__page" && onLine(control.frame) && control.frame[0] > start).length > 1)
    return {
      id: "T8",
      text: "the line of the page buttons is crowded. It holds 1 short Text with no icon, and Refresh at most"
    };
}
function tooTall(layout) {
  const over = layout.content[3] - (layout.size[1] - 2 * layout.inset);
  if (over > 0.5)
    return { id: "T4", text: "the content is " + Math.ceil(over) + " pt too tall, so the margins shrink. Take it from a height or a gap" };
}
function bottom(layout, family) {
  const H = layout.size[1], boxes = (layout.paint ?? []).filter((op) => Array.isArray(op.local) && !["clip", "unclip"].includes(op.op) && strength(op) >= 0.08).flatMap((op) => op.op === "text" ? lettersOf(op) : [placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]])]).filter((box) => box[3] - box[1] < H - 2);
  if (!["small", "medium"].includes(family) || !boxes.length)
    return;
  const over = Math.min(...boxes.map((box) => box[1])), under = H - Math.max(...boxes.map((box) => box[3]));
  if (under >= 36 && under - over > 8)
    return {
      id: "T4",
      text: "the content ends " + Math.round(under) + " pt over the bottom edge. Let the last part end at the margin of " + SYSTEM.margin + ": larger type, taller rows, or a Spacer before it"
    };
}
function largeRoom(texts, layout, family) {
  const H = layout.size[1], shown = (layout.paint ?? []).filter((op) => Array.isArray(op.local) && !["clip", "unclip"].includes(op.op) && strength(op) >= 0.08), words = shown.filter((op) => op.op === "text").flatMap(lettersOf), boxes = shown.filter((op) => op.op !== "text").map(({ t, local: [x, y, w, h] }) => placed(t, [x, y, x + w, y + h])).filter((box) => box[3] - box[1] < H - 2), limit = { large: 64, extraLarge: 100, extraWide: 64 }[family];
  if (!limit || words.length < 4 || shown.some((op) => op.isPicture || op.op === "chart" && op.local[3] >= H - 2))
    return;
  const first = words.reduce((high, box) => box[1] < high[1] ? box : high), over = Math.min(first[1], ...boxes.filter((box) => box[0] < first[2]).map((box) => box[1])), under = H - Math.max(...[...words, ...boxes].map((box) => box[3])), last = texts.filter((t) => t.frame).reduce((low, t) => t.frame[1] > (low?.frame[1] ?? -1 / 0) ? t : low, undefined), more = "Fill the room with more data (the next days, history, a breakdown, more rows), not with gaps";
  if (over >= 31 && under >= 44 && Math.abs(under - over) < 20 && first[0] < SYSTEM.margin + 6)
    return {
      id: "T19",
      text: "the content floats in the middle: it starts " + Math.round(over) + " pt under the top edge, and " + Math.round(under) + " pt are empty at the bottom. Start at the top margin of " + SYSTEM.margin + " and end at the bottom one. " + more
    };
  if (under >= limit && under - over >= 20 && !last?.inList)
    return { id: "T19", text: "the content ends " + Math.round(under) + " pt over the bottom edge. End at the margin of " + SYSTEM.margin + ". " + more };
}
function headBand(layout) {
  const [W, H] = layout.size, boxOf = ({ t, local: [x, y, w, h] }) => placed(t, [x, y, x + w, y + h]), painted = (layout.paint ?? []).filter((op) => Array.isArray(op.local) && strength(op) >= 0.04), words = painted.filter((op) => op.op === "text").flatMap(lettersOf);
  for (const op of painted) {
    if (op.op !== "fill" || op.isPicture || op.shape === "path")
      continue;
    const [left, top, right, end] = boxOf(op), inside = words.filter((box) => box[3] <= end + 1);
    if (left > 1.5 || top > 1.5 || W - right > 1.5 || end < 24 || end > 0.6 * H || !inside.length)
      continue;
    if (words.some((box) => box[1] < end - 1 && box[3] > end + 1))
      continue;
    const over = Math.min(...inside.map((box) => box[1])), under = end - Math.max(...inside.map((box) => box[3])), next = Math.min(...words.filter((box) => box[1] >= end - 1).map((box) => box[1])) - end, all = [
      under < 15.5 && over - under > 6 && "its words have " + Math.round(over) + " pt over them and " + Math.round(under) + " under them. Make the band " + Math.round(over - under) + " taller, or center them in it. A band is 52 or more: there a Header of height 32 starts 10 from the top, and in medium 2 rows of 44 fit from 57 down",
      next < 10.5 && "the first row starts " + Math.max(0, Math.round(next)) + " pt under it. 12 or more"
    ].filter(Boolean);
    if (all.length)
      return { id: "T18", text: "the band at the top: " + all.join("; ") };
  }
}
function finish(tree) {
  let shadows = 0, hasRim = false;
  walk(tree, (node) => {
    if (node.props.shadow !== undefined)
      shadows++;
    if (isShade(node.props.stroke) && node.props.trim === undefined && node.type !== "Path")
      hasRim = true;
  });
  const ground = colors(tree.props.containerBackground, "light") ?? [], all = [
    ...shadows > 1 ? [shadows + " shadows"] : [],
    ...hasRim ? ["a lit rim"] : [],
    ...ground.some((a) => ground.some((b) => distance(a, b) > 0.16)) ? ["a strong gradient as the ground"] : []
  ];
  if (all.length)
    return { id: "T5", text: all.join(", ") + ". Make it flat: 1 ground color, no rim, no shadows" + IF_ASKED };
}
export function systemLines(tree, facts, layout, family, archetype) {
  return [
    face(facts.texts),
    sizes(facts.texts, family, archetype, layout),
    capitals(facts.texts),
    layout && (tooTall(layout) ?? squeezedList(layout) ?? margin(layout) ?? bottom(layout, family)),
    layout && headBand(layout),
    layout && archetype !== "board" && largeRoom(facts.texts, layout, family),
    finish(tree),
    layout && pairs(tree, facts.texts, family),
    layout && rows(tree, facts.texts, family),
    layout && columns(facts.texts),
    layout && archetype !== "board" && archetype !== "tiles" && largeButton(facts.texts, layout, family),
    trendFirst(tree),
    layout && besideButton(facts.texts, layout, family),
    layout && refreshOffLine(layout),
    layout && archetype !== "board" && archetype !== "tiles" && cornerIcon(tree, layout),
    layout && archetype !== "board" && touching(layout),
    layout && noMotif(tree, layout, family),
    layout && archetype !== "board" && archetype !== "tiles" && smallHero(tree, facts.texts, layout, family),
    layout && iconButton(facts.texts, layout),
    layout && wordsOnButton(facts.texts, layout),
    archetype !== "board" && icons(tree),
    layout && crowdedHeader(tree, layout)
  ].filter(Boolean).map((line) => ({ ...line, isOwn: true }));
}

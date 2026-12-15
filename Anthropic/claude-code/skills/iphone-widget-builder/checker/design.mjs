import { bool, dbl, finite, fixed, isObject, n1, quote, rounded, shareOf, str, unique } from "./values.mjs";
import { CONTROLS } from "./kinds.mjs";
import { color, colors, distance, faintSmallTexts, hexText, luminance, repairs } from "./contrast.mjs";
import { walk } from "./node.mjs";
import { SMALLEST_FONT, fontSize } from "./styling.mjs";
import { areaOf, isShade, placed, shared, strength } from "./paint.mjs";
import { DESIGN, designInLayout } from "./design-layout.mjs";
import { principleLines } from "./principles.mjs";
import { systemLines } from "./system.mjs";
import { overList } from "./words.mjs";
import { groupOpacity } from "../picture.mjs";
const FILLER = [/\btap (to|here|on)\b/i, /last (updated|checked)/i, /^updated\b/i];
export function designFacts(tree, layout) {
  const facts = { texts: [], graphics: [], controls: 0 };
  const visit = (node, path, from) => {
    const p = node.props;
    if (bool(p.hidden) === true || bool(p.__gone) === true)
      return;
    const mine = { ...from };
    const size = fontSize(p.font);
    if (size !== undefined)
      mine.size = size;
    if (str(p.weight) !== undefined)
      mine.weight = str(p.weight);
    if (str(p.design) !== undefined)
      mine.design = str(p.design);
    if (str(p.fontWidth) !== undefined)
      mine.width = str(p.fontWidth);
    if (str(p.textCase) !== undefined)
      mine.textCase = str(p.textCase);
    if (bool(p.monospacedDigit) !== undefined)
      mine.evenDigits = bool(p.monospacedDigit);
    if (dbl(p.tracking) !== undefined)
      mine.tracking = dbl(p.tracking);
    if (p.color !== undefined)
      mine.color = p.color;
    mine.opacity *= shareOf(p.opacity) ?? 1;
    const isControl = CONTROLS.has(node.type);
    if (isControl && !from.inControl && !from.inList)
      facts.controls += 1;
    mine.inControl = from.inControl || isControl;
    mine.inButton = from.inButton || node.type === "Button";
    mine.inList = from.inList || node.type === "List";
    mine.inHeader = from.inHeader || node.type === "Header";
    const frame = layout?.marks[path], isSeen = !layout || frame !== undefined;
    if (node.type === "Text") {
      if (!isSeen || (node.text ?? "") === "") {} else {
        const c = mine.color === undefined ? undefined : color(mine.color, "light");
        facts.texts.push({
          text: node.text,
          size: mine.size,
          weight: mine.weight,
          design: mine.design,
          width: mine.width,
          textCase: mine.textCase,
          tracking: mine.tracking,
          evenDigits: mine.evenDigits === true,
          opacity: mine.opacity * (c?.a ?? 1),
          inControl: mine.inControl,
          inButton: mine.inButton,
          isChip: p.background !== undefined,
          inList: mine.inList,
          inHeader: mine.inHeader === true,
          path,
          frame
        });
      }
    } else if (["Chart", "Gauge", "Progress", "Image", "Dots"].includes(node.type)) {
      if (isSeen)
        facts.graphics.push(node.type);
    } else if (node.type === "Circle" && isSeen && (p.trim !== undefined || p.stroke !== undefined && p.lineWidth !== undefined)) {
      facts.graphics.push("ring");
    } else if (node.type === "Path" && isSeen) {
      facts.graphics.push("Path");
    }
    node.children.forEach((child, index) => visit(child, path + "." + index, mine));
  };
  visit(tree, "0", { size: 17, weight: "regular", design: "default", width: "standard", color: undefined, opacity: 1, inControl: false, inList: false });
  facts.largest = facts.texts.length ? Math.max(...facts.texts.map((t) => t.size)) : 0;
  facts.signature = new Set([...facts.texts.map((t) => t.text), ...facts.graphics]);
  return facts;
}
export function designProblems(raw, tree, family, look, layout) {
  const all = [];
  const facts = designFacts(tree, layout);
  const archetype = look?.archetype ?? "";
  let tiny = 1 / 0;
  walk(raw, (node) => {
    if (typeof node.props.font === "number" && bool(node.props.hidden) !== true)
      tiny = Math.min(tiny, node.props.font);
  });
  if (tiny < SMALLEST_FONT)
    all.push({ id: "D1", text: "text at " + n1(tiny) + " pt. Nothing below " + n1(SMALLEST_FONT) });
  const room = layout && [layout.inset, layout.inset, layout.size[0] - 2 * layout.inset, layout.size[1] - 2 * layout.inset];
  if (family === "small") {
    const pieces = facts.texts.filter((t) => !t.inList && !t.inControl).length + facts.graphics.filter((type) => type !== "Path").length;
    if (pieces > DESIGN.pieces && archetype !== "headline")
      all.push({ id: "D6", text: pieces + " pieces of information. The small family holds one idea: at most " + DESIGN.pieces });
    if (facts.controls > DESIGN.controls && archetype !== "board" && archetype !== "tiles") {
      all.push({ id: "D6", text: facts.controls + " controls. At most 2 beside the hero in the small family" });
    }
  }
  for (const piece of facts.texts) {
    if (FILLER.some((word) => word.test(piece.text))) {
      all.push({ id: "D8", text: quote(piece.text, 40) + " says what the person knows. No instructions, no time of the last update" });
      break;
    }
  }
  if (layout)
    all.push(...designInLayout(tree, facts, layout, room, family, all));
  if (facts.texts.length > 1) {
    const hero = facts.texts.reduce((best, t) => best.size < t.size ? t : best);
    if (!facts.texts.some((t) => hero.size >= t.size * 1.3 || hero.weight !== t.weight || Math.abs(hero.opacity - t.opacity) >= 0.25)) {
      all.push({
        id: "D10",
        text: "in a tinted Home Screen all texts look the same. Set the hero apart by size (1.3 x), weight or opacity (0.25), not by hue"
      });
    }
  }
  const hasCornerLine = all.some((line) => line.id === "D11" && line.text.endsWith('"concentric"'));
  if (layout)
    all.push(...principleLines(tree, facts, layout, family).filter((line) => line.id !== "S21" || !hasCornerLine));
  all.push(...ownDesign(tree, family, layout, archetype), ...systemLines(tree, facts, layout, family, archetype));
  return all;
}
export function ownDesign(tree, family, layout, archetype = "") {
  const all = [], add = (id, text) => {
    if (!all.some((p) => p.id === id))
      all.push({ id, isOwn: true, text });
  };
  const hollow = new Map, filled = new Set((layout?.paint ?? []).filter((op) => op.op === "fill" && Array.isArray(op.local)).map((op) => placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]]).map(Math.round).join(" ")));
  for (const op of layout?.paint ?? []) {
    if (op.op !== "stroke" || !["capsule", "rrect", "rect"].includes(op.shape) || !Array.isArray(op.local) || op.local[3] <= 24 || op.local[3] < op.local[2] * 1.5)
      continue;
    if (filled.has(placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]]).map(Math.round).join(" ")))
      continue;
    const key = Math.round(op.local[2]) + "x" + Math.round(op.local[3]);
    hollow.set(key, (hollow.get(key) ?? 0) + 1);
  }
  if (Math.max(0, ...hollow.values()) >= 5)
    add("G20", Math.max(...hollow.values()) + " hollow bars stand where a history will be, which looks like a wireframe. A day with no entry is a dot on the base line, and a bar grows out of its dot (see DATA SHAPES)");
  const points = (node) => (Array.isArray(node.props.data) ? node.props.data.slice(0, 200) : []).map((d) => isObject(d) ? { x: d.x, y: finite(d.y), series: d.series } : { x: 0, y: finite(d) }).filter((d) => d.y !== undefined);
  let controls = 0;
  walk(tree, (node) => {
    if (CONTROLS.has(node.type))
      controls++;
  });
  (function visit(node) {
    const p = node.props;
    if (bool(p.hidden) === true)
      return;
    if (node.type === "Chart") {
      const data = points(node), ys = data.map((d) => d.y), low = Math.min(...ys), high = Math.max(...ys), kind = ["line", "area", "point"].includes(str(p.type)) ? str(p.type) : "bar";
      if (kind === "bar" && data.length > 1 && data.every((d) => typeof d.x === "number")) {
        add("G2", 'the bars of this Chart have a number as x, or no x, so iOS draws them as thin sticks. Give each bar a name: data: [{x: "Mon", y: 3}, ...]');
      }
      const isFlat = (kind === "line" || kind === "area") && ys.length > 0 && high === low;
      if (!ys.some((y) => y !== 0) || isFlat) {
        add("G7", (!ys.length ? "this Chart has no values, so iOS draws nothing in its room" : isFlat && ys.length === 1 ? "this Chart has 1 value, which gives no shape" : isFlat && high !== 0 ? "all values of this Chart are the same, so iOS draws a flat " + (kind === "area" ? "block" : "line") : "this Chart has no value but 0, so it looks empty") + ". Until there is a shape to show, leave the Chart out, and give its room to the drawn thing in its empty form and to what is true already: the goal, the plan, the next step");
      }
    }
    if (CONTROLS.has(node.type)) {
      const parts = function said(n) {
        return bool(n.props.hidden) === true || bool(n.props.privacy) === true ? [] : [n, ...n.children.flatMap(said)];
      }(node);
      if (parts.some((n) => n.type === "Icon" || n.type === "Image" || n.type === "Path" && controls <= 6) && !parts.some((n) => n.type === "Text" && n.text || str(n.props.label)))
        add("G21", 'a control shows no word, so VoiceOver has no name for it. Say what it does: `label: "Undo"` on the ' + node.type);
    }
    if (node.type === "Gauge" && !["linear", "linearCapacity"].includes(str(p.style)) && !(dbl(p.scale) > 1)) {
      const side = Math.max(...[p.width, p.height, p.minWidth, p.minHeight].map((v) => dbl(v) ?? 0));
      if (side >= 70)
        add("G3", "a round Gauge is 58 x 58 pt in any frame, so it stands small in its frame of " + rounded(side) + " pt. For a larger ring draw it: a ZStack of a faint Circle, a Circle with `trim` and `rotation: -90`, and a Text");
    }
    for (const child of node.children)
      visit(child);
  })(tree);
  for (const scheme of ["light", "dark"]) {
    const far = repairs(tree, scheme).filter((r) => distance(r.was, r.seen) >= 0.35 && (dbl(r.node.props.opacity) ?? 1) >= 1);
    if (!far.length)
      continue;
    const names = unique(far.map((r) => r.node.type === "Icon" ? "Icon " + (str(r.node.props.name) ? quote(r.node.props.name) : "with no name") : quote(r.node.text ?? "a date", 20)));
    add("G9", names.slice(0, 3).join(", ") + (names.length > 3 ? " and " + (names.length - 3) + " more" : "") + ": the first, " + hexText(far[0].was) + ", has " + fixed(far[0].ratio, 1) + " to 1 on what is behind it in " + scheme + " mode, so iOS draws it in " + hexText(far[0].seen) + " instead. Choose colors that need no repair: a darker ground for light ink, or dark ink on this ground");
  }
  for (const scheme of ["light", "dark"]) {
    const faint = unique(faintSmallTexts(tree, scheme).map((node) => quote(node.text ?? "a date", 20)));
    if (faint.length)
      add("G30", faint.slice(0, 3).join(", ") + (faint.length > 3 ? " and " + (faint.length - 3) + " more" : "") + ": small text with less than 4.5 to 1 on what is behind it in " + scheme + " mode. Keep the hue fresh: make the ground lighter and the ink a very dark tone of it. Or, for blue, violet and green, make EACH stop deep under white ink");
  }
  const night = colors(tree.props.containerBackground, "dark");
  if (night?.length && night.reduce((sum, c) => sum + luminance(c), 0) / night.length > 0.35) {
    add("G15", "the ground is bright in dark mode. Give it a twin for the night, the same hue and deep: `containerBackground: {light, dark}`, or such a pair as each stop of the gradient, and inks as pairs too");
  }
  if (!layout?.paint)
    return all;
  const shown = layout.paint.filter((op) => Array.isArray(op.local) && op.op !== "clip" && op.op !== "unclip" && strength(op) >= 0.05);
  const ghosts = shown.filter((op) => op.op === "fill" && !op.isPicture && strength(op) <= 0.2 && op.local[3] > 30 && op.local[2] < op.local[3]).map((op) => placed(op.t, [op.local[0], op.local[1], op.local[0] + op.local[2], op.local[1] + op.local[3]])).filter((box) => !shown.some((o) => o.op === "fill" && strength(o) > 0.2 && shared(placed(o.t, [o.local[0], o.local[1], o.local[0] + o.local[2], o.local[1] + o.local[3]]), box) > 0.05 * areaOf(box) && o.local[2] <= box[2] - box[0] + 1));
  if (ghosts.filter((a) => ghosts.filter((b) => Math.abs(b[2] - b[0] - (a[2] - a[0])) < 1 && Math.abs(b[3] - a[3]) < 2).length >= 4).length >= 4) {
    add("G17", "a row of empty ghost bars. An empty history is no content: leave it out until it has values, and give the room to the drawn thing and to the goal, the plan or the next step");
  }
  if (family === "small" && archetype !== "board" && archetype !== "tiles") {
    const taken = (layout.controls ?? []).filter((c) => c.action !== "__page").reduce((sum, c) => sum + Math.max(c.frame[2], 0) * Math.max(c.frame[3], 0), 0) / (layout.size[0] * layout.size[1]);
    if (taken > 0.27)
      add("G18", "the controls take " + Math.round(taken * 100) + "% of small. A quarter at most: ONE main control, and at most 1 icon beside it");
  }
  const drawnAt = new Map(shown.filter((op) => op.op === "text" && op.full).map((op) => [op.path, op])), wordsOf = (op) => op.lines.map((line) => line.text).join(" ");
  (function views(node, at, around, minScale) {
    const type = node.type === "Group" && around === "List" && node.children.length > 1 ? "VStack" : node.type, isOpen = type === "Group" || type === "GridRow" && around !== "Grid", own = dbl(node.props.minScale) ?? minScale, parts = node.children.flatMap((child, i) => views(child, at + "." + i, isOpen ? around : type, own));
    if (isOpen)
      return parts;
    const isRows = ["VStack", "List", "Grid"].includes(type), kinds = new Map;
    for (const { form, texts } of type === "ZStack" ? [] : parts)
      for (const { place, op, scale } of texts) {
        const isBare = place === "", more = isRows ? "" : [op.font.weight, scale, isBare && /\p{Nd}/u.test(wordsOf(op))].join(), key = form + place + " " + Math.round(op.full) + " " + more;
        kinds.set(key, [...kinds.get(key) ?? [], op]);
      }
    for (const [key, alike] of kinds) {
      const sizes = alike.map((op) => op.font.size), [least, most] = [Math.min(...sizes), Math.max(...sizes)];
      if ((alike.length >= 3 || isRows && !key.startsWith("Text(")) && least <= 0.9 * most)
        add("G10", quote(wordsOf(alike[sizes.indexOf(least)]), 24) + " is drawn at " + n1(least) + " pt and the same place of another " + (isRows ? "row" : "column") + " at " + n1(most) + " pt, since `minScale` makes each text smaller on its own. Rows or columns of 1 kind have 1 size: take `minScale` out of them, and give the long text a second line, fewer words or a size that holds the longest");
    }
    const inside = parts.flatMap(({ texts }, k) => texts.map((text) => ({ ...text, place: "." + k + text.place })));
    return [
      {
        form: type + "(" + parts.map((part) => part.form).join() + ")",
        texts: drawnAt.has(at) ? [{ place: "", op: drawnAt.get(at), scale: own }, ...inside] : inside
      }
    ];
  })(tree, "0", "List", 1);
  const squeezed = overList(tree).map((path) => drawnAt.get(path)).find((op) => op?.isLow && !op.truncated && op.font.size < SMALLEST_FONT);
  if (squeezed)
    add("G22", quote(squeezed.lines.map((line) => line.text).join(" "), 24) + " is drawn at " + n1(squeezed.font.size) + " pt: the List under it takes all the height that it can, so `minScale` gives the text its smallest size. Give it a `height`, or take `minScale` out");
  const [W, H] = layout.size, inset = layout.inset ?? 16, boxes = [];
  const boxOf = (op) => {
    const t = op.t ?? [1, 0, 0, 1, 0, 0], [x, y, w, h] = op.local, xs = [], ys = [];
    for (const [a, b] of [
      [x, y],
      [x + w, y],
      [x, y + h],
      [x + w, y + h]
    ]) {
      xs.push(t[0] * a + t[2] * b + t[4]);
      ys.push(t[1] * a + t[3] * b + t[5]);
    }
    return [Math.max(Math.min(...xs), 0), Math.max(Math.min(...ys), 0), Math.min(Math.max(...xs), W), Math.min(Math.max(...ys), H)];
  };
  const isClear = (op) => (op.op === "fill" || op.op === "stroke") && !isShade(op.style) && (color(op.style, "light")?.a ?? 1) * (op.opacity ?? 1) < 0.05;
  const drawn = layout.paint.filter((op) => op.op !== "clip" && op.op !== "unclip" && (op.opacity ?? 1) >= 0.05 && !isClear(op)).map((op) => ({ op, box: boxOf(op) })).filter((d) => d.box.every(Number.isFinite) && d.box[2] - d.box[0] > 0.5 && d.box[3] - d.box[1] > 0.5);
  drawn.forEach(({ op, box }, index) => {
    if (op.op === "chart" && !(Array.isArray(op.data) ? op.data.slice(0, 200) : []).some((d) => (isObject(d) ? dbl(d.y) : dbl(d)) ?? 0))
      return;
    const isFace = typeof op.path === "string" && (layout.controls ?? []).some((c) => op.path === c.path || op.path.startsWith(c.path + "."));
    const isGround = op.op === "fill" && !op.isPicture && !isFace && drawn.slice(index + 1).some(({ box: b }) => {
      const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
      return cx >= box[0] && cx <= box[2] && cy >= box[1] && cy <= box[3];
    });
    if (isGround)
      return;
    const tone = op.op === "fill" && !op.isPicture ? color(op.style, "light") : undefined;
    boxes.push(tone && !isFace && tone.a * (op.opacity ?? 1) <= 0.25 && box[3] - box[1] > 80 ? [box[0], box[3] - 80, box[2], box[3]] : box);
  });
  const fills = drawn.filter(({ op, box }) => op.op === "fill" && !op.isPicture && box[2] - box[0] < W * 0.9).slice(0, 300).map(({ op, box }, at) => ({ at, box, tone: op.isDimmed ? undefined : color(op.style, "light"), alpha: strength(op) / groupOpacity(op.fx), op }));
  const solid = fills.filter((part) => part.alpha > 0.98 && !isShade(part.op.style));
  const showsThrough = (a, b) => {
    const both = [Math.max(a.box[0], b.box[0]), Math.max(a.box[1], b.box[1]), Math.min(a.box[2], b.box[2]), Math.min(a.box[3], b.box[3])], share = areaOf(both) / Math.min(areaOf(a.box), areaOf(b.box));
    if (!b.tone || hexText(a.tone) !== hexText(b.tone) || Math.abs(a.alpha - b.alpha) > 0.01 || share < 0.15 || share > 0.95)
      return false;
    return !solid.some((c) => c.at > a.at && shared(c.box, both) >= areaOf(both) * 0.7);
  };
  const part = fills.find((a) => a.tone && a.alpha < 0.9 && fills.some((b) => b.at > a.at && showsThrough(a, b)));
  if (part)
    add("G29", "see-through parts overlap and show through each other, " + Math.trunc(part.box[0]) + " pt from the left and " + Math.trunc(part.box[1]) + " pt from the top. Give the parts solid colors, put them into 1 ZStack with no text, and set `opacity` on that ZStack");
  if (boxes.length && family !== "small") {
    let edge = inset, rows = [0, 0];
    for (const box of [...boxes].sort((a, b) => a[1] - b[1])) {
      if (box[1] - edge > rows[1] - rows[0])
        rows = [edge, box[1]];
      edge = Math.max(edge, box[3]);
    }
    if (H - inset - edge > rows[1] - rows[0])
      rows = [edge, H - inset];
    if (family !== "medium" && rows[1] - rows[0] >= (H - 2 * inset) * DESIGN.emptyBand) {
      add("G5", "nothing stands between " + Math.trunc(rows[0]) + " and " + Math.trunc(rows[1]) + " pt from the top: " + Math.trunc((rows[1] - rows[0]) / (H - 2 * inset) * 100) + "% of the height is empty. Fill it with what the person wants next (history, breakdown, the next items), or make the hero larger. Not with taller bars or wider gaps: a faint bar counts as filled for 80 pt of its height at most");
    }
    const left = Math.min(...boxes.map((b) => b[0])) - inset, right = W - inset - Math.max(...boxes.map((b) => b[2])), most = Math.max(left, right);
    if (most >= (W - 2 * inset) * DESIGN.emptySide && Math.abs(left - right) > 8)
      add("G11", "the " + (left > right ? "left" : "right") + " " + Math.trunc(most / (W - 2 * inset) * 100) + "% of the width is empty. Let the content take the whole width, or give that side a column of its own");
    if (family === "extraLarge" && !all.some((p) => p.id === "G5" || p.id === "G11")) {
      const cell = 6, columns = Math.floor((W - 2 * inset) / cell), lines = Math.floor((H - 2 * inset) / cell), heights = new Array(Math.max(columns, 0)).fill(0);
      let best = { area: 0 };
      for (let j = 0;j < lines; j++) {
        const y0 = inset + j * cell, y1 = y0 + cell;
        for (let i = 0;i < columns; i++) {
          const x0 = inset + i * cell, x1 = x0 + cell;
          heights[i] = boxes.some((b) => b[0] < x1 - 1 && b[2] > x0 + 1 && b[1] < y1 - 1 && b[3] > y0 + 1) ? 0 : heights[i] + 1;
        }
        const stack = [];
        for (let i = 0;i <= columns; i++) {
          const h = i < columns ? heights[i] : 0;
          let start = i;
          while (stack.length && stack.at(-1)[1] >= h) {
            const [from, tall] = stack.pop();
            if ((from === 0 || i === columns) && tall * (i - from) > best.area)
              best = { area: tall * (i - from), x: from, y: j - tall + 1, w: i - from, h: tall };
            start = from;
          }
          stack.push([start, h]);
        }
      }
      if (columns > 0 && lines > 0 && best.area >= columns * lines * DESIGN.emptyArea) {
        add("G12", "an area of " + best.w * cell + " x " + best.h * cell + " pt " + (best.w === columns ? "over the whole width" : "at the " + (best.x === 0 ? "left" : "right") + " side") + " is empty, " + (inset + best.y * cell) + " pt from the top: " + Math.trunc(best.area / (columns * lines) * 100) + "% of the room. Move content into it, make the hero larger, or add what the person wants next. Not faint bars or wider gaps");
      }
    }
  }
  return all;
}

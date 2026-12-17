import { bool, isObject, quote } from "./values.mjs";
import { CONTROLS, SHAPES } from "./kinds.mjs";
import { color, colors } from "./contrast.mjs";
import { walk } from "./node.mjs";
import { placed, strength } from "./paint.mjs";
import { DESIGN } from "./design-layout.mjs";
const PAGES = "__page";
const isLarge = (family) => ["large", "extraLarge", "extraWide"].includes(family);
const iconsIn = (node) => {
  const all = [];
  walk(node, (n) => {
    if (n.type === "Icon")
      all.push(n);
  });
  return all;
};
const isReload = (button) => iconsIn(button).some((icon) => /^arrows?-clockwise$/.test(String(icon.props.name)) && /refresh|load|update|sync|fetch/i.test(button.props.action + " " + icon.props.label));
const itemsOf = (list) => list.children.filter((child) => child.type !== "Header");
const top = (row) => Math.min(...row.map((t) => t.frame[1])), bottom = (row) => Math.max(...row.map((t) => t.frame[1] + t.frame[3]));
function survey(tree) {
  const places = new Map, lists = [], reloads = new Set;
  (function visit(node, path, from) {
    if (bool(node.props.hidden) === true || bool(node.props.__gone) === true)
      return;
    const place = { ...from };
    if (node.type === "Button" || node.type === "Toggle") {
      place.inButton = true;
      if (isReload(node))
        reloads.add(node.props.action);
    }
    if (node.type === "Header")
      place.inHeader = true;
    if (path !== "0" && (node.props.background !== undefined || node.type === "ZStack" && SHAPES.has(node.children[0]?.type)))
      place.onSurface = true;
    if (node.type === "List") {
      lists.push({ path, node, onSurface: place.onSurface || from.overShape });
      place.inList = true;
    }
    places.set(path, place);
    if (node.type === "ZStack" && node.children.some((child) => SHAPES.has(child.type)))
      place.overShape = true;
    node.children.forEach((child, index) => visit(child, path + "." + index, place));
  })(tree, "0", {});
  return { places, lists, reloads };
}
function factTwice(loose, texts) {
  const amounts = (s) => (String(s).match(/[$€£¥]?\d[\d,.]*\d%?|\d%/g) ?? []).filter((n) => /[$€£¥%,.]/.test(n));
  const amountsIn = new Map(texts.map((t) => [t, new Set(amounts(t.text))]));
  for (const a of loose) {
    const isWords = a.text.length > 5 && /\p{L}{4}/u.test(a.text), mine = [...amountsIn.get(a)];
    const twin = texts.find((b) => b.size !== a.size && !/^(of|\/)/i.test(a.text) && !/^(of|\/)/i.test(b.text) && (isWords && b.text.toLowerCase() === a.text.toLowerCase() || !b.inRow && mine.some((n) => amountsIn.get(b).has(n))));
    if (twin && Math.abs(twin.frame[1] - a.frame[1]) > 2)
      return { id: "S2", text: quote(a.text, 24) + " and " + quote(twin.text, 24) + " say the same fact. Each fact once: cut one" };
  }
}
function fewRows(list, rows, family) {
  const items = itemsOf(list).length, isLong = (node) => node.text?.length >= 34 || node.children.some(isLong), areShort = rows.every((row) => row.length <= 2 && bottom(row) - top(row) < Math.max(...row.map((t) => t.size)) * 1.6), wanted = { medium: rows.length === 1 && itemsOf(list).some(isLong) ? 1 : 2, large: areShort && items <= 8 ? 6 : 4, extraLarge: areShort ? 7 : 5 }[family] ?? 0, least = Math.min(items, wanted);
  if (rows.length && rows.length < least)
    return {
      id: "S8",
      text: "the List shows " + rows.length + " of " + items + " items. Show " + least + " or more: a lower Header or graphic, a wider column, fewer lines a row"
    };
}
function allTicked(list) {
  const isTick = (icon) => !/^(done|completed?|undo)\b/i.test(String(icon.props.label)) && (/^check(-fat)?$/.test(String(icon.props.name)) || /^check-(circle|square)$/.test(String(icon.props.name)) && icon.props.style === "fill");
  const hasTick = (row) => {
    let found = false;
    walk(row, (button) => {
      if (button.type !== "Button" || bool(button.props.hidden) === true)
        return;
      let hasWord = false;
      walk(button, (n) => {
        if (n.type === "Text" && /^(done|mark|sent|paid|got|log|finish|complete)/i.test(n.text ?? ""))
          hasWord = true;
      });
      if (!hasWord && iconsIn(button).some(isTick))
        found = true;
    });
    return found;
  };
  const items = itemsOf(list);
  if (items.length > 1 && items.every(hasTick))
    return {
      id: "S11",
      text: "each row has a check mark on its button, so open tasks look done. Draw an empty ring or box (circle, square), and the check only when done. If the tap writes through a connector, put the word Done on the button"
    };
}
function headWordInRows(loose, rows) {
  const words = (texts) => new Set(texts.flatMap((t) => t.text.toLowerCase().match(/(?<![\d\p{L}]\s?\d\s|^\d\s|\p{L})\p{L}{5,}/gu) ?? [])), inRows = rows.map(words), again = [...words(loose)].find((word) => inRows.every((row) => row.has(word)));
  if (again)
    return {
      id: "S2 rows",
      text: quote(again) + " stands in the head and again in each row. Cut it from the rows, or mark only the rows that differ"
    };
}
function denseRows(rows, family) {
  const between = Math.min(...rows.slice(1).map((row, i) => top(row) - bottom(rows[i])));
  const gapIn = (row) => {
    const sorted = [...row].sort((a, b) => a.frame[1] - b.frame[1]);
    let end = bottom([sorted[0]]), most = 0;
    for (const t of sorted.slice(1)) {
      most = Math.max(most, t.frame[1] - end);
      end = Math.max(end, bottom([t]));
    }
    return most;
  };
  const inside = Math.max(...rows.map(gapIn)), hasLines = rows.some((row) => bottom(row) - top(row) > Math.min(...row.map((t) => t.size)) * 2.2);
  if (isLarge(family) && hasLines && between < 12)
    return {
      id: "S3",
      text: "rows of 2 lines stand " + Math.round(between) + " pt apart: too dense. A pitch of 56 or more (48 at font 13), 4 or 5 rows that fill the room, the rest on pages"
    };
  if (family === "medium" && between < (hasLines ? Math.max(5, inside + 3) : 7))
    return {
      id: "S3",
      text: "rows stand " + Math.round(between) + " pt apart" + (hasLines ? ", the lines in a row " + Math.round(inside) : "") + ", so they run together. " + (hasLines ? Math.max(5, Math.round(inside) + 4) : 9) + " or more between rows: a wider List, the meta on 1 line, or a lower Header. Keep the rows"
    };
}
function hiddenPages(tree, lists) {
  const brightness = (value) => {
    const hex = isObject(value) ? value.light ?? value.color : value, c = typeof hex === "string" && hex.startsWith("#") ? color(hex, "light") : undefined;
    return c && c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  };
  const root = brightness(tree.props.color);
  for (const { node } of lists.filter((list) => list.onSurface)) {
    const header = node.children.find((child) => child.type === "Header");
    let ink;
    if (header)
      walk(header, (n) => {
        if (ink === undefined && n.type === "Text")
          ink = brightness(n.props.color);
      });
    if (root !== undefined && ink !== undefined && Math.abs(root - ink) > 0.55)
      return {
        id: "S10",
        text: "the page buttons take the root's color, which does not show on the surface under this List. Set the root's color to the ink of that surface, and give the other texts their own"
      };
  }
}
function twoCounters({ path, node }, loose, layout) {
  const header = path + "." + node.children.findIndex((child) => child.type === "Header") + ".", texts = loose.filter((t) => (t.path + ".").startsWith(header) && t.size < 28), isBeside = ({ action, frame }) => action === PAGES && frame[1] < bottom(texts) && top(texts) < frame[1] + frame[3];
  if (!texts.length || !layout.controls.some(isBeside))
    return;
  const [share, part, all] = /(?<![\p{L}\p{Sc}\d/.,:])(\d{1,3})\s*(?:\/|(?:\p{L}+ )?of\b)\s*(\d{1,3})(?![\d/:]|[.,]\d)/iu.exec(texts.map((t) => t.text).join(" ")) ?? [];
  if (share && Number(part) <= Number(all))
    return {
      id: "S22",
      text: quote(share) + ' stands beside the page buttons, so it reads as a count of pages. Write 1 number with its words ("3 tasks left") and keep the total beside the hero. Write a date with its month ("Dec 3")'
    };
}
function falseButton(tree, layout) {
  const isSolid = (paint) => colors(paint, "light")?.every((c) => c.a > 0.5);
  let found;
  (function visit(node, path) {
    const p = node.props, first = node.children[0], height = (layout.marks[path] ?? layout.marks[path + ".0"])?.[3];
    if (found || CONTROLS.has(node.type) || bool(p.hidden) === true)
      return;
    const isPill = (p.clip === "capsule" || p.cornerRadius >= height / 2) && isSolid(p.background) || node.type === "ZStack" && first?.type === "Capsule" && isSolid(first.props.fill);
    if (isPill && height >= 22 && height <= 44) {
      let words, hasControl;
      walk(node, (n) => {
        if (n.type === "Text" && /\p{L}{2}/u.test(n.text ?? ""))
          words ??= n.text;
        if (CONTROLS.has(n.type))
          hasControl = true;
      });
      if (!hasControl)
        found = words;
    }
    node.children.forEach((child, index) => visit(child, path + "." + index));
  })(tree, "0");
  if (found)
    return {
      id: "S12",
      text: quote(found, 24) + " stands in a filled pill and looks like a button, but takes no tap. Write it as colored words with a symbol, with no fill"
    };
}
const gaps = (outer, inner) => [inner[0] - outer[0], inner[1] - outer[1], outer[2] - inner[2], outer[3] - inner[3]];
function platesAndWords(layout) {
  const plates = [], words = [], icons = [];
  for (const op of layout.paint ?? []) {
    if (!Array.isArray(op.local) || op.t?.[1] || op.t?.[2] || strength(op) < 0.08)
      continue;
    const [x, y, width, height] = op.local;
    if (op.op === "text")
      for (const line of op.truncated ? [] : op.lines)
        words.push({ text: line.text, size: op.font.size, box: placed(op.t, [line.x, line.y - op.font.size * 0.7, line.x + line.width, line.y]) });
    else if (op.op === "symbol" && !op.isPart)
      icons.push({ icon: op.name, box: placed(op.t, [x, y, x + width, y + height]) });
    else if ((op.op === "fill" || op.op === "stroke" && !op.trim) && ["rect", "rrect", "concentric", "capsule"].includes(op.shape))
      plates.push({ op, box: placed(op.t, [x, y, x + width, y + height]), isRound: op.shape === "capsule" || op.radius >= height / 2 });
  }
  return { plates: plates.filter(({ box }) => box[3] - box[1] >= 16).slice(0, 200), words, icons };
}
const IF_ASKED = '. Only if the person asked for this frame: keep it, and add "frame": true to look.json';
function stackedFrames({ plates, words }, [width, height] = []) {
  const frames = plates.filter(({ box, isRound }) => !isRound && box[2] - box[0] >= 95 && box[3] - box[1] >= 70 && Math.max(...gaps([0, 0, width, height], box)) >= 2), isLine = ({ op }) => op.op === "stroke" && !op.dash && !op.isBorder, isStacked = (outer, inner) => (isLine(outer) || isLine(inner)) && gaps(outer.box, inner.box).every((gap) => gap >= 2 && gap <= 10);
  if (frames.some((a) => frames.some((b) => isStacked(b, a)) && words.some((w) => Math.min(...gaps(a.box, w.box)) >= 0)))
    return {
      id: "S18",
      text: "a frame stands close inside another frame. 1 edge is enough: keep the panel or the line, and give the room to the content" + IF_ASKED
    };
}
function boxInFrame({ plates }, { size: [width, height] = [], paint = [] }, family) {
  const middles = paint.filter((op) => (op.op === "text" || op.op === "symbol") && Array.isArray(op.local)).map(({ t, local: [x, y, w, h] }) => placed(t, [x + w / 2, y + h / 2, x + w / 2, y + h / 2])), boxes = plates.filter(({ op, box }) => !op.isPicture && box[2] - box[0] >= 28 && box[3] - box[1] >= 28 && middles.some((at) => Math.min(...gaps(box, at)) > 0)).map((plate) => ({ ...plate, out: gaps([0, 0, width, height], plate.box) })), isNear = (gap) => gap >= 3 && gap <= 14, isBand = ({ op, out }) => op.op === "stroke" && op.lineWidth / (op.isBorder ? 1 : 2) >= 4 && out.every((gap) => Math.abs(gap) < 2), standsIn = (outer, inner) => gaps(outer.box, inner.box).every((gap) => gap >= 2) && gaps(outer.box, inner.box).some((gap) => gap > 10), wide = family === "small" ? boxes.filter(({ out }) => isNear(out[0]) && isNear(out[2])) : [];
  if (boxes.some((outer) => !outer.isRound && (isBand(outer) || outer.out.every(isNear)) && boxes.some((inner) => standsIn(outer, inner))))
    return {
      id: "S20",
      text: "a frame follows the widget's edge, round a button or card. Take the line or the panel out, and put the words and buttons on the ground. Or give the panel's fill to `containerBackground`, with a dark twin if it is pale" + IF_ASKED
    };
  if (wide.some((upper) => isNear(upper.out[1]) && wide.some((lower) => isNear(lower.out[3]) && lower.box[1] >= upper.box[3])))
    return {
      id: "S20",
      text: "2 boxes fill the widget, and the ground is only a frame round them. Take the fill off the card, or let 2 cards run out to the edge as a split ground" + IF_ASKED
    };
}
function cardInCorner({ plates }, [width, height] = []) {
  const cards = plates.filter(({ op, box }) => op.op === "fill" && !op.isPicture && !op.fx?.some((fx) => fx.blur) && box[2] - box[0] >= 60 && box[3] - box[1] >= 40).map(({ op, box }) => ({ box, shape: op.shape, radius: op.radius * (op.t?.[0] ?? 1), out: gaps([0, 0, width, height], box) })).filter(({ box, shape, radius }) => shape !== "capsule" && !(radius * 2 >= Math.min(box[2] - box[0], box[3] - box[1])));
  for (const [side, end, corner] of [
    [0, 1, "top left"],
    [2, 1, "top right"],
    [0, 3, "bottom left"],
    [2, 3, "bottom right"]
  ]) {
    const [card] = cards.filter(({ out }) => [out[side], out[end]].every((gap) => gap >= 3 && gap <= DESIGN.cornerWithin)).sort((a, b) => a.out[side] + a.out[end] - b.out[side] - b.out[end]);
    if (!card)
      continue;
    const layers = cards.filter(({ box }) => gaps(card.box, box).every((gap) => Math.abs(gap) <= 9)), body = layers.findLast(({ box }) => [0, 1].every((axis) => Math.abs(box[axis + 2] - box[axis] - (card.box[axis + 2] - card.box[axis])) <= 1)), least = (edge) => Math.min(...layers.map(({ out }) => out[edge])), isEven = (across, down) => Math.abs(across - down) < 3, concentric = (gap) => Math.max(28 - gap, 10), fits = ({ shape, radius, out }) => shape === "concentric" || Math.abs(radius - concentric(Math.min(out[side], out[end]))) <= 4, [across, down] = [Math.round(body.out[side]), Math.round(body.out[end])], line = (fault, gap) => ({
      id: "S21",
      text: "a card in the " + corner + " corner " + fault + ' the radius "concentric" (' + concentric(gap) + " for the tiles of a grid or a part of kit.js)"
    });
    if (body.shape === "rect" || body.radius <= 4)
      continue;
    if (!isEven(least(side), least(end)) && !layers.some(({ out }) => isEven(out[side], out[end]))) {
      const gap = Math.max(across, down);
      return line("is " + across + " pt from the side and " + down + " from the " + corner.split(" ")[0] + ". Make both " + gap + ", with", gap);
    }
    if (!layers.some(fits))
      return line("has a radius of " + Math.round(body.radius) + ". Give it", Math.min(across, down));
  }
}
function tightLabel({ plates, words, icons }) {
  const heightOf = ({ box }) => box[3] - box[1], low = plates.filter((plate) => heightOf(plate) <= 60), marks = [...words.filter((w) => w.text.trim()), ...icons], isOn = (plate, mark) => Math.min(...gaps(plate.box, mark.box)) >= -0.5, isWord = (mark) => /[\p{L}\p{M}]{3}|\p{Ideographic}|\p{sc=Hangul}/u.test(mark.text ?? ""), isBeside = (a, b) => (a.box[2] <= b.box[0] || b.box[2] <= a.box[0]) && a.box[1] < b.box[3] && b.box[1] < a.box[3], counts = (mark, plate) => isWord(mark) ? plate.box[2] - plate.box[0] >= heightOf(plate) * 1.3 : (mark.icon ? marks : icons).some((other) => isBeside(mark, other) && isOn(plate, other));
  const tight = marks.find((mark) => {
    const behind = low.filter((plate) => isOn(plate, mark)), least = Math.min(...behind.map(heightOf)), same = behind.filter((plate) => heightOf(plate) <= least + 12);
    return same.length > 0 && same.every((plate) => {
      const [left, , right] = gaps(plate.box, mark.box);
      return Math.min(left, right) < (plate.isRound ? 7.5 : 5.5) && counts(mark, plate);
    });
  });
  if (tight)
    return {
      id: "S19",
      text: (tight.icon ? "the icon " + quote(tight.icon) : quote(tight.text)) + " almost touches the side of the shape behind it. Leave 12 pt at each side: a wider shape, " + (isWord(tight) ? "no icon beside the words, " + (tight.size >= 14 ? "or type 1 or 2 pt smaller" : "or less tracking") + ". Keep the words" : "or in a tight grid no shape behind the cells")
    };
}
function refreshPlace(layout, reloads, family) {
  const middle = (control) => control.frame[1] + control.frame[3] / 2, pages = layout.controls.find((c) => c.action === PAGES), reload = layout.controls.find((c) => reloads.has(c.action));
  if (!reload)
    return;
  const off = pages ? Math.abs(middle(pages) - middle(reload)) : 0, [x, , width] = reload.frame;
  if (off > 1 && off < 24)
    return {
      id: "S6",
      text: "Refresh is " + Math.round(off) + " pt off the line of the page buttons. Give its label the Header's height and the List's top, and the Header `align: \"center\"`"
    };
  if (family !== "small" && width < 60 && x > 26 && layout.size[0] - x - width > 26)
    return {
      id: "S6",
      text: "Refresh stands in the middle of the widget. Put it at the right edge: the top right corner, on the line of the page buttons"
    };
}
const isRing = (icon) => /^(circle|square)(-dashed)?$/.test(String(icon.props.name));
const namesAnAct = (icon) => /^(trash|archive|check(?!er|list))/i.test(String(icon.props.name));
const wordsIn = (control) => {
  const all = [];
  walk(control, (n) => {
    if (/\p{L}{2}/u.test(n.text ?? ""))
      all.push(n.text.trim());
  });
  return all;
};
function ringsWithTitlesOnly(controls) {
  const rings = controls.filter((control) => iconsIn(control).length && iconsIn(control).every(isRing)).map(wordsIn);
  return rings.length >= 3 && !rings.flat().some((word) => rings.filter((words) => words.includes(word)).length * 2 > rings.length);
}
export function unnamedWrites(tree, writers, family) {
  const controls = [];
  walk(tree, (control) => {
    if (writers.has(control.props.action) && bool(control.props.hidden) !== true)
      controls.push(control);
  });
  const lines = [], isBare = (control) => !wordsIn(control).length && iconsIn(control).every(isRing), hasNoVerb = (control) => !isBare(control) && /^(all( \d+)?)?$/i.test(wordsIn(control).join(" "));
  if (controls.some(isBare))
    lines.push({
      id: "S13",
      text: 'a control that changes something through the connector shows only an empty ring or box. Put its word on it ("Done"), or leave it out of this size, with its action in `leftOut`'
    });
  if (controls.some((control) => hasNoVerb(control) && !iconsIn(control).some(namesAnAct)))
    lines.push({
      id: "S17",
      text: 'a control that changes something through the connector does not show what it does. Put its verb on it ("Archive", "Archive all 5"), or leave it out of this size, with its action in `leftOut`. Only in small the icon archive or trash, or a check for a task, can stand for the verb'
    });
  if (family !== "small" && controls.some((control) => hasNoVerb(control) && iconsIn(control).some(namesAnAct)) || [...writers].some((action) => ringsWithTitlesOnly(controls.filter((control) => control.props.action === action))))
    lines.push({
      id: "S15",
      text: 'a control that changes something through the connector shows no verb. Say the act in words: "Done", "Archive", "Archive all 5"'
    });
  for (const control of controls) {
    const [label, said] = wordsIn(control).flatMap((words) => /^(?:\p{L}+ ){0,2}all (\d+)$/iu.exec(words) ?? []), counts = Object.entries(isObject(control.props.args) ? control.props.args : {}).filter(([key, value]) => /ids$/i.test(key) && Array.isArray(value)).map(([, ids]) => ids.length);
    if (label && counts.length && !counts.includes(Number(said)))
      lines.push({ id: "S16", text: quote(label) + ": its `args` hold another number of ids (" + counts.join(", ") + "). Make the 2 numbers the same" });
  }
  return lines;
}
export const tightAfterTap = (layout) => [tightLabel(platesAndWords(layout))].filter(Boolean);
export function principleLines(tree, facts, layout, family) {
  const { places, lists, reloads } = survey(tree);
  const isInRow = (path) => places.get(path)?.inList && !places.get(path)?.inHeader;
  const texts = facts.texts.filter((t) => t.frame?.every(Number.isFinite) && !places.get(t.path)?.inButton).map((t) => ({ ...t, inRow: isInRow(t.path) })), loose = texts.filter((t) => !t.inRow), all = [isLarge(family) ? undefined : factTwice(loose, texts)];
  for (const { path, node } of lists) {
    const rows = node.children.map((_, index) => texts.filter((t) => t.inRow && (t.path + ".").startsWith(path + "." + index + "."))).filter((row) => row.length);
    all.push(fewRows(node, rows, family));
    if (family === "medium")
      all.push(allTicked(node));
    if (rows.length < 2)
      continue;
    if (family !== "extraLarge" && family !== "extraWide")
      all.push(headWordInRows(loose, rows));
    all.push(denseRows(rows, family));
  }
  const isTitle = (path) => facts.texts.some((t) => t.path === path && t.weight === "semibold");
  const isCutName = (op) => op.op === "text" && op.truncated && (op.font.size >= 14 || isTitle(op.path)) && op.lines.length < 2 && isInRow(op.path);
  if ((family === "medium" || family === "large") && (layout.paint ?? []).some(isCutName))
    all.push({ id: "S9", text: "a name in a row ends in dots after 1 line. Give it 2 lines or a wider column, keep the real words" });
  if (layout.controls.some((c) => c.action === PAGES))
    all.push(hiddenPages(tree, lists), ...lists.map((list) => twoCounters(list, loose, layout)));
  const painted = platesAndWords(layout);
  const frames = !isLarge(family) && boxInFrame(painted, layout, family) || stackedFrames(painted, layout.size);
  all.push(refreshPlace(layout, reloads, family), falseButton(tree, layout), frames, tightLabel(painted));
  if (frames?.id !== "S20")
    all.push(cardInCorner(painted, layout.size));
  let shadows = 0;
  walk(tree, (node) => {
    if (node.props.shadow !== undefined)
      shadows++;
  });
  if (shadows > 10)
    all.push({ id: "S14", text: shadows + " shadows. 10 at most, or the iPhone can end the widget for its memory: light only what matters now" });
  return all.filter(Boolean).map((line) => ({ ...line, isOwn: true }));
}

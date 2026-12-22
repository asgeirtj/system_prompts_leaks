import { quote, unique } from './values.mjs';
import { colorsOf, distance, over } from './colors.mjs';
import { callOf } from './connectors.mjs';
import { controlOf, isIn, nameOf, nodeAt, stepsOf } from './node.mjs';
import { areaOf, boxOf, isBackdrop, lettersOf, shared, shownBox, strength, wordsOf } from './paint.mjs';
import { factTwice, headWordInRows } from './twice.mjs';

const isHigh = family => family === 'tall' || family === 'large',
  isWide = family => family === 'wide' || family === 'large';

function walk(node, visit) {
  if (stepsOf(node, 'alpha').some(([alpha]) => alpha === 0)) return;
  visit(node);
  for (const child of node.children) walk(child, visit);
}

const isBox = node => /^(Checkbox|RadioButton)$/.test(nameOf(node));

const iconsIn = node => {
  const all = [];
  walk(node, n => {
    if (n.type === 'Icon' || isBox(n)) all.push(n);
  });
  return all;
};

const top = row => Math.min(...row.map(t => t.frame[1])),
  bottom = row => Math.max(...row.map(t => t.frame[1] + t.frame[3]));

const placeOf = (path, layout) => Number(path.slice(layout.listPath.length + 1).split('.')[0]),
  isChild = (c, layout) => c.inList && c.path === layout.listPath + '.' + placeOf(c.path, layout);

export function itemsOf(list) {
  const formOf = node => node.type + '(' + node.children.map(formOf) + ')',
    forms = list.children.map(formOf),
    longest = Math.max(...forms.map(form => form.length));
  return forms.flatMap((form, place) => (form.split('Text(').length - 1 > (form.length <= longest * 0.6 ? 1 : 0) ? [place] : []));
}

function rowsInView(layout, texts, items) {
  const cut = new Set(layout.paint.filter(op => op.op === 'text' && isIn(op.path, layout.listPath) && boxOf(op)[3] > op.room[3] + 1).map(op => op.path));
  return items
    .map(place => ({ place, row: texts.filter(t => t.inRow && !cut.has(t.path) && placeOf(t.path, layout) === place), isCut: [...cut].some(path => placeOf(path, layout) === place) }))
    .filter(({ row }) => row.length);
}

function fewRows(items, inView, family) {
  if (family === 'wide' && items.length <= 4 && inView.filter(one => !one.isCut).length < items.length)
    return { id: 'S8', text: 'the list has only ' + items.length + ' items, and it scrolls. Show all of them whole: 2 columns, or rows of 40 with no title row over them' };
  const areShort = inView.every(({ row }) => row.length <= 2 && bottom(row) - top(row) < Math.max(...row.map(t => t.size)) * 1.6),
    wanted = { wide: 2, tall: areShort ? 4 : 3, large: areShort && items.length <= 8 ? 6 : 4 }[family] ?? 0,
    least = Math.min(items.length, wanted);
  if (inView.length && inView.length < least)
    return {
      id: 'S8',
      text: 'the list shows ' + inView.length + ' of its items before it scrolls. Show ' + least + ' or more: a lower title row or graphic, a wider column, fewer lines a row',
    };
}

const shareAWord = lists => lists[0].some(words => !/\d|^(today|tomorrow|due|overdue|late|open|new|mon|tue|wed|thu|fri|sat|sun)/i.test(words) && lists.every(list => list.includes(words)));

function allTicked(tree, layout, items) {
  const isTick = icon => !/^(done$|completed?\b|undo\b)/i.test(String(icon.props.contentDescription)) && /^check(Double|Circle|CircleFilled)?$/.test(String(icon.props.name)),
    ticks = items.map(({ place }) =>
      layout.controls
        .filter(c => c.type !== 'link' && c.checked !== true && isIn(c.path, layout.listPath + '.' + place))
        .map(c => nodeAt(tree, c.path))
        .find(control => iconsIn(control).some(isTick)),
    );
  if (items.length > 1 && ticks.every(Boolean) && !shareAWord(ticks.map(wordsIn)))
    return {
      id: 'S11',
      text: 'each row has a check mark on its control, so open tasks look done. Draw an empty mark (Checkbox, or the icon circle), and the check only when done. If the tap writes through a connector, put its act on it as a word',
    };
}

function denseRows(rows, family) {
  const between = Math.min(...rows.slice(1).map((row, i) => top(row) - bottom(rows[i])));
  const gapIn = row => {
    const sorted = [...row].sort((a, b) => a.frame[1] - b.frame[1]);
    let end = bottom([sorted[0]]),
      most = 0;
    for (const t of sorted.slice(1)) {
      most = Math.max(most, t.frame[1] - end);
      end = Math.max(end, bottom([t]));
    }
    return most;
  };
  const inside = Math.max(...rows.map(gapIn)),
    hasLines = rows.some(row => bottom(row) - top(row) > Math.min(...row.map(t => t.size)) * 2.2);
  if (isHigh(family) && hasLines && between < 11.5)
    return { id: 'S3', text: 'rows of 2 lines stand ' + Math.round(between) + ' dp apart: too dense. 12 or more between rows. The rest scrolls' };
  if (family === 'wide' && between < (hasLines ? Math.max(5, inside + 3) : 7))
    return {
      id: 'S3',
      text:
        'rows stand ' + Math.round(between) + ' dp apart' + (hasLines ? ', the lines in a row ' + Math.round(inside) : '') + ', so they run together. ' +
        (hasLines ? Math.max(5, Math.round(inside) + 4) : 9) + ' or more between rows: a wider list, the meta on 1 line, or a lower title row. Keep the rows',
    };
}

function wallOfText(tree, facts, layout, isLabel) {
  if (facts.hasLayer || facts.largest >= 56 || layout.taps.some(c => c.inList && c.checked !== undefined)) return undefined;
  const drawn = layout.paint
      .filter(op => (op.op === 'fill' || op.op === 'stroke') && !isLabel(op.path) && !isBackdrop(op, layout.size))
      .map(op => ({ op, node: nodeAt(tree, op.path ?? '0'), inList: isIn(op.path, layout.listPath) }))
      .filter(({ node }) => !/Divider$/.test(nameOf(node))),
    shapes = drawn.filter(({ node, inList }) => !inList && !node.text && !node.children.length),
    marks = drawn.filter(({ op, inList }) => inList && op.op === 'fill' && strength(op) >= 0.5 && areaOf(boxOf(op)) >= 100);
  if (shapes.length < 2 && marks.length < 3)
    return {
      id: 'S7',
      text: "a wall of text. Put a visual layer over the rows that adds information: a chart, a line of time, shares of the whole, the subject's object",
    };
}

function falseButton(layout) {
  const corners = ([x, y, w, h]) => [x, y, x + w, y + h];
  for (const [at, op] of layout.paint.entries()) {
    if (op.op !== 'fill' || op.shape !== 'capsule' || op.opacity <= 0.5 || !colorsOf(op.style).every(c => c.a > 0.5)) continue;
    const pill = boxOf(op),
      [width, height] = [pill[2] - pill[0], pill[3] - pill[1]];
    if (height < 22 || height > 48 || width <= height || layout.taps.some(c => c.shows !== false && shared(corners(c.frame), pill) > 0.2 * Math.min(areaOf(pill), c.frame[2] * c.frame[3]))) continue;
    const inside = layout.paint.slice(at + 1).filter(words => words.op === 'text' && words.opacity >= 0.1 && lettersOf(words).every(line => shared(line, pill) > 0.9 * areaOf(line))),
      lines = inside.flatMap(lettersOf),
      found = inside.find(words => /\p{L}{2}/u.test(wordsOf(words)));
    if (found && width - (Math.max(...lines.map(line => line[2])) - Math.min(...lines.map(line => line[0]))) <= 2.5 * height)
      return {
        id: 'S12',
        text: quote(wordsOf(found), 24) + ' stands in a filled pill and looks like a button, but takes no tap. Write it as colored words with an icon, with no fill',
      };
  }
}

function refreshPlace(tree, layout) {
  const outer = layout.controls.filter(c => !c.inList),
    reload = outer.find(c => /refresh|load|update|sync|fetch/i.test(c.action + ' ' + c.label) && iconsIn(nodeAt(tree, c.path)).some(icon => /^arrows?Clockwise$/.test(String(icon.props.name))));
  if (!reload) return undefined;
  const isInside = ([x, , width]) => x > 26 && layout.size[0] - x - width > 26,
    [x, y, width, height] = reload.frame,
    [left, , wide] = layout.list?.box ?? [],
    endsColumn = Math.abs(x - left) <= 16 || Math.abs(x + width - left - wide) <= 16,
    beside = outer.filter(c => c !== reload && c.frame[1] < y + height / 2 && c.frame[1] + c.frame[3] > y + height / 2);
  if (width < 60 && isInside(reload.frame) && !endsColumn && beside.every(c => isInside(c.frame)))
    return { id: 'S6', text: 'Refresh stands in the middle of the widget. Put it at the end of the title row, in the top corner' };
}

const covers = (box, inner) => shared(box, inner) > 0.9 * areaOf(inner);

function platesOf({ paint, ground }) {
  const clips = [],
    all = [];
  for (const op of paint) {
    if (op.op === 'clip') clips.push(op);
    if (op.op === 'unclip') clips.pop();
    if (!/^(fill|stroke)$/.test(op.op) || op.isPicture || op.t[1] || strength(op) < 0.1 || all.length >= 300) continue;
    const box = boxOf(op).map((side, i) => (i < 2 ? Math.max : Math.min)(side, op.room[i])),
      form = op.shape === 'rect' && clips.length && covers(box, boxOf(clips.at(-1))) ? clips.at(-1) : op;
    if (/^(rect|rrect|capsule)$/.test(form.shape)) all.push({ op, box, form });
  }
  return all.filter(({ op, box }, at) => {
    const under = all.findLast((other, i) => i < at && other.op.op === 'fill' && covers(other.box, box))?.op ?? ground,
      back = under && colorsOf(under.style)[0];
    return !back || distance(over({ ...colorsOf(op.style)[0], a: strength(op) }, back), back) >= 0.03;
  });
}

export function tightLabel(layout) {
  const plates = platesOf(layout).sort((a, b) => areaOf(a.box) - areaOf(b.box)),
    labels = new Map();
  for (const op of layout.paint) {
    if (!/^(text|symbol)$/.test(op.op) || strength(op) < 0.1) continue;
    const inset = op.lines ? 0 : op.local[2] / 10;
    for (const ink of op.lines ? lettersOf(op) : [boxOf(op)]) {
      const plate = plates.find(one => isIn(op.path, one.op.path) && covers(one.box, ink));
      if (plate) labels.set(plate, [...(labels.get(plate) ?? []), { op, from: ink[0] + inset, to: ink[2] - inset }]);
    }
  }
  for (const [{ form, box: [x0, y0, x1, y1] }, parts] of labels) {
    const gap = Math.min(...parts.flatMap(({ from, to }) => [from - x0, x1 - to])),
      least = x1 - x0 < 1.2 * (y1 - y0) ? 1.5 : form.shape === 'capsule' ? 7.5 : 5.5;
    if (y1 - y0 > 56 || gap >= least || parts.some(({ op }) => op.truncated || op.split)) continue;
    const words = unique(parts.map(part => part.op)).filter(op => op.lines).map(wordsOf).join(' ').trim();
    if (parts.length > 1 || words.length > 2)
      return {
        id: 'S19',
        text: 'the label ' + quote(words || parts[0].op.name, 24) + ' stands ' + Math.max(Math.round(gap), 0) + ' dp from the side of the shape behind it, and some phones have a wider font. Leave 8 at each side, 12 in a pill: a wider shape, a shorter word, or no shape',
      };
  }
}

function unevenCorner(tree, layout) {
  const [W, H] = layout.size,
    plates = platesOf(layout).filter(({ op }) => !isBackdrop(op, layout.size)),
    parts = layout.paint.filter(op => /^(fill|stroke)$/.test(op.op) && strength(op) >= 0.1).map(shownBox);
  for (const { op, box, form } of plates) {
    const [x0, y0, x1, y1] = box;
    if (form.shape === 'capsule' || form.corners || x1 - x0 < 60 || y1 - y0 < 40 || isIn(op.path, layout.listPath) || nodeAt(tree, op.path).type === 'Canvas') continue;
    if (Math.min(x0, y0, W - x1, H - y1) <= 1 || plates.some(other => areaOf(other.box) > areaOf(box) && covers(other.box, box))) continue;
    for (const [edge, down, beyond] of [['top', y0, [0, 0, W, y0]], ['bottom', H - y1, [0, y1, W, H]]])
      for (const [side, beside] of [[x0, [0, 0, x0, H]], [W - x1, [x1, 0, W, H]]])
        if (Math.max(side, down) <= 24 && Math.abs(side - down) > 3.5 && !parts.some(part => (covers(beyond, part) && part[2] - part[0] > (x1 - x0) / 2) || (covers(beside, part) && part[3] - part[1] > (y1 - y0) / 2)))
          return { id: 'S21', text: 'the box of ' + Math.round(x1 - x0) + 'x' + Math.round(y1 - y0) + ' dp stands ' + Math.round(side) + ' dp from the side and ' + Math.round(down) + ' from the ' + edge + '. In a corner, give it the same gap to both edges' };
  }
}

const isRing = icon => (isBox(icon) ? controlOf(icon)?.checked !== true : /^(circle|stop|x|xCircle)$/.test(String(icon.props.name)));

const wordsIn = control => {
  const all = [];
  walk(control, n => {
    if (/\p{L}{2}/u.test(n.text ?? '')) all.push(n.text.trim());
  });
  return all;
};

const isWord = text => /\p{L}\p{M}*\p{L}/u.test(text) || (/\p{Lo}/u.test(text) && !/\p{N}/u.test(text));

const STATE = /^((today|tomorrow|due|overdue|late|(mon|tues?|wed(nes)?|thu(rs?)?|fri|sat(ur)?|sun)(day)?)\b|(open|new)$)/i;

export function unnamedWrites(tree, layout, writers, family, code) {
  const lower = code.toLowerCase(),
    isInCode = text => lower.includes(text.toLowerCase());
  const isAct = isLabel => (words, _, all) => {
    const bare = words.replace(/[\d()]+/g, '').trim(),
      parts = words.split(/[\d()]+/).map(part => part.trim()).filter(isWord),
      heads = isLabel ? [...words.slice(0, 40).matchAll(/ /g)].map(({ index }) => words.slice(0, index + 1)).filter(head => /^(?!all $)\p{L}/iu.test(head)) : [],
      starts = [bare, words, ...(all.length === 1 && parts.every(isInCode) ? parts.slice(0, 1) : [])];
    return (
      (isLabel ? !STATE.test(bare) : shareAWord([[bare]])) &&
      ['"', "'", '`'].some(mark => starts.some(start => isInCode(mark + start)) || heads.some(head => isInCode(mark + head + (mark === '`' ? '$' : mark))))
    );
  };
  const isSeen = op => Math.max(...colorsOf(op.style).map(ink => ink.a)) * op.opacity >= 0.15 && lettersOf(op).some(([x0, y0, x1, y1]) => Math.min(x1 - x0, y1 - y0) >= 4);
  const holds = (node, kinds) => {
    let found = false;
    walk(node, n => (found ||= kinds.test(nameOf(n))));
    return found;
  };
  const controls = layout.taps
    .map(c => ({ ...c, node: nodeAt(tree, c.path) }))
    .filter(c => !c.isOff && c.type !== 'link' && writers.has(callOf(c.action, controlOf(c.node).args)) && !holds(c.node, /^Switch$/))
    .map(c => {
      const [x, y, w, h] = c.frame,
        texts = (c.shows === false ? layout.below : layout.paint)
          .filter(op => op.op === 'text' && isSeen(op) && (isIn(op.path, c.path) || lettersOf(op).every(line => [[x, y, x + w, y + h], c.inList ? line : (op.room ?? line)].every(room => shared(line, room) > 0.9 * areaOf(line)))))
          .map(op => (op.whole ?? wordsOf(op)).trim())
          .filter(Boolean);
      return { ...c, texts, words: texts.filter(isWord), icons: iconsIn(c.node) };
    });
  const lines = [],
    isDrawn = c => (c.shows === false ? holds(c.node, /^Canvas$/) : layout.paint.some(op => (op.shape === 'path' || (op.isPicture && !op.painting)) && isIn(op.path, c.path))),
    isBare = c => !c.texts.length && (c.icons.length ? c.icons.every(isRing) : !isDrawn(c)),
    hasLabel = c => /Button$/.test(nameOf(c.node)) && c.texts.length === 1 && !c.icons.length && !holds(c.node, /^(Box|Canvas)$/),
    hasOnlyTitle = c => c.words.length && c.icons.every(isRing) && !c.words.some(isAct(hasLabel(c))),
    hasNoVerb = c => !isBare(c) && /^(all( \(?\d+\)?)?)?$/i.test(c.words.join(' ')),
    isTick = c => (c.checked === true && c.icons.some(isBox)) || c.texts.some(text => /^[✓✔✅☑]/u.test(text)),
    showsAct = c => isTick(c) || (c.icons.length ? c.icons.some(icon => /^(trash|archive|check(?!list))/.test(icon.props.name)) : isDrawn(c)),
    named = c => (c.texts.length ? quote(c.texts.join(' ')) + ': ' : '') + 'a control that changes something through the connector ',
    empty = controls.find(c => isBare(c) || hasOnlyTitle(c)),
    unclear = controls.find(c => hasNoVerb(c) && !showsAct(c));
  if (empty)
    lines.push({
      id: 'S13',
      text: named(empty) + 'shows only an empty ring or box, an x or a title. Give the act a Button with its word ("Done"), or leave it out of this size, with its action in `leftOut`',
    });
  if (unclear)
    lines.push({
      id: 'S17',
      text: named(unclear) + 'does not show what it does. Put its verb on it ("Archive", "Archive all 5"), or leave it out of this size, with its action in `leftOut`. In small and tall the icon archive or trash, or a check for a task, can stand for the verb',
    });
  if (isWide(family) && controls.some(c => hasNoVerb(c) && showsAct(c)))
    lines.push({
      id: 'S15',
      text: 'a control that changes something through the connector shows no verb. Say the act in words: "Done", "Archive", "Archive all 5"',
    });
  return lines;
}

export function principleLines(tree, facts, layout, family, archetype) {
  const list = layout.list && nodeAt(tree, layout.listPath),
    buttons = [...layout.controls, ...layout.dimmed].filter(c => c.type !== 'link' && !isChild(c, layout) && !(c.inList && c.frame[2] > 0.6 * layout.list.box[2])),
    isLabel = path => buttons.some(c => isIn(path, c.path)),
    texts = facts.texts.filter(t => !isLabel(t.path)).map(t => ({ ...t, text: t.text.slice(0, 200), inRow: t.inList })),
    loose = texts.filter(t => !t.inRow),
    all = [isHigh(family) ? undefined : factTwice(loose, texts)];
  if (list) {
    const items = itemsOf(list),
      inView = rowsInView(layout, texts, items),
      whole = inView.filter(one => !one.isCut),
      rows = whole.map(one => one.row);
    if (layout.below.length || whole.length < inView.length) all.push(fewRows(items, inView, family));
    if (isWide(family)) all.push(allTicked(tree, layout, whole));
    if (rows.length > 1) all.push(headWordInRows(loose, rows), list.props.columns ? undefined : denseRows(rows, family));
    const isCutName = op => op.op === 'text' && op.truncated && op.font.size >= 14 && op.lines.length < 2 && isIn(op.path, layout.listPath) && !isLabel(op.path);
    if (family !== 'small' && layout.paint.some(isCutName))
      all.push({ id: 'S9', text: 'a name in a row ends in dots after 1 line. Give it 2 lines or a wider column, keep the real words' });
  }
  all.push(family === 'small' ? undefined : refreshPlace(tree, layout), falseButton(layout), unevenCorner(tree, layout));
  if (family === 'large' && list && archetype !== 'headline') all.push(wallOfText(tree, facts, layout, isLabel));
  return all.filter(Boolean);
}

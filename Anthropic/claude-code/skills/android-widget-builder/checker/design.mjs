import { inside } from '../picture.mjs';
import { finite, fixed, isObject, n1, quote, unique } from './values.mjs';
import { APP } from './limits.mjs';
import { color, colorsOf, distance, isShade, luminance, ratio } from './colors.mjs';
import { isIn, nodeAt, stepsOf, walk } from './node.mjs';
import { areaOf, boxOf, isBackdrop, shared, strength, wordsOf } from './paint.mjs';
import { DESIGN, designInLayout } from './design-layout.mjs';
import { principleLines } from './principles.mjs';
import { systemLines } from './system.mjs';

const FILLER = [/\btap (to|here|on)\b/i, /last (updated|checked)/i, /^updated\b/i];

const GRAPHICS = { chart: 'Chart', dots: 'Dots', progress: 'Progress' };

export function designFacts(tree, layout) {
  const facts = { texts: [], graphics: [], hasLayer: false },
    controls = [...layout.controls, ...layout.dimmed],
    drawings = new Set();
  for (const op of layout.paint) {
    const frame = layout.marks[op.path];
    if (!frame || !op.style || op.opacity < 0.1) continue;
    const node = nodeAt(tree, op.path),
      inControl = controls.some(c => isIn(op.path, c.path)),
      inList = isIn(op.path, layout.listPath),
      isRing = op.op === 'stroke' && op.shape === 'circle' && op.lineWidth >= 3,
      graphic = op.isPicture ? 'Image' : op.circular || isRing ? 'ring' : (GRAPHICS[op.op] ?? (node.type === 'Canvas' && !node.props.as && (op.shape === 'path' || node.props.ops?.length >= 5) ? 'Path' : undefined));
    if (op.op === 'text' && wordsOf(op).trim())
      facts.texts.push({ text: node.text ?? wordsOf(op), size: op.full, weight: op.font.weight, opacity: strength(op), lines: op.lines.length, inControl, inList, path: op.path, frame });
    if (graphic && !drawings.has(graphic + op.path)) {
      drawings.add(graphic + op.path);
      facts.graphics.push(graphic);
      facts.hasLayer ||= inList ? graphic !== 'ring' && graphic !== 'Path' : !isBackdrop(op, layout.size);
    }
  }
  const outer = layout.controls.filter(c => !c.inList);
  facts.controls = outer.filter(c => !outer.some(other => other !== c && isIn(c.path, other.path))).length;
  facts.largest = facts.texts.length ? Math.max(...facts.texts.map(t => t.size)) : 0;
  facts.signature = new Set([...facts.texts.map(t => t.text), ...facts.graphics]);
  return facts;
}

export function designProblems(tree, family, look, layout, night, code = '') {
  const all = [];
  const facts = designFacts(tree, layout);
  const archetype = look?.archetype ?? '';
  let tiny = Infinity;
  walk(tree, node => (tiny = Math.min(tiny, ...[node.props.fontSize, node.props.style?.fontSize].map(size => finite(size) ?? Infinity))));
  if (tiny < APP.smallestFont) all.push({ id: 'D1', text: 'text at ' + n1(tiny) + ' sp. Nothing below ' + APP.smallestFont });
  const room = [layout.inset, layout.inset, layout.size[0] - 2 * layout.inset, layout.size[1] - 2 * layout.inset];
  if (family === 'small') {
    const lineOf = (t, i) => (/^(digits|tiles)$/.test(look?.move) && t.frame ? t.size + ' ' + Math.round(t.frame[1] / 4) : i),
      pieces = new Set(facts.texts.filter(t => !t.inList && !t.inControl).map(lineOf)).size + facts.graphics.filter(type => type !== 'Path').length;
    if (pieces > DESIGN.pieces && archetype !== 'headline')
      all.push({ id: 'D6', text: pieces + ' pieces of information. Small holds one idea: at most ' + DESIGN.pieces });
    if (facts.controls > DESIGN.controls && archetype !== 'board' && archetype !== 'tiles') {
      all.push({ id: 'D6', text: facts.controls + ' controls. At most ' + DESIGN.controls + ' beside the hero in small' });
    }
  }
  for (const piece of facts.texts) {
    if (FILLER.some(word => word.test(piece.text))) {
      all.push({ id: 'D8', text: quote(piece.text, 40) + ' says what the person knows. No instructions, no time of the last update' });
      break;
    }
  }
  all.push(...designInLayout(tree, facts, layout, room, family));
  if (facts.texts.length > 1) {
    const hero = facts.texts.reduce((best, t) => (best.size < t.size ? t : best));
    if (!facts.texts.some(t => hero.size >= t.size * 1.3 || hero.weight !== t.weight || Math.abs(hero.opacity - t.opacity) >= 0.25)) {
      all.push({
        id: 'D10',
        text: 'all texts look the same but for their hue. Set the hero apart by size (1.3 x), weight or alpha (0.25)',
      });
    }
  }
  all.push(...principleLines(tree, facts, layout, family, archetype));
  all.push(...ownDesign(tree, family, layout, night, archetype));
  if (look?.level && !look.manner && !look.isKept) all.push(...systemLines(tree, facts, layout, look));
  const isBar = look?.move === 'level' && !look.isKept && !look.manner && /\.track\b/.test(code) && !/\.band\b/.test(code);
  return /^(level|split)$/.test(look?.move) && !isBar ? all.filter(p => !['G5', 'G11', 'G12', 'T20'].includes(p.id)) : all;
}

export function weakTextLine(found, where) {
  const names = unique(found.map(f => quote(f.text, 20)));
  return {
    id: 'G31',
    text:
      names.slice(0, 3).join(', ') + (names.length > 3 ? ' and ' + (names.length - 3) + ' more' : '') + ': too little contrast in ' + where + ' (' + fixed(found[0].ratio, 1) + ' to 1' +
      (names.length > 1 ? ' for the first' : '') + '). Below ' + DESIGN.smallBelow + ' sp (' + DESIGN.smallBelowBold + ' if bold) text needs ' + DESIGN.smallText + ', else ' + DESIGN.largeText +
      ". Make the ink stronger: less fade, a tone further from the ground, or the role's partner. For white on a bright or middle hue, name a dark ink (`contentColor`)",
  };
}

function ownDesign(tree, family, layout, night, archetype) {
  const all = [],
    add = (id, text) => {
      if (!all.some(p => p.id === id)) all.push({ id, text });
    };
  const hollow = new Map(),
    placeOf = op => boxOf(op).map(Math.round).join(' '),
    filled = new Set(layout.paint.filter(op => op.op === 'fill').map(placeOf));
  for (const op of layout.paint) {
    if (op.op !== 'stroke' || !['capsule', 'rrect', 'rect'].includes(op.shape) || op.local[3] <= 24 || op.local[3] < op.local[2] * 1.5 || filled.has(placeOf(op))) continue;
    const key = Math.round(op.local[2]) + 'x' + Math.round(op.local[3]);
    hollow.set(key, (hollow.get(key) ?? 0) + 1);
  }
  if (Math.max(0, ...hollow.values()) >= 5)
    add(
      'G20',
      Math.max(...hollow.values()) +
        ' hollow bars stand where a history will be, which looks like a wireframe. A day with no entry is a dot on the base line, and a bar grows out of its dot (see DATA SHAPES)',
    );
  const points = node =>
    (Array.isArray(node.props.data) ? node.props.data.slice(0, 200) : [])
      .map(d => (isObject(d) ? { x: d.x, y: finite(d.y), series: d.series } : { x: 0, y: finite(d) }))
      .filter(d => d.y !== undefined);
  walk(tree, node => {
    const p = node.props;
    if (node.type === 'Chart') {
      const data = points(node),
        ys = data.map(d => d.y),
        low = Math.min(...ys),
        high = Math.max(...ys),
        kind = ['line', 'area', 'point'].includes(p.kind) ? p.kind : 'bar';
      if (kind === 'bar' && data.length > 1 && data.every(d => typeof d.x === 'number')) {
        add(
          'G2',
          'the bars of this Chart have a number as x, or no x, so the phone draws them as thin sticks. Give each bar a name: data: [{x: "Mon", y: 3}, ...]',
        );
      }
      const isFlat = (kind === 'line' || kind === 'area') && ys.length > 0 && high === low;
      if (!ys.some(y => y !== 0) || isFlat) {
        add(
          'G7',
          (!ys.length
            ? 'this Chart has no values, so the phone draws nothing in its room'
            : isFlat && ys.length === 1
              ? 'this Chart has 1 value, which gives no shape'
              : isFlat && high !== 0
                ? 'all values of this Chart are the same, so the phone draws a flat ' + (kind === 'area' ? 'block' : 'line')
                : 'this Chart has no value but 0, so it looks empty') +
            '. Until there is a shape to show, leave the Chart out, and give its room to the drawn thing in its empty form and to what is true already: the goal, the plan, the next step',
        );
      }
    }
  });
  const mute = layout.taps.find(c => !c.label);
  if (mute) add('G21', 'a control shows no word, so TalkBack has no name for it. Say what it does: `contentDescription: "Undo"` on its Icon, or `Modifier.semantics({contentDescription})` on the ' + mute.type);
  for (const [scheme, { repairs }] of [['light', layout], ['dark', night]]) {
    const far = repairs.filter(r => !r.isFill && !layout.dimmed.some(c => isIn(r.path, c.path)) && distance(color(r.was), color(r.now)) >= 0.35 && !stepsOf(r.node, 'alpha').length);
    if (!far.length) continue;
    const names = unique(far.map(r => (r.node.type === 'Icon' ? 'Icon ' + quote(r.node.props.name) : r.node.text ? quote(r.node.text, 20) : 'a ' + r.node.type)));
    add(
      'G9',
      names.slice(0, 3).join(', ') + (names.length > 3 ? ' and ' + (names.length - 3) + ' more' : '') + ': the first, ' + far[0].was.slice(0, 7) + ', has ' +
        fixed(ratio(color(far[0].was), color(far[0].ground)), 1) + ' to 1 on what is behind it in ' + scheme + ' mode, so the phone draws it in ' + far[0].now.slice(0, 7) +
        ' instead. Choose colors that need no repair: a darker ground for light ink, or dark ink on this ground',
    );
  }
  const body = night.paint.findLast(op => op.op === 'fill' && strength(op) >= 0.9 && colorsOf(op.style).every(c => c.a >= 0.9) && isBackdrop(op, night.size)) ?? night.ground,
    ground = body ? colorsOf(body.style) : [];
  if (ground.length && ground.reduce((sum, c) => sum + luminance(c), 0) / ground.length > 0.35)
    add('G15', 'the ground is bright in dark mode. Give it a twin for the night, the same hue and deep: `ColorProvider(day, night)`, or such a pair as each stop of the gradient, and inks as pairs too');
  const shown = layout.paint.filter(op => Array.isArray(op.local) && op.op !== 'clip' && op.op !== 'unclip' && strength(op) >= 0.05);
  const soft = new Set(shown.flatMap(op => op.fx ?? [])).size,
    shapes = shown.filter(op => op.op === 'fill' || op.op === 'stroke').length;
  if (soft > DESIGN.softs || shapes > DESIGN.shapes)
    add('G29', soft + ' blurs and shadows and ' + shapes + ' shapes make each tap slow on an older phone. At most ' + DESIGN.softs + ' and ' + DESIGN.shapes + ': draw a soft edge as a gradient, many marks as 1 Path or as Dots');
  const ghosts = shown
    .filter(op => op.op === 'fill' && !op.isPicture && strength(op) <= 0.2 && op.local[3] > 30 && op.local[2] < op.local[3])
    .map(boxOf)
    .filter(
      box =>
        !shown.some(
          o =>
            o.op === 'fill' &&
            strength(o) > 0.2 &&
            shared(boxOf(o), box) > 0.05 * areaOf(box) &&
            o.local[2] <= box[2] - box[0] + 1,
        ),
    );
  if (
    ghosts.filter(a => ghosts.filter(b => Math.abs(b[2] - b[0] - (a[2] - a[0])) < 1 && Math.abs(b[3] - a[3]) < 2).length >= 4).length >= 4
  ) {
    add(
      'G17',
      'a row of empty ghost bars. An empty history is no content: leave it out until it has values, and give the room to the drawn thing and to the goal, the plan or the next step',
    );
  }
  if (family === 'small' && archetype !== 'board' && archetype !== 'tiles') {
    const taken =
      layout.controls.filter(c => !c.inList && c.type !== 'link').reduce((sum, c) => sum + c.face[2] * c.face[3], 0) /
      (layout.size[0] * layout.size[1]);
    if (taken > 0.27)
      add(
        'G18',
        'the controls take ' + Math.round(taken * 100) + '% of small. A quarter at most: ONE main control, and at most 1 glyph beside it',
      );
  }
  const drawnAt = new Map(shown.filter(op => op.op === 'text').map(op => [op.path, op]));
  (function views(node, at) {
    const parts = node.children.map((child, i) => views(child, at + '.' + i)),
      isRows = node.type !== 'Row',
      kinds = new Map();
    for (const { form, texts } of node.type === 'Box' ? [] : parts)
      for (const { place, op, range } of texts) {
        const key = form + place + ' ' + range + (isRows ? '' : op.font.weight + ' ' + (place === '' && /\p{Nd}/u.test(wordsOf(op))));
        kinds.set(key, [...(kinds.get(key) ?? []), op]);
      }
    for (const [key, alike] of kinds) {
      const sizes = alike.map(op => op.font.size),
        [least, most] = [Math.min(...sizes), Math.max(...sizes)];
      if ((alike.length >= 3 || (isRows && !key.startsWith('Text('))) && least <= 0.9 * most)
        add(
          'G10',
          quote(wordsOf(alike[sizes.indexOf(least)]), 24) + ' is drawn at ' + n1(Math.round(least)) + ' sp and the same place of another ' + (isRows ? 'row' : 'column') + ' at ' + n1(Math.round(most)) +
            ' sp, since `autoSize` sizes each text on its own. Rows or columns of 1 kind have 1 size: take `autoSize` out of them, and give the long text a second line, fewer words or a size that holds the longest',
        );
    }
    const inside = parts.flatMap(({ texts }, k) => texts.map(text => ({ ...text, place: '.' + k + text.place })));
    return { form: node.type + '(' + parts.map(part => part.form).join() + ')', texts: drawnAt.has(at) && node.props.autoSize ? [{ place: '', op: drawnAt.get(at), range: node.props.autoSize }] : inside };
  })(tree, '0');
  const [W, H] = layout.size,
    { inset } = layout,
    boxes = [],
    inWidget = ([x0, y0, x1, y1]) => [Math.max(x0, 0), Math.max(y0, 0), Math.min(x1, W), Math.min(y1, H)];
  const drawn = layout.paint
    .filter(op => op.op !== 'clip' && op.op !== 'unclip' && strength(op) >= 0.05)
    .map(op => ({ op, box: inWidget(boxOf(op)) }))
    .filter(d => d.box.every(Number.isFinite) && d.box[2] - d.box[0] > 0.5 && d.box[3] - d.box[1] > 0.5);
  drawn.forEach(({ op, box }, index) => {
    if (op.op === 'chart' && !op.values.some(Boolean)) return;
    const isFace = layout.controls.some(c => isIn(op.path, c.path));
    const isGround =
      op.op === 'fill' &&
      !op.isPicture &&
      !isFace &&
      drawn.slice(index + 1).some(({ box: b }) => {
        const cx = (b[0] + b[2]) / 2,
          cy = (b[1] + b[3]) / 2;
        return cx >= box[0] && cx <= box[2] && cy >= box[1] && cy <= box[3];
      });
    if (isGround || (op.op === 'stroke' && isBackdrop(op, layout.size))) return;
    boxes.push(op.op === 'fill' && !op.isPicture && !isFace && strength(op) <= 0.25 && box[3] - box[1] > 80 ? [box[0], box[3] - 80, box[2], box[3]] : box);
  });
  const seamIn = ({ paint }) => {
    const fills = paint.filter(op => op.op === 'fill' && strength(op) >= 0.05).map((op, at) => ({ op, at, box: boxOf(op) })),
      solid = fills
        .filter(({ op }) => op.isPicture || (op.opacity / (op.groupFade ?? 1) > 0.98 && colorsOf(op.style).every(c => c.a > 0.98)))
        .sort((a, b) => areaOf(b.box) - areaOf(a.box))
        .slice(0, 50),
      thin = fills
        .filter(({ op, box }) => !op.isPicture && !isShade(op.style) && op.shape !== 'path' && !op.trim && !op.corners && box[2] - box[0] < W * 0.9)
        .filter(({ op, box }) => !op.t[1] && !op.t[2] && !op.fx.length && Math.min(box[2] - box[0], box[3] - box[1]) >= 6)
        .map(part => ({ ...part, alpha: strength(part.op) / (part.op.groupFade ?? 1) }))
        .filter(part => part.alpha < 0.9)
        .slice(0, 300),
      shows = ({ op, box }, x, y) =>
        shared(inWidget(op.room), [x, y, x + 0.1, y + 0.1]) > 0 && inside(op.shape, x - box[0], y - box[1], box[2] - box[0], box[3] - box[1], op.radius * Math.abs(op.t[0]));
    return thin.find(a =>
      thin.some(b => {
        const both = [0, 1, 2, 3].map(i => (i < 2 ? Math.max : Math.min)(a.box[i], b.box[i])),
          share = areaOf(both) / Math.min(areaOf(a.box), areaOf(b.box));
        if (b.at <= a.at || a.op.style.slice(0, 7) !== b.op.style.slice(0, 7) || Math.abs(a.alpha - b.alpha) > 0.01 || !(share >= 0.15 && share <= 0.95)) return false;
        return [a, b].every(part => shows(part, (both[0] + both[2]) / 2, (both[1] + both[3]) / 2)) && !solid.some(c => c.at > a.at && shared(c.box, both) >= areaOf(both) * 0.7);
      }),
    );
  };
  const byDay = seamIn(layout),
    seam = byDay ?? seamIn(night);
  if (seam)
    add(
      'G30',
      'see-through parts overlap and show through each other' + (byDay ? '' : ' in dark mode') + ': the first is ' + Math.trunc(Math.max(seam.box[0], 0)) + ' dp from the left and ' + Math.trunc(Math.max(seam.box[1], 0)) +
        ' dp from the top. Draw them as ONE Path, all parts clockwise (Path has `addOval(Rect(left, top, right, bottom))` and `addRect`: both run so). Or give them solid colors, put them into a Box or Canvas of their own, and set `M.alpha` on that',
    );
  if (boxes.length && family !== 'small') {
    let edge = inset,
      rows = [0, 0];
    for (const box of [...boxes].sort((a, b) => a[1] - b[1])) {
      if (box[1] - edge > rows[1] - rows[0]) rows = [edge, box[1]];
      edge = Math.max(edge, box[3]);
    }
    if (H - inset - edge > rows[1] - rows[0]) rows = [edge, H - inset];
    if (family !== 'wide' && rows[1] - rows[0] >= (H - 2 * inset) * DESIGN.emptyBand) {
      add(
        'G5',
        'nothing stands between ' +
          Math.trunc(rows[0]) +
          ' and ' +
          Math.trunc(rows[1]) +
          ' dp from the top: ' +
          Math.trunc(((rows[1] - rows[0]) / (H - 2 * inset)) * 100) +
          '% of the height is empty. Fill it with what the person wants next (history, breakdown, the next items), or make the hero larger. Not with taller bars or wider gaps: a faint bar counts as filled for 80 dp of its height at most',
      );
    }
    const left = Math.min(...boxes.map(b => b[0])) - inset,
      right = W - inset - Math.max(...boxes.map(b => b[2])),
      most = Math.max(left, right);
    if (most >= (W - 2 * inset) * (W >= 500 ? DESIGN.emptySideOnTablets : DESIGN.emptySide) && Math.abs(left - right) > 8)
      add(
        'G11',
        'the ' +
          (left > right ? 'left' : 'right') +
          ' ' +
          Math.trunc((most / (W - 2 * inset)) * 100) +
          '% of the width is empty. Let the content take the whole width, or give that side a column of its own',
      );
    if (W >= 250 && H >= 480 && !all.some(p => p.id === 'G5' || p.id === 'G11')) {
      const cell = 6,
        columns = Math.floor((W - 2 * inset) / cell),
        lines = Math.floor((H - 2 * inset) / cell),
        heights = new Array(Math.max(columns, 0)).fill(0);
      let best = { area: 0 };
      for (let j = 0; j < lines; j++) {
        const y0 = inset + j * cell,
          y1 = y0 + cell;
        for (let i = 0; i < columns; i++) {
          const x0 = inset + i * cell,
            x1 = x0 + cell;
          heights[i] = boxes.some(b => b[0] < x1 - 1 && b[2] > x0 + 1 && b[1] < y1 - 1 && b[3] > y0 + 1) ? 0 : heights[i] + 1;
        }
        const stack = [];
        for (let i = 0; i <= columns; i++) {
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
        add(
          'G12',
          'an area of ' +
            best.w * cell +
            ' x ' +
            best.h * cell +
            ' dp ' +
            (best.w === columns ? 'over the whole width' : 'at the ' + (best.x === 0 ? 'left' : 'right') + ' side') +
            ' is empty, ' +
            (inset + best.y * cell) +
            ' dp from the top: ' +
            Math.trunc((best.area / (columns * lines)) * 100) +
            '% of the room. Move content into it, make the hero larger, or add what the person wants next. Not faint bars or wider gaps',
        );
      }
    }
  }
  return all;
}

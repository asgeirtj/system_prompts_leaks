import fs from 'node:fs';
import path from 'node:path';
import { APP } from './limits.mjs';
import { stepsOf, walk } from './node.mjs';
import { opsOf } from './paintings.mjs';
import { ZOOM, bareBand, joined, linesOn, looksAlike, sheetsFor } from './painted-words.mjs';
import { budgetOf, wordsOf } from './painting.mjs';
import { picturesOf, png } from './pixels.mjs';
import { skillFile } from './root.mjs';
import { Runtime } from './runtime.mjs';
import { prefix, quote, unique } from './values.mjs';
import { quotedIn } from './words.mjs';

const WRAPPER = skillFile('texts/painted-art.js'),
  MOST_LOOKS = 8,
  MOST_BYTES = 44000,
  SLOW_MS = 250,
  DAYS = ['SAMPLE', 'LOW', 'HIGH', 'NONE'],
  FRAMES = ['large', 'small', 'wide', 'tall', 'flat'];
const FIRST = { size: [1180, 790], cells: [['large', 'SAMPLE', 340, 380, 12, 12, 1], ['large', 'LOW', 340, 380, 704, 12, 1 / 3], ['large', 'HIGH', 340, 380, 942, 12, 1 / 3], ['large', 'NONE', 340, 380, 704, 277, 1 / 3], ['large', 'SAMPLE', 340, 300, 942, 277, 1 / 3], ['large', 'SAMPLE', 400, 300, 704, 542, 1 / 3]] },
  FULL = {
    size: [1560, 1190],
    cells: [
      ['small', 'SAMPLE', 170, 194, 12, 12, 1], ['wide', 'SAMPLE', 340, 185, 364, 12, 1], ['large', 'SAMPLE', 340, 380, 12, 412, 1], ['tall', 'SAMPLE', 170, 398, 704, 412, 0.5], ['flat', 'SAMPLE', 260, 96, 704, 822, 0.5],
      ['small', 'LOW', 170, 194, 1056, 12, 0.5], ['small', 'HIGH', 170, 160, 1238, 12, 0.5], ['wide', 'HIGH', 340, 160, 1056, 218, 0.5], ['small', 'NONE', 170, 170, 886, 412, 0.5], ['small', 'SAMPLE', 250, 160, 1062, 412, 0.48],
      ['tall', 'HIGH', 170, 300, 1310, 412, 0.5], ['wide', 'LOW', 340, 240, 886, 594, 0.45], ['large', 'HIGH', 340, 300, 704, 930, 0.4], ['large', 'LOW', 340, 380, 988, 930, 0.3], ['large', 'NONE', 340, 380, 1204, 930, 0.3],
      ['large', 'SAMPLE', 340, 560, 1420, 930, 0.19],
    ],
  };

const wrapped = art => WRAPPER.replace('// ART', () => art),
  has = (art, name) => new RegExp('^(function ' + name + '\\b|(const|let) (.*, *)?' + name + '\\s*=)', 'm').test(art);

export function joinArt(folder) {
  const [art, live] = ['art.js', 'live.js'].map(name => path.join(folder, name));
  if (!fs.existsSync(live)) return fs.existsSync(art) ? 'art.js is not used: it needs a live.js beside it' : undefined;
  const text = fs.existsSync(art) ? fs.readFileSync(art, 'utf8') : '';
  const missing = ['GROUND', ...FRAMES].filter(name => !has(text, name));
  if (missing.length) throw new Error('art.js lacks ' + missing.join(', ') + '. Wait for the painter. If it has painted, add these yourself, each at the start of a line. If widget.js holds the art, edit that and remove live.js');
  const code = wrapped(text) + fs.readFileSync(live, 'utf8'),
    over = Buffer.byteLength(code) - APP.codeBytes;
  if (over > 0) throw new Error('art.js (' + fs.statSync(art).size + ' bytes) and live.js (' + fs.statSync(live).size + ', with the functions that it calls) are ' + over + ' bytes too long for 1 widget.js. Cut that much, from live.js if you can');
  fs.writeFileSync(path.join(folder, 'widget.js'), code);
  for (const name of ['art.js', 'live.js', '.looks', 'study.png']) fs.rmSync(path.join(folder, name), { force: true });
  return 'art.js and live.js have moved into widget.js. Read it before you edit it';
}

export function dice(ideas) {
  let left = Math.random() * ((ideas.length * (ideas.length + 1)) / 2);
  return ideas.find((_, i) => (left -= ideas.length - i) < 0);
}

const inArt = text => prefix(String(text), 300).replace(/(?<=\(line )\d+/, line => Math.max(line - WRAPPER.split('// ART')[0].split('\n').length, 1));

function draw(runtime, [frame, day, width, height]) {
  const ctx = { size: frame === 'flat' ? 'wide' : frame, width, height, fontScale: 1, now: Date.now(), locale: 'en-US', timeZone: 'UTC', units: {}, process: 'app' },
    [began, cpu] = [performance.now(), process.cpuUsage()],
    [{ tree }] = runtime.timeline(JSON.stringify({ day }), ctx, true, true),
    ms = Math.round(Math.min(performance.now() - began, process.cpuUsage(cpu).user / 1000)),
    layers = [],
    places = [];
  let size;
  walk(tree, node => {
    if (node.type === 'Painting') layers.push(opsOf(node.props.ops)), (size = node.props.size);
    else if (node.text !== undefined) {
      const k = size[0] / width,
        [[x, y], [w, , h]] = [stepsOf(node, 'offset')[0], stepsOf(node, 'size')[0]];
      places.push({ ...JSON.parse(node.text), box: [x * k, y * k, w * k, h * k] });
    }
  });
  if (!(Math.max(...size) < 2000)) throw new Error('the picture is too large');
  return { layers, size, places, ms };
}

const isIn = (text, all) => text.toLowerCase().match(/[\p{L}\p{M}]{3}|[\u3040-\ud7a3]/gu)?.some(part => all.includes(part)),
  kindOf = place => place.name.replace(/\d+$/, '');

function itemsOf({ layers, places }, listed) {
  const words = layers.flatMap(wordsOf).filter(word => isIn(word.text, listed)),
    off = (box, word, i) => Math.abs(word.box[i] + word.box[i + 2] / 2 - box[i] - box[i + 2] / 2),
    along = (box, i) => words.filter(word => off(box, word, i) < box[i + 2] / 2).toSorted((a, b) => off(box, a, 1 - i) - off(box, b, 1 - i)),
    taps = places.filter(place => !place.color && !/^(more|undo|reset|clear|refresh|again|restart)$/.test(kindOf(place))).map(({ name, box }) => ({ name, lines: [along(box, 0), along(box, 1)] })),
    isAlone = (word, i) => word && taps.filter(tap => tap.lines[i][0] === word).length === 1;
  const items = taps.flatMap(({ name, lines: [column, row] }) => {
    const inside = column.filter(word => row.includes(word)),
      own = inside.length ? inside : [...(isAlone(row[0], 1) ? row : []), ...(isAlone(column[0], 0) && !taps.some(tap => tap.lines[1].includes(column[0])) ? [column[0]] : [])];
    return own.length || (column[0] && row[0]) ? { name, own: own.map(word => word.text), heads: [column[0]?.text, row[0]?.text] } : [];
  });
  return items.length > taps.length / 2 && (items.length > 2 || /^item/.test(items[0].name)) ? items : [];
}

function unsaidIn({ layers, places }, items) {
  const shown = items.filter(item => places.some(place => place.name === item.name)),
    said = layers.flatMap(wordsOf).map(word => word.text.toLowerCase()),
    isSaid = (text, least) => isIn(text, said.join(' ')) || said.some(short => short.length >= least && text.toLowerCase().startsWith(short)),
    heads = [0, 1].map(i => unique(shown.filter(item => !item.own.length).map(item => item.heads[i]))).filter(all => all.length > 1);
  return unique([...shown.filter(({ own }) => own.length && !own.some(text => isSaid(text, 2))).map(({ own }) => own[0]), ...heads.flat().filter(text => !isSaid(text, 1))]);
}

function paceNow() {
  const began = performance.now();
  let sum = 0;
  for (let i = 0; i < 2e6; i++) sum += Math.sin(i);
  return Math.min(1, 65 / (performance.now() - began + (sum > 1e9)));
}

function lay(sheet, picture, [left, top, share], places) {
  const [w, h, r] = [picture.width * share, picture.height * share, 24 * ZOOM * share].map(Math.round),
    reach = Math.max(1, Math.round(1 / share)),
    boxes = share < 1 ? places.map(({ box }) => box.map(v => Math.round(v * ZOOM * share))) : [];
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (Math.hypot(Math.max(r - Math.min(i, w - 1 - i), 0), Math.max(r - Math.min(j, h - 1 - j), 0)) > r) continue;
      const to = ((top + j) * sheet.width + left + i) * 4,
        [x, y] = [Math.min(Math.trunc(i / share), picture.width - reach), Math.min(Math.trunc(j / share), picture.height - reach)],
        isLine = (i + j) % 6 < 3 && boxes.some(([a, b, c, d]) => ((i === a || i === a + c) && j >= b && j <= b + d) || ((j === b || j === b + d) && i >= a && i <= a + c));
      for (let k = 0; k < 3; k++) {
        let sum = 0;
        for (let v = 0; v < reach; v++) for (let u = 0; u < reach; u++) sum += picture.data[((y + v) * picture.width + x + u) * 4 + k];
        sheet.data[to + k] = isLine ? [255, 0, 255][k] : sum / reach ** 2;
      }
    }
}

export function drawStudy(folder) {
  const beside = name => path.join(folder, name);
  let art, sample, runtime, listed;
  try {
    [art, sample] = [fs.readFileSync(beside('art.js'), 'utf8'), fs.readFileSync(beside('sample.js'), 'utf8')];
    fs.rmSync(beside('study.png'), { force: true });
    if (!has(art, 'GROUND')) throw new Error('const GROUND is missing');
    const live = 'const days = (() => {\n' + sample + '\n;return { ' + DAYS + ' };\n})();\nfunction __listed(value = days.SAMPLE, isListed) { return typeof value === "string" ? (isListed ? value : "") : Object.values(value ?? {}).map(one => __listed(one ?? 0, isListed || Array.isArray(value))).join(" "); }\nwidget = { render: ctx => painted(ctx, days[ctx.state.day], "", ({ m, name, index, color }) => Text(JSON.stringify({ name: name + (index ?? ""), color }), m)) };';
    runtime = new Runtime('var small, wide, tall, flat;\n' + wrapped(art) + live, { hosts: new Set() });
    listed = runtime.callSync('__listed', []).toLowerCase();
  } catch (error) {
    console.log('I could not load art.js and sample.js of that folder. ' + inArt(error.message));
    return 2;
  }
  const isFull = FRAMES.slice(1).some(name => has(art, name)),
    { size, cells } = isFull ? FULL : FIRST,
    lines = [],
    musts = [],
    drawn = [];
  for (const cell of cells.toSorted((a, b) => (b[0] === 'large') - (a[0] === 'large')))
    try {
      drawn.push({ cell, ...draw(runtime, cell) });
    } catch (error) {
      const text = inArt(error.message);
      if (!lines.some(line => line.endsWith(text))) lines.push(cell[0] + ' (' + cell[1] + ') failed: ' + text);
    }
  lines.push(...[...runtime.wrongValues].map(inArt));
  const hasFailed = lines.length > 0,
    pace = paceNow(),
    svgs = drawn.map(one => sheetsFor(one.layers, one.size)),
    pictures = picturesOf(svgs.flat()),
    sheet = { width: size[0], height: size[1], data: new Uint8Array(size[0] * size[1] * 4).map((_, i) => [180, 184, 192, 255][i % 4]) },
    told = new Set(),
    lost = [],
    items = drawn.length ? itemsOf(drawn[0], listed) : [],
    own = quotedIn(art + '\n' + sample),
    placesOf = one => new Map(one.places.map(place => [place.name, place.box.map(Math.round).join()]));
  for (const [i, one] of drawn.entries()) {
    const [frame, day, width, height] = one.cell,
      both = pictures && joined(pictures.splice(0, svgs[i].length)),
      { name, share } = budgetOf(one.layers[0], one.size, one.layers.slice(1)),
      first = drawn.find(other => other.cell[0] === frame && other.cell[2] === width && other.cell[3] === height),
      moved = [...placesOf(one)].find(([place, box]) => (placesOf(first).get(place) ?? box) !== box);
    if (drawn.findIndex(other => other.cell[0] === frame) === i) {
      const ms = Math.round(one.ms * pace);
      console.log(frame + ': ' + Math.round(share * 100) + '% of the budget (' + name + '), ' + ms + ' of ' + SLOW_MS + ' ms');
      if (ms > SLOW_MS) lines.push(frame + ' computes too long: fewer samples, or less work for each');
    }
    if (share > 0.95) musts.push(frame + ' (' + day + ') takes ' + Math.round(share * 100) + '% of the budget for ' + name + '. Over 95% it cannot be published');
    if (one.layers[1]?.length > 2500) musts.push(frame + ': front is too heavy to paint each minute. Take fewer draws and points');
    if (pictures && !both) lost.push(frame);
    if (moved) lines.push(frame + ': the place ' + quote(moved[0], 20) + ' moves with the data');
    for (const { text } of linesOn(one.layers, one.size, one.places, both ?? null, own))
      if (!told.has(frame + text)) told.add(frame + text), lines.push(frame + ' ' + width + 'x' + height + ' (' + day + '): ' + text);
    if (day === 'SAMPLE' && one.cell[6] >= 0.5 && width % 170 === 0) {
      const cut = one.layers.flatMap(wordsOf).find(({ text }) => /(^.{0,13}|\d\S*)(…|\.\.\.)$/.test(text)),
        bare = both && bareBand(both[0]);
      const unsaid = unsaidIn(one, items);
      if (unsaid.length) musts.push(frame + ' has taps with no name: ' + unsaid.slice(0, 3).map(text => quote(text, 20)).join(', ') + '. Paint each name, or a word of it. With "more", show fewer');
      if (items.length && one.places.some(place => kindOf(place) === 'more') && !items.some(item => one.places.some(place => kindOf(place) === kindOf(item)))) musts.push(frame + ' has "more" and no item. Show 1 or more, with the name');
      if (cut) lines.push(frame + ': ' + quote(cut.text, 30) + ' is cut on a usual day. Give it room, or show less beside it');
      if (bare) lines.push(frame + ': the ' + bare + ' is bare. Make the piece larger, or give that part its work');
    }
    if (both) lay(sheet, both[0], one.cell.slice(4), one.places);
  }
  const large = DAYS.slice(0, 3).map(day => drawn.find(({ cell }) => cell[0] === 'large' && cell[1] === day && cell[3] === 380)).filter(Boolean);
  if (!/\bSTILL\b/.test(sample) && large.length > 1 && looksAlike(large.map(one => one.layers[0]), large[0].size)) lines.push('only the words change with the data. Let the art itself show it');
  if (lost.length) musts.push(unique(lost).join(', ') + ' could not be drawn here (too heavy, or no time was left). Paint with fewer layers, blurs and blends');
  if (Buffer.byteLength(art) > MOST_BYTES) musts.push('the file is too long to publish. Cut it to 40 KB');
  if (isFull) for (const name of FRAMES) if (!has(art, name)) musts.push('the function ' + name + ' is missing');
  fs.appendFileSync(beside('.looks'), '.');
  const looks = fs.statSync(beside('.looks')).size,
    isLast = isFull && !hasFailed && looks >= MOST_LOOKS,
    kilobytes = Math.round(Buffer.byteLength(art) / 1000);
  const all = unique(isLast ? musts : [...musts, ...lines]).slice(0, 14).map(line => '\n- ' + line).join('');
  console.log(isLast ? 'That was the last look. ' + (all ? 'Mend only this, then answer:' + all : 'Mend no more: answer.') : all ? 'Measured on the pictures. Mend these with the next repaint, with room to spare:' + all : pictures ? 'The measures pass.' : 'The measures that need no picture pass.');
  if (!isFull && looks < 3) console.log('Name the 3 parts that are weakest beside the real thing, and repaint them.' + (kilobytes < 18 ? ' The file has ' + kilobytes + ' KB, and a finished large has 20: spend the rest on material, lettering and light.' : ''));
  if (pictures) fs.writeFileSync(beside('study.png'), png(sheet));
  console.log(pictures ? 'wrote ' + beside('study.png') : 'No picture could be made (no tool for it), so contrast was not measured. Go by the lines above.');
  return hasFailed ? 1 : 0;
}

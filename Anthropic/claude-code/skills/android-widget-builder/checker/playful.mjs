import { jsonText, quote, unique } from './values.mjs';
import { controlOf, isIn, nodeAt, stepsOf, walk } from './node.mjs';
import { boxOf, shownBox, strength, wordsOf } from './paint.mjs';
import { PLAYS } from './pick.mjs';
import { itemsOf } from './principles.mjs';
import { Runtime } from './runtime.mjs';

const wordsIn = text => text.toLowerCase().replace(/(?<!\d)0+(?=\d)/g, '').match(/\p{N}+|[\p{L}\p{M}]+/gu) ?? [];

export function checkKept(v) {
  if (!(v.input.play || (v.isPainted && v.input.oldCode)) || v.input.design !== true) return;
  if (!v.input.oldCode) {
    const text = 'before.js is missing, so nothing checks what the new look lost. Write the widget.js that the person has now, unchanged, into before.js in this folder, and run again before any other edit';
    if (!v.input.isPaged && /\bChange:/.test(v.input.prompt)) v.weak.push(...v.families.map(family => ({ id: 'T23', family, text })));
    return;
  }
  const shown = (runtime, size, ctx) => {
    const trees = [v.state, ...v.afterTaps].map(state => runtime.timeline(state, ctx, true)[0].tree),
      { read: paint, below, spoken, taps, list, listPath } = v.layOut(trees[0], size, { margins: false, now: ctx.now }),
      controls = new Map(),
      said = trees.map(() => []);
    for (const [at, tree] of trees.entries())
      walk(tree, node => {
        said[at].push(...[node.props.contentDescription, ...stepsOf(node, 'semantics').flat()].filter(text => typeof text === 'string'));
        const { action, args, url } = controlOf(node) ?? {};
        const sent = args == null ? '' : ' ' + jsonText(JSON.parse(JSON.stringify(args), (key, value) => (key === 'value' && typeof value === 'boolean' ? undefined : value)));
        if (action ?? url) controls.set((action ?? url) + sent.replace(' {}', ''), action ? 'the control ' + quote(action + sent, 40) : 'a link');
      });
    const texts = paint.filter(op => op.op === 'text'),
      textOf = op => op.whole ?? wordsOf(op),
      isCut = op => isIn(op.path, listPath) && boxOf(op)[3] > op.room[3] + 1,
      onScrolling = [...texts.filter(isCut), ...below].map(textOf),
      firsts = list ? itemsOf(nodeAt(trees[0], listPath)).flatMap(place => texts.find(op => isIn(op.path, listPath + '.' + place) && !isCut(op)) ?? []) : [];
    return {
      texts: [...texts, ...below].map(textOf),
      inList: new Set(taps.filter(tap => tap.type === 'link' && tap.inList).map(tap => tap.action)),
      outside: texts.filter(op => !isIn(op.path, listPath)).map(textOf),
      onScrolling,
      firsts: firsts.map(textOf),
      lines: unique(firsts.map(op => Math.round(boxOf(op)[1]))).length,
      drawn: spoken.filter(said => said.isLabel).map(said => said.text),
      names: taps.map(tap => tap.label ?? ''),
      said,
      controls,
    };
  };
  let old;
  try {
    old = Object.assign(new Runtime(v.input.oldCode, v.runtime.options), { storage: new Map(v.runtime.storage) });
    const lost = v.sizes
        .map(size => {
          const ctx = v.context(size.family),
            [was, is] = [old, v.runtime].map(runtime => shown(runtime, size, ctx)),
            [seen, all] = [is.texts, [...is.texts, ...is.drawn, ...is.names, ...is.said.flat()]].map(texts => new Set(texts.flatMap(wordsIn))),
            [tiles, letters] = [was, is].map(({ texts }) => texts.filter(text => text.length === 1).join('').toLowerCase()),
            isTile = text => text.length === 1 && was.said[0].join().toLowerCase().match(/[\p{L}\p{N}]{2,}/gu)?.some(word => word.includes(text.toLowerCase()) && tiles.includes(word)),
            isGone = word => (/\p{N}/u.test(word) ? !all.has(word) : !seen.has(word) && !letters.includes(word)),
            [then, now] = [was, is].map(({ onScrolling }) => onScrolling.flatMap(wordsIn)),
            count = (words, word) => words.filter(one => one === word).length,
            pushed = was.firsts.findLast(text => wordsIn(text).length && wordsIn(text).every(word => count(now, word) > count(then, word))),
            rows = now.length && !then.length ? 'all rows' : is.lines < 4 && pushed && 'the rows up to ' + quote(pushed, 40);
          if (v.isPainted) {
            const acts = [...is.controls.keys()].map(key => key.split(' ')[0]),
              isLost = text => wordsIn(text).some(word => /\p{N}/u.test(word) && !all.has(word)) || (text.length > 2 && !wordsIn(text).some(word => all.has(word)));
            return [size.family, unique([...[...was.controls].filter(([key]) => !was.inList.has(key) && !acts.includes(key.split(' ')[0])).map(([, name]) => name), ...was.outside.filter(isLost).map(text => quote(text, 60))])];
          }
          return [size.family, unique([...(rows ? [rows + ' in view'] : []), ...[...was.controls].filter(([key]) => !is.controls.has(key)).map(([, name]) => name), ...[...was.texts.filter(text => !isTile(text) && wordsIn(text).some(isGone)), ...[...was.drawn, ...was.said[0]].filter(text => wordsIn(text).some(word => !all.has(word)))].map(text => quote(text, 60))])];
        })
        .filter(([, some]) => some.length),
      text = 'before the new look ' + lost.map(([family, some]) => family + ' had ' + some.slice(0, 6).join(', ') + (some.length > 6 ? ' and ' + (some.length - 6) + ' more' : '')).join('; ') + '. Put it back, as words or for TalkBack as it was. For rows, shrink or drop the drawing. Only if the person or a rule of the guide takes it out: take it out of before.js too';
    v.weak.push(...lost.map(([family]) => ({ id: 'T23', family, text: v.runtime.withAddressesCut(text) })));
  } catch (error) {
    if (!v.hasFaults) v.report.notes.push('before.js does not run here (' + quote(error.message, 80) + '), so nothing checks what the new look lost. If it is not whole, write it again. Else hold each size against your list');
  } finally {
    if (old) old.isClosed = true;
  }
}

function linesAnEdge(tree, { paint, size: [W, H] }) {
  const parts = new Map();
  for (const op of paint.filter(op => /^(fill|stroke)$/.test(op.op) && strength(op) >= 0.3)) {
    const gaps = shownBox(op).map((side, i) => (i < 2 ? side : [W, H][i - 2] - side));
    parts.set(op.path, gaps.map((gap, i) => Math.min(gap, parts.get(op.path)?.[i] ?? gap)));
  }
  return [...parts].some(([path, [left, top, right, foot]]) => {
    const [isWide, isHigh] = [left + right <= W / 3, top + foot <= H / 3];
    return isWide && isHigh ? [left, top, right, foot].every(gap => (gap >= 3 || nodeAt(tree, path).type === 'Canvas') && gap <= 24) : isWide ? Math.min(top, foot) <= 12 : isHigh && Math.min(left, right) <= 12;
  });
}

export function checkEdge(v) {
  if (!v.input.play || v.input.design !== true || v.hasFaults) return;
  for (const size of v.sizes) {
    const [{ tree }] = v.runtime.timeline(v.state, v.context(size.family), true);
    if (!linesAnEdge(tree, v.layOut(tree, size, { margins: false })))
      v.weak.push({ id: 'T24', family: size.family, text: PLAYS[v.input.play].edge });
  }
}

import { createHash } from 'node:crypto';
import { walk } from './node.mjs';
import { imagesOf, wordsOf } from './painting.mjs';

export const PAINTED = '2.7';

export const isPainted = code => code.includes('=> Painting(Modifier.size(W, H)');
export const paintsBesideClaude = ({ code, oldCode, feed, hosts, connector }) =>
  isPainted(code) && ((feed && (hosts.length || connector)) || (code + (connector ? oldCode : '')).includes('claude.ask'));

export const MARK = '\u0001';
const hashOf = text => createHash('sha1').update(text).digest('hex');

export const onlyWords = code => `(function () { 'use strict';
  const real = Painting, Real = Path2D, { create, fromEntries } = Object, held = create(null), steps = 'moveTo lineTo quadraticCurveTo bezierCurveTo closePath rect roundRect arc ellipse arcTo'.split(' ');
  let isOn = true, isInside = false, sum = 0;
  const count = (...a) => { for (const v of a) if (typeof v === 'number') sum = Math.imul(sum ^ (v * 64), 16777619); else if (typeof v === 'string') for (let i = 0; i < v.length; i++) count(v.charCodeAt(i)); else if (Array.isArray(v)) count(...v); };
  class Light extends Real { constructor(from) { super(isInside ? count(from) : from); } }
  for (const k of [...steps, 'addPath']) Light.prototype[k] = function (...a) { isInside ? count(k, a) : Real.prototype[k].apply(this, a); };
  globalThis.Path2D = Light;
  const gradient = (...a) => (count(a), { addColorStop: count }), value = f => ({ value: f });
  const light = c => {
    let fill = '#000', line = '#000';
    const saved = [], plain = ink => (typeof ink === 'string' ? ink : '#000');
    const apart = a => { count(Object.values(a[0])); const before = [fill, line, saved.length]; try { c.layer(...a.map(x => (typeof x === 'function' ? () => x(own) : x))); } finally { [fill, line, saved.length] = before; } };
    const own = create(c, { ...fromEntries([...steps, 'beginPath', 'fill', 'stroke', 'clip', 'fillRect', 'strokeRect', 'clearRect'].map(k => [k, value((...a) => count(k, a))])),
      ...fromEntries(['translate', 'rotate', 'scale', 'transform', 'setLineDash'].map(k => [k, value((...a) => { count(k, a); c[k](...a); })])),
      ...fromEntries('globalAlpha globalCompositeOperation lineWidth lineCap lineJoin lineDashOffset filter shadowBlur shadowOffsetX shadowOffsetY'.split(' ').map(k => [k, { get: () => c[k], set: v => { count(k, v); c[k] = v; } }])),
      ...fromEntries(['createLinearGradient', 'createRadialGradient', 'createConicGradient'].map(k => [k, value(gradient)])),
      fillStyle: { get: () => fill, set: v => { count(fill = v); } }, strokeStyle: { get: () => line, set: v => { count(line = v); } }, shadowColor: { get: () => '#000', set: count },
      save: value(() => { saved.push([fill, line]); c.save(); }), restore: value(() => { [fill, line] = saved.pop() ?? [fill, line]; c.restore(); }),
      layer: value((...a) => apart(a)), mask: value((f, how) => { count(+!!how?.invert); apart([f]); }), shade: value((x, y, w, h, f) => count(x, y, w, h, [0.2, 0.5, 0.8].map(k => f(x + w * k, y + h * k)))),
      fillText: value((...a) => { c.fillStyle = plain(fill); c.fillText(...a); }), strokeText: value((...a) => { c.strokeStyle = plain(line); c.strokeText(...a); }) });
    return own;
  };
  const nameOf = text => { let a = 1, b = 7; for (let i = 0; i < text.length; i++) { a = Math.imul(a ^ text.charCodeAt(i), 16777619); b = Math.imul(b + text.charCodeAt(i), 2246822519) ^ (b >>> 15); } return (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36); };
  globalThis.Painting = (...a) => {
    const key = a.find(x => x && typeof x === 'object' && Object.hasOwn(x, 'key'))?.key;
    return real(...a.map(x => (typeof x !== 'function' || key == null || !isOn ? x : (c, w, h) => {
      const name = nameOf(['${hashOf(code)}', w, h, key].join());
      c.lettering('${MARK}' + name, 0, 0, 0, 0);
      if (held[name]) return;
      [isInside, sum] = [true, 0];
      try { x(light(c), w, h); } finally { isInside = false; }
      c.lettering('${MARK}' + sum, 0, 0, 0, 0);
    })));
  };
  const places = create(null);
  Object.defineProperties(globalThis, { __onlyWords: value((on, ...names) => { isOn = on; for (let i = 0; i < names.length; i++) held[names[i]] = true; }),
    __place: value((name, isTaken) => { places[name] ||= isTaken; }), __untaken: value(() => Object.keys(places).filter(name => !places[name]).join('\\n')) });
})();`;

const known = new Map(),
  [keys, names] = [new Map(), new Map()];

export const paintingOf = name => known.get(name);
export const opsOf = name => known.get(name)?.ops;

export function takeOut(entries) {
  const sent = [],
    light = [];
  for (const { tree } of entries)
    walk(tree, node => {
      if (node.type !== 'Painting') return;
      const { ops: given, size } = node.props,
        ops = typeof given === 'string' ? sent[sent.push(given) - 1] : sent[given];
      let name = hashOf(size + ops);
      if (!known.has(name) && !keys.has(name)) {
        const [[key, drawn], words] = [true, false].map(isMark => wordsOf(ops).filter(word => word.text.startsWith(MARK) === isMark));
        if (!key) known.set(name, { ops, size, words, isWhole: true });
        else keys.set(name, key.text);
        if (key && !names.has(key.text)) names.set(key.text, hashOf(size + drawn?.text + JSON.stringify(words.map(word => [word.text, word.box]))));
        if (key && !known.has(names.get(key.text))) known.set(names.get(key.text), { ops, size, words });
      }
      if (keys.has(name)) {
        light.push(keys.get(name).slice(1));
        name = names.get(keys.get(name));
      }
      Object.assign(node.props, { ops: name, words: known.get(name).words.map(word => word.text) });
    });
  return light;
}

export function paintingsIn(tree) {
  const all = [];
  walk(tree, node => node.type === 'Painting' && all.push(known.get(node.props.ops)));
  return all;
}

export const textsOf = node => (node.type === 'Painting' ? node.props.words : node.type === 'Text' && node.text !== undefined ? [node.text] : []);

export function drawAll(trees, zoom, isForPage) {
  const all = trees.flatMap(tree => paintingsIn(tree).map((one, i) => Object.assign(one, { isLowest: i === 0 }))),
    missing = [...new Set(all)].filter(one => one.isWhole && !one.images?.[zoom]);
  for (const isLowest of [true, false]) {
    const some = missing.filter(one => one.isLowest === isLowest),
      images = imagesOf(some, { zoom, isLowest, isSmall: isLowest && isForPage });
    some.forEach((one, i) => ((one.images ??= {})[zoom] = images?.[i]));
  }
}

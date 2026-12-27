globalThis.__host.installCanvas = function (now, measureOnHost, svgPathCalls, makeNode, renderContext) {
  'use strict';
  const MOST_CHARACTERS = 360_000;
  function makeRecorder() {
  const BEGIN = 48, MOVE = 49, LINE = 50, QUAD = 51, CUBIC = 52, CLOSE = 53, CIRCLE = 54, ARC = 55, RECT = 56, STASH = 57, UNSTASH = 58,
    FILL = 59, FILL_EVEN_ODD = 60, STROKE = 61, COLOR = 62, GRADIENT = 63, ALPHA = 64, BLEND = 65, WIDTH = 66, LINE_STYLE = 67, MATRIX = 68,
    SHADOW = 69, FILTERS = 70, FONT = 71, TEXT = 72, CLIP = 73, UNCLIP = 74, LAYER = 75, MASK = 76, END = 77, BASELINE_DROP = 78, LETTERING = 79;
  // Points are in 1/32 pt, as steps from the point before. Most other numbers are in 1/1024.
  const Q = 32, K = 1024, FINE = 16384;
  const { round, abs, sin, cos, sqrt, min, max, floor, imul, atan2, hypot, PI } = Math, TAU = 2 * PI;
  const BLENDS = ('source-over multiply screen overlay darken lighten color-dodge color-burn soft-light hard-light difference exclusion hue ' +
    'saturation color luminosity lighter source-atop destination-over destination-out source-in source-out destination-in destination-atop xor').split(' ');
  const FILTER_NAMES = ['blur', 'brightness', 'contrast', 'saturate', 'grayscale', 'invert', 'hue-rotate', 'threshold'];
  const NAMES = { __proto__: null, transparent: '0000', black: '000', white: 'fff', red: 'f00', lime: '0f0', blue: '00f', yellow: 'ff0', cyan: '0ff',
    aqua: '0ff', magenta: 'f0f', green: '008000', gray: '808080', grey: '808080', silver: 'c0c0c0', orange: 'ffa500', gold: 'ffd700', pink: 'ffc0cb',
    purple: '800080', navy: '000080', teal: '008080', brown: 'a52a2a', crimson: 'dc143c', coral: 'ff7f50', tomato: 'ff6347', ivory: 'fffff0',
    indigo: '4b0082', violet: 'ee82ee', skyblue: '87ceeb', hotpink: 'ff69b4' };
  const NO_DASH = [], IDENTITY = [1, 0, 0, 1, 0, 0];

  let buffer = null, pos = 0, c = null, seed = 1, warnings = 0;
  let matrix, ma, mb, mc, md, me, mf, evenScale, dash, stack, stackFloor, clips, sent, isBlank;
  // The path's present point. 0: none. 1: the pen. 2: (endX, endY).
  let at = 0, penX = 0, penY = 0, endX = 0, endY = 0, startX = 0, startY = 0, moveStart = 0, moveEnd = -1, beforeX = 0, beforeY = 0;

  const warn = text => { if (warnings++ < 3) globalThis.console?.warn('Canvas: ' + text); };
  const unit = x => (x > 0 ? (x < 1 ? x : 1) : 0);
  function put(n) {
    n = n > 5e8 ? 5e8 : n < -5e8 ? -5e8 : n;
    let z = (n << 1) ^ (n >> 31);
    while (z > 31) { buffer[pos++] = 93 + (z & 31); z >>= 5; }
    buffer[pos++] = 48 + z;
  }
  const putK = x => put(round(x * K));
  function putText(text) { put(text.length); for (let i = 0; i < text.length; i++) put(text.charCodeAt(i)); }
  function point(x, y) {
    const X = round((ma * x + mc * y + me) * Q) % 1e8 | 0, Y = round((mb * x + md * y + mf) * Q) % 1e8 | 0;
    put(X - penX); put(Y - penY);
    penX = X; penY = Y;
  }
  function setMatrix(m) {
    if (!isFinite(m[0] + m[1] + m[2] + m[3] + m[4] + m[5])) return;
    matrix = m; ma = m[0]; mb = m[1]; mc = m[2]; md = m[3]; me = m[4]; mf = m[5];
    evenScale = abs(ma - md) + abs(mb + mc) < 1e-6 ? sqrt(ma * ma + mb * mb) : 0;
  }
  const transform = (a, b, g, d, e, f) =>
    setMatrix([ma * a + mc * b, mb * a + md * b, ma * g + mc * d, mb * g + md * d, ma * e + mc * f + me, mb * e + md * f + mf]);

  // A color is RGB * 256 + alpha, or -1 if it cannot be read.
  const colors = new Map();
  const share = (text, whole) => unit(parseFloat(text) / (text.includes('%') ? 100 : whole));
  function readColor(given) {
    const text = String(given).trim().toLowerCase();
    let hex = text[0] === '#' ? text.slice(1) : NAMES[text];
    if (hex) {
      if (hex.length < 5) hex = hex.replace(/./g, x => x + x);
      const n = Number('0x' + hex);
      return n !== n ? -1 : hex.length === 6 ? n * 256 + 255 : hex.length === 8 ? n : -1;
    }
    const inner = text.slice(text.indexOf('(') + 1, -1), p = inner.includes(',') ? inner.split(',') : inner.trim().split(/[\s/]+/);
    if (p.length < 3) return -1;
    let r, g, b;
    if (text.startsWith('rgb')) { r = share(p[0], 255); g = share(p[1], 255); b = share(p[2], 255); }
    else if (text.startsWith('hsl')) {
      const h = ((parseFloat(p[0]) || 0) % 360 + 360) / 30, l = share(p[2], 100), s = share(p[1], 100) * min(l, 1 - l);
      const part = n => { const k = (n + h) % 12; return l - s * max(-1, min(k - 3, 9 - k, 1)); };
      r = part(0); g = part(8); b = part(4);
    } else return -1;
    return (round(r * 255) << 16 | round(g * 255) << 8 | round(b * 255)) * 256 + (p.length > 3 ? round(share(p[3], 1) * 255) : 255);
  }
  function color(given) {
    let value = colors.get(given);
    if (value === undefined) {
      if (colors.size > 256) colors.clear();
      colors.set(given, value = readColor(given));
      if (value < 0) warn('a color cannot be read. Use #hex, rgb() or hsl()');
    }
    return value;
  }
  function putColor(value) { put(value >>> 8); put(value & 255); }
  class Gradient {
    constructor(kind, numbers, isReversed) { this.kind = kind; this.numbers = numbers; this.isReversed = isReversed; this.stops = []; }
    addColorStop(t, given) {
      if (this.stops.length < 64) this.stops.push([this.isReversed ? 1 - unit(t) : unit(t), max(color(given), 0)]);
      if (sent.style === this) sent.style = null;
    }
  }

  function sendMatrix(m) {
    if (sent.matrix === m) return;
    sent.matrix = m; buffer[pos++] = MATRIX;
    for (let i = 0; i < 4; i++) put(round(m[i] * FINE));
    putK(m[4]); putK(m[5]);
  }
  function sendPaint(style) {
    if (style instanceof Gradient) {
      sendMatrix(matrix);
      if (sent.style === style) return;
      // "transparent" takes the hue of its neighbors, so that no renderer fades through gray.
      const stops = style.stops.slice().sort((a, b) => a[0] - b[0]).flatMap((stop, i, all) => stop[1] ? [stop]
        : [all[i - 1], all[i + 1]].filter(Boolean).map(other => [stop[0], (other[1] >>> 8) * 256]));
      buffer[pos++] = GRADIENT; put(style.kind); style.numbers.forEach(putK); put(stops.length);
      for (const stop of stops) { putK(stop[0]); putColor(stop[1]); }
    } else if (sent.style !== style) { buffer[pos++] = COLOR; putColor(max(color(style), 0)); }
    sent.style = style;
  }
  function sendLine(scale) {
    const width = round(max(c.lineWidth, 0) * scale * K), dashScale = dash.length ? scale : 0;
    if (sent.width !== width) { buffer[pos++] = WIDTH; put(sent.width = width); }
    if (sent.cap === c.lineCap && sent.join === c.lineJoin && sent.miter === c.miterLimit && sent.dash === dash && sent.dashScale === dashScale &&
      sent.dashOffset === c.lineDashOffset) return;
    Object.assign(sent, { cap: c.lineCap, join: c.lineJoin, miter: c.miterLimit, dash, dashScale, dashOffset: c.lineDashOffset });
    buffer[pos++] = LINE_STYLE; put(['round', 'square'].indexOf(c.lineCap) + 1); put(['round', 'bevel'].indexOf(c.lineJoin) + 1);
    putK(c.miterLimit); putK(c.lineDashOffset * scale); put(dash.length);
    for (const length of dash) putK(length * scale);
  }
  function sendFilters(text) {
    const found = [...String(text).matchAll(/([a-z-]+)\(([^,()]*)(?:,((?:[^()]|\([^()]*\))*))?\)/g)];
    const known = found.filter(f => FILTER_NAMES.includes(f[1])).slice(0, 4);
    if (known.length < found.length) warn('filter takes up to 4 of ' + FILTER_NAMES.join(', '));
    buffer[pos++] = FILTERS; put(known.length);
    for (const [, name, value, ink] of known) {
      put(FILTER_NAMES.indexOf(name)); putK(parseFloat(value) / (value.includes('%') ? 100 : 1)); putColor(ink ? max(color(ink), 0) : 0xffffffff);
    }
  }
  function sendCompositing() {
    const alpha = round(unit(c.globalAlpha) * 255), blend = c.globalCompositeOperation;
    if (sent.alpha !== alpha) { buffer[pos++] = ALPHA; put(sent.alpha = alpha); }
    if (sent.blend !== blend) { sent.blend = blend; buffer[pos++] = BLEND; put(max(BLENDS.indexOf(blend === 'plus-lighter' ? 'lighter' : blend), 0)); }
    if (sent.filter !== c.filter) sendFilters(sent.filter = c.filter);
    const ink = c.shadowBlur || c.shadowOffsetX || c.shadowOffsetY ? max(color(c.shadowColor), 0) : 0;
    const shadow = ink & 255 ? [ink, c.shadowBlur, c.shadowOffsetX, c.shadowOffsetY].join() : '';
    if (sent.shadow !== shadow) { sent.shadow = shadow; buffer[pos++] = SHADOW; putColor(ink); putK(c.shadowBlur); putK(c.shadowOffsetX); putK(c.shadowOffsetY); }
    isBlank = false;
    checkLength();
  }
  function checkLength() {
    if (pos > MOST_CHARACTERS) throw new Error('Canvas: the drawing is too large. Use fewer shapes, points, dashes and large letters');
  }

  // Whether (x, y), once transformed, is within rounding error of the recorded point (X, Y). A line between them would draw a spike.
  const isAt = (x, y, X, Y) => abs((ma * x + mc * y + me) * Q - X) + abs((mb * x + md * y + mf) * Q - Y) < 3;
  function moveTo(x, y) {
    if ((x + y) * 0 !== 0) return;
    moveStart = pos; beforeX = penX; beforeY = penY;
    buffer[pos++] = MOVE; point(x, y);
    moveEnd = pos; startX = penX; startY = penY; at = 1;
  }
  function lineTo(x, y) {
    if (!at) return moveTo(x, y);
    if ((x + y) * 0 !== 0 || (at === 2 && isAt(x, y, endX, endY))) return;
    buffer[pos++] = LINE; point(x, y); at = 1;
  }
  function closePath() { if (at) { buffer[pos++] = CLOSE; at = 2; endX = startX; endY = startY; } }
  function ellipse(x, y, rx, ry, turn, from, to, isBackwards) {
    if ((x + y + rx + ry + turn + from + to) * 0 !== 0) return;
    if (rx < 0) rx = 0;
    if (ry < 0) ry = 0;
    let sweep = isBackwards ? from - to : to - from;
    sweep = sweep >= 6.28 ? TAU : sweep < 0 ? TAU + sweep % TAU : sweep;
    if (isBackwards) sweep = -sweep;
    const co = turn ? cos(turn) : 1, si = turn ? sin(turn) : 0, u = from ? rx * cos(from) : rx, v = from ? ry * sin(from) : 0;
    const x0 = x + u * co - v * si, y0 = y + u * si + v * co;
    const isThere = at && isAt(x0, y0, at === 1 ? penX : endX, at === 1 ? penY : endY);
    if (sweep === TAU && rx === ry && !from && !turn && evenScale && !mb && ma > 0 && (!at || (isThere && pos === moveEnd))) {
      if (at) { pos = moveStart; penX = beforeX; penY = beforeY; moveEnd = -1; }
      const r = round(rx * ma * Q);
      buffer[pos++] = CIRCLE; point(x, y); put(r);
      at = 2; endX = startX = penX + r; endY = startY = penY;
      return;
    }
    if (!isThere) lineTo(x0, y0);
    const ax = (ma * co + mc * si) * rx * Q, ay = (mb * co + md * si) * rx * Q, bx = (mc * co - ma * si) * ry * Q, by = (md * co - mb * si) * ry * Q;
    const u1 = rx * cos(from + sweep), v1 = ry * sin(from + sweep), x1 = x + u1 * co - v1 * si, y1 = y + u1 * si + v1 * co;
    // An arc is placed by its end, so that the next step starts from a recorded point.
    buffer[pos++] = ARC;
    // One that returns to the subpath's start ends exactly on it, so closePath adds no tiny line. Not under 0.1 rad: a thin slice would vanish.
    if (abs(sweep) > 0.1 && isAt(x1, y1, startX, startY)) { put(startX - penX); put(startY - penY); penX = startX; penY = startY; }
    else point(x1, y1);
    put(round(ax)); put(round(ay)); put(round(bx)); put(round(by));
    put(round(from % TAU * FINE)); put(round(sweep * FINE));
    at = 2; endX = penX; endY = penY;
  }
  function rect(x, y, w, h) {
    if ((x + y + w + h) * 0 !== 0) return;
    if (mb || mc || w * ma < 0 || h * md < 0) { moveTo(x, y); lineTo(x + w, y); lineTo(x + w, y + h); lineTo(x, y + h); return closePath(); }
    buffer[pos++] = RECT; point(x, y); endX = startX = penX; endY = startY = penY; point(x + w, y + h); at = 2;
  }
  const shapes = {
    moveTo, lineTo, closePath, ellipse, rect,
    arc: (x, y, r, from, to, isBackwards) => ellipse(x, y, r, r, 0, from, to, isBackwards),
    quadraticCurveTo(a, b, x, y) {
      if ((a + b + x + y) * 0 !== 0) return;
      if (!at) moveTo(a, b);
      buffer[pos++] = QUAD; point(a, b); point(x, y); at = 1;
    },
    bezierCurveTo(a, b, g, d, x, y) {
      if ((a + b + g + d + x + y) * 0 !== 0) return;
      if (!at) moveTo(a, b);
      buffer[pos++] = CUBIC; point(a, b); point(g, d); point(x, y); at = 1;
    },
    arcTo(x1, y1, x2, y2, r) {
      const X = (at === 1 ? penX : endX) / Q - me, Y = (at === 1 ? penY : endY) / Q - mf, det = ma * md - mb * mc;
      const dx = (md * X - mc * Y) / det - x1, dy = (ma * Y - mb * X) / det - y1;
      const back = atan2(dy, dx), on = atan2(y2 - y1, x2 - x1), angle = atan2(sin(on - back), cos(on - back));
      if (!at || !(r > 0) || hypot(dx, dy) * sqrt(abs(det)) < 0.05 || (x1 === x2 && y1 === y2) || abs(sin(angle)) < 0.01) return lineTo(x1, y1);
      const far = r / abs(sin(angle / 2)), side = angle > 0 ? PI / 2 : -PI / 2;
      ellipse(x1 + far * cos(back + angle / 2), y1 + far * sin(back + angle / 2), r, r, 0, back - side, back + angle - 3 * side, angle > 0);
    },
    roundRect(x, y, w, h, radii = 0) {
      if (w < 0) { x += w; w = -w; }
      if (h < 0) { y += h; h = -h; }
      const [a = 0, b = a, g = a, d = b] = [].concat(radii).map(r => max(r?.x ?? r, 0) || 0);
      const fit = min(1, w / (a + b || 1e-9), w / (g + d || 1e-9), h / (a + d || 1e-9), h / (b + g || 1e-9));
      const corner = (cx, cy, sx, sy, r, from) => (r ? ellipse(cx + sx * r, cy + sy * r, r, r, 0, from, from + PI / 2) : lineTo(cx, cy));
      moveTo(x + a * fit, y);
      corner(x + w, y, -1, 1, b * fit, -PI / 2); corner(x + w, y + h, -1, -1, g * fit, 0); corner(x, y + h, 1, -1, d * fit, PI / 2); corner(x, y, 1, 1, a * fit, PI);
      closePath();
    },
  };

  // Its steps are 1 flat list: a function, then x and y, or its arguments and 0.
  class Path2D {
    constructor(from) { this.steps = from instanceof Path2D ? from.steps.slice() : []; if (typeof from === 'string') readSVG(from, this); }
    moveTo(x, y) { this.steps.push(moveTo, x, y); }
    lineTo(x, y) { this.steps.push(lineTo, x, y); }
    addPath(other, m) { this.steps.push(replay, other.steps.slice(), m && { ...m }); }
  }
  for (const name in shapes) {
    const step = args => shapes[name].apply(null, args);
    Path2D.prototype[name] ??= function (...args) { this.steps.push(step, args, 0); };
  }
  function replay(steps, m) {
    const before = matrix;
    if (m) transform(m.a ?? 1, m.b ?? 0, m.c ?? 0, m.d ?? 1, m.e ?? 0, m.f ?? 0);
    at = 0;
    for (let i = 0; i < steps.length; i += 3) steps[i](steps[i + 1], steps[i + 2]);
    if (m) setMatrix(before);
  }
  function readSVG(text, path) {
    for (const [name, ...numbers] of svgPathCalls(text)) path[name](...numbers);
  }

  function fill(rule) { sendPaint(c.fillStyle); sendCompositing(); buffer[pos++] = rule === 'evenodd' ? FILL_EVEN_ODD : FILL; }
  function stroke() {
    const isPlain = evenScale && !(c.strokeStyle instanceof Gradient);
    sendPaint(c.strokeStyle); sendMatrix(isPlain ? IDENTITY : matrix); sendLine(isPlain ? evenScale : 1);
    sendCompositing(); buffer[pos++] = STROKE;
  }
  function clip(rule) { buffer[pos++] = CLIP; put(rule === 'evenodd' ? 1 : 0); clips++; }
  // Draws another shape, and leaves the present path as it is.
  function aside(use, rule, build, x, y, w, h) {
    const had = at, hadX = at === 1 ? penX : endX, hadY = at === 1 ? penY : endY, x0 = startX, y0 = startY;
    buffer[pos++] = STASH; at = 0;
    build(x, y, w, h); use(rule);
    buffer[pos++] = UNSTASH; at = had && 2; endX = hadX; endY = hadY; startX = x0; startY = y0;
  }
  const onPath = use => (path, rule) => (path instanceof Path2D ? aside(use, rule, replay, path.steps) : use(path));

  const fonts = new Map();
  function font() {
    const key = c.font + '|' + c.fontStretch;
    if (fonts.has(key)) return fonts.get(key);
    const parts = /^(.*?)(\d*\.?\d+)p[xt](?:\/\S+)?\s*(.*)$/.exec(String(c.font).toLowerCase());
    if (!parts) warn('a font cannot be read. Write it as "italic 700 24px Georgia"');
    const [, before, points, names] = parts ?? ['', '', 10, ''], words = before + ' ' + c.fontStretch, size = min(Number(points), 2000);
    const weight = min(max(round((/\d{3}/.exec(words)?.[0] ?? (words.includes('bold') ? 700 : words.includes('light') ? 300 : 400)) / 100), 1), 9) * 100;
    const italic = /italic|oblique/.test(words), stretch = /compressed|tra-condensed/.test(words) ? 1 : words.includes('condensed') ? 2 : words.includes('expanded') ? 3 : 0;
    const families = names.split(',').map(name => name.replace(/["']/g, '').trim()).join().slice(0, 200);
    if (fonts.size > 128) fonts.clear();
    fonts.set(key, { size, weight, italic, stretch, families, metrics: new Map() });
    return fonts.get(key);
  }
  const spacing = f => (parseFloat(c.letterSpacing) || 0) * (String(c.letterSpacing).endsWith('em') ? f.size : 1);
  const anchor = () => (c.textAlign === 'center' ? 0.5 : c.textAlign === 'right' || c.textAlign === 'end' ? 1 : 0);
  const oneText = given => [...String(given)].slice(0, 500).join('');
  function putFont(f, gap) { buffer[pos++] = FONT; putText(f.families); putK(f.size); put(f.weight / 100 - 1); put(f.italic ? 1 : 0); put(f.stretch); putK(gap); }
  function putWords(code, text, isStroked, x, y, maxWidth) {
    buffer[pos++] = code; put(isStroked ? 1 : 0); putK(x); putK(y); put(anchor() * 2); putK(maxWidth > 0 ? maxWidth : 0); putText(text);
  }
  // Takes what was recorded since `from` out of the buffer.
  function take(from) {
    const pieces = [];
    for (let i = from; i < pos; i += 4096) pieces.push(String.fromCharCode.apply(null, buffer.subarray(i, min(i + 4096, pos))));
    pos = from;
    return pieces.join('');
  }
  function metrics(f, text) {
    if (!f.metrics.has(text)) {
      const from = pos;
      putFont(f, 0); putWords(TEXT, text, false, 0, 0, 0);
      const [width, ascent, descent, cap] = JSON.parse(measureOnHost(take(from)) ?? '[0,0,0,0]');
      f.metrics.set(text, { width, ascent, descent, cap });
    }
    return f.metrics.get(text);
  }
  function baselineDrop(f) {
    if (c.textBaseline === 'alphabetic') return 0;
    const { ascent, descent, cap } = metrics(f, ''), top = f.size * ascent / (ascent + descent);
    return { top, hanging: cap, middle: cap / 2, bottom: top - f.size, ideographic: top - f.size }[c.textBaseline] ?? 0;
  }
  function drawText(code, isStroked, given, x, y, maxWidth) {
    const text = oneText(given), f = font(), gap = spacing(f);
    if (!text.trim() || (x + y) * 0 !== 0) return;
    if (sent.font !== f || sent.gap !== gap) putFont(sent.font = f, sent.gap = gap);
    sendPaint(isStroked ? c.strokeStyle : c.fillStyle); sendMatrix(matrix);
    if (isStroked) sendLine(1);
    sendCompositing();
    const drop = baselineDrop(f);
    if (sent.drop !== drop) { buffer[pos++] = BASELINE_DROP; putK(sent.drop = drop); }
    putWords(code, text, isStroked, x, y + drop, maxWidth);
  }

  const PLAIN = { globalAlpha: 1, globalCompositeOperation: 'source-over', filter: 'none', shadowColor: 'transparent', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0 };
  const DEFAULTS = { ...PLAIN, fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, lineDashOffset: 0,
    font: '10px system-ui', fontStretch: 'normal', letterSpacing: '0px', textAlign: 'start', textBaseline: 'alphabetic' };
  function save() { stack.push({ settings: { ...c }, matrix, dash, clips }); }
  function restore() {
    if (stack.length <= stackFloor) return;
    const saved = stack.pop();
    Object.assign(c, saved.settings); setMatrix(saved.matrix); dash = saved.dash;
    for (; clips > saved.clips; clips--) buffer[pos++] = UNCLIP;
  }
  // The caller has saved the settings.
  function group(draw) {
    const outer = stackFloor;
    Object.assign(c, PLAIN); stackFloor = stack.length;
    try { draw(c); } finally { stack.length = stackFloor; stackFloor = outer; restore(); buffer[pos++] = END; }
  }
  function random() {
    seed = seed + 0x6d2b79f5 | 0;
    let t = imul(seed ^ seed >>> 15, 1 | seed);
    t = t + imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  const lattice = Array.from({ length: 1024 }, () => random() * 2 - 1), shuffled = Array.from({ length: 256 }, () => floor(random() * 1024));
  const methods = {
    ...shapes, save, restore, transform, random, fill: onPath(fill), stroke: onPath(stroke), clip: onPath(clip),
    beginPath() { buffer[pos++] = BEGIN; at = 0; },
    translate: (x, y) => transform(1, 0, 0, 1, x, y),
    scale: (x, y = x) => transform(x, 0, 0, y, 0, 0),
    rotate: a => transform(cos(a), sin(a), -sin(a), cos(a), 0, 0),
    setTransform: (...m) => setMatrix(m.length > 1 ? m : IDENTITY.map((n, i) => m[0]?.['abcdef'[i]] ?? n)),
    resetTransform: () => setMatrix(IDENTITY),
    getTransform: () => ({ a: ma, b: mb, c: mc, d: md, e: me, f: mf }),
    fillRect: (x, y, w, h) => aside(fill, null, rect, x, y, w, h),
    strokeRect: (x, y, w, h) => aside(stroke, null, rect, x, y, w, h),
    clearRect(x, y, w, h) {
      if (isBlank) return;
      save(); Object.assign(c, PLAIN, { fillStyle: '#000', globalCompositeOperation: 'destination-out' }); aside(fill, null, rect, x, y, w, h); restore();
    },
    setLineDash(list) { dash = list.length ? Array.from(list).slice(0, 16).map(n => max(n, 0)) : NO_DASH; },
    getLineDash: () => dash.slice(),
    createLinearGradient: (x0, y0, x1, y1) => new Gradient(0, [x0, y0, x1, y1]),
    createRadialGradient(x0, y0, r0, x1, y1, r1) {
      const more = hypot(x1 - x0, y1 - y0) / 2;
      return r0 > r1 ? new Gradient(1, [x1, y1, max(r1, 0), r0 + more], true) : new Gradient(1, [x0, y0, max(r0, 0), r1 + more]);
    },
    createConicGradient: (angle, x, y) => new Gradient(2, [x, y, angle % TAU, 0]),
    fillText: (text, x, y, maxWidth) => drawText(TEXT, false, text, x, y, maxWidth),
    strokeText: (text, x, y, maxWidth) => drawText(TEXT, true, text, x, y, maxWidth),
    // Draws nothing. It reports a line whose letters the code builds from shapes. A capital is 0.7 of its font size high.
    lettering(text, x, y, width, height) {
      if (c.ornament || !(width > 0 && height > 0)) return;
      save(); Object.assign(c, { font: height / 0.7 + 'px system-ui', fillStyle: '#000', textAlign: 'left', textBaseline: 'alphabetic' });
      drawText(LETTERING, false, text, x, y + height, width); restore();
    },
    measureText(given) {
      const text = oneText(given), f = font(), m = metrics(f, text), width = m.width + spacing(f) * [...text].length, drop = baselineDrop(f);
      return { width, actualBoundingBoxLeft: width * anchor(), actualBoundingBoxRight: width * (1 - anchor()),
        actualBoundingBoxAscent: m.cap - drop, actualBoundingBoxDescent: (/[gjpqy,]/.test(text) ? 0.2 * f.size : 0) + drop,
        fontBoundingBoxAscent: m.ascent - drop, fontBoundingBoxDescent: m.descent + drop };
    },
    layer(first, second) {
      const [draw, settings] = typeof first === 'function' ? [first, second] : [second, first];
      for (const key in settings) if (!(key in DEFAULTS)) throw new Error('Canvas: layer() takes settings of the context, such as globalAlpha, globalCompositeOperation and filter');
      save(); Object.assign(c, settings); sendCompositing(); buffer[pos++] = LAYER; group(draw);
    },
    mask(draw, options) { save(); c.fillStyle = c.strokeStyle = '#000'; buffer[pos++] = MASK; put(options?.invert ? 1 : 0); group(draw); clips++; },
    seed(n) { seed = 1; for (const letter of String(n)) seed = imul(seed, 16777619) ^ letter.charCodeAt(0); },
    noise(x, y = 0) {
      const i = floor(x), j = floor(y), row = shuffled[j & 255] + i, next = shuffled[j + 1 & 255] + i;
      let u = x - i, v = y - j;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      return (lattice[row & 1023] * (1 - u) + lattice[row + 1 & 1023] * u) * (1 - v) + (lattice[next & 1023] * (1 - u) + lattice[next + 1 & 1023] * u) * v;
    },
  };
  for (const name of ['drawImage', 'getImageData', 'putImageData', 'createImageData', 'createPattern', 'isPointInPath', 'isPointInStroke']) {
    methods[name] = () => { throw new Error('Canvas: it has no drawImage, image data, createPattern or isPointIn. Draw shapes, and use c.layer() or c.mask() in place of a second canvas'); };
  }

  function record(draw, width, height) {
    if (c) throw new Error('Canvas: no Canvas inside a Canvas. Use c.layer()');
    buffer ??= new Uint8Array(MOST_CHARACTERS);
    pos = at = penX = penY = stackFloor = clips = 0; isBlank = true;
    moveEnd = -1; seed = 1; stack = []; dash = NO_DASH; setMatrix(IDENTITY);
    sent = { style: null, matrix: IDENTITY, alpha: 255, blend: 'source-over', filter: 'none', shadow: '', drop: 0 };
    c = Object.assign(Object.create(methods), DEFAULTS, { canvas: { width, height }, ornament: false });
    const unseeded = Math.random;
    Math.random = random;
    try { draw(c, width, height); checkLength(); } finally { c = null; Math.random = unseeded; }
    return take(0);
  }
  return { Path2D, record };
}
  const { Path2D, record } = makeRecorder();
  const MOST_TIMELINE_MS = 2000;
  // In a tree it is only its place in the timeline's list.
  class Drawing {
    constructor(fields) { this.fields = fields; }
    toJSON() { return this.index; }
  }
  let byKey, byOps, sent, unsent, spentMs;
  function beginTimeline() {
    byKey = new Map(); byOps = new Map(); sent = new Set(); spentMs = 0;
  }
  beginTimeline();
  function recorded(draw, width, height, withoutColor) {
    const began = now(), ops = record(draw, width, height), known = byOps.get(ops)?.fields;
    // A quiet draw starts in the past. Only entries still to come use up the time, so it reaches the present.
    if (renderContext()?.now > began) spentMs += now() - began;
    if (known?.width !== width || known.height !== height || known.withoutColor !== withoutColor) byOps.set(ops, new Drawing({ width, height, withoutColor, ops }));
    return byOps.get(ops);
  }
  globalThis.Path2D = Path2D;
  globalThis.Canvas = function (...args) {
    const node = makeNode(...args.filter(a => typeof a === 'object')), draw = args.find(a => typeof a === 'function');
    if (!draw) throw new Error('Canvas: it needs a function: Canvas({ label }, (c, w, h) => { ... })');
    const { key, withoutColor, ...given } = node.props, width = given.width ?? renderContext()?.width, height = given.height ?? renderContext()?.height;
    if (!(width >= 0 && width <= 2000 && height >= 0 && height <= 2000)) throw new Error('Canvas: width and height must be numbers from 0 to 2000. Only inside render() can they be left out');
    // A key saves painting the same art again for each entry, so it must name every value that `draw` reads, state and time too.
    const name = JSON.stringify([key, width, height, withoutColor, String(draw)]), known = byKey.get(name);
    // A key that 1 entry repeats, as in a loop, names no one drawing, so it is no longer used.
    const isUsable = key != null && (!known || (known.isUsable && known.context !== renderContext()));
    const drawing = isUsable && known ? known.drawing : recorded(draw, width, height, withoutColor);
    byKey.set(name, { drawing, isUsable, context: renderContext() });
    return { ...node, props: { ...given, width, height, drawing }, children: [] };
  };
  const drawingsIn = node => (node?.props?.drawing instanceof Drawing ? [node.props.drawing] : (node?.children ?? []).flatMap(drawingsIn));
  return {
    beginTimeline,
    // A timeline carries each drawing once, in the first entry that shows it.
    newDrawings(tree) {
      unsent = [...new Set(drawingsIn(tree))].filter(drawing => !sent.has(drawing));
      unsent.forEach((drawing, i) => { drawing.index = sent.size + i; });
      return unsent.length ? unsent.map(drawing => drawing.fields) : undefined;
    },
    keepEntry() { for (const drawing of unsent) sent.add(drawing); },
    isOutOfTime: () => spentMs > MOST_TIMELINE_MS,
  };
  // `Date.now` from before a quiet draw stops the clock.
}.bind(null, Date.now, globalThis.__host.measureText, globalThis.__host.svgPathCalls);

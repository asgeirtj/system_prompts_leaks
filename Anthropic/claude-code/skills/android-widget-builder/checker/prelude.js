(function () {
  'use strict';
  const host = globalThis.__host;
  // The objects that came as JSON: from a server, a connector, the storage or the state. Given to a view function, such an object sets no
  // parameter. A copy such as { ...item } is the code's own.
  const parsed = new WeakSet();
  const parse = JSON.parse, isObject = x => !!x && typeof x === 'object';
  JSON.parse = function (text, reviver) {
    const value = parse(text, reviver);
    for (const open = [value]; open.length;) {
      const x = open.pop();
      if (!isObject(x) || parsed.has(x)) continue;
      parsed.add(x);
      if (Array.isArray(x)) { for (const k of x) if (isObject(k)) open.push(k); } else for (const k in x) if (isObject(x[k])) open.push(x[k]);
    }
    return value;
  };

  const clone = x => JSON.parse(JSON.stringify(x === undefined ? {} : x));

  // What the functions below made. JSON can put nothing into these sets, so what a server sends cannot pass for a node, a Modifier or an action.
  const nodes = new WeakSet(), actions = new WeakSet(), chains = new WeakMap();
  const isNode = x => nodes.has(x);
  const isProps = x => isObject(x) && Object.getPrototypeOf(x) === Object.prototype && !nodes.has(x) && !actions.has(x);
  // A wrong name or type stops the render, as Kotlin would not compile it. A wrong value can come from live data, so it is only told, and a default stands in.
  const stop = text => { throw new TypeError(text); };
  const fault = (text, instead) => { host.log('fault: ' + text); return instead; };
  const list = text => text.split(' ');
  const strict = (what, members, call) => new Proxy(Object.freeze(Object.assign(call ?? {}, members)), {
    get: (t, k) => (k in t || typeof k === 'symbol' || k === 'toJSON' || k === 'then' ? t[k] : stop(what + ' has no ' + k + '. It has ' + Object.keys(members).join(', '))),
  });
  const named = (what, names) => strict(what, Object.fromEntries(list(names).map(k => [k, k])));
  const oneOf = (x, names, what) => (x == null || list(names).includes(x) ? x : stop(what + ' takes ' + names.replace(/ /g, ', ')));
  const num = (x, what, usual, least = -Infinity) => {
    if (x === undefined && usual !== undefined) return usual;
    const n = typeof x === 'string' && x.trim() ? Number(x) : x;
    if (typeof n === 'number' && n >= least && n < Infinity) return Math.round(n * 1e4) / 1e4;
    return typeof n === 'number' && !/\d *(dp|sp|px|%)$/.test(x) || x == null ? fault(what + ' needs a finite number' + (least > -Infinity ? ' from ' + least : ''), usual ?? 0) : stop(what + ' takes a plain number');
  };
  const opt = (x, what, least) => (x == null || x === Infinity ? null : num(x, what, undefined, least));
  // Kotlin's call: values in order, and then names in an object.
  const call = (what, names, args) => {
    const all = names ? list(names) : [], last = args[args.length - 1], byName = isProps(last) && !parsed.has(last), p = {};
    args.slice(0, byName ? -1 : args.length).forEach((x, i) => (i < all.length ? (p[all[i]] = x) : stop(what + ' takes ' + names)));
    if (byName) for (const k in last) all.includes(k) ? (p[k] = last[k]) : stop(what + ' has no parameter ' + k + '. It has ' + all.join(', '));
    return p;
  };
  for (const unit of ['dp', 'sp']) Object.defineProperty(Number.prototype, unit, { get() { return +this; } });

  class Value { constructor(wire) { this.wire = wire; Object.freeze(this); } toJSON() { return this.wire; } }
  class Shape extends Value {}
  class Brush extends Value {}
  class Line extends Value {}
  class Padding extends Value {}
  class Paint extends Value {
    copy(o) { return new Paint({ color: this.wire.color ?? this.wire, alpha: num(call('copy', 'alpha', [o]).alpha, 'alpha', 1, 0) }); }
  }
  for (const k of list('red green blue alpha luminance value')) Object.defineProperty(Paint.prototype, k, { get: () => stop('a color has no ' + k + ' here: the phone works it out at the paint') });
  class Offset { constructor(x, y) { this.x = num(x, 'Offset'); this.y = num(y, 'Offset'); } }
  class Size { constructor(w, h) { this.width = num(w, 'Size'); this.height = num(h, 'Size'); this.minDimension = Math.min(w, h); this.maxDimension = Math.max(w, h); } }
  const xy = (p, what) => (p == null ? null : p instanceof Offset ? [p.x, p.y] : p instanceof Size ? [p.width, p.height] : Array.isArray(p) ? [num(p[0], what), num(p[1], what)] : stop(what + ' takes Offset(x, y) or Size(width, height)'));

  const ON = { primary: 1, secondary: 1, tertiary: 1, error: 1, primaryContainer: 1, secondaryContainer: 1, tertiaryContainer: 1, errorContainer: 1, background: 1, surface: 1, surfaceVariant: 1 };
  const on = role => 'on' + role[0].toUpperCase() + role.slice(1), SURFACES = list('surfaceBright surfaceDim surfaceContainer surfaceContainerHigh surfaceContainerHighest surfaceContainerLow surfaceContainerLowest');
  const ROLES = [...Object.keys(ON), ...Object.keys(ON).map(on), ...SURFACES, ...list('inversePrimary inverseSurface inverseOnSurface outline outlineVariant scrim widgetBackground')];
  const color = (x, what, usual) => {
    if (x == null) return usual;
    if (x instanceof Paint) return x.wire;
    if (typeof x === 'string' && (/^#([0-9a-f]{3}){1,2}$/i.test(x) || ROLES.includes(x))) return x;
    if (isProps(x) && x.light && x.dark) return { light: color(x.light, what, 'contentColor'), dark: color(x.dark, what, 'contentColor') };
    if (isProps(x) && x.color) return { color: color(x.color, what, 'contentColor'), alpha: num(x.alpha, what, 1, 0) };
    return typeof x === 'number' || x instanceof Value ? stop(what + ' takes a color') : fault(what + ' takes "#RRGGBB", Color(0xAARRGGBB) or a role of MaterialTheme.colorScheme', usual);
  };
  const paint = (x, what, usual) => (x instanceof Brush ? x.wire : color(x, what, usual));
  const argb = (...a) => {
    if (typeof a[0] === 'string' && a.length === 1) return new Paint(color(a[0], 'Color', 'contentColor'));
    if (a.length !== 1 || typeof a[0] !== 'number' || (a[0] > 0 && a[0] <= 0xFFFFFF)) stop('Color takes 0xAARRGGBB, with FF first for a solid color, or "#RRGGBB". A clear one: Color("#RRGGBB").copy({ alpha: 0 })');
    const n = a[0] >>> 0, hex = '#' + (n & 0xFFFFFF).toString(16).padStart(6, '0');
    return new Paint(n >>> 24 === 255 ? hex : { color: hex, alpha: Math.round((n >>> 24) / 0.255) / 1000 });
  };
  const shape = (x, what, usual = 0) => (x == null ? usual : x instanceof Shape ? x.wire : stop(what + ' takes a shape, such as RoundedCornerShape(12)'));
  const padding = (what, a) => {
    if (a[0] instanceof Padding) return a[0].wire;
    if (a.length !== 1) stop(what + ' takes one number, or names: { horizontal, vertical } or { start, top, end, bottom }');
    const p = call(what, 'all horizontal vertical start top end bottom', a);
    return [p.start ?? p.horizontal, p.top ?? p.vertical, p.end ?? p.horizontal, p.bottom ?? p.vertical].map(x => num(x ?? p.all, what, 0, 0));
  };
  const gradient = (kind, names, place) => (...a) => {
    const p = call(kind + ' gradient', 'colors ' + names, a), stops = Array.isArray(p.colors) ? p.colors : stop('a gradient takes a list of colors, or of [stop, color]');
    const isPlaced = stops.every(Array.isArray);
    return new Brush({ [kind]: stops.map(s => color(isPlaced ? s[1] : s, 'gradient', 'contentColor')), at: isPlaced ? stops.map(s => num(s[0], 'stop')) : undefined, ...place(p) });
  };
  const shadow = o => { const p = call('Shadow', 'color offset blurRadius radius spread alpha', [o]), [x, y] = xy(p.offset, 'offset') ?? [0, 0], c = color(p.color, 'Shadow', '#000000');
    return new Value({ color: p.alpha == null ? c : { color: c, alpha: num(p.alpha, 'alpha') }, radius: num(p.radius ?? p.blurRadius, 'radius', 0, 0), x, y, spread: num(p.spread, 'spread', 0) }); };
  const border = (x, what) => (x instanceof Line && x.wire.paint ? x.wire : stop(what + ' takes BorderStroke(width, color)'));

  const TEXT = 'color fontSize fontWeight fontFamily textAlign', STYLE = TEXT + ' fontStyle letterSpacing lineHeight textDecoration fontFeatureSettings brush shadow';
  const styled = p => ({
    color: color(p.color, 'color'), brush: paint(p.brush, 'brush'), shadow: p.shadow == null ? undefined : p.shadow instanceof Value ? p.shadow.wire : stop('shadow takes Shadow({ color, offset, blurRadius })'),
    ...Object.fromEntries(list('fontSize fontWeight letterSpacing lineHeight').map(k => [k, opt(p[k], k) ?? undefined])),
    fontFamily: oneOf(p.fontFamily, 'Default Serif Monospace Condensed', 'fontFamily'), fontStyle: oneOf(p.fontStyle, 'Normal Italic', 'fontStyle'),
    textAlign: oneOf(p.textAlign, 'Start End Center Left Right', 'textAlign'), textDecoration: oneOf(p.textDecoration, 'None Underline LineThrough', 'textDecoration'),
    fontFeatureSettings: p.fontFeatureSettings == null ? undefined : String(p.fontFeatureSettings),
  });
  class Style {
    constructor(fields) { for (const k in fields) if (fields[k] !== undefined) this[k] = fields[k]; Object.freeze(this); }
    // A new size drops the old line height: the font's own fits better.
    copy(o) { const own = new Style(styled(call('TextStyle', STYLE, [o]))); return new Style({ ...this, lineHeight: own.fontSize ? undefined : this.lineHeight, ...own }); }
    merge(other) { return new Style({ ...this, ...other }); }
  }
  const style = x => (x == null || x instanceof Style ? x : stop('style takes TextStyle({ ... }) or MaterialTheme.typography.x'));
  const typography = strict('typography', Object.fromEntries(Object.entries({
    display: [57, 64, -0.2, 45, 52, 0, 36, 44, 0], headline: [32, 40, 0, 28, 36, 0, 24, 32, 0], title: [22, 28, 0, 16, 24, 0.2, 14, 20, 0.1],
    body: [16, 24, 0.5, 14, 20, 0.2, 12, 16, 0.4], label: [14, 20, 0.1, 12, 16, 0.5, 11, 16, 0.5],
  }).flatMap(([k, v]) => list('Large Medium Small').map((s, i) =>
    [k + s, new Style({ fontSize: v[3 * i], lineHeight: v[3 * i + 1], letterSpacing: v[3 * i + 2], fontWeight: k === 'label' || (k === 'title' && i) ? 500 : 400 })]))));

  const ACROSS = 'Start CenterHorizontally End', DOWN = 'Top CenterVertically Bottom', BOTH = 'TopStart TopCenter TopEnd CenterStart Center CenterEnd BottomStart BottomCenter BottomEnd';
  const SPREAD = ' Center SpaceBetween SpaceAround SpaceEvenly', ROLE = 'Button Checkbox Switch RadioButton';
  const isEnabled = p => p.enabled === undefined || !!p.enabled, listOf = (x, what) => (x == null ? [] : Array.isArray(x) ? x.slice(0, 2000) : fault(what + ' takes a list', []));
  const marked = a => (actions.add(Object.freeze(a)), a);
  const handler = (a, what) => (a == null ? null : actions.has(a) ? a : stop(what + ' takes action("name", args) or openUrl("https://...")'));
  const tap = (what, a, p, checked) => (a = handler(a, what)) && ['clickable', { ...a, enabled: isEnabled(p), checked, role: oneOf(p.role, ROLE, 'role') ?? (checked === undefined ? 'Button' : what === 'selectable' ? 'RadioButton' : 'Checkbox') }];
  const sized = (isHeld, w, h = w) => ['size', w, w, h, h, isHeld];
  const side = (what, isHeld, at) => x => (x === 'Min' && !at ? stop('width takes IntrinsicSize.Max') : x === 'Min' || x === 'Max' ? ['intrinsic', at ? 'height' : 'width'] : (x = num(x, what, undefined, 0), sized(isHeld, at ? null : x, at ? x : null)));
  const square = (what, isHeld) => (...a) => { const p = call(what, 'width height', a), w = num(p.width, what, undefined, 0); return sized(isHeld, w, num(p.height, what, w, 0)); };
  const fill = (kind, x, y) => (...a) => { const f = num(call(kind, 'fraction', a).fraction, 'fraction', 1, 0); return [kind, x ? f : null, y ? f : null]; };
  const hug = (names, usual) => (...a) => { const p = call('wrapContent', 'align unbounded', a); return ['wrap', oneOf(p.align, names, 'align') ?? usual, p.unbounded === true]; };
  const moved = isAbsolute => (...a) => { const p = call('offset', 'x y', a); return ['offset', num(p.x, 'x', 0), num(p.y, 'y', 0), isAbsolute]; };
  const range = (what, names, order) => (...a) => { const p = call(what, names, a); return ['size', ...order.map(k => opt(p[k], what, 0)), true]; };
  const said = o => { const text = call('semantics', 'contentDescription mergeDescendants', [o]).contentDescription; return text == null ? null : ['semantics', String(text)]; };
  const raised = (elevation, corners, tone = { color: '#000000', alpha: 0.25 }) => ['dropShadow', corners, tone, elevation, 0, elevation / 2, 0];
  const STEPS = {
    size: square('size', true), requiredSize: square('requiredSize', false), width: side('width', true, 0), height: side('height', true, 1),
    requiredWidth: side('requiredWidth', false, 0), requiredHeight: side('requiredHeight', false, 1), widthIn: range('widthIn', 'min max', ['min', 'max', 0, 0]),
    heightIn: range('heightIn', 'min max', [0, 0, 'min', 'max']), sizeIn: range('sizeIn', 'minWidth minHeight maxWidth maxHeight', list('minWidth maxWidth minHeight maxHeight')),
    defaultMinSize: (...a) => { const p = call('defaultMinSize', 'minWidth minHeight', a); return ['defaultMinSize', opt(p.minWidth, 'minWidth', 0), opt(p.minHeight, 'minHeight', 0)]; },
    fillMaxWidth: fill('fill', 1, 0), fillMaxHeight: fill('fill', 0, 1), fillMaxSize: fill('fill', 1, 1),
    fillParentMaxWidth: fill('fillParent', 1, 0), fillParentMaxHeight: fill('fillParent', 0, 1), fillParentMaxSize: fill('fillParent', 1, 1),
    wrapContentWidth: hug(ACROSS, 'CenterHorizontally'), wrapContentHeight: hug(DOWN, 'CenterVertically'), wrapContentSize: hug(BOTH, 'Center'),
    aspectRatio: (...a) => { const p = call('aspectRatio', 'ratio matchHeightConstraintsFirst', a); return ['aspectRatio', num(p.ratio, 'aspectRatio', undefined, 0.001) || 1, p.matchHeightConstraintsFirst === true]; },
    padding: (...a) => ['padding', ...padding('padding', a)], offset: moved(false), absoluteOffset: moved(true), minimumInteractiveComponentSize: () => ['minTouch'],
    background: (...a) => { const p = call('background', 'color shape brush', a), fill = paint(p.brush ?? p.color, 'background'); return fill && ['background', fill, shape(p.shape, 'background')]; },
    border(...a) {
      const p = a[0] instanceof Line ? { ...border(a[0], 'border'), shape: call('border', 'border shape', a).shape } : call('border', 'width color shape brush', a), line = p.paint ?? paint(p.brush ?? p.color, 'border');
      return line && ['border', num(p.width, 'border', undefined, 0), line, shape(p.shape, 'border')];
    },
    clip: x => ['clip', shape(x ?? 0, 'clip')],
    dropShadow: (corners, s) => (s = s instanceof Value && s.wire.color ? s.wire : stop('dropShadow takes a shape and Shadow({ radius, color, offset })'), ['dropShadow', shape(corners, 'dropShadow'), s.color, s.radius, s.x, s.y, s.spread]),
    alpha: x => ['alpha', num(x, 'alpha', undefined, 0)], rotate: x => ['rotate', num(x, 'rotate')], scale: (x, y = x) => ['scale', num(x, 'scale'), num(y, 'scale')], blur: x => ['blur', num(x, 'blur', undefined, 0)],
    clickable: (...a) => { const p = call('clickable', 'onClick enabled role onClickLabel', a); return tap('clickable', p.onClick, p); },
    toggleable: (...a) => { const p = call('toggleable', 'value onValueChange enabled role', a); return tap('toggleable', p.onValueChange, p, !!p.value); },
    selectable: (...a) => { const p = call('selectable', 'selected onClick enabled role', a); return tap('selectable', p.onClick, p, !!p.selected); },
    semantics: said, clearAndSetSemantics: said,
    weight: (...a) => { const p = call('weight', 'weight fill', a); return ['weight', num(p.weight, 'weight', undefined, 0), p.fill !== false]; },
    align: x => ['align', oneOf(x ?? '', ACROSS + ' ' + DOWN + ' ' + BOTH, 'align')], alignByBaseline: () => ['alignByBaseline'], matchParentSize: () => ['matchParentSize'],
  };
  const chainOf = x => chains.get(x) ?? stop('modifier takes Modifier....');
  const chain = steps => { const m = Object.create(Chain); chains.set(m, steps.filter(Boolean)); return Object.freeze(m); };
  const Chain = strict('Modifier', {
    ...Object.fromEntries(Object.entries(STEPS).map(([k, step]) => [k, function (...a) { return chain([...chainOf(this), step(...a)]); }])),
    shadow(...a) {
      const p = call('shadow', 'elevation shape clip ambientColor spotColor', a), e = num(p.elevation, 'elevation', undefined, 0), corners = shape(p.shape, 'shadow');
      return chain([...chainOf(this), e && raised(e, corners, color(p.spotColor, 'spotColor')), (p.clip ?? e > 0) && ['clip', corners]]);
    },
    then(other) { return chain([...chainOf(this), ...chainOf(other)]); },
  });

  const SCOPES = { weight: 'Row Column', alignByBaseline: 'Row', matchParentSize: 'Box' }, ALIGNS = { Row: DOWN, Column: ACROSS, Box: BOTH };
  const takesTaps = n => (n.props.modifier ?? []).some(s => s[0] === 'clickable') || n.children.some(takesTaps);
  function node(type, as, steps, props, children = [], text) {
    steps = steps.filter(Boolean);
    if (steps.filter(s => s[0] === 'clickable').length > 1) stop(as + ' takes one tap: onClick, or one clickable, toggleable or selectable');
    if (steps.length > 32) stop(as + ' has too long a Modifier');
    for (const kid of children) for (const [step, to] of kid.props.modifier ?? []) {
      if (SCOPES[step] && !SCOPES[step].includes(type)) stop(step + ' works in ' + SCOPES[step] + ', not in ' + as);
      if (step === 'align') oneOf(to, ALIGNS[type] ?? stop('align does not work in ' + as), 'align in ' + as);
    }
    const made = Object.freeze({ type, props: { ...props, as: as === type ? undefined : as, modifier: steps.length ? steps : undefined }, children, text });
    nodes.add(made);
    return made;
  }
  const withProps = (n, more) => { const made = Object.freeze({ ...n, props: { ...n.props, ...more } }); nodes.add(made); return made; };
  const flat = (kids, what) => kids.flat(Infinity).filter(k => isNode(k) || (k && k !== true && (parsed.has(k) ? fault(what + ': an object out of JSON or the state sets nothing') : stop(what + ' takes nodes as children. Words go in Text(...)'))));
  // Modifiers, parameters and children, in any order. [first] names the parameter that a bare text stands for.
  const make = (as, names, build, first) => (globalThis[as] = (...args) => {
    const p = {}, kids = [], steps = [];
    for (const a of args) {
      if (chains.has(a)) steps.push(...chains.get(a));
      else if (isProps(a) && !parsed.has(a)) Object.assign(p, call(as, 'modifier ' + names, [a]));
      else if (first && p[first] === undefined && (typeof a === 'string' || typeof a === 'function')) p[first] = a;
      else kids.push(a);
    }
    if (p.modifier != null) steps.push(...chainOf(p.modifier));
    return build(p, steps, as === 'Text' ? kids : flat(kids, as), as);
  });
  const leaf = (as, names, build, first) => make(as, names, (p, m, kids) => (kids.length ? stop(as + ' takes no children') : build(p, m, as)), first);
  const arranged = (x, ends, aligns, what) => (Array.isArray(x) && x[0] === 'spacedBy' ? (oneOf(x[2], aligns, 'spacedBy in ' + what), x) : oneOf(x, ends + SPREAD, what));
  const row = p => ({ horizontalArrangement: arranged(p.horizontalArrangement, 'Start End', ACROSS, 'horizontalArrangement'), verticalAlignment: oneOf(p.verticalAlignment, DOWN, 'verticalAlignment') });
  make('Row', 'horizontalArrangement verticalAlignment', (p, m, kids) => node('Row', 'Row', m, row(p), kids));
  make('Column', 'verticalArrangement horizontalAlignment', (p, m, kids) => node('Column', 'Column', m,
    { verticalArrangement: arranged(p.verticalArrangement, 'Top Bottom', DOWN, 'verticalArrangement'), horizontalAlignment: oneOf(p.horizontalAlignment, ACROSS, 'horizontalAlignment') }, kids));
  make('Box', 'contentAlignment propagateMinConstraints', (p, m, kids) => node('Box', 'Box', m, { contentAlignment: oneOf(p.contentAlignment, BOTH, 'contentAlignment'), propagateMinConstraints: p.propagateMinConstraints }, kids));
  leaf('Spacer', '', (p, m) => node('Box', 'Spacer', m, {}));
  for (const [as, at] of [['HorizontalDivider', 1], ['VerticalDivider', 0]]) leaf(as, 'thickness color', (p, m) => {
    const t = num(p.thickness, 'thickness', 1, 0);
    return node('Box', as, [...m, ['fill', at ? 1 : null, at ? null : 1], sized(true, at ? null : t, at ? t : null), ['background', color(p.color, as, 'outlineVariant'), 0]], {});
  });

  const handDown = (given, kids) => { const all = kids.map(k => withProps(k, { provides: [...given, ...(k.props.provides ?? [])] })); return all.length === 1 ? all[0] : all; };
  const scheme = o => Object.fromEntries(Object.entries(call('colorScheme', ROLES.join(' '), [o])).map(([k, v]) => [k, color(v, k)]));
  const theme = make('MaterialTheme', 'colorScheme typography', (p, m, kids) => handDown([{ colorScheme: p.colorScheme && scheme(p.colorScheme), fontFamily: p.typography?.wire?.fontFamily }], kids));
  make('ProvideTextStyle', 'value', (p, m, kids) => handDown([{ textStyle: style(p.value) }], kids));
  const provide = ProvideTextStyle, locals = (...a) => handDown(a.filter(x => x instanceof Value).map(x => x.wire), flat(a.filter(x => !(x instanceof Value)), 'CompositionLocalProvider'));
  // On an opaque color of the author's own: black or white, whichever reads, for day and for night. Null for all else.
  const inkOn = fill => {
    const tones = (c, mode) => (typeof c === 'string' ? [c] : c.light ? tones(c[mode], mode) : c.color ? (c.alpha < 1 ? [''] : tones(c.color, mode)) : (c.linear ?? c.radial ?? c.sweep ?? c.mesh).flatMap(x => tones(x, mode)));
    const glow = hex => [0.2126, 0.7152, 0.0722].reduce((sum, k, i) => { const v = parseInt(hex.length > 4 ? hex.substr(1 + 2 * i, 2) : hex[1 + i].repeat(2), 16) / 255; return sum + k * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);
    const [light, dark] = ['light', 'dark'].map(mode => { const all = tones(fill, mode); return all.length && all.every(c => c[0] === '#') && (all.reduce((sum, c) => sum + glow(c), 0) / all.length > 0.36 ? '#111111' : '#FFFFFF'); });
    return light && dark ? (light === dark ? light : { light, dark }) : null;
  };
  const contentOn = fill => (ON[fill] ? on(fill) : SURFACES.includes(fill) || fill === 'widgetBackground' ? 'onSurface' : fill === 'inverseSurface' ? 'inverseOnSurface' : inkOn(fill) ?? undefined);
  const shade = alpha => ({ color: 'contentColor', alpha }), CLEAR = { color: '#000000', alpha: 0 };
  const SHADES = { onSurface: 'contentColor', onBackground: 'contentColor', onSurfaceVariant: shade(0.72), outline: shade(0.5), outlineVariant: shade(0.2), ...Object.fromEntries(['surfaceVariant', ...SURFACES.slice(2)].map(k => [k, shade(0.16)])) };
  const plate = (as, p, m, fill, corners) => [...m, p.onClick && ['minTouch'], p.shadowElevation && raised(num(p.shadowElevation, 'shadowElevation', 0, 0), corners),
    p.border && ['border', border(p.border, as).width, p.border.wire.paint, corners], fill !== CLEAR && ['background', fill, corners], corners !== 0 && ['clip', corners], tap('onClick', p.onClick, p)];
  const surface = (type, as, p, m, kids, fill, corners, ink) =>
    node(type, as, plate(as, p, m, fill, corners), { propagateMinConstraints: type === 'Box' || undefined, provides: [{ contentColor: ink ?? contentOn(fill), isInner: true }, ...(inkOn(fill) ? [{ colorScheme: SHADES, isInner: true }] : [])] }, kids);
  make('Surface', 'color contentColor shape border shadowElevation onClick enabled', (p, m, kids, as) => surface('Box', as, p, m, kids, paint(p.color, as, 'surface'), shape(p.shape, as), color(p.contentColor, as)));
  const colorsOf = (what, names) => o => new Value(Object.fromEntries(Object.entries(call(what, names, [o ?? {}])).map(([k, v]) => [k, paint(v, k)])));
  const given = (p, as) => (p.colors == null ? {} : p.colors instanceof Value ? p.colors.wire : stop(as + ': colors takes ...Defaults....colors({ ... })'));
  make('Card', 'colors shape border onClick enabled', (p, m, kids, as) => surface('Column', as, p, m, kids, given(p, as).containerColor ?? 'surfaceContainerHighest', shape(p.shape, as, 12), given(p, as).contentColor));
  const PLATE = 'containerColor contentColor disabledContainerColor disabledContentColor';
  for (const [as, fill, ink, across] of [['Button', 'primary', 'onPrimary', 24], ['FilledTonalButton', 'secondaryContainer', 'onSecondaryContainer', 24], ['OutlinedButton', CLEAR, 'onSurfaceVariant', 24],
    ['TextButton', CLEAR, 'primary', 12], ['IconButton', CLEAR], ['FilledIconButton', 'primary', 'onPrimary'], ['FilledTonalIconButton', 'secondaryContainer', 'onSecondaryContainer']])
    make(as, 'onClick enabled colors shape' + (across ? ' border contentPadding' : ''), (p, m, kids) => {
      if (kids.some(takesTaps) || p.onClick === undefined) stop(as + ' takes onClick, and holds nothing else that takes a tap');
      const c = given(p, as), isOn = isEnabled(p), corners = shape(p.shape, as, '50%');
      const ground = isOn ? c.containerColor ?? fill : c.disabledContainerColor ?? (fill === CLEAR ? fill : shade(0.12));
      const content = isOn ? c.contentColor ?? (c.containerColor && contentOn(c.containerColor)) ?? ink : c.disabledContentColor ?? shade(0.38);
      const edge = { ...p, border: p.border ?? (as === 'OutlinedButton' ? BorderStroke(1, 'outlineVariant') : null) }, provides = [{ contentColor: content, textStyle: across && typography.labelLarge, isInner: true }];
      if (!across) return node('Box', as, plate(as, { ...p, onClick: null }, [...m, ['minTouch'], sized(true, 40)], ground, corners).concat([tap('onClick', p.onClick, p)]), { contentAlignment: 'Center', provides }, kids);
      return node('Row', as, [...plate(as, edge, m, ground, corners), ['defaultMinSize', 58, 40], ['padding', ...(p.contentPadding ? padding('contentPadding', [p.contentPadding]) : [across, 8, across, 8])]],
        { horizontalArrangement: 'Center', verticalAlignment: 'CenterVertically', provides }, kids);
    });
  const line = (width, cap = 'Butt') => ({ width, cap });
  for (const [as, state, onTap, w, h, draw] of [
    ['Checkbox', 'checked', 'onCheckedChange', 24, 24, (isOn, c) => (isOn ? [['rect', 2, 2, 20, 20, 2, c.checkedColor ?? 'primary', null, 1], ['path', [['M', 6, 12], ['L', 10, 16], ['L', 18, 8]], c.checkmarkColor ?? 'onPrimary', line(2, 'Square'), 1]]
      : [['rect', 3, 3, 18, 18, 1, c.uncheckedColor ?? 'onSurfaceVariant', line(2), 1]])],
    ['RadioButton', 'selected', 'onClick', 24, 24, (isOn, c) => [['circle', 12, 12, 9, isOn ? c.selectedColor ?? 'primary' : c.unselectedColor ?? 'onSurfaceVariant', line(2), 1], ...(isOn ? [['circle', 12, 12, 5, c.selectedColor ?? 'primary', null, 1]] : [])]],
    ['Switch', 'checked', 'onCheckedChange', 52, 32, (isOn, c) => (isOn ? [['rect', 0, 0, 52, 32, 16, c.checkedTrackColor ?? 'primary', null, 1], ['circle', 36, 16, 12, c.checkedThumbColor ?? 'onPrimary', null, 1]]
      : [['rect', 0, 0, 52, 32, 16, c.uncheckedTrackColor ?? 'surfaceContainerHighest', null, 1], ['rect', 1, 1, 50, 30, 15, c.uncheckedBorderColor ?? 'outline', line(2), 1], ['circle', 16, 16, 8, c.uncheckedThumbColor ?? 'outline', null, 1]])],
  ]) leaf(as, state + ' ' + onTap + ' enabled colors', (p, m) => node('Canvas', as,
    [...m, tap(onTap, p[onTap], { ...p, role: as }, !!p[state]), p[onTap] && ['size', 48, null, 48, null, true], ['wrap', 'Center', false], sized(false, w, h), !isEnabled(p) && ['alpha', 0.38]],
    { autoMirror: as === 'Switch' || undefined, ops: draw(!!p[state], given(p, as)) }));

  const when = (x, what) => { const t = x instanceof Date ? +x : typeof x === 'string' ? Date.parse(x) : x; return t >= 1e11 ? t : fault(what + ' takes milliseconds since 1970, a Date or an ISO text'); };
  make('Text', 'text style maxLines minLines overflow softWrap autoSize ' + STYLE.replace(' brush shadow', ''), (p, m, kids) => {
    const parts = [p.text, kids].flat(Infinity).filter(k => k != null && typeof k !== 'boolean');
    if (parts.some(k => typeof k !== 'string' && typeof k !== 'number')) parts.some(k => parsed.has(k)) ? fault('Text got an object out of JSON or the state') : stop('Text takes words and numbers');
    return node('Text', 'Text', m, { ...styled(p), style: style(p.style), maxLines: opt(p.maxLines, 'maxLines', 1) ?? undefined, minLines: opt(p.minLines, 'minLines', 1) ?? undefined, softWrap: p.softWrap,
      overflow: oneOf(p.overflow, 'Clip Ellipsis Visible', 'overflow'), autoSize: p.autoSize && (p.autoSize.wire?.autoSize ?? stop('autoSize takes TextAutoSize.StepBased({ minFontSize, maxFontSize })')) }, [], parts.filter(k => !isObject(k)).join(''));
  });
  leaf('Chronometer', 'base countDown style ' + TEXT, (p, m, as) => (p.fontFamily === 'Condensed' ? stop('Chronometer has no condensed face') : node(as, as, m, { ...styled(p), style: style(p.style), base: when(p.base, 'base'), countDown: p.countDown === true })));
  leaf('TextClock', 'format12Hour format24Hour timeZone style ' + TEXT, (p, m, as) => {
    if (p.fontFamily === 'Condensed') stop('TextClock has no condensed face');
    for (const k of ['format12Hour', 'format24Hour']) if (p[k] != null && !/^[hHmsaEdMy:.,/ -]{1,30}$/.test(p[k])) stop(k + ' takes h H m s a E d M y and : . , / - only, such as "h:mm a"');
    try { if (p.timeZone != null) p.timeZone = new Intl.DateTimeFormat('en', { timeZone: String(p.timeZone) }).resolvedOptions().timeZone.replace(/^[+-]/, 'GMT$&'); } catch (e) { p.timeZone = fault('timeZone takes a name such as "Europe/London"'); }
    return node(as, as, m, { ...styled(p), style: style(p.style), format12Hour: p.format12Hour, format24Hour: p.format24Hour, timeZone: p.timeZone });
  });
  const asText = x => (x == null ? undefined : String(x));
  leaf('Icon', 'name contentDescription tint bold', (p, m, as) => node(as, as, m, { name: typeof p.name === 'string' ? p.name : fault('Icon takes a name'), tint: color(p.tint, 'tint'), bold: p.bold, contentDescription: asText(p.contentDescription) }), 'name');
  leaf('Image', 'url contentDescription contentScale alignment', (p, m, as) => node(as, as, m, { url: /^https:\/\//i.test(p.url) ? String(p.url) : fault('Image takes an https address'),
    contentScale: oneOf(p.contentScale, 'Fit Crop FillBounds', 'contentScale'), alignment: oneOf(p.alignment, BOTH, 'alignment'), contentDescription: asText(p.contentDescription) }), 'url');
  for (const [as, circular] of [['LinearProgressIndicator', false], ['CircularProgressIndicator', true]]) leaf(as, 'progress during color trackColor' + (circular ? ' strokeWidth' : ''), (p, m) => {
    if (!('progress' in p) && !p.during) stop(as + ' takes progress, from 0 to 1, or during: [from, to]');
    return node('Progress', as, [...m, circular ? sized(true, 40) : sized(true, 240, 4)], { circular, progress: p.during ? undefined : num(typeof p.progress === 'function' ? p.progress() : p.progress, 'progress'),
      during: p.during && [when(p.during[0], 'during'), when(p.during[1], 'during')], color: paint(p.color, 'color'), trackColor: color(p.trackColor, 'trackColor'), strokeWidth: opt(p.strokeWidth, 'strokeWidth', 0) ?? undefined });
  });
  leaf('Chart', 'type data color smooth xAxis yAxis legend axisColor domain lineWidth fill mark split goal highlight barWidth barRadius', ({ type, modifier, ...p }, m, as) => node(as, as, m, { ...p, kind: oneOf(type, 'bar line area point', 'type'),
    color: paint(p.color, 'color'), axisColor: color(p.axisColor, 'axisColor'), data: Array.from(listOf(p.data, as), d => (isObject(d) && d.color != null ? { ...d, color: color(d.color, 'data') } : d)) }));
  leaf('Dots', 'data columns rows gap shape color empty today', ({ modifier, ...p }, m, as) => node(as, as, m, { ...p, shape: oneOf(p.shape, 'circle rounded square', 'shape'), color: color(p.color, 'color'), empty: color(p.empty, 'empty'),
    data: Array.from(listOf(p.data, as), d => (isObject(d) || (typeof d === 'string' && isNaN(d)) ? color(d, 'data', 1) : d)) }));

  const spanOf = (s, x) => (s = typeof s === 'function' ? s(x) : s, s == null || s === 'max' ? s : num(s, 'span', undefined, 1));
  const one = (made, key, span) => {
    const kids = flat([made === undefined ? stop('the function of items() or item() must return a node') : made], 'items');
    return kids.length ? withProps(kids.length > 1 ? Column(kids) : kids[0], { key: key == null ? undefined : String(key), span }) : null;
  };
  const each = (what, pass) => (all, ...a) => {
    const draw = a.pop(), p = call(what, 'key span', a), from = typeof all === 'number' ? Array.from({ length: Math.min(all, 1000) }, (_, i) => i) : Array.from(listOf(all, what));
    if (typeof draw !== 'function' || (p.key != null && typeof p.key !== 'function')) stop(what + ' takes a list, { key: x => x.id } and a function that returns a node');
    return from.map((x, i) => one(draw(...pass(x, i)), p.key?.(...pass(x, i)), spanOf(p.span, x)));
  };
  const gap = (x, what) => (x == null || x === 'Top' || x === 'Start' ? 0 : Array.isArray(x) && x[0] === 'spacedBy' && !x[2] ? x[1] : stop(what + ' of a lazy list takes Arrangement.spacedBy(n)'));
  const lazy = (p, m, kids, as, more) => {
    const keys = new Set();
    const rows = kids.map((k, i) => { const key = k.props.key; return key === undefined || !keys.has(key) ? (keys.add(key), k) : withProps(k, { key: fault(as + ': two items have the same key', key + '#' + i) }); });
    return node('LazyColumn', as, m, { spacing: gap(p.verticalArrangement, 'verticalArrangement'), contentPadding: p.contentPadding == null ? undefined : padding('contentPadding', [p.contentPadding]), ...more, dropped: Math.max(rows.length - 101, 0) }, rows.slice(0, 101));
  };
  make('LazyColumn', 'contentPadding verticalArrangement horizontalAlignment', (p, m, kids, as) => lazy(p, m, kids, as, { horizontalAlignment: oneOf(p.horizontalAlignment, ACROSS, 'horizontalAlignment') }));
  make('LazyVerticalGrid', 'columns contentPadding verticalArrangement horizontalArrangement', (p, m, kids, as) =>
    lazy(p, m, kids, as, { columns: p.columns?.wire?.columns ?? stop('columns takes GridCells.Fixed(n) or GridCells.Adaptive(minSize)'), columnSpacing: gap(p.horizontalArrangement, 'horizontalArrangement') }));

  class Rect {
    constructor(...a) {
      const p = call('Rect', 'left top right bottom offset size center radius', a), [x, y] = xy(p.center ?? p.offset ?? (a[0] instanceof Offset ? a[0] : null), 'Rect') ?? [], size = p.size ?? (a[1] instanceof Size ? a[1] : null);
      const [l, t, r, b] = p.center ? [x - p.radius, y - p.radius, x + p.radius, y + p.radius] : size ? [x, y, x + size.width, y + size.height] : [p.left, p.top, p.right, p.bottom];
      Object.assign(this, { left: num(l, 'Rect'), top: num(t, 'Rect'), right: num(r, 'Rect'), bottom: num(b, 'Rect') });
    }
  }
  const oval = r => (r instanceof Rect ? [(r.left + r.right) / 2, (r.top + r.bottom) / 2, (r.right - r.left) / 2, (r.bottom - r.top) / 2] : stop('this takes Rect(left, top, right, bottom)'));
  class Path {
    constructor(text, most = 200) { this.steps = []; this.x = this.y = this.x0 = this.y0 = 0; if (text != null) this.read(String(text), most); }
    add(kind, ...v) { v = v.map(n => num(n, 'Path')); this.steps.push([kind, ...v]); [this.x, this.y] = v.slice(-2); if (kind === 'M') [this.x0, this.y0] = v; return this; }
    moveTo(x, y) { return this.add('M', x, y); }
    lineTo(x, y) { return this.add('L', x, y); }
    quadraticTo(a, b, x, y) { return this.add('Q', a, b, x, y); }
    cubicTo(a, b, c, d, x, y) { return this.add('C', a, b, c, d, x, y); }
    relativeMoveTo(x, y) { return this.add('M', this.x + x, this.y + y); }
    relativeLineTo(x, y) { return this.add('L', this.x + x, this.y + y); }
    close() { this.steps.push(['Z']); [this.x, this.y] = [this.x0, this.y0]; return this; }
    arcTo(rect, start, sweep, forceMoveTo) {
      const [x, y, rx, ry] = oval(rect), at = a => [x + rx * Math.cos(a * Math.PI / 180), y + ry * Math.sin(a * Math.PI / 180)];
      if (forceMoveTo || !this.steps.length) this.moveTo(...at(start));
      this.add('A', x, y, rx, ry, start, sweep);
      [this.x, this.y] = at(start + sweep);
      return this;
    }
    addArc(rect, start, sweep) { return this.arcTo(rect, start, sweep, true); }
    addOval(rect) { return this.arcTo(rect, 0, 360, true).close(); }
    addRect(r) { oval(r); return this.moveTo(r.left, r.top).lineTo(r.right, r.top).lineTo(r.right, r.bottom).lineTo(r.left, r.bottom).close(); }
    addPath(other) { this.steps.push(...other.steps); return this; }
    read(text, most) {
      let last = '', cx, cy;
      if (/[^mlhvcsqtaz\d\s,.e+-]/i.test(text)) return fault('Path: this is no SVG path');
      for (const [, letter, rest] of text.matchAll(/([mlhvcsqtaz])([^mlhvcsqtaz]*)/gi)) {
        let k = letter.toUpperCase();
        const all = (rest.match(/[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/gi) ?? []).map(Number), n = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 }[k];
        if (n ? !all.length || all.length % n : all.length) return fault('Path: ' + letter + ' has the wrong count of numbers. Put a space between the flags of an arc');
        if (!n) this.close();
        for (let i = 0; n && i < all.length && this.steps.length <= most; i += n, last = k, k = k === 'M' ? 'L' : k) {
          const { x, y } = this, v = all.slice(i, i + n).map((a, j) => (letter < 'a' || (k === 'A' && j < 5) ? a : a + (k === 'V' || (k === 'A' ? j === 6 : j % 2) ? y : x)));
          const mirrored = kinds => (kinds.includes(last || ' ') ? [2 * x - cx, 2 * y - cy] : [x, y]);
          if (k === 'A') this.ellipse(...v);
          else this.add({ H: 'L', V: 'L', S: 'C', T: 'Q' }[k] ?? k, ...(k === 'H' ? [v[0], y] : k === 'V' ? [x, v[0]] : k === 'S' ? [...mirrored('CS'), ...v] : k === 'T' ? [...mirrored('QT'), ...v] : v));
          [cx, cy] = this.steps[this.steps.length - 1].slice(-4);
        }
        if (!n) last = '';
      }
    }
    // SVG's arc between two points, as curves of a quarter turn at most.
    ellipse(rx, ry, turn, isLarge, isClockwise, x, y) {
      const { sin, cos, sqrt, atan2, abs, max, PI } = Math, [s, c] = [sin(turn * PI / 180), cos(turn * PI / 180)], [dx, dy] = [(this.x - x) / 2, (this.y - y) / 2];
      if (!rx || !ry || (!dx && !dy)) return this.lineTo(x, y);
      const grow = max(1, sqrt(((c * dx + s * dy) / rx) ** 2 + ((c * dy - s * dx) / ry) ** 2)), [a, b] = [abs(rx) * grow, abs(ry) * grow], [u, v] = [(c * dx + s * dy) / a, (c * dy - s * dx) / b];
      const k = (!isLarge === !isClockwise ? -1 : 1) * sqrt(max(0, 1 / (u * u + v * v) - 1)), [mu, mv] = [k * v, -k * u], from = atan2(v - mv, u - mu);
      let sweep = atan2(-v - mv, -u - mu) - from;
      if (isClockwise ? sweep < 0 : sweep > 0) sweep += isClockwise ? 2 * PI : -2 * PI;
      const n = Math.ceil(abs(sweep) / (PI / 2) - 1e-9) || 1, t = 4 / 3 * Math.tan(sweep / n / 4), at = (p, q) => [x + dx + c * a * (p + mu) - s * b * (q + mv), y + dy + s * a * (p + mu) + c * b * (q + mv)].map(one => Math.round(one * 1e3) / 1e3);
      for (let i = 0; i < n; i++) { const [f, g] = [from + sweep * i / n, from + sweep * (i + 1) / n]; this.cubicTo(...at(cos(f) - t * sin(f), sin(f) + t * cos(f)), ...at(cos(g) + t * sin(g), sin(g) - t * cos(g)), ...at(cos(g), sin(g))); }
    }
  }
  const stepsOf = path => (path instanceof Path ? (path.steps.length > 200 ? fault('a Path holds 200 steps at most', path.steps.slice(0, 200)) : [...path.steps]) : stop('this takes Path("M0 0 L...") or Path().moveTo(...)'));
  const stroke = o => { const p = call('Stroke', 'width cap join pathEffect trimPathStart trimPathEnd', [o ?? {}]);
    return new Line({ width: num(p.width, 'width', 1, 0), cap: oneOf(p.cap, 'Butt Round Square', 'cap') ?? 'Butt', dash: p.pathEffect && (p.pathEffect.wire?.dash ?? stop('pathEffect takes PathEffect.dashPathEffect([on, off])')),
      trim: p.trimPathStart == null && p.trimPathEnd == null ? undefined : [num(p.trimPathStart, 'trimPathStart', 0), num(p.trimPathEnd, 'trimPathEnd', 1)] }); };
  const sizeIn = (p, m) => {
    let [w, h] = xy(p.viewport, 'viewport') ?? [];
    if (!p.viewport) for (const [step, a, b, c, d] of m) {
      if (step === 'size') [w, h] = [w ?? (a != null && a === b ? a : undefined), h ?? (c != null && c === d ? c : undefined)];
      if (step === 'padding') [w, h] = [w && w - a - c, h && h - b - d];
      if (step === 'aspectRatio') [w, h] = [w ?? (h && h * a), h ?? (w && w / a)];
    }
    return [w, h];
  };
  leaf('Canvas', 'viewport contentScale autoMirror contentDescription onDraw', (p, m, as) => {
    let [w, h] = sizeIn(p, m), ops = [], count = 0;
    const size = () => (w === undefined || h === undefined ? stop('this Canvas has no size yet: give it Modifier.size(w, h), from ctx.width and ctx.height, or a viewport: [w, h]') : new Size(Math.max(w, 0), Math.max(h, 0)));
    const put = op => { if (++count <= 400) ops.push(op); else if (count === 401) fault('a Canvas holds 400 draw calls at most'); };
    const draw = (kind, names, place) => (...a) => {
      const q = call(kind, names + ' alpha style brush', a), look = q.style == null || q.style === 'Fill' ? null : q.style instanceof Line ? q.style.wire : stop('style takes Fill or Stroke({ width })');
      const [op, own = look] = place(q), ink = paint(q.brush ?? q.color ?? stop(kind + ' takes a color or a brush'), kind);
      if (ink) put([...op, ink, own, num(q.alpha, 'alpha', 1, 0)]);
    };
    const boxOf = q => [...(xy(q.topLeft, 'topLeft') ?? [0, 0]), ...(xy(q.size, 'size') ?? [null, null])], pivot = x => xy(x, 'pivot') ?? [null, null];
    const inside = (kind, names, place) => (...a) => {
      const block = a.pop(), outer = ops, op = place(call(kind, names, a));
      if (typeof block !== 'function') stop(kind + ' takes a function last: d => { ... }');
      ops = [];
      try { block(scope); } finally { [op[op.length], ops] = [ops, outer]; }
      put(op);
    };
    const scope = new Proxy({
      get size() { return size(); }, get center() { return new Offset(size().width / 2, size().height / 2); },
      drawRect: draw('drawRect', 'color topLeft size', q => [['rect', ...boxOf(q), 0]]),
      drawRoundRect: draw('drawRoundRect', 'color topLeft size cornerRadius', q => [['rect', ...boxOf(q), num(q.cornerRadius, 'cornerRadius', 0, 0)]]),
      drawOval: draw('drawOval', 'color topLeft size', q => [['oval', ...boxOf(q)]]),
      drawCircle: draw('drawCircle', 'color radius center', q => [['circle', ...pivot(q.center), opt(q.radius, 'radius', 0)]]),
      drawArc: draw('drawArc', 'color startAngle sweepAngle useCenter topLeft size', q => [['arc', ...boxOf(q), num(q.startAngle, 'startAngle'), num(q.sweepAngle, 'sweepAngle'), q.useCenter === true]]),
      drawLine: draw('drawLine', 'color start end strokeWidth cap pathEffect', q => [['path', [['M', ...xy(q.start ?? 0, 'start')], ['L', ...xy(q.end ?? 0, 'end')]]], stroke({ width: q.strokeWidth, cap: q.cap, pathEffect: q.pathEffect }).wire]),
      drawPath: draw('drawPath', 'path color', q => [['path', stepsOf(q.path)]]),
      translate: inside('translate', 'left top', q => ['translate', num(q.left, 'left', 0), num(q.top, 'top', 0)]),
      rotate: inside('rotate', 'degrees pivot', q => ['rotate', num(q.degrees, 'degrees'), ...pivot(q.pivot)]),
      scale: inside('scale', 'scaleX scaleY pivot', q => { const isOne = typeof q.scaleY !== 'number'; return ['scale', num(q.scaleX, 'scale'), num(isOne ? q.scaleX : q.scaleY, 'scale'), ...pivot(q.pivot ?? (isOne ? q.scaleY : null))]; }),
      clipPath: inside('clipPath', 'path', q => ['clip', stepsOf(q.path)]),
      clipRect: inside('clipRect', 'left top right bottom', q => ['clip', new Path().addRect(new Rect(q.left ?? 0, q.top ?? 0, q.right ?? size().width, q.bottom ?? size().height)).steps]),
    }, { get: (t, k) => (k in t || typeof k === 'symbol' ? t[k] : stop('a Canvas has no ' + k + '. It has ' + Object.keys(t).join(', '))) });
    (typeof p.onDraw === 'function' ? p.onDraw : stop('Canvas takes a function: d => { d.drawCircle(...) }'))(scope);
    return node(as, as, [...m, said({ contentDescription: p.contentDescription })], { viewport: p.viewport && [w, h], contentScale: oneOf(p.contentScale, 'Fit FillBounds', 'contentScale'), autoMirror: p.autoMirror, ops });
  }, 'onDraw');

  // A Painting records the calls of HTML's Canvas 2D as text, which the app plays. Only a widget that paints sets it up.
  const record = host.paints && (() => {
    const [BEGIN, MOVE, LINE, QUAD, CUBIC, CLOSE, CIRCLE, RECT, FILL, FILL_EVEN_ODD, STROKE_UNDER, CLIP, CLIP_EVEN_ODD, SAVE, RESTORE, COLOR, LINEAR, RADIAL, CONIC,
      TRANSFORM, ALPHA, BLEND, PEN, SHADOW, BLUR, FONT, TEXT, LAYER, END_LAYER, SHADE, RESET, MARK, STROKE] = Array(33).keys();
    const BLENDS = list('source-over multiply screen overlay darken lighten color-dodge color-burn soft-light hard-light difference exclusion hue saturation color luminosity lighter source-atop destination-over destination-out destination-in source-in source-out destination-atop xor clear');
    const MOST = { draws: 8000, 'path segments': 90000, texts: 400, samples: 24000, layers: 8 };
    const TOO_DEEP = 'layers and masks go ' + MOST.layers + ' levels deep at most, and a mask takes 2';
    // Rough, in shares of the size: how wide its letters run where the phone has not told, the height of capitals, and of a line over and under the baseline.
    // A first number over 10 is the width of each letter, in hundredths.
    const FAMILIES = { 'sans-serif': [1, 0.71, 0.93, 0.24], 'sans-serif-condensed': [0.88, 0.71, 0.93, 0.24], serif: [1.03, 0.7, 0.99, 0.26], 'noto-serif': [1.12, 0.71, 1.07, 0.29], monospace: [60, 0.73, 1.02, 0.3],
      'serif-monospace': [61, 0.6, 0.83, 0.28], cursive: [0.87, 0.72, 0.92, 0.28], casual: [1.03, 0.73, 1.01, 0.5], 'sans-serif-smallcaps': [1.08, 0.7, 0.92, 0.26] };
    const WIDTHS = [[/[\p{M}\p{Cf}]/u, 0], [/[ il.,:;'!|·’]/, 0.25], [/[Ijtfr()[\]\-"/]/, 0.35], [/[mwMW@%—…]/, 0.85], [/[\u{1F000}-\u{1FAFF}]/u, 1.25], [/[\u2E80-\uFFEF]/, 1], [/\p{Lu}|[&+=€$£#]/u, 0.64], [/[^]/, 0.55]];
    const NAMED = { transparent: 0, ...Object.fromEntries(list('black000000 whiteffffff redff0000 green008000 blue0000ff yellowffff00 orangeffa500 purple800080 pinkffc0cb browna52a2a gray808080 grey808080 silverc0c0c0 goldffd700 navy000080 teal008080 maroon800000 olive808000 lime00ff00 cyan00ffff magentaff00ff ivoryfffff0 beigef5f5dc crimsondc143c').map(k => [k.slice(0, -6), 0xFF000000 + parseInt(k.slice(-6), 16)])) };
    const inks = new Map(), byte = x => (x > 0 ? (x < 1 ? Math.round(x * 255) : 255) : 0);
    const inkOf = text => {
      let argb = inks.get(text);
      if (argb !== undefined) return argb;
      const t = String(text).trim().toLowerCase(), hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(t)?.[1], [, kind, inner] = /^(rgb|hsl)a?\((.*)\)$/.exec(t) ?? [];
      if (hex) { const all = (hex.length < 5 ? hex.replace(/./g, '$&$&') : hex) + 'ff'; argb = parseInt(all.slice(6, 8) + all.slice(0, 6), 16); }
      else if (kind) {
        const v = inner.trim().split(/[\s,/]+/), share = (x, whole) => parseFloat(x) / (/%$/.test(x) ? 100 : whole);
        let [r, g, b] = kind === 'rgb' ? v.map(x => share(x, 255)) : [];
        if (kind === 'hsl') {
          const h = (parseFloat(v[0]) % 360 + 360) / 30, l = share(v[2], 100), a = share(v[1], 100) * Math.min(l, 1 - l);
          [r, g, b] = [0, 8, 4].map(n => { const k = (n + h) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); });
        }
        const alpha = v.length > 3 ? share(v[3], 1) : 1;
        if (!Number.isNaN(r + g + b + alpha)) argb = ((byte(alpha) * 256 + byte(r)) * 256 + byte(g)) * 256 + byte(b);
      } else argb = own(NAMED, t) ? NAMED[t] : undefined;
      if (argb === undefined) return fault('Painting: ' + t.slice(0, 40) + ' is not a color. Use #RRGGBB, rgb(), rgba(), hsl() or hsla()');
      if (inks.size < 5000) inks.set(text, argb);
      return argb;
    };
    class Gradient {
      constructor(op, place) { this.op = op; this.place = place; this.stops = []; }
      addColorStop(at, text) { const argb = inkOf(text); if (at >= 0 && at <= 1 && argb !== undefined && this.stops.length < 128) this.stops.push([at, argb]); }
    }
    const POINTS = [0, 1, 1, 2, 3, 0, 1, 2], SAME = [1, 0, 0, 1, 0, 0], TURN = 2 * Math.PI, finite = Number.isFinite;
    const isEven = m => Math.abs(m[0] * m[2] + m[1] * m[3]) + Math.abs(m[0] * m[0] + m[1] * m[1] - m[2] * m[2] - m[3] * m[3]) <= 1e-4 * (m[0] * m[0] + m[1] * m[1]);
    // Each step is an op and its numbers. Points are stored with m applied.
    class Outline {
      steps = []; m = SAME; x = NaN; y = NaN; x0 = NaN; y0 = NaN; isCut = false; moved = 0;
      add(x, y) { const m = this.m; this.steps.push(this.x = m[0] * x + m[2] * y + m[4], this.y = m[1] * x + m[3] * y + m[5]); }
      // A line or a curve starts at the last point, or else at its own first one.
      begin(op, x, y) {
        if (this.x !== this.x) this.moveTo(x, y);
        else if (this.isCut) this.steps.push(MOVE, this.x, this.y);
        this.steps.push(op);
        this.isCut = false;
      }
      moveTo(x, y) { if (finite(x + y)) { this.steps.push(MOVE); this.add(x, y); this.x0 = this.x; this.y0 = this.y; this.isCut = false; this.moved = this.steps.length; } }
      lineTo(x, y) { if (this.x !== this.x) this.moveTo(x, y); else if (finite(x + y)) { this.begin(LINE); this.add(x, y); } }
      quadraticCurveTo(a, b, x, y) { if (finite(a + b + x + y)) { this.begin(QUAD, a, b); this.add(a, b); this.add(x, y); } }
      bezierCurveTo(a, b, c, d, x, y) { if (finite(a + b + c + d + x + y)) { this.begin(CUBIC, a, b); this.add(a, b); this.add(c, d); this.add(x, y); } }
      closePath() { if (this.x === this.x && !this.isCut) { this.steps.push(CLOSE); this.x = this.x0; this.y = this.y0; this.isCut = true; } }
      rect(x, y, w, h) {
        if (!finite(x + y + w + h)) return;
        if (this.m[1] || this.m[2]) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); return this.closePath(); }
        this.steps.push(RECT); this.add(x, y); this.x0 = this.x; this.y0 = this.y; this.add(x + w, y + h);
        this.x = this.x0; this.y = this.y0; this.isCut = true;
      }
      roundRect(x, y, w, h, radii = 0) {
        const r = [radii].flat().map(k => (isObject(k) ? [k.x ?? 0, k.y ?? 0] : [k, k])), [p, q, s, t] = [r[0], r[1] ?? r[0], r[2] ?? r[0], r[3] ?? r[1] ?? r[0]];
        const [W, H, u, v] = [Math.abs(w), Math.abs(h), Math.sign(w), Math.sign(h)], k = Math.min(1, W / (p[0] + q[0]) || 1, W / (s[0] + t[0]) || 1, H / (p[1] + t[1]) || 1, H / (q[1] + s[1]) || 1);
        if (!finite(x + y + w + h + k) || r.flat().every(n => !n)) return this.rect(x, y, w, h);
        const turn = (cx, cy, [a, b], i, j) => { [a, b] = [a * k * u, b * k * v]; const [x0, y0, x1, y1] = i === j ? [cx, cy + j * b, cx + i * a, cy] : [cx + i * a, cy, cx, cy + j * b];
          if (!a || !b) return this.lineTo(cx, cy);
          this.lineTo(x0, y0); this.bezierCurveTo(x0 + (cx - x0) * 0.5523, y0 + (cy - y0) * 0.5523, x1 + (cx - x1) * 0.5523, y1 + (cy - y1) * 0.5523, x1, y1); };
        this.moveTo(x + p[0] * k * u, y);
        turn(x + w, y, q, -1, 1); turn(x + w, y + h, s, -1, -1); turn(x, y + h, t, 1, -1); turn(x, y, p, 1, 1);
        this.closePath();
      }
      arc(x, y, r, from, to, isBack) { this.ellipse(x, y, r, r, 0, from, to, isBack); }
      ellipse(x, y, rx, ry, tilt, from, to, isBack) {
        if (!finite(x + y + rx + ry + tilt + from + to)) return;
        if (rx < 0 || ry < 0) throw new RangeError('Painting: a radius is below 0');
        const m = this.m, way = isBack ? -1 : 1, asked = (to - from) * way, sweep = way * (asked >= TURN ? TURN : asked < -1e-6 ? TURN - (-asked % TURN) : Math.max(asked, 0));
        const ax = rx * Math.cos(tilt), ay = rx * Math.sin(tilt), bx = -ry * Math.sin(tilt), by = ry * Math.cos(tilt);
        let u = Math.cos(from), v = Math.sin(from);
        const sx = x + ax * u + bx * v, sy = y + ay * u + by * v, px = m[0] * sx + m[2] * sy + m[4], py = m[1] * sx + m[3] * sy + m[5], isAtStart = Math.abs(px - this.x) + Math.abs(py - this.y) < 0.02;
        // The app's circle starts at its right. It takes the place of a move to that point.
        const radius = rx * Math.hypot(m[0], m[1]), startsRight = Math.abs(px - (m[0] * x + m[2] * y + m[4]) - radius) < 0.001;
        if (Math.abs(sweep) > TURN - 1e-6 && rx === ry && isEven(m) && startsRight && (this.x !== this.x || (isAtStart && this.moved === this.steps.length))) {
          if (this.x === this.x) this.steps.length -= 3;
          this.steps.push(CIRCLE); this.add(x, y); this.steps.push(radius * way * Math.sign(m[0] * m[3] - m[1] * m[2]));
          this.x = this.x0 = px; this.y = this.y0 = py; this.isCut = true; this.moved = 0;
          return;
        }
        if (!isAtStart || this.isCut) this.lineTo(sx, sy);
        const n = Math.ceil(Math.abs(sweep) / (TURN / 4) - 1e-9), t = Math.tan(sweep / n / 4) * 4 / 3;
        for (let i = 1; i <= n; i++) {
          const p = Math.cos(from + sweep * i / n), q = Math.sin(from + sweep * i / n), a = u - t * v, b = v + t * u, c = p + t * q, d = q - t * p;
          this.bezierCurveTo(x + ax * a + bx * b, y + ay * a + by * b, x + ax * c + bx * d, y + ay * c + by * d, x + ax * p + bx * q, y + ay * p + by * q);
          u = p; v = q;
        }
      }
      arcTo(x1, y1, x2, y2, r) {
        if (!finite(x1 + y1 + x2 + y2 + r)) return;
        if (this.x !== this.x) return this.moveTo(x1, y1);
        const [a, b, c, d, e, f] = this.m, det = a * d - b * c, [dx, dy] = [this.x - e, this.y - f], [ux, uy, vx, vy] = [(d * dx - c * dy) / det - x1, (a * dy - b * dx) / det - y1, x2 - x1, y2 - y1];
        const [lu, lv, cross] = [Math.hypot(ux, uy), Math.hypot(vx, vy), ux * vy - uy * vx];
        if (!(r > 0 && Math.abs(cross) > 1e-6 * lu * lv)) return this.lineTo(x1, y1);
        const far = r * (lu * lv + ux * vx + uy * vy) / Math.abs(cross), side = cross > 0 ? 1 : -1, [cx, cy] = [x1 + ux / lu * far - side * uy / lu * r, y1 + uy / lu * far + side * ux / lu * r];
        this.arc(cx, cy, r, Math.atan2(y1 + uy / lu * far - cy, x1 + ux / lu * far - cx), Math.atan2(y1 + vy / lv * far - cy, x1 + vx / lv * far - cx), side > 0);
      }
      // Adds the steps of other, transformed by m.
      take(other, m) {
        const { steps } = other, before = this.m;
        this.m = m;
        for (let i = 0, end = steps.length; i < end;) {
          const op = steps[i++], x = steps[i], y = steps[i + 1];
          if (op === MOVE) this.moveTo(x, y);
          else if (op === CLOSE) this.closePath();
          else if (op === CIRCLE) { const r = steps[i + 2]; this.x = NaN; this.arc(x, y, Math.abs(r), 0, Math.sign(r) * TURN, r < 0); this.closePath(); i++; }
          else if (op === RECT) this.rect(x, y, steps[i + 2] - x, steps[i + 3] - y);
          else { this.begin(op, x, y); for (let k = 0; k < POINTS[op]; k++) this.add(steps[i + 2 * k], steps[i + 2 * k + 1]); }
          i += 2 * POINTS[op];
        }
        this.m = before;
      }
    }
    class Path2D extends Outline {
      constructor(from) {
        super();
        if (from instanceof Outline) this.take(from, SAME);
        else if (from != null) for (const [kind, ...v] of new Path(from, MOST['path segments']).steps) this[{ M: 'moveTo', L: 'lineTo', Q: 'quadraticCurveTo', C: 'bezierCurveTo', Z: 'closePath' }[kind]](...v);
      }
      addPath(other, m) { this.take(other, m ? [m.a, m.b, m.c, m.d, m.e, m.f] : SAME); }
    }
    globalThis.Path2D = Path2D;

    // room: how many characters it may take.
    return function (width, height, paints, room) {
      const atStart = () => ({ [ALPHA]: 255, [BLEND]: 'source-over', [SHADOW]: '0,0,0,0', [BLUR]: 0 });
      let end = 2, x = 0, y = 0, sent = atStart(), ownLayer = 0, floor = 0, seed = 1, held = 0, isOrnament = false;
      // What is written past its end is lost.
      const out = new Uint8Array(room + 100000);
      const left = { ...MOST }, told = {}, levels = [], layers = [], heard = [], words = [], path = new Outline();
      let s = { m: SAME, undo: [], fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, dash: [], lineDashOffset: 0, globalAlpha: 1, globalCompositeOperation: 'source-over',
        shadowColor: 'transparent', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, filter: 'none', font: '10px sans-serif', face: ['sans-serif', 400, 0, 10, 1], fontStretch: 'normal', letterSpacing: '0px', textAlign: 'start', textBaseline: 'alphabetic' };
      const tell = text => { told[text] ??= fault('Painting: ' + text, true); };
      const has = what => --left[what] >= 0 || tell('over ' + MOST[what] + ' ' + what + '. The rest is not drawn: use fewer');
      const fits = () => held + end <= room || tell('too much drawing for one picture. The rest is not drawn: use fewer points and samples');
      const numbers = (v, n, name) => (v.length >= n && v.slice(0, n).every(finite) ? v.slice(0, n) : stop(name + ' takes ' + n + ' numbers'));
      const digit = v => { out[end++] = v > 56 ? v + 36 : v + 35; };
      const whole = n => { for (; n >= 45; n = Math.floor(n / 45)) digit(45 + n % 45); digit(n); };
      const signed = n => { n = n > -1e9 ? (n < 1e9 ? Math.round(n) : 1e9) : n < 0 ? -1e9 : 0; whole(n < 0 ? -2 * n - 1 : 2 * n); };
      const fine = (...v) => { for (const n of v) signed(n * 1024); };
      const sixteenths = n => (n > -1e6 ? (n < 1e6 ? Math.round(n * 16) : 16e6) : -16e6);
      const point = (px, py) => { const u = sixteenths(px), v = sixteenths(py); whole(u < x ? 2 * (x - u) - 1 : 2 * (u - x)); whole(v < y ? 2 * (y - v) - 1 : 2 * (v - y)); x = u; y = v; };
      const letters = text => { whole(text.length); for (let i = 0; i < text.length; i++) whole(text.charCodeAt(i)); };
      const keep = (op, key, write) => { if (sent[op] !== key) { sent[op] = key; digit(op); write(); } };
      const reset = () => { digit(RESET); [x, y, sent] = [0, 0, atStart()]; };
      const blurOf = text => (text === 'none' ? 0 : /^blur\([\d.]+px\)$/.test(text) ? parseFloat(text.slice(5)) : fault('Painting: filter takes "none" or "blur(4px)"'));
      const shadowOf = o => (o.shadowBlur > 0 || o.shadowOffsetX || o.shadowOffsetY ? [inkOf(o.shadowColor) ?? 0, o.shadowBlur, o.shadowOffsetX, o.shadowOffsetY] : [0, 0, 0, 0]);
      const blends = name => { if (name !== 'source-over' && !layers.length) ownLayer = 1; };
      const matrix = () => keep(TRANSFORM, s.m.join(), () => s.m.forEach((n, i) => signed(n * (i < 4 ? 65536 : 1024))));
      const send = ({ steps }) => {
        digit(BEGIN);
        for (let i = 0; i < steps.length && has('path segments');) {
          const op = steps[i++];
          digit(op);
          for (let n = POINTS[op]; n--; i += 2) point(steps[i], steps[i + 1]);
          if (op === CIRCLE) signed(steps[i++] * 16);
        }
      };
      const look = () => {
        const [alpha, mode, shadow, blur] = [byte(s.globalAlpha), s.globalCompositeOperation, shadowOf(s), blurOf(s.filter)];
        blends(mode); keep(ALPHA, alpha, () => whole(alpha)); keep(BLEND, mode, () => letters(mode));
        keep(SHADOW, shadow.join(), () => { whole(shadow[0]); fine(...shadow.slice(1)); });
        keep(BLUR, blur, () => fine(blur));
      };
      const ink = style => {
        if (!(style instanceof Gradient)) { const argb = inkOf(style); return keep(COLOR, argb, () => whole(argb)); }
        matrix();
        if (sent[COLOR] === style && sent.stops === style.stops.length) return;
        [sent[COLOR], sent.stops] = [style, style.stops.length];
        digit(style.op); fine(...style.place); whole(style.stops.length);
        for (const [at, argb] of style.stops.sort((a, b) => a[0] - b[0])) { whole(Math.round(at * 8192)); whole(argb); }
      };
      const line = by => { const v = [s.lineWidth * by, s.miterLimit, s.lineDashOffset * by, ...s.dash.map(n => n * by)], cap = list('butt round square').indexOf(s.lineCap), join = list('miter round bevel').indexOf(s.lineJoin);
        keep(PEN, [cap, join, v].join(), () => { whole(cap); whole(join); fine(...v.slice(0, 3)); whole(s.dash.length); fine(...v.slice(3)); }); };
      // A layer tells the box around all that it holds, so that the phone makes it no larger.
      const reach = ([l, t, r, b], more, blur = blurOf(s.filter), [argb, wide, dx, dy] = shadowOf(s)) => {
        const box = layers.at(-1)?.box, by = more + 3 * blur + (argb >>> 24 ? 1.5 * wide + Math.max(Math.abs(dx), Math.abs(dy)) : 0) + 1;
        if (box) [box[0], box[1], box[2], box[3]] = [Math.min(box[0], l - by), Math.min(box[1], t - by), Math.max(box[2], r + by), Math.max(box[3], b + by)];
      };
      const around = ({ steps }, more) => {
        let [l, t, r, b] = [Infinity, Infinity, -Infinity, -Infinity];
        for (let i = 0; layers.length && i < steps.length;) {
          const op = steps[i++], wide = op === CIRCLE ? Math.abs(steps[i + 2]) : 0;
          for (let n = POINTS[op]; n--; i += 2) { l = Math.min(l, steps[i] - wide); r = Math.max(r, steps[i] + wide); t = Math.min(t, steps[i + 1] - wide); b = Math.max(b, steps[i + 1] + wide); }
          if (op === CIRCLE) i++;
        }
        reach([l, t, r, b], more);
      };
      const given = p => { if (!(p instanceof Outline)) return path; const under = new Outline(); under.take(p, s.m); return under; };
      const boxed = (...v) => { const p = new Outline(); p.m = s.m; p.rect(...v); return p; };
      const fill = (p, rule) => { if (p.steps.length && fits() && has('draws')) { look(); ink(s.fillStyle); send(p); digit(rule === 'evenodd' ? FILL_EVEN_ODD : FILL); around(p, 0); } };
      const stroke = p => {
        if (!p.steps.length || !fits() || !has('draws')) return;
        const isFlat = isEven(s.m);
        look(); ink(s.strokeStyle); line(isFlat ? Math.hypot(s.m[0], s.m[1]) : 1);
        if (!isFlat) matrix();
        send(p); digit(isFlat ? STROKE : STROKE_UNDER); around(p, s.lineWidth * Math.hypot(...s.m.slice(0, 4)) * (s.lineJoin === 'miter' ? s.miterLimit / 2 : 1));
      };
      const STRETCH = { 'ultra-condensed': 0.5, 'extra-condensed': 0.625, condensed: 0.75, 'semi-condensed': 0.875, normal: 1, 'semi-expanded': 1.125, expanded: 1.25, 'extra-expanded': 1.5, 'ultra-expanded': 2 };
      const faceOf = text => {
        const [, before, size, names] = /^\s*(.*?)([\d.]+)px(?:\/\S+)?\s+(.+)$/.exec(text) ?? [], words = list(before ?? '');
        return size > 0 ? [names.split(',').map(k => k.trim().replace(/["']/g, '').toLowerCase()).find(k => own(FAMILIES, k)) ?? 'sans-serif',
          words.includes('bold') ? 700 : +words.find(k => /^[1-9]00$/.test(k)) || 400, +words.some(k => k === 'italic' || k === 'oblique'), +size, STRETCH[words.find(k => k !== 'normal' && own(STRETCH, k))] ?? 1] : fault('Painting: font takes a form such as "italic 600 40px serif"');
      };
      const stretch = () => s.face[4] * (STRETCH[s.fontStretch] ?? parseFloat(s.fontStretch) / 100), spacing = () => parseFloat(s.letterSpacing) || 0;
      // For a screen reader. A text that is drawn again at about the same place (a shadow, an outline) counts once. Letters that are set side by side make a word.
      const hear = (text, tx, ty, size) => {
        if (isOrnament) return;
        const [a, b, c, d, e, f] = s.m, here = { text, x: a * tx + c * ty + e, y: b * tx + d * ty + f }, last = heard.at(-1), em = size * (a * a + b * b);
        const along = k => Math.abs((here.x - k.x) * a + (here.y - k.y) * b) / em, across = k => Math.abs((here.y - k.y) * a - (here.x - k.x) * b) / em;
        const isAgain = heard.some(k => k.text === text && along(k) + across(k) < (text.length > 1 ? 0.5 : 0.12));
        heard.push(here);
        if (isAgain) return;
        if (text.length === 1 && last?.text.length === 1 && along(last) < 1.3 && across(last) < 0.4) words[words.length - 1] += text; else words.push(text);
      };
      const write = (isLine, text, tx, ty, most = 1e6) => {
        text = String(text).replace(/[\t-\r]/g, ' ').slice(0, 200);
        if (!text || !finite(tx + ty) || !(most > 0) || !fits() || !has('texts') || !has('draws')) return;
        const [family, weight, isItalic, size] = s.face;
        look(); ink(isLine ? s.strokeStyle : s.fillStyle); matrix();
        if (isLine) line(1);
        keep(FONT, [s.face, stretch(), spacing()].join(), () => { letters(family); whole(weight); whole(isItalic); fine(size, stretch(), spacing()); });
        digit(TEXT); whole(isLine); fine(tx, ty); whole({ center: 1, right: 2, end: 2 }[s.textAlign] ?? 0); whole(list('alphabetic top middle bottom hanging ideographic').indexOf(s.textBaseline));
        fine(most < 1e6 ? most : 0); letters(text); hear(text, tx, ty, size);
        if (layers.length) { const wide = 1.3 * calls.measureText(text).width + size; around(boxed(tx - wide, ty - 2 * size, 2 * wide, 4 * size), isLine * s.lineWidth * 5 * Math.hypot(...s.m.slice(0, 4))); }
      };
      const open = (alpha, mode, blur = 0, shadow = [0, 0, 0, 0]) => {
        blends(mode); digit(LAYER); whole(byte(alpha)); letters(mode); fine(blur); whole(shadow[0]); fine(...shadow.slice(1));
        layers.push({ at: end, box: [Infinity, Infinity, -Infinity, -Infinity], blur, shadow });
        end += 20;
      };
      // The box takes the room that was left for it: 5 digits for each side.
      const close = () => {
        const { at, box, blur, shadow } = layers.pop(), after = end;
        end = at;
        for (let n of box) { n = Math.round(Math.max(-9e4, Math.min(9e4, n)) * 1024); n = n < 0 ? -2 * n - 1 : 2 * n; for (let more = 4; more >= 0; more--, n = Math.floor(n / 45)) digit(n % 45 + (more ? 45 : 0)); }
        end = after;
        digit(END_LAYER);
        return [box, 0, blur, shadow];
      };
      const save = () => { levels.push(s); s = { ...s, undo: [] }; };
      const restore = () => {
        for (const mask of s.undo.reverse()) {
          if (!mask) { digit(RESTORE); continue; }
          if (end + mask.length <= out.length) out.set(mask, end);
          end += mask.length; held -= mask.length;
          reach(...close()); reset();
        }
        path.m = (s = levels.pop()).m;
      };
      // What fn leaves open ends with it, and it can't end what was open before.
      const apart = fn => {
        const before = floor;
        save();
        Object.assign(s, { globalAlpha: 1, globalCompositeOperation: 'source-over', shadowColor: 'transparent', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, filter: 'none' });
        floor = levels.length;
        try { fn(c); } finally { while (levels.length >= floor) restore(); floor = before; }
      };
      const moved = (a, b, c, d, e, f) => { const m = s.m; if (finite(a + b + c + d + e + f)) path.m = s.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; };
      const mark = (kind, box = [0, 0, 0, 0], text = '') => { if (fits()) { if (kind === 0) matrix(); digit(MARK); whole(kind); fine(...box); letters(text); } };
      const grid = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 2147483648 - 1; };
      const calls = {
        canvas: { width, height }, save, restore() { if (levels.length > floor) restore(); },
        translate: (e, f) => moved(1, 0, 0, 1, e, f), scale: (a, d) => moved(a, 0, 0, d, 0, 0), rotate: r => moved(Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0), transform: moved,
        getTransform() { const [a, b, c, d, e, f] = s.m; return { a, b, c, d, e, f }; },
        beginPath() { Object.assign(path, { steps: [], x: NaN, y: NaN, isCut: false, moved: 0 }); },
        ...Object.fromEntries(list('moveTo lineTo quadraticCurveTo bezierCurveTo closePath rect roundRect arc ellipse arcTo').map(k => [k, path[k].bind(path)])),
        fill: (a, b) => fill(given(a), b ?? a), stroke: a => stroke(given(a)),
        clip(a, b) { if (!fits() || !has('draws')) return; if (s.undo.at(-1) !== null) { s.undo.push(null); digit(SAVE); } send(given(a)); digit((b ?? a) === 'evenodd' ? CLIP_EVEN_ODD : CLIP); },
        fillRect: (...v) => fill(boxed(...v)), strokeRect: (...v) => stroke(boxed(...v)), clearRect: (...v) => apart(() => { s.fillStyle = '#000'; s.globalCompositeOperation = 'clear'; fill(boxed(...v)); }),
        createLinearGradient: (...v) => new Gradient(LINEAR, numbers(v, 4, 'createLinearGradient')), createRadialGradient: (...v) => new Gradient(RADIAL, numbers(v, 6, 'createRadialGradient')),
        createConicGradient: (angle, cx, cy) => new Gradient(CONIC, numbers([cx, cy, angle % TURN], 3, 'createConicGradient')),
        setLineDash(v) { if (v.every(n => n >= 0 && n < Infinity)) s.dash = (v.length % 2 ? [...v, ...v] : [...v]).slice(0, 16); }, getLineDash: () => [...s.dash],
        fillText: (...v) => write(0, ...v), strokeText: (...v) => write(1, ...v),
        measureText(text) {
          const [family, weight, isItalic, size] = s.face, [by, cap, up, down] = FAMILIES[family], share = Math.max(-1, Math.min(1.7, (weight - 400) / 300));
          const [light, bold] = host.widths?.[family === 'serif' ? 'serif ' + (size < 20 ? 16 : size < 28 ? 28 : 48) : family]?.slice(2 * isItalic) ?? [], at = (row, k) => row.charCodeAt(k) - (row.charCodeAt(k) > 92 ? 36 : 35);
          let sum = 0;
          for (const letter of String(text).slice(0, 200).replace(/[À-ɏ]/g, k => k.normalize('NFD')[0])) {
            const k = letter.charCodeAt(0) - 32, isKnown = bold && k >= 0 && k < 95, usual = isKnown || WIDTHS.find(([of]) => of.test(letter))[1];
            if (usual) sum += (isKnown ? (at(light, k) + (at(bold, k) - at(light, k)) * share) / 64 : by > 10 && usual < 1 ? by / 100 : usual * (by > 10 ? 1 : by)) * size * stretch() + spacing();
          }
          const before = sum * ({ center: 0.5, right: 1, end: 1 }[s.textAlign] ?? 0), em = up + down;
          const drop = size * { alphabetic: 0, top: up / em, hanging: 0.8 * up, middle: (up - down) / em / 2, bottom: -down / em, ideographic: -down }[s.textBaseline];
          return { width: sum, actualBoundingBoxLeft: before, actualBoundingBoxRight: sum - before, actualBoundingBoxAscent: cap * size - drop, actualBoundingBoxDescent: (/[gjpqy,;Q]/.test(text) ? 0.2 * size : 0) + drop, fontBoundingBoxAscent: up * size - drop, fontBoundingBoxDescent: down * size + drop };
        },
        layer(o, fn) {
          if (typeof o === 'function') [o, fn] = [{}, o];
          const p = { ...s, ...call('layer', 'filter globalAlpha globalCompositeOperation shadowColor shadowBlur shadowOffsetX shadowOffsetY', [o]) };
          if (layers.length >= MOST.layers) { tell(TOO_DEEP); return apart(fn); }
          open(p.globalAlpha, oneOf(p.globalCompositeOperation, BLENDS.join(' '), 'globalCompositeOperation'), blurOf(p.filter) ?? 0, shadowOf(p));
          try { apart(fn); } finally { reach(...close()); }
        },
        mask(fn, o) {
          if (layers.length + 2 > MOST.layers) return tell(TOO_DEEP);
          open(1, 'source-over');
          const from = end;
          open(1, o?.invert ? 'destination-out' : 'destination-in');
          // It waits for restore(), and adds nothing to the box of what it masks.
          try { reset(); apart(fn); } finally { close(); s.undo.push(out.slice(from, end)); held += end - from; end = from; reset(); }
        },
        shade(sx, sy, w, h, colorAt, samples = 12000) {
          const most = Math.min(samples, left.samples);
          if (most < samples) tell('shade() has ' + MOST.samples + ' samples in all, and a call got fewer than it asked for. Ask for fewer');
          if (!(most >= 1 && w > 0 && h > 0) || !finite(sx + sy + w + h) || !fits() || !has('draws')) return;
          const columns = Math.max(1, Math.floor(Math.min(Math.sqrt(most * w / h), most))), rows = Math.max(1, Math.floor(Math.min(Math.sqrt(most * h / w), most)));
          left.samples -= columns * rows;
          const all = new Uint32Array(columns * rows);
          let isClear = 0;
          for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
            const p = colorAt(sx + (i + 0.5) * w / columns, sy + (j + 0.5) * h / rows), alpha = byte(p[3] ?? 1);
            if (alpha < 255) isClear = 1;
            all[j * columns + i] = alpha << 24 | byte(p[0]) << 16 | byte(p[1]) << 8 | byte(p[2]);
          }
          look(); matrix(); around(boxed(sx, sy, w, h), 0); digit(SHADE); fine(sx, sy, w, h); whole(columns); whole(rows); whole(isClear);
          for (let i = 0; i < all.length; i++) for (let k = 4 + isClear, n = isClear ? all[i] : all[i] & 0xFFFFFF; k--; n = Math.floor(n / 90)) digit(n % 90);
        },
        seed(n) { seed = n >>> 0; }, random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (grid(seed, 1) + 1) / 2; },
        noise(nx, ny = 0) {
          const i = Math.floor(nx), j = Math.floor(ny), p = nx - i, q = ny - j, u = p * p * (3 - 2 * p), a = grid(i, j), b = grid(i, j + 1), top = a + (grid(i + 1, j) - a) * u;
          return top + (b + (grid(i + 1, j + 1) - b) * u - top) * q * q * (3 - 2 * q);
        },
        lettering(text, ...box) { mark(0, numbers(box, 4, 'after its text, lettering'), text = String(text).slice(0, 80)); hear(text, box[0], box[1], box[3]); },
      };
      // A bad number is ignored, a bad color, font or filter is a fault, and a bad keyword throws.
      const takes = {
        ...Object.fromEntries(list('fillStyle strokeStyle shadowColor').map(k => [k, v => (v instanceof Gradient && k !== 'shadowColor') || inkOf(v) !== undefined])),
        lineWidth: v => v > 0 && v < Infinity, miterLimit: v => v > 0 && v < Infinity, globalAlpha: v => v >= 0 && v <= 1, shadowBlur: v => v >= 0 && v < Infinity,
        lineDashOffset: finite, shadowOffsetX: finite, shadowOffsetY: finite, filter: v => blurOf(v) !== undefined, letterSpacing: v => finite(parseFloat(v)), fontStretch: v => own(STRETCH, v) || parseFloat(v) > 0,
        lineCap: v => oneOf(v, 'butt round square', 'lineCap'), lineJoin: v => oneOf(v, 'miter round bevel', 'lineJoin'), globalCompositeOperation: v => oneOf(v, BLENDS.join(' '), 'globalCompositeOperation'),
        textAlign: v => oneOf(v, 'start left center right end', 'textAlign'), textBaseline: v => oneOf(v, 'alphabetic top middle bottom hanging ideographic', 'textBaseline'),
        font: v => { const face = v === s.font ? s.face : faceOf(String(v)); return face && (s.face = face); },
      };
      const c = Object.create(new Proxy({}, { get: (t, k) => (k in t || typeof k === 'symbol' ? t[k] : stop('a Painting has no ' + k + '. It has ' + [...Object.keys(calls), ...Object.keys(takes), 'ornament'].join(', '))), set: () => true }), {
        ...Object.getOwnPropertyDescriptors(calls), ornament: { get: () => isOrnament, set: v => mark((isOrnament = !!v) ? 1 : 2) },
        ...Object.fromEntries(Object.entries(takes).map(([k, fitting]) => [k, { get: () => s[k], set(v) { if (fitting(v)) s[k] = v; } }])),
      });
      apart(() => paints(c, width, height));
      out.set([36, 35 + ownLayer]);
      let text = '';
      for (let i = 0; i < Math.min(end, out.length); i += 8000) text += String.fromCharCode.apply(null, out.subarray(i, Math.min(i + 8000, end)));
      return new Recording(text, words.join(', ').trim() || undefined);
    };
  })();
  // In a timeline, a recording goes once. After that its number stands for it.
  const keyed = new Map(), numbered = new Map(), delivered = new Map(), keysInTree = new Set();
  let isDelivery = false, roomInTree = 0;
  const numberIn = (known, text) => known.get(text) ?? (known.set(text, known.size), isDelivery ? text : known.size - 1);
  class Recording { constructor(text, words) { this.text = text; this.words = words; } toJSON() { return numberIn(isDelivery ? delivered : numbered, this.text); } }
  leaf('Painting', 'viewport key contentDescription onDraw', (p, m, as) => {
    const [w, h] = sizeIn(p, m);
    if (!record) stop('Painting: add "painted": true and "harness": "2.7" to widget.json');
    if (!(w > 0 && h > 0)) stop('this Painting has no size: give it Modifier.size(w, h), from ctx.width and ctx.height');
    if (typeof p.onDraw !== 'function') stop('Painting takes a function: (c, w, h) => { c.fillRect(...) }');
    // A key saves the work for later entries. One that a tree repeats can stand for other data, so it stops counting.
    const key = p.key == null ? null : JSON.stringify([w, h, p.key, String(p.onDraw)]), isNew = key !== null && !keysInTree.has(key);
    const ops = (isNew && keyed.get(key)) || record(w, h, p.onDraw, Math.max(roomInTree, 0));
    if (key !== null) { keyed.set(key, isNew && keyed.get(key) !== false && ops); keysInTree.add(key); }
    roomInTree -= ops.text.length;
    return node(as, as, [...m, said({ contentDescription: p.contentDescription ?? (m.some(step => step[0] === 'semantics') ? null : ops.words) })], { size: [w, h], ops });
  }, 'onDraw');

  const corner = (x, isShare) => (isShare ? num(x, 'percent', 0, 0) + '%' : num(x, 'corner', 0, 0));
  const colors = (what, names) => strict(what, Object.fromEntries(list(names).map(k => [k, colorsOf(k, PLATE)])));
  Object.assign(globalThis, {
    Modifier: chain([]), action(name, args) {
      if (typeof name !== 'string') stop('action takes the name of a function of widget.actions');
      if (args != null && (!isObject(args) || Array.isArray(args))) stop('the args of an action are an object, such as { id }');
      if (args != null && JSON.stringify(args).length > 1000) fault('action: args hold 1 KB at most. Send an id');
      return marked({ action: name, args: args == null ? undefined : clone(args) });
    },
    openUrl: url => (url == null ? null : marked({ url: /^https:\/\//i.test(url) ? String(url) : fault('openUrl takes an https address', String(url)) })),
    Alignment: named('Alignment', ACROSS + ' ' + DOWN + ' ' + BOTH),
    Arrangement: strict('Arrangement', { ...named('', 'Start End Top Bottom' + SPREAD), spacedBy: (n, align) => ['spacedBy', num(n, 'spacedBy'), align ?? null] }),
    IntrinsicSize: named('IntrinsicSize', 'Min Max'), Role: named('Role', ROLE), TextOverflow: named('TextOverflow', 'Clip Ellipsis Visible'), TextAlign: named('TextAlign', 'Start End Center Left Right'),
    TextDecoration: named('TextDecoration', 'None Underline LineThrough'), FontStyle: named('FontStyle', 'Normal Italic'), ContentScale: named('ContentScale', 'Fit Crop FillBounds'),
    FontFamily: strict('FontFamily', { ...named('', 'Default Serif Monospace Condensed'), SansSerif: 'Default' }), LayoutDirection: named('LayoutDirection', 'Ltr Rtl'),
    FontWeight: strict('FontWeight', Object.fromEntries(list('Thin ExtraLight Light Normal Medium SemiBold Bold ExtraBold Black').flatMap((k, i) => [[k, 100 * i + 100], ['W' + (100 * i + 100), 100 * i + 100]]))),
    StrokeCap: named('StrokeCap', 'Butt Round Square'), StrokeJoin: named('StrokeJoin', 'Miter Round Bevel'), Fill: 'Fill', Stroke: stroke,
    PathEffect: strict('PathEffect', { dashPathEffect: on => new Value({ dash: Array.from(listOf(on, 'dashPathEffect'), n => num(n, 'dash', undefined, 0)) }) }),
    TextAutoSize: strict('TextAutoSize', { StepBased: o => { const p = call('StepBased', 'minFontSize maxFontSize stepSize', [o ?? {}]); return new Value({ autoSize: [num(p.minFontSize, 'minFontSize', 12, 0), num(p.maxFontSize, 'maxFontSize', 112, 0)] }); } }),
    TextStyle: o => new Style(styled(call('TextStyle', STYLE, [o ?? {}]))), Shadow: shadow,
    Typography: o => new Value({ fontFamily: oneOf(call('Typography', 'fontFamily', [o]).fontFamily, 'Default Serif Monospace Condensed', 'fontFamily') }),
    ProvideTextStyle: (...a) => provide(...a.map(x => (x instanceof Style ? { value: x } : x))), CompositionLocalProvider: locals,
    LocalContentColor: strict('LocalContentColor', { current: new Paint('contentColor'), provides: c => new Value({ contentColor: color(c, 'provides') }) }),
    LocalLayoutDirection: strict('LocalLayoutDirection', { provides: d => new Value({ layoutDirection: oneOf(d, 'Ltr Rtl', 'provides') }) }),
    MaterialTheme: strict('MaterialTheme', {
      colorScheme: strict('colorScheme', Object.fromEntries(ROLES.map(k => [k, new Paint(k)]))), typography,
      shapes: strict('shapes', { extraSmall: new Shape(4), small: new Shape(8), medium: new Shape(12), large: new Shape(16), extraLarge: new Shape(28) }),
    }, (...a) => theme(...a)),
    Color: strict('Color', { Transparent: new Paint(CLEAR), Unspecified: undefined, ...Object.fromEntries(Object.entries({ Black: '000000', DarkGray: '444444', Gray: '888888', LightGray: 'CCCCCC', White: 'FFFFFF',
      Red: 'FF0000', Green: '00FF00', Blue: '0000FF', Yellow: 'FFFF00', Cyan: '00FFFF', Magenta: 'FF00FF' }).map(([k, v]) => [k, new Paint('#' + v)])) }, argb),
    ColorProvider: (...a) => { const p = call('ColorProvider', 'day night', a); return new Paint({ light: color(p.day ?? 0, 'day', 'contentColor'), dark: color(p.night ?? 0, 'night', 'contentColor') }); },
    Brush: strict('Brush', {
      verticalGradient: gradient('linear', 'startY endY', p => ({ from: [0, num(p.startY, 'startY', 0)], to: [0, opt(p.endY, 'endY')] })),
      horizontalGradient: gradient('linear', 'startX endX', p => ({ from: [num(p.startX, 'startX', 0), 0], to: [opt(p.endX, 'endX'), 0] })),
      linearGradient: gradient('linear', 'start end', p => ({ from: xy(p.start, 'start') ?? [0, 0], to: xy(p.end, 'end') ?? [null, null] })),
      radialGradient: gradient('radial', 'center radius', p => ({ center: xy(p.center, 'center'), radius: opt(p.radius, 'radius', 0) })),
      sweepGradient: gradient('sweep', 'center', p => ({ center: xy(p.center, 'center') })),
      meshGradient: gradient('mesh', '', p => ([4, 6, 9].includes(p.colors.length) ? {} : stop('meshGradient takes 4, 6 or 9 colors'))),
    }),
    RectangleShape: new Shape(0), CircleShape: new Shape('50%'), WidgetCornerShape: new Shape('widget'),
    RoundedCornerShape(...a) {
      const p = call('RoundedCornerShape', 'topStart topEnd bottomEnd bottomStart size percent', a);
      return new Shape(p.percent != null ? corner(p.percent, true) : p.size != null || !isProps(a[0]) && a.length === 1 ? corner(p.size ?? a[0]) : [p.topStart, p.topEnd, p.bottomEnd, p.bottomStart].map(x => corner(x)));
    },
    BorderStroke: (width, c) => new Line({ width: num(width, 'BorderStroke', undefined, 0), paint: paint(c ?? 0, 'BorderStroke', 'outline') }), PaddingValues: (...a) => new Padding(padding('PaddingValues', a)),
    ButtonDefaults: colors('ButtonDefaults', 'buttonColors filledTonalButtonColors outlinedButtonColors textButtonColors'), CardDefaults: colors('CardDefaults', 'cardColors'),
    IconButtonDefaults: colors('IconButtonDefaults', 'iconButtonColors filledIconButtonColors filledTonalIconButtonColors'),
    CheckboxDefaults: strict('CheckboxDefaults', { colors: colorsOf('colors', 'checkedColor uncheckedColor checkmarkColor') }),
    RadioButtonDefaults: strict('RadioButtonDefaults', { colors: colorsOf('colors', 'selectedColor unselectedColor') }),
    SwitchDefaults: strict('SwitchDefaults', { colors: colorsOf('colors', 'checkedThumbColor checkedTrackColor uncheckedThumbColor uncheckedTrackColor uncheckedBorderColor') }),
    Offset: strict('Offset', { Zero: new Offset(0, 0) }, (x, y) => new Offset(x, y)), Size: (w, h) => new Size(w, h), CornerRadius: x => num(x, 'CornerRadius', undefined, 0), Rect: (...a) => new Rect(...a), Path: text => new Path(text),
    GridCells: strict('GridCells', { Fixed: n => new Value({ columns: ['fixed', num(n, 'Fixed', undefined, 1) || 1] }), Adaptive: n => new Value({ columns: ['adaptive', num(n, 'Adaptive', undefined, 1) || 1] }) }),
    GridItemSpan: n => spanOf(n), maxLineSpan: 'max', items: each('items', x => [x]), itemsIndexed: each('itemsIndexed', (x, i) => [i, x]),
    item: (...a) => { const made = a.pop(), p = call('item', 'key span', a); return one(typeof made === 'function' ? made() : made, p.key, spanOf(p.span)); },
  });

  // It never throws: a log line in a catch must not end the run. JSON.stringify drops an Error's message, and refuses a cycle or a BigInt.
  function words(x) {
    try {
      const text = typeof x === 'string' || x instanceof Error ? String(x) : JSON.stringify(x);
      if (text !== undefined) return text;
    } catch (e) {}
    try { return String(x); } catch (e) { return typeof x; }
  }
  const say = level => (...a) => host.log(level + a.map(words).join(' '));
  globalThis.console = { log: say(''), info: say(''), warn: say('warn: '), error: say('error: ') };

  globalThis.setTimeout = (fn, ms) => { host.after(Number(ms), fn); return 0; };
  globalThis.sleep = ms => new Promise(r => setTimeout(r, ms));

  // Half of an emoji, which slice() can leave, goes: the host cannot read it. JSON.stringify writes it as an escape, and a whole emoji as it is.
  // An escaped backslash is matched first, so a text that spells out \ud83d stays.
  const toHost = x => JSON.stringify(x).replace(/\\(\\|ud[89a-f][0-9a-f]{2})/g, (all, rest) => (rest === '\\' ? all : ''));
  const request = (name, ask) => new Promise((resolve, reject) => host[name](toHost(ask),
    (json, text) => resolve({ json, text }), (words, no) => reject(Object.assign(new Error(words), { declined: !!no, confirm: no === 'tap' }))));

  globalThis.fetch = async function (url, opts) {
    const o = opts || {};
    const { json, text } = await request('fetch', {
      url: String(url), method: String(o.method || 'GET'),
      headers: Object.fromEntries(Object.entries(o.headers || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])),
      body: o.body == null || typeof o.body === 'string' ? o.body : toHost(o.body),
    });
    const { status, headers } = JSON.parse(json);
    return {
      status, ok: status >= 200 && status < 300, url: String(url),
      headers: { get: k => headers[String(k).toLowerCase()] ?? null },
      text: async () => text, json: async () => JSON.parse(text),
    };
  };

  globalThis.storage = {
    get(key, fallback) { const v = host.kvGet(String(key)); return v == null ? (fallback === undefined ? null : fallback) : JSON.parse(v); },
    set(key, value) { if (!host.kvSet(String(key), JSON.stringify(value === undefined ? null : value))) throw new Error('storage: not saved. It holds at most 64 KB'); },
    remove(key) { host.kvRemove(String(key)); },
  };
  globalThis.app = {
    process: host.process,
  };
  const objectIn = text => { try { const x = JSON.parse(text); return isObject(x) ? x : null; } catch (e) { return null; } };
  const connectorOf = name => ({
    name,
    async call(tool, input) {
      const { json, text } = await request('connector.call', { tool: String(tool), input: toHost(input === undefined ? {} : input) });
      const body = objectIn(json), structured = body?.structured_content ?? body?.result?.structuredContent;
      return { text, data: isObject(structured) ? structured : objectIn(text) };
    },
  });
  globalThis.connector = connectorOf(host.connectorName);
  const asked = (prompt, opts) => ({ prompt: String(prompt), system: opts?.system == null ? null : String(opts.system), maxTokens: Math.floor(opts?.maxTokens) || null });
  globalThis.claude = { async ask(prompt, opts) { return (await request('claude.ask', asked(prompt, opts))).text; } };

  function context(stateJSON, ctxJSON) {
    const ctx = JSON.parse(ctxJSON);
    ctx.state = stateJSON ? JSON.parse(stateJSON) : clone(widget.initialState);
    return ctx;
  }
  const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);

  // "a" names widget.a, and "a.b" names widget.a.b.
  const partOf = name => { const [a, b] = name.split('.'), home = b ? widget[a] : widget, made = home?.[b ?? a]; return typeof made === 'function' ? ctx => made.call(home, ctx) : null; };
  globalThis.__describe = function (parts = []) {
    if (typeof widget !== 'object' || !widget) throw new Error('the script must assign a global object named widget');
    if (typeof widget.render !== 'function') throw new Error('widget.render must be a function');
    return JSON.stringify({
      actions: Object.keys(widget.actions || {}).filter(k => typeof widget.actions[k] === 'function'),
      hasLoad: typeof widget.load === 'function',
      parts: parts.filter(partOf),
      settings: (() => { try { return JSON.stringify(widget.settings); } catch (e) { return null; } })(),
      refreshMinutes: typeof widget.refreshMinutes === 'number' ? widget.refreshMinutes : null,
      leftOut: Object.fromEntries(Object.entries(isProps(widget.leftOut) ? widget.leftOut : {})
        .map(([size, names]) => [size, (Array.isArray(names) ? names : []).map(String)])),
    });
  };
  globalThis.__run = async function (kind, name, argsJSON, stateJSON, ctxJSON) {
    const ctx = context(stateJSON, ctxJSON);
    let r;
    if (kind === 'load') {
      if (typeof widget.load === 'function') r = await widget.load(ctx);
    } else {
      if (!own(widget.actions, name) || typeof widget.actions[name] !== 'function') throw new Error('unknown action ' + name);
      r = await widget.actions[name](ctx, argsJSON ? JSON.parse(argsJSON) : null);
    }
    if (isProps(r)) Object.assign(ctx.state, r);
    return JSON.stringify(ctx.state);
  };
  const ours = { Button, Icon, Text, Spacer, action };
  function renderOne(ctx) {
    keysInTree.clear();
    roomInTree = 400000;
    if (ctx.part) {
      const made = partOf(ctx.part)?.(ctx);
      if (ctx.part.includes('.')) return isNode(made) ? made : made ? stop(ctx.part + ' must return one node') : ours.Spacer();
      const p = made && call(ctx.part, 'title value icon action args privacy', [made]);
      return p ? ours.Button({ onClick: ours.action(p.action, p.args) }, ours.Icon({ name: p.icon }), ours.Text(p.title), ours.Text(p.privacy ? '' : p.value)) : ours.Spacer();
    }
    const tree = widget.render(ctx);
    if (!isNode(tree)) throw new Error('widget.render must return one node, for example Column(...)');
    const holds = (n, type) => n.type === type || n.children.some(k => holds(k, type));
    if (record && holds(tree, 'Painting') && holds(tree, 'Image')) stop("a widget can't show an Image and a Painting together. Remove the Image");
    return tree;
  }
  globalThis.__timeline = function (stateJSON, ctxJSON, onlyFirst) {
    const ctx = context(stateJSON, ctxJSON);
    for (const known of [keyed, numbered, delivered]) known.clear();
    // To compare, each recording is a number.
    const delivery = (entry, numbers) => { if (!numbered.size) return numbers; isDelivery = true; try { return toHost(entry); } finally { isDelivery = false; } };
    const first = { date: ctx.now, tree: renderOne(ctx) };
    let last = toHost(first);
    const out = [delivery(first, last)];
    let length = out[0].length;
    if (!onlyFirst) {
      const dateOf = e => (e.at instanceof Date ? e.at.getTime() : Number(e.at));
      let extra = ((typeof widget.timeline === 'function' && widget.timeline(ctx)) || []).slice(0, 60);
      for (const e of extra) {
        const at = dateOf(e);
        if (!(at > ctx.now && at <= 8.64e15)) continue;
        const c = context(stateJSON, ctxJSON);
        c.now = at;
        if (isProps(e.state)) Object.assign(c.state, e.state);
        let entry, made;
        entry = toHost(made = { date: at, tree: renderOne(c) });
        last = entry;
        entry = delivery(made, entry);
        // The app takes 512 KB. When the entries run out, it runs the code again. Two paintings should fit.
        if ((length += entry.length) > (numbered.size ? 500000 : 400000)) break;
        out.push(entry);
      }
    }
    return '[' + out + ']';
  };

  // These objects are limited, to keep a script's memory small.
  const { construct, apply } = Reflect, protoOf = Object.getPrototypeOf, text = JSON.stringify, fix = (o, k, value) => Object.defineProperty(o, k, { value, writable: true, configurable: true });
  const wrap = (home, name, make) => {
    const real = home[name], wrapped = new Proxy(real, { __proto__: null, construct: (t, a, n) => make(t, a, n, wrapped), apply: (t, self, a) => make(t, a, wrapped, wrapped) });
    fix(real.prototype, 'constructor', wrapped);
    fix(home, name, wrapped);
  };
  wrap(globalThis, 'ArrayBuffer', (t, a, n) => construct(t, [a[0]], n));
  // Equal arguments get the same object, since render() makes its formats again at each draw.
  const made = { __proto__: null };
  let kinds = 0;
  const counted = () => { if (++kinds > 500) throw new RangeError('over 500 kinds of Intl objects'); };
  for (const name of Object.getOwnPropertyNames(Intl)) {
    if (name === 'Segmenter' || name === 'v8BreakIterator') fix(Intl, name, undefined);
    else if (Intl[name].prototype) wrap(Intl, name, (t, a, n, plain) => (n === plain && (a[1] === undefined || protoOf(a[1]) === Object.prototype) ? made[name + a[0] + text(a[1])] ??= (counted(), construct(t, a, n)) : (counted(), construct(t, a, n))));
  }
  const tagOf = Intl.Locale.prototype.toString;
  for (const name of ['maximize', 'minimize']) { const real = Intl.Locale.prototype[name]; fix(Intl.Locale.prototype, name, function () { return made[name + apply(tagOf, this, [])] ??= (counted(), apply(real, this, [])); }); }
  for (const name of ['SharedArrayBuffer', 'Atomics']) fix(globalThis, name, undefined);
  // This one runs code between the app's calls, where an end of the engine does not count.
  fix(globalThis, 'FinalizationRegistry', undefined);

  // No way to turn a string or bytes into code: what comes from the network or from Claude stays data. And no way to the host but the functions above.
  for (const f of [function () {}, async function () {}, function* () {}, async function* () {}]) {
    Object.defineProperty(Object.getPrototypeOf(f), 'constructor', { value: undefined, writable: false, configurable: false });
  }
  for (const name of ['eval', 'Function', 'WebAssembly', 'ShadowRealm', '__host']) {
    Object.defineProperty(globalThis, name, { value: undefined, writable: false, configurable: false });
  }
})();

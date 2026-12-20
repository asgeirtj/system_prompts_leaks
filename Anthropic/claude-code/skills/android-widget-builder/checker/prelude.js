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
    constructor(text) { this.steps = []; this.x = this.y = this.x0 = this.y0 = 0; if (text != null) this.read(String(text)); }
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
    read(text) {
      let last = '', cx, cy;
      if (/[^mlhvcsqtaz\d\s,.e+-]/i.test(text)) return fault('Path: this is no SVG path');
      for (const [, letter, rest] of text.matchAll(/([mlhvcsqtaz])([^mlhvcsqtaz]*)/gi)) {
        let k = letter.toUpperCase();
        const all = (rest.match(/[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/gi) ?? []).map(Number), n = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 }[k];
        if (n ? !all.length || all.length % n : all.length) return fault('Path: ' + letter + ' has the wrong count of numbers. Put a space between the flags of an arc');
        if (!n) this.close();
        for (let i = 0; n && i < all.length && this.steps.length <= 200; i += n, last = k, k = k === 'M' ? 'L' : k) {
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
  leaf('Canvas', 'viewport contentScale autoMirror contentDescription onDraw', (p, m, as) => {
    let [w, h] = xy(p.viewport, 'viewport') ?? [], ops = [], count = 0;
    if (!p.viewport) for (const [step, a, b, c, d] of m) {
      if (step === 'size') [w, h] = [w ?? (a != null && a === b ? a : undefined), h ?? (c != null && c === d ? c : undefined)];
      if (step === 'padding') [w, h] = [w && w - a - c, h && h - b - d];
      if (step === 'aspectRatio') [w, h] = [w ?? (h && h * a), h ?? (w && w / a)];
    }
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

  globalThis.__describe = function () {
    if (typeof widget !== 'object' || !widget) throw new Error('the script must assign a global object named widget');
    if (typeof widget.render !== 'function') throw new Error('widget.render must be a function');
    return JSON.stringify({
      actions: Object.keys(widget.actions || {}).filter(k => typeof widget.actions[k] === 'function'),
      hasLoad: typeof widget.load === 'function',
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
  function renderOne(ctx) {
    const tree = widget.render(ctx);
    if (!isNode(tree)) throw new Error('widget.render must return one node, for example Column(...)');
    return tree;
  }
  globalThis.__timeline = function (stateJSON, ctxJSON, onlyFirst) {
    const ctx = context(stateJSON, ctxJSON);
    const out = [toHost({ date: ctx.now, tree: renderOne(ctx) })];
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
        let entry;
        entry = toHost({ date: at, tree: renderOne(c) });
        // The app takes 512 KB. When the entries run out, it runs the code again.
        if ((length += entry.length) > 400000) break;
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

  // No way to turn a string or bytes into code: what comes from the network or from Claude stays data. And no way to the host but the functions above.
  for (const f of [function () {}, async function () {}, function* () {}, async function* () {}]) {
    Object.defineProperty(Object.getPrototypeOf(f), 'constructor', { value: undefined, writable: false, configurable: false });
  }
  for (const name of ['eval', 'Function', 'WebAssembly', 'ShadowRealm', '__host']) {
    Object.defineProperty(globalThis, name, { value: undefined, writable: false, configurable: false });
  }
})();

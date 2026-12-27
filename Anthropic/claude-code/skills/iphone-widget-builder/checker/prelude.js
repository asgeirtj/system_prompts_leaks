(function () {
  'use strict';
  const host = globalThis.__host;
  // The mark of a node. JSON has no symbols, so what a server sends cannot pass for a node. A copy such as { ...node } keeps the mark.
  const NODE = Symbol('node');
  const isNode = x => !!x && typeof x === 'object' && x[NODE] === true;
  const isProps = x => !!x && typeof x === 'object' && !Array.isArray(x) && !isNode(x) && !(x instanceof Date);
  // The objects that came as JSON: from a server, a connector, the storage or the state. Given to a view function, such an object sets no props,
  // so a server cannot name a Link's address or a Button's action. A copy such as { ...item } is the code's own.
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

  function flatten(list, out) {
    for (const k of list) {
      if (k === null || k === undefined || k === false || k === true) continue;
      if (Array.isArray(k)) flatten(k, out);
      else if (isNode(k)) out.push(k);
      else out.push({ [NODE]: true, type: 'Text', props: {}, children: [], text: String(k) });
    }
    return out;
  }
  function plainText(list) {
    let s = '';
    for (const k of list) {
      if (k === null || k === undefined || k === false || k === true) continue;
      if (Array.isArray(k)) s += plainText(k);
      else if (isNode(k)) s += k.text || '';
      else s += String(k);
    }
    return s;
  }
  function make(type, stringProp) {
    return function (...args) {
      const props = {};
      const kids = [];
      for (const a of args) {
        if (isProps(a)) { if (!parsed.has(a)) Object.assign(props, a); }
        else if (stringProp && typeof a === 'string' && props[stringProp] === undefined) props[stringProp] = a;
        else kids.push(a);
      }
      if (type === 'Text') return { [NODE]: true, type, props, children: [], text: plainText(kids) };
      return { [NODE]: true, type, props, children: flatten(kids, []) };
    };
  }
  for (const t of ['VStack', 'HStack', 'ZStack', 'Grid', 'GridRow', 'Group', 'Spacer', 'Divider', 'Text',
    'Rectangle', 'RoundedRectangle', 'Circle', 'Ellipse', 'Capsule', 'Path', 'Dots', 'Gauge', 'Progress', 'Chart', 'Button', 'Toggle', 'Header'])
    globalThis[t] = make(t);
  globalThis.Icon = make('Icon', 'name');
  globalThis.Image = make('Image', 'url');
  globalThis.Link = make('Link', 'url');

  // A List shows the rows that fit, and the host turns its pages. The number of turns is in the state, for each family.
  let drawing = null;
  const list = make('List');
  const turns = (state, make) => isProps(state.__pages) ? state.__pages : make ? (state.__pages = {}) : {};
  globalThis.List = function (...args) {
    const node = list(...args);
    node.props.id = String(node.props.id === undefined ? 'list' : node.props.id);
    node.props.page = drawing ? turns(drawing.state)[drawing.family + '/' + node.props.id] | 0 : 0;
    return node;
  };
  const canvas = host.installCanvas?.(make('Canvas'), () => drawing);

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
    (json, text) => resolve({ json, text }), (words, confirm) => reject(Object.assign(new Error(words), { confirm }))));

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
    // Published widgets can still call it. The error says what to change.
    get storage() { throw new Error('app.storage was removed: widgets share no data. Use storage.get and storage.set'); },
    process: host.process,
  };
  globalThis.location = {
    async current(opts) {
      const ask = { maxAge: Number(opts?.maxAge ?? undefined), precise: opts?.precise === true, place: opts?.place === true };
      const fix = JSON.parse((await request('location.current', ask)).json);
      fix.timestamp = Math.round(fix.timestamp);
      fix.place ??= null;
      return fix;
    },
  };
  const objectIn = text => { try { const x = JSON.parse(text); return isObject(x) ? x : null; } catch (e) { return null; } };
  globalThis.connector = {
    name: host.connectorName,
    async call(tool, input) {
      const { json, text } = await request('connector.call', { tool: String(tool), input: toHost(input === undefined ? {} : input) });
      const body = objectIn(json), structured = body?.structured_content ?? body?.result?.structuredContent;
      return { text, data: isObject(structured) ? structured : objectIn(text) };
    },
  };
  globalThis.claude = {
    async ask(prompt, opts) {
      const ask = { prompt: String(prompt), system: opts?.system == null ? null : String(opts.system), maxTokens: Math.floor(opts?.maxTokens) || null };
      return (await request('claude.ask', ask)).text;
    },
  };

  const clone = x => JSON.parse(JSON.stringify(x === undefined ? {} : x));
  // Skips what is not a setting: an older widget can use the name `settings` for data of its own.
  function declaredSettings() {
    const number = x => (Number.isFinite(x) ? x : null), text = x => (typeof x === 'string' ? x.slice(0, 100).toWellFormed() : '');
    return Object.entries(isProps(widget.settings) ? widget.settings : {}).flatMap(([key, s]) => {
      if (!/^[a-z][A-Za-z0-9]{0,23}$/.test(key) || !text(s?.title)) return [];
      const choices = [...new Set((Array.isArray(s.choices) ? s.choices : []).slice(0, 50).map(text).filter(Boolean))];
      const min = number(s.min), max = number(s.max), step = s.step > 0 ? number(s.step) : null;
      // Edit Widget starts each slider in the middle.
      const defaultValue = new Map([
        ['list', choices.includes(s.default) ? s.default : choices[0]], ['toggle', s.default === true], ['text', text(s.default)], ['number', number(s.default)],
        ['date', text(s.default) || null], ['slider', min !== null && max !== null && min < max ? (s.hidden === true ? number(s.default) : null) ?? min / 2 + max / 2 : undefined],
      ]).get(s.type);
      return defaultValue === undefined ? [] : [{ key, title: text(s.title), type: s.type, choices, defaultValue, min, max, step, reload: s.reload === true, isHidden: s.hidden === true }];
    }).slice(0, 6);
  }
  const savedState = stateJSON => (stateJSON ? JSON.parse(stateJSON) : clone(widget.initialState));
  // The keys in `widget.perSettings` are kept for each `loadKey`. All copies share the rest.
  const isPerSettings = key => key === '__pages' || (Array.isArray(widget.perSettings) && widget.perSettings.includes(key));
  // A key that a copy's part already holds stays there.
  const statePart = (state, perSettings, part = {}) => Object.fromEntries(Object.entries(state ?? {}).filter(([key]) => (isPerSettings(key) || own(part, key)) === perSettings));
  // With the first defaults the state is that of a widget with no settings, so it outlasts adding or removing them.
  const hasOwnPart = loadKey => !!loadKey && loadKey !== 'values-default';
  function stateToSave(state, stateJSON, loadKey) {
    if (!loadKey) return state;
    const { __bySettings, ...saved } = savedState(stateJSON) ?? {};
    const { [loadKey]: before, ...others } = __bySettings ?? (stateJSON ? { 'values-default': {} } : {});
    const [shared, loaded] = hasOwnPart(loadKey) ? [{ ...statePart(saved, true, before), ...statePart(state, false, before) }, statePart(state, true, before)] : [state, {}];
    // The oldest go first, so that the state stays under the host's 64 KB.
    const kept = [...Object.entries(others).slice(-7), [loadKey, loaded]];
    while (kept.length > 1 && encodeURI(JSON.stringify([shared, kept])).replace(/%../g, '.').length > 60000) kept.shift();
    return { ...shared, __bySettings: Object.fromEntries(kept) };
  }
  function context(stateJSON, ctxJSON) {
    const ctx = JSON.parse(ctxJSON);
    ctx.state = savedState(stateJSON);
    if (ctx.loadKey || ctx.state?.__bySettings) {
      const { __bySettings, ...saved } = ctx.state ?? {};
      ctx.state = clone(hasOwnPart(ctx.loadKey) ? { ...widget.initialState, ...statePart(saved, false), ...__bySettings?.[ctx.loadKey] } : saved);
    }
    if (ctx.settings) ctx.settings = clone(Object.fromEntries(declaredSettings().map(s => [s.key, own(ctx.settings, s.key) ? ctx.settings[s.key] : s.defaultValue])));
    return ctx;
  }
  const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);

  const layouts = () => ['circular', 'rectangular', 'inline'].filter(family => typeof widget.lockScreen?.[family] === 'function')
    .concat(['control', 'extraWide'].filter(family => typeof widget[family] === 'function'));
  // As a tree, so that it gets the checks and the private marks of each layout.
  function controlTree(ctx) {
    const given = widget.control(ctx);
    if (parsed.has(given)) throw new Error('control must return an object that the code writes, not one from JSON');
    const { title, value, icon, action, args, privacy } = given;
    return Button({ action, args }, HStack(
      Icon({ name: icon }), Text({ lineLimit: 1, privacy }, title), Text({ lineLimit: 1, privacy }, value)));
  }

  globalThis.__describe = function () {
    if (typeof widget !== 'object' || !widget) throw new Error('the script must assign a global object named widget');
    if (typeof widget.render !== 'function') throw new Error('widget.render must be a function');
    return JSON.stringify({
      actions: Object.keys(widget.actions || {}).filter(k => typeof widget.actions[k] === 'function'),
      hasLoad: typeof widget.load === 'function',
      refreshMinutes: typeof widget.refreshMinutes === 'number' ? widget.refreshMinutes : null,
      leftOut: Object.fromEntries(Object.entries(isProps(widget.leftOut) ? widget.leftOut : {})
        .map(([family, names]) => [family, (Array.isArray(names) ? names : []).map(String)])),
      layouts: layouts(),
      settings: declaredSettings(),
      paintsLargeText: widget.largeText === true,
    });
  };
  globalThis.__run = async function (kind, name, argsJSON, stateJSON, ctxJSON) {
    const ctx = context(stateJSON, ctxJSON);
    let r;
    if (kind === 'load') {
      if (typeof widget.load === 'function') r = await widget.load(ctx);
      // New items start at the top.
      delete ctx.state.__pages;
    } else if (kind === 'page') {
      const a = JSON.parse(argsJSON);
      const key = ctx.family + '/' + a.list;
      const now = turns(ctx.state)[key] | 0;
      turns(ctx.state, true)[key] = a.by < 0 && now <= a.least ? now : now + a.by;
    } else {
      if (!own(widget.actions, name) || typeof widget.actions[name] !== 'function') throw new Error('unknown action ' + name);
      r = await widget.actions[name](ctx, argsJSON ? JSON.parse(argsJSON) : null);
    }
    if (isProps(r)) Object.assign(ctx.state, r);
    return JSON.stringify(stateToSave(ctx.state, stateJSON, ctx.loadKey));
  };
  function renderOne(ctx) {
    const layout = layouts().find(family => family === ctx.family);
    drawing = ctx;
    let tree;
    try { tree = layout === 'control' ? controlTree(ctx) : layout === 'extraWide' ? widget.extraWide(ctx) : layout ? widget.lockScreen[layout](ctx) : widget.render(ctx); } finally { drawing = null; }
    if (!isNode(tree)) throw new Error((layout ?? 'widget.render') + ' must return one node, for example VStack(...)');
    return tree;
  }
  function entryText(ctx) {
    const entry = { date: ctx.now, tree: renderOne(ctx) };
    if (typeof widget.relevantNow === 'function') entry.relevant = !!widget.relevantNow(ctx);
    if (canvas) entry.drawings = canvas.newDrawings(entry.tree);
    return toHost(entry);
  }
  // Each entry becomes text at once, so JavaScriptCore can free its tree. The timeline ends at `most` characters. 2 entries always stay: the last one sets the next draw.
  globalThis.__timeline = function (stateJSON, ctxJSON, onlyFirst, most) {
    const ctx = context(stateJSON, ctxJSON);
    canvas?.beginTimeline();
    const out = [entryText(ctx)];
    canvas?.keepEntry();
    let length = out[0].length;
    if (!onlyFirst && typeof widget.timeline === 'function') {
      const extra = widget.timeline(ctx) || [];
      for (const e of extra.slice(0, 60)) {
        const at = e.at instanceof Date ? e.at.getTime() : Number(e.at);
        if (!isFinite(at) || at <= ctx.now) continue;
        const c = context(stateJSON, ctxJSON);
        c.now = at;
        if (isProps(e.state)) Object.assign(c.state, e.state);
        const text = entryText(c);
        length += text.length;
        if (most && length > most && out.length > 1) break;
        if (canvas?.isOutOfTime() && out.length > 1) break;
        canvas?.keepEntry();
        out.push(text);
      }
    }
    return '[' + out.join(',') + ']';
  };

  // No way to turn a string or bytes into code: what comes from the network or from Claude stays data. And no way to the host but the functions above.
  for (const f of [function () {}, async function () {}, function* () {}, async function* () {}]) {
    Object.defineProperty(Object.getPrototypeOf(f), 'constructor', { value: undefined, writable: false, configurable: false });
  }
  for (const name of ['eval', 'Function', 'WebAssembly', 'ShadowRealm', '__host']) {
    Object.defineProperty(globalThis, name, { value: undefined, writable: false, configurable: false });
  }
})();

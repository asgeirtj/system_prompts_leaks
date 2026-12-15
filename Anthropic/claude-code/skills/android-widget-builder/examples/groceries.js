// EXAMPLE, level 3. Build: a list to tick off. The request: "grocery list I can tick off: milk, eggs, bread, butter, tomatoes, cheese, coffee"
// Level 3: a count over a segment per item, then the rows to tick: in 1 box in wide, on the ground else. Learn: the whole row is the tick; k rows fill it.
// widget.json: "updates": []
// look: {"level":3,"idea":"What is still to buy","hero":"The count over a segment per item","verdict":"7 to get / All in the bag","archetype":"color-coded list","palette":"lime","type":"Bold count, Medium rows"}
const ITEMS = ["Milk", "Eggs", "Bread", "Butter", "Tomatoes", "Cheese", "Coffee"];
const M = Modifier, P = ColorProvider;
const K = { ground: P("#CBE86A", "#28360F"), ink: P("#1B2600", "#FFFFFF"), soft: P("#536422", "#BABFB2"), accent: P("#1B2600", "#CBE86A"), onAccent: P("#CBE86A", "#28360F"),
  track: P("#ADC758", "#4D5838"), box: P("#E6F5B4", "#3B4F17") };
// SYSTEM. K: the colors. E = edge(ctx).
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
const tick = (done, ring, fill, mark, says) => Box((done ? M.size(22).background(fill, CircleShape) : M.size(22).border(2, ring, CircleShape)).semantics({ contentDescription: says }), { contentAlignment: Alignment.Center }, done ? Icon("check", M.size(14), { tint: mark, bold: true }) : null);   // in a toggleable row
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));   // how many rows show whole in about this room. pitch: 36 to 40 for 1 line, 48 to 52 for 2. These have room for large text

widget = {
  initialState: { done: {} },
  actions: { toggle(ctx, a) { const d = { ...ctx.state.done }; if (d[a.name]) delete d[a.name]; else d[a.name] = 1; ctx.state.done = d; }, reset(ctx) { ctx.state.done = {}; } },
  render(ctx) {
    const W = ctx.width, H = ctx.height, E = edge(ctx), wide = ctx.size === "wide", flat = H < 160, done = ctx.state.done;
    const got = ITEMS.filter(n => done[n]).length, left = ITEMS.length - got, boxed = wide && W >= 300, headW = wide ? (boxed ? Math.round(W * 0.45) : 136) : W;
    const hs = heroSize("7 to get", headW - 2 * E), room = headW - 2 * E - 40, fit = t => t.length * 0.58 * hs <= room * 0.92;
    const value = left ? left + " to get" : ["All in the bag", "All got"].find(fit) ?? "Done";
    const top = label(K, "Groceries");
    const heroRow = Row(M.fillMaxWidth().height(42), { verticalAlignment: Alignment.CenterVertically }, say(value, hs, FontWeight.Bold, K.ink, M.weight(1)),
      left ? null : disc("arrowCounterClockwise", "New list", action("reset"), K.accent, K.onAccent, M, 40));
    const bar = Row(M.fillMaxWidth().height(12), { horizontalArrangement: Arrangement.spacedBy(4) }, ITEMS.map((_, i) =>
      Box(M.weight(1).fillMaxHeight().alpha(i === got ? 0.5 : 1).background(i <= got ? K.accent : K.track, RoundedCornerShape(6)))));
    const rest = H - 2 * E - 18 - 4 - 42 - 24, seg = !flat && (wide || rest >= 60);
    const narrow = (wide ? W - headW - (boxed ? 46 : E) : W - 2 * E) < 120, rs = narrow ? 13 : 15;
    const row = (n, k) => { const on = !!done[n]; return Row(M.fillMaxWidth().fillParentMaxHeight(1 / k).toggleable(on, action("toggle", { name: n })), { horizontalArrangement: Arrangement.spacedBy(narrow ? 8 : 12), verticalAlignment: Alignment.CenterVertically },
      tick(on, K.soft, K.accent, K.onAccent, on ? "Got" : "To get"), say(n, rs, FontWeight.Medium, on ? K.soft : K.ink, M.weight(1))); };
    const list = (m, inner) => { const k = Math.min(ITEMS.length, fits(inner, 40, ctx)); return LazyColumn(m, items(ITEMS, { key: n => n }, n => row(n, k))); };
    const headCol = Column((wide ? M.fillMaxHeight() : M.fillMaxWidth()).width(headW).padding({ horizontal: E, top: E, bottom: wide ? E : 0 }), top, Spacer(M.height(4)), heroRow,
      seg ? [Spacer(wide ? M.weight(1) : M.height(12)), bar] : null);
    if (wide) return Surface({ color: K.ground, contentColor: K.ink }, Row(M.fillMaxSize(), headCol,
      list(boxed ? M.weight(1).fillMaxHeight().padding({ end: 16, vertical: 16 }).background(K.box, RoundedCornerShape(16)).padding({ horizontal: 14, vertical: 4 }) : M.weight(1).fillMaxHeight().padding({ end: E, vertical: 12 }), H - (boxed ? 40 : 24))));
    return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize(), headCol,
      list(M.weight(1).padding({ horizontal: E, top: 8, bottom: E - 8 }), H - E - 22 - 42 - (seg ? 24 : 0) - E)));
  },
};

// EXAMPLE, level 3. Build: a counter toward a goal. The request: "I want a widget for my home screen. pushups challenge, 100 a day, buttons for +5 +10 +25, ring that fills up"
// A counter toward a goal, flat on peach: label, the count to go under it, a flat ring that fills in the accent with each rep, 1 filled +10 pill and quiet ones.
// Learn: a rust dot marks the ring's start on day 1, the ring beside the head in small and wide and under it in tall, and the week as bars on the ground from large.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 1440}]
// look: {"level":3,"idea":"How many of today's 100 are left","hero":"The count to go, beside a ring that fills","verdict":"65 to go / Done","archetype":"level","palette":"peach: a flat peach ground, dark brown ink, a deep rust accent; deep brown in dark mode","type":"default, hero 34 Bold, words 15 and 13"}
const GOAL = 100, STEPS = [5, 10, 25];
const M = Modifier, P = ColorProvider, { Normal, SemiBold } = FontWeight, center = Alignment.CenterHorizontally, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
const K = { ground: P("#FFD3BF", "#4F2115"), ink: P("#4A1A0E", "#FFFFFF"), soft: P("#805143", "#CCBEBB"), line: P("#BA8D7C", "#92756E"), accent: P("#8F2F19", "#FFBFA3"), onAccent: P("#FFFFFF", "#4F2115"), track: P("#E0B4A1", "#6D473D") };
const key = (ms, tz) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(ms));
const today = ctx => (ctx.state.day === key(ctx.now, ctx.timeZone) ? ctx.state.n : 0);

// SYSTEM, from parts.js, as it is
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2 });
const pill = (text, onClick, fill, ink, m = M, high = 40, icon, enabled = true) => Button(m.height(high), { onClick, enabled, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: fill, contentColor: ink }), contentPadding: PaddingValues({ start: icon ? 12 : 14, end: icon ? 16 : 14 }) }, icon ? [Icon(icon, M.size(20), { bold: true }), Spacer(M.width(6))] : null, say(text, 15, FontWeight.SemiBold));
const quiet = (K, text, onClick, size = 15, m = M, high = 32) => OutlinedButton(m.height(high), { onClick, shape: CircleShape, border: BorderStroke(1, K.line), colors: ButtonDefaults.outlinedButtonColors({ contentColor: K.ink }), contentPadding: PaddingValues({ horizontal: 12 }) }, say(text, size, FontWeight.Medium));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

widget = {
  initialState: { day: "", n: 0, last: 0, log: {} }, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },   // the segments are empty again at midnight, with no tap
  actions: {
    add(ctx, a) { const s = ctx.state, k = key(ctx.now, ctx.timeZone); if (s.day !== k) { s.day = k; s.n = 0; } s.n += a.by; s.last = a.by; s.log = Object.fromEntries([...Object.entries(s.log).filter(([d]) => d !== k).slice(-34), [k, s.n]]); },
    undo(ctx) { const s = ctx.state, k = key(ctx.now, ctx.timeZone); if (s.day !== k) return; s.n = Math.max(0, s.n - s.last); s.last = 0; s.log = { ...s.log, [k]: s.n }; },
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, E = edge(ctx), f = ctx.size, n = today(ctx), done = n >= GOAL, left = GOAL - n, noun = done ? "done" : "to go", v = done ? n : left;
    // The head: the name, then what is left, its noun under it. On day 1 that is "100 to go", never a zero. In a low cell the noun joins the hero.
    const head = (low, m = M) => Column(m, { verticalArrangement: gap(4) }, label(K, "Pushups"), low ? hero(K, v + " " + noun, f === "wide" ? W / 2 - E : W - 2 * E - 96) : [hero(K, v, W - 2 * E), say(noun, 15, Normal, K.soft)]);
    // The shape: a flat ring on the track that fills in the accent with each rep, from the top; on day 1 a dot in the accent marks its start.
    const ring = (m = M, s = 14) => Canvas(m.semantics({ contentDescription: n + " of " + GOAL + " done today" }), { viewport: [100, 100] }, d => {
      d.drawCircle({ color: K.track, radius: 42, center: Offset(50, 50), style: Stroke({ width: s }) });
      d.drawArc({ color: K.accent, startAngle: -90, sweepAngle: Math.max(0.1, 360 * Math.min(1, n / GOAL)), useCenter: false, topLeft: Offset(8, 8), size: Size(84, 84), style: Stroke({ width: s, cap: StrokeCap.Round }) }); });
    const step = (by, h, m = M.weight(1), s = 15) => by === 10 ? pill("+" + by, action("add", { by }), K.accent, K.onAccent, m, h) : quiet(K, "+" + by, action("add", { by }), s, m, h);
    const undo = h0 => { const h = W < 150 ? 32 : h0; return OutlinedButton(M.size(h), { onClick: action("undo"), enabled: !!ctx.state.last && n > 0, shape: CircleShape, border: BorderStroke(1, K.line), colors: ButtonDefaults.outlinedButtonColors({ contentColor: K.ink }), contentPadding: PaddingValues(0) }, Icon("arrowBendUpLeft", M.size(20), { bold: true, contentDescription: "Undo" })); };
    // The week: 7 bars on 1 base line, today in the accent.
    const now = new Date(ctx.now), past = i => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i); return { d, v: i === 0 ? n : ctx.state.log[key(d.getTime(), ctx.timeZone)] ?? 0 }; };
    const week = h => Row(M.fillMaxWidth().padding({ horizontal: E }), { horizontalArrangement: gap(8) }, [6, 5, 4, 3, 2, 1, 0].map(i => { const p = past(i), name = weekday => new Intl.DateTimeFormat(ctx.locale, { weekday }).format(p.d);
      return Column(M.weight(1).semantics({ contentDescription: name("long") + ", " + p.v }), { horizontalAlignment: center, verticalArrangement: gap(4) },
        Box(M.fillMaxWidth().height(h), { contentAlignment: Alignment.BottomCenter }, Box(M.fillMaxWidth().height(Math.max(8, h * Math.min(1, p.v / GOAL))).background(i ? K.track : K.accent, CircleShape))), say(name("narrow"), 13, i ? Normal : SemiBold, i ? K.soft : K.ink)); }));
    const row = (...k) => Row(M.fillMaxWidth(), { horizontalArrangement: gap(8), verticalAlignment: middle }, k);
    const keys = (h = 40) => Column(M.padding({ horizontal: W < 150 ? 12 : 16, bottom: 16 }), { verticalArrangement: gap(8) }, W >= 320 ? row(STEPS.map(by => step(by, h)), undo(h)) : [row(step(5, h, M.weight(1), W < 150 ? 13 : 15), step(25, h, M.weight(1), W < 150 ? 13 : 15)), row(step(10, h), undo(h))]);
    const root = (...c) => Surface({ color: K.ground, contentColor: K.ink }, Column(c));
    const top = (m = M) => head(false, m.padding({ horizontal: E, top: E }));
    if (f === "small") return root(Column(M.weight(1).padding({ horizontal: E, top: E }), { verticalArrangement: gap(4) }, Row(M.fillMaxWidth(), { verticalAlignment: middle }, label(K, "Pushups", null, M.weight(1)), ring(M.size(36), 6)),
      H < 190 ? hero(K, v + " " + noun, W - 2 * E) : [hero(K, v, W - 2 * E), say(noun, 15, Normal, K.soft)]), Row(M.fillMaxWidth().padding({ horizontal: 16, bottom: 16 }), { horizontalArrangement: gap(8) }, step(10, 40), undo(40)));
    if (f === "wide" && H < 160) return root(Row(M.fillMaxSize().padding({ start: E, end: 12 }), { verticalAlignment: middle, horizontalArrangement: gap(12) }, head(true, M.weight(1)), Column(M.width(112), { verticalArrangement: gap(8) }, row(step(5, 36), step(25, 36)), row(step(10, 36), undo(36)))));
    // a narrow wide cell with no room for 2 rows of keys: Undo joins the label's row, and the 3 steps share 1 row
    if (f === "wide" && W < 320 && H < 224) return root(Row(M.fillMaxWidth().padding({ start: E, end: 16, top: 12 }), { verticalAlignment: middle }, label(K, "Pushups", null, M.weight(1)), undo(32)),
      Row(M.fillMaxWidth().weight(1).padding({ horizontal: E }), { verticalAlignment: middle, horizontalArrangement: gap(16) }, hero(K, v + " " + noun, W / 2 - E), ring(M.size(48), 8)),
      Row(M.fillMaxWidth().padding({ horizontal: 16, bottom: 16 }), { horizontalArrangement: gap(8) }, STEPS.map(by => step(by, 40))));
    if (f === "wide") return root(Row(M.weight(1).padding({ horizontal: E, top: E, bottom: 12 }), { horizontalArrangement: gap(20) }, head(H < 190, H < 190 ? M.weight(1) : M), ring(M.weight(1).fillMaxHeight())), keys());
    // tall and large: the ring takes the height
    const showWeek = f === "large" && H >= 340;
    return root(top(), ring(M.weight(1).fillMaxWidth().padding({ horizontal: E, vertical: 16 })), showWeek ? week(32) : null, showWeek ? Spacer(M.height(16)) : null, keys());
  },
};

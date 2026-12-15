// EXAMPLE, level 3. Build: money with dates: a timeline over rows. The request: "subscription tracker: netflix 15.49 on the 3rd, spotify 11.99 on the 12th, icloud 2.99 on the 20th, gym 45 on the 1st, nyt 4 on the 25th. total per month and what's next - as a home screen widget"
// Level 3, the list layout: the sum of the month is the hero under a quiet label, a line of the next 31 days (a pill on each charge, as wide as its amount, only the next one lit) and rows on the ground, each led by its amount on a tag as wide as the longest amount, the next one's lit. Learn: tags of prices, dates that repeat, money, a line of time whose labels stand on it, from 480 high the shares.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 1440}]
// look: {"level":3,"idea":"What the month costs, and what is charged next","hero":"The sum of the month, with its noun","verdict":"in 6 days / tomorrow / today","archetype":"color-coded list","shape":"each amount on a tag before its row, the next in pale pink, the rest in a darker plum","palette":"plum ground, rows on it, the next charge in pale pink","type":"default, sum bold, names semibold over soft meta"}
const SUBS = [{ name: "Netflix", cost: 15.49, day: 3 }, { name: "Spotify", cost: 11.99, day: 12 }, { name: "iCloud", cost: 2.99, day: 20 }, { name: "Gym", cost: 45, day: 1 }, { name: "NYT", cost: 4, day: 25 }];
const K = { ground: ColorProvider("#7A2A5C", "#451735"), ink: ColorProvider("#FFFFFF", "#FFFFFF"), soft: ColorProvider("#D4BBCB", "#C9BBC4"), accent: ColorProvider("#FFC2E2", "#FFC2E2"), track: ColorProvider("#914E78", "#653E57"), box: ColorProvider("#5F2148", "#562C47"), onAccent: ColorProvider("#451735", "#451735") };
// from parts.js, as they are
const M = Modifier;
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2 });
const pair = (K, title, meta, size = 15, m = M, lines = 1) => Column(m, { verticalArrangement: Arrangement.spacedBy(size > 13 ? 6 : 4) }, say(title, size, FontWeight.SemiBold, K.ink, M, { maxLines: lines }), meta ? say(meta, size, FontWeight.Normal, K.soft) : null);
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));   // how many rows show whole in about this room. pitch: 36 to 40 for 1 line, 48 to 52 for 2. These have room for large text
const paint = (d, parts) => parts.flat(20).forEach(part => part && part(d));
const scene = (w, h, ...parts) => Canvas(M.size(w, h), d => paint(d, parts));
const pin = (...nodes) => CompositionLocalProvider(LocalLayoutDirection.provides(LayoutDirection.Ltr), Box(M.fillMaxSize(), nodes));   // nodes that stand on the scene, in every language at the same place
const at = (x, y, ...nodes) => Box(M.absoluteOffset(x, y), nodes);
const oval = (x, y, w, h, color, more) => d => d.drawOval({ color, topLeft: Offset(x, y), size: Size(w, h), ...more });
const rect = (x, y, w, h, color, r = 0, more) => d => d.drawRoundRect({ color, topLeft: Offset(x, y), size: Size(w, h), cornerRadius: CornerRadius(Math.min(r, w / 2, h / 2)), ...more });   // r 99: a pill
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const { Normal, SemiBold } = FontWeight, money = (ctx, v) => new Intl.NumberFormat(ctx.locale, { style: "currency", currency: "USD" }).format(v);
widget = {
  initialState: {}, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },   // the pills move on at midnight
  render(ctx) {
    const W = ctx.width, H = ctx.height, E = edge(ctx), wide = ctx.size === "wide", high = H >= 480, flat = H < 160;
    const now = new Date(ctx.now), y = now.getFullYear(), m = now.getMonth(), today = now.getDate(), days = new Date(y, m + 1, 0).getDate();
    const list = SUBS.map(s => { const here = Math.min(s.day, days) >= today, at = new Date(y, m + (here ? 0 : 1), Math.min(s.day, new Date(y, m + (here ? 1 : 2), 0).getDate()));
      return { ...s, at, wait: Math.round((at - new Date(y, m, today)) / 86400000) }; }).sort((a, b) => a.at - b.at);
    const next = list[0], total = SUBS.reduce((sum, s) => sum + s.cost, 0), most = Math.max(...SUBS.map(s => s.cost));
    const when = s => (s.wait === 0 ? "today" : s.wait === 1 ? "tomorrow" : "in " + s.wait + " days");
    const date = s => new Intl.DateTimeFormat(ctx.locale, { month: "short", day: "numeric" }).format(s.at);
    // The head: a quiet label, the sum as the hero, its noun under it; in wide the year too.
    const hw = wide ? Math.max(124, Math.round((W - 2 * E) * 0.45)) : W - 2 * E, sum = money(ctx, total), size = heroSize(sum, hw);
    const head = Column(wide ? M.width(hw) : M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(4) }, flat || (ctx.size === "small" && H < 200) ? null : label(K, hw < 150 ? "Monthly" : "Subscriptions"), hero(K, sum, hw),
      say("a month", 15, Normal, K.soft), wide && !flat ? say(money(ctx, total * 12) + " a year", 15, Normal, K.soft, M, { maxLines: 2 }) : null);
    // The line of time, w wide: now is the dot at its start, each charge a pill at its day, as wide as its amount, the next one lit and dated under it.
    const timeLine = (w, named) => { const pills = list.map(s => ({ s, w: 6 + 10 * Math.sqrt(s.cost / most), x: 16 + (w - 16) * s.wait / 30 }));
      pills.reduce((from, p) => (p.x = Math.max(p.x, from + p.w / 2)) + p.w / 2 + 3, 14); pills.reduceRight((to, p) => (p.x = Math.min(p.x, to - p.w / 2)) - p.w / 2 - 3, w);
      const n = pills.find(p => p.s === next);
      return Box(M.size(w, named ? 42 : 24).semantics({ contentDescription: "The next 31 days: " + list.map(s => s.name + " " + date(s)).join(", ") }),
        scene(w, 24, rect(0, 8, w, 8, K.track, 4), oval(0, 7, 10, 10, K.ink), pills.map(p => rect(p.x - p.w / 2, 2, p.w, 20, p.s === next ? K.accent : K.soft, 99))),
        named ? pin(at(Math.max(0, Math.min(w - 64, n.x - 32)), 26, say(date(next), 13, SemiBold, K.accent, M.width(64), { textAlign: TextAlign.Center }))) : null); };
    // The rows, on the ground: the amount on a tag as wide as the longest amount (the next one lit), then the name over its date; the next one says when, in the accent. Narrow, the amount is a line; from 200 to spare the date stands at the row's end.
    const rows = (w, room) => { const tw = Math.round((16 + 7.8 * Math.max(...list.map(s => money(ctx, s.cost).length))) * ctx.fontScale), rest = w - tw - 10, thin = rest < 64 * ctx.fontScale, z = thin || rest < 110 * ctx.fontScale ? 13 : 15, k = Math.min(list.length, fits(room, thin ? 54 : 50, ctx)), tone = s => (s === next ? K.accent : K.soft);
      const tag = s => Box(M.width(tw).height(32).background(s === next ? K.accent : K.box, RoundedCornerShape(10)), { contentAlignment: Alignment.Center }, say(money(ctx, s.cost), 13, FontWeight.Bold, s === next ? K.onAccent : K.ink, M, { fontFeatureSettings: "tnum" }));
      const name = s => say(s.name, z, SemiBold, K.ink), meta = s => say(s === next ? when(s) : date(s), z, s === next ? SemiBold : Normal, tone(s));
      const row = s => thin ? Column(M.fillMaxWidth().fillParentMaxHeight(1 / k), { verticalArrangement: Arrangement.spacedBy(2, Alignment.CenterVertically) }, name(s), say(money(ctx, s.cost), z, Normal, K.soft, M, { fontFeatureSettings: "tnum" }), meta(s))
        : Row(M.fillMaxWidth().fillParentMaxHeight(1 / k), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(10) }, tag(s), rest >= 200 * ctx.fontScale ? [say(s.name, z, SemiBold, K.ink, M.weight(1)), meta(s)] : Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, name(s), meta(s)));
      return LazyColumn(M.weight(1).fillMaxWidth(), items(list, { key: s => s.name }, row)); };
    // From 480 high: the shares of the month, the largest lit.
    const dear = [...list].sort((a, b) => b.cost - a.cost);
    const shares = Column({ verticalArrangement: Arrangement.spacedBy(8) }, Row(M.fillMaxWidth().height(12).semantics({ contentDescription: "Shares of the month, the largest first" }), { horizontalArrangement: Arrangement.spacedBy(4) }, dear.map((s, i) => Box(M.weight(s.cost).fillMaxHeight().background(i ? K.track : K.accent, CircleShape)))),
      say(dear[0].name + " is " + Math.round(dear[0].cost / total * 100) + "% of it, " + money(ctx, total * 12) + " a year", 13, Normal, K.soft, M, { maxLines: 2 }));
    const inner = H - 2 * E, headH = ((ctx.size === "small" && H < 200 ? 0 : 26) + size * 1.2 + 4 + 18) * ctx.fontScale;
    if (wide) { const lineOn = !flat && inner - 54 >= Math.max(headH, 50 * ctx.fontScale);
      return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(E), { verticalArrangement: Arrangement.spacedBy(12) },
        Row(M.weight(1).fillMaxWidth(), { horizontalArrangement: Arrangement.spacedBy(16) }, head, rows(W - 2 * E - hw - 16, inner - (lineOn ? 54 : 0))), lineOn ? timeLine(W - 2 * E, true) : null)); }
    const left = inner - headH - 16 - (high ? 64 : 0), drawn = W - 2 * E >= 120 && left - 54 >= 54 * ctx.fontScale, named = left >= 200;
    return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(E), { verticalArrangement: Arrangement.spacedBy(16) },
      head, drawn ? timeLine(W - 2 * E, named) : null, rows(W - 2 * E, left - (drawn ? (named ? 58 : 40) : 0)), high ? shares : null));
  },
};

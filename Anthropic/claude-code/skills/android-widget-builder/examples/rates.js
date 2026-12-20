// EXAMPLE, level 2. Build: a table of numbers from the net. The request: "make me a widget: usd to eur, gbp, ils and jpy rates, updated daily"
// Layout list: each currency's sign on a round coin, large beside the euro hero where it fits, small before each row; a thin curve beside or under the hero, the others in 1 box. Learn: 1 coin helper for hero and rows.
// widget.json: "updates": [{"kind": "poll", "origin": "asked", "words": "updated daily", "minutes": 360}]
// look: {"level":2,"idea":"What 1 dollar buys today, each currency a coin with its sign, and which way it went","hero":"The euro rate, its code, change and day under it","verdict":"none","archetype":"color-coded list","palette":"ocean: deep teal ground, box a shade deeper, aqua accent","type":"default, hero bold, rows 15"}
const TO = ["EUR", "GBP", "ILS", "JPY"], NAMES = { EUR: "Euro", GBP: "Pound", ILS: "Shekel", JPY: "Yen" };
const M = Modifier, { Normal, Medium, SemiBold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
const K = { ground: ColorProvider("#0A6376", "#083B45"), ink: ColorProvider("#FFFFFF", "#FFFFFF"), soft: ColorProvider("#C4DADE", "#B0C0C3"), box: ColorProvider("#084D5C", "#062E36"), accent: ColorProvider("#A6EEF5", "#9FEAF2"), track: ColorProvider("#347E8D", "#325C65"), onAccent: ColorProvider("#083B45", "#062E36") };
const SIGN = { EUR: "\u20AC", GBP: "\u00A3", ILS: "\u20AA", JPY: "\u00A5" };
// SYSTEM. K: the colors. E = edge(ctx).
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2 });
const well = (K, m, ...kids) => Column(m.background(K.box, RoundedCornerShape(16)).padding({ horizontal: 14, vertical: 12 }), ...kids);
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));   // how many rows show whole in about this room. pitch: 36 to 40 for 1 line, 48 to 52 for 2. These have room for large text

widget = {
  initialState: { day: "", rows: [], failed: 0 }, refreshMinutes: 360,
  leftOut: { small: ["refresh"] },
  async load(ctx) {   // 1 call: the last 12 days. The office is shut at weekends, so "the day before" is the entry before the last
    const from = new Date(ctx.now - 12 * 86400000).toISOString().slice(0, 10);
    const r = await (await fetch("https://api.frankfurter.dev/v1/" + from + "..?base=USD&symbols=" + TO.join(","))).json(), days = Object.keys(r.rates || {}).sort();
    if (days.length < 2) throw new Error("no rates");
    ctx.state.day = days[days.length - 1]; ctx.state.rows = TO.map(c => ({ code: c, days: days.map(d => r.rates[d][c]).filter(v => v > 0) }));
  },
  actions: { async refresh(ctx) { try { await widget.load(ctx); ctx.state.failed = 0; } catch (e) { ctx.state.failed = (ctx.state.failed || 0) + 1; } } },   // an action never throws
  render(ctx) { const E = edge(ctx), W = ctx.width, H = ctx.height, f = ctx.size, small = f === "small", flat = H <= 160 && W >= 200 && ctx.state.rows.length > 0, side = f === "wide" && !flat;
    const rows = ctx.state.rows.filter(r => r.days.length > 1).map(r => { const [was, now] = r.days.slice(-2); return { ...r, now, pct: (now / was - 1) * 100 }; });
    const four = new Intl.NumberFormat(ctx.locale, { minimumSignificantDigits: 4, maximumSignificantDigits: 4 }), [a, ...others] = rows;
    const day = a ? new Intl.DateTimeFormat(ctx.locale, { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(ctx.state.day + "T12:00:00Z")) : "";
    const dir = r => Math.sign(+r.pct.toFixed(2)) + 1;   // a move that rounds to 0.00% is "Same"
    const mark = (r, color, s = dir(r)) => say(["\u2212", "", "+"][s] + Math.abs(r.pct).toFixed(2) + "%", r === a ? 15 : rs, Medium, color, M.semantics({ contentDescription: ["Down", "Same", "Up"][s] + " " + Math.abs(r.pct).toFixed(2) + "%" }));
    const change = (r, color, s = dir(r)) => Row({ horizontalArrangement: gap(2), verticalAlignment: middle },
      say(Math.abs(r.pct).toFixed(2) + "%", 15, Medium, color), Icon(["arrowDown", "minus", "arrowUp"][s], M.size(20), { tint: color, bold: true, contentDescription: ["Down", "Same", "Up"][s] }));
    const refresh = disc("arrowClockwise", "Refresh", action("refresh"), K.track, K.ink, M, 36);
    const note = say(ctx.loadError || ctx.state.failed ? "No rates now" : "Getting rates", 20, FontWeight.Bold, K.ink, M, { maxLines: 2 });
    const coin = (c, d) => Box(M.size(d).background(K.accent, CircleShape), { contentAlignment: Alignment.Center }, say(SIGN[c], d >= 44 ? 28 : d >= 28 ? 15 : 13, FontWeight.Bold, K.onAccent));   // the currency's sign; its code stands beside it
    // The head: 1 top row (subject, refresh), the hero, and a line of code, change and day.
    const listW = Math.round(90 * ctx.fontScale), headW = side ? Math.round((W - 2 * E - 16) / 2) : flat ? W - 2 * E - 12 - listW : W - 2 * E, narrow = headW < 150, bare = headW < 130;
    const top = Row(M.fillMaxWidth(), { verticalAlignment: middle }, label(K, W < 170 ? "1 USD" : "1 US dollar", null, M.weight(1)), small && a ? null : refresh);
    const cw = a && !flat && headW >= 200 ? 44 : 0, big = a ? Row({ horizontalArrangement: gap(12), verticalAlignment: middle }, cw ? coin(a.code, cw) : null, hero(K, four.format(a.now), headW - (cw ? cw + 12 : 0))) : note;
    const facts = a && Row({ horizontalArrangement: gap(8), verticalAlignment: middle }, cw || flat || headW < 180 ? null : coin(a.code, 24), say(a.code, 15, Medium, K.soft), headW < 120 || flat ? mark(a, K.accent) : change(a, K.accent), narrow ? null : say(day, 15, Normal, K.soft));
    const curve = m => Chart(m, { type: "line", data: a.days, color: K.accent, lineWidth: 2.5, xAxis: false, yAxis: false, fill: { from: 0.25, to: 0 }, mark: { at: -1, dot: 10 } });
    const root = x => Surface({ color: K.ground, contentColor: K.ink }, x);
        // A row: the code and the value, room allowing the name and the change; 1 size, 15.
    const two = !small && !side && !flat, names = two && W >= 160, moves = side && W - headW >= 200 + 2 * E;
    const rs = flat || headW - (bare ? 0 : 28) < 140 ? 13 : 15;   // 140: the coin, the code and the value side by side
    const line = (x, y) => Row(M.fillMaxWidth(), { horizontalArrangement: gap(8), verticalAlignment: middle }, x, y);
    const row = k => r => Column(M.fillMaxWidth().fillParentMaxHeight(1 / k), { verticalArrangement: gap(4, Alignment.CenterVertically) },
      line(Row(M.weight(1), { horizontalArrangement: gap(rs < 15 ? 6 : 8), verticalAlignment: middle }, bare || flat ? null : coin(r.code, rs < 15 ? 20 : 24), say(r.code, rs, SemiBold, K.ink)), Row({ horizontalArrangement: gap(12), verticalAlignment: middle }, moves ? mark(r, K.accent) : null, say(four.format(r.now), rs, SemiBold, K.ink))),
      two ? line(names ? say(NAMES[r.code], rs, Normal, K.soft, M.weight(1)) : Spacer(M.weight(1)), mark(r, K.accent)) : null);
    const pitch = two ? (bare ? 48 : 58) : small ? 24 : 32, headH = 36 + 8 + Math.max(41, cw) + (a ? 26 : 0);
    const list = (m, room) => { const k = Math.min(others.length || 1, fits(room, pitch, ctx)); const lc = LazyColumn(M.fillMaxSize(), items(others, { key: r => r.code }, row(k))); return bare ? Column(m, lc) : well(K, m, lc); };
    if (side) return root(Column(M.fillMaxSize().padding(E), top, Row(M.weight(1).fillMaxWidth(), { horizontalArrangement: gap(16) },
      Column(M.weight(1).fillMaxHeight(), big, facts, a ? curve(M.weight(1).fillMaxWidth().padding({ top: 8 })) : null),
      a ? list(M.weight(1).fillMaxHeight().padding({ top: 8 }), H - 2 * E - 36 - 8 - 24) : null)));
    if (flat) return root(Row(M.fillMaxSize().padding({ horizontal: E, vertical: H < 130 ? 8 : 12 }), { horizontalArrangement: gap(12), verticalAlignment: middle },
      Column(M.weight(1), { verticalArrangement: gap(H < 130 ? 0 : 4) }, label(K, W < 170 ? "1 USD" : "1 US dollar"), big, facts),
      Column(M.width(listW).fillMaxHeight(), LazyColumn(M.fillMaxSize(), items(others, { key: r => r.code }, row(others.length || 1))))));
    const listH = Math.min(others.length * pitch * Math.min(ctx.fontScale, 1.2) + 24, H - 2 * E - headH - 12), free = H - 2 * E - headH - listH - 12;
    return root(Column(M.fillMaxSize().padding(E), top, big, facts,
      a && !small && free >= 48 ? curve(M.weight(1).fillMaxWidth().padding({ vertical: 12 })) : Spacer(M.height(12)),
      a ? list(small || free < 48 ? M.weight(1).fillMaxWidth() : M.height(listH).fillMaxWidth(), small ? H - 2 * E - 114 : listH - 24) : null));
  },
};

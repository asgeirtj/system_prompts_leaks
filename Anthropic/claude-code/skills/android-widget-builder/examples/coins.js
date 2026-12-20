// EXAMPLE, level 2. Build: prices from the net: the chart is the hero. The request: "widget idea: bitcoin and ethereum price with 24h change and a sparkline"
// Learn: a thin curve beside the price with a dot at now, drawn in the scene's own size; 1 coin helper for all sizes. load() and its failure, Refresh at the top end, up and down as an arrow in the accent at the foot, the day's range as a mark on a track.
// widget.json: "updates": [{"kind": "poll", "origin": "inferred", "minutes": 15}]
// look: {"level":2,"idea":"Where bitcoin and ether stand, and which way they go","hero":"The price in large type with a thin mint curve of its day beside it and a dot at now, the change at the foot","verdict":"none","archetype":"chart","palette":"green: deep green ground, mint curve and accent","type":"default, price bold"}
const API = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum&sparkline=true&price_change_percentage=24h,7d";
const M = Modifier, P = ColorProvider, K = { ground: P("#0E6B4E", "#0B3B2D"), ink: P("#FFFFFF", "#FFFFFF"), soft: P("#CFE1DC", "#B1C0BC"), accent: P("#A9F0D0", "#A9F0D0"), track: P("#37846C", "#345C51") };
// SYSTEM. K: the colors. E = edge(ctx).
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const paint = (d, parts) => parts.flat(20).forEach(part => part && part(d));
const scene = (w, h, ...parts) => Canvas(M.size(w, h), d => paint(d, parts));
const draw = (steps, w, h, color, more) => d => d.drawPath({ path: Path(steps.map(([k, ...v]) => k + v.map((n, i) => Math.round(n * (i % 2 ? h : w) * 100) / 100).join(" ")).join("")), color, ...more });
const oval = (x, y, w, h, color, more) => d => d.drawOval({ color, topLeft: Offset(x, y), size: Size(w, h), ...more });
const line = (width = 2, dash, cap = StrokeCap.Round) => ({ style: Stroke({ width, cap, ...(dash ? { pathEffect: PathEffect.dashPathEffect(dash) } : {}) }) });
// Own parts.
const NAMES = { bitcoin: "Bitcoin", ethereum: "Ether" }, SYM = { bitcoin: "BTC", ethereum: "ETH" }, middle = Alignment.CenterVertically;
const money = (ctx, v) => new Intl.NumberFormat(ctx.locale, { style: "currency", currency: "USD", maximumFractionDigits: v >= 1000 ? 0 : 2 }).format(v);
const move = (v, after = "", size = 15) => Row({ horizontalArrangement: Arrangement.spacedBy(4), verticalAlignment: middle }, say(Math.abs(v).toFixed(2) + "%" + after, size, FontWeight.SemiBold, K.accent), Icon(v >= 0 ? "arrowUpRight" : "arrowDownRight", M.size(20), { tint: K.accent, bold: true, contentDescription: v >= 0 ? "Up" : "Down" }));
// The day as a thin line, its low at the foot and its high at the top, with a dot of 10 at now.
const curve = (c, w, h) => { const lo = Math.min(...c.hours), hi = Math.max(...c.hours), n = c.hours.length - 1, x = i => 0.02 + 0.94 * i / n, y = v => 0.9 - 0.8 * (v - lo) / (hi - lo || 1);
  return Box(M.semantics({ contentDescription: "Price over 24 hours" }), scene(w, h, draw(c.hours.map((v, i) => [i ? "L" : "M", x(i), y(v)]), w, h, K.accent, line(2.5)), oval(x(n) * w - 5, y(c.hours[n]) * h - 5, 10, 10, K.accent))); };
const again = IconButton(M.size(20).requiredSize(32), { onClick: action("refresh") }, Icon("arrowClockwise", M.size(20), { tint: K.ink, bold: true, contentDescription: "Refresh" }));

widget = {
  initialState: { coins: [] },
  refreshMinutes: 15,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const list = await (await fetch(API)).json();
    ctx.state.coins = ["bitcoin", "ethereum"].map(id => list.find(c => c.id === id)).filter(Boolean).map(c => ({
      id: c.id, price: c.current_price, high: c.high_24h, low: c.low_24h, day: c.price_change_percentage_24h, week: c.price_change_percentage_7d_in_currency,
      open: c.current_price / (1 + c.price_change_percentage_24h / 100),
      hours: c.sparkline_in_7d.price.slice(-25).map(v => Math.round(v * 100) / 100) }));
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  render(ctx) {
    const [btc, eth] = ctx.state.coins, f = ctx.size, W = ctx.width, H = ctx.height, E = edge(ctx), S = ctx.fontScale;
    // Refresh keeps the top end, its icon E inside the edge, in each size but small, beside the label.
    const root = (...parts) => Surface({ color: K.ground, contentColor: K.ink }, Box(Column(M.fillMaxSize(), parts), f === "small" && btc ? null : Box(M.align(Alignment.TopEnd).padding(E), again)));
    if (!btc || !eth) return root(Column(M.fillMaxSize().padding({ start: E, top: E, end: 48, bottom: E }), label(K, "Prices", "chartLine"), Spacer(M.height(4)), say(ctx.loadError ? "No prices now" : "Getting prices", W < 250 ? 20 : 28, FontWeight.Bold, K.ink, M, { maxLines: 2 }), Spacer(M.weight(1)), Box(M.fillMaxWidth().height(6).background(K.track, CircleShape))));
    // 1 coin in w x h: its label, its price with the day's curve beside it (or under it when narrow), its change at the foot.
    const coin = (c, w, h, foot, hs, m = M) => { const iw = w - 2 * E, link = openUrl("https://www.coingecko.com/en/coins/" + c.id);
      // Under 120 high: the price over its name and change, all 13 but the price, and no curve.
      if (h < 120 * S) return Column(m.width(w).height(h).padding(E), say(money(ctx, c.price), hs, FontWeight.Bold, K.ink, M.padding({ end: c === eth ? 32 : 0 })), Spacer(M.weight(1)),
        Row(M.height(32).clickable(link), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) }, say(SYM[c.id], 13, FontWeight.Normal, K.soft), move(c.day, "", 13)));
      const beside = iw >= 200 * S, roomy = iw >= 160 * S, low = (28 + (foot ? 28 : 0)) * S, cw = beside ? Math.round(iw * 0.42) : iw;
      const ch = Math.max(16, Math.round(beside ? Math.min(Math.max(64, h * 0.4), h - 2 * E - 28 * S - low) : h - 2 * E - (28 + 1.2 * hs + 8 + 8) * S - low));
      return Column(m.width(w).height(h).padding(E), label(K, w < 200 ? SYM[c.id] : NAMES[c.id], "chartLine"), Spacer(M.height(8)),
        Column(M.weight(1).clickable(link),
          beside ? Row(M.fillMaxWidth().weight(1), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(16) }, say(money(ctx, c.price), hs, FontWeight.Bold, K.ink, M.weight(1)), curve(c, cw, ch))
            : Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(8) }, say(money(ctx, c.price), hs, FontWeight.Bold, K.ink), curve(c, cw, ch)),
          Spacer(M.height(8)), move(c.day, roomy ? " 24 h" : "", roomy ? 15 : 13), foot)); };
    // The day's range: low and high at 13, the price as a mark of 6 on a track.
    const range = c => { const at = Math.max(0.03, Math.min(0.97, (c.price - c.low) / (c.high - c.low || 1)));
      return Row(M.fillMaxWidth().padding({ top: 8 }), { horizontalArrangement: Arrangement.spacedBy(8), verticalAlignment: middle }, say(money(ctx, c.low), 13, FontWeight.Normal, K.soft, M, { fontFeatureSettings: "tnum" }),
        Row(M.weight(1).height(6).clip(CircleShape).background(K.track).semantics({ contentDescription: "Place in the range of 24 hours" }), Box(M.weight(at).fillMaxHeight().background(K.accent, CircleShape)), Spacer(M.weight(1 - at))), say(money(ctx, c.high), 13, FontWeight.Normal, K.soft, M, { fontFeatureSettings: "tnum" })); };
    // 1 size for both prices: the smaller of the 2 that fit.
    const both = (w, h) => { const iw = w - 2 * E - (h < 120 * S ? 32 : 0), room = iw - (iw >= 200 * S ? Math.round(iw * 0.42) + 16 : 0); return Math.min(...[btc, eth].map(c => heroSize(money(ctx, c.price), room / S))); };
    const hs = f === "wide" ? both(W / 2, H) : f === "small" ? both(W, H) : both(W, H / 2);
    if (f === "small") return root(coin(btc, W, H, say("ETH " + money(ctx, eth.price), 13, FontWeight.Normal, K.soft, M.padding({ top: 4 })), hs));
    if (f === "wide") return root(Row(coin(btc, W / 2, H, null, hs), coin(eth, W / 2, H, null, hs)));
    const big = f === "large" && H >= 340;
    return root(coin(btc, W, H / 2, big ? range(btc) : null, hs), coin(eth, W, H / 2, big ? range(eth) : null, hs));
  },
};

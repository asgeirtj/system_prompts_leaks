// EXAMPLE, level 2. Build: a table of numbers from the net. The request: "make me a widget: usd to eur, gbp, ils and jpy rates, updated daily"
// Level 2: deep green, gold coins with the currency sign lead each rate. The first rate is the hero, its last days are bars. Learn: small = 1 rate a page; medium = lead + columns, no List; large = lead + List; extraLarge has a chart; a load that fails throws, and the host says so.
// widget.json: "updates": [{"kind": "poll", "origin": "asked", "words": "updated daily", "minutes": 360}]
// look: {"level":2,"idea":"What 1 dollar buys today in 4 currencies","hero":"the euro rate beside its gold coin, with its last days as bars, today in gold","verdict":"none","archetype":"number","palette":"deep green, gold","type":"default, number 34"}
const TO = ["EUR", "GBP", "ILS", "JPY"], SIGN = { USD: "$", EUR: "\u20AC", GBP: "\u00A3", ILS: "\u20AA", JPY: "\u00A5" };
// from parts.js, as it is
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const P = (light, dark) => ({ light, dark }), SOFT = "#FFFFFFB3", GOLD = P("#FFC83D", "#F5BE35"), PALE = "#FFFFFF38", LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const { t, second, root } = system({ ground: P("#0A5A43", "#08382B"), ink: "#FFFFFF", gray: SOFT, accent: GOLD });
// The motif: a flat coin in 2 tones that holds the sign.
const coin = (c, s, font) => ZStack({ width: s, height: s }, Circle({ fill: P("#E09E12", "#C98B0E") }), Circle({ fill: GOLD, width: s * 0.8, height: s * 0.8, accentable: true }), t(SIGN[c], font, "bold", { color: "#3D2A00" }));
const four = v => (v < 10 ? v.toFixed(3) : v < 100 ? v.toFixed(2) : v < 1000 ? v.toFixed(1) : String(Math.round(v)));   // 4 digits
const way = r => Icon(r.pct > 0 ? "arrow-up-right" : r.pct < 0 ? "arrow-down-right" : "minus", { label: r.pct > 0 ? "Up" : r.pct < 0 ? "Down" : "Same", font: 17, style: "bold", color: SOFT });
const change = (r, o) => HStack({ spacing: 4, ...o }, second(Math.abs(r.pct).toFixed(2) + "%", 15, { monospacedDigit: true, fixedSize: true }), way(r));
// The hero, with the change beside its label.
const lead = (label, r, o) => VStack({ align: "leading", spacing: 2, ...o }, HStack({ spacing: 8 }, second(label, 15, { fixedSize: true }), change(r)), t(four(r.now), 34, "bold", { contentTransition: "numericText", accentable: true }));
// The last days as bars from the lowest to the highest, spread over the width w. Today is gold.
const bars = (r, w, h, n, bw) => { const d = r.days.slice(-n), lo = Math.min(...d), hi = Math.max(...d);
  return HStack({ spacing: (w - d.length * bw) / (d.length - 1), align: "bottom", height: h, label: "The last days of the rate" }, d.map((v, i) => { const last = i === d.length - 1;
    return Capsule({ fill: last ? GOLD : PALE, width: bw, height: Math.max(bw, bw + (h - bw) * (hi > lo ? (v - lo) / (hi - lo) : 0.5)), accentable: last }); })); };

widget = {
  layout: 2,
  initialState: { day: "", rows: [] }, refreshMinutes: 360,
  async load(ctx) {   // 1 call: the last 12 days. There are no rates at weekends, so "the day before" is the entry before the last
    const from = new Date(ctx.now - 12 * 86400000).toISOString().slice(0, 10);
    const r = await (await fetch("https://api.frankfurter.dev/v1/" + from + "..?base=USD&symbols=" + TO.join(","))).json(), days = Object.keys(r.rates || {}).sort();
    if (days.length < 2) throw new Error("no rates");
    ctx.state.day = days[days.length - 1]; ctx.state.rows = TO.map(c => ({ code: c, days: days.map(d => r.rates[d][c]).filter(v => v > 0) }));
  },
  leftOut: { small: ["refresh"] },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  render(ctx) { const W = ctx.width, H = ctx.height, f = ctx.family, cw = W - 40, ch = H - 40, col = { ...root, align: "leading", spacing: 0 };
    const rows = ctx.state.rows.filter(r => r.days.length > 1).map(r => { const now = r.days[r.days.length - 1], was = r.days[r.days.length - 2]; return { ...r, now, pct: Math.round((now / was - 1) * 10000) / 100 }; });
    if (!rows.length) return VStack({ ...col, align: "center", spacing: 12 }, coin("USD", 56, 28), t(ctx.loadError ? "No rates now" : "Getting rates", 17, "semibold"));
    const a = rows[0], rest = rows.slice(1), day = new Intl.DateTimeFormat(ctx.locale, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(ctx.state.day + "T12:00:00Z"));
    const again = side => Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, style: "bold", width: 32, height: 32, frameAlign: side }));
    if (f === "small") return VStack({ ...col, padding: { horizontal: 4, bottom: 4 } }, List({ id: "rates", spacing: 0 }, Header({ height: 32, spacing: 4 }, t("1 USD", 17, "semibold", LEFT)), rows.map(r => VStack({ align: "leading", spacing: 0, height: ch - 28, maxWidth: "infinity" }, lead(r.code, r), Spacer({ minLength: 0 }), HStack({ spacing: 12, align: "bottom" }, coin(r.code, 28, 15), bars(r, cw - 40, 24, 6, 8))))));
    if (f === "medium") return VStack(col, HStack({ align: "top", spacing: 12, maxWidth: "infinity" }, coin(a.code, 52, 28), lead("1 USD in " + a.code, a, LEFT), bars(a, 56, 60, 5, 8)), Spacer({ minLength: 0 }),
      HStack({ spacing: 4, align: "bottom", maxWidth: "infinity" }, rest.map(r => HStack({ spacing: 6, ...LEFT }, coin(r.code, 28, 15), VStack({ align: "leading", spacing: 4 }, HStack({ spacing: 2 }, second(r.code, 13, { fixedSize: true }), way(r)), t(four(r.now), 13, "semibold", { monospacedDigit: true })))), again("bottomTrailing")));
    const xl = f === "extraLarge", rh = xl ? 52 : 42, gh = ch - 138 - rest.length * rh, lo = Math.min(...a.days), hi = Math.max(...a.days);
    return VStack(col, HStack({ spacing: 12, height: 44, align: "top", maxWidth: "infinity" }, VStack({ align: "leading", spacing: 6, ...LEFT }, t("Dollar rates", 17, "semibold"), second(day)), again("topTrailing")),
      HStack({ spacing: 12, height: 62, margin: { vertical: 16 } }, coin(a.code, 60, 28), lead("1 USD in " + a.code, a)),
      xl ? VStack({ align: "leading", spacing: 8, height: gh, maxWidth: "infinity" }, Chart({ type: "line", data: a.days, color: GOLD, lineWidth: 3, smooth: true, fill: { from: 0.2, to: 0 }, mark: { at: -1, dot: 10 }, xAxis: false, yAxis: false, height: gh - 26, maxWidth: "infinity" }),
        second("Low " + four(lo) + " \u00B7 high " + four(hi), 15, { monospacedDigit: true, height: 18 })) : bars(a, cw, gh, 10, 12),
      List({ id: "rates", spacing: 0 }, rest.map(r => HStack({ spacing: 8, height: rh, frameAlign: "bottom", maxWidth: "infinity" }, coin(r.code, xl ? 36 : 30, 15), t(r.code, 15, "semibold", { width: 40, frameAlign: "leading", padding: { leading: 4 } }), change(r, LEFT), xl ? bars(r, 52, 24, 7, 4) : null, t(four(r.now), 15, "semibold", { monospacedDigit: true, width: 58, frameAlign: "trailing" })))));
  },
};

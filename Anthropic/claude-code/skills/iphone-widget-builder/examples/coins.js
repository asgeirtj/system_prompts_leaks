// EXAMPLE, level 2. Build: prices from the net: the chart is the hero. The request: "widget idea: bitcoin and ethereum price with 24h change and a sparkline"
// Deep blue. Motif: a gold coin with its sign, the day as a flat area from edge to edge, the ground of what stands under it. Green or red says only the change. Learn: `system` in color, load() and its failure, a Chart in a fullBleed root, Refresh from medium on.
// widget.json: "updates": [{"kind": "poll", "origin": "inferred", "minutes": 15}]
// look: {"level":2,"idea":"Where bitcoin and ether stand, and which way they go","hero":"The price under its name, over the day as a filled area","verdict":"none","archetype":"chart","palette":"deep blue, a gold coin, green for up, red for down","type":"default"}
const API = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum&sparkline=true&price_change_percentage=24h,7d";
const UP = "#7DF5B8", DOWN = "#FFB3AB", INK = "#FFFFFF", GOLD = "#FFC63A", HILL = "#6B76FF52", BLUE = { light: "#2327A0", dark: "#171A63" };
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

const { t, second, round, root } = system({ ground: BLUE, ink: INK, gray: "#FFFFFFC2", accent: GOLD }), digits = { monospacedDigit: true }, WIDE = { maxWidth: "infinity" }, LEFT = { ...WIDE, frameAlign: "leading" };
const NAMES = { bitcoin: "Bitcoin", ethereum: "Ether" }, SYM = { bitcoin: "BTC", ethereum: "ETH" };

const money = (ctx, v) => new Intl.NumberFormat(ctx.locale, { style: "currency", currency: "USD", maximumFractionDigits: v >= 1000 ? 0 : 2 }).format(v);
const tone = v => (v >= 0 ? UP : DOWN);
const signed = v => (v >= 0 ? "+" : "-") + Math.abs(v).toFixed(2) + "%";
const move = v => HStack({ spacing: 4 }, t(Math.abs(v).toFixed(2) + "%", 15, "semibold", { color: tone(v), ...digits, fixedSize: true }), Icon(v >= 0 ? "arrow-up-right" : "arrow-down-right", { label: v >= 0 ? "Up" : "Down", font: 17, weight: "semibold", color: tone(v) }));
const ridge = (c, h) => Chart({ type: "area", data: c.hours, color: HILL, smooth: true, domain: [Math.min(...c.hours), Math.max(...c.hours)], xAxis: false, yAxis: false, height: h, ...WIDE });
const coin = (d, eth) => { const o = { color: BLUE, width: d, height: d, background: eth ? INK : GOLD, clip: "circle" }; return eth ? t("Ξ", 20, "bold", o) : Icon("currency-btc", { font: d > 36 ? 40 : 20, style: "bold", ...o }); };
const hill = (o, ...kids) => VStack({ spacing: 0, background: HILL, ...WIDE, ...o }, kids);
const price = (ctx, c, size) => t(money(ctx, c.price), size, size > 20 ? "bold" : "semibold", { ...(size > 20 ? {} : digits), minScale: 0.8, contentTransition: "numericText" });
const fact = (label, value, align = "leading", color = INK) => VStack({ align, spacing: 4, ...WIDE, frameAlign: align }, t(value, 13, "semibold", { ...digits, color }), second(label, 13));
const link = (c, ...kids) => Link("https://www.coingecko.com/en/coins/" + c.id, ...kids);

widget = {
  layout: 2,
  initialState: { coins: [] },
  refreshMinutes: 15,
  async load(ctx) {
    const list = await (await fetch(API)).json();
    ctx.state.coins = ["bitcoin", "ethereum"].map(id => list.find(c => c.id === id)).filter(Boolean).map(c => ({
      id: c.id, price: c.current_price, high: c.high_24h, low: c.low_24h, day: c.price_change_percentage_24h, week: c.price_change_percentage_7d_in_currency,
      open: c.current_price / (1 + c.price_change_percentage_24h / 100),
      hours: c.sparkline_in_7d.price.slice(-25).map(v => Math.round(v * 100) / 100), days: c.sparkline_in_7d.price.filter((_, i) => i % 4 === 0).map(v => Math.round(v * 100) / 100) }));
  },
  leftOut: { small: ["refresh"] },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  render(ctx) {
    const [btc, eth] = ctx.state.coins, f = ctx.family, H = ctx.height;
    const card = { ...root, fullBleed: true, padding: 0, spacing: 0 }, gap = Spacer({ minLength: 4 });
    if (!btc || !eth) return VStack(card, HStack({ ...LEFT, padding: 16 }, coin(56)), gap, hill({ padding: 20, height: H * 0.4, frameAlign: "bottom" }, t(ctx.loadError ? "No prices now" : "Getting prices", 15, "semibold", LEFT)));
    const again = ZStack({ padding: 16 }, round("arrow-clockwise", "Refresh", "refresh", undefined, { background: BLUE, border: { color: "#FFFFFF4D", width: 1 }, clip: "circle" }));
    const lead = (c, size) => link(c, HStack({ spacing: 12 }, coin(size > 20 ? 56 : 44, c === eth), VStack({ align: "leading", spacing: size > 20 ? 2 : 6 }, HStack({ spacing: 8 }, second(NAMES[c.id]), move(c.day)), price(ctx, c, size))));
    if (f === "small") return VStack(card, VStack({ align: "leading", spacing: 4, ...LEFT, padding: { horizontal: 20, top: 16 } }, HStack({ spacing: 8, margin: { leading: -4 } }, coin(36), VStack({ align: "leading", spacing: 4 }, second(SYM[btc.id], 13), t(signed(btc.day), 13, "semibold", { color: tone(btc.day), ...digits }))), price(ctx, btc, 28)),
      gap, ridge(btc, H - 142), hill({ padding: { horizontal: 20, top: 6, bottom: 20 } }, HStack({ spacing: 4 }, second(SYM[eth.id], 15, LEFT), t(money(ctx, eth.price), 15, "semibold", { color: tone(eth.day), ...digits, fixedSize: true }))));
    if (f === "medium") return ZStack({ ...card, align: "bottomTrailing" }, VStack({ spacing: 0, ...FULL },
      HStack({ align: "top", spacing: 8, padding: { horizontal: 20, top: 20 } }, lead(btc, 34), Spacer({ minLength: 0 }), link(eth, VStack({ align: "trailing", spacing: 6 }, second(NAMES[eth.id]), price(ctx, eth, 15), move(eth.day)))),
      gap, ridge(btc, H - 116), hill({ height: 20 })), again);
    const big = f === "extraLarge", room = H - (big ? 308 : 268), air = big ? 20 : 12;
    const block = (c, size, pad) => VStack({ align: "leading", spacing: air, ...LEFT, padding: { horizontal: 20, top: pad, bottom: air - 4 } }, lead(c, size),
      HStack({ spacing: 8, ...WIDE }, fact("24 h high", money(ctx, c.high)), fact("24 h low", money(ctx, c.low)), fact("7 days", signed(c.week), "trailing", tone(c.week))));
    return ZStack({ ...card, align: "topTrailing" }, VStack({ ...FULL, spacing: 0 }, block(btc, 34, 20), gap, ridge(btc, Math.round(room * 0.58)),
      hill({}, block(eth, 20, air), ridge(eth, Math.round(room * 0.42)), hill({ height: 16 }))), again);
  },
};

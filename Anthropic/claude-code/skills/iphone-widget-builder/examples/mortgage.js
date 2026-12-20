// EXAMPLE, level 1. Build: a sum that is paid off: 1 exact number, 1 sign with the share, 1 bar to a key, a table by year. The request: "I want a widget for my home screen. mortgage payoff progress: 412k original, 371,200 left, 2.9%, 2,150 a month. show how much is paid and when it's done"
// Level 1, calm: flat teal, white ink, 1 peach accent for what is paid. Learn: 1 hero number and 1 motif, a flat sign that holds the share paid over 1 thick bar that ends at a key; what stands over a List has a set height; the List holds only the rows that fit; the numbers are worked out in code.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 43200}]
// look: {"idea":"How much is paid, and when it is done","hero":"The exact sum that is paid, a sign with the share, a bar to a key","verdict":"none","archetype":"level","palette":"teal, white ink, peach for what is paid","type":"default, sum 34 under its label"}
const LOAN = { original: 412000, balance: 371200, rate: 0.029, payment: 2150, asOf: [2026, 10] };   // the balance of November 2026 (month: 0 to 11). One payment in each month after it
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
const P = (light, dark) => ({ light, dark }), INK = "#FFFFFF", PEACH = P("#FFDDB8", "#FFD2A3"), ON = "#064349", LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const { t, second, hero, root } = system({ ground: P("#005A60", "#064349"), well: P("#00474D", "#043238"), ink: INK, gray: P("#FFFFFFB3", "#FFFFFFB3"), accent: PEACH });
// The schedule: bal[k] is the balance after k payments. Each month: interest on the balance, then the payment. The last payment is smaller.
function plan(ctx) {
  const now = new Date(ctx.now), r = LOAN.rate / 12, bal = [LOAN.balance], cost = [0];
  while (bal[bal.length - 1] > 0.005 && bal.length < 1200) { const b = bal[bal.length - 1], i = b * r; bal.push(Math.max(0, b + i - Math.min(LOAN.payment, b + i))); cost.push(i); }
  const n = bal.length - 1, gone = Math.max(0, Math.min(n, (now.getFullYear() - LOAN.asOf[0]) * 12 + now.getMonth() - LOAN.asOf[1])), end = new Date(LOAN.asOf[0], LOAN.asOf[1] + n, 1);
  const years = []; for (let y = Math.min(now.getFullYear(), end.getFullYear()); y <= end.getFullYear(); y++) { const b = bal[Math.max(0, Math.min(n, (y - LOAN.asOf[0]) * 12 + 11 - LOAN.asOf[1]))]; years.push({ year: y, left: b, share: 1 - b / LOAN.original }); }
  return { left: bal[gone], paid: LOAN.original - bal[gone], share: 1 - bal[gone] / LOAN.original, months: n - gone, end, years, interest: cost.slice(gone + 1).reduce((a, b) => a + b, 0) };
}
widget = {
  layout: 2,
  initialState: {}, refreshMinutes: 720,
  timeline(ctx) { const d = new Date(ctx.now); return [{ at: new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime() + 1000, state: {} }]; },   // the next payment
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, p = plan(ctx), xl = f === "extraLarge";
    const money = v => new Intl.NumberFormat(ctx.locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(v);
    const pct = v => new Intl.NumberFormat(ctx.locale, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v);
    const done = new Intl.DateTimeFormat(ctx.locale, { month: "short", year: "numeric" }).format(p.end), span = Math.floor(p.months / 12) + "y " + (p.months % 12) + "mo";
    const MINE = { monospacedDigit: true, privacy: true }, col = { ...root, align: "leading", spacing: 0 }, end = p.months ? done : "Paid off";
    const sum = (label, size) => hero(label, money(p.paid), size, { minScale: 0.8, privacy: true });
    // The sign: 1 flat block with the share. The bar: a track, the part that is paid, the key at its end.
    const sign = (line, font, o) => VStack({ spacing: 4, background: PEACH, cornerRadius: 16, accentable: true, margin: { trailing: -4, top: -4 }, ...o },
      t(p.months ? pct(p.share) : "100%", font, "bold", { color: ON, privacy: true }), line ? t(line, 15, "regular", { color: ON, privacy: true }) : null);
    const bar = h => { const w = W - 40 - 28; return HStack({ spacing: 8, height: 20, label: "Share paid" }, ZStack({ align: "leading", width: w, height: h }, Capsule({ fill: "#FFFFFF26" }),
      Capsule({ fill: PEACH, width: Math.max(h, w * p.share), privacy: true, accentable: true })), Icon("key", { font: 17, style: "fill", color: PEACH, width: 20, height: 20, frameAlign: "trailing" })); };
    const state = (s, font, o) => t(s, font, "semibold", { color: PEACH, ...MINE, ...o }), gap = Spacer({ minLength: 0 }), of = "of " + money(LOAN.original / 1000) + "K";
    if (f === "small") return VStack(col, sum("Mortgage paid", 28), gap, bar(10), gap, HStack({ spacing: 0, align: "bottom", maxWidth: "infinity" },
      VStack({ align: "leading", spacing: 4, ...LEFT }, second("Done", 13), state(end, 13)), sign(null, 15, { width: 58, height: 40, cornerRadius: 12, margin: { trailing: -4, bottom: -4 } })));
    const head = VStack({ align: "leading", spacing: 0, height: 122, maxWidth: "infinity" }, HStack({ spacing: 12, align: "top" }, VStack(LEFT, sum("Mortgage paid")), sign(of, 28, { width: 108, height: 74 })), gap, bar(12),
      HStack({ padding: { top: 6 }, maxWidth: "infinity" }, second(money(p.left) + " left", 13, MINE), Spacer(), state(p.months ? "Done " + done + " · " + span : end, 13)));
    if (f === "medium") return VStack(col, head);
    if (!p.months) return VStack(col, sum("Mortgage paid"), state(end, 15, { padding: { top: 6, bottom: 16 } }), bar(12), sign(of, 48, { ...FULL, margin: { horizontal: -4, bottom: -4, top: 16 } }));   // no table: the sign fills the room
    // The balance at each year's end, down to 0.
    const curve = VStack({ spacing: 4, padding: { top: 20 }, maxWidth: "infinity", height: 140, frameAlign: "top" },
      Chart({ type: "line", data: p.years.map(y => ({ x: String(y.year), y: Math.round(y.left) })), color: PEACH, lineWidth: 3, fill: { from: 0.2, to: 0 }, domain: [0, LOAN.original], mark: { at: 0, dot: 10 }, xAxis: false, yAxis: false, height: 100, maxWidth: "infinity", privacy: true }),
      HStack({ maxWidth: "infinity" }, second(p.years[0].year, 13), Spacer(), second(money(p.interest) + " interest to go", 13, MINE), Spacer(), second(p.end.getFullYear(), 13, MINE)));
    const room = H - 40 - 122 - (xl ? 140 : 0) - 44, n = Math.min(7, Math.floor(room / 30)), h = Math.floor(room / n), some = p.years.filter((_, i, all) => Math.floor((i + 1) * n / all.length) > Math.floor(i * n / all.length));   // n milestones, the last year among them
    const row = y => HStack({ spacing: 8, height: h, frameAlign: "bottom", maxWidth: "infinity" }, t(y.year, 15, "semibold", { ...MINE, ...LEFT }), second(money(y.left), 15, { width: 96, frameAlign: "trailing", ...MINE }), t(pct(y.share), 15, "semibold", { color: PEACH, width: 72, frameAlign: "trailing", ...MINE }));
    return VStack(col, head, xl ? curve : null, List({ id: "years", spacing: 0 }, Header({ height: 44, frameAlign: "bottom" }, second("Balance at year end", 15, LEFT)), some.map(row)));
  },
};

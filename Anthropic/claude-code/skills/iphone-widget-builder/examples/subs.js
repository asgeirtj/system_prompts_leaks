// EXAMPLE, level 3. Build: money with dates: price chips lead the rows, the month is a line. The request: "subscription tracker: netflix 15.49 on the 3rd, spotify 11.99 on the 12th, icloud 2.99 on the 20th, gym 45 on the 1st, nyt 4 on the 25th. total per month and what's next - as a home screen widget"
// Level 3, flat plum: the sum, price chips that lead the rows, the month as a line with a dot for each charge; the next one is pink. Learn: dates that repeat, money, a shape beside rows.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 1440}]
// look: {"idea":"What is charged next, and what the month costs","hero":"The sum; price chips lead the rows, the month is a line with a dot for each charge, the next one pink","verdict":"in 6 days / tomorrow / today","archetype":"arc","palette":"plum, white ink, pink chips","type":"default, total 34"}
const SUBS = [{ name: "Netflix", cost: 15.49, day: 3 }, { name: "Spotify", cost: 11.99, day: 12 }, { name: "iCloud", cost: 2.99, day: 20 }, { name: "Gym", cost: 45, day: 1 }, { name: "NYT", cost: 4, day: 25 }];
// from parts.js, as they are
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const pin = (...kids) => ZStack({ align: "topLeading", ...FULL, frameAlign: "topLeading" }, kids);
// from parts.js, as it is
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
const P = (light, dark) => ({ light, dark }), INK = "#FFFFFF", SOFT = P("#FFFFFFB3", "#FFFFFFB3"), LIT = "#FFA3C8", PAID = "#B67BBE", TONE = P("#7B2F86", "#692873"), LEFT = { maxWidth: "infinity", frameAlign: "leading" }, MINE = { monospacedDigit: true, privacy: true };
const { ground, t, second, tile, hero, pair, chip, root } = system({ ground: P("#4C1553", "#3D1043"), well: P("#3A0F40", "#2D0B32"), ink: INK, gray: SOFT, accent: LIT });
const money = (ctx, v) => new Intl.NumberFormat(ctx.locale, { style: "currency", currency: "USD" }).format(v);

// from parts.js, as it is
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
widget = {
  layout: 2,
  initialState: {}, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },   // the mark of today moves on at midnight
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family;
    const now = new Date(ctx.now), y = now.getFullYear(), m = now.getMonth(), today = now.getDate(), days = new Date(y, m + 1, 0).getDate();
    const list = SUBS.map(s => { const here = Math.min(s.day, days) >= today, at = new Date(y, m + (here ? 0 : 1), Math.min(s.day, new Date(y, m + (here ? 1 : 2), 0).getDate()));
      return { ...s, at, paid: !here, wait: Math.round((at - new Date(y, m, today)) / 86400000) }; }).sort((a, b) => a.at - b.at);
    const next = list[0], total = SUBS.reduce((sum, s) => sum + s.cost, 0), left = list.filter(s => !s.paid).reduce((sum, s) => sum + s.cost, 0);
    const when = s => (s.wait === 0 ? "today" : s.wait === 1 ? "tomorrow" : "in " + s.wait + " days");
    const date = s => new Intl.DateTimeFormat(ctx.locale, { month: "short", day: "numeric" }).format(s.at);
    const most = Math.max(...SUBS.map(s => s.cost));
    // The month as a line of w: filled up to today, a dot of up to d for each charge. The square root keeps a small amount visible beside a large one.
    const month = (w, d, all) => { const place = n => d / 2 + (w - d) * (Math.min(n, days) - 1) / (days - 1), at = { height: 4, offset: { y: d / 2 - 2 } };
      return ZStack({ width: w, height: d + 22, label: "The charges of this month by day" }, pin(
        Capsule({ fill: TONE, width: w, ...at }), Capsule({ fill: PAID, width: place(today), ...at }),
        [...SUBS].sort((a, b) => b.cost - a.cost).map(s => { const on = s.name === next.name, r = Math.max(on ? d * 0.8 : d / 2, Math.sqrt(s.cost / most) * d), x = place(s.day);
          return [[ground, r + 4], [on ? LIT : Math.min(s.day, days) < today ? PAID : INK, r]].map(([fill, n]) => Circle({ fill, width: n, height: n, privacy: true, offset: { x: x - n / 2, y: (d - n) / 2 }, accentable: on && n === r })).concat(
            all || on ? Text(String(s.day), { font: 13, weight: "semibold", color: on ? LIT : SOFT, width: 20, offset: { x: Math.min(w - 20, Math.max(0, x - 10)), y: d + 6 } }) : []); }))); };
    const col = { ...root, align: "leading", spacing: 0 }, high = { ...col, padding: { horizontal: 4, bottom: 4 } }, xl = f === "extraLarge";
    const sum = hero("A month", money(ctx, total), 34, { minScale: 0.8, privacy: true });
    const price = (s, font, o) => chip(money(ctx, s.cost), font, { padding: 0, cornerRadius: 12, accentable: true, ...MINE, ...o });
    const cap = Header({ height: 32, spacing: 4 }, t("Next", 17, "semibold", LEFT));
    if (f === "small") return VStack(high, List({ id: "subs", spacing: 0 }, cap, list.map(s => VStack({ align: "leading", spacing: 0, height: H - 68, padding: { top: 2 }, maxWidth: "infinity" }, price(s, 17, { width: 84 }), Spacer({ minLength: 0 }), pair(s.name, when(s))))));
    if (f === "medium") return HStack({ ...high, spacing: 20, align: "top" }, VStack({ align: "leading", spacing: 0, width: 122, height: H - 36, padding: { top: 8 }, frameAlign: "leading" }, sum, Spacer({ minLength: 0 }), month(122, 12)),
      List({ id: "subs", spacing: 0 }, cap, list.map(s => HStack({ spacing: 10, height: (H - 68) / 2, frameAlign: "bottom", maxWidth: "infinity" }, price(s, 15, { width: 68 }), pair(s.name, when(s), 13)))));
    const soon = t(next.name + " " + when(next), 15, "regular", { color: LIT }), d = xl ? 22 : 18, head = xl ? 160 : 66, h = (H - 40 - head - d - 30) / list.length;
    const row = s => HStack({ spacing: 12, height: h, maxWidth: "infinity" }, price(s, 15, { width: 72, height: xl ? 40 : 32, cornerRadius: xl ? 12 : 10 }), xl ? pair(s.name, when(s)) : t(s.name, 15, "semibold", LEFT), second((s === next && !xl ? when(s) + " · " : "") + date(s), 15, { fixedSize: true, color: s === next ? LIT : SOFT }));
    return VStack(col, VStack({ align: "leading", spacing: 6, height: head, maxWidth: "infinity", frameAlign: "topLeading" },
        xl ? HStack({ spacing: 12, height: 44, align: "top", margin: { bottom: 10 } }, tile("credit-card"), VStack({ align: "leading", spacing: 6 }, t("Subscriptions", 17, "semibold"), soon)) : null, sum,
        xl ? second(money(ctx, left) + " still to come this month", 15, MINE) : null),
      List({ id: "subs", spacing: 0 }, list.map(row)), VStack({ margin: { top: 8 } }, month(W - 40, d, true)));
  },
};

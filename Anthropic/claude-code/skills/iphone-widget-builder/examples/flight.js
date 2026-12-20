// EXAMPLE, level 3. Build: 1 event in 5 states. The request: "a widget for my flight UA 1452 from SFO to Denver on Dec 19 at 8:20 AM, gate F14, seat 14A, lands 11:52 AM at gate B28"
// Learn: states from 2 moments, a live Text, 2 zones, a date that comes once. Make up no delay, and mark a usual time as such.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 1440}]
// look: {"idea":"My gate sign","hero":"The time","verdict":"In 11 days","archetype":"number","palette":"black, white, yellow","type":"default, 34"}
const MIN = 60000, A = { code: "SFO", gate: "F14", zone: "America/Los_Angeles", name: "PT", utc: 980 * MIN }, B = { code: "DEN", gate: "B28", zone: "America/Denver", name: "MT", utc: 1132 * MIN };   // 16:20 and 18:52 UTC: work these out for the date of the flight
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
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysUntil = (when, now, zone) => dayOf(when, zone) - dayOf(now, zone);
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const P = (light, dark) => ({ light, dark }), WIDE = { maxWidth: "infinity" }, FIX = { fixedSize: true }, LEFT = { ...WIDE, frameAlign: "leading" }, SIGN = P("#FFC933", "#F2BC28");
const { ground, gray, t, second, hero, pair, box, root: base } = system({ ground: P("#15171A", "#0C0D0F"), well: P("#24272D", "#1C1E23"), ink: "#FFFFFF", gray: "#FFFFFFB3", accent: SIGN }), root = { ...base, align: "leading", spacing: 0 };
const day = dayAt(2026, 12, 19), off = day * DAY + A.utc, on = day * DAY + B.utc, board = off - 40 * MIN, HIDE = { privacy: true };

widget = {
  layout: 2, initialState: {}, refreshMinutes: 720,
  timeline({ now }) { const at = [board, ...Array.from({ length: 10 }, (_, i) => off + i * 15 * MIN), on];
    return [...midnights(now), ...at.filter(x => x > now && x < now + 3 * DAY).map(at => ({ at, state: {} }))].sort((x, y) => x.at - y.at); },
  relevantNow({ now }) { return now >= board && now < on; },
  render(ctx) {
    const { family: f, now, locale } = ctx, n = daysUntil(off, now, ctx.timeZone), up = now >= off, done = now >= on, end = up ? B : A, mid = f === "medium";
    const hm = (x, p) => formatOf(locale, { timeStyle: "short", hour12: ctx.units.hours === 12, timeZone: p.zone }).format(x), zoned = (x, p) => hm(x, p) + " " + p.name;
    const gap = (min = 0) => Spacer({ minLength: min }), icon = (name, color, o) => Icon(name, { font: 17, color, ...o }), arrow = icon("arrow-up-right", ground, { style: "bold" });
    const S = { font: 13, weight: "semibold", color: SIGN, lineLimit: 1 }, D = { color: ground, ...LEFT }, sign = { background: SIGN, cornerRadius: 16 }, live = !done && (n < 1 || now >= board);
    const state = HStack({ spacing: 4, ...LEFT }, Text(done ? (n < 0 && f === "small" ? "Was on " + sayDay(day, locale, { month: "short", day: "numeric" }) : "Landed, by plan") : up ? "Lands in" : live ? "Leaves in" : n > 1 ? "In " + count(n, "day") : "Tomorrow", { ...S, ...FIX }),
      live ? Text({ date: up ? on : off, style: "timer" }, { ...S, monospacedDigit: true }) : null), time = hm(up ? on : off, end);
    if (f === "small") return VStack(root, hero("UA 1452 · " + end.name, time, 28, { minScale: 0.8 }), state, gap(8),
      HStack({ ...sign, ...WIDE, height: 44, spacing: 6, padding: { horizontal: 12 }, margin: { horizontal: -4, bottom: -4 } }, arrow, t("Gate " + end.gate, 15, "bold", { ...D, ...HIDE })));
    const bar = (fill, o = WIDE) => Capsule({ fill, height: 2, ...o }), dot = o => Circle({ width: 8, height: 8, ...o });
    const route = HStack({ spacing: 8 }, t(A.code, 15, "bold", FIX), up ? [dot({ fill: SIGN }), bar(SIGN, done ? WIDE : { width: 2 + (now - off) / (on - off) * (ctx.width - 200) })] : null,
      icon("airplane", SIGN, { style: "fill", rotation: 90 }), done ? null : [bar("#FFFFFF33"), dot({ stroke: gray, lineWidth: 2 })], t(B.code, 15, "bold", FIX));
    const top = HStack({ align: "top", spacing: 16, height: 122 },
      VStack({ ...sign, spacing: 0, width: 108, height: 130, padding: 14, margin: { vertical: -4, leading: -4 } }, HStack({}, t("Gate", 15, "semibold", D), arrow), gap(), t(end.gate, 34, "bold", { ...D, ...HIDE }), t("at " + end.code, 15, "regular", D)),
      VStack({ align: "leading", spacing: 4, ...FULL }, hero("UA 1452 " + (up ? "in" : "to") + " Denver", time), gap(), state,
        second(sayDay(day, locale) + " · " + end.name + (mid ? " · seat 14A" : ""), 13, mid ? HIDE : {})));
    if (mid) return VStack(root, top);
    const fact = (name, a, b) => HStack({ spacing: 12 }, icon(name, gray), pair(a, b));
    return VStack(root, top, gap(16), route, HStack({ padding: { top: 8 } }, second(zoned(off, A), 13), gap(), second("2 h 32 min", 13), gap(), second(zoned(on, B), 13)), gap(16),
      f === "large" ? null : [VStack({ spacing: 16 }, fact("check-circle", "Check-in from " + sayDay(day - 1, locale), zoned(off, A) + ", 24 hours before"), fact("ticket", "Boarding about " + zoned(board, A), "The usual time"), fact("clock", "Denver is 1 hour ahead", "Mountain Time")), gap(16)],
      box({ padding: 16, margin: { horizontal: -4, bottom: -4 } }, HStack({ spacing: 16 }, pair("Seat 14A", "UA 1452", 15, HIDE), pair("Gate " + (up ? A : B).gate, up ? "Left from SFO" : "Arrival in Denver", 15, HIDE))));
  },
};

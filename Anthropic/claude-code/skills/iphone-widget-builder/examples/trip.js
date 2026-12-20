// EXAMPLE, level 3. Build: days left to 1 date, with a list to tick. The request: "countdown widget for my trip to Lisbon on Jan 16 with a checklist: check in, pack bag, book taxi, print tickets"
// The days lead, under their label. Learn: days from parts.js, a Button for each row, reset, undo of the last tick in small, the day itself and the days after it, 1 box of public facts. Make up no flight, seat or hotel.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 1440}]
// look: {"idea":"Days to Lisbon, and what is still to do","hero":"The days left","verdict":"4 to do","archetype":"number","palette":"flat raspberry, white ink, deeper in dark","type":"default, days bold"}
const TRIP = [2027, 1, 16];   // it comes once: the year is fixed
const ITEMS = [["Check in", "Opens", 1], ["Pack bag", "Best by", 2], ["Book taxi", "Best by", 3], ["Print tickets", "Best by", 1]];   // days before the trip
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
const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" }, INK = "#FFFFFF", SOFT = P("#FFFFFFCC", "#FFFFFFB3"), WELL = P("#921A41", "#5A0F29"), AGAIN = "arrow-counter-clockwise";
const { t, second, quiet, round, hero, pair, box, root: base } = system({ ground: P("#B0204F", "#741536"), well: WELL, ink: INK, gray: SOFT, accent: P("#FFD9A8", "#FFC9A0") });

widget = {
  layout: 2,
  initialState: { done: [] }, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    toggle(ctx, a) { const d = ctx.state.done; ctx.state.done = d.includes(a.name) ? d.filter(n => n !== a.name) : [...d, a.name]; },
    reset(ctx) { ctx.state.done = []; },
  },
  render(ctx) {
    const f = ctx.family, xl = f === "extraLarge", trip = dayAt(...TRIP), n = daysUntil(trip, ctx.now, ctx.timeZone), done = ctx.state.done, on = name => done.includes(name), next = ITEMS.find(i => !on(i[0]));
    const root = { ...base, align: "leading", spacing: 0 }, gap = min => Spacer({ minLength: min }), date = second(n < 0 ? count(-n, "day") + " ago" : sayDay(trip, ctx.locale));
    const days = n > 0 ? hero("Lisbon in", count(n, "day"), n > 99 ? 28 : 34, { minScale: 0.8 }) : n ? hero("Lisbon was", sayDay(trip, ctx.locale, { month: "short", day: "numeric" }), 34, { minScale: 0.8 }) : hero("Lisbon", "Today");
    const ring = name => Icon(on(name) ? "check-circle" : "circle", { style: on(name) ? "fill" : "regular", label: on(name) ? "Done" : "Not done", font: f === "small" || f === "medium" ? 17 : 20, color: on(name) ? INK : SOFT });
    const tick = (name, o, words) => Button({ action: "toggle", args: { name } }, HStack({ spacing: 8, maxWidth: "infinity", ...o }, ring(name), words));
    if (f === "small") { const key = { height: 44, spacing: 6, padding: { leading: 12, trailing: 8 }, background: WELL, cornerRadius: 16, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } };
      // Undo takes the place of the last tick, not Reset: a second tap must not clear the list.
      return VStack(root, ZStack({ align: "topTrailing" }, HStack(LEFT, days), next ? null : round(AGAIN, "Reset", "reset", {}, { frameAlign: "topTrailing" })), gap(8), next ? tick(next[0], key, t(next[0], 15, "semibold", { minScale: 0.87, ...LEFT }))
        : Button({ action: "toggle", args: { name: done.at(-1) } }, HStack(key, Icon("arrow-bend-up-left", { font: 17, color: INK }), t("Undo", 15, "semibold", LEFT)))); }
    if (f === "medium") return HStack({ ...root, align: "top", spacing: 12 }, VStack({ align: "leading", spacing: 0, width: 130, maxHeight: "infinity" }, days, gap(0),
        HStack({ align: "bottom", spacing: 0, height: 32, ...LEFT, frameAlign: "bottomLeading" }, date, gap(0), next ? null : round(AGAIN, "Reset", "reset", {}, { frameAlign: "bottomTrailing" }))),
      box({ spacing: 0, ...FULL, padding: { horizontal: 12 }, margin: { vertical: -4, trailing: -4 } }, ITEMS.map(([name]) => tick(name, { height: 32 }, on(name) ? second(name, 13, LEFT) : t(name, 13, "semibold", LEFT)))));
    const head = HStack({ align: "top", spacing: 8 }, days, gap(0), VStack({ align: "trailing", spacing: next ? 6 : 8 }, date,
      ZStack({ height: 32, frameAlign: "topTrailing" }, next ? second(done.length ? done.length + " of " + ITEMS.length + " done" : ITEMS.length + " to do") : quiet("Reset", "reset", {}, { margin: { trailing: -4 } }))));
    const rows = VStack({ spacing: 14 }, ITEMS.map(([name, says, before]) => tick(name, { spacing: 12, height: 44 }, pair(name, says + " " + sayDay(trip - before, ctx.locale, { weekday: "long", month: "short", day: "numeric" }), 15, on(name) ? { color: SOFT } : {}))));
    if (!xl) return VStack(root, head, gap(8), rows);
    const ahead = new Date(trip * DAY).getTimezoneOffset() / 60;   // in January Lisbon has UTC
    const fact = (icon, a, b) => HStack({ spacing: 12 }, Icon(icon, { font: 17, color: INK }), pair(a, b));
    return VStack(root, head, Spacer({ minLength: 20, maxHeight: 20 }), rows, gap(12), box({ spacing: 16, padding: 16, margin: { horizontal: -4, bottom: -4 } },
      fact("clock", ahead ? count(Math.abs(ahead), "hour") + (ahead > 0 ? " ahead of you" : " behind you") : "Same time as here", "Western European Time in Lisbon"),
      fact("cloud-sun", "Around " + (ctx.units.temperature === "fahrenheit" ? "59°F" : "15°C") + ", some rain", "Usual high in mid-January"), fact("currency-eur", "Euro, plugs of type F", "230 volts, 2 round pins")));
  },
};

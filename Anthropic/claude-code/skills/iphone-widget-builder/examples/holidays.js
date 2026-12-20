// EXAMPLE, level 2. Build: dates to come: a calendar leaf holds the next date, date chips lead the rows. The request: "i'd like a widget. show the next US public holidays and how many days until each"
// Level 2: the days to the next date lead, with its leaf, on a flat cobalt; the dates after it are a List. Learn: dates from rules, whole rows, the year as dots.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 1440}]
// look: {"idea":"Which public holiday comes next, and in how many days","hero":"The days left, under the holiday's name","verdict":"none","archetype":"number","palette":"flat cobalt, white leaf with a red band, navy date chips, deeper cobalt in dark mode","type":"default, hero bold, names semibold"}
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
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" }, INK = "#FFFFFF", NAVY = "#0E2470", RED = "#D92B3A";
const { t, second, hero, pair, chip, box, well, root: base } = system({ ground: P("#1F4BE0", "#15318F"), well: P("#15359F", "#0C1F5E"), ink: INK, gray: "#FFFFFFC2", accent: INK });
// The motif: a calendar leaf, a red band over a white page.
const leaf = (head, o, ...page) => VStack({ spacing: 0, background: INK, cornerRadius: 16, ...o }, t(head, 15, "bold", { height: 30, maxWidth: "infinity", background: RED }), VStack({ spacing: 2, ...FULL }, page));
// The 11 federal holidays of a year. nth(y, month, weekday, n): the n-th such weekday of the month. last: the last one. Months from 0, Sunday is 0.
const nth = (y, m, wd, n) => new Date(y, m, 1 + (wd - new Date(y, m, 1).getDay() + 7) % 7 + (n - 1) * 7);
const last = (y, m, wd) => { const end = new Date(y, m + 1, 0); return new Date(y, m, end.getDate() - (end.getDay() - wd + 7) % 7); };
const year = y => [["New Year's Day", new Date(y, 0, 1)], ["Martin Luther King Jr. Day", nth(y, 0, 1, 3), "MLK Day"], ["Washington's Birthday", nth(y, 1, 1, 3), "Presidents Day"], ["Memorial Day", last(y, 4, 1)], ["Juneteenth", new Date(y, 5, 19)], ["Independence Day", new Date(y, 6, 4), "July 4th"],
  ["Labor Day", nth(y, 8, 1, 1)], ["Columbus Day", nth(y, 9, 1, 2)], ["Veterans Day", new Date(y, 10, 11)], ["Thanksgiving", nth(y, 10, 4, 4)], ["Christmas Day", new Date(y, 11, 25)]];

widget = {
  layout: 2,
  initialState: {}, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },   // the count goes down at midnight, with no code that runs then
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, now = new Date(ctx.now), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), y = today.getFullYear();
    const fmt = (at, o) => new Intl.DateTimeFormat(ctx.locale, o).format(at);
    // A fixed date on a Saturday gives the Friday off, one on a Sunday the Monday.
    const list = [...year(y), ...year(y + 1)].filter(h => h[1] >= today).slice(0, 11).map(([name, at, short]) => ({ name, short: short || name, at, left: Math.round((at - today) / 86400000),
      off: at.getDay() === 6 ? new Date(at.getFullYear(), at.getMonth(), at.getDate() - 1) : at.getDay() === 0 ? new Date(at.getFullYear(), at.getMonth(), at.getDate() + 1) : null }));
    const next = list[0], rest = list.slice(1), xl = f === "extraLarge", num = { monospacedDigit: true };
    const left = h => h.left ? h.left + (h.left > 1 ? " days" : " day") : "Today", on = { color: NAVY, minScale: 0.8 };
    const days = (h, o) => leaf(date(h), o, second(h.short, 15, { color: NAVY + "B3" }), t(left(h), 28, "bold", { ...on, contentTransition: "numericText" }));
    const date = h => fmt(h.at, { weekday: "short", month: "short", day: "numeric" });
    const dayOff = h => fmt(h.at, { weekday: "long" }) + (h.off ? " · off " + fmt(h.off, { weekday: "short" }) : "");
    const root = { ...base, spacing: 0, align: "leading", padding: 0 }, short = h => fmt(h.at, { month: "short", day: "numeric" });
    const dates = (title, font, rows) => List({ id: "holidays", spacing: 0 }, Header({ height: 32, padding: { leading: f === "medium" ? 0 : 4 } }, t(title, font, "semibold", LEFT)), rows);
    const stamp = (text, font, o) => chip(text, font, { color: INK, background: well, padding: 0, ...o });
    if (f === "small") return VStack(root, dates("Next", 15, list.map(h => days(h, { height: H - 64 }))));
    if (f === "medium")   // the days lead at the left, the dates after it are a List with pages
      return HStack({ ...root, spacing: 14, align: "top" }, days(next, { width: 130 }),
        dates("Then", 15, rest.map(h => HStack({ spacing: 10, height: (H - 64) / 2, frameAlign: "bottom" }, stamp(short(h).replace(" ", "\n"), 13, { width: 46, height: 42, lineLimit: 2, lineGap: 0, textAlign: "center" }), pair(h.short, left(h), 13, num)))));
    // Large and extraLarge: the same lead, then whole rows. extraLarge adds the year as dots, 1 for each week.
    const top = 108, dots = (W - 56) * 4 / 13, weeks = xl ? 50 + dots + 8 : 0, room = H - 32 - top - weeks - 32, rh = room / Math.min(7, Math.floor(room / 36));
    const row = h => HStack({ spacing: 12, height: rh, frameAlign: "bottom", padding: { trailing: 4 } }, stamp(short(h), 15, { width: 76, height: 30 }), t(h.short, 15, "semibold", LEFT), t(h.left, 15, "semibold", num));
    const marks = Array.from({ length: 52 }, (_, i) => (list.some(h => Math.floor(h.left / 7) === i) ? 1 : 0));
    return VStack(root, HStack({ spacing: 16, height: top, frameAlign: "top" }, leaf(fmt(next.at, { month: "short" }), { width: 96, height: 96 }, t(next.at.getDate(), 34, "bold", on)), VStack({ align: "leading", spacing: 6, ...LEFT }, hero(next.name, left(next)), second(dayOff(next)))),
      xl ? box({ spacing: 8, height: weeks - 8, maxWidth: "infinity", margin: { bottom: 8 } }, second("The next 52 weeks"), Dots({ data: marks, columns: 13, gap: 0.6, color: INK, empty: { color: INK, opacity: 0.2 }, height: dots, width: W - 56, label: "Weeks with a holiday" })) : null,
      dates("Then, in days", 17, rest.map(row)));
  },
};

// EXAMPLE, level 3. Build: a counter with taps on 1 flat color. The request: "make me a water tracker widget. 8 glasses a day, tap to add one"
// A counter with taps. The motif is a water level: 2 flat waves from edge to edge that rise with each glass. Learn: system() in a palette, a Path under the words, fills by opacity (white ink holds on each layer, all within 1.6 to 1), day 1 as the goal in place of a zero.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 60}]
// look: {"idea":"The widget fills with water, glass by glass","hero":"The count, over a level that rises","verdict":"On track / 2 behind / Done for today","archetype":"level","palette":"sky","type":"rounded, count 34"}
const GOAL = 8;
const P = (light, dark) => ({ light, dark });
const GROUND = P("#1A66E0", "#0F2F6B"), INK = "#FFFFFF", SOFT = "#FFFFFFE0", WAVE = P("#04205C36", "#2F7BF033"), FAINT = { color: INK, opacity: 0.25 };

const dayKey = (ms, tz) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(ms));
const hourOf = (ms, tz) => Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date(ms)));
const today = ctx => ctx.state.log[dayKey(ctx.now, ctx.timeZone)] ?? 0;   // 1 log by day, today too: yesterday is there before the first tap of today
const due = ctx => Math.max(0, Math.min(GOAL, Math.floor(((hourOf(ctx.now, ctx.timeZone) - 8) / 14) * GOAL) + 1));
function verdict(ctx, n) {
  if (n >= GOAL) return "Done for today";
  if (n === 0) return "First glass";
  return n >= due(ctx) ? "On track" : due(ctx) - n + " behind";
}
function nextBy(ctx, n) {
  if (n >= GOAL) return "See you tomorrow";
  const d = new Date(ctx.now); d.setHours(8 + Math.ceil(((n + 1) * 14) / GOAL), 0, 0, 0);
  if (d.getTime() <= ctx.now) return "Have one now";   // a time to come is never in the past
  return "Next by " + new Intl.DateTimeFormat(ctx.locale, ctx.units.hours === 12 ? { hour: "numeric", hour12: true } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
}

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

const { t, second, hero, pair, root } = system({ ground: GROUND, ink: INK, gray: SOFT, accent: INK });
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const value = (label, n) => hero(label, n ? n + " of " + GOAL : GOAL + " a day", 34, { minScale: 0.8, ...LEFT });
const add = word => Button({ action: "add" }, HStack({ spacing: 6, maxWidth: "infinity", height: 40, background: INK, clip: "capsule" },
  Icon("plus", { ...(word ? {} : { label: "Add a glass" }), font: 17, weight: "semibold", color: GROUND }), word ? t("Glass", 15, "semibold", { color: GROUND, padding: { trailing: 4 } }) : null));
const undo = n => Button({ action: "undo", hidden: n === 0 }, Icon("arrow-bend-up-left", { label: "Undo", font: 17, weight: "semibold", color: INK, width: 40, height: 40, border: { color: { color: INK, opacity: 0.4 }, width: 1 }, clip: "circle" }));
const buttons = (n, word, o) => HStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 }, ...o }, word ? [undo(n), add(word)] : [add(), undo(n)]);
// The level: low with no glass, at the top with 8. A crest is 12 pt in each family.
const wave = (y, a) => Path({ d: [["M", 0, y], ["C", 0.2, y - a, 0.3, y - a, 0.5, y], ["C", 0.7, y + a, 0.8, y + a, 1, y], ["L", 1, 1], ["L", 0, 1], ["Z"]], fill: WAVE, ...FULL });
const level = (ctx, n) => { const a = 12 / ctx.height, low = 1 - a * (ctx.height > 200 ? 6.6 : 2.4), y = low - (low - a) * Math.min(n, GOAL) / GOAL; return [wave(y - a / 2, -a), wave(y + a / 2, a)]; };

// The week: a bar for each day, as full as the day was.
function week(ctx, n, h) {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], dow = new Date(ctx.now).getDay();
  return HStack({ spacing: 0 }, days.map((day, i) => {
    const got = i === dow ? n : i < dow ? (ctx.state.log[dayKey(ctx.now - (dow - i) * 86400000, ctx.timeZone)] ?? 0) : 0;
    return [i ? Spacer({ minLength: 0 }) : null, VStack({ spacing: 6, width: 30 },
      ZStack({ align: "bottom", width: 18, height: h, clip: "capsule" }, Rectangle({ fill: FAINT }), Rectangle({ fill: INK, height: h * Math.min(got, GOAL) / GOAL })),
      t(day[0], 13, i === dow ? "semibold" : "regular", { label: day + ", " + got + " of " + GOAL, color: i === dow ? INK : SOFT }))];
  }));
}

// The plan of the day: 8 glasses from 8 AM to 10 PM.
function plan(ctx, n, rows) {
  const marks = Array.from({ length: GOAL }, (_, i) => {
    const at = 8 + 2 * i, label = ctx.units.hours === 12 ? String(((at + 11) % 12) + 1) : String(at);
    return VStack({ spacing: 4, maxWidth: "infinity" }, Capsule({ height: rows ? 16 : 10, maxWidth: "infinity", fill: i < n ? INK : FAINT, accentable: i < n }), second(label, 13));
  });
  return rows ? VStack({ spacing: 8 }, HStack({ spacing: 8 }, marks.slice(0, 4)), HStack({ spacing: 8 }, marks.slice(4))) : HStack({ spacing: 8 }, marks);
}

widget = {
  layout: 2,
  initialState: { log: {} }, refreshMinutes: 360,
  // No code runs by itself: the pictures of the next 24 hours ahead, at midnight (the glass is empty again) and at each hour of the day ("on track" moves on). refreshMinutes makes the list anew.
  timeline(ctx) { const d = new Date(ctx.now); return Array.from({ length: 24 }, (_, i) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + i + 1)).filter(at => at.getHours() === 0 || at.getHours() >= 8).map(at => ({ at: at.getTime() + 1000, state: {} })); },
  actions: {
    add(ctx) { ctx.state.log[dayKey(ctx.now, ctx.timeZone)] = Math.min(99, today(ctx) + 1); },
    undo(ctx) { if (today(ctx) > 0) ctx.state.log[dayKey(ctx.now, ctx.timeZone)] = today(ctx) - 1; },
  },
  render(ctx) {
    const n = today(ctx), f = ctx.family, big = f === "extraLarge", gap = Spacer({ minLength: 8 });
    const days = Object.values(ctx.state.log).filter(v => v >= GOAL).length;
    const words = pair(verdict(ctx, n), nextBy(ctx, n)), count = value(n ? "Glasses today" : "Glasses", n), head = s => t(s, 17, "semibold", { ...LEFT, padding: { bottom: 12 } });
    const foot = HStack({ spacing: 16, align: "bottom" }, words, buttons(n, true, { width: 156, margin: { trailing: -4, bottom: -4 } }));
    const body = f === "small" ? [value(verdict(ctx, n), n), gap, buttons(n)] : f === "medium" ? [count, gap, foot] : [count, gap,
      big ? head("Today's plan") : null, plan(ctx, n, big), gap,
      big ? head("This week") : null, week(ctx, n, big ? 72 : 48), gap,
      big ? [HStack({ spacing: 8 }, t(GOAL * 8 + " oz a day", 15, "semibold", LEFT),
        second(days ? days + (days === 1 ? " full day" : " full days") : Object.keys(ctx.state.log).some(day => day < dayKey(ctx.now, ctx.timeZone)) ? "No full day yet" : "Day 1 of your log")), gap] : null, foot];
    return ZStack({ ...root, fullBleed: true, padding: 0, design: "rounded" }, level(ctx, n), VStack({ align: "leading", spacing: 0, padding: 20, ...FULL }, body));
  },
};

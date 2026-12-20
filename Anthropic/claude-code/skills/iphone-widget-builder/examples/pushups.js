// EXAMPLE, level 3. Build: a counter toward a goal. The request: "I want a widget for my home screen. pushups challenge, 100 a day, buttons for +5 +10 +25, ring that fills up"
// A counter toward a goal. The motif: the ring is a weight plate (dark disc, 3 grips), its rim fills. Learn: the count is the hero in each size, also at 0, small = count + plate + 1 main button, medium = plate + verdict + buttons, large adds the week as 7 small plates, extraLarge a month of dots.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 1440}]
// look: {"idea":"How many of today's 100 are done","hero":"1 weight plate, its rim fills, with the count","verdict":"65 to go / Done","archetype":"ring","palette":"tomato, yellow","type":"default, count 48 bold, 34 in small and medium"}
const GOAL = 100, STEPS = [5, 10, 25];
const P = (light, dark) => ({ light, dark });
const INK = "#FFFFFF", ACCENT = P("#FFC83D", "#FFC24D"), RIM = P("#A3200E", "#66160B");
const key = (ms, tz) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(ms));
const today = ctx => (ctx.state.day === key(ctx.now, ctx.timeZone) ? ctx.state.n : 0);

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

const { t, second, main, quiet, hero, root, ground, well } = system({ ground: P("#D13218", "#8A1F11"), well: P("#7F1608", "#480E06"), ink: INK, gray: P("#F8EAE8", "#CFAEA9"), accent: ACCENT });
widget = {
  layout: 2,
  initialState: { day: "", n: 0, last: 0, log: {} }, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },   // the ring is empty again at midnight, with no tap
  actions: {
    add(ctx, a) { const s = ctx.state, k = key(ctx.now, ctx.timeZone); if (s.day !== k) { s.day = k; s.n = 0; } s.n += a.by; s.last = a.by; s.log = Object.fromEntries([...Object.entries(s.log).filter(([d]) => d !== k).slice(-34), [k, s.n]]); },
    undo(ctx) { const s = ctx.state, k = key(ctx.now, ctx.timeZone); if (s.day !== k) return; s.n = Math.max(0, s.n - s.last); s.last = 0; s.log = { ...s.log, [k]: s.n }; },
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, n = today(ctx), share = Math.min(1, n / GOAL), done = n >= GOAL;
    // The plate: a disc, a rim that fills, 3 grips (1 dashed circle), the hole or the count in the middle.
    const grips = (g, w) => Circle({ stroke: ground, lineWidth: w, lineCap: "round", dash: [g * 0.37, g * 0.677], rotation: 9, width: g, height: g });
    const hole = d => Circle({ fill: ground, width: d, height: d });
    const ring = (d, k, w, ...middle) => ZStack({ width: d, height: d }, Circle({ fill: well }), Circle({ stroke: RIM, lineWidth: w, width: d - w, height: d - w }),
      k > 0 ? Circle({ trim: [0, k], stroke: ACCENT, lineWidth: w, lineCap: "round", rotation: -90, width: d - w, height: d - w, accentable: true }) : null, middle);
    const dial = d => ring(d, share, d * 0.11, grips(d * 0.65, d * 0.06), t(n, d > (n < 100 ? 140 : 180) ? 48 : 34, "bold", { contentTransition: "numericText" }));   // 48 only where it clears the grips
    const left = done ? "Done" : GOAL - n + " to go", gap = Spacer({ minLength: 8 });
    const say = (align = "leading") => VStack({ align, spacing: 6, maxWidth: "infinity", frameAlign: align }, second("Push-ups"), t(left, 15, "semibold", { contentTransition: "numericText" }), second("of " + GOAL + " today"));
    const step = by => (by === 10 ? main : quiet)("+" + by, "add", { by }, { height: 40, padding: 0, maxWidth: "infinity" });
    const undo = side => Button({ action: "undo", hidden: !ctx.state.last || n === 0 }, Icon("arrow-bend-up-left", { label: "Undo", font: 17, weight: "semibold", color: INK, width: side, height: side, border: { color: "#FFFFFF33", width: 1 }, clip: "circle" }));
    const row = (kids, margin = { horizontal: -4, bottom: -4 }) => HStack({ spacing: 8, maxWidth: "infinity", margin }, kids);
    const card = { ...root, spacing: 0, align: "leading" };
    if (f === "small") return VStack(card, HStack({ spacing: 0, align: "top" }, hero(left, n, 34, { maxWidth: "infinity", frameAlign: "leading" }), ZStack({ label: "Push-ups", margin: { top: -4, trailing: -4 } }, ring(50, share, 7, grips(25, 4), hole(9)))), gap, row([step(10), undo(40)]));
    if (f === "medium") return HStack({ ...card, spacing: 20, align: "center" }, HStack({ margin: { vertical: -4, leading: -4 } }, dial(H - 32)), VStack({ spacing: 0, ...FULL },
      HStack({ spacing: 8, align: "top" }, say(), HStack({ margin: { top: -4, trailing: -4 } }, undo(32))), gap, row(STEPS.map(step), { trailing: -4, bottom: -4 })));
    // The week: the same plate, small, for each day.
    const now = new Date(ctx.now), past = i => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i); return { d, v: i === 0 ? n : ctx.state.log[key(d.getTime(), ctx.timeZone)] ?? 0 }; };
    const week = HStack({ spacing: 0, maxWidth: "infinity" }, [6, 5, 4, 3, 2, 1, 0].map(i => { const p = past(i); return [VStack({ spacing: 4 }, ring(32, Math.min(1, p.v / GOAL), 5, hole(8)),
      (i === 0 ? t : second)(new Intl.DateTimeFormat(ctx.locale, { weekday: "narrow" }).format(p.d), 13, ...(i === 0 ? ["semibold"] : []), { label: new Intl.DateTimeFormat(ctx.locale, { weekday: "long" }).format(p.d) + ", " + p.v, fixedSize: true })), i ? Spacer({ minLength: 0 }) : null]; }));
    const big = f === "extraLarge";
    return VStack(card,
      big ? VStack({ spacing: 16, maxWidth: "infinity" }, dial(Math.round(Math.min(W * 0.6, H * 0.36))), say("center"))
        : HStack({ spacing: 20 }, dial(Math.round(Math.min(W * 0.5, H * 0.46))), say()),
      gap, week, gap,
      big ? [Dots({ data: Array.from({ length: 28 }, (_, i) => Math.min(1, past(27 - i).v / GOAL)), columns: 14, gap: 0.35, color: ACCENT, empty: RIM, today: 27, maxWidth: "infinity" }),
        HStack({ padding: { top: 8 } }, second("4 weeks"), Spacer(), second(Array.from({ length: 28 }, (_, i) => past(i).v).filter(v => v >= GOAL).length + " full days")), gap] : null,
      row([STEPS.map(step), undo(40)]));
  },
};

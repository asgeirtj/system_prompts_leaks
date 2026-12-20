// EXAMPLE, level 3. Build: a timer with presets. The request: "i'd like a widget. tea timer with 3 presets green 2min black 4min herbal 6min"
// A timer in the tea's color. Learn: a live Text({timerInterval}) as the hero, a flat mug whose level and steam show the state, a live Progress, presets as equal tiles (rows in extraLarge).
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": "second"}]
// look: {"idea":"How long until my tea is ready","hero":"The time, and a mug that fills and steams","verdict":"Steeping / Ready","archetype":"number","palette":"1 hue for each tea","type":"default, time 34"}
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

const P = (light, dark) => ({ light, dark });
const HUES = ["#C8EDB4 #15281A #1B642B #8EDB7A", "#FAD3A3 #2E1C0D #86390A #F2AA5E", "#FBD0DA #2F141D #9E1E47 #F58CA8"]; // ground, tea
const TEAS = [{ id: "green", name: "Green", min: 2, temp: "175°F" }, { id: "black", name: "Black", min: 4, temp: "200°F" }, { id: "herbal", name: "Herbal", min: 6, temp: "212°F" }];
widget = {
  layout: 2,
  initialState: { tea: "green", end: 0 }, refreshMinutes: 60,
  actions: { pick(ctx, a) { ctx.state.tea = a.id; ctx.state.end = 0; }, start(ctx) { const t = TEAS.find(t => t.id === ctx.state.tea); ctx.state.end = ctx.now + t.min * 60000; }, stop(ctx) { ctx.state.end = 0; } },
  timeline(ctx) { return [ctx.state.end, ctx.state.end + 300000].filter(at => at > ctx.now).map(at => ({ at, state: {} })); },
  relevantNow(ctx) { return ctx.state.end + 300000 > ctx.now; },
  render(ctx) {
    const f = ctx.family, s = ctx.state, tea = TEAS.find(t => t.id === s.tea), on = s.end > ctx.now, ready = s.end && !on, xl = f === "extraLarge", n = TEAS.indexOf(tea), [a, b, c, d] = HUES[n].split(" ");
    const GROUND = P(a, b), INK = P(b, "#F5F1EA"), TEA = P(c, d), CUP = P("#FFFFFF", "#56544E"), { t, second, pair, box, round, root, gray } = system({ ground: GROUND, well: P("#FFFFFF80", "#FFFFFF14"), ink: INK, accent: TEA });
    const cup = (y, w, fill) => Path({ d: [["M", 0, y], ["C", .25, y - w, .5, y + w, .76, y], ["L", .76, .8], ["Q", .76, 1, .56, 1], ["L", .2, 1], ["Q", 0, 1, 0, .8], ["Z"]], fill }), line = (d, lineWidth, stroke, opacity) => Path({ d, stroke, lineWidth, lineCap: "round", opacity });
    const mug = (w, o) => ZStack({ width: w, height: w, label: ready ? "Full mug" : "Mug", ...o }, line([.18, .38, .58].flatMap(x => [["M", x, .22], ["C", x - .1, .15, x + .1, .1, x, .04]]), w / 18, TEA, ready ? 1 : on ? .5 : .2),
      line([["M", .76, .45], ["A", .76, .62, .17, -90, 90]], w / 11, CUP, 1), cup(.32, 0, CUP), cup(ready ? .42 : on ? .6 : .78, .08, TEA));
    const face = { font: 34, weight: "bold", lineLimit: 1, height: 41, maxWidth: "infinity", frameAlign: "leading" };
    const time = on ? Text({ timerInterval: [ctx.now, s.end], countsDown: true, monospacedDigit: true, ...face }) : Text(ready ? "Ready" : tea.min + ":00", ready ? { ...face, font: 28 } : face);
    const hero = label => VStack({ align: "leading", spacing: 2 }, label, time);
    const bar = ZStack({ height: 8, maxWidth: "infinity" }, on ? Progress({ timerInterval: [s.end - tea.min * 60000, s.end] }) : Progress({ value: ready ? 1 : 0, total: 1 }));
    const go = o => Button({ action: on || ready ? "stop" : "start" }, HStack({ spacing: 6, height: 40, background: INK, clip: "capsule", ...o },
      Icon(on ? "stop" : ready ? "arrow-counter-clockwise" : "play", { label: on ? "Stop" : "Start", font: 17, weight: "semibold", color: GROUND }), f === "small" ? null : t(on ? "Stop" : ready ? "Again" : "Start", 15, "semibold", { color: GROUND, padding: { trailing: 4 } })));
    const chip = c => Button({ action: "pick", args: { id: c.id }, label: c.id === s.tea ? "Selected" : "" }, box({ height: xl ? 84 : 68, maxWidth: "infinity", ...(c.id === s.tea ? { border: { color: TEA, width: 2 } } : {}) },
      HStack({ spacing: 12 }, xl ? Icon(c.id === s.tea ? "check-circle" : "circle", { font: 17, style: c.id === s.tea ? "fill" : "regular", color: c.id === s.tea ? TEA : gray }) : null,
        pair(c.name, c.min + " min"), xl ? second(c.temp) : null)));
    const swap = round("arrows-clockwise", "Next tea", "pick", { id: TEAS[(n + 1) % 3].id }, { color: INK, width: 40, height: 40, border: { color: { color: INK, opacity: 0.2 }, width: 1 }, clip: "circle" });
    const card = { ...root, spacing: 0, align: "leading" }, gap = Spacer({ minLength: 0 }), wide = { maxWidth: "infinity" }, out = { horizontal: -4, bottom: -4 }, name = tea.name + " tea", both = HStack({ spacing: 8, margin: out }, go(wide), swap);
    if (f === "small") return VStack(card, HStack({ spacing: 0, align: "top" }, hero(second(name)), mug(40, { margin: { top: 12, trailing: -9 } })), gap, both);
    if (f === "medium") return HStack({ ...card, spacing: 28 }, VStack({ spacing: 0 }, hero(second(name + " · " + tea.temp)), gap, both), mug(126, { margin: out }));
    return VStack(card, HStack({ height: 168 }, VStack({ spacing: 0, padding: { bottom: 10 } }, pair(name, "Water at " + tea.temp), gap, hero(second(on ? "Steeping" : ready ? "Take leaves out" : "Steep time", 15, on || ready ? { color: TEA } : {}))), mug(168)), bar, gap,
      VStack({ spacing: 16, margin: out }, (xl ? VStack : HStack)({ spacing: 8 }, TEAS.map(chip)), go(wide)));
  },
};

// EXAMPLE, level 4. Build: a word or a quote of the day. The request: "widget idea: spanish word of the day with translation and an example sentence, tap to see the next"
// A word of the day. Type alone on 1 flat color: the word leads, its meaning under it, the sentence in a box, 1 button. Learn: words as the hero, 1 box for a group, an icon tile that follows the clock (sun by day, moon at night).
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 480}]
// look: {"idea":"One Spanish word for today","hero":"The word, large, with its meaning and a sentence","verdict":"none","archetype":"headline","palette":"flat marigold with dark brown ink, near black with cream ink in dark mode","type":"default, word bold"}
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
const WORDS = [["ponerse las pilas", "to get your act together", "Tienes que ponerte las pilas si quieres aprobar el examen.", "You need to get moving if you want to pass the exam.", "idiom"],
  ["la madrugada", "the hours before dawn", "Me desperté de madrugada y ya no pude dormir más.", "I woke up before dawn and could not sleep any more.", "noun"],
  ["la sobremesa", "the talk after a meal", "La sobremesa del domingo duró más de dos horas.", "On Sunday we sat and talked for over two hours.", "noun"],
  ["estrenar", "to use for the first time", "Hoy estreno los zapatos que me regaló mi hermana.", "Today I wear the new shoes that my sister gave me.", "verb"],
  ["echar de menos", "to miss someone", "Echo de menos a mis amigos cuando estoy de viaje.", "I miss my friends when I am away on a trip.", "idiom"]];
const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" }, WIDE = { maxWidth: "infinity" }, out = (margin, button) => VStack({ margin }, button), LOW = { horizontal: -4, bottom: -4 };
const ACCENT = P("#2A1C00", "#FFD157");
const { t, second, main, quiet, tile, pair, box, root } = system({ ground: P("#FFD157", "#1C1710"), well: P("#FFC13A", "#2E2514"), ink: P("#2A1C00", "#FFF3D0"), gray: P("#2A1C00B3", "#FFF3D0B3"), accent: ACCENT });

widget = {
  layout: 2,
  initialState: { skip: 0 }, refreshMinutes: 360,   // with no refreshMinutes the widget would stand still after the last entry of timeline
  actions: { next(ctx) { ctx.state.skip = (ctx.state.skip + 1) % WORDS.length; } },
  timeline(ctx) { const d = new Date(ctx.now), at = h => new Date(d.getFullYear(), d.getMonth(), d.getDate() + (d.getHours() >= h ? 1 : 0), h).getTime(); return [{ at: at(24) + 1000, state: {} }, { at: at(7), state: {} }, { at: at(22), state: {} }].sort((a, b) => a.at - b.at); },   // the new word at midnight, the icon's morning and night
  render(ctx) {
    const f = ctx.family, xl = f === "extraLarge", day = Math.floor((ctx.now - new Date(ctx.now).getTimezoneOffset() * 60000) / 86400000), i = (day + ctx.state.skip) % WORDS.length, w = WORDS[i];
    const hr = new Date(ctx.now).getHours(), sky = hr >= 22 || hr < 7 ? "moon" : "sun";
    const col = { ...root, align: "leading", spacing: 0 }, gap = min => Spacer({ minLength: min });
    const word = (size, o) => t(w[0], size, "bold", { color: ACCENT, accentable: true, ...LEFT, ...o }), means = (size, o) => second(w[1], size, { lineLimit: 2, ...LEFT, padding: { top: 6 }, ...o });
    const said = (height, margin, ...kids) => box({ spacing: 8, height, ...LEFT, padding: { horizontal: 16 }, margin: { horizontal: -4, ...margin } }, kids), two = { lineLimit: 2, ...LEFT };
    if (f === "small") return VStack(col, word(w[0].length > 12 ? 15 : 17, { lineLimit: 2 }), means(15, { padding: { top: 4 } }), gap(8), out(LOW, quiet("Next word", "next", undefined, WIDE)));
    if (f === "medium") return ZStack({ ...root, align: "topTrailing" }, VStack({ align: "leading", spacing: 0, ...FULL }, word(w[0].length > 12 ? 20 : 28, { height: 34 }), means(15, { padding: { top: 2 } }), gap(8), said(64, { bottom: -4 }, t(w[2], 15, "regular", two))),
      out({ top: -4, trailing: -4 }, quiet("Next word", "next")));
    // extraLarge adds the words of the days before
    const earlier = xl ? [gap(12), VStack({ align: "leading", spacing: 14 }, [1, 2, 3].map(k => WORDS[(i + WORDS.length - k) % WORDS.length]).map(o => pair(o[0], o[1]))), gap(12)] : Spacer({ minLength: 12, maxHeight: 12 });
    return VStack(col, HStack({ spacing: 12 }, tile(sky), second("Spanish · " + w[4])), word(28, { padding: { top: 12 } }), means(17), xl ? Spacer({ minLength: 20, maxHeight: 20 }) : gap(8),
      said(xl ? 108 : 120, {}, t(w[2], 15, "semibold", two), second(w[3], 15, two)), earlier, out(LOW, main("Next word", "next", undefined, WIDE)));
  },
};

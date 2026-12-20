// EXAMPLE, level 3. Build: a list to tick off. The request: "grocery list I can tick off: milk, eggs, bread, butter, tomatoes, cheese, coffee"
// Level 3: a flat bag that fills with the ticks, the count, the List. Learn: a Button for each row, rows that keep their place, undo, the end state.
// widget.json: "updates": []
// look: {"idea":"What is still to buy","hero":"The count, a bag that fills","verdict":"7 left / All in the bag","archetype":"level","palette":"lime, green bag, red and yellow goods","type":"default, count bold, rows 15 semibold"}
const ITEMS = ["Milk", "Eggs", "Bread", "Butter", "Tomatoes", "Cheese", "Coffee"];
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

const GREEN = { light: "#1B7A43", dark: "#7FE08F" }, BAG = "#17703D", GOODS = ["#F4592F", "#FFB81F"];
const { t, second, hero, main, box, root: base } = system({ ground: { light: "#DDF6B8", dark: "#0F2118" }, well: { light: "#F1FCDF", dark: "#1A3426" }, ink: { light: "#0B3A21", dark: "#EAF8E4" }, gray: { light: "#0B3A21BF", dark: "#EAF8E4B3" }, accent: GREEN });
const ink = opacity => ({ color: base.color, opacity }), LEFT = { maxWidth: "infinity", frameAlign: "leading" }, WIDE = { maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } };

widget = {
  layout: 2,
  initialState: { got: [] },   // in the order of the taps, so that undo knows the last one
  leftOut: { medium: ["undo"], large: ["undo"], extraLarge: ["undo"] },   // there a second tap on the row takes it back
  actions: {
    toggle(ctx, a) { const g = ctx.state.got; ctx.state.got = g.includes(a.name) ? g.filter(n => n !== a.name) : [...g, a.name]; },
    undo(ctx) { ctx.state.got = ctx.state.got.slice(0, -1); },
    reset(ctx) { ctx.state.got = []; },
  },
  render(ctx) {
    const H = ctx.height, f = ctx.family, got = ctx.state.got, open = ITEMS.filter(n => !got.includes(n)), left = open.length, xl = f === "extraLarge";
    const root = { ...base, align: "leading", spacing: 0 };
    const label = left || f === "small" ? "Groceries" : "All in the bag", count = hero(label, left + " left", f === "small" ? 28 : xl ? 48 : 34, { minScale: 0.8 });
    // The motif: each tick puts 1 thing in.
    const bag = (w, h, kid = Icon("carrot", { style: "fill", font: w / 3, color: "#DDF6B8" })) => { const g = h / 4, n = ITEMS.length; return ZStack({ align: "top", width: w, height: h, margin: -4, label: got.length + " of " + n + " got" },
      HStack({ align: "bottom", spacing: 1, height: 2 * g, padding: { horizontal: w / 14 } }, ITEMS.map((_, k) => Capsule({ fill: GOODS[k % 2], hidden: k >= n - left, height: (1.7 - k % 2 / 4) * g }))),
      RoundedRectangle({ radius: w / 4, stroke: BAG, lineWidth: 2 + w / 24, width: w / 2, height: 2 * g, padding: 4 }),
      ZStack({ height: h - g, width: w, background: BAG, cornerRadius: Math.min(16, w / 4), margin: { top: g } }, kid)); };
    const undo = Button({ action: "undo", hidden: !got.length }, Icon("arrow-bend-up-left", { label: "Undo", font: 17, weight: "semibold", color: "#FFFFFF", width: 32, height: 32 }));
    const again = main("New list", "reset", undefined, WIDE);
    const tick = on => Icon(on ? "check-circle" : "circle", { style: on ? "fill" : "regular", label: on ? "Got" : "", font: 20, color: on ? GREEN : ink(0.55) });
    const row = h => name => { const on = got.includes(name);
      return Button({ action: "toggle", args: { name } }, HStack({ spacing: 12, height: h, maxWidth: "infinity" }, tick(on), on ? second(name, 15, LEFT) : t(name, 15, "semibold", LEFT))); };
    if (f === "small") return VStack(root, HStack({ align: "top", spacing: 0 }, count, Spacer({ minLength: 0 }), bag(46, H - 80, undo)), Spacer({ minLength: 0 }),
      left ? Button({ action: "toggle", args: { name: open[0] } }, box({ height: 40, padding: { horizontal: 12 }, ...WIDE }, HStack({ spacing: 8 }, tick(false), t(open[0], 15, "semibold", { minScale: 0.87, ...LEFT })))) : again);
    if (f === "medium") return HStack({ ...root, align: "top", spacing: 24 },
      bag(124, H - 32, VStack({ align: "leading", spacing: 2, padding: 12, ...FULL, frameAlign: "bottomLeading" }, t(label, 15, "regular", { color: "#FFFFFFE0" }), t(left + " left", 34, "bold", { color: "#FFFFFF", contentTransition: "numericText" }))),
      left ? VStack({ ...FULL, margin: { vertical: -4 } }, List({ id: "items", spacing: 0 }, Header({ height: 32 }, t("Next", 15, "semibold", LEFT)), ITEMS.map(row((H - 64) / 3)))) : VStack(FULL, Spacer({ minLength: 0 }), again));
    const top = xl ? 126 : 76, h = (H - 36 - top) / ITEMS.length, list = List({ id: "items", spacing: 0 }, ITEMS.map(row(Math.min(56, h))));
    if (!left) return VStack(root, count, VStack(FULL, bag(H / 2 - 20, H / 2)), again);
    return HStack({ ...root, align: "bottom", spacing: 16 }, VStack({ align: "leading", spacing: 0, margin: { bottom: -4 } }, VStack({ height: top, frameAlign: "top" }, count), list), xl ? bag(168, 320) : bag(140, 208));
  },
};

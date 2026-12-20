// EXAMPLE, level 5. Build: a creature or a toy with moods and a diary. The request: "Home Screen widget: make a tamagotchi kind of pet that gets hungry if i dont feed it, make it cute"
// Level 5, wild, and still flat: a creature of pixels as ONE Dots with 5 faces, large on rose, pixel hearts, plain buttons. Learn: the character carries the fun, not the material; hunger from ctx.now against the state, timeline for the next moods; the diary is a List, and small reaches it by a key.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 120}]
// look: {"idea":"A small pet that lives on the Home Screen and wants food","hero":"the pet as large pixels, its face shows its hunger","verdict":"Happy / Fine / Hungry / Sulking / Asleep","archetype":"level","palette":"flat rose with wine ink and red hearts, wine with pale ink in dark mode","type":"rounded"}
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
const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = P("#FFCCDB", "#460E25"), INK = P("#470A21", "#FFEAF0"), HEART = P("#B00E38", "#FF8FB0");
const { t, second, main, quiet, box, root: base } = system({ ground: GROUND, well: P("#FFB8CD", "#5E1433"), ink: INK, gray: P("#470A21B3", "#FFEAF0B3"), accent: HEART });
const HEART_H = 3 * 3600000;   // 1 heart lasts 3 hours, 4 hearts half a day
const grid = (rows, cell, color = INK) => Dots({ data: rows.join("").split("").map(c => (c === "#" ? 1 : 0)), columns: rows[0].length, gap: 0.08, shape: "square", color, empty: "clear", width: rows[0].length * cell, height: rows.length * cell });   // a picture from strings, ONE Dots
const FACES = { happy: ["..#....#..", ".#.#..#.#.", "...#..#...", "....##...."], fine: ["..#....#..", "..#....#..", "..........", "....##...."], hungry: [".##....##.", ".##....##.", "....##....", "...#..#..."], sulk: ["..........", ".###..###.", "....##....", "...#..#..."], sleep: ["..........", ".##....##.", "..........", "....##...."] };
const TOPS = { sleep: ["...........###", ".....#..#...#.", "......##...###", "....######...."], sulk: ["............#.", ".....#..#...#.", "......##......", "....######..#."] };   // z for sleep, ! for a sulk
const pet = (mood, hop, cell) => { const rows = [...(TOPS[mood] || ["..............", ".....#..#.....", "......##......", "....######...."]), "..##......##..", ".#..........#.", ...FACES[mood].map(r => ".#" + r + "#."), "..#........#..", "...########...", "...##....##..."];
  return grid(hop ? [...rows.slice(1), "....######...."] : rows, cell); };   // 14 x 13. A hop: 1 row up, over its shadow
const MARK = { full: [".#.#.", "#####", "#####", ".###.", "..#.."], empty: [".#.#.", "#.#.#", "#...#", ".#.#.", "..#.."], play: [".###.", "#...#", "#.#.#", "#...#", ".###."], egg: ["..#..", ".###.", "#####", "#####", ".###."] };
const hearts = (n, cell) => grid([0, 1, 2, 3, 4].map(r => [0, 1, 2, 3].map(i => MARK[i < n ? "full" : "empty"][r]).join(".")), cell, HEART);
const hourOf = ctx => Number(new Intl.DateTimeFormat("en-US", { timeZone: ctx.timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date(ctx.now)));
const midnight = at => new Date(at).setHours(0, 0, 0, 0);   // the age counts midnights, as `timeline` does
const level = ctx => Math.max(0, Math.min(4, ctx.state.food - (ctx.now - (ctx.state.at || ctx.now)) / HEART_H));
const hatch = ctx => { const s = ctx.state; if (!s.born) { s.born = ctx.now; s.at = ctx.now; s.food = 1; s.log = [{ k: "meal", t: "First snack", at: ctx.now }, { k: "egg", t: "Hatched", at: ctx.now }, { k: "egg", t: "Egg came", at: ctx.now }]; } };
const note = (ctx, k, t, say) => { const s = ctx.state; if (k) s.log = [{ k, t, at: ctx.now }, ...s.log].slice(0, 12); s.say = say; s.sayAt = ctx.now; };

widget = {
  layout: 2,
  initialState: { born: 0, food: 1, at: 0, log: [], hop: 0, say: "", sayAt: 0, book: {} }, refreshMinutes: 360,   // book: which small families show the diary
  leftOut: { large: ["book"], extraLarge: ["book"] },   // there the diary is always open
  async load(ctx) { hatch(ctx); },
  timeline(ctx) { const s = ctx.state, out = [], d = new Date(ctx.now), day = (n, h) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, h).getTime() + 1000;
    for (let k = Math.ceil(level(ctx)) - 1; k >= 0; k--) out.push((s.at || ctx.now) + (s.food - k) * HEART_H + 1000);   // each lost heart
    out.push(s.sayAt + 61000, day(0, 7), day(0, 22), day(1, 0), day(1, 7));   // the word goes, morning, night, 1 day older
    return [...new Set(out)].filter(at => at > ctx.now).sort((a, b) => a - b).map(at => ({ at, state: { hop: 0 } })); },
  actions: {
    feed(ctx) { hatch(ctx); const c = level(ctx); ctx.state.book[ctx.family] = 0; if (c > 3) return note(ctx, null, "", ctx.state.say === "Full!" ? "No more!" : "Full!"); ctx.state.food = Math.min(4, c + 1); ctx.state.at = ctx.now; ctx.state.hop = 0; note(ctx, "meal", "Meal", "Yum!"); },
    play(ctx) { hatch(ctx); const c = level(ctx); ctx.state.book[ctx.family] = 0; if (c <= 0) return note(ctx, null, "", ctx.state.say === "Feed me!" ? "Food!" : "Feed me!"); ctx.state.food = Math.max(0, c - 0.25); ctx.state.at = ctx.now; ctx.state.hop = ctx.state.hop ? 0 : 1; note(ctx, "play", "Play", "Whee!"); },
    book(ctx) { hatch(ctx); ctx.state.book[ctx.family] = ctx.state.book[ctx.family] ? 0 : 1; },   // small and medium: the pet or the diary
  },
  render(ctx) { const W = ctx.width, H = ctx.height, f = ctx.family, s = ctx.state, c = level(ctx), n = Math.ceil(c), hr = hourOf(ctx), night = hr >= 22 || hr < 7;
    const fresh = s.say && ctx.now - s.sayAt < 60000, mood = night && !fresh ? "sleep" : n >= 3 ? "happy" : n === 2 ? "fine" : n === 1 ? "hungry" : "sulk";
    const word = fresh ? s.say : { sleep: "Asleep", happy: "Happy", fine: "Fine", hungry: "Hungry", sulk: "Sulking" }[mood], age = Math.round((midnight(ctx.now) - midnight(s.born || ctx.now)) / 86400000);
    const clock = (ms, long) => new Intl.DateTimeFormat(ctx.locale, { ...(long ? { weekday: "short" } : {}), hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone }).format(new Date(ms));
    const last = s.log.find(e => e.k === "meal"), empty = (s.at || ctx.now) + s.food * HEART_H;
    const root = { ...base, design: "rounded" }, w = W - 40, h = H - 40, d = 36, starved = c <= 0;
    const key = (action, icon) => Button({ action, style: "plain" }, Icon(icon, { label: action, font: 17, width: d, height: d, clip: "circle", ...(action === "feed" ? { style: "fill", color: GROUND, background: INK } : { style: "bold", color: INK, border: { color: { color: INK, opacity: 0.2 }, width: 1 } }) }));   // Feed is the main key
    const keys = [key("feed", "bowl-food"), key("play", "tennis-ball"), key("book", "book-open")];
    const mark = e => grid(MARK[e.k === "meal" ? "full" : e.k], 3, e.k === "meal" ? HEART : INK);
    const diary = (rh, title, row) => List({ id: "diary", spacing: 2 }, Header({ height: 24 }, t(title, 17, "semibold", LEFT)), s.log.map(e => row(e, rh)));   // the same List in every family. Only the row differs
    const line = (e, rh) => HStack({ spacing: 8, height: rh, maxWidth: "infinity" }, mark(e), t(e.t, 15, "semibold", LEFT), second(clock(e.at, true), 15, { fixedSize: true }));
    const two = (e, rh) => VStack({ align: "leading", spacing: 4, height: rh, ...LEFT }, HStack({ spacing: 8 }, mark(e), t(e.t, 15, "semibold")), second(clock(e.at, true)));
    if (f === "small") { const top = h + 4 - d - 8;
      return VStack({ ...root, spacing: 8 }, VStack({ spacing: 4, height: top, maxWidth: "infinity" }, s.book.small && s.log.length ? diary(top - 26, "Diary", two)
        : [HStack({ maxWidth: "infinity", height: 18 }, t(word, 15, "semibold", { minScale: 0.87 }), Spacer({ minLength: 4 }), hearts(n, 2.2)), pet(mood, s.hop, (top - 22) / 13)]), HStack({ spacing: (w + 8 - 3 * d) / 2, height: d, margin: { horizontal: -4, bottom: -4 } }, keys)); }
    if (f === "medium")
      return HStack({ ...root, spacing: 16 }, HStack({ spacing: 16, ...FULL }, s.book.medium && s.log.length ? diary((h - 30) / 3, "Diary \u00B7 age " + age + " d", line)
        : [VStack({ margin: { leading: -h / 13 } }, pet(mood, s.hop, h / 13)), VStack({ align: "leading", spacing: 6, ...FULL, frameAlign: "leading" }, t(word, 20, "semibold"), hearts(n, 3.6), Spacer({ minLength: 0 }), second("Age " + age + " d"), second(last ? "Ate " + clock(last.at) : "No meal yet"))]),
        VStack({ spacing: (h + 8 - 3 * d) / 2, width: d, margin: { vertical: -4, trailing: -4 } }, keys));
    const xl = f === "extraLarge", top = xl ? 192 : 104, strip = xl ? 82 : 0, room = h + 4 - top - strip - 44 - 32 - 24, rh = room / Math.min(Math.floor(room / 36), Math.max(3, s.log.length)) - 2, wide = { maxWidth: "infinity", height: 44 };   // whole rows fill the room
    const cellOf = (a, b) => VStack({ align: "leading", spacing: 6, ...LEFT }, second(a), t(b, 15, "semibold"));
    const today = s.log.filter(e => e.k === "meal" && new Date(e.at).toDateString() === new Date(ctx.now).toDateString()).length;
    return VStack({ ...root, spacing: 16, padding: { horizontal: 4, top: 4 } },
      xl ? VStack({ spacing: 8, height: top }, HStack(t(word, 28, "bold", LEFT), hearts(n, 4.4)), pet(mood, s.hop, (top - 42) / 13))
        : HStack({ spacing: 16, height: top, maxWidth: "infinity" }, VStack({ margin: { leading: -top / 13 } }, pet(mood, s.hop, top / 13)), VStack({ align: "leading", spacing: 8, ...LEFT }, t(word, 28, "bold"), hearts(n, 4.4), second(starved ? "No food left" : "Food to " + clock(empty)))),
      xl ? box({ height: strip - 16, padding: { horizontal: 12 }, margin: { horizontal: -4 } }, HStack({ spacing: 8 }, cellOf("Meals today", String(today)), cellOf("Last meal", last ? clock(last.at) : "none"), cellOf("Food to", starved ? "gone" : clock(empty)))) : null,
      HStack({ spacing: 8, height: 40, margin: { horizontal: -4 } }, main("Feed", "feed", undefined, wide), quiet("Play", "play", undefined, wide)),
      s.log.length ? diary(rh, "Diary \u00B7 age " + age + " d", line) : VStack({ ...FULL }, t("The egg is on its way", 15, "semibold")));
  },
};

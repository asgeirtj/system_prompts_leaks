// EXAMPLE, level 2. Build: headlines from the net, each a link. The request: "top 5 hacker news stories with points, tap to open. make it a widget please"
// Level 2: titles are the core, so each size shows whole titles, led by their points in chips, with pages and refresh in the corner. Learn: load() and its failure, a type size that fits the longest title, Links.
// widget.json: "updates": [{"kind": "poll", "origin": "inferred", "minutes": 30}]
// look: {"idea":"What the top story is now, and how the others compare","hero":"The title of the top story, chips of points lead the rows","verdict":"none","archetype":"headline","palette":"mist, blue chips","type":"system"}
const API = "https://hacker-news.firebaseio.com/v0", TALK = "https://news.ycombinator.com/item?id=";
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
const { ground, well, ink, accent, t, second, tile, round, chip, root } = system({ ground: { light: "#E7F0FF", dark: "#101F4A" }, well: { light: "#D3E3FF", dark: "#192D66" }, ink: { light: "#0B1F4B", dark: "#EDF3FF" }, gray: { light: "#0B1F4BB3", dark: "#EDF3FFB3" }, accent: { light: "#2254F0", dark: "#7FA4FF" } });
const LEFT = { textAlign: "leading", maxWidth: "infinity", frameAlign: "leading" };
// the largest of the sizes at which n characters fit in w x h pt. A semibold letter is about 0.52 of its size wide, and a broken line loses about a tenth. strict: 0 if none fits, else the smallest.
const need = (n, w, s) => Math.ceil(n * s * 0.52 / (w * 0.88)), room = (h, s) => Math.floor((h + 3) / (s * 1.2 + 3));   // a line is 1.2 x the size, and lineGap adds 3
const fit = (n, w, h, sizes, strict) => sizes.find(s => need(n, w, s) <= room(h, s)) || (strict ? 0 : sizes[sizes.length - 1]);

widget = {
  layout: 2,
  initialState: { stories: [] }, refreshMinutes: 30,
  async load(ctx) {
    const ids = await (await fetch(API + "/topstories.json")).json();
    const items = await Promise.all(ids.slice(0, 5).map(async id => (await fetch(API + "/item/" + id + ".json")).json()));
    ctx.state.stories = items.filter(s => s && s.title).map(s => ({ id: s.id, title: String(s.title), points: s.score || 0, talk: s.descendants || 0, url: /^https:\/\/[^\/?#]/.test(s.url || "") ? s.url : TALK + s.id }));
  },
  leftOut: { small: ["refresh"] },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, w = W - 40, list = ctx.state.stories, top = list[0], tall = f === "large" || f === "extraLarge", xl = f === "extraLarge";
    const num = v => new Intl.NumberFormat(ctx.locale).format(v);
    const base = { ...root, spacing: 0, align: "leading" }, headed = { ...base, padding: { horizontal: 4, bottom: 4 } };
    if (!top) return VStack(base, tile("newspaper", tall ? { font: 40, style: "duotone", width: 72, height: 72, cornerRadius: 16 } : {}), Spacer(), t(ctx.loadError ? "No stories now" : "Top stories", tall ? 28 : f === "small" ? 17 : 20, "semibold", { lineLimit: 2, ...LEFT }), second(ctx.loadError ? "Again soon" : "One moment", 15, { padding: { top: 4 } }));
    const title = (s, size, lines, o = {}) => t(s.title, size, "semibold", { lineLimit: lines, ...LEFT, ...o });
    // The motif: points in a chip. The top story has the solid one.
    const score = (s, o) => chip(num(s.points) + (o ? " points" : ""), 15, { color: s === top ? ground : ink, background: s === top ? accent : well, ...(o || { width: 56, padding: 0 }) });
    const again = round("arrow-clockwise", "Refresh", "refresh", {}, { frameAlign: "trailing" });
    // small: 1 story a page, its points on top, its title at the bottom. medium: 2 stories a page, 1 if a title is long. Refresh keeps the corner, the page buttons stand beside it.
    if (f === "small") { const h = H - 68, size = fit(Math.max(...list.map(s => s.title.length)), w, h - 38, [15, 13]);
      return VStack(headed, List({ id: "stories", spacing: 0 }, Header({ height: 32 }, t("News", 15, "semibold", LEFT)), list.map(s => ZStack({ align: "topLeading", height: h, maxWidth: "infinity" }, title(s, size, room(h - 38, size), { height: h, frameAlign: "bottomLeading" }),
        Link(s.url, HStack({ height: 32 }, score(s, { height: 30 }))))))); }
    const per = list.some(s => need(s.title.length, w - 68, 15) > 2) ? 1 : 2;
    if (f === "medium") return ZStack({ ...headed, align: "topTrailing" }, List({ id: "stories", spacing: 0 }, Header({ spacing: 8, height: 32, padding: { trailing: 32 } }, t(list.length + " stories", 17, "semibold", { minScale: 0.8, ...LEFT })),
      list.map(s => Link(s.url, HStack({ spacing: 12, height: (H - 68) / per, maxWidth: "infinity", frameAlign: per > 1 ? "bottom" : "center" }, score(s), title(s, 15, per > 1 ? 2 : 4))))), again);
    // The tall families. Rows of 13 (extraLarge: 15 if the longest title has 2 lines). The headline gets the rest. The air of the last row is the bottom margin.
    const rest = list.slice(1), tw = w - 68, long = Math.max(0, ...rest.map(s => s.title.length)), lines = size => Math.ceil(long * size * 0.52 / (tw * 0.92)), bs = xl && lines(15) <= 2 ? 15 : 13, bl = Math.max(1, lines(bs));
    const rh = Math.max(xl ? 75 : 48, Math.ceil(bl * (bs * 1.2 + 3)) + (xl ? 29 : 6)), band = xl ? 56 : 0, free = H - (xl ? 76 : 72) - band, top2 = xl ? 62 : 38;
    const lh = free - rh * Math.min(rest.length, Math.floor((free + 3 - top2 - need(top.title.length, w, 17) * 23.4) / rh));   // a row goes to the next page before the headline is cut
    const brief = s => Link(s.url, HStack({ height: rh }, HStack({ spacing: 12 }, score(s), VStack({ align: "leading", spacing: bs > 13 ? 6 : 4, maxWidth: "infinity" }, title(s, bs, bl), xl ? second(num(s.talk) + " comments", bs) : null))));
    // The lead story: its whole title in the largest size that fits, then its points. minScale is the net under fit().
    const size = fit(top.title.length, w, lh - top2, [28, 20, 17]), most = Math.max(1, ...list.map(s => s.points));
    const lead = Link(top.url, VStack({ align: "leading", spacing: 0, width: w, height: lh }, xl ? second("Top story", 15, { padding: { bottom: 6 } }) : null, title(top, size, room(lh - top2, size), { weight: "bold", minScale: 0.8 }), Spacer({ minLength: 0 }),
      HStack({ spacing: 12 }, score(top, { height: 30 }), second(num(top.talk) + " comments", 15))));
    // The picture of the data: 1 bar for each story, as tall as its points. The lead one is solid.
    const bars = HStack({ align: "bottom", spacing: 8, height: band, frameAlign: "bottom", label: "Points of the " + list.length + " stories" }, list.map((s, i) =>
      RoundedRectangle({ radius: 6, fill: accent, opacity: i ? 0.3 : 1, width: (w - 32) / 5, height: Math.max(12, s.points / most * (band - 16)), accentable: !i })));
    return VStack({ ...base, padding: { horizontal: 4, top: 4 } }, lead, xl ? bars : null, ZStack({ align: "topTrailing", padding: { top: xl ? 8 : 4 } }, List({ id: "stories", spacing: 0 }, Header({ height: 32, padding: { trailing: 32 } }, t("More", 17, "semibold", LEFT)), rest.map(brief)), again));
  },
};

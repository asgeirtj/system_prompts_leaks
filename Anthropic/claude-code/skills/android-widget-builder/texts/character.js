// THE CHARACTER.
const big = (text, most, color, m = M, fontFamily = FontFamily.Default) => Text(String(text), m, { color, fontFamily, fontWeight: FontWeight.Black, letterSpacing: 0, maxLines: 1, autoSize: TextAutoSize.StepBased({ minFontSize: 18, maxFontSize: most }) });   // the hero
const card = (m, fill, ...kids) => Column(m.background(fill, RoundedCornerShape(16)).padding({ horizontal: 12, vertical: 6 }), ...kids);   // a panel for rows or a chart: 14 from the edge
const bubble = (says, icon, onClick, [fill, ink], m = M, enabled = true) => Box((enabled ? m : m.alpha(0.5)).height(42).clip(CircleShape).background(fill).clickable(onClick, { enabled }), { contentAlignment: Alignment.Center }, onKey(says, icon, ink, say(says, 15, FontWeight.Bold, ink)));   // a control. m: its width or weight
// DRAWINGS, as fit(). Fills only: a line keeps its dp and would look thin or fat.
const stand = (m, w, h, says, ...parts) => Box(m.clip(RectangleShape), { contentAlignment: Alignment.BottomCenter }, fit(M.aspectRatio(w / h).clip(RectangleShape), w, h, says, parts));   // on the foot of its room. A smaller h cuts it there: it looks over the card or edge below. Leave it out where its room is under 56 high
const faceOf = (x, y, w, mood, ink, cheek) => { const p = s => s.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => (x + a * w / 100).toFixed(1) + " " + (y + b * w / 100).toFixed(1)), o = (a, b, c, e, color) => oval(x + a * w / 100, y + b * w / 100, c * w / 100, e * w / 100, color), both = f => [-1, 1].map(f);   // x, y: its middle. w: from cheek to cheek. It is about w / 2 high
  const bow = (c, top, r, bend) => form(p("M" + (c - r) + " " + top + "Q" + c + " " + (top + bend * 1.5) + " " + (c + r) + " " + top + "Q" + c + " " + (top + bend * 0.62) + " " + (c - r) + " " + top + "z"), ink), s = mood === "wow" ? 1.2 : 1;
  const eyes = { joy: k => bow(k * 25, -2, 10, -13), sleep: k => bow(k * 25, -9, 10, 11) }[mood] ?? (k => [o(k * 25 - 7 * s, -7 - 9 * s, 14 * s, 18 * s, ink), o(k * 25 - 1, -7 - 6 * s, 5.5, 5.5, "#FFFFFF")]);
  const brow = { cross: 1, sad: -1 }[mood], mouth = { joy: [form(p("M-13 6L13 6Q13 27 0 27Q-13 27 -13 6z"), ink), o(-7, 17, 14, 9, "#FF7B7B")], wow: o(-6, 9, 12, 15, ink), sad: bow(0, 20, 10, -10), cross: bow(0, 18, 9, -6), calm: bow(0, 11, 8, 8), sleep: o(-4, 12, 8, 6, ink) }[mood] ?? bow(0, 8, 13, 14);
  return [both(k => o(k * 42 - 8, 5, 16, 11, cheek)), both(eyes), brow && both(k => form(p("M" + k * 36 + " " + (-24 - 3 * brow) + "L" + k * 16 + " " + (-24 + 3 * brow) + "L" + k * 16 + " " + (-19 + 3 * brow) + "L" + k * 36 + " " + (-19 - 3 * brow) + "z"), ink)), mouth]; };   // moods: happy, joy, calm, wow, sad, cross, sleep
const arms = (x0, x1, y, long, turn, color, t = 7) => [[x0, 1], [x1, -1]].map(([x, k]) => d => d.rotate(k * turn, Offset(x, y), () => paint(d, [rect(x - t / 2, y - t / 2, t, long, color, 99), oval(x - t * 0.8, y + long - t * 1.3, t * 1.6, t * 1.6, color)])));   // from the shoulders x0 and x1, before the body. turn: 25 hangs, 90 is level, 140 cheers
const feet = (x, y, apart, color, w = 20) => [-1, 1].map(k => [rect(x + k * apart / 2 - 3.5, y - 16, 7, 14, color), rect(x + k * apart / 2 - w / 2 + k * 2, y - 8, w, 8, color, 4)]);   // y: the floor. Before the body
const paws = (x0, x1, y, color, w = 16) => [x0, x1].map(x => rect(x - w / 2, y - w * 0.6, w, w, color, w / 2));   // on the rim that it looks over: y is the h of stand()
const drop = (x, y, w, h, color) => form("M" + (x + w / 2) + " " + y + "C" + [x + w * 0.62, y + h * 0.22, x + w, y + h * 0.42, x + w, y + h * 0.68].join(" ") + "A" + w / 2 + " " + h * 0.32 + " 0 0 1 " + x + " " + (y + h * 0.68) + "C" + [x, y + h * 0.42, x + w * 0.38, y + h * 0.22, x + w / 2, y].join(" ") + "z", color);
const blade = (x, y, long, turn, color) => d => d.rotate(turn, Offset(x, y), () => form("M" + x + " " + y + "q" + -long * 0.42 + " " + -long * 0.5 + " 0 " + -long + "q" + long * 0.42 + " " + long * 0.5 + " 0 " + long + "z", color)(d));   // a leaf, an ear, a wing, a flame, from x, y. turn 0 points up
const shine = (x, y, w, h) => rect(x, y, w, h, "#FFFFFF", 99, { alpha: 0.35 });
const floor = (high, color, shade) => band(M.fillMaxWidth().height(high), rect(0, 0, 1200, high, color), shade && rect(0, 0, 1200, 3, shade));   // along the whole foot

// EXAMPLE. "Pages read today, goal 30", then "cute": the book itself. Take its build, never the book or its colors. State and dates are cut short.
const O = { shell: P("#FFD95A", "#2B2350"), ink: P("#2B1A4A", "#FFF3C4"), key: P("#2B1A4A", "#FFD95A"), onKey: P("#FFFFFF", "#2B1A4A") }, COVER = P("#7A4DFF", "#6A42E0"), SPINE = P("#5630D0", "#4524A8"), PAGES = "#FFF6DC", DARK = "#1E1140", CHEEK = "#FF9EC4", GOAL = 30, DAYS = [["Mon", 32], ["Tue", 18], ["Wed", 41]];
widget = {
  initialState: { n: 0 },
  actions: { add(ctx) { ctx.state.n += 5; }, undo(ctx) { ctx.state.n = Math.max(0, ctx.state.n - 5); } },
  render(ctx) {
    const W = ctx.width, H = ctx.height, n = ctx.state.n, k = Math.min(1, n / GOAL), mood = k >= 1 ? "joy" : k >= 0.5 ? "happy" : "calm", rest = M.weight(1).fillMaxSize();
    const book = (m, h) => stand(m, 120, h, null, h > 100 && feet(60, 120, 34, DARK), arms(22, 98, 62, 26, k >= 1 ? 140 : 25, DARK), rect(24, 10, 78, 98, PAGES, 6), rect(18, 6, 80, 98, COVER, 8), rect(18, 6, 14, 98, SPINE, 6), form("M74 6h14v" + (18 + 22 * k) + "l-7 -6l-7 6z", "#FF5C7A"), faceOf(64, 62, 54, mood, DARK, CHEEK), shine(38, 14, 22, 5), h < 100 && paws(14, 106, h, DARK));   // the ribbon grows with the pages
    const head = (m, color, more) => Column(m, say("Pages today", 15, FontWeight.SemiBold, color), big(n + " of " + GOAL, 40, color, M.weight(1, false)), more && say(n >= GOAL ? "Goal met" : GOAL - n + " to go", 15, FontWeight.Normal, color));
    const keys = (m, a, b) => Row(m, { horizontalArrangement: Arrangement.spacedBy(8) }, bubble("+5", null, action("add"), a, M.weight(1)), bubble("Undo", "arrowBendUpLeft", action("undo"), b, M.width(42), n > 0));
    if (W < 250 && H < 280) return shell({ ...O, shell: COVER, ink: "#FFFFFF" }, Row(rest, band(M.width(16).fillMaxHeight(), rect(0, 0, 16, 600, SPINE), [0.2, 0.8].map(y => rect(0, H * y - 4, 16, 8, "#FFD95A"))), Column(rest.padding({ start: 8, end: 14, bottom: 12 }), Row(head(M.weight(1).padding({ top: 14 }).heightIn({ max: 58 * ctx.fontScale }), "#FFFFFF"), W >= 170 && band(M.size(16, 56), form("M0 0h16v" + (30 + 24 * k) + "l-8 -7l-8 7z", "#FF5C7A"))), fit(rest.padding({ vertical: 4 }), 110, 56, null, faceOf(55, 28, 100, mood, DARK, CHEEK)), keys(M, ["#FFF6DC", DARK], [SPINE, "#FFFFFF"]))));   // so close that the cover is the ground
    const pair = [O.key, O.onKey], soft = [P("#F2BE2E", "#453A7A"), O.ink];
    if (H < 160) return shell(O, Row(rest.padding({ horizontal: 18, top: 10 }), { verticalAlignment: Alignment.CenterVertically }, head(M.weight(1), O.ink), keys(M.width(104), pair, soft)), floor(10, soft[0]));
    if (H < 280) return shell(O, Row(rest.padding({ start: 20, end: 12, top: 14 }), Column(rest.padding({ bottom: 8 }), head(M.weight(1), O.ink, H >= 190 * ctx.fontScale), keys(M.widthIn({ max: 190 }), pair, soft)), book(M.weight(0.85).fillMaxHeight(), 120)), floor(12, soft[0]));
    const room = H - 300 * ctx.fontScale, high = room > W ? 120 : 88;   // in a high cell it stands whole on the card
    return shell(O, head(M.padding({ horizontal: 14, top: 16 }).heightIn({ max: (room >= 56 ? 100 : 66) * ctx.fontScale }), O.ink, room >= 56), room >= 56 && book(rest.padding({ horizontal: 14, top: 4 }), high), card((room >= 56 ? M : rest).padding({ horizontal: 14, top: room >= 56 ? 0 : 6 }).fillMaxWidth(), P("#FFF6DC", "#3A3070"), DAYS.map(([day, p]) => Row(room >= 56 ? M.height(36 * ctx.fontScale) : M.weight(1), { verticalAlignment: Alignment.CenterVertically }, say(day, 15, FontWeight.SemiBold, O.ink, M.weight(1)), say(p + (W < 170 ? "" : " pages"), 15, FontWeight.Normal, O.ink)))), Box(M.fillMaxWidth().padding({ top: 10 }).background(soft[0]).padding({ horizontal: 14, vertical: 10 }), keys(M, pair, [P("#FFE79A", "#2B2350"), O.ink])));
  },
};

// EXAMPLE. "Plants to water, to tick off", then "cute": a pot whose leaves rise. Take its build, never the pot.
const O = { shell: P("#BFEBD6", "#12352B"), ink: P("#10382B", "#DFF7EA"), key: P("#10694A", "#7FE0B4"), onKey: P("#FFFFFF", "#0B2A21") }, POT = "#F0824A", RIM = "#D96431", LEAF = P("#1F9D63", "#3CC488"), PAPER = P("#FFFFFF", "#1D4A3D"), DARK = "#3A1708", PLANTS = ["Fern", "Basil", "Palm", "Aloe", "Ivy", "Mint"];
widget = {
  initialState: { done: {} },
  actions: { tick(ctx, a) { ctx.state.done[a.id] = a.value; }, reset(ctx) { ctx.state.done = {}; } },
  render(ctx) {
    const W = ctx.width, H = ctx.height, done = ctx.state.done, left = PLANTS.filter(id => !done[id]).length, k = 1 - left / PLANTS.length, mood = !left ? "joy" : k >= 0.5 ? "happy" : "calm", rest = M.weight(1).fillMaxSize();
    const pot = (m, h) => stand(m, 120, h, null, [-1, 1].map(s => [blade(60, 46, 46, s * (100 - 60 * k), LEAF), blade(60, 46, 40, s * (48 - 34 * k), LEAF)]), form("M26 52H94L86 116Q85 120 80 120H40Q35 120 34 116z", POT), rect(18, 42, 84, 17, RIM, 7), faceOf(60, 82, 50, mood, DARK, "#FFB59A"), shine(26, 47, 20, 4), h < 110 && paws(16, 104, h, RIM));   // the leaves rise with each tick
    const again = bubble("New round", "arrowCounterClockwise", action("reset"), [O.key, O.onKey], M.width(42));
    const head = m => Column(m, say("Plants", 15, FontWeight.SemiBold, O.ink), big(left ? left + " left" : "Done", 38, O.ink, M.weight(1, false)));
    const row = n => id => Row(M.fillMaxWidth().fillParentMaxHeight(1 / n).toggleable(!!done[id], action("tick", { id })), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, tick(done[id], O.ink, O.key, O.onKey, done[id] ? "Watered" : "Dry"), say(id, 15, FontWeight.SemiBold, O.ink, M.weight(1)));
    const list = (m, high) => card(m, PAPER, LazyColumn(M.fillMaxSize(), items(PLANTS, { key: id => id }, row(Math.min(PLANTS.length, fits(high - 12, 38, ctx))))));
    const soil = floor(10, P("#8FD3B4", "#0B241D"));
    if (ctx.size === "wide") return shell(O, Row(rest.padding({ start: 18, end: 14, top: 14 }), Column(M.weight(1.15).fillMaxHeight(), Row(M.height(58), head(M.weight(1)), again), H >= 160 && pot(rest, 120)), list(rest.padding({ start: 10, bottom: 4 }), H - 28)), soil);
    if (H < 280) return shell({ ...O, shell: POT }, band(M.fillMaxWidth().height(26), rect(0, 0, 1200, 14, O.shell), [0.3, 0.5, 0.7].map((x, i) => blade(W * x, 22, 30, (i - 1) * (60 - 30 * k), LEAF)), rect(0, 14, 1200, 12, RIM)), Row(M.padding({ horizontal: 14, top: 2 }).height(50), { verticalAlignment: Alignment.CenterVertically }, Column(M.weight(1), say("Plants", 15, FontWeight.SemiBold, DARK), big(left ? left + " left" : "Done", 24, DARK, M.weight(1, false))), again), H >= 190 && fit(M.fillMaxWidth().height(40), 110, 56, null, faceOf(55, 28, 100, mood, DARK, "#FFB59A")), list(rest.padding({ horizontal: 14, top: 4, bottom: 14 }), H - (H >= 190 ? 136 : 96)));   // so close that the pot is the ground
    const art = Math.min(W * 0.7, H - 330 * ctx.fontScale + (W < 250 ? 40 : 100));
    if (W < 250) return shell(O, Row(M.padding({ horizontal: 14, top: 14 }).height(62), head(M.weight(1)), again), art >= 56 && pot(M.fillMaxWidth().height(art), 102), list(rest.padding({ horizontal: 14, bottom: 6 }), H - 92 - (art >= 56 ? art : 0)), soil);
    const top = Math.max(70, Math.min(200, H - 280 * ctx.fontScale));
    return shell(O, Row(M.padding({ horizontal: 14, top: 14 }).height(top), head(M.weight(1).heightIn({ max: 66 })), pot(M.weight(1.3).fillMaxHeight(), 102), again), list(rest.padding({ horizontal: 14, bottom: 6 }), H - top - 30), soil);
  },
};

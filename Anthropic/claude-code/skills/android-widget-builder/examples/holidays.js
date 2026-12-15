// EXAMPLE, level 2. Build: dates to come: a huge number of days, then rows. The request: "i'd like a widget. show the next US public holidays and how many days until each"
// Level 2: a count: the holiday's name, the days large beside its calendar leaf on an accent plate, a field of dots, then the next dates in 1 box, each on a small leaf. Learn: one dot per day since the last holiday, the days left in the accent; the dates are worked out in code.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 1440}]
// look: {"level":2,"idea":"Which public holiday comes next, and in how many days","hero":"The days to the next holiday, 34, under its name, beside its date as a calendar leaf on an accent plate, over a field of dots whose lit ones are the days left; each later date on a leaf before its row","verdict":"none","archetype":"dots","palette":"brick: a deep red ground, a darker box and a pale peach accent; deeper in dark mode","type":"default, the hero 34 bold, the label 15, rows 15 semibold over 15 soft"}
const M = Modifier, P = ColorProvider, { Normal, Medium, SemiBold } = FontWeight, middle = Alignment.CenterVertically;
const K = { ground: P("#A93F26", "#551D15"), ink: P("#FFFFFF", "#FFFFFF"), soft: P("#F1E0DC", "#CDBDBB"), box: P("#84311E", "#64312A"), accent: P("#FFDCCB", "#FFC9B0"), onAccent: P("#551D15", "#551D15"), track: P("#B8604B", "#72433D") };
// The 11 federal holidays of a year. nth(y, month, weekday, n): the n-th such weekday of the month. last: the last one. Months from 0, Sunday is 0.
const nth = (y, m, wd, n) => new Date(y, m, 1 + (wd - new Date(y, m, 1).getDay() + 7) % 7 + (n - 1) * 7);
const last = (y, m, wd) => { const end = new Date(y, m + 1, 0); return new Date(y, m, end.getDate() - (end.getDay() - wd + 7) % 7); };
const year = y => [["New Year's Day", new Date(y, 0, 1)], ["Martin Luther King Jr. Day", nth(y, 0, 1, 3), "MLK Day"], ["Washington's Birthday", nth(y, 1, 1, 3), "Presidents' Day"], ["Memorial Day", last(y, 4, 1)], ["Juneteenth", new Date(y, 5, 19)], ["Independence Day", new Date(y, 6, 4), "July 4th"],
  ["Labor Day", nth(y, 8, 1, 1)], ["Columbus Day", nth(y, 9, 1, 2)], ["Veterans Day", new Date(y, 10, 11)], ["Thanksgiving", nth(y, 10, 4, 4)], ["Christmas Day", new Date(y, 11, 25)]];


// SYSTEM, from parts.js, as it is
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const pair = (K, title, meta, size = 15, m = M, lines = 1) => Column(m, { verticalArrangement: Arrangement.spacedBy(size > 13 ? 6 : 4) }, say(title, size, FontWeight.SemiBold, K.ink, M, { maxLines: lines }), meta ? say(meta, size, FontWeight.Normal, K.soft) : null);
const well = (K, m, ...kids) => Column(m.background(K.box, RoundedCornerShape(16)).padding({ horizontal: 14, vertical: 12 }), ...kids);
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));   // how many rows show whole in about this room. pitch: 36 to 40 for 1 line, 48 to 52 for 2. These have room for large text
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

widget = {
  initialState: {}, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },   // the count goes down at midnight, with no code that runs then
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), B = E - 4, now = new Date(ctx.now), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), y = today.getFullYear();
    const days = at => Math.round((at - today) / 86400000), day = (at, o = { weekday: "short", month: "short", day: "numeric" }) => new Intl.DateTimeFormat(ctx.locale, o).format(at);
    // A fixed date on a Saturday gives the Friday off, one on a Sunday the Monday.
    const all = [...year(y - 1), ...year(y), ...year(y + 1)].map(([name, at, short]) => ({ name, short: short || name, at, left: days(at), off: [1, 0, 0, 0, 0, 0, -1][at.getDay()] }));
    const list = all.filter(h => h.left >= 0).slice(0, 11), next = list[0], prev = all.filter(h => h.left < 0).pop(), gap = -prev.left + next.left;
    const wide = f === "wide", flat = H < 160, bw = Math.round(W * (W < 300 ? 0.58 : 0.54)), w = (wide ? W - bw : W) - 2 * E;
    const rw = (wide ? bw - B : W - 2 * B) - 28, narrow = rw < 200, tiny = rw < 112, dated = !flat && (f !== "small" || H >= 190), xl = f === "large" && H >= 480, one = flat || f === "small";
    const md = { month: "short", day: "numeric" }, meta = h => h.off && !narrow ? day(h.at, md) + " · off " + day(new Date(+h.at + h.off * 864e5), { weekday: "short" }) : day(h.at, narrow ? md : undefined);
    const plated = w >= 200 && (f !== "small" || H >= 190), count = next.left ? next.left + (next.left === 1 ? " day" : " days") : "Today", big = heroSize(count, plated ? w - 84 : w);
    const lines = f !== "large" && next.short.length * 9 > (plated ? w - 84 : w) ? 2 : 1, headH = Math.max(20 * lines + 4 + big * 1.2 + (dated ? 24 : 0), plated ? 84 : 0);
    // A calendar leaf: the month over the day. The next holiday's is a plate in the accent beside the head, the others a chip before their row.
    const mon = h => day(h.at, { month: "short" }), lw = Math.max(narrow ? 32 : 44, Math.ceil((Math.max(...Array.from({ length: 12 }, (_, i) => day(new Date(y, i, 1), { month: "short" }).length)) * 13 * 0.6 + 8) * ctx.fontScale)), dn = h => day(h.at, { day: "numeric" });
    const leaf = (h, bg) => Column(M.width(lw).background(bg, RoundedCornerShape(10)).padding({ vertical: 5 }), { horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) }, say(mon(h), 13, SemiBold, K.ink), say(dn(h), 15, FontWeight.Bold, K.ink));
    const plate = () => Column(M.width(72).background(K.accent, RoundedCornerShape(16)).padding({ vertical: 10 }), { horizontalAlignment: Alignment.CenterHorizontally }, say(mon(next), 15, SemiBold, K.onAccent), say(dn(next), 28, FontWeight.Bold, K.onAccent));
    // The head: the holiday's name, the days, its date.
    const name = m => Column(m, { verticalArrangement: Arrangement.spacedBy(4) }, say(next.short, 15, Normal, K.soft, M, { maxLines: 2 }), say(count, big, FontWeight.Bold, K.ink), dated ? say(plated ? day(next.at, { weekday: "long" }) + (next.off ? " · off " + day(new Date(+next.at + next.off * 864e5), { weekday: "short" }) : "") : meta(next), 15, Normal, K.soft) : null);
    const head = m => plated ? Row(m.fillMaxWidth(), { horizontalArrangement: Arrangement.spacedBy(12) }, name(M.weight(1)), plate()) : name(m);
    // One dot for each day since the last holiday: the days gone in the track, the days left in the accent. Columns that give the largest dots in the room.
    const field = (rw, rh, m) => { let c = 4, p = 0; for (let k = 4; k <= gap; k++) { const q = Math.min(rw / k, rh / Math.ceil(gap / k), 26); if (q >= p) [c, p] = [k, q]; }
      return Box(m, { contentAlignment: Alignment.BottomStart }, Dots(M.size(c * p, Math.ceil(gap / c) * p).semantics({ contentDescription: next.left + " of " + gap + " days to " + next.name + " left" }),
        { data: Array.from({ length: gap }, (_, i) => (i < gap - next.left ? 0 : 1)), columns: c, gap: 0.3, shape: "circle", color: K.accent, empty: K.track })); };
    // A fact of the year, for the high cell.
    const facts = Row(M.fillMaxWidth().padding({ horizontal: E, top: 16 }), pair(K, list.filter(h => [1, 5].includes((h.at.getDay() + h.off + 7) % 7)).length, "long weekends", 15, M.weight(1)), pair(K, list.filter(h => h.at.getFullYear() === y).length, "left in " + y, 15, M.weight(1)));
    // The next dates in 1 box (in small on the ground, where a box leaves no room): the name, its date, and the days at the end; each on its leaf; where it is narrow, the days under the name at 13.
    const lf = !tiny && !flat && (!narrow || rw - lw - 8 >= 76 * ctx.fontScale) && (f !== "small" || H - E - headH - 12 - 8 >= 48 * ctx.fontScale), wk = h => day(h.at, { weekday: "short" }) + (h.off ? " · off " + day(new Date(+h.at + h.off * 864e5), { weekday: "short" }) : ""), pitch = tiny ? (one ? 58 : 74) : narrow ? (lf ? 60 : 54) : one && !lf ? 40 : one ? 50 : 54, ds = h => say(h.left + " d", 15, SemiBold, K.ink);
    const row = k => h => Row(M.fillMaxWidth().fillParentMaxHeight(1 / k), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(narrow ? 8 : 10) },
      lf ? leaf(h, f === "small" ? K.box : K.ground) : null, tiny || narrow && lf ? Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(h.short, 13, SemiBold, K.ink, M, { maxLines: 2 }), say(h.left + " d" + (tiny && !one ? " · " + day(h.at, md) : ""), 13, Normal, K.soft, M, { maxLines: 2 }))
        : pair(K, h.short, narrow ? h.left + " d" + (one ? "" : " · " + day(h.at, md)) : one ? null : lf ? wk(h) : meta(h), 15, M.weight(1)), narrow ? null : ds(h));
    const rows = (m, k) => LazyColumn(m, items(list.slice(1), { key: h => h.name + h.left }, row(k)));
    const box = (m, k) => well(K, m, LazyColumn(M.fillMaxSize(), items(list.slice(1), { key: h => h.name + h.left }, row(k))));
    const root = content => Surface({ color: K.ground, contentColor: K.ink }, content);
    if (wide) return root(Row(M.fillMaxSize(), Column(M.weight(1).fillMaxHeight().padding({ start: E, top: E, bottom: E, end: 12 }), head(M),
      flat ? null : field(w - 12, H - 2 * E - headH - 12, M.weight(1).fillMaxWidth().padding({ top: 12 }))),
      box(M.width(bw - B).fillMaxHeight().padding({ vertical: B, end: B }), fits(H - 2 * B - 24, pitch, ctx))));
    const k = Math.min(f === "large" ? 4 : 3, fits(H - E - headH - 12 - 30 - 12 - B - 24 - (xl ? 64 : 0), pitch, ctx)), fh = H - E - headH - 12 - 12 - B - k * pitch * Math.min(ctx.fontScale, 1.15) - 24 - (xl ? 64 : 0);
    if (one) return root(Column(M.fillMaxSize().padding({ top: E }), head(M.padding({ horizontal: E })), Spacer(M.height(12)),
      f === "small" ? rows(M.weight(1).fillMaxWidth().padding({ horizontal: E, bottom: 8 }), fits(H - E - headH - 12 - 8, pitch, ctx)) : box(M.weight(1).fillMaxWidth().padding({ horizontal: B, bottom: B }), fits(H - E - headH - 12 - B - 24, pitch, ctx))));
    return root(Column(M.fillMaxSize().padding({ top: E }), head(M.padding({ horizontal: E })), field(w, fh, M.weight(1).fillMaxWidth().padding({ horizontal: E, top: 12 })), xl ? facts : null,
      Spacer(M.height(12)), box(M.height(k * pitch * Math.min(ctx.fontScale, 1.15) + 24).fillMaxWidth().padding({ horizontal: B }), k), Spacer(M.height(B))));
  },
};

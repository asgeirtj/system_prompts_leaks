// EXAMPLE, level 1. Build: a sum that is paid off: a huge exact number, one bar, a table by year. The request: "I want a widget for my home screen. mortgage payoff progress: 412k original, 371,200 left, 2.9%, 2,150 a month. show how much is paid and when it's done. keep it light"
// Learn: the count layout with 1 shape: the share as the hero over a thin bar in segments, a paid part and then 1 for each year left, each as wide as the loan it pays off, this year by what it still pays; the end date in a box; the table of years as rows on the ground.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 43200}]
// look: {"level":1,"idea":"How much is paid, and when it is done","hero":"The share that is paid, large, over 1 bar in segments by year","verdict":"none","archetype":"number","palette":"mist: cool grey ground, white box, ink, 1 grey and 1 blue","type":"default, hero 34 Bold, 13 to 17 for the rest, tabular figures in the table"}
const LOAN = { original: 412000, balance: 371200, rate: 0.029, payment: 2150, asOf: [2026, 10] };   // the balance of November 2026 (month: 0 to 11). One payment in each month after it
const M = Modifier, P = ColorProvider, { Normal, SemiBold } = FontWeight, gap = Arrangement.spacedBy, middle = Alignment.CenterVertically;
const K = { ground: P("#EDF0F5", "#22262E"), ink: P("#14171C", "#F2F4F7"), soft: P("#595C61", "#B6B8BD"), box: P("#FFFFFF", "#363A41"), accent: P("#1F4FD1", "#9DBBFF"), track: P("#C8CBD0", "#454950") };
// SYSTEM. K: the colors. E = edge(ctx).
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2 });
const well = (K, m, ...kids) => Column(m.background(K.box, RoundedCornerShape(16)).padding({ horizontal: 14, vertical: 12 }), ...kids);
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));   // how many rows show whole in about this room. pitch: 36 to 40 for 1 line, 48 to 52 for 2. These have room for large text
const share = (part, whole) => (!(whole > 0) || !(part > 0) ? 0 : part >= whole ? 100 : Math.min(Math.max(Math.round(part / whole * 100), 1), 99));   // the % for the words, rounded. 100 only when all is done, 0 only when nothing is. The bar takes part / whole
// The schedule: bal[k] is the balance after k payments. Each month: interest on the balance, then the payment. The last payment is smaller.
function plan(ctx) {
  const now = new Date(ctx.now), r = LOAN.rate / 12, bal = [LOAN.balance];
  while (bal[bal.length - 1] > 0.005 && bal.length < 1200) { const b = bal[bal.length - 1], i = b * r; bal.push(Math.max(0, b + i - Math.min(LOAN.payment, b + i))); }
  const n = bal.length - 1, gone = Math.max(0, Math.min(n, (now.getFullYear() - LOAN.asOf[0]) * 12 + now.getMonth() - LOAN.asOf[1])), end = new Date(LOAN.asOf[0], LOAN.asOf[1] + n, 1);
  const at = y => bal[Math.max(0, Math.min(n, (y - LOAN.asOf[0]) * 12 + 11 - LOAN.asOf[1]))], years = [];
  for (let y = Math.min(now.getFullYear(), end.getFullYear()); y <= end.getFullYear(); y++) years.push({ year: y, left: at(y), paysOff: at(y - 1) - at(y) });
  return { left: bal[gone], paid: LOAN.original - bal[gone], share: 1 - bal[gone] / LOAN.original, months: n - gone, end, years };
}
widget = {
  initialState: {}, refreshMinutes: 720,
  timeline(ctx) { const d = new Date(ctx.now); return [{ at: new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime() + 1000, state: {} }]; },   // the next payment
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), p = plan(ctx), side = f === "wide" && H >= 160, flat = H < 160, tnum = { fontFeatureSettings: "tnum" };
    const money = v => new Intl.NumberFormat(ctx.locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(v);
    const short = v => new Intl.NumberFormat(ctx.locale, { style: "currency", currency: "USD", notation: "compact", maximumSignificantDigits: 4 }).format(v);
    const pct = new Intl.NumberFormat(ctx.locale, { style: "percent" }).format(share(p.paid, LOAN.original) / 100);
    const date = new Intl.DateTimeFormat(ctx.locale, { month: "short", year: "numeric" }).format(p.end), done = p.months ? "Done " + date : "Paid off", span = Math.floor(p.months / 12) + " y " + (p.months % 12) + " mo left";
    const room = (side || flat ? Math.round(W * 0.52) : W) - 2 * E, narrow = (side || flat ? W - room - 3 * E : room) < 130;
    const dated = narrow && p.months, when = dated ? date : done, until = !p.months || dated && (side || flat || f === "small") ? null : narrow ? span.slice(0, -5) : span, fs = dated && f === "small" && H < 180 ? 13 : 15;   // narrow: "Done" goes over the date as its label
    // The bar: what is paid, then 1 segment for each year left (or 2 to 3 years, where room is short), as wide as the loan it pays off. The first holds what this year still pays.
    const g = Math.ceil(p.years.length / Math.max(2, Math.floor(room / 14))), part = (w, lit) => Box(M.weight(Math.max(w, 1)).fillMaxHeight().clip(CircleShape).background(K.track), Box(M.fillMaxWidth(lit).fillMaxHeight().background(K.accent)));
    const bar = Row(M.fillMaxWidth().height(12).semantics({ contentDescription: pct + " paid" }), { horizontalArrangement: gap(4) },
      flat || p.years.length < 2 ? part(1, p.share) : [part(p.paid, 1), Array.from({ length: Math.ceil(p.years.length / g) }, (_, i) => part(p.years.slice(i * g, i * g + g).reduce((s, y, j) => s + (i + j ? y.paysOff : p.left - y.left), 0), 0))]);
    const ends = Row(M.fillMaxWidth().padding({ top: 6 }), say(p.years[0]?.year ?? "", 13, Normal, K.soft, M.weight(1)), say(p.end.getFullYear(), 13, Normal, K.soft));
    const tiny = f === "small" && H < 180, inline = heroSize(pct + " paid", room) > 20, big = flat ? 28 : heroSize(inline ? pct + " paid" : pct, room);   // the noun beside the share where it fits at 28 or more, else in the line under it
    const head = m => Column(m, label(K, (tiny || flat) && !inline ? "Loan paid" : "Mortgage"), flat || tiny ? null : Spacer(M.height(4)), say(inline ? pct + " paid" : pct, big, FontWeight.Bold, K.ink),
      flat || tiny ? null : say(money(p.paid) + (inline ? "" : " paid") + (room >= 170 || inline && room >= 130 ? " of " + short(LOAN.original) : ""), 13, Normal, K.soft, M.padding({ top: 4 })),
      Spacer(side ? M.weight(1) : M.height(tiny ? 4 : flat || f === "small" ? 8 : 12)), bar, flat || f === "small" ? null : ends);
    // From 480 high: where the next payment goes, loan against interest.
    const cost = Math.min(LOAN.payment, p.left * LOAN.rate / 12), next = f === "large" && H >= 480 && p.months ? say("Next " + money(LOAN.payment - cost) + " loan, " + money(cost) + " interest", 15, Normal, K.soft, M.padding({ top: 6 }), { maxLines: 2 }) : null;
    const end = m => well(K, m, dated ? label(K, "Done") : null, say(when, fs, SemiBold, K.ink), !until || f === "small" && H < 220 ? null : say(until, fs, Normal, K.soft, M.padding({ top: 6 })), next);
    const year = y => Row(M.fillMaxWidth().fillParentMaxHeight(1 / k), { verticalAlignment: middle }, say(y.year, 15, y === p.years[0] ? SemiBold : Normal, y === p.years[0] ? K.accent : K.ink, M.weight(1), tnum), say(W < 150 ? short(y.left) : money(y.left), 15, SemiBold, K.ink, M, tnum));
    const free = side ? H - 2 * E - 84 : H - 2 * E - 220 - (next ? (W < 300 ? 46 : 26) : 0), titled = free >= 92, k = fits(free - (titled ? 20 : 0), titled ? 32 : 36, ctx), rows = Column(M.weight(1).fillMaxWidth(), titled && say(W < 150 ? "Balance" : "Balance at year end", 13, Normal, K.soft, M.padding({ bottom: 4 })), LazyColumn(M.weight(1).fillMaxWidth(), items(p.years, { key: y => y.year }, year)));
    const root = (...kids) => Surface({ color: K.ground, contentColor: K.ink }, ...kids);
    if (flat) return root(Row(M.fillMaxSize().padding({ horizontal: E, vertical: 12 }), { verticalAlignment: middle, horizontalArrangement: gap(E) }, head(M.width(room)), end(M.weight(1))));
    if (side) return root(Row(M.fillMaxSize().padding(E), { horizontalArrangement: gap(E) }, head(M.width(room).fillMaxHeight()), Column(M.weight(1).fillMaxHeight(), end(M.fillMaxWidth()), narrow ? Column(M.padding({ top: 12 }), say(short(p.left), 15, SemiBold, K.ink), say("left", 15, Normal, K.soft, M.padding({ top: 6 }))) : [Spacer(M.height(8)), rows])));
    return root(Column(M.fillMaxSize().padding(E), head(M.fillMaxWidth()), Spacer(f === "small" ? M.weight(1) : M.height(16)), end(M.fillMaxWidth()), f === "small" ? null : [Spacer(M.height(8)), rows]));
  },
};

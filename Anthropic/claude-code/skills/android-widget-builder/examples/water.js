// EXAMPLE, level 3. Build: a counter with taps: the picture is the gauge. The request: "make me a water tracker widget. 8 glasses a day, tap to add one"
// A counter with taps where the water IS the gauge: its edge is 2 waves in 2 tones (a back wave in the track tone), it holds the buttons at 0 and rises to just under the words at the goal; in wide the verdict stands on it at the start and the buttons at the end, in tall and large the week's bars stand on it. Learn: the room the words need, counted first; the water's low and high lines from it; 1 helper draws the water for every size.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 60}]
// look: {"level":3,"move":"level","idea":"How full is today, and am I on track","hero":"The count, 0 of 8 glasses, over water with a 2-tone waved edge that rises from the foot with each glass","verdict":"On track / 2 behind / Done for today","archetype":"level","palette":"blue: a deep blue ground, a pale blue band of water, white ink, the verdict in the accent","type":"default, count 34 Bold, words 15"}
const GOAL = 8;
const M = Modifier, P = ColorProvider, { Medium, SemiBold, Bold } = FontWeight, middle = Alignment.CenterVertically, center = Alignment.CenterHorizontally;
const K = { ground: P("#1757AC", "#11305A"), ink: P("#FFFFFF", "#FFFFFF"), soft: P("#C7D7EB", "#BAC3CF"), accent: P("#C4DCFF", "#BBD7FF"), onAccent: P("#11305A", "#11305A"), track: P("#3E74BA", "#395376"), band: P("#C4DCFF", "#1C4A86"), onBand: P("#11305A", "#FFFFFF"), softOnBand: P("#405D85", "#B6C5D8"), markOnBand: P("#1757AC", "#BBD7FF") };

// SYSTEM, as it is
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2 });
const pill = (text, onClick, fill, ink, m = M, high = 40, icon, enabled = true) => Button(m.height(high), { onClick, enabled, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: fill, contentColor: ink }), contentPadding: PaddingValues({ start: icon ? 12 : 14, end: icon ? 16 : 14 }) }, icon ? [Icon(icon, M.size(20), { bold: true }), Spacer(M.width(6))] : null, say(text, 15, FontWeight.SemiBold));
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));

const dayKey = (ms, tz) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(ms));
const hourOf = (ms, tz) => Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date(ms)));
const today = ctx => ctx.state.log[dayKey(ctx.now, ctx.timeZone)] ?? 0;   // 1 log by day, today too: yesterday is there before the first tap of today
const due = ctx => Math.max(0, Math.min(GOAL, Math.floor(((hourOf(ctx.now, ctx.timeZone) - 8) / 14) * GOAL) + 1));
function verdict(ctx, n) {
  if (n >= GOAL) return "Done for today";
  if (n === 0) return "None yet";
  return n >= due(ctx) ? "On track" : due(ctx) - n + " behind";
}
function nextBy(ctx, n) {
  if (n >= GOAL) return "See you tomorrow";
  const d = new Date(ctx.now); d.setHours(8 + Math.ceil(((n + 1) * 14) / GOAL), 0, 0, 0);
  if (d.getTime() <= ctx.now) return "Have one now";   // a time to come is never in the past
  return "Next by " + new Intl.DateTimeFormat(ctx.locale, ctx.units.hours === 12 ? { hour: "numeric", hour12: true } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
}

// The week on the water: a bar for each day, as full as the day was, today in bold.
function week(ctx, n, high) {
  const dow = new Date(ctx.now).getDay();
  return Row(M.fillMaxWidth().height(high), ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((day, i) => {
    const got = i === dow ? n : i < dow ? (ctx.state.log[dayKey(ctx.now - (dow - i) * 86400000, ctx.timeZone)] ?? 0) : 0;
    return Column(M.weight(1).fillMaxHeight().semantics({ contentDescription: day + ", " + got + " of " + GOAL }), { horizontalAlignment: center },
      Box(M.weight(1).width(12), { contentAlignment: Alignment.BottomCenter }, Box(M.fillMaxWidth().fillMaxHeight(Math.max(0.1, Math.min(1, got / GOAL))).background(got ? K.markOnBand : K.softOnBand, RoundedCornerShape(4)))),
      say(day[0], 13, i === dow ? Bold : Medium, i === dow ? K.onBand : K.softOnBand, M.padding({ top: 4 })));
  }));
}

// The water: a back wave in the track tone behind a front wave in the band tone, both rising to y; still at the goal.
const waterAt = (W, H, y, a) => Canvas(M.fillMaxSize(), d => {
  const b = a / 4;   // the back wave flattens with the front one
  d.drawPath({ color: K.track, path: Path(`M0 ${y - 10 * b}C${W / 4} ${y - 18 * b} ${W / 2} ${y - 2 * b} ${(3 * W) / 4} ${y - 12 * b}S${W} ${y - 14 * b} ${W} ${y - 8 * b}V${H}H0Z`) });
  d.drawPath({ color: K.band, path: Path(`M0 ${y}C${W / 3} ${y - a} ${(2 * W) / 3} ${y + a} ${W} ${y}V${H}H0Z`) });
});

widget = {
  initialState: { log: {} }, refreshMinutes: 360,
  // No code runs by itself: the pictures of the next 24 hours ahead, at midnight (the band is low again) and at each hour of the day ("on track" moves on). refreshMinutes makes the list anew.
  timeline(ctx) { const d = new Date(ctx.now); return Array.from({ length: 24 }, (_, i) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + i + 1)).filter(at => at.getHours() === 0 || at.getHours() >= 8).map(at => ({ at: at.getTime() + 1000, state: {} })); },
  actions: {
    add(ctx) { ctx.state.log[dayKey(ctx.now, ctx.timeZone)] = Math.min(99, today(ctx) + 1); },
    undo(ctx) { if (today(ctx) > 0) ctx.state.log[dayKey(ctx.now, ctx.timeZone)] = today(ctx) - 1; },
  },
  render(ctx) {
    const n = today(ctx), share = Math.min(1, n / GOAL), W = ctx.width, H = ctx.height, E = edge(ctx), flat = ctx.size === "wide" && H < 200;
    const heroRoom = flat || H < 180 ? 110 : W - 2 * E, count = hero(K, n + " of " + GOAL, heroRoom, M.semantics({ contentDescription: n + " of " + GOAL + " glasses" }));
    // The buttons stand on the water: + first (last in wide, at the end), so that it keeps its place when undo comes and goes; undo is the outlined one.
    const add = W >= 300 ? pill("Glass", action("add"), K.ground, K.ink, M.semantics({ contentDescription: "Add a glass" }), 40, "add") : disc("add", "Add a glass", action("add"), K.ground, K.ink);
    const undo = Box(M.size(40).clip(CircleShape).border(1.5, K.markOnBand, CircleShape).clickable(action("undo")), { contentAlignment: Alignment.Center }, Icon("arrowBendUpLeft", M.size(20), { tint: K.onBand, bold: true, contentDescription: "Undo" }));
    const buttons = Row({ horizontalArrangement: Arrangement.spacedBy(8), verticalAlignment: middle }, add, n > 0 ? undo : null);
    const pad = 16, hs = heroSize(n + " of " + GOAL, heroRoom);
    // The band moves in equal steps from its low line (the room of both buttons, undo or not) to just under the words; a line of words goes first if the rise would be under 60.
    let showVerdict = H >= 200, wk = (ctx.size === "large" || ctx.size === "tall") && H >= 300;
    const words = () => [label(K, W - 2 * E >= (flat ? 260 : 190) ? "Glasses of water" : "Water"), count, showVerdict ? say(verdict(ctx, n), 15, SemiBold, K.accent, M, { maxLines: 2 }) : null];
    if (ctx.size === "wide" && H >= 180) {   // wide: the verdict on the water at the start, the buttons at the end; the water rises from under them to under the count
      const foot = 40 + 2 * 12, topY = E + 22 + hs * 1.2 + 22, hh = foot + Math.max(8, H - topY - foot) * share, k2 = n > 0 ? undo : null;
      return Surface({ color: K.ground, contentColor: K.ink }, Box(M.fillMaxSize(), waterAt(W, H, H - hh, n >= GOAL ? 0 : 4),
        Column(M.fillMaxSize().padding({ horizontal: E, top: E }), label(K, W - 2 * E >= 260 ? "Glasses of water" : "Water"), count, Spacer(M.weight(1)),
          Row(M.fillMaxWidth().padding({ bottom: 12 }), { verticalAlignment: middle }, Column(M.weight(1), say(verdict(ctx, n), 15, SemiBold, K.onBand), H >= 180 ? say(nextBy(ctx, n), 13, Medium, K.softOnBand, M.padding({ top: 6 })) : null), Row({ horizontalArrangement: Arrangement.spacedBy(8), verticalAlignment: middle }, k2, add)))));
    }
    if (H < 200) {   // too low to rise: a segment for each glass
      const top = Column(flat ? M.weight(1).padding({ end: 8 }) : M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, words(),
        Row({ horizontalArrangement: Arrangement.spacedBy(3) }, Array.from({ length: GOAL }, (_, i) => Box(M.weight(1).height(6).background(i < n ? K.accent : K.track, CircleShape)))));
      const keys = Row({ horizontalArrangement: Arrangement.spacedBy(8) }, disc("add", "Add a glass", action("add"), K.accent, K.onAccent, M, 40), disc("arrowBendUpLeft", "Undo", action("undo"), K.track, K.ink, M, 40, n > 0));
      return Surface({ color: K.ground, contentColor: K.ink }, flat ? Row(M.fillMaxSize().padding({ horizontal: E }), { verticalAlignment: middle }, top, keys) : Column(M.fillMaxSize().padding(E), top, keys));
    }
    // Count the words' room first: the band starts at the foot with room for the buttons (and the week), rises to 22 under the words (the back wave stands up to 14 over its line); the next time, then the week, then the verdict go if the rise would be under 60.
    const lowOf = () => pad + 40 + 12 + (wk ? 64 + 12 : 0), topOf = () => E + 22 + hs * 1.2 + (showVerdict ? 22 : 0), rise = (more = 0) => H - topOf() - more - 22 - lowOf();
    const withNext = rise(24) >= 60;
    if (!withNext && rise() < 60) wk = false;
    if (!withNext && rise() < 60) showVerdict = false;
    const next = withNext ? say(nextBy(ctx, n), W - 2 * E < 120 ? 13 : 15, Medium, K.soft, M.padding({ top: 6 }), { maxLines: 2 }) : null;
    const low = lowOf(), h = low + Math.max(12, rise(withNext ? 24 : 0)) * share, y = H - h, a = n >= GOAL ? 0 : 4;
    const water = waterAt(W, H, y, a);
    return Surface({ color: K.ground, contentColor: K.ink }, Box(M.fillMaxSize(), water,
      Column(M.fillMaxSize().padding({ horizontal: E, top: E }), { verticalArrangement: Arrangement.spacedBy(4) }, ...words(), next, Spacer(M.weight(1)),
        wk ? week(ctx, n, 64) : null, Box(M.padding({ top: 12, bottom: pad }), buttons))));
  },
};

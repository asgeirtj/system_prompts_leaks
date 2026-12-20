// EXAMPLE, level 1. Build: a few things to tick off each day, by the clock. The request: "make me a widget: medication reminder: levothyroxine 7am, vitamin D with lunch, magnesium 10pm, check each off daily. keep it light"
// Level 1, calm: the time of the next dose as the hero under a quiet label, then each dose a white box of its own with a tick, the due ones solid accent, a taken one checked and soft. Learn: the box IS the checkbox; small = 1 dose + ONE pill; a late dose says "Not logged" and stays in front; large adds the week as 7 dots.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 300}]
// look: {"level":1,"idea":"What is due, and what is taken","hero":"The time of the next dose","verdict":"Due now / All taken","archetype":"tiles","palette":"stone: warm grey ground, white boxes, ONE deep green","type":"default, time bold, names semibold"}
const MEDS = [{ id: "levo7", name: "Levothyroxine", hour: 7 }, { id: "vitd12", name: "Vitamin D", hour: 12, says: "with lunch" }, { id: "mag22", name: "Magnesium", hour: 22 }];   // whole hours; a new dose gets a new id
const EARLY = 1, LATE = 1, AHEAD = 4;   // a dose is near 1 hour before its time, and due for 1 hour. The button takes it up to 4 hours early, but is Undo for 1 hour after a tick
const from4 = MEDS.map(m => (m.hour + 20) % 24), first = Math.min(...from4), before = Math.max(...from4) - 24;   // the doses around 4:00, in hours from it
const TURN = 4 + (first - before < 8 ? first - EARLY : Math.min(Math.max(first < 13 ? 0 : 8, before + 3), first - 3));   // the day turns at 4:00, at 12:00 with no dose before 17:00, and 3 hours from each dose. After a short night: 1 hour before the first
const inDay = h => (h + 24 - TURN) % 24 + TURN;   // 1:00 is hour 25
MEDS.forEach(m => (m.hour = inDay(m.hour))); MEDS.sort((a, b) => a.hour - b.hour);
const P = ColorProvider, { Medium, SemiBold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
const K = { ground: P("#EEEFEA", "#252722"), ink: P("#171815", "#F3F4F0"), soft: P("#5C5D59", "#B7B8B4"), box: P("#FFFFFF", "#393A36"), accent: P("#0B6B4B", "#8FE0BC"), onAccent: P("#EEEFEA", "#252722"), track: P("#C9CAC6", "#484A45") };
// SYSTEM. K: the colors. E = edge(ctx).
const M = Modifier;
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2 });
const pill = (text, onClick, fill, ink, m = M, high = 40, icon, enabled = true) => Button(m.height(high), { onClick, enabled, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: fill, contentColor: ink }), contentPadding: PaddingValues({ start: icon ? 12 : 14, end: icon ? 16 : 14 }) }, icon ? [Icon(icon, M.size(20), { bold: true }), Spacer(M.width(6))] : null, say(text, 15, FontWeight.SemiBold));
const tick = (done, ring, fill, mark, says) => Box((done ? M.size(22).background(fill, CircleShape) : M.size(22).border(2, ring, CircleShape)).semantics({ contentDescription: says }), { contentAlignment: Alignment.Center }, done ? Icon("check", M.size(14), { tint: mark, bold: true }) : null);   // in a toggleable row
const key = (ms, tz) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(ms).setHours(new Date(ms).getHours() < TURN ? -12 : 12));
const doneOf = ctx => (ctx.state.day === key(ctx.now, ctx.timeZone) ? ctx.state.done : []).filter(id => MEDS.find(m => m.id === id));   // a dose can have left the list
widget = {
  initialState: { day: "", done: [], share: {}, undoTill: 0 }, refreshMinutes: 60,   // the look moves on with each reload. With no refreshMinutes the widget would stand still after the last entry of timeline
  actions: {
    mark(ctx, a) {
      const s = ctx.state, k = key(ctx.now, ctx.timeZone);
      if (a.day !== k) return;   // a picture of the day before
      const others = doneOf(ctx).filter(id => id !== a.id);   // a new day starts empty
      Object.assign(s, { day: k, done: a.value ? [...others, a.id] : others, undoTill: a.value ? ctx.now + 3600000 : 0 });
      s.share = Object.fromEntries([...Object.entries(s.share).filter(([d]) => d !== k).slice(-27), [k, s.done.length / MEDS.length]]);   // not a count: a new or dropped dose leaves past days as they were
    },
  },
  timeline(ctx) { const d = new Date(ctx.now), at = h => new Date(d.getFullYear(), d.getMonth(), d.getDate() + (d.getHours() >= h ? 1 : 0), h).getTime() + 1000; return [...new Set([TURN, ...MEDS.flatMap(m => [m.hour - AHEAD, m.hour - EARLY, m.hour, m.hour + LATE])].map(h => at((h + 24) % 24))), ctx.state.undoTill].filter(t => t > ctx.now).sort((a, b) => a - b).map(t => ({ at: t, state: {} })); },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), done = doneOf(ctx), n = done.length, now = new Date(ctx.now), hour = inDay(now.getHours()) + now.getMinutes() / 60, day = key(ctx.now, ctx.timeZone);
    const h12 = ctx.units.hours === 12, clock = h => (h12 ? (h % 12 || 12) + (h % 24 < 12 ? " AM" : " PM") : h % 24 + ":00"), when = m => (m.says ? "Lunch" : clock(m.hour));
    const late = m => !done.includes(m.id) && hour >= m.hour + LATE, passed = m => late(m) && MEDS.some(o => o.name === m.name && o.hour > m.hour && hour >= o.hour - EARLY);
    // In front: a near or due dose, else the latest late one until the next dose of its medicine is near, else the next one. With none left, the count.
    const open = MEDS.filter(m => !done.includes(m.id) && !passed(m)), next = open.find(m => !late(m) && hour >= m.hour - EARLY) ?? open.filter(late).pop() ?? open[0], all = !next, logs = !all && late(next), due = !all && hour >= next.hour;
    const one = f === "small" || H < 160 || W < 300 && f === "wide", last = MEDS.find(m => m.id === done[n - 1]), undoes = one && n > 0 && (all || next.hour !== last.hour && hour < next.hour - (ctx.now < ctx.state.undoTill ? EARLY : AHEAD));
    const state = logs ? "Not logged" : n === MEDS.length ? "All taken" : all ? MEDS.length - n + " not logged" : due ? "Due now" : "Next dose";
    const value = all ? n + " of " + MEDS.length : when(next), under = n === MEDS.length ? "Back at " + clock(MEDS[0].hour) : undoes || all ? clock(last.hour) + " taken" : next.name;
    const take = m => pill(logs ? "Took it" : undoes ? "Undo" : "Taken", action("mark", { id: (undoes ? last : next).id, value: !undoes, day }), K.accent, K.onAccent, m, 44);
    const root = (m, ...parts) => Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(m), parts));
    const head = (room, sub, m = M) => Column(f === "small" ? m : m.height((sub ? 94 : 68) * ctx.fontScale), { verticalArrangement: gap(4) }, label(K, state), hero(K, value, room), sub ? say(under, 15, Medium, K.soft) : null);
    if (f !== "small" && one) return root({ horizontal: E }, Row(M.fillMaxSize(), { horizontalArrangement: gap(12), verticalAlignment: middle }, Column(M.weight(1), { verticalArrangement: gap(4) }, label(K, all || logs ? state : (due ? "Due" : "Next") + " · " + value), say(under, 15, SemiBold, K.ink), logs ? say(value, 13, Medium, K.soft) : null), take(M.width(88))));
    if (f === "small") return root({ horizontal: E - 4, top: E, bottom: E - 4 }, Column(M.weight(1).padding({ horizontal: 4 }), head(W - 2 * E, true)), take(M.fillMaxWidth()));
    // A dose: a box of its own that is its checkbox. Due or in front = solid accent, taken = a check and soft words, all others = white. Narrow: the name on a line of its own.
    const inBox = (f === "wide" ? W - Math.min(W * 0.38, 150) - 16 : W) - 2 * (E - 4) - 28, line = inBox - 95, narrow = line < 13 * 0.6 * 13, size = line >= 15 * 0.6 * 13 ? 15 : 13;
    const dose = m => { const on = done.includes(m.id), lit = !on && (m === next || hour >= m.hour && !late(m)), says = late(m) && line > 190, ink = lit ? K.onAccent : on ? K.soft : K.ink, mark = tick(on, ink, K.accent, K.onAccent, m.name), time = say(when(m) + (says ? " · Not logged" : ""), says ? 13 : size, Medium, lit ? ink : K.soft), name = say(m.name, size, SemiBold, ink, narrow ? M : M.weight(1));
      return Box(M.weight(1).fillMaxWidth().clip(RoundedCornerShape(16)).background(lit ? K.accent : K.box).toggleable(on, action("mark", { id: m.id, day })).padding({ horizontal: narrow ? 10 : 14 }), { contentAlignment: Alignment.CenterStart },
        narrow ? Column({ verticalArrangement: gap(6) }, Row({ horizontalArrangement: gap(8), verticalAlignment: middle }, mark, time), name) : Row({ horizontalArrangement: gap(12), verticalAlignment: middle }, mark, name, time)); };
    const doses = m => Column(m, { verticalArrangement: gap(8) }, MEDS.map(dose));
    if (f === "wide") return root({ horizontal: E - 4, vertical: 16 }, Row(M.fillMaxSize(), { horizontalArrangement: gap(16) }, head(Math.min(W * 0.38, 150) - 4, H >= 180, M.width(Math.min(W * 0.38, 150)).padding({ start: 4, top: 4 })), doses(M.weight(1).fillMaxHeight())));
    // Large adds the week: 7 dots, a full day in ink, today in the accent.
    const days = Array.from({ length: 7 }, (_, d) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - (hour < 24 ? 6 : 7) + d, 12)), full = days.filter((d, at) => (at === 6 ? n / MEDS.length : ctx.state.share[key(d.getTime(), ctx.timeZone)]) === 1).length;
    const week = f === "tall" || H < 360 ? null : Row(M.fillMaxWidth().height(24).padding({ horizontal: 4 }).semantics({ contentDescription: full + " full days this week" }), { verticalAlignment: middle, horizontalArrangement: gap(8) }, say("This week", 13, Medium, K.soft, M.weight(1)),
      days.map((d, at) => Box(M.size(10).background(at === 6 ? K.accent : ctx.state.share[key(d.getTime(), ctx.timeZone)] === 1 ? K.ink : K.track, CircleShape))));
    return root({ horizontal: E - 4, top: E, bottom: 16 }, head(W - 2 * E, H >= 360, M.padding({ horizontal: 4, bottom: 16 })), doses(M.weight(1).fillMaxWidth()), week ? Spacer(M.height(12)) : null, week);
  },
};

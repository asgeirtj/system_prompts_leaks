// EXAMPLE, level 5. Build: a creature or a toy with moods and a diary. The request: "Home Screen widget: make a tamagotchi kind of pet that gets hungry if i dont feed it, make it cute"
// Level 5, flat and calm: a mint creature of 5 forms stands on a low band at the foot of a deep green ground; its height, ears and eyes are its mood. Learn: the mood word is the hero under the label and the creature the 1 bold move, sized by the room it is given (a Canvas with a viewport); hunger comes from ctx.now, the timeline brings the next moods, the diary is whole rows with the newest in the accent.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 120}]
// look: {"level":5,"idea":"How my pet feels and when it eats","hero":"the mood word under the label and its 4 hearts, over a mint creature that stands on a low band","verdict":"Happy / Fine / Hungry / Sulking / Asleep","archetype":"picture","palette":"green: a deep green ground #0E6B4E (dark #0B3B2D), a low band in track #37846C (dark #345C51), a mint accent #A9F0D0","type":"Default, label 15, the mood Bold 34 or 28, rows and facts 15, buttons 15 SemiBold"}

const M = Modifier, P = ColorProvider, middle = Alignment.CenterVertically;
const K = { ground: P("#0E6B4E", "#0B3B2D"), ink: P("#FFFFFF", "#FFFFFF"), soft: P("#CFE1DC", "#B1C0BC"), accent: P("#A9F0D0", "#A9F0D0"), onAccent: P("#0B3B2D", "#0B3B2D"), track: P("#37846C", "#345C51") };
// SYSTEM. K: the colors. E = edge(ctx).
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const heroFit = room => Math.min(...["Sulking", "No more!", "Feed me!"].map(w => heroSize(w, room)));   // 1 size for every word that a size can show, with room to spare
const pill = (text, onClick, fill, ink, m = M, high = 40, icon, enabled = true) => Button(m.height(high), { onClick, enabled, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: fill, contentColor: ink }), contentPadding: PaddingValues({ start: icon ? 12 : 14, end: icon ? 16 : 14 }) }, icon ? [Icon(icon, M.size(20), { bold: true }), Spacer(M.width(6))] : null, say(text, 15, FontWeight.SemiBold));
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));   // how many rows show whole in about this room. pitch: 36 to 40 for 1 line, 48 to 52 for 2. These have room for large text
const paint = (d, parts) => parts.flat(20).forEach(part => part && part(d));
const oval = (x, y, w, h, color, more) => d => d.drawOval({ color, topLeft: Offset(x, y), size: Size(w, h), ...more });
const rect = (x, y, w, h, color, r = 0, more) => d => d.drawRoundRect({ color, topLeft: Offset(x, y), size: Size(w, h), cornerRadius: CornerRadius(Math.min(r, w / 2, h / 2)), ...more });   // r 99: a pill
// THE PET. 5 flat forms in an s x s square, feet on its floor: 2 ears, a body, 2 eyes. The mood is its height, its ears and its eyes.
const HEART_H = 3 * 3600000;   // 1 heart lasts 3 hours, 4 hearts half a day
const MOOD = { happy: [0.74, 1, 1.1], fine: [0.66, 1, 1], hungry: [0.6, 1, 1.5], sulk: [0.52, 0, 0.35], sleep: [0.46, 0, 0.18] };   // body height, ears up, eye height
const pet = (mood, hop, m, says) => { const [bh, up, eye] = MOOD[mood], b = 100 * bh, top = 100 - b - (hop ? 6 : 0), e = 11;   // in 100 x 100, fitted to the room that m gives
  return Canvas(m.aspectRatio(1).semantics({ contentDescription: says }), { viewport: [100, 100] }, d => paint(d, [up ? [oval(16, top - 20, 22, 36, K.accent), oval(62, top - 20, 22, 36, K.accent)] : [oval(4, top + 8, 34, 20, K.accent), oval(62, top + 8, 34, 20, K.accent)],
    rect(10, top, 80, b, K.accent, 40), [33, 67].map(p => oval(p - e / 2, top + b * 0.4 - e * eye / 2, e, e * eye, K.onAccent))])); };
const hourOf = ctx => Number(new Intl.DateTimeFormat("en-US", { timeZone: ctx.timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date(ctx.now)));
const level = ctx => Math.max(0, Math.min(4, ctx.state.food - (ctx.now - (ctx.state.at || ctx.now)) / HEART_H));
const hatch = ctx => { const s = ctx.state; if (!s.born) { s.born = ctx.now; s.at = ctx.now; s.food = 1; s.log = [{ k: "meal", t: "First snack", at: ctx.now }, { k: "egg", t: "Hatched", at: ctx.now }, { k: "egg", t: "Egg came", at: ctx.now }]; } };
const note = (ctx, k, t, say) => { const s = ctx.state; if (k) s.log = [{ k, t, at: ctx.now }, ...s.log].slice(0, 12); s.say = say; s.sayAt = ctx.now; };

widget = {
  initialState: { born: 0, food: 1, at: 0, log: [], hop: 0, say: "", sayAt: 0, book: {} }, refreshMinutes: 360,   // book: which low sizes show the diary
  leftOut: { small: ["play"], tall: ["book"], large: ["book"] },   // small: feed alone; tall and large: the diary is always open
  async load(ctx) { hatch(ctx); },
  timeline(ctx) { const s = ctx.state, out = [], d = new Date(ctx.now), day = (n, h) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, h).getTime() + 1000;
    for (let k = Math.ceil(level(ctx)) - 1; k >= 0; k--) out.push((s.at || ctx.now) + (s.food - k) * HEART_H + 1000);   // each lost heart
    out.push(s.sayAt + 61000, day(0, 7), day(0, 22), day(1, 0), day(1, 7));   // the word goes, morning, night, 1 day older
    return [...new Set(out)].filter(at => at > ctx.now).sort((a, b) => a - b).map(at => ({ at, state: { hop: 0 } })); },
  actions: {
    feed(ctx) { hatch(ctx); const c = level(ctx); ctx.state.book[ctx.size] = 0; if (c > 3) return note(ctx, null, "", ctx.state.say === "Full!" ? "No more!" : "Full!"); ctx.state.food = Math.min(4, c + 1); ctx.state.at = ctx.now; ctx.state.hop = 0; note(ctx, "meal", "Meal", "Yum!"); },
    play(ctx) { hatch(ctx); const c = level(ctx); ctx.state.book[ctx.size] = 0; if (c <= 0) return note(ctx, null, "", ctx.state.say === "Feed me!" ? "Food!" : "Feed me!"); ctx.state.food = Math.max(0, c - 0.25); ctx.state.at = ctx.now; ctx.state.hop = ctx.state.hop ? 0 : 1; note(ctx, "play", "Play", "Whee!"); },
    book(ctx) { hatch(ctx); ctx.state.book[ctx.size] = ctx.state.book[ctx.size] ? 0 : 1; },
  },
  render(ctx) { const W = ctx.width, H = ctx.height, f = ctx.size, s = ctx.state, E = edge(ctx), c = level(ctx), n = Math.ceil(c), hr = hourOf(ctx), night = hr >= 22 || hr < 7;
    const fresh = s.say && ctx.now - s.sayAt < 60000, mood = night && !fresh ? "sleep" : n >= 3 ? "happy" : n === 2 ? "fine" : n === 1 ? "hungry" : "sulk";
    const word = fresh ? s.say : { sleep: "Asleep", happy: "Happy", fine: "Fine", hungry: "Hungry", sulk: "Sulking" }[mood], age = Math.floor((ctx.now - (s.born || ctx.now)) / 86400000);
    const clock = (ms, long) => new Intl.DateTimeFormat(ctx.locale, { ...(long ? { weekday: "short" } : {}), hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone }).format(new Date(ms));
    const last = s.log.find(e => e.k === "meal"), food = c <= 0 ? "Out of food" : "Food till " + clock((s.at || ctx.now) + s.food * HEART_H), wide = f === "wide";
    const hero = room => say(word, heroFit(room), FontWeight.Bold, K.ink);   // 1 size for every word of a size
    const hearts = (m = M) => Canvas(m.padding({ vertical: 4 }).width(56).height(8).semantics({ contentDescription: n + " of 4 hearts" }), { viewport: [56, 8] }, d => paint(d, [0, 1, 2, 3].map(i => rect(i * 15, 0, 11, 8, i < n ? K.accent : K.track, 99))));   // 4 hearts: 1 lasts 3 hours
    const head = () => Row({ verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(10) }, label(K, "Pet"), hearts());   // the hearts beside the label
    const meta = t => say(t, 15, FontWeight.Normal, K.soft, M, { maxLines: 2 });
    const feed = m => pill("Feed", action("feed"), K.accent, K.onAccent, m, 44), round = name => disc(name === "play" ? "playFilled" : "book", name, action(name), K.track, K.ink, M, 44);
    // The pet stands on a low band that runs from edge to edge.
    const stage = (m, inset = 8, most) => Box(m.fillMaxWidth(), { contentAlignment: Alignment.BottomCenter }, Box(M.fillMaxWidth().height(f === "small" ? 12 : 20).background(K.track)), pet(mood, s.hop, (most ? M.size(most) : M.fillMaxHeight()).padding({ top: inset, bottom: f === "small" ? 6 : 12 }), "The pet, " + word));
    // The diary: whole rows of 1 size, the newest with the accent dot.
    const two = W < 250;   // narrow: the time under the name. The newest name is in the accent.
    const diary = (m, two = W < 250) => LazyColumn(m, items(s.log, e => row(e, s.log.indexOf(e), two)));
    const row = (e, i, two) => ( Row(M.fillMaxWidth().height(two ? (f === "small" ? 48 : 56) : 40), { verticalAlignment: middle },
      (two ? Column : Row)(M.weight(1), two ? { verticalArrangement: Arrangement.spacedBy(4) } : { verticalAlignment: middle }, say(e.t, 15, FontWeight.Medium, i ? K.ink : K.accent, two ? M : M.weight(1)), say(clock(e.at, !two), 15, FontWeight.Normal, K.soft))));
    const root = kids => Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize(), kids));
    const keys = (...more) => Row(M.fillMaxWidth().padding({ horizontal: E, bottom: E, top: 12 }), { horizontalArrangement: Arrangement.spacedBy(8), verticalAlignment: middle }, feed(M.weight(1)), round("play"), more);
    if (wide && H < 160) { const side = W < 320 ? 0 : H - 2 * E, mini = side ? null : pet(mood, s.hop, M.size(28), "The pet, " + word);   // narrow: a small pet beside the label
      return root([Row(M.fillMaxSize().padding({ horizontal: E }), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) }, Column(M.weight(1), Row({ verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) }, label(K, "Pet"), mini), hero(W - 2 * E - 126 - side), hearts()), side ? pet(mood, s.hop, M.size(side), "The pet, " + word) : null, feed(M), round("play"))]); }
    if (f === "small") { const open = s.book.small && s.log.length, hs = Math.min(28, heroSize(word, W - 2 * E)), tight = H - 116 - hs * 1.25 < 48, beside = tight;   // no room for the band: the pet stands beside the label, the word is 20
      return root([Row(M.fillMaxWidth().padding({ start: E, end: 12, top: 12 }), { verticalAlignment: middle }, label(K, "Pet", null, M.weight(1).padding({ top: E - 12 })), beside && !open ? pet(mood, s.hop, M.size(28).padding({ end: 8 }), "The pet, " + word) : null, disc("book", "book", action("book"), K.track, K.ink, M, 40)),
        open ? null : Row(M.fillMaxWidth().padding({ horizontal: E, top: 4 }), { verticalAlignment: Alignment.Bottom }, Column(M.weight(1), say(word, beside ? 20 : hs, FontWeight.Bold, K.ink), hearts())),
        open ? diary(M.weight(1).fillMaxWidth().padding({ horizontal: E }), true) : tight ? Spacer(M.weight(1)) : stage(M.weight(1), 4), Row(M.fillMaxWidth().padding({ horizontal: E, bottom: 12, top: open ? 4 : 8 }), pill("Feed", action("feed"), K.accent, K.onAccent, M.fillMaxWidth(), 40))]); }
    if (wide) { const open = s.book.wide && s.log.length, side = Math.round(W * 0.42);
      return root([Row(M.weight(1).fillMaxWidth(), Column(M.weight(1).fillMaxHeight().padding({ start: E, top: E }), head(), hero(W - side - 2 * E), meta(W < 320 ? food.replace("Food till ", "Till ") : food + " \u00B7 age " + age + " d"), Spacer(M.weight(1))),
        open ? diary(M.width(side).fillMaxHeight().padding({ end: E, top: E }), true) : stage(M.width(side).fillMaxHeight(), E, Math.min(side - 16, H - 76 - E - 32))), keys(round("book"))]); }
    // Tall and large: the head, the pet on its band, whole rows of the diary, the keys.
    const big = f === "large", facts = big && W >= 320, room = W - 2 * E - (facts ? 110 : 0), headH = E + (20 + heroFit(room) * 1.25 + 22) * ctx.fontScale;
    const k = Math.max(1, Math.min(s.log.length, fits(H - headH - (W < 150 ? 124 : 76) - 60, two ? 56 : 40, ctx))), shown = H - headH - (W < 150 ? 124 : 76) - k * (two ? 56 : 40) * ctx.fontScale >= 56;   // no room for the pet: the rows take it
    return root([Row(M.fillMaxWidth().padding({ horizontal: E, top: E }), { verticalAlignment: Alignment.Top }, Column(M.weight(1), head(), hero(room), meta(W < 180 ? food.replace("Food till ", "Till ") : food)),
        facts ? Column(M.width(110), { horizontalAlignment: Alignment.End, verticalArrangement: Arrangement.spacedBy(4) }, meta("Last meal"), say(last ? clock(last.at) : "None", 15, FontWeight.SemiBold, K.ink), meta("Age " + age + " d")) : null),
      shown ? stage(M.weight(1)) : null, shown ? null : Spacer(M.height(8)), diary((M.fillMaxWidth().height(k * (two ? 56 : 40) * ctx.fontScale)).padding({ horizontal: E })), shown ? null : Spacer(M.weight(1)), W < 150 ? Column(M.fillMaxWidth().padding({ horizontal: E, bottom: E, top: 8 }), { verticalArrangement: Arrangement.spacedBy(8) }, feed(M.fillMaxWidth()), pill("Play", action("play"), K.track, K.ink, M.fillMaxWidth(), 44)) : keys()]);
  },
};

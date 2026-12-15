// EXAMPLE, level 4. Build: 2 scores with taps, and a history of games. The request: "build me a widget for this: scoreboard for our ping pong games at the office, me vs Dan, first to 11, keeps match history"
// Split, tiles: the table seen from above: 2 halves edge to edge with a white net between, mine on the violet ground and Dan's on the pale band, each 1 button with its name and the ball (a white disc) at who serves, its score at 34, its center line, and 11 dots at its foot, lit for each point won. Learn: 1 half = 1 control; a game that ends moves into the list, which shows only once there is one; undo is a small disc.
// widget.json: "updates": []
// look: {"level":4,"move":"split","idea":"The score of the game that we play now, and who won before","hero":"the table from above: 2 halves with the net between, a center line in each, the ball at who serves, 2 scores at 34, each half a button that adds a point, 11 dots at the foot for the points","verdict":"First to 11 / Game point / Deuce / Games 3 – 2","archetype":"tiles","palette":"violet: the violet ground for me, the pale band for Dan, the net in white, the ball white, the status in the lime accent","type":"default, scores 34 bold, names 15 semibold, status and games won 13, rows 15"}
const M = Modifier, P = ColorProvider, middle = Alignment.CenterVertically;
const K = { ground: P("#5B34A8", "#2F1B5C"), ink: P("#FFFFFF", "#FFFFFF"), soft: P("#CBBEE3", "#C3BDD0"), accent: P("#D8F57A", "#D8F57A"), onAccent: P("#2F1B5C", "#2F1B5C"), track: P("#7757B7", "#524278"), band: P("#DCCFFF", "#482C85"), onBand: P("#2F1B5C", "#FFFFFF"), softOnBand: P("#5F4D8A", "#C4BBD8"), markOnBand: P("#5B34A8", "#D8F57A"), line: P("#9981C9", "#7E729A"), ball: P("#FFFFFF", "#FFFFFF"), net: P("#FFFFFF", "#FFFFFF") };
// SYSTEM, from parts.js
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));   // how many rows show whole in about this room. pitch: 36 to 40 for 1 line, 48 to 52 for 2. These have room for large text

const A = "Me", B = "Dan", GOAL = 11;

widget = {
  initialState: { me: 0, dan: 0, won: [0, 0], games: [], undo: [] },   // games: the newest first. undo: the scores before each of the last 20 taps
  actions: {
    point(ctx, a) { const s = ctx.state, me = s.me + (a.who === "me" ? 1 : 0), dan = s.dan + (a.who === "dan" ? 1 : 0), over = Math.max(me, dan) >= GOAL && Math.abs(me - dan) >= 2;
      ctx.state.undo = [...s.undo, [s.me, s.dan, over ? 1 : 0]].slice(-20);
      if (!over) { ctx.state.me = me; ctx.state.dan = dan; return; }
      ctx.state.games = [{ me, dan, at: ctx.now }, ...s.games].slice(0, 40); ctx.state.won = [s.won[0] + (me > dan ? 1 : 0), s.won[1] + (dan > me ? 1 : 0)]; ctx.state.me = 0; ctx.state.dan = 0; },   // the game goes into the history and the board is wiped
    undo(ctx) { const s = ctx.state, u = s.undo[s.undo.length - 1]; if (!u) return; ctx.state.undo = s.undo.slice(0, -1); ctx.state.me = u[0]; ctx.state.dan = u[1];
      if (u[2] && s.games.length) { const g = s.games[0]; ctx.state.games = s.games.slice(1); ctx.state.won = [s.won[0] - (g.me > g.dan ? 1 : 0), s.won[1] - (g.dan > g.me ? 1 : 0)]; } },
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, s = ctx.state, E = edge(ctx), flat = H < 160, list = s.games.length > 0 && !flat && f !== "small" && (f === "wide" ? W * 0.44 >= 150 : H >= 300 && W >= 150), up = f === "tall" && !list, narrow = W < 300 && !up, digits = Math.max(2, String(Math.max(s.me, s.dan)).length);
    const n = s.me + s.dan, hi = Math.max(s.me, s.dan), lo = Math.min(s.me, s.dan), serves = ((lo >= GOAL - 1 ? n : Math.floor(n / 2)) + s.won[0] + s.won[1]) % 2;   // 2 serves each, 1 each from 10 all. The first serve changes with each game
    const status = lo >= GOAL - 1 && hi === lo ? "Deuce" : hi >= GOAL - 1 && hi > lo ? "Game point" : s.won[0] + s.won[1] && f === "small" ? "Games " + s.won[0] + " – " + s.won[1] : ((f === "tall" && !list ? W : W / 2) < 120 ? "To " : "First to ") + GOAL;
    const lw = f === "wide" && list ? Math.round(W * 0.56) : W, sh = list && f !== "wide" ? Math.round(H * (f === "large" ? 0.52 : 0.46)) : H, played = s.won[0] + s.won[1] > 0, togo = f === "large" && W >= 320, foot = f !== "small" && !flat && (played || togo) && (f !== "tall" || list || H >= 320);
    const size = [34, 28, 20].find(z => 0.6 * digits * z <= (up ? W : lw / 2) - E - 12) ?? 20;   // the score: both halves take the same size, which fits the half
    const halfH = up ? H / 2 - 2 : sh, fit = Math.min(GOAL, Math.floor(((up ? W : lw / 2) - E - 12 + 6) / 14)), field = f === "large" && !list, lines = field ? 3 : Math.ceil(GOAL / fit), cols = Math.ceil(GOAL / lines);   // the dots: 8 dp, on even lines; large spreads them as a field
    const lined = H >= 180 && halfH - (28 + 32 + (1.2 * size + 25) * ctx.fontScale + (narrow ? 40 : 0) + (foot ? 25 * ctx.fontScale : 0)) >= 18;   // the center line (10) and Dan's blank line show only with room to spare
    const level = !flat && halfH - (32 + (1.2 * size + 25) * ctx.fontScale + (lined ? 10 : 0) + (narrow ? 40 : 0) + (foot ? 17 * ctx.fontScale : 0) + 40) >= lines * 14;   // the dots show where all their lines fit; the center line (10) counts, and the net (4) in halfH
    // A half is 1 control, edge to edge: the name with the ball at who serves (and undo at the top end), the score at 34 under it, the status under mine (a blank line under Dan's, so the center lines meet), the center line, 11 small dots (the points won are lit) in the rest; at the foot the games won, once there is a game.
    const half = who => { const mine = who === "me", ink = mine ? K.ink : K.onBand, soft = mine ? K.soft : K.softOnBand, v = mine ? s.me : s.dan, lit = mine ? K.accent : K.markOnBand, pad = mine || up ? E : W < 150 ? 8 : 12;
      const on = serves === (mine ? 0 : 1), dot = Box((on ? M.semantics({ contentDescription: "serves" }) : M).size(12).alpha(on ? 1 : 0).background(mine ? K.ball : K.ground, CircleShape).padding(2).background(K.ball, CircleShape)), back = disc("arrowBendUpLeft", "Undo", action("undo"), mine ? K.accent : K.ground, mine ? K.onAccent : K.ink, M, 32, s.undo.length > 0), ownBack = mine !== up && !(narrow && !flat);
      return Column((mine ? M.weight(1).fillMaxHeight().background(K.ground) : M.weight(1).fillMaxHeight()).clickable(action("point", { who })).padding({ start: pad, end: ownBack || W < 150 ? 8 : 12, top: flat ? 8 : 12, bottom: flat ? 8 : 16 }),
        Row(M.fillMaxWidth().height(32), { horizontalArrangement: Arrangement.spacedBy(W < 150 ? 4 : 6), verticalAlignment: middle }, say(mine ? A : B, 15, FontWeight.SemiBold, ink), dot, Spacer(M.weight(1)), ownBack ? back : null),
        say(v, size, FontWeight.Bold, ink, M.padding({ top: 4 }), { fontFeatureSettings: "tnum" }),
        flat || (!mine && !level && !lined) ? null : say(mine ? status : " ", 13, FontWeight.Medium, K.accent, M.padding({ top: 4 }), { maxLines: 2 }),
        // The points to 11 as dots, lit for each point won, on whole lines at the foot of the half
        !lined ? null : Box(M.fillMaxWidth().padding({ top: 8 }).height(2).background(mine ? K.track : K.line)),   // the half's center line
        level ? Column(M.weight(1).fillMaxWidth().padding({ top: field ? 24 : 12, bottom: 8, end: field ? 12 : 0 }), { verticalArrangement: field ? Arrangement.SpaceBetween : Arrangement.spacedBy(6, Alignment.Bottom) }, ...Array.from({ length: lines }, (_, r) =>
          Row(field ? M.fillMaxWidth() : M, { horizontalArrangement: field ? Arrangement.SpaceBetween : Arrangement.spacedBy(6) }, ...Array.from({ length: cols }, (_, i) => { const k = r * cols + i;
            return Box(M.size(field ? 16 : 8).alpha(k < GOAL ? 1 : 0).background(k < v ? lit : mine ? K.track : K.line, CircleShape)); })))) : Spacer(M.weight(1)),
        mine && narrow && level ? Spacer(M.height(40)) : null,
        !mine && narrow && !flat ? Row(M.fillMaxWidth().padding({ top: level ? 8 : 0 }), { horizontalArrangement: Arrangement.End }, back) : null,
        !foot ? null : say([played ? "Won " + s.won[mine ? 0 : 1] : "", togo ? Math.max(GOAL, (mine ? s.dan : s.me) + 2) - v + " to go" : ""].filter(Boolean).join(" · "), 13, FontWeight.Normal, soft, M.padding({ top: 8 }))); };
    const split = m => (up ? Column : Row)(m, half("me"), Box((up ? M.fillMaxWidth().height(4) : M.width(4).fillMaxHeight()).background(K.net)), half("dan"));   // the table from above, the net between the halves; tall: one over the other
    // A game: the winner, the score, the day, all at 15. The list ends on a whole row.
    const day = g => new Intl.DateTimeFormat(ctx.locale, { month: "short", day: "numeric" }).format(g.at);
    const history = (w, room, m) => { const k = Math.min(fits(room, 40, ctx), Math.max(s.games.length, 2));
      return LazyColumn(m, items(s.games, { key: g => g.at }, g => Row(M.fillMaxWidth().fillParentMaxHeight(1 / k).padding({ horizontal: E }), { horizontalArrangement: Arrangement.spacedBy(8), verticalAlignment: middle },
        say((g.me > g.dan ? A : B) + " won", 15, FontWeight.SemiBold, K.onBand, M.weight(1)), say(g.me + " – " + g.dan, 15, FontWeight.Normal, K.onBand, M, { fontFeatureSettings: "tnum" }), w >= 190 ? say(day(g), 15, FontWeight.Normal, K.softOnBand, M.widthIn({ min: 52 }), { textAlign: TextAlign.End }) : null))); };
    const root = c => Surface({ color: K.band, contentColor: K.onBand }, c);
    if (!list) return root(split(M.fillMaxSize()));
    if (f === "wide") return root(Row(M.fillMaxSize(), split(M.width(lw).fillMaxHeight()), history(W - lw, H - 16, M.weight(1).fillMaxHeight().padding({ vertical: 8 }))));
    return root(Column(M.fillMaxSize(), split(M.fillMaxWidth().height(sh)), history(W, H - sh - 16, M.weight(1).fillMaxWidth().padding({ vertical: 8 }))));
  },
};

// EXAMPLE, level 4. Build: 2 scores with taps, and a history of games. The request: "build me a widget for this: scoreboard for our ping pong games at the office, me vs Dan, first to 11, keeps match history"
// Level 4, playful: the motif is the table from above, 2 halves and a net, each half a button with its number, the ball on the server's side, dots for the games won, the history as rows with a bar for the margin. Learn: a game that ends moves into the List; undo over the last taps; the empty history is 1 icon and 2 short lines, not a blank.
// widget.json: "updates": []
// look: {"idea":"The score of the game that we play now, and who won the games before","hero":"2 numbers on the 2 halves of a table, each adds a point","verdict":"First to 11 / Game point Dan / Deuce / Games 3 – 2","archetype":"tiles","palette":"blue table on navy, white for me, orange for Dan","type":"rounded, numbers 34 bold, rows 15"}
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

const P = (light, dark) => ({ light, dark }), A = "Me", B = "Dan", GOAL = 11;
const WELL = P("#14284F", "#13223F"), TABLE = P("#1D64E0", "#1A58C6"), CH = "#FFFFFF", YE = "#FFC466", LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const { t, second, tile, box, root: base } = system({ ground: P("#0B1B3B", "#0A152B"), well: WELL, ink: CH, gray: P("#FFFFFFB3", "#FFFFFFB3"), accent: YE });
// n dots, up to 15.
const marks = (n, color, at) => HStack({ spacing: 2, height: 10, ...at }, Array.from({ length: Math.min(n, 15) }, () => Circle({ fill: color, width: 6, height: 6 })));

widget = {
  layout: 2,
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
    const W = ctx.width - 40, H = ctx.height - 40, f = ctx.family, s = ctx.state, xl = f === "extraLarge", tall = xl || f === "large";
    const n = s.me + s.dan, hi = Math.max(s.me, s.dan), lo = Math.min(s.me, s.dan), serves = ((lo >= GOAL - 1 ? n : Math.floor(n / 2)) + s.won[0] + s.won[1]) % 2;   // 2 serves each, 1 each from 10 all. The first serve changes with each game
    const status = lo >= GOAL - 1 && hi === lo ? "Deuce" : hi >= GOAL - 1 && hi > lo ? "Game point" + (tall ? " " + (s.me > s.dan ? A : B) : "") : s.won[0] + s.won[1] ? "Games " + s.won.join(tall ? " – " : "–") : "First to " + GOAL;
    // One half of the table is one control: the name, the ball of the server, the number, the games won as dots.
    const side = (who, w, h) => { const mine = who === "me", c = mine ? CH : YE, at = { maxWidth: "infinity", frameAlign: !tall ? "center" : mine ? "leading" : "trailing" };
      return Button({ action: "point", args: { who } }, ZStack({ align: !tall ? "bottom" : mine ? "trailing" : "leading", width: w, height: h, background: TABLE }, VStack({ spacing: 2, padding: { horizontal: tall ? 16 : 4, vertical: tall ? 12 : 10 }, ...FULL, frameAlign: "top" }, t(mine ? A : B, 15, "regular", at),
        t(mine ? s.me : s.dan, 34, "bold", { color: c, minScale: 0.7, contentTransition: "numericText", accentable: true, ...at }), tall ? [Spacer({ minLength: 0 }), marks(s.won[mine ? 0 : 1], c, at)] : null),
        Circle({ fill: c, width: tall ? 24 : 12, height: tall ? 24 : 12, hidden: serves !== (mine ? 0 : 1), label: "Serves", margin: tall ? 16 : 8 }))); };
    const sides = (w, h) => ZStack({ width: w, height: h }, HStack({ spacing: 0, cornerRadius: 16 }, side("me", (w - 8) / 2, h), Rectangle({ fill: TABLE, width: 8, height: h }), side("dan", (w - 8) / 2, h)), Capsule({ fill: CH, width: 4, height: h + 8, margin: { vertical: -4 } }));   // the net
    const back = at => Button({ action: "undo", hidden: !s.undo.length }, Icon("arrow-bend-up-left", { label: "Undo", font: 17, weight: "semibold", color: CH, width: 32, height: 32, frameAlign: at }));
    // The root has no padding at the sides and the top here, so the table stands at 16. The words take the 4 back.
    const board = w => VStack({ spacing: 4, width: w, height: H + 4 }, sides(w, H - 32), HStack({ spacing: 0, align: "bottom", height: 32, width: w, padding: { horizontal: 4 } }, second(status, 15, { minScale: 0.87, ...LEFT }), back("bottomTrailing")));
    // A game: the winner in his color, the margin as a bar, the score, the day.
    const day = g => new Intl.DateTimeFormat(ctx.locale, { month: "short", day: "numeric" }).format(g.at);
    const row = h => g => { const mine = g.me > g.dan, c = mine ? CH : YE; return HStack({ spacing: 8, height: h, maxWidth: "infinity" }, t(mine ? A : B, 15, "semibold", { color: c, width: 36, frameAlign: "leading" }), tall ? Capsule({ fill: c, width: Math.min(11, Math.abs(g.me - g.dan)) * 10, height: 8 }) : null, Spacer({ minLength: 0 }),
        t(g.me + " – " + g.dan, 15, "semibold", { monospacedDigit: true, fixedSize: true }), tall ? second(day(g), 15, { width: 60, frameAlign: "trailing" }) : null); };
    const title = t(tall ? "History" : "Past", 17, "semibold", { height: 32, ...LEFT });
    const history = h => (s.games.length ? List({ id: "games", spacing: 0 }, Header({ spacing: 0, height: 32 }, title), s.games.map(row(h)))
      : tall ? VStack({ spacing: 4, ...FULL }, title, box({ align: "center", margin: { horizontal: -4, bottom: -4 }, ...FULL }, Icon("trophy", { font: 40, color: YE, padding: { bottom: 6 } }), t("No games yet", 15, "semibold"), second("Tap a number to add a point")))
      : VStack({ align: "leading", spacing: 8, ...FULL }, title, Spacer({ minLength: 0 }), tile("ping-pong"), second("No games yet", 15, LEFT)));
    const root = { ...base, design: "rounded" };
    if (f === "small") return ZStack({ ...root, padding: { bottom: 4 } }, board(W + 8));
    if (f === "medium") return HStack({ ...root, padding: { trailing: 4, bottom: 4 }, spacing: 16 }, board(150), history((H - 28) / 3));
    const hero = xl ? 124 : 100, room = H - hero - 84, k = Math.max(1, Math.min(7, Math.floor(room / (xl ? 38 : 32))));
    return VStack({ ...root, spacing: 0 }, HStack({ spacing: 12, height: 36 }, tile("ping-pong"), t(status, 17, "semibold", LEFT), back("trailing")), VStack({ margin: { horizontal: -4 }, padding: { top: 12, bottom: 4 } }, sides(W + 8, hero)), history(room / k));
  },
};

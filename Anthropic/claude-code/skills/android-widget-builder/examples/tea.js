// EXAMPLE, level 3. Build: a timer with presets. The request: "i'd like a widget. tea timer with 3 presets green 2min black 4min herbal 6min"
// Learn: the ring is the cup seen from above, its rim filling as the tea steeps around a disc of tea with the time on it and a handle at its side, the presets as 1 filled and 2 quiet pills at the foot; small drops the ring to keep Next tea.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": "second"}]
// look: {"level":3,"idea":"How long until my tea is ready","hero":"The time left, on a cup of tea seen from above whose rim fills as it steeps","verdict":"Steeping / Ready","archetype":"ring","palette":"indigo: a deep ground, a peach accent on the ring, the main disc and the chosen tea","type":"default, time bold"}
// from parts.js, as they are
const M = Modifier;
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const pill = (text, onClick, fill, ink, m = M, high = 40, icon, enabled = true) => Button(m.height(high), { onClick, enabled, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: fill, contentColor: ink }), contentPadding: PaddingValues({ start: icon ? 12 : 14, end: icon ? 16 : 14 }) }, icon ? [Icon(icon, M.size(20), { bold: true }), Spacer(M.width(6))] : null, say(text, 15, FontWeight.SemiBold));
const quiet = (K, text, onClick, size = 15, m = M, high = 32) => OutlinedButton(m.height(high), { onClick, shape: CircleShape, border: BorderStroke(1, K.line), colors: ButtonDefaults.outlinedButtonColors({ contentColor: K.ink }), contentPadding: PaddingValues({ horizontal: 12 }) }, say(text, size, FontWeight.Medium));
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));

const TEAS = [{ id: "green", name: "Green", min: 2, temp: "175°F" }, { id: "black", name: "Black", min: 4, temp: "200°F" }, { id: "herbal", name: "Herbal", min: 6, temp: "212°F" }];
const P = ColorProvider, K = { ground: P("#4036C9", "#231E63"), ink: P("#FFFFFF", "#FFFFFF"), soft: P("#C6C3EF", "#BFBDD2"), box: P("#322A9D", "#373271"), line: P("#8982DE", "#77749E"), accent: P("#FFC4B0", "#FFC4B0"), onAccent: P("#231E63", "#231E63"), track: P("#6058D2", "#48447E") };
widget = {
  initialState: { tea: "green", end: 0 }, leftOut: {},
  actions: { pick(ctx, a) { ctx.state.tea = a.id; ctx.state.end = 0; }, start(ctx) { const t = TEAS.find(t => t.id === ctx.state.tea); ctx.state.end = ctx.now + t.min * 60000; }, stop(ctx) { ctx.state.end = 0; } },
  timeline(ctx) { return ctx.state.end > ctx.now ? [{ at: ctx.state.end, state: {} }] : []; },
  render(ctx) {
    const W = ctx.width, H = ctx.height, E = edge(ctx), s = ctx.state, tea = TEAS.find(t => t.id === s.tea), on = s.end > ctx.now, ready = s.end && !on, flat = H < 160;
    const small = ctx.size === "small", wide = ctx.size === "wide", large = ctx.size === "large" && W >= 320, stack = W < 320 && H >= 400;
    const go = (fill = K.accent, ink = K.onAccent) => disc(on ? "stopFilled" : ready ? "arrowCounterClockwise" : "playFilled", on ? "Stop" : ready ? "Again" : "Start", action(on || ready ? "stop" : "start"), fill, ink);
    const next = TEAS[(TEAS.indexOf(tea) + 1) % 3], swap = disc("arrowsClockwise", "Next tea", action("pick", { id: next.id }), K.box, K.ink);
    // A preset: the chosen tea is the 1 filled pill, the others quiet.
    const preset = (t, m) => t === tea ? pill(t.name, action("pick", { id: t.id }), K.ink, K.ground, m.semantics({ contentDescription: t.name + ", chosen" }), 40) : quiet(K, t.name, action("pick", { id: t.id }), 15, m, 40);
    const across = f => Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.spacedBy(8) }, TEAS.map(f));
    // The foot holds the presets: all 3 side by side from 320 wide, one over another in a high narrow cell, else the steep and 1 disc for the next tea.
    const foot = flat || small ? null : W >= 320 ? Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(8) }, across(t => preset(t, M.weight(1))), large ? across(t => say(t.min + " min · " + t.temp, 13, FontWeight.Normal, K.soft, M.weight(1), { textAlign: TextAlign.Center })) : null)
      : stack ? Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(8) }, TEAS.map(t => preset(t, M.fillMaxWidth())))
      : Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically }, say(tea.min + " min" + (W >= 170 ? " · " + tea.temp : ""), 15, FontWeight.Normal, K.soft, M.weight(1)), swap);
    const footH = !foot ? 0 : W >= 320 ? (large ? 40 + 8 + 16 : 40) : stack ? 3 * 40 + 16 : 44;
    const d = wide ? Math.min(H - 2 * E - footH - 16, W * 0.4) : Math.min(W - 2 * E - 14, H - 2 * E - 44 - 16 - (foot ? footH + 44 : 8)), thick = d >= 160 ? 16 : 12, value = ready ? "Ready" : "0" + tea.min + ":00";
    const size = heroSize(value, flat ? W * 0.45 : small ? W - 2 * E : wide ? W - 2 * E - d - 30 : d - 2 * thick - 8);
    const time = on ? Chronometer({ base: s.end, countDown: true, fontSize: size, fontWeight: FontWeight.Bold, color: K.ink, fontFamily: FontFamily.Default }) : say(value, size, FontWeight.Bold, K.ink, M, { fontFeatureSettings: "tnum" });
    const meta = d >= 80 || (wide && H >= 180) ? say(on ? "left" : ready ? "Leaves out" : ((wide ? W - 2 * E - d - 30 >= 120 : d >= 150) ? "Water at " : "") + tea.temp, 13, FontWeight.Normal, K.soft) : null;
    const name = tea.name + (W >= 170 || wide ? " tea" : "");
    if (flat) return Surface({ color: K.ground, contentColor: K.ink }, Row(M.fillMaxSize().padding({ horizontal: E }), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) },
      Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, label(K, name), time), swap, go()));
    // Small has no room for a ring and the next tea both, so it keeps the next tea: the time alone is the hero.
    if (small) return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(E),
      label(K, name), Spacer(M.weight(1)), time, H >= 180 ? say(tea.min + " min · " + tea.temp, 13, FontWeight.Normal, K.soft) : null, Spacer(M.weight(1)),
      Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.spacedBy(8, Alignment.End) }, swap, go())));
    // The cup from above: its rim is the ring of time, a disc of tea inside it, a handle at its side.
    const cup = (...inside) => Row({ verticalAlignment: Alignment.CenterVertically }, Box({ contentAlignment: Alignment.Center },
      CircularProgressIndicator(M.size(d), { strokeWidth: thick, color: K.accent, trackColor: K.track, ...(on ? { during: [s.end - tea.min * 60000, s.end] } : { progress: ready ? 1 : 0 }) }),
      Box(M.size(d - 2 * thick - 8).background(K.box, CircleShape)), ...inside), Box(M.size(14, Math.round(d * 0.3)).background(K.track, RoundedCornerShape({ topEnd: 7, bottomEnd: 7 }))));
    const dial = d >= 80 ? cup(CompositionLocalProvider(LocalLayoutDirection.provides(LayoutDirection.Ltr), Column({ horizontalAlignment: Alignment.CenterHorizontally }, time, meta))) : Column(time, meta);
    const body = wide ? Row(M.weight(1).fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(16) },
        Column(M.weight(1).fillMaxHeight(), label(K, name), Spacer(M.weight(1)), time, meta), cup(go()))
      : [Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically }, label(K, name, null, M.weight(1)), go()),
         Box(M.weight(1).fillMaxWidth().padding({ vertical: 8 }), { contentAlignment: Alignment.Center }, dial)];
    return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(E), { verticalArrangement: Arrangement.spacedBy(foot ? 16 : 0) }, body, foot));
  },
};

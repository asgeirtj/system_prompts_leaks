// EXAMPLE, level 3. Build: a question with a yes or no, from data. The request: "make me a widget: should i bike to work today? look at rain and wind for Amsterdam in the morning and around 6pm and give a yes / no / meh"
// A question with a yes or no. Learn: a quiet label, the verdict is the hero word and one line says why; the day is a road: a lane under the thin rain bars, the 2 rides as stops at their hours, a bike at the first; the 2 rides are rows in a box, their numbers only where there is room (tall, large).
// widget.json: "updates": [{"kind": "poll", "origin": "inferred", "minutes": 60}]
// look: {"level":3,"style":"Verdict, the day as a road under rain bars, ride box","idea":"Should I bike to work today","hero":"the verdict as 1 word: Yes, Meh or No","verdict":"Yes / Meh / No","archetype":"headline","palette":"mint","type":"default, hero Bold 34, rest 15 SemiBold over Normal"}
const CITY = { name: "Amsterdam", lat: 52.37, lon: 4.9, zone: "Europe/Amsterdam" }, RIDES = [{ label: "Morning", hour: 8 }, { label: "Evening", hour: 18 }];
const M = Modifier, P = ColorProvider;
const K = { ground: P("#BDEFD8", "#0D3D2F"), ink: P("#0B3B2D", "#FFFFFF"), soft: P("#396A59", "#B2C1BC"), box: P("#DBF6EA", "#0A3025"), accent: P("#0B5A41", "#8FE6BF"), track: P("#9FD0BB", "#365E52"), onAccent: P("#FFFFFF", "#0D3D2F") };
const line = (width = 2) => ({ style: Stroke({ width, cap: StrokeCap.Round }) });
const GLYPHS = { bike: "M7.8 13.4A2.9 2.9 0 1 1 2 13.4A2.9 2.9 0 1 1 7.8 13.4ZM18 13.4A2.9 2.9 0 1 1 12.2 13.4A2.9 2.9 0 1 1 18 13.4ZM4.9 13.4L8 7.8L13.3 7.8L9.9 13.4ZM9.9 13.4L7.2 5.8M6 5.8L8.6 5.8M15.1 13.4L12.4 4.6L14.6 4.6" };
const glyph = (name, s, color, filled = false, modifier = M) => Canvas(modifier.size(s), { viewport: [20, 20] }, d => { const path = Path(GLYPHS[name]); if (filled) d.drawPath({ path, color }); d.drawPath({ path, color, ...line(s / 13) }); });
// SYSTEM
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2 });
const well = (K, m, ...kids) => Column(m.background(K.box, RoundedCornerShape(16)).padding({ horizontal: 14, vertical: 12 }), ...kids);
const grade = r => (r.rain >= 60 || r.mm >= 1 || r.wind >= 38 ? 2 : r.rain >= 35 || r.wind >= 25 ? 1 : 0);   // 0 fine, 1 so-so, 2 bad
const why = r => (r.rain >= 35 || r.mm >= 1 ? "Rain" : "Wind");
const { SemiBold, Bold } = FontWeight, WORDS = ["Yes", "Meh", "No"];

widget = {
  initialState: { am: null, pm: null, rain: [], day: "" },
  refreshMinutes: 60,
  actions: { async refresh(ctx) { await widget.load(ctx); } }, leftOut: { small: ["refresh"] },
  async load(ctx) {
    const d = await (await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + CITY.lat + "&longitude=" + CITY.lon + "&hourly=precipitation_probability,precipitation,wind_speed_10m&forecast_days=2&timezone=" + encodeURIComponent(CITY.zone) + "&timeformat=unixtime&wind_speed_unit=kmh")).json();
    const local = t => new Date((t + d.utc_offset_seconds) * 1000), today = local(ctx.now / 1000), late = today.getUTCHours() >= 19, want = new Date(today.getTime() + (late ? 86400000 : 0)).getUTCDate();   // after 7 PM: tomorrow
    const at = hour => d.hourly.time.findIndex(t => local(t).getUTCDate() === want && local(t).getUTCHours() === hour);
    [ctx.state.am, ctx.state.pm] = RIDES.map(r => { const i = at(r.hour); return i < 0 ? null : { ...r, rain: d.hourly.precipitation_probability[i + 1], mm: d.hourly.precipitation[i + 1], wind: d.hourly.wind_speed_10m[i] }; });   // rain is given for the hour before its time
    ctx.state.rain = Array.from({ length: 13 }, (_, k) => d.hourly.precipitation_probability[at(8 + k)] ?? 0);   // the hours that start at 7 AM to 7 PM
    ctx.state.day = late ? "Tomorrow" : "Today";
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), rides = [ctx.state.am, ctx.state.pm].filter(Boolean), ok = rides.length === 2, low = H < 160;
    const worst = ok ? Math.max(...rides.map(grade)) : 0, bad = rides.filter(r => grade(r) === worst), verdict = ok ? WORDS[worst] : "–";
    const says = !ok ? (ctx.loadError ? "No forecast now" : "Asking the sky") : worst === 0 ? "Dry and calm both ways." : bad.length === 2 ? why(bad[0]) + " both ways." : why(bad[0]) + " on the way " + (bad[0].hour < 12 ? "in." : "home.");
    const mph = ctx.units.system !== "metric", wind = r => Math.round(mph ? r.wind / 1.609 : r.wind) + (mph ? " mph" : " km/h"), h12 = ctx.units.hours === 12;
    const wide = f === "wide", side = wide ? W / 2 : W, two = W < 290, col = wide ? (W - 2 * E - 16) / 2 : W - 2 * E, flat = wide && H < 130, boxed = col >= 150 && H >= 180, lbl = W < 150 || flat ? 13 : 15, metas = ok && (f === "large" || (f === "tall" && !low) || (wide && !flat));
    // The top row: the question, and Refresh at the end.
    const again = IconButton(M.size(20).requiredSize(32), { onClick: action("refresh") }, Icon("arrowClockwise", M.size(20), { tint: K.soft, contentDescription: "Refresh" })), question = say("Bike " + (ctx.state.day || "today").toLowerCase() + "?", lbl, FontWeight.Normal, K.soft, M.weight(1), { maxLines: 2 });
    const topRow = Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) },
question, f === "small" && ok ? null : again);
    const verdictLine = H < 180 ? say(verdict, 28, FontWeight.Bold, K.ink) : hero(K, verdict, side - 2 * E), why1 = say(says, 15, FontWeight.Normal, K.soft, M, { maxLines: 2 });
    // The day's chance of rain, 1 thin bar an hour from 7 to 19. The 2 rides are lit.
    // The day as a road: a lane from 7 to 19, the 2 rides as stops at their hours (8 and 18), a bike at the first.
    const stop = (r, k) => k === 0 ? Box(M.size(28).background(ok ? K.accent : K.track, CircleShape), { contentAlignment: Alignment.Center }, glyph("bike", 20, ok ? K.onAccent : K.ink)) : Box(M.size(14).background(ok ? K.accent : K.track, CircleShape));
    const road = (w, tint) => Box(M.fillMaxWidth().height(28).semantics({ contentDescription: "Rides at " + RIDES.map(r => h12 ? (r.hour % 12 || 12) + (r.hour < 12 ? " AM" : " PM") : r.hour + ":00").join(" and ") }), { contentAlignment: Alignment.CenterStart },
      tint ? Row(M.fillMaxWidth().height(6).clip(RoundedCornerShape(3)).semantics({ contentDescription: "Rain" }), ctx.state.rain.map(v => Box(M.weight(1).fillMaxHeight().background(v >= 35 ? K.soft : K.track)))) : Box(M.fillMaxWidth().height(6).background(K.track, RoundedCornerShape(3))),   // tinted: the rainy hours are darker
      ...RIDES.map((r, k) => Box(M.padding({ start: Math.max(0, w * (r.hour - 6.5) / 13 - (k ? 7 : 14)) }), stop(r, k))));   // each stop centered on its hour's bar
    const ends = tint => Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.SpaceBetween }, say(h12 ? "7 AM" : "7:00", 13, FontWeight.Normal, K.soft), f === "large" || tint ? say(tint ? "Rain" : "Chance of rain", 13, FontWeight.Normal, K.soft) : null, say(h12 ? "7 PM" : "19:00", 13, FontWeight.Normal, K.soft));
    const bars = (m, w) => Column(m, { verticalArrangement: Arrangement.spacedBy(4) },
      Chart(M.weight(1).fillMaxWidth().semantics({ contentDescription: "Rain" }), { type: "bar", data: ctx.state.rain.map((v, k) => ({ x: "h" + (7 + k), y: Math.max(6, v), color: k === 1 || k === 11 ? K.accent : K.track })), barWidth: 0.35, barRadius: "capsule", domain: [0, 100], xAxis: false, yAxis: false }),
      road(w), ends());
    // A ride: its name and its mark, under them its numbers where there is room.
    const ride = r => Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(4) }, Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) },
      say(r.label, 15, FontWeight.SemiBold, ok ? K.ink : K.soft, M.weight(1)), ok ? Icon(["checkCircleFilled", "warningCircle", "xCircle"][grade(r)], M.size(20), { tint: K.accent, contentDescription: WORDS[grade(r)] }) : null),
      metas ? say(r.rain + (two ? "% · " : "% rain · ") + wind(r), wide && col < 150 ? 13 : 15, FontWeight.Normal, K.soft) : null);
    const box = m => (boxed ? (n => well(K, m, n)) : (n => Column(m.padding({ vertical: 4 }), n)))(Column(M.fillMaxWidth().then(wide ? M.fillMaxHeight() : M), { verticalArrangement: wide && H < 190 ? Arrangement.SpaceBetween : Arrangement.spacedBy(metas ? 12 : 8, Alignment.CenterVertically) }, (ok ? rides : RIDES).map(ride)));   // a box where a column has room for the names, else rows on the ground
    const page = M.fillMaxSize().padding({ horizontal: E, vertical: E });
    if (flat) return Surface({ color: K.ground, contentColor: K.ink }, Row(page, { horizontalArrangement: Arrangement.spacedBy(12) },
      Column(M.weight(1), question, ok ? verdictLine : why1), Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, (ok ? rides : RIDES).map(ride)), again));   // flat: Refresh at the end
    if (wide) return Surface({ color: K.ground, contentColor: K.ink }, Column(page, topRow,
      Row(M.fillMaxWidth().weight(1), { horizontalArrangement: Arrangement.spacedBy(16) },
        Column(M.weight(1).fillMaxHeight(), verdictLine, low ? null : why1, !ok || low || H < 180 || says.length * 7.5 > col ? null : H >= 260 ? bars(M.weight(1).padding({ top: 8 }), col) : Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4, Alignment.Bottom) }, road(col, true), ends(true))), box(M.weight(1).fillMaxHeight().padding({ top: 8 })))));
    const chart = ok && H >= (W < 180 ? 380 : 340);
    return Surface({ color: K.ground, contentColor: K.ink }, Column(page, topRow, verdictLine, f === "small" && ok ? null : why1,
      chart ? bars(M.weight(1).padding({ vertical: 12 }), W - 2 * E) : H >= (ok ? 190 : 280) ? Column(M.weight(1), { verticalArrangement: Arrangement.Center }, road(W - 2 * E)) : Spacer(M.weight(1)), box(M.fillMaxWidth())));
  },
};

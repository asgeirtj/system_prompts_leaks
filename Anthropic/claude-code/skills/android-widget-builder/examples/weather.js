// EXAMPLE, level 2. Build: weather of a named place: now, hours, days. The request: "widget idea: weather in Lisbon: now, high low, next 6 hours, use open-meteo"
// Weather from the net, for a named place: a count. A quiet label and Refresh on top, the temperature as the hero with 1 flat sun, moon or cloud at its end, the hours in a row on the ground, and in tall and large the hours or days as rows in 1 box.
// Learn: 1 disc as the bold move, 1 band for the list, rows that end whole by fillParentMaxHeight, the first hour lit, timeline moves the hours on, a tap switches the unit, load() and its failure.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 60},{"kind": "poll", "origin": "inferred", "minutes": 30}]
// look: {"level":2,"idea":"How warm it is here now, and what comes next","hero":"The temperature, with a flat sun, moon or cloud at its end","verdict":"Partly cloudy / Rain / Clear","archetype":"number","palette":"sky","type":"default, temperature bold"}
const M = Modifier, P = ColorProvider, { Normal, Medium, SemiBold, Bold } = FontWeight, middle = Alignment.CenterVertically;
const K = { ground: P("#CBE6FF", "#0B2C47"), ink: P("#062B4A", "#FFFFFF"), soft: P("#416380", "#B8C2CA"), box: P("#E2F1FF", "#213F58"), accent: P("#0F55B5", "#8CCBFF"), onAccent: P("#FFFFFF", "#0B2C47"), track: P("#AAC6E0", "#345066"), sun: P("#FFC24D", "#FFC24D"), moon: P("#FFF1C7", "#EDE3C2"), cloud: P("#FFFFFF", "#DCE5EE") };
// from parts.js, as they are
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2 });
const well = (K, m, ...kids) => Column(m.background(K.box, RoundedCornerShape(16)).padding({ horizontal: 14, vertical: 12 }), ...kids);
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));   // how many rows show whole in about this room. pitch: 36 to 40 for 1 line, 48 to 52 for 2. These have room for large text
const paint = (d, parts) => parts.flat(20).forEach(part => part && part(d));
const oval = (x, y, w, h, color, more) => d => d.drawOval({ color, topLeft: Offset(x, y), size: Size(w, h), ...more });
const cloud = (x, y, w, color) => { const r = (left, top, wide, high = wide) => Rect(x + w * left, y + w * top, x + w * (left + wide), y + w * (top + high)); return d => d.drawPath({ color, path: Path().addRect(r(0.15, 0.2, 0.7, 0.3)).addOval(r(0, 0.2, 0.3)).addOval(r(0.7, 0.2, 0.3)).addOval(r(0.16, 0, 0.42)).addOval(r(0.48, 0.08, 0.32)) }); };   // ONE Path, so that a see-through color shows no seams
const line = (width = 2, dash, cap = StrokeCap.Round) => ({ style: Stroke({ width, cap, ...(dash ? { pathEffect: PathEffect.dashPathEffect(dash) } : {}) }) });   // the last argument of draw, oval and rect: a line in place of a fill
const SKY_GLYPHS = { low: "M5 17.4C3.3 17.4 2 16.1 2 14.4C2 12.9 3.1 11.6 4.6 11.4C5.3 9.6 7 8.4 9 8.4C11.4 8.4 13.3 10.1 13.7 12.4C14.9 12.7 15.8 13.7 15.8 14.9C15.8 16.3 14.7 17.4 13.3 17.4Z", mid: "M5.6 15.6C3.7 15.6 2.2 14.1 2.2 12.2C2.2 10.5 3.5 9 5.2 8.8C6 6.4 7.9 4.6 10.2 4.6C12.9 4.6 15.1 6.8 15.5 9.6C16.9 9.9 17.8 11.2 17.8 12.6C17.8 14.3 16.6 15.6 15 15.6Z", high: "M5.6 12.4C3.7 12.4 2.2 10.9 2.2 9C2.2 7.3 3.5 5.8 5.2 5.6C6 3.6 7.9 2.2 10.2 2.2C12.9 2.2 15.1 4.2 15.5 6.8C16.9 7.1 17.8 8.2 17.8 9.6C17.8 11.2 16.6 12.4 15 12.4Z",
  sun: "M9.4 6.8C9.9 5.2 11.4 4.2 13 4.2C15.1 4.2 16.8 5.9 16.8 8C16.8 9.1 16.3 10.1 15.6 10.8C15.3 10.7 15.1 10.6 14.9 10.6C14 8.4 11.9 6.9 9.4 6.8Z", rays: "M13 1L13 2.2M17.9 3.1L17.1 3.9M20 8L18.8 8M8.1 3.1L8.9 3.9", moon: "M10.4 6.9C10.5 4.6 11.9 2.7 13.9 2C13.5 4.9 15.6 7.6 18.6 7.7C18.1 9.3 16.9 10.5 15.4 11C15.2 10.9 15.1 10.8 14.9 10.7C14.1 8.7 12.4 7.3 10.4 6.9Z",
  rain: "M6.4 14.6L5.4 17.8M10.4 14.6L9.4 17.8M14.4 14.6L13.4 17.8", drizzle: "M6 14.8L5.7 15.8M10 16.6L9.7 17.6M14 14.8L13.7 15.8", snow: "M6 15.2L6 15.3M10 15.2L10 15.3M14 15.2L14 15.3M8 17.8L8 17.9M12 17.8L12 17.9", fog: "M4 14.9L14 14.9M6 17.6L16 17.6", storm: "M10.8 13.2L7.6 16.6L9.8 16.6L9 19.4L12.6 15.6L10.2 15.6Z" };
const skyGlyph = (kind, s, cloud, sun, wet = cloud, night = false) => kind === "clear" ? Icon(night ? "moonFilled" : "sunFilled", M.size(s), { tint: sun, contentDescription: kind }) : Canvas(M.size(s).semantics({ contentDescription: kind }), { viewport: [20, 20] }, d => {   // the weather. kind: clear, partly, cloud, fog, drizzle, rain, snow, storm. cloud, sun, wet: colors
  const fill = (k, color) => d.drawPath({ path: Path(SKY_GLYPHS[k]), color }), rule = (k, color, w = 13) => d.drawPath({ path: Path(SKY_GLYPHS[k]), color, ...line(s / w) });
  if (kind === "partly") { fill("low", cloud); fill(night ? "moon" : "sun", sun); if (!night) rule("rays", sun, 16); } else if (kind === "cloud") fill("mid", cloud); else { fill("high", cloud); if (kind === "storm") fill(kind, sun); else rule(kind, kind === "rain" || kind === "drizzle" ? wet : cloud, kind === "snow" ? 11 : 13); } });

const wet = c => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95, white = c => (c >= 71 && c <= 77) || c === 85 || c === 86;
const word = c => (c === 0 ? "Clear" : c === 1 ? "Mostly clear" : c === 2 ? "Partly cloudy" : c === 3 ? "Overcast" : c <= 48 ? "Fog" : [56, 57, 66, 67].includes(c) ? "Freezing rain" : c <= 57 ? "Drizzle" : c <= 67 ? "Rain" : c <= 77 ? "Snow" : c <= 82 ? "Showers" : c <= 86 ? "Snow showers" : "Thunderstorm");
const skyOf = (c, day, lit) => skyGlyph(c === 0 ? "clear" : c <= 2 ? "partly" : c === 3 ? "cloud" : c <= 48 ? "fog" : c <= 57 ? "drizzle" : white(c) ? "snow" : c >= 95 ? "storm" : "rain", 20, lit ? K.accent : K.soft, lit ? K.accent : K.soft, lit ? K.accent : K.soft, !day);
const isF = ctx => (ctx.state.unit ?? ctx.units.temperature) === "fahrenheit";

widget = {
  initialState: { w: null, place: "", unit: null },   // unit: null, or "celsius" or "fahrenheit" if the person names it
  refreshMinutes: 30,
  actions: { async refresh(ctx) { await widget.load(ctx); }, unit(ctx) { ctx.state.unit = isF(ctx) ? "celsius" : "fahrenheit"; } }, leftOut: { small: ["refresh"] },
  async load(ctx) {
    const here = { latitude: 38.72, longitude: -9.14, place: { city: "Lisbon" } };   // the place of the request
    const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + here.latitude.toFixed(2) + "&longitude=" + here.longitude.toFixed(2)
      + "&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset"
      + "&forecast_days=7&timezone=auto&timeformat=unixtime");   // in Celsius
    if (!r.ok) throw new Error("HTTP " + r.status);
    const d = await r.json();
    ctx.state.w = { zone: d.timezone, temp: d.current.temperature_2m, code: d.current.weather_code, day: d.current.is_day === 1, rise: d.daily.sunrise[0] * 1000, set: d.daily.sunset[0] * 1000,
      hours: d.hourly.time.map((t, i) => ({ at: t * 1000, temp: d.hourly.temperature_2m[i], code: d.hourly.weather_code[i], day: d.hourly.is_day[i] === 1 })),   // rain, its chance and gusts are given for the hour BEFORE each time: read them at [i + 1]
      days: d.daily.time.map((t, i) => ({ at: t * 1000, hi: d.daily.temperature_2m_max[i], lo: d.daily.temperature_2m_min[i], code: d.daily.weather_code[i] })) };
    ctx.state.place = here.place?.city ?? here.place?.name ?? "";
  },
  timeline(ctx) { const next = Math.ceil((ctx.now + 1000) / 3600000) * 3600000; return Array.from({ length: 6 }, (_, i) => ({ at: next + i * 3600000, state: {} })); },   // the strip of hours moves on between 2 loads
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, w = ctx.state.w, E = edge(ctx), fs = ctx.fontScale, F = isF(ctx), deg = c => (c == null ? "–" : Math.round(F ? c * 1.8 + 32 : c) + "°");
    // Between 2 loads the hour that has begun stands for "now".
    const at = w ? w.hours.filter(h => h.at <= ctx.now).pop() ?? w.hours[0] : null, fresh = w && ctx.now - at.at < 3600000;
    const code = w ? (fresh ? at.code : w.code) : 2, day = w ? ctx.now >= w.rise && ctx.now < w.set : true;
    const today = w ? w.days.filter(d => d.at <= ctx.now).pop() ?? w.days[0] : null, temp = w ? (fresh ? at.temp : w.temp) : 0;
    // The bold move: 1 flat sun or moon, under a cloud when cloudy; rain and snow: a cloud with drops or flakes.
    const R = f === "large" ? 56 : W < 160 ? 36 : 44;
    const sky = Canvas(M.size(R, R).semantics({ contentDescription: word(code) }), d => paint(d, [code >= 51 ? [cloud(0, R * 0.08, R, K.cloud), [0.25, 0.5, 0.75].map((x, i) => white(code) ? oval(R * x - 3, R * (0.66 + (i % 2) * 0.12), 6, 6, K.accent) : oval(R * x - 2, R * (0.64 + (i % 2) * 0.1), 4, R * 0.2, K.accent))]
      : code >= 3 ? cloud(0, R * 0.2, R, K.cloud) : [oval(code >= 2 ? R * 0.3 : R * 0.1, R * 0.1, R * 0.8, R * 0.8, day ? K.sun : K.moon), code >= 2 ? cloud(0, R * 0.42, R * 0.8, K.cloud) : null]]));
    const key = !w || f !== "small" ? IconButton(M.align(Alignment.TopEnd).padding({ top: Math.max(8, E - 12), end: Math.max(8, E - 12) }).size(44), { onClick: action("refresh") }, Icon("arrowClockwise", M.size(20), { bold: true, tint: K.accent, contentDescription: "Refresh" })) : null;
    const top = label(K, ctx.state.place || "Here", null, M.padding({ end: key ? 32 : 0 }));
    const root = (...kids) => Surface({ color: K.ground, contentColor: K.ink }, Box(M.fillMaxSize(), Column(M.fillMaxSize().padding(E), top, Spacer(M.height(6)), kids), key));
    if (!w) return root(say(ctx.loadError ? "No sky yet" : "One moment", 28, FontWeight.Bold, K.ink, M, { maxLines: 2 }), Spacer(M.weight(1)));
    const now = deg(temp) + (F ? "F" : "C"), unit = (m, ...kids) => Row(m.heightIn({ min: 32 }).clickable(action("unit")).semantics({ contentDescription: "Show in " + (F ? "Celsius" : "Fahrenheit") }), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) }, kids);
    const heroRow = Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) }, unit(M.weight(1), hero(K, now, W - 2 * E - R - 8)), sky);
    const hilo = "H " + deg(today.hi) + "  L " + deg(today.lo), line15 = (t, m = M) => say(t, 15, Normal, K.soft, m);
    const h12 = ctx.units.hours === 12, hour = ms => new Intl.DateTimeFormat(ctx.locale, { ...(h12 ? { hour: "numeric", hour12: true } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }), timeZone: w.zone }).format(new Date(ms)).replace(h12 ? /\s/ : /\s/g, "");
    const next = w.hours.filter(h => h.at > ctx.now);
    // The hours in a row, the first in the accent.
    const strip = (n, icons) => Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.SpaceBetween }, next.slice(0, Math.min(n, Math.floor((W - 2 * E) / (44 * fs)))).map((h, i) => Column({ horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) },
      say(hour(h.at), 15, Normal, i ? K.soft : K.accent), icons ? skyOf(h.code, h.day, !i) : null, say(deg(h.temp), 15, SemiBold, i ? K.ink : K.accent, M, { fontFeatureSettings: "tnum" }))));
    // Rows that end whole in 1 box: k of them fill the room.
    const list = (all, room, row) => { const k = Math.min(all.length, fits(room, 38, ctx));
      return well(K, M.fillMaxWidth().weight(1), LazyColumn(M.weight(1), items(all, { key: x => x.at }, x => Row(M.fillMaxWidth().fillParentMaxHeight(1 / k), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) }, row(x, x === all[0], W < 160 ? 13 : 15))))); };
    if (f === "small") return root(unit(M.fillMaxWidth(), hero(K, now, W - 2 * E)), Spacer(M.weight(1)), Row(M.fillMaxWidth(), { verticalAlignment: Alignment.Bottom, horizontalArrangement: Arrangement.spacedBy(8) }, Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(word(code), 15, FontWeight.Normal, K.soft, M, { maxLines: 2 }), line15(hilo)), W < 170 ? null : sky));
    const meta = line15(word(code) + (W < 240 ? "" : " · " + hilo), M.padding({ top: 2 }));
    if (f === "wide" && H < 190) return root(H < 150 ? Spacer(M.weight(1)) : null, Row(M.fillMaxWidth(), { verticalAlignment: Alignment.Bottom, horizontalArrangement: Arrangement.spacedBy(8) }, unit(M.weight(1), hero(K, now, W / 3), sky), Column({ horizontalAlignment: Alignment.End }, line15(word(code)), line15(hilo))), Spacer(M.weight(1)), H < 150 ? null : strip(6, false));
    if (f === "wide") return root(heroRow, meta, Spacer(M.weight(1)), strip(6, H >= 200));
    const headH = 2 * E + 26 + 1.17 * fs * (40 + 17) + 2;
    if (f === "tall") return root(heroRow, meta, W < 240 ? line15(hilo, M.padding({ top: 4 })) : null, Spacer(M.height(16)), list(next.slice(0, 12), H - headH - 1.17 * fs * 19 - 16 - 24, (h, lit, z) => [
      say(hour(h.at), z, lit ? SemiBold : Normal, lit ? K.accent : K.ink, M.weight(1)), W < 200 ? null : skyOf(h.code, h.day, lit), say(deg(h.temp), z, SemiBold, lit ? K.accent : K.ink, M, { fontFeatureSettings: "tnum" })]));
    // The days, each with its span on the scale of the week.
    const days = w.days.filter(d => d.at >= today.at), low = Math.min(...days.map(d => d.lo)), span = Math.max(1, Math.max(...days.map(d => d.hi)) - low);
    return root(heroRow, meta, Spacer(M.height(16)), strip(6, true), Spacer(M.height(16)), list(days, H - headH - 16 - fs * 64 - 16 - 24, (d, lit) => [
      say(lit ? "Today" : new Intl.DateTimeFormat(ctx.locale, { weekday: "short", timeZone: w.zone }).format(new Date(d.at + 43200000)), 15, lit ? SemiBold : Normal, lit ? K.accent : K.ink, M.width(48 * fs)),
      W < 300 ? null : skyOf(d.code, true, lit), say(deg(d.lo), 15, Normal, K.soft, M.width(36 * fs), { textAlign: TextAlign.End, fontFeatureSettings: "tnum" }),
      Row(M.weight(1).height(8).background(K.track, CircleShape), Spacer(M.weight(d.lo - low + 0.01)), Box(M.weight(Math.max(0.5, d.hi - d.lo)).fillMaxHeight().background(lit ? K.accent : K.soft, CircleShape)), Spacer(M.weight(low + span - d.hi + 0.01))),
      say(deg(d.hi), 15, SemiBold, lit ? K.accent : K.ink, M.width(36 * fs), { textAlign: TextAlign.End, fontFeatureSettings: "tnum" })]));
  },
};

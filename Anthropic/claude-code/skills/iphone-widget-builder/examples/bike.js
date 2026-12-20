// EXAMPLE, level 3. Build: a question with a yes or no, from data. The request: "make me a widget: should i bike to work today? look at rain and wind for Amsterdam in the morning and around 6pm and give a yes / no / meh"
// Motif: a road sign, 1 flat block, holds the verdict: ONE word under its day. A sentence says why, the colors follow the verdict. Learn: `system` with a palette for each verdict, the conclusion first and the data after it, bars of 8 pt on a track, large adds the hours between the 2 rides as 13 capsules, a fixed place's times in its own zone.
// widget.json: "updates": [{"kind": "poll", "origin": "inferred", "minutes": 60}]
// look: {"idea":"Should I bike to work today","hero":"ONE word: Yes, Meh or No, on a road sign","verdict":"Yes / Meh / No","archetype":"headline","palette":"meaning: flat lime, marigold or sky, a deep sign","type":"rounded"}
const CITY = { name: "Amsterdam", lat: 52.37, lon: 4.9, zone: "Europe/Amsterdam" }, RIDES = [{ label: "Morning", hour: 8 }, { label: "Evening", hour: 18 }];
// 1 line of the palettes: ground, well, ink, gray, accent, light / dark.
const pal = s => { const c = s.match(/#\w+/g), [ground, well, ink, gray, accent] = [0, 1, 2, 3, 4].map(i => ({ light: c[i], dark: c[i + 5] })); return { ground, well, ink, gray, accent }; };
const LOOKS = { Yes: { ...pal("#D4F25A #BFE03C #1A2600 #475716 #17501F / #161C0A #25300F #F1FBCB #99A27E #D4F25A"), says: "Dry and calm both ways." },
  Meh: pal("#FFC93C #FFB71A #2A1C00 #5D460E #1D1A16 / #1C1710 #2E2514 #FFF3D0 #A0977F #FFC93C"), No: pal("#9FD6FF #7FC4F8 #06243D #254864 #0A4FB5 / #0B3050 #0F4170 #EAF6FF #A3B7C7 #7CC8FF") };
const grade = r => (r.rain >= 60 || r.mm >= 1 || r.wind >= 38 ? 2 : r.rain >= 35 || r.wind >= 25 ? 1 : 0);   // 0 fine, 1 so-so, 2 bad
const why = r => (r.rain >= 35 || r.mm >= 1 ? "rain" : "wind");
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

widget = {
  layout: 2,
  initialState: { am: null, pm: null, rain: [], day: "" },
  refreshMinutes: 60,
  async load(ctx) {
    const d = await (await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + CITY.lat + "&longitude=" + CITY.lon + "&hourly=precipitation_probability,precipitation,wind_speed_10m&forecast_days=2&timezone=" + encodeURIComponent(CITY.zone) + "&timeformat=unixtime&wind_speed_unit=kmh")).json();
    const local = t => new Date((t + d.utc_offset_seconds) * 1000), today = local(ctx.now / 1000), late = today.getUTCHours() >= 19, want = new Date(today.getTime() + (late ? 86400000 : 0)).getUTCDate();   // after 7 PM: tomorrow
    const at = hour => d.hourly.time.findIndex(t => local(t).getUTCDate() === want && local(t).getUTCHours() === hour);
    [ctx.state.am, ctx.state.pm] = RIDES.map(r => { const i = at(r.hour); return i < 0 ? null : { ...r, rain: d.hourly.precipitation_probability[i], mm: d.hourly.precipitation[i], wind: d.hourly.wind_speed_10m[i] }; });
    ctx.state.rain = Array.from({ length: 13 }, (_, k) => d.hourly.precipitation_probability[at(7 + k)] ?? 0);   // 7 AM to 7 PM
    ctx.state.day = late ? "Tomorrow" : "Today";
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, rides = [ctx.state.am, ctx.state.pm].filter(Boolean), xl = f === "extraLarge", LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const worst = rides.length < 2 ? 2 : Math.max(...rides.map(grade)), verdict = ["Yes", "Meh", "No"][worst], look = LOOKS[verdict], bad = rides.filter(r => grade(r) === worst);
    const { t, second, root: base } = system(look), root = { ...base, design: "rounded", align: "leading", spacing: 0 }, gap = Spacer({ minLength: 8 });
    const ON = { color: look.ground }, SIGN = { align: "leading", spacing: 0, padding: 12, background: look.accent, cornerRadius: 16, margin: -4 }, bike = (font, o) => Icon("bicycle", { font, ...ON, style: "bold", margin: -6, ...o });
    if (rides.length < 2) return VStack(root, VStack({ ...SIGN, ...FULL, background: look.well }, bike(Math.min(W, H) / 3, { color: look.accent, ...FULL }), t(ctx.loadError ? "No forecast" : "Asking the sky", W > 200 ? 15 : 13, "semibold", LEFT)));
    const says = worst === 0 ? look.says : (bad.length === 2 ? (why(bad[0]) === "rain" ? "Rain" : "Wind") + " both ways." : (why(bad[0]) === "rain" ? "Rain" : "Wind") + " on the way " + (bad[0].hour < 12 ? "in." : "home."));
    const mph = ctx.units.system !== "metric", wind = r => Math.round(mph ? r.wind / 1.609 : r.wind) + (mph ? " mph" : " km/h");
    const med = f === "medium", size = med ? 13 : 15, wide = xl ? W - 40 : (W - (med ? 176 : 64)) / 2, day = t(ctx.state.day, 15, "semibold", ON), word = font => t(verdict, font, "bold", { ...ON, ...LEFT });
    const top = (...side) => ZStack({ align: "leading", height: 122 }, VStack({ ...SIGN, width: 108, height: 130 }, bike(40, { padding: { leading: 6 } }), Spacer(), day, word(34)), VStack({ spacing: 0, padding: { leading: 120 }, ...FULL }, side));
    // A ride: its name, 1 bar for the chance of rain, 2 numbers under it.
    const ride = r => VStack({ align: "leading", spacing: med ? 4 : 8, maxWidth: "infinity" },
      HStack({ spacing: med ? 4 : 8, maxWidth: "infinity" }, t(r.label, size, "semibold", LEFT), Icon(["check-circle", "warning-circle", "x-circle"][grade(r)], { label: ["Yes", "Meh", "No"][grade(r)], font: 17 })),
      ZStack({ align: "leading", height: 8, maxWidth: "infinity" }, Capsule({ fill: { color: look.ink, opacity: 0.15 }, height: 8, maxWidth: "infinity" }), Capsule({ fill: look.accent, height: 8, width: Math.max(8, wide * r.rain / 100) })),
      (med ? VStack : HStack)({ align: med ? "leading" : "center", spacing: 4, ...LEFT }, second(r.rain + "% rain", size, { monospacedDigit: true, ...LEFT }), second(wind(r), size, { monospacedDigit: true, fixedSize: true })));
    if (f === "small") return VStack(root, VStack({ ...SIGN, height: 70, padding: { horizontal: 12 } }, day, HStack({ spacing: 0 }, word(28), bike(40, { scale: 0.8 }))), Spacer({ minLength: 0 }),
      t(says, 13, "semibold", { lineLimit: 2, height: 35, maxWidth: "infinity", frameAlign: "bottomLeading" }),
      HStack({ spacing: 4, maxWidth: "infinity", padding: { top: 6 } }, rides.map(r => Capsule({ fill: look.accent, opacity: grade(r) === 0 ? 1 : grade(r) === 1 ? 0.6 : 0.3, height: 8, maxWidth: "infinity" }))));   // the 2 rides: full is fine, pale is bad
    const both = (xl ? VStack : HStack)({ spacing: med ? 16 : 24, maxWidth: "infinity" }, rides.map(ride));
    if (med) return VStack(root, top(t(says, 15, "semibold", LEFT), second(CITY.name, 13, { padding: { top: 6 }, ...LEFT }), gap, both));
    // The day between the 2 rides: the chance of rain for each hour, as 13 capsules. The rides are solid.
    const hours = VStack({ spacing: 8, maxWidth: "infinity" }, Chart({ type: "bar", data: ctx.state.rain.map((v, k) => ({ x: "h" + (7 + k), y: Math.max(4, v) })), color: look.accent, barWidth: 0.5, barRadius: "capsule", highlight: ["h8", "h18"], domain: [0, Math.max(60, ...ctx.state.rain)], xAxis: false, yAxis: false, height: H - (xl ? 384 : 290), maxWidth: "infinity", margin: { horizontal: -6 } }),
      HStack({ maxWidth: "infinity" }, second(ctx.units.hours === 12 ? "7 AM" : "7:00", 13), Spacer(), second("Chance of rain", 13), Spacer(), second(ctx.units.hours === 12 ? "7 PM" : "19:00", 13)));
    return VStack(root, top(second(CITY.name, 15, LEFT), Spacer({ minLength: 0 }), t(says, 20, "bold", { lineLimit: 3, ...LEFT })), gap, hours, gap, both);
  },
};

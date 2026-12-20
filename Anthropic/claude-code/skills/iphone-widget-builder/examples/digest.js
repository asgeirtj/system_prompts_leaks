// EXAMPLE, level 2. Build: a summary that a scheduled task of the person writes. The request: "each morning give me a summary of my unread mail, the things that matter most. as a widget"
// Level 2, motif: an envelope holds the count, chips number the points. Learn: data.json, its age, a run that found nothing.
// THE TOOL'S NAME AND ITS INPUT IN task.txt ARE MADE UP. Take yours from the real call in the chat. The keys of data.json are yours to choose, but for "at". Do not copy the minute in "cron": take yours from ROUTINE.
// widget.json: "feed": true, "connector": null, "updates": [{"kind": "routine", "origin": "asked", "words": "each morning", "cron": "CRON_TZ=America/Los_Angeles 38 6 * * *", "when": "every morning at about 7", "reads": ["Gmail"], "most": {"points": 5}}]
// task.txt: Read the unread mails of the last 24 hours in the inbox with Gmail's search_threads (query: is:unread in:inbox newer_than:1d, 30 at the most). Pick the 5 at the most that need the person to act or to know today. Leave out newsletters, receipts and notices. headline: the morning in 6 words or less. For each pick, title: what it is about, in the person's language, and note: who wrote, and what they want. With no such mail: headline All quiet, and no points.
// data.json, published as the 4th file, with texts as long as the widget has room for, since their lengths are the runs' limits: {"at": "2026-11-15T14:52:07Z", "headline": "...", "points": [{"title": "...", "note": "..."}, ... up to 5]}
// look: {"idea":"What in my mail needs me today","hero":"A mint envelope with the count","verdict":"the run's own headline / All quiet","archetype":"headline","palette":"indigo, white ink, mint","type":"system"}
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
const P = (light, dark) => ({ light, dark }), MINT = "#7DF5D5", SOFT = "#FFFFFFB3";
const { t, second, chip, well, root } = system({ ground: P("#2B1FA8", "#1D1570"), well: P("#4438CC", "#30279A"), ink: "#FFFFFF", gray: SOFT, accent: MINT });
// WAIT: the longest time between 2 runs (weekdays only: 3 days). A run with nothing new may send no push, so data is old only after 2 waits plus 1 hour.
const DAY = 86400000, WAIT = DAY, OLD = 2 * WAIT + 3600000, LEFT = { textAlign: "leading", maxWidth: "infinity", frameAlign: "leading" };
// the largest size at which n characters fit in w x h
const fit = (n, w, h, sizes) => sizes.find(s => Math.ceil(n * s * 0.54 / (w * 0.94)) <= Math.floor(h / (s * 1.2))) || sizes[sizes.length - 1];
const INK = "#150F55", EDGE = { leading: -4 };
// the envelope holds the count or an icon
const env = (h, v, z) => ZStack({ align: "bottom", width: h * 4 / 3, height: h, background: MINT, cornerRadius: h > 40 ? 16 : 8, margin: h > 28 ? EDGE : { bottom: 4 } }, Path({ d: [["M", 0, 0], ["L", 0.5, 0.4], ["L", 1, 0], ["Z"]], fill: "#3FCFAE", ...FULL }),
  v > 0 ? t(v, z, "bold", { color: INK, height: h * 0.66, accentable: true }) : Icon(v, { font: z, style: "bold", color: INK, height: h * 0.6 }));
const text = v => (typeof v === "string" ? v.trim() : "");

widget = {
  layout: 2,
  initialState: { at: 0, headline: "", points: [] }, refreshMinutes: 60,
  // The iPhone puts the newest data.json into the storage under "data", also with the app closed, and then runs load(). A run can write less than the sample, so each level is tested.
  async load(ctx) {
    const d = storage.get("data", null), at = d && typeof d.at === "string" ? Date.parse(d.at) : NaN;
    ctx.state.at = isNaN(at) ? 0 : at;
    ctx.state.headline = d ? text(d.headline) : "";
    ctx.state.points = (d && Array.isArray(d.points) ? d.points : []).filter(p => p && text(p.title)).slice(0, 5).map(p => ({ title: text(p.title), note: text(p.note) }));
  },
  // The entry comes no sooner than 1 day: iOS shows it with no check for new data, so after a night it would call good data old.
  timeline(ctx) { return [{ at: ctx.state.at + Math.max(OLD, DAY), state: {} }]; },
  render(ctx) {
    const H = ctx.height, f = ctx.family, w = ctx.width - 40, s = ctx.state, list = s.points, small = f === "small", tall = f === "large" || f === "extraLarge", xl = f === "extraLarge";
    const base = { ...root, spacing: 0, align: "leading" };
    // The meta line: the day of the brief. After 2 missed runs: its age, which iOS counts itself.
    const old = s.at > 0 && ctx.now - s.at >= OLD, day = s.at ? new Intl.DateTimeFormat(ctx.locale, { weekday: "long", timeZone: ctx.timeZone }).format(new Date(s.at)) : "";
    const meta = z => HStack({ spacing: 4, height: z * 1.2, maxWidth: "infinity" }, old ? [second("Age", z), Text({ date: s.at, style: "relative", font: z, color: SOFT, lineLimit: 1, ...LEFT })] : second(day || "Your brief", z, LEFT));
    // No row: no run yet, or a run that found nothing.
    if (!list.length) { const [big, note] = s.at ? [s.headline || "All quiet", "All done."] : ["No brief yet", "Soon."], name = s.at ? "check" : "sun-horizon";
      return VStack({ ...base, padding: { horizontal: 4, bottom: 4 } }, env(tall ? (xl ? w * 0.75 + 6 : 160) : small ? 32 : 44, name, tall ? 64 : 17), Spacer(), meta(small ? 13 : 15),
        t(big, tall ? 28 : small ? 17 : 20, "semibold", { lineLimit: tall ? 3 : small ? 2 : 1, minScale: 0.8, ...LEFT, padding: { top: 4 }, privacy: !!(s.at && s.headline) }), second(note, 15, { ...LEFT, padding: { top: small ? 4 : 6 } })); }
    const head = Header({ spacing: small ? 6 : 12, height: 32 }, tall ? null : env(small ? 28 : 30, list.length, 15), t(small ? "new" : "Mail that needs you", tall ? 17 : 15, "semibold", { minScale: 0.9, ...LEFT }));
    const words = (p, a, b, z, o) => VStack({ align: "leading", spacing: z > 13 ? 6 : 4, ...LEFT, ...o }, t(p.title, z, "semibold", { lineLimit: a, ...LEFT, privacy: true }), p.note ? second(p.note, z, { lineLimit: b, ...LEFT, privacy: true }) : null);
    const row = (i, h, o, kid) => HStack({ spacing: 12, height: h, ...LEFT, ...o }, chip(i + 1, 15, { color: MINT, background: well, width: 40, margin: EDGE }), kid);
    // In small 1 point fills its page.
    if (!tall) { const top = old && !small, h = (H - (top ? 94 : 68)) / (small || old ? 1 : 2);
      const one = (p, i) => small ? VStack({ spacing: 0, height: h }, words(p, 2, 2, 13), Spacer({ minLength: 0 }), meta(13)) : row(i, h, { frameAlign: "bottomLeading" }, words(p, 1, old ? 2 : 1, old ? 15 : 13));
      return VStack({ ...base, spacing: 6, padding: { horizontal: 4, bottom: 4, top: top ? 4 : 0 } }, top ? meta(13) : null, List({ id: "points", spacing: 0 }, head, list.map(one))); }
    // The tall ones: envelope, day and headline, then the List. The air of the last row is the bottom margin.
    const n = xl ? 5 : H < 350 ? 3 : 4, rh = xl ? 76 : 54, eh = H - 72 - n * rh, room = eh - 26, z = fit(s.headline.length, w - eh * 4 / 3 - 12, room, [20, 17]);
    return VStack({ ...base, padding: { horizontal: 4 } }, HStack({ spacing: 16 }, env(eh, list.length, xl ? 34 : 28), VStack({ spacing: 6, padding: { top: 2 } }, meta(15),
      t(s.headline, z, "semibold", { lineLimit: Math.max(1, Math.floor(room / (z * 1.2))), minScale: 0.8, ...LEFT, height: room, frameAlign: "topLeading", privacy: true }))), List({ id: "points", spacing: 0, padding: { top: 8 } }, head, list.map((p, i) => row(i, rh, {}, words(p, 1, xl ? 2 : 1, 15)))));
  },
};

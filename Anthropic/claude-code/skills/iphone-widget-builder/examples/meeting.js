// EXAMPLE, level 2. Build: events from a calendar connector, by day, with Join on the next one. The request: "a widget with my meetings from Google Calendar, and a button to join the next one"
// A rail of days, a List of boxes. Learn: 1 call for a range; which meeting is "next"; a Link only after the test of its host and path; an entry of timeline at each change. Take the tool's inputs and shape from the real call.
// widget.json: "connector": {"name": "Google Calendar", "tools": ["list_events"]}, "hosts": ["meet.google.com", "zoom.us", "www.google.com"]
// widget.json: "updates": [{"kind": "poll", "origin": "inferred", "minutes": 30}, {"kind": "clock", "origin": "inferred", "every": 10}]
// look: {"level":2,"idea":"My meetings by day, and the way into the next","hero":"The date on a rail, a box for each meeting","verdict":"In 24 min / Now","archetype":"tiles","palette":"cobalt, white ink","type":"default, date 34, rows 13 over 13"}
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
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));

const { ground, well, ink, gray, t, second, hero, tile, round, root: base } = system({ ground: { light: "#1942C3", dark: "#15318F" }, well: { light: "#1639A7", dark: "#102670" }, ink: "#FFFFFF", gray: { light: "#FFFFFFB3", dark: "#FFFFFFB3" } });
const EVERY = 30, LATE = (EVERY - 1) * 60000, TEN = 600000, HOUR = 3600000, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
// The hosts of widget.json, and the path too: Google has paths that lead on to any site. A call on another host (us02web.zoom.us) needs it in both places.
const CALL = /^https:\/\/(meet\.google\.com\/[a-z]+-[a-z]+-[a-z]+|zoom\.us\/j\/\d+)(\?|$)/, EVENT = /^https:\/\/www\.google\.com\/calendar\/event\?/, safe = (u, form) => (form.test(u) && !/[\\\s]/.test(u) ? String(u) : "");
// With no event Google leaves the list out. Another shape is a failure. A declined or an all-day event is no meeting.
const rowsOf = ({ data: d }) => { if (d && d.timeZone && d.events === undefined && !d.nextPageToken) return [];
  if (!d || !Array.isArray(d.events)) throw new Error("list_events gave another shape");
  return d.events.filter(e => e && e.status !== "cancelled" && /^default$/i.test(e.eventType || "default") && !e.attendees?.some?.(p => p?.self && p.responseStatus === "declined"))
    .map(e => ({ title: String(e.summary || "Busy"), a: Date.parse(e.start?.dateTime), b: Date.parse(e.end?.dateTime), join: safe(e.conferenceUrl, CALL), open: safe(e.htmlLink, EVENT) })).filter(e => e.b > e.a).sort((x, y) => x.a - y.a); };
// The one under way stays. The next takes its place 10 min before it begins, but not in the first 10 min of the one under way.
const pick = (list, now) => { const on = list.findLast(e => e.a <= now && e.b > now), next = list.find(e => e.a > now); return on && !(next && next.a - now <= TEN && now - on.a >= TEN) ? on : next; };

widget = {
  layout: 2,
  initialState: { events: [], more: false, at: 0 }, refreshMinutes: EVERY,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const from = new Date(ctx.now).setHours(0, 0, 0, 0);
    const r = await connector.call("list_events", { calendarId: "primary", startTime: new Date(from).toISOString(), endTime: new Date(from + 7 * DAY).toISOString(), timeZone: ctx.timeZone, orderBy: "startTime", pageSize: 25 }), ahead = rowsOf(r).filter(e => e.b > ctx.now);
    ctx.state.events = ahead.slice(0, 10); ctx.state.more = ahead.length > 10 || !!r.data.nextPageToken; ctx.state.at = ctx.now;
  },
  timeline(ctx) { const at = ctx.state.events.filter(e => e.b > ctx.now).slice(0, 4).flatMap(e => [e.a - HOUR, e.a - TEN, e.a, e.a + TEN, e.b]);
    return [...new Set([...at, new Date(ctx.now).setHours(24, 0, 1), ctx.loadError ? ctx.state.at + LATE + 1000 : 0])].filter(x => x > ctx.now).sort((x, y) => x - y).map(at => ({ at, state: {} })); },
  relevantNow(ctx) { return ctx.state.events.some(e => ctx.now >= e.a - TEN && ctx.now < e.a + TEN); },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  render(ctx) {
    const f = ctx.family, s = ctx.state, now = ctx.now, small = f === "small", day = x => dayOf(x, ctx.timeZone), today = day(now), it = pick(s.events, now);
    const again = side => round("arrow-clockwise", "Refresh", "refresh", {}, { frameAlign: side });
    if (!it) { const [big, note, icon] = s.more || (ctx.loadError && now - s.at > LATE) ? ["No events now", "Not loaded", "cloud-slash"] : !s.at ? ["Opening", "One moment", "calendar"] : ["All clear", "No meetings", "check-circle"];
      return VStack({ ...base, align: "leading", spacing: 2 }, HStack({ align: "top", maxWidth: "infinity" }, tile(icon), Spacer(), again("topTrailing")), Spacer(), hero(note, big, small ? 17 : 28, { weight: "semibold", minScale: 0.8 })); }
    const clock = formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone }), P = { privacy: true };
    const hm = x => clock.format(new Date(x)), span = e => (day(e.a) === day(e.b) ? clock.formatRange(new Date(e.a), new Date(e.b)) : hm(e.a)), soon = it.a > now && it.a - now <= HOUR;
    const live = (word, style, font) => HStack({ spacing: 4, ...LEFT }, second(word, font, { ...P, fixedSize: true }), Text({ date: it.a, style }, { font, color: gray, lineLimit: 1, monospacedDigit: true, ...P }));
    // Join is a Link in the form of the main button.
    const join = (url, word, font, o) => (url ? Link(url, HStack({ background: ink, clip: "capsule", ...o }, t(word, font, "semibold", { color: ground, fixedSize: true }))) : null);
    // All that has not ended, in pages. The one with Join is first.
    const rows = [it, ...s.events.filter(e => e.b > now && e !== it)], on = e => Math.max(today, day(e.a)), say = (e, o) => sayDay(on(e), ctx.locale, o), wd = e => say(e, { weekday: "short" });
    if (small) return List({ ...base, id: "events", spacing: 0, padding: { horizontal: 4 } }, Header({ height: 32 }, t(rows.length + (s.more ? "+" : "") + " next", 15, "semibold", LEFT)),
      rows.map(e => VStack({ align: "leading", spacing: 4, height: ctx.height - 64, ...LEFT }, t(e.title, 15, "semibold", P),
        e === it && soon ? live("In", "relative", 15) : second(e.a <= now ? "Now" : (on(e) === today ? "" : wd(e) + " ") + hm(e.a), 15, P), Spacer({ minLength: 0 }),
        join((e === it && e.join) || e.open, e === it && e.join ? "Join" : "Open", 15, { height: 40, maxWidth: "infinity", margin: { horizontal: -4 } }))));
    // 2, 4 or 7 boxes a page. The gap of 8 is at the top of each row.
    const n = { medium: 2, large: 4 }[f] || 7, paged = rows.length > n, h = Math.min(112, Math.floor((ctx.height - (paged ? 48 : 24)) / Math.min(n, rows.length))), size = n > 4 ? 15 : 13;
    // The day stands beside its first box, near the bottom in 1 line. With pages the rail keeps the first day, and a box names its own.
    const rail = rows.map((e, i) => (i && (paged || on(e) === on(rows[i - 1])) ? null : HStack({ padding: { top: i * h + 4 } }, i * h + 120 > ctx.height ? second(wd(e)) : hero(wd(e), say(e, { day: "numeric" })))));
    // A long title in a low box: the time goes before it, and both share the 2 lines.
    const box = e => { const tight = h < 66 && (e === it && e.join ? e.title.length > 22 : e.title.length > 28 && !(e === it && soon)), other = paged && on(e) !== on(it) ? wd(e) + " " : "", words = VStack({ align: "leading", spacing: n > 4 ? 6 : 4, height: h - 8, ...LEFT },
      t((tight ? (e.a <= now ? "Now" : other + hm(e.a)) + " · " : "") + e.title, size, "semibold", { ...P, lineLimit: tight || h > 65 ? 2 : 1, textAlign: "leading" }),
      tight ? null : e === it && soon ? live(hm(e.a) + " · in", "timer", size) : second(e.a <= now ? "Now · to " + (day(e.b) > today ? sayDay(day(e.b), ctx.locale, { weekday: "short" }) + " " : "") + hm(e.b) : other + span(e), size, P));
      return HStack({ padding: { top: 8 }, ...LEFT }, HStack({ spacing: 8, height: h - 8, padding: { horizontal: 12 }, background: well, cornerRadius: 16, ...LEFT },
        e.open ? Link(e.open, words) : words, e === it ? join(e.join, "Join", size, { height: 32, padding: { horizontal: 14 } }) : n > 4 ? second(Math.round((e.b - e.a) / 60000) + " min", 15, { ...P, fixedSize: true }) : null)); };
    return HStack({ ...base, padding: { leading: 4 }, align: "top", spacing: 0 },
      ZStack({ align: "topLeading", width: 60, maxHeight: "infinity", frameAlign: "topLeading" }, rail, HStack({ ...FULL, margin: { bottom: paged ? -4 : 4 }, frameAlign: "bottomLeading" }, again(paged ? "leading" : "bottomLeading"))),
      List({ id: "events", spacing: 0, margin: { top: -8 } }, rows.map(box)));
  },
};

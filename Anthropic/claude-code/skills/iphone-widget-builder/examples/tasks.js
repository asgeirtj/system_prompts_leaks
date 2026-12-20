// EXAMPLE, level 2. Build: to-dos from a connector, with Done on each. The request: "a widget with my open Asana tasks, and a button to mark one done"
// Medium: 2 rows, or 1 task a page if titles are long. Large: rows. No box. Learn: "Done" and its second tap; late in 1 color; a Link only after the test of its host. Take the tool's names, inputs and shape from the real call.
// widget.json: "connector": {"name": "Asana", "tools": ["get_my_tasks", "update_tasks"]}, "hosts": ["app.asana.com"]
// widget.json: "updates": [{"kind": "poll", "origin": "inferred", "minutes": 30}, {"kind": "clock", "origin": "inferred", "every": 1440}]
// look: {"level":2,"idea":"Which task is due first","hero":"The most urgent task, with Done","verdict":"1 day late / All done","archetype":"color-coded list","palette":"white card, ink, red for late","type":"default, rows 13 over 13"}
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
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);

const { gray, t, second, hero, tile, round, main, quiet, box, root } = system();
const RED = { light: "#C4281C", dark: "#FF9C8A" };
const EVERY = 30, LATE = (EVERY - 1) * 60000, KEEP = 20, LEFT = { maxWidth: "infinity", frameAlign: "leading" }, P = { privacy: true };
const str = v => (typeof v === "string" ? v.trim() : ""), safe = u => (/^https:\/\/app\.asana\.com\/\d+\/[^\\\s]*$/.test(u) ? String(u) : "");
// Another shape throws: an empty list would say "All done".
const rowsOf = ({ data: d }) => { if (!d || !Array.isArray(d.data)) throw new Error("get_my_tasks gave another shape");
  return d.data.filter(x => x && x.gid && !x.completed).map(x => ({ id: String(x.gid), name: str(x.name) || "Untitled", project: str(x.projects?.[0]?.name), due: str(x.due_on), open: safe(x.permalink_url) }))
    .sort((x, y) => (x.due || "9").localeCompare(y.due || "9")); };

widget = {
  layout: 2,
  initialState: { tasks: [], rest: [], cut: false, more: false, at: 0, armed: null }, refreshMinutes: EVERY,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const r = await connector.call("get_my_tasks", { completed_since: "now", opt_fields: "name,completed,due_on,permalink_url,projects.name", limit: 100 }), all = rowsOf(r);
    ctx.state.tasks = all.slice(0, KEEP); ctx.state.rest = all.slice(KEEP).map(x => ({ due: x.due })); ctx.state.cut = !!r.data.next_page;   // rest: only for the counts
    ctx.state.more = all.length > KEEP || ctx.state.cut; ctx.state.at = ctx.now;
  },
  timeline(ctx) { return [ctx.state.armed?.until, ctx.loadError && ctx.state.at + LATE + 1000, new Date(ctx.now).setHours(24, 0, 1)].filter(x => x > ctx.now).sort((x, y) => x - y).map(at => ({ at, state: { armed: null } })); },
  actions: {
    async refresh(ctx) { await widget.load(ctx); },
    // The first call can send nothing and throw with confirm: true.
    async done(ctx, a) { const s = ctx.state;
      if (!s.tasks.some(x => x.id === a.id)) return;
      try { await connector.call("update_tasks", { tasks: [{ task: a.id, completed: true }] }); } catch (e) { if (!e.confirm) throw e; s.armed = { id: a.id, until: ctx.now + 20000 }; return; }
      if (s.more) await widget.load(ctx).catch(() => {});   // the change went through: a failed load must not undo it
      s.tasks = s.tasks.filter(x => x.id !== a.id); s.armed = null;
    },
  },
  render(ctx) {
    const f = ctx.family, s = ctx.state, list = s.tasks, small = f === "small", two = f === "medium" && list.every(x => x.name.length < 34), medium = f === "medium" && !two, xl = f === "extraLarge", today = dayOf(ctx.now, ctx.timeZone);
    const again = o => round("arrow-clockwise", "Refresh", "refresh", {}, o);
    if (!list.length) { const [big, note, icon] = s.more || (ctx.loadError && ctx.now - s.at > LATE) ? ["No tasks now", "Not loaded", "cloud-slash"] : !s.at ? ["Opening", "One moment", "list-checks"] : ["All done", "No open tasks", "check-circle"];
      return VStack({ ...root, align: "leading", spacing: 2 }, HStack({ align: "top", maxWidth: "infinity" }, tile(icon), Spacer(), again({ frameAlign: "topTrailing" })), Spacer(), hero(note, big, small ? 17 : 28)); }
    const left = x => dayOf(x.due, ctx.timeZone) - today, date = (x, o) => sayDay(today + left(x), ctx.locale, o);
    const when = x => { const n = left(x); return isNaN(n) ? (small ? "Later" : "No date") : n < 0 ? (small ? "Late" : count(-n, "day") + " late") : !n ? "Today" : small && n < 7 ? date(x, { weekday: "short" }) : n === 1 ? "Tomorrow" : date(x, { month: "short", day: "numeric" }); };
    const size = medium ? 15 : 13, due = (x, o) => second(when(x), size, { ...P, color: left(x) < 0 ? RED : gray, ...o });
    const key = x => { const on = s.armed?.id === x.id && s.armed.until > ctx.now; const word = on ? "Tap again" : "Done";
      // From large on a Toggle: a Button on each row runs the iPhone out of memory.
      if (!small && f !== "medium") return Toggle({ isOn: false, style: "check", action: "done", args: { id: x.id }, font: 17, width: 108, height: 44, frameAlign: "trailing", padding: { trailing: 4 } }, t(word, size, "semibold"));
      return (on || medium ? main : quiet)(word, "done", { id: x.id }, { width: medium ? 88 : 80, height: medium ? 36 : 32, padding: 0, font: size }); };
    const title = (x, o) => t(x.name, size, "semibold", { ...P, lineLimit: 2, textAlign: "leading", ...LEFT, ...o });
    // A long project gives way, the date stays whole.
    const words = (x, height) => (x.open ? kid => Link(x.open, kid) : kid => kid)(VStack({ align: "leading", spacing: medium ? 6 : 4, height, ...LEFT }, title(x),
      HStack({ spacing: 4, ...LEFT }, x.project ? [second(x.project, size, P), second("·", size, { fixedSize: true })] : null, due(x, { fixedSize: true }))));
    const room = ctx.height - (xl ? 156 : 64), h = small || medium ? room : Math.min(96, Math.floor(room / Math.min(xl ? 5 : two ? 2 : 4, list.length)));
    const row = x => small ? VStack({ align: "leading", spacing: 0, height: h, ...LEFT }, title(x, { lineLimit: 3, padding: { trailing: 4 } }), Spacer({ minLength: 0 }), HStack({ spacing: 2 }, due(x, LEFT), key(x)))
      : HStack({ spacing: 12, align: medium ? "bottom" : "center" }, words(x, h), key(x));
    const n = list.length + (s.more ? "+" : "");
    const pages = List({ id: "tasks", spacing: 0, padding: { leading: 4 } }, Header({ height: 32, padding: { trailing: small ? 0 : 36 } }, t(small ? n + " open" : count(n, "open task"), small || medium || two ? 15 : 17, "semibold", { contentTransition: "numericText", accentable: true, ...LEFT })), list.map(row));
    const all = ZStack({ align: "topTrailing", ...FULL }, pages, small ? null : again({ width: 36, padding: { trailing: 4 }, frameAlign: "trailing" }));
    const split = [["Late", n => n < 0], ["Today", n => n === 0], ["Later", n => !(n <= 0)]].map(([word, test], i) => { const k = [...list, ...s.rest].filter(x => test(left(x))).length;
      return box({ height: 80, ...LEFT }, hero(word, k + (s.cut ? "+" : ""), 28, !i && k ? { color: RED } : {})); });
    return VStack({ ...root, padding: 0, spacing: 12 }, xl ? HStack({ spacing: 8 }, split) : null, all);
  },
};

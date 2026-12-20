// EXAMPLE, level 2. Build: a list from a connector of the person, with a tap that changes it. The request: "my unread mail, newest first, tap to archive. as a widget"
// An envelope, the count on its seal. Rows: a disc, 2 lines, a quiet key or, from large on, a check Toggle (only because the request asks for it). Learn: load() and its failure; Gmail's {} is "nothing there"; a call that changes something and its second tap; the states in 1 skeleton; texts of any length; no word of a mail in the code.
// THE TOOL NAMES, THE INPUTS AND THE SHAPE OF THE RESULT ARE MADE UP. Take yours from the real call in the chat.
// widget.json: "connector": {"name": "Gmail", "tools": ["search_threads", "archive_thread"]}, "hosts": ["mail.google.com"] (only where the Links go)
// replies.json, never published: {"search_threads": {"threads": [{"id": "t1", "from": "Ana Ruiz <ana@example.com>", "subject": "..."}, ...]}}
// widget.json: "updates": [{"kind": "poll", "origin": "inferred", "minutes": 15}]
// look: {"level":2,"idea":"How many mails wait, and from whom","hero":"The count on an envelope's seal, a disc and a key for each mail","verdict":"4 unread / Inbox zero","archetype":"color-coded list","palette":"emerald, white ink, mint discs, gold seal","type":"default, title 17, rows 13 over 13, 15 over 15 in extraLarge"}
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

const { well, gray, t, second, hero, main, quiet, root } = system({ ground: { light: "#075D42", dark: "#0A4733" }, well: { light: "#0B7A57", dark: "#0D5C42" }, ink: "#FFFFFF", gray: "#FFFFFFB3" });
const initials = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(x => [...x][0]).join("").toUpperCase();
const GOLD = "#FFC94D", MINT = "#8FE6C0", ON = "#06382A", base = { ...root, fullBleed: true, padding: 0, align: "top" };
const disc = (m, size, d = 36) => t(initials(m.from), size, "semibold", { color: ON, privacy: true, width: d, height: d, background: MINT, clip: "circle" });
const flap = (d, kid, height = 20 + d, k = 0) => ZStack({ align: "bottom", height }, Path({ d: [["M", 0, 0], ["L", 1, 0], ["L", 1, k], ["L", 0.5, 0.85], ["L", 0, k], ["Z"]], fill: well }), ZStack({ width: d, height: d, background: GOLD, clip: "circle" }, kid));
const str = v => (typeof v === "string" ? v : "");
const EVERY = 15, LATE = (EVERY - 1) * 60000;   // after LATE ms the rows are older than the last load that was due
// Another shape throws, so that ctx.loadError shows: an empty list would say "Inbox zero" to a person with 40 mails. With no mail Gmail answers {}.
const rowsOf = r => { const all = JSON.stringify(r.data) === "{}" ? [] : r.data && r.data.threads;
  if (!Array.isArray(all)) throw new Error("search_threads gave another shape");
  return all.filter(m => m && m.id).map(m => ({ id: String(m.id), from: str(m.from).replace(/\s*<.*$/, ""), subject: str(m.subject) })); };

widget = {
  layout: 2,
  initialState: { mails: [], more: false, at: 0, armed: null }, refreshMinutes: EVERY,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    // 1 more than the widget shows, so that the count can say "8+" and never a number that is too low.
    const all = rowsOf(await connector.call("search_threads", { query: "is:unread in:inbox", max_results: 9 }));
    ctx.state.mails = all.slice(0, 8); ctx.state.more = all.length > 8;
    ctx.state.at = ctx.now;   // when the last load worked
  },
  // The armed key goes back by itself after 20 s. And "Inbox zero" that a tap has loaded after a failure becomes "No mail now" when it is old.
  timeline(ctx) { const a = ctx.state.armed, old = ctx.state.at + LATE + 1000;
    return [a && a.until > ctx.now ? { at: a.until, state: { armed: null } } : null, ctx.loadError && ctx.state.at && old > ctx.now ? { at: old, state: {} } : null].filter(Boolean).sort((x, y) => x.at - y.at); },
  actions: {
    async refresh(ctx) { await widget.load(ctx); },
    // The iPhone decides if the tool needs a second tap. Then the first call sends nothing and throws an Error with confirm: true. Written so, the action works in the 2 cases.
    async archive(ctx, a) {
      if (!ctx.state.mails.some(m => m.id === a.id)) return;
      try { await connector.call("archive_thread", { thread_id: a.id }); } catch (e) { if (!e.confirm) throw e; ctx.state.armed = { id: a.id, until: ctx.now + 20000 }; return; }
      if (ctx.state.more) await widget.load(ctx).catch(() => {});   // the next mail moves up. The change went through: a failed load must not undo it
      ctx.state.mails = ctx.state.mails.filter(m => m.id !== a.id); ctx.state.armed = null;
    },
  },
  render(ctx) {
    const H = ctx.height, f = ctx.family, s = ctx.state, list = s.mails, tall = f === "large" || f === "extraLarge";
    // ctx.loadError stays until the host's next load() works, also after an action has loaded anew. So the time of the last good load decides with it.
    const failed = !!ctx.loadError && ctx.now - s.at > LATE;
    const small = f === "small", LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const again = HStack({ padding: { top: 16, trailing: 20 }, ...FULL, frameAlign: "topTrailing" }, Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color: gray, width: 36, height: 32, frameAlign: "trailing" })));
    // 3 of the 5 states have no row: failed, not loaded yet, nothing there. Over old rows a failed load leaves the rows.
    if (!list.length) { const [big, note, icon] = failed ? ["No mail now", "Not loaded", "cloud-slash"] : !s.at ? ["Opening", "One moment", "envelope"] : ["Inbox zero", "Nothing waits", "check"];
      return ZStack(base, flap(tall ? 96 : 48, Icon(icon, { font: tall ? 44 : 28, style: "bold", color: ON }), H * 0.55, tall ? 0.3 : 0.6), HStack({ padding: 20, ...FULL, frameAlign: "bottomLeading" }, hero(note, big, small ? 17 : 28)), again); }
    const open = m => "https://mail.google.com/mail/u/0/#inbox/" + encodeURIComponent(m.id);
    const count = s.more ? "8+" : list.length, size = f === "extraLarge" ? 15 : 13;
    const key = m => { const on = !!s.armed && s.armed.id === m.id && s.armed.until > ctx.now; const word = on ? "Tap again" : "Archive";
      // From large on a Toggle: a Button on each row runs the iPhone out of memory.
      if (tall) return Toggle({ isOn: false, style: "check", action: "archive", args: { id: m.id }, font: 17, width: size > 13 ? 116 : 108, height: 44, frameAlign: "trailing", padding: { trailing: 4 } }, t(word, size, "semibold"));
      return (on ? main : quiet)(word, "archive", { id: m.id }, { width: 80, height: 32, padding: 0, font: size, margin: { leading: small ? -4 : 0 } }); };
    const n = small ? 1 : f === "medium" ? 2 : f === "large" ? 4 : Math.max(6, list.length), top = tall ? 48 : 16, bottom = tall ? 14 : 16, rh = Math.floor((H - 32 - top - bottom) / n);
    const words = m => VStack({ align: "leading", spacing: size > 13 ? 6 : 4, ...LEFT }, t(m.from, size, "semibold", { privacy: true, ...LEFT }), second(m.subject, size, { privacy: true, lineLimit: rh >= (size > 13 ? 75 : 66) ? 2 : 1, textAlign: "leading", ...LEFT }));
    const head = Header({ height: 32, padding: { trailing: small || tall ? 0 : 40 } }, t(tall ? "Unread" : count + (small ? " new" : " unread"), tall ? 17 : 15, "semibold", { contentTransition: "numericText", accentable: true, ...LEFT }));
    const row = m => small ? VStack({ align: "leading", spacing: 0, height: rh, ...LEFT }, Link(open(m), HStack({ height: 32, maxWidth: "infinity", frameAlign: "topLeading" }, t(m.from, 13, "semibold", { privacy: true }))), second(m.subject, 13, { privacy: true, lineLimit: 2, margin: { top: -12 }, textAlign: "leading", ...LEFT }), Spacer({ minLength: 0 }), HStack(LEFT, key(m), Spacer(), disc(m, 13, 32)))
      : HStack({ spacing: 10, height: rh, ...LEFT }, Link(open(m), HStack({ spacing: 12, height: rh - 2, ...LEFT }, disc(m, size), words(m))), key(m));
    return ZStack(base, tall ? flap(52, t(count, 28, "bold", { color: ON, contentTransition: "numericText" })) : null, List({ id: "mails", spacing: 0, padding: { top, bottom, leading: 20, trailing: small ? 20 : 16 } }, head, list.map(row)), small ? null : again);
  },
};

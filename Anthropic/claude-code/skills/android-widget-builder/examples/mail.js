// EXAMPLE, level 2. Build: a list from a connector of the person, with a tap that changes it. The request: "my unread mail, newest first, tap to archive. as a widget in my phone's colors"
// Learn: a list as the layout, the count as the 1 head line and the mails as rows of tile, name and a quiet Archive, whole rows in every size; load() and its failure, where a shape that is not as expected is a failure and never "nothing there" (but Gmail's {} is an empty list); a call that changes something, and a no of the person; no word of a mail in the code.
// THE TOOL NAMES, THE INPUTS AND THE SHAPE OF THE RESULT ARE MADE UP. Take yours from the real call in the chat.
// widget.json: "connector": {"name": "Gmail", "tools": ["search_threads", "archive_thread"]}, "hosts": ["mail.google.com"] (only where the links go)
// replies.json, never published: {"search_threads": {"threads": [{"id": "t1", "from": "Ana Ruiz <ana@example.com>", "subject": "..."}, ...]}}
// widget.json: "updates": [{"kind": "poll", "origin": "inferred", "minutes": 15}]
// look: {"level":2,"idea":"How many mails wait, and from whom","hero":"The unread count, with its noun, as the head line","verdict":"6 unread / 0 unread","archetype":"color-coded list","palette":"roles alone: primaryContainer ground, surfaceContainerLow box, outline lines","type":"default, 17 SemiBold head, 13 names and subjects"}
const M = Modifier, { Normal, Medium, SemiBold } = FontWeight, middle = Alignment.CenterVertically;
const C = MaterialTheme.colorScheme, K = { ground: C.primaryContainer, ink: C.onPrimaryContainer, soft: C.onPrimaryContainer, box: C.surfaceContainerLow, line: C.outline, accent: C.primary, onAccent: C.onPrimary, track: C.inversePrimary };   // the phone's own colors, as asked
// SYSTEM. K: the colors. E = edge(ctx).
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const well = (K, m, ...kids) => Column(m.background(K.box, RoundedCornerShape(16)).padding({ horizontal: 14, vertical: 12 }), ...kids);
// A tile with the sender's first letter: who wrote is the row's object. The newest mail's tile has the accent, the others the track.
const face = (K, name, first) => Box((first ? M.size(36).background(K.accent, RoundedCornerShape(12)) : M.size(36).background(K.track, RoundedCornerShape(12))), { contentAlignment: Alignment.Center }, say((name.match(/\p{L}|\p{N}/u) || ["?"])[0].toUpperCase(), 17, SemiBold, first ? K.onAccent : K.ink));
const quiet = (K, text, onClick, size = 15, m = M, high = 32) => OutlinedButton(m.height(high), { onClick, shape: CircleShape, border: BorderStroke(1, K.line), colors: ButtonDefaults.outlinedButtonColors({ contentColor: K.ink }), contentPadding: PaddingValues({ horizontal: 12 }) }, say(text, size, FontWeight.Medium));
const pill = (text, onClick, fill, ink, m = M, high = 40, icon, enabled = true) => Button(m.height(high), { onClick, enabled, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: fill, contentColor: ink }), contentPadding: PaddingValues({ start: icon ? 12 : 14, end: icon ? 16 : 14 }) }, icon ? [Icon(icon, M.size(20), { bold: true }), Spacer(M.width(6))] : null, say(text, 15, FontWeight.SemiBold));
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));   // how many rows show whole in about this room. pitch: 36 to 40 for 1 line, 48 to 52 for 2. These have room for large text
const str = v => (typeof v === "string" ? v : "");
const EVERY = 15, LATE = (EVERY - 1) * 60000;   // minutes between 2 loads; after so many ms the rows are older than the last load that was due
// Read a result with care. A shape that is not as expected throws, so that ctx.loadError shows: an empty list would say "Inbox zero" to a person with 40 mails. Gmail really sends {} if no mail matches: that is an empty list.
// Keep only what render() shows: a few fields of a few items, each text whole.
const rowsOf = ({ data: d }) => { const list = d?.threads ?? (d && !Object.keys(d).length ? [] : null); if (!Array.isArray(list)) throw new Error("search_threads gave another shape");
  return list.filter(m => m && m.id).map(m => ({ id: String(m.id), from: str(m.from).replace(/\s*<.*$/, "") || "No sender", subject: str(m.subject) || "No subject" })); };

widget = {
  initialState: { mails: [], more: false, at: 0, armed: null }, refreshMinutes: EVERY,
  leftOut: { small: ["archive"] },
  async load(ctx) {
    // 1 more than shown, so that the count says "8+", never too low.
    const all = rowsOf(await connector.call("search_threads", { query: "is:unread in:inbox", max_results: 9 }));
    ctx.state.mails = all.slice(0, 8); ctx.state.more = all.length > 8;
    ctx.state.at = ctx.now;   // when the last load worked
  },
  // The armed key goes back after 20 s; "Inbox zero" loaded by a tap after a failure turns to "No mail shown" when old.
  timeline(ctx) { const a = ctx.state.armed, old = ctx.state.at + LATE + 1000;
    return [a && a.until > ctx.now ? { at: a.until, state: { armed: null } } : null, ctx.loadError && ctx.state.at && old > ctx.now ? { at: old, state: {} } : null].filter(Boolean).sort((x, y) => x.at - y.at); },
  actions: {
    async refresh(ctx) { await widget.load(ctx); },
    // The app can want a second tap (e.confirm), or ask the person first. Then, and after a no, the row stays, and nothing failed.
    async archive(ctx, a) {
      try { await connector.call("archive_thread", { thread_id: a.id }); } catch (e) { if (!e.declined) throw e; ctx.state.armed = e.confirm ? { id: a.id, until: ctx.now + 20000 } : null; return; }
      ctx.state.mails = ctx.state.mails.filter(m => m.id !== a.id); ctx.state.armed = null;
      if (ctx.state.more) try { await widget.load(ctx); } catch (e) {}   // the next mail moves up. A throw here would bring the archived row back
    },
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, E = edge(ctx), s = ctx.state, list = s.mails, small = ctx.size === "small";
    // ctx.loadError stays until the host's next load() works, even after a tap, so the last good load's time decides too.
    const failed = !!ctx.loadError && ctx.now - s.at > LATE;
    const value = list.length ? (s.more ? "8+" : list.length) : failed ? "Not" : s.at ? 0 : "One", noun = list.length || s.at && !failed ? "unread" : failed ? "loaded" : "moment";
    // The head: 1 line, and Refresh at its end; small shows it only while nothing or an old list shows.
    // Where low, the head stands beside the rows, in 2 lines if need be.
    const flat = H < 130, again = small && list.length && !failed ? null : disc("arrowClockwise", "Refresh", action("refresh"), K.track, K.ink, M, 32);
    const head = flat ? Column(M.width(W * 0.3).fillMaxHeight(), { verticalArrangement: Arrangement.spacedBy(4) }, say(value + " " + noun, 15, SemiBold, K.ink, M, { maxLines: 2 }), again)
      : Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.spacedBy(8), verticalAlignment: middle }, say(value + " " + noun, 17, SemiBold, K.ink, M.weight(1), { maxLines: 2 }), again);
    let body;
    // 3 of the 5 states have no row: failed with nothing to show, not loaded yet, nothing there.
    if (!list.length) { const [big, note] = failed ? ["No mail shown", "Try again"] : !s.at ? ["Reading the inbox", "From Gmail"] : ["Inbox zero", "Nothing waits"];
      body = well(K, flat ? M.weight(1).fillMaxHeight() : M.fillMaxWidth().weight(1), { verticalArrangement: Arrangement.spacedBy(4, middle), horizontalAlignment: Alignment.CenterHorizontally }, say(big, 17, SemiBold, K.ink, M, { maxLines: 2 }), small ? null : say(note, 15, Normal, K.soft, M, { maxLines: 2 })); }
    else {
      // The row opens the mail; Archive stands at its end, or under the words where narrow. Small leaves Archive out. Data may end in dots.
      const under = !small && !flat && W < 250, k = Math.min(list.length, fits(flat ? H - 24 : H - 2 * E - 44, flat ? 40 : small ? 84 : under ? 108 : 60, ctx));
      const row = (i, m) => { const armed = !!s.armed && s.armed.id === m.id && s.armed.until > ctx.now;
        const says = (armed ? "Tap again to archive " : "Archive ") + (i + 1) + ", " + m.from + ", " + m.subject;
        // Where low, Archive is a disc, so that the name keeps its width; armed, every size says "Tap again" in words.
        const archive = small ? null : armed ? pill("Tap again", action("archive", { id: m.id }), K.accent, K.onAccent, M.semantics({ contentDescription: says }), 32) : flat ? disc("archive", says, action("archive", { id: m.id }), K.track, K.ink, M, 32) : armed ? pill("Tap again", action("archive", { id: m.id }), K.accent, K.onAccent, M.semantics({ contentDescription: says }), 32)
          : quiet(K, "Archive", action("archive", { id: m.id }), 13, M.semantics({ contentDescription: says }));
        const words = Column(under ? M : M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(m.from, 13, SemiBold, K.ink, M, { maxLines: flat ? 1 : 2 }), say(m.subject, 13, Normal, K.soft, M, { maxLines: flat ? 1 : 2 }));
        const open = M.fillMaxWidth().fillParentMaxHeight(1 / k).clickable(openUrl("https://mail.google.com/mail/u/0/#inbox/" + encodeURIComponent(m.id)));
        return under ? Column(open, { verticalArrangement: Arrangement.spacedBy(8, middle) }, words, archive)
          : Row(open, { horizontalArrangement: Arrangement.spacedBy(12), verticalAlignment: middle }, flat ? null : face(K, m.from, i === 0), words, archive); };
      body = LazyColumn(flat ? M.weight(1).fillMaxHeight() : M.fillMaxWidth().weight(1), itemsIndexed(list, { key: (i, m) => m.id }, row)); }
    return Surface({ color: K.ground, contentColor: K.ink }, flat ? Row(M.fillMaxSize().padding({ horizontal: E, vertical: 12 }), { horizontalArrangement: Arrangement.spacedBy(12) }, head, body) : Column(M.fillMaxSize().padding(E), { verticalArrangement: Arrangement.spacedBy(12) }, head, body));
  },
};

// EXAMPLE, level 2. Build: headlines from the net, each a link. The request: "top 5 hacker news stories with points, tap to open. make it a widget please"
// Level 2, list: a head line of 17, then the stories as rows on the ground, hairlines between, each led by its points on a tag of 1 width, the top one amber. Learn: whole titles; k rows fill the room.
// widget.json: "updates": [{"kind": "poll", "origin": "inferred", "minutes": 30}]
// look: {"level":2,"idea":"The 5 top stories now, each led by its points on a tag, the top one amber","hero":"none: the head line Top 5 and the rows","verdict":"none","archetype":"headline","palette":"graphite: grey ground, white titles, amber points","type":"Default, head 17 Bold, rows 15 SemiBold over 15 soft"}
const API = "https://hacker-news.firebaseio.com/v0", TALK = "https://news.ycombinator.com/item?id=";
const M = Modifier, P = ColorProvider, { Normal, SemiBold, Bold } = FontWeight, mid = Alignment.CenterVertically;
const K = { ground: P("#24262B", "#24262B"), ink: P("#FFFFFF", "#FFFFFF"), soft: P("#BFC0C1", "#BFC0C1"), accent: P("#FFC24D", "#FFC24D"), onAccent: P("#24262B", "#24262B"), track: P("#494B4F", "#494B4F") };
// SYSTEM. K: the colors. E = edge(ctx).
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));   // how many rows show whole in about this room. pitch: 36 to 40 for 1 line, 48 to 52 for 2. These have room for large text

widget = {
  initialState: { stories: [] }, refreshMinutes: 30,
  async load(ctx) {
    const ids = await (await fetch(API + "/topstories.json")).json();
    const items = await Promise.all(ids.slice(0, 5).map(async id => (await fetch(API + "/item/" + id + ".json")).json()));
    ctx.state.stories = items.filter(s => s && s.title).map(s => { const site = /^https:\/\/(?:www\.)?([^\/?#]+)/.exec(s.url || "");
      return { id: s.id, title: String(s.title), points: s.score || 0, talk: s.descendants || 0, url: site ? s.url : TALK + s.id, site: site ? site[1] : "" }; });
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  render(ctx) {
    const W = ctx.width, H = ctx.height, E = edge(ctx), all = ctx.state.stories, flat = H < 160, small = ctx.size === "small";
    const num = v => new Intl.NumberFormat(ctx.locale).format(v), talk = s => num(s.talk) + " comments";
    const bar = !flat && W >= 150, tag = W - 2 * E >= 180, tw = Math.ceil((Math.max(0, ...all.map(s => num(s.points).length)) * 8 + 18) * ctx.fontScale), w = W - 2 * E - (tag ? tw + 12 : 0);
    const lines = s => s.title.split(" ").reduce(([n, x], word) => { const c = (word.length + 1) * 15 * 0.48 * ctx.fontScale; return x + c > w + 8 ? [n + 1, c] : [n, x + c]; }, [1, 0])[0];   // lines of the title, word by word
    const meta = H >= 180 && !(ctx.size === "wide" && tag), pitch = s => lines(s) * 19.5 + (meta ? 23 : 0) + 12;
    // the head: 1 line of 17, and Refresh on the edge line.
    const head = Row(M.fillMaxWidth().padding({ start: E, end: E - 12, top: E - 8, bottom: 4 }), { verticalAlignment: mid }, say("Top 5", 17, Bold, K.ink, M.weight(1)),
      IconButton(M.size(40), { onClick: action("refresh") }, Icon("arrowClockwise", M.size(20), { tint: K.soft, contentDescription: "Refresh" })));
    // a row: its points on a tag of 1 width (the top one amber), the title whole, under it its comments; with no room for it, the tag and "points" under the title.
    const chip = (s, i) => Box(M.width(tw).height(24).background(i ? K.track : K.accent, RoundedCornerShape(10)), { contentAlignment: Alignment.Center },
      say(num(s.points), 13, Bold, i ? K.ink : K.onAccent, M, { fontFeatureSettings: "tnum" }));
    const row = (s, i) => Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.spacedBy(12), verticalAlignment: Alignment.Top },
      tag ? chip(s, i) : null,
      Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(6) }, say(s.title, 15, SemiBold, K.ink, M, { maxLines: 9 }),
        meta ? (tag ? say(talk(s), 15, Normal, K.soft) : Row(M, { horizontalArrangement: Arrangement.spacedBy(8), verticalAlignment: mid }, chip(s, i), say("points", 15, Normal, K.soft))) : null));
    const room = H - (bar ? E + 36 : 0) - (flat ? 16 : E), k = small ? 1 : Math.max(1, ...all.map((x, i) => i + 1).filter(n => fits(room, Math.max(...all.slice(0, n).map(pitch)), ctx) >= n));   // the most rows whose tallest fits
    const list = LazyColumn(M.weight(1).padding({ top: bar ? 0 : flat ? 8 : E, bottom: flat ? 8 : E - 8 }), itemsIndexed(all, { key: (i, s) => s.id }, (i, s) =>
      Column(M.fillParentMaxHeight(1 / k).clickable(openUrl(s.url)), i ? HorizontalDivider(M.padding({ horizontal: E }), { color: K.track }) : null,
        Box(M.weight(1).padding({ horizontal: E, top: k > 1 ? 0 : 4 }), { contentAlignment: k > 1 ? Alignment.CenterStart : Alignment.TopStart }, row(s, i)))));
    const wait = Box(M.weight(1).fillMaxWidth().padding({ horizontal: E }), { contentAlignment: Alignment.CenterStart }, say(ctx.loadError ? "No stories now" : "One moment", 15, SemiBold, K.soft));
    return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize(), bar || !all.length ? head : null, all.length ? list : wait));
  },
};

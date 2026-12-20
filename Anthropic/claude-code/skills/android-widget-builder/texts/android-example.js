// The request: "a list I can type things into and share links to"
// widget.json: "input": {"action": "add", "hint": "Add a note or a link", "sample": "Oat milk", "share": true}, "updates": []
const M = Modifier, GROUND = ColorProvider("#1757AC", "#11305A"), BOX = ColorProvider("#124486", "#26436A"), TINT = "#C4DCFF";
const isFull = s => s.items.length >= 100 || unescape(encodeURIComponent(JSON.stringify(s))).length > 60000; // UTF-8

widget = {
  initialState: { items: [], next: 1 },
  actions: {
    add(ctx, a) {
      if (isFull(ctx.state)) throw new Error("full");
      const url = a.text.split(" ").find(w => /^https:\/\//i.test(w)) ?? null, words = a.text.replace(url ?? "", "").trim() || url.slice(8);
      ctx.state.items = [{ id: ctx.state.next++, words, url }, ...ctx.state.items];
    },
    done(ctx, a) { ctx.state.items = ctx.state.items.filter(item => item.id !== a.id); },
  },
  render(ctx) {
    const items = ctx.state.items, full = isFull(ctx.state), high = ctx.height >= 280, flat = ctx.height < 160, E = ctx.width < 150 || ctx.height < 130 ? 16 : 20, k = Math.max(1, Math.floor((ctx.height - (flat ? 24 : 84)) / (48 * Math.min(ctx.fontScale, 1.3)))), middle = { verticalAlignment: Alignment.CenterVertically };
    const add = FilledIconButton({ onClick: action("add"), enabled: !full }, Icon("add", M.size(20), { bold: true, contentDescription: full ? "Full" : "Add" }));
    const count = Text(full ? "Full" : "Notes" + (ctx.width > 169 && items.length ? " · " + items.length : ""), M.weight(1), { fontSize: 17, fontWeight: FontWeight.Bold, letterSpacing: 0, maxLines: 1 });
    const row = (i, item) => Row(M.fillMaxWidth().fillParentMaxHeight(1 / k).clickable(openUrl(item.url)), middle,
      Box(M.size(32, 40).clickable(action("done", { id: item.id })), { contentAlignment: Alignment.CenterStart }, Icon("circle", M.size(20), { tint: TINT, contentDescription: "Done, " + (i + 1) + " of " + items.length })),
      Text(item.words, M.weight(1), { fontSize: 15, letterSpacing: 0, maxLines: item.url ? 1 : 2, overflow: TextOverflow.Ellipsis }));
    const body = items.length ? LazyColumn(M.weight(1), itemsIndexed(items, { key: (i, item) => item.id }, row))
      : Column(M.weight(1).fillMaxSize().background(BOX, RoundedCornerShape(16)).padding(12), { verticalArrangement: Arrangement.Center, horizontalAlignment: Alignment.CenterHorizontally },
        high ? Icon("checkCircleFilled", M.weight(1).fillMaxWidth(), { tint: TINT }) : null, Text("All clear", { fontSize: 15, letterSpacing: 0 }));
    return MaterialTheme({ colorScheme: { primary: TINT, onPrimary: "#11305A" } }, Surface({ color: GROUND },
      flat ? Row(M.padding({ horizontal: E, vertical: 12 }), { ...middle, horizontalArrangement: Arrangement.spacedBy(8) }, body, add) : Column(M.padding({ horizontal: E, top: 16, bottom: E }), Row(middle, count, add), body)));
  },
};

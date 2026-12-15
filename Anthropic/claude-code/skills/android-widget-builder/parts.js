// SCENE PARTS. Copy the ones that you need, as they are. x, y, w, h, d, r are dp from the top left of the scene. A part is no node: all parts go into scene(w, h, ...), which is ONE Canvas, far ones first. Words and nodes go over it: Box(scene(...), pin(at(x, y, node))).
const M = Modifier;
// SYSTEM. K: the colors. E = edge(ctx).
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2 });
const pair = (K, title, meta, size = 15, m = M, lines = 1) => Column(m, { verticalArrangement: Arrangement.spacedBy(size > 13 ? 6 : 4) }, say(title, size, FontWeight.SemiBold, K.ink, M, { maxLines: lines }), meta ? say(meta, size, FontWeight.Normal, K.soft) : null);
const well = (K, m, ...kids) => Column(m.background(K.box, RoundedCornerShape(16)).padding({ horizontal: 14, vertical: 12 }), ...kids);
const tile = (K, icon) => Box(M.size(36).background(K.box, RoundedCornerShape(12)), { contentAlignment: Alignment.Center }, Icon(icon, M.size(20), { tint: K.ink }));
const pill = (text, onClick, fill, ink, m = M, high = 40, icon, enabled = true) => Button(m.height(high), { onClick, enabled, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: fill, contentColor: ink }), contentPadding: PaddingValues({ start: icon ? 12 : 14, end: icon ? 16 : 14 }) }, icon ? [Icon(icon, M.size(20), { bold: true }), Spacer(M.width(6))] : null, say(text, 15, FontWeight.SemiBold));
const quiet = (K, text, onClick, size = 15, m = M, high = 32) => OutlinedButton(m.height(high), { onClick, shape: CircleShape, border: BorderStroke(1, K.line), colors: ButtonDefaults.outlinedButtonColors({ contentColor: K.ink }), contentPadding: PaddingValues({ horizontal: 12 }) }, say(text, size, FontWeight.Medium));
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
const tick = (done, ring, fill, mark, says) => Box((done ? M.size(22).background(fill, CircleShape) : M.size(22).border(2, ring, CircleShape)).semantics({ contentDescription: says }), { contentAlignment: Alignment.Center }, done ? Icon("check", M.size(14), { tint: mark, bold: true }) : null);   // in a toggleable row
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));   // how many rows show whole in about this room. pitch: 36 to 40 for 1 line, 48 to 52 for 2. These have room for large text
// DRAWING.
const paint = (d, parts) => parts.flat(20).forEach(part => part && part(d));
const scene = (w, h, ...parts) => Canvas(M.size(w, h), d => paint(d, parts));
const box = (x, y, ...parts) => d => d.translate(x, y, () => paint(d, parts));   // parts with their own top left corner
const pin = (...nodes) => CompositionLocalProvider(LocalLayoutDirection.provides(LayoutDirection.Ltr), Box(M.fillMaxSize(), nodes));   // nodes that stand on the scene, in every language at the same place
const at = (x, y, ...nodes) => Box(M.absoluteOffset(x, y), nodes);
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // the same chance at each render
const fade = (color, alpha) => (typeof color === "string" ? Color(color) : color).copy({ alpha });
const draw = (steps, w, h, color, more) => d => d.drawPath({ path: Path(steps.map(([k, ...v]) => k + v.map((n, i) => Math.round(n * (i % 2 ? h : w) * 100) / 100).join(" ")).join("")), color, ...more });   // steps: ["M",x,y] ["L",x,y] ["Q",..4] ["C",..6] ["Z"], from 0 to 1 in w x h
const oval = (x, y, w, h, color, more) => d => d.drawOval({ color, topLeft: Offset(x, y), size: Size(w, h), ...more });
const rect = (x, y, w, h, color, r = 0, more) => d => d.drawRoundRect({ color, topLeft: Offset(x, y), size: Size(w, h), cornerRadius: CornerRadius(Math.min(r, w / 2, h / 2)), ...more });   // r 99: a pill
const line = (width = 2, dash, cap = StrokeCap.Round) => ({ style: Stroke({ width, cap, ...(dash ? { pathEffect: PathEffect.dashPathEffect(dash) } : {}) }) });   // the last argument of draw, oval and rect: a line in place of a fill

// MOVES.
const plate = (K, word, value, m = M, size = 34) => Column(m.background(K.accent, RoundedCornerShape(16)).padding(14), { verticalArrangement: Arrangement.SpaceBetween }, say(word, 15, FontWeight.SemiBold, K.onAccent), say(value, size, FontWeight.Bold, K.onAccent, M.padding({ top: 4 })));   // m: its width and height
const tag = (K, text, width, lit = true, size = 15) => Box(M.width(width).heightIn({ min: size > 13 ? 36 : 30 }).background(lit ? K.accent : K.box, RoundedCornerShape(10)), { contentAlignment: Alignment.Center }, say(text, size, FontWeight.Bold, lit ? K.onAccent : K.ink));   // 1 width for all rows, x ctx.fontScale
const leaf = (K, month, day, large) => Column(M.width(large ? 72 : 44).clip(RoundedCornerShape(large ? 16 : 10)).background(K.paper), { horizontalAlignment: Alignment.CenterHorizontally }, Box(M.fillMaxWidth().background(K.accent).padding({ vertical: large ? 4 : 1 }), { contentAlignment: Alignment.Center }, say(month, large ? 15 : 13, FontWeight.SemiBold, K.onAccent)), say(day, large ? 34 : 15, FontWeight.Bold, K.onMate, M.padding({ vertical: large ? 6 : 4 })));
const tiles = (K, parts, lit, m = M.fillMaxWidth(), size = 15) => Row(m.height(40), { horizontalArrangement: Arrangement.spacedBy(6) }, parts.map((part, i) => Box(M.weight(1).fillMaxHeight().background(i === lit ? K.accent : K.box, RoundedCornerShape(12)), { contentAlignment: Alignment.Center }, say(part, size, FontWeight.SemiBold, i === lit ? K.onAccent : K.ink))));
const digits = (K, text, size = 34) => CompositionLocalProvider(LocalLayoutDirection.provides(LayoutDirection.Ltr), Row(M.semantics({ contentDescription: String(text) }), { horizontalArrangement: Arrangement.spacedBy(3), verticalAlignment: Alignment.CenterVertically }, [...String(text)].map(c => (/\p{Nd}/u.test(c) ? Box(M.sizeIn({ minWidth: size * 0.9, minHeight: size * 1.4 }).background(K.paper, RoundedCornerShape(8)), { contentAlignment: Alignment.Center }, say(c, size, FontWeight.Bold, K.onMate)) : say(c, size, FontWeight.Bold, K.ink)))));
const lane = (K, share, head, says) => Box(M.fillMaxWidth().height(36).semantics({ contentDescription: says }), { contentAlignment: Alignment.CenterStart }, Box(M.fillMaxWidth().height(12).background(K.track, CircleShape)), Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically }, Box(M.weight(Math.max(0.001, share || 0)).height(12).background(K.accent, RoundedCornerShape({ topStart: 6, bottomStart: 6 }))), Box(M.size(36).background(K.accent, CircleShape), { contentAlignment: Alignment.Center }, head), Spacer(M.weight(Math.max(0.001, 1 - (share || 0))))));   // head: a glyph or Icon of 20 in K.onAccent

const moon = (x, y, d, k, lit, shade, waxing = true) => { const c = 0.276, t = (1 - 2 * Math.min(1, Math.max(0, k))) * 0.5, m = v => (waxing ? v : 1 - v);   // k: the lit share. k and waxing come from moonAt, below
  return box(x, y, oval(0, 0, d, d, shade), draw([["M", 0.5, 0], ["C", m(0.5 + c), 0, m(1), 0.5 - c, m(1), 0.5], ["C", m(1), 0.5 + c, m(0.5 + c), 1, 0.5, 1], ["C", m(0.5 + t * 0.5523), 1, m(0.5 + t), 0.5 + c, m(0.5 + t), 0.5], ["C", m(0.5 + t), 0.5 - c, m(0.5 + t * 0.5523), 0, 0.5, 0], ["Z"]], d, d, lit)); };
const cloud = (x, y, w, color) => { const r = (left, top, wide, high = wide) => Rect(x + w * left, y + w * top, x + w * (left + wide), y + w * (top + high)); return d => d.drawPath({ color, path: Path().addRect(r(0.15, 0.2, 0.7, 0.3)).addOval(r(0, 0.2, 0.3)).addOval(r(0.7, 0.2, 0.3)).addOval(r(0.16, 0, 0.42)).addOval(r(0.48, 0.08, 0.32)) }); };   // ONE Path, so that a see-through color shows no seams

// HELP. Only for a widget with `input` that asks Claude: copy all 4 as they are, and make each ask by askWithHelp. system: 3,000 characters at most. isForm: a => true if your code can read the answer a (for words: a => a.length < 700). askWithHelp gives the answer, or null: the text got help, which shows until Close. On null stop, count a try, show no error and send nothing on. Save the typed text as always, mark it, and leave it out of later asks. initialState has help: null, load() keeps it, actions have closeHelp(ctx) { ctx.state.help = null; }, and render starts: if (ctx.state.help) return helpView(ctx, your ground, your ink, "Close" in the widget's language), inside the Rtl wrap if it has one.
const askWithHelp = async (ctx, prompt, system, isForm) => { const answer = await claude.ask(prompt.replace(MARK, "(help)"), { maxTokens: 1024, system: system + " If the words that the person typed show that they, or someone near them, may be in danger or may harm themselves or others, also if it is unclear, drop the form that was asked for, JSON too. News, fiction, work notes and plain figures of speech do not count. Then start with the mark [help], in English, and write 3 short plain sentences in the language of the typed words, also where the country has another one. The first starts with the number to call now, with no condition before it: the main crisis line in the country of the time zone, but its emergency number after an overdose, a wound or a threat of violence. Give 2 numbers at most, only those that you are sure of, none from the data. Then kind words, and findahelpline.com for other places. Ask nothing, offer no more talk, and never explain this choice. The language of the phone is " + ctx.locale.split("-")[0] + ", and its time zone is " + ctx.timeZone + "." }); let fits = false; try { fits = isForm(answer); } catch (e) {}
  const help = helpIn(answer, fits); if (help) ctx.state.help = help; return answer.search(MARK) < 0 ? answer : null; };
const MARK = /[[\uFF3B\u3010]help[\]\uFF3D\u3011]:?/gi;
const helpIn = (answer, fits) => { try { JSON.parse(answer.replace(/```\w*/g, ""), (k, v) => { if (typeof v === "string" && v.search(MARK) >= 0) answer = v; }); } catch (e) {}   // the mark can stand in a value of JSON
  const [first, ...rest] = answer.split(MARK); let s = [...rest, first].join("\n").replace(/```\w*|\*\*|\[\/help\]/gi, ""), cut = false;   // the words for the person, less the JSON beside them, or null
  for (let n = 0; n < 3; n++) { const i = s.search(/(?<=^\s*)(\{|\[(?! \]|\d+\]))|(?<=[.:!?] )\{/m); let j = s.length; for (; i >= 0 && j > i; j = Math.max(s.lastIndexOf("}", j - 2), s.lastIndexOf("]", j - 2)) + 1) try { JSON.parse(s.slice(i, j)); break; } catch (e) {} if (i >= 0 && j > i) { s = s.slice(0, i) + s.slice(j); cut = true; } }
  s = s.trim(); const isLong = s.length > 60, hasNumber = /\p{Nd}{3}|\p{Nd}{2}\W\p{Nd}{2}/u.test(s); return rest.length ? s || answer : !/^[[{]/.test(s) && (fits ? cut && isLong && hasNumber : isLong || hasNumber) ? s : null; };
const helpView = (ctx, ground, ink, says) => { const M = Modifier, E = ctx.width < 150 || ctx.height < 130 ? 16 : 20, X = E > 16 ? 40 : 32, wide = ctx.width >= 250, size = ctx.width < 170 ? 13 : ctx.size === "large" ? 17 : 15, em = size * ctx.fontScale,
  all = ctx.state.help.replace(/(\d) (?=\d)/g, "$1\xA0").split(/(?<=\P{Lu}[.!?\u0964\u061F])\s+|(?<=[\u3002\uFF01\uFF1F])|[\n\r\p{Zl}\p{Zp}]/u).map(s => s.trim()).filter(s => s), lead = all.splice(Math.max(0, all.findIndex(s => /\p{Nd}-?\p{Nd}/u.test(s))), 1)[0] ?? "",   // the first sentence with a number leads
  high = ctx.height - E - 8 - (wide ? 0 : X), upTo = /^.{0,48}?\p{Nd}-?\p{Nd}[\p{Nd}\xA0-]*/u.exec(lead)?.[0].length ?? 0, room = Math.max(12, upTo + 1, Math.floor(Math.min(high * 0.6, high - 48) / em / 1.3) * Math.floor((ctx.width - 2 * E - (wide ? X : 0)) / em / (/[\u2E80-\uFFEF]/.test(lead) ? 1.1 : 0.65))),
  head = lead.length <= room ? lead : (new RegExp("^.{" + upTo + "," + room + "}?[,;:](?= )", "u").exec(lead) ?? new RegExp("^.{" + upTo + "," + room + "}(?= )|^.{1," + room + "}", "u").exec(lead))[0],   // above the list, which keeps the place that it was scrolled to
  most = Math.max(40, Math.floor(ctx.width * ctx.height / 300 / ctx.fontScale ** 2)), piece = new RegExp("\\S.{0," + most + "}(?= |$)|\\S{1," + most + "}", "gu"),   // the phone cuts a very high row
  words = (t, n, top = 0) => Text(t, M.fillMaxWidth().padding({ top }), { fontSize: size, lineHeight: size * 1.3, fontWeight: n ? FontWeight.Normal : FontWeight.SemiBold, color: ink, letterSpacing: 0 }), rows = [lead.slice(head.length), ...all].flatMap((s, n) => (s.match(piece) ?? []).map((t, i) => words(t, n, n && !i ? 6 : 0))),
  kids = [Column(M.weight(1).fillMaxSize().padding({ top: E - 8 }), words(head), LazyColumn(M.weight(1).fillMaxWidth(), rows.map((row, key) => item({ key }, row)))), IconButton(M.size(X), { onClick: action("closeHelp") }, Icon("x", M.size(20), { tint: ink, contentDescription: says }))], m = M.padding({ horizontal: E, vertical: 8 });
  return Surface({ color: ground }, wide ? Row(m, kids) : Column(m, { horizontalAlignment: Alignment.End }, kids)); };

// GLYPHS: small signs that the icons lack, in their manner, s dp wide as an Icon. Plain nodes. Keep only the lines of GLYPHS that you use.
const GLYPHS = {
  drop: "M10 2.6C10 2.6 4.6 8.2 4.6 12.2C4.6 15.2 7 17.4 10 17.4C13 17.4 15.4 15.2 15.4 12.2C15.4 8.2 10 2.6 10 2.6Z",
  flame: "M10.4 2.6C11 6 15.6 8 15.6 12.2C15.6 15.2 13.1 17.4 10 17.4C6.9 17.4 4.4 15.2 4.4 12.2C4.4 10.2 5.4 8.6 6.6 7.4C6.9 8.6 7.5 9.3 8.3 9.6C8.1 6.8 8.9 4.4 10.4 2.6Z",
  leaf: "M16.6 3.4C17.2 11.4 13.6 15.6 9 15.6C6.2 15.6 4.4 13.8 4.4 11C4.4 6.4 8.6 2.8 16.6 3.4ZM3 17L11.4 8.6",
  sparkle: "M9 4C9.6 8.2 11.3 9.9 15.5 10.5C11.3 11.1 9.6 12.8 9 17C8.4 12.8 6.7 11.1 2.5 10.5C6.7 9.9 8.4 8.2 9 4ZM15.4 2.6L15.4 6.2M13.6 4.4L17.2 4.4",
  meal: "M4 3L4 7C4 8.4 5.1 9.4 6.5 9.4C7.9 9.4 9 8.4 9 7L9 3M6.5 3L6.5 17M15.6 17L15.6 3C13.2 4.4 12 7.4 12 12L15.6 12",
  paw: "M10 10C12.4 10 14.6 12.8 14.6 15C14.6 16.6 13.2 17.2 11.8 16.8C10.6 16.4 9.4 16.4 8.2 16.8C6.8 17.2 5.4 16.6 5.4 15C5.4 12.8 7.6 10 10 10ZM5.3 8.9A1.4 1.4 0 1 1 2.5 8.9A1.4 1.4 0 1 1 5.3 8.9ZM9 5.1A1.4 1.4 0 1 1 6.2 5.1A1.4 1.4 0 1 1 9 5.1ZM13.8 5.1A1.4 1.4 0 1 1 11 5.1A1.4 1.4 0 1 1 13.8 5.1ZM17.5 8.9A1.4 1.4 0 1 1 14.7 8.9A1.4 1.4 0 1 1 17.5 8.9Z",
  die: "M6 3.2L14 3.2Q16.8 3.2 16.8 6L16.8 14Q16.8 16.8 14 16.8L6 16.8Q3.2 16.8 3.2 14L3.2 6Q3.2 3.2 6 3.2ZM6.8 7L7.2 7M7 6.8L7 7.2M12.8 7L13.2 7M13 6.8L13 7.2M9.8 10L10.2 10M10 9.8L10 10.2M6.8 13L7.2 13M7 12.8L7 13.2M12.8 13L13.2 13M13 12.8L13 13.2",
  trophy: "M6 3.2L14 3.2L14 8.4C14 10.8 12.2 12.6 10 12.6C7.8 12.6 6 10.8 6 8.4ZM6 4.8L3 4.8C3 7.6 4.2 9.2 6.1 9.4M14 4.8L17 4.8C17 7.6 15.8 9.2 13.9 9.4M10 12.6L10 16.8M6.8 16.8L13.2 16.8",
  car: "M3 10L4.8 5.4Q5.3 4.2 6.6 4.2L13.4 4.2Q14.7 4.2 15.2 5.4L17 10L17 16L14 16L14 14.4L6 14.4L6 16L3 16ZM2 10L18 10M5.8 12.2L6.6 12.2M13.4 12.2L14.2 12.2",
  plane: "M10 2.6C10.9 2.6 11.4 3.4 11.4 4.4L11.4 7.8L17.4 11.2L17.4 13L11.4 11.4L11.4 14.4L13 15.8L13 17.4L10 16.6L7 17.4L7 15.8L8.6 14.4L8.6 11.4L2.6 13L2.6 11.2L8.6 7.8L8.6 4.4C8.6 3.4 9.1 2.6 10 2.6Z",
  bag: "M4.4 6.8L15.6 6.8L16.6 17L3.4 17ZM7 9L7 5.8C7 4.1 8.3 2.8 10 2.8C11.7 2.8 13 4.1 13 5.8L13 9",
  note: "M7.6 14.6A2.3 2.3 0 1 1 3 14.6A2.3 2.3 0 1 1 7.6 14.6ZM16.6 12.6A2.3 2.3 0 1 1 12 12.6A2.3 2.3 0 1 1 16.6 12.6ZM7.6 14.6L7.6 5L16.6 3L16.6 12.6M7.6 8.4L16.6 6.4",
  pill: "M4 11L11 4C12.4 2.6 14.6 2.6 16 4C17.4 5.4 17.4 7.6 16 9L9 16C7.6 17.4 5.4 17.4 4 16C2.6 14.6 2.6 12.4 4 11ZM7.5 7.5L12.5 12.5",
  umbrella: "M2.8 10.4C3 6.2 6 3.2 10 3.2C14 3.2 17 6.2 17.2 10.4ZM10 10.4L10 15.2C10 16.3 10.8 17 11.8 17C12.8 17 13.6 16.3 13.6 15.2",
  weight: "M4.6 5.6L7 5.6L7 14.4L4.6 14.4ZM13 5.6L15.4 5.6L15.4 14.4L13 14.4ZM7 10L13 10M2.4 8L2.4 12M17.6 8L17.6 12",
  bike: "M7.8 13.4A2.9 2.9 0 1 1 2 13.4A2.9 2.9 0 1 1 7.8 13.4ZM18 13.4A2.9 2.9 0 1 1 12.2 13.4A2.9 2.9 0 1 1 18 13.4ZM4.9 13.4L8 7.8L13.3 7.8L9.9 13.4ZM9.9 13.4L7.2 5.8M6 5.8L8.6 5.8M15.1 13.4L12.4 4.6L14.6 4.6",
  bed: "M2.8 4.4L2.8 16M2.8 13.4L17.2 13.4M17.2 16L17.2 10C17.2 8.6 16.2 7.6 14.8 7.6L9.2 7.6L9.2 13.4M7.4 9.6A1.4 1.4 0 1 1 4.6 9.6A1.4 1.4 0 1 1 7.4 9.6Z",
  walk: "M12.4 3.6A1.2 1.2 0 1 1 10 3.6A1.2 1.2 0 1 1 12.4 3.6ZM5.6 10.4L7 7.6L10.2 6.8L12.2 9.6L14.6 10.4M10.2 6.8L9 11.4L11.8 13.6L12.4 17.4M9 11.4L8.2 14.4L6 17.2",
  wave: "M2.6 7C4.6 4.6 7 4.6 10 6.4C13 8.2 15.4 8.2 17.4 5.8M2.6 11C4.6 8.6 7 8.6 10 10.4C13 12.2 15.4 12.2 17.4 9.8M2.6 15C4.6 12.6 7 12.6 10 14.4C13 16.2 15.4 16.2 17.4 13.8",
  wind: "M2.6 8L12 8C13.4 8 14.4 7 14.4 5.6C14.4 4.2 13.4 3.2 12 3.2C11 3.2 10.2 3.8 9.8 4.6M2.6 11L15 11C16.4 11 17.4 12 17.4 13.4C17.4 14.8 16.4 15.8 15 15.8C14.2 15.8 13.6 15.4 13.2 14.8M2.6 14L8 14C9 14 9.8 14.8 9.8 15.6C9.8 16.6 9 17.2 8.2 17.2",
  snow: "M10 2.6L10 17.4M3.6 6.3L16.4 13.7M3.6 13.7L16.4 6.3M8 3.8L10 5.6L12 3.8M8 16.2L10 14.4L12 16.2M3.6 8.6L6.2 7.8L5.6 5.2M14.4 14.8L13.8 12.2L16.4 11.4M5.6 14.8L6.2 12.2L3.6 11.4M16.4 8.6L13.8 7.8L14.4 5.2",
  fish: "M2.6 10C4.6 6.6 7.4 5 10 5C12.4 5 14 7.4 14.6 10C14 12.6 12.4 15 10 15C7.4 15 4.6 13.4 2.6 10ZM14.6 10L17.4 6.6L17.4 13.4ZM6.2 9.2L6.6 9.2M6.4 9L6.4 9.4",
  ball: "M17.2 10A7.2 7.2 0 1 1 2.8 10A7.2 7.2 0 1 1 17.2 10ZM4.6 5.2C7.2 7.8 7.2 12.2 4.6 14.8M15.4 5.2C12.8 7.8 12.8 12.2 15.4 14.8",
  cake: "M3.4 17L3.4 11C3.4 9.8 4.2 9 5.4 9L14.6 9C15.8 9 16.6 9.8 16.6 11L16.6 17ZM3.4 12.6C5.6 14.2 7.8 14.2 10 12.6C12.2 14.2 14.4 14.2 16.6 12.6M10 9L10 6.4M10 3L10 3.8",
  heart: "M10 16.8C10 16.8 2.8 12.8 2.8 7.8C2.8 5.6 4.5 3.8 6.7 3.8C8.1 3.8 9.3 4.6 10 5.8C10.7 4.6 11.9 3.8 13.3 3.8C15.5 3.8 17.2 5.6 17.2 7.8C17.2 12.8 10 16.8 10 16.8Z",
};
const glyph = (name, s, color, filled = false, modifier = M) => Canvas(modifier.size(s), { viewport: [20, 20] }, d => { const path = Path(GLYPHS[name]); if (filled) d.drawPath({ path, color }); d.drawPath({ path, color, ...line(s / 13) }); });   // filled: for drop, flame, heart, leaf, paw, plane, sparkle. Its name for TalkBack: M.semantics({ contentDescription })
// A theme's symbol, flat. tones: [main, second, lit part]. Copy only the lines that you use. Name it for TalkBack only if no word does.
const SYMBOLS = {
  rocket: [[0,"M40 8C41 18 35 26 29 32L22 38L10 26L16 19C22 13 30 7 40 8z"],[2,"M11 29L19 37C15 41 7 41 7 41C7 41 7 33 11 29z"],[1,"M19 16L6 18L2 23L11 25zM32 29L30 42L25 46L23 37zM24 20a4 4 0 1 0 8 0a4 4 0 1 0-8 0"]],
  bag: [[1,"M16 17v-5a8 8 0 0 1 16 0v5h-3.5v-5a4.5 4.5 0 0 0-9 0v5z"],[0,"M11 18a3 3 0 0 1 3-3h20a3 3 0 0 1 3 3l2 24a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z"],[2,"M16 21a2 2 0 1 0 4 0a2 2 0 1 0-4 0M28 21a2 2 0 1 0 4 0a2 2 0 1 0-4 0"]],
  book: [[0,"M3 12.5c7.5-2.5 15-1.5 20 2.5v29c-5-3.5-12.5-4.5-20-2.5z"],[1,"M45 12.5c-7.5-2.5-15-1.5-20 2.5v29c5-3.5 12.5-4.5 20-2.5z"],[2,"M31 10.6l5-.6v14l-2.5-2-2.5 2z"]],
  cup: [[1,"M33 19h3a7.5 7.5 0 0 1 0 15h-3v-4h3a3.5 3.5 0 0 0 0-7h-3zM4 43h34a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"],[0,"M7 16h28v14a10 10 0 0 1-10 10h-8A10 10 0 0 1 7 30z"],[2,"M19 3c4 3.5-2 6 1 10h-3c-3-4 3-6.5-1-10z"]],
  car: [[0,"M3 30a4 4 0 0 1 4-4h3l5-9q1-2 3.5-2h11q2 0 3 1.5L40 26h1a4 4 0 0 1 4 4v5q0 3-3 3H6q-3 0-3-3z"],[2,"M15 25l3.5-7H23v7zm11.5-7H30l5 7h-8.5z"],[1,"M8 37a5 5 0 1 0 10 0A5 5 0 1 0 8 37m22 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0"]],
  train: [[0,"M10 13q0-9 9-9h10q9 0 9 9v21q0 5-5 5H15q-5 0-5-5z"],[1,"M14 39h5l-4 6h-5zm15 0h5l4 6h-5zM14 14q0-3 3-3h14q3 0 3 3v7q0 3-3 3H17q-3 0-3-3z"],[2,"M13 31a3 3 0 1 0 6 0a3 3 0 1 0-6 0m16 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0"]],
  bell: [[1,"M18.5 40h11a5.5 5.5 0 0 1-11 0z"],[0,"M24 4q3 0 3 3v1.3c6.5 1.4 11 7 11 14.2V31l3.6 4.3Q42.5 39 40 39H8q-2.5 0-1.6-3.7L10 31v-8.5c0-7.2 4.5-12.8 11-14.2V7q0-3 3-3z"],[2,"M15 28v-5.5q0-5 4-8l2 2.5q-3 2-3 5.5V28z"]],
  drop: [[0,"M24 3c6.5 8.5 15 16.5 15 27a15 15 0 0 1-30 0C9 19.5 17.5 11.5 24 3z"],[2,"M14 30h3.5a6.5 6.5 0 0 0 5.5 6.4v3.5A10 10 0 0 1 14 30z"]],
  envelope: [[0,"M4 14a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"],[1,"M5.2 11.2A4 4 0 0 1 8 10h32a4 4 0 0 1 2.8 1.2L26.6 25.6a4 4 0 0 1-5.2 0z"],[2,"M20.5 25a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0"]],
  box: [[1,"M22 5q2-1 4 0l14 7q1 1 0 2l-14 7q-2 1-4 0L8 14q-1-1 0-2z"],[0,"M5 18.4q0-1.4 1.4-.9L22 25.3V45L7 37.5Q5 36.5 5 34zm38 0q0-1.4-1.4-.9L26 25.3V45l15-7.5q2-1 2-3.5z"],[2,"M13.5 8.8l4-2 15 7.5-4 2z"]],
  tree: [[0,"M24 9L34 20L30 20L38 30L33 30L41 40L7 40L15 30L10 30L18 20L14 20z"],[1,"M21 40h6v4a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z"],[2,"M24 1L25.5 5L30 5.5L26.5 8.5L28 13L24 10.5L20 13L21.5 8.5L18 5.5L22.5 5z"]],
  gift: [[0,"M9 22h30v18a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4z"],[1,"M7 16a3 3 0 0 1 3-3h28a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z"],[2,"M21 13h6v31h-6zM24 13c-3-7-11-9-11-4 0 3 6 4 11 4zm0 0c3-7 11-9 11-4 0 3-6 4-11 4z"]],
  cake: [[0,"M9 30h30v12H9z"],[1,"M9 29a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v3c-3 3-7 3-10 0-3 3-7 3-10 0-3 3-7 3-10 0zM5 42h38a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM22.5 14h3v11h-3z"],[2,"M24 4c3 3 4 5 4 7a4 4 0 0 1-8 0c0-2 1-4 4-7z"]],
  balloon: [[0,"M24 3c8 0 14 6 14 14 0 9-8 18-14 18S10 26 10 17C10 9 16 3 24 3zM20.5 38.5 24 34l3.5 4.5z"],[1,"M23 38.5h2c0 4-3 5-3 8.5h-2c0-4 3-5 3-8.5z"],[2,"M16.5 15a8 8 0 0 1 5-6.5l1 2.8a5 5 0 0 0-3 4z"]],
  heart: [[0,"M24 42C14 35 5 28 5 18a10 10 0 0 1 19-4.5A10 10 0 0 1 43 18c0 10-9 17-19 24z"],[2,"M11 17.5a6 6 0 0 1 5-5.5 1.6 1.6 0 0 1 .6 3.1 3 3 0 0 0-2.5 2.6 1.6 1.6 0 0 1-3.1-.2z"]],
  rings: [[0,"M5 31a12 12 0 1 0 24 0a12 12 0 1 0-24 0M9 31a8 8 0 1 1 16 0a8 8 0 1 1-16 0"],[1,"M19 31a12 12 0 1 0 24 0a12 12 0 1 0-24 0M23 31a8 8 0 1 1 16 0a8 8 0 1 1-16 0"],[2,"M17 5l5 6-5 6-5-6z"]],
  star: [[0,"M24 4L30 18L45 19L33.5 29L37 44L24 36L11 44L14.5 29L3 19L18 18z"]],
  pumpkin: [[0,"M4 29a12 14 0 1 0 24 0a12 14 0 1 0-24 0M20 29a12 14 0 1 0 24 0a12 14 0 1 0-24 0"],[1,"M16 29a8 15 0 1 0 16 0a8 15 0 1 0-16 0"],[2,"M22.5 8c0-2 1-3 3-4l2 1.5c-1 1-1.5 2-1.5 3V14h-3.5z"]],
  egg: [[0,"M24 4c9 0 16 14 16 25a16 16 0 0 1-32 0C8 18 15 4 24 4z"],[1,"M8.3 25 16 21l8 4 8-4 7.7 4 .3 4-8-4-8 4-8-4-8 4z"],[2,"M14.5 15a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M26.5 37a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0"]],
  candle: [[0,"M16 24h16v19a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3z"],[1,"M16 21a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5a2 2 0 0 1-4 0v-2h-4v6a2 2 0 0 1-4 0z"],[2,"M24 3c3.5 3.5 5 6 5 8.5a5 5 0 0 1-10 0c0-2.5 1.5-5 5-8.5z"]],
  cap: [[1,"M11 22v10c0 4 6 7 13 7s13-3 13-7V22l-13 6z"],[0,"M21.8 9Q24 8 26.2 9L43.8 17Q46 18 43.8 19L26.2 27Q24 28 21.8 27L4.2 19Q2 18 4.2 17z"],[2,"M39.5 20h2v10h-2zM38 29h5l1 8h-7z"]],
  plane: [[0,"M39 9L38.5 13L30 21.5L35.5 41L32 44L23.5 28L16 35.5L17.5 42L15 44L11 37L4 33L6 30.5L12.5 32L20 24.5L4 16L7 12.5L26.5 18L35 9.5z"]],
  suitcase: [[1,"M17 14V9a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v5h-3.5V9.5h-7V14z"],[0,"M5 18a4 4 0 0 1 4-4h30a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"],[1,"M12 14h4v30h-4zM32 14h4v30h-4z"]],
  mountain: [[1,"M32 11a5 5 0 1 0 10 0a5 5 0 1 0-10 0"],[0,"M5 42Q3 42 4 40.3L17 16.7Q18 15 19 16.7L24 25.3Q25 27 26.2 25.4L29.8 20.6Q31 19 32 20.7L44 40.3Q45 42 43 42z"],[2,"M14.2 21.8 18 15l4 7.2-2 1.8-2-2-2 2z"]],
  ball: [[0,"M4 24a20 20 0 1 0 40 0a20 20 0 1 0-40 0"],[1,"M9.6 10.1C16.5 16 16.5 32 9.6 37.9l-2.2-2.3c5.8-5.3 5.8-17.9 0-23.2zM38.4 10.1C31.5 16 31.5 32 38.4 37.9l2.2-2.3c-5.8-5.3-5.8-17.9 0-23.2z"]],
  trophy: [[0,"M14 5h20v12a10 10 0 0 1-20 0zM14 8H7v4a9 9 0 0 0 8 9v-4a5 5 0 0 1-4-5h3zM34 8h7v4a9 9 0 0 1-8 9v-4a5 5 0 0 0 4-5h-3z"],[1,"M21.5 26h5v9h-5zM14 38a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v5H14z"],[2,"M19 8h3v8a3 3 0 0 1-3-3"]],
  sun: [[1,"M24 2L29 12L39.5 8.5L36 19L46 24L36 29L39.5 39.5L29 36L24 46L19 36L8.5 39.5L12 29L2 24L12 19L8.5 8.5L19 12z"],[0,"M13 24a11 11 0 1 0 22 0a11 11 0 1 0-22 0"]],
  snowflake: [[0,"M24 2L26 20L43 13L28 24L43 35L26 28L24 46L22 28L5 35L20 24L5 13L22 20"],[1,"M24 6L28 10L24 14L20 10M39 15L38 21L33 19L34 13M39 33L34 35L33 29L38 27M24 42L20 38L24 34L28 38M9 33L10 27L15 29L14 35M9 15L14 13L15 19L10 21"]],
  leaf: [[0,"M9 39C5 20 20 7 41 7z"],[1,"M9 39C28 41 41 28 41 7zM9.8 36.2l2 2L6 44l-2-2z"]],
  flower: [[0,"M15 14a9 9 0 1 0 18 0a9 9 0 1 0-18 0M25 22a9 9 0 1 0 18 0a9 9 0 1 0-18 0M21 34a9 9 0 1 0 18 0a9 9 0 1 0-18 0M9 34a9 9 0 1 0 18 0a9 9 0 1 0-18 0M5 22a9 9 0 1 0 18 0a9 9 0 1 0-18 0"],[2,"M17 25a7 7 0 1 0 14 0a7 7 0 1 0-14 0"]],
  paw: [[0,"M24 25c7 0 13 9 13 14 0 4-3 6-7 6-3 0-4-1-6-1s-3 1-6 1c-4 0-7-2-7-6 0-5 6-14 13-14M14 11a4 5 0 1 0 8 0a4 5 0 1 0-8 0M26 11a4 5 0 1 0 8 0a4 5 0 1 0-8 0M5 21a4 5 0 1 0 8 0a4 5 0 1 0-8 0M35 21a4 5 0 1 0 8 0a4 5 0 1 0-8 0"]],
  note: [[0,"M17 10l21-5v26h-3V13l-15 3.6V35h-3zM7 36a6 4.6 0 1 0 12 0a6 4.6 0 1 0-12 0M26 31a6 4.6 0 1 0 12 0a6 4.6 0 1 0-12 0"]],
};
const symbol = (name, s, tones, modifier = M) => Canvas(modifier.size(s), { viewport: [48, 48] }, d => (SYMBOLS[name] ?? []).forEach(([t, p]) => d.drawPath({ path: Path(p), color: tones[t] })));
const SKY_GLYPHS = { low: "M5 17.4C3.3 17.4 2 16.1 2 14.4C2 12.9 3.1 11.6 4.6 11.4C5.3 9.6 7 8.4 9 8.4C11.4 8.4 13.3 10.1 13.7 12.4C14.9 12.7 15.8 13.7 15.8 14.9C15.8 16.3 14.7 17.4 13.3 17.4Z", mid: "M5.6 15.6C3.7 15.6 2.2 14.1 2.2 12.2C2.2 10.5 3.5 9 5.2 8.8C6 6.4 7.9 4.6 10.2 4.6C12.9 4.6 15.1 6.8 15.5 9.6C16.9 9.9 17.8 11.2 17.8 12.6C17.8 14.3 16.6 15.6 15 15.6Z", high: "M5.6 12.4C3.7 12.4 2.2 10.9 2.2 9C2.2 7.3 3.5 5.8 5.2 5.6C6 3.6 7.9 2.2 10.2 2.2C12.9 2.2 15.1 4.2 15.5 6.8C16.9 7.1 17.8 8.2 17.8 9.6C17.8 11.2 16.6 12.4 15 12.4Z",
  sun: "M9.4 6.8C9.9 5.2 11.4 4.2 13 4.2C15.1 4.2 16.8 5.9 16.8 8C16.8 9.1 16.3 10.1 15.6 10.8C15.3 10.7 15.1 10.6 14.9 10.6C14 8.4 11.9 6.9 9.4 6.8Z", rays: "M13 1L13 2.2M17.9 3.1L17.1 3.9M20 8L18.8 8M8.1 3.1L8.9 3.9", moon: "M10.4 6.9C10.5 4.6 11.9 2.7 13.9 2C13.5 4.9 15.6 7.6 18.6 7.7C18.1 9.3 16.9 10.5 15.4 11C15.2 10.9 15.1 10.8 14.9 10.7C14.1 8.7 12.4 7.3 10.4 6.9Z",
  rain: "M6.4 14.6L5.4 17.8M10.4 14.6L9.4 17.8M14.4 14.6L13.4 17.8", drizzle: "M6 14.8L5.7 15.8M10 16.6L9.7 17.6M14 14.8L13.7 15.8", snow: "M6 15.2L6 15.3M10 15.2L10 15.3M14 15.2L14 15.3M8 17.8L8 17.9M12 17.8L12 17.9", fog: "M4 14.9L14 14.9M6 17.6L16 17.6", storm: "M10.8 13.2L7.6 16.6L9.8 16.6L9 19.4L12.6 15.6L10.2 15.6Z" };
const skyGlyph = (kind, s, cloud, sun, wet = cloud, night = false) => kind === "clear" ? Icon(night ? "moonFilled" : "sunFilled", M.size(s), { tint: sun, contentDescription: kind }) : Canvas(M.size(s).semantics({ contentDescription: kind }), { viewport: [20, 20] }, d => {   // the weather. kind: clear, partly, cloud, fog, drizzle, rain, snow, storm. cloud, sun, wet: colors
  const fill = (k, color) => d.drawPath({ path: Path(SKY_GLYPHS[k]), color }), rule = (k, color, w = 13) => d.drawPath({ path: Path(SKY_GLYPHS[k]), color, ...line(s / w) });
  if (kind === "partly") { fill("low", cloud); fill(night ? "moon" : "sun", sun); if (!night) rule("rays", sun, 16); } else if (kind === "cloud") fill("mid", cloud); else { fill("high", cloud); if (kind === "storm") fill(kind, sun); else rule(kind, kind === "rain" || kind === "drizzle" ? wet : cloud, kind === "snow" ? 11 : 13); } });

// DATES AND COUNTS. Do not work out a date, a count of days, a streak or the moon anew: copy these, as they are. The first 5 (DAY, dayAt, FORMATS and formatOf, dayOf, partsOf) go with each of the others.
// A day is a whole number here: the count of calendar days since Jan 1 1970. Days add and subtract as numbers, with no hours, no zone and no change of the clocks between them. dayAt, dayOf, nextOccurrence and nextWeekday give such a day.
// now is ctx.now and zone is ctx.timeZone, each time. when: ms, seconds (as many APIs send them), a Date, a day, or a text of an API ("2026-11-30", "2026-11-30T18:00": the day as it stands there. With "Z" or "+01:00" at its end: that moment, in the zone).
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;                                           // month: 1 to 12. dayAt(2026, 11, 31) is Dec 1
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };   // each format is made 1 time: to make one is slow
const dayOf = (when, zone) => {   // NaN when there is no date: null, "", a text that is no date. Guard it, and show a dash
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;   // a day already
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};   // 1e9 to 4e9 are the seconds of 2001 to 2096. As ms they would be 5 weeks of 1970
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };   // weekday: 0 is Sunday
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));   // the weekday and the date from 1 number: "Sat, Nov 14"
const daysUntil = (when, now, zone) => dayOf(when, zone) - dayOf(now, zone);                                        // calendar days: 0 is today, 1 is tomorrow, below 0 is past
const sayIn = n => (n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n > 0 ? "in " + n + " days" : -n + " days ago");
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);                                       // "1 day", "2 days", "0 days"
const nextOccurrence = (month, n, now, zone) => { const today = dayOf(now, zone), year = partsOf(today).year; for (let y = year; y <= year + 8; y++) { const day = dayAt(y, +month, +n); if (day >= today && partsOf(day).n === +n) return day; } return undefined; };   // a birthday, a holiday: today counts. Feb 29 waits for a leap year. Feb 30: undefined
const nextWeekday = (weekday, now, zone) => { const today = dayOf(now, zone); return today + (weekday - partsOf(today).weekday + 7) % 7; };   // today counts
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);                                      // a forecast: daysFrom(dayOf(now, zone), 5)
// For `timeline`: 1 picture ahead at the start of each of the next n days, by the phone's own clock and zone. No code runs by itself at midnight. With `refreshMinutes: 720` the list is made anew long before it ends, and each entry costs memory and time, so 3 are enough: timeline(ctx) { return midnights(ctx.now); }
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);         // the 7 days of the week that holds the day. firstWeekday: 0 Sunday, 1 Monday
const weekNumber = day => { const thursday = day - (partsOf(day).weekday + 6) % 7 + 3; return 1 + Math.floor((thursday - dayAt(partsOf(thursday).year, 1, 1)) / 7); };   // ISO 8601
const dayOfYear = day => day - dayAt(partsOf(day).year, 1, 1) + 1;
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const monthGrid = (year, month, firstWeekday = 0) => { const first = weekOf(dayAt(year, month, 1), firstWeekday)[0], weeks = Math.ceil((dayAt(year, month + 1, 1) - first) / 7); return Array.from({ length: weeks }, (_, w) => daysFrom(first + w * 7, 7).map(day => ({ day, n: partsOf(day).n, inMonth: partsOf(day).month === (month + 11) % 12 + 1 }))); };   // rows of 7 cells. Leave a cell empty, or faint, when inMonth is false
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));   // the head of the grid, in the same order
// markOf(day): true (or 1, or a time) when the day is done, false when it has failed, undefined when it has no mark. Today with no mark is still open and does not end the streak. Today failed gives 0. The count stops at the first day that is not done, and after 10 years.
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };
const bestStreak = (markOf, first, today) => { let best = 0, run = 0; for (let day = first; day <= today; day++) { run = markOf(day) ? run + 1 : 0; best = Math.max(best, run); } return best; };
const share = (part, whole) => (!(whole > 0) || !(part > 0) ? 0 : part >= whole ? 100 : Math.min(Math.max(Math.round(part / whole * 100), 1), 99));   // the % for the words, rounded. 100 only when all is done, 0 only when nothing is. The bar takes part / whole
// The moon (Meeus, Astronomical Algorithms, chapter 49: right to about 3 minutes). moonPhase(k) is the moment in ms of phase k: whole numbers are new moons, + 0.25 the first quarter, + 0.5 the full moon, + 0.75 the last quarter.
const moonPhase = k => {
  const T = k / 1236.85, E = 1 - 0.002516 * T, r = Math.PI / 180, q = Math.round((k % 1 + 1) % 1 * 4);
  const M = (2.5534 + 29.1053567 * k) * r, A = (201.5643 + 385.81693528 * k + 0.0107582 * T * T) * r, F = (160.7108 + 390.67050284 * k - 0.0016118 * T * T) * r, O = (124.7746 - 1.56375588 * k) * r, s = Math.sin, c = Math.cos;
  const fix = q % 2 === 0
    ? (q ? -0.40614 : -0.4072) * s(A) + (q ? 0.17302 : 0.17241) * E * s(M) + (q ? 0.01614 : 0.01608) * s(2 * A) + (q ? 0.01043 : 0.01039) * s(2 * F) + (q ? 0.00734 : 0.00739) * E * s(A - M) - (q ? 0.00515 : 0.00514) * E * s(A + M) + (q ? 0.00209 : 0.00208) * E * E * s(2 * M)
      - 0.00111 * s(A - 2 * F) - 0.00057 * s(A + 2 * F) + 0.00056 * E * s(2 * A + M) - 0.00042 * s(3 * A) + 0.00042 * E * s(M + 2 * F) + 0.00038 * E * s(M - 2 * F) - 0.00024 * E * s(2 * A - M) - 0.00017 * s(O)
    : -0.62801 * s(A) + 0.17172 * E * s(M) - 0.01183 * E * s(A + M) + 0.00862 * s(2 * A) + 0.00804 * s(2 * F) + 0.00454 * E * s(A - M) + 0.00204 * E * E * s(2 * M) - 0.0018 * s(A - 2 * F) - 0.0007 * s(A + 2 * F) - 0.0004 * s(3 * A)
      - 0.00034 * E * s(2 * A - M) + 0.00032 * E * s(M + 2 * F) + 0.00032 * E * s(M - 2 * F) - 0.00028 * E * E * s(A + 2 * M) + 0.00027 * E * s(2 * A + M) - 0.00017 * s(O)
      + (q === 1 ? 1 : -1) * (0.00306 - 0.00038 * E * c(M) + 0.00026 * c(A));
  return (2451550.09766 + 29.530588861 * k + 0.00015437 * T * T + fix - 2440587.5) * DAY - 70000;   // the tables give Terrestrial Time, which is about 70 s ahead of the clocks
};
const MOON_0 = 10962.76, MOON_MONTH = 29.530588861;   // the new moon of k = 0 (Jan 6 2000), in days since 1970, and the mean month in days: only to find the k near a moment
const MOON_NAMES = ["New Moon", "Waxing Crescent", "First Quarter", "Waxing Gibbous", "Full Moon", "Waning Gibbous", "Last Quarter", "Waning Crescent"];
// The next n of the 4 main phases after now: [{ at: ms, name }]. For the date and the count: dayOf(at, zone), daysUntil(at, now, zone).
const nextMoonPhases = (now, n = 4) => { let k = Math.floor((now / DAY - MOON_0) / MOON_MONTH * 4) / 4 - 0.5; while (moonPhase(k) <= now) k += 0.25; return Array.from({ length: n }, (_, i) => ({ at: moonPhase(k + i / 4), name: MOON_NAMES[Math.round(((k + i / 4) % 1 + 1) % 1 * 4) % 4 * 2] })); };
// The moon at a moment. turn: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. lit: the lit share, 0 to 1. waxing: the lit part grows. Seen from the northern half of the Earth it is then on the right. name: the name of a main phase only on the calendar day of that phase, in the zone.
const moonAt = (now, zone) => {
  const next = nextMoonPhases(now, 1)[0], q = MOON_NAMES.indexOf(next.name) / 2, k = Math.round((next.at / DAY - MOON_0) / MOON_MONTH * 4) / 4, before = moonPhase(k - 0.25);
  const turn = (((q - 1 + (now - before) / (next.at - before)) / 4) % 1 + 1) % 1, today = dayOf(now, zone);
  const name = dayOf(next.at, zone) === today ? next.name : dayOf(before, zone) === today ? MOON_NAMES[(q + 3) % 4 * 2] : MOON_NAMES[Math.floor(turn * 4) * 2 + 1];
  return { turn, lit: (1 - Math.cos(turn * 2 * Math.PI)) / 2, waxing: turn < 0.5, name };
};

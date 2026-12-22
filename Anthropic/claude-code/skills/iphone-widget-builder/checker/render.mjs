import { MARGINS, sameLayout, problems as layoutProblems, shift } from "../layout.mjs";
import { bool, dateOf, intervalOf, jsonText, obj, quote, str, unique, zoneOf } from "./values.mjs";
import { MAX_NODES } from "./kinds.mjs";
import { color, contrastProblems, faint, repaired, stronger } from "./contrast.mjs";
import { imageProblem } from "./host-fetch.mjs";
import { linkProblem, lint, ownLinkProblem, walk } from "./node.mjs";
import { asRoot } from "./styling.mjs";
import { DAY } from "./dates.mjs";
import { designFacts, designProblems } from "./design.mjs";
import { tightAfterTap } from "./principles.mjs";
import { invisibleButton, spokenProblems } from "./spoken.mjs";
import { tintedProblems } from "./tinted.mjs";
import { brokenLines, faintWords, marginOf } from "./broken.mjs";
import { SIZED, SLOW, SLOW_PAINTED, ZONE } from "./limits.mjs";
import { overList, ownSums, spillShows, stillClocks, stillDots, timerClocks, wordsAfterLive, wordsOn, wrongLines } from "./words.mjs";
import { isLive } from "./updates.mjs";
import * as painted from "./painted.mjs";
import { checkControl } from "./control.mjs";
import { checkLockScreen } from "./lock-screen.mjs";
import { Fault, onWords } from "./fault.mjs";
export const newLook = () => ({ taps: new Map, shown: {}, links: {}, texts: {} });
export function tapOf(node, actions) {
  const action = str(node.props.action);
  if (node.type !== "Button" && node.type !== "Toggle" || action === undefined || !actions.has(action))
    return;
  let args = node.props.args;
  const shown = args === undefined ? "" : jsonText(args);
  if (node.type === "Toggle")
    args = { ...obj(args) ?? {}, value: !(bool(node.props.isOn) ?? false) };
  return { action, args: args === undefined ? null : jsonText(args), shown };
}
export function render(v, state, label, tapped, before) {
  const look = newLook();
  for (const family of v.families)
    renderFamily(v, { state, family, label, look, tapped, before });
  for (const { family } of v.lockScreen)
    renderFamily(v, { state, family, label, look: newLook() });
  return look;
}
export function renderFamily(v, parts) {
  const drawing = new Drawing(v, parts), { family } = parts;
  try {
    drawing.check();
  } catch (error) {
    const id = error.message.startsWith("the pictures of this family") ? "heavy" : undefined;
    if (!id || !v.report.faults.some((fault) => fault.id === id && fault.families.includes(family)))
      drawing.fails(error.message, id);
  }
}

class Drawing {
  constructor(v, parts) {
    Object.assign(this, parts);
    this.v = v;
    this.size = v.sizeOf(this.family);
    this.isFirst = this.label === "";
  }
  check() {
    const { v } = this, { collect } = v.input;
    this.draw();
    this.checkTrees();
    this.tree = this.entries[0]?.tree;
    if (!this.tree)
      return;
    if (v.runtime.canvas)
      painted.checkCanvases(this);
    if (this.family === "control")
      return checkControl(this);
    if (v.lockScreen.includes(this.size))
      return checkLockScreen(this);
    this.checkContrast();
    this.styled = asRoot(this.tree, false);
    collect?.({ family: this.family, label: this.label, tree: this.tree, cog: false, size: this.size });
    this.layOutEachVersion();
    this.noteUnsure();
    if (v.input.pictures && this.isFirst && this.layout)
      for (const scheme of v.input.pictures.schemes)
        v.addPicture(this.styled, this.size, scheme);
    if (!v.runtime.canvas)
      this.checkFaintWords();
    this.checkMargins();
    this.checkDesign();
    this.checkSpoken();
    if (!this.layout)
      return;
    (this.look.layouts ??= {})[this.family] = this.layouts;
    this.addPageButtons();
    this.layouts.forEach((m, i) => {
      if (!v.linesOf.has(m))
        v.linesOf.set(m, { problems: layoutProblems(m), broken: undefined });
      this.checkLayout(m, i);
      this.checkBugs(m, i);
      if (i === 0 && v.input.pictures)
        this.keepForAuthor(m);
    });
    this.drawLaterEntries();
  }
  faultOf(kind, text, more) {
    return new Fault(kind, text, {
      families: [this.family],
      state: this.label,
      days: this.v.daysLater,
      isAfterTap: this.tapped !== undefined,
      ...more
    });
  }
  fails(text, id) {
    this.v.report.faults.push(this.faultOf("render", text, { id }));
  }
  noteBug({ id, amount, text, words, many, isMargin }, ios) {
    this.v.note(this.family + " broken " + id, amount, this.faultOf("broken", text, { id, words, many, isMargin }), ios);
  }
  get drawn() {
    return this.strong ??= stronger(this.styled);
  }
  layoutBefore(i) {
    return this.before?.layouts?.[this.family]?.[i];
  }
  draw() {
    const cpu = process.cpuUsage(), formats = this.v.runtime.formats();
    const { runtime } = this.v, slow = runtime.canvas ? SLOW_PAINTED : SLOW, onlyFirst = !this.isFirst && runtime.paintingMs > 1500;
    this.entries = this.only ? [this.only] : runtime.timeline(this.state, this.v.context(this.family), onlyFirst);
    const used = process.cpuUsage(cpu), ms = (used.user + used.system) / 1000 + this.v.runtime.sparedMs(formats);
    if (ms > slow && !this.v.report.faults.some((fault) => fault.id === "slow")) {
      this.fails(Math.round(ms) + " ms of work for one timeline. At most " + slow + ": make each Intl.DateTimeFormat and each list one time, at the top of the file, not in render() or in a loop, and give `timeline` fewer entries", "slow");
    }
  }
  checkTrees() {
    const { v, look, family } = this, { location, connector, hosts } = v.input;
    const problem = linkProblem(this.entries.map((e) => e.tree), location || !!connector, new Set(hosts));
    if (problem)
      this.fails(problem);
    const dead = ownLinkProblem(this.entries.map((e) => e.tree), v.input.code);
    if (dead)
      this.fails(dead);
    const picture = connector ? undefined : imageProblem(this.entries.map((e) => e.tree), new Set(hosts), v.runtime.sendsShortReads);
    if (picture)
      this.fails(picture);
    this.entries.forEach((entry, index) => {
      for (const p of lint(entry.tree, v.actions))
        this.fails(p);
      let hasRemote = false;
      if (connector)
        walk(entry.tree, (node) => {
          if (node.type === "Image" && str(node.props.url) !== undefined)
            hasRemote = true;
        });
      if (hasRemote)
        this.fails("a widget with a connector has no Image({ url }). Use Icon or initials");
      walk(entry.tree, (node) => {
        if (isLive(node))
          v.hasLive = true;
        if (index === 0 && node.type === "Link")
          look.links[family] = (look.links[family] ?? 0) + 1;
        if (index === 0 && node.type === "Text" && node.text !== undefined)
          (look.texts[family] ??= new Set).add(node.text);
        const tap = tapOf(node, v.actions);
        if (!tap)
          return;
        const { action, shown } = tap;
        (v.held[family] ??= new Set).add(action);
        const known = v.offers.get(action) ?? v.offers.set(action, []).get(action);
        if (index === 0 && known.length < 6 && !known.some((offer) => offer.args === tap.args))
          known.push({ args: tap.args, state: this.state });
        if (!look.taps.has(action))
          look.taps.set(action, tap);
        if (index === 0 && !(look.shown[family] ?? []).some((t) => t.action === action && t.shown === shown))
          (look.shown[family] ??= []).push(tap);
      });
    });
  }
  checkContrast() {
    const { v } = this;
    v.faintCount = Math.max(v.faintCount, faint(this.tree));
    for (const p of contrastProblems(this.tree))
      v.note("contrast " + p.scheme + " " + p.subject, p.amount, this.faultOf("contrast", p.text, { head: "contrast(" + p.scheme + " mode)" }));
  }
  layOutEachVersion() {
    const { v, styled } = this, { profiles, design } = v.input, { measured } = v;
    let nodes = 0;
    walk(this.tree, () => {
      nodes += 1;
    });
    const asText = profiles.length ? JSON.stringify(styled) : "", isOfClock = v.ahead && /"timerInterval":|"liveClock":|"style":"(?:timer|relative|offset)"/.test(asText);
    const key = this.key = profiles.length ? this.family + (isOfClock ? " at " + v.ahead : "") + " " + asText : "";
    const done = [];
    this.isFresh = !measured.has("0 " + key);
    this.layouts = nodes > MAX_NODES ? [] : profiles.map((profile, i) => {
      const m = measured.get(i + " " + key) ?? (i > 0 && !this.isFirst ? done[0] : undefined) ?? done.find((other, j) => sameLayout(other, profiles[j], profile)) ?? v.layOut(this.drawn, this.size, { profile });
      if (measured.size > 2000)
        measured.clear();
      measured.set(i + " " + key, m);
      done.push(m);
      return m;
    });
    this.layout = this.layouts[0];
  }
  noteUnsure(layout = this.layout) {
    const { v } = this;
    for (const op of layout?.paint ?? []) {
      if (op.op === "symbol" && !op.isPart)
        v.iconsDrawn.set(jsonText([op.name, op.look ?? null, op.fill !== undefined]), op);
      for (const letter of op.unsure ?? [])
        v.unsureLetters.add(letter);
    }
  }
  checkFaintWords() {
    const { v, layout } = this;
    if (!(v.input.design && layout && this.isFresh && (this.isFirst || (v.faintCost += 2 * layout.paint.length) <= 20000)))
      return;
    const again = new Map([[JSON.stringify(this.drawn), layout]]), { ios } = v.input.profiles[0];
    for (const scheme of ["light", "dark"]) {
      const seen = repaired(stronger(this.styled), scheme), like = JSON.stringify(seen);
      if (!again.has(like))
        again.set(like, v.layOut(seen, this.size));
      const found = faintWords(again.get(like), seen, scheme);
      const halves = found.filter((f) => f.isSplit), faintOnes = found.filter((f) => !f.isSplit);
      if (halves.length) {
        this.noteBug({
          id: "B12",
          amount: halves.length,
          text: "the rim of a shape runs behind " + halves.slice(0, 3).map((f) => f.isSymbol ? f.text : quote(f.text)).join(", ") + " in " + scheme + " mode, so the words or the icon lie half on it. Words and icons stand on calm ground: move them, or the shape, or give them a panel with a `background`"
        }, ios);
      }
      if (faintOnes.length) {
        this.noteBug({
          id: "B11",
          amount: faintOnes[0].share,
          text: faintOnes.slice(0, 3).map((f) => quote(f.text)).join(", ") + " cannot be read in " + scheme + " mode on what lies under " + (faintOnes.length > 1 ? "them" : "it") + ": a shape of nearly the same tone. Move the words onto calm ground (the open sky, a panel with a `background`), or change the tone of the words or of the shape"
        }, ios);
      }
    }
  }
  checkMargins() {
    const { v, layout, styled, size } = this;
    if (!layout || !this.isFresh)
      return;
    const { ios } = v.input.profiles[0], textAt = (path) => layout.paint.find((op) => op.op === "text" && op.path === path), wordsOf = (op) => op.lines.map((line) => line.text).join(" ");
    const whole = new Set(layout.paint.filter((op) => op.op === "text" && !op.truncated && !op.split).map((op) => op.path));
    const narrow = v.layOut(this.drawn, size, { size: [size.width * (1 - MARGINS[0]), size.height] });
    const live = [];
    (function find(node, at) {
      if (node.type === "Text" && (dateOf(node.props?.date) !== undefined || intervalOf(node.props?.timerInterval) || zoneOf(node.props?.liveClock)))
        live.push(at.split(".").slice(0, -1).join("."));
      (node.children ?? []).forEach((child, i) => find(child, at + "." + i));
    })(styled, "0");
    const cutThere = narrow.paint.filter((op) => op.op === "text" && (op.truncated || op.split) && whole.has(op.path) && !live.some((stack) => String(op.path).startsWith(stack + ".")));
    const tight = [
      ...new Set(cutThere.map((op) => textAt(op.path)).filter((op) => op && !v.replyTexts.isFromConnector(op) && !(op.near && (op.lines.length > 1 || marginOf(wordsOf(op), v.input.code)))).map(wordsOf))
    ];
    if (tight.length) {
      const rest = " by less than " + MARGINS[0] * 100 + "% of the widget's width. On the iPhone the letters can be a little wider than here, so the end can be cut there. Leave room: fewer or shorter parts in that row, smaller type, one more line, or `minScale`";
      this.noteBug({
        id: "B15",
        amount: tight.length,
        isMargin: true,
        ...onWords(tight.slice(0, 3).map((s) => quote(s, 30)), tight.length, "fits" + rest, "fit" + rest)
      }, ios);
    }
    const hero = Math.max(...layout.paint.map((op) => op.op === "text" ? op.full : 0));
    const low = unique(overList(styled).map(textAt).filter((op) => op?.isLow && !v.replyTexts.isFromConnector(op) && (op.truncated || op.full === hero && op.font.size <= 0.75 * hero)).map(wordsOf));
    if (low.length) {
      const rest = " over a List, which takes all the height that it can: a text there gets 1 line, and with `minScale` its smallest size. Put it into the `Header`, or give it a `height` for all its lines (1.2 x the font size for each, plus `lineGap` between them)";
      this.noteBug({
        id: "B16",
        amount: low.length,
        ...onWords(low.slice(0, 3).map((s) => quote(s, 30)), low.length, "is squeezed" + rest, "are squeezed" + rest)
      }, ios);
    }
  }
  checkDesign() {
    const { v, family } = this, { design, look, profiles } = v.input;
    if (!this.isFirst || !design)
      return;
    const problemsOf = (m) => designProblems(this.tree, this.styled, family, look, m).filter((p) => design !== "sized" || SIZED.has(p.id));
    if (design !== "sized")
      v.facts[family] = designFacts(this.styled, this.layout);
    if (!this.layouts.length)
      for (const p of problemsOf(undefined))
        v.weak.push({ id: p.id, family, text: p.text });
    this.layouts.forEach((m, i) => {
      for (const p of problemsOf(m))
        v.weak.push({ id: p.id, family, text: p.text, ios: profiles[i].ios, order: i });
    });
  }
  checkSpoken() {
    const { v, family, tapped } = this, { design, location, connector, feed, code } = v.input;
    (this.look.trees ??= {})[family] = this.tree;
    if ((v.runtime.canvas ? v.input.light : !design || design === "sized") || !(this.isFirst || tapped))
      return;
    const more = { before: this.before?.trees?.[family], tap: tapped, code: location || connector || feed ? code : undefined };
    const tight = tapped && this.layout ? tightAfterTap(this.layout) : [];
    for (const p of [...spokenProblems(this.tree, more), ...invisibleButton(this.tree), ...tintedProblems(this.tree, more.before), ...tight])
      if (!v.weak.some((old) => old.id === p.id && old.family === family))
        v.weak.push({ ...p, family });
  }
  addPageButtons() {
    const { look, family } = this;
    for (const control of this.layouts.flatMap((m) => m.controls)) {
      if (control.action !== "__page" || look.shown[family]?.some((tap) => tap.action === "__page" && tap.args === control.args))
        continue;
      const tap = { action: control.action, args: control.args, shown: control.args };
      if (!look.taps.has(tap.action))
        look.taps.set(tap.action, tap);
      (look.shown[family] ??= []).push(tap);
    }
  }
  checkLayout(m, i) {
    const { v, tapped } = this, all = [...v.linesOf.get(m).problems], old = this.layoutBefore(i);
    const moved = tapped && old ? shift(m, tapped.action, tapped.shown, old) : undefined;
    if (moved)
      all.push(moved);
    for (const p of all) {
      if (v.runtime.canvas && p.subject === "List room")
        continue;
      const looksBroken = () => / over | corner$/.test(p.subject) || / spill$/.test(p.subject) && p.tall >= 10 && p.wide <= 1 && !p.isClipped && spillShows(m, p.path);
      const hint = (p.subject === "height" || p.subject === "width") && p.amount <= 2 * m.inset && m.inset > 0 ? ". If you compute sizes from ctx." + p.subject + ": the room is ctx." + p.subject + " - " + 2 * m.inset + ", since the margins take " + m.inset + " pt at each side" : "";
      v.note(this.family + " " + p.subject, p.amount, this.faultOf(p.isCut ? "cut" : looksBroken() ? "broken" : "layout", p.text + hint), v.input.profiles[i].ios);
    }
  }
  checkBugs(m, i) {
    const { v, family, styled, isFirst } = this, { code } = v.input, profile = v.input.profiles[i], kept = v.linesOf.get(m), old = this.layoutBefore(i);
    let asDrawn;
    const holds = (id) => (asDrawn ??= brokenLines(family, v.layOut(this.drawn, this.size, { profile, fits: true }))).some((p) => p.id === id);
    kept.broken ??= brokenLines(family, m, (op) => v.replyTexts.isFromConnector(op), code).filter((p) => !["B8", "B17", "B18", "B20"].includes(p.id) || holds(p.id));
    const all = [
      ...kept.broken,
      ...v.ahead > 91 * DAY ? [] : wrongLines(m, this.only ? Date.now() + v.ahead : v.shownAt, v.replyTexts.long, v.ahead > 0, v.replyTexts.short, isFirst ? v.askedTimes : []),
      ...isFirst ? ownSums(code) : [],
      ...this.tapped && old ? stillDots(m, old) : [],
      ...isFirst ? timerClocks(styled, Date.now(), code) : [],
      ...stillClocks(styled),
      ...wordsAfterLive(styled)
    ];
    for (const p of all)
      this.noteBug(p, profile.ios);
  }
  keepForAuthor(m) {
    const { v, family, label } = this, { laterBy } = v;
    if (this.isFirst) {
      (v.report.words ??= {})[family] = wordsOn(m);
      v.firstSaid[family] = this.key;
    }
    if (!/ after (?!\d+ taps, )/.test(label) || label.includes(" taps, the last one "))
      return;
    const state = laterBy.get(label) ?? {};
    state[family] = { label, m, styled: this.styled, size: this.size, isOther: this.key !== v.firstSaid[family] };
    laterBy.delete(label);
    laterBy.set(label, state);
    const kept = [...laterBy].filter(([, s]) => Object.values(s).some((f) => f.isOther)).slice(-2).map(([key]) => key);
    for (const key of [...laterBy.keys()])
      if (key !== label && !kept.includes(key))
        laterBy.delete(key);
  }
  drawLaterEntries() {
    const { v } = this;
    if (this.only || !this.isFirst || !v.input.days)
      return;
    const kept = v.ahead;
    for (const entry of this.entries.slice(1)) {
      if (!(Math.abs(entry.date) < 8000000000000000))
        continue;
      v.ahead = entry.date - Date.now();
      const at = new Intl.DateTimeFormat("en-US", { weekday: "short", hour: "numeric", minute: "2-digit", timeZone: ZONE }).format(entry.date);
      renderFamily(v, {
        state: this.state,
        family: this.family,
        label: " at " + at + ", in a later entry of the timeline",
        look: newLook(),
        only: entry
      });
    }
    v.ahead = kept;
  }
}

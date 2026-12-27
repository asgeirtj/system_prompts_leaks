import { SAMPLE_LINK } from './input.mjs';
import { problems as layoutProblems, shift } from '../android.mjs';
import { fixed, prefix, quote } from './values.mjs';
import { color, ratio } from './colors.mjs';
import { imageProblem } from './host-fetch.mjs';
import { controlOf, isTooLarge, linkProblem, lint, ownLinkProblem, tapOf, walk } from './node.mjs';
import { wordsOf } from './paint.mjs';
import { DAY, dueAtAnotherHour, namesDoses, sharesSubstance } from './dates.mjs';
import { designFacts, designProblems, weakTextLine } from './design.mjs';
import { tightLabel } from './principles.mjs';
import { spokenProblems } from './spoken.mjs';
import { colorAloneLine } from './hue.mjs';
import { brokenLines, faintWords, marginOf } from './broken.mjs';
import { MARGINS, SIZED, SLOW, ZONE } from './limits.mjs';
import { ownSums, quotedIn, stillDots, timerClocks, wordsOn, wrongLines } from './words.mjs';
import { isLive } from './updates.mjs';
import { tickProblems } from './finger.mjs';
import { Fault, onWords } from './fault.mjs';
import { textsOf } from './paintings.mjs';
import { asRows, checkPainting, drawFirstWhole, drawLaterWhole } from './painted.mjs';


export const newLook = () => ({ taps: new Map(), shown: {}, links: {}, texts: {} });

export function render(v, state, label, tapped, before) {
  const look = newLook();
  for (const family of v.families) renderFamily(v, { state, family, label, look, tapped, before });
  return look;
}

export function renderFamily(v, parts) {
  const drawing = new Drawing(v, parts),
    { family } = parts;
  try {
    drawing.check();
  } catch (error) {
    const id = error.message.startsWith('the pictures of this size') ? 'heavy' : undefined;
    if (!id || !v.report.faults.some(fault => fault.id === id && fault.families.includes(family))) drawing.fails(error.message, id);
  }
}

class Drawing {
  constructor(v, parts) {
    Object.assign(this, parts);
    this.v = v;
    this.size = v.sizes.find(s => s.family === this.family);
    this.isFirst = this.label === '';
  }

  check() {
    const { v } = this;
    this.draw();
    this.checkTrees();
    this.tree = this.entries[0]?.tree;
    if (!this.tree || isTooLarge(this.tree)) return;
    this.layOut();
    this.noteUnsure();
    if (v.input.pictures && this.isFirst) for (const scheme of v.input.pictures.schemes) v.addPicture(this.whole ?? this.tree, this.size, scheme);
    this.checkColors();
    this.checkMargins();
    this.checkDesign();
    this.checkSpoken();
    this.checkLayout();
    this.checkBugs();
    if (v.isPainted) checkPainting(this);
    if (v.input.pictures) this.keepForAuthor();
    this.drawLaterEntries();
  }

  faultOf(kind, text, more) {
    return new Fault(kind, text, {
      families: [this.family],
      state: this.label,
      days: this.v.daysLater,
      isAfterTap: this.tapped !== undefined,
      ...more,
    });
  }

  fails(text, id) {
    this.v.report.faults.push(this.faultOf('render', text, { id }));
  }

  noteBug({ id, amount, text, words, many, isMargin }) {
    this.v.note(this.family + ' broken ' + id, amount, this.faultOf('broken', text, { id, words, many, isMargin }));
  }

  get night() {
    return (this.dark ??= this.inDark?.() ?? this.v.layOut(this.tree, this.size, { scheme: 'dark', margins: false }));
  }

  draw() {
    if (this.v.isPainted && this.isFirst) return drawFirstWhole(this);
    const cpu = process.cpuUsage(),
      formats = this.v.runtime.formats();
    this.entries = this.only ? [this.only] : this.v.timeline(this.state, this.family);
    const used = process.cpuUsage(cpu),
      ms = (used.user + used.system) / 1000 + this.v.runtime.sparedMs(formats);
    if (ms > SLOW && !this.v.report.faults.some(fault => fault.id === 'slow')) {
      this.fails(
        Math.round(ms) +
          ' ms of work for one timeline. At most ' +
          SLOW +
          ': make each Intl.DateTimeFormat and each list one time, at the top of the file, not in render() or in a loop, and give `timeline` fewer entries',
        'slow',
      );
    }
    if (this.v.isPainted && !this.only) drawLaterWhole(this);
  }

  checkTrees() {
    const { v, look, family } = this,
      { connector, hosts, feed, location, app, textInput } = v.input,
      opensGiven = textInput && !connector && !feed,
      shownHost = host => v.runtime.hostShown(host);
    const problem = linkProblem(
      this.entries.map(e => e.tree),
      !!connector || !!textInput || v.input.hasMark || feed,
      new Set(hosts),
      opensGiven ? [SAMPLE_LINK] : [],
      shownHost,
    );
    if (problem) this.fails(problem + (opensGiven ? '. With `input` too, but for an address that the person sent: in "sample" use ' + SAMPLE_LINK : feed ? '. With `feed` too: test the host in the code, and draw the other rows with no link' : v.input.hasMark ? '. With a text setting too' : ''));
    const dead = ownLinkProblem(
      this.entries.map(e => e.tree),
      v.input.code,
    );
    if (dead) this.fails(dead);
    const picture = connector
      ? undefined
      : imageProblem(
          this.entries.map(e => e.tree),
          new Set(hosts),
          shownHost,
          v.runtime.canBeSteered,
        );
    if (picture) this.fails(picture);
    this.entries.forEach((entry, index) => {
      for (const p of lint(entry.tree, v.actions)) this.fails(p);
      let hasRemote = false;
      if (connector)
        walk(entry.tree, node => {
          if (node.type === 'Image') hasRemote = true;
        });
      if (hasRemote) this.fails('a widget with a connector has no Image. Use Icon or initials');
      walk(entry.tree, node => {
        if (isLive(node)) v.hasLive = true;
        if (index === 0 && controlOf(node)?.url) look.links[family] = (look.links[family] ?? 0) + 1;
        if (index === 0) for (const text of textsOf(node)) (look.texts[family] ??= new Set()).add(text);
        const tap = tapOf(node, v.actions);
        if (!tap) return;
        const { action, shown } = tap;
        if (tap.sendsValue && action === textInput?.action) this.fails('a Switch, a Checkbox or toggleable cannot name the action of `input`. Use a Button');
        (v.held[family] ??= new Set()).add(action);
        if (tap.isOff) return;
        const known = v.offers.get(action) ?? v.offers.set(action, []).get(action);
        if (index === 0 && known.length < 6 && !known.some(offer => offer.args === tap.args))
          known.push({ args: tap.args, state: this.state });
        if (!look.taps.has(action)) look.taps.set(action, tap);
        if (index === 0 && !(look.shown[family] ?? []).some(t => t.action === action && t.shown === shown))
          (look.shown[family] ??= []).push(tap);
      });
    });
  }

  layOut() {
    const { v } = this,
      text = JSON.stringify(this.tree);
    this.key = this.family + (v.ahead && /"Chronometer"|"TextClock"|"during":/.test(text) ? ' at ' + v.ahead : '') + ' ' + text;
    if (v.measured.size > 2000 && !v.input.connector) v.measured.clear();
    this.isFresh = !v.measured.has(this.key);
    if (this.isFresh) v.measured.set(this.key, { layout: v.layOut(this.tree, this.size), family: this.family, tree: v.input.connector && this.tree });
    this.kept = v.measured.get(this.key);
    this.layout = this.kept.layout;
    this.inDark = this.layout.inDark;
    this.layout.inDark = undefined;
    (this.look.drawn ??= {})[this.family] = { tree: this.tree, layout: this.layout };
  }

  noteUnsure() {
    const { v } = this;
    for (const op of [...this.layout.paint, ...this.layout.below]) {
      if (op.op === 'symbol') v.iconNames.add(op.name);
      for (const letter of op.unsure ?? []) v.unsureLetters.add(letter);
    }
  }

  checkColors() {
    const { v, layout } = this;
    if (this.isFresh) this.checkHue('light', layout);
    if (!(this.isFresh && (this.isFirst || (v.faintCost += 2 * layout.paint.length) <= 20000))) return;
    this.checkHue('dark', this.night);
    this.checkLabels();
    for (const [scheme, m] of [['light', layout], ['dark', this.night]]) {
      const repairs = m.repairs.filter(one => !m.dimmed.some(off => (one.path + '.').startsWith(off.path + '.')));
      for (const r of repairs.filter(one => !one.isFill)) v.faint.add((r.node.text ? quote(r.node.text, 20) : r.node.props.name === undefined ? r.node.type : quote(r.node.props.name)) + ' in ' + this.family + ', ' + scheme + ' mode');
      for (const { was, ground, control } of repairs.filter(r => r.isFill))
        v.note(
          'contrast ' + scheme + ' ' + was,
          1,
          this.faultOf(
            'contrast',
            'the fill ' + was.slice(0, 7) + ' of ' + (/^"https:/i.test(control) ? 'a link' : 'the control ' + prefix(control, 60)) +
              ' is almost the color behind it, ' + ground.slice(0, 7) + ' (' + fixed(ratio(color(was), color(ground)), 2) +
              ' to 1), or that of its other state. Use 1.15 or more on the ground, 1.25 between 2 states, or another hue',
            { head: 'contrast(' + scheme + ' mode)' },
          ),
        );
      const found = v.input.design && !v.isPainted ? faintWords(m) : [];
      const halves = found.filter(f => f.isSplit),
        faintOnes = found.filter(f => !f.isSplit && !f.isWeak),
        weak = found.filter(f => f.isWeak);
      if (weak.length && v.input.design !== 'sized' && !v.weak.some(old => old.id === 'G31' && old.family === this.family))
        v.weak.push({ ...weakTextLine(weak, scheme + ' mode' + this.label), family: this.family });
      if (halves.length) {
        this.noteBug(
          {
            id: 'B12',
            amount: halves.length,
            text:
              'the rim of a shape runs behind ' +
              halves
                .slice(0, 3)
                .map(f => (f.isSymbol ? f.text : quote(f.text)))
                .join(', ') +
              ' in ' +
              scheme +
              ' mode, so the words or the icon lie half on it. Words and icons stand on calm ground: move them, or the shape, or give them a panel with a `background`',
          },
        );
      }
      if (faintOnes.length) {
        this.noteBug(
          {
            id: 'B11',
            amount: faintOnes[0].share,
            text:
              faintOnes
                .slice(0, 3)
                .map(f => quote(f.text))
                .join(', ') +
              ' cannot be read in ' +
              scheme +
              ' mode on what lies under ' +
              (faintOnes.length > 1 ? 'them' : 'it') +
              ': a shape of nearly the same tone. Move the words onto calm ground (the open sky, a panel with a `background`), or change the tone of the words or of the shape',
          },
        );
      }
    }
  }

  checkHue(scheme, m) {
    const { v, family } = this,
      isSaid = id => v.weak.some(old => old.id === id && old.family === family),
      line = v.input.design === true && !isSaid('G36') && colorAloneLine(m, scheme + ' mode' + this.label);
    if (line && !isSaid(line.id)) v.weak.push({ ...line, family });
  }

  checkLabels() {
    const { v, family } = this,
      line = v.input.design === true && !v.weak.some(old => old.id === 'S19' && old.family === family) && tightLabel(this.layout);
    if (line) v.weak.push({ ...line, text: line.text + (this.isFirst ? '' : ' (' + this.label.trim() + ')'), family });
  }

  checkMargins() {
    const { v, layout, size } = this;
    if (!this.isFresh || v.input.hours) return;
    const textAt = path => layout.paint.find(op => op.op === 'text' && op.path === path);
    const whole = new Set(layout.paint.filter(op => op.op === 'text' && !op.truncated && !op.split).map(op => op.path));
    const cutThere = v.layOut(this.tree, size, { size: [size.width * (1 - MARGINS[0]), size.height], margins: false }).paint.filter(op => (op.truncated || op.split) && whole.has(op.path));
    const tight = [
      ...new Set(
        cutThere
          .map(op => textAt(op.path))
          .filter(op => op && !v.replyTexts.isFromConnector(op) && !(op.near && (op.lines.length > 1 || marginOf(wordsOf(op), v.input.code))))
          .map(wordsOf),
      ),
    ];
    if (tight.length) {
      const rest =
        ' by less than ' + MARGINS[0] * 100 + "% of the widget's width. On the phone the letters can be a little wider than here, so the end can be cut there. Leave room: fewer or shorter parts in that row, smaller type, one more line, or `autoSize`";
      this.noteBug(
        {
          id: 'B15',
          amount: tight.length,
          isMargin: true,
          ...onWords(
            tight.slice(0, 3).map(s => quote(s, 30)),
            tight.length,
            'fits' + rest,
            'fit' + rest,
          ),
        },
      );
    }
  }

  checkDesign() {
    const { v, family, layout } = this,
      { design, look, textInput } = v.input;
    if (!this.isFirst || !design) return;
    if (design !== 'sized') v.facts[family] = designFacts(this.tree, layout);
    for (const p of designProblems(this.tree, family, look, layout, this.night, v.input.code))
      if (design === 'sized' ? SIZED.has(p.id) : !(textInput && p.id === 'S7')) v.weak.push({ ...p, family });
  }

  checkSpoken() {
    const { v, family, tapped } = this,
      { design } = v.input;
    if (!design || design === 'sized' || !(this.isFirst || tapped)) return;
    for (const p of spokenProblems(this, this.before?.drawn?.[family], tapped))
      if (!v.weak.some(old => old.id === p.id && old.family === family)) v.weak.push({ ...p, family });
  }

  checkLayout() {
    const { v, tapped, layout } = this,
      old = this.before?.drawn?.[this.family]?.layout,
      moved = tapped && old && tapped.action !== 'unit' && shift(layout, tapped.action, tapped.shown, old);
    for (const p of [...(this.kept.problems ??= layoutProblems(layout, op => v.replyTexts.isFromConnector(op))), ...(moved ? [moved] : [])])
      v.note(this.family + ' ' + p.subject, p.amount, this.faultOf(p.isCut ? 'cut' : p.isBug ? 'broken' : 'layout', p.text));
    if (v.input.design === true) v.weak.unshift(...tickProblems(layout, old, tapped, v.input.prompt).map(p => ({ ...p, family: this.family })));
  }

  checkBugs() {
    const { v, isFirst, layout: m } = this,
      { code } = v.input,
      old = this.before?.drawn?.[this.family]?.layout;
    const all = [
      ...(this.kept.broken ??= brokenLines(m, op => v.replyTexts.isFromConnector(op), code)),
      ...(v.ahead > 91 * DAY || v.hasOldData
        ? []
        : wrongLines({ ...m, paint: m.read }, this.only ? Date.now() + v.ahead : v.shownAt, v.replyTexts.long, v.ahead > 0, v.replyTexts.short, isFirst ? v.askedTimes : [], v.isPainted ? (v.ownTexts ??= [...quotedIn(code), String(v.input.prompt).replace(/NaN|undefined|null|Invalid Date|\[object/g, ''), ...v.replyTexts.fed]) : [])),
      ...(namesDoses(v.input.prompt ?? '') && !/keep doses due/i.test(v.input.prompt) ? dueAtAnotherHour(v.isPainted ? asRows(m.read) : this.tree, this.only ? Date.now() + v.ahead : v.shownAt) : []),
      ...(isFirst ? [...sharesSubstance(v.input.prompt ?? ''), ...ownSums(code), ...timerClocks(this.tree, Date.now(), code)] : []),
      ...(this.tapped && old ? stillDots(m, old) : []),
    ];
    for (const p of all) this.noteBug(p);
  }

  keepForAuthor() {
    const { v, family, label, layout: m } = this,
      { laterBy } = v;
    if (this.isFirst) {
      (v.report.words ??= {})[family] = wordsOn(m);
      v.firstSaid[family] = this.key;
    }
    if (!/ after (?!\d+ taps, )/.test(label) || label.includes(' taps, the last one ')) return;
    const state = laterBy.get(label) ?? {};
    state[family] = { label, m, tree: this.tree, size: this.size, isOther: this.key !== v.firstSaid[family], saved: [this.state, new Map(v.runtime.storage)] };
    laterBy.delete(label);
    laterBy.set(label, state);
    const kept = [...laterBy]
      .filter(([, s]) => Object.values(s).some(f => f.isOther))
      .slice(-2)
      .map(([key]) => key);
    for (const key of [...laterBy.keys()]) if (key !== label && !kept.includes(key)) laterBy.delete(key);
  }

  drawLaterEntries() {
    const { v } = this;
    if (this.only || !this.isFirst || !v.input.days) return;
    const kept = v.ahead;
    for (const entry of this.entries.slice(1)) {
      if (!(Math.abs(entry.date) < 8e15)) continue;
      v.ahead = entry.date - Date.now();
      const at = new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: ZONE }).format(
        entry.date,
      );
      renderFamily(v, {
        state: this.state,
        family: this.family,
        label: ' at ' + at + ', in a later entry of the timeline',
        look: newLook(),
        only: entry,
      });
    }
    v.ahead = kept;
  }
}

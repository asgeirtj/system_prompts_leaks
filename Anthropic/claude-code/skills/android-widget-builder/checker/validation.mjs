import { measure, svg } from '../android.mjs';
import { chars, prefix, unique } from './values.mjs';
import { sizesOf } from './sizes.mjs';
import { clockTimesIn } from './dates.mjs';
import { ZONE } from './limits.mjs';
import { lazily } from './words.mjs';
import { OTHER_TEXTS, cutsLongest, moreTexts, nthText } from './input.mjs';
import { Fault, Report } from './fault.mjs';

const bare = s => s.replace(/\s+/g, '').toLowerCase();

class ReplyTexts {
  constructor(replies, connector, textInput, data, location, app) {
    this.domains = data?.toLowerCase().match(/@[^\s"\\]+/g) ?? [];
    this.fed = [];
    try {
      JSON.parse(data, (_, value) => (typeof value === 'string' && this.fed.push(value.replace(/\s+/g, ' ')), value));
    } catch {}
    this.long = [];
    this.short = new Map();
    this.gather(typeof replies === 'function' ? undefined : replies, 0);
    this.ofConnector = connector ? unique([...this.long, ...this.short.keys()].map(bare)) : [];
    if (textInput) this.ofConnector.push(...[textInput.sample, ...OTHER_TEXTS, ...moreTexts(textInput.sample)].map(bare));
  }

  gather(v, depth) {
    if (typeof v === 'string') {
      const whole = v.replace(/\s+/g, ' ').trim();
      if (whole.length >= 6 && whole.length <= 80 && /\p{L}{3}/u.test(whole) && (this.short.has(whole) || this.short.size < 5000))
        this.short.set(whole, (this.short.get(whole) ?? 0) + 1);
      if (v.length < 24 || this.long.length >= 2000) return;
      for (const line of v.split(/\r?\n/)) {
        const s = line.replace(/\s+/g, ' ').trim();
        if (s.length >= 24) this.long.push(s);
      }
      if (/^\s*[[{]/.test(v))
        try {
          this.gather(JSON.parse(v), depth + 1);
        } catch {}
    } else if (v && typeof v === 'object' && depth < 12) for (const x of Object.values(v)) this.gather(x, depth + 1);
  }

  isFromConnector(op) {
    if (!op.truncated && this.domains.includes(/^@\S+/.exec(op.whole?.toLowerCase())?.[0])) return true;
    const shown = chars(bare(op.lines.map(line => line.text).join('')).replace(/(…|\.\.\.)$/, ''))
      .slice(-16)
      .join('');
    return shown.length >= 6 && this.ofConnector.some(s => s.includes(shown));
  }
}

const LONG_ANSWER = 'This answer has another form, like a warning or a helpline. '.repeat(24) + '\n\nIt ends here.';

export class Validation {
  constructor(input, runtime) {
    this.input = input;
    this.runtime = runtime;
    this.report = new Report();
    this.isPainted = runtime.paints;
    this.drawnWhole = new Map();
    this.kindsSeen = new Set();
    this.wholeMs = 0;
    this.sizes = input.sizes ?? sizesOf(input.cells);
    this.actions = new Set(runtime.info.actions);
    this.leftOut = runtime.info.leftOut ?? {};
    this.replyTexts = new ReplyTexts(input.replies, input.connector, input.textInput, input.data, input.location, input.app);
    this.textsSent = 0;
    this.replyTexts.ofConnector.push(...(input.typed ?? []).map(bare));
    this.askedTimes = clockTimesIn(input.prompt, true);

    this.loadError = undefined;
    this.ahead = 0;
    this.daysLater = 0;
    this.frozen = undefined;
    this.hasOldData = false;
    this.shownAt = Date.now();
    this.lastTick = 0;

    this.state = null;
    this.first = undefined;

    this.held = {};
    this.offers = new Map();
    this.defects = [];
    this.weak = [];
    this.facts = {};
    this.faint = new Set();
    this.faintCost = 0;
    this.iconNames = new Set();
    this.unsureLetters = new Set();
    this.hasLive = false;
    this.measured = new Map();
    this.laterBy = new Map();
    this.firstSaid = {};

    this.ran = new Set();
    this.afterTaps = [];
    this.ageless = undefined;
    this.reach = {};
    this.seen = {};
  }

  get hasFaults() {
    return this.report.faults.length > 0;
  }

  get families() {
    return this.sizes.map(size => size.family);
  }

  tick() {
    return (this.lastTick = Math.max(Date.now(), this.lastTick + 1));
  }

  context(family) {
    const s = this.sizes.find(size => size.family === family) ?? this.sizes[1];
    return {
      size: s.family,
      fontScale: this.input.fontScale ?? 1,
      width: s.width,
      height: s.height,
      now: (this.shownAt = (this.frozen ?? this.tick()) + this.ahead),
      locale: this.input.locale,
      timeZone: ZONE,
      units: { temperature: 'fahrenheit', system: 'us', hours: 12 },
      process: 'app',
      ...(this.loadError === undefined ? {} : { loadError: this.loadError }),
    };
  }

  moveClock(ms) {
    this.runtime.ahead((this.ahead = ms));
  }

  runLoad(family = 'wide', from = this.input.state ?? null) {
    return this.runtime.run('load', '', null, from, this.context(family));
  }

  async runAction(action, args, state, family) {
    if (action === this.input.textInput?.action) {
      const sent = nthText(this.input, args, this.textsSent++);
      if (this.textsSent === 2 && this.input.design === true && this.input.holdsWords !== false) this.runtime.answer = LONG_ANSWER;
      const { answer, asks } = this.runtime;
      let after;
      try {
        after = await this.runtime.run('action', action, sent.args, state, this.context(family));
      } catch (error) {
        if (sent.mayRefuse && /^Error: /.test(error.message)) return this.runAction(action, args, state, family);
        error.message += ', with the args ' + prefix(sent.args, 80) + (answer && this.runtime.asks > asks ? ' and a long answer of Claude in another form' : '');
        throw error;
      } finally {
        this.runtime.answer = undefined;
      }
      if (answer && this.runtime.asks > asks) {
        const text = 'after a typed text Claude can answer with a warning or a helpline, which the person must see. Ask by askWithHelp (the part HELP of start.js or parts.js), and show any other answer in words whole, as rows of the list';
        if (!/it ends here/i.test([after, ...this.runtime.storage].join())) this.weak.unshift(...this.families.map(family => ({ id: 'G35', family, text: 'a long answer in another form is not kept whole: ' + text })));
        else if (!this.report.notes.some(note => note.endsWith(text))) this.report.notes.push('"This answer has another form ..." is a test: ' + text);
      }
      if (cutsLongest(sent.args, [after, ...this.runtime.storage, ...this.runtime.asked].join()))
        throw new Error('only the start of a long text is kept. Save or send it whole, with `maxLines` and Ellipsis on its Text. Only a name, a number or a date may refuse a long text');
      return after;
    }
    return this.runtime.run('action', action, args, state, this.context(family));
  }

  timeline(state, family) {
    return this.runtime.timeline(state, this.context(family));
  }

  async load(label) {
    if (!this.runtime.info.hasLoad) return null;
    const before = this.runtime.unanswered;
    try {
      const state = await this.runLoad();
      this.report.notes.push('load()' + label + ' ok, state is ' + Buffer.byteLength(state) + ' bytes');
      return state;
    } catch (error) {
      this.thrown(new Fault('load', error.message, { state: label }), before);
      return null;
    }
  }

  thrown(fault, since) {
    if (this.runtime.unanswered === since) this.report.faults.push(fault);
    else this.report.notes.push(fault.line.replace(': ', ', with no answer from the network: '));
  }

  note(key, amount, fault) {
    if (fault.isMargin && fault.days > 31) return;
    const old = this.defects.find(d => d.key === key);
    if (!old) this.defects.push({ key, amount, fault });
    else if (amount > old.amount) Object.assign(old, { amount, fault });
  }

  layOut(tree, size, more) {
    return measure(tree, { size: [size.width, size.height], now: Date.now() + this.ahead, ...more });
  }

  addPicture(tree, size, scheme, more) {
    const { art, widthOf, hide } = this.input.pictures,
      options = { size: [size.width, size.height], now: Date.now() + this.ahead },
      painted = this.isPainted ? { tree } : undefined,
      zoom = size.height < 280 && !painted ? 3 : 2;
    this.report.pictures.push(lazily({ family: size.family, scheme, ...painted, ...more }, () => svg(hide ? hide(tree) : tree, options, zoom, { scheme, icons: art, widthOf })));
  }
}

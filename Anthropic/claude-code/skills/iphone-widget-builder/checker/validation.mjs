import { measure } from "../layout.mjs";
import { svg } from "../picture.mjs";
import { chars, unique } from "./values.mjs";
import { EXTRA_WIDE, LOCK_SCREEN, onReference, pixelsOf, sizesOf } from "./sizes.mjs";
import { color, repaired, stronger } from "./contrast.mjs";
import { clockTimesIn } from "./dates.mjs";
import { ZONE } from "./limits.mjs";
import * as painted from "./painted.mjs";
import { lazily } from "./words.mjs";
import { Fault, Report } from "./fault.mjs";
const bare = (s) => s.replace(/\s+/g, "").toLowerCase();

class ReplyTexts {
  constructor(replies, connector) {
    this.long = [];
    this.short = new Map;
    this.gather(typeof replies === "function" ? undefined : replies, 0);
    this.ofConnector = connector ? unique([...this.long, ...this.short.keys()].map(bare)) : [];
  }
  gather(v, depth) {
    if (typeof v === "string") {
      const whole = v.replace(/\s+/g, " ").trim();
      if (whole.length >= 6 && whole.length <= 80 && /\p{L}{3}/u.test(whole) && (this.short.has(whole) || this.short.size < 5000))
        this.short.set(whole, (this.short.get(whole) ?? 0) + 1);
      if (v.length < 24 || this.long.length >= 2000)
        return;
      for (const line of v.split(/\r?\n/)) {
        const s = line.replace(/\s+/g, " ").trim();
        if (s.length >= 24)
          this.long.push(s);
      }
      if (/^\s*[[{]/.test(v))
        try {
          this.gather(JSON.parse(v), depth + 1);
        } catch {}
    } else if (v && typeof v === "object" && depth < 12)
      for (const x of Object.values(v))
        this.gather(x, depth + 1);
  }
  isFromConnector(op) {
    const shown = chars(bare(op.lines.map((line) => line.text).join("")).replace(/(…|\.\.\.)$/, "")).slice(-16).join("");
    return shown.length >= 6 && this.ofConnector.some((s) => s.includes(shown));
  }
}

export class Validation {
  constructor(input, runtime) {
    this.input = input;
    this.runtime = runtime;
    this.settings = runtime.info.settings.length ? input.settings ?? {} : undefined;
    this.report = new Report;
    this.sizes = sizesOf(input.screen, input.icons).map(onReference);
    if (runtime.info.layouts.includes("extraWide"))
      this.sizes.push({ ...EXTRA_WIDE, width: EXTRA_WIDE.width + (input.icons ? 10 : 0) });
    this.lockScreen = LOCK_SCREEN.filter((size) => runtime.info.layouts.includes(size.family));
    this.actions = new Set(runtime.info.actions);
    this.leftOut = runtime.info.leftOut ?? {};
    this.replyTexts = new ReplyTexts(input.replies, input.connector);
    this.askedTimes = clockTimesIn(input.prompt, true);
    this.loadError = undefined;
    this.ahead = 0;
    this.daysLater = 0;
    this.frozen = undefined;
    this.shownAt = Date.now();
    this.lastTick = 0;
    this.state = null;
    this.first = undefined;
    this.held = {};
    this.offers = new Map;
    this.defects = [];
    this.weak = [];
    this.facts = {};
    this.faintCount = 0;
    this.faintCost = 0;
    this.iconsDrawn = new Map;
    this.unsureLetters = new Set;
    this.hasLive = false;
    this.measured = new Map;
    this.linesOf = new WeakMap;
    this.laterBy = new Map;
    this.firstSaid = {};
    this.ran = new Set;
    this.afterTaps = [];
    this.ageless = undefined;
    this.reach = {};
    this.seen = {};
  }
  get hasFaults() {
    return this.report.faults.length > 0;
  }
  get families() {
    return this.sizes.map((size) => size.family);
  }
  tick() {
    return this.lastTick = Math.max(Date.now(), this.lastTick + 1);
  }
  sizeOf(family) {
    return [...this.sizes, ...this.lockScreen].find((size) => size.family === family);
  }
  context(family) {
    const s = this.sizeOf(family) ?? this.sizes[0];
    return {
      family: s.family,
      width: s.width,
      height: s.height,
      now: this.shownAt = (this.frozen ?? this.tick()) + this.ahead,
      isPreview: false,
      locale: this.input.locale,
      timeZone: ZONE,
      units: { temperature: "fahrenheit", system: "us", hours: 12 },
      process: "app",
      settings: this.settings,
      ...this.loadError === undefined ? {} : { loadError: this.loadError }
    };
  }
  moveClock(ms) {
    this.runtime.ahead(this.ahead = ms);
  }
  runLoad(family = "medium") {
    return this.runtime.run("load", "", null, this.input.state ?? null, this.context(family));
  }
  runAction(action, args, state, family) {
    return this.runtime.run(action === "__page" ? "page" : "action", action, args, state, this.context(family));
  }
  timeline(state, family) {
    return this.runtime.timeline(state, this.context(family));
  }
  async load(label) {
    if (!this.runtime.info.hasLoad)
      return null;
    const before = this.runtime.unanswered;
    try {
      const state = await this.runLoad();
      this.report.notes.push("load()" + label + " ok, state is " + Buffer.byteLength(state) + " bytes");
      return state;
    } catch (error) {
      this.thrown(new Fault("load", error.message, { state: label }), before);
      return null;
    }
  }
  thrown(fault, since) {
    if (this.runtime.unanswered === since)
      this.report.faults.push(fault);
    else
      this.report.notes.push(fault.line.replace(": ", ", with no answer from the network: "));
  }
  note(key, amount, fault, ios) {
    if (fault.isMargin && fault.days > 31)
      return;
    if (this.runtime.canvas && (fault.isMargin || fault.kind === "contrast" || /^B(8|9|13|14|18)$/.test(fault.id)))
      return;
    let old = this.defects.find((d) => d.key === key);
    if (!old)
      this.defects.push(old = { key, amount, fault, versions: new Set });
    else if (amount > old.amount)
      Object.assign(old, { amount, fault });
    if (ios !== undefined)
      old.versions.add(ios);
  }
  layOut(tree, size, more) {
    return measure(tree, {
      family: size.family,
      size: [size.width, size.height],
      step: 0,
      scale: pixelsOf(this.input.screen),
      profile: this.input.profiles[0],
      timeZone: ZONE,
      now: Date.now() + this.ahead,
      ...more
    });
  }
  addPicture(styled, size, scheme, more) {
    const { pictures } = this.input, now = Date.now() + this.ahead, isLow = !["large", "extraLarge", "extraWide"].includes(size.family);
    if (this.runtime.canvas)
      painted.addScene(this, styled, size, scheme, more);
    this.report.pictures.push(lazily({ family: size.family, scheme, ...more }, () => {
      const drawn = repaired(stronger(styled), scheme, true);
      return svg(this.layOut(drawn, size, { fits: true, now, hide: pictures.hide }), drawn, color, isLow ? 3 : 2, {
        scheme,
        icons: pictures.art,
        widthOf: pictures.widthOf,
        imageOf: this.runtime.canvas && ((hash, zoom) => painted.canvasImage(hash, zoom, pictures))
      });
    }));
  }
}

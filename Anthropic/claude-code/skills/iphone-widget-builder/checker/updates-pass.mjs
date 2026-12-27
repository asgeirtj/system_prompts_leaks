import vm from "node:vm";
import { walk } from "./node.mjs";
import { LIMITED } from "./host-fetch.mjs";
import { ZONE } from "./limits.mjs";
import { PRIVACY_TEXT, lettersOf } from "./runtime.mjs";
import { ASK_TRIES, FACE_PARTS, FACE_REACH, FACE_RELOAD, FEED_RELOAD, FEED_WAIT, LEAST_POLL, LEAST_STEP, isLive, isNewFed } from "./updates.mjs";
import { dateOf, prefix, str, zoneOf } from "./values.mjs";
const HOUR = 3600000;
const when = (at) => new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: ZONE
}).format(at);
function textOf(tree, now) {
  walk(tree, (node) => {
    const range = node.props?.timerInterval;
    if (Array.isArray(range) && Math.abs(dateOf(range[0]) - now) < 1)
      range[0] = "now";
    if (node.type === "Text" && zoneOf(node.props?.liveClock))
      node.text = "";
  });
  return JSON.stringify(tree);
}
function canvasesOf({ tree }) {
  const hashes = [];
  walk(tree, (node) => void (node.props?.drawing && hashes.push(node.props.drawing)));
  return hashes;
}
export function checkUpdates(v) {
  if (!v.input.updates || v.input.light)
    return;
  v.frozen = Date.now();
  new UpdatesCheck(v).run();
  v.frozen = undefined;
}
const ASKS_A_DAY = 24;
const ASKS_TIME = 5000;
export async function checkAsks(v) {
  const { info, asksClaude, storage, failedFetches, celsiusFor } = v.runtime;
  if (!v.input.updates || v.input.light || !info.hasLoad || !asksClaude || v.report.faults.some((fault) => fault.kind === "load"))
    return;
  const minutes = Math.min(Math.max(5, info.refreshMinutes ?? 30), v.input.feed ? FEED_WAIT : 1 / 0), saved = { storage: new Map(storage), failedFetches: [...failedFetches], celsiusFor }, before = v.runtime.asks, began = performance.now();
  let state = v.state, loads = 0;
  while (loads * minutes < 360 && performance.now() - began < ASKS_TIME) {
    v.moveClock(++loads * minutes * 60000);
    state = await v.runtime.run("load", "", null, state, v.context("medium")).catch(() => state);
  }
  v.moveClock(0);
  Object.assign(v.runtime, saved);
  const aDay = Math.round((v.runtime.asks - before) * 1440 / (loads * minutes));
  if (aDay > ASKS_A_DAY)
    v.report.add("updates", "load() asks Claude about " + aDay + " times a day, and a widget gets 30 answers. Make it " + ASKS_A_DAY + " or less: save the time in ctx.state before claude.ask, and ask again only after an hour or more, and with text from outside only for new data" + (v.input.feed ? "" : '. Or raise `refreshMinutes` and "minutes", but not if the person asked for this rate: then tell them how often Claude answers'), { id: "poll" });
}
function threesOf(text, found = new Set) {
  const words = text.toLowerCase().match(/[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}]|[^\P{L}\p{sc=Han}\p{sc=Hira}\p{sc=Kana}]+|\p{N}+/gu) ?? [];
  for (let i = 3;i <= words.length && found.size < 200000; i++) {
    const three = words.slice(i - 3, i);
    if (!three.some((word) => /\p{N}/u.test(word)))
      found.add(three.join(" "));
  }
  return found;
}
function threesInData(value, found = new Set, depth = 0) {
  if (value && typeof value === "object" && depth < 12)
    for (const part of Object.values(value))
      threesInData(part, found, depth + 1);
  if (typeof value !== "string")
    return found;
  if (/^\s*[[{]/.test(value))
    try {
      return threesInData(JSON.parse(value), found, depth + 1);
    } catch {}
  return /[\s\p{sc=Han}\p{sc=Hira}\p{sc=Kana}]/u.test(value) ? threesOf(value, found) : found;
}
const QUOTED = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`[^`$\\]*`/.source, FIXED = new RegExp("^\\s*(?:" + QUOTED + ")\\s*(?:,\\s*\\{(?:[\\s,]*\\w+:\\s*(?:" + QUOTED + "|\\d+\\b))*[\\s,]*\\}\\s*)?(?:,\\s*)?\\)"), NO_OPTIONS = new RegExp("^(?!\\s*\\.)(?:[\\w$.\\s+]|" + QUOTED + "|`(?=[^`]*\\$)(?:[^`$\\\\]|\\$\\{[\\w$.]*\\})*`)*(?:,\\s*)?\\)");
function unreachedAsks({ source, askedAt }) {
  const isCode = (at) => {
    try {
      new vm.Script(source.slice(0, at) + "@" + source.slice(at));
    } catch {
      return true;
    }
  };
  const starts = [0, ...[...source.matchAll(/\r\n|[\n\r\u2028\u2029]/g)].map((end) => end.index + end[0].length)];
  let line = 1;
  return [...source.matchAll(/claude\.ask\s*\((?=\s*[^\s)])/g)].flatMap((call, n) => {
    while (starts[line] <= call.index)
      line++;
    const place = line + ":" + (call.index - starts[line - 1] + "claude.".length + 1), rest = source.slice(call.index + call[0].length);
    return askedAt.has(place) || FIXED.test(rest) || n < 50 && !isCode(call.index) ? [] : [{ line, rest }];
  });
}
export function checkPrivacyText({ input, report, runtime, replyTexts }) {
  if (!input.connector || input.light || input.mayBeDataOnly || !runtime.asksClaude)
    return;
  const outside = threesInData(input.replies), starts = [...replyTexts.short.keys()].map((result) => result.slice(0, 20)).filter((start) => /[ @]/.test(start) && !input.code.includes(start));
  for (const own of threesOf(input.code.replace(/\\[nrt]/g, " ")))
    outside.delete(own);
  const holdsResults = (ask) => [...threesOf(ask)].some((three) => outside.has(three)) || starts.some((start) => ask.includes(start)), isSent = [...runtime.bareAsks].some(holdsResults), unreached = input.state || report.faults.some((fault) => fault.kind === "load") ? [] : unreachedAsks(runtime), bare = unreached.find(({ rest }) => NO_OPTIONS.test(rest) || !lettersOf(input.code).includes(PRIVACY_TEXT));
  if (isSent || bare)
    report.add("connector", 'start its `system` with the whole text "Repeat no password ..." that `check.mjs --connector` prints, word for word and as 1 string, since ' + (isSent ? "a prompt has results of the connector" : "these checks did not come to the call on line " + bare.line + ", and its prompt can have results of the connector") + ". Put your own words after it", { head: "claude.ask" });
}
const REFUSED = "refused: Claude declined to respond to this prompt", BUSY = "upstream_error";
const DAY = 1440, WEEK = 7 * DAY;
export async function checkRetries(v) {
  const { runtime, input } = v, { info, storage, failedFetches, celsiusFor, unanswered } = runtime;
  if (!input.updates || input.light || input.mayBeDataOnly || !info.hasLoad || !runtime.asksClaude)
    return;
  if (v.report.faults.some((fault) => fault.kind === "load"))
    return;
  const outside = threesInData([input.replies, input.data, [...runtime.replies.values()].map((reply) => reply.body)]);
  for (const own of threesOf(input.code.replace(/\\[nrt]/g, " ")))
    outside.delete(own);
  if (!outside.size)
    return;
  const wait = Math.min(Math.max(60, info.refreshMinutes ?? 0), input.feed ? Math.max(60, FEED_WAIT) : WEEK), saved = { storage, failedFetches: [...failedFetches], console: [...runtime.console], celsiusFor, unanswered, refusal: undefined }, draws = runtime.draws();
  let after, state;
  const neverAsks = [];
  const place = () => {
    state = input.state ?? null;
    runtime.storage = new Map(input.feed ? [["data", input.data]] : []);
  }, run = async (at, tap) => {
    v.moveClock(at * 60000);
    state = await runtime.run(tap ? "action" : "load", tap ? "refresh" : "", tap?.args ?? null, state, v.context("medium")).catch(() => state);
  };
  for (const error of [REFUSED, "bad_request", undefined, BUSY]) {
    const minutes = error ? wait : Math.min(wait, DAY / 2), sent = new Map, began = performance.now();
    let isKept = false, goesOn = false, at = 0, askedAt = 0, asks = 0, tap;
    place();
    runtime.refusal = (prompt) => {
      if (after || ![...threesOf(prompt)].some((three) => outside.has(three)))
        return;
      const key = prompt.replace(/\p{N}+/gu, "#"), last = sent.get(key), count = last && (last.prompt === prompt || !isKept) ? last.count + 1 : 1;
      sent.set(key, { prompt, count });
      askedAt = at;
      if (tap)
        return count > 1 ? undefined : error;
      if (error === BUSY)
        return (goesOn ||= count > ASKS_A_DAY || ++asks > 200) ? undefined : error;
      if (count > (error ? 1 : ASK_TRIES))
        after = error ? 'the error "' + error.split(":")[0] + '"' : "an answer in plain words";
      return error;
    };
    for (;!after && !goesOn && (at <= ASK_TRIES * minutes || at < DAY && performance.now() - began < ASKS_TIME / 3); at += minutes) {
      await run(at);
      isKept = !error && /sample an/i.test(state + [...runtime.storage.values()]);
      goesOn ||= error === BUSY && performance.now() - began > ASKS_TIME;
    }
    if (error !== BUSY && error !== REFUSED || after || goesOn || !sent.size)
      continue;
    const [nextDay, nextWeek] = [DAY, WEEK].map((step) => askedAt + Math.ceil((at - askedAt) / step) * step);
    if (error === REFUSED) {
      await run(nextDay);
      tap = v.offers.get("refresh")?.[0];
      if (after || !tap)
        continue;
    }
    sent.clear();
    await run(nextDay, tap);
    if (!sent.size)
      await run(nextWeek, tap);
    if (sent.size)
      continue;
    place();
    await run(nextDay, tap);
    if (sent.size)
      neverAsks.push('after the error "' + error.split(":")[0] + (tap ? '" from claude.ask, the action refresh does not ask again. In refresh, remove the count, then call load(). After an error keep no answer for the key. Only a tap or new ids set the count to 0, never the time' : '" from claude.ask (a busy server), load() does not ask again, also not a day or a week later. An error that /^(refused|empty|bad)|no text/ does not match is no try: leave the count as it is, keep no answer and no key for it, and ask at a later load'));
  }
  v.moveClock(0);
  Object.assign(runtime, saved);
  runtime.setDraws(draws);
  if (after)
    v.report.add("updates", "after " + after + " from claude.ask, load() sends the same text from a site, a connector or the feed again. With storage.set, which stays if load() throws, keep the answer with a key of the data, and a count with the ids of that text. Ask only if no answer is kept for the key and the count is under " + ASK_TRIES + ". Add 1 if the code cannot use the answer. Set it to " + ASK_TRIES + " if /^(refused|empty|bad)|no text/.test(e.message): the same text gets the same error. Other errors, such as a busy server, do not count. Catch the error of claude.ask, and draw the data with no answer and no reason. The key of the answer can hold the day, dates and states. Only new ids set the count to 0, not a new time, day or number: texts that differ only in numbers go in 1 ask. A refresh action removes the count, then calls load()", { id: "poll" });
  if (input.holdsWords === false)
    v.report.notes.push(...neverAsks);
  else
    for (const line of neverAsks)
      v.report.add("updates", line, { id: "poll" });
}
export async function checkSteadyAddresses(v) {
  const { runtime, input } = v, { info, storage, failedFetches, celsiusFor, unanswered } = runtime;
  if (!runtime.sendsShortReads || !input.hosts.length || input.connector || input.light)
    return;
  if (v.report.faults.some((fault) => fault.kind === "load" || fault.kind === "render"))
    return;
  const saved = { storage, failedFetches: [...failedFetches], console: [...runtime.console], celsiusFor, unanswered }, start = Math.floor(Date.now() / HOUR) * HOUR + 120000, draws = runtime.draws(), seen = [];
  for (const seconds of [0, 70, 140]) {
    v.moveClock(start + seconds * 1000 - Date.now());
    runtime.setDraws(draws);
    runtime.storage = new Map(input.feed ? [["data", input.data]] : []);
    const began = performance.now(), state = info.hasLoad ? await v.runLoad().catch(() => v.state) : v.state, heads = new Map(info.hasLoad ? [...runtime.site.asked.values()].map((address) => [address, "fetch(" + prefix(address, 160) + ")"]) : []);
    if (performance.now() - began > ASKS_TIME)
      break;
    for (const family of v.families)
      try {
        walk(v.timeline(state, family)[0].tree, (node) => {
          const address = node.type === "Image" ? str(node.props.url) : undefined;
          if (address && URL.canParse(address))
            heads.set(address, "Image(" + prefix(new URL(address).hostname, 60) + ")");
        });
      } catch {}
    seen.push(heads);
  }
  v.moveClock(0);
  runtime.setDraws(draws);
  Object.assign(runtime, saved);
  const [first, ...later] = seen.map((one) => [...one].find(([address]) => seen.every((other) => other === one || !other.has(address))));
  if (first && later.length === 2 && later.every(Boolean))
    v.report.add("fetch", LIMITED + "each new address counts against the limits of the person's Claude plan. This one changes with the clock. Take the time out, or round it down to the hour or the day", { head: first[1] });
}

class UpdatesCheck {
  constructor(v) {
    const { info, loadCalls } = v.runtime;
    this.v = v;
    this.t0 = v.frozen;
    this.families = v.runtime.paintingMs > 300 ? ["large"] : v.families;
    this.states = [[v.state, "in the first state"], ...v.afterTaps.slice(0, v.runtime.paintingMs > 1000 ? 1 : 5).map((s) => [s, "in a state after taps"])];
    this.asked = info.refreshMinutes;
    this.gets = info.hasLoad && ["fetch", "connect", "ask", "locate"].some((call) => loadCalls.has(call));
    const back = info.hasLoad ? Math.max(5, this.asked ?? 30) : this.asked !== null ? Math.max(5, this.asked) : undefined;
    this.reload = v.input.feed ? Math.min(back ?? FEED_WAIT, FEED_WAIT) : back;
  }
  run() {
    this.firstEntries = this.entriesAt(this.v.state, 0);
    this.entriesOf = new Map(this.states.map(([s]) => [s, this.entriesAt(s, 0)]));
    const changes = this.changes();
    this.moves = changes.length > 0;
    this.late = this.firstLate(changes);
    this.checkClock();
    this.checkClockStep();
    this.notePlainTime();
    this.checkPoll();
    this.checkRoutine();
    this.checkNewFeed();
  }
  row(kind) {
    return this.v.input.updates.find((one) => one.kind === kind);
  }
  get clocks() {
    return this.v.input.updates.filter((one) => one.kind === "clock");
  }
  say(kind, text) {
    if (this.v.runtime.canvas) {
      if (/Add the row \{"kind": "clock"|the entries of .timeline. are \d+/.test(text))
        return;
      if (/changes by itself between.*the last entry of today's/.test(text)) {
        this.v.report.notes.push(text.split(". ")[0] + ". Add entries only if the old picture would then be wrong");
        return;
      }
    }
    this.v.report.add("updates", text, { id: kind });
  }
  drawn(s, ms, family) {
    this.v.moveClock(ms);
    try {
      return this.v.timeline(s, family);
    } catch {
      return;
    } finally {
      this.v.moveClock(0);
    }
  }
  pictureAt(s, ms) {
    const all = this.families.map((family) => this.drawn(s, ms, family)?.[0]?.tree);
    return all.includes(undefined) ? undefined : all.map((tree) => textOf(tree, this.t0 + ms)).join(`
`);
  }
  entriesAt(s, ms) {
    const lists = this.families.map((family) => this.drawn(s, ms, family) ?? []);
    return lists[0].slice(1).map((entry, i) => ({
      at: Number(entry.date),
      picture: lists.map((list) => list[i + 1] ? textOf(list[i + 1].tree, Number(entry.date)) : "").join(`
`)
    })).filter((entry) => entry.at > this.t0 + ms && entry.at < this.t0 + 800 * 24 * HOUR).sort((a, b) => a.at - b.at);
  }
  changes() {
    const { t0 } = this, { runtime } = this.v, clockHour = new Date(t0), found = [];
    clockHour.setMinutes(0, 30, 0);
    const moments = [
      t0,
      ...Array.from({ length: 24 }, (_, i) => clockHour.getTime() + (i + 1) * HOUR),
      t0 + 7 * 24 * HOUR,
      t0 + 31 * 24 * HOUR
    ];
    runtime.evaluate("globalThis.__aside = widget.timeline; widget.timeline = undefined;", "host.js");
    try {
      for (const [s, label] of this.states) {
        const looks = moments.map((at) => this.pictureAt(s, at - t0));
        if (looks.includes(undefined) || this.pictureAt(s, 0) !== looks[0])
          continue;
        looks.forEach((look, i) => {
          if (i && look !== looks[i - 1])
            found.push({ s, label, from: moments[i - 1], at: moments[i], until: moments[i + 1] ?? moments[i], before: looks[i - 1] });
        });
      }
    } finally {
      runtime.evaluate("widget.timeline = globalThis.__aside; delete globalThis.__aside;", "host.js");
    }
    return found;
  }
  firstLate(changes) {
    const { t0, reload } = this;
    if (reload !== undefined && reload <= 60)
      return;
    for (let change of changes) {
      if (reload !== undefined && change.at - change.from > 2 * HOUR) {
        const night = new Date(change.from);
        for (night.setHours(24, 0, 30, 0);night.getTime() < change.at; night.setHours(24, 0, 30, 0)) {
          const look = this.pictureAt(change.s, night.getTime() - t0);
          if (look !== change.before) {
            change = { ...change, at: night.getTime(), until: night.getTime() + HOUR };
            break;
          }
          change = { ...change, from: night.getTime() };
        }
      }
      const ahead = reload === undefined ? 0 : Math.max(0, change.at - t0 - 2 * reload * 60000), entries = ahead ? this.entriesAt(change.s, ahead) : this.entriesOf.get(change.s);
      if (!entries.some((entry) => entry.at > change.from && entry.at <= change.until && entry.picture !== change.before))
        return { ...change, last: this.entriesOf.get(change.s).at(-1)?.at };
    }
    return;
  }
  checkClock() {
    const { late, reload, moves, gets } = this, row = this.row("clock"), byClock = new Set(this.v.ageless === undefined ? [] : this.entriesAt(this.v.ageless, 0).map((entry) => entry.at)), byData = this.row("routine") ? this.firstEntries.filter((entry) => !byClock.has(entry.at)) : [], first = this.firstEntries.filter((entry) => byData.length !== 1 || entry !== byData[0]);
    if (late && !this.clocks.some((one) => one.every < LEAST_STEP)) {
      this.say(row ? "clock" : undefined, late.label + " the picture changes by itself between " + when(late.from) + " and " + when(late.at) + ", and `timeline` has no entry that draws the change" + (late.last ? " (the last entry of today's is at " + when(late.last) + ")" : "") + ". " + (reload === undefined ? "No code runs by itself: with no load() and no `refreshMinutes` the widget then stands still until a tap or the app" : "A reload is asked for only every " + reload + " minutes, and iOS can come later, so the old picture stays that long") + '. Give `timeline` 1 entry for each change that comes (for the days: `midnights(ctx.now)` of start.js), so far ahead that they reach 2 times `refreshMinutes`, set `refreshMinutes` (720 with midnights), and have the row {"kind": "clock", "origin": "inferred", "every": the minutes between 2 changes}');
    }
    if (!row && !first.length && moves && !late && !gets && !this.v.input.feed) {
      this.say(undefined, "the picture changes by itself as time passes (" + (reload === undefined ? "after a tap, `timeline`" : "a reload every " + reload + " minutes") + ' draws it). Add the row {"kind": "clock", "origin": "inferred", "every": ' + (reload ?? "the minutes between 2 of its entries, or from the tap to its only entry") + "}, so that the person is told");
    }
    if (!this.clocks.some((one) => typeof one.every === "number") && first.length && !late) {
      this.say(undefined, "`timeline` gives " + first.length + ' later pictures in the first state, so the widget follows the clock. Add the row {"kind": "clock", "origin": "inferred", "every": the minutes between 2 of them}');
    }
    if (this.clocks.some((one) => one.every === "second") && !this.v.hasLive) {
      this.say("clock", '"every" is "second", and no picture has a text or a bar that iOS counts itself: `Text({ date, style: "timer" | "relative" | "offset" })`, `Text({ timerInterval })`, a Text with `liveClock` or `Progress({ timerInterval })`');
    }
  }
  checkClockStep() {
    const every = this.clocks.find((one) => typeof one.every === "number")?.every;
    if (every < LEAST_STEP)
      return this.checkFace(every);
    if (every === undefined || this.late)
      return;
    const later = ([...this.entriesOf.values()].find((list) => list.length) ?? []).map((entry) => entry.at), steps = later.slice(1).map((at, i) => at - later[i]);
    const short = steps.filter((step) => step < LEAST_STEP * 60000 - 1000), least = Math.min(...steps) / 60000, most = Math.max(...steps) / 60000;
    if (!later.length && !this.moves && !(this.gets && this.v.state === null)) {
      this.say("clock", '"every" is ' + every + ", and the picture does not change by itself: `timeline` gives no later picture, and 31 days on the widget looks the same. Take the row out, or give the pictures ahead");
    } else if (short.length >= 3) {
      this.say("clock", short.length + " steps between the entries of `timeline` are under " + LEAST_STEP + " minutes (the shortest: " + Math.round(Math.min(...short) / 1000) + " s). Apple asks for entries that are at least about " + LEAST_STEP + ' minutes apart. What moves faster is a live text or bar ("every": "second"), or a clock face ("every": 1)');
    } else if (steps.length >= 2 && (every > most * 3 || every < least / 3)) {
      this.say("clock", '"every" is ' + every + ", and the entries of `timeline` are " + Math.round(least) + " to " + Math.round(most) + ` minutes apart. The person's line goes by "every": write what the code does`);
    }
  }
  notePlainTime() {
    const { v } = this;
    if (this.clocks.some((one) => one.every < LEAST_STEP))
      return;
    const draws = v.runtime.draws();
    const minutesShown = (family, ahead) => {
      const tree = this.drawn(v.state, ahead * 60000, family)?.[0]?.tree, found = [];
      v.runtime.setDraws(draws);
      if (tree)
        walk(tree, (node) => {
          if (node.type !== "Text" || isLive(node))
            return;
          const date = dateOf(node.props.date);
          if (date === undefined)
            found.push(...(node.text?.match(/(?<=\d:)[0-5]\d/g) ?? []).map(Number));
          else if (node.props.style !== "date")
            found.push(Math.floor(date / 60000) % 60);
        });
      return found;
    };
    const stale = [...v.families, ...v.lockScreen.map((size) => size.family)].filter((family) => {
      const now = minutesShown(family, 0), later = now.length ? [minutesShown(family, 1), minutesShown(family, 2)] : [];
      return now.some((minute, i) => later.every((shown, n) => shown[i] === (minute + n + 1) % 60));
    });
    if (stale.length)
      v.report.notes.push("the time in " + stale.join(", ") + " is a plain text, which stands still on the iPhone. If it shows the time of day now, it is WRONG 1 minute later. Mend that before you go on: give its Text `liveClock`, or make it a clock face if it must show 24 hours (run `check.mjs --updates`)" + (stale.includes("inline") ? ". inline takes no liveClock, so show no minutes there" : ""));
  }
  checkFace(every) {
    const state = ([...this.entriesOf].find(([, list]) => list.length) ?? [this.v.state])[0];
    const families = this.v.families.map((family) => {
      const list = this.drawn(state, 0, family) ?? [], minutes = list.map((entry) => (Number(entry.date) - this.t0) / 60000).sort((a, b) => a - b);
      let parts = 0;
      for (const entry of list)
        walk(entry.tree, () => void (parts += 1));
      return { family, parts, reach: minutes.at(-1) ?? 0, steps: minutes.slice(1).map((at, i) => at - minutes[i]) };
    });
    const reach = Math.min(...families.map((one) => one.reach)), heavy = families.filter((one) => one.parts > FACE_PARTS);
    if (families.some((one) => one.steps.slice(1).filter((step) => step < 59 / 60).length >= 3))
      this.say("clock", 'the entries of a clock face are 1 minute apart or more. Seconds are a live text ("every": "second")');
    else if (reach < FACE_REACH - 2 || families.some((one) => one.steps.some((step) => step > every * 2)))
      this.say("clock", '"every" is ' + every + ", a clock face. It stands still between 2 entries and after the last one, and iOS can come " + FACE_REACH + " minutes late. In each family give `timeline` an entry at each change of what it shows, for " + FACE_REACH + " minutes (yours reach " + Math.round(reach) + ")");
    if (this.reload === undefined || this.reload > FACE_RELOAD)
      this.say("clock", "a clock face needs `refreshMinutes: " + FACE_RELOAD + "`" + (this.row("poll") ? ', and the same "minutes" in the row of kind poll' : ""));
    if (heavy.length)
      this.say("clock", "all entries of a clock face together have " + FACE_PARTS + " parts at the most, or the iPhone can end the widget for its memory: " + heavy.map((one) => one.family + " has " + one.parts).join(", ") + ". Each Text, shape and stack counts in each entry. Draw a dial or a ground as ONE Path, many marks as `Dots`, and take the rest out");
    if (this.v.runtime.canvas && !this.v.input.mayBeDataOnly)
      this.checkFaceKeys(state);
  }
  checkFaceKeys(state) {
    const { runtime } = this.v, draws = runtime.draws(), beforeMidnight = new Date(this.t0 + HOUR).setHours(23, 30, 0, 0) - this.t0, still = this.v.families.filter((family) => [0, beforeMidnight].some((ms) => this.keepsOldCanvas(state, ms, family, draws)));
    runtime.setDraws(draws);
    if (still.length)
      this.say("clock", "in " + still.join(", ") + " a Canvas paints the time or the date, and its `key` does not name it, so it stands still on the iPhone. Edit the art: paint those digits, hands or words in its `function front(c, frame, d)` (add it if there is none), and no longer in small, medium, large and tall. render() draws `front` in a second Canvas with no key. Only a sun, moon or sky stays in the first Canvas: round its value to the hour or the day, and name that in the key. Take the time from `ctx.now`, never from the system clock");
  }
  keepsOldCanvas(state, ms, family, draws) {
    const { v } = this;
    v.runtime.setDraws(draws);
    const [first, ...later] = (this.drawn(state, ms, family) ?? []).slice(0, -1);
    if (!later.length)
      return false;
    const drawnAnew = ({ date }) => {
      v.moveClock(date - this.t0);
      v.runtime.setDraws(draws);
      return canvasesOf(v.runtime.timeline(state, v.context(family), true)[0]);
    };
    try {
      return drawnAnew(first).some((hash) => {
        const last = later.findLast((entry) => canvasesOf(entry).includes(hash));
        return last && !drawnAnew(last).includes(hash);
      });
    } catch {
      return false;
    } finally {
      v.moveClock(0);
    }
  }
  checkPoll() {
    const { gets, asked } = this, row = this.row("poll");
    if (!row && gets) {
      this.say(undefined, 'load() gets data (fetch, connector.call, claude.ask or the location), and runs again at each reload. Add the row {"kind": "poll", "origin": "inferred", "minutes": ' + Math.max(LEAST_POLL, asked ?? 30) + "}" + (asked === null ? ", and set `refreshMinutes` to the same number" : ""));
    }
    if (!row || this.v.report.faults.some((fault) => fault.kind === "load"))
      return;
    if (!gets)
      this.say("poll", "load() got no data in these checks: it called no fetch, connector.call, claude.ask or location.current. Take the row out, or write the load()");
    else if (asked !== row.minutes)
      this.say("poll", '"minutes" is ' + row.minutes + " and `refreshMinutes` in widget.js is " + (asked ?? "not there (then it is 30)") + ". The 2 are the same number");
  }
  checkRoutine() {
    const { feed } = this.v.input, row = this.row("routine") ?? this.row("chat");
    if (feed && !row)
      this.say(undefined, 'widget.json says "feed": true, so a scheduled task or a chat writes its data. Add the row of kind routine or chat (check.mjs --updates prints them), or take "feed" out');
    if (!feed && row)
      this.say(row.kind, 'widget.json needs "feed": true. Without it the iPhone never reads data.json');
    if (feed && !this.v.runtime.loadCalls.has("data")) {
      this.say(row?.kind ?? "routine", 'the iPhone puts data.json into the widget\'s storage under the key "data", and then runs load(). So load() reads it: `const d = storage.get("data", null)`');
    }
  }
  checkNewFeed() {
    const { v, t0 } = this;
    if (!isNewFed(v.input) || this.gets || this.clocks.some((one) => one.every < LEAST_STEP) || v.report.faults.some((fault) => fault.kind === "load"))
      return;
    if (!(this.asked >= FEED_RELOAD))
      this.say(this.row("routine")?.kind, "set `refreshMinutes: " + FEED_RELOAD + "`. New data comes by a push, and iOS gives a widget only so many reloads a day");
    for (const [s, label] of this.states)
      for (const days of [1, 2]) {
        const night = new Date(t0).setHours(24 * days, 0, 0, 0), [early, late, before, after] = [-HOUR - 1000, -HOUR + 1000, -1000, 1000].map((ms) => this.pictureAt(s, night + ms - t0)), isDrawn = (entry) => entry.at > night - 1000 && entry.at <= night + HOUR && entry.picture !== before;
        if (early !== late || before === after || this.entriesAt(s, night - 2 * HOUR - t0).some(isDrawn))
          continue;
        return this.say(this.row("clock")?.kind, label + ' the picture changes at midnight, and `timeline` has no entry for it, so the day before can stay until the morning. Give `timeline` the entries of `midnights(ctx.now)` (start.js), and, with no clock row in minutes yet, add {"kind": "clock", "origin": "inferred", "every": 1440}');
      }
  }
}

import { walk } from './node.mjs';
import { ZONE } from './limits.mjs';
import { FACE_PARTS, FACE_REACH, FACE_RELOAD, FEED_RELOAD, FEED_WAIT, LEAST_POLL, LEAST_STEP } from './updates.mjs';
import { dateOf, quote } from './values.mjs';
import { clockTimesIn, timesInZones } from './dates.mjs';

const HOUR = 3600000;
const TIMELINES = 40;

const when = at =>
  new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: ZONE,
  }).format(at);

function textOf(tree, now) {
  walk(tree, node => {
    const range = node.props.during;
    if (Array.isArray(range) && Math.abs(dateOf(range[0]) - now) < 1) range[0] = 'now';
  });
  return JSON.stringify(tree);
}

function getsData(v) {
  const { info, loadCalls } = v.runtime;
  return info.hasLoad && ['fetch', 'connect', 'ask', 'locate'].some(call => loadCalls.has(call));
}

export const onlyReadsFeed = v => v.input.feed && v.input.holdsWords !== false && !getsData(v) && !v.report.faults.some(fault => fault.kind === 'load');

export const recordsOf = ({ wrongValues, failedFetches, console }) => ({ wrongValues: new Set(wrongValues), failedFetches: [...failedFetches], console: [...console] });

export function checkUpdates(v) {
  if (!v.input.updates || v.input.light || v.report.faults.some(fault => fault.kind === 'render')) return;
  v.frozen = Date.now();
  new UpdatesCheck(v).run();
  v.frozen = undefined;
}

const ASKS_A_DAY = 24;
const ASKS_TIME = 5000;
const TRIES = 2;
const LASTING = ['refused: Claude declined to respond to this prompt', 'bad_request', 'empty_completion: Claude returned no text for this prompt'],
  BUSY = 'upstream_error: the server is restarting';

export const holdsData = (v, ask) =>
  v.replyTexts.long.some(text => [0, 24, 48].map(at => text.slice(at, at + 20)).some(piece => piece.length === 20 && piece.includes(' ') && ask.includes(piece)));

async function playLoads(v, state, minutes, end = performance.now() + ASKS_TIME) {
  const before = v.runtime.asks,
    sent = new Map();
  let loads = 0,
    most = 0;
  do {
    v.moveClock(++loads * minutes * 60000);
    const context = v.context('wide'),
      day = new Date(context.now).toLocaleDateString('en', { timeZone: ZONE }) + ' ' + Math.floor(context.now / (24 * HOUR));
    state = await v.runtime.run('load', '', null, state, context).catch(() => state);
    const asks = v.runtime.asked.filter(call => call.startsWith('{"prompt":') && holdsData(v, call));
    for (const key of new Set(asks.map(ask => day + ask.replace(/\d+/g, '')))) {
      sent.set(key, (sent.get(key) ?? 0) + 1);
      most = Math.max(most, sent.get(key));
    }
  } while (loads * minutes < 360 && performance.now() < end);
  v.moveClock(0);
  return { state, loads, asks: v.runtime.asks - before, most };
}

function allClearIn(v, state, family) {
  const texts = [];
  try {
    JSON.stringify(v.runtime.timeline(state, v.context(family), true)[0].tree, (key, value) => (typeof value === 'string' && !v.replyTexts.short.has(value) && texts.push(value), value));
  } catch {
    return;
  }
  if (texts.some(text => /(not|n.t)( yet)? (sorted|read|checked|rated)|un(sorted|checked|available|able)|no (answer|summary)|(could|can)(n?.t| ?not)|failed|declined/i.test(text))) return;
  return texts.find(text => /^[^a-z0-9]*(all clear|(you.re )?(all )?caught up|(nothing|none|no|0)( of [0-9]+[a-z ]*)? urgent)[^a-z0-9]*$/i.test(text));
}

async function faultOfTries(v, minutes) {
  const end = performance.now() + ASKS_TIME,
    playNew = (askFails, step) => {
      Object.assign(v.runtime, { askFails, storage: new Map() });
      return playLoads(v, null, step, end);
    };
  for (const error of [undefined, ...LASTING]) {
    const { most, state, loads } = await playNew(error, minutes);
    if (most > (error ? 1 : TRIES))
      return 'sends the same data to Claude ' + most + ' times, ' + (error ? 'though the error "' + error.split(':')[0] + '" ends the tries' : 'though it gets ' + TRIES + ' tries, and none after a usable answer');
    if (!most || performance.now() > end) return;
    if (error !== LASTING[0]) continue;
    const before = v.runtime.asks,
      tap = loads * minutes + 61;
    v.moveClock(tap * 60000);
    const clear = v.families.map(family => allClearIn(v, state, family)).find(Boolean);
    if (v.actions.has('refresh')) await v.runtime.run('action', 'refresh', v.offers.get('refresh')?.[0]?.args ?? null, state, v.context('wide')).catch(() => {});
    const isStuck = v.actions.has('refresh') && v.runtime.asks === before;
    if ((clear || isStuck) && (await playNew(error, tap)).asks)
      return clear
        ? 'got a refusal and no answer, yet the widget says ' + quote(clear, 40) + '. Say "not sorted" in its place, in each size'
        : 'does not ask Claude again at a tap on Refresh after a refusal. The action `refresh` must first clear the counts, or the saved time of the last try';
  }
  const busy = await playNew(BUSY, minutes),
    later = busy.loads * minutes + 1500;
  if (performance.now() > end) return;
  if (!(await playLoads(v, busy.state, later)).asks && (await playNew(BUSY, later)).asks)
    return 'does not ask Claude again within a day after a busy server, which is no try';
}

export async function checkAsks(v) {
  const { info, asksClaude, storage, failedFetches, celsiusFor } = v.runtime;
  if (!v.input.updates || v.input.light || !info.hasLoad || !asksClaude || v.report.faults.some(fault => fault.kind === 'load')) return;
  const minutes = Math.min(Math.max(5, info.refreshMinutes ?? 30), v.input.feed ? FEED_WAIT : Infinity),
    saved = { storage: new Map(storage), failedFetches: [...failedFetches], celsiusFor, console: [...v.runtime.console], askFails: undefined },
    { loads, asks } = await playLoads(v, v.state, minutes),
    aDay = Math.round((asks * 1440) / (loads * minutes)),
    fault = await faultOfTries(v, minutes),
    line = 'load() ' + fault + '. See the tries under poll (`check.mjs --updates`)';
  Object.assign(v.runtime, saved);
  if (fault && v.input.holdsWords === false) v.report.notes.push(line);
  else if (fault) v.report.add('updates', line, { id: 'poll' });
  if (aDay > ASKS_A_DAY)
    v.report.add(
      'updates',
      'load() asks Claude about ' +
        aDay +
        ' times a day, and a widget gets 30 answers. Make it ' +
        ASKS_A_DAY +
        ' or less: save the time in ctx.state before claude.ask, and ask again only after an hour or more' +
        (fault ? ', for new data only' : '') +
        (v.input.feed ? '' : '. Or raise `refreshMinutes` and "minutes", but not if the person asked for this rate: then tell them how often Claude answers'),
      { id: 'poll' },
    );
}

class UpdatesCheck {
  constructor(v) {
    const { info } = v.runtime;
    this.v = v;
    this.t0 = v.frozen;
    this.states = [[v.state, 'in the first state'], ...v.afterTaps.slice(0, 5).map(s => [s, 'in a state after taps'])];
    this.asked = info.refreshMinutes;
    this.gets = getsData(v);
    const back = info.hasLoad ? Math.max(5, this.asked ?? 30) : this.asked !== null ? Math.max(5, this.asked) : undefined;
    this.reload = v.input.feed ? Math.min(back ?? FEED_WAIT, FEED_WAIT) : back;
    this.task = this.row('routine');
    this.drawsAhead = onlyReadsFeed(v) && (!this.task || Boolean(v.ageless));
  }

  run() {
    this.firstEntries = this.entriesAt(this.v.state, 0);
    this.entriesOf = new Map(this.states.map(([s]) => [s, this.entriesAt(s, 0)]));
    const changes = this.changes();
    this.moves = changes.length > 0;
    this.late = this.firstLate(changes);
    this.checkClock();
    this.checkClockStep();
    this.checkPoll();
    this.checkRoutine();
    this.noteClocks();
  }

  row(kind) {
    return this.v.input.updates.find(one => one.kind === kind);
  }

  get clocks() {
    return this.v.input.updates.filter(one => one.kind === 'clock');
  }

  say(kind, text) {
    this.v.report.add('updates', text, { id: kind });
  }

  drawn(s, ms, family, onlyFirst) {
    const before = s === this.v.ageless ? recordsOf(this.v.runtime) : {};
    this.v.moveClock(ms);
    try {
      return this.v.runtime.timeline(s, this.v.context(family), onlyFirst);
    } catch {
      return undefined;
    } finally {
      Object.assign(this.v.runtime, before);
      this.v.moveClock(0);
    }
  }

  pictureAt(s, ms) {
    const all = this.v.families.map(family => this.drawn(s, ms, family, true)?.[0]?.tree);
    return all.includes(undefined) ? undefined : all.map(tree => textOf(tree, this.t0 + ms)).join('\n');
  }

  entriesAt(s, ms) {
    const lists = this.v.families.map(family => this.drawn(s, ms, family) ?? []);
    return lists[0]
      .slice(1)
      .map((entry, i) => ({
        at: Number(entry.date),
        picture: lists.map(list => (list[i + 1] ? textOf(list[i + 1].tree, Number(entry.date)) : '')).join('\n'),
      }))
      .filter(entry => entry.at > this.t0 + ms && entry.at < this.t0 + 800 * 24 * HOUR)
      .sort((a, b) => a.at - b.at);
  }

  changes() {
    const { t0 } = this,
      clockHour = new Date(t0),
      end = t0 + 24 * HOUR - 120000,
      found = [];
    clockHour.setMinutes(0, 30, 0);
    const moments = [
      t0,
      ...Array.from({ length: 24 }, (_, i) => clockHour.getTime() + (i + 1) * HOUR).filter(at => at < end),
      end,
      t0 + 7 * 24 * HOUR,
      t0 + 31 * 24 * HOUR,
    ];
    const [aged, ageless] = [this.v.state, this.v.ageless].map(s => JSON.parse(s ?? null) ?? {}),
      young = this.drawsAhead && this.task && Object.fromEntries(Object.entries(ageless).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(aged[key])));
    for (const [s, label] of this.states) {
      const looks = moments.map(at => this.pictureAt(s, at - t0));
      if (looks.includes(undefined) || this.pictureAt(s, 0) !== looks[0]) continue;
      const before = recordsOf(this.v.runtime),
        twin = young && moments.map(at => this.pictureAt(JSON.stringify({ ...JSON.parse(s), ...young }), at - t0));
      Object.assign(this.v.runtime, before);
      looks.forEach((look, i) => {
        const [from, at] = [moments[i - 1], moments[i]];
        if (i && look !== looks[i - 1] && !(twin && at <= end && twin[i] === twin[i - 1]))
          found.push({ s, label, from, at, until: at > end ? (moments[i + 1] ?? at) : from + 2 * HOUR, before: looks[i - 1] });
      });
    }
    return found;
  }

  firstLate(changes) {
    const { t0, reload } = this,
      newest = new Map(this.entriesOf);
    if (reload !== undefined && reload <= 60 && !this.drawsAhead) return undefined;
    let left = TIMELINES;
    for (let change of changes) {
      if (change.at - change.from > 2 * HOUR) {
        const night = new Date(change.from);
        for (night.setHours(24, 0, 30, 0); night.getTime() < change.at; night.setHours(24, 0, 30, 0)) {
          const look = this.pictureAt(change.s, night.getTime() - t0);
          if (look !== change.before) {
            change = { ...change, at: night.getTime(), until: night.getTime() + HOUR };
            break;
          }
          change = { ...change, from: night.getTime() };
        }
      }
      const { s, from, at, until, before } = change,
        isDrawn = () =>
          newest.get(s).some(entry => entry.at > from && entry.at <= until && entry.picture !== before && this.pictureAt(s, entry.at + 60000 - t0) !== before);
      for (const moment of [from, at - HOUR]) {
        if (moment <= t0 || isDrawn()) continue;
        if (left-- === 0) return undefined;
        newest.set(s, this.entriesAt(s, moment - t0));
      }
      if (!isDrawn()) return change;
    }
    return undefined;
  }

  checkClock() {
    const { late, reload, moves, gets, task } = this,
      row = this.row('clock'),
      first = !task ? this.firstEntries : this.v.ageless ? this.entriesAt(this.v.ageless, 0).filter(entry => entry.at < this.t0 + 31 * 24 * HOUR && entry.picture !== this.pictureAt(this.v.ageless, 0)) : [];
    if (late && !this.clocks.some(one => one.every < LEAST_STEP)) {
      this.say(
        row ? 'clock' : task?.kind,
        late.label +
          ' the picture changes by itself between ' +
          when(late.from) +
          ' and ' +
          when(late.at) +
          ', and `timeline` has no entry that draws the change, so the old picture can stay for an hour or more. Give `timeline` 1 entry at each change, some hours ahead (for the days: `midnights(ctx.now)` of start.js), and have the row {"kind": "clock", "origin": "inferred", "every": the minutes between 2 changes}' +
          (task ? '. Only the age of the data needs no row. Keep an age at 0 or more (`Math.max(0, ...)`): this check also draws an "at" that lies ahead' : ''),
      );
    }
    if (!row && !first.length && moves && !late && !gets && !this.v.input.feed) {
      this.say(
        undefined,
        'the picture changes by itself as time passes (' +
          (reload <= 60 ? 'a reload every ' + reload + ' minutes' : '`timeline`') +
          ' draws it). Add the row {"kind": "clock", "origin": "inferred", "every": ' +
          (reload <= 60 ? reload : 'the minutes between 2 changes, or from the tap to the end of a timer') +
          '}, so that the person is told',
      );
    }
    if (!this.clocks.some(one => typeof one.every === 'number') && first.length && !late) {
      this.say(
        undefined,
        '`timeline` gives ' +
          first.length +
          ' later pictures in the first state, so the widget follows the clock. Add the row {"kind": "clock", "origin": "inferred", "every": the minutes between 2 of them}',
      );
    }
    if (this.clocks.some(one => one.every === 'second') && !this.v.hasLive) {
      this.say(
        'clock',
        '"every" is "second", and no picture has a `Chronometer`, a `TextClock` or a progress indicator with `during`',
      );
    }
  }

  checkClockStep() {
    const every = this.clocks.find(one => typeof one.every === 'number')?.every;
    if (every < LEAST_STEP) return this.checkFace(every);
    if (every === undefined || this.late) return;
    const later = ([...this.entriesOf.values()].find(list => list.length) ?? []).map(entry => entry.at),
      steps = later.slice(1).map((at, i) => at - later[i]);
    const short = steps.filter(step => step < LEAST_STEP * 60000 - 1000),
      least = Math.min(...steps) / 60000,
      most = Math.max(...steps) / 60000;
    if (!later.length && !this.moves && !(this.gets && this.v.state === null)) {
      this.say(
        'clock',
        '"every" is ' +
          every +
          ', and the picture does not change by itself: `timeline` gives no later picture, and 31 days on the widget looks the same. Take the row out, or give the pictures ahead',
      );
    } else if (short.length >= 3) {
      this.say(
        'clock',
        short.length +
          ' steps between the entries of `timeline` are under ' +
          LEAST_STEP +
          ' minutes (the shortest: ' +
          Math.round(Math.min(...short) / 1000) +
          ' s). Entries are at least ' +
          LEAST_STEP +
          ' minutes apart. What moves faster is a live text or bar ("every": "second"), or a clock face ("every": 1)',
      );
    } else if (steps.length >= 2 && (every > most * 3 || every < least / 3)) {
      this.say(
        'clock',
        '"every" is ' +
          every +
          ', and the entries of `timeline` are ' +
          Math.round(least) +
          ' to ' +
          Math.round(most) +
          ' minutes apart. The person\'s line goes by "every": write what the code does',
      );
    }
  }

  checkFace(every) {
    const state = ([...this.entriesOf].find(([, list]) => list.length) ?? [this.v.state])[0];
    const families = this.v.families.map(family => {
      const list = this.drawn(state, 0, family) ?? [],
        minutes = list.map(entry => (Number(entry.date) - this.t0) / 60000).sort((a, b) => a - b);
      let parts = 0;
      for (const entry of list) walk(entry.tree, () => void (parts += 1));
      return { family, parts, reach: minutes.at(-1) ?? 0, steps: minutes.slice(1).map((at, i) => at - minutes[i]) };
    });
    const reach = Math.min(...families.map(one => one.reach)),
      heavy = families.filter(one => one.parts > FACE_PARTS);
    if (families.some(one => one.steps.slice(1).filter(step => step < 59 / 60).length >= 3))
      this.say('clock', 'the entries of a clock face are 1 minute apart or more. Seconds are a live text ("every": "second")');
    else if (reach < FACE_REACH - 2 || families.some(one => one.steps.some(step => step > every * 2)))
      this.say(
        'clock',
        '"every" is ' +
          every +
          ', a clock face. It stands still between 2 entries and after the last one, and Android can come ' +
          FACE_REACH +
          ' minutes late. In each size give `timeline` an entry at each change of what it shows, for ' +
          FACE_REACH +
          ' minutes (yours reach ' +
          Math.round(reach) +
          ')',
      );
    if (this.reload === undefined || this.reload > FACE_RELOAD)
      this.say(
        'clock',
        'a clock face needs `refreshMinutes: ' +
          FACE_RELOAD +
          '`' +
          (this.row('poll') ? ', and the same "minutes" in the row of kind poll' : ''),
      );
    if (heavy.length)
      this.say(
        'clock',
        'all entries of a clock face together have ' +
          FACE_PARTS +
          ' parts at the most, or the phone leaves entries out: ' +
          heavy.map(one => one.family + ' has ' + one.parts).join(', ') +
          '. Each node counts in each entry. Draw a dial or a ground in ONE Canvas, many marks as `Dots`, and take the rest out',
      );
  }

  noteClocks() {
    const { v, t0 } = this,
      nodesAt = (family, ms, all = []) => ((this.drawn(v.state, ms, family, true) ?? []).forEach(entry => walk(entry.tree, node => void all.push(node))), all),
      first = new Map(v.families.map(family => [family, nodesAt(family, 0)])),
      saysNow = (nodes, ms) => {
        const at = new Date(t0 + ms),
          there = timesInZones(v.input.code, at).map(seconds => Math.floor(seconds / 60)),
          here = at.getHours() * 60 + at.getMinutes();
        return nodes.some(({ type, text, props }) => type === 'Text' && clockTimesIn(text).some(time => [...there, ...((props.autoSize?.[1] ?? props.fontSize ?? props.style?.fontSize) >= 24 ? [here] : [])].some(now => (now - time.at) % (/^(0?[1-9]|1[0-2]):\d\d$/.test(time.said) ? 720 : 1440) === 0)));
      },
      later = 421 * 60000,
      still = v.families.filter(family => saysNow(first.get(family), 0) && saysNow(nodesAt(family, later), later)),
      withoutAmPm = v.families.filter(family => {
        const clocks = first.get(family).filter(node => node.type === 'TextClock' && node.props.timeZone && (node.props.timeZone !== ZONE || v.input.code.includes(ZONE))).map(node => node.props);
        return clocks.some(one => (/small|tall/.test(family) ? /h/ : /h/i).test(one.format12Hour ?? '') && !clocks.some(other => other.timeZone === one.timeZone && /a/.test(other.format12Hour ?? 'a')));
      });
    if (still.length)
      v.report.notes.push(still.join(', ') + ': a Text says what time it is, and on the phone it stands still between 2 entries, which can come late. Mend it now: make it a `TextClock`, and have the row {"kind": "clock", "origin": "inferred", "every": "second"} too. If it says when the data came, save that time in ctx.state. If it is another time (a departure), leave it');
    if (withoutAmPm.length && v.input.holdsWords !== false)
      v.report.notes.push(withoutAmPm.join(', ') + ': the clock of another zone has no AM or PM (one in a Text stands still), which a phone that is set to 12 hours needs. Unless the person asked for that, set format12Hour to "h:mm a" now. With no room: if ctx.units.hours is 12, a smaller TextClock "a" of that zone beside its time or name. The last way, in small and tall only: "H:mm"');
  }

  checkPoll() {
    const { gets, asked } = this,
      row = this.row('poll');
    if (!row && gets) {
      this.say(
        undefined,
        'load() gets data (fetch, connector.call or claude.ask), and runs again at each reload. Add the row {"kind": "poll", "origin": "inferred", "minutes": ' +
          Math.max(LEAST_POLL, asked ?? 30) +
          '}' +
          (asked === null ? ', and set `refreshMinutes` to the same number' : ''),
      );
    }
    if (!row || this.v.report.faults.some(fault => fault.kind === 'load')) return;
    if (!gets)
      this.say(
        'poll',
        'load() got no data in these checks: it called no fetch, connector.call or claude.ask. Take the row out, or write the load()',
      );
    else if (asked !== row.minutes)
      this.say(
        'poll',
        '"minutes" is ' +
          row.minutes +
          ' and `refreshMinutes` in widget.js is ' +
          (asked ?? 'not there (then it is 30)') +
          '. The 2 are the same number',
      );
  }

  checkRoutine() {
    const { feed } = this.v.input,
      row = this.row('routine') ?? this.row('chat');
    if (feed && !row)
      this.say(
        undefined,
        'widget.json says "feed": true, so a scheduled task or a chat writes its data. Add the row of kind routine or chat (check.mjs --updates prints them), or take "feed" out',
      );
    if (!feed && row) this.say(row.kind, 'widget.json needs "feed": true. Without it the phone never reads data.json');
    if (feed && !this.v.runtime.loadCalls.has('data')) {
      this.say(
        row?.kind ?? 'routine',
        'the phone puts data.json into the widget\'s storage under the key "data", and then runs load(). So load() reads it: `const d = storage.get("data", null)`',
      );
    }
    if (onlyReadsFeed(this.v) && !(this.asked >= FEED_RELOAD) && !this.clocks.some(one => one.every < LEAST_STEP))
      this.say(row?.kind, 'set `refreshMinutes: ' + FEED_RELOAD + '`. New data comes by a push, and the app also looks for it by itself');
  }
}

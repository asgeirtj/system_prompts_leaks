import { isObject, prefix, unique } from './values.mjs';
import { DAY } from './dates.mjs';
import { VITAL } from './limits.mjs';
import { Fault } from './fault.mjs';
import { OTHER_TEXTS } from './input.mjs';
import { tapOf, walk } from './node.mjs';
import { render } from './render.mjs';
import { Lots } from './taps.mjs';

const LAST_DAY = 45,
  CHECKED = new Set([8, 30, LAST_DAY]),
  REST = 21;
const SITTINGS = [9, 20],
  TAPS = 3;
const NEW_SETS = 6;
const FAMILY = 'large';
const BACK = /^(reset|restart|clear|undo|remove|delete|minus|dec|decrement|back|prev|previous|sub|subtract|skip|miss|missed|cancel)$/i;
const TIME = 15000;

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const takesBack = action => action.split(/(?=[A-Z])|[_-]/).some(word => BACK.test(word));
const goesOn = tap => !takesBack(tap.action) && !VITAL.test(tap.action) && !/"value":false/.test(tap.args ?? '');
const firstTree = (v, state, family) => v.runtime.timeline(state, v.context(family), true)[0].tree;

function tapsIn(v, state) {
  const taps = [];
  walk(firstTree(v, state, FAMILY), node => taps.push(tapOf(node, v.actions)));
  return taps.filter(tap => tap && !tap.isOff);
}

function moveTo(v, day, hour) {
  const at = new Date();
  at.setDate(at.getDate() + day);
  at.setHours(0, 0, Math.round(hour * 3600), 0);
  v.moveClock(at.getTime() - Date.now());
  v.daysLater = day;
}

export async function playWeeksOfUse(v) {
  const { weeks, light, hosts, connector, feed } = v.input;
  if (!weeks || light || hosts.length || connector || feed || v.hasFaults || !v.actions.size) return;
  v.runtime.storage.clear();
  const lots = new Lots(362436069n),
    sets = new Set(),
    began = performance.now(),
    hasTime = () => performance.now() - began < TIME,
    drawn = new Map();
  let state = v.state,
    count = 0;
  const when = words => ' ' + words + ' (' + count + (count === 1 ? ' tap' : ' taps') + ' so far)';
  const draw = words => {
    if (!count || v.hasFaults) return;
    drawn.set(when(words), state);
    render(v, state, when(words));
  };
  const load = async () => {
    if (v.runtime.info.hasLoad) state = await v.runtime.run('load', '', null, state, v.context('wide'));
  };
  const tapOneOf = async (taps, tried) => {
    while (taps.length) {
      const tap = lots.leastTried(taps, tried, one => one.action + ' ' + one.shown),
        after = await v.runAction(tap.action, tap.args, state, FAMILY);
      if (after !== state) {
        state = after;
        count += 1;
        return true;
      }
      taps = taps.filter(one => one !== tap);
    }
    return false;
  };
  const rested = REST + ' days past the last tap';
  let day = 1;
  try {
    for (; day <= LAST_DAY && !v.hasFaults && hasTime(); day++) {
      moveTo(v, day, 7.5);
      await load();
      const morning = 'on the morning of day ' + day + ' of use';
      if (CHECKED.has(day)) draw(morning);
      if (count && (day === 2 || day === 10)) {
        drawn.set(when(morning), state);
        await checkYesterday(v, state, when(morning), hasTime);
      }
      if (day % 6 === 5) continue;
      const tried = new Map();
      for (const hour of SITTINGS) {
        let before;
        for (let i = 0; i <= TAPS; i++) {
          moveTo(v, day, hour + i / 90);
          const all = tapsIn(v, state),
            names = new Set(all.map(tap => tap.action)),
            set = [...names].sort().join();
          if (count && !sets.has(set) && sets.size < NEW_SETS) {
            sets.add(set);
            draw('on day ' + day + ' of use');
          }
          const ahead = all.filter(goesOn),
            fresh = before ? ahead.filter(tap => !before.has(tap.action)) : [];
          if (i === TAPS && !fresh.length) break;
          if (!(await tapOneOf(fresh.length ? fresh : ahead.length ? ahead : all.filter(tap => VITAL.test(tap.action)), tried))) break;
          before = names;
        }
      }
      moveTo(v, day, 21.5);
      if (CHECKED.has(day)) draw('on the evening of day ' + day + ' of use');
    }
    if (day > LAST_DAY) {
      moveTo(v, LAST_DAY + REST, 12);
      await load();
      draw(rested);
    }
  } catch (error) {
    const moment = when(day > LAST_DAY ? rested : 'on day ' + day + ' of use');
    drawn.set(moment, state);
    v.report.add('action', error.message, { head: 'action, load or render', state: moment });
  }
  v.daysLater = 0;
  v.moveClock(0);
  if (day <= LAST_DAY && !v.hasFaults) v.report.notes.push('the check ran out of time after day ' + (day - 1) + ' of ' + LAST_DAY + ' days of use, so the later days are not checked');
  const said = new Set();
  v.report.faults = v.report.faults.filter(fault => {
    const key = fault.line.replace(/\d+/g, '#');
    return !said.has(key) && said.add(key);
  });
  const labels = unique([...v.report.faults, ...v.defects.map(defect => defect.fault)].map(fault => fault.state)).filter(label => drawn.has(label));
  for (const label of labels.slice(0, 2)) v.report.notes.push('the state' + label + ': ' + prefix(drawn.get(label) ?? 'the initial state', 300));
}

function withOther(count, date, old, tapped, fresh) {
  const state = {};
  for (const [key, was] of Object.entries(old)) {
    const is = tapped[key],
      [first, today, earlier] = fresh.map(one => one[key]);
    if ([was, is, first ?? {}, today, earlier].every(isObject)) state[key] = withOther(count, date, was, is, [first ?? {}, today, earlier]);
    else if (same(was, is) || !same(is, today)) state[key] = was;
    else if (same(today, earlier) || typeof is === 'object') state[key] = count(was, first);
    else state[key] = date(was, first, is);
  }
  return state;
}

const asSaved = was => was,
  asAtFirst = (was, first) => first,
  oneMore = was => (typeof was === 'number' ? was + 1 : Array.isArray(was) ? [...was, ...was.slice(-1)] : was);

function viewsOf(node, views = new Map()) {
  const key = JSON.stringify([node.type, node.props, node.text]);
  views.set(key, (views.get(key) ?? 0) + 1);
  for (const child of node.children) viewsOf(child, views);
  return views;
}

function lacksLastDay(before, tapped, emptyTapped) {
  const moreIn = (a, b) => [...a.keys()].filter(key => a.get(key) > (b.get(key) ?? 0)),
    inPlace = moreIn(emptyTapped, tapped),
    lacked = moreIn(tapped, before),
    had = moreIn(before, tapped);
  return moreIn(tapped, emptyTapped).some(key => lacked.includes(key)) && (!inPlace.length || inPlace.some(key => had.includes(key)));
}

async function checkYesterday(v, state, label, hasTime) {
  const { storage } = v.runtime,
    kept = [...storage],
    { ahead } = v;
  const restore = () => {
    storage.clear();
    for (const [key, value] of kept) storage.set(key, value);
  };
  const afterTap = (tap, from) => {
    restore();
    const { textsSent } = v;
    v.textsSent = 2 * (2 + OTHER_TEXTS.length);
    return v.runAction(tap.action, tap.args, from, FAMILY).finally(() => (v.textsSent = textsSent));
  };
  const first = v.state ?? v.runtime.firstState();
  if (first === null) return;
  const taps = new Map(tapsIn(v, state).flatMap(tap => (takesBack(tap.action) ? [] : [[tap.action, tap]])));
  v.frozen = Date.now();
  for (const tap of taps.values()) {
    if (!hasTime()) break;
    const randoms = v.runtime.draws();
    try {
      v.moveClock(ahead - DAY);
      const earlier = await afterTap(tap, first);
      v.moveClock(ahead);
      const [old, tapped, ...fresh] = [state, await afterTap(tap, state), first, await afterTap(tap, first), earlier].map(text => JSON.parse(text)),
        other = (count, date) => JSON.stringify(withOther(count, date, old, tapped, fresh)),
        empty = other(asAtFirst, asSaved),
        undated = other(asAtFirst, (was, atFirst, is) => (is === v.frozen + ahead ? was : atFirst));
      if (empty === undated || (await afterTap(tap, other(oneMore, asSaved))) === JSON.stringify(tapped)) continue;
      const emptyTapped = await afterTap(tap, empty),
        tappedAgain = await afterTap(tap, state),
        alike = (a, b, family) => same(firstTree(v, a, family), firstTree(v, b, family)),
        families = v.families.filter(
          family =>
            alike(state, empty, family) &&
            alike(state, undated, family) &&
            alike(JSON.stringify(tapped), tappedAgain, family) &&
            lacksLastDay(...[state, tappedAgain, emptyTapped].map(one => viewsOf(firstTree(v, one, family)))),
        );
      if (!families.length || v.runtime.draws() !== randoms) continue;
      const text =
        "yesterday's taps are not in the picture until the first tap of today: the action " +
        tap.action +
        ' saves them only then. Draw that day from the saved count. In a new widget, write each tap under its own day at once';
      v.note('W22', 1, new Fault('broken', text, { id: 'W22', families, state: label, days: v.daysLater }));
    } catch {
    }
    v.moveClock(ahead);
  }
  v.frozen = undefined;
  restore();
}

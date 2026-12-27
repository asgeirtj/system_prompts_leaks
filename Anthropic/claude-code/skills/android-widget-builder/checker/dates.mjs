export const DAY = 86400000;

export function weeksOf(date) {
  const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12),
    thursday = new Date(noon.getTime() + (3 - ((noon.getDay() + 6) % 7)) * DAY),
    first = new Date(thursday.getFullYear(), 0, 1, 12);
  const start = new Date(date.getFullYear(), 0, 1, 12);
  return {
    iso: 1 + Math.floor(Math.round((thursday - first) / DAY) / 7),
    us: 1 + Math.floor((Math.round((noon - start) / DAY) + start.getDay()) / 7),
    day: 1 + Math.round((noon - start) / DAY),
  };
}

let calendarNames;

export function namesOfCalendar() {
  if (calendarNames) return calendarNames;
  const plain = s => s.toLowerCase().replace(/\.$/, '');
  calendarNames = ['en', 'es', 'fr', 'de', 'it', 'pt', 'nl', 'sv', 'pl', 'ru', 'uk', 'tr', 'he'].map(locale => {
    const days = new Map(),
      months = new Map();
    for (const width of ['long', 'short']) {
      const [day, month] = ['weekday', 'month'].map(part => new Intl.DateTimeFormat(locale, { [part]: width, timeZone: 'UTC' }));
      for (let d = 0; d < 7 && (width === 'long' || locale === 'en'); d++) days.set(plain(day.format(Date.UTC(2023, 0, 1 + d))), d);
      for (let m = 0; m < 12; m++) months.set(plain(month.format(Date.UTC(2023, m, 15))), m);
    }
    return { days, months };
  });
  return calendarNames;
}

export function datedIn(text) {
  const tokens = text.toLowerCase().match(/[\p{L}]+|\d+/gu) ?? [];
  for (const { days, months } of namesOfCalendar()) {
    for (let i = 0; i < tokens.length; i++) {
      if (!days.has(tokens[i])) continue;
      for (let j = Math.max(i - 3, 0); j <= Math.min(i + 3, tokens.length - 1); j++) {
        if (
          j === i ||
          !months.has(tokens[j]) ||
          !tokens.slice(Math.min(i, j) + 1, Math.max(i, j)).every(t => /^(\d{1,2}|de|of|the|den|le|el|il|do|d)$/.test(t))
        )
          continue;
        const found = [j + 1, j - 1, j - 2]
          .filter(k => k !== i && /^\d{1,2}$/.test(tokens[k] ?? ''))
          .map(k => Number(tokens[k]))
          .filter(n => n >= 1 && n <= 31);
        if (found.length) return { weekday: days.get(tokens[i]), month: months.get(tokens[j]), days: found };
      }
    }
  }
  return undefined;
}

export function monthDaysIn(text) {
  const months = namesOfCalendar()[0].months,
    found = [];
  const add = (name, day) => {
    const month = name.toLowerCase() === 'sept' ? 8 : months.get(name.toLowerCase()),
      n = Number(day);
    if (month !== undefined && n >= 1 && n <= 31 && !found.some(f => f.month === month && f.day === n)) found.push({ month, day: n });
  };
  for (const m of text.matchAll(/(?<![\p{L}\d])(\p{L}{3,9})\.? (\d{1,2})(?:st|nd|rd|th)?(?![\d:%°/]|\.\d| ?%)/gu)) add(m[1], m[2]);
  if (!found.length)
    for (const m of text.matchAll(/(?<![\d:.])(\d{1,2})(?:st|nd|rd|th)?\.? (?:of )?(\p{L}{3,9})(?![\p{L}])/gu)) add(m[2], m[1]);
  return found;
}

export const daysBetween = (from, to) =>
  Math.round(
    (new Date(to.getFullYear(), to.getMonth(), to.getDate(), 12) - new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12)) / DAY,
  );

export const timesInZones = (code, now) =>
  [...new Set(code.match(/(?<=["'`])(?:Africa|America|Antarctica|Asia|Atlantic|Australia|Europe|Indian|Pacific)\/[A-Za-z_\/-]+(?=["'`])/g))].flatMap(timeZone => {
    try {
      const [hours, minutes, seconds] = new Intl.DateTimeFormat('en-US', { timeZone, timeStyle: 'medium', hourCycle: 'h23' }).format(now).split(':');
      return [hours * 3600 + minutes * 60 + Number(seconds)];
    } catch {
      return [];
    }
  });

export const HOURS_TOO = /\d\s*(?:h|hr|hrs|hours?)\b/i;

const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*',
  DATED = '(?:' + MONTH + '\\.? \\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}(?:st|nd|rd|th)?\\.? ' + MONTH + '\\.?)';

export const BARE_DATE = new RegExp('^(?:(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*\\.?,? )?' + DATED + '(?:,? \\d{4})?$', 'i');

export const COUNT_AT_DATE = new RegExp(
  '\\b' + DATED + ' (?:in )?\\d{1,3} ?d(?:ays?)?\\b|\\d ?d(?:ays?)?(?: (?:left|to go|away|ago|from now))? ' + DATED + '(?![\\p{L}\\d])',
  'iu',
);

export const WORD_AT_DATE = new RegExp(
  '\\b(?:today|tomorrow|yesterday) ' + DATED + '(?![\\p{L}\\d])|\\b' + DATED + ' (?:today|tomorrow|yesterday)\\b',
  'iu',
);

export function dayCountIn(text) {
  const t = text.toLowerCase();
  const ahead =
    /\bin (\d{1,3}) ?(?:d|days?)\b/.exec(t) ?? /\b(\d{1,3}) ?(?:d|days?) (?:left|to go|away|until|till|remaining|from now)\b/.exec(t);
  if (ahead) return { n: Number(ahead[1]), back: false };
  const back = /\b(\d{1,3}) ?(?:d|days?) ago\b/.exec(t);
  if (back) return { n: Number(back[1]), back: true };
  return /\btomorrow\b/.test(t)
    ? { n: 1, back: false, isWord: true }
    : /\byesterday\b/.test(t)
      ? { n: 1, back: true, isWord: true }
      : /\btoday\b/.test(t)
        ? { n: 0, back: false, isWord: true }
        : undefined;
}

export const MANY =
    '(?:days|hours|hrs|minutes|mins|seconds|secs|weeks|months|years|nights|items|tasks|wins|losses|draws|points|pts|cups|glasses|steps|pages|books|games|sessions|entries|habits|drinks|meals|workouts|runs|laps|reps|sets|rounds|moves|tries|guesses|cards|notes|events|classes|bills|trips|stops)',
  ONE_MANY = new RegExp('(?:^|[·•|(] ?)1 ' + MANY + '\\b', 'i'),
  ONLY_MANY = new RegExp('^' + MANY + '(?: (?:left|to go|ago|away|in a row|today|this week|done|logged))?$', 'i');

export const namesDoses = text => /\b((medicine|medication|pill|vitamin|supplement|prescription|painkiller|caplet|capsule)s?|paracetamol|acetaminophen|ibuprofen|tablets|meds|doses|dose(?! of)|insulin)\b/i.test(text);

const MIXED = /\b(nyquil|dayquil|lemsip|theraflu|excedrin|percocet|vicodin|norco|co-?codamol|beechams|midol|tylenol pm|(mucinex|sudafed|robitussin|benylin|tylenol)( fast-max| max| pe| severe| 4)* (cold|flu|sinus))\b/g;
const HAS = new RegExp(MIXED.source + ',?( which| it)? (has|contains|includes) (acetaminophen|paracetamol)(?=( in it| \\d+ ?mg)?[,;.)])', 'g');

export function sharesSubstance(prompt) {
  const named = prompt.toLowerCase().replace(/\([^)]*(acetaminophen|paracetamol)[^)]*\)/g, inside => (inside.match(MIXED) ? inside.replace(HAS, '$1') : '')),
    products = new Set(named.match(MIXED)).size + /\b(paracetamol|acetaminophen|tylenol|panadol|calpol)\b/.test(named.replace(MIXED, ''));
  return products < 2 || /one shared count/i.test(prompt) ? [] : [{ id: 'W24', amount: 1, text: 'the request names 2 products with acetaminophen (paracetamol). They share 1 count and the lower maximum, never 1 each, and the widget says so: texts/doses.md. Make it so (if only 1 product has it, change nothing), then add "one shared count" to "prompt"' }];
}

export function dueAtAnotherHour(tree, now) {
  const minute = new Date(now).getHours() * 60 + new Date(now).getMinutes(),
    found = [];
  const unpaired = node => {
    const texts = node.type === 'Text' ? [node.text.trim()] : node.children.flatMap(unpaired),
      [time, ...more] = texts.flatMap(text => (/^(due( now)?\W+)?[\d:]+\s?([ap]\.?m?\.?)?$/i.test(text) ? clockTimesIn(text) : [])),
      isNow = texts.some(text => /^due now\b/i.test(text));
    if (!time || !(isNow || texts.some(text => /^due( ·|$)/i.test(text)))) return texts;
    const isOff = at => (ahead => ahead < -180 || (isNow && ahead > 60))(((at - minute + 2160) % 1440) - 720),
      halves = /^(\d|1[0-2]):\d\d$/.test(time.said) ? [time.at, time.at + 720] : [time.at];
    if (texts.length <= 3 && !more.length && !texts.some(text => /^(last|next|then|later|until|by)\b/i.test(text)) && halves.every(isOff))
      found.push({ id: 'W23', amount: 1, text: '"Due now" stands at the dose of ' + time.said + ', hours from the clock. Before its time a dose is next or later. From 1 hour after it, it says "Not logged". Read texts/doses.md. If the person asked to keep a dose due, add "keep doses due" to "prompt"' });
    return texts.map(() => '');
  };
  unpaired(tree);
  return found.slice(0, 1);
}

export function clockTimesIn(text, isRequest = false) {
  const out = [],
    zoned = end =>
      isRequest &&
      /^\s*\(?(?:UTC|GMT|Z\b|[A-Z]{1,4}T\b|UK\b|US\b|\p{L}+ time\b|(?:in|at) \p{Lu}|(?:Eastern|Central|Mountain|Pacific|Atlantic)\b)/u.test(
        text.slice(end, end + 24),
      );
  for (const m of text.matchAll(/(?<![\d:.])(\d{1,2})(?::([0-5]\d))?\s?(a\.?m\.?|p\.?m\.?|(?<=\d)[ap](?![a-z]))(?![a-z])/gi))
    if (Number(m[1]) >= 1 && Number(m[1]) <= 12 && !zoned(m.index + m[0].length))
      out.push({ said: m[0].trim(), at: ((Number(m[1]) % 12) + (/^p/i.test(m[3]) ? 12 : 0)) * 60 + Number(m[2] ?? 0) });
  for (const m of text.matchAll(/(?<![\d:.])([01]?\d|2[0-3]):([0-5]\d)(?![\d:]|\s?[ap]\.?m?\b)/gi))
    if (!zoned(m.index + m[0].length)) out.push({ said: m[0], at: Number(m[1]) * 60 + Number(m[2]) });
  return out;
}

export const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export function weekdaysOf(label) {
  const t = label.trim().toLowerCase().replace(/\.$/, '');
  if (!/^[a-z]{1,9}$/.test(t) || (t.length > 3 && !WEEKDAYS.includes(t) && !['tues', 'thur', 'thurs'].includes(t))) return [];
  return WEEKDAYS.flatMap((name, d) => (name.startsWith(t) ? [d] : []));
}

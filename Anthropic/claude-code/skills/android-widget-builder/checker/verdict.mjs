import { chars, isObject, points, prefix, quote, sorted, unique } from './values.mjs';
import { CELLS, sizesOf } from './sizes.mjs';
import { parseLook } from './art-direction.mjs';
import { Fault, Report, mergedBugs } from './fault.mjs';
import { isToolName, oneLine } from './connectors.mjs';
import { DATA_LIMIT, keysProblem, parseUpdates } from './updates.mjs';
import { inputOf, inputProblem, nameProblem } from './input.mjs';
import { } from './config.mjs';
import { FIRM } from './limits.mjs';
import { validate } from './validate.mjs';
import { isPainted } from './paintings.mjs';

const HOURS_END = 65000;

export async function check(input, options = {}) {
  const began = performance.now(),
    hasTime = () => performance.now() - began < HOURS_END;
  const hard = (kind, texts, more) => Object.assign(new Report(texts.map(text => new Fault(kind, text, more))), { kind: 'hard' });
  if (
    typeof input.name !== 'string' ||
    typeof input.code !== 'string' ||
    !Array.isArray(input.hosts) ||
    !input.hosts.every(h => typeof h === 'string')
  ) {
    return hard('input', ['send name (string), hosts (array of strings), code (string)'], { id: 'INVALID_JSON', head: 'INVALID_JSON' });
  }
  const hosts = sorted(unique(input.hosts.map(h => h.toLowerCase())));
  if (nameProblem(input.name)) return hard('input', [nameProblem(input.name)], { head: 'name' });
  if (input.reads !== undefined && input.connector && input.feed !== true) return hard('connector', ['"reads" counts only inside "connector", beside its "tools". Move it there'], { head: 'connector' });
  const location = input.location === true,
    misplaced = 'a widget gets no location. Take the key out, and the place from the request';
  if (location && misplaced) return hard('input', [misplaced], { head: 'location' });
  const textInput = inputOf(input),
    unfit = textInput === undefined ? undefined : inputProblem({ ...input, hosts });
  if (unfit) return hard('input', [unfit], { head: 'input' });
  const list = undefined,
    refuse = (texts, head = 'connector') => hard('connector', texts, { head }),
    grants = [],
    held = [];
  for (const c of list ?? [input.connector].filter(one => (one ?? null) !== null)) {
    if (
      !isObject(c) ||
      typeof c.name !== 'string' ||
      !Array.isArray(c.tools) ||
      !c.tools.length ||
      !c.tools.every(t => typeof t === 'string')
    ) {
      return refuse(['send {"name": "...", "tools": ["..."]} with at least one tool, or null']);
    }
    const connector = { name: oneLine(c.name, 40), tools: sorted(unique(c.tools)), reads: Array.isArray(c.reads) ? c.reads : [], ...(list && { calledAs: c.name }) },
      replies = list && isObject(options.replies) ? new Map(Object.entries(options.replies)).get(c.name) : options.replies;
    grants.push(connector);
    if (!connector.name || chars(oneLine(c.name, 1000)).length > 40)
      return refuse(['"name" is the name of the connector as Claude\'s settings show it, 1 to 40 characters']);
    if (connector.tools.length > 24) return refuse(['at most 24 tools. List only those that the code calls']);
    const unknown = connector.tools.filter(tool => !isToolName(tool) || tool.startsWith('mcp__'));
    if (unknown.length)
      return refuse(
        unknown.map(
          tool =>
            quote(oneLine(tool, 64), 64) +
            ' is no bare name of a tool' +
            (/^mcp__|:/.test(tool)
              ? '. Give only the last part, after mcp__<connector>__ or <connector>:'
              : ': letters, digits, ".", "_" and "-", 64 at most' + (tool.length > 64 ? '. It has ' + tool.length : '')),
        ),
      );
    if (replies !== undefined && !isObject(replies))
      return hard('input', ['it is an object, {"the bare name of a tool": its result}'], { head: 'replies.json' });
    const unread = Object.keys(replies ?? {}).filter(key => {
      if (!key.includes(' ')) return false;
      try {
        return !isObject(JSON.parse(key.slice(key.indexOf(' ') + 1)));
      } catch {
        return true;
      }
    });
    const strange = Object.keys(replies ?? {}).filter(key => !unread.includes(key) && !connector.tools.includes(key.split(' ')[0]));
    if (strange.length)
      return refuse(
        strange
          .slice(0, 3)
          .map(
            key =>
              'the key ' +
              quote(key, 60) +
              ' names no tool of "tools" in widget.json. A key starts with the bare name of a tool, as it stands there',
          ),
        'replies.json',
      );
    if (unread.length)
      return refuse(
        unread
          .slice(0, 3)
          .map(
            key =>
              'the key ' +
              quote(key, 60) +
              ' cannot be read. A key is the bare name of a tool, or that name, 1 space and the input as JSON: "get_event {\\"id\\": \\"7\\"}"',
          ),
        'replies.json',
      );
    const files = input.code + '\n' + JSON.stringify({ ...input, code: 0, connector: 0, dataFile: 0 }),
      request = typeof input.prompt === 'string' ? input.prompt : '';
    (function gather(v, depth) {
      if (typeof v === 'string') {
        let inner;
        if (depth < 8 && /^\s*[[{]/.test(v))
          try {
            inner = JSON.parse(v);
          } catch {}
        if (inner !== undefined) return gather(inner, depth + 1);
        for (const line of v.split(/\r?\n/)) {
          const s = line.trim();
          if (
            chars(s).length >= 12 &&
            /[ @]/.test(s) &&
            /\p{L}{3}/u.test(s) &&
            (files.includes(s) || files.includes(JSON.stringify(s).slice(1, -1))) &&
            !request.includes(s) &&
            !held.includes(s)
          )
            held.push(s);
        }
      } else if (depth < 8 && v !== null && typeof v === 'object') for (const one of Object.values(v)) gather(one, depth + 1);
    })(replies ?? {}, 0);
  }
  const connector = list ? grants : grants[0];
  let updates;
  const feed = input.feed === true,
    data = feed ? options.data : undefined;
  let fresh;
  if (input.updates !== undefined || options.needsUpdates) {
    const parsed = parseUpdates(input.updates, typeof input.prompt === 'string' ? input.prompt : '', options.holdsWords !== false);
    if (parsed.errors.length) return hard('updates', parsed.errors, { head: '' });
    updates = parsed.rows;
  }
  if (feed) {
    let value;
    try {
      value = JSON.parse(data);
    } catch {}
    const now = new Date().toISOString().slice(0, 19) + 'Z',
      writer = updates?.some(row => row.kind === 'chat') ? 'chat' : 'routine';
    if (typeof data !== 'string')
      return hard(
        'updates',
        ['with "feed": true the folder holds data.json, the data of the first day. It is published with the other 3 files'],
        { id: writer },
      );
    if (!isObject(value) || !data.startsWith('{') || Buffer.byteLength(data) > DATA_LIMIT)
      return hard(
        'updates',
        [
          'data.json is 1 JSON object in UTF-8, with { as its first character, of at most ' +
            DATA_LIMIT +
            ' bytes. The phone takes no other (it has ' +
            Buffer.byteLength(data) +
            ' bytes)',
        ],
        { id: writer },
      );
    if (
      typeof value.at !== 'string' ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?Z$/.test(value.at) ||
      !(Date.parse(value.at) - Date.now() < 600000)
    )
      return hard(
        'updates',
        [
          'data.json has "at", the time at which its content was made, as ISO 8601 in UTC, and not in the future. The time now is "' +
            now +
            '"',
        ],
        { id: writer },
      );
    const keys = writer === 'routine' && options.needsUpdates ? keysProblem(value) : undefined;
    if (keys) return hard('updates', [keys], { id: writer });
    fresh = JSON.stringify({ ...value, at: now });
  }
  const design = options.design !== false,
    painted = isPainted(input.code);
  const { look, problem } = parseLook(input.look);
  const widget = {
    code: input.code,
    hosts,
    connector,
    feed,
    location,
    textInput,
    named: input.name,
    hasMark: input.textSettings === true,
    prompt: typeof input.prompt === 'string' ? input.prompt : '',
    look: look && { ...look, isKept: options.keepsLook === true, manner: look.manner || options.isNamed === true },
    ...options,
    data: fresh,
  };
  const report = await validate({ updates, design, ...widget });
  const known = new Set(report.faults.map(fault => fault.keyAcrossScreens)),
    more = [],
    doubts = [];
  const isSound = report.faults.every(fault => fault.isBug || fault.isSoft || fault.id === 'G35');
  let isShort = false;
  const checkIn = async (cells, fontScale, hours) => {
    if (cells === 'between' && (options.keepsLook || painted)) return;
    const isShown = { least: p => !painted || /small|large/.test(p.family), high: painted ? undefined : p => p.family === 'large', flat: p => p.family === 'wide' }[cells],
      there = await validate({
        ...widget,
        cells,
        fontScale,
        hours,
        hasTime,
        design: design && 'sized',
        light: true,
        pictures: !hours && isShown && options.pictures && { ...options.pictures, schemes: ['light'] },
        days: cells === 'least',
      });
    report.pictures.push(...there.pictures.filter(p => !p.later && isShown(p)).map(p => Object.assign(p, { isSmallest: true, cell: cells })));
    isShort ||= there.isShort;
    const placed = fault =>
      fault.with({ state: hours ? '' : fault.state }).noted(
        'canvas',
        (hours ? fault.state.trim() + ', ' : '') + (fontScale ? 'with ctx.fontScale ' + fontScale + ', ' : '') + 'in the cell ' + sizesOf(cells).filter(s => fault.families.includes(s.family)).map(s => s.family + ' ' + points(s.width) + 'x' + points(s.height)).join(', '),
      );
    for (const fault of there.faults) {
      const counts = fault.kind === 'design' ? cells === 'high' || fault.id === 'S13' || fault.id === 'S17' || (/most|between/.test(cells) && fault.id === 'G11') : fault.kind === 'layout' && (fault.wasBug || cells === 'least' || cells === 'high' || fault.text.startsWith('the content does not fit') || /(\b1?\d|2[0-5])(x\d+)? dp, the smallest tap target/.test(fault.text));
      if ((fault.isSoft && (hours || !counts)) || known.has(fault.keyAcrossScreens)) continue;
      if (fault.kind !== 'design' || cells !== 'between') known.add(fault.keyAcrossScreens);
      (there.hasOldData ? doubts : more).push(fault.families.length ? placed(fault) : fault);
    }
    return there.hours;
  };
  for (const [cells, fontScale] of isSound ? (options.others ?? []) : []) await checkIn(cells, fontScale);
  if (options.otherHours && [...report.faults, ...more].every(fault => fault.isBug || fault.isSoft)) {
    const hours = await checkIn('most', undefined, true);
    for (const cells of hours?.length ? (painted ? ['least'] : Object.keys(CELLS)) : []) if (cells !== 'most') await checkIn(cells, undefined, hours);
    if (doubts.length)
      report.notes.push(
        'with the data on file, at other hours: ' +
          doubts
            .slice(0, 4)
            .map(fault => fault.with({ text: prefix(fault.text, 70) }).line)
            .join(' | ') +
          '. A phone has newer data then, so mend only what it can show too',
      );
    if (isShort) report.notes.push('not all hours of the day were drawn. Give room to the words that show only at some hours');
  }
  const own = [...report.faults, ...more];
  const firstLook = report.faults.findIndex(fault => fault.kind === 'design');
  const rank = fault => (fault.kind === 'design' ? 2 : fault.wasBug ? 1.5 : fault.kind === 'cut' ? 1 : 0);
  const shown = [
    ...more
      .filter(fault => rank(fault) < 2)
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, 8),
    ...more.filter(fault => rank(fault) === 2).sort((a, b) => FIRM.has(b.id) - FIRM.has(a.id)).slice(0, 4),
  ];
  report.faults.splice(firstLook < 0 ? report.faults.length : firstLook, 0, ...shown);
  report.faults = mergedBugs(report.faults);
  if (problem && design && !painted) report.add('design', problem, { head: 'design(look)' });
  report.kind = !report.faults.length
    ? 'pass'
    : report.faults.every(fault => fault.kind === 'design')
      ? 'design'
      : own.every(fault => fault.isSoft)
        ? 'soft'
        : 'hard';
  if (held.length)
    report.notes.push(
      'widget.js or widget.json holds ' +
        held
          .slice(0, 3)
          .map(s => quote(s, 40))
          .join(', ') +
        ', which also ' +
        (held.length > 1 ? 'stand' : 'stands') +
        " in replies.json. If that is content of the person (a subject, a name, an address), take it out: the files go into an artifact, and all that is shown comes from connector.call at run time. A fixed word of the service, a text that you made up or the code's own query can stay",
    );
  return report;
}

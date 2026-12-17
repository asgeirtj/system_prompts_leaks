import { APP } from './limits.mjs';
import { isObject, jsonText, noQuotes, own, prefix } from './values.mjs';
import { ASKS_FIRST } from './config.mjs';

const refusalOf = (message, no = false) => ({ message, no });

export const oneLine = (text, limit) =>
  prefix(
    String(text)
      .replace(/[\p{Cc}\p{Cf}`]/gu, ' ')
      .split(' ')
      .filter(Boolean)
      .join(' '),
    limit,
  );

export const unquoted = (text, limit) => noQuotes(oneLine(text, limit));

export const isToolName = text => /^[0-9A-Za-z._-]{1,64}$/.test(text);

export function connectorReply(root, tool) {
  if (!isObject(root)) throw refusalOf('connector: ' + tool + ' gave no result');
  const blocks = Array.isArray(root.content) && root.content.every(isObject) ? root.content : [];
  const text = blocks
    .filter(block => block.type === 'text' && typeof block.text === 'string')
    .map(block => block.text)
    .join('\n');
  if (root.is_error === true) throw refusalOf(tool + ': ' + prefix(text, 300));
  return { text, body: JSON.stringify(root) };
}

const IN_BLOCKS = /^(outlook_\w+_search|chat_message_search|sharepoint_(search|folder_search|get_lists|get_list_items)|teams_list_(chats|channel_messages)|onenote_list_\w+)$/;
export const isHit = block => isObject(block) && !['moreResults', 'totalResultCount', 'truncated', 'columnsNotRead'].some(key => key in block);

function blocksOf(sample) {
  if (Array.isArray(sample)) return sample;
  if (isObject(sample)) {
    if (own(sample, '__text') !== undefined || own(sample, '__data') !== undefined) return blocksOf(sample.__text || (sample.__data ?? ''));
    const key = Object.keys(sample).find(name => Array.isArray(sample[name])),
      { [key]: list, ...rest } = sample;
    return !list ? [sample] : !isHit(rest) ? [...list, rest] : rest.id || rest.uri || Object.keys(rest).length > 2 ? [sample] : list;
  }
  const text = String(sample),
    blocks = [];
  let [start, done, depth, isQuoted] = [0, 0, 0, false];
  const note = end => /\w/.test(text.slice(done, end)) && blocks.push(text.slice(done, end).trim());
  for (let at = 0; at < text.length; at++) {
    if (isQuoted) text[at] === '\\' ? at++ : (isQuoted = text[at] !== '"');
    else if (text[at] === '"') isQuoted = depth > 0;
    else if (text[at] === '{' && (depth || /^\s*"/.test(text.slice(at + 1, at + 40)))) start = depth++ ? start : at;
    else if (text[at] === '}' && depth && !--depth)
      try {
        const value = JSON.parse(text.slice(start, at + 1));
        note(start);
        blocks.push(value);
        done = at + 1;
      } catch {}
  }
  note();
  return blocks.length === 1 && isObject(blocks[0]) ? blocksOf(blocks[0]) : blocks;
}

const asBlocks = blocks => ({ content: blocks.map(block => ({ type: 'text', text: typeof block === 'string' ? block : JSON.stringify(block) })) });

const asSent = sample =>
  isObject(sample) && own(sample, '__error') !== undefined
    ? { content: [{ type: 'text', text: String(sample.__error) }], is_error: true }
    : isObject(sample) && (own(sample, '__text') !== undefined || own(sample, '__data') !== undefined)
      ? { content: [{ type: 'text', text: String(sample.__text ?? '') }], structured_content: sample.__data }
      : { content: [{ type: 'text', text: typeof sample === 'string' ? sample : JSON.stringify(sample) }] };

const parsed = sample => {
  try {
    return typeof sample === 'string' ? JSON.parse(sample) : sample;
  } catch {}
};
const rowsIn = sample => {
  const rows = typeof sample === 'string' && parsed(sample) === undefined && /}\s*{/.test(sample) ? blocksOf(sample) : parsed(sample);
  return Array.isArray(rows) && rows.length && rows.every(isObject) ? rows : undefined;
};
const textBlocks = rows => rows.map(row => ({ type: 'text', text: JSON.stringify(row, null, 2) }));
export const FORMS = {
  'its text also inside data.result': sample => ({ ...asSent(sample), structured_content: { result: asSent(sample).content[0].text } }),
  'its list inside data.result': sample => Array.isArray(parsed(sample)) && { ...asSent(sample), structured_content: { result: parsed(sample) } },
  '1 object after the other': sample => rowsIn(sample) && { content: textBlocks(rowsIn(sample)) },
  'an empty text, and all in data': sample => isObject(parsed(sample)) && { content: [], structured_content: parsed(sample) },
  'only 1 object': sample => rowsIn(sample) && { content: textBlocks(rowsIn(sample).slice(0, 1)), plain: asSent(rowsIn(sample).slice(0, 1)) },
  'an empty text and {result: []}': sample => rowsIn(sample) && { content: [], structured_content: { result: [] }, plain: asSent([]) },
};

function bared(sample, depth = 0) {
  if (typeof sample === 'string' && depth === 0) {
    let inner;
    if (/^\s*[[{]/.test(sample))
      try {
        inner = JSON.parse(sample);
      } catch {}
    return isObject(inner) || Array.isArray(inner) ? JSON.stringify(bared(inner, 0)) : sample;
  }
  if (Array.isArray(sample)) return sample.some(item => item !== null && typeof item === 'object') ? [] : sample;
  if (isObject(sample) && depth < 4)
    return Object.fromEntries(Object.entries(sample).map(([key, value]) => [key, bared(value, depth + 1)]));
  return sample;
}

function withNothingFound(sent, tool, keepsLists) {
  const emptied = data => {
    if (!isObject(data)) return data;
    if (!keepsLists && tool !== 'list_events') return {};
    const rest = { ...(tool === 'list_events' && { summary: 'Home', updated: '2026-01-01T00:00:00Z', timeZone: 'UTC', accessRole: 'owner' }), ...data, nextPageToken: undefined };
    for (const key of Object.keys(data)) if (Array.isArray(data[key]) && key !== 'defaultReminders') rest[key] = keepsLists ? [] : undefined;
    return rest;
  };
  let [{ text }] = sent.content;
  try {
    text = JSON.stringify(emptied(JSON.parse(text)));
  } catch {}
  return sent.is_error ? sent : { content: [{ type: 'text', text }], structured_content: emptied(sent.structured_content) };
}

function filled(sample, input, most) {
  const text = JSON.stringify(input),
    [, from, to] = (/range[^"]*":\[?"(?:[^"]*!)?\$?[A-Z]{0,3}\$?(\d*)(?:C\d+)?:\$?[A-Z]{0,3}\$?(\d*)(?:C\d+)?"/i.exec(text) ?? []).map(Number),
    limits = text.matchAll(/"(?:limit|first|last|count|top|take|size|n|num_?results|per_?page|page_?size|max_?(?:results?|items|count|records|rows|size))\\*": ?\\*"?(\d+)|\b(?:limit |first: ?|last: ?)(\d+)/gi),
    isLater = /"(?:offset|skip|after|\w*cursor|\w*page_?token)":"?[^"0n,}]|"page":"?(?:[2-9]|\d\d)/i.test(text),
    asked = isLater ? 0 : to ? Math.min(to, 1001) - (from || 1) + 1 : Math.max(0, ...[...limits].map(found => +(found[1] ?? found[2]))) || undefined;
  const repeat = (rows, size, keys) => {
    const ids = keys.filter(key => new Set(rows.map(row => row?.[key])).size === rows.length),
      top = key => Math.max(...rows.map(row => +row[key])),
      another = (id, key, i) => (typeof id === 'number' ? top(key) + i : top(key) < 1e15 ? String(top(key) + i) : id.slice(0, id.length > 11 ? -4 : undefined) + String(i).padStart(4, '0')),
      copy = (row, i) => (ids.length ? Object.assign(Array.isArray(row) ? [...row] : { ...row }, Object.fromEntries(ids.map(key => [key, another(row[key], key, i)]))) : row);
    return Array.from({ length: Math.max(size, rows.length) }, (_, i) => (i < rows.length ? rows[i] : copy(rows[i % rows.length], i)));
  };
  const table = (all, head = from > 1 ? 0 : 1, rows = all.slice(head), first = rows[0]?.[0] === '' ? 1 : 0) => [
    ...all.slice(0, head),
    ...(rows.length ? repeat(rows, Math.min(most, (asked ?? Infinity) - (to ? head : 0)), rows.every(row => /^(?=.*\d)(?!\d{4}-\d\d-|.*:\d\d)[#\w.:@-]{4,200}$/.test(row?.[first])) ? [first] : []) : []),
  ];
  const ofText = value => {
    const lines = value.replace(/\n+$/, '').split('\n'),
      isRule = line => /^[\s|:-]+$/.test(line ?? '');
    for (const mark of lines.length > 2 ? ['|', '\t', ','] : []) {
      const cells = lines.at(-1).split(mark).length,
        at = lines.findLastIndex(line => line.split(mark).length !== cells || isRule(line)) + 1;
      if (cells < 3 || lines.length - at < 3 || (mark === ',' && (at || /[.!?]$/m.test(value)))) continue;
      const head = isRule(lines[at - 1]) && /\w/.test(lines[at - 2] ?? '') ? 0 : 1;
      return () => [...lines.slice(0, at), ...table(lines.slice(at).map(line => line.split(mark).map(cell => cell.trim())), head).map(row => (mark === '|' ? row.join(' | ').trim() : row.join(mark)))].join('\n');
    }
  };
  const ofList = value =>
    Array.isArray(value[0])
      ? () => table(value)
      : value.every(isObject) && value.length
        ? () => repeat(value, Math.min(most, asked ?? APP.rows + 5), Object.keys(value[0]).filter(key => /^(g?u?u?id|key|number|ts)$|(_id|Id|ID)$/.test(key) && value.every(row => ['string', 'number'].includes(typeof row[key]))))
        : undefined;
  let data = sample;
  if (typeof sample === 'string' && /^\s*[[{]/.test(sample))
    try {
      data = JSON.parse(sample);
    } catch {}
  const root = { data: structuredClone(data) };
  let best;
  (function look(parent, depth) {
    for (const [key, value] of Object.entries(parent)) {
      const fill = typeof value === 'string' ? ofText(value) : Array.isArray(value) ? ofList(value) : undefined,
        weight = fill && JSON.stringify(value).length / (value.length < 3 ? 9 : 1);
      if (weight > (best?.weight ?? 0)) best = { parent, key, fill, weight };
      if (value !== null && typeof value === 'object' && depth < 5) look(value, depth + 1);
    }
  })(root, 0);
  if (best) best.parent[best.key] = best.fill();
  return data === sample ? root.data : JSON.stringify(root.data);
}

export const callOf = (action, args) => JSON.stringify([action, ...Object.keys(isObject(args) ? args : {}).filter(key => key !== 'value').sort()]);

export const SECOND_WRITE = 'a second write in one tap. With claude.ask or a tool that sends (for fetch, also with `feed`) the app can ask the person before a write, and only once in a tap: give each write its own tap';

const wordsOf = name => name.replace(/[A-Z][a-z]|(?<![A-Z])[A-Z]/g, '_$&').toLowerCase().split(/[^a-z]+/).filter(Boolean),
  CHANGES = /^(ack(nowledge)?|add|alter|append|approve|archive|cancel|checkout|claim|clear|close|complete|consume|create|del(ete)?|drop|edit|exec(ute)?|graphql|insert|make|mark|merge|modify|mutation|new|patch|pay|pop|purge|push|put|remove|rename|replace|reset|save|seen|send|set|shared?|sql|subscribe|trash|truncate|update|upload|upsert|write)$/;
export function readsByName(tool, connector) {
  const words = wordsOf(tool);
  return /^(fetch|find|get|list|read|search)$/.test(words[wordsOf(connector).includes(words[0]) ? 1 : 0]) && !words.some(word => CHANGES.test(word) || /^(and|or|then)$/.test(word));
}
const namesAChange = value =>
  typeof value === 'string'
    ? /\bmutation\b/i.test(value) || (!/^New \p{Lu}/u.test(value) && [CHANGES, /^(move|post|reply|toggle)$/].some(form => form.test(wordsOf(value.slice(0, 40))[0])))
    : Object.entries(value ?? {}).some(([key, one]) => (one && wordsOf(key).some(word => CHANGES.test(word))) || namesAChange(one));

const sends = tool => (/draft/i.test(tool) ? /send/i : /send(?!er)|repl(y|ies)|forward|shar(e(?!point)|ing)|invit|vacation|schedule.?message|outlook.*event/i).test(tool);

export class Gate {
  static callsInOneRun = APP.connectorCalls;
  static inputLimit = APP.connectorInput;
  static resultLimit = APP.connectorResult;
  constructor(grant, replies, asksClaude) {
    this.asksClaude = asksClaude;
    this.armed = null;
    this.name = grant.name;
    this.loaded = new Map();
    this.toldToWrite = new Set();
    this.grant = grant;
    this.tools = grant.tools;
    this.run = null;
    this.turn = 0;
    this.count = 0;
    this.memo = new Map();
    this.writes = 0;
    this.writers = new Set();
    this.isOut = false;
    this.isUnmarked = false;
    this.isBare = false;
    this.bareMemo = new Map();
    this.isFull = false;
    this.leavesListsOut = /^(gmail|google (calendar|drive))\b/i.test(grant.name);
    this.isMicrosoft = /microsoft|365|office|outlook|teams|sharepoint|onedrive/i.test(grant.name);
    this.searches = [];
    this.findsNothing = null;
    this.samples = new Map();
    this.reads = new Set();
    for (const [key, sample] of Object.entries(isObject(replies) ? replies : {})) {
      const at = key.indexOf(' '),
        tool = at < 0 ? key : key.slice(0, at);
      let input = '';
      if (at >= 0)
        try {
          input = ' ' + jsonText(JSON.parse(key.slice(at + 1)));
        } catch {
          continue;
        }
      this.samples.set(tool + input, sample);
      this.reads.add(tool);
    }
  }
  begin(kind, tap) {
    this.run = kind;
    this.tap = tap;
    this.turn += 1;
    this.count = 0;
    this.hasUsedTap = false;
    this.searches = [];
  }
  end() {
    if (this.run === 'action' && !this.hasUsedTap) this.armed = null;
    this.run = null;
  }
  isRead(name) {
    return this.reads.has(name) && !this.isUnmarked;
  }
  call(name, text, run = this.run) {
    if (!this.tools.includes(name))
      throw refusalOf('connector: ' + oneLine(name, 64) + " is not in this widget's list of " + this.name + ' tools');
    let value;
    try {
      value = JSON.parse(text);
    } catch {}
    if (Buffer.byteLength(text) > Gate.inputLimit || !isObject(value))
      throw refusalOf('connector: the input of ' + name + ' must be an object of at most 16 KB');
    const key = name + ' ' + jsonText(value),
      isRead = this.isRead(name);
    if (namesAChange(value)) this.toldToWrite.add(name);
    if (!run) throw refusalOf('connector: call it in load() or in an action, and await it');
    if (this.isUnmarked && run !== 'action') {
      this.refused.add(name);
      throw refusalOf('connector: ' + name + ' changes things, so it runs only in an action, after a tap');
    }
    if (!isRead && run !== 'action') {
      this.unsampled ??= name;
      throw refusalOf(
        'connector: ' +
          name +
          ' changes things, so it runs only in an action, after a tap. (It counts so here because replies.json has no result of it. If it only reads: ' +
          (ASKS_FIRST
            ? "FIRST THE PERSON'S YES, step 1 of the rules below, also for a widget that the person already has. Then get a sample of its result, steps 2 to 4"
            : 'get a sample of its result, steps 1 to 3 of the rules below') +
          ')',
      );
    }
    if (run !== 'action') this.loaded.set(this.grant, new Set(this.loaded.get(this.grant)).add(name));
    if ((this.count += 1) > Gate.callsInOneRun) throw refusalOf('connector: at most ' + Gate.callsInOneRun + ' calls in one run');
    const memo = this.isBare ? this.bareMemo : this.memo;
    const sample = this.samples.has(key) ? this.samples.get(key) : this.samples.get(name),
      isListed = IN_BLOCKS.test(name) ? !value.itemId && !value.recent && !value.notebookUrl : /^teams:.*\/messages\/?$|^mail:\/+folders\/?$/.test(value.uri),
      isFolder = name === 'read_resource' && Array.isArray(sample) && sample.every(line => typeof line === 'string'),
      blocks = this.isMicrosoft && (isListed || isFolder) && sample !== undefined && sample?.__error === undefined ? blocksOf(sample) : undefined;
    const isSearch = isRead && (this.isMicrosoft ? isListed && blocks !== undefined : /^(search|list)_(?!labels|calendars)/.test(name)),
      findsNothing = isSearch && this.searches.push(name) - 1 === this.findsNothing?.at;
    const formed = isRead && this.form && sample !== undefined && !['__text', '__data', '__error'].some(key => isObject(sample) && own(sample, key) !== undefined) && FORMS[this.form](sample);
    if (formed) return connectorReply(((this.formed = formed), (this.isPlain && formed.plain) || formed), name);
    if (isRead && !this.isOut && !findsNothing && memo.has(key)) return memo.get(key);
    if (!isRead) {
      this.writers.add(this.tap);
      if (!this.asksClaude) {
        if (this.hasUsedTap) throw this.hasSent && sends(name) ? refusalOf(SECOND_WRITE) : refusalOf('the person said no, or this tap has had its one question', true);
        this.hasUsedTap = true;
        this.hasSent = sends(name);
        this.armed = this.armed === key ? null : key;
        if (this.armed) throw refusalOf('this needs a second tap', 'tap');
      }
      this.writes++;
      this.byTap?.add(name);
      return { text: '', body: '' };
    }
    if (this.isOut) throw refusalOf('Open Claude, then try again.');
    if (this.isFull) {
      const [longest] = [...this.samples].filter(([at]) => at.startsWith(name + ' ')).map(([, kept]) => kept).sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length);
      const page = /^sharepoint_get/.test(name) ? 100 : /^outlook|chat/.test(name) ? 25 : 50,
        fill = most => (blocks ? asBlocks([...filled(blocks.filter(isHit), value, most), ...blocks.filter(block => !isHit(block))]) : asSent(filled(sample ?? longest, value, most)));
      let sent;
      for (let most = blocks ? page : 1000, size = Infinity; most >= 1 && size > Gate.resultLimit; most = Math.floor(Math.min(0.9, Gate.resultLimit / size) * most))
        size = Buffer.byteLength(JSON.stringify((sent = fill(most))));
      return this.memo.set(key, connectorReply(sent, name)).get(key);
    }
    if (sample === undefined)
      throw refusalOf(
        'connector: replies.json has no result of ' +
          name +
          ' for the input ' +
          prefix(jsonText(value), 200) +
          '. Save one under "' +
          name +
          ' {the input}". Or save one under "' +
          name +
          '" alone, which then answers each input. The rules below say how',
      );
    if (/^gmail\b/i.test(this.name) && text.includes('METADATA_ONLY') && !this.samples.has(key) && /\b(subject|snippet)\\*":/.test(JSON.stringify(sample)))
      throw refusalOf(
        'connector: with METADATA_ONLY ' +
          name +
          ' sends no subject and no snippet, and its result in replies.json has them. Put MINIMAL in the place of METADATA_ONLY in that value (for drafts: DRAFT_VIEW_FULL), or take them out of the result',
      );
    if (findsNothing) return connectorReply(blocks ? asBlocks(this.findsNothing.blocks(blocks)) : withNothingFound(asSent(sample), name, this.findsNothing.keepsLists), name);
    if (this.isBare) {
      const reply = connectorReply(blocks ? asBlocks([]) : asSent(bared(sample)), name);
      memo.set(key, reply);
      return reply;
    }
    const sent = blocks ? asBlocks(blocks) : asSent(sample);
    if (Buffer.byteLength(JSON.stringify(sent)) > Gate.resultLimit)
      throw refusalOf('connector: the result of ' + name + ' is over 256 KB. Ask for fewer items or fields');
    const reply = connectorReply(sent, name);
    this.memo.set(key, reply);
    return reply;
  }
}

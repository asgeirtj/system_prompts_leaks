import { SWIFT } from "./swift.mjs";
import { isObject, jsonText, noQuotes, own, prefix } from "./values.mjs";
import { ASKS_FIRST } from "./config.mjs";
import { askedFor } from "./long-lists.mjs";
const refusalOf = (message, needsConfirm = false) => ({ message, needsConfirm });
export const oneLine = (text, limit) => prefix(String(text).replace(/[\p{Cc}\p{Cf}`]/gu, " ").split(" ").filter(Boolean).join(" "), limit);
export const unquoted = (text, limit) => noQuotes(oneLine(text, limit));
export const isToolName = (text) => /^[0-9A-Za-z._-]{1,64}$/.test(text);
export const loadsByTap = (code) => code.includes("byTap") && code.includes("only in an action");
export function connectorReply(root, tool) {
  if (!isObject(root))
    throw refusalOf("connector: " + tool + " gave no result");
  const blocks = Array.isArray(root.content) && root.content.every(isObject) ? root.content : [];
  const text = blocks.filter((block) => block.type === "text" && typeof block.text === "string").map((block) => block.text).join(`
`);
  if (root.is_error === true)
    throw refusalOf(tool + ": " + prefix(text, 300));
  return { text, body: JSON.stringify(root) };
}
const asSent = (sample) => isObject(sample) && own(sample, "__error") !== undefined ? { content: [{ type: "text", text: String(sample.__error) }], is_error: true } : isObject(sample) && (own(sample, "__text") !== undefined || own(sample, "__data") !== undefined) ? { content: [{ type: "text", text: String(sample.__text ?? "") }], structured_content: sample.__data } : { content: [{ type: "text", text: typeof sample === "string" ? sample : JSON.stringify(sample) }] };
const BLOCK_PER_ITEM = new Set([
  "outlook_email_search",
  "outlook_calendar_search",
  "chat_message_search",
  "teams_list_chats",
  "teams_list_channel_messages",
  "sharepoint_search",
  "sharepoint_folder_search",
  "sharepoint_get_lists",
  "sharepoint_get_list_items",
  "onenote_list_pages"
]);
function bared(sample, depth = 0) {
  if (typeof sample === "string" && depth === 0) {
    let inner;
    if (/^\s*[[{]/.test(sample))
      try {
        inner = JSON.parse(sample);
      } catch {}
    return isObject(inner) || Array.isArray(inner) ? JSON.stringify(bared(inner, 0)) : sample;
  }
  if (Array.isArray(sample))
    return sample.some((item) => item !== null && typeof item === "object") ? [] : sample;
  if (isObject(sample) && depth < 4)
    return Object.fromEntries(Object.entries(sample).map(([key, value]) => [key, bared(value, depth + 1)]));
  return sample;
}
export const GOOGLE_LISTS = {
  search_threads: "threads",
  list_drafts: "drafts",
  list_events: "events",
  search_events: "events",
  search_files: "files",
  list_recent_files: "files"
};
function changed(sample, change) {
  const part = (key) => isObject(sample) ? own(sample, key) : undefined;
  if (part("__error") !== undefined)
    return sample;
  if (part("__data") !== undefined)
    return { ...sample, __data: change(sample.__data) };
  const text = part("__text") ?? sample;
  try {
    return JSON.stringify(change(typeof text === "string" ? JSON.parse(text) : text));
  } catch {
    return sample;
  }
}
function withNothing(data, tool, leavesOut) {
  const list = GOOGLE_LISTS[tool];
  if (!isObject(data) || !Array.isArray(own(data, list)))
    return data;
  if (leavesOut && tool !== "list_events")
    return {};
  const rest = Object.entries(data).filter(([key]) => key !== list && key !== "nextPageToken");
  return {
    ...tool === "list_events" && { timeZone: "UTC", defaultReminders: [{ method: "popup", minutes: 10 }] },
    ...Object.fromEntries(rest),
    ...!leavesOut && { [list]: [] }
  };
}
const withNoSubjects = (data) => JSON.parse(JSON.stringify(data), (key, value) => /^(subject|snippet|plaintext_?body|html_?body)$/i.test(key) ? undefined : value);

export class Gate {
  static callsInOneRun = SWIFT.Connectors.maximumCallsPerRun;
  static inputLimit = SWIFT.Connectors.inputLimit;
  static resultLimit = SWIFT.Connectors.resultLimit;
  static confirmWindow = SWIFT.Connectors.confirmWindow * 1000;
  constructor(grant, replies, long) {
    this.long = long;
    this.name = grant.name;
    this.tools = grant.tools;
    this.run = null;
    this.turn = 0;
    this.count = 0;
    this.memo = new Map;
    this.armed = null;
    this.hasUsedTap = false;
    this.writes = 0;
    this.writers = new Set;
    this.isOut = false;
    this.unmarked = null;
    this.calledInLoad = new Set;
    this.isBare = false;
    this.bareMemo = new Map;
    this.isBareKnown = undefined;
    this.isMicrosoft = /microsoft|365|outlook/i.test(grant.name);
    this.isGoogle = /^(gmail|google)\b/i.test(grant.name);
    this.lists = [];
    this.nothing = null;
    this.noSubjects = new Set;
    this.cutsSubjects = false;
    this.samples = new Map;
    this.reads = new Set;
    for (const [key, sample] of Object.entries(isObject(replies) ? replies : {})) {
      const at = key.indexOf(" "), tool = at < 0 ? key : key.slice(0, at);
      let input = "";
      if (at >= 0)
        try {
          input = " " + jsonText(JSON.parse(key.slice(at + 1)));
        } catch {
          continue;
        }
      this.samples.set(tool + input, sample);
      this.reads.add(tool);
    }
  }
  begin(kind) {
    this.run = kind;
    this.turn += 1;
    this.count = 0;
    this.hasUsedTap = false;
    this.lists = [];
  }
  end() {
    this.run = null;
  }
  call(name, text, run = this.run) {
    if (!this.tools.includes(name))
      throw refusalOf("connector: " + oneLine(name, 64) + " is not in this widget's list of " + this.name + " tools");
    let value;
    try {
      value = JSON.parse(text);
    } catch {}
    if (Buffer.byteLength(text) > Gate.inputLimit || !isObject(value))
      throw refusalOf("connector: the input of " + name + " must be an object of at most 16 KB");
    const key = name + " " + jsonText(value), isRead = this.reads.has(name) && !this.unmarked;
    if (!run)
      throw refusalOf("connector: call it in load() or in an action, and await it");
    if (!isRead && run !== "action") {
      if (this.unmarked)
        throw refusalOf("connector: " + name + " changes things, so it runs only in an action, after a tap");
      throw refusalOf("connector: " + name + " changes things, so it runs only in an action, after a tap. (It counts so here because replies.json has no result of it. If it only reads: " + (ASKS_FIRST ? "FIRST ASK THE PERSON, step 1 of the rules below, also for a widget that the person already has. Then get a sample of its result, steps 2 to 4" : "get a sample of its result, steps 1 to 3 of the rules below") + ")");
    }
    if (run === "load")
      this.calledInLoad.add(name);
    if ((this.count += 1) > Gate.callsInOneRun)
      throw refusalOf("connector: at most " + Gate.callsInOneRun + " calls in one run");
    if (this.isGoogle && isRead && own(GOOGLE_LISTS, name) && !value.pageToken && !this.lists.includes(key))
      this.lists.push(key);
    const place = this.lists.indexOf(key);
    const memo = this.nothing || this.cutsSubjects ? new Map : this.isBare ? this.bareMemo : this.memo;
    if (isRead && !this.isOut && memo.has(key))
      return memo.get(key);
    if (!isRead) {
      if (this.hasUsedTap)
        throw refusalOf(name + " needs a second tap", true);
      this.hasUsedTap = true;
      const now = Date.now(), isSecond = this.armed !== null && this.armed.key === key && now - this.armed.at <= Gate.confirmWindow && now >= this.armed.at;
      this.armed = isSecond ? null : { key, at: now };
      if (!isSecond)
        throw refusalOf(name + " needs a second tap", true);
      this.writes++;
      if (this.unmarked !== "sent" || !this.reads.has(name))
        return { text: "", body: "" };
    }
    if (this.isOut)
      throw refusalOf("Open Claude, then try again.");
    if (this.long)
      return this.longReply(name, key, value);
    let sample = this.samples.has(key) ? this.samples.get(key) : this.samples.get(name);
    if (sample === undefined)
      throw refusalOf("connector: replies.json has no result of " + name + " for the input " + prefix(jsonText(value), 200) + '. Save one under "' + name + ' {the input}". Or save one under "' + name + '" alone, which then answers each input. The rules below say how');
    if (this.isGoogle && !this.samples.has(key) && [value.view, value.messageFormat].some((v) => typeof v === "string" && v.endsWith("METADATA_ONLY"))) {
      this.noSubjects.add(name);
      if (this.cutsSubjects)
        sample = changed(sample, withNoSubjects);
    }
    if (place >= 0 && this.nothing && (this.nothing.at ?? place) === place)
      sample = changed(sample, (data) => withNothing(data, name, this.nothing.leavesOut));
    if (this.isBare) {
      const isKnown = this.isMicrosoft && /^outlook_(email|calendar)_search$/.test(name);
      this.isBareKnown = isKnown && this.isBareKnown !== false;
      const reply = connectorReply(this.sent(name, value, isKnown ? [] : bared(sample)), name);
      memo.set(key, reply);
      return reply;
    }
    const sent = this.sent(name, value, sample);
    if (Buffer.byteLength(JSON.stringify(sent)) > Gate.resultLimit)
      throw refusalOf("connector: the result of " + name + " is over 256 KB. Ask for fewer items or fields");
    const reply = connectorReply(sent, name);
    memo.set(key, reply);
    return reply;
  }
  sent(tool, input, sample) {
    const isSplit = this.isMicrosoft && Array.isArray(sample) && (tool === "read_resource" ? /^teams:.*\/messages\/?$|^mail:\/+folders\/?$/.test(input.uri) || typeof sample[0] === "string" : BLOCK_PER_ITEM.has(tool));
    return isSplit ? { content: sample.flatMap((item) => asSent(item).content) } : asSent(sample);
  }
  longReply(name, key, value) {
    const size = (sample) => Buffer.byteLength(JSON.stringify(asSent(sample))), ofTool = [...this.samples].filter(([known]) => known.split(" ")[0] === name).map(([, sample]) => sample), sample = this.samples.get(this.long.asOnFile(key)) ?? this.samples.get(name) ?? ofTool.sort((a, b) => size(b) - size(a))[0], long = (part) => this.long.of(part, askedFor(Object.entries(value)), Math.floor(0.8 * Gate.resultLimit / size(sample)));
    const isWrapped = isObject(sample) && ["__error", "__text", "__data"].some((part) => own(sample, part) !== undefined);
    return connectorReply(this.sent(name, value, isWrapped ? Object.fromEntries(Object.entries(sample).map(([k, part]) => [k, long(part)])) : long(sample)), name);
  }
}

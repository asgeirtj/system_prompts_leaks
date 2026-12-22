import vm from "node:vm";
import { skillFile } from "./root.mjs";
import { isObject, obj, or, own, prefix } from "./values.mjs";
import { iconPaths } from "./icons.mjs";
import { decodeNode } from "./node.mjs";
import { LIMITED, NO_WRITE, isOverride, refusal, siteLimit } from "./host-fetch.mjs";
import { Gate } from "./connectors.mjs";
import { askedFor } from "./long-lists.mjs";
import { ESPN, goneSource, scheduleBytes } from "./sources.mjs";
import { SWIFT } from "./swift.mjs";
const PRELUDE = skillFile("checker/prelude.js");
export const lettersOf = (text) => text.replace(/\\u[\da-f]{4}|\\[nrt]|\P{L}/giu, "");
export const PRIVACY_TEXT = skillFile("texts/connector.md", (text) => lettersOf(/starts with: "([^"]+)"/.exec(text)[1]));

class Failure extends Error {
  #isOwn;
  static holds = (value) => Object(value) === value && (#isOwn in value);
}
function isTimeout(error) {
  try {
    return error?.code === "ERR_SCRIPT_EXECUTION_TIMEOUT";
  } catch {
    return false;
  }
}
function jsonDepth(text) {
  let depth = 0, deepest = 0, isInString = false;
  for (let i = 0;i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (isInString) {
      if (c === 92)
        i += 1;
      else if (c === 34)
        isInString = false;
    } else if (c === 34)
      isInString = true;
    else if (c === 123 || c === 91) {
      if (++depth > deepest)
        deepest = depth;
    } else if (c === 125 || c === 93)
      depth -= 1;
  }
  return deepest;
}
function describe(value) {
  let text = "JavaScript error", line;
  try {
    text = String(value);
  } catch {}
  try {
    line = /widget\.js:(\d+)/.exec(String(value?.stack ?? ""))?.[1];
  } catch {}
  return line ? text + " (line " + line + ")" : text;
}
const SYNC_LIMIT = 5000, RUN_LIMIT = 20;
const SHIM = "(function () { 'use strict'; const outer = globalThis.__host, inner = {}, { apply } = Reflect, text = String; for (const key of Object.keys(outer)) { const f = outer[key];" + " inner[key] = typeof f !== 'function' ? f : function (...args) { try {" + " for (let i = 0; i < args.length; i++) if (args[i] && typeof args[i] === 'object') args[i] = text(args[i]);" + " return apply(f, undefined, args); } catch (_) { throw new Error('the host could not run ' + key); } }; } globalThis.__host = inner; })();";
const AS_IOS = "(function () { 'use strict'; const D = Intl.DateTimeFormat, get = Object.getOwnPropertyDescriptor(D.prototype, 'format').get;" + " const comma = /, (?=\\d{1,2}(:\\d\\d|\\s?[AP]M))/, has = s => comma.test(s);" + " const at = (f, s) => { if (!has(s)) return s; const o = f.resolvedOptions(); return /^en\\b/.test(o.locale) && !o.dateStyle && !o.timeStyle && o.hour && (o.weekday || o.month === 'short' || o.month === 'long') ? s.replace(comma, ' at ') : s; };" + " Object.defineProperty(D.prototype, 'format', { configurable: true, get() { const f = get.call(this), self = this; return date => at(self, f(date)); } });" + " for (const name of ['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString']) { const old = Date.prototype[name];" + " Date.prototype[name] = function (locales, options) { const s = old.call(this, locales, options); return options && typeof options === 'object' && has(s) ? at(new D(locales, options), s) : s; }; } })();";
const ONCE = "(function () { 'use strict'; const { keys, getPrototypeOf, defineProperty, prototype } = Object, { construct } = Reflect, { isArray } = Array, spared = [0, 0];" + " const keyOf = (l, o) => { let key = typeof l === 'string' ? l : l === undefined ? '' : null; if (isArray(l)) { key = '['; for (let i = 0; i < l.length; i++) { if (typeof l[i] !== 'string') return null; key += l[i] + ','; } }" + " if (key === null || o === undefined) return key; if (typeof o !== 'object' || o === null || getPrototypeOf(o) !== prototype) return null; const names = keys(o);" + " for (let i = 0; i < names.length; i++) { const v = o[names[i]], t = typeof v; if (t !== 'string' && t !== 'number' && t !== 'boolean' && t !== 'undefined') return null; key += '\\n' + names[i] + '\\n' + t + v; } return key; };" + " ['DateTimeFormat', 'NumberFormat'].forEach((name, kind) => { const Real = Intl[name]; let made = Object.create(null), count = 0;" + " const Once = { [name]: function (...a) { if (new.target && new.target !== Once) return construct(Real, a, new.target); const key = keyOf(a[0], a[1]); if (key === null) return construct(Real, a);" + " const old = made[key]; if (old) { spared[kind] += 1; return old; } if (++count > 500) { made = { __proto__: null }; count = 1; } return (made[key] = construct(Real, a)); } }[name];" + " Once.prototype = Real.prototype; defineProperty(Once, 'supportedLocalesOf', { value: Real.supportedLocalesOf, writable: true, configurable: true });" + " defineProperty(Real.prototype, 'constructor', { value: Once, writable: true, configurable: true }); defineProperty(Intl, name, { value: Once, writable: true, configurable: true }); });" + " return kind => spared[kind]; })();";
const READ = "(function () { 'use strict'; const real = fetch, read = { __proto__: null }; globalThis.fetch = async function fetch(url, options) {" + " const reply = await real(url, options), { url: at, text, json } = reply, noted = f => () => { read[at] = true; return f(); };" + " reply.text = noted(text); reply.json = noted(json); return reply; };" + " return function (at) { const is = read[at] === true; delete read[at]; return is; }; })();";
let formatMs;
function msOfFormats() {
  return formatMs ??= [() => new Intl.DateTimeFormat("en-US", { hour: "numeric" }), () => new Intl.NumberFormat("en-US", { style: "percent" })].map((make) => {
    make();
    const cpu = process.cpuUsage();
    for (let i = 0;i < 200; i++)
      make();
    const used = process.cpuUsage(cpu);
    return (used.user + used.system) / 200000;
  });
}
function isCelsius(reply) {
  const text = typeof reply === "string" ? reply : JSON.stringify(reply);
  if (/[°º]F|℉|fahrenheit/i.test(text) || reply?.__status >= 400)
    return false;
  if (text.includes("°C"))
    return true;
  const values = [];
  (function gather(value, isTemperature) {
    if (typeof value === "number" && isTemperature)
      values.push(value);
    else if (Array.isArray(value))
      for (const one of value)
        gather(one, isTemperature);
    else if (isObject(value))
      for (const [key, one] of Object.entries(value))
        gather(one, isTemperature || key.startsWith("temperature_2m"));
  })(reply, false);
  values.sort((a, b) => a - b);
  const most = values.at(-1);
  return most <= 30 || Array.isArray(reply) && reply.length >= 3 && most <= 45 && values[values.length >> 1] <= 30;
}
const isText = (v) => typeof v === "string", isFlag = (v) => typeof v === "boolean", orNone = (fits) => (v) => v === undefined || v === null || fits(v);
const ASKS = {
  fetch: { url: isText, method: isText, headers: (v) => isObject(v) && Object.values(v).every(isText), body: orNone(isText) },
  "claude.ask": { prompt: isText, system: orNone(isText), maxTokens: orNone(Number.isSafeInteger) },
  "location.current": { maxAge: orNone((v) => typeof v === "number"), precise: orNone(isFlag), place: orNone(isFlag) },
  "connector.call": { tool: isText, input: isText }
};
const isMarkedAsWrite = (method, headers) => method === "GET" && Object.keys(headers).some((name) => /^[ -~]+$/.test(name) && isOverride(name));
const SITE_REQUESTS = 24, PER_GROUP = 8, GROUPS = 3;
const TOO_LARGE = "the reply is over " + SWIFT.Limits.fetchBytes / 1024 * (1 + SWIFT.Limits.extraFetchBlocksPerRun) + " KB, alone or with this run's other replies over " + SWIFT.Limits.fetchBytes / 1024 + " KB. Ask the server for less";

export class Runtime {
  constructor(code, options) {
    this.options = options;
    this.asksClaude = code.includes("claude.ask");
    this.sendsShortReads = this.asksClaude || options.feed === true;
    this.console = [];
    this.failedFetches = [];
    this.replacedFetches = new Set;
    this.beginSiteCount();
    this.fetches = 0;
    this.unanswered = 0;
    this.storage = new Map;
    this.replies = new Map;
    this.gate = options.connector ? new Gate(options.connector, options.replies, options.long) : null;
    if (typeof options.data === "string")
      this.storage.set("data", options.data);
    this.kind = null;
    this.loadCalls = new Set;
    this.asks = 0;
    this.bareAsks = new Set;
    this.askedAt = new Set;
    this.refusal = undefined;
    this.answer = undefined;
    this.isOffline = false;
    this.pending = 0;
    this.canvas = options.CanvasHost && new options.CanvasHost;
    this.paintingMs = 0;
    const sandbox = this.canvas && vm.constants?.DONT_CONTEXTIFY || Object.create(null);
    this.context = vm.createContext(sandbox, { codeGeneration: { strings: false, wasm: false } });
    this.context.__host = { ...this.host(), ...this.canvas?.functions };
    this.evaluate(SHIM, "host.js");
    if (this.canvas)
      this.evaluate(this.canvas.beforePrelude, "prelude.js");
    this.evaluate(PRELUDE, "prelude.js");
    if (this.canvas)
      this.evaluate(this.canvas.afterPrelude, "host.js");
    this.wasRead = this.evaluate(READ, "host.js");
    this.loaded = new Set;
    this.evaluate(AS_IOS, "host.js");
    this.spared = this.evaluate(ONCE, "host.js");
    this.setDraws = this.evaluate("(function () { 'use strict'; let k = 0; Object.defineProperty(Math, 'random', { writable: true, configurable: true, value: function random() { const x = k++ * 0.6180339887498949; return x - Math.floor(x); } });" + " Object.defineProperty(globalThis, '__draws', { get: function () { return k; } }); return function (n) { k = n; }; })();", "host.js");
    this.setAhead = this.evaluate("(function () { 'use strict'; const Real = Date; let ahead = 0; const Clock = function Date(...a) { if (!new.target) return new Real(Real.now() + ahead).toString();" + " return a.length ? Reflect.construct(Real, a, new.target === Clock ? Real : new.target) : Reflect.construct(Real, [Real.now() + ahead], new.target === Clock ? Real : new.target); };" + " Clock.prototype = Real.prototype; Clock.now = function now() { return Real.now() + ahead; }; Clock.UTC = Real.UTC; Clock.parse = Real.parse;" + " Object.defineProperty(Real.prototype, 'constructor', { value: Clock, writable: true, configurable: true }); Object.defineProperty(globalThis, 'Date', { value: Clock, writable: true, configurable: true });" + " return function (ms) { ahead = ms; }; })();", "host.js");
    const hasWord = /\bimport\b/.test(code);
    this.source = code.replace(/\bimport\b/g, "imp\\u006Frt");
    try {
      this.evaluate(this.source, "widget.js");
    } catch (error) {
      if (hasWord && error instanceof Failure && /^SyntaxError: Keyword must not contain escaped characters/.test(error.message))
        throw new Failure("`import` is in the code. A widget is one file, with no imports");
      throw error;
    }
    const text = this.callSync("__describe", []);
    try {
      const info = JSON.parse(text);
      if (!Array.isArray(info.actions) || typeof info.hasLoad !== "boolean")
        throw new Error;
      this.info = info;
    } catch {
      throw new Failure("widget could not be described");
    }
  }
  ahead(ms) {
    this.setAhead(this.aheadMs = Number(ms) || 0);
  }
  formats() {
    return [this.spared(0), this.spared(1)];
  }
  sparedMs(since) {
    const more = this.formats().map((n, kind) => n - since[kind]);
    return more[0] + more[1] < 300 ? 0 : msOfFormats().reduce((sum, ms, kind) => sum + ms * more[kind], 0);
  }
  draws() {
    const count = this.evaluate("__draws", "host.js");
    return typeof count === "number" ? count : NaN;
  }
  evaluate(source, filename) {
    try {
      return vm.runInContext(source, this.context, { filename, timeout: SYNC_LIMIT });
    } catch (error) {
      if (isTimeout(error))
        throw new Failure("timed out after " + SYNC_LIMIT / 1000 + " s");
      throw new Failure(describe(error));
    }
  }
  call(name, args) {
    return this.evaluate(name + "(" + args.map((a) => JSON.stringify(a ?? null)).join(", ") + ")", "host.js");
  }
  callSync(name, args) {
    const value = this.call(name, args);
    if (typeof value !== "string")
      throw new Failure(name + " returned no text");
    return value;
  }
  async run(kind, name, args, state, ctx) {
    this.kind = kind;
    this.fetches = 0;
    this.beginSiteCount();
    this.gate?.begin(kind);
    let promise;
    try {
      promise = this.call("__run", [kind, name, args, state, JSON.stringify(ctx)]);
    } catch (error) {
      this.gate?.end();
      throw error;
    }
    let timer;
    const late = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Failure("timed out after " + RUN_LIMIT + " s")), RUN_LIMIT * 1000);
    });
    let value;
    try {
      value = await Promise.race([promise, late]);
    } catch (error) {
      throw Failure.holds(error) ? error : new Failure(describe(error));
    } finally {
      clearTimeout(timer);
      if (this.gate?.hasUsedTap)
        this.gate.writers.add(name);
      this.gate?.end();
      await this.settle();
      this.failUnreadTaps(kind, typeof value === "string" && !this.options.hasState);
      this.kind = null;
    }
    if (typeof value !== "string")
      throw new Failure("state is not JSON");
    if (Buffer.byteLength(value) > SWIFT.Limits.savedJSONBytes)
      throw new Failure("state is over " + SWIFT.Limits.savedJSONBytes / 1024 + " KB. Keep only what the widget draws");
    return value;
  }
  timeline(state, ctx, onlyFirst = false) {
    const began = performance.now();
    const whole = this.callSync("__timeline", [state, JSON.stringify(ctx), onlyFirst, this.canvas?.timelineCharacters]);
    const text = this.canvas ? whole.replace(/"ops":"[^"\\]*"/g, "") : whole, recordings = [];
    if (this.canvas)
      this.paintingMs += performance.now() - began;
    if (jsonDepth(text) > SWIFT.Limits.treeDepth)
      throw new Failure("render returned over " + SWIFT.Limits.treeDepth + " levels. Give a view only what it draws");
    if (text.length > 400000 && !this.options.long)
      throw new Failure("the pictures of this family (all entries of its timeline) have " + text.length + " characters as text. At most 400,000, or the iPhone ends the widget for its memory: give `timeline` fewer entries (4 to 6 a day are enough, but for a clock face), use `Dots` for many small marks, and fewer stops in a gradient");
    let entries;
    try {
      entries = JSON.parse(whole).map((entry) => {
        if (typeof entry.date !== "number")
          throw new Error;
        const tree = decodeNode(entry.tree);
        recordings.push(...entry.drawings ?? []);
        this.canvas?.take(tree, recordings);
        tree.props.__canvas = 1;
        return { date: entry.date, tree };
      });
    } catch {
      throw new Failure("render returned something that is not a node tree");
    }
    if (entries.length > 2 && entries.reduce((sum, entry) => sum + iconPaths(entry.tree), 0) > SWIFT.Limits.timelineIconCharacters)
      throw new Failure("all entries of the timeline have too many icons, so the iPhone drops the later ones: give `timeline` fewer entries, or draw fewer icons");
    return entries;
  }
  async settle() {
    do {
      await new Promise((resolve) => setImmediate(resolve));
    } while (this.pending > 0);
  }
  fail(line) {
    if (!this.failedFetches.includes(line))
      this.failedFetches.push(line);
  }
  checked(text, method) {
    let url;
    try {
      url = new URL(text);
    } catch {
      if (!text)
        throw "not a valid URL";
      throw /^https:/i.test(text) ? "the URL has no host" : "only https URLs are allowed";
    }
    const why = refusal(url, this.options.hosts);
    if (why)
      throw why;
    if (!["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method))
      throw "the method must be GET, POST, PUT, PATCH or DELETE";
    return url;
  }
  beginSiteCount() {
    this.site = { requests: 0, asked: new Map, waves: [], depth: 0, answered: new Map, blocks: 0, failures: 0, lasting: this.failedFetches.length };
  }
  countForSites(site, depth, text, headers) {
    const address = text.split("#")[0], request = JSON.stringify([address, headers]);
    if (++site.requests > SITE_REQUESTS)
      throw LIMITED + "at most " + SITE_REQUESTS + " requests in one load() or action";
    if (site.asked.has(request))
      return;
    site.asked.set(request, address);
    site.waves[depth] = (site.waves[depth] ?? 0) + 1;
    if (site.waves.reduce((sum, count) => sum + Math.ceil(count / PER_GROUP), 0) > GROUPS)
      throw LIMITED + "new addresses go out in at most " + GROUPS + " groups of " + PER_GROUP + " in one load() or action. Start the requests together, with Promise.all, or send fewer";
  }
  failUnreadTaps(kind, canJudge) {
    for (const [address, status] of this.site.answered) {
      const path = address.split(/[?#]/)[0], isUnread = !this.wasRead(address) && status < 300;
      if (kind === "load")
        this.loaded.add(path);
      else if (canJudge && isUnread && !this.loaded.has(path))
        this.fail("fetch(" + prefix(address, 160) + "): " + (this.sendsShortReads ? LIMITED + "an action only reads from a site, and this one does not read the body of the reply. " + NO_WRITE : 'the action does not read the body of the reply. The iPhone sends each plain GET at install, with no tap, so a request that changes something needs POST, PUT, DELETE or `headers: {"X-Verb": "POST"}`'));
    }
  }
  perform(text, url) {
    const all = this.options.replies ?? {}, { long } = this.options;
    if (long)
      text = long.asOnFile(text);
    let reply = typeof all === "function" ? all(text) : own(all, text);
    if (reply === undefined && typeof all !== "function") {
      const key = Object.keys(all).filter((k) => k.endsWith("*") && text.startsWith(k.slice(0, -1))).sort((a, b) => b.length - a.length)[0];
      if (key !== undefined)
        reply = all[key];
    }
    if (reply === undefined) {
      throw "no reply on file. check.mjs has no network. If the address holds a secret, a name with a private fact or a company fact that is not public, do not get it: change the code. If the request changes something, do not get it and write no reply" + (this.sendsShortReads ? ". " + NO_WRITE + ". For a read with no such fact," : ': it needs POST, PUT, DELETE or `headers: {"X-Verb": "POST"}`. Else') + ' get this address with curl and save what comes in replies.json, beside widget.js, as {"the address": the reply}. If curl cannot reach the host, read texts/sites.md beside check.mjs. If it redirects to another host (curl -i shows it), ' + (this.sendsShortReads ? 'fetch the new address and put its host into "hosts": ' + LIMITED + "the iPhone follows no redirect to another host" : 'put both into "hosts": the iPhone follows a redirect only to a listed host');
    }
    if (url.searchParams.get("temperature_unit") === "fahrenheit" && isCelsius(reply))
      this.celsiusFor ??= text;
    const marked = isObject(reply) && own(reply, "__status") !== undefined;
    const bytesOf = (body) => Buffer.from(typeof body === "string" ? body : JSON.stringify(body));
    let body = marked ? or(own(reply, "__body"), "") : reply;
    if (long)
      body = long.of(body, askedFor(url.searchParams), Math.floor(0.8 * SWIFT.Limits.fetchBytes / bytesOf(body).length));
    const bytes = bytesOf(body);
    const extraBlocks = Math.max(0, Math.ceil(Math.max(bytes.length, marked && reply.__status >= 300 ? 0 : scheduleBytes(url)) / SWIFT.Limits.fetchBytes) - 1);
    const headers = { "content-type": typeof body === "string" ? "text/plain" : "application/json" };
    for (const [key, value] of Object.entries(marked && obj(own(reply, "__headers")) || {}))
      headers[key.toLowerCase()] = String(value);
    return { status: marked ? Number(reply.__status) : 200, headers: JSON.stringify(headers), body: bytes.toString("utf8"), extraBlocks };
  }
  host() {
    const { options } = this;
    const say = (line) => {
      if (this.console.length < 200)
        this.console.push(prefix(String(line), 500));
    };
    const entering = (what, fn) => {
      try {
        fn();
      } catch (error) {
        say("error: uncaught in " + what + ": " + describe(error));
      }
    };
    const later = (name, fn) => {
      this.pending += 1;
      setImmediate(() => {
        this.pending -= 1;
        entering("the answer to " + name, fn);
      });
    };
    const parse = (text) => {
      try {
        const o = JSON.parse(text);
        return isObject(o) ? o : {};
      } catch {
        return {};
      }
    };
    const mark = (what) => {
      if (this.kind === "load")
        this.loadCalls.add(what);
      if (what === "ask") {
        this.asks += 1;
        this.askedAt.add(/widget\.js:(\d+:\d+)\)?$/m.exec(new Error().stack)?.[1]);
      }
      return;
    };
    const host = Object.create(null);
    Object.assign(host, {
      process: "app",
      connectorName: typeof this.gate?.name === "string" ? this.gate.name : null,
      log: say,
      after: (ms, fn) => {
        setTimeout(() => entering("a timer", fn), Math.min(Number(ms) || 0, 50));
      },
      kvGet: (key) => String(key) === "data" && mark("data") || (this.storage.get(String(key)) ?? null),
      kvSet: (key, json) => {
        const file = JSON.stringify(Object.fromEntries(new Map(this.storage).set(String(key), String(json))));
        if (Buffer.byteLength(file.replaceAll("/", "\\/")) > SWIFT.Limits.savedJSONBytes)
          return false;
        this.storage.set(String(key), String(json));
        return true;
      },
      kvRemove: (key) => {
        this.storage.delete(String(key));
      }
    });
    const install = (name, what, work) => {
      host[name] = (json, answered, failed) => {
        const turn = this.gate?.run ? this.gate.turn : 0, isInAction = this.kind === "action", { site } = this, { depth, failures } = site;
        mark(what);
        later(name, () => {
          const ask = parse(json);
          if (!Object.entries(ASKS[name]).every(([key, fits]) => fits(own(ask, key))))
            return failed(name + ": an argument has the wrong type", false);
          const caught = (call) => (a, b) => entering("the answer to " + name, () => call(a, b));
          work(ask, caught(answered), caught((words, confirm = false) => failed(String(words), confirm)), turn, isInAction, site, depth, failures);
        });
      };
    };
    install("fetch", "fetch", ({ url, method, headers, body }, answered, failed, turn, isInAction, site, depth, failures) => {
      method = method.toUpperCase();
      site.depth = Math.max(site.depth, depth + 1);
      const fail = (reason) => {
        site.failures += 1;
        this.fail("fetch(" + prefix(url, 160) + "): " + reason);
      };
      let r;
      try {
        const address = this.checked(url, method);
        const isMarked = isMarkedAsWrite(method, headers);
        const limit = this.sendsShortReads && siteLimit(url, { method, headers, body, isMarked });
        if (limit)
          throw limit;
        const gone = goneSource(address);
        if (gone)
          throw gone;
        if (isMarked && !isInAction)
          throw "a GET with a header such as X-Verb works only in an action, after a tap";
        if (++this.fetches > SWIFT.Limits.fetchesPerRun)
          throw "at most " + SWIFT.Limits.fetchesPerRun + " requests in one load() or action";
        if (this.sendsShortReads && !this.isOffline)
          this.countForSites(site, depth, url, headers);
        if (method !== "GET" || isMarked)
          return answered('{"status":200,"headers":{}}', "{}");
        if (this.isOffline) {
          this.unanswered += 1;
          return failed("network error: The Internet connection appears to be offline.");
        }
        r = this.replies.get(url) ?? this.perform(url, address);
      } catch (reason) {
        fail(reason);
        this.site.lasting = this.failedFetches.length;
        return failed(reason);
      }
      this.replies.set(url, r);
      if (r.extraBlocks && (site.blocks += r.extraBlocks) > SWIFT.Limits.extraFetchBlocksPerRun) {
        fail(TOO_LARGE + (scheduleBytes(new URL(url)) ? ". " + ESPN : ""));
        return failed(TOO_LARGE);
      }
      site.answered.set(url, r.status);
      if (r.status === 429 || r.status >= 500)
        this.unanswered += 1;
      else if (r.status >= 400)
        fail("HTTP " + r.status);
      else if (r.status < 300 && this.kind && site === this.site && failures === site.failures)
        for (const line of this.failedFetches.splice(site.lasting))
          this.replacedFetches.add(line);
      answered('{"status":' + r.status + ',"headers":' + r.headers + "}", r.body);
    });
    install("claude.ask", "ask", (ask, answered, failed) => {
      if (!this.asksClaude)
        return failed("claude.ask: write it as claude.ask(...). The app finds the calls by those words");
      const system = (ask.system ?? "").slice(0, 4000), sent = system + `
` + ask.prompt.slice(0, 8000);
      if (this.gate && this.bareAsks.size < 100 && !lettersOf(system).startsWith(PRIVACY_TEXT))
        this.bareAsks.add(sent);
      const error = this.refusal?.(sent);
      if (error)
        return failed(error);
      answered("", this.answer ?? "(sample answer from Claude during validation)");
    });
    install("location.current", "locate", ({ place }, answered, failed) => {
      if (!options.location)
        return failed('location: add "location": true to the json block');
      if (this.hasNoLocation)
        return failed("location is off for Claude in the Settings app");
      answered(JSON.stringify({
        latitude: 37.7749,
        longitude: -122.4194,
        accuracy: 65,
        timestamp: Date.now() + (this.aheadMs ?? 0),
        ...place === true && {
          place: { name: "Market St", city: "San Francisco", cityWithContext: "San Francisco, CA", region: "United States" }
        }
      }), "");
    });
    install("connector.call", "connect", ({ tool, input }, answered, failed, turn) => {
      if (!this.gate)
        return failed('connector: add "connector" to the json block');
      let reply;
      try {
        reply = this.gate.call(tool, input, this.gate.turn === turn ? this.gate.run : null);
      } catch (refusal) {
        return failed(refusal.message, refusal.needsConfirm === true);
      }
      answered(reply.body, reply.text);
    });
    return host;
  }
}

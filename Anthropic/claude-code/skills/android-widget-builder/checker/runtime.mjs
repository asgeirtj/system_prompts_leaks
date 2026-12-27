import vm from 'node:vm';
import { skillFile } from './root.mjs';
import { isObject, obj, or, own, prefix } from './values.mjs';
import { decodeNode } from './node.mjs';
import { endOf, hasPlaceholder, isInAMend, namesAWrite, refusal, SITE_RULE } from './host-fetch.mjs';
import { Gate, callOf, SECOND_WRITE } from './connectors.mjs';
import { } from './config.mjs';
import { APP } from './limits.mjs';
import { widths } from './painting.mjs';
import { isPainted, onlyWords, takeOut } from './paintings.mjs';

const PRELUDE = skillFile('checker/prelude.js');

export const WRITE_RULE = `at most ${APP.writesPerRun} requests that change things (POST, PUT, PATCH, DELETE or a method override) in one action. Send ${APP.writesPerRun}, save which went, catch errors (a throw saves no state), and leave the rest for the next tap`;


class Failure extends Error {}

function holds(look) {
  try {
    return look();
  } catch {
    return false;
  }
}

function jsonDepth(text) {
  let depth = 0,
    deepest = 0,
    isInString = false;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (isInString) {
      if (c === 92) i += 1;
      else if (c === 34) isInString = false;
    } else if (c === 34) isInString = true;
    else if (c === 123 || c === 91) {
      if (++depth > deepest) deepest = depth;
    } else if (c === 125 || c === 93) depth -= 1;
  }
  return deepest;
}

function describe(value) {
  let text = 'JavaScript error',
    line;
  try {
    text = String(value);
  } catch {}
  try {
    line = /widget\.js:(\d+)/.exec(String(value?.stack ?? ''))?.[1];
  } catch {}
  return line ? text + ' (line ' + line + ')' : text;
}

const SYNC_LIMIT = 5000,
  RUN_LIMIT = 20;

const SHIM =
  "(function () { 'use strict'; const outer = globalThis.__host, inner = {}, { apply } = Reflect, text = String; for (const key of Object.keys(outer)) { const f = outer[key];" +
  " inner[key] = typeof f !== 'function' ? f : function (...args) { try {" +
  " for (let i = 0; i < args.length; i++) if (args[i] && typeof args[i] === 'object') args[i] = text(args[i]);" +
  " return apply(f, undefined, args); } catch (_) { throw new Error('the host could not run ' + key); } }; } globalThis.__host = inner; })();";

const ONCE =
  "(function () { 'use strict'; const { keys, getPrototypeOf, defineProperty, prototype } = Object, { construct } = Reflect, { isArray } = Array, spared = [0, 0];" +
  " const keyOf = (l, o) => { let key = typeof l === 'string' ? l : l === undefined ? '' : null; if (isArray(l)) { key = '['; for (let i = 0; i < l.length; i++) { if (typeof l[i] !== 'string') return null; key += l[i] + ','; } }" +
  " if (key === null || o === undefined) return key; if (typeof o !== 'object' || o === null || getPrototypeOf(o) !== prototype) return null; const names = keys(o);" +
  " for (let i = 0; i < names.length; i++) { const v = o[names[i]], t = typeof v; if (t !== 'string' && t !== 'number' && t !== 'boolean' && t !== 'undefined') return null; key += '\\n' + names[i] + '\\n' + t + v; } return key; };" +
  " ['DateTimeFormat', 'NumberFormat'].forEach((name, kind) => { const Real = Intl[name]; let made = Object.create(null), count = 0;" +
  ' const Once = { [name]: function (...a) { if (new.target && new.target !== Once) return construct(Real, a, new.target); const key = keyOf(a[0], a[1]); if (key === null) return construct(Real, a);' +
  ' const old = made[key]; if (old) { spared[kind] += 1; return old; } if (++count > 500) { made = { __proto__: null }; count = 1; } return (made[key] = construct(Real, a)); } }[name];' +
  " Once.prototype = Real.prototype; defineProperty(Once, 'supportedLocalesOf', { value: Real.supportedLocalesOf, writable: true, configurable: true });" +
  " defineProperty(Real.prototype, 'constructor', { value: Once, writable: true, configurable: true }); defineProperty(Intl, name, { value: Once, writable: true, configurable: true }); });" +
  ' return kind => spared[kind]; })();';

let formatMs;
function msOfFormats() {
  return (formatMs ??= [() => new Intl.DateTimeFormat('en-US', { hour: 'numeric' }), () => new Intl.NumberFormat('en-US', { style: 'percent' })].map(make => {
    make();
    const cpu = process.cpuUsage();
    for (let i = 0; i < 200; i++) make();
    const used = process.cpuUsage(cpu);
    return (used.user + used.system) / 200000;
  }));
}

function isCelsius(reply) {
  const text = typeof reply === 'string' ? reply : JSON.stringify(reply);
  if (/[°º]F|℉|fahrenheit/i.test(text) || reply?.__status >= 400) return false;
  if (text.includes('°C')) return true;
  const values = [];
  (function gather(value, isTemperature) {
    if (typeof value === 'number' && isTemperature) values.push(value);
    else if (Array.isArray(value)) for (const one of value) gather(one, isTemperature);
    else if (isObject(value))
      for (const [key, one] of Object.entries(value)) gather(one, isTemperature || key.startsWith('temperature_2m'));
  })(reply, false);
  values.sort((a, b) => a - b);
  const most = values.at(-1);
  return most <= 30 || (Array.isArray(reply) && reply.length >= 3 && most <= 45 && values[values.length >> 1] <= 30);
}

const isText = v => typeof v === 'string',
  orNone = fits => v => v === undefined || v === null || fits(v);

const PRIVACY_WORDS = skillFile('texts/connector.md', text => /starts with: "([^"]+)"/.exec(text)[1]);

const ASKS = {
  fetch: { url: isText, method: isText, headers: v => isObject(v) && Object.values(v).every(isText), body: orNone(isText) },
  'claude.ask': { prompt: isText, system: orNone(isText), maxTokens: orNone(Number.isSafeInteger) },
  'connector.call': { tool: isText, input: isText },
};

Error.stackTraceLimit = 40;

function lineOfWidget() {
  const [, line, column] = /widget\.js:(\d+):(\d+)/.exec(new Error().stack) ?? [];
  return line ? ' (line ' + line + ', column ' + column + ')' : '';
}

const QUOTES = '"\'`';

const MAKES = /^(create|add|insert|append|save|send|post|reply|comment|book|schedule|log|copy|duplicate|upload)$/i,
  MAKES_NOTHING = /^(delete|remove|trash|cancel|archive|mark|update|edit|resolve|like|bookmark|unschedule)$/i;

export class Runtime {
  constructor(code, options) {
    this.options = options;
    this.code = code;
    this.paints = isPainted(code);
    this.held = [];
    this.asksClaude = code.includes('claude.ask');
    this.asked = [];
    this.canBeSteered = this.asksClaude || !!options.feed;
    this.console = [];
    this.wrongValues = new Set();
    this.failedFetches = [];
    this.loadHosts = new Set();
    this.gone = undefined;
    this.failures = 0;
    this.isOpen = false;
    this.fetches = 0;
    this.unanswered = 0;
    this.storage = new Map();
    this.replies = new Map();
    this.gate = options.connector ? new Gate(options.connector, options.replies, this.asksClaude) : null;
    if (typeof options.data === 'string') this.storage.set('data', options.data);
    this.kind = null;
    this.loadCalls = new Set();
    this.asks = 0;
    this.askFails = undefined;
    this.bareAsks = new Set();
    this.isOffline = false;
    this.pending = 0;
    this.isClosed = false;
    this.context = vm.createContext(vm.constants?.DONT_CONTEXTIFY ?? Object.create(null), { codeGeneration: { strings: false, wasm: false } });
    this.context.__host = this.host();
    this.evaluate(SHIM, 'host.js');
    if (this.paints) this.evaluate('__host.widths = ' + JSON.stringify(widths()), 'host.js');
    this.evaluate(PRELUDE.replaceAll("say('')", "say('log: ')"), 'prelude.js');
    this.spared = this.evaluate(ONCE, 'host.js');
    if (this.paints) this.evaluate(onlyWords(code), 'host.js');
    this.evaluate(
      "(function () { 'use strict'; let k = 0; Object.defineProperty(Math, 'random', { writable: true, configurable: true, value: function random() { const x = k++ * 0.6180339887498949; return x - Math.floor(x); } });" +
        " Object.defineProperty(globalThis, '__draws', { get: function () { return k; } }); })();",
      'host.js',
    );
    this.setAhead = this.evaluate(
      "(function () { 'use strict'; const Real = Date; let ahead = 0; const Clock = function Date(...a) { if (!new.target) return new Real(Real.now() + ahead).toString();" +
        ' return a.length ? Reflect.construct(Real, a, new.target === Clock ? Real : new.target) : Reflect.construct(Real, [Real.now() + ahead], new.target === Clock ? Real : new.target); };' +
        ' Clock.prototype = Real.prototype; Clock.now = function now() { return Real.now() + ahead; }; Clock.UTC = Real.UTC; Clock.parse = Real.parse;' +
        " Object.defineProperty(Real.prototype, 'constructor', { value: Clock, writable: true, configurable: true }); Object.defineProperty(globalThis, 'Date', { value: Clock, writable: true, configurable: true });" +
        ' return function (ms) { ahead = ms; }; })();',
      'host.js',
    );
    this.ahead(options.ahead);
    const hasWord = /\bimport\b/.test(code);
    try {
      this.evaluate('globalThis.widget = undefined', 'host.js');
      this.evaluate("'use strict';" + (hasWord ? code.replace(/\bimport\b/g, 'imp\\u006Frt') : code), 'widget.js');
    } catch (error) {
      if (hasWord && error instanceof Failure && /^SyntaxError: Keyword must not contain escaped characters/.test(error.message))
        throw new Failure('`import` is in the code. A widget is one file, with no imports');
      throw error;
    }
    const text = this.callSync('__describe', []);
    try {
      const info = JSON.parse(text);
      if (!Array.isArray(info.actions) || typeof info.hasLoad !== 'boolean') throw new Error();
      this.info = info;
    } catch {
      throw new Failure('widget could not be described');
    }
  }

  ahead(ms) {
    this.setAhead((this.aheadMs = Number(ms) || 0));
  }
  formats() {
    return [this.spared(0), this.spared(1)];
  }
  sparedMs(since) {
    const more = this.formats().map((n, kind) => n - since[kind]);
    return more[0] + more[1] < 300 ? 0 : msOfFormats().reduce((sum, ms, kind) => sum + ms * more[kind], 0);
  }
  draws() {
    return Number(this.evaluate('__draws', 'host.js'));
  }

  evaluate(source, filename) {
    try {
      return vm.runInContext(source, this.context, { filename, timeout: SYNC_LIMIT });
    } catch (error) {
      if (holds(() => error.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT')) throw new Failure('timed out after ' + SYNC_LIMIT / 1000 + ' s');
      throw new Failure(this.withAddressesCut(describe(error)));
    }
  }
  call(name, args) {
    const at = this.info?.settings && this.options.values !== null && { __run: 4, __timeline: 1 }[name];
    if (at) {
      this.values ??= JSON.stringify({ ...Object.fromEntries(Object.entries(JSON.parse(this.info.settings) ?? {}).map(([key, s]) => [key, s?.default])), ...this.options.values });
      args = args.with(at, '{"settings":' + this.values + ',' + args[at].slice(1));
    }
    return this.evaluate(name + '(' + args.map(a => JSON.stringify(a ?? null)).join(', ') + ')', 'host.js');
  }
  firstState() {
    const text = this.evaluate('JSON.stringify(widget.initialState ?? {})', 'host.js');
    return typeof text === 'string' ? text : null;
  }
  callSync(name, args) {
    const value = this.call(name, args);
    if (typeof value !== 'string') throw new Failure(name + ' returned no text');
    return value;
  }

  async run(kind, name, args, state, ctx) {
    this.kind = kind;
    this.name = name;
    this.span = {};
    this.blocks = APP.sharedFetchBlocks;
    this.moved = 0;
    this.fetches = this.writes = this.asked.length = 0;
    this.gate?.begin(kind, callOf(name, JSON.parse(args ?? 'null')));
    let promise;
    try {
      promise = this.call('__run', [kind, name, args, state, JSON.stringify(ctx)]);
    } catch (error) {
      this.gate?.end();
      throw error;
    }
    let timer;
    const late = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Failure('timed out after ' + RUN_LIMIT + ' s')), RUN_LIMIT * 1000);
    });
    let value;
    try {
      value = await Promise.race([promise, late]);
    } catch (error) {
      throw holds(() => error instanceof Failure) ? error : new Failure(this.withAddressesCut(describe(error)));
    } finally {
      clearTimeout(timer);
      this.gate?.end();
      await this.settle();
      this.kind = this.made = this.span = null;
    }
    if (typeof value !== 'string') throw new Failure('state is not JSON');
    if (Buffer.byteLength(value) > APP.savedBytes)
      throw new Failure('state is over ' + APP.savedBytes / 1024 + ' KB. Keep only what the widget draws');
    return value;
  }

  timeline(state, ctx, onlyFirst = false, isWhole = false) {
    if (this.paints) this.call('__onlyWords', [!isWhole, ...this.held]);
    const text = this.callSync('__timeline', [state, JSON.stringify(ctx), onlyFirst]);
    if (jsonDepth(text) > APP.jsonDepth)
      throw new Failure('render returned over ' + APP.jsonDepth + ' levels. Give a view only what it draws');
    const each = isWhole ? -Infinity : Math.round(text.length / (text.match(/\{"date":[\d.e+-]+,"tree":/g)?.length ?? 0));
    if (text.length + each > 400000)
      throw new Failure(
        'the pictures of this size (all entries of its timeline) are over 400,000 characters as text: 1 has ' +
          each +
          ', and with 60 entries 6,500 fit. Give `timeline` fewer entries (4 to 6 a day are enough, but for a clock face), draw many marks as ONE Path or as `Dots`, and fewer rows in a list',
      );
    try {
      const entries = JSON.parse(text).map(entry => {
        if (typeof entry.date !== 'number') throw new Error();
        return { date: entry.date, tree: decodeNode(entry.tree) };
      });
      if (this.paints) this.held = takeOut(entries);
      return entries;
    } catch {
      throw new Failure('render returned something that is not a node tree');
    }
  }

  async settle() {
    do {
      await new Promise(resolve => setImmediate(resolve));
    } while (this.pending > 0);
  }

  fail(line) {
    if (!this.failedFetches.includes(line)) this.failedFetches.push(line);
  }

  wrote() {
    this.hasWritten = true;
    if (++this.writes > 1 && (this.gate ? this.asksClaude : this.canBeSteered)) throw SECOND_WRITE;
    if (this.writes > APP.writesPerRun) throw WRITE_RULE;
  }

  noteCall(write) {
    if (!write) this.readAfter ??= this.made;
    else if (MAKES.test(write.split(/(?=[A-Z][a-z])|[_.-]/).find(word => MAKES.test(word) || MAKES_NOTHING.test(word)))) this.made = write;
  }

  checked(text, method) {
    let url;
    try {
      url = new URL(text);
    } catch {
      if (!text) throw 'not a valid URL';
      throw /^https:/i.test(text) ? 'the URL has no host' : 'only https URLs are allowed';
    }
    const why = refusal(url, this.options.hosts);
    if (why) throw why;
    if (endOf(url)) throw 'this address fails on the phone: ' + endOf(url);
    if (hasPlaceholder(url, this.code))
      throw 'this address fails on the phone: it is a placeholder. Ask the person for their link or id now, publish only with it, and make none up. Never ask for a key or token: take a source with none, or leave it out and say so';
    if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) throw 'the method must be GET, POST, PUT, PATCH or DELETE';
    return url;
  }

  shown(url) {
    const isSpelled = (text, ends) => /^\w+:[\w:/.?&=%,~+@-]{1,150}$/.test(text) && [...QUOTES].some(quote => [...ends].some(end => this.code.includes(quote + text + end)));
    if (isSpelled(url, QUOTES)) return url;
    if (isSpelled(url.split('?')[0], QUOTES + '?$')) return url.split('?')[0] + '*';
    const host = URL.canParse(url) && new URL(url).hostname.replace(/\.+$/, '');
    return this.options.hosts?.has(host) ? 'https://' + host + '/*' : 'an address that the code builds';
  }

  hostShown(host) {
    this.spelled ??= [this.code, JSON.stringify(this.options.replies), this.options.data].join('\n').toLowerCase();
    return this.spelled.includes(host) ? prefix(host, 60) : 'a host that the code builds';
  }

  withAddressesCut(text) {
    const address = /(https?:|(?<![\w.-])(([\w-]+\.)+[a-z][\w-]+|\d+(\.\d+){3})\.?([/?#]|(?<!\.m?js):\d))[^\s)"']*/gi;
    const isCode = words => (this.tight ??= this.code.replace(/\s+/g, '')).includes(words.replace(/\(\.\.\.$|(?<=^[\w.-]+:)\d{1,3}[.,;]?$/, ''));
    return text.replace(address, (url, start) => (start.endsWith(':') ? this.shown(url) : isCode(url) || isInAMend(url) ? url : this.shown('https://' + url)));
  }

  perform(text, url) {
    const all = this.options.replies ?? {};
    let reply = typeof all === 'function' ? all(text) : own(all, text);
    if (reply === undefined && typeof all !== 'function') {
      const key = Object.keys(all)
        .filter(k => k.endsWith('*') && text.startsWith(k.slice(0, -1)))
        .sort((a, b) => b.length - a.length)[0];
      if (key !== undefined) reply = all[key];
    }
    if (reply === undefined) {
      throw (
        'no reply on file. check.mjs has no network. If the address holds a secret, a name with a private fact or a company fact that is not public, ' +
        'do not get it: change the code. If the request changes something, do not get it and write no reply: it needs POST, PUT, DELETE or `headers: {"X-Verb": "POST"}`. Else get a reply with curl -A "HomeScreenWidget/1.0 (Android)", the agent that the phone sends, and save it in replies.json, beside widget.js, as {"the address": the reply}. ' +
        'Where * ends the address, take the path and the names of the parameters from widget.js, and make up each value that the code fills in: ' +
        'none from data.json, replies.json or the state. Give each kind of reply a key: its whole address, or its start and * (the longest key wins). ' +
        'If it redirects to another host (curl -i shows it), put both into "hosts": the phone follows a redirect only to a listed host. ' +
        'A site can refuse the phone though curl passed, most of all at an address that is no official API. In a new widget, prefer an official one that needs no key. ' +
        'Put nothing into an address that changes at each load (Date.now(), a random number): round a time that the API needs'
      );
    }
    if (url.searchParams.get('temperature_unit') === 'fahrenheit' && isCelsius(reply)) this.celsiusFor ??= this.shown(text);
    const marked = isObject(reply) && own(reply, '__status') !== undefined;
    const body = marked ? or(own(reply, '__body'), '') : reply;
    const bytes = Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
    const headers = { 'content-type': typeof body === 'string' ? 'text/plain' : 'application/json' };
    for (const [key, value] of Object.entries((marked && obj(own(reply, '__headers'))) || {})) headers[key.toLowerCase()] = String(value);
    return { status: marked ? Number(reply.__status) : 200, headers: JSON.stringify(headers), body: bytes.toString('utf8'), size: bytes.length };
  }

  host() {
    const { options } = this;
    const say = line => {
      if (String(line).startsWith('fault: ') && this.wrongValues.size < 4)
        this.wrongValues.add(this.withAddressesCut(prefix(line.slice(7), 300)) + lineOfWidget());
      if (this.console.length < 200) this.console.push(this.withAddressesCut(prefix(String(line), 500)));
    };
    const entering = (what, fn) => {
      if (this.isClosed) return;
      try {
        fn();
      } catch (error) {
        say('error: uncaught in ' + what + ': ' + describe(error));
      }
    };
    const later = (name, fn) => {
      this.pending += 1;
      setImmediate(() => {
        this.pending -= 1;
        entering('the answer to ' + name, fn);
      });
    };
    const parse = text => {
      try {
        const o = JSON.parse(text);
        return isObject(o) ? o : {};
      } catch {
        return {};
      }
    };
    const mark = what => {
      if (this.kind === 'load') this.loadCalls.add(what);
      if (what === 'ask') this.asks += 1;
      return undefined;
    };
    const host = Object.create(null);
    Object.assign(host, {
      process: 'app',
      paints: this.paints,
      connectorName: typeof this.gate?.name === 'string' ? this.gate.name : null,
      log: say,
      after: (ms, fn) => {
        const span = this.span,
          fire = () => (this.span && this.span !== span ? setTimeout(fire, 5) : entering('a timer', fn));
        setTimeout(fire, Math.min(Number(ms) || 0, 50));
      },
      kvGet: key => (String(key) === 'data' && mark('data')) || (this.storage.get(String(key)) ?? null),
      kvSet: (key, json) => {
        const file = JSON.stringify(Object.fromEntries(new Map(this.storage).set(String(key), String(json))));
        if (Buffer.byteLength(file) > APP.savedBytes) return false;
        this.storage.set(String(key), String(json));
        return true;
      },
      kvRemove: key => {
        this.storage.delete(String(key));
      },
    });
    const install = (name, what, work) => {
      host[name] = (json, answered, failed) => {
        const turn = this.gate?.run ? this.gate.turn : 0,
          askedAfter = this.failures;
        mark(what);
        if (name !== 'fetch' && isText(json)) this.asked.push(json);
        later(name, () => {
          const ask = parse(json);
          if (!Object.entries(ASKS[name]).every(([key, fits]) => fits(own(ask, key))))
            return failed(name + ': an argument has the wrong type', false);
          if (name === 'claude.ask') this.noteCall(false);
          const caught = call => (a, b) => entering('the answer to ' + name, () => call(a, b));
          work(ask, caught(answered), caught((words, no = false) => failed(String(words), no)), turn, askedAfter);
        });
      };
    };
    install('fetch', 'fetch', ({ url, method, headers, body }, answered, failed, turn, askedAfter) => {
      method = method.toUpperCase();
      const hidesWrite = method === 'GET' && namesAWrite([...Object.entries(headers).map(pair => pair.join(': ')), url].join('&')),
        writes = method !== 'GET' || hidesWrite;
      let r;
      try {
        if (this.kind === 'load' && !this.isOffline) this.loadHosts.add(/^https:\/\/([^/?#:]*)/i.exec(url)?.[1].toLowerCase());
        const address = this.checked(url, method);
        if (method === 'GET' && isText(body)) throw 'a GET has no body. Take it out, or POST in an action';
        if (++this.fetches > APP.fetchesPerRun) throw 'at most ' + APP.fetchesPerRun + ' requests in one load() or action';
        if (writes && this.kind !== 'action')
          throw (hidesWrite ? 'a GET with method, override or verb in its address or headers, such as _method=POST,' : method) + ' works only in an action, after a tap';
        if (hidesWrite && !namesAWrite(url) && !Object.entries(headers).some(pair => /^x-verb: post$/i.test(pair.join(': '))))
          throw 'a header names a method. The phone can leave it out, and then sends the GET with no tap. Set `method` or, if only a GET works, write `headers: {"X-Verb": "POST"}`';
        const isLong = Buffer.byteLength(url + Object.entries(headers).flat().join('')) > APP.shortReadBytes;
        if (this.canBeSteered && !writes && (isLong || (this.fetches > APP.shortReadsPerRun && !this.isOffline))) throw SITE_RULE;
        if (writes) this.wrote();
        this.noteCall(writes && (hidesWrite ? 'POST' : method));
        if (writes) return answered('{"status":200,"headers":{}}', '{}');
        if (this.isOffline) {
          this.unanswered += 1;
          return failed('network error: the phone is offline');
        }
        if (address.hostname === this.gone) {
          this.failures += 1;
          this.isOpen = true;
          return answered('{"status":404,"headers":{}}', this.goneBody);
        }
        if (this.gone && unescape(address.pathname + address.search).toLowerCase().includes(this.gone)) throw 'a relay is no backup: it reads what passes. Take another source, or none';
        r = this.replies.get(url) ?? this.perform(url, address);
        const more = Math.ceil(r.size / APP.fetchBytes) - 1;
        if (more > this.blocks) throw 'the reply is over ' + ((this.blocks + 1) * APP.fetchBytes) / 1024 + ' KB. Ask the server for less';
        if (more > 0) [this.blocks, this.largest] = [this.blocks - more, Math.max(this.largest ?? 0, r.size)];
      } catch (reason) {
        this.fail('fetch(' + this.shown(url) + '): ' + reason);
        return failed(reason);
      }
      this.replies.set(url, r);
      this.moved += r.size;
      if (r.status === 429 || r.status >= 500) this.unanswered += 1;
      else if (r.status >= 400) this.fail('fetch(' + this.shown(url) + '): HTTP ' + r.status);
      else if (r.status < 300 && askedAfter === this.failures) this.isOpen = false;
      answered('{"status":' + r.status + ',"headers":' + r.headers + '}', r.body);
    });
    install('claude.ask', 'ask', (ask, answered, failed) => {
      if (!this.asksClaude) return failed('claude.ask: write it as claude.ask(...). The app finds the calls by those words');
      if (!ask.system?.replace(/\s+/g, ' ').replace(/’/g, "'").replace(/^[ "“]+/, '').startsWith(PRIVACY_WORDS)) this.bareAsks.add(ask.system + '\n' + ask.prompt);
      if (this.askFails) return failed(this.askFails);
      const answer = typeof this.answer === 'function' ? this.answer(ask) : this.answer;
      answered('', answer?.slice(0, 5 * (ask.maxTokens ?? 512)) ?? '(sample answer from Claude during validation)');
    });
    install('connector.call', 'connect', ({ tool, input, connector }, answered, failed, turn) => {
      if (!this.gate) return failed('connector: add "connector" to the json block');
      let reply;
      try {
        reply = this.gate.call(tool, input, this.gate.turn === turn ? this.gate.run : null, connector ?? undefined);
      } catch (refusal) {
        if (refusal.message === SECOND_WRITE) this.fail('connector.call(' + tool + '): ' + SECOND_WRITE);
        return failed(refusal.message, refusal.no);
      }
      try {
        if (!this.gate.isRead(tool, connector ?? undefined)) this.wrote();
      } catch (reason) {
        this.fail('connector.call(' + tool + '): ' + reason + ' (a tool with no result in replies.json counts as a write)');
        return failed(reason);
      }
      this.noteCall(!this.gate.hasSample(tool, connector ?? undefined) && tool);
      answered(reply.body, reply.text);
    });
    return host;
  }
}

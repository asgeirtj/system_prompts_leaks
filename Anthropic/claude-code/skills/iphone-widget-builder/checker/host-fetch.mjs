import { walk } from "./node.mjs";
import { SWIFT } from "./swift.mjs";
import { prefix, sorted, str } from "./values.mjs";
const OWN_DOMAINS = ["anthropic.com", "claude.ai", "claude.com", "ant.dev"];
const LOCAL_DOMAINS = ["local", "localhost", "internal", "lan", "home.arpa"];
export function refusal(url, hosts) {
  if (url.protocol !== "https:")
    return "only https URLs are allowed";
  if (url.port)
    return "only port 443 is allowed";
  const host = url.hostname.toLowerCase().replace(/\.+$/, "");
  if (!host)
    return "the URL has no host";
  if (url.username || url.password)
    return "URLs with credentials are not allowed";
  if (host.includes(":") || /^(.*\.)?(\d+|0x[0-9a-f]*)$/.test(host))
    return "IP addresses are not allowed";
  if (host.length > 253 || !host.split(".").every((label) => /^[a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9_])?$/.test(label)))
    return "not a plain host name";
  const isIn = (domain) => host === domain || host.endsWith("." + domain);
  if (!host.includes(".") || LOCAL_DOMAINS.some(isIn))
    return "local hosts are not allowed";
  for (const domain of OWN_DOMAINS)
    if (isIn(domain))
      return domain + " is not reachable from widgets";
  if (hosts && !hosts.has(host))
    return NOT_LISTED;
  return;
}
export function isValidHostName(host) {
  let url;
  try {
    url = new URL("https://" + host + "/");
  } catch {
    return false;
  }
  return url.pathname === "/" && !url.port && !url.search && !url.hash && refusal(url, new Set([host])) === undefined;
}
export function isOverride(text, isInAddress = false) {
  const name = text.split(/[=:]/)[0].toUpperCase();
  if (isInAddress && (name === "METHOD" || name === "VERB"))
    return false;
  return /^X?(METHOD|VERB)$/.test(name.replace(/^[^A-Z]+/, "").split("[")[0].replace(/[^A-Z]/g, "").replaceAll("HTTP", "").replaceAll("OVERRIDE", ""));
}
const ROUTING = ["host", "x-forwarded-host", "forwarded", "connection", "keep-alive", "content-length", "transfer-encoding", "te", "trailer", "upgrade"];
const CHANGING = new Set("ACL BASELINE BIND CHECKIN CHECKOUT CONNECT CONTROL COPY DELETE LABEL LINK LOCK MERGE MKACTIVITY MKCALENDAR MKCOL MKREDIRECTREF MKWORKSPACE MOVE ORDERPATCH PATCH POST PROPPATCH PUT REBIND UNBIND UNCHECKOUT UNLINK UNLOCK UPDATE UPDATEREDIRECTREF BAN PURGE NOTIFY SUBSCRIBE UNSUBSCRIBE".split(" "));
function sentHeaders(headers) {
  const canSet = ([name, value]) => {
    const plain = name.toLowerCase().replaceAll("_", "-");
    return /^[a-z0-9-]+$/.test(plain) && !ROUTING.includes(plain) && !plain.startsWith("proxy-") && !/[\n-\r\u0085\u2028\u2029]/.test(value);
  };
  return [...new Map(Object.entries(headers).filter(canSet).map(([name, value]) => [name.toLowerCase(), value]))];
}
const decodedOnce = (bytes) => bytes.replace(/%([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
function decoded(text) {
  let bytes = Buffer.from(text).toString("latin1");
  for (let i = 0;i < 5; i++)
    bytes = decodedOnce(bytes);
  return bytes;
}
const textOf = (bytes) => Buffer.from(bytes, "latin1").toString();
function namesMethodIn(text, isAddress) {
  const bytes = decoded(text);
  if (/[\0\\]|%u/i.test(bytes) || decodedOnce(bytes) !== bytes || Buffer.from(textOf(bytes)).toString("latin1") !== bytes)
    return true;
  const parts = [];
  for (const part of (isAddress ? bytes.split(/[?&;]/) : [bytes]).filter(Boolean))
    parts.push(part.includes("=") || !parts.length ? part : parts.pop() + " " + part);
  return parts.some((part) => {
    const words = textOf(part).normalize("NFKD").toUpperCase().replace(/[^\0-\x7f]/g, "").match(/[A-Z]+/g) ?? [];
    const hasWord = words.some((word) => /METHOD|OVERRIDE|VERB$/.test(word)), odd = part.search(/[^\0-\x7f]/);
    if (odd < 0)
      return hasWord && (words.some((word) => CHANGING.has(word)) || isOverride(part, isAddress));
    return hasWord || odd < part.indexOf("=") || words.some((word) => /^(POST|PUT|PATCH|DELETE|MERGE)$/.test(word));
  });
}
function namesMethod(text, headers) {
  const type = headers.find(([name]) => name === "content-type")?.[1].toLowerCase() ?? "";
  if (type.split("charset").slice(1).some((rest) => rest !== "=utf-8") || headers.some(([, value]) => /[^\0-\x7f]/.test(value)))
    return true;
  return namesMethodIn(text, true) || headers.some(([name, value]) => namesMethodIn(name + ": " + value, false));
}
function bytesOf(text) {
  return /[^\w\-.~!$&'()*+,;=:@/?#%]/.test(text) ? Buffer.byteLength(text) + 2 * Buffer.byteLength(text.replace(/[\w\-.~!$&'()*+,;=:@/?#]/g, "")) : text.length;
}
function canHoldCredential(text, headers) {
  if (headers.some(([name]) => !["accept", "accept-language", "cache-control", "content-type", "user-agent"].includes(name)))
    return true;
  return textOf(decoded(text.split("#")[0])).toLowerCase().split(/[/?&;]/).filter((part) => part.includes("=")).map((part) => part.split(/[=[]/)[0].replace(/\P{Alphabetic}/gu, "")).some((name) => /(keys?|auth|sig|appid|pass|pwd)$|token|secret|passw|signature|session|jwt|credential|authorization|bearer|cookie/.test(name));
}
export const LIMITED = "with claude.ask or a feed, ";
export const NOT_LISTED = "the host is not in this widget's hosts";
export const NO_WRITE = 'A change (lights, a feeder, a push) is not allowed as a plain GET either: the iPhone sends each GET at install, with no tap. The guide says what to do, at "With `claude.ask` or `feed`"';
export function siteLimit(text, { method = "GET", headers = {}, body, isMarked } = {}) {
  const sent = sentHeaders(headers), most = SWIFT.Limits.shortReadBytes;
  if (method !== "GET" || (body ?? null) !== null || isMarked)
    return LIMITED + "only a GET with no body and no X-Verb goes out, also in an action. " + NO_WRITE + ". A read needs the GET form of the API or another source";
  if (namesMethod(text, sent))
    return LIMITED + "the address and headers must not name a method: no _method; no method, override or verb beside a word like update; no post, put, patch, delete or merge in a field with an accent. No backslash, %u or charset but UTF-8. Names and headers in ASCII. " + NO_WRITE;
  const bytes = sent.reduce((sum, [name, value]) => sum + name.length + value.length, bytesOf(text));
  if (bytes > most)
    return LIMITED + "the address and headers can have at most " + most + " bytes. These have " + bytes;
  if (canHoldCredential(text, sent))
    return LIMITED + "no field name can end in key, auth, sig, appid, pass or pwd, or hold a word like token, secret, session, cookie, jwt or signature (pageToken too). Only these headers: Accept, Accept-Language, Cache-Control, Content-Type, User-Agent. A key under another name, in the path or in a header is not allowed either: the source must need none";
  return;
}
export function imageProblem(trees, hosts, isLimited) {
  const refused = new Map;
  for (const tree of trees) {
    walk(tree, (node) => {
      const text = node.type === "Image" ? str(node.props.url) : undefined;
      if (text === undefined)
        return;
      let url;
      try {
        url = new URL(text);
      } catch {
        return refused.set("", "not a valid URL");
      }
      const why = refusal(url, hosts) ?? (isLimited ? siteLimit(text) : undefined);
      if (why)
        refused.set(prefix(url.hostname, 60), why);
    });
  }
  if (!refused.size)
    return;
  const [host, why] = sorted([...refused.keys()]).map((key) => [key, refused.get(key)])[0];
  return "Image(" + host + "): " + why + ". The iPhone asks for no such picture, and draws a grey box";
}

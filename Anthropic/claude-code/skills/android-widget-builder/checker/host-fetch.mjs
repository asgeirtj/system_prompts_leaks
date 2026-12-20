import { APP } from './limits.mjs';
import { walk } from './node.mjs';
import { sorted, str } from './values.mjs';

const OWN_DOMAINS = ['anthropic.com', 'anthropic.ai', 'anthropic.dev', 'ant.dev', 'claude.ai', 'claude.com', 'claude.app', 'claude.new', 'claude.design', 'claude.site',
  'claude.fedstart.com', 'claudestudio.com', 'claudestudio.ai', 'claudeusercontent.com', 'claudemcpcontent.com', 'claudemcpclient.com', 'appassets.androidplatform.net'];
const LOCAL_DOMAINS = ['local', 'localhost', 'localdomain', 'internal', 'intranet', 'lan', 'arpa', 'home', 'corp', 'mail', 'private', 'consul', 'svc', 'onion', 'metadata.goog',
  'nip.io', 'sslip.io', 'localtest.me', 'traefik.me', 'lvh.me', 'vcap.me', 'localho.st', 'fuf.me', 'lacolhost.com', 'local.gd'];

export function refusal(url, hosts) {
  if (url.protocol !== 'https:') return 'only https URLs are allowed';
  if (url.port) return 'only port 443 is allowed';
  const host = url.hostname.toLowerCase().replace(/\.+$/, '');
  if (!host) return 'the URL has no host';
  if (url.username || url.password) return 'URLs with credentials are not allowed';
  if (host.includes(':') || /^(.*\.)?(\d+|0x[0-9a-f]*)$/.test(host)) return 'IP addresses are not allowed';
  if (host.length > 253 || !host.split('.').every(label => /^[a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9_])?$/.test(label)))
    return 'not a plain host name';
  const isIn = domain => host === domain || host.endsWith('.' + domain);
  if (!host.includes('.') || LOCAL_DOMAINS.some(isIn)) return 'local hosts are not allowed';
  for (const domain of OWN_DOMAINS) if (isIn(domain)) return domain + ' is not reachable from widgets';
  if (host.includes('xn--')) return 'a host with letters outside a-z is not reachable from widgets';
  if (hosts && !hosts.has(host)) return "the host is not in this widget's hosts";
  return undefined;
}

const ESPN = '. For a team ask /teams/<id> (nextEvent, record), and /scoreboard/<event id> for 1 game. For a league ask /scoreboard?dates=YYYYMMDD, 1 day at a time, 3 days at most';
const RATES = 'api.frankfurter.dev/v2/rates?base=USD&quotes=EUR,EGP, which sends [{date, base, quote, rate}]';
const IN_V1 = /^(AUD|BRL|CAD|CHF|CNY|CZK|DKK|EUR|GBP|HKD|HUF|IDR|ILS|INR|ISK|JPY|KRW|MXN|MYR|NOK|NZD|PHP|PLN|RON|SEK|SGD|THB|TRY|USD|ZAR)$/i;
const ELSE = '. Take another source, or leave it out and tell the person';
const ENDED = [
  [/^site(\.web)?\.api\.espn\.com\/.*\/scoreboard\/?\?(.*&)?dates=\d{8}-\d/, 'ESPN refuses a range of dates' + ESPN],
  [/^site(\.web)?\.api\.espn\.com\/.*\/(nba|nhl|mlb)\/teams\/\w+\/schedule(?!.*seasontype=[13]\b)/, 'this schedule is too large for the phone' + ESPN],
  [/^api\.frankfurter\.app\//, 'it has moved. Use ' + RATES],
  [/^(www\.)?thesportsdb\.com\/api\/v1\/json\/[123]\//, 'the free key has changed. Write /json/123/'],
  [/^(api\.nasa\.gov\/planetary\/apod|apod\.nasa\.gov\/)/, 'it has moved. Use science.nasa.gov/wp-json/wp/v2/apod-basic?per_page=1, which sends [{date, title, media_type, hdurl}]. The picture is on assets.science.nasa.gov: give it ?w=800'],
  [/^www3?\.nhk\.or\.jp\/rss\/news\//, 'it has moved to news.web.nhk/n-data/conf/na/rss/'],
  [/^(www\.)?stooq\.(com|pl)\/(?!.*apikey=)/, 'it wants a key' + ELSE],
  [/^api\.jikan\.moe\//, 'it has shut down' + ELSE],
];
export function endOf(url) {
  const address = (url.hostname.replace(/\.+$/, '') + url.pathname + url.search).toLowerCase(),
    lacking = /^api\.frankfurter\.dev\/v1\/(latest|[\d-]+\.\.)/.test(address) && ['base', 'symbols', 'from', 'to'].flatMap(key => url.searchParams.get(key)?.split(',') ?? []).find(code => /^[a-z]{3}$/i.test(code) && !IN_V1.test(code));
  return lacking ? 'v1 has no ' + lacking + '. Use ' + RATES : ENDED.find(([form]) => form.test(address))?.[1];
}
const PLACEHOLDER =
  /^your([_-][\w-]+|name|site|domain|server|host|company)(?=\.)|^([\w-]{2,}\.)+example\.(com|net)(?=\/)|(?<=[/=])((your|paste|insert)[_-]([\w-]*[_-])?(id|url|link|host|domain|server|here)\b|replace[_-]?(me|with)(?![a-z]))|(?<=\/)(sheet|script|deployment|file)[_-]?id(?=[/?]|$)(?!\/\d)|(?<=^[^?]*)<\w+>|placeholder(?!\.)|(?<!x)x{6,40}(?!x)/;
export function hasPlaceholder(url, code) {
  const found = PLACEHOLDER.exec((url.hostname + url.pathname + url.search).toLowerCase().replaceAll('%3c', '<').replaceAll('%3e', '>'));
  return found !== null && code.toLowerCase().includes(found[0]);
}
export const isInAMend = words => ENDED.some(([, mend]) => mend.includes(words));

const REDDIT = ['redd.it', 'reddit-image.s3.us-east-1.amazonaws.com', 'reddit.com', 'redditgifts.com', 'redditinc.com', 'redditmedia.com', 'redditspace.com', 'redditstatic.com', 'meme-api.com'];

export function usesReddit({ hosts, code }, task) {
  const inCode = [...unescape(String(code)).matchAll(/\/\/([\w.-]+)/g)].map(found => found[1]),
    words = unescape(task ?? '');
  const names = [hosts ?? [], inCode, words.match(/[\w.-]+/g) ?? []].flat().map(name => String(name).toLowerCase().replace(/\.+$/, ''));
  return names.some(name => REDDIT.some(own => name === own || name.endsWith('.' + own))) || /reddit(?!o(?!r)|i(?![ins])|ual|ch)/i.test(words) || /(?<![\p{Script=Latin}\d_/])(?<!:(?=\/))\/?r\/(?!min\b)\w\w/u.test((task ?? '').replace(/%2F/gi, '/').replace(/%3A/gi, ':'));
}

const PLAIN_NAME = String.raw`(METHOD|OVERRIDE|VERB(?![A-Z]))[A-Z_-]{0,24}[^A-Z=:&;?]*[=:]`,
  ODD_NAME = String.raw`\uFFFD[A-Z_\uFFFD-]{0,24}[^A-Z=:&;?\uFFFD]*=`,
  WRITE = String.raw`(\uFFFD[^A-Z&]{0,24})?(POST|PUT|PATCH|DELETE|MERGE)(?![A-Z_])|[A-Z]{1,6}\uFFFD|\uFFFD[A-Z]`,
  RARE_WRITE =
    'ACL|BAN|(BASELINE|VERSION)-CONTROL|(RE|UN)?BIND|CHECKIN|(UN)?CHECKOUT|CONNECT|COPY|LABEL|(UN)?LINK|(UN)?LOCK|MOVE|NOTIFY|' +
    'MK(ACTIVITY|CALENDAR|COL|REDIRECTREF|WORKSPACE)|(ORDER|PROP)PATCH|PURGE|(UN)?SUBSCRIBE|UPDATE(REDIRECTREF)?',
  OVERRIDE = String.raw`([?&;][^A-Z=&;?]*(?<=[_.\[])METHOD|METHOD[^A-Z]?OVERRIDE)[^A-Z=&;?]*=(?!(GET|HEAD)(?![A-Z])|&|$)`,
  NAMES_A_WRITE = new RegExp(String.raw`(${PLAIN_NAME}|${ODD_NAME})[^A-Z&\uFFFD]*(${WRITE})|${PLAIN_NAME}[^A-Z&]*(${RARE_WRITE})(?![A-Z0-9_./=-])|${OVERRIDE}`);

export function namesAWrite(text) {
  if (text.length > 8000) return true;
  const readings = [text.replace(/[\t\n\f\r]/g, '')];
  while (readings.length < 7) readings.push(readings.at(-1).replace(/(%[0-9a-f]{2})+/gi, run => Buffer.from(run.replaceAll('%', ''), 'hex').toString()));
  const capitals = one =>
    one
      .replace(/[%\\]u[0-9a-f]{4}|\\x[0-9a-f]{2}/gi, escape => String.fromCharCode(parseInt(escape.slice(2), 16)).replace('%', '\uFFFD'))
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toUpperCase()
      .replace(/\\[0-7]{1,3}|[^\0-\x7F]+/g, '\uFFFD');
  return readings[5] !== readings[6] || readings.map(capitals).some(one => one.includes('\0') || NAMES_A_WRITE.test(one));
}

export const SITE_RULE = `with claude.ask or data.json, each load() and each action sends at most ${APP.shortReadsPerRun} requests. A GET has at most ${APP.shortReadBytes} bytes of address and headers, and an Image() address at most ${APP.shortReadBytes} bytes. Send fewer, shorten the address or the headers, or skip that picture`;

export function isValidHostName(host) {
  let url;
  try {
    url = new URL('https://' + host + '/');
  } catch {
    return false;
  }
  return url.pathname === '/' && !url.port && !url.search && !url.hash && refusal(url, new Set([host])) === undefined;
}

export function imageProblem(trees, hosts, shown, canBeSteered) {
  const refused = new Map();
  for (const tree of trees) {
    walk(tree, node => {
      const text = node.type === 'Image' ? str(node.props.url) : undefined;
      if (text === undefined) return;
      let url;
      try {
        url = new URL(text);
      } catch {
        return refused.set('', 'not a valid URL');
      }
      const why = refusal(url, hosts) ?? (namesAWrite(text) ? 'take method, override or verb out of its address (_method=POST)' : canBeSteered && Buffer.byteLength(text) > APP.shortReadBytes ? SITE_RULE : undefined);
      if (why) refused.set(shown(url.hostname), why);
    });
  }
  if (!refused.size) return undefined;
  const [host, why] = sorted([...refused.keys()]).map(key => [key, refused.get(key)])[0];
  return 'Image(' + host + '): ' + why + '. The phone asks for no such picture, and draws a grey box';
}

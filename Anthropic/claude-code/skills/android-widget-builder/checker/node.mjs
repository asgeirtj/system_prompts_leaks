import { isObject, jsonText, obj, prefix, sorted, str, unique } from './values.mjs';
import { refusal } from './host-fetch.mjs';
import { APP } from './limits.mjs';

export function decodeNode(o) {
  const { type, props = {}, children = [], text } = o;
  if (typeof type !== 'string' || !isObject(props) || !Array.isArray(children) || (text != null && typeof text !== 'string')) throw new Error('not a node');
  return { type, props, children: children.map(decodeNode), text: text ?? undefined };
}

export function walk(node, visit, depth = 0, path = '0') {
  visit(node, depth, path);
  node.children.forEach((child, i) => walk(child, visit, depth + 1, path + '.' + i));
}

export const nodeAt = (root, path) => path.split('.').slice(1).reduce((node, i) => node?.children[i], root);
export const isIn = (path, above) => path === above || path?.startsWith(above + '.') === true;

export const stepsOf = (node, name) => (Array.isArray(node.props.modifier) ? node.props.modifier : []).filter(step => step?.[0] === name).map(step => step.slice(1));
export const controlOf = node => obj(stepsOf(node, 'clickable')[0]?.[0]);
export const nameOf = node => str(node.props.as) ?? node.type;
export const isList = node => node.type === 'LazyColumn';
const some = (node, is) => is(node) || node.children.some(child => some(child, is));
const count = node => 1 + node.children.reduce((sum, child) => sum + count(child), 0);
const outside = node => (isList(node) ? 1 : 1 + node.children.reduce((sum, child) => sum + outside(child), 0));
export const isTooLarge = root => outside(root) > APP.nodes || count(root) - outside(root) > APP.rowNodes;

export function tapOf(node, actions) {
  const control = controlOf(node);
  if (!actions.has(control?.action)) return undefined;
  const { action, args, checked, role } = control,
    sent = typeof checked === 'boolean' && role !== 'RadioButton' ? { ...obj(args), value: !checked } : args;
  return { action, args: sent == null ? null : jsonText(sent), shown: args == null ? '' : jsonText(args), isOff: control.enabled === false, sendsValue: sent !== args };
}

export function allowedLink(text) {
  if (typeof text !== 'string' || !/^https:\/\//i.test(text) || text.includes('\\') || /^https:\/\/[^/?#]*@/i.test(text)) return undefined;
  let host = '';
  try {
    host = new URL(text).hostname.toLowerCase();
  } catch {
  }
  return { host };
}

export const NO_LINK = 'openUrl takes an https:// address, with no name before the host and no backslash';

export function lint(root, actions) {
  const problems = [],
    images = new Set();
  let lists = 0;
  (function visit(node, depth, controls) {
    const control = controlOf(node),
      name = nameOf(node);
    if (depth === APP.depth + 1) problems.push('tree is deeper than ' + APP.depth);
    if (control?.action !== undefined && !actions.has(control.action)) problems.push(name + " names action '" + control.action + "' which widget.actions does not have");
    if (jsonText(control?.args ?? null).length > APP.args) problems.push('the args of an action hold 1 KB at most');
    if (control?.url !== undefined && !allowedLink(control.url)) problems.push(NO_LINK);
    if (control && controls === 2) problems.push('controls lie 2 deep at most: a clickable row, and controls in it');
    if (node.type === 'Image') images.add(node.props.url);
    if (isList(node)) {
      if (++lists === 2) problems.push('a widget has 1 lazy list in a picture. Make the other one a Column');
      if (controls || control) problems.push('a lazy list cannot be in a control. Make its rows clickable');
      if (node.children.length > APP.rows) problems.push(name + ' has ' + node.children.length + ' items, the cap is ' + APP.rows);
    }
    for (const child of node.children) visit(child, depth + 1, controls + (control ? 1 : 0));
  })(root, 0, 0);
  if (isTooLarge(root)) problems.push('the tree has ' + outside(root) + ' nodes and ' + (count(root) - outside(root)) + ' in rows of its list. The caps are ' + APP.nodes + ' and ' + APP.rowNodes);
  if (images.size > APP.images) problems.push(images.size + ' different Images in a picture. The phone loads ' + APP.images);
  return sorted(unique(problems));
}

const INSTEAD = {
  VStack: 'Column', HStack: 'Row', ZStack: 'Box', Grid: 'Rows of weight(1), or LazyVerticalGrid', GridRow: 'Row', Group: 'an array', Header: 'a Row over the list',
  List: 'LazyColumn', Link: 'Modifier.clickable(openUrl(url))', Toggle: 'Switch or Checkbox', Gauge: 'CircularProgressIndicator and a Text', Divider: 'HorizontalDivider',
  Progress: 'LinearProgressIndicator', Rectangle: 'a Box with a background', RoundedRectangle: 'a Box with a background', Capsule: 'a Box with a background',
  Circle: 'background(color, CircleShape), or drawCircle in a Canvas', Ellipse: 'drawOval in a Canvas', Scaffold: 'Surface', LazyRow: 'Row', FlowRow: 'Rows',
  stickyHeader: 'a Row over the list', remember: 'ctx.state', mutableStateOf: 'ctx.state', actionRunCallback: 'action(name, args)',
  actionStartActivity: 'openUrl(url)', BoxWithConstraints: 'ctx.width and ctx.height', '.defaultWeight': '.weight(1)', '.cornerRadius': '.clip(RoundedCornerShape(n))',
};
const bare = code => code.replace(/\/\/.*$|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/gm, '""');

export function foreignNames(code) {
  const text = bare(code);
  return Object.keys(INSTEAD)
    .filter(name => new RegExp((name[0] === '.' ? '\\' : '(?<![\\w.$])') + name + '\\(').test(text) && !new RegExp('(const|let|var|function) ' + name + '\\b').test(text))
    .map(name => name + '( is not here: write ' + INSTEAD[name]);
}

export const isOld = code => /(?<![\w.$])[VHZ]Stack\(|\bctx\.family\b/.test(bare(code));

export function ownLinkProblem(trees, code) {
  let found;
  for (const tree of trees)
    walk(tree, node => {
      const url = controlOf(node)?.url,
        host = allowedLink(url)?.host;
      if (!host || !code.toLowerCase().includes(host)) return;
      const isOwn = /(^|\.)(claude\.(app|design|new|site)|anthropic\.(ai|dev)|claudestudio\.(ai|com)|claudeusercontent\.com)\.?$/.test(host),
        why = isOwn ? 'it is not reachable from widgets' : refusal(new URL(url));
      if (why) found ??= 'openUrl(' + prefix(host, 60) + '): ' + why + '. The phone opens no such link. Link to another page, or take the link out';
    });
  return found;
}

export function linkProblem(trees, isPrivate, hosts, given, shown) {
  if (!isPrivate) return undefined;
  const outside = new Set();
  for (const tree of trees) {
    walk(tree, node => {
      const text = controlOf(node)?.url,
        url = allowedLink(text);
      if (url && !hosts.has(url.host) && !given.includes(text)) outside.add(shown(url.host));
    });
  }
  if (!outside.size) return undefined;
  return 'a widget with a connector can link only to hosts in `hosts`, not to ' + sorted(outside).join(', ');
}

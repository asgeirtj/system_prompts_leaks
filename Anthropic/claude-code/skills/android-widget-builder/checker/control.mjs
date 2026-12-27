import { isIcon } from './icons.mjs';
import { STEPS } from './limits.mjs';
import { controlOf, tapOf, walk } from './node.mjs';
import { chars, quote } from './values.mjs';

const CHARACTERS = 16;

export async function checkControl(v) {
  if (v.input.light) return;
  const said = new Set(),
    fails = (text, kind = text) => said.has(kind) || (said.add(kind), v.report.add('code', text, { head: 'control' }));
  let first;
  try {
    if (v.runtime.evaluate('typeof widget.control', 'host.js') === 'undefined') return;
    first = v.state ?? v.runtime.firstState();
  } catch (error) {
    return void fails(error.message);
  }
  if (first === null) return;
  const words = new Set(),
    states = [first, null, ...v.afterTaps];
  let [last, left] = [first, STEPS];
  const stored = () => JSON.stringify([...v.runtime.storage]);
  for (const state of states) {
    const unanswered = v.runtime.unanswered;
    try {
      const entries = v.runtime.timeline(state, { ...v.context('small'), part: 'control' });
      for (const { tree } of entries) {
        const action = controlOf(tree)?.action,
          [icon, title, value] = tree.children.map(node => node.props.name ?? node.text ?? '');
        if (action === undefined) throw new Error('it is a function that returns { title, value, icon, action }, in each state');
        if (!Object.values(v.held).some(actions => actions.has(action))) fails('no control in the widget runs the action ' + quote(action, 40) + ', or widget.actions does not have it');
        if (!isIcon(icon)) fails('no icon has the name ' + quote(icon, 40) + '. Take one of `check.mjs --icons`', 'icon');
        if (!title.trim()) fails('title is empty');
        for (const text of [title, value]) {
          if (chars(text).length > CHARACTERS) fails(quote(text, 40) + ' is cut. At most ' + CHARACTERS + ' characters', 'cut');
          if (/\b(NaN|undefined|null|Infinity|Invalid Date)\b|\[object /.test(text)) fails(quote(text, 40) + ' lacks a value', 'dud');
        }
        words.add('[' + quote(icon, 40) + '] ' + quote(title, 40) + ' / ' + quote(value, 40));
      }
      const tap = tapOf(entries[0].tree, v.actions);
      if (!tap || state === null) continue;
      const own = [];
      for (const family of v.families) walk(v.runtime.timeline(state, v.context(family), true)[0].tree, node => own.push(...[tapOf(node, v.actions)].filter(one => one?.action === tap.action)));
      const isOff = own.length > 0 && own.every(one => one.isOff),
        before = stored(),
        after = await v.runAction(tap.action, tap.args, state, 'small'),
        acts = after !== state || stored() !== before;
      if (state === first && !acts && !isOff && own.length > 0 && own.every(one => one.args !== null) && !v.runtime.fetches && !v.runtime.storage.size) fails('a tap on it changes nothing. The action gets only its `args`');
      if (isOff && acts) fails('the widget has ' + quote(tap.action, 40) + ' off in a state where the tile still runs it. Let the action change nothing there');
      if (state === last && after !== state && left-- > 0) states.push((last = after));
    } catch (error) {
      if (v.runtime.unanswered === unanswered) fails(error.message);
    }
  }
  if (said.size) v.report.notes.push('if a line on control stays after 2 rounds, and you added control unasked in this turn, take it out');
  v.report.notes.push('control says: ' + [...words].slice(0, 4).join('; '));
}

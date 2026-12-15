import { quote } from './values.mjs';
import { nodeAt, walk } from './node.mjs';
import { boxOf } from './paint.mjs';

const drawing = node => JSON.stringify(node, (key, v) => (key === 'contentDescription' || key === 'key' || ['semantics', 'clickable'].includes(v?.[0]) ? undefined : v));
function icons(node, names = []) {
  walk(node, part => part.type === 'Icon' && names.push(part.props.name));
  return names.join();
}

function strip(layout) {
  const letters = layout.spoken.filter(said => /^\p{L}{1,2}$/u.test(said.text)),
    marks = layout.paint.filter(op => ['fill', 'stroke', 'symbol'].includes(op.op)).map(op => ({ op, box: boxOf(op) }));
  for (const first of letters) {
    const row = letters.filter(said => Math.abs(said.box[1] - first.box[1]) < 2),
      at = ({ box: [x, y, w, h] }) =>
        marks.filter(({ box }) => box[2] - box[0] < 60 && Math.abs((box[0] + box[2]) / 2 - x - w / 2) < 6 && box[3] > y - 40 && box[1] < y + h + 40).map(({ op }) => op.op + JSON.stringify(op.style) + op.name).join(),
      isSaid = layout.spoken.some(said => said.box[2] >= 5 * first.box[2] && Math.abs(said.box[1] - first.box[1]) < 44 && said.isLabel);
    if (row.length >= 5 && row.every(at) && new Set(row.map(at)).size > 1 && !isSaid) return row.map(said => said.text);
  }
}

export function spokenProblems(now, before, tap) {
  const out = [],
    controlsOf = ({ layout }) => new Map(layout.taps.filter(c => c.type !== 'link').map(c => [c.action + ' ' + c.args, c])),
    controls = controlsOf(now),
    names = [...controls.values()].map(c => c.label),
    name = names.find((one, i) => one && names.indexOf(one) < i);
  if (name)
    out.push({
      id: 'G24',
      text: names.filter(one => one === name).length + ' controls have the same TalkBack name, ' + quote(name, 24) + '. Name what each one acts on in its `contentDescription`: "Done, " + item.name, or for a cell "Row 2, column 3"',
    });
  const letters = strip(now.layout);
  if (letters)
    out.push({
      id: 'G26',
      text: 'TalkBack reads only ' + quote(letters.join(', '), 24) + ': the marks beside the letters say nothing. Give each letter a `contentDescription` with its state ("Monday, done"), or the whole strip 1 ("3 of 7 days done")',
    });
  const repeated = names.map(one => one.toLowerCase().split(', ')).map(parts => parts.find((a, i) => a.length > 2 && parts.slice(i + 1).some(b => b.startsWith(a)))).find(Boolean);
  if (repeated)
    out.push({ id: 'G27', text: 'TalkBack says ' + quote(repeated, 24) + ' twice: the control shows these words, and a `contentDescription` in it repeats them. Leave only the state in it ("Done")' });
  if (!before?.layout || !tap) return out;
  const earlier = controlsOf(before),
    key = tap.action + ' ' + tap.shown,
    [old, tapped] = [earlier.get(key), controls.get(key)],
    differ = (look, a, b) => look(nodeAt(before.tree, a.path)) !== look(nodeAt(now.tree, b.path));
  if (
    old && tapped && tapped.checked === undefined && old.label === tapped.label &&
    (differ(icons, old, tapped) || (differ(drawing, old, tapped) && [...earlier].some(([other, c]) => other !== key && c.action === tap.action && controls.has(other) && !differ(drawing, c, controls.get(other)))))
  )
    out.push({
      id: 'G25',
      text: 'after a tap on ' + quote(tap.action, 24) + ' the control looks different, but TalkBack says the same. Use `toggleable`, or say the state: `contentDescription: on ? "Done" : "Not done"`',
    });
  return out;
}

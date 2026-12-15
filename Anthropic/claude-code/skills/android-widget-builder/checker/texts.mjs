import { skillFile } from './root.mjs';

const valueOf = (values, key) => {
  if (!(key in values)) throw new Error('a text wants a value for ' + key);
  return values[key];
};

export function fill(text, values) {
  const choice = /\{\{\?(\w+)\|([^|}]*)\|([^|}]*)\}\}/g,
    plain = /\{\{(\w+)\}\}/g;
  const left = /\{\{.{0,40}/.exec(text.replace(choice, '').replace(plain, ''));
  if (left) throw new Error('a text has a mark that cannot be read: ' + left[0]);
  return text.replace(choice, (_, key, yes, no) => (valueOf(values, key) ? yes : no)).replace(plain, (_, key) => valueOf(values, key));
}

export function text(name, values = {}) {
  const lines = skillFile('texts/' + name + '.md')
    .replace(/\n$/, '')
    .split('\n')
    .filter(line => {
      const mark = /^\{\{\?(\w+)\}\}/.exec(line);
      return !mark || valueOf(values, mark[1]);
    })
    .map(line => line.replace(/^\{\{\?\w+\}\}/, ''));
  let step = 0;
  return fill(lines.map(line => (line.startsWith('#. ') ? ++step + line.slice(1) : line)).join('\n'), { ...values, steps: step });
}

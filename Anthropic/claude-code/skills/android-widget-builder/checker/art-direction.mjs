import { isObject, prefix } from './values.mjs';
import { MOVES } from './pick.mjs';

const ARCHETYPES = ['number', 'level', 'ring', 'arc', 'chart', 'dots', 'headline', 'color-coded list', 'picture', 'tiles', 'board', 'bar'];

export function parseLook(value) {
  if (!isObject(value)) return { problem: '`look` is missing in the json block' };
  const text = key => prefix(typeof value[key] === 'string' ? value[key] : '', 160);
  const empty = ['idea', 'hero', 'archetype', 'palette', 'type'].find(key => !text(key));
  if (empty) return { problem: '`look.' + empty + '` is missing' };
  const look = {
    idea: text('idea'),
    hero: text('hero'),
    archetype: text('archetype').toLowerCase(),
    palette: text('palette'),
    type: text('type'),
    style: text('style'),
    manner: value.manner === true,
    move: MOVES.find(move => move === value.move),
    level: [1, 2, 3, 4, 5].includes(Number(value.level)) ? Number(value.level) : undefined,
  };
  if (!ARCHETYPES.includes(look.archetype))
    return { problem: '`look.archetype` is one of: ' + ARCHETYPES.filter(a => a !== 'bar').join(', ') };
  return { look };
}

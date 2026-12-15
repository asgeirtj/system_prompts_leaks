import { icons } from './fonts.mjs';
import { own, quote } from './values.mjs';

let names;
export const isIcon = name => !(names ??= icons() ?? false) || Object.hasOwn(names, name);

export const allIcons = () => Object.keys(icons() ?? {}).join(' ');

const GLYPHS = {
  airplane: 'plane',
  bag: 'bag',
  basket: 'bag',
  bed: 'bed',
  bicycle: 'bike',
  bike: 'bike',
  birthday: 'cake',
  car: 'car',
  cart: 'bag',
  dice: 'die',
  die: 'die',
  drop: 'drop',
  dumbbell: 'weight',
  figure: 'walk',
  fish: 'fish',
  flame: 'flame',
  fork: 'meal',
  heart: 'heart',
  humidity: 'drop',
  leaf: 'leaf',
  music: 'note',
  paw: 'paw',
  pawprint: 'paw',
  pill: 'pill',
  pills: 'pill',
  plane: 'plane',
  snowflake: 'snow',
  soccerball: 'ball',
  sparkle: 'sparkle',
  sparkles: 'sparkle',
  tennisball: 'ball',
  trophy: 'trophy',
  umbrella: 'umbrella',
  water: 'wave',
  wind: 'wind',
};

const plainName = name => name.toLowerCase().replace(/^icons\.\w+\.|^ic_|[.\-_ ]/g, '');

function insteadOf(name) {
  const icon = Object.keys(names).find(one => one.toLowerCase() === plainName(name)),
    glyph = own(GLYPHS, name.split(/[._]|(?=[A-Z])/)[0].toLowerCase());
  return icon ? '"' + icon + '"' : glyph ? 'glyph("' + glyph + '", ...) of parts.js' : 'another icon, a word, or draw it';
}

export function iconLine(drawn) {
  const wrong = [...drawn].filter(name => !isIcon(name));
  if (!wrong.length) return undefined;
  return (
    'no icon has the name ' +
    wrong.slice(0, 12).map(name => quote(name, 40) + ' (take ' + insteadOf(name) + ')').join(', ') +
    (wrong.length > 12 ? ' and ' + (wrong.length - 12) + ' more' : '') +
    ". Icon takes the names of Claude's icons, not Material's: `check.mjs --icons` prints them"
  );
}

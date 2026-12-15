import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

export const OWN_END = 40;

export function skillFile(name, parse = text => text) {
  try {
    return parse(fs.readFileSync(path.join(ROOT, name), 'utf8'));
  } catch (error) {
    console.log('check.mjs failed: ' + name + ' of the skill is missing or damaged (' + error.message + '). Install the skill anew');
    process.exit(process.env.WIDGET_CHECK_CHILD ? OWN_END + 2 : 2);
  }
}

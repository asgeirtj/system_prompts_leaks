import fs from 'node:fs';
import path from 'node:path';
import { isObject, prefix } from './values.mjs';

export class Rounds {
  constructor(folder, isKept) {
    this.file = path.join(folder, '.rounds.json');
    this.isKept = isKept;
    let old;
    try {
      old = JSON.parse(fs.readFileSync(this.file, 'utf8'));
    } catch {}
    this.onFile = isObject(old) ? old : {};
    this.mark = this.onFile.mark;
    this.failure = undefined;
  }

  count(key) {
    return Number.isInteger(this.onFile[key]) ? this.onFile[key] : 0;
  }

  list(key) {
    return Array.isArray(this.onFile[key]) ? this.onFile[key] : [];
  }

  past() {
    const fresh = { rounds: 0, design: 0, seen: {}, print: '', good: false, goodPrints: [] },
      old = this.onFile;
    if (!this.isKept || !isObject(old.seen)) return fresh;
    return {
      ...fresh,
      ...old,
      rounds: this.count('rounds'),
      design: this.count('design'),
      goodPrints: this.list('goodPrints'),
      codes: isObject(old.codes) ? old.codes : {},
    };
  }

  write(all) {
    if (!this.isKept) return;
    try {
      fs.writeFileSync(this.file, JSON.stringify({ ...all, mark: this.mark }));
    } catch (error) {
      this.failure =
        '.rounds.json could not be written (' +
        prefix(error.message, 300) +
        '), so no later run knows of this one, and --page will refuse. Make a new folder in the current directory, copy widget.js and widget.json there, and run again';
    }
  }

  keep(more) {
    this.write({ ...this.onFile, ...more });
  }
}

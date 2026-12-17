import { plain, prefix } from "./values.mjs";
const SOFT = new Set(["layout", "contrast", "reach", "design"]);
const FAMILIES = ["small", "medium", "large", "extraLarge", "extraWide", "circular", "rectangular", "inline", "control"];
const MOST_WORDS = 8;
const noNumbers = (text) => text.replace(/\d+/g, "#");
const noQuotesOrNumbers = (text) => noNumbers(text.replace(/"[^"]*"/g, '""'));
const noCount = (text) => noQuotesOrNumbers(text).replace(/("", )+/g, "").replace(/\b(is|are|ends?|fits?|has|have)\b/g, "").replace(/\bcuts (?:it|them)\b/, "cuts");

export class Fault {
  constructor(kind, text, more = {}) {
    Object.assign(this, { kind, text, families: [], state: "", days: 0, notes: [] }, more);
  }
  with(more) {
    return new Fault(this.kind, this.text, { ...this, ...more });
  }
  noted(about, text) {
    return this.with({ notes: [...this.notes, { about, text }] });
  }
  get line() {
    const families = this.families.join(", ");
    const head = this.head ?? (this.kind === "updates" ? "updates" + (this.id ? ", " + this.id : "") + (families ? " (" + families + ")" : "") : this.kind + "(" + families + ")");
    return plain((head === "" ? "" : head + this.state + ": ") + this.text + this.brackets);
  }
  get brackets() {
    return this.notes.map((note) => " (" + note.text + ")").join("");
  }
  get isSoft() {
    return SOFT.has(this.kind);
  }
  get isBug() {
    return this.kind === "broken" || this.kind === "cut";
  }
  get isWrong() {
    return this.kind === "broken" && /^W\d/.test(this.id ?? "");
  }
  get elsewhere() {
    return this.notes.find((note) => note.about === "iphone" || note.about === "canvas");
  }
  get isOfConnector() {
    return this.kind === "connector" || /connector: |needs a second tap/.test(this.text);
  }
  get lacksReply() {
    return this.text.includes("no reply on file");
  }
  get isOfRoutine() {
    return this.kind === "updates" && (this.id === "routine" || this.text.includes("routine"));
  }
  get keyAcrossScreens() {
    const at = this.kind + " " + this.families.join(" ") + ": ";
    if (this.kind === "cut")
      return at + noNumbers(this.text);
    if (this.kind === "design")
      return "design: " + noQuotesOrNumbers(this.text).replace(/the (left|right) /, "the side ");
    if (this.kind === "broken")
      return at + (this.words ? this.text : noQuotesOrNumbers(this.text));
    return this.kind === "render" && this.isAfterTap ? this.with({ state: "" }).line : this.line;
  }
  get wordless() {
    return this.words ? '"" ' + this.many : this.text;
  }
  get keyAcrossFamilies() {
    return noCount(this.wordless);
  }
  get keyAcrossRounds() {
    return prefix(noCount(this.wordless + this.brackets), 70);
  }
}
export const onWords = (words, count, one, many) => ({ text: words.join(", ") + " " + (count === 1 ? one : many), words, many });
export function eachLineOnce(faults) {
  const first = new Map;
  for (const fault of faults)
    if (!first.has(fault.line))
      first.set(fault.line, fault);
  return [...first.values()];
}
export function mergedBugs(faults) {
  const alike = new Map;
  for (const fault of faults)
    if (fault.kind === "broken")
      alike.set(fault.keyAcrossFamilies, [...alike.get(fault.keyAcrossFamilies) ?? [], fault]);
  return faults.flatMap((fault) => {
    if (fault.kind !== "broken")
      return [fault];
    const all = alike.get(fault.keyAcrossFamilies);
    return all[0] === fault ? [mergedBug(all)] : [];
  });
}
function mergedBug(all) {
  const first = all[0], families = FAMILIES.filter((family) => all.some((fault) => fault.families.includes(family))), words = [...new Set(all.flatMap((fault) => fault.words ?? []))];
  if (words.length < 2)
    return families.length > 1 ? first.with({ families }).noted("family", "in " + first.families[0]) : first;
  const shown = words.slice(0, MOST_WORDS), merged = first.with({ families, words: shown, text: shown.join(", ") + " " + first.many });
  if (new Set(all.map((fault) => fault.elsewhere?.text)).size === 1)
    return merged;
  const notes = first.notes.filter((note) => note !== first.elsewhere);
  return all.some((fault) => fault.elsewhere?.about === "canvas") ? merged.with({ notes }).noted("canvas", "some of them only on an iPhone whose canvas is a little wider or taller") : merged.with({ notes }).noted("iphone", "some of them only at the sizes of a smaller or a larger iPhone");
}

export class Report {
  constructor(faults = []) {
    Object.assign(this, { faults, notes: [], pictures: [] });
  }
  get errors() {
    return Object.freeze(this.faults.map((fault) => fault.line));
  }
  add(kind, text, more) {
    this.faults.push(new Fault(kind, text, more));
  }
}

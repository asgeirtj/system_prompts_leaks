import { __width } from "../layout.mjs";
import { loadProfiles } from "./profiles.mjs";
import { own } from "./values.mjs";
const SERIF = /^(\.serif|academy engraved let|baskerville|bodoni 72|cochin|didot|georgia|hoefler text|palatino|party let|savoye let|snell roundhand|times new roman|zapfino)$/, MONOSPACED = /^(\.monospaced|courier new)$/, OTHER = /^(\.default|\.rounded|american typewriter|avenir next( condensed)?|bradley hand|chalkboard se|chalkduster|copperplate|din alternate|din condensed|futura|gill sans|impact|marker felt|noteworthy|optima|papyrus|rockwell)$/, ONE_WEIGHT = /academy|bradley|chalkduster|^din|impact|papyrus|party|savoye|zapfino/;
const ALIASES = {
  "system-ui": ".default",
  "sans-serif": ".default",
  "ui-rounded": ".rounded",
  "ui-serif": ".serif",
  serif: ".serif",
  "ui-monospace": ".monospaced",
  monospace: ".monospaced",
  arial: ".default",
  avenir: "avenir next",
  bodoni: "bodoni 72",
  courier: "courier new",
  times: "times new roman",
  cursive: "snell roundhand"
};
const WIDTH = [
  [/din condensed|savoye/, 0.65],
  [/condensed|party|snell/, 0.8],
  [/bodoni|impact|marker|din alternate|times|optima|palatino/, 0.9],
  [/typewriter|futura|rockwell|copperplate/, 1.1],
  [/chalkduster/, 1.25],
  [/zapfino/, 1.6],
  [/./, 1]
], STROKE = [
  [/academy|party|savoye|snell/, 0.03],
  [/didot|bodoni|cochin|papyrus|zapfino/, 0.045],
  [/baskerville|courier/, 0.055],
  [/serif|georgia|hoefler|optima|palatino|times|noteworthy|bradley|chalkduster/, 0.06],
  [/futura|chalkboard|^din|marker|rockwell/, 0.09],
  [/impact/, 0.15],
  [/./, 0.075]
], X_HEIGHT = [
  [/party|savoye|snell/, 0.3],
  [/academy|baskerville|cochin/, 0.4],
  [/bodoni|bradley|copperplate|courier|didot|hoefler|palatino|papyrus|times/, 0.45],
  [/^\.|impact|marker/, 0.53],
  [/./, 0.5]
], CAP_HEIGHT = [
  [/bradley|copperplate|courier|party/, 0.52],
  [/impact|noteworthy/, 0.8],
  [/zapfino/, 1.2],
  [/./, 0.7]
], NO_BOLD_ITALIC = /bodoni|didot|futura/, LIGHT_BOLD = /didot|palatino/, NARROW_ITALIC = /baskerville|cochin|hoefler|palatino/, LOW_DIGITS = /georgia|hoefler|savoye|snell/;
const WEIGHTS = ["ultraLight", "thin", "light", "regular", "medium", "semibold", "bold", "heavy", "black"], STRETCHES = [undefined, "compressed", "condensed", "expanded"];
export function faceOf(families, askedWeight, italic) {
  const name = families.map((family) => own(ALIASES, family) ?? family).find((family) => [SERIF, MONOSPACED, OTHER].some((kind) => kind.test(family))) ?? ".default", pick = (rows) => rows.find(([names]) => names.test(name))[1], weight = name[0] === "." ? askedWeight : askedWeight < 600 || ONE_WEIGHT.test(name) || italic && NO_BOLD_ITALIC.test(name) ? 400 : 700, cap = pick(CAP_HEIGHT);
  return {
    name,
    weight,
    italic,
    wide: pick(WIDTH),
    stroke: pick(STROKE) * (0.2 + Math.min(weight, LIGHT_BOLD.test(name) ? 570 : 900) / 500),
    x: pick(X_HEIGHT),
    cap,
    digit: LOW_DIGITS.test(name) ? 0.5 : cap
  };
}
const widths = new Map;
let profile;
export function widthOf(text, { name, weight, wide, size, stretch, italic }) {
  if (!text)
    return 0;
  const at = Math.min(Math.max(Math.round(size), 8), 100), key = [name, weight, stretch, at, text].join();
  if (!widths.has(key)) {
    const design = SERIF.test(name) ? "serif" : MONOSPACED.test(name) ? "monospaced" : name === ".rounded" ? "rounded" : undefined, env = {
      font: { size: at },
      weight: WEIGHTS[weight / 100 - 1],
      design,
      fontWidth: name === ".default" ? STRETCHES[stretch] : undefined
    };
    profile ??= loadProfiles().profiles[0];
    widths.set(key, __width(text.replace(/\s/g, " "), env, profile) / at);
  }
  return widths.get(key) * size * wide * (italic && NARROW_ITALIC.test(name) ? 0.9 : 1);
}

import { skillFile } from "./root.mjs";
const CALL = "__parts(); ", BEGIN = `
// PARTS: check.mjs adds all from here to the end. Leave it out when you copy this file.
`, END = `// END OF PARTS
`;
function library() {
  const all = skillFile("parts.js");
  return all.slice(all.indexOf("const DAY =")).replace(/^\s*\/\/.*\n/gm, "").replace(/(?<=[;{,]) +\/\/ .*/g, "").split(/^(?=const )/m).filter((text) => text.trim()).map((text) => {
    let outer = text;
    for (let last;last !== outer; )
      outer = (last = outer).replace(/\([^()[\]{}]*\)|\[[^()[\]{}]*\]|\{[^()[\]{}]*\}/g, "");
    return {
      names: [/^\w+ ([\w$]+)/.exec(text)[1], ...outer.split(`
`)[0].match(/(?<=, ?)[\w$]+(?= ?=[^=>])/g) ?? []],
      text: text.replace(/^\s+/gm, "").trimEnd()
    };
  });
}
function wantedBy(code) {
  const names = new Set(code.replace(/(^|\s)\/\/ .*/g, "").match(/(?<![\w$]|[^.]\.)[A-Za-z_$][\w$]*/g));
  const outer = code.replace(/const art = \(\(\) => \{[^]*?;return \{ GROUND/, "");
  for (const [, name] of outer.matchAll(/^(?:const|let|function) ([\w$]+)/gm))
    names.delete(name);
  return names;
}
export function withParts(given) {
  const from = given.indexOf(`
// PARTS: check.mjs`), to = given.indexOf(END.trim(), from), code = (from < 0 ? given : given.slice(0, from) + (to < 0 ? "" : given.slice(to + END.length - 1).trimEnd())).replace(/^__parts\(\); ?/m, ""), all = library(), wanted = wantedBy(code), partsFor = (names) => all.filter((part) => part.names.some((name) => names.has(name))), used = new Set(partsFor(wanted));
  for (const part of used)
    for (const more of partsFor(wantedBy(part.text.replace(/\n/g, `
 `))))
      used.add(more);
  if (!used.size)
    return code;
  const parts = all.filter((part) => used.has(part)), names = parts.flatMap((part) => part.names).filter((name) => wanted.has(name));
  return CALL + code + BEGIN + `function __parts() {
` + parts.map((part) => part.text).join(`
`) + `
for (const [name, part] of Object.entries({ ` + names.join(", ") + ` })) globalThis[name] ??= part;
}
` + END;
}

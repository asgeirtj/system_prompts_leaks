import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./root.mjs";
const short = (hash) => hash.digest("hex").slice(0, 8);
export const isStamp = (value) => typeof value === "string" && /^[0-9a-f]{8}\.[0-9a-f]{8}$/.test(value);
export function version() {
  const hash = createHash("sha1"), filesOf = (folder) => fs.readdirSync(path.join(ROOT, folder), { withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => folder + "/" + entry.name), names = [
    ...["SKILL.md", "check.mjs", "config.json", "icons.json", "kit.js", "layout.mjs", "parts.js", "phosphor-names.tsv", "picture.mjs"],
    ...["checker", "examples", "phosphor", "profiles", "texts"].filter((folder) => fs.existsSync(path.join(ROOT, folder))).flatMap(filesOf)
  ];
  for (const name of names.sort())
    if (fs.existsSync(path.join(ROOT, name)))
      hash.update(name + "\x00").update(fs.readFileSync(path.join(ROOT, name)));
  return short(hash);
}
export function writeStamp(folder, code) {
  const file = path.join(folder, "widget.json"), text = fs.readFileSync(file, "utf8"), value = JSON.parse(text), mark = short(createHash("sha1").update(code)), old = value.skill;
  if (isStamp(old) && old.endsWith(mark))
    return;
  const stamp = version() + "." + mark;
  fs.writeFileSync(file, old === undefined && Object.keys(value).length > 0 ? text.replace("{", '{"skill": "' + stamp + '", ') : JSON.stringify({ ...value, skill: stamp }, null, 1) + `
`);
}

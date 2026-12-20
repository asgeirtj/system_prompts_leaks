import { spawnSync } from "node:child_process";
import { ROOT } from "./root.mjs";
export function pngOf(svg) {
  const options = { input: svg, cwd: ROOT, timeout: 20000, maxBuffer: 200000000 }, script = "require('sharp')(require('fs').readFileSync(0)).png().toBuffer().then(file => process.stdout.write(file))";
  let run = spawnSync("rsvg-convert", [], options);
  if (run.error?.code === "ENOENT")
    run = spawnSync(process.execPath, ["-e", script], options);
  return run.status === 0 ? run.stdout : undefined;
}

#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { main } from "./checker/cli.mjs";
import { freezeBuiltIns } from "./checker/frozen.mjs";
import { prefix } from "./checker/values.mjs";
export { jsonText } from "./checker/values.mjs";
export { sizesOf, REFERENCE, onReference } from "./checker/sizes.mjs";
export { color, faint, stronger, legible, repaired, contrastProblems } from "./checker/contrast.mjs";
export { lint } from "./checker/node.mjs";
export { settingsProblems } from "./checker/settings.mjs";
export { parseLook } from "./checker/art-direction.mjs";
export { asRoot } from "./checker/styling.mjs";
export { weeksOf, clockTimesIn } from "./checker/dates.mjs";
export { Fault, onWords, mergedBugs } from "./checker/fault.mjs";
export { designFacts, designProblems } from "./checker/design.mjs";
export { faintWords, brokenLines } from "./checker/broken.mjs";
export {
  wordsOn,
  wrongLines,
  spillShows,
  laterDays,
  wordsAfterLive,
  timerClocks,
  stillDots,
  ownSums,
  layoutDesign,
  designAcross
} from "./checker/words.mjs";
export { ASKS_FIRST, SCREEN } from "./checker/config.mjs";
export { connectorReply } from "./checker/connectors.mjs";
export { Runtime } from "./checker/runtime.mjs";
export { itemLists, itemGaps } from "./checker/items.mjs";
export { cronOf, parseUpdates, shapeOf, emptied, routineArgs, ending } from "./checker/updates.mjs";
export { validate } from "./checker/validate.mjs";
export { check } from "./checker/verdict.mjs";
export { pickDirection, kitFor, CLOCK_FACE, CONNECTOR, UPDATES, ROUTINE, SMART_STACK, startFor, limitsCard, lookText } from "./checker/look.mjs";
export { page } from "./checker/page.mjs";
export { loadProfiles, advancesOf, widthBy } from "./checker/profiles.mjs";
export { saysNone, printOf, lettersFor, sheetsOf } from "./checker/review.mjs";
const SAMPLE_ZONE = "America/Los_Angeles";
const OWN_END = 40;
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.env.WIDGET_CHECK_CHILD) {
    process.on("unhandledRejection", () => {});
    const fail = (why) => {
      console.log("check.mjs failed: " + why);
      process.exit(OWN_END + 2);
    };
    process.on("uncaughtException", () => fail("an error that nothing caught ended the check"));
    try {
      freezeBuiltIns();
      process.exit(OWN_END + await main(process.argv.slice(2)));
    } catch (error) {
      fail(prefix(String(error?.stack ?? error), 600));
    }
  } else {
    const child = spawnSync(process.execPath, ["--disallow-code-generation-from-strings", fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
      stdio: ["inherit", "inherit", "ignore"],
      timeout: 1e5,
      killSignal: "SIGKILL",
      env: {
        PATH: process.env.PATH ?? "",
        NODE_PATH: process.env.NODE_PATH ?? "",
        TZ: /^(|UTC0?|GMT0?|Universal|Zulu|Etc\/(UTC|GMT|Universal|Zulu))$/.test(process.env.TZ ?? "") ? SAMPLE_ZONE : process.env.TZ,
        CLAUDE_EFFORT: process.env.CLAUDE_EFFORT ?? "",
        WIDGET_CHECK_CHILD: "1"
      }
    });
    if (child.error || ![0, 1, 2].includes(child.status - OWN_END)) {
      console.log(`Not published. Fix these:
- script: ` + (child.error ? "the checks did not end in 100 s. A loop in the code never ends, or its waits are too long" : "the checks ended early. Most likely the code takes too much memory") + `

Kind: hard
Next: mend this line and run again.`);
      process.exit(1);
    }
    process.exit(child.status - OWN_END);
  }
}

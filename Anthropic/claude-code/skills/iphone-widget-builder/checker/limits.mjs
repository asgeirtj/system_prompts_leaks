import { SWIFT } from "./swift.mjs";
export const REPEATS = SWIFT.Validator.repeats, STEPS = SWIFT.Validator.steps, LOTS = 48, DAYS = 31, SLOW = 1500, SLOW_PAINTED = 4000;
export const VITAL = /^(reset|restart|retry|again|new|start|replay)/i;
export const SIZED = new Set(["G5", "G11", "G12"]);
export const BUGS = new Set(["G2", "G7", "G21", "S13", "S16", "S17"]);
export const SPOKEN = new Set(["G23", "G24", "G25", "G26", "G27", "G31"]);
export const ACCESS = new Set([...SPOKEN, "D1", "D10", "G9", "G15", "G28", "G30"]);
export const FRAMES = new Set(["S18", "S20"]);
export const SYSTEM_LINES = new Set([
  "T1",
  "T2",
  "T3",
  "T4",
  "T5",
  "T6",
  "T6 rows",
  "T6 columns",
  "T6 button",
  "T7",
  "T8",
  "T9",
  "T10",
  "T11",
  "T12",
  "T13",
  "T14",
  "T15",
  "T16",
  "T17",
  "T18",
  "T19",
  "T20"
]), OWN_LOOK = new Set(["T1", "T3", "T5", "T6 columns", "T12", "T13"]);
export const ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;
export const ROUNDS = 12, PLAIN_ROUNDS = 6, BORROW_ROUNDS = 8, SOFT_ROUNDS = 7, DESIGN_ROUNDS = 1, ACCESS_ROUNDS = 3;

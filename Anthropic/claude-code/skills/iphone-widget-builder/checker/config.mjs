import { skillFile } from "./root.mjs";
const TYPE_URL = /^https:\/\/[a-z.-]+\/code\/artifact\/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const config = skillFile("config.json", (text) => {
  const value = JSON.parse(text);
  const isScreen = Array.isArray(value?.screen) && value.screen.length === 2 && value.screen.every((side) => Number.isFinite(side) && side > 0);
  const areTypes = Array.isArray(value?.types) && value.types.every((url) => TYPE_URL.test(url));
  if (!isScreen || typeof value.asksFirst !== "boolean" || !/^\d+\.\d+$/.test(value.harness) || !areTypes)
    throw new Error('it holds "screen": [width, height], "asksFirst": true or false, "harness": "major.minor", and "types": [links of the artifact type, or none]');
  return value;
});
export const SCREEN = config.screen;
export const ASKS_FIRST = config.asksFirst;
export const HARNESS = config.harness;
export const TYPES = config.types;

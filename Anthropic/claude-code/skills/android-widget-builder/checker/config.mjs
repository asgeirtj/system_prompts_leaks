import { skillFile } from './root.mjs';

const TYPE_URL = /^https:\/\/[a-z.-]+\/code\/artifact\/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

const config = skillFile('config.json', text => {
  const value = JSON.parse(text);
  const areTypes = Array.isArray(value?.types) && value.types.every(url => TYPE_URL.test(url));
  if (typeof value.asksFirst !== 'boolean' || ![value.harness].every(version => /^\d+\.\d+$/.test(version)) || !areTypes)
    throw new Error(
      'it holds "asksFirst": true or false, "harness" and each other version: "major.minor", and "types": [links of the artifact type, or none]',
    );
  return value;
});

export const ASKS_FIRST = config.asksFirst;

export const HARNESS = config.harness;




export const TYPES = config.types;

export const WITH_SETTINGS = '2.8';

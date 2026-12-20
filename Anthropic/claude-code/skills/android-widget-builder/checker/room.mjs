import { Runtime } from './runtime.mjs';
import { CELLS } from './sizes.mjs';
import { DATA_LIMIT } from './updates.mjs';
import { validate } from './validate.mjs';
import { Validation } from './validation.mjs';

const MOST_ITEMS = 30;

export async function fullDay({ code, hosts, input: textInput, dataFile }, replies) {
  const full = JSON.parse(dataFile),
    now = Date.now();
  const play = async value => {
    const data = JSON.stringify({ ...value, at: new Date(now).toISOString().slice(0, 19) + 'Z' }),
      options = { code, hosts: hosts.map(host => host.toLowerCase()), textInput, replies, feed: true, data, locale: 'en-US', prompt: '', design: false },
      runtime = new Runtime(code, { ...options, hosts: new Set(options.hosts) }),
      v = Object.assign(new Validation(options, runtime), { frozen: now });
    let shows;
    try {
      const state = await v.runLoad();
      shows = JSON.stringify(v.families.map(family => v.timeline(state, family)[0].tree));
    } finally {
      runtime.isClosed = true;
    }
    const faults = [];
    for (const cells of Object.keys(CELLS)) faults.push(...(await validate({ ...options, cells, light: true })).faults);
    return { shows, faults: faults.filter(fault => !fault.isSoft && !fault.line.includes('the same key')).length };
  };
  let before;
  for (const [key, items] of Object.entries(full).filter(([, one]) => Array.isArray(one) && one.length).slice(0, 4)) {
    if (items.some(item => typeof item === 'number' || Array.isArray(item))) continue;
    const longer = n => ({ ...full, [key]: Array.from({ length: n }, (_, at) => items[at % items.length]) });
    let most = MOST_ITEMS;
    while (most > items.length && Buffer.byteLength(JSON.stringify(longer(most))) > DATA_LIMIT) most--;
    before ??= await play(full).catch(() => null);
    for (; before && most > items.length && full[key] === items && Date.now() < now + 8000; most = Math.floor(most / 2)) {
      const after = await play(longer(most)).catch(() => null);
      if (after?.shows === before.shows) break;
      if (after?.faults <= before.faults) [before, full[key]] = [after, longer(most)[key]];
    }
  }
  return full;
}

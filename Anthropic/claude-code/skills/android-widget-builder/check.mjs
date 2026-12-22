#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { main } from './checker/cli.mjs';
import { freezeBuiltIns } from './checker/frozen.mjs';
import { OWN_END } from './checker/root.mjs';
import { prefix } from './checker/values.mjs';

const SAMPLE_ZONE = 'America/Los_Angeles';

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.env.WIDGET_CHECK_CHILD) {
    process.on('unhandledRejection', () => {});
    const fail = why => {
      console.log('check.mjs failed: ' + why);
      process.exit(OWN_END + 2);
    };
    process.on('uncaughtException', () => fail('an error that nothing caught ended the check. Look for a throw outside load(), render() and the actions'));
    try {
      freezeBuiltIns();
      process.exit(OWN_END + (await main(process.argv.slice(2))));
    } catch (error) {
      fail(prefix(String(error?.stack ?? error), 600));
    }
  } else {
    const child = spawnSync(process.execPath, ['--disallow-code-generation-from-strings', fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
      stdio: ['inherit', 'inherit', 'ignore'],
      timeout: 100000,
      killSignal: 'SIGKILL',
      env: {
        PATH: process.env.PATH ?? '',
        NODE_PATH: process.env.NODE_PATH ?? '',
        CLAUDE_EFFORT: process.env.CLAUDE_EFFORT ?? '',
        TZ: /^(|UTC0?|GMT0?|Universal|Zulu|Etc\/(UTC|GMT|Universal|Zulu))$/.test(process.env.TZ ?? '') ? SAMPLE_ZONE : process.env.TZ,
        WIDGET_CHECK_CHILD: '1',
      },
    });
    if (child.error || ![0, 1, 2].includes(child.status - OWN_END)) {
      const why = child.error
        ? 'the checks did not end in 100 s. A loop in the code never ends, or its waits are too long'
        : 'the checks ended early. ' + (child.signal ? 'Most likely the code takes too much memory' : 'Look for a promise or a prototype that the code changes');
      console.log('Not published. Fix these:\n- script: ' + why + '\n\nKind: hard\nNext: mend this line and run again.');
      process.exit(1);
    }
    process.exit(child.status - OWN_END);
  }
}

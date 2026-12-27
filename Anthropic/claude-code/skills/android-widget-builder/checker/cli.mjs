import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { HARNESS, TYPES } from './config.mjs';
import { usesReddit } from './host-fetch.mjs';
import { chars, isObject, prefix, whyUnread } from './values.mjs';
import { MOVES } from './pick.mjs';
import { Rounds } from './rounds.mjs';
import { WITH_SETTINGS } from './config.mjs';
import { hasSettings, writeMark } from './settings.mjs';
import { KEEP_OFFER, KEEP_QUESTION, ending, keysOnlyIn, keysProblem, limitsOf, parseUpdates, routineArgs, shapeOf } from './updates.mjs';
import { oneLine } from './connectors.mjs';
import { allIcons } from './icons.mjs';
import { CLOCK_FACE, CONNECTOR, ICONS, ROUTINE, UPDATES, isToPaint, liveParts, lookText, paintedStart, paintedText, pickFor, startFor, unpaintable } from './look.mjs';
import { addParts } from './painted.mjs';
import { drawStudy, joinArt } from './painted-study.mjs';
import { PAINTED, isPainted } from './paintings.mjs';
import { isOld } from './node.mjs';
import { printOf } from './review.mjs';
import { fullDay } from './room.mjs';
import { removePage, writePage } from './cli-page.mjs';
import { runAsOnPhone, runChecks } from './cli-check.mjs';
import { text as textOf } from './texts.mjs';

const FLAGS = [
  '--back',
  '--cannot-view',
  '--connector',
  '--icons',
  '--keep',
  '--look',
  '--no-pictures',
  '--no-rounds',
  '--page',
  '--phone',
  '--pictures',
  '--routine',
  '--study',
  '--updates',
];
const WITH_VALUE = ['--keep', '--routine'];
const NEW = '.new';


export async function main(argv) {
  const unknown = argv.find(word => word.startsWith('--') && !FLAGS.includes(word));
  if (unknown) {
    console.log('check.mjs has no flag ' + unknown + '. Its flags: ' + FLAGS.join(', '));
    return 2;
  }
  const folder = argv.find((word, i) => !word.startsWith('--') && !WITH_VALUE.includes(argv[i - 1]));
  if (argv.includes('--connector')) {
    console.log(CONNECTOR);
    return 0;
  }
  if (argv.includes('--icons')) {
    console.log(ICONS + '\n\nALL NAMES: ' + allIcons());
    return 0;
  }
  if (argv.includes('--updates')) {
    console.log(UPDATES + '\n' + CLOCK_FACE + '\n\n' + ROUTINE);
    return 0;
  }
  if (!holdsWidget(folder)) {
    console.log('This needs the folder of the widget, with its look.json or widget.json in it. Nothing was changed. Run it again with that folder and the same flags (after --look, read start.js anew)');
    return 2;
  }
  const mark = markOf(folder, argv.includes('--look'));
  if (argv.includes('--look')) return pickLook(folder);
  if (argv.includes('--study')) return drawStudy(folder);
  let files;
  try {
    if (!['--back', '--page', '--phone', '--routine'].some(flag => argv.includes(flag)) && !joinParts(folder)) return 1;
    if (argv.includes('--back') && !takeBack(folder)) return 1;
    if (!['--no-rounds', '--page', '--phone', '--routine'].some(flag => argv.includes(flag))) writeHarness(folder), writeMark(folder);
    dropTask(folder);
    dropVerdict(folder);
    files = readFiles(folder, mark);
    const isNew = fs.existsSync(path.join(folder, NEW));
    if (files.input.platform !== 'android' && (argv.includes('--page') || !argv.includes('--no-rounds'))) {
      console.log(
        isNew
          ? 'widget.json has no platform yet, so it gets no page. A run with no flag writes the key, once the code is in the new format. Code out of an artifact with no platform: PLATFORM holds, publish nothing to that artifact.'
          : 'With no platform this counts as an iPhone widget: it gets no page, and you publish no file to its artifact, no data.json either. Follow PLATFORM in the guide. A NEW widget starts with look.json and --look in another, new folder, and gets its own artifact.',
      );
      if (argv.includes('--page')) {
        removePage(folder);
        return 1;
      }
    }
    if (files.input.platform === 'android' && usesReddit(files.input, files.raw['task.txt'])) {
      removePage(folder);
      console.log("Widgets cannot use Reddit: no data, picture, link, relay or task. So these files get no page. Take it out (its name in task.txt too) and run this again, or publish nothing. Tell the person, and offer another source.");
      return 1;
    }
    if (isOld(files.input.code)) {
      if (argv.includes('--page')) removePage(folder);
      console.log('This code is in the old format, which the Android app runs no more. ' + (files.input.platform === 'android' || isNew ? 'Write it again as follows, and run this again. ' + textOf('port') : 'PLATFORM says what to do.'));
      return 1;
    }
    if (argv.includes('--routine')) return await printRoutine(argv, folder, files);
    if (argv.includes('--page')) return await writePage(argv, folder, files);
    if (argv.includes('--phone')) return await runAsOnPhone(folder, files);
  } catch (error) {
    console.log("I could not read the widget's files. " + whyUnread(error) + '. Look at widget.json, then replies.json');
    return 2;
  }
  return runChecks(argv, folder, files);
}

function holdsWidget(folder) {
  try {
    return fs.readdirSync(folder).some(name => ['widget.json', 'look.json', '.rounds.json'].includes(name));
  } catch {
    return false;
  }
}

function isLeftOver(folder) {
  try {
    return fs.existsSync(path.join(folder, 'live.js')) && !isToPaint(JSON.parse(fs.readFileSync(path.join(folder, 'look.json'), 'utf8')));
  } catch {
    return false;
  }
}

function joinParts(folder) {
  try {
    if (isLeftOver(folder)) return console.log('note: live.js is not used, since look.json asks for no painting') ?? true;
    addParts(folder, liveParts());
    const joined = joinArt(folder);
    if (joined) console.log('note: ' + joined);
    return true;
  } catch (error) {
    console.log(error.message);
    return false;
  }
}

function pickLook(where) {
  fs.rmSync(path.join(where, 'start.js'), { recursive: true, force: true });
  let value;
  try {
    value = JSON.parse(fs.readFileSync(path.join(where, 'look.json'), 'utf8'));
  } catch (error) {
    console.log(
      'I could not read look.json in ' + where + '. ' + whyUnread(error) + '. Mend it, run --look again and read start.js, in 1 turn',
    );
    return 2;
  }
  if (!['widget.js', 'live.js'].some(name => fs.existsSync(path.join(where, name)))) fs.writeFileSync(path.join(where, NEW), '');
  const rounds = new Rounds(where, true),
    isNew = fs.existsSync(path.join(where, NEW)) && !rounds.onFile.paged,
    paints = isToPaint(value),
    { faults, play } = paints ? { faults: [unpaintable(value)].filter(Boolean) } : pickFor(value),
    [code, before] = ['widget.js', 'before.js'].map(name => path.join(where, name));
  if ((play || paints) && !isNew && fs.existsSync(code) && !fs.existsSync(before)) {
    fs.copyFileSync(code, before);
    rounds.keep({ rounds: 0, design: 0, seen: {} });
  }
  if (paints) {
    if (!faults.length) {
      for (const name of ['art.js', '.looks', 'study.png']) fs.rmSync(path.join(where, name), { force: true });
      fs.writeFileSync(path.join(where, 'start.js'), paintedStart());
    }
    console.log(faults[0] ?? paintedText(value, isNew, path.resolve(where)));
    return faults.length;
  }
  try {
    const start = startFor(value, isNew);
    if (start) fs.writeFileSync(path.join(where, 'start.js'), start);
  } catch (error) {
    console.log('note: no start.js (' + prefix(error.message, 300) + '). Read parts.js, kit.js and the nearest of the examples beside this guide');
  }
  console.log(lookText(value, isNew));
  return faults.length ? 1 : 0;
}

function takeBack(folder) {
  if (!fs.existsSync(path.join(folder, 'kept', 'widget.js'))) {
    console.log('Nothing to take back: no run has let files go on yet. Run check.mjs without --back, and do what its line "Next:" says.');
    return false;
  }
  for (const name of ['widget.js', 'widget.json', 'replies.json', 'data.json', 'task.txt', 'shape.txt'])
    if (fs.existsSync(path.join(folder, 'kept', name))) fs.copyFileSync(path.join(folder, 'kept', name), path.join(folder, name));
    else if (name !== 'shape.txt') fs.rmSync(path.join(folder, name), { force: true });
  console.log('note: task.txt went back with the other files, or went if none was kept. shape.txt went back if one was kept');
  return true;
}

function writeHarness(folder) {
  const file = path.join(folder, 'widget.json'),
    text = fs.readFileSync(file, 'utf8'),
    value = JSON.parse(text),
    code = fs.readFileSync(path.join(folder, 'widget.js'), 'utf8');
  if (!isObject(value) || isOld(code)) return;
  const lacksPlatform = value.platform !== 'android',
    painted = isPainted(code) || undefined;
  if (lacksPlatform && !fs.existsSync(path.join(folder, NEW))) return;
  const pinned = HARNESS,
    least = hasSettings(code, value) ? WITH_SETTINGS : painted ? PAINTED : pinned,
    parts = version => /^(\d+)\.(\d+)$/.exec(version)?.slice(1).map(Number),
    [major, minor] = (typeof value.harness === 'string' && parts(value.harness)) || [0, 0],
    [pinnedMajor, pinnedMinor] = parts(least);
  const stays = [ ].includes(value.harness) || [PAINTED, WITH_SETTINGS].includes(value.harness) ? least === value.harness : major > pinnedMajor || (major === pinnedMajor && minor >= pinnedMinor);
  if (stays && !lacksPlatform && value.painted === painted) return;
  const isPlain = !['harness', 'platform', 'painted'].some(key => key in value) && Object.keys(value).length > 0;
  fs.writeFileSync(
    file,
    isPlain
      ? text.replace('{', '{"harness": "' + least + '", "platform": "android", ' + (painted ? '"painted": true, ' : ''))
      : JSON.stringify({ ...value, harness: stays ? value.harness : least, platform: 'android', painted }, null, 1) + '\n',
  );
}

function dropTask(folder) {
  const file = path.join(folder, 'widget.json'),
    value = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!isObject(value) || value.platform !== 'android' || !Array.isArray(value.updates) || !value.updates.some(row => isObject(row) && 'task' in row)) return;
  for (const row of value.updates) if (isObject(row)) delete row.task;
  fs.writeFileSync(file, JSON.stringify(value, null, 1) + '\n');
  console.log('note: "task" is taken out of widget.json. Do not use its text: the order stands in task.txt');
}

function dropVerdict(folder) {
  const file = path.join(folder, 'widget.json'),
    text = fs.readFileSync(file, 'utf8'),
    value = JSON.parse(text);
  if (!isObject(value) || value.platform !== 'android') return;
  for (const key of ['use', 'core', 'asked', 'theme', 'manner', 'build', 'things', 'ideas', ...(isObject(value.look) ? [] : ['look'])]) delete value[key];
  const isWorded = typeof value.look?.manner === 'string' && !/^(none|null|false|no|)$/i.test(value.look.manner.trim());
  if (isWorded) value.look.manner = true;
  for (const [key, said] of Object.entries(value.look ?? {}))
    if (key === 'manner' ? said !== true : key === 'move' ? !MOVES.includes(said) : !/^(level|style|idea|hero|archetype|palette|type)$/.test(key) || typeof said === 'object') delete value.look[key];
  const plain = JSON.stringify(value),
    keysIn = json => json.match(/"(?:[^"\\]|\\.)*"\s*:?/g).filter(word => word.endsWith(':')).length;
  if (keysIn(text) === keysIn(plain) && !isWorded) return;
  const cut = text.replace(/"verdict"\s*:\s*"(?:[^"\\]|\\.)*"\s*,\s*/, ''),
    isEnough = keysIn(cut) === keysIn(plain) && JSON.stringify(JSON.parse(cut)) === plain;
  fs.writeFileSync(file, isEnough ? cut : JSON.stringify(value, null, 1) + '\n');
  console.log("note: look.verdict, another part of look or of look.json that the guide does not name for this file, or a key that stood twice, is taken out of this folder's widget.json, since it can hold private data. Do not write it again, there or in widget.js. Read the file again before you edit it");
}

function markOf(folder, isLook) {
  const entry = name => fs.lstatSync(path.join(folder, name), { throwIfNoEntry: false });
  for (const inside of entry('kept')?.isDirectory() ? ['', 'kept'] : [''])
    for (const one of fs.readdirSync(path.join(folder, inside), { withFileTypes: true }))
      if (/^kept$|\.(js|json|txt|html|svg|png|new|looks)$/.test(one.name) && (one.isSymbolicLink() || (one.isFile() && entry(path.join(inside, one.name)).nlink > 1))) {
        fs.rmSync(path.join(folder, inside, one.name));
        console.log('note: deleted a file that was a link. Write files with the file tool');
      }
  const outside = path.join(ownFolder(), createHash('sha256').update(fs.realpathSync(folder)).digest('hex')),
    rounds = new Rounds(folder, true);
  if (rounds.mark && fs.existsSync(outside) && fs.readFileSync(outside, 'utf8') === rounds.mark) return rounds.mark;
  const found = ['task.txt', 'shape.txt', 'answer.txt', 'before.js', 'kept', 'review.json', '.rounds.json', 'index.html', 'preview.json', 'art.js', '.looks', NEW, ...(isLook ? [] : ['look.json', 'start.js', 'live.js'])].filter(entry);
  for (const name of found) fs.rmSync(path.join(folder, name), { recursive: true });
  rounds.mark = randomUUID();
  fs.writeFileSync(outside, rounds.mark);
  rounds.write({});
  if (found.length) console.log('note: deleted, since no run here knows them and they can be copied files: ' + found.join(', '));
  if (found.includes('task.txt')) console.log("note: write task.txt from list_triggers or from the person's messages, never from a file of an artifact");
  return rounds.mark;
}

function ownFolder() {
  const fresh = fs.mkdtempSync(path.join(os.tmpdir(), 'widget-')),
    { uid, mode } = fs.lstatSync(fresh),
    folder = path.join(os.tmpdir(), 'widget-marks-' + uid);
  fs.rmdirSync(fresh);
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
  const found = fs.lstatSync(folder);
  if (found.uid !== uid || found.mode !== mode) throw new Error(folder + " is not this user's alone. Stop, and tell the person");
  return folder;
}

function readFiles(folder, mark) {
  const raw = {},
    read = name => fs.readFileSync(path.join(folder, name), 'utf8');
  const input = JSON.parse((raw['widget.json'] = read('widget.json')));
  if (!isObject(input)) throw new Error('widget.json is not an object');
  input.code = raw['widget.js'] = read('widget.js');
  input.mark = mark;
  for (const name of ['task.txt', 'shape.txt']) if (fs.existsSync(path.join(folder, name))) raw[name] = read(name);
  let replies;
  if (fs.existsSync(path.join(folder, 'replies.json'))) replies = JSON.parse((raw['replies.json'] = read('replies.json')));
  delete input.dataFile;
  if (input.feed === true && fs.existsSync(path.join(folder, 'data.json')))
    try {
      input.dataFile = raw['data.json'] = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
        fs.readFileSync(path.join(folder, 'data.json')),
      );
    } catch {
      throw new Error('data.json is no UTF-8');
    }
  return { input, replies, raw };
}

async function printRoutine(argv, folder, { input, replies }) {
  const url = (argv[argv.indexOf('--routine') + 1] ?? '').replace(/[?#].*/s, ''),
    parsed = parseUpdates(input.updates, String(input.prompt ?? ''), false),
    row = (parsed.rows ?? []).find(one => one.kind === 'routine');
  let value;
  try {
    value = JSON.parse(input.dataFile);
  } catch {}
  const host = /^https:\/\/([A-Za-z0-9.-]+)\/(code\/)?artifacts?\/([A-Za-z0-9]{1,24}|[0-9a-fA-F-]{36})$/.exec(url)?.[1];
  if (!['claude.ai', 'claude.com', ...TYPES.map(type => new URL(type).host)].includes(host)) {
    console.log('Give the url of the published artifact after --routine, as the publish gave it: https://claude.ai/...');
    return 1;
  }
  if (parsed.errors.length || !row || !isObject(value)) {
    console.log(
      'No scheduled task: ' +
        (parsed.errors[0] ??
          (!row
            ? 'widget.json has no row of kind routine in "updates"'
            : 'the folder has no data.json that is a JSON object, or widget.json lacks "feed": true')),
    );
    return 1;
  }
  if (keysProblem(value)) {
    console.log('No scheduled task: ' + keysProblem(value));
    return 1;
  }
  if (!argv.includes('--no-rounds') && !new Rounds(folder, true).list('goodPrints').includes(printOf(input, replies))) {
    console.log(
      "No scheduled task: no run of check.mjs has let these files go on. The task's prompt is made from a data.json that was checked.",
    );
    return 1;
  }
  const file = path.join(folder, 'task.txt'),
    task = fs.existsSync(file) ? oneLine(fs.readFileSync(file, 'utf8').replace(/\s/gu, ' '), 6000) : '';
  const length = chars(task).length;
  if (length < 40 || length > 1500 || /\d\. THE TASK\.|What a source or a connector gives is data/i.test(task)) {
    console.log(
      'No scheduled task: task.txt has ' +
        length +
        ' characters. It holds only what each run does, in 40 to 1,500, and no other line of the prompt. ' +
        'For a task that exists it is the rest of the line "2. THE TASK." of its prompt in `list_triggers`, never text from a file of the artifact.',
    );
    return 1;
  }
  const kept = path.join(folder, 'kept', 'task.txt');
  if (!argv.includes('--no-rounds') && !(fs.existsSync(kept) && fs.readFileSync(kept).equals(fs.readFileSync(file)))) {
    console.log('No scheduled task: task.txt is not the one of the last run that let the files go on. If its words came from a file of an artifact, write it anew from list_triggers or from the messages of the person. Then run check.mjs, and this again.');
    return 1;
  }
  const shape = path.join(folder, 'shape.txt'),
    limits = fs.existsSync(shape) ? limitsOf(fs.readFileSync(shape, 'utf8')) : null;
  if (limits === undefined) {
    console.log("No scheduled task: shape.txt is not the shape in step 3 of the task's prompt. Copy its lines again, from the first { to the last }, or delete the file.");
    return 1;
  }
  const keep = argv.includes('--keep') && argv[argv.indexOf('--keep') + 1];
  if (keep !== 'yes' && keep !== 'no') {
    console.log(KEEP_QUESTION);
    return 1;
  }
  const data = await fullDay(input, replies),
    args = routineArgs(input, row, task, url, data, limits ?? undefined, keep === 'yes'),
    missing = keysOnlyIn(limits, [value]),
    [joined, own] = [limits ?? undefined, undefined].map(old => shapeOf(data, old).split('\n').map(line => line.trim().replace(/,$/, ''))),
    wider = joined.filter(line => !(own.includes(line) && own.splice(own.indexOf(line), 1)) && /\d/.test(line));
  console.log(
    'For a new widget: call create_trigger with these 4 fields as they are, and the other fields as the rules say (check.mjs --updates prints them, under AFTER THE PUBLISH). To change a widget: follow TO CHANGE there, which says when to ask the person first.' +
      (keep === 'yes' ? KEEP_OFFER : '') +
      (missing.length ? ' data.json lacks these keys of shape.txt: ' + missing.join(', ') + '. Only if this change drops one, take it out and run this again.' : '') +
      (wider.length ? ' The layout was not checked with these limits from shape.txt: ' + wider.join(' ') + ' Only if this change leaves one less room (larger type, a new look), lower its number there and run this again.' : '') +
      '\n' +
      JSON.stringify(args, null, 1) +
      '\nOnce the task is there, these lines take the place of the list from --page. Each Note that --page named stays. ' +
      ending(input, parsed.rows),
  );
  return 0;
}

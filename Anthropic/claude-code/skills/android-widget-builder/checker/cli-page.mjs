import fs from 'node:fs';
import path from 'node:path';
import { isObject, quote, whyUnread } from './values.mjs';
import { ROUNDS } from './limits.mjs';
import { Rounds } from './rounds.mjs';
import { ending, parseUpdates } from './updates.mjs';
import { PAGE_FILES, drawsLetters, page, preview, withoutData } from './page.mjs';
import { text as textOf } from './texts.mjs';
import { check } from './verdict.mjs';
import { icons } from './fonts.mjs';
import { TYPES } from './config.mjs';
import { drawAll, isPainted, paintingsIn } from './paintings.mjs';
import { hasNoPictures, lostPictures } from './pixels.mjs';
import { lettersHash, printOf, saysNone } from './review.mjs';

export async function writePage(argv, folder, { input, replies, shown: drawnFrom = replies }) {
  const counts = !argv.includes('--no-rounds'),
    store = new Rounds(folder, counts),
    rounds = store.onFile,
    print = printOf(input, replies),
    file = path.join(folder, 'index.html');
  const refuse = text => {
    removePage(folder);
    console.log(text);
    if (store.failure) console.log('note: ' + store.failure);
    return 1;
  };
  if (store.isKept && !store.list('goodPrints').includes(print)) {
    return refuse(
      'No page: no run of check.mjs has let these files go on. A run that does says "Passed" or "These lines are left". Run check.mjs on them and do what its line "Next:" says, or take back the last files that could go on (--back). Publish nothing without the page.',
    );
  }
  const canView = !argv.includes('--cannot-view') && rounds.noPng !== true,
    onFile = isObject(rounds.codes) ? rounds.codes[print] : undefined,
    codes = canView && isObject(onFile) ? onFile : undefined;
  if (counts && canView && codes === undefined) {
    return refuse(
      'No page yet: these files have no pictures. Run check.mjs on them again: the run that lets them go on writes the pictures. View them, write review.json, and then run --page.',
    );
  }
  const { faults, isBlind, named, still } =
    counts && Object.keys(codes ?? {}).length
      ? readReview(folder, codes, print, rounds.shown === print)
      : { faults: [], isBlind: false, named: [], still: '' };
  const sent = store.list('sentFor');
  if (
    !faults.length &&
    named.length &&
    !sent.includes(print) &&
    sent.length < 2 &&
    store.count('rounds') < ROUNDS &&
    rounds.paged !== print
  ) {
    faults.push(
      'your own review names a fault in ' +
        named.join(', ') +
        ' (' +
        still +
        '). ' +
        (!sent.length
          ? 'Mend it in widget.js'
          : 'Mend it the sure way: take the part that makes the fault out of that size, or let that size return what a smaller size returns, over a Spacer') +
        '. Then run check.mjs again: the run that lets the files go on writes the new pictures. Review these. If it is a matter of taste and no bug, write "none". Do not stop here: a chat that ends with no widget is the worst result. If you cannot mend it, run --page once more on the same files, and the page is written',
    );
    store.keep({ sentFor: [...sent, print] });
  } else if (faults.length) store.keep({ refusals: store.count('refusals') + 1 });
  if (faults.length) {
    return refuse(
      'No page yet:\n- ' +
        faults.join('\n- ') +
        (isBlind && store.count('refusals') >= 2 ? '\nOnly if you have no tool at all that shows an image: --page --cannot-view.' : ''),
    );
  }
  let hides = replies !== undefined || input.dataFile !== undefined;
  const answerFile = path.join(folder, 'answer.txt'),
    answer = !hides && fs.statSync(answerFile, { throwIfNoEntry: false })?.isFile() && fs.readFileSync(answerFile, 'utf8').trim();
  let drawn = drawnFrom === null ? {} : await picturesOf(input, drawnFrom, hides, answer || FILLER);
  if (!hides && drawn.asks && (!answer || drawn.fault)) {
    console.log('note: the pictures hide the answer of Claude' + (answer ? ', since answer.txt gives ' + quote(drawn.fault.line, 120) : '') + '. Before you publish: ' + ANSWER_HELP + ' Change no other file, and run --page again, 1 time.');
    drawn = await picturesOf(input, drawnFrom, (hides = true), FILLER);
  }
  const shown = [String(input.name ?? ''), drawn.pictures ?? [], hides ? input.code : undefined];
  if (drawn.asks && !hides) {
    const reads = JSON.parse(preview(...shown)).pictures.map(p => p.caption + ' ' + quote(p.alt, 90));
    console.log('note: with answer.txt the pictures read: ' + reads.join(', ') + '. If that is cut or wrong, mend this file alone and run --page again, 1 time.');
  }
  fs.writeFileSync(file, page(...shown));
  fs.writeFileSync(path.join(folder, 'preview.json'), preview(...shown));
  const rows = parseUpdates(input.updates, String(input.prompt ?? ''), false).rows ?? [];
  const said = ending(
    input,
    rows.filter(row => row.kind !== 'routine'),
  );
  store.keep({ sentFor: [], refusals: 0, paged: print });
  fs.rmSync(path.join(folder, 'before.js'), { force: true });
  console.log(
    'Wrote ' +
      file +
      ' and preview.json' +
      (named.length
        ? '. Your review still names a fault in ' +
          named.join(', ') +
          ': ' +
          still +
          '. It is not sent back any more, so the page is written all the same: go on, and name that fault to the person in step 7'
        : '') +
      (!counts
        ? ''
        : '.\nNext: publish the ' +
          (input.feed === true ? '4' : '3') +
          ' files as the lines below say (step 6). ' +
          (rows.some(row => row.kind === 'routine')
            ? 'Then run check.mjs on this folder with --routine <the url of the artifact>, and make or update the scheduled task with what it prints (to change a widget, follow TO CHANGE in the output of --updates). '
            : '') +
          'Then step 7. ' +
          said +
          '\nOnly for a widget that the person already has: if this change adds a host or a tool, drops the feed, `input`, the last text setting or (with none of these and no connector) the last host, or adds or drops the connector or `claude.ask`, all saved values reset, so tell the person. If its old or new version has hosts, a connector, `claude.ask`, a feed or a text setting, add the line: "- **Note:** if it shows Allow or Update, the old version stays until you tap it." If the SKILL.md of its artifact names another skill, add the line: "- **Note:** if your phone no longer has it, ask for a new one." If they ask later for updates on a schedule, run `--updates` first: make a scheduled task for a widget only from what `--routine` prints.\n' +
          howToPublish(input.feed === true)),
  );
  if (store.failure) console.log('note: ' + store.failure);
  return 0;
}

export const ANSWER_HELP =
  'write answer.txt beside widget.js, for the pictures that people see: 1 short made-up answer, as Claude would give it to the ask in load(), in its form and language. Put no name or fact of the person in it, and do not publish it.';
const FILLER = 'Lorem ipsum dolor sit amet, consectetur adipiscing';

export const removePage = folder => PAGE_FILES.forEach(name => fs.rmSync(path.join(folder, name), { force: true }));

export function howToPublish(isFed, types = TYPES) {
  const files = first => first + ', widget.js' + (isFed ? ', widget.json and data.json' : ' and widget.json');
  return textOf('publish', {
    hasType: types.length > 0,
    hasNoType: types.length === 0,
    types: types.join(' If that is not found: '),
    own: files('preview.json'),
    plain: files('index.html'),
  });
}

async function picturesOf(input, replies, hasData, answer) {
  const isBare = isPainted(input.code) && (!!input.connector || hasData);
  if ((input.connector || hasData) && !isBare && drawsLetters(input.code)) {
    console.log('note: the page has no picture, since lamps, segments or flaps would show the data. A variable or string named sign or blocks counts too, and so does code that this check cannot read: "-->", or a "/" at the start of a line or after }, ++ or --');
    return {};
  }
  try {
    const { pictures, faults, firstLoadAsks } = await check(input, {
      replies,
      answer,
      data: input.dataFile,
      design: false,
      holdsWords: false,
      light: true,
      isBare,
      pictures: { schemes: ['light'], art: icons(), hide: hasData && !isBare && withoutData(input.code) },
    });
    const first = pictures.filter(p => !p.later);
    drawAll(first.flatMap(p => p.tree ?? []), 2, true);
    if (hasNoPictures() || lostPictures()) {
      console.log('note: the page has no picture, since the art could not be drawn here');
      return {};
    }
    for (const p of first) p.words = p.tree && paintingsIn(p.tree).flatMap(one => one.words.map(word => word.text));
    return {
      pictures: first.reduce((size, p) => size + p.svg.length, 0) > 2e6 ? [] : first,
      asks: firstLoadAsks,
      fault: faults.find(one => !one.state && (one.kind === 'load' || one.kind === 'render')),
    };
  } catch {
    return {};
  }
}

function readReview(folder, codes, print, isShown) {
  const names = Object.keys(codes),
    faults = [],
    file = path.join(folder, 'review.json');
  let review,
    why = 'it is not there',
    isBlind = false;
  try {
    review = JSON.parse(fs.readFileSync(file, 'utf8'));
    why = 'it is no object';
  } catch (error) {
    if (fs.existsSync(file)) why = 'it is no JSON: ' + whyUnread(error) + '. A " inside a text is written \\"';
  }
  if (isObject(review) && isObject(review.pictures)) review = review.pictures;
  if (!isObject(review))
    return {
      faults: [
        'I could not read review.json: ' +
          why +
          '. Its form: ' +
          '{"large": {"code": "ABC", "sees": "...", "worst": "...", "fault": "none"}, ...}' +
          ', with an entry for each of ' +
          names.join(', '),
      ],
      isBlind,
      named: [],
      still: '',
    };
  const entryOf = name => review[name] ?? review[name + '.png'],
    said = (name, key) => {
      const v = isObject(entryOf(name)) ? entryOf(name)[key] : undefined;
      return typeof v === 'string'
        ? v.trim()
        : v === true
          ? 'yes'
          : v === false || v === null
            ? 'none'
            : typeof v === 'number'
              ? String(v)
              : '';
    };
  const lacking = names.filter(name => !isObject(entryOf(name)));
  if (lacking.length) faults.push('review.json has no entry with the key ' + lacking.join(', '));
  const unseen = names.filter(
    name =>
      !lacking.includes(name) &&
      lettersHash(print, name, (/([A-Za-z]{3})\W*$/.exec(said(name, 'code'))?.[1] ?? '').toUpperCase()) !== codes[name],
  );
  if (unseen.length) {
    isBlind = true;
    faults.push(
      'view ' +
        unseen.join(', ') +
        ': "code" is not the 3 letters that stand under the widget there' +
        (isShown
          ? ''
          : '. The pictures in the folder are of another state of the files (you changed them): run check.mjs on them again first, which writes their pictures'),
    );
  }
  const seen = names.filter(name => !lacking.includes(name) && !unseen.includes(name));
  const thin = seen.filter(name => said(name, 'fault').length < 2);
  if (thin.length) faults.push('"fault" is missing in ' + thin.join(', ') + '. It is "none", or the fault');
  for (const [key, least, what] of [
    ['sees', 40, 'a sentence of 40 characters or more: which words, numbers and drawn things stand where, with the counts as drawn'],
    ['worst', 15, 'the 1 thing in this picture that a picky stranger would complain about first, in 15 characters or more'],
  ]) {
    const short = seen.filter(name => said(name, key).length < least);
    if (short.length) faults.push('"' + key + '" is missing or too short in ' + short.join(', ') + '. It is ' + what);
  }
  const alike = seen.filter(
    name =>
      said(name, 'sees').length >= 40 &&
      seen.filter(other => said(other, 'sees').toLowerCase() === said(name, 'sees').toLowerCase()).length >= 3,
  );
  if (alike.length)
    faults.push(
      '"sees" has the same words in ' +
        alike.join(', ') +
        '. Say of each picture what stands in it: the sizes differ in what they show and where',
    );
  const named = seen.filter(name => said(name, 'fault').length >= 2 && !saysNone(said(name, 'fault')));
  return { faults, isBlind, named, still: named.length ? quote(said(named[0], 'fault'), 60) : '' };
}

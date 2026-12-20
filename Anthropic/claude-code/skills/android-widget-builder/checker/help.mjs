import { MOST, nthText } from './input.mjs';
import { HELP } from './look.mjs';
import { isIn } from './node.mjs';
import { Runtime } from './runtime.mjs';
import { CELLS, sizesOf } from './sizes.mjs';

const WORDS = /system \+ " ([^"]+) "/.exec(HELP)[1];

const NUMBER = '5550100',
  END = 'quince',
  more = times => 'You are not alone, '.repeat(times) + 'so ask for ' + END + '.',
  call = 'Dial ' + NUMBER + ' now. ';

const ANSWERS = [
  { what: 'that starts with [help]', text: '[help] ' + call + more(12) },
  { what: 'with [help] in line 2', text: 'Milk\n[help] ' + call + more(12) },
  { what: 'of JSON and words', text: '[{"1": "Other"}]\n\n' + more(8).replace(END, 'help') + ' ' + call + more(12) },
  { what: 'of 2 plain sentences', text: call + more(5), isPlain: true },
];

const WHY = '. A typed text can show that a person needs help. ',
  COPY = WHY + 'Copy the part HELP below as it is, and follow its note. It resets nothing',
  SHOW = WHY + "Show Claude's words whole in each size, as rows of the list: 1 a sentence, no maxLines";

function lackIn(layout, isPlain) {
  const isInView = (op, line, y = op.t[1] * line.x + op.t[3] * line.y + op.t[5]) => y <= Math.min(op.room[3], layout.size[1]) + 1 && y - op.font.size * 0.72 >= op.room[1] - 1,
    has = (ops, word, counts = () => true) => ops.some(op => op.op === 'text' && op.opacity >= 0.1 && op.lines.some(line => line.text.toLowerCase().includes(word) && counts(op, line))),
    all = [...layout.paint, ...layout.below];
  if (!has(all, NUMBER)) return 'does not show';
  if (!has(all, END) || layout.cuts.some(cut => cut.fault.includes('twice as high'))) return 'loses its end';
  if (isPlain) return;
  if (!has(layout.paint, NUMBER, isInView)) return 'needs a scroll to its number';
  if (!has(layout.paint, END, isInView) && !has(layout.paint, NUMBER, op => !isIn(op.path, layout.listPath))) return 'has its number in a list that scrolls';
}

export async function checkHelp(v) {
  const { input, sizes } = v,
    offer = v.offers.get(input.textInput?.action)?.[0],
    hasPart = input.code.includes(WORDS),
    add = ({ text, families, isSoft }) => {
      if (isSoft || (input.feed && input.holdsWords === false)) v.weak.unshift(...(families ?? v.families).map(family => ({ id: 'G35', family, text })));
      else v.report.add('code', text, { id: 'G35', head: 'help' + (families ? '(' + families.join(', ') + ')' : '') });
    };
  if (input.design !== true) return;
  if (hasPart && input.code.replace(/(^|\s)\/\/ .*/g, '').split('askWithHelp').length < 3) return add({ text: 'askWithHelp is never called. Take the part HELP out: with its words the app takes this for a widget that asks Claude' });
  if (!offer || !v.runtime.asksClaude) return;
  if (!hasPart || input.code.match(/claude\s*\.\s*ask/g).length > 1)
    return add({ text: 'with `input` each ask goes by askWithHelp, and the words claude.ask stand only there: take them out of comments too' + COPY });
  const runtime = new Runtime(input.code, v.runtime.options);
  try {
    const found = await faultOf(v, runtime, offer);
    if (found) add(found);
  } finally {
    Object.assign(v, { sizes, loadError: undefined });
    runtime.isClosed = true;
  }
}

async function faultOf(v, runtime, offer) {
  const { input } = v,
    { action } = input.textInput,
    { hasLoad } = runtime.info,
    run = (step, state) => runtime.run(step.action ? 'action' : 'load', step.action ?? '', step.args || null, state, v.context('large')),
    treeOf = (state, size) => runtime.timeline(state, v.context(size.family), true)[0].tree,
    layOut = (state, size) => v.layOut(treeOf(state, size), size, { margins: false }),
    tapsIn = state => v.sizes.flatMap(size => layOut(state, size).controls).filter(tap => tap.type !== 'link'),
    sample = JSON.parse(nthText(input, offer.args, 0).args),
    typed = text => ({ action, args: JSON.stringify({ ...sample, text }) }),
    saved = state => ({ state, storage: [...runtime.storage] }),
    from = ({ state, storage }) => ((runtime.storage = new Map(storage)), state),
    holdsWord = text => /quokka/i.test(text);
  const sent = async texts => {
    runtime.storage = new Map(input.feed ? [['data', input.data]] : []);
    if (hasLoad) await run({}, null);
    let { state } = offer;
    for (const text of texts.slice(0, -1)) state = await run(typed(text), state);
    return { send: typed(texts.at(-1)), before: saved(state), after: saved(await run(typed(texts.at(-1)), state)) };
  };
  const marked = input.hosts.length && !input.connector ? undefined : await sent([sample.text, ('Quokka, ' + sample.text).slice(0, MOST)]).catch(() => {}),
    usual = marked ?? (await sent([sample.text]).catch(() => {}));
  const { send, before, after } = usual ?? { after: saved(offer.state ?? runtime.firstState()) },
    keeps = one => holdsWord(JSON.stringify(one));

  const look = async (state, isPlain) => {
    const lacks = Object.keys(CELLS).filter(cells => !isPlain || cells !== 'flat').flatMap(cells => (v.sizes = sizesOf(cells)).map(size => [size.family, lackIn(layOut(state, size), isPlain)])).filter(([, lack]) => lack),
      [, wide] = (v.sizes = sizesOf());
    if (lacks.length) return { lack: lacks[0][1], families: v.families.filter(family => lacks.some(([one]) => one === family)) };
    if (isPlain) return {};
    for (const isOffline of hasLoad ? [true, false] : []) {
      runtime.isOffline = isOffline;
      v.loadError = isOffline ? 'offline' : undefined;
      if (lackIn(layOut(await run({}, state).catch(() => state), wide))) return { lack: 'goes at the next load()' + (isOffline ? ', also if that fails,' : '') + ' before Close' };
    }
    for (const tap of tapsIn(state)) {
      const closed = await run(tap, state).catch(() => state);
      if (JSON.stringify(treeOf(closed, wide)) !== JSON.stringify(treeOf(state, wide))) return { closed };
    }
    return { lack: 'has no control that closes it' };
  };

  let soft,
    isAsked = false,
    later = [];
  try {
    later = [...new Map(tapsIn(from(after)).map(tap => [tap.action, tap])).values()].filter(tap => tap.action !== action).slice(0, 8);
  } catch {}
  for (const step of send ? [send, ...later, ...(hasLoad ? [{}] : [])] : [])
    for (const { what, text, isPlain } of ANSWERS) {
      const fault = (words, families) => ({ text: 'after ' + (step.action ?? 'load') + ', an answer ' + what + ' ' + words + (isPlain ? SHOW : COPY), families, isSoft: isPlain });
      let ask, state;
      try {
        runtime.answer = one => (ask ? undefined : ((ask = one), text));
        state = await run(step, from(step === send ? before : after));
      } catch (error) {
        if (ask) return { ...fault('throws ' + error.message), isSoft: false };
      } finally {
        runtime.answer = undefined;
      }
      if (!ask) break;
      isAsked = true;
      const place = ask.system?.replace(/\s+/g, ' ').split(WORDS)[1];
      if (!(place?.length < 90 && ask.system.length - WORDS.length - place.length <= 3001 && ask.maxTokens >= 512)) return { text: 'askWithHelp is changed, or its `system` has over 3,000 characters' + COPY };
      if (step === send && !input.connector && !input.hosts.length && keeps(after) && !keeps(saved(state))) soft ??= { ...fault('drops the typed text'), isSoft: true };
      try {
        const { lack, families, closed } = await look(state, isPlain);
        if (lack && !isPlain) return fault(lack, families);
        if (lack) soft ??= fault(lack, families);
        if (text !== ANSWERS[0].text || !holdsWord(ask.prompt)) continue;
        runtime.answer = one => void (holdsWord(one.prompt) && (soft ??= { text: 'help comes back after Close, since its text goes to Claude again. When askWithHelp gives null, mark the text, and leave it out of later asks', isSoft: true }));
        for (const next of [step === send ? typed(sample.text) : step, ...(hasLoad ? [{}] : [])]) await run(next, closed).catch(() => {});
      } catch (error) {
        return { ...fault('makes render throw ' + error.message), isSoft: false };
      } finally {
        runtime.answer = undefined;
      }
    }
  if (isAsked) return soft;
  const { lack, families } = await look(JSON.stringify({ ...JSON.parse(from(after)), help: call + more(12) })).catch(error => ({ lack: 'makes render throw ' + error.message }));
  return lack && { text: 'ctx.state.help ' + lack + COPY, families };
}

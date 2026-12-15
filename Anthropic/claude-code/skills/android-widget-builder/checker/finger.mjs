import { meet } from './paint.mjs';

export function tickProblems(now, before, tap, prompt) {
  const isTapped = c => c?.action === tap.action && c.args === tap.shown,
    old = tap?.sendsValue && before?.controls.find(isTapped),
    at = m => m.taps.findLast(c => c.shows !== false && meet(c.frame, [old.frame[0] + old.frame[2] / 2, old.frame[1] + old.frame[3] / 2, 0, 0]));
  if (!old || at(before) !== old || !now.taps.some(isTapped)) return [];
  const there = at(now),
    mayMove = /move ticked rows/i.test(prompt) && (!there || there.action === tap.action);
  if (isTapped(there) || mayMove) return [];
  return [{ id: 'G33', text: 'after a tick the row leaves its place, so the next tap hits another row or control. Ticked rows keep their place and order (if the request asks to move them, add "move ticked rows" to "prompt"). What comes and goes, such as Clear, has a slot outside the list that is always there' }];
}

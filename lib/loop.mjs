// The loop of a game idea: what a player does every few seconds, what that gets them inside the first
// minute, and why they play one more round or come back tomorrow.
//
// House rule (2 Dec 2026): a game is put forward for how it plays, not only for what it is about. A
// game whose core action is waiting, watching or looking at something is not an idea, however viral
// its subject. So every game idea states its loop in three short lines, and the first of them has to
// be something a player DOES.

export const LOOP_PARTS = { do: 'Every few seconds', get: 'Inside a minute', again: 'One more go' };
export const LOOP_MAX = 130; // a line longer than this is an explanation, not a loop

// Things a player does while nothing is happening. Kept short on purpose: it reads the `do` line only,
// where one of these words means the core action is passive.
const PASSIVE = /\b(wait(s|ing)?( for)?|watch(es|ing)?|look(s|ing)? at|stand(s|ing)? still|stay(s|ing)? still|photos?|pictures?|photograph(s|ing)?|listen(s|ing)?( to)?|read(s|ing)?)\b/i;

/** The passive word a `do` line rests on, or null. */
export function passiveWord(text) {
  const m = PASSIVE.exec(String(text ?? ''));
  return m ? m[0].toLowerCase() : null;
}

/** What is wrong with an idea's loop; an empty list means it may go on a card. */
export function loopProblems(loop) {
  if (!loop || typeof loop !== 'object') return ['a game idea needs a "loop": what a player does every few seconds (do), what it gets them inside a minute (get) and why one more go (again)'];
  const problems = [];
  for (const k of Object.keys(LOOP_PARTS)) {
    const v = loop[k];
    if (!v || typeof v !== 'string' || !v.trim()) problems.push(`the loop needs "${k}" (${LOOP_PARTS[k].toLowerCase()})`);
    else if (v.length > LOOP_MAX) problems.push(`the loop's "${k}" is ${v.length} characters: keep it under ${LOOP_MAX}`);
  }
  const p = passiveWord(loop.do);
  if (p) problems.push(`the loop's "do" rests on "${p}": what a player does every few seconds has to be an action (throw, grab, hit, dodge, build), not waiting or watching. Rework the game or take it out`);
  return problems;
}

/** The three lines in order, with the words a card prints over each. */
export function loopSteps(loop) {
  if (!loop) return [];
  return Object.entries(LOOP_PARTS).filter(([k]) => loop[k]).map(([k, label]) => ({ key: k, label, text: loop[k] }));
}

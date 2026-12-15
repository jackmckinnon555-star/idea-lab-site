// A game idea states its loop, and the thing a player does every few seconds has to be an action.

import test from 'node:test';
import assert from 'node:assert/strict';
import { LOOP_MAX, loopProblems, loopSteps, passiveWord } from '../lib/loop.mjs';

const good = { do: 'Climb in, aim, and fling yourself at the other tower.', get: 'A flop, a wobble and a block falling off with every shot.', again: 'A shot takes ten seconds, so the rematch is instant.' };

test('a loop with an action, a payoff and a reason to go again passes', () => {
  assert.deepEqual(loopProblems(good), []);
  assert.deepEqual(loopSteps(good).map((s) => s.label), ['Every few seconds', 'Inside a minute', 'One more go']);
});

test('an idea with no loop, or with a part missing, is refused', () => {
  assert.match(loopProblems(undefined)[0], /needs a "loop"/);
  const p = loopProblems({ do: 'Ram the other cars.', get: '' }).join('\n');
  assert.match(p, /needs "get"/);
  assert.match(p, /needs "again"/);
});

test('a core action of waiting, watching or taking a photo is refused', () => {
  for (const line of ['Wait for the bear to come closer, then take a photo.', 'Watch the animal walk the map.', 'Stand still so it does not see you.', 'Looking at the clue board.']) {
    assert.ok(passiveWord(line), line);
    assert.match(loopProblems({ ...good, do: line }).join('\n'), /has to be an action/);
  }
});

test('action lines that only brush against those words are left alone', () => {
  for (const line of ['Grab a crate and sprint while keeping the bear on screen.', 'Rip open a pack and flip the cards one at a time.', 'Bump, set and spike a bomb.', 'Mine your block, grab what drops, and build or bash.', 'Spread the snow thin and already the plough is through.']) assert.equal(passiveWord(line), null, line);
});

test('a line that runs on is refused: a loop is said in a breath', () => {
  assert.match(loopProblems({ ...good, get: 'x'.repeat(LOOP_MAX + 1) }).join('\n'), /keep it under/);
});

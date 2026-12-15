import test from 'node:test';
import assert from 'node:assert/strict';
import { gameOf, sequenceShift, sequenceStudy } from '../lib/sequence.mjs';
import { rng } from '../lib/stats.mjs';

// Thirty made-up games of 4 to 20 videos each. `drop` is what each doubling of the count does to the result.
function rowsWith(drop, { seed = 5, noise = 0.25 } = {}) {
  const rand = rng(seed);
  const gauss = () => Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
  const rows = [];
  let rank = 0;
  for (let g = 0; g < 30; g++) {
    const n = 4 + Math.floor(rand() * 17);
    const level = gauss() * 0.3; // some games simply do better: the study must not mistake that for age
    for (let k = 1; k <= n; k++) rows.push({ title: `Something silly in Game${g}`, rank: ++rank, resid: level + Math.log(drop) * Math.log2(k) + gauss() * noise, w: 1 });
  }
  return rows;
}

test('gameOf reads the game a title ends on', () => {
  assert.equal(gameOf('I Trolled My Friends in Sky Factory 4'), 'sky factory 4');
  assert.equal(gameOf('We Became Giants in Roblox Grow a Garden!'), 'roblox grow a garden');
  assert.equal(gameOf('This is Going To Get Me Banned...'), null);
});

test('a built-in 10% drop per doubling is recovered within the range', () => {
  const s = sequenceStudy(rowsWith(0.9));
  assert.equal(s.enough, true);
  assert.ok(s.lo <= 0.9 && s.hi >= 0.9, `range ${s.lo} to ${s.hi} should hold 0.9`);
  assert.ok(s.hi < 1, 'the whole range is under 1');
  assert.equal(s.real, true);
  assert.equal(s.games, 30);
});

test('pure noise gives a range that spans 1, and moves nothing', () => {
  const s = sequenceStudy(rowsWith(1, { seed: 9 }));
  assert.ok(s.lo < 1 && s.hi > 1, `range ${s.lo} to ${s.hi} should span 1`);
  assert.equal(s.real, false);
  assert.equal(sequenceShift(s, 12), null);
});

test('the shift is for the next video against the average of the ones already made', () => {
  const s = sequenceStudy(rowsWith(0.9));
  assert.equal(sequenceShift(s, 0), null, 'a game he has never played has nothing to wear off');
  const one = sequenceShift(s, 1);
  const many = sequenceShift(s, 16);
  assert.ok(one.shift < 0 && many.shift < 0);
  // After one video the second sits a full doubling later; after sixteen the seventeenth is about 1.3 doublings past their average.
  assert.ok(Math.abs(one.shift - s.slope) < 1e-9);
  assert.ok(Math.abs(many.doublings - 1.32) < 0.05, `sixteen videos in, the next is ${many.doublings} doublings past their average`);
  assert.ok(many.variance > 0);
});

test('too few games is not a study', () => {
  const s = sequenceStudy(rowsWith(0.9).filter((r) => /Game[0-3]$/.test(r.title)));
  assert.equal(s.enough, false);
});

test('a platform is not a game: groups past the cap are left out', () => {
  const rows = rowsWith(0.9);
  let rank = 10000;
  for (let k = 0; k < 200; k++) rows.push({ title: 'Another round in Among Us', rank: ++rank, resid: 0, w: 1 });
  assert.equal(sequenceStudy(rows).games, 30);
});

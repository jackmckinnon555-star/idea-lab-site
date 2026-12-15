// The owner, 14 Dec 2026: the SSundee channel does not do GTA 6. On SSundee Plus a GTA idea is welcome
// only when it is truly special, because GTA there is "notorious for slopping": at most one a week, and
// it must cite three or more ViewStats outliers and not rest on other evidence.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gtaProblems, NOT_VIEWSTATS } from '../lib/set.mjs';

const A = 'AAAAAAAAAAA', B = 'BBBBBBBBBBB', C = 'CCCCCCCCCCC';
const sweep = [{ views: 1, multiple: 3, from: 'outliers' }];
const ledger = new Map([[A, sweep], [B, sweep], [C, sweep]]);
const draft = (ideas, id) => ({ sections: [{ id, kind: id === 'all-out-games' ? 'games' : 'lane', ideas }] });
const three = `{m:${A}} {m:${B}} {m:${C}}`;

test('GTA is refused on the main channel and the All Out games, whatever its evidence', () => {
  assert.match(gtaProblems(draft([{ id: 'a', title: 'We Raced In GTA 6', game: 'GTA 6', why_now: three }], 'ssundee'), ledger)[0], /ssundee \/ a: GTA/);
  assert.equal(gtaProblems(draft([{ id: 'c', title: 'Junk race', topic: { name: 'Abandoned cars (GTA 6)' } }], 'all-out-games'), ledger).length, 1);
});

test('on SSundee Plus one GTA idea passes only with three or more ViewStats outliers and no flag', () => {
  const ok = { id: 'g', title: 'Heist Race', game: 'GTA 6', why_now: three };
  assert.deepEqual(gtaProblems(draft([ok], 'ssundee-plus'), ledger), []);
  assert.equal(gtaProblems(draft([{ ...ok, why_now: `{m:${A}} {m:${B}}` }], 'ssundee-plus'), ledger).length, 1);
  assert.equal(gtaProblems(draft([{ ...ok, caution: `${NOT_VIEWSTATS}searches` }], 'ssundee-plus'), ledger).length, 1);
  assert.equal(gtaProblems(draft([ok, { ...ok, id: 'h' }], 'ssundee-plus'), ledger).length, 1);
});

test('an idea that only mentions GTA in passing passes', () => {
  assert.deepEqual(gtaProblems(draft([{ id: 'd', title: 'Minecraft Hardcore', game: 'Minecraft', why_now: 'unlike the GTA wave' }], 'ssundee'), ledger), []);
});

// Thursday rehearsal, finding 12: a GTA idea with a plain title is caught by its tags or its history key.
test('GTA in an idea\'s tags or history key is caught too', () => {
  assert.equal(gtaProblems(draft([{ id: 't', title: 'Heist race', tags: ['GTA 6', 'race'] }], 'ssundee'), ledger).length, 1);
  assert.equal(gtaProblems(draft([{ id: 'k', title: 'Heist race', history: { key: 'gta-heists' } }], 'ssundee'), ledger).length, 1);
  assert.equal(gtaProblems(draft([{ id: 'p', title: 'Heist race', tags: ['GTA 6'] }, { id: 'q', title: 'Car race', history: { key: 'gta' } }], 'ssundee-plus'), ledger).length, 2);
  assert.deepEqual(gtaProblems(draft([{ id: 'n', title: 'Heist race', tags: ['race'], history: { key: 'heists' } }], 'ssundee'), ledger), []);
});

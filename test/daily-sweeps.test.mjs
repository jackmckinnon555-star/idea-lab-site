import test from 'node:test';
import assert from 'node:assert/strict';
import { postedDay, sweepsFor, rowIndex } from '../lib/daily/sweeps.mjs';
import * as rules from '../lib/daily/rules.mjs';

test('postedDay turns ages into days', () => {
  assert.equal(postedDay('3 days ago', '2026-12-14'), '2026-12-11');
  assert.equal(postedDay('1 week ago', '2026-12-14'), '2026-12-07');
  assert.equal(postedDay('2 weeks ago', '2026-12-14'), '2026-11-30');
  assert.equal(postedDay('5 hours ago', '2026-12-14'), '2026-12-14');
  assert.equal(postedDay('1 month ago', '2026-12-14'), '2026-11-14');
});

test('postedDay returns null for anything unparseable, never throws', () => {
  for (const t of ['Streamed 2 days ago', '', 'just now', null, undefined, 42, 'ago']) {
    assert.equal(postedDay(t, '2026-12-14'), null);
  }
  assert.equal(postedDay('3 days ago', 'garbage'), null);
});

test('rowIndex lets the newest run win', () => {
  const m = rowIndex([{ id: 'a', run: '2026-12-13', v: 1 }, { id: 'a', run: '2026-12-14', v: 2 }, { id: 'b', run: '2026-12-12', v: 3 }]);
  assert.equal(m.get('a').v, 2);
  assert.equal(m.get('b').v, 3);
  const m2 = rowIndex([{ id: 'a', run: '2026-12-14', v: 2 }, { id: 'a', run: '2026-12-13', v: 1 }]);
  assert.equal(m2.get('a').v, 2);
});

test('sweepsFor returns long and short rows with run and posted', () => {
  const s = sweepsFor('2026-12-14');
  assert.ok(Array.isArray(s.long) && Array.isArray(s.short) && Array.isArray(s.runs));
  for (const r of [...s.long, ...s.short]) {
    assert.ok(r.run);
    assert.ok('posted' in r);
  }
  for (const r of s.short) assert.ok(r.short === true || r.run.endsWith('-shorts'));
  for (const r of s.long) assert.ok(!(r.short === true || r.run.endsWith('-shorts')));
  assert.deepEqual(sweepsFor('1999-01-01').runs, []);
});

test('rules export the pinned values and copy', () => {
  assert.equal(rules.BEAT, 2);
  assert.deepEqual(rules.MIN_CHANNELS, { roblox: 3, shorts: 2, trends: 2, games: 2 });
  assert.equal(rules.BIG_SINGLE, 5);
  assert.deepEqual(rules.RISING_DAYS, { long: 5, short: 3 });
  assert.equal(rules.NEW_DAYS, 90);
  assert.equal(rules.CARRY_NORMAL, 10);
  assert.equal(rules.CARRY_MAX, 14);
  assert.equal(rules.FACE_WORDS, 25);
  assert.equal(rules.TAP_LINE_WORDS, 30);
  assert.equal(rules.PITCHES_PER_AUDIENCE, 3);
  assert.equal(rules.TAP_PROOF_MAX, 6);
  assert.deepEqual(rules.SECTIONS.map((s) => s.id), ['roblox', 'shorts', 'trends', 'games']);
  assert.deepEqual(rules.SECTIONS.map((s) => s.title), ['Roblox games taking off', 'Roblox Short concepts', 'Trends to build around', 'Other games taking off']);
  assert.deepEqual(rules.AUDIENCES, ['ssundee', 'plus', 'allout-game', 'allout-channel']);
  assert.equal(rules.LEGEND, "3.2x their normal = 3.2 times that channel's usual views.");
  assert.equal(rules.EMPTY, 'Nothing new worth chasing today.');
  assert.equal(rules.FLAG, 'Not aligned with evidence from ViewStats: ');
  assert.equal(rules.FLAG_TAG, 'Outside ViewStats');
});

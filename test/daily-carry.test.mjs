import test from 'node:test';
import assert from 'node:assert/strict';
import { carryReport } from '../lib/daily/carry.mjs';

const row = (id, channel, multipleNum, posted) => ({ id, channel, multipleNum, posted, title: 't', short: false });
const idx = (...rows) => new Map(rows.map((r) => [r.id, r]));
const ctxOf = (index) => ({ index });
const item = (o = {}) => ({ id: 'x', section: 'roblox', proof: ['a', 'b'], ...o });
const draft = (day, ...items) => ({ day, items });
const prevOf = (day, ...items) => ({ day, sections: [{ id: 'roblox', items }], alreadyMade: [] });
const fresh = idx(row('a', 'one', 3, '2026-12-13'), row('b', 'two', 2.5, '2026-12-13'));
const stale = idx(row('a', 'one', 3, '2026-11-01'), row('b', 'two', 2.5, '2026-11-01'));

test('first report: every item is found today, age 1', () => {
  const r = carryReport(null, draft('2026-12-14', item()), '2026-12-14', ctxOf(fresh));
  assert.equal(r.items[0].found, '2026-12-14');
  assert.equal(r.items[0].age, 1);
  assert.deepEqual(r.problems, []);
});

test('found date carries from the previous report', () => {
  const prev = prevOf('2026-12-13', { id: 'x', found: '2026-12-10', age: 4 });
  const r = carryReport(prev, draft('2026-12-14', item()), '2026-12-14', ctxOf(fresh));
  assert.equal(r.items[0].found, '2026-12-10');
  assert.equal(r.items[0].age, 5);
});

test('an item missing yesterday and back today restarts its found date', () => {
  const prev = prevOf('2026-12-13', { id: 'other', found: '2026-12-01', age: 13 });
  const r = carryReport(prev, draft('2026-12-14', item()), '2026-12-14', ctxOf(fresh));
  assert.equal(r.items[0].found, '2026-12-14');
  assert.equal(r.items[0].age, 1);
  assert.deepEqual(r.dropped.map((d) => d.id), ['other']);
});

test('day 11 without rising is a problem; with rising it passes', () => {
  const prev = prevOf('2026-12-13', { id: 'x', found: '2026-12-04' });
  const bad = carryReport(prev, draft('2026-12-14', item()), '2026-12-14', ctxOf(stale));
  assert.equal(bad.items[0].age, 11);
  assert.ok(bad.problems.some((p) => /x/.test(p) && /rising/.test(p)));
  const ok = carryReport(prev, draft('2026-12-14', item()), '2026-12-14', ctxOf(fresh));
  assert.deepEqual(ok.problems, []);
});

test('day 15 without keepReason is a problem; with it and 2 channels it passes', () => {
  const prev = prevOf('2026-12-13', { id: 'x', found: '2026-11-30' });
  const bad = carryReport(prev, draft('2026-12-14', item()), '2026-12-14', ctxOf(fresh));
  assert.equal(bad.items[0].age, 15);
  assert.ok(bad.problems.some((p) => /keepReason/.test(p)));
  const ok = carryReport(prev, draft('2026-12-14', item({ keepReason: 'Still climbing.' })), '2026-12-14', ctxOf(fresh));
  assert.deepEqual(ok.problems, []);
  const one = idx(row('a', 'one', 3, '2026-12-13'), row('b', 'one', 2.5, '2026-12-13'));
  const few = carryReport(prev, draft('2026-12-14', item({ keepReason: 'Still climbing.' })), '2026-12-14', ctxOf(one));
  assert.ok(few.problems.some((p) => /2 channels/.test(p)));
});

test('age counts from the first report, not from video post dates', () => {
  const r = carryReport(null, draft('2026-12-14', item()), '2026-12-14', ctxOf(stale));
  assert.equal(r.items[0].age, 1);
});

test('made items move to alreadyMade', () => {
  const r = carryReport(null, draft('2026-12-14', item(), item({ id: 'y', made: true })), '2026-12-14', ctxOf(fresh));
  assert.deepEqual(r.items.map((i) => i.id), ['x']);
  assert.deepEqual(r.alreadyMade.map((i) => i.id), ['y']);
});

test('past day 14 the second channel must beat inside the rising window', () => {
  const prev = prevOf('2026-12-13', { id: 'x', found: '2026-11-30' });
  const old2 = idx(row('a', 'one', 3, '2026-12-13'), row('b', 'two', 2.5, '2026-11-04'));
  const r = carryReport(prev, draft('2026-12-14', item({ keepReason: 'Still climbing.' })), '2026-12-14', ctxOf(old2));
  assert.ok(r.problems.some((p) => /2 channels/.test(p)));
});

const out = (url, date) => ({ url, date });
const trend = (o = {}) => ({ id: 't', section: 'trends', proof: [], outside: [out('https://a.com/x', '2026-12-12')], ...o });

test('outside-only trend at day 11 with a fresh entry passes', () => {
  const prev = prevOf('2026-12-13', { id: 't', found: '2026-12-04' });
  const r = carryReport(prev, draft('2026-12-14', trend()), '2026-12-14', ctxOf(idx()));
  assert.deepEqual(r.problems, []);
  const old = trend({ outside: [out('https://a.com/x', '2026-11-01')] });
  assert.ok(carryReport(prev, draft('2026-12-14', old), '2026-12-14', ctxOf(idx())).problems.some((p) => /rising/.test(p)));
});

test('outside-only trend at day 15: two fresh distinct hosts pass, same host twice fails', () => {
  const prev = prevOf('2026-12-13', { id: 't', found: '2026-11-30' });
  const two = trend({ keepReason: 'Still up.', outside: [out('https://a.com/x', '2026-12-12'), out('https://b.org/y', '2026-12-13')] });
  assert.deepEqual(carryReport(prev, draft('2026-12-14', two), '2026-12-14', ctxOf(idx())).problems, []);
  const same = trend({ keepReason: 'Still up.', outside: [out('https://a.com/x', '2026-12-12'), out('https://a.com/z', '2026-12-13')] });
  assert.ok(carryReport(prev, draft('2026-12-14', same), '2026-12-14', ctxOf(idx())).problems.some((p) => /2 channels/.test(p)));
});

test('bad day or duplicate ids are problems', () => {
  const r = carryReport(null, draft('x', item(), item()), 'x', ctxOf(fresh));
  assert.ok(r.problems.some((p) => /age/.test(p)));
  assert.ok(r.problems.some((p) => /twice|duplicate/.test(p)));
});

test('past day 10, rising is judged on the fresh index when one is given', () => {
  const prev = prevOf('2026-12-13', { id: 'x', found: '2026-12-04' });
  const ok = carryReport(prev, draft('2026-12-14', item()), '2026-12-14', { index: fresh });
  assert.ok(!ok.problems.some((p) => /rising/.test(p)));
  const bad = carryReport(prev, draft('2026-12-14', item()), '2026-12-14', { index: fresh, freshIndex: new Map() });
  assert.ok(bad.problems.some((p) => /rising/.test(p)), bad.problems.join('\n'));
});

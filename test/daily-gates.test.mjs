import test from 'node:test';
import assert from 'node:assert/strict';
import { proofOf, rising, isNew, notForUs, gateItem, gateReport, loadConfig } from '../lib/daily/gates.mjs';

const DAY = '2026-12-14';
const row = (id, channel, multipleNum, posted = '2026-12-13', title = 'Fun game wins') => ({ id, channel, multipleNum, posted, title, short: false });
const idx = (...rows) => new Map(rows.map((r) => [r.id, r]));
const base = (o = {}) => ({
  id: 'x', section: 'roblox', subject: 'Dont Slip', headline: 'Walls game', verdict: 'Nothing like it yet.', action: 'play',
  proof: ['a', 'b', 'c'], game: { roblox: 1, name: 'Dont Slip' }, pitches: [{ audience: 'ssundee', title: 'Last one wins', line: 'Hold the wall.', format: 'f' }], ...o,
});
const three = idx(row('a', 'one', 3), row('b', 'two', 2.5), row('c', 'three', 2));
const ctxOf = (index, extra = {}) => ({
  index, day: DAY, notNew: loadConfig('not-new.json'), notForUs: loadConfig('not-for-us.json'),
  charts: { games: [{ universe: 1, name: 'Dont Slip', created: '2026-11-04' }] }, players: { games: [] },
  allout: { games: [{ name: 'Wall Walkers' }] }, ...extra,
});

test('three channels at 2x or more pass roblox; two do not', () => {
  assert.deepEqual(gateItem(base(), ctxOf(three)), []);
  const two = idx(row('a', 'one', 3), row('b', 'two', 2.5), row('c', 'three', 1.4));
  assert.ok(gateItem(base(), ctxOf(two)).some((p) => /3 channels/.test(p)));
});

test('the same channel three times counts once', () => {
  const same = idx(row('a', 'One', 3), row('b', 'one', 2.5), row('c', 'ONE', 2));
  assert.equal(proofOf(['a', 'b', 'c'], same).channels, 1);
  assert.deepEqual(proofOf(['a', 'zz'], same).missing, ['zz']);
  assert.ok(gateItem(base(), ctxOf(same)).some((p) => /3 channels/.test(p)));
});

test('a 5.1x Short alone passes shorts; a 4.9x Short alone does not', () => {
  const it = base({ section: 'shorts', proof: ['a'], game: undefined });
  assert.deepEqual(gateItem(it, ctxOf(idx(row('a', 'one', 5.1, '2026-12-13')))), []);
  assert.ok(gateItem(it, ctxOf(idx(row('a', 'one', 4.9, '2026-12-13')))).some((p) => /one Short at 5x/.test(p)));
});

test('a 6x games video passes only with a corroboration entry (a before and after)', () => {
  const players = { read_at: DAY, games: [{ key: 'steam:9', now: { players: 100 } }] };
  const history = [{ day: '2026-11-14', players: { games: [{ key: 'steam:9', now: { players: 40 } }] } }];
  const it = base({ section: 'games', proof: ['a'], game: { steam: 9, name: 'Newgame' } });
  const ix = idx(row('a', 'one', 6));
  assert.ok(gateItem(it, ctxOf(ix, { players, history })).some((p) => /corroboration/.test(p)));
  const ok = { ...it, corroboration: { pull: 'steam players', url: 'https://steamcharts.com/app/9', before: { date: '2026-11-14', value: 40 }, after: { date: '2026-12-14', value: 100 } } };
  assert.deepEqual(gateItem(ok, ctxOf(ix, { players, history })), []);
});

test('nothing beating posted in the last 5 days fails rising (long) and 3 days (short)', () => {
  assert.equal(rising([row('a', 'x', 3, '2026-12-09')], DAY, 'long'), true);
  assert.equal(rising([row('a', 'x', 3, '2026-12-08')], DAY, 'long'), false);
  assert.equal(rising([row('a', 'x', 3, '2026-12-11')], DAY, 'short'), true);
  assert.equal(rising([row('a', 'x', 3, '2026-12-10')], DAY, 'short'), false);
  assert.equal(rising([row('a', 'x', 1.2, '2026-12-13')], DAY, 'long'), false);
  assert.equal(rising([row('a', 'x', 3, null)], DAY, 'long'), false);
  const old = idx(row('a', 'one', 3, '2026-12-01'), row('b', 'two', 3, '2026-12-01'), row('c', 'three', 3, '2026-12-01'));
  assert.ok(gateItem(base(), ctxOf(old)).some((p) => /last 5 days/.test(p)));
});

test('Bee Swarm Simulator fails isNew', () => {
  const ctx = ctxOf(three, { charts: { games: [{ universe: 5, created: '2026-12-01' }] } });
  const r = isNew({ roblox: 5, name: 'Bee Swarm Simulator' }, ctx);
  assert.equal(r.ok, false);
  assert.match(r.why, /not-new/);
});

test('a Roblox game created 40 days ago passes isNew', () => {
  const ctx = ctxOf(three, { charts: { games: [{ universe: 7, created: '2026-11-04' }] } });
  assert.equal(isNew({ roblox: 7, name: 'Fresh' }, ctx).ok, true);
  const old = ctxOf(three, { charts: { games: [{ universe: 7, created: '2024-01-01' }] } });
  assert.equal(isNew({ roblox: 7, name: 'Old' }, old).ok, false);
  assert.equal(isNew({ roblox: 8, name: 'Seen', firstSeen: '2026-12-01' }, old).ok, true);
});

test('a games-section item with any non-ViewStats source fails; a trends item with one passes and is flagged', async () => {
  const { flagged } = await import('../lib/daily/gates.mjs');
  const out = [{ text: 'Steam rise', url: 'https://x.test' }];
  const g = base({ section: 'games', proof: ['a', 'b'], game: { roblox: 1, name: 'Dont Slip' }, outside: out });
  assert.ok(gateItem(g, ctxOf(three)).some((p) => /outside ViewStats/.test(p)));
  const t = base({ section: 'trends', proof: ['a'], game: undefined, outside: out });
  assert.deepEqual(gateItem(t, ctxOf(three)), []);
  assert.equal(flagged(t), true);
  assert.ok(gateItem({ ...t, outside: [] }, ctxOf(three)).length > 0);
});

test('a GTA ssundee pitch fails; a second plus GTA pitch fails', () => {
  const gta = (audience) => ({ audience, title: 'GTA 6 heist', line: 'x', format: 'f' });
  assert.ok(gateItem(base({ pitches: [gta('ssundee')] }), ctxOf(three)).some((p) => /GTA/.test(p)));
  const ctx = ctxOf(three);
  assert.deepEqual(gateItem(base({ pitches: [gta('plus')] }), ctx), []);
  assert.deepEqual(gateItem(base({ id: 'y', pitches: [gta('plus')] }), ctx), []);
  assert.deepEqual(gateReport([base({ pitches: [gta('plus')] })], ctx), []);
  assert.ok(gateReport([base({ pitches: [gta('plus')] }), base({ id: 'y', pitches: [gta('plus')] })], ctx).some((p) => /at most one/.test(p)));
  const thin = idx(row('a', 'one', 3), row('b', 'two', 2.5), row('c', 'three', 1.5));
  assert.ok(gateItem(base({ section: 'trends', proof: ['a', 'b'], game: undefined, pitches: [gta('plus')] }), ctxOf(thin)).some((p) => /3 or more proof/.test(p)));
});

test('an item matching not-for-us "mobile-ad puzzle games" fails', () => {
  const list = loadConfig('not-for-us.json');
  assert.equal(notForUs({ subject: 'Save the Dog puzzle' }, list), 'mobile-ad puzzle games');
  assert.equal(notForUs({ subject: 'Dont Slip' }, list), null);
  assert.ok(gateItem(base({ subject: 'Save the Dog puzzle' }), ctxOf(three)).some((p) => /mobile-ad puzzle games/.test(p)));
});

test('an item with no action fails', () => {
  assert.ok(gateItem(base({ action: undefined }), ctxOf(three)).some((p) => /no action/.test(p)));
  assert.ok(gateItem(base({ action: 'sleep' }), ctxOf(three)).some((p) => /no action/.test(p)));
});

test('an allout-game pitch without onAllOut fails; onAllOut naming a game not in the pull fails', () => {
  const pitch = [{ audience: 'allout-game', title: 'Wall game', line: 'x', format: 'f' }];
  assert.ok(gateItem(base({ pitches: pitch }), ctxOf(three)).some((p) => /onAllOut/.test(p)));
  assert.deepEqual(gateItem(base({ pitches: pitch, onAllOut: 'none', onAllOutChecked: true }), ctxOf(three)), []);
  assert.ok(gateItem(base({ pitches: pitch, onAllOut: 'Ghost Game', verdict: 'Ghost Game exists' }), ctxOf(three)).some((p) => /not in the All Out/.test(p)));
  assert.deepEqual(gateItem(base({ pitches: pitch, onAllOut: 'Wall Walkers', verdict: 'Wall Walkers is close' }), ctxOf(three)), []);
  assert.ok(gateItem(base({ pitches: pitch, onAllOut: 'Wall Walkers' }), ctxOf(three)).some((p) => /verdict must name/.test(p)));
});

test('a Roblox re-rise passes isNew from our own reads, matched by place or universe id', () => {
  const pl = (day, n, key = 'roblox:222') => ({ day, players: { read_at: day, games: [{ key, now: { players: n }, last30: null }] } });
  const charts = { games: [{ universe: 111, place: 222, created: '2024-01-01' }] };
  const mk = (history, now) => ctxOf(three, { charts, players: { read_at: DAY, games: [{ key: 'roblox:222', now: { players: now } }] }, history });
  assert.equal(isNew({ roblox: 111, name: 'Re' }, mk([pl('2026-11-14', 400)], 900)).ok, true);
  assert.equal(isNew({ roblox: 222, name: 'Re' }, mk([pl('2026-11-14', 400)], 900)).ok, true);
  assert.equal(isNew({ roblox: 111, name: 'Re' }, mk([pl('2026-11-14', 600)], 900)).ok, false);
  assert.equal(isNew({ roblox: 111, name: 'Re' }, mk([pl('2026-12-10', 100)], 900)).ok, false);
  assert.equal(isNew({ roblox: 111, name: 'Re' }, mk([pl('2026-10-01', 100)], 900)).ok, true);
  assert.equal(isNew({ roblox: 111, name: 'Re' }, mk([], 900)).ok, false);
});

test('trends resting on outside sources need a fresh dated entry with a url', () => {
  const mk = (o) => base({ section: 'trends', proof: [], game: undefined, outside: [o] });
  const ctx = ctxOf(three);
  assert.deepEqual(gateItem(mk({ text: 't', url: 'https://x.test', date: '2026-12-12' }), ctx), []);
  assert.ok(gateItem(mk({ text: 't', url: 'https://x.test', date: '2026-11-24' }), ctx).some((p) => /last 5 days/.test(p)));
  assert.ok(gateItem(mk({ text: 't', date: '2026-12-12' }), ctx).some((p) => /needs a url/.test(p)));
});

test('not-for-us matches whole words only', () => {
  const list = loadConfig('not-for-us.json');
  assert.equal(notForUs({ subject: 'Updated obby' }, list), null);
  assert.equal(notForUs({ subject: 'Trailer Park Tycoon' }, list), 'publisher trailers');
  assert.equal(notForUs({ subject: 'Trailered park' }, list), null);
  // A plural s is allowed (final review, 2026-12-14).
  assert.equal(notForUs({ subject: 'Trailers park' }, list), 'publisher trailers');
});

test('the not-new list falls back to the item subject', () => {
  const it = base({ subject: 'Bee Swarm Simulator', game: { roblox: 1 } });
  assert.ok(gateItem(it, ctxOf(three)).some((p) => /not-new/.test(p)));
});

test('excluded proof rows count for nothing', () => {
  const ix = idx(row('a', 'one', 3), row('b', 'two', 2.5), row('c', 'three', 2, '2026-12-13', 'Brookhaven official trailer'));
  const out = gateItem(base(), ctxOf(ix));
  assert.ok(out.some((p) => /excluded/.test(p)));
  assert.ok(out.some((p) => /3 channels/.test(p)));
});

test('onAllOut problems are said once per item', () => {
  const pitch = { audience: 'allout-game', title: 'Wall game', line: 'x', format: 'f' };
  const out = gateItem(base({ pitches: [pitch, { ...pitch, title: 'Other' }] }), ctxOf(three));
  assert.equal(out.filter((p) => /onAllOut/.test(p)).length, 1);
});

test('rising is judged on the fresh index only when one is given: proof only in an older sweep fails', () => {
  const fresh = new Map();
  const probs = gateItem(base(), ctxOf(three, { freshIndex: fresh }));
  assert.ok(probs.some((p) => /last 5 days/.test(p)), probs.join('\n'));
  assert.ok(!probs.some((p) => /not in any sweep/.test(p)));
  assert.deepEqual(gateItem(base(), ctxOf(three, { freshIndex: three })), []);
});

test('a Steam game: released 30 days ago is new, 400 days ago is not, upcoming is new', () => {
  const steam = (entry) => ctxOf(three, { players: { read_at: DAY, games: [{ key: 'steam:42', kind: 'steam', id: '42', now: { players: 50 }, ...entry }] } });
  assert.equal(isNew({ steam: 42, name: 'Demo' }, steam({ released: '2026-11-14' })).ok, true);
  assert.equal(isNew({ steam: 42, name: 'Demo' }, steam({ released: '2025-11-09' })).ok, false);
  const up = isNew({ steam: 42, name: 'Demo' }, steam({ released: null, upcoming: true }));
  assert.equal(up.ok, true);
  assert.match(up.why, /upcoming|not released/);
});

test('firstSeen is ignored when the pull has a Steam release date, an upcoming flag, or a Roblox creation date', () => {
  const steam = (entry) => ctxOf(three, { players: { read_at: DAY, games: [{ key: 'steam:42', kind: 'steam', id: '42', now: { players: 50 }, ...entry }] } });
  assert.equal(isNew({ steam: 42, name: 'Old', firstSeen: '2026-12-01' }, steam({ released: '2020-01-01' })).ok, false);
  const oldRoblox = ctxOf(three, { charts: { games: [{ universe: 7, place: 70, created: '2019-01-01' }] } });
  assert.equal(isNew({ roblox: 70, name: 'Old', firstSeen: '2026-12-01' }, oldRoblox).ok, false);
  // With no date at all, firstSeen still counts.
  assert.equal(isNew({ steam: 43, name: 'Unknown', firstSeen: '2026-12-01' }, steam({ released: '2020-01-01' })).ok, true);
  assert.equal(isNew({ steam: 42, name: 'NoDate', firstSeen: '2026-12-01' }, steam({ released: null })).ok, true);
});

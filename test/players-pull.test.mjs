// tools/pull-players.mjs's pieces, with a fake network: no test here touches the internet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { steamDate, steamRelease, wantedDaily, wantedWeekly, mergeToday, readGame } from '../lib/players-pull.mjs';

test('steamDate reads Steam release dates and gives null for anything that is not one day', () => {
  assert.equal(steamDate('4 Dec, 2026'), '2026-12-04');
  assert.equal(steamDate('Dec 4, 2026'), '2026-12-04');
  assert.equal(steamDate('14 November, 2025'), '2025-11-14');
  for (const s of ['Coming soon', 'Q1 2027', 'December 2026', '', null, '31 Feb, 2026', 'To be announced']) assert.equal(steamDate(s), null, String(s));
});

test('steamRelease reads appdetails, coming_soon as upcoming', () => {
  assert.deepEqual(steamRelease({ 9: { success: true, data: { release_date: { coming_soon: false, date: '4 Dec, 2026' } } } }, 9), { released: '2026-12-04', upcoming: false });
  assert.deepEqual(steamRelease({ 9: { success: true, data: { release_date: { coming_soon: true, date: 'Coming soon' } } } }, 9), { released: null, upcoming: true });
  assert.deepEqual(steamRelease({ 9: { success: false } }, 9), { released: null, upcoming: false });
  assert.deepEqual(steamRelease(null, 9), { released: null, upcoming: false });
});

const fakeNet = (answers) => {
  const asked = [];
  const getJson = async (url) => { asked.push(url); for (const [k, v] of Object.entries(answers)) if (url.includes(k)) { if (v instanceof Error) throw v; return v; } throw new Error(`unexpected ${url}`); };
  return { asked, getJson };
};

test('readGame writes released and upcoming for a Steam game, paced, from the fake network', async () => {
  const { asked, getJson } = fakeNet({
    GetNumberOfCurrentPlayers: { response: { result: 1, player_count: 1234 } },
    appdetails: { 77: { success: true, data: { release_date: { coming_soon: false, date: '20 Nov, 2026' } } } },
    'steamcharts.com': [],
  });
  let slept = 0;
  const g = await readGame({ key: 'steam:77', kind: 'steam', id: '77', name: 'Demo', ideas: [] }, { getJson, sleep: async () => { slept += 1; }, today: '2026-12-14', nowIso: () => 'T' });
  assert.equal(g.now.players, 1234);
  assert.equal(g.released, '2026-11-20');
  assert.equal(g.upcoming, undefined);
  assert.ok(asked.some((u) => u === 'https://store.steampowered.com/api/appdetails?appids=77&filters=release_date'));
  assert.ok(slept >= 2, 'paced between requests');
  const up = await readGame({ key: 'steam:77', kind: 'steam', id: '77' }, { getJson: fakeNet({ GetNumberOfCurrentPlayers: { response: { result: 1, player_count: 5 } }, appdetails: { 77: { success: true, data: { release_date: { coming_soon: true, date: 'Coming soon' } } } }, 'steamcharts.com': [] }).getJson, today: '2026-12-14' });
  assert.equal(up.released, null);
  assert.equal(up.upcoming, true);
  // A refused appdetails leaves the date null and keeps the live count.
  const no = await readGame({ key: 'steam:77', kind: 'steam', id: '77' }, { getJson: fakeNet({ GetNumberOfCurrentPlayers: { response: { result: 1, player_count: 5 } }, appdetails: new Error('429'), 'steamcharts.com': [] }).getJson, today: '2026-12-14' });
  assert.equal(no.released, null);
  assert.equal(no.now.players, 5);
});

test('--daily: the draft items\' games plus every earlier players.json game, today\'s other entries kept', () => {
  const draft = { day: '2026-12-15', items: [
    { id: 'slip', subject: 'DONT SLIP', game: { name: 'DONT SLIP', roblox: 128907779901494 } },
    { id: 'untangle', subject: 'Untangle', game: { name: 'Untangle the Internet', steam: 4242 } },
    { id: 'jup', section: 'trends', subject: 'Jupiter' },
  ] };
  const earlier = { games: [
    { key: 'steam:4704690', kind: 'steam', id: '4704690', name: 'Meccha Chameleon', ideas: ['m'] },
    { key: 'roblox:128907779901494', kind: 'roblox', id: '128907779901494', name: 'DONT SLIP', ideas: ['old'] },
  ] };
  const w = wantedDaily(draft, earlier);
  assert.deepEqual([...w.keys()].sort(), ['roblox:128907779901494', 'steam:4242', 'steam:4704690']);
  assert.equal(w.get('steam:4242').name, 'Untangle the Internet');
  assert.deepEqual(w.get('steam:4704690').ideas, ['m']);
  const merged = mergeToday({ games: [{ key: 'steam:1', now: { players: 3 } }, { key: 'steam:4242', now: { players: 1 } }] }, [{ key: 'steam:4242', now: { players: 9 } }]);
  assert.deepEqual(merged.map((g) => [g.key, g.now.players]), [['steam:4242', 9], ['steam:1', 3]]);
  // The weekly reader is unchanged.
  const wk = wantedWeekly({ sections: [{ ideas: [{ id: 'a', game: 'G', players: { steam: 5 } }, { id: 'b', game: 'G', players: { steam: 5 } }] }] });
  assert.deepEqual(wk.get('steam:5').ideas, ['a', 'b']);
});

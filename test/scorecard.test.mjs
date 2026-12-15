import { test } from 'node:test';
import assert from 'node:assert/strict';
import { followUps, scorecard } from '../lib/followup.mjs';

const est = (multiple, chance_above) => ({ multiple, lo: Number((multiple * 0.7).toFixed(2)), hi: Number((multiple * 1.4).toFixed(2)), chance_above });
const set = {
  week: '2026-11-02', summary: 'A week.',
  sections: [
    { id: 'ssundee', name: 'SSundee', ideas: [
      { id: 'egg', title: 'Whoever STEALS The Most Eggs Wins', game: 'Steal An Egg', priority: 'first', estimate: est(1.3, 0.8) },
      { id: 'doors', title: 'We Ran DOORS Backwards', game: 'DOORS', priority: 'more', estimate: est(1.2, 0.7) },
      { id: 'rivals', title: 'Worst Loadout Wins in RIVALS', game: 'RIVALS', priority: 'more', estimate: est(0.8, 0.3) },
      { id: 'young', title: 'Every Round Has One Rule', game: 'In This World', priority: 'more', estimate: est(1.1, 0.6) },
    ] },
    { id: 'all-out-games', kind: 'games', name: 'All Out games', ideas: [
      { id: 'ao-copy', title: 'Spot the Copy', video_title: 'One Of Us Is A MIMIC', game: 'All Out', priority: 'more', estimate: est(1.1, 0.6) },
      { id: 'ao-plain', title: 'No Video Title Yet', game: 'All Out', priority: 'more', estimate: est(1.1, 0.6) },
    ] },
  ],
};
// Twenty ordinary uploads at 1,000,000 views each make his normal.
const usual = Array.from({ length: 20 }, (_, k) => ({ channel_key: 'ssundee', video_id: `usual${String(k).padStart(6, '0')}`, title: `An ordinary upload number ${k}`, published: `2026-10-${String(k + 1).padStart(2, '0')}`, views: 1_000_000, read_at: '2026-12-02' }));
const up = (video_id, title, published, views) => ({ channel_key: 'ssundee', video_id, title, published, views, read_at: '2026-12-02' });
const uploads = [
  ...usual,
  up('egg00000001', 'Stealing EVERY Egg in Steal An Egg', '2026-11-05', 1_600_000),  // said 80%, did 1.6x: right
  up('doors000001', 'DOORS but everything is backwards', '2026-11-08', 700_000),      // said 70%, did 0.7x: wrong
  up('rivals00001', 'We tried the worst guns in RIVALS', '2026-11-10', 600_000),      // said 30%, did 0.6x: right
  up('young000001', 'In This World every round has one rule', '2026-11-25', 3_000_000), // 7 days old: not scored yet
  up('mimic000001', 'One Of Us Is A Mimic', '2026-11-12', 900_000),                   // the game idea's own video title
];

test('a video is scored only once it has been up for two weeks', () => {
  const s = scorecard([set], uploads, { today: '2026-12-02' });
  assert.ok(!s.rows.some((r) => r.idea_id === 'young'));
  assert.equal(s.waiting, 1);
});

test('the call is right when it said likely and it beat his normal, or said unlikely and it did not', () => {
  const s = scorecard([set], uploads, { today: '2026-12-02' });
  const by = Object.fromEntries(s.rows.map((r) => [r.idea_id, r]));
  assert.deepEqual([by.egg.actual, by.egg.hit, by.egg.in_range], [1.6, true, true]);
  assert.deepEqual([by.doors.actual, by.doors.hit], [0.7, false]);
  assert.deepEqual([by.rivals.actual, by.rivals.hit], [0.6, true]);
  assert.equal(by.egg.normal_views, 1_000_000);
});

test('a game idea is followed by a video with a close title, and only when a title was written', () => {
  const rows = followUps([set], uploads).filter((r) => r.section === 'all-out-games');
  assert.deepEqual(rows.map((r) => r.idea_id), ['ao-copy']);
  const s = scorecard([set], uploads, { today: '2026-12-02' });
  assert.equal(s.rows.find((r) => r.idea_id === 'ao-copy').hit, false, 'said 60%, did 0.9x');
});

test('the hit rate is the share of scored calls that were right', () => {
  const s = scorecard([set], uploads, { today: '2026-12-02' });
  assert.equal(s.n, 4);
  assert.equal(s.hits, 2);
  assert.equal(s.hit_rate, 0.5);
});

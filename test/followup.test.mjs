import { test } from 'node:test';
import assert from 'node:assert/strict';
import { followUps, uploadsFrom } from '../lib/followup.mjs';

const set = {
  week: '2026-11-30',
  sections: [
    { id: 'ssundee', ideas: [
      { id: 'egg', title: 'Whoever STEALS The Most Eggs Wins in Roblox', game: 'Steal An Egg', lead: { video_id: 'lead0000001' }, evidence: { level: 'good' }, model: { expected: 0.99 } },
      { id: 'au', title: '10 Player Among Us Hide and Seek', game: 'Among Us', lead: { video_id: 'hisown00001' }, evidence: { level: 'good' } },
    ] },
    { id: 'ssundee-plus', ideas: [{ id: 'rust', title: '4 Idiots vs Rust Wipe Day', game: 'Rust', lead: { video_id: 'lead0000002' } }] },
  ],
};
const up = (channel_key, video_id, title, published, views = 1000) => ({ channel_key, video_id, title, published, views, read_at: '2026-12-09' });

test('an upload on the same game after the set counts, with the estimate carried along', () => {
  const rows = followUps([set], [up('ssundee', 'new00000001', 'I Stole EVERY Egg in Steal An Egg', '2026-12-03')]);
  assert.equal(rows.length, 1);
  assert.deepEqual([rows[0].idea_id, rows[0].match, rows[0].expected, rows[0].level], ['egg', 'same game', 0.99, 'good']);
});

test('uploads from before the set, on the other channel, or that the idea was built on do not count', () => {
  const rows = followUps([set], [
    up('ssundee', 'old00000001', 'Steal An Egg but its cursed', '2026-11-20'),
    up('ssundee-plus', 'plus0000001', 'Steal An Egg with the boys', '2026-12-03'),
    up('ssundee', 'hisown00001', 'Among Us Poppy Playtime', '2026-12-02'),
  ]);
  assert.equal(rows.length, 0);
});

test('a close title counts even when the game is not named, and short game names need a whole word', () => {
  const rows = followUps([set], [
    up('ssundee', 'new00000002', 'Whoever Steals The Most Eggs WINS', '2026-12-04'),
    up('ssundee-plus', 'new00000003', 'We Got Trust Issues', '2026-12-04'),
    up('ssundee-plus', 'new00000004', 'Our First Night in Rust', '2026-12-05'),
  ]);
  assert.deepEqual(rows.map((r) => `${r.idea_id}:${r.video_id}:${r.match}`).sort(), ['egg:new00000002:close title', 'rust:new00000004:same game']);
});

test('uploadsFrom keeps the newest read of each video and ignores other pulls', () => {
  const rows = uploadsFrom([
    { file: 'ssundee-uploads.json', day: '2026-12-02', read_at: '2026-12-02', videos: [{ video_id: 'a', title: 'A', views: 10, published: '2026-12-01' }] },
    { file: 'ssundee-uploads.json', day: '2026-12-09', read_at: '2026-12-09', videos: [{ video_id: 'a', title: 'A', views: 50, published: '2026-12-01' }] },
    { file: 'ssundee-fortnite.json', day: '2026-12-02', videos: [{ video_id: 'b', title: 'B', views: 5 }] },
  ]);
  assert.deepEqual(rows, [{ channel_key: 'ssundee', video_id: 'a', title: 'A', views: 50, published: '2026-12-01', read_at: '2026-12-09' }]);
});

// How viral a topic is: what its videos get against their own channels' normal, not how many posted it.

import test from 'node:test';
import assert from 'node:assert/strict';
import { byVirality, viralityFor } from '../lib/virality.mjs';
import { topicReading } from '../lib/topics.mjs';
import { latchCard } from '../lib/render.mjs';

// Twelve channel pages of ten uploads each. On six of them two recent uploads are about the topic.
// `gain` is how far (in logs) a topic video sits above that channel's normal.
function model(gain) {
  const residuals = [];
  for (let c = 0; c < 12; c++) {
    for (let i = 0; i < 10; i++) {
      const on = c < 6 && i < 2;
      const wobble = ((c * 7 + i * 3) % 5 - 2) * 0.05;
      residuals.push({ kind: 'long', url: `https://example.test/c${c}`, handle: `c${c}`, name: `Channel ${c}`, id: `vid${c}x${i}`.padEnd(11, '0'), title: on ? `We played BLOOP HUNT ${i}` : `Something else ${i}`, views: Math.round(100000 * Math.exp((on ? gain : 0) + wobble)), age_days: on ? 5 + i : 20 + i * 9, resid: (on ? gain : 0) + wobble, panel: c < 3 ? 'found' : 'scan', sel: c < 3 ? ['bloop hunt roblox'] : null });
    }
  }
  return { residuals, market: { scan_day: '2026-12-01' } };
}

test('videos far above their channels\' normal read as viral, with a range, the breakouts and the biggest one', () => {
  const v = viralityFor(model(Math.log(4)), 'bloop hunt', { ownQueries: ['bloop hunt roblox'], reading: { views30: 9000000, views_prev30: 1000000, videos30: 40, million30: 3, median30: 120000 } });
  assert.equal(v.level, 'up');
  assert.ok(v.lift.lift > 3 && v.lift.lift < 5, `lift ${v.lift.lift}`);
  assert.ok(v.lift.lo > 1 && v.lift.lo <= v.lift.lift && v.lift.hi >= v.lift.lo, `range ${v.lift.lo} to ${v.lift.hi}`);
  assert.equal(v.lift.n, 12);
  assert.equal(v.lift.channels, 6);
  assert.equal(v.breakouts.videos, 12);
  assert.equal(v.breakouts.channels, 6);
  assert.match(v.top.url, /^https:\/\/www\.youtube\.com\/watch\?v=vid/);
  assert.ok(v.top.multiple >= 3);
  assert.equal(v.reach.growth, 9);
  // The check: the same test on the channels that were not found by searching for it.
  assert.equal(v.open.n, 6);
  assert.equal(v.open.channels, 3);
});

test('videos at their channels\' normal are not called viral, and too few videos is said plainly', () => {
  assert.equal(viralityFor(model(0), 'bloop hunt').level, 'level');
  assert.equal(viralityFor(model(Math.log(0.4)), 'bloop hunt').level, 'down');
  const none = viralityFor(model(1), 'nothing matches this');
  assert.equal(none.level, 'unread');
  assert.equal(none.lift.lift, undefined);
  assert.equal(none.top, null);
});

test('the order: clearly above normal first, the bigger wave leading inside each group', () => {
  const v = (level, views30, lo = 1.2) => ({ level, lift: { lo }, reach: { views30 } });
  const list = [v('level', 90e6), v('up', 2e6, 2.5), v('unread', 50e6), v('up', 40e6, 1.1), v('down', 99e6)];
  list.sort(byVirality);
  assert.deepEqual(list.map((i) => `${i.level}:${i.reach.views30 / 1e6}`), ['up:40', 'up:2', 'level:90', 'unread:50', 'down:99']);
});

test('a topic\'s reading counts the videos past a million and the middle video of the month', () => {
  const row = (id, views, age_lo) => ({ video_id: id.padEnd(11, '0'), title: 'Bloop hunt', views, age_lo, channel: id, channel_id: id });
  const r = topicReading([row('a', 3000000, 3), row('b', 1200000, 10), row('c', 40000, 12), row('d', 900, 20), row('e', 5000000, 45)], { match: 'bloop' });
  assert.equal(r.million30, 2);
  assert.equal(r.median30, 1200000);
  assert.equal(r.views30, 4240900);
});

test('the card leads with the virality: the lift as the big number, then views, breakouts and the chance', () => {
  const games = { id: 'all-out-games', kind: 'games', name: 'All Out games', title: 'Games', ideas: [] };
  const set = { week: '2026-11-30', sections: [games], model: { market: {}, fit: {}, outliers: {} } };
  const reading = { videos: 3, videos30: 3, channels30: 3, views30: 9000000, views_prev30: 1000000, long: { videos: 3, channels: 3, views30: 9000000, views_prev30: 1000000 }, shorts: { videos: 0, channels: 0, views30: 0, views_prev30: 0 }, staying: 'rising', thumbs: [] };
  const virality = { window_days: 30, level: 'up', lift: { n: 40, channels: 22, lift: 2.4, lo: 1.8, hi: 3.1, p: 0.001, share_above: 0.8 }, open: { n: 12, channels: 9, lift: 1.5, lo: 1.1, hi: 2 }, breakouts: { at: 3, videos: 14, channels: 9, of: 40 }, top: { video_id: 'topvideo001', title: 'BLOOP HUNT goes wrong', channel: 'Someone', views: 2600000, multiple: 21, url: 'https://www.youtube.com/watch?v=topvideo001' }, reach: { views30: 9000000, views_prev30: 1000000, videos30: 40, million30: 3, median30: 120000, growth: 9 } };
  const html = latchCard({ id: 'ao-bloop', title: 'Catch the Bloop', video_title: 'I Caught The BLOOP!', pitch: 'Fish deeper.', thumbnail: 'x', priority: 'more', beats: [], why_now: 'x', evidence: { level: 'some' }, backing: [], topic: { name: 'The Bloop', source: 'roblox', alternatives: [], seen: [], grade: 'strong', why: '22 channels posted it in the last 30 days', asked: [], reading }, virality, latch_big: { value: '2.4x', label: "what a video on it gets against its own channel's normal", tone: 'up' }, chance: { value: '62%', text: '62% chance his first video on it beats his normal', detail: '1.1x expected', tone: 'up' } }, games, set);
  assert.match(html, /<b>2\.4x<\/b>/);
  assert.ok(html.indexOf('9M views in 30 days, 1M the 30 before') < html.indexOf('Strong proof'), 'views come before the post count');
  assert.match(html, /3 videos past 1M views/);
  assert.match(html, /14 videos at 3x their channel's normal or more/);
  assert.match(html, /62% chance his first video on it beats his normal/);
  assert.ok(!html.includes('Rising now'), 'the views chip already says it is rising');
  assert.match(html, /How viral\.<\/b> A video on it gets <b>2\.4x<\/b> its own channel's normal \(likely 1\.8x to 3\.1x\): 40 uploads of the last 30 days on 22 channels, 80% of them above/);
  assert.match(html, /href="https:\/\/www\.youtube\.com\/watch\?v=topvideo001"[^>]*>BLOOP HUNT goes wrong<\/a> \(Someone\), 2\.6M views, 21x that channel's normal/);
  assert.match(html, /not found by searching for it: 1\.5x on 12 videos/);
  assert.ok(!/NaN|undefined/.test(html));
});

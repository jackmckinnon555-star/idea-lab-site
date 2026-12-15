import test from 'node:test';
import assert from 'node:assert/strict';
import { AHEAD_DAYS, aheadOf, gradeTopic, topicReading } from '../lib/topics.mjs';

let id = 0;
const vid = (title, views, age, extra = {}) => ({ video_id: `v${String(++id).padStart(10, '0')}`, title, views, age_lo: age, age_hi: age + 6, duration_sec: 900, channel: `c${extra.ch ?? id}`, channel_id: `UC${extra.ch ?? id}`, ...extra });

test('a topic is counted from on-topic videos only, long and Shorts apart', () => {
  const rows = [
    vid('I caught the BLOOP', 500000, 5, { ch: 1 }),
    vid('Bloop vs Megalodon', 200000, 12, { ch: 2 }),
    vid('bloop #shorts', 900000, 3, { ch: 3, duration_sec: 45 }),
    vid('The bloop in 2 minutes', 30000, 20, { ch: 4, duration_sec: 180 }),
    vid('Minecraft but lava rises', 9000000, 4, { ch: 5 }),
    vid('Bloop found again', 100000, 40, { ch: 1 }),
    vid('tiny bloop video', 500, 2, { ch: 6 }),
  ];
  const r = topicReading(rows, { match: 'bloop' });
  assert.equal(r.videos, 6);
  assert.equal(r.long.videos, 3);
  assert.equal(r.shorts.videos, 2);
  assert.equal(r.videos30, 5);
  // The 500-view video is on topic but too small to count as a channel posting it.
  assert.equal(r.channels30, 4);
  assert.equal(r.views30, 500000 + 200000 + 900000 + 30000 + 500);
  assert.equal(r.views_prev30, 100000);
  assert.equal(r.staying, 'rising');
  assert.deepEqual(r.thumbs.map((t) => t.views), [900000, 500000, 200000]);
});

test('the same video found by two questions counts once', () => {
  const a = vid('Bloop', 50000, 3);
  assert.equal(topicReading([a, { ...a }], { match: 'bloop' }).videos, 1);
});

test('a topic posted in old and new quarters keeps coming back; one that only just started is rising', () => {
  const steady = [];
  for (const age of [10, 20, 100, 110, 200, 210, 300, 310]) steady.push(vid('sea monster hunt', 80000, age));
  const s = topicReading(steady, { match: 'sea monster' });
  assert.equal(s.staying, 'recurring');
  const both = [...steady, vid('sea monster returns', 900000, 2), vid('sea monster again', 900000, 4)];
  assert.equal(topicReading(both, { match: 'sea monster' }).staying, 'both');
  const fresh = [vid('new thing', 400000, 2), vid('new thing 2', 300000, 5), vid('new thing 3', 200000, 9)];
  assert.equal(topicReading(fresh, { match: 'new thing' }).staying, 'rising');
});

test('a topic with no videos at all reads as zeros, with no thumbnails', () => {
  const r = topicReading([], { match: 'nothing' });
  assert.equal(r.videos, 0);
  assert.equal(r.channels30, 0);
  assert.equal(r.old_share, null);
  assert.equal(r.staying, 'unknown');
  assert.deepEqual(r.thumbs, []);
  assert.ok(!JSON.stringify(r).includes('NaN'));
});

test('the grade is a fixed rule on how many channels posted it', () => {
  assert.equal(gradeTopic({ channels30: 6, videos30: 9, videos: 20 }).grade, 'strong');
  assert.equal(gradeTopic({ channels30: 2, videos30: 2, videos: 2 }).grade, 'some');
  assert.equal(gradeTopic({ channels30: 1, videos30: 1, videos: 1 }).grade, 'thin');
  assert.equal(gradeTopic({ channels30: 0, videos30: 0, videos: 0 }, { seen: [{ text: 'Top of the charts this week', source: 'https://example.test/chart' }] }).grade, 'unicorn');
  assert.equal(gradeTopic({ channels30: 0, videos30: 0, videos: 0 }, { date: { on: '2026-12-19', what: 'Film opens', source: 'https://example.test/film' } }).grade, 'unicorn');
  // A sighting with no link is not a sighting.
  assert.equal(gradeTopic({ channels30: 0, videos30: 0, videos: 0 }, { seen: [{ text: 'I heard it is big' }] }).grade, 'thin');
});

test('a linked date still to come is read as ahead of its date, a passed or far-off one is not', () => {
  const date = { on: '2026-12-16', what: 'Season three opens', source: 'https://example.test/season' };
  assert.deepEqual(aheadOf(date, '2026-12-02'), { on: '2026-12-16', what: 'Season three opens', source: 'https://example.test/season', days: 14 });
  assert.equal(aheadOf(date, '2026-12-16').days, 0);
  assert.equal(aheadOf(date, '2026-12-17'), null);             // the day has passed: the usual rule applies again
  assert.equal(aheadOf(date, '2026-09-01'), null);             // more than AHEAD_DAYS off: too early to build for
  assert.equal(aheadOf({ on: '2026-12-16', what: 'No link' }, '2026-12-02'), null);
  assert.equal(aheadOf(null, '2026-12-02'), null);
  assert.equal(AHEAD_DAYS, 60);
});

test('the pictures shown for a topic skip a video the house rule would not show, but it is still counted', () => {
  const rows = [
    vid('Demon Hunters Squishy Dumplings', 9000000, 4, { ch: 71 }),
    vid('I bought 10,000 squishies', 3000000, 6, { ch: 72 }),
    vid('Sneaking into a squishy factory', 2000000, 9, { ch: 73 }),
  ];
  const r = topicReading(rows, { match: 'squish', hide: (title) => /demon/i.test(title) });
  assert.equal(r.videos30, 3);
  assert.equal(r.channels30, 3);
  assert.deepEqual(r.thumbs.map((t) => t.title), ['I bought 10,000 squishies', 'Sneaking into a squishy factory']);
});

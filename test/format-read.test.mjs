import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatRead, latestTabs, searchFound } from '../lib/format-read.mjs';

// A channel's Shorts tab: `other` ordinary Shorts at about `base` views, and `hits` ladder Shorts at `hitViews`.
const tab = (channel, { base = 100000, other = 20, hits = 2, hitViews = 300000, id = channel } = {}) => ({
  channel_id: id,
  channel,
  shorts: [
    ...Array.from({ length: other }, (_, n) => ({ video_id: `${channel}-o${n}`, title: `Cooking clip ${n}`, views_shown: Math.round(base * (0.6 + (n % 5) * 0.2)) })),
    ...Array.from({ length: hits }, (_, n) => ({ video_id: `${channel}-h${n}`, title: `1% vs 1000% Thing ${n}`, views_shown: Math.round(hitViews * (0.8 + n * 0.2)) })),
  ],
});
const LADDER = '\\b\\d+\\s?%\\s*vs\\.?\\s*\\d[\\d,]*\\s?%';

test('a format that runs well above each channel\'s other Shorts reads as a likely winner', () => {
  const r = formatRead(LADDER, [tab('a'), tab('b'), tab('c'), tab('d')]);
  assert.equal(r.enough, true);
  assert.equal(r.n, 8);
  assert.equal(r.channels, 4);
  assert.ok(r.lift > 1.5, `lift ${r.lift}`);
  assert.ok(r.chance_above > 0.9, `chance ${r.chance_above}`);
  assert.ok(r.lo <= r.lift && r.lift <= r.hi);
});

test('a format that runs below its channels\' normal reads as unlikely to beat it', () => {
  const r = formatRead(LADDER, ['a', 'b', 'c', 'd'].map((c) => tab(c, { hitViews: 30000 })));
  assert.equal(r.enough, true);
  assert.ok(r.lift < 1, `lift ${r.lift}`);
  assert.ok(r.chance_above < 0.1, `chance ${r.chance_above}`);
});

test('too few Shorts or channels gives no read', () => {
  const two = formatRead(LADDER, [tab('a', { hits: 3 }), tab('b', { hits: 3 })]);
  assert.equal(two.enough, false);
  assert.equal(two.chance_above, null);
  assert.equal(two.channels, 2);
  const four = formatRead(LADDER, [tab('a', { hits: 1 }), tab('b', { hits: 1 }), tab('c', { hits: 1 }), tab('d', { hits: 1 })]);
  assert.equal(four.enough, false, 'four Shorts are not enough');
  // A channel with too few Shorts to know its normal does not count.
  const thin = formatRead(LADDER, [tab('a'), tab('b'), tab('c', { other: 3 })]);
  assert.equal(thin.channels, 2);
});

test('the Shorts a search found are left out, so a read is not built on the hits that led us there', () => {
  const tabs = [tab('a'), tab('b'), tab('c'), tab('d')];
  const all = formatRead(LADDER, tabs);
  const left = formatRead(LADDER, tabs, { exclude: new Set(['a-h1', 'b-h1', 'c-h1', 'd-h1']) });
  assert.equal(all.n, 8);
  assert.equal(left.n, 4);
  assert.equal(left.enough, false, 'four left: not enough');
});

test('the newest read of each channel\'s tab is the one used', () => {
  const pulls = [
    { file: 'short-tabs.json', read_at: '2026-12-01', channels: [{ ...tab('a'), read_at: '2026-12-01' }] },
    { file: 'short-tabs.json', read_at: '2026-12-07', channels: [{ ...tab('a', { hits: 3 }), read_at: '2026-12-07' }, { ...tab('b'), read_at: '2026-12-07' }] },
    { file: 'shorts.json', videos: [] },
  ];
  const tabs = latestTabs(pulls);
  assert.equal(tabs.length, 2);
  assert.equal(tabs.find((t) => t.channel_id === 'a').shorts.length, 23);
});

test('every Short a Shorts search listed or opened counts as found by a search', () => {
  const found = searchFound([
    { file: 'shorts.json', asks: [{ rows: [{ video_id: 'x1' }, { video_id: 'x2' }] }], videos: [{ video_id: 'x3' }] },
    { file: 'searches.json', searches: [{ results: [{ video_id: 'y' }] }] },
  ]);
  assert.deepEqual([...found].sort(), ['x1', 'x2', 'x3']);
});

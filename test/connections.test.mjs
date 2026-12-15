// What an idea's viral thing connects to, counted from what we already hold.

import test from 'node:test';
import assert from 'node:assert/strict';
import { connectionsFor } from '../lib/connections.mjs';
import { watchlistHits } from '../lib/radar.mjs';

const v = (id, title, views, age_days) => ({ id, title, views, age_days });
const pages = [
  { channel_id: 'c1', name: 'One', videos: [v('a1', 'ROBLOX STOP THE TSUNAMI..', 900000, 3), v('a2', 'Stop the Tsunami again', 100, 4)] },
  { channel_id: 'c2', name: 'Two', videos: [v('b1', 'Stop The Tsunami in Roblox!', 400000, 40)] },
  { channel_id: 'c3', name: 'Three', videos: [v('d1', 'Minecraft but lava rises', 250000, 12)] },
];

test('how many watchlist channels posted a named thing lately, with the best video', () => {
  const hit = watchlistHits(pages, /stop the tsunami/i);
  assert.deepEqual([hit.channels, hit.videos, hit.views, hit.of], [1, 2, 900100, 3]); // the 40-day-old one is too old
  assert.equal(hit.top.title, 'ROBLOX STOP THE TSUNAMI..');
  assert.match(hit.top.url, /watch\?v=a1$/);
  const none = watchlistHits(pages, /nothing like it/i);
  assert.deepEqual([none.channels, none.videos, none.top], [0, 0, null]);
});

test('an idea is tied to his own record, the channels we watch and the Roblox charts', () => {
  const backing = [
    { label: 'Flood and tsunami videos', topic: true, his: { n: 12, enough: true, lift: 1.3 } },
    { label: 'A hook', his: { n: 99, enough: true, lift: 2 } },
  ];
  const catalog = [{ id: 'h1', title: 'We Survived a TSUNAMI in Minecraft', views: 3000000 }, { id: 'h2', title: 'Stop The Tsunami but worse', views: 5000000 }, { id: 'h3', title: 'Among Us', views: 9000000 }];
  const charts = { read_at: '2026-12-02', games: [
    { name: '[UPD] Stop the Tsunami 🌊', playing: 45000, age_days: 20, page: 'https://www.roblox.com/games/1' },
    { name: 'Adopt Me!', playing: 500000, age_days: 3400, page: 'https://www.roblox.com/games/2' },
  ] };
  const c = connectionsFor({ pattern: 'stop (the|a) tsunami', backing, catalog, radar: { read_at: '2026-12-03', pages }, charts });
  assert.deepEqual(c.his.kind, { label: 'Flood and tsunami videos', n: 12, lift: 1.3 });
  assert.equal(c.his.named, 1);
  assert.deepEqual([c.his.best.title, c.his.best.views], ['Stop The Tsunami but worse', 5000000]);
  assert.match(c.his.best.url, /watch\?v=h2$/);
  assert.deepEqual([c.watchlist.channels, c.watchlist.of, c.watchlist.read_at], [1, 3, '2026-12-03']);
  assert.deepEqual(c.roblox.map((g) => [g.name, g.playing, g.age_days, g.read_at]), [['Stop the Tsunami', 45000, 20, '2026-12-02']]);
  // Too few of his videos to read: the count is given, the lift is not.
  const thin = connectionsFor({ pattern: 'zzz', backing: [{ label: 'New thing', topic: true, his: { n: 1, enough: false, lift: 4 } }], catalog, radar: null, charts: null });
  assert.deepEqual(thin.his.kind, { label: 'New thing', n: 1, lift: null });
  assert.equal(thin.watchlist, null);
  assert.deepEqual(thin.roblox, []);
  // A pattern that cannot be read is no pattern: nothing is matched, nothing throws.
  assert.equal(connectionsFor({ pattern: '(', backing: [], catalog }).his.named, 0);
});

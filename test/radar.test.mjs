import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chartNewcomers, feedStandouts, radarList, sharedTopics, watchlistDraft, wikiMovers, keepPopCulture, wikiKinds } from '../lib/radar.mjs';

test('a thing several watchlist channels all posted on lately is a shared topic; one channel repeating itself is not', () => {
  const v = (id, title, views, age_days) => ({ id, title, views, age_days });
  const pages = [
    { channel_id: 'c1', name: 'One', videos: [v('a1', 'ROBLOX STOP THE TSUNAMI..', 900000, 3), v('a2', 'Roblox but I am tiny', 100000, 5), v('a9', 'My Singing Cactus Part 1', 5000, 2), v('a8', 'My Singing Cactus Part 2', 5000, 1)] },
    { channel_id: 'c2', name: 'Two', videos: [v('b1', 'Stop The Tsunami in Roblox!', 400000, 9), v('b2', 'Minecraft but lava rises', 100000, 4)] },
    { channel_id: 'c3', name: 'Three', videos: [v('d1', 'We Played STOP THE TSUNAMI (insane)', 250000, 12), v('d2', 'Stop the Tsunami is back', 80000, 70), v('d3', 'Roblox obby', 9000, 2)] },
  ];
  const out = sharedTopics(pages, { minChannels: 3 });
  assert.deepEqual(out.map((t) => t.phrase), ['stop the tsunami']);
  assert.deepEqual([out[0].channels, out[0].videos, out[0].views], [3, 3, 1550000]);
  assert.equal(out[0].examples[0].title, 'ROBLOX STOP THE TSUNAMI..');
  assert.match(out[0].examples[0].url, /^https:\/\/www\.youtube\.com\/watch\?v=a1$/);
  assert.deepEqual(sharedTopics(pages, { minChannels: 2 }).map((t) => t.phrase), ['stop the tsunami']);
});

const game = (place, name, playing, age_days) => ({ place, name, playing, age_days, page: `https://www.roblox.com/games/${place}` });

test('a game new to the charts since the last read is a candidate', () => {
  const before = { read_at: '2026-12-01', games: [game(1, 'Old Favourite', 400000, 3000)] };
  const now = { read_at: '2026-12-02', games: [game(1, 'Old Favourite', 410000, 3001), game(2, 'Brand New Thing', 30000, 400)] };
  const out = chartNewcomers(now, before);
  assert.deepEqual(out.map((g) => g.name), ['Brand New Thing']);
  assert.equal(out[0].new_to_charts, true);
  assert.match(out[0].why, /new to the charts since 2026-12-01/);
});

test('a young game that is already full counts with only one read, an old one does not, a small one does not', () => {
  const now = { read_at: '2026-12-02', games: [game(1, 'Old Favourite', 400000, 3000), game(3, 'Three Weeks Old', 60000, 21), game(4, 'Tiny New Game', 900, 5)] };
  assert.deepEqual(chartNewcomers(now, null).map((g) => g.name), ['Three Weeks Old']);
});

test('a game already on the set is not repeated', () => {
  const now = { read_at: '2026-12-02', games: [game(3, 'Three Weeks Old', 60000, 21), game(5, 'Also New', 20000, 10)] };
  assert.deepEqual(chartNewcomers(now, null, { known: new Set(['3']) }).map((g) => g.name), ['Also New']);
});

test('wiki movers: a jump counts, a steady page and the front page do not, and a page new to the list is "at least"', () => {
  const earlier = [{ article: 'Main_Page', views: 5000000 }, { article: 'Steady_Thing', views: 90000 }, { article: 'Some_Film', views: 40000 }, { article: 'Last_Place', views: 20000 }];
  const top = [{ article: 'Main_Page', views: 5100000 }, { article: 'Steady_Thing', views: 95000 }, { article: 'Some_Film', views: 400000 }, { article: 'Out_Of_Nowhere', views: 120000 }, { article: 'Special:Search', views: 900000 }];
  const out = wikiMovers(top, earlier);
  assert.deepEqual(out.map((a) => a.article), ['Some_Film', 'Out_Of_Nowhere']);
  assert.equal(out[0].ratio, 10);
  assert.deepEqual([out[1].at_least, out[1].ratio], [true, 6]);
});

test('a watchlist upload well above the channel\'s other recent uploads stands out', () => {
  const videos = [{ id: 'new', title: 'The New Thing', views: 900000, age_days: 3 }, ...[300000, 280000, 350000, 320000, 310000].map((views, k) => ({ id: `old${k}`, title: `Older ${k}`, views, age_days: 10 + k * 4 }))];
  const out = feedStandouts([{ channel_id: 'UCx', name: 'A Channel', videos }, { channel_id: 'UCy', name: 'Too Few', videos: videos.slice(0, 3) }]);
  assert.deepEqual(out.map((v) => v.video_id), ['new']);
  assert.equal(out[0].ratio, 2.9);
});

test('the watchlist draft keeps channels seen on two or more topics this month', () => {
  const row = (channel_id, channel, video_id, views, age_lo = 5) => ({ channel_id, channel, video_id, views, age_lo });
  const searches = [
    { query: 'topic one', results: [row('UCa', 'Leader', 'v1', 500000), row('UCb', 'One Hit', 'v2', 900000)], shorts: [] },
    { query: 'topic two', results: [row('UCa', 'Leader', 'v3', 300000), row('UCc', 'Old Video', 'v4', 800000, 200)], shorts: [row('UCd', 'Small', 'v5', 500)] },
    { query: 'topic three', results: [row('UCa', 'Leader', 'v1', 500000)], shorts: [] },
  ];
  const out = watchlistDraft(searches);
  assert.deepEqual(out.map((c) => c.name), ['Leader']);
  assert.deepEqual([out[0].topics, out[0].videos, out[0].views], [3, 2, 800000]);
});

test('the list names where every candidate was seen', () => {
  const list = radarList({ roblox: chartNewcomers({ read_at: '2026-12-02', games: [game(3, 'Three Weeks Old', 60000, 21)] }), wiki: [{ name: 'Some Film', views: 400000, ratio: 10, at_least: false, url: 'https://en.wikipedia.org/wiki/Some_Film' }] });
  assert.equal(list.length, 2);
  assert.ok(list.every((c) => c.signals.every((s) => /^https:\/\//.test(s.url) && s.what)));
});

test('a Wikipedia mover is sorted by what Wikidata says it is: people out, films, shows and games named', () => {
  const claim = (...ids) => ({ claims: { P31: ids.map((id) => ({ mainsnak: { datavalue: { value: { id } } } })) } });
  const entities = {
    Q1: { ...claim('Q5'), sitelinks: { enwiki: { title: 'Michael Caine' } } },
    Q2: { ...claim('Q11424'), sitelinks: { enwiki: { title: 'Voltron (film)' } } },
    Q3: { ...claim('Q5398426'), sitelinks: { enwiki: { title: 'Beast Games' } } },
    Q4: { ...claim('Q7889'), sitelinks: { enwiki: { title: 'Star Wars: Starfighter' } } },
    Q5x: { ...claim('Q4830453'), sitelinks: { enwiki: { title: 'Some Company' } } },
    '-1': { missing: '' },
  };
  const kinds = wikiKinds(entities);
  assert.equal(kinds.get('Michael_Caine'), 'person');
  assert.equal(kinds.get('Voltron_(film)'), 'film');
  assert.equal(kinds.get('Beast_Games'), 'show');
  assert.equal(kinds.get('Star_Wars:_Starfighter'), 'game');
  assert.equal(kinds.get('Some_Company'), 'other');
  const movers = [{ article: 'Michael_Caine', name: 'Michael Caine' }, { article: 'Voltron_(film)', name: 'Voltron (film)' }, { article: 'Unknown_Page', name: 'Unknown Page' }];
  assert.deepEqual(keepPopCulture(movers, kinds).map((a) => [a.article, a.kind]), [['Voltron_(film)', 'film'], ['Unknown_Page', null]]);
});

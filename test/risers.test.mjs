import { test } from 'node:test';
import assert from 'node:assert/strict';
import { risers, tide, tagChanged, videosNaming, gameDetails, withServerSizes, TIDE_MARGIN, RISE_MIN_PLAYING, LINES, YOUNG_DAYS, YOUNG_MIN_PLAYING, MIN_SERVER } from '../lib/risers.mjs';

test('the chart pull keeps what Roblox already sends about a game: dates, visits, server size, its maker and the top of its page', () => {
  const sent = { id: 9, rootPlaceId: 90, name: 'Hideout', description: `Build a base with friends!\n\n🎄 WINTER EVENT: 12 Dec\n${'x'.repeat(900)}`, creator: { id: 77, name: 'Tiny Studio', type: 'Group', hasVerifiedBadge: true }, playing: 5360, visits: 1200000, maxPlayers: 12, created: '2026-11-04T10:00:00.000Z', updated: '2026-12-04T08:00:00.000Z' };
  const kept = gameDetails(sent);
  assert.deepEqual({ ...kept, about: null }, { created: '2026-11-04', updated: '2026-12-04', visits: 1200000, playing: 5360, max_players: 12, creator: { name: 'Tiny Studio', type: 'Group', id: 77 }, about: null });
  assert.ok(kept.about.startsWith('Build a base with friends! 🎄 WINTER EVENT: 12 Dec x'));
  assert.equal(kept.about.length, 600);
  // a person's game keeps the name the page shows and nothing else about them
  assert.deepEqual(gameDetails({ creator: { id: 5, name: 'someone', type: 'User' } }).creator, { name: 'someone', type: 'User' });
  // what is missing stays missing
  assert.deepEqual(gameDetails({}), { created: null, updated: null, visits: null, playing: null, max_players: null, creator: null, about: null });
});

const g = (universe, name, playing, extra = {}) => ({ universe, place: universe * 10, name, playing, maturity: 'minimal', age_days: 900, ranks: { 'top-playing-now': universe }, page: `https://www.roblox.com/games/${universe * 10}`, ...extra });
const read = (day, games) => ({ day, games });
// Twelve steady games that rise 16% a day: the tide every riser has to beat.
const steady = (mult) => Array.from({ length: 12 }, (_, k) => g(100 + k, `Steady ${k}`, Math.round((20000 + k * 1000) * mult)));
const day2 = read('2026-12-02', [...steady(1), g(1, 'Hideout', 2000, { age_days: 28 }), g(3, 'Young Full', 9000, { age_days: 38 }), g(4, 'Backseat Offroad', 8000), g(5, 'Too Grown Up', 3000), g(6, 'Old Favourite', 3000), g(7, 'One Seat', 3000), g(8, 'Tiny', 300)]);
const day3 = read('2026-12-03', [...steady(1.16), g(1, 'Hideout', 3300, { age_days: 29 }), g(3, 'Young Full', 12000, { age_days: 39 }), g(4, 'Backseat Offroad', 9280), g(5, 'Too Grown Up', 4000), g(6, 'Old Favourite', 4000), g(7, 'One Seat', 4000), g(8, 'Tiny', 400)]);
const day4 = read('2026-12-04', [
  ...steady(1.16 * 1.16),
  g(1, '[🚂] Hideout', 5360, { age_days: 30 }),
  g(2, 'Draw My Avatar', 9185, { age_days: 10 }),
  g(3, 'Young Full', 13920, { age_days: 40 }),
  g(4, '[UPD] Backseat Offroad', 10765),
  g(5, 'Too Grown Up', 9000, { maturity: 'moderate' }),
  g(6, 'Old Favourite', 9000),
  g(7, 'One Seat', 9000, { max_players: 1 }),
  g(8, 'Tiny', 900),
  g(9, 'Demon Tower Rush', 30000, { age_days: 12 }),
]);
const status = (game) => (game.name === 'Old Favourite' ? { status: 'posted', why: '3 of his titles name it', his: null, loose: 0 } : { status: 'open', why: 'open', his: null, loose: 0 });

test('the tide is the middle day-on-day change of the games on both reads', () => {
  const t = tide(day4, day3);
  assert.equal(t.games, 19);
  assert.ok(Math.abs(t.change - 0.16) < 0.001, String(t.change));
  assert.equal(tide(day4, null), null);
});

test('a tag counts as changed when the name gains one or swaps it, not when a day counter ticks', () => {
  assert.equal(tagChanged('Backseat Offroad', '[UPD] Backseat Offroad'), true);
  assert.equal(tagChanged('[UPD 11] Anime X', '[UPD 12] Anime X'), true);
  assert.equal(tagChanged('[DAY 3] Adopt Me!', '[DAY 4 🎁] Adopt Me!'), false);
  assert.equal(tagChanged('[UPD] Anime X', 'Anime X'), false); // losing a tag is not an update
  assert.equal(tagChanged('[UPD] Anime X', '[🎄UPD] Anime X'), false); // the same words with a new emoji
});

test('the list: open games that are new to the charts, beating the tide, across a line and holding, young and full, or freshly updated', () => {
  const out = risers({ reads: [day2, day3, day4], status });
  assert.deepEqual([out.day, out.before], ['2026-12-04', '2026-12-03']);
  assert.ok(Math.abs(out.tide.change - 0.16) < 0.001);
  assert.deepEqual(out.rows.map((r) => [r.name, r.rules]), [
    ['Young Full', ['crossed', 'young']],
    ['[🚂] Hideout', ['rising']],
    ['[UPD] Backseat Offroad', ['tag']],
    ['Draw My Avatar', ['new']],
  ]);
  const [young, hideout, backseat, draw] = out.rows;
  // Hideout: up 62% in a day, 46 points more than the chart
  assert.equal(hideout.playing, 5360);
  assert.ok(Math.abs(hideout.change - 0.624) < 0.001 && Math.abs(hideout.against_tide - 0.464) < 0.002);
  assert.match(hideout.why[0], /^up 62% in a day, 46 points more than the chart$/);
  assert.equal(hideout.key, 'hideout');
  assert.equal(hideout.page, 'https://www.roblox.com/games/10');
  // Young Full: under 10,000 two reads ago, over it on both reads since
  assert.match(young.why.join(' | '), /crossed 10,000 and held it on the next read \| 40 days old with 13,920 playing/);
  assert.equal(young.line, 10000);
  // an update tag
  assert.equal(backseat.tag, 'upd');
  assert.match(backseat.why[0], /its name gained the tag "upd"/);
  // new to every saved chart
  assert.deepEqual([draw.change, draw.against_tide], [null, null]);
  assert.match(draw.why[0], /new to the saved charts/);
  // what was left out, and why, is counted
  // (a young, full game on a theme the house rules exclude is one of them)
  assert.deepEqual(out.counts, { on_chart: 21, open: 17, posted: 1, in_the_set: 0, passed: 0, label: 1, small_server: 1, theme: 1, flagged: 4 });
});

test('a chart read that does not say how many a server holds takes the size from a saved list, and a size the read carries wins', () => {
  const sizes = [{ universe_id: 6, max_players: 1 }, { universe_id: 7, max_players: 30 }, { universe_id: 2, max_players: null }, { max_players: 9 }];
  const filled = withServerSizes(day4.games, sizes);
  assert.equal(filled.filled, 1);
  assert.equal(filled.games.find((x) => x.name === 'Old Favourite').max_players, 1);
  assert.equal(filled.games.find((x) => x.name === 'One Seat').max_players, 1); // the read said 1; the list's 30 does not replace it
  assert.equal(filled.games.find((x) => x.name === 'Draw My Avatar').max_players, undefined);
  assert.equal(day4.games.find((x) => x.name === 'Old Favourite').max_players, undefined); // the read itself is not changed
  assert.deepEqual(withServerSizes(day4.games, null), { games: day4.games, filled: 0 });
});

test('games left out because a server holds fewer than four are named, biggest first, so the reader can overrule', () => {
  const out = risers({ reads: [day2, day3, { day: day4.day, games: withServerSizes(day4.games, [{ universe_id: 9, max_players: 2 }, { universe_id: 8, max_players: 3 }]).games }], status });
  assert.deepEqual(out.small, [{ name: 'Demon Tower Rush', playing: 30000, max_players: 2 }, { name: 'One Seat', playing: 9000, max_players: 1 }, { name: 'Tiny', playing: 900, max_players: 3 }]);
  assert.equal(out.counts.small_server, 3);
  assert.deepEqual(risers({ reads: [], status }).small, []);
});

test('the numbers the rules use are written down in one place', () => {
  assert.deepEqual([TIDE_MARGIN, RISE_MIN_PLAYING, LINES, YOUNG_DAYS, YOUNG_MIN_PLAYING, MIN_SERVER], [0.25, 5000, [10000, 25000, 50000], 60, 10000, 4]);
});

test('with fewer saved reads, the rules that need them say so and do not fire', () => {
  const two = risers({ reads: [day3, day4], status });
  assert.deepEqual(two.rows.find((r) => r.name === 'Young Full').rules, ['young']);
  assert.ok(two.notes.some((n) => /crossed a line and held/.test(n) && /three reads/.test(n)));
  const one = risers({ reads: [day4], status });
  assert.deepEqual(one.rows.map((r) => r.name), ['Young Full']);
  assert.ok(one.notes.some((n) => /only one saved chart/.test(n)));
  assert.equal(one.tide, null);
  assert.deepEqual(risers({ reads: [], status }).rows, []);
});

test('each row says how many videos in the panel name the game, on how many channels and at what lift', () => {
  const v = (id, title, channel, views, age_days, resid, kind = 'long') => ({ id, title, name: channel, handle: `@${channel}`, kind, views, age_days, resid });
  const panel = [
    v('p1', 'Roblox Hideout is the BEST new game', 'One', 500000, 3, Math.log(3)),
    v('p2', 'We broke HIDEOUT in Roblox', 'Two', 200000, 6, Math.log(2)),
    v('p3', 'ROBLOX HIDEOUT with friends', 'Two', 90000, 8, Math.log(1)),
    v('p4', 'My secret hideout in Minecraft', 'Three', 900000, 2, Math.log(5)),   // the word, not the game
    v('p5', 'Roblox Hideout (old)', 'Four', 800000, 45, Math.log(4)),              // too old
    v('p6', 'Roblox Hideout #shorts', 'Five', 800000, 2, Math.log(4), 'shorts'),   // a Short
    v('p7', 'Draw My Avatar and guess who', 'One', 100000, 4, Math.log(1.5)),
  ];
  const maybe = { id: 'p4', title: 'My secret hideout in Minecraft', channel: 'Three', views: 900000 };
  assert.deepEqual(videosNaming(panel, '[🚂] Hideout'), { videos: 3, channels: 2, lift: 2, best: { id: 'p1', title: 'Roblox Hideout is the BEST new game', channel: 'One', views: 500000 }, loose: 1, maybe });
  assert.deepEqual(videosNaming(panel, 'Draw My Avatar'), { videos: 1, channels: 1, lift: 1.5, best: { id: 'p7', title: 'Draw My Avatar and guess who', channel: 'One', views: 100000 }, loose: 0, maybe: null });
  assert.equal(videosNaming(panel, 'Nothing Here'), null);
  // a one-word name seen only as a bare word: nothing is counted, and the biggest such title is handed over to be read
  assert.deepEqual(videosNaming([panel[3]], 'Hideout'), { videos: 0, channels: 0, lift: null, best: null, loose: 1, maybe });
  const out = risers({ reads: [day2, day3, day4], status, panel });
  assert.equal(out.rows.find((r) => r.key === 'hideout').videos.videos, 3);
  assert.equal(out.rows.find((r) => r.name === 'Young Full').videos, null);
});

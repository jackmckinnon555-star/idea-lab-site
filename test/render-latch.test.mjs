// The main channel's page opens on games we could build around what is being watched now.

import test from 'node:test';
import assert from 'node:assert/strict';
import { latchCard } from '../lib/render.mjs';

const games = { id: 'all-out-games', kind: 'games', name: 'All Out games', title: 'Games', ideas: [] };
const set = { week: '2026-11-30', sections: [games], model: { market: {}, fit: {}, outliers: {} } };
const reading = (thumbs) => ({
  videos: thumbs.length, videos30: thumbs.length, channels30: thumbs.length, views30: 1200000, views_prev30: 300000,
  long: { videos: thumbs.length, channels: thumbs.length, views30: 1200000, views_prev30: 300000, videos_year: thumbs.length },
  shorts: { videos: 0, channels: 0, views30: 0, views_prev30: 0, videos_year: 0 },
  quarters: [thumbs.length, 0, 0, 0], old_share: 0, staying: thumbs.length ? 'rising' : 'unknown', thumbs,
});
const idea = (over = {}) => ({
  id: 'ao-bloop', title: 'Catch the Bloop', game: 'Deep Catch', video_title: 'I Caught The BLOOP!', pitch: 'Fish deeper each round until the big one bites.',
  thumbnail: 'A huge shadow under a tiny boat', priority: 'more', tags: ['Fishing'], beats: ['Drop a line', 'Go deeper', 'Land the giant'], why_now: 'Sea monsters are all over the results.',
  build: { size: 'small', text: 'One lake and a depth meter.' }, evidence: { level: 'some', chips: [] }, backing: [],
  latch_big: { value: '62%', label: 'chance the first video beats his normal', tone: 'up' },
  topic: { name: 'The Bloop', kind: 'creature', source: 'kids-youtube', alternatives: [], seen: [], grade: 'strong', why: '6 channels posted it in the last 30 days', asked: [{ query: 'bloop', filter: 'month', url: 'https://www.youtube.com/results?search_query=bloop', read_at: '2026-12-02', shorts_kept: true }], reading: reading([{ video_id: 'abcdefghijk', title: 'BLOOP', views: 900000, channel: 'Someone', age_text: '2 weeks ago', short: false, url: 'https://www.youtube.com/watch?v=abcdefghijk' }]) },
  ...over,
});

test('the viral thing is named before the video title, with its grade and the thumbnail winning on it', () => {
  const html = latchCard(idea(), games, set);
  assert.ok(html.indexOf('The Bloop') < html.indexOf('I Caught The BLOOP!'));
  assert.match(html, /Strong proof: 6 channels posted it/);
  assert.match(html, /Rising now/);
  assert.match(html, /<img src="[^"]*abcdefghijk/);
  assert.match(html, /62%/);
  assert.match(html, /href="\/week\/2026-11-30\/all-out-games\/#ao-bloop"/);
  assert.ok(!/NaN|undefined/.test(html));
});

test('a topic nobody has posted yet still gets a card, with no picture', () => {
  const t = { ...idea().topic, grade: 'unicorn', why: 'no videos on it in the last 30 days yet; it shows elsewhere first', asked: [], reading: reading([]), seen: [{ text: 'Top of the toy charts this week', source: 'https://example.test/toys' }], date: { on: '2026-12-19', what: 'The film opens', source: 'https://example.test/film' } };
  const html = latchCard(idea({ topic: t, latch_big: undefined, video_big: undefined, big: { value: '0', label: 'games like it', tone: 'plain' }, estimate: undefined }), games, set);
  assert.ok(!html.includes('<img'));
  assert.match(html, /No videos on it yet/);
  assert.match(html, /Early: few videos yet/);
  assert.match(html, /19 Dec/);
  assert.match(html, /href="https:\/\/example\.test\/toys"/);
  assert.ok(!/NaN|undefined/.test(html));
});

test('an owned topic is still named, with our own takes beside it', () => {
  const t = { ...idea().topic, name: 'Labubu', owned_by: 'Pop Mart', alternatives: ['Our own blind-box monsters', 'A claw machine of mystery creatures'] };
  const html = latchCard(idea({ topic: t }), games, set);
  assert.match(html, /<p class="topic">Labubu<\/p>/);
  assert.match(html, /belongs to Pop Mart/);
  assert.match(html, /Our own blind-box monsters · A claw machine of mystery creatures/);
});

test('an idea added after the Monday set says which day it arrived', () => {
  assert.match(latchCard(idea({ added: '2026-12-03' }), games, set), /New Thursday/);
  assert.ok(!latchCard(idea({ added: '2026-11-30' }), games, set).includes('New Monday'));
});

test('the card says how the game is won and what the viral thing connects to', () => {
  const html = latchCard(idea({
    contest: 'Two boats of three: the boat that lands the heaviest fish in ten minutes wins.',
    game_case: { level: 'proven', nearest: { name: 'Fishermon', plays_day: 87934 }, like: [{ name: 'Fishermon', plays_day: 87934 }], exists: [], source: 'https://allout.game/' },
    connections: {
      his: { kind: { label: 'Fishing videos', n: 14, lift: 1.3 }, named: 2, best: { title: 'I Caught The Bloop', views: 4000000, url: 'https://www.youtube.com/watch?v=hisVideo001' } },
      watchlist: { channels: 9, of: 56, videos: 12, views: 5400000, read_at: '2026-12-03', top: { channel: 'Someone', title: 'BLOOP', views: 900000, age_days: 4, url: 'https://www.youtube.com/watch?v=watchVid001' } },
      roblox: [{ name: 'Catch the Bloop', playing: 45000, age_days: 20, url: 'https://www.roblox.com/games/1', read_at: '2026-12-02' }],
    },
  }), games, set);
  assert.match(html, /<p class="contest"><b>The contest\.<\/b> Two boats of three/);
  assert.match(html, /class="ev tie"/);
  assert.match(html, /His channel: Fishing videos, 14 so far at 1\.3x his normal/);
  assert.match(html, /He has posted it 2 times, best: <a href="https:\/\/www\.youtube\.com\/watch\?v=hisVideo001"[^>]*>I Caught The Bloop<\/a>/);
  assert.match(html, /href="https:\/\/www\.youtube\.com\/watch\?v=watchVid001"[^>]*>9 of the 56 channels we watch posted it in the last 30 days/);
  assert.match(html, /Roblox: <a href="https:\/\/www\.roblox\.com\/games\/1"[^>]*>Catch the Bloop<\/a>, 45,000 playing now, 20 days old/);
  assert.match(html, /All Out: nearest is Fishermon, 87,934 plays a day/);
  assert.match(html, /read 3 Dec/);
  assert.ok(!/NaN|undefined/.test(html));
  // Nothing to tie it to is said plainly, not left blank; a channel count of none is left out.
  const bare = latchCard(idea({ contest: 'Last one standing wins.', game_case: { level: 'open', nearest: null, like: [], exists: [] }, connections: { his: { kind: { label: 'New thing', n: 0, lift: null }, named: 0, best: null }, watchlist: { channels: 0, of: 56, videos: 0, views: 0, top: null, read_at: '2026-12-03' }, roblox: [] } }), games, set);
  assert.match(bare, /His channel: nothing like it yet/);
  assert.match(bare, /All Out: nothing like it found by name/);
  assert.ok(!bare.includes('channels we watch posted it'));
  // A game All Out already has, answered in the draft, is named with how ours differs.
  const near = latchCard(idea({ contest: 'Most fish wins.', game_case: { level: 'proven', nearest: { name: 'Fishermon', plays_day: 87934 }, like: [], exists: [{ name: 'Fishermon', plays_day: 87934, same: false, differs: 'Ours is a ten-minute team contest, not a collection game.' }] } }), games, set);
  assert.match(near, /All Out has Fishermon \(87,934 plays a day\)\. Ours differs: Ours is a ten-minute team contest, not a collection game\./);
});

test('things left out because All Out already has the game are named with the game that is there', async () => {
  const { alreadyBlock } = await import('../lib/render.mjs');
  const section = { already: [{ trend: 'Steal An Egg', games: [{ name: 'Steal an Egg', plays_day: 4845.2 }, { name: '3D Steal an Eggy', plays_day: 2066 }], why: 'A second copy would be late.', source: 'https://allout.game/' }] };
  const full = alreadyBlock(section);
  assert.match(full, /Left out: All Out already has it/);
  assert.match(full, /<b>Steal An Egg<\/b>: already on All Out as Steal an Egg \(4,845 plays a day\), 3D Steal an Eggy \(2,066 plays a day\)\. A second copy would be late\./);
  assert.match(full, /href="https:\/\/allout\.game\/"/);
  // The short form names the viral things only, without the bracketed examples or the games.
  const brief = alreadyBlock({ already: [...section.already, { trend: 'Suzy Says (do what she says)', games: [{ name: 'Verity Says' }] }] }, { brief: true, href: '/week/2026-11-30/all-out-games/' });
  assert.match(brief, /Left out because All Out already has the game: <b>Steal An Egg<\/b> · <b>Suzy Says<\/b>\./);
  assert.doesNotMatch(brief, /3D Steal an Eggy|Verity Says/);
  assert.match(brief, /href="\/week\/2026-11-30\/all-out-games\/#already"/);
  assert.equal(alreadyBlock({ already: [] }), '');
  assert.equal(alreadyBlock(null), '');
});

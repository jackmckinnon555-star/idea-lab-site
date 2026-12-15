// The All Out games, easier to read (owner, 14 Dec 2026: "make these easier to view with maybe
// expandable stuff for the further info for games. As-is you get overloaded by the all-out stuff").
// A game shows the essentials; everything else opens on a click, in named sections that start closed.

import test from 'node:test';
import assert from 'node:assert/strict';
import { glanceModel } from '../lib/glance.mjs';
import { groupPage, ideaPage, tile } from '../lib/glance-render.mjs';
import { gameCard, latchCard } from '../lib/render.mjs';

const W = '2026-12-14';
const video = (id, over = {}) => ({ video_id: id, title: `Video ${id}`, channel: 'Someone', views: 1234567, url: `https://www.youtube.com/watch?v=${id}`, ...over });
const id11 = (k) => String.fromCharCode(97 + k).repeat(11);
const SECTIONS = ['Why it could work', 'How a round plays', 'Other ways to build it', 'What All Out already has', 'Risks', 'Proof and connections'];

const game = (k, over = {}) => ({
  id: `ao-${k}`, priority: 'more', title: `Game ${k}`, video_title: `Video title ${k}`, tags: ['Fishing'],
  pitch: `Pitch ${k} first sentence. A second sentence.`, contest: `The biggest catch ${k} wins.`, thumbnail: 'A boat.', alt_titles: [`Other title ${k}`],
  why_now: `Why now ${k}.`, case: `The case ${k}.`, holds: `Holds ${k}.`, risk: `Risk ${k}.`, too_close: `Too close ${k}.`, caution: `Check the lake ${k}. More.`,
  on_all_out: `On All Out ${k}.`, all_out_like: [{ id: 'x1', why: 'The busiest fishing game', differs: 'Ours is a contest.' }],
  outside: [{ label: 'Fishing on YouTube', text: `Outside ${k}.` }],
  loop: { do: 'Cast and reel.', get: 'A fish with a weight.', again: 'Five-minute derbies.' },
  beats: ['Cast.', 'Reel.', 'Weigh.'], detail: [`Detail ${k}.`], options: [{ name: 'Teams', text: 'Two boats.' }, { name: 'Night', text: 'In the dark.' }],
  build: { size: 'small', text: 'One lake.' }, evidence: { level: 'some', chips: [] }, backing: [],
  game_case: { level: 'proven', nearest: { name: 'Fishermon', plays_day: 77438 }, like: [{ id: 'x1', name: 'Fishermon', why: 'The busiest fishing game', plays_day: 77438 }], exists: [], source: 'https://allout.game/' },
  connections: { his: { kind: { label: 'Fishing videos', n: 5, lift: 0.9 }, named: 0, best: null }, watchlist: { channels: 0, of: 56, videos: 0, views: 0, top: null }, roblox: [] },
  big: { value: '77K', label: 'plays a day for Fishermon', tone: 'up' },
  latch_big: { value: '1.22x', label: "what a video on it gets against its own channel's normal (likely 1.06x to 1.4x)", tone: 'up' },
  chance: { value: '41%', text: '41% chance his first video on it beats his normal', detail: '0.9x expected', tone: 'down' },
  virality: { window_days: 30, lift: { n: 40, channels: 22, lift: 1.22, lo: 1.06, hi: 1.4, share_above: 0.6 }, open: { n: 40, lift: 1.2, lo: 1, hi: 1.4 }, reach: { views30: 9000000, views_prev30: 1000000, videos30: 40, growth: 9 } },
  topic: { name: `Topic ${k} (a bracket)`, source: 'roblox', alternatives: [], seen: [], grade: 'strong', why: '22 channels posted it', asked: [], reading: { staying: 'rising', thumbs: [video(id11(k)), video(id11(k + 1)), video(id11(k + 2))] } },
  ...over,
});
const set = () => ({
  week: W,
  sections: [
    { id: 'ssundee', kind: 'lane', name: 'SSundee', title: 'For the main channel', ideas: [
      { id: 'egg-heist', priority: 'more', title: 'Whoever STEALS The Most Eggs Wins', game: 'Steal An Egg', contest: 'Friend against friend.', thumbnail: 'An egg.', alt_titles: [],
        big: { value: '1.54M', label: 'views on the lead video', tone: 'plain' }, evidence: { level: 'open', chips: [{ tone: 'down', text: 'Falling: players down 42% in 30 days' }] }, lead: video('zzzzzzzzzzz') },
    ] },
    { id: 'all-out-games', kind: 'games', name: 'All Out games', title: 'Games',
      ideas: [game(1), game(2, { priority: 'first' }), game(3), game(4), game(5, { priority: 'first' }), game(6), game(7)],
      held: [game(8, { held_why: 'No clear read yet.' })],
      already: [{ trend: 'Steal An Egg', games: [{ name: 'Steal an Egg' }] }] },
  ],
});
const model = () => glanceModel(set(), { main: 'https://main.test' });
const tab = (m) => m.groups.find((g) => g.id === 'ssundee');
const find = (m, id) => m.groups.flatMap((g) => [...g.tiles, ...g.parts.flatMap((p) => p.held)]).find((t) => t.id === id);
const count = (html, piece) => html.split(piece).length - 1;
/** The text of each closed named section, by its heading. */
const folds = (html) => [...html.matchAll(/<details class="gfold"( open)?><summary>([^<]+)<\/summary>/g)].map((x) => ({ open: Boolean(x[1]), name: x[2] }));

test('the SSundee tab shows at most four games, the build-first picks first; the rest wait in one closed fold', () => {
  const m = model();
  const html = groupPage(m, tab(m));
  const games = html.slice(html.indexOf('<div class="part g">'), html.indexOf('<div class="part l">'));
  const fold = games.indexOf('<details class="moregames">');
  assert.ok(fold > 0, 'the fold is there');
  const before = games.slice(0, fold);
  assert.equal(count(before, '<a class="tile'), 4);
  // the build-first picks lead, then the next in the set's order
  const ids = [...before.matchAll(/<a class="tile[^"]*" href="[^"]+" id="([^"]+)"/g)].map((x) => x[1]);
  assert.deepEqual(ids, ['ao-2', 'ao-5', 'ao-1', 'ao-3']);
  // one fold, closed, named with how many it holds: the three backed ones left and the one not backed yet
  assert.equal(count(games, '<details class="moregames"'), 1);
  assert.ok(!/<details class="moregames"[^>]* open/.test(games));
  assert.match(games, /<details class="moregames"><summary>4 more game ideas <span>3 backed, 1 not backed yet<\/span><\/summary>/);
  // the heading counts every game in the part, the open four and the four in the fold
  assert.match(games, /<h2>[^<]+<span>8 game ideas<\/span><\/h2>/);
  const inside = games.slice(fold);
  assert.equal(count(inside, '<a class="tile'), 4, 'still tiles');
  // the "not backed yet" fold sits inside it
  assert.ok(inside.indexOf('<details class="held">') > 0);
  assert.ok(inside.indexOf('<details class="held">') < inside.lastIndexOf('</details>'));
  // the videos part still follows, and renders as before
  assert.match(html, /<div class="part l">/);
  assert.match(html, /<a class="tile" href="\/summary\/week\/2026-12-14\/ssundee\/egg-heist\/" id="egg-heist">/);
  assert.match(html, /<span class="warn">Falling: players down 42% in 30 days<\/span>/);
});

test('four games or fewer need no fold', () => {
  const s = set();
  s.sections[1].ideas = s.sections[1].ideas.slice(0, 3);
  s.sections[1].held = [];
  const m = glanceModel(s, { main: '' });
  const html = groupPage(m, tab(m));
  assert.ok(!html.includes('moregames'));
  assert.equal(count(html, 'id="ao-'), 3);
});

test('a game tile shows the picture, the viral thing, the title, one number and one line, nothing more', () => {
  const m = model();
  const t = find(m, 'ao-2');
  assert.ok(t.warn, 'the model still knows the warning');
  const html = tile(t, { href: '/x/' });
  assert.ok(!html.includes('class="warn"'), 'no warning line');
  assert.ok(!html.includes('<em>'), 'no second stat');
  assert.ok(!html.includes('class="rank"'));
  assert.equal(count(html, '<span class="line">'), 1);
  assert.match(html, /<span class="line">Pitch 2 first sentence\./);
  assert.match(html, /<span class="kick">Topic 2<\/span>/);
  assert.match(html, /<span class="ttl">Video title 2<\/span>/);
  assert.equal(count(html, '<span class="num '), 1);
  // the tags stay
  assert.match(html, /<span class="flag">Build first<\/span>/);
  // one picture on the tab's grid
  assert.equal(count(html, '<img '), 1);
});

test("a game's summary page: one main picture, the essentials, then named sections that start closed", () => {
  const m = model();
  const g = tab(m);
  const t = find(m, 'ao-2');
  const html = ideaPage(m, g, t, { at: 1, of: 6 });
  const body = html.slice(html.indexOf('<article'));
  const head = body.slice(0, body.indexOf('<details'));
  // one large picture at the top; the others are small, inside the proof section
  assert.equal(count(head, '<img '), 1);
  assert.equal(count(head, 'class="shot main"'), 1);
  for (const piece of ['<h1>Video title 2</h1>', 'Topic 2', '1.22x', 'Pitch 2 first sentence.', '<b>The contest.</b> The biggest catch 2 wins.']) assert.ok(head.includes(piece), piece);
  // the loop: three short labelled lines in one block
  assert.match(head, /<dl class="gloop"><div><dt>Every few seconds<\/dt><dd>Cast and reel\.<\/dd><\/div><div><dt>Inside a minute<\/dt><dd>A fish with a weight\.<\/dd><\/div><div><dt>One more go<\/dt><dd>Five-minute derbies\.<\/dd><\/div><\/dl>/);
  // nothing from the sections leaks into the head
  for (const piece of ['Why now 2.', 'The case 2.', 'Risk 2.', 'Outside 2.', 'On All Out 2.', 'Detail 2.']) assert.ok(!head.includes(piece), piece);
  // the six sections, in order, every one closed
  assert.deepEqual(folds(body), SECTIONS.map((name) => ({ open: false, name })));
  const section = (name) => { const k = body.indexOf(`<summary>${name}</summary>`); return body.slice(k, body.indexOf('</details>', k)); };
  for (const p of ['Why now 2.', 'The case 2.', 'Holds 2.']) assert.ok(section('Why it could work').includes(p), p);
  for (const p of ['Detail 2.', '<li>Cast.</li>', 'One lake.']) assert.ok(section('How a round plays').includes(p), p);
  for (const p of ['Teams', 'Two boats.']) assert.ok(section('Other ways to build it').includes(p), p);
  for (const p of ['On All Out 2.', 'Fishermon', 'Ours is a contest.']) assert.ok(section('What All Out already has').includes(p), p);
  for (const p of ['Risk 2.', 'Too close 2.', 'Check the lake 2.']) assert.ok(section('Risks').includes(p), p);
  for (const p of ['Outside 2.', 'His channel: Fishing videos', '9M views in 30 days', '<img ']) assert.ok(section('Proof and connections').includes(p), p);
  assert.equal(count(section('Proof and connections'), '<img '), 2, 'the other two pictures, small');
  // the way to the in-depth card and the neighbours stay
  assert.match(body, /class="btn"[^>]*>The in-depth card/);
  assert.match(body, /<nav class="steps"/);
});

test("a game not from ViewStats says so at the top of its summary page", () => {
  const s = set();
  s.sections[1].ideas[0] = game(1, { caution: 'Not aligned with evidence from ViewStats: no outliers. Check the lake.' });
  const m = glanceModel(s, { main: '' });
  const html = ideaPage(m, tab(m), find(m, 'ao-1'));
  const body = html.slice(html.indexOf('<article'));
  const tag = body.indexOf('<span class="vs">Not from ViewStats</span>');
  assert.ok(tag > 0 && tag < body.indexOf('<h1>'));
});

test('the in-depth game cards: a compact head, the loop as three short lines, and the rest in the same closed sections', () => {
  const games = { id: 'all-out-games', kind: 'games', name: 'All Out games', title: 'Games', ideas: [] };
  const s = { week: W, sections: [games], model: { market: {}, fit: {}, outliers: {} } };
  for (const html of [latchCard(game(1), games, s), gameCard(game(1), games, s)]) {
    const head = html.slice(0, html.indexOf('<details'));
    assert.match(head, /<dl class="gloop"><div><dt>Every few seconds<\/dt><dd>Cast and reel\.<\/dd><\/div>/);
    assert.ok(!head.includes('<ol class="loop">'), 'no three narrow columns');
    for (const piece of ['Pitch 1 first sentence.', '<b>The contest.</b> The biggest catch 1 wins.', 'Small build']) assert.ok(head.includes(piece), piece);
    for (const piece of ['Why now 1.', 'The case 1.', 'Risk 1.', 'Outside 1.', 'On All Out 1.', 'His channel:']) assert.ok(!head.includes(piece), piece);
    const named = folds(html);
    assert.deepEqual(named.slice(0, 6), SECTIONS.map((name) => ({ open: false, name })));
    assert.ok(!/<details[^>]* open/.test(html), 'everything starts closed');
    assert.ok(!/NaN|undefined/.test(html));
  }
});

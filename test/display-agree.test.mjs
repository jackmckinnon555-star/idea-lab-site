// Two display bugs from the 14 Dec 2026 cold read (research_notes/Monday search 2026-12-14/final-cold-read.md):
//   17. a "Not backed yet" card gave two chances for one idea ("51% chance to beat it" over "a 50% chance");
//   19. the SSundee games fold said "More game ideas (16)" under a "12 ideas" heading.
// One rounding for every chance on a card; the games heading counts every game, the fold what it holds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chancePercent, projectionText } from '../lib/rank.mjs';
import { chancePct, heldWhy, withBar } from '../lib/backed.mjs';
import { glanceModel } from '../lib/glance.mjs';
import { groupPage } from '../lib/glance-render.mjs';
import { ideaCard } from '../lib/render.mjs';

const lane = { id: 'ssundee', kind: 'lane', name: 'SSundee', title: 'For the main channel', ideas: [] };

test('one rounding: the projection line and the held reason give the same chance', () => {
  // The cold read's pairs: 51/50, 48/47, 45/44, 43/42, 39/38, 34/33, 30/29 all came from x.5 to x.99.
  for (const c of [0.505, 0.4751, 0.449, 0.4299, 0.385, 0.3391, 0.2963, 0.5995, 0.736, 0.6, 0.29]) {
    const idea = { id: 'x', estimate: { multiple: 1.1, lo: 0.7, hi: 1.6, chance_above: c }, evidence: { level: 'open', chance_above: c } };
    const shown = `${chancePercent(c)}%`;
    assert.equal(chancePct(c), shown, `chancePct ${c}`);
    assert.ok(projectionText(idea.estimate).endsWith(`, ${shown} chance to beat it`), `projection ${c}`);
    assert.match(heldWhy(idea, lane), new RegExp(`: a ${shown} chance it beats his normal$`), `held ${c}`);
  }
  // Rounded down, so a chance just under the bar never reads as the bar.
  assert.equal(chancePercent(0.5995), 59);
  assert.equal(chancePercent(0.6), 60);
  assert.equal(chancePercent(0.29), 29);
});

test('the held reason reads the same estimate as the projection when the two differ', () => {
  const idea = { id: 'x', estimate: { multiple: 1, lo: 0.7, hi: 1.4, chance_above: 0.51 }, evidence: { level: 'open', chance_above: 0.497 } };
  assert.match(projectionText(idea.estimate), /51% chance/);
  assert.match(heldWhy(idea, lane), /a 51% chance/);
});

test('a not-backed card, in both versions, shows one chance figure', () => {
  const ideas = [0.6612, 0.5051, 0.4751].map((c, k) => ({
    id: `v${k}`, priority: 'more', title: `Title ${k}`, game: 'A Game', contest: 'Most wins.', thumbnail: 'A thing.', alt_titles: [], tags: [],
    beats: ['One.'], detail: ['Two.'], options: [], backing: [], proof: [], big: { value: '1.1x', label: 'his normal, expected', tone: 'lean' },
    evidence: { level: c >= 0.6 ? 'some' : 'open', chance_above: c, chips: [] },
    estimate: { multiple: 1.1, lo: 0.7, hi: 1.6, chance_above: c, his: { videos: 4, videos_recent: 2, multiple: 1 } },
    lead: { video_id: `${k}`.repeat(11), title: 'V', channel: 'S', views: 1000, url: 'https://www.youtube.com/watch?v=x' },
  }));
  const set = withBar({ week: '2026-12-14', sections: [{ ...lane, ideas }], model: { market: { videos: 22859, pages: 1519 }, fit: { n_videos: 247 }, outliers: { n: 1640 }, catalog: { videos: 3640 } } });
  const held = set.sections[0].held;
  assert.equal(held.length, 2);
  const m = glanceModel(set, { main: '' });
  const page = groupPage(m, m.groups.find((g) => g.id === 'ssundee'));
  const deep = held.map((i) => ideaCard(i, set.sections[0], set)).join('\n');
  for (const [i, want] of [[held[0], '50%'], [held[1], '47%']]) {
    assert.ok(i.projection.includes(`${want} chance to beat it`), i.projection);
    assert.ok(i.held_why.includes(`a ${want} chance`), i.held_why);
  }
  for (const html of [page, deep]) {
    assert.ok(!/\b51%|\b48%/.test(html), 'no second, rounded-up figure');
  }
});

// The games part of the SSundee tab: 7 backed games (4 open, 3 in the fold) and 2 not backed.
const game = (k, over = {}) => ({
  id: `ao-${k}`, priority: 'more', title: `Game ${k}`, video_title: `Video title ${k}`, tags: [], pitch: `Pitch ${k}.`, contest: `Contest ${k}.`,
  thumbnail: 'A boat.', alt_titles: [], evidence: { level: 'some', chips: [] }, backing: [], virality: { level: 'up' },
  big: { value: '77K', label: 'plays a day', tone: 'up' }, topic: { name: `Topic ${k}`, source: 'roblox', alternatives: [], seen: [], grade: 'strong', asked: [], reading: { thumbs: [] } },
  ...over,
});
const gamesSet = (shown, held) => ({
  week: '2026-12-14',
  sections: [
    { id: 'ssundee', kind: 'lane', name: 'SSundee', title: 'For the main channel', ideas: [
      { id: 'v1', priority: 'more', title: 'A video', game: 'A Game', contest: 'Most wins.', thumbnail: 'A thing.', alt_titles: [], tags: [],
        big: { value: '1.2x', label: 'his normal', tone: 'up' }, evidence: { level: 'some', chips: [] } },
    ] },
    { id: 'all-out-games', kind: 'games', name: 'All Out games', title: 'Build it on All Out, then play it',
      ideas: Array.from({ length: shown }, (_, k) => game(k + 1)),
      held: Array.from({ length: held }, (_, k) => game(shown + k + 1, { virality: { level: 'flat' }, held_why: 'Not trending.' })) },
  ],
});
const gamesPart = (s) => {
  const m = glanceModel(s, { main: '' });
  const html = groupPage(m, m.groups.find((g) => g.id === 'ssundee'));
  const at = html.indexOf('<div class="part g">');
  return html.slice(at, html.indexOf('<p class="leave">', at));
};
const tiles = (html) => html.split('<a class="tile').length - 1;

test('the games heading counts every game; the fold counts what is inside it, said plainly', () => {
  const part = gamesPart(gamesSet(7, 2));
  assert.match(part, /<h2>Build it on All Out, then play it <span>9 game ideas<\/span><\/h2>/);
  assert.match(part, /<details class="moregames"><summary>5 more game ideas <span>3 backed, 2 not backed yet<\/span><\/summary>/);
  const fold = part.slice(part.indexOf('<details class="moregames">'));
  // what the fold holds: 3 backed cards and 2 not-backed ones nested in it
  assert.equal(tiles(fold), 5);
  assert.equal(tiles(part), 9, 'the heading count is every card in the part');
  assert.match(fold, /<details class="held"><summary>Games not backed yet <span>2 ideas<\/span>/);
});

test('the fold wording with only one kind inside', () => {
  assert.match(gamesPart(gamesSet(5, 0)), /<summary>1 more game idea <span>1 backed<\/span><\/summary>/);
  const part = gamesPart(gamesSet(3, 2));
  assert.match(part, /<span>5 game ideas<\/span><\/h2>/);
  assert.match(part, /<summary>2 more game ideas <span>2 not backed yet<\/span><\/summary>/);
});

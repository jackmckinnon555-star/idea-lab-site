// Idea Lab at a glance: the weekly set cut down to pictures, a title, one line and one number per idea.

import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSet } from '../lib/set.mjs';
import { BASE, LEAD, MAX_FACTS, MAX_NAMES, OTHER, checkFirst, firstSentence, glanceModel, groupPath, homePath, movedPaths, opening, shortName, summaryOf, weekPath } from '../lib/glance.mjs';

const video = (id, over = {}) => ({ video_id: id, title: `Video ${id}`, channel: 'Someone', views: 1234567, url: `https://www.youtube.com/watch?v=${id}`, ...over });
const topicIdea = (over = {}) => ({
  id: 'ao-bloop', priority: 'first', title: 'Deep Catch', video_title: 'I Caught The BLOOP!', tags: ['Fishing'],
  pitch: 'Fish deeper each round. The biggest catch when the horn sounds wins the lake, and the loser rows the boat.',
  contest: 'Friend against friend: the biggest catch wins.', thumbnail: 'A huge shadow under a tiny boat.', alt_titles: ['The Bloop Ate My Boat'],
  build: { size: 'small', text: 'One lake.' }, evidence: { level: 'some', chips: [] },
  big: { value: '26K', label: 'plays a day for the nearest game on All Out', tone: 'up' },
  latch_big: { value: '1.42x', label: "what a video on it gets against its own channel's normal (likely 1.22x to 1.54x, from 149 videos on 40 channels)", tone: 'up' },
  chance: { text: '64% chance his first video on it beats his normal', tone: 'up' },
  virality: { reach: { views30: 34000000, views_prev30: 2700000, videos30: 102, growth: 12.6 } },
  topic: { name: 'The Bloop (giant sea creatures)', grade: 'strong', why: '69 channels posted it in the last 30 days', reading: { staying: 'rising', thumbs: [video('aaaaaaaaaaa', { age_text: '3 weeks ago' }), video('bbbbbbbbbbb'), video('ccccccccccc', { short: true })] } },
  ...over,
});
const laneIdea = (over = {}) => ({
  id: 'egg-heist', priority: 'more', title: 'Whoever STEALS The Most Eggs Wins', game: 'Steal An Egg', tags: ['Roblox', 'Versus'], when: 'Play today',
  contest: 'Friend against friend: the richest pen wins.', thumbnail: 'An avatar sprinting with a glowing egg.', alt_titles: [],
  big: { value: '1.54M', label: 'views on the lead video, posted 6 days ago', tone: 'plain' },
  evidence: { level: 'open', chips: [{ tone: 'flat', text: 'His channel: about his normal' }, { tone: 'flat', text: 'Other channels: about their normal' }, { tone: 'flat', text: 'Lead video beats 31% of outliers' }, { tone: 'flat', text: 'Steady' }, { tone: 'down', text: 'Falling: players down 42% in 30 days' }] },
  lead: video('ddddddddddd', { channel: 'lovelyboss', age: '5 days ago', multiple: 2.7, multiple_by: 'viewstats' }),
  proof: [video('eeeeeeeeeee'), video('ddddddddddd')],
  caution: 'The game is well past its peak (the popularity check above), so it is not a first pick. A second sentence.',
  ...over,
});
const set = (over = {}) => ({
  week: '2026-11-30',
  sections: [
    { id: 'ssundee', kind: 'lane', name: 'SSundee', title: 'For the main channel', ideas: [laneIdea(), laneIdea({ id: 'mc-first', priority: 'first', title: 'Minecraft But', game: 'Minecraft', big: { value: '1.19x', label: 'his normal, expected (likely 0.8x to 1.76x)', tone: 'up' }, evidence: { level: 'good', chips: [] }, caution: undefined })], dropped: [{ trend: 'PEAK' }], already_posted: [{ trend: 'Among Us' }, { trend: 'Among Us' }] },
    { id: 'fortnite', kind: 'spotlight', name: 'Fortnite Infinite', title: 'Fortnite Infinite: the relaunch', ideas: [laneIdea({ id: 'fn-end', when: 'Sat 5 Dec, from 11:20 AM ET' })], overview: { countdown: { to: '2026-12-05T19:00:00Z', when: 'Sat 5 Dec, 2:00 PM ET', label: 'The finale event', source: 'https://example.test/event' } } },
    { id: 'all-out-games', kind: 'games', name: 'All Out games', title: 'Games we could build', ideas: [topicIdea({ id: 'ao-later', priority: 'more', added: '2026-12-03' }), topicIdea()], already: Array.from({ length: 7 }, (_, k) => ({ trend: `Trend ${k} (a copy)` })) },
    { id: 'monster-thumbnails', kind: 'gallery', name: 'Monster thumbnails', title: 'Monster thumbnails that did well', ideas: [], picks: [{ video: video('fffffffffff', { age: '2 years ago' }), group: 'Giant worms', note: 'A toothed worm.', score: { multiple: 15, against: "that channel's recent normal (135K views)", by: 'own_count' } }, { video: video('ggggggggggg'), group: 'Sea monsters', note: 'A fin.', score: null }], takeaways: [{ title: 'The mouth is the picture', count: 19, of: 29 }, { title: 'No count on this one' }] },
  ],
  ...over,
});
const model = (over) => glanceModel(set(over), { main: 'https://main.test' });
const tile = (m, id) => m.groups.flatMap((g) => g.tiles).find((t) => t.id === id);

test('the main channel\'s tab leads and opens on the All Out games, then SSundee Plus, then the rest in the set\'s own order', () => {
  assert.deepEqual(LEAD, ['ssundee', 'ssundee-plus']);
  const m = model();
  // All Out first: the games are not a tab of their own, they are the first part of the main channel's
  assert.deepEqual(m.groups.map((g) => g.id), ['ssundee', 'fortnite', 'monster-thumbnails']);
  assert.deepEqual(m.groups[0].parts.map((p) => [p.id, p.kind, p.name, p.title]), [
    ['all-out-games', 'games', 'All Out games', 'Build it on All Out, then play it'],
    ['ssundee', 'lane', OTHER.name, OTHER.title],
  ]);
  assert.equal(OTHER.title, "Videos on other people's games");
  assert.equal(m.groups[0].parts[0].href, 'https://main.test/week/2026-11-30/all-out-games/');
  assert.equal(m.groups[0].parts[1].href, 'https://main.test/week/2026-11-30/ssundee/');
  // every other tab is one part: itself
  assert.deepEqual(m.groups[1].parts.map((p) => [p.id, p.name, p.title]), [['fortnite', 'Fortnite Infinite', '']]);
  assert.equal(m.lead, 1); // one leading section this week: its tab sits before Top picks
  assert.equal(homePath(m), groupPath('2026-11-30', 'ssundee'));
  // the games had a tab of their own once: that address is sent on to the tab they are on now
  assert.deepEqual(movedPaths(m), [{ from: '/summary/week/2026-11-30/all-out-games/', to: '/summary/week/2026-11-30/ssundee/' }]);
  // wherever the set lists them, the two channels come first, in that order
  const plus = { id: 'ssundee-plus', kind: 'lane', name: 'SSundee Plus', ideas: [laneIdea({ id: 'plus-one' })] };
  const both = model({ sections: [...set().sections.slice(1), plus, set().sections[0]] });
  assert.deepEqual(both.groups.map((g) => g.id), ['ssundee', 'ssundee-plus', 'fortnite', 'monster-thumbnails']);
  assert.equal(both.lead, 2);
  assert.equal(both.groups[1].parts.length, 1);
  // with no main channel section the games keep a tab of their own, and a week with neither channel opens on its top picks
  const none = model({ sections: [{ id: 'ssundee', kind: 'lane', name: 'SSundee', ideas: [] }, ...set().sections.slice(1)] });
  assert.deepEqual(none.groups.map((g) => g.id), ['all-out-games', 'fortnite', 'monster-thumbnails']);
  assert.equal(none.groups[0].parts.length, 1);
  assert.equal(none.lead, 0);
  assert.equal(homePath(none), weekPath('2026-11-30'));
  assert.deepEqual(movedPaths(none), []);
});

test('first picks lead their part and are gathered for the top picks, the All Out one first', () => {
  const m = model();
  assert.deepEqual(m.groups[0].tiles.map((t) => t.id), ['ao-bloop', 'ao-later', 'mc-first', 'egg-heist']);
  assert.deepEqual(m.groups[0].parts[0].tiles.map((t) => t.id), ['ao-bloop', 'ao-later']);
  assert.deepEqual(m.groups[0].parts[1].tiles.map((t) => t.id), ['mc-first', 'egg-heist']);
  // an All Out idea is shown, and addressed, on the main channel's tab; it still knows the section it came from
  assert.deepEqual([tile(m, 'ao-bloop').group, tile(m, 'ao-bloop').part], ['ssundee', 'all-out-games']);
  assert.deepEqual([tile(m, 'mc-first').group, tile(m, 'mc-first').part], ['ssundee', 'ssundee']);
  assert.equal(m.groups[0].tiles[0], m.groups[0].parts[0].tiles[0]);
  assert.deepEqual(m.first.map((t) => t.id), ['ao-bloop', 'mc-first']);
  // and in a week where the games have a tab of their own, after other tabs, their pick still leads the top picks
  const plus = { id: 'ssundee-plus', kind: 'lane', name: 'SSundee Plus', ideas: [laneIdea({ id: 'plus-first', priority: 'first' })] };
  const noLane = model({ sections: [plus, ...set().sections.slice(1)] });
  assert.deepEqual(noLane.groups.map((g) => g.id), ['ssundee-plus', 'all-out-games', 'fortnite', 'monster-thumbnails']);
  assert.deepEqual(noLane.first.map((t) => t.id), ['ao-bloop', 'plus-first']);
  assert.equal(tile(m, 'ao-bloop').flag, 'Build first');
  assert.equal(tile(m, 'mc-first').flag, 'Do first');
  assert.equal(tile(m, 'egg-heist').flag, '');
});

test('a topic tile names the viral thing, the video title, the game in a line and how viral it is', () => {
  const t = tile(model(), 'ao-bloop');
  assert.equal(t.kicker, 'The Bloop');
  assert.equal(t.topic, 'The Bloop (giant sea creatures)');
  assert.equal(t.title, 'I Caught The BLOOP!');
  assert.equal(t.game, 'Deep Catch');
  assert.equal(t.line, 'Fish deeper each round. The biggest catch when the horn sounds wins the lake, and the loser rows the boat.');
  assert.deepEqual(t.number, { value: '1.42x', label: "a video on it, against its channel's normal", full: topicIdea().latch_big.label, tone: 'up', also: '34M views in 30 days' });
  assert.deepEqual(t.pictures.map((p) => p.id), ['aaaaaaaaaaa', 'bbbbbbbbbbb', 'ccccccccccc']);
  assert.equal(t.pictures[0].caption, 'Someone · 1.23M views · 3 weeks ago');
  assert.equal(t.pictures[2].short, true);
});

test("a topic tile's full card is on the main channel's page, and its case as a game on the games tab", () => {
  const t = tile(model(), 'ao-bloop');
  assert.equal(t.href, 'https://main.test/week/2026-11-30/ssundee/#latch-ao-bloop');
  assert.equal(t.game_href, 'https://main.test/week/2026-11-30/all-out-games/#ao-bloop');
  assert.equal(tile(model(), 'egg-heist').href, 'https://main.test/week/2026-11-30/ssundee/#egg-heist');
  assert.equal(tile(model(), 'v-fffffffffff').href, 'https://main.test/week/2026-11-30/monster-thumbnails/#v-fffffffffff');
});

test('a topic idea\'s page says how far it has reached, its proof, the chance and the size of the build', () => {
  const texts = tile(model(), 'ao-bloop').facts.map((f) => f.text);
  assert.deepEqual(texts, ['34M views in 30 days, 2.7M the 30 before', 'Strong proof: 69 channels posted it in the last 30 days', '64% chance his first video on it beats his normal', 'Small build']);
});

test('a lane tile carries the game, the contest, the lead picture and the number in fewer words', () => {
  const t = tile(model(), 'egg-heist');
  assert.equal(t.kicker, 'Steal An Egg');
  assert.equal(t.line, 'Friend against friend: the richest pen wins.');
  assert.deepEqual([t.number.value, t.number.label, t.number.tone], ['1.54M', 'views on the lead video', 'plain']);
  assert.equal(t.number.full, 'views on the lead video, posted 6 days ago');
  assert.deepEqual(t.pictures.map((p) => p.id), ['ddddddddddd', 'eeeeeeeeeee']); // lead first, a repeat shown once
  assert.equal(t.pictures[0].multiple, '2.7x');
  assert.equal(t.when, ''); // "Play today" is the normal case and is not said
  assert.equal(tile(model(), 'fn-end').when, 'Sat 5 Dec, from 11:20 AM ET');
  assert.equal(tile(model(), 'mc-first').number.label, 'his normal, expected');
});

test('a warning is never the chip that gets cut', () => {
  const facts = tile(model(), 'egg-heist').facts;
  assert.equal(facts.length, MAX_FACTS);
  assert.equal(facts[0].text, 'No clear read yet');
  assert.equal(facts[1].text, 'Falling: players down 42% in 30 days');
  assert.equal(facts[1].tone, 'down');
  const against = tile(model({ sections: [{ id: 'ssundee', kind: 'lane', name: 'SSundee', ideas: [laneIdea({ evidence: { level: 'against', chips: [] } })] }] }), 'egg-heist').facts;
  assert.deepEqual(against, [{ tone: 'down', text: 'Numbers lean against' }]);
});

test('the cut to four keeps a chip that points down wherever it sits, and a bracket inside a label is left alone', () => {
  // a game with no viral topic: its chips come in the set's order, and here the warning is the fifth
  const game = { id: 'plain-game', priority: 'more', title: 'Dodge It', video_title: 'We Played Dodge It', pitch: 'A dodgeball arena.', build: { size: 'small' },
    big: { value: '1,103', label: 'plays a day for Dodgeball! (UPD), the nearest game on All Out', tone: 'plain' },
    case_chips: [{ tone: 'up', text: 'A' }, { tone: 'flat', text: 'B' }, { tone: 'flat', text: 'C' }, { tone: 'flat', text: 'D' }, { tone: 'down', text: 'E: stayed small' }] };
  const t = tile(model({ sections: [{ id: 'all-out-games', kind: 'games', name: 'All Out games', ideas: [game] }] }), 'plain-game');
  assert.deepEqual(t.facts.map((f) => f.text), ['A', 'B', 'C', 'E: stayed small']);
  assert.equal(t.warn, 'E: stayed small');
  assert.equal(t.number.label, 'plays a day for Dodgeball! (UPD), the nearest game on All Out');
  // only a bracket that ends the label is the range, and only that is dropped
  const lane = tile(model({ sections: [{ id: 'ssundee', kind: 'lane', name: 'SSundee', ideas: [laneIdea({ big: { value: '1.19x', label: 'his normal, expected (likely 0.9x to 1.5x)', tone: 'lean' } })] }] }), 'egg-heist');
  assert.equal(lane.number.label, 'his normal, expected');
  assert.equal(lane.number.full, 'his normal, expected (likely 0.9x to 1.5x)');
});

test('what the set marks as pointing down is said on the tile itself, not only behind the click', () => {
  const lane = (over) => tile(model({ sections: [{ id: 'ssundee', kind: 'lane', name: 'SSundee', ideas: [laneIdea(over)] }] }), 'egg-heist');
  assert.equal(tile(model(), 'egg-heist').warn, 'Falling: players down 42% in 30 days');
  assert.equal(lane({ evidence: { level: 'against', chips: [] } }).warn, 'Numbers lean against');
  assert.equal(lane({ evidence: { level: 'open', chips: [{ tone: 'flat', text: 'Steady' }] } }).warn, '');
  // the count in brackets stays on the idea's own page
  const two = lane({ evidence: { level: 'open', chips: [{ tone: 'flat', text: 'A' }, { tone: 'flat', text: 'B' }, { tone: 'flat', text: 'C' }, { tone: 'down', text: 'Other channels: 0.91x their normal (792 videos, 301 channels)' }, { tone: 'down', text: 'Falling: players down 34% in 30 days' }] } });
  assert.equal(two.warn, 'Other channels: 0.91x their normal');
  assert.deepEqual(two.facts.map((f) => f.text), ['No clear read yet', 'Other channels: 0.91x their normal (792 videos, 301 channels)', 'Falling: players down 34% in 30 days', 'A']);
  // an All Out idea: a chance the set marks down is its warning
  const game = tile(model({ sections: [{ id: 'all-out-games', kind: 'games', name: 'All Out games', ideas: [topicIdea({ chance: { text: '41% chance his first video on it beats his normal', tone: 'down' } })] }] }), 'ao-bloop');
  assert.equal(game.warn, '41% chance his first video on it beats his normal');
  assert.equal(tile(model(), 'ao-bloop').warn, '');
  assert.equal(tile(model(), 'v-fffffffffff').warn, '');
});

test('the check-first line is one sentence and does not point at parts of a card that are not here', () => {
  assert.equal(tile(model(), 'egg-heist').caution, 'The game is well past its peak, so it is not a first pick.');
  assert.equal(checkFirst('Expect a normal video (see the number). More.'), 'Expect a normal video.');
  assert.equal(checkFirst('Roblox rates it [Mild for violence](https://www.roblox.com/games/1) (cartoon shooting). Next.'), 'Roblox rates it [Mild for violence](https://www.roblox.com/games/1) (cartoon shooting).');
});

test('an idea where a number climbs carries its ladder and its last shot; any other idea carries neither', () => {
  const climb = laneIdea({ id: 'rv-hide', ladder: [{ n: 1, text: 'One dummy and one of us.' }, { n: '10', text: 'Ten on the floor.' }, { n: '100', text: 'A pile to the roof.' }], payoff: 'A hundred dummies stand up at once.' });
  const m = model({ sections: [{ id: 'ragdoll-videos', kind: 'spotlight', name: 'Ragdoll videos', showcase: { game: 'Ragdoll Lab' }, ideas: [climb, laneIdea({ id: 'bad', ladder: 'three rounds', payoff: 7 }), laneIdea({ id: 'gaps', ladder: [{ n: '1', text: '' }, null, { text: 'No count.' }, { n: '5', text: 'Five.' }] })] }] });
  const t = tile(m, 'rv-hide');
  assert.deepEqual(t.ladder, [{ n: '1', text: 'One dummy and one of us.' }, { n: '10', text: 'Ten on the floor.' }, { n: '100', text: 'A pile to the roof.' }]);
  assert.equal(t.payoff, 'A hundred dummies stand up at once.');
  // a ladder that is not a list of steps is not printed as one, and a step needs both its count and its words
  assert.deepEqual([tile(m, 'bad').ladder, tile(m, 'bad').payoff], [[], '']);
  assert.deepEqual(tile(m, 'gaps').ladder, [{ n: '5', text: 'Five.' }]);
  // an ordinary idea, and a thumbnail reference
  assert.deepEqual([tile(model(), 'egg-heist').ladder, tile(model(), 'egg-heist').payoff], [[], '']);
  assert.deepEqual([tile(model(), 'v-fffffffffff').ladder, tile(model(), 'v-fffffffffff').payoff], [[], '']);
});

test('an idea added after Monday says which day', () => {
  assert.equal(tile(model(), 'ao-later').fresh, 'New Thursday');
  assert.equal(tile(model(), 'ao-bloop').fresh, '');
});

test('a dated event is named in words on its own group only, with no clock', () => {
  const m = model();
  assert.deepEqual(m.groups.find((g) => g.id === 'fortnite').event, { when: 'Sat 5 Dec, 2:00 PM ET', label: 'The finale event', source: 'https://example.test/event' });
  for (const g of m.groups.filter((q) => q.id !== 'fortnite')) assert.equal(g.event, null);
  assert.ok(!JSON.stringify(m).includes('2026-12-05T19:00:00Z'));
});

test('a thumbnail pick is a picture tile with how far it ran, and the lessons carry their counts', () => {
  const m = model();
  const t = tile(m, 'v-fffffffffff');
  assert.equal(t.kind, 'pick');
  assert.equal(t.kicker, 'Giant worms');
  assert.deepEqual([t.number.value, t.number.label, t.number.tone], ['15x', "its channel's recent normal", 'hot']);
  assert.equal(t.pictures[0].caption, 'Someone · 1.23M views · 2 years ago');
  assert.deepEqual([tile(m, 'v-ggggggggggg').number.value, tile(m, 'v-ggggggggggg').number.label], ['1.23M', 'views']);
  assert.deepEqual(m.groups.at(-1).lessons, [{ title: 'The mouth is the picture', count: 19, of: 29 }]);
});

test('what is not on the page is named in one line each, without repeats, and a long list is counted', () => {
  const m = model();
  assert.deepEqual(m.groups.find((g) => g.id === 'ssundee').notes, [
    { label: 'Dropped, the players have gone', names: ['PEAK'], more: 0 },
    { label: 'Trending, but he has already posted it', names: ['Among Us'], more: 0 },
  ]);
  assert.deepEqual(m.groups[0].parts[1].notes, m.groups.find((g) => g.id === 'ssundee').notes);
  const games = m.groups[0].parts[0].notes[0]; // the games' own left-out names stay with the games
  assert.equal(games.label, 'Left out, All Out already has the game');
  assert.equal(games.names.length, MAX_NAMES);
  assert.equal(games.names[0], 'Trend 0');
  assert.equal(games.more, 2);
});

test('an idea with no video on its topic yet still gets a tile, with no picture', () => {
  const t = tile(model({ sections: [{ id: 'all-out-games', kind: 'games', name: 'All Out games', ideas: [topicIdea({ latch_big: undefined, virality: undefined, chance: undefined, topic: { name: 'A new toy', grade: 'unicorn', why: 'no videos on it yet', reading: { staying: 'unknown', thumbs: [] } } })] }] }), 'ao-bloop');
  assert.deepEqual(t.pictures, []);
  assert.equal(t.number.value, '26K');
  assert.equal(t.facts[0].text, 'Early: few videos yet: no videos on it yet');
  assert.equal(t.href, 'https://main.test/week/2026-11-30/all-out-games/#ao-bloop'); // no main-channel page in this set
});

test('every tile opens in page order, each id once, and an empty section makes no group', () => {
  const m = model();
  assert.deepEqual(m.order, ['ao-bloop', 'ao-later', 'mc-first', 'egg-heist', 'fn-end', 'v-fffffffffff', 'v-ggggggggggg']);
  assert.equal(new Set(m.order).size, m.order.length);
  assert.equal(glanceModel({ week: '2026-11-30', sections: [{ id: 'ssundee', kind: 'lane', name: 'SSundee', ideas: [] }] }).groups.length, 0);
  assert.equal(m.title, 'Week of 30 Nov 2026');
});

test('the helpers cut text without breaking a link or a short opener', () => {
  assert.equal(firstSentence('Open [the page](https://a.b/c.d?e=1). Then stop.'), 'Open [the page](https://a.b/c.d?e=1).');
  assert.equal(firstSentence('No full stop here'), 'No full stop here');
  assert.equal(opening('Two towers, two catapults. Climb in and fling yourself. A third.'), 'Two towers, two catapults. Climb in and fling yourself.');
  assert.equal(opening('Only one.'), 'Only one.');
  assert.equal(shortName('Volley Bomb (and the Roblox volleyball games)'), 'Volley Bomb');
});

test('the summary lives under /summary, and every section of the full site has a summary page to switch to', () => {
  const m = model();
  assert.equal(BASE, '/summary');
  assert.equal(summaryOf(m, 'ssundee'), '/summary/week/2026-11-30/ssundee/');
  // The All Out games are shown on the main channel's tab, so that is where their switch goes.
  assert.equal(summaryOf(m, 'all-out-games'), '/summary/week/2026-11-30/ssundee/');
  // A section the summary does not show (a Shorts section, an empty one) goes to the week's top picks.
  assert.equal(summaryOf(m, 'ragdoll-shorts'), '/summary/week/2026-11-30/');
  assert.equal(summaryOf(m, undefined), '/summary/week/2026-11-30/');
});

test('the weekly check refuses an idea id that cannot be an address', () => {
  const bad = { week: '2026-11-30', created_at: '2026-12-03T00:00:00Z', summary: 's', sections: [
    { id: 'ssundee', kind: 'lane', name: 'SSundee', title: 't', intro: 'i', ideas: [{ id: 'egg/heist', priority: 'first', title: 'A' }, { id: 'fine-id_2.0', priority: 'more', title: 'B' }] },
  ] };
  const problems = checkSet(bad);
  assert.ok(problems.some((p) => /egg\/heist: an id is part of the idea's address/.test(p)));
  assert.ok(!problems.some((p) => /fine-id_2\.0: an id is part/.test(p)));
  // A Shorts idea's id is an anchor on its page: the same rule.
  const shorts = { ...bad, sections: [{ id: 'some-shorts', kind: 'shorts', name: 'S', title: 't', intro: 'i', shorts: [{ id: 'has space', priority: 'first', title: 'A', hook: 'h' }] }] };
  assert.ok(checkSet(shorts).some((p) => /has space: an id is part of the idea's address/.test(p)));
});

// ---- Shorts as pitches ------------------------------------------------------------------------
const shortIdea = (over = {}) => ({
  id: 'rs-fan', priority: 'more', title: '1% Fan vs 1000% Fan', alt_titles: ['The Fan Goes To 1000%'], format: 'a percent ladder on one tool', tags: ['Power', 'One room'],
  hook: 'On screen: a dummy, a fan and a dial at 1%.',
  ladder: [{ n: '1%', text: 'The dummy sways.' }, { n: '100%', text: 'It slides across the floor.' }, { n: '1000%', text: 'It leaves through the wall.' }],
  payoff: 'The dial is still on 1000% and my own feet leave the floor.',
  from: 'A Short that did it with a leaf blower.', caution: 'Needs a fan whose strength can be set (the toy list below). A second sentence.',
  lead: video('sssssssssss', { short: true, channel: 'Blower Guy', views: 12000000 }), proof: [video('ttttttttttt')],
  big: { value: '12M', label: 'views on the Short it borrows from', tone: 'plain' }, family_friendly: true,
  ...over,
});
const shortsSection = (over = {}) => ({ id: 'ragdoll-shorts', kind: 'shorts', name: 'Ragdoll Shorts', title: 'Ragdoll Shorts where a number climbs', intro: 'i', ideas: [],
  shorts: [shortIdea(), shortIdea({ id: 'rs-stack', priority: 'first', title: '1 Dummy vs 1,000 Dummies', format: 'a count ladder' })], ...over });
const videosSection = () => ({ id: 'ragdoll-videos', kind: 'spotlight', name: 'Ragdoll videos', title: 'Ragdoll Lab: full videos', ideas: [laneIdea({ id: 'rv-one', game: 'Ragdoll Lab' })] });
const withShorts = (over = {}) => model({ sections: [...set().sections, shortsSection(over), videosSection()] });

test('a Shorts section is in the summary, and each of its ideas is a pitch in words: the first second, the steps in order, the last shot', () => {
  const m = withShorts();
  const g = m.groups.find((x) => x.id === 'ragdoll-shorts');
  assert.ok(g, 'the Shorts section has a tab');
  assert.equal(g.kind, 'shorts');
  // the ones to make first lead
  assert.deepEqual(g.tiles.map((t) => t.id), ['rs-stack', 'rs-fan']);
  const t = tile(m, 'rs-fan');
  assert.equal(t.kind, 'idea');
  assert.equal(t.layout, 'pitch');
  assert.equal(t.hook, 'On screen: a dummy, a fan and a dial at 1%.');
  assert.deepEqual(t.ladder.map((r) => r.n), ['1%', '100%', '1000%']);
  assert.equal(t.payoff, 'The dial is still on 1000% and my own feet leave the floor.');
  assert.equal(t.kicker, 'Power');
  assert.equal(t.format, 'a percent ladder on one tool');
  assert.equal(t.number.value, '12M');
  assert.equal(t.caution, 'Needs a fan whose strength can be set.');
  assert.equal(t.href, 'https://main.test/week/2026-11-30/ragdoll-shorts/#rs-fan');
  assert.equal(tile(m, 'rs-stack').flag, 'Make first');
  // an idea that is not a Short keeps its picture-led card
  assert.equal(tile(m, 'egg-heist').layout, '');
  assert.equal(tile(m, 'egg-heist').hook, '');
  // a first pick among the Shorts is one of the week's top picks
  assert.ok(m.first.some((x) => x.id === 'rs-stack'));
  assert.equal(summaryOf(m, 'ragdoll-shorts'), '/summary/week/2026-11-30/ragdoll-shorts/');
});

test('a section that names another section\'s tab is shown on that tab, ahead of the tab\'s own ideas, under the name the two share', () => {
  const m = withShorts({ tab: 'ragdoll-videos', tab_name: 'Ragdoll' });
  assert.ok(!m.groups.some((g) => g.id === 'ragdoll-shorts'), 'no tab of its own');
  const g = m.groups.find((x) => x.id === 'ragdoll-videos');
  assert.equal(g.name, 'Ragdoll');
  assert.deepEqual(g.parts.map((p) => [p.id, p.kind, p.own, p.title]), [
    ['ragdoll-shorts', 'shorts', 'Ragdoll Shorts', 'Ragdoll Shorts where a number climbs'],
    ['ragdoll-videos', 'spotlight', 'Ragdoll videos', 'Ragdoll Lab: full videos'],
  ]);
  assert.ok(g.parts[0].line, 'the Shorts part says what its cards are');
  assert.deepEqual(g.tiles.map((t) => [t.id, t.group, t.part]), [
    ['rs-stack', 'ragdoll-videos', 'ragdoll-shorts'], ['rs-fan', 'ragdoll-videos', 'ragdoll-shorts'], ['rv-one', 'ragdoll-videos', 'ragdoll-videos'],
  ]);
  // each part keeps its own page in the full version
  assert.equal(g.parts[0].href, 'https://main.test/week/2026-11-30/ragdoll-shorts/');
  assert.equal(g.parts[1].href, 'https://main.test/week/2026-11-30/ragdoll-videos/');
  // the Shorts section's switch, and any old address of its own, go to the tab it is on
  assert.equal(summaryOf(m, 'ragdoll-shorts'), '/summary/week/2026-11-30/ragdoll-videos/');
  assert.ok(movedPaths(m).some((r) => r.from === '/summary/week/2026-11-30/ragdoll-shorts/' && r.to === '/summary/week/2026-11-30/ragdoll-videos/'));
  // every other tab is as it was: one part, under its own name
  assert.deepEqual(m.groups.find((x) => x.id === 'fortnite').parts.map((p) => [p.id, p.own]), [['fortnite', 'Fortnite Infinite']]);
  assert.deepEqual(m.groups[0].parts.map((p) => p.own), ['All Out games', 'SSundee']);
});

test('a section whose tab names nothing that is shown keeps a tab of its own, so its ideas are never lost', () => {
  for (const tab of ['nowhere', 'ragdoll-shorts']) {
    const m = withShorts({ tab, tab_name: 'Ragdoll' });
    const g = m.groups.find((x) => x.id === 'ragdoll-shorts');
    assert.ok(g, tab);
    assert.equal(g.name, 'Ragdoll Shorts');
    assert.deepEqual(g.tiles.map((t) => t.id), ['rs-stack', 'rs-fan']);
  }
});

test('the weekly check refuses a tab that is not another section of the week with a tab of its own', () => {
  const lane = { id: 'ssundee', kind: 'lane', name: 'SSundee', title: 't', intro: 'i', ideas: [{ id: 'a-one', priority: 'first', title: 'A' }] };
  const other = { id: 'ragdoll-videos', kind: 'spotlight', name: 'Ragdoll videos', title: 't', intro: 'i', ideas: [{ id: 'b-one', priority: 'first', title: 'B' }] };
  const base = { week: '2026-11-30', created_at: '2026-12-03T00:00:00Z', summary: 's' };
  const said = (sections) => checkSet({ ...base, sections }).filter((p) => /\btab\b/.test(p));
  assert.deepEqual(said([lane, { ...other, tab: 'ssundee', tab_name: 'Both' }]), []);
  assert.equal(said([lane, { ...other, tab: 'nowhere' }]).length, 1);
  assert.match(said([lane, { ...other, tab: 'nowhere' }])[0], /ragdoll-videos: its tab \(nowhere\) is not another section of this week/);
  assert.equal(said([lane, { ...other, tab: 'ragdoll-videos' }]).length, 1);
  // a tab that is itself shown on another tab cannot hold one
  assert.equal(said([{ ...lane, tab: 'ragdoll-videos' }, { ...other, tab: 'ssundee' }]).length, 2);
});


test('a Short\'s summary card carries how its format runs against its channels\' normal Short', () => {
  const read = { enough: true, lift: 1.25, lo: 0.93, hi: 1.65, n: 72, channels: 15, chance_above: 0.897 };
  const m = withShorts({ shorts: [shortIdea({ format_label: 'Shorts with a count of 1,000 or more in the title', format_read: read })] });
  assert.deepEqual(tile(m, 'rs-fan').facts, [{ tone: 'up', text: 'Shorts with a count of 1,000 or more in the title: 1.25x their channels\' normal Short (a 89% chance it beats it)' }]);
  const none = withShorts({ shorts: [shortIdea({ format_read: { enough: false, n: 1, channels: 1, chance_above: null } })] });
  assert.deepEqual(tile(none, 'rs-fan').facts, []);
});

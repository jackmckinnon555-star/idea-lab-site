// An idea says more when it is opened: the video from start to finish in a paragraph or two, how the
// session runs step by step, and other ways to run it, so the idea is a starting point and not one script.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSet, detailOf, optionsOf } from '../lib/set.mjs';
import { ideaTheme, storyShape } from '../lib/themes.mjs';
import { glanceModel } from '../lib/glance.mjs';
import { groupPage, ideaPage } from '../lib/glance-render.mjs';
import { gameCard, ideaCard, latchCard, moreBlock, shortCard } from '../lib/render.mjs';

const W = '2026-11-30';
const DETAIL = ['It opens on the draw: nobody knows who the cheater is.', 'It turns when the leader is caught out.'];
const OPTIONS = [
  { name: 'Teams of two', text: 'Pairs share one score. The best pair wins.' },
  { name: 'One long round', text: 'No series: a single round, and the most points wins.' },
  { name: 'A forfeit', text: 'Last place builds the winner a statue.' },
];

test('a paragraph list and an option list are read cleanly, and anything else reads as nothing', () => {
  assert.deepEqual(detailOf({ detail: ['  One.  ', '', 7, 'Two.'] }), ['One.', 'Two.']);
  assert.deepEqual(detailOf({ detail: 'one string' }), []);
  assert.deepEqual(detailOf({}), []);
  assert.deepEqual(optionsOf({ options: [{ name: ' Pairs ', text: ' Two a side. ' }, { name: 'No text' }, null, 'x', { name: '', text: 'no name' }] }), [{ name: 'Pairs', text: 'Two a side.' }]);
  assert.deepEqual(optionsOf({ options: { name: 'a', text: 'b' } }), []);
  assert.deepEqual(optionsOf({}), []);
});

test('the weekly check asks every idea for its detail and its options, and holds their shape', () => {
  const idea = (extra = {}) => ({ id: 'x', title: 'X', game: 'G', thumbnail: 't', priority: 'more', tags: ['a'], beats: ['1', '2', '3'], format: 'f', contest: 'The most points wins.', evidence: { level: 'good' }, ...extra });
  const set = (i, kind = 'lane') => ({ week: W, created_at: 'now', summary: 's', sections: [{ id: 'ssundee', kind, name: 'SSundee', title: 't', intro: 'i', ideas: [i] }] });
  const said = (i, kind) => checkSet(set(i, kind)).filter((p) => /"detail"|"options"|option "/.test(p));
  assert.deepEqual(said(idea({ detail: DETAIL, options: OPTIONS })), []);
  // asked for on a lane and on a spotlight tab, in a video's words
  assert.ok(said(idea({ options: OPTIONS })).some((p) => /^ssundee \/ x: no "detail" \(how the video goes/.test(p)));
  assert.ok(said(idea({ detail: DETAIL })).some((p) => /^ssundee \/ x: no "options" \(two to six other ways to run it/.test(p)));
  assert.equal(said(idea({}), 'spotlight').length, 2);
  // and, since the owner asked for it on 4 Dec 2026, of a game to build, in a game's words
  assert.ok(said(idea({}), 'games').some((p) => /^ssundee \/ x: no "detail" \(how a first session plays/.test(p)));
  assert.ok(said(idea({}), 'games').some((p) => /^ssundee \/ x: no "options" \(two to six other ways to build it/.test(p)));
  assert.deepEqual(said(idea({ detail: DETAIL, options: OPTIONS }), 'games'), []);
  // the shape: one to three paragraphs of words; two to six options, each a name and a text, no name twice
  assert.ok(said(idea({ detail: 'one string', options: OPTIONS })).some((p) => /"detail" is one to three short paragraphs/.test(p)));
  assert.ok(said(idea({ detail: ['  '], options: OPTIONS })).some((p) => /"detail" is one to three short paragraphs/.test(p)));
  assert.ok(said(idea({ detail: ['a', 'b', 'c', 'd'], options: OPTIONS })).some((p) => /"detail" is one to three short paragraphs/.test(p)));
  assert.ok(said(idea({ detail: DETAIL, options: [OPTIONS[0]] })).some((p) => /"options" is two to six other ways/.test(p)));
  assert.ok(said(idea({ detail: DETAIL, options: [...OPTIONS, ...OPTIONS.map((o) => ({ ...o, name: `${o.name} again` })), { name: 'Seventh', text: 'One too many.' }] })).some((p) => /"options" is two to six other ways/.test(p)));
  assert.ok(said(idea({ detail: DETAIL, options: [OPTIONS[0], { name: '', text: 'No name.' }] })).some((p) => /"options" is two to six other ways/.test(p)));
  assert.ok(said(idea({ detail: DETAIL, options: [OPTIONS[0], { name: 'teams of TWO', text: 'Again.' }] })).some((p) => /option "teams of TWO" is there twice/.test(p)));
  // a game idea is held to the same shape
  assert.ok(said(idea({ detail: 'one string', options: OPTIONS }), 'games').some((p) => /"detail" is one to three short paragraphs/.test(p)));
  // plain words only: nothing here is filled in or linked by the code, so a token, a link or a typed figure is refused
  const plain = /"detail" and "options" are plain words/;
  assert.ok(said(idea({ detail: ['It got {v:abcdefghijk} last week.'], options: OPTIONS })).some((p) => plain.test(p)));
  assert.ok(said(idea({ detail: DETAIL, options: [OPTIONS[0], { name: 'Elsewhere', text: 'See [the page](https://example.test/x).' }] })).some((p) => plain.test(p)));
  assert.ok(said(idea({ detail: ['His last one ran at 1.4x his normal.'], options: OPTIONS })).some((p) => plain.test(p)));
  assert.ok(said(idea({ detail: DETAIL, options: [OPTIONS[0], { name: 'Bigger', text: 'The source has 3.2M views.' }] })).some((p) => plain.test(p)));
  assert.equal(said(idea({ detail: ['Two against two on a five by five card, best of 3.'], options: OPTIONS })).some((p) => plain.test(p)), false);
});

const RUNGS = [{ n: '1', text: 'One dummy. Nothing happens.' }, { n: '10', text: 'Ten. It wobbles.' }, { n: '1,000', text: 'A thousand. It all goes.' }];
const aShort = (extra = {}) => ({ id: 's1', title: '1 Dummy vs 1,000 Dummies', hook: 'One dummy and a counter reading 1.', priority: 'first', tags: ['Count'], format: 'a count that climbs', ladder: RUNGS, payoff: 'The floor goes. Cut.', family_friendly: true, ...extra });

test('a Short is asked for the same two things in a Short\'s words, and they are read for the theme rule', () => {
  const set = (s) => ({ week: W, created_at: 'now', summary: 's', sections: [{ id: 'ragdoll-shorts', kind: 'shorts', name: 'Ragdoll Shorts', title: 't', intro: 'i', format: { name: 'A count that climbs', steps: RUNGS }, shorts: [s] }] });
  const said = (s) => checkSet(set(s)).filter((p) => /"detail"|"options"|option "|theme/.test(p));
  assert.deepEqual(said(aShort({ detail: DETAIL, options: OPTIONS })), []);
  const bare = said(aShort());
  assert.ok(bare.some((p) => /^ragdoll-shorts \/ s1: no "detail" \(how the Short is shot and cut/.test(p)), bare.join(' | '));
  assert.ok(bare.some((p) => /^ragdoll-shorts \/ s1: no "options" \(two to six other ways to shoot it/.test(p)));
  assert.ok(said(aShort({ detail: DETAIL, options: [OPTIONS[0]] })).some((p) => /"options" is two to six other ways/.test(p)));
  assert.ok(said(aShort({ detail: ['The source has 3.2M views.'], options: OPTIONS })).some((p) => /plain words/.test(p)));
  assert.ok(said(aShort({ detail: DETAIL, options: [OPTIONS[0], { name: 'Demon mode', text: 'Harder.' }] })).some((p) => /uses a theme we do not build on \(demon\)/.test(p)));
});

test('the theme and the roleplay rules read the detail and the options too', () => {
  assert.equal(ideaTheme({ title: 'Fine', detail: ['A trip through hell and back.'] }), 'hell');
  assert.equal(ideaTheme({ title: 'Fine', options: [{ name: 'Demon mode', text: 'Harder.' }] }), 'demon');
  assert.equal(ideaTheme({ title: 'Fine', options: [{ name: 'Harder', text: 'The devil is in the last round.' }] }), 'devil');
  assert.equal(ideaTheme({ title: 'Fine', detail: DETAIL, options: OPTIONS }), null);
  assert.equal(storyShape({ title: 'Fine', detail: ['Everyone role-plays a shopkeeper.'] }), 'role-plays');
  assert.equal(storyShape({ title: 'Fine', options: [{ name: 'Story mode', text: 'Play it through.' }] }), 'story mode');
  assert.equal(storyShape({ title: 'Fine', detail: DETAIL, options: OPTIONS }), null);
});

const video = (id) => ({ video_id: id, title: `Video ${id}`, channel: 'Someone', views: 1234567, url: `https://www.youtube.com/watch?v=${id}` });
const U = '<u>x</u> & "y"';
const week = () => ({ week: W, sections: [
  { id: 'ssundee', kind: 'lane', name: 'SSundee', title: 'For the main channel', ideas: [
    { id: 'cheater', priority: 'first', title: 'One of Us is CHEATING', game: 'Minecraft', contest: 'Whoever names the cheater wins.', thumbnail: 'A build with one odd block.',
      why_now: `It is working ${U}: [a video did well](https://example.test/v).`,
      beats: ['Draw the cheater in secret.', `Build for ten minutes ${U}`, 'Vote.'], detail: [...DETAIL, `The vote ${U}`], options: [...OPTIONS, { name: `Name ${U}`, text: `Text ${U}` }],
      big: { value: '1.11x', label: 'his normal, expected', tone: 'lean' }, evidence: { level: 'some', chips: [] }, lead: video('aaaaaaaaaaa') },
    { id: 'bare', priority: 'more', title: 'Nothing more to say', game: 'Roblox', contest: 'First to ten wins.', beats: ['One.', 'Two.', 'Three.'],
      big: { value: '1x', label: 'his normal, expected', tone: 'plain' }, evidence: { level: 'open', chips: [] }, lead: video('bbbbbbbbbbb') },
  ] },
  { id: 'all-out-games', kind: 'games', name: 'All Out games', ideas: [
    { id: 'ao-toy', priority: 'more', title: 'Toy Box', video_title: 'The Toy Nobody Has Yet', pitch: 'A new toy every round.', contest: 'First to ten wins.', thumbnail: 'A box.', alt_titles: [], beats: ['Open the box.', 'Use the toy.', 'Score.'], detail: ['A first session is three rounds.'], options: OPTIONS, why_now: 'Toys are everywhere.',
      big: { value: '26K', label: 'plays a day for the nearest game', tone: 'plain' }, topic: { name: 'A new toy', grade: 'unicorn', why: 'no videos yet', reading: { staying: 'unknown', thumbs: [] } } },
  ] },
] });
const model = () => glanceModel(week(), { main: 'https://main.test' });
const find = (m, id) => m.groups.flatMap((g) => g.tiles).find((t) => t.id === id);
const count = (html, piece) => html.split(piece).length - 1;

test('an idea\'s tile carries what its own page adds: the steps, the detail and the options', () => {
  const m = model();
  const t = find(m, 'cheater');
  assert.deepEqual(t.beats, ['Draw the cheater in secret.', `Build for ten minutes ${U}`, 'Vote.']);
  assert.deepEqual(t.detail, [...DETAIL, `The vote ${U}`]);
  assert.deepEqual(t.options.map((o) => o.name), ['Teams of two', 'One long round', 'A forfeit', `Name ${U}`]);
  // the argument for the idea comes along as written, links and all
  assert.equal(t.why, `It is working ${U}: [a video did well](https://example.test/v).`);
  // an idea that says no more still has its steps
  assert.deepEqual(find(m, 'bare').detail, []);
  assert.deepEqual(find(m, 'bare').options, []);
  assert.equal(find(m, 'bare').beats.length, 3);
  assert.equal(find(m, 'bare').why, '');
  // a game to build carries all of it too: how a round plays, in depth, other ways to build it
  assert.deepEqual(find(m, 'ao-toy').beats, ['Open the box.', 'Use the toy.', 'Score.']);
  assert.deepEqual(find(m, 'ao-toy').detail, ['A first session is three rounds.']);
  assert.equal(find(m, 'ao-toy').options.length, 3);
  assert.equal(find(m, 'ao-toy').why, 'Toys are everywhere.');
});

test('an idea\'s page says more under the pictures: in depth, how the session runs, other ways to run it', () => {
  const m = model();
  const g = m.groups.find((x) => x.id === 'ssundee');
  const html = ideaPage(m, g, find(m, 'cheater'), { at: 1, of: 2 });
  assert.equal(count(html, '<section class="more">'), 1);
  assert.match(html, /<div class="depth"><h2>In depth<\/h2><p>It opens on the draw: nobody knows who the cheater is\.<\/p><p>It turns when the leader is caught out\.<\/p><p>The vote &lt;u&gt;x&lt;\/u&gt; &amp; &quot;y&quot;<\/p><\/div>/);
  assert.match(html, /<div class="runs"><h2>How the session runs<\/h2><ol><li>Draw the cheater in secret\.<\/li><li>Build for ten minutes &lt;u&gt;x&lt;\/u&gt; &amp; &quot;y&quot;<\/li><li>Vote\.<\/li><\/ol><\/div>/);
  assert.match(html, /<div class="ways"><h2>Other ways to run it<\/h2><ul><li><b>Teams of two<\/b><span>Pairs share one score\. The best pair wins\.<\/span><\/li>/);
  assert.match(html, /<li><b>Name &lt;u&gt;x&lt;\/u&gt; &amp; &quot;y&quot;<\/b><span>Text &lt;u&gt;x&lt;\/u&gt; &amp; &quot;y&quot;<\/span><\/li><\/ul><\/div>/);
  assert.ok(!html.includes('<u>'), 'a typed tag reached the page as markup');
  // the argument for the idea leads the blocks, across the full width, its links kept as links and nothing else let through
  assert.match(html, /<div class="why"><h2>Why now<\/h2><p>It is working &lt;u&gt;x&lt;\/u&gt; &amp; &quot;y&quot;: <a href="https:\/\/example\.test\/v" target="_blank" rel="noopener">a video did well<\/a>\.<\/p><\/div>/);
  // in reading order: the pictures and the short lines, then the blocks, then the way to the neighbours
  const at = (piece) => html.indexOf(piece);
  assert.ok(at('<b>The contest.</b>') < at('<section class="more">'));
  assert.ok(at('<h2>Why now</h2>') < at('<h2>In depth</h2>'));
  assert.ok(at('<h2>In depth</h2>') < at('<h2>How the session runs</h2>') && at('<h2>How the session runs</h2>') < at('<h2>Other ways to run it</h2>'));
  assert.ok(at('<h2>Other ways to run it</h2>') < at('<nav class="steps"'));
  // the steps and the argument are on this page now, so the button to the full card promises what is left
  assert.match(html, />The in-depth card: the numbers, backing and sources<\/a>/);
  // an idea with no detail and no options shows its steps alone
  const bare = ideaPage(m, g, find(m, 'bare'), { at: 2, of: 2 });
  assert.match(bare, /<section class="more">\s*<div class="runs"><h2>How the session runs<\/h2>/);
  assert.ok(!bare.includes('In depth') && !bare.includes('Other ways to run it') && !bare.includes('Why now'));
  // a game to build says the same things in a game's words, each in its own closed section (14 Dec 2026):
  // why it could work, how a round plays (in depth first, then the steps), and other ways to build it
  const toy = ideaPage(m, g, find(m, 'ao-toy'), { at: 1, of: 1 });
  assert.match(toy, /<details class="gfold"><summary>Why it could work<\/summary><div class="fb"><p>Toys are everywhere\.<\/p>/);
  assert.match(toy, /<details class="gfold"><summary>How a round plays<\/summary><div class="fb"><p>A first session is three rounds\.<\/p><ol><li>Open the box\.<\/li>/);
  assert.match(toy, /<details class="gfold"><summary>Other ways to build it<\/summary><div class="fb"><ul class="list"><li><b>Teams of two<\/b>/);
  assert.ok(!toy.includes('Other ways to run it') && !toy.includes('How the session runs'));
  // the cards stay a picture, a title and a line: the blocks are on the idea's own page only
  const tab = groupPage(m, g);
  assert.ok(!tab.includes('class="more"') && !tab.includes('Other ways to run it') && !tab.includes('It opens on the draw'));
});

test('the full card carries the same two blocks in its opened part, after the steps', () => {
  const TREND = { enough: false, n: 2, channels: 2 }; // too few to test: the card says so and moves on
  const idea = { ...week().sections[0].ideas[0], why_now: 'It is working now.', tags: ['Minecraft'], format: 'find the cheater', trend: TREND };
  const html = ideaCard(idea, week().sections[0], week());
  assert.match(html, /<div class="wide depth"><h4>In depth<\/h4><p>It opens on the draw: nobody knows who the cheater is\.<\/p>/);
  assert.match(html, /<div class="wide ways"><h4>Other ways to run it<\/h4><ul><li><b>Teams of two\.<\/b> Pairs share one score\. The best pair wins\.<\/li>/);
  assert.match(html, /<li><b>Name &lt;u&gt;x&lt;\/u&gt; &amp; &quot;y&quot;\.<\/b> Text &lt;u&gt;x&lt;\/u&gt; &amp; &quot;y&quot;<\/li>/);
  const at = (piece) => html.indexOf(piece);
  assert.ok(at('How the session runs') < at('<h4>In depth</h4>') && at('<h4>In depth</h4>') < at('<h4>Other ways to run it</h4>'));
  // the opened part has one label, whatever it holds (7 Dec 2026: the argument leads it; test/card.test.mjs)
  assert.match(html, /<summary>Why now, how it runs and the numbers<\/summary>/);
  const bare = ideaCard({ ...week().sections[0].ideas[1], why_now: 'It is working now.', tags: ['Roblox'], thumbnail: 'A thing.', trend: TREND }, week().sections[0], week());
  assert.ok(!bare.includes('In depth') && !bare.includes('Other ways to run it'));
  assert.match(bare, /<summary>Why now, how it runs and the numbers<\/summary>/);
});

test('the full card says, on its top line, whether an idea is carried over or new this week', () => {
  const TREND = { enough: false, n: 2, channels: 2 };
  const section = week().sections[0];
  const fresh = { ...section.ideas[0], why_now: 'It is working now.', tags: ['Minecraft'], format: 'find the cheater', trend: TREND };
  const kept = { ...fresh, id: 'kept', carried: '2026-11-30' };
  const carrying = { ...week(), week: '2026-12-07', sections: [{ ...section, ideas: [fresh, kept] }] };
  assert.match(ideaCard(kept, section, carrying), /<div class="kind">[^<]*find the cheater · Carried over from 30 Nov</);
  assert.match(ideaCard(fresh, section, carrying), /<div class="kind">[^<]*find the cheater · New this week</);
  // a week that carries nothing has nothing to tell apart, so it says neither
  const plain = ideaCard(fresh, section, week());
  assert.ok(!plain.includes('New this week') && !plain.includes('Carried over'));
});

test('a Short\'s page says more under its pitch: where it comes from, in depth and other ways to shoot it, before the Short it borrows from', () => {
  const shorts = { id: 'ragdoll-shorts', kind: 'shorts', name: 'Ragdoll Shorts', title: 'Shorts', shorts: [
    aShort({ detail: DETAIL, options: OPTIONS, from: `Count ladders travel ${U}: [one drew a crowd](https://example.test/s).`, big: { value: '19M', label: 'views on the Short it borrows from', tone: 'plain' }, lead: { ...video('ccccccccccc'), short: true } }),
    aShort({ id: 's2', title: 'Bare', format: 'another count', big: { value: '2M', label: 'views', tone: 'plain' }, lead: { ...video('ddddddddddd'), short: true } }),
  ] };
  const m = glanceModel({ week: W, sections: [shorts] }, { main: 'https://main.test' });
  const g = m.groups.find((x) => x.tiles.some((t) => t.id === 's1'));
  const html = ideaPage(m, g, find(m, 's1'), { at: 1, of: 2 });
  assert.equal(count(html, '<section class="more">'), 1);
  assert.match(html, /<div class="why"><h2>Where it comes from<\/h2><p>Count ladders travel &lt;u&gt;x&lt;\/u&gt; &amp; &quot;y&quot;: <a href="https:\/\/example\.test\/s" target="_blank" rel="noopener">one drew a crowd<\/a>\.<\/p><\/div>/);
  assert.match(html, /<div class="depth"><h2>In depth<\/h2><p>It opens on the draw/);
  assert.match(html, /<div class="ways"><h2>Other ways to shoot it<\/h2><ul><li><b>Teams of two<\/b>/);
  // its steps are the climb in the pitch itself, so they are not printed a second time
  assert.ok(!html.includes('How the session runs') && !html.includes('How a round plays') && !html.includes('Other ways to run it'));
  const at = (piece) => { const k = html.indexOf(piece); assert.ok(k >= 0, piece); return k; };
  assert.ok(at('<b>First second.</b>') < at('<section class="more">') && at('<section class="more">') < at('<h2>Borrowed from</h2>'));
  // a Short that says no more has no empty block
  const bare = ideaPage(m, g, find(m, 's2'), { at: 2, of: 2 });
  assert.ok(!bare.includes('class="more"'));
});

test('a game\'s cards and a Short\'s card carry the blocks in their own words', () => {
  const more = { detail: DETAIL, options: OPTIONS };
  assert.match(moreBlock(more), /<h4>In depth<\/h4>.*<h4>Other ways to run it<\/h4>/s);
  assert.match(moreBlock(more, 'games'), /<h4>In depth<\/h4>.*<h4>Other ways to build it<\/h4>/s);
  assert.match(moreBlock(more, 'shorts'), /<h4>In depth<\/h4>.*<h4>Other ways to shoot it<\/h4>/s);
  assert.equal(moreBlock({}, 'games'), '');
  // a Short's full card
  const short = shortCard(aShort({ ...more, from: 'From somewhere.', big: { value: '19M', label: 'views', tone: 'plain' } }));
  assert.match(short, /<div class="wide depth"><h4>In depth<\/h4>/);
  assert.match(short, /<div class="wide ways"><h4>Other ways to shoot it<\/h4><ul><li><b>Teams of two\.<\/b>/);
  assert.match(short, /<summary>In depth, other ways to shoot it and where it comes from<\/summary>/);
  assert.match(shortCard(aShort({ from: 'From somewhere.', big: { value: '19M', label: 'views', tone: 'plain' } })), /<summary>Where it comes from<\/summary>/);
  // the fold's label is one list, with one "and"
  const titled = { from: 'From somewhere.', big: { value: '19M', label: 'views', tone: 'plain' }, alt_titles: ['Another title'] };
  assert.match(shortCard(aShort({ ...more, ...titled })), /<summary>In depth, other ways to shoot it, other titles and where it comes from<\/summary>/);
  assert.match(shortCard(aShort(titled)), /<summary>Other titles and where it comes from<\/summary>/);
  // a game: the card on the main channel's page and the one on the games tab
  const games = { id: 'all-out-games', kind: 'games', name: 'All Out games', title: 'Games', ideas: [] };
  const set = { week: W, sections: [games], model: { market: {}, fit: {}, outliers: {} } };
  const part = { videos: 1, channels: 1, views30: 1200000, views_prev30: 300000, videos_year: 1 };
  const game = { id: 'ao-toy', title: 'Toy Box', game: 'Toy Box', video_title: 'The Toy Nobody Has Yet', pitch: 'A new toy every round.', contest: 'First to ten wins.', thumbnail: 'A box.', priority: 'more', tags: ['Toys'],
    beats: ['Open the box.', 'Use the toy.', 'Score.'], why_now: 'Toys are everywhere.', build: { size: 'small', text: 'One room and a box.' }, evidence: { level: 'some', chips: [] }, backing: [], ...more,
    big: { value: '26K', label: 'plays a day for the nearest game', tone: 'plain' }, latch_big: { value: '62%', label: 'chance the first video beats his normal', tone: 'up' },
    topic: { name: 'A new toy', kind: 'creature', source: 'kids-youtube', alternatives: [], seen: [], grade: 'strong', why: 'six channels posted it', asked: [],
      reading: { videos: 1, videos30: 1, channels30: 1, views30: 1200000, views_prev30: 300000, long: part, shorts: { ...part, videos: 0, channels: 0 }, quarters: [1, 0, 0, 0], old_share: 0, staying: 'rising', thumbs: [] } } };
  // since 14 Dec 2026 each sits in its own closed section, under the same heading as on the summary page
  for (const html of [latchCard(game, games, set), gameCard(game, games, set)]) {
    assert.match(html, /<summary>How a round plays<\/summary><div class="open"><div class="wide"><p>It opens on the draw/);
    assert.match(html, /<summary>Other ways to build it<\/summary><div class="open"><div class="wide"><ul><li><b>Teams of two\.<\/b>/);
    const at = (piece) => html.indexOf(piece);
    assert.ok(at('<summary>How a round plays</summary>') < at('<summary>Other ways to build it</summary>'));
    assert.ok(!/NaN|undefined/.test(html));
  }
});

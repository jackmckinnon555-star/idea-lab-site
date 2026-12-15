// The owner's decision of 14 Dec 2026 (SSundee Plus shows every idea that passes the rules) and the
// display fixes from the site review of the same day (research_notes/Monday search 2026-12-14/site-review.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { NO_READ, OPEN_SECTIONS, heldWhy, isBacked, withBar } from '../lib/backed.mjs';
import { NOT_VIEWSTATS } from '../lib/set.mjs';
import { sectionPage, ideaCard } from '../lib/render.mjs';
import { checkFirst, firstSentence, glanceModel } from '../lib/glance.mjs';
import { groupPage, tile } from '../lib/glance-render.mjs';

const W = '2026-12-14';
const video = (id) => ({ video_id: id, title: `Video ${id}`, channel: 'Someone', views: 1234567, url: `https://www.youtube.com/watch?v=${id}` });
const CHANCE = { strong: 0.93, good: 0.8, some: 0.66, open: 0.52, against: 0.2 };
const idea = (id, level, over = {}) => ({
  id, priority: 'more', title: `Title of ${id}`, game: 'A Game', format: `format ${id}`, tags: ['Roblox'], when: 'Play today',
  contest: 'The most points wins.', thumbnail: 'A thing.', alt_titles: [], why_now: 'It is working.',
  beats: ['One.', 'Two.', 'Three.'], detail: ['It opens on the draw.'], options: [],
  big: { value: '1.11x', label: 'his normal, expected', tone: 'lean' }, evidence: { level, chance_above: CHANCE[level], chips: [] },
  backing: [], lead: video('aaaaaaaaaaa'), proof: [], ...over,
});
const MODEL = { market: { videos: 22859, pages: 1519 }, fit: { n_videos: 247 }, outliers: { n: 1640 }, catalog: { videos: 3640 } };
const lane = (ideas, over = {}) => ({ id: 'ssundee', kind: 'lane', name: 'SSundee', title: 'For the main channel', intro: 'Notes.', ideas, ...over });
const plus = (ideas, over = {}) => lane(ideas, { id: 'ssundee-plus', name: 'SSundee Plus', title: 'For SSundee Plus', ...over });
const setOf = (sections) => ({ week: W, sections, model: MODEL });
// The channel-wide group on Plus with no market: every new game gets the same read.
const plusDefault = { multiple: 1.05, lo: 0.8, hi: 1.3, chance_above: 0.57, market_used: false, his: { videos: 7 } };

// ---- A: SSundee Plus shows every idea that passes the rules --------------------------------------
test('on SSundee Plus an idea without a clear read is shown open with a plain label; one the numbers lean against is still held', () => {
  assert.deepEqual(OPEN_SECTIONS, ['ssundee-plus']);
  const raw = setOf([
    lane([idea('a', 'good', { priority: 'first' }), idea('b', 'open')]),
    plus([idea('p1', 'good', { priority: 'first' }), idea('p2', 'open'), idea('p3', 'against'), idea('p4', 'open', { evidence: { level: 'open', chance_above: null, chips: [] } })]),
  ]);
  const out = withBar(raw);
  // the main channel keeps the clear-read fold
  assert.deepEqual(out.sections[0].ideas.map((i) => i.id), ['a']);
  assert.deepEqual(out.sections[0].held.map((i) => i.id), ['b']);
  assert.equal(out.sections[0].ideas[0].no_read, undefined);
  // Plus shows the open ones, labelled; "against" stays folded
  const p = out.sections[1];
  assert.deepEqual(p.ideas.map((i) => i.id), ['p1', 'p2', 'p4']);
  assert.deepEqual(p.held.map((i) => i.id), ['p3']);
  assert.equal(p.ideas[0].no_read, undefined, 'a clear read carries no label');
  assert.equal(p.ideas[1].no_read, NO_READ);
  assert.equal(NO_READ, 'No read on this channel yet');
  // the bar itself is unchanged: an open Plus idea still does not clear it (so it is never a first pick)
  assert.equal(isBacked(idea('x', 'open'), p), false);

  // the summary tile and the in-depth card both carry the label
  const m = glanceModel(out, { main: '' });
  const g = m.groups.find((x) => x.id === 'ssundee-plus');
  const t = g.tiles.find((x) => x.id === 'p2');
  assert.equal(t.no_read, NO_READ);
  assert.match(tile(t, { href: '/x/' }), /<span class="noread">No read on this channel yet<\/span>/);
  assert.ok(!tile(g.tiles.find((x) => x.id === 'p1'), { href: '/x/' }).includes('class="noread"'));
  const page = groupPage(m, g);
  assert.ok(page.indexOf('id="p2"') < page.indexOf('<details class="held">'), 'shown above the fold');
  const html = sectionPage(out, p, out);
  const fold = html.indexOf('id="not-backed"');
  assert.ok(html.indexOf('id="p2"') < fold && html.indexOf('id="p3"') > fold);
  assert.match(ideaCard(p.ideas[1], p, out), /<p class="noread">No read on this channel yet<\/p>/);
  assert.ok(!ideaCard(p.ideas[0], p, out).includes('class="noread"'));
});

// ---- B6: a channel default is not repeated as a percentage on every card --------------------------
test('a held idea whose read is only the channel default says "No read on this channel yet", not the same percentage', () => {
  const held = (id) => idea(id, 'open', { evidence: { level: 'open', chance_above: 0.57, chips: [] }, estimate: plusDefault });
  const out = withBar(setOf([lane([idea('a', 'good', { priority: 'first' }), held('h1'), held('h2'), idea('h3', 'open'), idea('h4', 'against')])]));
  const why = Object.fromEntries(out.sections[0].held.map((i) => [i.id, i.held_why]));
  assert.equal(why.h1, NO_READ);
  assert.equal(why.h2, NO_READ);
  assert.equal(why.h3, 'No clear read yet: a 52% chance it beats his normal', 'a read of its own keeps its figure');
  assert.equal(why.h4, 'Numbers lean against: a 20% chance it beats his normal');
  // one idea alone on that read is not a repeat, so it keeps its figure; so does one with the market counted
  assert.equal(heldWhy(held('solo'), lane([])), 'No clear read yet: a 57% chance it beats his normal');
  const marketed = (id) => idea(id, 'open', { evidence: { level: 'open', chance_above: 0.57, chips: [] }, estimate: { ...plusDefault, market_used: true } });
  const out2 = withBar(setOf([lane([marketed('m1'), marketed('m2')])]));
  assert.ok(out2.sections[0].held.every((i) => /57%/.test(i.held_why)));
});

// ---- B1, B2: the ViewStats flag -----------------------------------------------------------------
test('an idea not from ViewStats carries a quiet tag on its summary tile and in-depth card, and "Check first" skips the flag', () => {
  const caution = `${NOT_VIEWSTATS}it shows no outlier on this game; the case is his own record. Set the duel rules before the start (armour or not), so the sword decides it.`;
  const flagged = idea('vs', 'good', { priority: 'first', caution });
  const out = withBar(setOf([lane([flagged, idea('ok', 'good', { caution: 'Check the map first. Then more.' })])]));
  const m = glanceModel(out, { main: '' });
  const t = m.groups[0].tiles.find((x) => x.id === 'vs');
  assert.equal(t.not_viewstats, true);
  assert.match(tile(t, { href: '/x/' }), /<span class="vs">Not from ViewStats<\/span>/);
  const plain = m.groups[0].tiles.find((x) => x.id === 'ok');
  assert.equal(plain.not_viewstats, false);
  assert.ok(!tile(plain, { href: '/x/' }).includes('Not from ViewStats'));
  // "Check first" is the real check, not the flag
  assert.equal(t.caution, 'Set the duel rules before the start (armour or not), so the sword decides it.');
  assert.equal(checkFirst(caution), 'Set the duel rules before the start (armour or not), so the sword decides it.');
  assert.equal(checkFirst(`${NOT_VIEWSTATS}only the flag here.`), '');
  // the in-depth card says it in its visible head, above the fold
  const card = ideaCard(out.sections[0].ideas[0], out.sections[0], out);
  const tag = card.indexOf('<span class="tag vs">Not from ViewStats</span>');
  assert.ok(tag > 0 && tag < card.indexOf('<details'));
  assert.ok(!ideaCard(out.sections[0].ideas[1], out.sections[0], out).includes('Not from ViewStats'));
});

// ---- B3: a "!" inside a name does not end the sentence ------------------------------------------
test('a sentence ends at a full stop followed by a space and a capital, not at a "!" in a name', () => {
  assert.equal(firstSentence('Make The Logo! is a small game, so the bet is on him. It is cheap.'), 'Make The Logo! is a small game, so the bet is on him.');
  assert.equal(firstSentence('It runs at 1.02x. Next one.'), 'It runs at 1.02x.');
  assert.equal(firstSentence('Ends here. and goes on.'), 'Ends here. and goes on.');
  assert.equal(firstSentence('One only.'), 'One only.');
});

// ---- B4, B5, B7: the topic number, the two folds, the headings ----------------------------------
const topicGame = (id, over = {}) => ({
  id, priority: 'more', title: `Game ${id}`, video_title: `Video ${id}`, tags: ['Fishing'], pitch: 'Fish deep. Win.', contest: 'Biggest catch wins.',
  thumbnail: 't', alt_titles: [], build: { size: 'small', text: 'One lake.' }, evidence: { level: 'open', chips: [] }, beats: ['a'],
  big: { value: '26K', label: 'plays a day', tone: 'up' },
  topic: { name: `Topic ${id}`, grade: 'strong', why: 'many', reading: { thumbs: [video('bbbbbbbbbbb')] } },
  ...over,
});
test('a topic not read against normal shows its 30-day views as views in 30 days', () => {
  const unread = topicGame('ban', {
    latch_big: { value: '61.4M', label: 'views on it in 30 days. Too few of its videos are on channels we can measure to say how they compare with normal', tone: 'plain' },
    virality: { level: 'up', lift: { n: 1, channels: 1, enough: false }, reach: { views30: 61375141, views_prev30: 49261528, videos30: 88 } },
  });
  const read = topicGame('derby', {
    latch_big: { value: '1.23x', label: "what a video on it gets against its own channel's normal (likely 1.07x to 1.4x)", tone: 'up' },
    virality: { level: 'up', lift: { lift: 1.23, lo: 1.07, hi: 1.4 }, reach: { views30: 13867813, views_prev30: 4676046, videos30: 190 } },
  });
  const games = { id: 'all-out-games', kind: 'games', name: 'All Out games', title: 'Games', intro: 'i', ideas: [read, unread] };
  const m = glanceModel(setOf([lane([idea('a', 'good', { priority: 'first' })]), games]), { main: '' });
  const tiles = m.groups[0].tiles;
  const n1 = tiles.find((t) => t.id === 'ban').number;
  assert.equal(n1.label, 'views in 30 days');
  assert.equal(n1.also, '', 'the 30-day views are not said twice');
  const n2 = tiles.find((t) => t.id === 'derby').number;
  assert.equal(n2.label, "a video on it, against its channel's normal");
  assert.equal(n2.also, '13.9M views in 30 days');
});

test('a tab with two parts names each fold after its part, and a heading only says first picks lead when there are some', () => {
  const games = { id: 'all-out-games', kind: 'games', name: 'All Out games', title: 'Games', intro: 'i', ideas: [
    topicGame('up1', { virality: { level: 'up', lift: { lift: 1.3 } } }),
    topicGame('flat1', { virality: { level: 'flat', lift: { lift: 0.9 } } }),
  ] };
  const set = withBar(setOf([lane([idea('a', 'good'), idea('b', 'open')]), games]));
  const m = glanceModel(set, { main: '' });
  const g = m.groups[0];
  assert.equal(g.parts.length, 2);
  const html = groupPage(m, g);
  assert.match(html, /<summary>Games not backed yet <span>1 idea<\/span><\/summary>/);
  assert.match(html, /<summary>Videos not backed yet <span>1 idea<\/span><\/summary>/);
  assert.ok(!html.includes('<summary>Not backed yet'));
  // neither part has a first pick, so neither heading says first picks lead
  assert.ok(!/First picks lead|Build-first picks lead/.test(html));
  assert.equal(g.parts[0].line, 'Games we could build around what is being watched right now.');
  assert.equal(g.parts[1].line, 'The ideas with the strongest backing lead.');
  // a tab of one part keeps the plain name
  const one = withBar(setOf([plus([idea('p', 'against')])]));
  assert.match(groupPage(glanceModel(one, { main: '' }), glanceModel(one, { main: '' }).groups[0]), /<summary>Not backed yet <span>1 idea<\/span><\/summary>/);
  // with a first pick the clause is back
  const firsts = glanceModel(withBar(setOf([lane([idea('a', 'good', { priority: 'first' })])])), { main: '' });
  assert.equal(firsts.groups[0].line, 'First picks lead, then the ideas with the strongest backing.');
});

test('the in-depth games heading describes the real order: build-first picks, then the trending topics, the biggest wave first', () => {
  const virality = { level: 'up', window_days: 30, lift: { lift: 1.3, lo: 1.1, hi: 1.5, n: 10, channels: 5, share_above: 0.6 }, open: {}, reach: { views30: 1000000, views_prev30: 500000, videos30: 20 } };
  const games = { id: 'all-out-games', kind: 'games', name: 'All Out games', title: 'Games', intro: 'i', ideas: [topicGame('up1', { virality })] };
  const s = { ...setOf([lane([idea('a', 'good', { priority: 'first' })]), games]), model: { ...MODEL, fit: { n_videos: 247, n_features: 40, effects: [], cv: { skill_r2: 0.3 } } } };
  const html = sectionPage(s, s.sections[0], s);
  assert.ok(!html.includes('the most viral first'));
  assert.match(html, /the biggest wave \(views on it in the last 30 days\) first/);
});

// ---- B8: on a lane tab the long fold is one ranked list (14 Dec 2026; it sat on shelves before) --
test('a fold of more than 12 video ideas on a lane tab is one list in rank order, no shelf headings, each card naming its shelf, in both versions', () => {
  const shelves = ['Racing', 'Sports'];
  // written weakest first, so rank order is the reverse of the written order
  const many = Array.from({ length: 14 }, (_, k) => idea(`h${k}`, 'against', { shelf: shelves[k % 2], evidence: { level: 'against', chance_above: 0.05 + 0.01 * k, chips: [] } }));
  const sec = plus([idea('p', 'good', { priority: 'first', shelf: 'Racing' }), ...many], { shelves });
  const set = withBar(setOf([sec]));
  const s = set.sections[0];
  assert.equal(s.held.length, 14);
  const want = many.map((i) => i.id).reverse();
  const html = sectionPage(set, s, set);
  const fold = html.slice(html.indexOf('id="not-backed"'));
  assert.ok(!html.includes('class="shelf"') && !html.includes('class="shelves"') && !html.includes('held-shelf-'));
  const order = (text, ids) => ids.map((id) => text.indexOf(` id="${id}"`));
  const at = order(fold, want);
  assert.ok(at.every((v, k) => v > 0 && (k === 0 || v > at[k - 1])), 'in-depth fold in rank order');
  assert.match(fold, /<b>#1 of 14 not backed<\/b>/);
  assert.match(fold, /<div class="kind"><span class="cat">Sports<\/span>/);
  const m = glanceModel(set, { main: '' });
  const page = groupPage(m, m.groups[0]);
  const gfold = page.slice(page.indexOf('<details class="held">'));
  assert.ok(!page.includes('class="shelf"') && !page.includes('class="shelves"') && !page.includes('held-shelf-'));
  assert.deepEqual(m.groups[0].parts[0].held.map((t) => t.id), want);
  assert.match(gfold, /<span class="kick"><span class="cat">(Racing|Sports)<\/span>/);
});

test('an SSundee Plus idea shown without a clear read is never a first pick, so never a top pick', () => {
  const out = withBar(setOf([plus([idea('p1', 'open', { priority: 'first' }), idea('p2', 'good', { priority: 'first' })])]));
  const p = out.sections[0];
  // First picks lead the tab (lib/rank.mjs), so the one that lost its mark falls in behind.
  assert.deepEqual(p.ideas.map((i) => [i.id, i.priority]), [['p2', 'first'], ['p1', 'more']]);
  const m = glanceModel(out, { main: '' });
  assert.deepEqual(m.first.map((t) => t.id), ['p2']);
});

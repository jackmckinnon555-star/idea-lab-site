// Shelves (the owner, 7 Dec 2026: "categorize the 41 games better without the filter"): a long tab's
// video ideas sit under category headings, with a row of links to each in place of a filter. A short
// tab stays one list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHELF_MIN, shelfName, shelvesOf } from '../lib/shelves.mjs';
import { checkSet } from '../lib/set.mjs';
import { sectionPage } from '../lib/render.mjs';
import { glanceModel } from '../lib/glance.mjs';
import { groupPage } from '../lib/glance-render.mjs';

const W = '2026-12-07';
const video = (id) => ({ video_id: id, title: `Video ${id}`, channel: 'Someone', views: 1234567, url: `https://www.youtube.com/watch?v=${id}` });
const idea = (id, over = {}) => ({
  id, priority: 'more', title: `Title of ${id}`, game: 'A Game', format: `format ${id}`, tags: ['Roblox'], when: 'Play today',
  contest: 'The most points wins.', thumbnail: 'A thing.', alt_titles: [], why_now: 'It is working.',
  beats: ['One.', 'Two.', 'Three.'], detail: ['It opens on the draw.'], options: [],
  big: { value: '1.11x', label: 'his normal, expected', tone: 'lean' }, evidence: { level: 'some', chips: [] }, backing: [], lead: video('aaaaaaaaaaa'), proof: [],
  ...over,
});
/**
 * A long tab: a first pick, then ideas on three shelves, written out of shelf order on purpose. Since
 * 14 Dec 2026 a lane tab is one ranked list (test/lane-rank.test.mjs), so the shelves are shown here
 * on a spotlight tab, the kind of video tab that still sits on them.
 */
const long = (over = {}) => ({
  id: 'weekly', kind: 'spotlight', name: 'SSundee', title: 'For the main channel', intro: 'Notes.',
  shelves: ['On All Out', 'Minecraft', 'Roblox: head to head'],
  ideas: [
    idea('pick', { priority: 'first', shelf: 'Minecraft', tags: ['Minecraft'] }),
    ...[1, 2, 3, 4, 5].map((k) => idea(`duel-${k}`, { shelf: 'Roblox: head to head' })),
    ...[1, 2, 3, 4, 5, 6].map((k) => idea(`mc-${k}`, { shelf: 'Minecraft', tags: ['Minecraft'] })),
    idea('ao-1', { shelf: 'On All Out', tags: ['All Out'] }),
    idea('ao-2', { shelf: 'On All Out', tags: ['All Out'] }),
  ],
  ...over,
});
const MODEL = { market: { videos: 22859, pages: 1519 }, fit: { n_videos: 247 }, outliers: { n: 1640 }, catalog: { videos: 3640 } };
const setOf = (sections) => ({ week: W, sections, model: MODEL });
const names = (shelves) => shelves.map((s) => `${s.name} ${s.ideas.length}`);

test('a long tab is sorted onto its shelves, in the section\'s order, the first picks leading', () => {
  assert.ok(long().ideas.length > SHELF_MIN);
  const shelves = shelvesOf(long());
  assert.deepEqual(names(shelves), ['Do these first 1', 'On All Out 2', 'Minecraft 6', 'Roblox: head to head 5']);
  assert.deepEqual(shelves.map((s) => s.id), ['shelf-first', 'shelf-on-all-out', 'shelf-minecraft', 'shelf-roblox-head-to-head']);
  assert.equal(shelves[0].first, true);
  // an idea keeps its place among its shelf's ideas
  assert.deepEqual(shelves[2].ideas.map((i) => i.id), ['mc-1', 'mc-2', 'mc-3', 'mc-4', 'mc-5', 'mc-6']);
  // every idea is on exactly one shelf
  assert.equal(shelves.reduce((a, s) => a + s.ideas.length, 0), long().ideas.length);
  // a shelf the section lists but nothing sits on is left out; one an idea names that the list lacks comes last
  const odd = long({ shelves: ['On All Out', 'Card games', 'Minecraft'] });
  assert.deepEqual(names(shelvesOf(odd)), ['Do these first 1', 'On All Out 2', 'Minecraft 6', 'Roblox: head to head 5']);
});

test('with no shelves written, a long tab falls back on what each game is played on', () => {
  const plain = long({ shelves: undefined });
  for (const i of plain.ideas) delete i.shelf;
  plain.ideas.push(idea('card', { tags: ['Card game'] }), idea('pc', { tags: ['PC game'] }));
  assert.deepEqual(names(shelvesOf(plain)), ['Do these first 1', 'On All Out 2', 'Minecraft 6', 'Roblox 5', 'Other games 2']);
  assert.equal(shelfName(idea('x', { tags: ['Minecraft', 'Mods'] })), 'Minecraft');
  assert.equal(shelfName(idea('x', { tags: ['Browser game'] })), 'Other games');
  assert.equal(shelfName(idea('x', { shelf: '  Roblox: head to head ' })), 'Roblox: head to head');
});

test('a short tab, a tab of one kind, and a tab that is not video ideas stay one list', () => {
  assert.deepEqual(shelvesOf({ ...long(), ideas: long().ideas.slice(0, SHELF_MIN) }), []);
  const one = long({ shelves: undefined });
  for (const i of one.ideas) { delete i.shelf; i.tags = ['Roblox']; }
  assert.deepEqual(shelvesOf(one), []);
  assert.deepEqual(shelvesOf({ ...long(), kind: 'games' }), []);
  assert.deepEqual(shelvesOf({ id: 's', kind: 'shorts', shorts: [] }), []);
  assert.deepEqual(shelvesOf(null), []);
});

test('the weekly check holds a section that lists its shelves to them', () => {
  const draft = (sectionOver = {}, ideaOver = {}) => ({ week: W, created_at: 'now', summary: 's', sections: [{ id: 'ssundee', kind: 'lane', name: 'SSundee', title: 't', intro: 'i', shelves: ['Minecraft', 'Roblox'], ...sectionOver, ideas: [
    { id: 'x', title: 'X Marks The Spot', game: 'G', thumbnail: 't', priority: 'more', tags: ['a'], beats: ['1', '2', '3'], format: 'f', contest: 'The most points wins.', evidence: { level: 'good' }, detail: ['It opens on the draw.'], options: [], shelf: 'Minecraft', ...ideaOver },
  ] }] });
  const said = (s, i) => checkSet(draft(s, i)).filter((p) => /shel/.test(p));
  assert.deepEqual(said(), []);
  assert.ok(said({}, { shelf: undefined }).some((p) => /^ssundee \/ x: no "shelf" \(the section lists its shelves, so every idea names the one it sits on: Minecraft, Roblox\)/.test(p)));
  assert.ok(said({}, { shelf: 'Card games' }).some((p) => /^ssundee \/ x: its shelf "Card games" is not one of the section's shelves \(Minecraft, Roblox\)/.test(p)));
  assert.ok(said({ shelves: ['Minecraft'] }).some((p) => /^ssundee: "shelves" is two or more different names/.test(p)));
  assert.ok(said({ shelves: ['Minecraft', 'minecraft '] }).some((p) => /two or more different names/.test(p)));
  // a section that lists none asks for none
  assert.deepEqual(said({ shelves: undefined }, { shelf: undefined }), []);
});

test('the in-depth tab shows the shelves as headings with links to each, and no filter', () => {
  const sec = long();
  const html = sectionPage(setOf([sec]), sec, setOf([sec]));
  assert.ok(!html.includes('class="chips"') && !html.includes('class="chip"'), 'the filter is gone');
  assert.match(html, /<nav class="shelves" aria-label="Categories"><a href="#shelf-first">Do these first <b>1<\/b><\/a><a href="#shelf-on-all-out">On All Out <b>2<\/b><\/a><a href="#shelf-minecraft">Minecraft <b>6<\/b><\/a><a href="#shelf-roblox-head-to-head">Roblox: head to head <b>5<\/b><\/a><\/nav>/);
  assert.match(html, /<h2 class="shelf" id="shelf-first" data-group="first">Do these first <span>1 idea<\/span><\/h2>/);
  assert.match(html, /<h2 class="shelf" id="shelf-minecraft">Minecraft <span>6 ideas<\/span><\/h2>/);
  assert.ok(!html.includes('More for this week'));
  // each card is under its own shelf's heading, once
  const at = (piece) => html.indexOf(piece);
  const card = (id) => at(`id="${id}"`);
  assert.ok(at('id="shelf-first"') < card('pick') && card('pick') < at('id="shelf-on-all-out"'));
  assert.ok(at('id="shelf-on-all-out"') < card('ao-1') && card('ao-2') < at('id="shelf-minecraft"'));
  assert.ok(at('id="shelf-minecraft"') < card('mc-1') && card('mc-6') < at('id="shelf-roblox-head-to-head"'));
  assert.ok(at('id="shelf-roblox-head-to-head"') < card('duel-1'));
  for (const i of sec.ideas) assert.equal(html.split(`<div class="card idea vid`).filter((c) => c.includes(` id="${i.id}">`)).length, 1, `${i.id} once`);
  // the first pick is a whole card; the rest are the compact ones
  assert.match(html, /<div class="card idea vid" data-tag="Minecraft" data-group="first" id="pick">/);
  assert.match(html, /<div class="card idea vid compact" data-tag="Minecraft" data-group="more" id="mc-1">/);
  // a short tab is as it was: its filter, "Do these first", "More for this week"
  const short = { ...sec, ideas: [...sec.ideas.slice(0, 3), sec.ideas.at(-1)] };
  const s = sectionPage(setOf([short]), short, setOf([short]));
  assert.ok(s.includes('class="chips"') && s.includes('<h2 data-group="first">Do these first</h2>') && s.includes('More for this week'));
  assert.ok(!s.includes('class="shelves"') && !s.includes('class="shelf"'));
});

test('the summary tab shows the same shelves: a heading and a grid each, and the ideas follow that order', () => {
  const sec = long();
  const m = glanceModel({ week: W, sections: [sec] }, { main: '' });
  const g = m.groups.find((x) => x.id === 'weekly');
  // the tiles are in shelf order, so "next" on an idea's page goes to the card beside it
  assert.deepEqual(g.tiles.map((t) => t.id), ['pick', 'ao-1', 'ao-2', 'mc-1', 'mc-2', 'mc-3', 'mc-4', 'mc-5', 'mc-6', 'duel-1', 'duel-2', 'duel-3', 'duel-4', 'duel-5']);
  assert.deepEqual(g.parts[0].shelves.map((s) => [s.id, s.name, s.ids.length]), [['shelf-first', 'Do these first', 1], ['shelf-on-all-out', 'On All Out', 2], ['shelf-minecraft', 'Minecraft', 6], ['shelf-roblox-head-to-head', 'Roblox: head to head', 5]]);
  const html = groupPage(m, g);
  assert.match(html, /<nav class="shelves" aria-label="Categories"><a href="#shelf-first">Do these first <b>1<\/b><\/a><a href="#shelf-on-all-out">On All Out <b>2<\/b><\/a>/);
  assert.match(html, /<h3 class="shelf" id="shelf-minecraft">Minecraft <span>6 ideas<\/span><\/h3>\s*<div class="grid std">/);
  assert.equal(html.split('<h3 class="shelf"').length - 1, 4);
  const at = (piece) => html.indexOf(piece);
  assert.ok(at('id="shelf-minecraft"') < at('id="mc-1"') && at('id="mc-6"') < at('id="shelf-roblox-head-to-head"') && at('id="shelf-roblox-head-to-head"') < at('id="duel-1"'));
  for (const t of g.tiles) assert.equal(html.split(` id="${t.id}"`).length - 1, 1, `${t.id} once`);
  // a short tab is one grid, with no shelf headings
  const short = { ...sec, ideas: sec.ideas.slice(0, 4) };
  const ms = glanceModel({ week: W, sections: [short] }, { main: '' });
  const gs = ms.groups.find((x) => x.id === 'weekly');
  assert.deepEqual(gs.parts[0].shelves, []);
  assert.ok(!groupPage(ms, gs).includes('class="shelf"'));
});

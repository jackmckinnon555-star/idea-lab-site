// The owner, 14 Dec 2026: "rank videos by confidence and project outperforming". A lane tab (SSundee,
// SSundee Plus) is one list in rank order in both versions, first picks first, with no shelf headings
// or shelf links; each card names its shelf in a small label, so the category is kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ranked } from '../lib/rank.mjs';
import { shelfLabel, shelvesOf } from '../lib/shelves.mjs';
import { sectionPage } from '../lib/render.mjs';
import { glanceModel } from '../lib/glance.mjs';
import { groupPage } from '../lib/glance-render.mjs';

const W = '2026-12-14';
const video = (id) => ({ video_id: id, title: `Video ${id}`, channel: 'Someone', views: 1234567, url: `https://www.youtube.com/watch?v=${id}` });
const idea = (id, chance, over = {}) => ({
  id, priority: 'more', title: `Title of ${id}`, game: 'A Game', format: `format ${id}`, tags: ['Roblox'], when: 'Play today',
  contest: 'The most points wins.', thumbnail: 'A thing.', alt_titles: [], why_now: 'It is working.',
  beats: ['One.', 'Two.', 'Three.'], detail: ['It opens on the draw.'], options: [],
  big: { value: '1.11x', label: 'his normal, expected', tone: 'lean' }, evidence: { level: 'some', chips: [] },
  estimate: { multiple: 1 + chance, lo: 0.8, hi: 2, chance_above: chance, his: { videos: 3, videos_recent: 1 } }, backing: [], lead: video('aaaaaaaaaaa'), proof: [], ...over,
});
const SHELVES = ['On All Out', 'Minecraft', 'Roblox: head to head'];
// 14 ideas (a long tab), written in shelf order with the chances mixed across shelves.
const written = [
  idea('pick', 0.5, { priority: 'first', shelf: 'Minecraft' }),
  idea('ao-1', 0.61, { shelf: 'On All Out' }), idea('ao-2', 0.9, { shelf: 'On All Out' }),
  ...[0.7, 0.55, 0.82, 0.4, 0.66, 0.73].map((c, k) => idea(`mc-${k}`, c, { shelf: 'Minecraft' })),
  ...[0.88, 0.58, 0.77, 0.45, 0.69].map((c, k) => idea(`duel-${k}`, c, { shelf: 'Roblox: head to head' })),
];
const MODEL = { market: { videos: 22859, pages: 1519 }, fit: { n_videos: 247 }, outliers: { n: 1640 }, catalog: { videos: 3640 } };
const laneSet = () => ranked({ week: W, model: MODEL, sections: [{ id: 'ssundee-plus', kind: 'lane', name: 'SSundee Plus', title: 'For SSundee Plus', intro: 'Notes.', shelves: SHELVES, ideas: written }] });
// first pick first, then by chance
const WANT = ['pick', ...written.slice(1).sort((a, b) => b.estimate.chance_above - a.estimate.chance_above).map((i) => i.id)];
const inOrder = (html, ids) => { const at = ids.map((id) => html.indexOf(` id="${id}"`)); return at.every((v, k) => v > 0 && (k === 0 || v > at[k - 1])); };

test('a lane tab has no shelves, and its cards name their shelf', () => {
  const set = laneSet();
  assert.deepEqual(shelvesOf(set.sections[0]), []);
  assert.equal(shelfLabel(written[3], set.sections[0]), 'Minecraft');
  assert.equal(shelfLabel(written[3], { ...set.sections[0], shelves: undefined }), '');
  assert.equal(shelfLabel(written[3], { ...set.sections[0], kind: 'spotlight' }), '');
});

test('the in-depth lane tab is one list in rank order, with no shelf headings or links and the shelf on each card', () => {
  const set = laneSet();
  const html = sectionPage(set, set.sections[0], set);
  assert.ok(!html.includes('class="shelf"') && !html.includes('class="shelves"'), 'no shelf headings or links');
  assert.ok(!html.includes('class="chips"'), 'no filter either');
  assert.ok(inOrder(html, WANT), 'cards in rank order');
  assert.match(html, /<b>#1 of 14<\/b>/);
  assert.ok(html.indexOf('#1 of 14') < html.indexOf('#2 of 14') && html.indexOf('#2 of 14') < html.indexOf('#3 of 14') && html.indexOf('#13 of 14') < html.indexOf('#14 of 14'));
  assert.match(html, /id="ao-2">[\s\S]*?<div class="kind"><span class="cat">On All Out<\/span>/);
  assert.match(html, /id="duel-0">[\s\S]*?<div class="kind"><span class="cat">Roblox: head to head<\/span>/);
});

test('the summary lane tab is one grid in rank order, with no shelf headings or links and the shelf on each card', () => {
  const set = laneSet();
  const m = glanceModel(set, { main: '' });
  const g = m.groups.find((x) => x.id === 'ssundee-plus');
  assert.deepEqual(g.tiles.map((t) => t.id), WANT);
  assert.deepEqual(g.parts[0].shelves, []);
  assert.equal(g.tiles[1].shelf, 'On All Out');
  const html = groupPage(m, g);
  assert.ok(!html.includes('class="shelf"') && !html.includes('class="shelves"'));
  assert.ok(inOrder(html, WANT));
  assert.match(html, /<span class="kick"><span class="cat">On All Out<\/span>/);
});

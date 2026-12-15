// Ranked by confidence (the owner, 14 Dec 2026: "rank videos by confidence and project outperforming").
// Inside a video tab and inside each shelf, the idea most likely to beat his normal leads, ties going
// to the bigger expected multiple; first picks still lead. Each video idea shows its place in its tab
// and one projection line, both computed from its estimate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { byConfidence, ranked, rankLabel, projectionText } from '../lib/rank.mjs';
import { withBar } from '../lib/backed.mjs';
import { shelvesOf } from '../lib/shelves.mjs';
import { ideaCard } from '../lib/render.mjs';
import { glanceModel } from '../lib/glance.mjs';
import { groupPage } from '../lib/glance-render.mjs';

const W = '2026-12-14';
const video = (id) => ({ video_id: id, title: `Video ${id}`, channel: 'Someone', views: 1234567, url: `https://www.youtube.com/watch?v=${id}` });
const levelOf = (c) => (c >= 0.9 ? 'strong' : c >= 0.75 ? 'good' : c >= 0.6 ? 'some' : c <= 0.25 ? 'against' : 'open');
const idea = (id, chance, multiple, over = {}) => ({
  id, priority: 'more', title: `Title of ${id}`, game: 'A Game', format: `format ${id}`, tags: ['Roblox'], when: 'Play today',
  contest: 'The most points wins.', thumbnail: 'A thing.', alt_titles: [], why_now: 'It is working.',
  beats: ['One.', 'Two.', 'Three.'], detail: ['It opens on the draw.'], options: [],
  big: { value: `${multiple}x`, label: 'his normal, expected', tone: 'lean' },
  estimate: { multiple, lo: +(multiple * 0.7).toFixed(2), hi: +(multiple * 1.5).toFixed(2), chance_above: chance, his: { videos: 0, videos_recent: 0 }, market: null },
  evidence: { level: levelOf(chance), chance_above: chance, chips: [] },
  backing: [], lead: video('aaaaaaaaaaa'), proof: [], ...over,
});
const MODEL = { market: { videos: 22859, pages: 1519 }, fit: { n_videos: 247 }, outliers: { n: 1640 }, catalog: { videos: 3640 } };
const setOf = (ideas, over = {}) => ({ week: W, title: 'Week', model: MODEL, sections: [{ id: 'ssundee', kind: 'lane', name: 'SSundee', intro: 'Ideas.', ideas, already_posted: [], ...over }] });

test('ideas are ordered by the chance they beat his normal, ties by the expected multiple', () => {
  const list = [idea('a', 0.7, 1.1), idea('b', 0.9, 1.2), idea('c', 0.7, 1.4), idea('d', 0.8, 1.0)];
  assert.deepEqual([...list].sort(byConfidence).map((i) => i.id), ['b', 'd', 'c', 'a']);
  const out = ranked(setOf(list)).sections[0].ideas.map((i) => i.id);
  assert.deepEqual(out, ['b', 'd', 'c', 'a']);
});

test('an idea with no estimate falls to the foot', () => {
  const bare = { ...idea('z', 0.9, 2), estimate: null, evidence: { level: 'open', chips: [] } };
  assert.deepEqual([bare, idea('a', 0.61, 1.1)].sort(byConfidence).map((i) => i.id), ['a', 'z']);
});

test('first picks still lead, each group ranked inside', () => {
  const list = [idea('a', 0.95, 2), idea('f2', 0.62, 1.05, { priority: 'first' }), idea('b', 0.8, 1.3), idea('f1', 0.7, 1.1, { priority: 'first' })];
  const out = ranked(setOf(list)).sections[0].ideas;
  assert.deepEqual(out.map((i) => i.id), ['f1', 'f2', 'a', 'b']);
  assert.deepEqual(out.map((i) => i.rank.label), ['#1 of 4', '#2 of 4', '#3 of 4', '#4 of 4']);
});

test('each shelf keeps the ranked order', () => {
  const list = Array.from({ length: 14 }, (_, n) => idea(`i${n}`, 0.6 + n * 0.02, 1.1, { tags: [n % 2 ? 'Minecraft' : 'Roblox'] }));
  const set = withBar(setOf(list));
  for (const shelf of shelvesOf(set.sections[0])) {
    const chances = shelf.ideas.map((i) => i.estimate.chance_above);
    assert.deepEqual(chances, [...chances].sort((a, b) => b - a), shelf.name);
  }
});

test('the "Not backed yet" fold is ranked too', () => {
  const set = withBar(setOf([idea('ok', 0.8, 1.2), idea('h1', 0.3, 0.9), idea('h2', 0.5, 1.0), idea('h3', 0.5, 1.05)]));
  const s = set.sections[0];
  assert.deepEqual(s.held.map((i) => i.id), ['h3', 'h2', 'h1']);
  assert.equal(s.held[0].rank.label, '#1 of 3 not backed');
  assert.equal(s.ideas[0].rank.label, '#1 of 1');
});

test('the games tab and Shorts keep their own order and get no rank', () => {
  const set = { week: W, sections: [{ id: 'games', kind: 'games', ideas: [idea('g2', 0.5, 1), idea('g1', 0.9, 2)] }] };
  const out = ranked(set).sections[0].ideas;
  assert.deepEqual(out.map((i) => i.id), ['g2', 'g1']);
  assert.equal(out[0].rank, undefined);
});

test('rank label text', () => {
  assert.equal(rankLabel(3, 20), '#3 of 20');
  assert.equal(rankLabel(1, 5, { held: true }), '#1 of 5 not backed');
});

test('projection text is computed from the estimate', () => {
  assert.equal(projectionText({ multiple: 1.2, lo: 0.8, hi: 1.9, chance_above: 0.74 }), 'Projected 1.2x his normal (0.8x to 1.9x), 74% chance to beat it');
  assert.equal(projectionText({ multiple: 1.234, lo: 0.81, hi: 1.9, chance_above: 0.736 }, { normal: "the channel's normal" }), "Projected 1.23x the channel's normal (0.81x to 1.9x), 73% chance to beat it"); // rounded down, as every chance on the site is (chancePercent)
  assert.equal(projectionText(null), '');
  assert.equal(projectionText({ multiple: 1.2, lo: 0.8, hi: 1.9 }), 'Projected 1.2x his normal (0.8x to 1.9x)');
});

test('SSundee Plus is projected against the channel\'s normal', () => {
  const set = ranked({ week: W, sections: [{ id: 'ssundee-plus', kind: 'lane', ideas: [idea('p', 0.7, 1.1)] }] });
  assert.match(set.sections[0].ideas[0].projection, /the channel's normal/);
});

test('both versions show the rank and the projection on a video idea', () => {
  const set = withBar(setOf([idea('a', 0.7, 1.1), idea('b', 0.9, 1.2)]));
  const deep = ideaCard(set.sections[0].ideas[0], set.sections[0], set);
  assert.match(deep, /#1 of 2/);
  assert.match(deep, /Projected 1\.2x his normal \(0\.84x to 1\.8x\), 90% chance to beat it/);
  const model = glanceModel(set);
  const g = model.groups.find((x) => x.id === 'ssundee') || model.groups[0];
  const page = groupPage(model, g);
  assert.match(page, /#1 of 2/);
  assert.match(page, /Projected 1\.1x his normal/);
});

// Clear reads only (the owner, 7 Dec 2026: "We need clear reads on stuff we are trying to promote.
// There is no reason to add ideas you were against. These can sit on a different section"). An idea
// is promoted only when its read clears the bar; the rest sit in a closed "Not backed yet" fold at
// the foot of the tab they came from, in both versions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BAR_FROM, heldWhy, isBacked, withBar } from '../lib/backed.mjs';
import { checkSet } from '../lib/set.mjs';
import { sectionPage } from '../lib/render.mjs';
import { glanceModel } from '../lib/glance.mjs';
import { groupPage, topPage } from '../lib/glance-render.mjs';

const W = '2026-12-07';
const video = (id) => ({ video_id: id, title: `Video ${id}`, channel: 'Someone', views: 1234567, url: `https://www.youtube.com/watch?v=${id}` });
const idea = (id, level, over = {}) => ({
  id, priority: 'more', title: `Title of ${id}`, game: 'A Game', format: `format ${id}`, tags: ['Roblox'], when: 'Play today',
  contest: 'The most points wins.', thumbnail: 'A thing.', alt_titles: [], why_now: 'It is working.',
  beats: ['One.', 'Two.', 'Three.'], detail: ['It opens on the draw.'], options: [],
  big: { value: '1.11x', label: 'his normal, expected', tone: 'lean' }, evidence: { level, chance_above: { strong: 0.93, good: 0.8, some: 0.66, open: 0.52, against: 0.2 }[level], chips: [] },
  backing: [], lead: video('aaaaaaaaaaa'), proof: [], ...over,
});
const lane = (ideas) => ({ id: 'weekly', kind: 'lane', name: 'SSundee', title: 'For the main channel', intro: 'Notes.', ideas });
const MODEL = { market: { videos: 22859, pages: 1519 }, fit: { n_videos: 247 }, outliers: { n: 1640 }, catalog: { videos: 3640 } };
const setOf = (sections, week = W) => ({ week, sections, model: MODEL });

test('the bar: Some evidence or better for a video, a trending topic for a game, a format read for a Short', () => {
  const L = lane([]);
  for (const [lv, want] of [['strong', true], ['good', true], ['some', true], ['open', false], ['against', false]]) assert.equal(isBacked(idea('x', lv), L), want, lv);
  assert.equal(isBacked({ id: 'x' }, L), false, 'no read at all is not backed');
  const games = { id: 'g', kind: 'games' };
  assert.equal(isBacked({ id: 'g1', virality: { level: 'up' } }, games), true);
  for (const level of ['flat', 'down', 'unread']) assert.equal(isBacked({ id: 'g1', virality: { level } }, games), false, level);
  const shorts = { id: 's', kind: 'shorts' };
  assert.equal(isBacked({ id: 's1' }, shorts), false, 'a Short with no read');
  assert.equal(isBacked({ id: 's1', format_read: { chance_above: 0.6 } }, shorts), true);
  assert.equal(isBacked({ id: 's1', format_read: { chance_above: 0.59 } }, shorts), false);
});

test('why an idea is held, in plain words', () => {
  assert.equal(heldWhy(idea('x', 'open'), lane([])), 'No clear read yet: a 52% chance it beats his normal');
  assert.equal(heldWhy(idea('x', 'against'), lane([])), 'Numbers lean against: a 20% chance it beats his normal');
  assert.equal(heldWhy({ id: 'g', virality: { level: 'flat', lift: { lift: 0.92 } } }, { kind: 'games' }), "Its topic is not clearly trending: videos on it run at 0.92x their channels' normal");
  assert.equal(heldWhy({ id: 's' }, { kind: 'shorts' }), 'No read yet on how its format does on Shorts');
  assert.equal(heldWhy({ id: 's', format_read: { chance_above: 0.41, lift: 0.9 } }, { kind: 'shorts' }), "Its format runs at 0.9x its channels' normal Short: a 41% chance it beats it");
  // A chance just under the bar never shows as the bar itself: it is rounded down.
  assert.equal(heldWhy({ id: 's', format_read: { chance_above: 0.599, lift: 1.1, enough: true } }, { kind: 'shorts' }), "Its format runs at 1.1x its channels' normal Short: a 59% chance it beats it");
  assert.equal(heldWhy(idea('x', 'open', { evidence: { level: 'open', chance_above: 0.5995 } }), lane([])), 'No clear read yet: a 59% chance it beats his normal');
});

test('from the week the bar began, each tab keeps its backed ideas and holds the rest; earlier weeks are as published', () => {
  const sec = lane([idea('a', 'good', { priority: 'first' }), idea('b', 'open'), idea('c', 'some'), idea('d', 'against')]);
  const shorts = { id: 'sh', kind: 'shorts', shorts: [{ id: 's1', format_read: { chance_above: 0.7 } }, { id: 's2' }] };
  const gallery = { id: 'gl', kind: 'gallery', picks: [{ video: video('bbbbbbbbbbb') }] };
  const raw = setOf([sec, shorts, gallery]);
  const out = withBar(raw);
  assert.deepEqual(out.sections[0].ideas.map((i) => i.id), ['a', 'c']);
  assert.deepEqual(out.sections[0].held.map((i) => i.id), ['b', 'd']);
  assert.deepEqual(out.sections[1].shorts.map((i) => i.id), ['s1']);
  assert.deepEqual(out.sections[1].held.map((i) => i.id), ['s2']);
  assert.equal(out.sections[2], gallery);
  assert.equal(raw.sections[0].ideas.length, 4, 'the set itself is not changed');
  assert.ok(BAR_FROM <= W);
  const old = setOf([sec], '2026-11-30');
  assert.equal(withBar(old), old);
});

test('the in-depth tab shows the backed ideas, then the rest in a closed fold at its foot', () => {
  const sec = lane([idea('a', 'good', { priority: 'first' }), idea('b', 'open'), idea('c', 'some'), idea('d', 'against')]);
  const set = withBar(setOf([sec]));
  const s = set.sections[0];
  const html = sectionPage(set, s, set);
  const fold = html.indexOf('<details class="held" id="not-backed">');
  assert.ok(fold > 0, 'the fold is there');
  assert.ok(html.indexOf('id="a"') < fold && html.indexOf('id="c"') < fold, 'backed ideas are above it');
  assert.ok(html.indexOf('id="b"') > fold && html.indexOf('id="d"') > fold, 'held ideas are inside it');
  assert.match(html, /<summary>Not backed yet <span>2 ideas<\/span><\/summary>/);
  assert.ok(html.includes('No clear read yet: a 52% chance it beats his normal'));
  assert.ok(!html.slice(fold).match(/<details class="held"[^>]* open/), 'closed');
  assert.match(html, /<a class="st" href="#not-backed"><b>2<\/b><span>not backed yet<\/span><\/a>/);
  // a tab where nothing is backed says so, and has no empty "Do these first"
  const none = withBar(setOf([lane([idea('b', 'open'), idea('d', 'against')])]));
  const h2 = sectionPage(none, none.sections[0], none);
  assert.ok(h2.includes('Nothing on this tab has a clear read this week.'));
  assert.ok(!h2.includes('Do these first'));
  assert.ok(h2.includes('<details class="held" id="not-backed">'));
});

test('the summary shows the same: backed tiles, then the fold whose cards open the in-depth card; top picks are backed only', () => {
  const sec = lane([idea('a', 'good', { priority: 'first' }), idea('b', 'open', { priority: 'first' }), idea('c', 'some')]);
  // (SSundee Plus is shown open since 14 Dec 2026, so the quiet tab here is another one: test/review-1214.test.mjs)
  const quiet = { ...lane([idea('q', 'open', { priority: 'first' })]), id: 'quiet-lane', name: 'Quiet' };
  const set = withBar(setOf([sec, quiet]));
  const m = glanceModel(set, { main: '' });
  const g = m.groups.find((x) => x.id === 'weekly');
  assert.deepEqual(g.tiles.map((t) => t.id), ['a', 'c']);
  assert.deepEqual(g.parts[0].held.map((t) => t.id), ['b']);
  assert.ok(!m.first.some((t) => t.id === 'b' || t.id === 'q'), 'a held idea is never a top pick');
  const html = groupPage(m, g);
  const fold = html.indexOf('<details class="held">');
  assert.ok(fold > html.indexOf('id="c"'));
  assert.match(html.slice(fold), /<summary>Not backed yet <span>1 idea<\/span><\/summary>/);
  assert.match(html.slice(fold), /href="\/week\/2026-12-07\/weekly\/#b"/);
  // a tab with nothing backed keeps its tab, says so, and shows its fold
  const q = m.groups.find((x) => x.id === 'quiet-lane');
  assert.ok(q, 'the tab is still there');
  const qh = groupPage(m, q);
  assert.ok(qh.includes('Nothing on this tab has a clear read this week.'));
  assert.ok(qh.includes('<details class="held">'));
  assert.ok(topPage(m).length > 0);
});

test('the weekly check: a first pick must clear the bar; a section with nothing backed needs no first pick', () => {
  const draft = (ideas) => ({ week: W, created_at: 'now', summary: 's', sections: [{ id: 'ssundee', kind: 'lane', name: 'SSundee', title: 't', intro: 'i', ideas }] });
  const row = (id, level, priority) => ({ id, title: `The ${id} Video Title`, game: 'G', thumbnail: 't', priority, tags: ['a'], beats: ['1', '2', '3'], format: `f ${id}`, contest: 'The most points wins.', evidence: { level, chance_above: 0.5 }, detail: ['It opens.'], options: [] });
  const said = (ideas, re) => checkSet(draft(ideas)).filter((p) => re.test(p));
  assert.ok(said([row('a', 'open', 'first'), row('b', 'good', 'more')], /first/).some((p) => /^ssundee \/ a: marked to do first, but it has no clear read/.test(p)));
  assert.deepEqual(said([row('a', 'good', 'first'), row('b', 'open', 'more')], /marked to do first, but it has no clear read|nothing is marked/), []);
  assert.ok(said([row('a', 'good', 'more'), row('b', 'open', 'more')], /nothing is marked/).length === 1, 'backed ideas still need a first pick');
  assert.deepEqual(said([row('a', 'open', 'more'), row('b', 'against', 'more')], /nothing is marked/), [], 'nothing backed, no first needed');
  // A cooling game is never a first pick, so when every backed idea is on one, none is needed.
  const cooling = (r) => ({ ...r, popularity: { cooling: true, left: 0.45 } });
  assert.deepEqual(said([cooling(row('a', 'good', 'more')), row('b', 'open', 'more')], /nothing is marked/), [], 'only cooling ideas backed: no first needed');
  assert.ok(said([cooling(row('a', 'good', 'more')), row('b', 'some', 'more')], /nothing is marked/).length === 1, 'a backed idea that is not cooling still needs to lead');
});

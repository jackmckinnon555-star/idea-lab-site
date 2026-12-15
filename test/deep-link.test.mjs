// Every summary card and every summary idea page has a one-click way to the in-depth version of the
// same idea (owner, 7 Dec 2026: "make it so every summarized version has a quick way for the user to
// click on it, see the in-depth version").
import test from 'node:test';
import assert from 'node:assert/strict';
import { glanceModel, ideaPath } from '../lib/glance.mjs';
import { groupPage, ideaPage, topPage } from '../lib/glance-render.mjs';

const W = '2026-12-07';
const video = (id) => ({ video_id: id, title: `Video ${id}`, channel: 'Someone', views: 1234567, url: `https://www.youtube.com/watch?v=${id}` });
const idea = (id, over = {}) => ({ id, priority: 'more', title: `Title of ${id}`, game: 'A Game', tags: ['Roblox'], contest: 'The most points wins.', big: { value: '1.11x', label: 'his normal, expected', tone: 'lean' }, evidence: { level: 'some', chips: [] }, lead: video('aaaaaaaaaaa'), proof: [], ...over });
const set = { week: W, sections: [
  { id: 'ssundee', kind: 'lane', name: 'SSundee', title: 'For the main channel', ideas: [idea('a', { priority: 'first' }), idea('b')] },
  { id: 'rs', kind: 'shorts', name: 'Ragdoll Shorts', title: 'Shorts', shorts: [{ id: 's1', priority: 'first', title: '1% vs 1000% Fan', format: 'a ladder', lead: video('ccccccccccc'), big: { value: '3M', label: 'views', tone: 'plain' } }] },
] };
const deep = (id, section) => `<a class="deep" href="/week/${W}/${section}/#${id}">In-depth &#8250;</a>`;

test('every card on a tab page and on the top picks carries an In-depth link to its own in-depth card', () => {
  const m = glanceModel(set, { main: '' });
  for (const g of m.groups) {
    const html = groupPage(m, g);
    for (const t of g.tiles) assert.ok(html.includes(deep(t.id, t.part)), `${g.id}: ${t.id}`);
  }
  const top = topPage(m);
  for (const t of m.first) assert.ok(top.includes(deep(t.id, t.part)), `top: ${t.id}`);
});

test('an idea page has the In-depth link at the top, beside the way back', () => {
  const m = glanceModel(set, { main: '' });
  for (const g of m.groups) for (const t of g.tiles) {
    const html = ideaPage(m, g, t);
    const crumb = html.match(/<p class="crumb">.*?<\/p>/s)?.[0] || '';
    assert.ok(crumb.includes(deep(t.id, t.part)), `${t.id}: ${crumb}`);
    assert.ok(ideaPath(W, t));
  }
});

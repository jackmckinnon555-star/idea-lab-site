// Beside the week in the top bar, both versions carried a button to the past weeks (owner, 7 Dec
// 2026). The daily report took the front page (2026-12-14) and the weekly sets left all navigation:
// the button is gone from both versions, and the Past weeks page stays up at /weeks/, unlinked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { asofFor, navFor } from '../lib/render.mjs';
import { glanceModel } from '../lib/glance.mjs';
import { glancePages } from '../lib/glance-render.mjs';

const set = (week) => ({ week, sections: [{ id: 'weekly', kind: 'lane', name: 'Weekly', title: 'For the main channel', ideas: [] }] });

test('the in-depth bar has no Past weeks button and no Research tab, on the latest week and an earlier one', () => {
  const latest = set('2026-12-07');
  for (const s of [latest, set('2026-11-30')]) {
    const html = asofFor(s, latest) + navFor(s, 'weekly');
    assert.doesNotMatch(html, /href="\/weeks\/"/);
    assert.doesNotMatch(html, /href="\/research\/"/);
    assert.match(navFor(s, 'weekly'), /href="\/week\/[\d-]+\/weekly\/" aria-current="page">Weekly</, 'the week keeps its own tabs');
  }
});

test('no summary page has the button or a Research link', () => {
  const m = glanceModel(set('2026-12-07'), { main: '' });
  const pages = glancePages(m);
  assert.ok(pages.length > 0);
  for (const p of pages) {
    assert.doesNotMatch(p.html, /href="\/weeks\/"/, p.path);
    assert.doesNotMatch(p.html, /href="\/research\/"/, p.path);
  }
});

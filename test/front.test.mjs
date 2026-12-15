// Which version the site opens on. The owner, 7 Dec 2026: the full pages are the front page, and the
// summary stays one click away on every page ("site": { "summary": true } with "summary_first" off).
// Opening on the summary ("summary_first": true) still works exactly as it did.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUMMARY_ENV, builtShape, hasSummary, sendPlan, summaryFirst, writeSummary } from '../lib/glance-build.mjs';
import { glanceModel } from '../lib/glance.mjs';
import { glancePages } from '../lib/glance-render.mjs';
import { pairProblems, viewSwitch } from '../lib/views.mjs';

const W = '2026-11-30';
const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'glance');
const video = (id) => ({ video_id: id, title: `Video ${id}`, channel: 'Someone', views: 1234567, url: `https://www.youtube.com/watch?v=${id}` });
const set = (week = W) => ({
  week,
  sections: [
    { id: 'ssundee', kind: 'lane', name: 'SSundee', title: 'For the main channel', ideas: [
      { id: 'egg-heist', priority: 'first', title: 'Whoever STEALS The Most Eggs Wins', game: 'Steal An Egg', contest: 'Friend against friend: the richest pen wins.', thumbnail: 'An egg.', alt_titles: [],
        big: { value: '1.54M', label: 'views on the lead video', tone: 'plain' }, evidence: { level: 'open', chips: [] }, lead: video('ddddddddddd') },
    ] },
  ],
});

test('the site can keep the summary and open on the full pages: "summary": true with "summary_first" off', () => {
  const fullFirst = { site: { summary: true, summary_first: false } };
  assert.equal(hasSummary(fullFirst), true);
  assert.equal(summaryFirst(fullFirst), false);
  assert.equal(hasSummary({ site: { summary: true } }), true);
  // Opening on the summary still means having it, however that build was asked for.
  assert.equal(hasSummary({ site: { summary_first: true } }), true);
  assert.equal(hasSummary({ site: {} }, ['--summary-first']), true);
  assert.equal(hasSummary({ site: {} }, [], { [SUMMARY_ENV]: '1' }), true);
  // Only the word true turns it on.
  assert.equal(hasSummary({ site: { summary: 'true' } }), false);
  assert.equal(hasSummary({ site: { summary: 1 } }), false);
  assert.equal(hasSummary({ site: {} }), false);
  assert.equal(hasSummary(null), false);
});

test('built with the full pages first, the summary is written under /summary only and its logo stays in the summary', () => {
  const dir = mkdtempSync(join(tmpdir(), 'front-'));
  try {
    const older = glanceModel(set('2026-11-23'), { main: '' });
    const m = glanceModel(set(), { main: '' });
    const out = writeSummary(dir, [older, m], SRC, { front: false });
    const at = (p) => join(dir, p, 'index.html');
    assert.ok(existsSync(at('/summary/')) && existsSync(at(`/summary/week/${W}/ssundee/`)));
    assert.ok(!existsSync(join(dir, 'index.html')), 'the front page is the full pages\' to write');
    assert.equal(out.pages, glancePages(older).length + glancePages(m).length + 1);      // every page, and /summary/
    const home = readFileSync(at('/summary/'), 'utf8');
    assert.match(home, /<a class="logo" href="\/summary\/">/);
    // An earlier week's "see the latest" stays in the summary too.
    assert.match(readFileSync(at('/summary/week/2026-11-23/ssundee/'), 'utf8'), /an earlier week · <a href="\/summary\/">see the latest<\/a>/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('built with the summary first, nothing changes: it is the front page and its logo goes there', () => {
  const dir = mkdtempSync(join(tmpdir(), 'front-'));
  try {
    const m = glanceModel(set(), { main: '' });
    const out = writeSummary(dir, [m], SRC);
    assert.equal(readFileSync(join(dir, 'index.html'), 'utf8'), readFileSync(join(dir, 'summary', 'index.html'), 'utf8'));
    assert.match(readFileSync(join(dir, 'index.html'), 'utf8'), /<a class="logo" href="\/">/);
    assert.equal(out.pages, glancePages(m).length + 2);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a built folder says whether it holds the summary and whether its front page is the summary', () => {
  const dir = mkdtempSync(join(tmpdir(), 'front-'));
  const put = (path, html) => { const f = join(dir, path, 'index.html'); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };
  try {
    assert.deepEqual(builtShape(dir), { has: false, first: false, daily: false });
    put('/', '<p>the full pages only</p>');
    assert.deepEqual(builtShape(dir), { has: false, first: false, daily: false });
    put('/summary/', viewSwitch('summary', `/week/${W}/ssundee/`));
    put('/', viewSwitch('full', `/summary/week/${W}/ssundee/`));
    assert.deepEqual(builtShape(dir), { has: true, first: false, daily: false });
    put('/', viewSwitch('summary', `/week/${W}/ssundee/`));
    assert.deepEqual(builtShape(dir), { has: true, first: true, daily: false });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a deploy sends the full-first site only when the folder and the config agree about the summary', () => {
  const fullFirst = { site: { summary: true } };
  // Built as the config says: both versions, the full pages first.
  assert.equal(sendPlan({ config: fullFirst, built: false, has: true, prod: true, env: {} }).refused, '');
  // The folder was built before the summary was asked for.
  assert.match(sendPlan({ config: fullFirst, built: false, has: false, prod: true, env: {} }).refused, /npm run build/);
  // The folder still opens on the summary, which the config no longer asks for: a preview may go, a publish may not.
  assert.match(sendPlan({ config: fullFirst, built: true, has: true, prod: true, env: {} }).refused, /nothing was published/);
  assert.equal(sendPlan({ config: fullFirst, built: true, has: true, prod: false, env: {} }).refused, '');
  // The folder holds a summary the config does not ask for at all.
  assert.match(sendPlan({ config: { site: {} }, built: false, has: true, prod: true, env: {} }).refused, /npm run build/);
  // The mark that makes Netlify's own build open on the summary is never handed on for a full-first folder.
  assert.deepEqual(sendPlan({ config: fullFirst, built: false, has: true, prod: true, env: { PATH: '/bin', [SUMMARY_ENV]: '1' } }).env, { PATH: '/bin' });
  // A caller that does not say what the folder holds is judged as before.
  assert.equal(sendPlan({ config: { site: {} }, built: false, prod: true, env: {} }).refused, '');
  assert.equal(sendPlan({ config: { site: { summary_first: true } }, built: true, prod: true, env: {} }).refused, '');
});

// The check a deploy makes on a live address starts from the front page. When that is a full page it
// follows "Summary", then that page's "In-Depth", the way a visitor would.
const FULL = `/week/${W}/ssundee/`;
const SUM = `/summary/week/${W}/ssundee/`;
const fullFront = `<header>${viewSwitch('full', SUM)}</header>`;
const site = (pages) => { const asked = []; const load = async (path) => { asked.push(path); return pages[path] || { status: 404, html: '' }; }; return { asked, load }; };

test('when the site opens on the full pages, the summary and the way back both answer', async () => {
  const s = site({ [SUM]: { status: 200, html: viewSwitch('summary', FULL) }, [FULL]: { status: 200, html: fullFront } });
  assert.deepEqual(await pairProblems(fullFront, s.load, { front: 'full' }), []);
  assert.deepEqual(s.asked, [SUM, FULL]);
});

test('a full front page with no switch, or a front page that is the summary, is reported without asking for anything', async () => {
  const s = site({});
  assert.deepEqual(await pairProblems('<p>no switch</p>', s.load, { front: 'full' }), ['the front page has no switch to the summary']);
  assert.deepEqual(await pairProblems(viewSwitch('summary', FULL), s.load, { front: 'full' }), ['the front page has no switch to the summary']);
  assert.deepEqual(s.asked, []);
});

test('a summary that does not answer, or does not point back, is reported by its address', async () => {
  assert.deepEqual(await pairProblems(fullFront, site({}).load, { front: 'full' }), [`${SUM} answered 404 (expected 200): the front page's "Summary" link lands on nothing`]);
  assert.deepEqual(await pairProblems(fullFront, site({ [SUM]: { status: 200, html: '<p>no switch</p>' } }).load, { front: 'full' }), ['the summary page has no switch to the full version']);
  assert.deepEqual(await pairProblems(fullFront, site({ [SUM]: { status: 200, html: viewSwitch('summary', FULL) } }).load, { front: 'full' }), [`${FULL} answered 404 (expected 200): the summary page's "In-Depth" link lands on nothing`]);
});

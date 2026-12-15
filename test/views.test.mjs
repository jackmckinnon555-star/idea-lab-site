// One site, two versions of a week's pages. The switch between them is the same two words in the
// same place on every page that has both: the one you are on is marked, the other is a plain link.
// The summary is named first: it is the version the site opens on (the owner, 4 Dec 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { pairProblems, switchProblems, switchTo, viewSwitch } from '../lib/views.mjs';
import { BASE } from '../lib/glance.mjs';
import { asofFor, page } from '../lib/render.mjs';

test('on a full page of an earlier week, "see the latest" stays in the full version', () => {
  // The site's front page is the summary now, so the newest week's full pages are reached at their own address.
  assert.match(asofFor({ week: '2026-11-23' }, { week: '2026-11-30' }), /an earlier week · <a href="\/week\/2026-11-30\/">see the latest<\/a>/);
  assert.ok(!asofFor({ week: '2026-11-30' }, { week: '2026-11-30' }).includes('see the latest'));
});

test('a full page prints its switch once, directly after the logo, and a page with none prints nothing', () => {
  const html = page({ title: 'SSundee', body: '<p>b</p>', nav: '<a href="/weeks/">Past weeks</a>', views: viewSwitch('full', '/summary/week/2026-11-30/ssundee/') });
  assert.equal(html.split('<nav class="views"').length - 1, 1);
  assert.match(html, /<a class="logo" href="\/">Idea<span>Lab<\/span><\/a>\s*<nav class="views"[^>]*>(?:(?!<\/nav>)[^])*<\/nav>\s*<nav class="tabs">/);
  assert.deepEqual(switchTo(html), { to: '/summary/week/2026-11-30/ssundee/', label: 'Summary' });
  assert.ok(!page({ title: 'Research', body: '', nav: '' }).includes('class="views"'));
});

test('the switch and the summary agree on where the summary lives', () => {
  assert.deepEqual(switchProblems(viewSwitch('full', `${BASE}/`), viewSwitch('summary', '/week/2026-11-30/')), []);
  assert.equal(switchProblems(viewSwitch('full', '/elsewhere/'), viewSwitch('summary', '/week/2026-11-30/')).length, 1);
});

test('the switch names both versions in the same order, marks the one you are on and links the other', () => {
  assert.equal(viewSwitch('full', '/summary/week/2026-11-30/ssundee/'),
    '<nav class="views" aria-label="Version of this page"><span class="lbl">View</span><a href="/summary/week/2026-11-30/ssundee/">Summary</a><span aria-current="page">In-Depth</span></nav>');
  assert.equal(viewSwitch('summary', '/week/2026-11-30/ssundee/#egg-heist'),
    '<nav class="views" aria-label="Version of this page"><span class="lbl">View</span><span aria-current="page">Summary</span><a href="/week/2026-11-30/ssundee/#egg-heist">In-Depth</a></nav>');
});

test('a page with no other version has no switch, and an address is never read as markup', () => {
  assert.equal(viewSwitch('full', ''), '');
  assert.equal(viewSwitch('full', undefined), '');
  assert.match(viewSwitch('full', '/a"><b>'), /href="\/a&quot;&gt;&lt;b&gt;"/);
});

test('a page\'s switch can be read back', () => {
  const full = `<header>${viewSwitch('full', '/summary/week/2026-11-30/ssundee/')}</header><nav class="tabs"><a href="/weeks/">Past weeks</a></nav>`;
  assert.deepEqual(switchTo(full), { to: '/summary/week/2026-11-30/ssundee/', label: 'Summary' });
  assert.deepEqual(switchTo(viewSwitch('summary', '/week/2026-11-30/?a=1&b=2')), { to: '/week/2026-11-30/?a=1&b=2', label: 'In-Depth' });
  assert.equal(switchTo('<nav class="tabs"><a href="/weeks/">Past weeks</a></nav>'), null);
  assert.equal(switchTo(''), null);
});

test('a pair of pages must point at each other', () => {
  const full = viewSwitch('full', '/summary/');
  const summary = viewSwitch('summary', '/week/2026-11-30/');
  assert.deepEqual(switchProblems(full, summary), []);
  assert.deepEqual(switchProblems('<p>no switch</p>', summary), ['the full page has no switch to the summary']);
  assert.deepEqual(switchProblems(full, '<p>no switch</p>'), ['the summary page has no switch to the full version']);
  // A switch that points the wrong way is as bad as none.
  assert.deepEqual(switchProblems(viewSwitch('full', '/week/2026-11-30/'), summary), ['the full page has no switch to the summary']);
  assert.deepEqual(switchProblems(full, viewSwitch('summary', '/summary/week/2026-11-30/')), ['the summary page has no switch to the full version']);
  // The site's front page is the summary, so a "In-Depth" link that only goes back to the front page goes nowhere.
  assert.deepEqual(switchProblems(full, viewSwitch('summary', '/')), ['the summary page has no switch to the full version']);
});

// The live check after a deploy starts from the front page, which is the summary: it follows "In-Depth",
// then that page's "Summary", the way a visitor would.
const FULL = '/week/2026-11-30/ssundee/';
const SUM = '/summary/week/2026-11-30/ssundee/';
const front = `<header>${viewSwitch('summary', FULL)}</header>`;
const site = (pages) => { const asked = []; const load = async (path) => { asked.push(path); return pages[path] || { status: 404, html: '' }; }; return { asked, load }; };

test('from the front page, the full version and the way back both answer', async () => {
  const s = site({ [FULL]: { status: 200, html: viewSwitch('full', SUM) }, [SUM]: { status: 200, html: front } });
  assert.deepEqual(await pairProblems(front, s.load), []);
  assert.deepEqual(s.asked, [FULL, SUM]);
});

test('a front page that is not the summary, or has no switch, is reported without asking for anything', async () => {
  const s = site({});
  assert.deepEqual(await pairProblems('<p>no switch</p>', s.load), ['the front page has no switch to the full version']);
  // A front page that is a full page (its switch says Summary) is the old layout: the site must open on the summary.
  assert.deepEqual(await pairProblems(viewSwitch('full', SUM), s.load), ['the front page has no switch to the full version']);
  // The word on the link decides, not only where it goes.
  assert.deepEqual(await pairProblems(viewSwitch('full', FULL), s.load), ['the front page has no switch to the full version']);
  assert.deepEqual(s.asked, []);
});

test('a full version that does not answer, or does not point back, is reported by its address', async () => {
  assert.deepEqual(await pairProblems(front, site({}).load), [`${FULL} answered 404 (expected 200): the front page's "In-Depth" link lands on nothing`]);
  assert.deepEqual(await pairProblems(front, site({ [FULL]: { status: 200, html: '<p>no switch</p>' } }).load), ['the full page has no switch to the summary']);
  assert.deepEqual(await pairProblems(front, site({ [FULL]: { status: 200, html: viewSwitch('full', SUM) } }).load), [`${SUM} answered 404 (expected 200): the full page's "Summary" link lands on nothing`]);
});

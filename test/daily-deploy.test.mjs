// The deploy checks a report front page (Task 9). A build with reports/<day>.json opens on the
// newest report: the deploy must see that, must not refuse it over the summary_first switch (which
// still governs a build with no report), and must look for the report's day on the front page.
// Everything here works on temp folders: no network, no netlify.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { builtShape, frontCheckProblem, frontExpected, recordsWeek, sendPlan } from '../lib/glance-build.mjs';
import { viewSwitch } from '../lib/views.mjs';
import { SECTIONS, LEGEND, EMPTY } from '../lib/daily/rules.mjs';
import { dayTitle } from '../lib/daily/compile.mjs';
import { reportPage } from '../lib/daily/render.mjs';
import { weekTitle } from '../lib/set.mjs';

const W = '2026-11-30';
const DAY = '2026-12-15';
const report = (day) => ({
  day, title: dayTitle(day), legend: LEGEND,
  sections: SECTIONS.map((s) => ({ id: s.id, title: s.title, items: [], empty: EMPTY })),
  alreadyMade: [], excluded: { total: 0, byReason: {} }, headline: 'Nothing today',
});
const withDir = (fn) => { const dir = mkdtempSync(join(tmpdir(), 'daily-deploy-')); try { return fn(dir); } finally { rmSync(dir, { recursive: true, force: true }); } };
const put = (dir, path, html) => { const f = join(dir, path, 'index.html'); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };
const summaryFirstOn = { site: { summary: true, summary_first: true } };

test('builtShape sees a daily front page', () => withDir((dir) => {
  put(dir, '/summary/', reportPage(report(DAY)));
  put(dir, '/', reportPage(report(DAY)));
  assert.deepEqual(builtShape(dir), { has: true, first: false, daily: true });
  // Only the exact marker on <main> counts: the words in passing do not make a report.
  put(dir, '/', `<p>about data-daily-report</p>${viewSwitch('summary', `/week/${W}/ssundee/`)}`);
  assert.equal(builtShape(dir).daily, false);
}));

test('sendPlan does not refuse a daily build while summary_first is true', () => {
  for (const prod of [false, true]) {
    for (const has of [true, false]) {
      assert.equal(sendPlan({ config: summaryFirstOn, built: false, has, daily: true, prod, env: {} }).refused, '', `prod ${prod}, has ${has}`);
    }
  }
  // And with the switch off, a daily build still goes.
  assert.equal(sendPlan({ config: { site: {} }, built: false, has: true, daily: true, prod: true, env: {} }).refused, '');
});

test('sendPlan still refuses a weekly full-first build while summary_first is true', () => {
  assert.match(sendPlan({ config: summaryFirstOn, built: false, has: true, prod: true, env: {} }).refused, /npm run build/);
  assert.match(sendPlan({ config: summaryFirstOn, built: false, has: true, daily: false, prod: false, env: {} }).refused, /npm run build/);
  assert.equal(sendPlan({ config: summaryFirstOn, built: true, has: true, daily: false, prod: true, env: {} }).refused, '');
});

test("an all-empty report's front page carries its day title", () => withDir((root) => {
  mkdirSync(join(root, 'reports', 'drafts'), { recursive: true });
  mkdirSync(join(root, 'sets'), { recursive: true });
  writeFileSync(join(root, 'sets', `${W}.json`), '{}');
  writeFileSync(join(root, 'reports', '2026-12-14.json'), JSON.stringify(report('2026-12-14')));
  writeFileSync(join(root, 'reports', `${DAY}.json`), JSON.stringify(report(DAY)));
  writeFileSync(join(root, 'reports', 'drafts', '2026-12-16.json'), '{}');
  writeFileSync(join(root, 'reports', 'notes.md'), 'not a report');
  const dist = join(root, 'dist');
  const front = reportPage(report(DAY));
  put(dist, '/', front);
  put(dist, '/summary/', front);
  const shape = builtShape(dist);
  assert.equal(shape.daily, true);
  const expected = frontExpected(root, shape);
  assert.equal(expected, dayTitle(DAY));
  assert.ok(front.includes(expected), 'the front page shows the day');
  for (const s of SECTIONS) assert.ok(front.includes(`data-section="${s.id}"`), s.id);
  assert.equal(front.split(EMPTY).length - 1, SECTIONS.length, 'four empty lines');
  // A weekly build expects the newest week's title, as before.
  assert.equal(frontExpected(root, { ...shape, daily: false }), weekTitle(W));
  // No weeks and no reports: nothing to expect.
  withDir((bare) => { assert.equal(frontExpected(bare, { daily: false }), null); assert.equal(frontExpected(bare, { daily: true }), null); });
}));

test('a daily build with no report to check its front page against is refused with a clear message', () => {
  const msg = frontCheckProblem({ daily: true }, null);
  assert.match(msg, /daily report/);
  assert.match(msg, /reports\/<day>\.json/);
  assert.match(msg, /Not deploying/);
  assert.equal(frontCheckProblem({ daily: true }, dayTitle(DAY)), '');
  // A weekly build with no week keeps the old behaviour: no front check, no refusal.
  assert.equal(frontCheckProblem({ daily: false }, null), '');
});

test('the weekly "waiting for the owner to confirm" record is kept only for a weekly build', () => {
  assert.equal(recordsWeek({ daily: true }, W), false);
  assert.equal(recordsWeek({ daily: false }, W), true);
  assert.equal(recordsWeek({ daily: false }, undefined), false);
});

test('deploy.mjs refuses an unchecked daily front page only after the --rename block', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../tools/deploy.mjs', import.meta.url), 'utf8');
  const rename = src.indexOf("flag('rename')");
  const refuse = src.indexOf('frontCheckProblem(shape');
  assert.ok(rename > 0 && refuse > 0);
  assert.ok(refuse > src.indexOf('process.exit(0);', rename), 'the refusal comes after the rename block ends');
});

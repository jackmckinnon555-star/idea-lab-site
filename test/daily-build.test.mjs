// The build serves the daily report (Task 8). The whole site is built into a temp copy of this
// project, once with no report and once with one fixture report, so the real reports/ and dist/
// are never touched.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SECTIONS, LEGEND, EMPTY } from '../lib/daily/rules.mjs';
import { dayTitle } from '../lib/daily/compile.mjs';
import { builtShape, frontExpected } from '../lib/glance-build.mjs';

const HERE = resolve(fileURLToPath(import.meta.url), '..', '..');
const DAY = '2026-12-15';
const OLDER = '2026-12-14';

const report = (day, headline) => ({
  day, title: dayTitle(day), legend: LEGEND,
  sections: SECTIONS.map((s) => ({ id: s.id, title: s.title, items: [], empty: EMPTY })),
  alreadyMade: [], excluded: { total: 0, byReason: {} }, headline,
});

// A copy of what the build reads. Big read-only folders are linked, never copied.
function tempProject() {
  const root = mkdtempSync(join(tmpdir(), 'idea-lab-daily-build-'));
  for (const d of ['tools', 'lib', 'site', 'glance', 'sets', 'config']) if (existsSync(join(HERE, d))) cpSync(join(HERE, d), join(root, d), { recursive: true });
  for (const f of ['config.json', 'package.json']) cpSync(join(HERE, f), join(root, f));
  for (const d of ['node_modules', 'research', 'data']) if (existsSync(join(HERE, d))) symlinkSync(join(HERE, d), join(root, d), 'junction');
  return root;
}
const build = (root) => execFileSync(process.execPath, [join(root, 'tools', 'build.mjs')], { cwd: root, encoding: 'utf8', env: { ...process.env } });
const pagesIn = (dir) => readdirSync(dir, { withFileTypes: true, recursive: true }).filter((e) => e.isFile() && e.name.endsWith('.html')).map((e) => join(e.parentPath ?? e.path, e.name));
const navOf = (html) => {
  // The top bar of either version: everything from the logo to the end of the bar.
  const start = html.indexOf('class="logo"');
  const end = html.indexOf('</div></', start);
  return start < 0 ? '' : html.slice(start, end < 0 ? undefined : end);
};
const footOf = (html) => { const i = html.indexOf('<footer'); return i < 0 ? '' : html.slice(i, html.indexOf('</footer>', i)); };

test('the build serves the newest report at the front, at /summary/ and under /reports/', { timeout: 120000 }, () => {
  const root = tempProject();
  try {
    // With no report the site is the weekly one, as before.
    build(root);
    const dist = join(root, 'dist');
    assert.ok(!readFileSync(join(dist, 'index.html'), 'utf8').includes('data-daily-report'), 'no report: the front page is not a report');
    assert.ok(!existsSync(join(dist, 'reports')), 'no report: no /reports/ pages');
    assert.ok(existsSync(join(dist, 'daily.css')), 'the report style sheet is copied');

    mkdirSync(join(root, 'reports', 'drafts'), { recursive: true });
    writeFileSync(join(root, 'reports', `${OLDER}.json`), JSON.stringify(report(OLDER, 'An older find')));
    writeFileSync(join(root, 'reports', `${DAY}.json`), JSON.stringify(report(DAY, 'The newest find')));
    writeFileSync(join(root, 'reports', 'drafts', `${DAY}.json`), '{"not":"a report"}');
    const out = build(root);
    assert.match(out, /Built \d+ pages/);

    for (const f of ['index.html', join('summary', 'index.html')]) {
      const html = readFileSync(join(dist, f), 'utf8');
      assert.ok(html.includes(dayTitle(DAY)), `${f} carries the newest report's day`);
      assert.ok(html.includes('data-daily-report'), `${f} is the report`);
      assert.ok(!html.includes(dayTitle(OLDER)), `${f} is not the older report`);
    }
    // What the deploy reads off this folder (Task 9): a daily front page, expecting the newest day.
    const shape = builtShape(dist);
    assert.equal(shape.daily, true, 'the deploy sees a daily front page');
    assert.equal(frontExpected(root, shape), dayTitle(DAY));
    assert.ok(readFileSync(join(dist, 'reports', DAY, 'index.html'), 'utf8').includes(dayTitle(DAY)));
    assert.ok(readFileSync(join(dist, 'reports', OLDER, 'index.html'), 'utf8').includes(dayTitle(OLDER)));
    const past = readFileSync(join(dist, 'reports', 'index.html'), 'utf8');
    assert.ok(past.indexOf(dayTitle(DAY)) < past.indexOf(dayTitle(OLDER)), 'past reports, newest first');

    // The weekly pages keep their addresses, with their switch between the two versions.
    const week = readFileSync(join(dist, 'week', '2026-12-14', 'ssundee', 'index.html'), 'utf8');
    assert.match(week, /class="views"|aria-label="View"/);
    assert.ok(existsSync(join(dist, 'summary', 'week', '2026-12-14', 'index.html')));
    assert.ok(existsSync(join(dist, 'weeks', 'index.html')), 'Past weeks stays up, unlinked');
    assert.ok(existsSync(join(dist, 'research', 'index.html')), 'Research stays up');

    // Past weeks and Research leave every page's navigation (top bar and the summary's foot).
    for (const f of pagesIn(dist)) {
      const html = readFileSync(f, 'utf8');
      const bar = `${navOf(html)}${footOf(html)}`;
      assert.ok(!bar.includes('href="/weeks/"'), `${f.slice(dist.length)}: Past weeks link in its navigation`);
      assert.ok(!bar.includes('href="/research/"'), `${f.slice(dist.length)}: Research link in its navigation`);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('the build refuses a report whose file name is not its day', { timeout: 120000 }, () => {
  const root = tempProject();
  try {
    mkdirSync(join(root, 'reports'), { recursive: true });
    writeFileSync(join(root, 'reports', `${DAY}.json`), JSON.stringify(report(OLDER, 'Filed under the wrong day')));
    let failed = null;
    try { execFileSync(process.execPath, [join(root, 'tools', 'build.mjs')], { cwd: root, encoding: 'utf8', stdio: 'pipe' }); } catch (err) { failed = err; }
    assert.ok(failed, 'the build failed');
    assert.equal(failed.status, 1);
    assert.match(`${failed.stderr}`, new RegExp(`reports/${DAY}\\.json.*${OLDER}`));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// Writes the summary pages (lib/glance.mjs, lib/glance-render.mjs) into the site's folder, under
// /summary and as the site's front page, and checks that every switch between the two versions
// lands on a page. No network.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { BASE, homePath, movedPaths } from './glance.mjs';
import { glancePages } from './glance-render.mjs';
import { FULL_LABEL, switchTo } from './views.mjs';
import { weekTitle } from './set.mjs';
import { dayTitle } from './daily/compile.mjs';

/** The mark lib/daily/render.mjs puts on a daily report's <main>. Only this exact text makes a page a report. */
export const DAILY_MARK = '<main class="daily" data-daily-report';
const isReport = (html) => String(html || '').includes(DAILY_MARK);

/**
 * Does the site open on the summary? It changes the front page for everyone, so it is a switch in
 * config.json, "site": { "summary_first": true }, and only the word true turns it on. One build can
 * ask for it with --summary-first whatever the file says: a preview for the owner. A deploy builds
 * the site again (Netlify runs tools/build.mjs itself), and tells that build the same thing with a
 * mark in its environment (buildEnv below).
 */
export const SUMMARY_ENV = 'IDEA_LAB_SUMMARY_FIRST';
export const summaryFirst = (config, args = [], env = {}) => config?.site?.summary_first === true || args.includes('--summary-first') || env[SUMMARY_ENV] === '1';

/**
 * Does the site have the summary at all? Yes when it opens on it, and yes when config.json says
 * "site": { "summary": true }: then both versions are built and the full pages are the front page,
 * the summary one click away on every page (the owner, 7 Dec 2026). Only the word true turns it on.
 */
export const hasSummary = (config, args = [], env = {}) => summaryFirst(config, args, env) || config?.site?.summary === true;

/**
 * What a built folder holds: `has` the summary under /summary, `first` whether its front page is the
 * summary, and `daily` whether its front page is a daily report (tools/build.mjs writes the newest
 * report there when reports/<day>.json exist).
 */
export function builtShape(dist) {
  const has = existsSync(join(dist, BASE, 'index.html'));
  const front = existsSync(join(dist, 'index.html')) ? readFileSync(join(dist, 'index.html'), 'utf8') : '';
  return { has, first: has && switchTo(front)?.label === FULL_LABEL, daily: isReport(front) };
}

/**
 * The title a visitor should see on the front page of the build in `root`/dist, as told by builtShape:
 * a daily front page shows the newest report's day (reports/<day>.json), else the newest published
 * week (sets/<week>.json). null when there is none.
 */
export function frontExpected(root, shape) {
  const newest = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)?.slice(0, 10) : undefined);
  if (shape?.daily) { const day = newest(join(root, 'reports')); return day ? dayTitle(day) : null; }
  const week = newest(join(root, 'sets'));
  return week ? weekTitle(week) : null;
}

/**
 * Why a deploy must stop before sending anything, given builtShape and frontExpected: a build whose
 * front page is a daily report, with no report day to look for on it. '' when it may go on. (A weekly
 * build with no week has nothing to check, as before.)
 */
export function frontCheckProblem(shape, expected) {
  if (shape?.daily && !expected) return 'The build opens on a daily report, but no reports/<day>.json was found, so its front page cannot be checked. Not deploying.';
  return '';
}

/** Does a good publish go on the weekly record (and its "waiting for the owner to confirm" line)? Only a weekly build with a set. */
export const recordsWeek = (shape, newestWeek) => Boolean(newestWeek) && !shape?.daily;

/**
 * The environment for the build a deploy runs. `built` is whether the folder that was checked holds
 * the summary: then the mark is set, so the build that goes up is the build that was checked. If not,
 * the mark is taken off, however it is spelled (Windows reads these names without regard to case),
 * so one left in a shell cannot reach a publish. The environment handed in is not changed.
 */
export function buildEnv(env, built) {
  const out = Object.fromEntries(Object.entries(env).filter(([name]) => name.toUpperCase() !== SUMMARY_ENV));
  if (built) out[SUMMARY_ENV] = '1';
  return out;
}

/**
 * May this build be sent? `wanted` is what the switch says, `built` whether the folder opens on the
 * summary, `prod` whether it is being published. `summary`, when given, is the same pair for having
 * the summary at all ({ wanted, built }): a folder and a config that disagree about that are never
 * sent. `daily`: the folder opens on a daily report, which is the front page and /summary/ whatever
 * the switches say, so they do not decide it (they still govern a build with no report).
 * A sentence when it may not, else ''.
 */
export function sendProblem({ wanted, built, prod, summary = null, daily = false }) {
  if (daily) return '';
  if (wanted && !built) return 'config.json says the site opens on the summary, but dist/ was built without it, so nothing was sent. Run: npm run build';
  if (!wanted && built && prod) return 'dist/ was built with the summary first, but the switch for it is off in config.json ("site": { "summary_first": true }), so nothing was published. The switch is the owner\'s: a preview of this build can be sent with npm run deploy';
  if (summary?.wanted && !summary.built) return 'config.json says the site has the summary ("site": { "summary": true }), but dist/ was built without it, so nothing was sent. Run: npm run build';
  if (summary && !summary.wanted && summary.built && !built) return 'dist/ holds the summary, but config.json does not ask for it, so nothing was sent. Run: npm run build';
  return '';
}

/**
 * @param dist    the folder the site is built into
 * @param models  one glanceModel per published week, oldest first
 * @param src     the folder holding the summary's style.css and app.js
 * @param front   whether the summary is also the site's front page (default). When it is not, the
 *                full pages' build writes the front page and the summary's own home is /summary/
 * @returns { pages, redirects, headers }: how many pages were written, and the lines the build adds
 *          to the site's _redirects and _headers files
 */
export function writeSummary(dist, models, src, { front = true } = {}) {
  const home = join(dist, BASE);
  mkdirSync(home, { recursive: true });
  for (const f of ['style.css', 'app.js']) cpSync(join(src, f), join(home, f));
  // Each page asks for the two files with a mark of the file's content in the address
  // ("/summary/style.css?v=1a2b3c"). A changed file has a new address, so a browser may keep each for
  // a year: going from tab to tab then asks the server for the page alone.
  const mark = (f) => createHash('sha1').update(readFileSync(join(src, f))).digest('hex').slice(0, 10);
  const assets = { css: `${BASE}/style.css?v=${mark('style.css')}`, js: `${BASE}/app.js?v=${mark('app.js')}`, home: front ? '/' : `${BASE}/` };
  const write = (path, html) => { const file = join(dist, path, 'index.html'); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, html); };
  const weeks = models.map((m) => ({ week: m.week, title: m.title, home: homePath(m) })).reverse();
  const latest = models.at(-1);
  let pages = 0;
  for (const m of models) {
    for (const p of glancePages(m, { weeks, assets })) {
      write(p.path, p.html); pages += 1;
      // The newest week's first tab (or its top picks, in a week with no leading section) is the
      // summary's front page, and the site's too when the site opens on the summary (the owner,
      // 4 Dec 2026; since 7 Dec 2026 the site opens on the full pages and this is /summary/ only).
      if (m === latest && p.path === homePath(m)) { write(`${BASE}/`, p.html); pages += 1; if (front) { write('/', p.html); pages += 1; } }
    }
  }
  // A section shown on another section's tab (the All Out games, on the main channel's) had a tab of
  // its own once. Its old address, and its ideas' under it, is sent on.
  const redirects = models.flatMap((m) => movedPaths(m)).map((r) => `${r.from}* ${r.to}:splat 302`);
  const keep = '  Cache-Control: public, max-age=31536000, immutable';
  return { pages, redirects, headers: [`${BASE}/style.css`, keep, `${BASE}/app.js`, keep] };
}

/**
 * What a deploy may send, decided in one place: `refused` is a sentence when it may not go (else ''),
 * `env` is the environment for the build the deploy runs. Whether the summary is wanted is read from
 * the file alone, never from the arguments or the environment. `built` is whether the checked folder
 * opens on the summary, `has` whether it holds the summary at all (a caller that does not say is
 * taken to mean the same thing by both), `daily` whether its front page is a daily report.
 */
export function sendPlan({ config, built, has = built, daily = false, prod, env }) {
  return { refused: sendProblem({ wanted: summaryFirst(config), built, prod, summary: { wanted: hasSummary(config), built: has }, daily }), env: buildEnv(env, built) };
}

/**
 * The _redirects lines for sections that changed their id inside a week ([{ from, to }], from
 * movedSections): the old pages are sent on to the section's page now, in the full version and,
 * with `summary`, under /summary too. The same old id named twice gives one line.
 */
export function movedLines(week, moved, { summary }) {
  const line = (base) => (r) => `${base}/week/${week}/${r.from}/* ${base}/week/${week}/${r.to}/ 302`;
  return [...new Set([...moved.map(line('')), ...(summary ? moved.map(line(BASE)) : [])])];
}

/** Where an address of the old, separate summary site lands now: the same path under /summary on the main site. */
export const forwardTo = (main, path) => `${main.replace(/\/+$/, '')}${BASE}${path}`;

/**
 * The files published to the old summary site so that every address on it is sent on (tools/
 * forward-summarized.mjs): one forced rule, a 302 so it can be undone, the "do not list" header,
 * and a plain link for a reader whose browser does not follow. { name: content }.
 */
export function forwardFiles(main) {
  const to = forwardTo(main, '/');
  return {
    _redirects: `/* ${to}:splat 302!\n`,
    _headers: '/*\n  X-Robots-Tag: noindex, nofollow\n  Referrer-Policy: no-referrer\n',
    'index.html': `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>Idea Lab</title><p><a href="${to}">The Idea Lab summary is here now.</a></p>\n`,
  };
}

/** Every built page whose switch points at nothing (no page there, or no such card on it): [{ page, to }]. There must be none. */
export function lostSwitches(dist) {
  const lost = [];
  const seen = new Map();
  const read = (path) => { if (!seen.has(path)) { const f = join(dist, path, 'index.html'); seen.set(path, existsSync(f) ? readFileSync(f, 'utf8') : null); } return seen.get(path); };
  const walk = (dir, at) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) { walk(join(dir, e.name), `${at}${e.name}/`); continue; }
      if (e.name !== 'index.html') continue;
      const own = readFileSync(join(dir, e.name), 'utf8');
      const sw = switchTo(own);
      // A week's page, in either version, always has the switch: one without it is lost too
      // (to: ''). Pages that exist once (Research, Past weeks) have none and are left alone, and so
      // is the daily report, which is served at /summary/ too (lib/daily/render.mjs marks its <main>).
      if (!sw) { if (/^\/(?:week|summary)\//.test(at) && !isReport(own)) lost.push({ page: at, to: '' }); continue; }
      const [path, anchor = ''] = sw.to.split('#');
      const html = path.startsWith('/') ? read(path.split('?')[0]) : null;
      if (html == null || (anchor && !html.includes(`id="${anchor}"`))) lost.push({ page: at, to: sw.to });
    }
  };
  walk(dist, '/');
  return lost;
}

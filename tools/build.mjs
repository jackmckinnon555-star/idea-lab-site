// Build the whole site into dist/ from the compiled sets and the research archive. No network.
//
//   node tools/build.mjs                    as config.json says ("site": { "summary": true|false, "summary_first": true|false })
//   node tools/build.mjs --summary-first    one build with the summary first, whatever the file says
//
// With "summary": true the site is one site with two versions of each week: the full pages at /week,
// the summary under /summary, each page with a switch to the other. The front page is the newest
// week's first full page (the owner, 7 Dec 2026), unless "summary_first": true makes it the summary.
// With neither, the full pages only.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { marked } from 'marked';
import { ROOT } from '../lib/ledger.mjs';
import { dailyReport, esc, ideaBank, methodsPage, researchIndex, researchPage, sectionPage, setDailyMode, uploadsTable, weeksPage } from '../lib/render.mjs';
import { movedSections } from '../lib/set.mjs';
import { withBar } from '../lib/backed.mjs';
import { glanceModel, homePath, mainLinks, summaryOf, unusableIds } from '../lib/glance.mjs';
import { hasSummary, lostSwitches, movedLines, summaryFirst, writeSummary } from '../lib/glance-build.mjs';
import { pastReportsPage, reportPage } from '../lib/daily/render.mjs';
// The private Roblox vault is never published. A research note that names it loses that sentence in
// the published copy (the note itself is not touched), and the build fails if anything private is left.
import { VAULT, leaksIn, scrub, walk } from '../lib/private.mjs';

const DIST = join(ROOT, 'dist');

const write = (rel, html) => { const file = join(DIST, rel); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, html); };
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

// Once daily reports exist the weekly sets have stopped: no weekly page promises a next set.
setDailyMode(existsSync(join(ROOT, 'reports')) && readdirSync(join(ROOT, 'reports')).some((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)));

const setsDir = join(ROOT, 'sets');
const raw = (existsSync(setsDir) ? readdirSync(setsDir) : []).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().map((f) => readJson(join(setsDir, f)));
// The pages show each week with the bar applied (lib/backed.mjs): what clears it is put forward, the
// rest sits in a fold at the foot of its tab. What he went on to post is matched against every idea.
const sets = raw.map(withBar);
if (!sets.length) { console.error('No published set yet. Run: npm run week:publish'); process.exit(1); }
const latest = sets.at(-1);

// Opening the site on the summary changes its front page for everyone, so it is the owner's switch
// (config.json, "site": { "summary_first": true }), like the lock. --summary-first builds it once
// for a preview; tools/deploy.mjs will not publish such a build while the switch is off. Netlify runs
// this file again when a deploy is sent: the deploy tool tells that run what it checked through the
// environment (lib/glance-build.mjs, buildEnv).
const siteConfig = readJson(join(ROOT, 'config.json'));
const FIRST = summaryFirst(siteConfig, process.argv.slice(2), process.env);
// Both versions are built when the site opens on the summary, and also when config.json says
// "site": { "summary": true }: then the full pages are the front page and the summary is one click
// away on every page (the owner, 7 Dec 2026).
const ONE = hasSummary(siteConfig, process.argv.slice(2), process.env);
// The summary of each week (the picture-led version, under /summary), from the same sets. The full
// pages are in the same site, so their addresses carry no site name.
const models = new Map(sets.map((set) => [set.week, glanceModel(set, { main: '' })]));
// A section's and an idea's id are folders in its summary address. week:check refuses a bad one;
// this is the last stop, before anything already built is thrown away.
if (ONE) for (const m of models.values()) {
  const bad = unusableIds(m);
  if (bad.length) { console.error(`Not built: week ${m.week} has ${bad.length === 1 ? 'an id' : 'ids'} that cannot be an address (used twice, or not plain letters, digits, dots and dashes): ${bad.join(', ')}`); process.exit(1); }
}

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
for (const f of ['style.css', 'app.js', 'countdown.js', 'daily.css']) cpSync(join(ROOT, 'site', f), join(DIST, f));
let pages = 0;

// 1. Every week, every section: the full pages. A week's first section is also that week's own
// front page (/week/<week>/). With the summary first, each page carries the switch to its summary
// and the site's front page is the summary (1b: the owner, 4 Dec 2026); without it, the newest
// week's first section is the front page.
for (const set of sets) {
  for (const [i, section] of set.sections.entries()) {
    const html = sectionPage(set, section, latest, { summary: ONE ? summaryOf(models.get(set.week), section.id) : '' });
    write(`week/${set.week}/${section.id}/index.html`, html); pages += 1;
    if (i === 0) write(`week/${set.week}/index.html`, html);
    if (i === 0 && set === latest && !FIRST) write('index.html', html);
  }
}
// Past weeks: each week's date, opening that whole week in the version the site opens on.
write('weeks/index.html', weeksPage(sets, latest, { open: (set) => (FIRST ? homePath(models.get(set.week)) : `/week/${set.week}/`) })); pages += 1;
// 1b. The summary of every week, under /summary. The newest week's first summary page is also the
// site's front page.
const summary = ONE ? writeSummary(DIST, [...models.values()], join(ROOT, 'glance'), { front: FIRST }) : { pages: 0, redirects: [], headers: [] };
pages += summary.pages;
// 1c. The daily report (lib/daily). When reports/<day>.json exist, the newest is the site's front
// page and /summary/ (the address the team already uses), written over what 1 and 1b put there; each
// report has its own page under /reports/<day>/, and /reports/ lists them all. The weekly pages keep
// their addresses. With no report this writes nothing.
const reportsDir = join(ROOT, 'reports');
const reports = (existsSync(reportsDir) ? readdirSync(reportsDir) : []).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().map((f) => {
  const r = readJson(join(reportsDir, f));
  // A report is filed under its own day: one under another name would put the wrong day on the front page.
  if (f !== `${r?.day}.json`) { console.error(`Not built: reports/${f} holds the report for ${r?.day ?? 'no day'}; its file must be named ${r?.day ?? '<day>'}.json.`); process.exit(1); }
  return r;
});
if (reports.length) {
  const today = reports.at(-1);
  const front = reportPage(today, { reports });
  write('index.html', front);
  write('summary/index.html', front);
  for (const r of reports) { write(`reports/${r.day}/index.html`, reportPage(r, { reports })); pages += 1; }
  write('reports/index.html', pastReportsPage(reports)); pages += 1;
}
// One _redirects file for the site. A section that changed its id inside a week had pages under the
// old one: send them on to the section's page now, so a kept link still lands. Then the summary's
// own (a section that is shown on another section's tab). (The local preview server does not read
// this file: Netlify does.)
const redirects = [
  ...sets.flatMap((set) => movedLines(set.week, movedSections(set), { summary: ONE })),
  ...summary.redirects,
];
if (redirects.length) writeFileSync(join(DIST, '_redirects'), `${redirects.join('\n')}\n`);
// netlify.toml already tells search engines to leave every page out. This adds only what the summary's two files need.
if (summary.headers.length) writeFileSync(join(DIST, '_headers'), `${summary.headers.join('\n')}\n`);

// 2. The research archive.
const filesDir = join(ROOT, 'research', 'files');
const index = existsSync(join(ROOT, 'research', 'index.json')) ? readJson(join(ROOT, 'research', 'index.json')).pieces : [];
if (existsSync(filesDir)) {
  cpSync(filesDir, join(DIST, 'research', 'files'), { recursive: true, filter: (src) => !src.includes('_outliers-app') });
  for (const f of walk(join(DIST, 'research', 'files')).filter((n) => n.endsWith('.md'))) {
    const text = readFileSync(f, 'utf8');
    if (VAULT.test(text)) writeFileSync(f, scrub(text));
  }
}

const pieces = [];
for (const piece of index) {
  // A sweep's three data files open as one part: the Outlier Trends page on that run.
  const raw = piece.kind === 'sweep' ? [{ label: 'The sweep', type: 'sweep' }] : piece.parts;
  const parts = raw.map((p, i) => ({ ...p, href: i === 0 ? `/research/${piece.id}/` : `/research/${piece.id}/${i + 1}/` }));
  const shown = { ...piece, parts };
  for (const [i, part] of parts.entries()) {
    const src = part.file ? join(filesDir, part.file) : null;
    const url = part.file ? `/research/files/${part.file.split('/').map(encodeURIComponent).join('/')}` : null;
    let content = '';
    if (part.type === 'md') content = `<div class="panel prose">${marked.parse(scrub(readFileSync(src, 'utf8')))}</div>`;
    else if (part.type === 'html' || part.type === 'pdf') content = `<p class="fine"><a href="${url}" target="_blank" rel="noopener">Open on its own page</a></p><iframe class="embed" src="${url}" title="${esc(part.label)}"></iframe>`;
    else if (part.type === 'daily') content = dailyReport(readJson(src));
    else if (part.type === 'idea-bank') { const data = readJson(src); content = ideaBank(Array.isArray(data) ? data : data.ideas || []); }
    else if (part.type === 'uploads') content = uploadsTable(readJson(join(filesDir, part.file)));
    else if (part.type === 'sweep') content = `<p class="fine"><a href="/outliers/#${piece.run}" target="_blank" rel="noopener">Open on its own page</a></p><iframe class="embed" src="/outliers/#${piece.run}" title="Outlier Trends"></iframe>`;
    write(`${part.href.slice(1)}index.html`, researchPage({ piece: shown, part, partIndex: i, content, latest })); pages += 1;
  }
  pieces.push(shown);
}

// 3. The methods page, from the newest set's own model snapshot.
const m = latest.model;
write('research/how-the-scores-work/index.html', methodsPage(latest, latest)); pages += 1;
pieces.push({ id: 'how-the-scores-work', kind: 'methods', date: m.day, title: 'How the scores work', finding: m.catalog ? 'How each estimate is built from his whole back catalogue and recent videos on other channels, how it is tested, and what the numbers can and cannot tell you.' : 'The regression on his channel, the trend test, and what the numbers can and cannot tell you.', big: m.catalog ? { value: m.catalog.videos.toLocaleString('en-US'), label: 'of his uploads behind every estimate' } : { value: String(m.fit.n_features), label: 'things measured about each of his videos' } });
write('research/index.html', researchIndex(pieces.sort((a, b) => (a.date < b.date ? 1 : -1)), latest)); pages += 1;

// 4. The Outlier Trends page, as approved, pointed at this site's copy of the data.
const app = join(filesDir, '_outliers-app');
if (existsSync(app)) {
  const out = join(DIST, 'outliers');
  mkdirSync(join(out, 'lib'), { recursive: true });
  const fix = (s) => s.replaceAll('"/style.css"', '"/outliers/style.css"').replaceAll('"/app.js"', '"/outliers/app.js"').replaceAll('"/lib/', '"/outliers/lib/').replaceAll('"/api/runs"', '"/outliers/runs.json"').replaceAll('`/data/${day}/', '`/research/files/outliers-${day}/');
  for (const f of ['index.html', 'app.js', 'style.css']) writeFileSync(join(out, f), fix(readFileSync(join(app, 'site', f), 'utf8')));
  for (const f of readdirSync(join(app, 'lib'))) writeFileSync(join(out, 'lib', f), fix(readFileSync(join(app, 'lib', f), 'utf8')));
  writeFileSync(join(out, 'runs.json'), JSON.stringify(index.filter((p) => p.kind === 'sweep').map((p) => p.run).sort().reverse()));
}

// Last gate before anything can be published: no text file in dist may name something private.
const leaks = leaksIn(DIST);
if (leaks.length) {
  console.error(`Not built: ${leaks.length} file${leaks.length === 1 ? '' : 's'} would publish something private:\n${leaks.map((f) => `  ${f.slice(DIST.length + 1)}`).join('\n')}`);
  rmSync(DIST, { recursive: true, force: true });
  process.exit(1);
}

// Every switch between the two versions, and every "full card" link from the summary, must land.
const lost = ONE ? lostSwitches(DIST) : [];
const cards = !ONE ? [] : [...models.values()].flatMap((m) => mainLinks(m)).filter((l) => {
  const f = join(DIST, l.path, 'index.html');
  return !existsSync(f) || (l.anchor && !readFileSync(f, 'utf8').includes(`id="${l.anchor}"`));
});
if (lost.length || cards.length) {
  console.error(`Not built: ${lost.length + cards.length} link${lost.length + cards.length === 1 ? '' : 's'} between the full pages and the summary land on nothing:\n${[...lost.map((l) => `  ${l.page} -> ${l.to || '(this page has no switch)'}`), ...cards.map((l) => `  ${l.who}: ${l.path}${l.anchor ? `#${l.anchor}` : ''}`)].slice(0, 20).join('\n')}`);
  rmSync(DIST, { recursive: true, force: true });
  process.exit(1);
}

console.log(`Built ${pages} pages into dist/ (${reports.length ? `${reports.length} daily report${reports.length === 1 ? '' : 's'}, the newest at the front and /summary/; ` : ''}${sets.length} week${sets.length === 1 ? '' : 's'}, ${pieces.length} research pieces${ONE ? `, ${summary.pages} of them the summary under /summary${FIRST ? ', which the site opens on' : '; the site opens on the full pages'}` : '; the summary is switched off'}). Latest: week of ${latest.week}.`);

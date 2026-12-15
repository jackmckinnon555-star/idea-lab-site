// Publish the site to Netlify. Nothing here runs unless someone runs it.
//
//   node tools/deploy.mjs --setup <team-slug> [--name <site-name>]   once: create this project's own Netlify site
//   node tools/deploy.mjs --rename <site-name>                       change the site's name (and so its address)
//   node tools/deploy.mjs                 a private preview address, checked
//   node tools/deploy.mjs --prod          preview first; only if it passes its checks, publish to the live address
//
// --prod is safe to run with nobody watching: if the live address fails its checks, the version that
// was live before is put back by itself. A good publish is written to sets/record.json as "online",
// and stays "waiting for the owner" until they confirm it (tools/confirm.mjs).
//
// Two things this script exists to get right:
//   1. The link trap. D:\Claude is linked to a DIFFERENT Netlify site, and a folder without its own
//      .netlify/state.json silently inherits that. So this refuses to run without this folder's own
//      state file, and passes --site on every command.
//   2. Open or locked, on purpose. config.json "site.locked" says which. Open (the setting since
//      2 Dec 2026): no password, and every deploy is checked to serve its pages. Locked: lock/gate.js
//      is shipped as an edge function, the password lives in .site-pin (never printed, never
//      committed) and reaches Netlify as the SITE_PIN variable, and every deploy is tested: no
//      password must mean no page.
//
// And one thing it will not do by itself: change what the site opens on. config.json holds the
// owner's two switches for one site with two versions (tools/build.mjs): "site.summary" keeps the
// summary under /summary with the full pages as the front page (the setting since 7 Dec 2026), and
// "site.summary_first" opens the site on the summary instead. A folder that opens on the summary is
// published only while that switch is on; with it off, a preview of such a build may be sent and
// nothing more. A folder and a config that disagree about having the summary are never sent. When
// the folder holds both versions, every deploy is also checked from its front page: the switch to
// the other version must land, and so must the way back. A folder whose front page is a daily report
// (reports/<day>.json, also at /summary/) is sent whatever summary_first says, its front page must
// show the newest report's day, and it has no switch to follow from the front page.
import { execFileSync, execSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, config } from '../lib/ledger.mjs';
import { markOnline, setHash, status } from '../lib/record.mjs';
import { builtShape, frontCheckProblem, frontExpected, recordsWeek, sendPlan } from '../lib/glance-build.mjs';
import { pairProblems } from '../lib/views.mjs';

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(`--${name}`); return i === -1 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : ''); };
const prod = args.includes('--prod');
const locked = config.site?.locked === true;
const stateFile = join(ROOT, '.netlify', 'state.json');
const siteIdFile = join(ROOT, '.siteid');
const pinFile = join(ROOT, '.site-pin');
const edgeDir = join(ROOT, 'netlify', 'edge-functions');
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
const fail = (msg) => { console.error(`\n${msg}`); process.exit(1); };
// The Netlify CLI is run through node directly, with no shell in between, so every argument arrives
// exactly as written (Windows would otherwise need a shell to start netlify.cmd, and mangle JSON).
const cliEntry = (() => {
  try {
    const entry = join(execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(), 'netlify-cli', 'bin', 'run.js');
    return existsSync(entry) ? entry : null;
  } catch { return null; }
})();
if (!cliEntry) fail('Could not find the Netlify CLI. Install it with: npm install -g netlify-cli');
const netlify = (list, { quiet = false, env = process.env } = {}) => execFileSync(process.execPath, [cliEntry, ...list], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', quiet ? 'pipe' : 'inherit'] });
const lastJson = (out) => { const i = out.lastIndexOf('\n{'); return JSON.parse(i === -1 ? out.slice(out.indexOf('{')) : out.slice(i + 1)); };

// ---- one-time setup -------------------------------------------------------------------------
const team = flag('setup');
if (team !== null) {
  if (existsSync(siteIdFile)) fail(`This project already has a site (${readFileSync(siteIdFile, 'utf8').trim()}). Nothing to set up.`);
  if (!team) {
    const accounts = JSON.parse(netlify(['api', 'listAccountsForUser'], { quiet: true }));
    fail(`Say which team the site goes under:\n${accounts.map((a) => `  node tools/deploy.mjs --setup ${a.slug}     (${a.name})`).join('\n')}`);
  }
  const name = flag('name') || config.site?.name;
  if (!name) fail('Give the site a name: --name <site-name>, or "site.name" in config.json.');
  const made = lastJson(netlify(['sites:create', '--disable-linking', '--account-slug', team, '--name', name, '--json'], { quiet: true }));
  const id = made.id || made.site_id;
  if (!UUID.test(id || '')) fail('Netlify did not return a site id; nothing was written.');
  writeFileSync(siteIdFile, `${id}\n`);
  mkdirSync(join(ROOT, '.netlify'), { recursive: true });
  writeFileSync(stateFile, `${JSON.stringify({ siteId: id }, null, '\t')}\n`);
  console.log(`Created ${made.name} (${id}).\nWrote .siteid and this folder's own .netlify/state.json.\nNext: node tools/deploy.mjs   (a private preview)`);
  process.exit(0);
}

// ---- preflight ------------------------------------------------------------------------------
if (!existsSync(siteIdFile)) fail('No .siteid: this project has no Netlify site yet. Run: node tools/deploy.mjs --setup <team-slug>');
const siteId = readFileSync(siteIdFile, 'utf8').trim();
if (!UUID.test(siteId)) fail('.siteid does not hold a site id.');
if (!existsSync(stateFile)) fail('This folder has no .netlify/state.json of its own, so Netlify would use the workspace link and deploy to the WRONG site. Not deploying.');
if (JSON.parse(readFileSync(stateFile, 'utf8')).siteId !== siteId) fail('.netlify/state.json and .siteid name different sites. Not deploying.');
// What was built against what the owner's switch says: see the note at the top.
// `has`: the folder holds both versions. `first`: its front page is the summary (else the full pages are).
// `daily`: its front page is the newest daily report (also at /summary/), which has no switch between
// versions, so the switch check from the front page is not run for it; the switches still decide a
// build with no report.
const shape = builtShape(join(ROOT, 'dist'));
const oneSite = shape.has;
const pairFront = oneSite && !shape.daily;
const frontIs = shape.first ? 'summary' : 'full';

// ---- rename ---------------------------------------------------------------------------------
const newName = flag('rename');
if (newName !== null) {
  if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(newName)) fail('A site name is lower-case letters, digits and hyphens.');
  try {
    const site = JSON.parse(netlify(['api', 'updateSite', '--data', JSON.stringify({ site_id: siteId, body: { name: newName } })], { quiet: true }));
    if (site.name !== newName) fail(`Netlify kept the name "${site.name}".`);
    console.log(`The site is now called ${site.name}: ${site.ssl_url || site.url}\nThe old address no longer works.`);
  } catch (err) {
    const said = `${err.stderr || ''}${err.stdout || ''}`.trim().split(/\r?\n/).filter(Boolean).slice(-3).join(' | ');
    fail(`Could not rename the site to "${newName}" (the name may be taken; Netlify names are shared by everyone). Nothing changed.\n${said}`);
  }
  process.exit(0);
}

// (Below --rename, so a rename is never blocked.) A daily front page must have a report day to look for; never send one unchecked.
const frontProblem = frontCheckProblem(shape, frontExpected(ROOT, shape));
if (frontProblem) fail(frontProblem);

// ---- open or locked -------------------------------------------------------------------------
let pin = null;
if (locked) {
  // The password: made once, kept in .site-pin, never shown.
  if (!existsSync(pinFile)) {
    const group = () => Array.from({ length: 4 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[randomInt(31)]).join('');
    writeFileSync(pinFile, `${[group(), group(), group(), group()].join('-')}\n`);
    console.log('Made a new site password and saved it in .site-pin. Open that file to read it.');
  }
  pin = readFileSync(pinFile, 'utf8').trim();
  if (pin.length < 8) fail('.site-pin holds a password shorter than 8 characters. Not deploying.');
  mkdirSync(edgeDir, { recursive: true });
  copyFileSync(join(ROOT, 'lock', 'gate.js'), join(edgeDir, 'gate.js'));
} else {
  // Open: the gate is not shipped at all, so nothing can ask for a password.
  rmSync(edgeDir, { recursive: true, force: true });
}

// ---- the owner's switch, the tests, then the password onto (or off) the site -----------------
const plan = sendPlan({ config, built: shape.first, has: shape.has, daily: shape.daily, prod, env: process.env });
if (plan.refused) fail(plan.refused);
execFileSync(process.execPath, ['--test'], { cwd: ROOT, stdio: 'inherit' });
if (locked) {
  const envFile = join(ROOT, '.netlify', 'pin.env');
  writeFileSync(envFile, `SITE_PIN=${pin}\n`);
  try { netlify(['env:import', '.netlify/pin.env', '--site', siteId], { quiet: true }); } finally { rmSync(envFile, { force: true }); }
} else {
  try { netlify(['env:unset', 'SITE_PIN', '--site', siteId, '--force'], { quiet: true }); } catch { /* it was not set */ }
}

// ---- deploy and check -----------------------------------------------------------------------
const BRAND = /Idea<span>Lab/;
async function lockHolds(base) {
  const problems = [];
  const get = (path, headers = {}) => fetch(new URL(path, base), { headers, redirect: 'manual' });
  const outside = await get('/');
  if (outside.status !== 401) problems.push(`the front page answered ${outside.status} without a password (expected 401)`);
  if (!/name="pin"/.test(await outside.text())) problems.push('the front page did not show the password form');
  for (const path of ['/research/', '/style.css', '/outliers/runs.json', '/weeks/', ...(oneSite ? ['/summary/', '/summary/style.css'] : [])]) {
    const res = await get(path);
    if (res.status !== 401) problems.push(`${path} answered ${res.status} without a password (expected 401)`);
  }
  const wrong = await fetch(new URL('/_unlock', base), { method: 'POST', redirect: 'manual', body: new URLSearchParams({ pin: 'not-the-password', next: '/' }) });
  if (wrong.status !== 401 || wrong.headers.get('set-cookie')) problems.push('a wrong password was not refused');
  const right = await fetch(new URL('/_unlock', base), { method: 'POST', redirect: 'manual', body: new URLSearchParams({ pin, next: '/' }) });
  const cookie = (right.headers.get('set-cookie') || '').split(';')[0];
  let front = '';
  if (right.status !== 303 || !cookie) problems.push(`the right password did not sign in (answered ${right.status})`);
  else {
    const inside = await get('/', { cookie });
    front = await inside.text();
    if (inside.status !== 200 || !BRAND.test(front)) problems.push(`signed in, but the front page answered ${inside.status}`);
    // Both versions are up: from the front page, follow the switch to the other version and back, signed in.
    else if (pairFront) problems.push(...await pairProblems(front, async (path) => { const r = await get(path, { cookie }); return { status: r.status, html: await r.text() }; }, { front: frontIs }));
  }
  return { problems, front };
}
async function openHolds(base) {
  const problems = [];
  const get = (path) => fetch(new URL(path, base), { redirect: 'manual' });
  const res = await get('/');
  const front = await res.text();
  if (res.status !== 200 || !BRAND.test(front)) problems.push(`the front page answered ${res.status}${/name="pin"/.test(front) ? ' and asked for a password' : ''}`);
  for (const path of ['/research/', '/style.css', '/outliers/runs.json', '/weeks/', ...(oneSite ? ['/summary/', '/summary/style.css', '/summary/app.js'] : [])]) {
    const r = await get(path);
    if (r.status !== 200) problems.push(`${path} answered ${r.status} (expected 200)`);
  }
  // Both versions are up: from the front page, follow the switch to the other version and back, as a visitor would.
  if (pairFront && res.status === 200) problems.push(...await pairProblems(front, async (path) => { const r = await get(path); return { status: r.status, html: await r.text() }; }, { front: frontIs }));
  if (!/noindex/i.test(res.headers.get('x-robots-tag') || '')) problems.push('the "do not list this site" header is missing');
  return { problems, front };
}
const holds = (base) => (locked ? lockHolds(base) : openHolds(base));
const state = locked ? 'locked' : 'no password';
// Netlify builds the site again as it deploys (netlify.toml: node tools/build.mjs), so the folder
// checked above is not what goes up: that build's output is. buildEnv tells it whether the checked
// folder held the summary, and takes the mark off otherwise, so what goes up is what was allowed.
function deploy(live) {
  const out = netlify(['deploy', '--site', siteId, '--json', '--message', live ? (shape.daily ? 'daily-report' : 'weekly-set') : 'preview', ...(live ? ['--prod', '--context', 'production'] : [])], { quiet: true, env: plan.env });
  const d = lastJson(out);
  return live ? (d.ssl_url || d.url) : d.deploy_url;
}
const list = (items) => items.map((p) => `  - ${p}`).join('\n');
/** The deploy that is live right now, so a bad publish can be undone without anyone at the keyboard. */
const publishedDeploy = () => { try { return JSON.parse(netlify(['api', 'getSite', '--data', JSON.stringify({ site_id: siteId })], { quiet: true })).published_deploy?.id || null; } catch { return null; } };
// The newest published set, which the record below follows.
const newestWeek = readdirSync(join(ROOT, 'sets')).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)?.slice(0, 10);
// What a visitor should see on the front page: the newest report's day when the front page is a daily
// report, else the newest published set's week.
const expected = frontExpected(ROOT, shape);
// Fingerprint of the set as it stands before anything is sent, so the record names exactly what went up.
const sentHash = newestWeek ? setHash(newestWeek) : null;

const preview = deploy(false);
if (!preview) fail('Netlify did not return a preview address.');
const first = await holds(preview);
if (first.problems.length) fail(`The preview is up but FAILED its checks, so nothing was published:\n${list(first.problems)}\nPreview: ${preview}`);
if (expected && !first.front.includes(expected)) fail(`The preview's front page does not show "${expected}", so nothing was published. Preview: ${preview}`);
console.log(`Preview is up and passed its checks (${state}): ${preview}`);
if (!prod) { console.log('Not published. Run again with --prod to publish.'); process.exit(0); }

const before = publishedDeploy();
const live = deploy(true);
const after = await holds(live);
if (after.problems.length || (expected && !after.front.includes(expected))) {
  // A live address that fails its checks cannot wait for a person: put the last version back.
  const found = after.problems.length ? after.problems : [`the live front page does not show "${expected}"`];
  let undone = false;
  if (before) {
    try {
      netlify(['api', 'restoreSiteDeploy', '--data', JSON.stringify({ site_id: siteId, deploy_id: before })], { quiet: true });
      const again = await fetch(new URL('/', live), { redirect: 'manual' });
      undone = again.status === 200 || again.status === 401;
    } catch { /* reported below */ }
  }
  fail(undone
    ? `The new version FAILED its checks on the live address, so the previous version was put back. Nothing new is live.\n${list(found)}`
    : `PUBLISHED, but the live address FAILED its checks and the previous version could NOT be put back. Fix this now (Netlify dashboard > Deploys > publish the previous deploy):\n${list(found)}\nLive: ${live}`);
}
console.log(`Published and checked (${state}): ${live}`);
if (expected) console.log(`The live front page shows: ${expected}`);
// The weekly record and its confirm line are for weekly sets; a daily report is simply live.
if (recordsWeek(shape, newestWeek)) {
  const entry = markOnline(newestWeek, { on: new Date().toISOString().slice(0, 10), hash: sentHash });
  console.log(status(entry, sentHash) === 'confirmed'
    ? `The owner confirmed this set on ${entry.confirmed.on}.`
    : 'Waiting for the owner to view it and confirm it. When they have said so: npm run week:confirm');
}

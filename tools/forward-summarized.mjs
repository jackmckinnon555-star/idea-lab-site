// Send the old summary address on to the summary inside the main site. Run on the owner's word
// (given 4 Dec 2026: "Forward it").
//
//   node tools/forward-summarized.mjs            a preview address, checked
//   node tools/forward-summarized.mjs --prod     preview first; only if it passes, the old address starts forwarding
//
// The summary used to be its own Netlify site (glance/.siteid). Since 4 Dec 2026 it is part of the
// main site, under /summary. This publishes three small files to the OLD site and nothing else: every
// address on it answers with a 302 to the same page under <main>/summary. It refuses to run unless the
// live main site already serves the summary, so the old address never points at nothing. A 302 can be
// undone: put back an earlier deploy of the old site in the Netlify dashboard.
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, config } from '../lib/ledger.mjs';
import { forwardFiles, forwardTo } from '../lib/glance-build.mjs';
import { FULL_LABEL, switchTo } from '../lib/views.mjs';

const prod = process.argv.includes('--prod');
const HOME = join(ROOT, 'glance');            // the old site's own folder: its Netlify link lives here
const OUT = join(ROOT, 'dist-forward');       // what is published to it
const siteIdFile = join(HOME, '.siteid');
const stateFile = join(HOME, '.netlify', 'state.json');
const mainIdFile = join(ROOT, '.siteid');
const MAIN = `https://${config.site.name}.netlify.app`;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const fail = (msg) => { console.error(`\n${msg}`); process.exit(1); };
const list = (items) => items.map((p) => `  - ${p}`).join('\n');

// The Netlify CLI is run through node directly, with no shell in between, and always from glance/.
const cliEntry = (() => {
  try {
    const entry = join(execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(), 'netlify-cli', 'bin', 'run.js');
    return existsSync(entry) ? entry : null;
  } catch { return null; }
})();
if (!cliEntry) fail('Could not find the Netlify CLI. Install it with: npm install -g netlify-cli');
const netlify = (items) => execFileSync(process.execPath, [cliEntry, ...items], { cwd: HOME, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 10 * 60 * 1000, stdio: ['ignore', 'pipe', 'pipe'] });
const said = (err) => `${err.stderr || ''}${err.stdout || ''}`.trim().split(/\r?\n/).filter(Boolean).slice(-3).join(' | ');
const lastJson = (out) => { const i = out.lastIndexOf('\n{'); return JSON.parse(i === -1 ? out.slice(out.indexOf('{')) : out.slice(i + 1)); };

// ---- preflight: the same guards the old deploy had, so this can only ever reach the old site ----
if (!existsSync(siteIdFile)) fail('No glance/.siteid: there is no old site to forward.');
const siteId = readFileSync(siteIdFile, 'utf8').trim();
const mainId = existsSync(mainIdFile) ? readFileSync(mainIdFile, 'utf8').trim() : '';
if (!UUID.test(siteId)) fail('glance/.siteid does not hold a site id.');
if (siteId === mainId) fail('glance/.siteid names the MAIN site. Not deploying.');
if (!existsSync(stateFile)) fail('glance/ has no .netlify/state.json of its own, so Netlify could use another folder\'s link and deploy to the WRONG site. Not deploying.');
if (JSON.parse(readFileSync(stateFile, 'utf8')).siteId !== siteId) fail('glance/.netlify/state.json and glance/.siteid name different sites. Not deploying.');

// ---- the main site must already serve the summary -------------------------------------------
const there = await fetch(new URL('/summary/', MAIN), { redirect: 'manual' });
const html = there.status === 200 ? await there.text() : '';
if (there.status !== 200 || switchTo(html)?.label !== FULL_LABEL) {
  fail(`${MAIN}/summary/ answered ${there.status}${there.status === 200 ? ' without the switch to the full version' : ''}, so the old address would point at nothing. Publish the main site first (npm run deploy -- --prod). Nothing was sent.`);
}

// ---- what is published: three small files ----------------------------------------------------
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const [name, content] of Object.entries(forwardFiles(MAIN))) writeFileSync(join(OUT, name), content);

// ---- deploy and check -----------------------------------------------------------------------
const newestWeek = readdirSync(join(ROOT, 'sets')).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)?.slice(0, 10);
async function holds(base) {
  const problems = [];
  const paths = ['/', '/style.css', ...(newestWeek ? [`/week/${newestWeek}/`, `/week/${newestWeek}/ssundee/`] : [])];
  for (const path of paths) {
    const want = forwardTo(MAIN, path);
    const r = await fetch(new URL(path, base), { redirect: 'manual' });
    const to = r.headers.get('location') || '';
    if (r.status !== 302 || to !== want) problems.push(`${path} answered ${r.status}${to ? ` to ${to}` : ''} (expected 302 to ${want})`);
  }
  return problems;
}
function deploy(live) {
  const d = lastJson(netlify(['deploy', '--site', siteId, '--dir', OUT, '--no-build', '--json', '--message', live ? 'forward-to-summary' : 'preview', ...(live ? ['--prod'] : [])]));
  if ((d.site_id || siteId) !== siteId) fail(`Netlify answered for another site (${d.site_id}). Stop and look.`);
  return live ? (d.ssl_url || d.url) : d.deploy_url;
}
const publishedDeploy = () => { try { return JSON.parse(netlify(['api', 'getSite', '--data', JSON.stringify({ site_id: siteId })])).published_deploy?.id || null; } catch { return null; } };

let preview;
try { preview = deploy(false); } catch (err) { fail(`The preview could not be sent. Nothing was published.\n${said(err)}`); }
if (!preview) fail('Netlify did not return a preview address.');
const first = await holds(preview);
if (first.length) fail(`The preview is up but FAILED its checks, so nothing was published:\n${list(first)}\nPreview: ${preview}`);
console.log(`Preview is up and forwards as expected: ${preview}`);
if (!prod) { rmSync(OUT, { recursive: true, force: true }); console.log('Not published. Run again with --prod to start forwarding the old address.'); process.exit(0); }

const before = publishedDeploy();
let live;
try { live = deploy(true); } catch (err) { fail(`The publish could not be sent. What was live before is still live.\n${said(err)}`); }
const after = await holds(live);
rmSync(OUT, { recursive: true, force: true });
if (after.length) {
  let undone = false;
  if (before) { try { netlify(['api', 'restoreSiteDeploy', '--data', JSON.stringify({ site_id: siteId, deploy_id: before })]); undone = true; } catch { /* reported below */ } }
  fail(undone
    ? `The old address FAILED its checks after the publish, so what was there before was put back.\n${list(after)}`
    : `PUBLISHED, but the old address FAILED its checks and what was there before could NOT be put back. Fix this in the Netlify dashboard (Deploys, then publish the previous deploy):\n${list(after)}\nLive: ${live}`);
}
console.log(`The old address now forwards to ${MAIN}/summary/: ${live}`);

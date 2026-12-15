// One line a day for every Roblox game we care about: how many people are in it right now.
//
//   node tools/log-players.mjs
//
// Roblox publishes no player history, so this builds ours. It reads the public games API (no sign-in)
// for: every game an idea in the newest draft counts, every game in config/watchlist.json, and the
// games on the newest saved chart read. Two or three requests, paced.
// Output: one line per game appended to data/players-log/<YYYY-MM>.jsonl.
//
// A refusal (403 or 429) writes data/players-log/STOP and ends the run. While that file is there
// every later run does nothing. It is removed by hand, by the owner, after a look at why.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, pulls } from '../lib/ledger.mjs';

const dir = join(ROOT, 'data', 'players-log');
mkdirSync(dir, { recursive: true });
const stop = join(dir, 'STOP');
if (existsSync(stop)) { console.error(`A STOP file is in data/players-log: ${readFileSync(stop, 'utf8').trim()} Nothing was asked.`); process.exit(2); }

const UA = 'idea-lab-site/0.1 (research tool)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const refuse = (what) => { writeFileSync(stop, `${new Date().toISOString()} ${what}.\n`); console.error(`${what}: wrote data/players-log/STOP. Later runs do nothing until it is removed.`); process.exit(3); };
const getJson = async (url) => {
  const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/json' } });
  if (res.status === 403 || res.status === 429) refuse(`${new URL(url).host} answered ${res.status}`);
  if (res.status !== 200) throw new Error(`${url} answered ${res.status}`);
  return res.json();
};

// ---- which games ------------------------------------------------------------------------------
const places = new Map();    // place id -> universe id (null until looked up)
const known = new Map();     // place id -> universe id, from earlier lines, so a place is looked up once
for (const f of readdirSync(dir).filter((x) => /\.jsonl$/.test(x))) for (const line of readFileSync(join(dir, f), 'utf8').split('\n')) { try { const r = JSON.parse(line); if (r.place && r.universe) known.set(String(r.place), r.universe); } catch { /* skip */ } }
const want = (place, universe = null) => { if (place && !places.has(String(place))) places.set(String(place), universe || known.get(String(place)) || null); };
const draftsDir = join(ROOT, 'sets', 'drafts');
const newest = readdirSync(draftsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1);
if (newest) for (const s of JSON.parse(readFileSync(join(draftsDir, newest), 'utf8')).sections || []) for (const i of [...(s.ideas || []), ...(s.dropped || [])]) { want(i.players?.roblox); for (const p of i.topic?.roblox || []) want(p); }
const watch = join(ROOT, 'config', 'watchlist.json');
if (existsSync(watch)) for (const g of JSON.parse(readFileSync(watch, 'utf8')).roblox_games || []) want(g.place);
const charts = pulls().filter((p) => p.file === 'roblox-charts.json').at(-1);
for (const g of (charts?.games || []).slice(0, 120)) want(g.place, g.universe);

// ---- read -------------------------------------------------------------------------------------
for (const [place, universe] of places) {
  if (universe) continue;
  try { places.set(place, (await getJson(`https://apis.roblox.com/universes/v1/places/${place}/universe`)).universeId || null); } catch (e) { console.error(`  place ${place}: ${e.message}`); }
  await sleep(500);
}
const byUniverse = new Map([...places].filter(([, u]) => u).map(([p, u]) => [String(u), p]));
const ids = [...byUniverse.keys()];
const t = new Date().toISOString();
const file = join(dir, `${t.slice(0, 7)}.jsonl`);
let written = 0;
for (let i = 0; i < ids.length; i += 50) {
  const data = (await getJson(`https://games.roblox.com/v1/games?universeIds=${ids.slice(i, i + 50).join(',')}`)).data || [];
  for (const d of data) { appendFileSync(file, `${JSON.stringify({ t, universe: d.id, place: Number(byUniverse.get(String(d.id))), name: d.name, playing: d.playing, visits: d.visits })}\n`); written += 1; }
  await sleep(900);
}
console.log(`${t.slice(0, 16)}Z  logged ${written} of ${places.size} games to data/players-log/${t.slice(0, 7)}.jsonl`);

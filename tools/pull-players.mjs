// How many people are playing each idea's game, now and (where a public record exists) before.
//
//   node tools/pull-players.mjs [week]          the weekly draft's ideas (sets/drafts/<week>.json)
//   node tools/pull-players.mjs --daily <day>   the daily draft's items (reports/drafts/<day>.json), plus every
//                                               game in the newest earlier players.json, so its record keeps growing
//
// A weekly idea names its game's public counter in the draft: "players": { "steam": 945360 } or
// "players": { "roblox": 134649509355224 } (the number in the store page's address). A daily item
// names it as game.steam / game.roblox.
//   Steam   the live count from Steam's own public API, the release date (or "upcoming") from the
//           store's public appdetails, and the month-by-month record from steamcharts.com where it
//           tracks the game (it does not track every new release).
//   Roblox  the live count, visits and dates from Roblox's public games API. Roblox publishes no
//           history, so the record builds up from our own reads, one per run.
// No sign-in, a handful of requests, paced. Output: data/pulls/<today>/players.json (entries already
// in today's file that were not read again are kept).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/ledger.mjs';
import { mergeToday, readGame, wantedDaily, wantedWeekly } from '../lib/players-pull.mjs';

const args = process.argv.slice(2);
const today = new Date().toISOString().slice(0, 10);
const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const pullsDir = join(ROOT, 'data', 'pulls');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = 'idea-lab-site/1.0 (public pages only)';
const getJson = async (url) => { const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/json' } }); if (res.status !== 200) throw new Error(`${url} answered ${res.status}`); return res.json(); };

const dailyAt = args.indexOf('--daily');
let wanted;
let label;
if (dailyAt !== -1) {
  const day = args[dailyAt + 1];
  if (!isDay(day)) { console.error('Usage: node tools/pull-players.mjs --daily <YYYY-MM-DD>'); process.exit(2); }
  const draftFile = join(ROOT, 'reports', 'drafts', `${day}.json`);
  if (!existsSync(draftFile)) { console.error(`No draft at reports/drafts/${day}.json`); process.exit(1); }
  // The newest players.json before today: its games are read again so their record keeps growing.
  const prevDay = existsSync(pullsDir) ? readdirSync(pullsDir).filter((d) => isDay(d) && d < today && existsSync(join(pullsDir, d, 'players.json'))).sort().at(-1) : null;
  wanted = wantedDaily(readJson(draftFile), prevDay ? readJson(join(pullsDir, prevDay, 'players.json')) : null);
  label = { day };
} else {
  const draftsDir = join(ROOT, 'sets', 'drafts');
  const week = args.find(isDay) || readdirSync(draftsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)?.slice(0, 10);
  wanted = wantedWeekly(readJson(join(draftsDir, `${week}.json`)));
  label = { week };
}

const dir = join(pullsDir, today);
mkdirSync(dir, { recursive: true });
const file = join(dir, 'players.json');
const games = [];
for (const g of wanted.values()) {
  const out = await readGame(g, { getJson, sleep, today });
  if (out.error) console.error(`  ${g.name} (${g.key}): ${out.error}`);
  else console.log(`  ${String(out.now?.players ?? '?').padStart(8)} now   ${out.monthly.length ? `${out.monthly.length} months of history` : 'no public history'}${out.released ? `   released ${out.released}` : out.upcoming ? '   upcoming' : ''}   ${out.name} (${g.key})`);
  games.push(out);
  await sleep(900);
}
const all = mergeToday(existsSync(file) ? readJson(file) : null, games);
writeFileSync(file, JSON.stringify({ what: 'Players on each idea\'s game: the live count (Steam or Roblox public API), Steam release dates, and, for Steam games steamcharts.com tracks, the month-by-month average', read_at: today, ...label, games: all }, null, 1));
console.log(`Saved ${all.length} games to data/pulls/${today}/players.json (${games.length} read now)`);

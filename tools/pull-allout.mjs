// What is on All Out right now, and how games do there: every public game with how many are in it,
// its plays so far and a day, how long a play lasts, and what a new game's first week and month look like.
//
//   node tools/pull-allout.mjs
//
// This reads nothing from the network. The numbers come from the All Out research project's own hourly
// collector (allout-genres/research/snapshots/ao/series/<day>.jsonl, one row per game per sample, read
// from All Out's public game list). This tool copies the newest sample, and what the whole run of
// samples adds up to (lib/allout.mjs), into data/pulls/<today>/ so a set can quote "what is already on
// All Out" from a saved read, like every other figure. Only game names and counts are kept: no
// creator or editor names. The source folder is an input only and is never written to.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { ROOT, sourceDir } from '../lib/ledger.mjs';
import { alloutMarket } from '../lib/allout.mjs';

const dir = join(sourceDir('alloutGenres'), 'research', 'snapshots', 'ao', 'series');
if (!existsSync(dir)) { console.error(`No All Out snapshots at ${dir}`); process.exit(1); }
const files = readdirSync(dir).filter((n) => /^\d{4}-\d{2}-\d{2}\.jsonl(\.gz)?$/.test(n)).sort();
if (!files.length) { console.error('No All Out samples saved yet.'); process.exit(1); }
const read = (name) => (name.endsWith('.gz') ? gunzipSync(readFileSync(join(dir, name))).toString('utf8') : readFileSync(join(dir, name), 'utf8')).split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));

const series = files.map((name) => ({ day: name.slice(0, 10), rows: read(name) }));
const newest = series.at(-1).rows;
const sampleAt = newest.at(-1).ts;
const now = newest.filter((r) => r.ts === sampleAt);
// Plays in the last 24 hours: plays so far, less plays so far in the sample nearest 24 hours earlier.
const target = Date.parse(sampleAt) - 24 * 3600e3;
const before = new Map();
for (const r of [...(series.length > 1 ? series.at(-2).rows : []), ...newest]) {
  const gap = Math.abs(Date.parse(r.ts) - target);
  if (gap > 90 * 60e3) continue;
  const old = before.get(r.id);
  if (!old || gap < old.gap) before.set(r.id, { gap, plays: r.totalPlays, ts: r.ts });
}
const { games: figures, market } = alloutMarket(series.flatMap((s) => s.rows));
const games = now.filter((g) => g.visibility == null || /public/i.test(String(g.visibility))).map((g) => {
  const b = before.get(g.id);
  const f = figures.get(g.id) || {};
  return {
    id: g.id, name: String(g.name || '').replace(/\s+/g, ' ').trim(), categories: g.categories || [],
    playing: g.ccu ?? 0, plays: g.totalPlays ?? 0, plays_24h: b && g.totalPlays >= b.plays ? g.totalPlays - b.plays : null,
    likes: g.likes ?? null, dislikes: g.dislikes ?? null, public_since: g.firstPublicAt ? String(g.firstPublicAt).slice(0, 10) : null,
    plays_day: f.plays_day ?? null, minutes_per_play: f.minutes_per_play ?? null, like_pct: f.like_pct ?? null,
    recommended: !!f.recommended, max_players: f.max_players ?? null,
    week1_plays: f.week1_plays ?? null, later_plays_day: f.later_plays_day ?? null, held: f.held ?? null, week1_share: f.week1_share ?? null,
  };
}).sort((a, b) => b.playing - a.playing || b.plays - a.plays);

const today = new Date().toISOString().slice(0, 10);
const out = join(ROOT, 'data', 'pulls', today);
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'allout-games.json'), JSON.stringify({
  what: 'All Out public games: players in each at the moment of the sample, plays so far, plays a day over the last seven full days, minutes per play, and what a new game\'s first week and month look like',
  source: 'https://allout.game/', collected_by: 'the allout-genres hourly collector (All Out\'s public game list)',
  read_at: sampleAt.slice(0, 10), sample_at: sampleAt, playing_total: games.reduce((s, g) => s + g.playing, 0), market, games,
}, null, 1));
console.log(`All Out: ${games.length} public games, ${games.reduce((s, g) => s + g.playing, 0)} playing at ${sampleAt}. Busiest: ${games.slice(0, 3).map((g) => `${g.name} (${g.playing})`).join(', ')}.`);
const m = market;
console.log(`Over ${m.week.from.slice(0, 10)} to ${m.week.to.slice(0, 10)}: ${m.plays_day} plays a day across ${m.games} games; the top game has ${Math.round(m.share_top1 * 100)}% and the top ten ${Math.round(m.share_top10 * 100)}%. A game in the middle gets ${m.plays_day_median} a day.`);
if (m.new_games.n) console.log(`New games watched from launch: ${m.new_games.n}. First week: ${m.new_games.week1.p50} plays in the middle, ${m.new_games.week1.p90} for the top tenth.${m.new_games.month ? ` A month on (${m.new_games.month.n} games): ${m.new_games.month.plays_day_median} a day in the middle, ${m.new_games.month.over_1000} still over 1,000 a day.` : ''}`);
console.log(`Saved data/pulls/${today}/allout-games.json`);

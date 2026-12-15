// Screen candidates before any of them is written up as an idea: is each one really being posted?
//
//   node tools/screen.mjs <candidates.json>           ask YouTube (paced, public results pages) and print
//   node tools/screen.mjs <candidates.json> --read    print from what is already saved, no network
//
// candidates.json is a list of { name, query, match }: the viral thing, the question a person would
// type into YouTube to find it, and a pattern that only titles about THIS thing carry. For each one
// it asks for the most-viewed videos of the last month and counts what the topic grade counts: the
// channels with a video past 10,000 views uploaded in the last 30 days whose title names it.
//
// Same reader and the same pacing as tools/pull-search.mjs (it calls it), so the same rule holds:
// never run this beside another tool that reads YouTube, and it stops after three refusals in a row.
// The searches land in data/pulls/<today>/searches.json, where a later topic idea finds them again.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/ledger.mjs';
import { MIN_VIEWS } from '../lib/topics.mjs';

const args = process.argv.slice(2);
const file = args.find((a) => a.endsWith('.json'));
if (!file || !existsSync(file)) { console.error('Give the candidates file: node tools/screen.mjs <candidates.json> [--read]'); process.exit(1); }
const list = JSON.parse(readFileSync(file, 'utf8')).filter((c) => c.name && c.query && c.match);

if (!args.includes('--read')) {
  const dir = join(ROOT, 'data', 'radar');
  mkdirSync(dir, { recursive: true });
  const extra = join(dir, 'screen-questions.json');
  writeFileSync(extra, JSON.stringify(list.map((c) => ({ kind: 'screen', query: String(c.query).toLowerCase(), filter: 'month', id: 'screen' })), null, 1));
  try { execFileSync(process.execPath, [join(ROOT, 'tools', 'pull-search.mjs'), '--only', 'screen', '--extra', extra], { stdio: 'inherit' }); } catch { console.error('The search pull stopped early: what follows is what was saved.'); }
}

const saved = new Map();
const pullsDir = join(ROOT, 'data', 'pulls');
for (const day of readdirSync(pullsDir).sort()) {
  const f = join(pullsDir, day, 'searches.json');
  if (!existsSync(f)) continue;
  for (const s of JSON.parse(readFileSync(f, 'utf8')).searches || []) saved.set(`${s.query}|${s.filter}`, s);
}
const rows = list.map((c) => {
  const s = saved.get(`${String(c.query).toLowerCase()}|month`);
  if (!s) return { c, missing: true };
  let re;
  try { re = new RegExp(c.match, 'i'); } catch { return { c, bad: true }; }
  const hit = (r) => re.test(r.title || '') && r.age_lo != null && r.age_lo < 30;
  const long = (s.results || []).filter(hit);
  const shorts = (s.shorts || []).filter(hit);
  const all = [...long, ...shorts].sort((a, b) => b.views - a.views);
  return { c, read_at: s.read_at, url: s.url, channels: new Set(all.filter((r) => r.views >= MIN_VIEWS).map((r) => r.channel_id)).size, videos: all.length, long: long.length, shorts: shorts.length, views: all.reduce((a, r) => a + r.views, 0), top: all.slice(0, 3) };
}).sort((a, b) => (b.channels ?? -1) - (a.channels ?? -1) || (b.views ?? 0) - (a.views ?? 0));

console.log(`\nCandidates by how many channels have a video past ${MIN_VIEWS.toLocaleString('en-US')} views on it, uploaded in the last 30 days (five or more is "strong proof", two to four is "some"):\n`);
for (const r of rows) {
  if (r.missing) { console.log(`   --   not searched yet        ${r.c.name}`); continue; }
  if (r.bad) { console.log(`   --   its "match" is not a pattern   ${r.c.name}`); continue; }
  console.log(`${String(r.channels).padStart(4)} channels ${String(r.videos).padStart(4)} videos (${r.long} long, ${r.shorts} Shorts) ${String(Math.round(r.views / 1000)).padStart(7)}k views   ${r.c.name}   [read ${r.read_at}]`);
  for (const t of r.top) console.log(`          ${String(Math.round(t.views / 1000)).padStart(6)}k  ${String(t.age_text || '').padEnd(13)} ${String(t.channel || '').slice(0, 20).padEnd(20)} ${String(t.title).slice(0, 72)}`);
}
console.log('\nA count is only as good as its pattern: list the videos behind any result that looks too good before believing it.');

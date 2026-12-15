// Read the Shorts tab of every channel behind a Shorts format, so each format can be read against its
// channels' own normal Short (lib/format-read.mjs; owner, 7 Dec 2026: "Format beats its channels").
//
//   node tools/pull-short-tabs.mjs <week>                   the channels behind this week's Shorts formats
//   node tools/pull-short-tabs.mjs <week> --channels a,b    these channel ids as well
//   node tools/pull-short-tabs.mjs <week> --dry             list the channels it would read, read nothing
//
// The channels come from the Shorts searches already saved (tools/pull-shorts.mjs): every channel with
// an opened Short whose title carries one of the week's `format_match` patterns. One public request per
// channel (yt-dlp, flat list, no sign-in, no cookies) gives its newest 60 Shorts with the views YouTube
// shows. A channel read in the last 7 days is not read again. Paced at one channel every 3 seconds, and
// it stops after three refusals in a row, like every YouTube reader here.
// Output: data/pulls/<today>/short-tabs.json. A second run on the same day adds to the first.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, pulls } from '../lib/ledger.mjs';
import { latestTabs } from '../lib/format-read.mjs';

const args = process.argv.slice(2);
const week = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
const draftFile = week && join(ROOT, 'sets', 'drafts', `${week}.json`);
if (!draftFile || !existsSync(draftFile)) { console.error('Give the week: node tools/pull-short-tabs.mjs <YYYY-MM-DD> [--channels a,b] [--dry]'); process.exit(1); }
const opt = (name) => { const i = args.indexOf(name); return i === -1 ? null : args[i + 1] || ''; };
const dry = args.includes('--dry');
const today = new Date().toISOString().slice(0, 10);
const daysAgo = (d) => (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${d}T00:00:00Z`)) / 86400000;

const draft = JSON.parse(readFileSync(draftFile, 'utf8'));
const patterns = draft.sections.filter((s) => s.kind === 'shorts').flatMap((s) => s.shorts || []).map((i) => i.format_match).filter(Boolean).map((p) => new RegExp(p, 'i'));
const all = pulls();
const opened = all.filter((p) => p.file === 'shorts.json').flatMap((p) => p.videos || []);
const want = new Map();
for (const v of opened) if (v.channel_id && patterns.some((re) => re.test(v.title || ''))) want.set(v.channel_id, v.channel || v.channel_id);
for (const id of (opt('--channels') || '').split(',').map((s) => s.trim()).filter(Boolean)) if (!want.has(id)) want.set(id, id);
const fresh = new Set(latestTabs(all).filter((t) => t.read_at && daysAgo(t.read_at) < 7).map((t) => t.channel_id));
const todo = [...want].filter(([id]) => !fresh.has(id));
console.log(`${patterns.length} format patterns, ${want.size} channels behind them, ${want.size - todo.length} read in the last 7 days, ${todo.length} to read.`);
if (dry) { for (const [id, name] of todo) console.log(`  ${id}  ${name}`); process.exit(0); }

const outDir = join(ROOT, 'data', 'pulls', today);
const outFile = join(outDir, 'short-tabs.json');
const out = existsSync(outFile) ? JSON.parse(readFileSync(outFile, 'utf8')) : { what: 'Each channel\'s newest Shorts with the views YouTube shows (flat list of its Shorts tab)', read_at: today, channels: [] };
const save = () => { mkdirSync(outDir, { recursive: true }); writeFileSync(outFile, `${JSON.stringify(out, null, 1)}\n`); };
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
let refusals = 0;
let read = 0;
for (const [id, name] of todo) {
  if (refusals >= 3) { console.log('Three refusals in a row: stopping. Try again later.'); break; }
  const url = `https://www.youtube.com/channel/${id}/shorts`;
  let shorts = [];
  try {
    const text = execFileSync('yt-dlp', ['--no-update', '--no-warnings', '--flat-playlist', '--playlist-end', '60', '--print', '%(.{id,title,view_count})j', url], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'], timeout: 90000 });
    shorts = text.split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((r) => ({ video_id: r.id, title: r.title, views_shown: Number(r.view_count) || 0 }));
  } catch { shorts = []; }
  if (!shorts.length) { refusals += 1; console.log(`  no answer: ${name}`); sleep(3000); continue; }
  refusals = 0;
  read += 1;
  out.channels = out.channels.filter((t) => t.channel_id !== id);
  out.channels.push({ channel_id: id, channel: name, url, read_at: today, shorts });
  save();
  console.log(`  ${name}: ${shorts.length} Shorts`);
  sleep(3000);
}
console.log(`Read ${read} channels. Saved to ${outFile}`);

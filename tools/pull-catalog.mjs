// Read as much of a channel's back catalogue as its public search will give, with view counts.
//
//   node tools/pull-catalog.mjs ssundee                      the query list in config.json plus every game in the newest draft
//   node tools/pull-catalog.mjs ssundee --more "one,two"     extra queries for this run
//   node tools/pull-catalog.mjs ssundee --full               ask every standing question again (about 25 minutes)
//
// YouTube's channel pages list every upload but no longer show views in bulk. The channel's own
// search does (about 500 results a query, no sign-in), so this asks many broad questions and keeps
// the union. Each video also gets its place in his upload order from the newest <channel>-uploads.json,
// which is what lets a ten-year-old video be compared with what he was posting at the time.
//
// Output: data/pulls/<today>/<channel>-catalog.json. A second run on the same day adds to the first.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, config, pulls } from '../lib/ledger.mjs';

const args = process.argv.slice(2);
const key = args.find((a) => !a.startsWith('--')) || 'ssundee';
const channel = config.channels[key];
if (!channel) { console.error(`Unknown channel "${key}". Known: ${Object.keys(config.channels).join(', ')}`); process.exit(1); }
const moreAt = args.indexOf('--more');
const more = moreAt === -1 ? [] : String(args[moreAt + 1] || '').split(',').map((s) => s.trim()).filter(Boolean);

const today = new Date().toISOString().slice(0, 10);
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const ytdlp = (list) => execFileSync('yt-dlp', ['--no-update', '--no-warnings', ...list], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });

// The questions: the standing list, every game named in the newest draft, and anything passed in.
const draftsDir = join(ROOT, 'sets', 'drafts');
const newestDraft = existsSync(draftsDir) ? readdirSync(draftsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1) : null;
const games = newestDraft ? JSON.parse(readFileSync(join(draftsDir, newestDraft), 'utf8')).sections.flatMap((s) => (s.ideas || []).flatMap((i) => [i.game, ...(i.own_search || [])])) : [];
// A full read asks every standing question (about 25 minutes). Once there is a full read from the
// last five weeks, a run starts from it and only asks the broad questions that catch his new uploads,
// plus this week's games: old videos' views barely move against their neighbours from week to week.
const full = args.includes('--full');
const earlier = pulls().filter((p) => p.file === `${key}-catalog.json` && p.day < today).at(-1);
const light = !full && Boolean(earlier) && (Date.parse(today) - Date.parse(earlier.day)) / 86400000 <= 35;
const standing = config.catalog?.queries || [];
const queries = [...new Set([...(light ? standing.slice(0, 10) : standing), ...games, ...more].map((q) => String(q || '').trim().toLowerCase()).filter(Boolean))];

// His upload order (newest first in the listing): rank 1 is his first upload.
const uploads = pulls().filter((p) => p.file === `${key}-uploads.json`).at(-1);
if (!uploads?.all_titles?.length) { console.error(`No ${key}-uploads.json yet. Run: node tools/pull-channel.mjs ${key}`); process.exit(1); }
const total = uploads.all_titles.length;
const rankOf = new Map(uploads.all_titles.map((v, i) => [v.video_id, total - i]));

const dir = join(ROOT, 'data', 'pulls', today);
mkdirSync(dir, { recursive: true });
const file = join(dir, `${key}-catalog.json`);
const before = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : light ? { videos: earlier.videos, queries: [] } : null;
if (!existsSync(file) && light) console.log(`Starting from the ${earlier.day} read (${earlier.videos.length} videos); each keeps the day it was read. Use --full to read everything again.`);
// A video's place in his upload order moves up as he posts, so it is always taken from today's listing.
const byId = new Map((before?.videos || []).filter((v) => rankOf.has(v.video_id)).map((v) => [v.video_id, { ...v, upload_rank: rankOf.get(v.video_id) }]));
const log = [...(before?.queries || [])];
const asked = new Set(log.map((q) => q.query));

// Saved after every question, so a run that is stopped keeps what it has read.
const save = () => { const videos = [...byId.values()].sort((a, b) => b.upload_rank - a.upload_rank); writeFileSync(file, JSON.stringify({ what: `${channel.name} back catalogue with views, from its public channel search`, source: `${channel.url}/search`, read_at: today, uploads_on_channel: total, covered: videos.length, queries: log, videos }, null, 1)); return videos; };
let refused = 0;
for (const query of queries) {
  if (asked.has(query)) continue;
  const url = `${channel.url}/search?query=${encodeURIComponent(query)}`;
  let rows = [];
  try {
    rows = ytdlp(['--flat-playlist', '-O', '%(.{id,title,view_count,duration})j', url]).split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
    refused = 0;
  } catch {
    refused += 1;
    console.error(`  "${query}": YouTube refused or returned nothing`);
    if (refused >= 3) { console.error('Three refusals in a row: stopping here and saving what was read.'); break; }
    sleep(8000);
    continue;
  }
  let added = 0;
  for (const v of rows) {
    if (!/^[\w-]{11}$/.test(v.id || '') || !(v.view_count > 0) || !rankOf.has(v.id)) continue; // not one of his own uploads (a Short, a stream, or someone else's)
    if (!byId.has(v.id)) added += 1;
    byId.set(v.id, { video_id: v.id, title: String(v.title || '').trim(), channel: channel.name, views: v.view_count, published: null, duration_sec: v.duration ?? null, upload_rank: rankOf.get(v.id), source: url, read_at: today });
  }
  log.push({ query, results: rows.length, new: added });
  console.log(`  ${String(rows.length).padStart(4)} results, ${String(added).padStart(4)} new   "${query}"   (${byId.size} of ${total})`);
  save();
  sleep(1500);
}

const videos = save();
console.log(`Saved ${videos.length} of ${total} uploads (${Math.round((videos.length / total) * 100)}%) to data/pulls/${today}/${key}-catalog.json`);
// Where the gaps are, by era: a model that compares a video with its neighbours needs them everywhere.
const tenth = Math.ceil(total / 10);
console.log('  covered by tenth of his history (oldest first): ' + Array.from({ length: 10 }, (_, k) => `${Math.round((videos.filter((v) => v.upload_rank > k * tenth && v.upload_rank <= (k + 1) * tenth).length / tenth) * 100)}%`).join(' '));

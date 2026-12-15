// Find who is posting each idea's topic this month, then read those channels' recent uploads.
//
//   node tools/pull-market.mjs [week] [--max-channels 240] [--new]
//
// For every idea in sets/drafts/<week>.json (left out: the newest draft) it runs the idea's `search`
// questions on YouTube, limited to videos uploaded this month (public pages, no sign-in). That gives
// the videos on the topic and the channels behind them. For each of those channels it then reads the
// public feed of its newest long videos (exact views and dates), so a topic video can be compared with
// what that same channel normally gets.
//
// Why two steps: search shows the videos that did well, so search results alone flatter every topic.
// A channel's own feed is every recent upload, good or bad. The model (tools/fit-model.mjs) also keeps
// track of which search found which channel, so a topic is tested on channels that were NOT found by
// searching for it wherever there are enough of them.
//
// Output: data/pulls/<today>/market-found.json. Paced; a second run on the same day adds to the first.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, scans } from '../lib/ledger.mjs';

const args = process.argv.slice(2);
const today = new Date().toISOString().slice(0, 10);
const draftsDir = join(ROOT, 'sets', 'drafts');
const week = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)) || readdirSync(draftsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)?.slice(0, 10);
const maxAt = args.indexOf('--max-channels');
const maxChannels = maxAt === -1 ? 240 : Number(args[maxAt + 1]) || 240;
const draft = JSON.parse(readFileSync(join(draftsDir, `${week}.json`), 'utf8'));

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const ytdlp = (list) => execFileSync('yt-dlp', ['--no-update', '--no-warnings', ...list], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
const unescapeXml = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const plain = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const THIS_MONTH_VIDEOS = 'EgQIBBAB'; // YouTube's own filter: uploaded this month, type video

const dir = join(ROOT, 'data', 'pulls', today);
mkdirSync(dir, { recursive: true });
const file = join(dir, 'market-found.json');
// --new: a mid-week redo only needs the channels its new topics add. With no file for today yet, start
// from the newest one of the last three days, so the questions already asked and the channel pages
// already read are kept (the model reads the newest file only, so it has to hold the whole panel).
const carried = () => {
  if (!args.includes('--new')) return null;
  const day = readdirSync(join(ROOT, 'data', 'pulls')).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d < today && existsSync(join(ROOT, 'data', 'pulls', d, 'market-found.json'))).sort().slice(-3).at(-1);
  if (!day) return null;
  console.log(`Starting from the channel pages saved on ${day}.`);
  return JSON.parse(readFileSync(join(ROOT, 'data', 'pulls', day, 'market-found.json'), 'utf8'));
};
const before = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : carried() || { searches: [], pages: [] };
const searches = before.searches;
const pages = new Map(before.pages.map((p) => [p.channel_id, p]));
const save = () => writeFileSync(file, JSON.stringify({ what: 'Channels found posting each idea\'s topic this month (YouTube search), with each channel\'s newest long videos from its public feed', read_at: today, week, searches, pages: [...pages.values()] }, null, 1));

// ---- 1. the searches ------------------------------------------------------------------------
const wanted = [];
// An idea's own questions, and the questions of the viral thing it is built around (a topic idea).
for (const section of draft.sections) for (const idea of section.ideas || []) for (const query of new Set([...(idea.search?.length ? idea.search : [idea.game]), ...(idea.topic?.search || [])].filter(Boolean).map((q) => String(q).trim().toLowerCase()))) wanted.push({ idea: idea.id, section: section.id, query, pattern: idea.trend_match || null });
const done = new Set(searches.map((s) => s.query));
let refused = 0;
for (const w of wanted) {
  if (done.has(w.query)) { const s = searches.find((x) => x.query === w.query); if (!s.ideas.includes(w.idea)) s.ideas.push(w.idea); continue; }
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(w.query)}&sp=${THIS_MONTH_VIDEOS}`;
  let rows;
  try {
    rows = ytdlp(['--flat-playlist', '--playlist-end', '60', '-O', '%(.{id,title,view_count,duration,channel,channel_id,channel_is_verified,live_status})j', url]).split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
    refused = 0;
  } catch {
    refused += 1;
    console.error(`  "${w.query}": YouTube refused or returned nothing`);
    if (refused >= 3) { console.error('Three refusals in a row: stopping the searches here.'); break; }
    sleep(10000);
    continue;
  }
  const results = rows.filter((v) => /^[\w-]{11}$/.test(v.id || '') && v.view_count > 0 && v.channel_id && v.duration > 61 && !/live|upcoming/.test(v.live_status || ''))
    .map((v) => ({ video_id: v.id, title: String(v.title || '').trim(), views: v.view_count, duration_sec: Math.round(v.duration), channel: v.channel, channel_id: v.channel_id, verified: v.channel_is_verified === true }));
  searches.push({ query: w.query, url, read_at: today, ideas: [w.idea], results });
  done.add(w.query);
  console.log(`  ${String(results.length).padStart(3)} videos on ${String(new Set(results.map((r) => r.channel_id)).size).padStart(2)} channels   "${w.query}"`);
  save();
  sleep(2500);
}

// ---- 2. the channels behind them ------------------------------------------------------------
// A channel is worth reading when one of its results is really about an idea's topic (its title
// matches that idea's own pattern). Verified channels first, then the ones search showed most often.
const patternOf = new Map();
for (const section of draft.sections) for (const idea of section.ideas || []) { const p = [idea.trend_match, idea.topic?.match].filter(Boolean).join('|'); if (p) patternOf.set(idea.id, new RegExp(p, 'i')); }
const inScan = new Set((scans().at(-1)?.pages || []).flatMap((p) => [plain(p.name), plain(p.handle)]));
const own = new Set(['ssundee', 'ssundeeplus']);
const found = new Map();
for (const s of searches) for (const r of s.results) {
  const onTopic = s.ideas.some((id) => patternOf.get(id)?.test(r.title));
  if (!onTopic || own.has(plain(r.channel))) continue;
  if (!found.has(r.channel_id)) found.set(r.channel_id, { channel_id: r.channel_id, name: r.channel, verified: r.verified, hits: 0, queries: new Set() });
  const f = found.get(r.channel_id);
  f.hits += 1; f.queries.add(s.query); f.verified = f.verified || r.verified;
}
const order = [...found.values()].sort((a, b) => Number(b.verified) - Number(a.verified) || b.queries.size - a.queries.size || b.hits - a.hits);
let read = 0; let skippedScan = 0; let failed = 0;
for (const f of order) {
  if (inScan.has(plain(f.name))) { skippedScan += 1; continue; } // already in the scanned panel, with more videos
  const known = pages.get(f.channel_id);
  if (known) { known.found_by = [...new Set([...(known.found_by || []), ...f.queries])]; continue; }
  if (read >= maxChannels) break;
  const feed = `https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${f.channel_id.slice(2)}`;
  let xml = '';
  try { xml = execFileSync('curl', ['-s', '-m', '20', feed], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }); } catch { /* counted below */ }
  const videos = [];
  for (const e of xml.split('<entry>').slice(1)) {
    const g = (re) => (re.exec(e) || [])[1];
    const id = g(/<yt:videoId>([^<]+)/);
    const views = Number(g(/<media:statistics views="(\d+)"/));
    const published = (g(/<published>([^<]+)/) || '').slice(0, 10);
    if (id && views > 0 && published) videos.push({ id, title: unescapeXml(g(/<title>([^<]+)/) || '').trim(), views, published, age_days: Math.max(0, Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${published}T00:00:00Z`)) / 86400000)) });
  }
  if (!videos.length) { failed += 1; if (failed >= 12 && read === 0) { console.error('The feeds are not answering: stopping.'); break; } sleep(400); continue; }
  pages.set(f.channel_id, { channel_id: f.channel_id, name: f.name, verified: f.verified, url: `https://www.youtube.com/channel/${f.channel_id}/videos`, feed, read_at: today, found_by: [...f.queries], videos });
  read += 1;
  if (read % 25 === 0) { console.log(`  read ${read} channel feeds...`); save(); }
  sleep(350);
}
save();
const all = [...pages.values()];
console.log(`Searches: ${searches.length}. Channels on topic: ${found.size} (${skippedScan} already in the scanned panel, ${failed} feeds empty).`);
console.log(`Saved ${all.length} channel feeds with ${all.reduce((s, p) => s + p.videos.length, 0)} videos to data/pulls/${today}/market-found.json`);

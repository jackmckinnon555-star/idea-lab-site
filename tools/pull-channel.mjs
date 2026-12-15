// Read a channel's own uploads from YouTube's public pages (no sign-in, no key) and save them as a pull.
//
//   node tools/pull-channel.mjs ssundee-plus                 the newest 15 uploads, from the channel's public feed
//   node tools/pull-channel.mjs ssundee --search fortnite    every video its channel search returns for a word (views, no dates)
//   node tools/pull-channel.mjs ssundee-plus --deep          also read every older upload one by one (slow, and YouTube may refuse)
//
// Output: data/pulls/<today>/<channel>-uploads.json (or <channel>-search-<word>.json).
// The feed is one request and is never refused, so the weekly run uses it. --deep is paced at one video
// every two seconds; YouTube starts refusing after roughly 300 single-video reads an hour.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, config } from '../lib/ledger.mjs';

const args = process.argv.slice(2);
const key = args[0];
const flag = (name) => { const i = args.indexOf(`--${name}`); return i === -1 ? null : (args[i + 1] ?? ''); };
const channel = config.channels[key];
if (!channel) { console.error(`Unknown channel "${key}". Known: ${Object.keys(config.channels).join(', ')}`); process.exit(1); }

const today = new Date().toISOString().slice(0, 10);
const search = flag('search');
const deep = flag('deep') !== null;
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const ytdlp = (list) => execFileSync('yt-dlp', ['--no-update', '--no-warnings', ...list], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
const day = (s) => (/^\d{8}$/.test(s || '') ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : null);
const FIELDS = '%(.{id,title,upload_date,view_count,like_count,duration,playlist_channel_id})j';
const unescapeXml = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const watch = (id) => `https://www.youtube.com/watch?v=${id}`;

const dir = join(ROOT, 'data', 'pulls', today);
mkdirSync(dir, { recursive: true });
const save = (name, body) => { writeFileSync(join(dir, name), JSON.stringify(body, null, 1)); console.log(`Saved ${body.videos.length} videos to data/pulls/${today}/${name}${body.complete === false ? ' (older uploads incomplete)' : ''}`); };

if (search) {
  const listUrl = `${channel.url}/search?query=${encodeURIComponent(search)}`;
  const seen = new Set();
  const videos = ytdlp(['--flat-playlist', '-O', FIELDS, listUrl]).split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l))
    .filter((v) => /^[\w-]{11}$/.test(v.id || '') && v.view_count > 0 && !seen.has(v.id) && seen.add(v.id))
    .map((v) => ({ video_id: v.id, title: String(v.title || '').trim(), channel: channel.name, views: v.view_count, published: null, duration_sec: v.duration ?? null, source: listUrl, read_at: today }));
  save(`${key}-search-${search.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`, { what: `${channel.name} videos its channel search returns for "${search}"`, source: listUrl, read_at: today, complete: true, videos });
  process.exit(0);
}

// 1. The full list of uploads (ids and titles only), which also tells us the channel id.
const listed = ytdlp(['--flat-playlist', '-O', FIELDS, `${channel.url}/videos`]).split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)).filter((v) => /^[\w-]{11}$/.test(v.id || ''));
const channelId = channel.id || listed.find((v) => v.playlist_channel_id)?.playlist_channel_id;
if (!channelId) { console.error('Could not work out the channel id.'); process.exit(1); }

// 2. The public feed: the newest 15 uploads with exact views and dates.
const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
const xml = execFileSync('curl', ['-s', '-m', '30', feedUrl], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
const byId = new Map();
for (const e of xml.split('<entry>').slice(1)) {
  const g = (re) => (re.exec(e) || [])[1];
  const id = g(/<yt:videoId>([^<]+)/);
  const views = Number(g(/<media:statistics views="(\d+)"/));
  if (id && views > 0) byId.set(id, { video_id: id, title: unescapeXml(g(/<title>([^<]+)/) || '').trim(), channel: channel.name, views, published: (g(/<published>([^<]+)/) || '').slice(0, 10) || null, duration_sec: listed.find((v) => v.id === id)?.duration ?? null, source: feedUrl, read_at: today });
}
console.log(`${channel.name}: ${listed.length} uploads listed, ${byId.size} read from the feed`);
if (byId.size === 0) { console.error('The feed returned nothing; not saving.'); process.exit(1); }

// 3. Carry over anything already read one by one today, then (with --deep) read the rest.
const name = `${key}-uploads.json`;
if (existsSync(join(dir, name))) for (const v of JSON.parse(readFileSync(join(dir, name), 'utf8')).videos || []) if (!byId.has(v.video_id)) byId.set(v.video_id, v);
let complete = listed.every((v) => byId.has(v.id));
if (deep) {
  for (const [n, v] of listed.entries()) {
    if (byId.has(v.id)) continue;
    try {
      const full = JSON.parse(ytdlp(['--skip-download', '-O', FIELDS, watch(v.id)]).trim().split(/\r?\n/).pop());
      if (full.view_count > 0) byId.set(full.id, { video_id: full.id, title: String(full.title || '').trim(), channel: channel.name, views: full.view_count, published: day(full.upload_date), duration_sec: full.duration ?? null, source: watch(full.id), read_at: today });
    } catch {
      console.error(`Stopped at upload ${n + 1} of ${listed.length}: YouTube refused the read. Saving what was read.`);
      break;
    }
    sleep(2000);
  }
  complete = listed.every((v) => byId.has(v.id));
}

const order = new Map(listed.map((v, i) => [v.id, i]));
const videos = [...byId.values()].sort((a, b) => (order.get(a.video_id) ?? 1e9) - (order.get(b.video_id) ?? 1e9));
save(name, { what: `${channel.name} uploads`, source: feedUrl, channel_url: channel.url, read_at: today, uploads_on_channel: listed.length, complete, all_titles: listed.map((v) => ({ video_id: v.id, title: v.title })), videos });

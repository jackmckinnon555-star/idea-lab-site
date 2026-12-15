// Dated YouTube searches: who got views on a topic, and WHEN those videos were uploaded.
//
//   node tools/pull-search.mjs [week] [--max 120] [--extra file.json] [--only audience|gallery|daily] [--new]
//
//   daily   the daily report's questions: node tools/pull-search.mjs --only daily --extra reports/drafts/<day>.search.json
//
//   --new   ask only the questions that no pull of the last three days has answered (a mid-week redo)
//
// Two uses, one reader:
//   audience  every idea's `search` questions, limited to videos uploaded in the last year and sorted by
//             views. Each result carries how long ago it was uploaded, so the list shows in which
//             months the views on a game were made: is its audience still there, or has it moved on?
//   gallery   the `search` questions of a "gallery" section (thumbnail references), same reader.
//
// It reads YouTube's public results pages (no sign-in), paced, and stops by itself after three
// refusals in a row. For gallery results it also reads each channel's public feed, so a video can be
// set against what that channel's recent videos get.
//
// Output: data/pulls/<today>/searches.json. A second run on the same day adds to the first.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, pulls, scans } from '../lib/ledger.mjs';
import { ageRange } from '../lib/popularity.mjs';
import { weekDraft } from '../lib/search-draft.mjs';

const args = process.argv.slice(2);
const today = new Date().toISOString().slice(0, 10);
const draftsDir = join(ROOT, 'sets', 'drafts');
const opt = (name, fallback) => { const i = args.indexOf(name); return i === -1 ? fallback : args[i + 1]; };
const max = Number(opt('--max', 120)) || 120;
const only = opt('--only', null);
// With --extra and no weekly draft (the daily report), only the extra questions are asked.
const { week, draft } = weekDraft(draftsDir, args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)), { extra: opt('--extra', null) });

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const plain = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
export const FILTERS = {
  year: { sp: 'CAMSBAgFEAE%3D', label: 'uploaded in the last year, most viewed first' },
  all: { sp: 'CAMSAhAB', label: 'any date, most viewed first' },
  month: { sp: 'CAMSBAgEEAE%3D', label: 'uploaded in the last month, most viewed first' },
};

const seconds = (text) => String(text || '').split(':').map(Number).reduce((s, v) => s * 60 + v, 0);
const walk = (o, out = { vids: [], tokens: [] }) => {
  if (!o || typeof o !== 'object') return out;
  if (o.videoRenderer) out.vids.push(o.videoRenderer);
  // The "next page" token sits in the list's own continuation item; other tokens on the page belong to filter chips.
  const next = o.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
  if (next) out.tokens.push(next);
  for (const v of Object.values(o)) walk(v, out);
  return out;
};
function row(v) {
  const age = ageRange(v.publishedTimeText?.simpleText);
  const views = Number(String(v.viewCountText?.simpleText || '').replace(/[^\d]/g, ''));
  const owner = v.ownerText?.runs?.[0];
  return {
    video_id: v.videoId, title: (v.title?.runs || []).map((r) => r.text).join('').trim(), views,
    age_text: v.publishedTimeText?.simpleText || null, age_lo: age?.lo ?? null, age_hi: age?.hi ?? null,
    duration_sec: seconds(v.lengthText?.simpleText), channel: owner?.text || null, channel_id: owner?.navigationEndpoint?.browseEndpoint?.browseId || null,
  };
}
async function search(query, filter) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=${FILTERS[filter].sp}`;
  const res = await fetch(`${url}&hl=en&gl=US`, { headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9', cookie: 'SOCS=CAI' } });
  if (res.status !== 200) throw new Error(`answered ${res.status}`);
  const html = await res.text();
  const m = /var ytInitialData = (\{.*?\});<\/script>/s.exec(html);
  if (!m) throw new Error('no results on the page');
  const key = (/"INNERTUBE_API_KEY":"([^"]+)"/.exec(html) || [])[1];
  const version = (/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/.exec(html) || [])[1];
  let page = walk(JSON.parse(m[1]));
  const seen = new Map();
  const take = (vids) => { for (const v of vids) { const r = row(v); if (/^[\w-]{11}$/.test(r.video_id || '') && !seen.has(r.video_id)) seen.set(r.video_id, r); } };
  take(page.vids);
  let empty = 0;
  while (seen.size < max && page.tokens.length && key && empty < 2) {
    await sleep(1200);
    const r2 = await fetch(`https://www.youtube.com/youtubei/v1/search?key=${key}&prettyPrint=false`, { method: 'POST', headers: { 'user-agent': UA, 'content-type': 'application/json' }, body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: version, hl: 'en', gl: 'US' } }, continuation: page.tokens[0] }) });
    if (r2.status !== 200) break;
    const before = seen.size;
    page = walk(await r2.json());
    take(page.vids);
    empty = seen.size === before ? empty + 1 : 0;
  }
  // Long videos with a view count and an age; Shorts, live streams and premieres are left out.
  const ok = [...seen.values()].filter((r) => r.views > 0 && r.age_lo != null && r.channel_id);
  // Shorts are kept apart: the models are fitted on long videos, and a topic's Shorts are counted on their own.
  return { url, results: ok.filter((r) => r.duration_sec > 61).slice(0, max), shorts: ok.filter((r) => r.duration_sec > 0 && r.duration_sec <= 61).slice(0, max) };
}

const dir = join(ROOT, 'data', 'pulls', today);
mkdirSync(dir, { recursive: true });
const file = join(dir, 'searches.json');
const before = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { searches: [], pages: [] };
const searches = before.searches;
const pages = new Map((before.pages || []).map((p) => [p.channel_id, p]));
const save = () => writeFileSync(file, JSON.stringify({ what: 'Dated YouTube searches: for each topic, the most-viewed videos of the last year with how long ago each was uploaded; for thumbnail galleries, the same with each channel\'s newest long videos', read_at: today, week, searches, pages: [...pages.values()] }, null, 1));

// ---- what to ask ---------------------------------------------------------------------------
const wanted = [];
for (const section of draft.sections || []) {
  if (section.kind === 'gallery') for (const q of section.search || []) wanted.push({ kind: 'gallery', query: String(q).trim().toLowerCase(), filter: 'year', id: section.id });
  for (const idea of [...(section.ideas || []), ...(section.dropped || [])]) for (const q of idea.search || []) {
    wanted.push({ kind: 'audience', query: String(q).trim().toLowerCase(), filter: 'year', id: idea.id });
    // A topic idea is about what is being posted right now, so its questions are also asked for the last month alone.
    if (idea.topic) wanted.push({ kind: 'topic', query: String(q).trim().toLowerCase(), filter: 'month', id: idea.id });
  }
  // A topic may name questions of its own, apart from the ones the estimate uses.
  for (const idea of section.ideas || []) for (const q of idea.topic?.search || []) for (const filter of ['year', 'month']) wanted.push({ kind: 'topic', query: String(q).trim().toLowerCase(), filter, id: idea.id });
}
const extra = opt('--extra', null);
if (extra) for (const w of JSON.parse(readFileSync(extra, 'utf8'))) wanted.push({ kind: w.kind || 'gallery', query: String(w.query).trim().toLowerCase(), filter: w.filter || 'year', id: w.id || 'extra' });

// --new: a mid-week redo only needs what it added. Leave alone any question answered on one of the
// last few days (the set is built from every saved day, so those answers are still used).
const recent = new Set();
if (args.includes('--new')) for (const day of readdirSync(join(ROOT, 'data', 'pulls')).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d !== today).sort().slice(-3)) {
  const f = join(ROOT, 'data', 'pulls', day, 'searches.json');
  if (existsSync(f)) for (const s of JSON.parse(readFileSync(f, 'utf8')).searches || []) recent.add(`${s.query}|${s.filter}`);
}

let refused = 0;
for (const w of wanted) {
  if (only && w.kind !== only) continue;
  const known = searches.find((s) => s.query === w.query && s.filter === w.filter);
  if (known) { if (!known.for.includes(w.id)) known.for.push(w.id); if (!known.kinds.includes(w.kind)) known.kinds.push(w.kind); continue; }
  if (recent.has(`${w.query}|${w.filter}`)) continue;
  try {
    const { url, results, shorts } = await search(w.query, w.filter);
    refused = 0;
    searches.push({ query: w.query, filter: w.filter, filter_label: FILTERS[w.filter].label, kinds: [w.kind], for: [w.id], url, read_at: today, results, shorts });
    console.log(`  ${String(results.length).padStart(3)} videos on ${String(new Set(results.map((r) => r.channel_id)).size).padStart(3)} channels   "${w.query}" (${w.filter})`);
    save();
  } catch (e) {
    refused += 1;
    console.error(`  "${w.query}": ${e.message}`);
    if (refused >= 3) { console.error('Three refusals in a row: stopping here.'); break; }
    await sleep(8000);
  }
  await sleep(2500);
}
save();

// ---- the channels behind gallery results ------------------------------------------------------
// A gallery video is judged against what its own channel's recent long videos get, so read the public
// feed of each channel behind the strongest results that is not already in the scan or the market read.
if (only !== 'audience' && only !== 'daily') {
  const have = new Set([...(scans().at(-1)?.pages || []).map((p) => plain(p.name)), ...pulls().flatMap((p) => (p.pages || []).map((x) => x.channel_id))]);
  const maxChannels = Number(opt('--max-channels', 220)) || 220;
  const best = new Map();
  for (const s of searches) if (s.kinds.includes('gallery')) for (const r of s.results) if (!best.has(r.channel_id) || best.get(r.channel_id).views < r.views) best.set(r.channel_id, r);
  const order = [...best.values()].sort((a, b) => b.views - a.views);
  const unescapeXml = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  let read = 0; let failed = 0;
  for (const r of order) {
    if (read >= maxChannels) break;
    if (pages.has(r.channel_id) || have.has(r.channel_id) || have.has(plain(r.channel))) continue;
    const feed = `https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${r.channel_id.slice(2)}`;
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
    if (!videos.length) { failed += 1; if (failed >= 15 && read === 0) { console.error('The feeds are not answering: stopping.'); break; } await sleep(400); continue; }
    pages.set(r.channel_id, { channel_id: r.channel_id, name: r.channel, url: `https://www.youtube.com/channel/${r.channel_id}/videos`, feed, read_at: today, found_by: [], gallery: true, videos });
    read += 1;
    if (read % 25 === 0) { console.log(`  read ${read} channel feeds...`); save(); }
    await sleep(350);
  }
  save();
  console.log(`Gallery channels read: ${read} (${failed} feeds empty).`);
}
console.log(`Saved ${searches.length} searches with ${searches.reduce((s, x) => s + x.results.length, 0)} dated videos to data/pulls/${today}/searches.json`);

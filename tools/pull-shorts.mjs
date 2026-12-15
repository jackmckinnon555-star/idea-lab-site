// Shorts on a question: what YouTube lists when asked for Shorts only, and the exact count on the biggest.
//
//   node tools/pull-shorts.mjs <questions.json> [--pages 4] [--exact 8] [--ids a,b,c]   ask (paced, public pages, no sign-in)
//   node tools/pull-shorts.mjs <questions.json> --read                      print from what is saved, no network
//
// questions.json is a list of { query, filter?, match? }: the words a person would type, "year" (the
// default), "month" or "all" for how far back, and an optional pattern that only titles on the topic carry
// (used to pick which Shorts get an exact read; without it every listed Short counts).
//
// The dated searches (tools/pull-search.mjs) ask for videos sorted by views, and YouTube leaves Shorts
// out of that list. Asked for Shorts alone it answers in its own order, not by views, and shows each
// count rounded ("3.6M views"). So this reads several pages per question, keeps every listed Short
// with its rounded count, and then opens the biggest ones to read the exact count, the upload day,
// the length and the channel. Only those exact reads go into the ledger (`videos`); the rounded lists
// (`asks`) are for counting how many Shorts a question shows and how many of them are big.
//
// Same rule as every YouTube reader here: one at a time, and it stops after three refusals in a row.
// Output: data/pulls/<today>/shorts.json. A second run on the same day adds to the first.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/ledger.mjs';
import { shortRow, shownViews } from '../lib/shorts.mjs';

const args = process.argv.slice(2);
const file = args.find((a) => a.endsWith('.json'));
if (!file || !existsSync(file)) { console.error('Give the questions file: node tools/pull-shorts.mjs <questions.json> [--pages 4] [--exact 8] [--read]'); process.exit(1); }
const opt = (name, fallback) => { const i = args.indexOf(name); return i === -1 ? fallback : args[i + 1]; };
const pagesMax = Number(opt('--pages', 4)) || 4;
const exactMax = Number(opt('--exact', 8));
const today = new Date().toISOString().slice(0, 10);
const list = JSON.parse(readFileSync(file, 'utf8')).filter((q) => q.query).map((q) => ({ query: String(q.query).trim().toLowerCase(), filter: q.filter || 'year', match: q.match || null }));

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// "Type: Shorts" alone, or with an upload-date limit. YouTube answers nothing when a sort order is added.
export const FILTERS = {
  year: { sp: 'EgQIBRAJ', label: 'Shorts uploaded in the last year, in YouTube\'s own order' },
  month: { sp: 'EgQIBBAJ', label: 'Shorts uploaded in the last month, in YouTube\'s own order' },
  all: { sp: 'EgIQCQ%3D%3D', label: 'Shorts of any date, in YouTube\'s own order' },
};

const dir = join(ROOT, 'data', 'pulls', today);
const out = join(dir, 'shorts.json');
const saved = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : { asks: [], videos: [] };
const asks = saved.asks;
const videos = new Map(saved.videos.map((v) => [v.video_id, v]));
const save = () => { mkdirSync(dir, { recursive: true }); writeFileSync(out, JSON.stringify({ what: 'Shorts that YouTube lists for a question (rounded counts, its own order), and exact reads of the biggest', source: 'https://www.youtube.com/results', read_at: today, asks, videos: [...videos.values()] }, null, 1)); };

const walk = (o, found = { shorts: [], tokens: [] }) => {
  if (!o || typeof o !== 'object') return found;
  if (o.shortsLockupViewModel) found.shorts.push(o.shortsLockupViewModel);
  const next = o.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
  if (next) found.tokens.push(next);
  for (const v of Object.values(o)) walk(v, found);
  return found;
};

async function ask(query, filter) {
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
  const take = (items) => { for (const s of items) { const r = shortRow(s); if (r && !seen.has(r.video_id)) seen.set(r.video_id, r); } };
  take(page.shorts);
  for (let n = 1; n < pagesMax && page.tokens.length && key; n += 1) {
    await sleep(1300);
    const r2 = await fetch(`https://www.youtube.com/youtubei/v1/search?key=${key}&prettyPrint=false`, { method: 'POST', headers: { 'user-agent': UA, 'content-type': 'application/json' }, body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: version, hl: 'en', gl: 'US' } }, continuation: page.tokens[0] }) });
    if (r2.status !== 200) break;
    const before = seen.size;
    page = walk(await r2.json());
    take(page.shorts);
    if (seen.size === before) break;
  }
  return { url, rows: [...seen.values()] };
}

/** One Short's own page: the exact count, the day it went up, its length and its channel. */
async function exact(id) {
  const source = `https://www.youtube.com/shorts/${id}`;
  const res = await fetch(`https://www.youtube.com/watch?v=${id}&hl=en&gl=US`, { headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9', cookie: 'SOCS=CAI' } });
  if (res.status !== 200) throw new Error(`answered ${res.status}`);
  const html = await res.text();
  const m = /var ytInitialPlayerResponse = (\{.+?\});(?:var |<\/script>)/s.exec(html);
  if (!m) throw new Error('no player data on the page');
  const p = JSON.parse(m[1]);
  const d = p.videoDetails;
  const micro = p.microformat?.playerMicroformatRenderer || {};
  // The count sits in the video's details; a few pages carry it only in the page's own summary block.
  const count = Number(d?.viewCount || micro.viewCount);
  if (!d || !(count > 0)) throw new Error(p.playabilityStatus?.status ? `not readable (${p.playabilityStatus.status})` : 'no count on the page');
  return { video_id: id, title: d.title, views: count, channel: d.author || null, channel_id: d.channelId || null, published: String(micro.publishDate || micro.uploadDate || '').slice(0, 10) || null, duration_sec: Number(d.lengthSeconds) || null, source, read_at: today, short: true };
}

if (!args.includes('--read')) {
  let refused = 0;
  for (const q of list) {
    // A question that came back empty is asked again: YouTube sometimes answers a Shorts search with nothing.
    const had = asks.findIndex((a) => a.query === q.query && a.filter === q.filter);
    if (had !== -1 && asks[had].rows.length) continue;
    try {
      const { url, rows } = await ask(q.query, q.filter);
      refused = 0;
      if (had !== -1) asks.splice(had, 1);
      asks.push({ query: q.query, filter: q.filter, filter_label: FILTERS[q.filter].label, url, read_at: today, rows });
      console.log(`  ${String(rows.length).padStart(3)} Shorts listed, ${String(rows.filter((r) => r.views_shown >= 1e6).length).padStart(2)} past 1M   "${q.query}" (${q.filter})`);
      save();
    } catch (e) {
      refused += 1;
      console.error(`  "${q.query}": ${e.message}`);
      if (refused >= 3) { console.error('Three refusals in a row: stopping here.'); break; }
      await sleep(8000);
    }
    await sleep(2500);
  }
  // The exact reads: the biggest listed Shorts on each question (on topic, when a pattern was given).
  const want = new Map();
  for (const q of list) {
    const a = asks.find((x) => x.query === q.query && x.filter === q.filter);
    if (!a) continue;
    let re = null;
    try { re = q.match ? new RegExp(q.match, 'i') : null; } catch { console.error(`  "${q.query}": its "match" is not a pattern, so every listed Short counts`); }
    for (const r of a.rows.filter((x) => !re || re.test(x.title)).sort((x, y) => y.views_shown - x.views_shown).slice(0, exactMax)) if (!videos.has(r.video_id)) want.set(r.video_id, q.query);
  }
  // --ids a,b,c: Shorts named by id (found in an earlier study, or as a card's lead) get an exact read too.
  for (const id of String(opt('--ids', '')).split(',').map((x) => x.trim()).filter((x) => /^[\w-]{11}$/.test(x))) if (!videos.has(id)) want.set(id, 'named by id');
  refused = 0;
  let read = 0;
  for (const [id, query] of want) {
    try {
      const v = await exact(id);
      refused = 0;
      videos.set(id, { ...v, found_by: query });
      read += 1;
      if (read % 20 === 0) { console.log(`  read ${read} of ${want.size} Shorts...`); save(); }
    } catch (e) {
      refused += 1;
      console.error(`  ${id}: ${e.message}`);
      if (refused >= 3) { console.error('Three refusals in a row: stopping here.'); break; }
      await sleep(8000);
    }
    await sleep(1500);
  }
  save();
  console.log(`Saved ${asks.length} questions and ${videos.size} exact reads to data/pulls/${today}/shorts.json`);
}

// ---- print what is saved, across every day --------------------------------------------------------
const allAsks = new Map();
const allVideos = new Map();
const pullsDir = join(ROOT, 'data', 'pulls');
for (const day of readdirSync(pullsDir).sort()) {
  const f = join(pullsDir, day, 'shorts.json');
  if (!existsSync(f)) continue;
  const j = JSON.parse(readFileSync(f, 'utf8'));
  for (const a of j.asks || []) allAsks.set(`${a.query}|${a.filter}`, a);
  for (const v of j.videos || []) allVideos.set(v.video_id, v);
}
console.log('\nBy question (counts are YouTube\'s rounded figures; a list is what it chose to show, so every count is a floor):\n');
for (const q of list) {
  const a = allAsks.get(`${q.query}|${q.filter}`);
  if (!a) { console.log(`   --   not asked yet   "${q.query}" (${q.filter})`); continue; }
  let re = null;
  try { re = q.match ? new RegExp(q.match, 'i') : null; } catch { /* said above */ }
  const on = a.rows.filter((r) => !re || re.test(r.title)).sort((x, y) => y.views_shown - x.views_shown);
  console.log(`${String(on.length).padStart(4)} on topic of ${String(a.rows.length).padStart(3)} listed, ${String(on.filter((r) => r.views_shown >= 1e6).length).padStart(3)} past 1M, ${String(on.filter((r) => r.views_shown >= 1e7).length).padStart(2)} past 10M   "${q.query}" (${q.filter})   [read ${a.read_at}]`);
  for (const r of on.slice(0, 6)) { const v = allVideos.get(r.video_id); console.log(`        ${(v ? shownViews(v.views) : `~${r.views_text}`).padStart(9)}  ${r.video_id}  ${String(v?.published || r.age_text || '').padEnd(12)} ${String(v?.duration_sec ? `${v.duration_sec}s` : '').padEnd(4)} ${String(v?.channel || '').slice(0, 18).padEnd(18)} ${String(r.title).slice(0, 70)}`); }
}

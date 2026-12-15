// The radar: one list of things that may be worth an All Out idea, read before a set is written.
//
//   node tools/radar.mjs [week] [--draft-watchlist]
//
// What it reads, each paced and public unless it says "key":
//   1. Roblox charts     the newest saved chart read against the one before it (tools/pull-roblox-charts.mjs,
//                        which the daily IdeaLab-PlayerLog task runs): games new to the charts, and young
//                        games that are already full. No request is made here.
//   2. Watchlist feeds   the public upload feed of every channel in config/watchlist.json: videos running
//                        well above the same channel's other recent uploads. One request per channel.
//   3. Wikipedia         the day's most-viewed articles against the same list a week earlier. Two requests.
//                        A crude word filter drops the obvious news, politics and adult pages; the rest is
//                        for whoever writes the set to judge.
//   4. YouTube (key)     the most-popular Gaming list, when a YouTube key is saved.
//   5. TMDB (key)        family and animation releases in the next 60 days (tools/pull-tmdb.mjs).
//   6. Twitch (key)      the most-watched games (tools/pull-twitch.mjs).
// A source with no key is skipped and named in the output. Nothing here writes to a set.
//
// The watchlist: config/watchlist.json is drafted from the channels behind this week's topic videos the
// first time this runs. Once its "edited_by_owner" is true this tool never rewrites it.
// --draft-watchlist drafts it again while that flag is still false.
//
// Output: data/radar/<today>.json and a short printed list.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, pulls } from '../lib/ledger.mjs';
import { chartNewcomers, feedStandouts, keepPopCulture, radarList, sharedTopics, watchlistDraft, wikiKinds, wikiMovers } from '../lib/radar.mjs';
import { hasSecret, readSecret } from '../lib/secret.mjs';
import { bannedTheme } from '../lib/themes.mjs';
import { BudgetError, RefusedError, ytClient } from '../lib/youtube.mjs';

const args = process.argv.slice(2);
const today = new Date().toISOString().slice(0, 10);
const UA = 'idea-lab-site/0.1 (research tool)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const skipped = [];
const all = pulls();
const newestOf = (file) => all.filter((p) => p.file === file).at(-1) || null;

// ---- this week's draft: what is already on the set ---------------------------------------------
const draftsDir = join(ROOT, 'sets', 'drafts');
const week = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)) || readdirSync(draftsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)?.slice(0, 10);
const draft = week && existsSync(join(draftsDir, `${week}.json`)) ? JSON.parse(readFileSync(join(draftsDir, `${week}.json`), 'utf8')) : { sections: [] };
const known = new Set();
const trendGames = new Map();
for (const s of draft.sections || []) for (const i of [...(s.ideas || []), ...(s.dropped || [])]) {
  if (i.players?.roblox) known.add(String(i.players.roblox));
  for (const p of i.topic?.roblox || []) { known.add(String(p)); trendGames.set(String(p), i.topic.name); }
}

// ---- the watchlist -----------------------------------------------------------------------------
const watchFile = join(ROOT, 'config', 'watchlist.json');
let watch = existsSync(watchFile) ? JSON.parse(readFileSync(watchFile, 'utf8')) : null;
if (!watch || (args.includes('--draft-watchlist') && !watch.edited_by_owner)) {
  const days = [...new Set(all.filter((p) => p.file === 'searches.json' || p.file === 'topics.json').map((p) => p.day))].sort().slice(-2);
  const searches = all.filter((p) => days.includes(p.day) && (p.file === 'searches.json' || p.file === 'topics.json')).flatMap((p) => (p.searches || []).filter((s) => !(s.kinds || []).every((k) => k === 'gallery')));
  watch = {
    what: 'Channels whose uploads the radar reads, and Roblox games whose players are logged every day. A draft made from data: edit it freely, then set "edited_by_owner" to true and it will never be rewritten.',
    edited_by_owner: false, drafted: today,
    channels: watchlistDraft(searches).map((c) => ({ id: c.id, name: c.name, why: c.why })),
    roblox_games: [...trendGames].map(([place, name]) => ({ place: Number(place), name })),
  };
  mkdirSync(join(ROOT, 'config'), { recursive: true });
  writeFileSync(watchFile, `${JSON.stringify(watch, null, 2)}\n`);
  console.log(`Drafted config/watchlist.json: ${watch.channels.length} channels, ${watch.roblox_games.length} Roblox games. It is the owner's to edit.`);
}

// ---- 1. Roblox charts ---------------------------------------------------------------------------
const charts = all.filter((p) => p.file === 'roblox-charts.json');
const chartsNow = charts.at(-1) || null;
const chartsBefore = chartsNow ? charts.filter((p) => p.day < chartsNow.day).at(-1) || null : null;
const roblox = chartsNow ? chartNewcomers({ read_at: chartsNow.day, games: chartsNow.games }, chartsBefore ? { read_at: chartsBefore.day, games: chartsBefore.games } : null, { known }) : [];
if (!chartsNow) skipped.push('Roblox charts: no saved read yet (node tools/pull-roblox-charts.mjs)');
else if (!chartsBefore) skipped.push('Roblox charts: only one read so far, so "new to the charts" starts with the next one; young games are listed');

// ---- 2. watchlist feeds -------------------------------------------------------------------------
const unescapeXml = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const pages = [];
let failed = 0;
for (const c of (watch.channels || []).slice(0, 60)) {
  if (!/^UC[\w-]{22}$/.test(c.id || '')) continue;
  const feed = `https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${c.id.slice(2)}`;
  let xml = '';
  try { const res = await fetch(feed, { headers: { 'user-agent': UA } }); if (res.status === 403 || res.status === 429) { skipped.push(`Watchlist feeds: YouTube answered ${res.status}, stopped after ${pages.length} channels`); break; } xml = res.status === 200 ? await res.text() : ''; } catch { /* counted below */ }
  const videos = [];
  for (const e of xml.split('<entry>').slice(1)) {
    const g = (re) => (re.exec(e) || [])[1];
    const id = g(/<yt:videoId>([^<]+)/);
    const views = Number(g(/<media:statistics views="(\d+)"/));
    const published = (g(/<published>([^<]+)/) || '').slice(0, 10);
    if (id && views > 0 && published) videos.push({ id, title: unescapeXml(g(/<title>([^<]+)/) || '').trim(), views, published, age_days: Math.max(0, Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${published}T00:00:00Z`)) / 86400000)) });
  }
  if (!videos.length) { failed += 1; if (failed >= 5 && !pages.length) { skipped.push('Watchlist feeds: the feeds are not answering'); break; } await sleep(350); continue; }
  pages.push({ channel_id: c.id, name: c.name, feed, videos });
  await sleep(350);
}
const feeds = feedStandouts(pages).filter((v) => !bannedTheme(v.title));
// What three or more of those channels have all posted on in the last 30 days.
const shared = sharedTopics(pages).filter((t) => !bannedTheme(t.phrase));

// ---- 3. Wikipedia -------------------------------------------------------------------------------
// The page-view and Wikidata calls below use Wikimedia's public APIs, which are made for tools. Its
// robots.txt is written for crawlers and lists the API paths as off limits to those; we send a few
// requests a run, one at a time, with a plain client name.
const NOT_FOR_US = /\bbill\b|sabha|congress|government|\bcourt\b|testimony|election|president|minister|senat|parliament|politic|\bwar\b|shooting|killing|murder|assassin|death|died|obituar|massacre|terror|\.xxx|porn|\bsex/i;
const wikiTop = async (ms) => {
  const d = new Date(ms).toISOString().slice(0, 10).split('-');
  const res = await fetch(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/${d[0]}/${d[1]}/${d[2]}`, { headers: { 'user-agent': UA, accept: 'application/json' } });
  if (res.status !== 200) throw new Error(`answered ${res.status}`);
  return ((await res.json()).items?.[0]?.articles || []).map((a) => ({ article: a.article, views: a.views }));
};
let wiki = [];
const wikiDay = Date.now() - 2 * 86400000; // the newest day whose count is complete
try {
  const top = await wikiTop(wikiDay);
  await sleep(400);
  const earlier = await wikiTop(wikiDay - 7 * 86400000);
  wiki = wikiMovers(top, earlier).filter((a) => !NOT_FOR_US.test(a.name) && !bannedTheme(a.name));
} catch (e) { skipped.push(`Wikipedia: ${e.message}`); }
// What each page is, from Wikidata (no key): people in the news go, films, shows and games lead.
if (wiki.length) {
  try {
    await sleep(400);
    const titles = wiki.slice(0, 50).map((a) => a.name).join('|');
    const res = await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&sites=enwiki&props=claims%7Csitelinks&sitefilter=enwiki&titles=${encodeURIComponent(titles)}`, { headers: { 'user-agent': UA, accept: 'application/json' } });
    if (res.status !== 200) throw new Error(`answered ${res.status}`);
    wiki = keepPopCulture(wiki, wikiKinds((await res.json()).entities));
  } catch (e) { skipped.push(`Wikidata (what each Wikipedia page is): ${e.message}; people in the news were not taken out`); }
}

// ---- 4. YouTube most-popular Gaming (key) --------------------------------------------------------
let popular = [];
const key = readSecret('youtube');
if (!key) skipped.push('YouTube most-popular Gaming: no key saved (tools\\set-key.cmd youtube)');
else {
  try {
    const yt = ytClient({ key, budgetDir: join(ROOT, 'data', 'api') });
    popular = (await yt.mostPopular({ region: 'US', category: '20', max: 50 })).filter((v) => !bannedTheme(v.title)).map((v) => ({ title: v.title, channel: v.channel, views: v.views, url: `https://www.youtube.com/watch?v=${v.video_id}` }));
  } catch (e) { if (e instanceof BudgetError || e instanceof RefusedError) skipped.push(`YouTube most-popular Gaming: ${e.message}`); else throw e; }
}

// ---- 5 and 6. TMDB and Twitch (keys) -------------------------------------------------------------
const keyed = (file, tool, names, label) => {
  if (!names.every(hasSecret)) { skipped.push(`${label}: no key saved (${names.map((n) => `tools\\set-key.cmd ${n}`).join(' and ')})`); return null; }
  const have = newestOf(file);
  if (have?.day === today) return have;
  try { execFileSync(process.execPath, [join(ROOT, 'tools', tool)], { stdio: 'inherit' }); } catch { skipped.push(`${label}: the read failed (see above)`); return null; }
  const file2 = join(ROOT, 'data', 'pulls', today, file);
  return existsSync(file2) ? JSON.parse(readFileSync(file2, 'utf8')) : null;
};
const tmdb = keyed('tmdb.json', 'pull-tmdb.mjs', ['tmdb'], 'TMDB releases');
const twitchPull = keyed('twitch.json', 'pull-twitch.mjs', ['twitch-id', 'twitch-secret'], 'Twitch top games');
const films = (tmdb?.releases || []).filter((r) => !bannedTheme(r.title)).slice(0, 20);
const twitch = (twitchPull?.games || []).filter((g) => !bannedTheme(g.name)).slice(0, 20);

// ---- save and print -----------------------------------------------------------------------------
const candidates = radarList({ roblox, wiki, feeds, popular, films, twitch });
const dir = join(ROOT, 'data', 'radar');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, `${today}.json`), JSON.stringify({
  what: 'Candidates for All Out ideas, each with where it was seen. A working list for whoever writes the set: nothing here is checked for fit, and none of it is shown on the site.',
  read_at: today, week, skipped,
  counts: { roblox: roblox.length, feeds: feeds.length, wiki: wiki.length, popular: popular.length, films: films.length, twitch: twitch.length },
  watchlist: { channels: (watch.channels || []).length, read: pages.length, edited_by_owner: Boolean(watch.edited_by_owner) },
  candidates,
  shared,
  // Every title read from the watchlist feeds, so an idea can be checked against them later (lib/connections.mjs).
  pages: pages.map((p) => ({ channel_id: p.channel_id, name: p.name, videos: p.videos.map((v) => ({ id: v.id, title: v.title, views: v.views, age_days: v.age_days })) })),
}));

const show = (title, list, line) => { if (!list.length) return; console.log(`\n${title}`); for (const r of list.slice(0, 12)) console.log(`  ${line(r)}`); if (list.length > 12) console.log(`  ... and ${list.length - 12} more in the file`); };
show('Roblox: new or young and already full', roblox, (g) => `${String(g.playing).padStart(7)} playing  ${g.name.slice(0, 60)}  (${g.why})`);
show('Watchlist: uploads well above the channel\'s other recent ones', feeds, (v) => `x${v.ratio} at ${v.age_days}d  ${v.channel}: ${v.title.slice(0, 70)}`);
show('Watchlist: what several channels all posted on in the last 30 days', shared, (t) => `${String(t.channels).padStart(2)} channels, ${String(t.videos).padStart(3)} videos, ${String(Math.round(t.views / 1000)).padStart(6)}k views  "${t.phrase}"  e.g. ${t.examples[0].channel}: ${t.examples[0].title.slice(0, 50)}`);
show('Wikipedia: looked up far more than a week ago', wiki, (a) => `${String(a.views).padStart(8)} views (${a.at_least ? '>' : ''}${a.ratio}x)  ${a.name}${a.kind && a.kind !== 'other' ? `  [${a.kind}]` : ''}`);
show('YouTube: most-popular Gaming', popular, (v) => `${String(v.views).padStart(9)} views  ${v.channel}: ${v.title.slice(0, 70)}`);
show('Out soon (family and animation)', films, (f) => `${f.date}  ${f.title} (${f.kind})`);
show('Twitch: most watched', twitch, (g) => `${String(g.rank).padStart(2)}  ${g.name}`);
if (skipped.length) { console.log('\nNot read:'); for (const s of skipped) console.log(`  ${s}`); }
console.log(`\nSaved ${candidates.length} candidates to data/radar/${today}.json. Watchlist: ${pages.length} of ${(watch.channels || []).length} channels read${watch.edited_by_owner ? '' : ' (still the draft: the owner has not edited it yet)'}.`);

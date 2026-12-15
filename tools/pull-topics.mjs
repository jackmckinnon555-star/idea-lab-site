// Exact figures for each topic, from the YouTube Data API: needs the saved YouTube key.
//
//   node tools/pull-topics.mjs [week] [--days 30]
//
// For every question a topic idea asks ("search" in the draft), this asks the API for the most-viewed
// videos uploaded in the last 30 days, then reads each video's exact views, upload date, length and
// whether it is marked as made for kids. One search costs 100 of the day's 10,000 units, so 20 topics
// with two questions each is 4,000. The client refuses anything past 9,000 (lib/youtube.mjs).
//
// With no key saved it says so and does nothing: the set then rests on the public results pages
// (tools/pull-search.mjs), which give rounded ages and leave most Shorts out.
// Output: data/pulls/<today>/topics.json, in the same shape as searches.json so the same reader takes it.
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/ledger.mjs';
import { readSecret } from '../lib/secret.mjs';
import { BudgetError, RefusedError, ytClient } from '../lib/youtube.mjs';

const args = process.argv.slice(2);
const today = new Date().toISOString().slice(0, 10);
const draftsDir = join(ROOT, 'sets', 'drafts');
const week = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)) || readdirSync(draftsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)?.slice(0, 10);
const days = Number(args[args.indexOf('--days') + 1]) > 0 && args.includes('--days') ? Number(args[args.indexOf('--days') + 1]) : 30;
const key = readSecret('youtube');
if (!key) { console.log('No YouTube key is saved, so nothing was asked. To add one: tools\\set-key.cmd youtube'); process.exit(0); }

const draft = JSON.parse(readFileSync(join(draftsDir, `${week}.json`), 'utf8'));
const wanted = new Map();
for (const section of draft.sections || []) for (const idea of section.ideas || []) if (idea.topic) for (const q of [...(idea.topic.search || []), ...(idea.search || [])]) { const query = String(q).trim().toLowerCase(); if (!wanted.has(query)) wanted.set(query, []); wanted.get(query).push(idea.id); }

const dir = join(ROOT, 'data', 'pulls', today);
mkdirSync(dir, { recursive: true });
const file = join(dir, 'topics.json');
const before = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { searches: [] };
const searches = before.searches;
const yt = ytClient({ key, budgetDir: join(ROOT, 'data', 'api') });
const after = new Date(Date.now() - days * 86400000).toISOString();
const save = () => writeFileSync(file, JSON.stringify({ what: `For each topic question: the most-viewed videos uploaded in the last ${days} days, with exact views, dates and lengths, from the YouTube Data API`, read_at: today, searches }, null, 1));

try {
  for (const [query, ideas] of wanted) {
    if (searches.some((s) => s.query === query)) continue;
    const ids = await yt.search(query, { after });
    const rows = (await yt.videos(ids)).filter((v) => v.views > 0 && v.published).map((v) => {
      const age = Math.max(0, Math.floor((Date.now() - Date.parse(v.published)) / 86400000));
      return { video_id: v.video_id, title: v.title, views: v.views, published: v.published.slice(0, 10), age_text: `${age} days ago`, age_lo: age, age_hi: age, duration_sec: v.duration_sec, channel: v.channel, channel_id: v.channel_id, made_for_kids: v.made_for_kids };
    });
    searches.push({ query, filter: 'api-month', filter_label: `uploaded in the last ${days} days, most viewed first (YouTube Data API)`, kinds: ['topic'], for: ideas, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=CAMSBAgEEAE%3D`, read_at: today, results: rows.filter((r) => r.duration_sec > 61), shorts: rows.filter((r) => r.duration_sec > 0 && r.duration_sec <= 61) });
    console.log(`  ${String(rows.length).padStart(3)} videos on ${String(new Set(rows.map((r) => r.channel_id)).size).padStart(3)} channels   "${query}"`);
    save();
  }
} catch (e) {
  if (e instanceof BudgetError || e instanceof RefusedError) console.error(`${e.message}. Stopping here; what was read is saved.`);
  else throw e;
}
save();
console.log(`Saved ${searches.length} of ${wanted.size} topic questions to data/pulls/${today}/topics.json. Units used today: ${yt.spent()}.`);

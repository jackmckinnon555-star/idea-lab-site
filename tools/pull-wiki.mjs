// How many people looked a topic up on Wikipedia, day by day: a second sign of interest, with no key.
//
//   node tools/pull-wiki.mjs [week]
//
// A topic idea names its article in the draft: "topic": { "wiki": "NeeDoh" } (the article's title as it
// is written in its address). This reads the Wikimedia page-views API for the last 60 days and saves
// the last 7 and 30 days against the 7 and 30 before.
// No sign-in, one request per article, paced. A refusal stops the run. Output: data/pulls/<today>/wiki.json.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/ledger.mjs';

const args = process.argv.slice(2);
const today = new Date().toISOString().slice(0, 10);
const draftsDir = join(ROOT, 'sets', 'drafts');
const week = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)) || readdirSync(draftsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)?.slice(0, 10);
const draft = JSON.parse(readFileSync(join(draftsDir, `${week}.json`), 'utf8'));
const UA = 'idea-lab-site/0.1 (research tool)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stamp = (ms) => new Date(ms).toISOString().slice(0, 10).replace(/-/g, '');

const wanted = new Map();
for (const section of draft.sections || []) for (const idea of section.ideas || []) {
  const article = idea.topic?.wiki;
  if (!article) continue;
  const key = String(article).trim().replace(/ /g, '_');
  if (!wanted.has(key)) wanted.set(key, { article: key, ideas: [] });
  wanted.get(key).ideas.push(idea.id);
}

const end = Date.now() - 86400000;          // yesterday: today's count is not complete
const start = end - 59 * 86400000;
const articles = [];
for (const w of wanted.values()) {
  const api = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${encodeURIComponent(w.article)}/daily/${stamp(start)}00/${stamp(end)}00`;
  const res = await fetch(api, { headers: { 'user-agent': UA, accept: 'application/json' } });
  if (res.status === 403 || res.status === 429) { console.error(`Wikimedia answered ${res.status}: stopping.`); break; }
  if (res.status !== 200) { console.error(`  ${w.article}: answered ${res.status} (is the article title right?)`); await sleep(400); continue; }
  const days = ((await res.json()).items || []).map((i) => [`${i.timestamp.slice(0, 4)}-${i.timestamp.slice(4, 6)}-${i.timestamp.slice(6, 8)}`, i.views]);
  const sum = (list) => list.reduce((s, [, v]) => s + v, 0);
  const last7 = sum(days.slice(-7)); const prev7 = sum(days.slice(-14, -7));
  const last30 = sum(days.slice(-30)); const prev30 = sum(days.slice(-60, -30));
  const peak = days.reduce((b, d) => (d[1] > b[1] ? d : b), days[0] || [null, 0]);
  articles.push({
    ...w, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(w.article)}`,
    source: `https://pageviews.wmcloud.org/?project=en.wikipedia.org&platform=all-access&agent=user&range=latest-60&pages=${encodeURIComponent(w.article)}`,
    api, read_at: today, days, last7, prev7, last30, prev30,
    ratio7: prev7 > 0 ? Math.round((last7 / prev7) * 100) / 100 : null, ratio30: prev30 > 0 && days.length >= 45 ? Math.round((last30 / prev30) * 100) / 100 : null,
    peak: peak[0] ? { day: peak[0], views: peak[1] } : null,
  });
  console.log(`  ${String(last7).padStart(9)} in 7 days (${prev7} the 7 before)   ${w.article}`);
  await sleep(400);
}
const dir = join(ROOT, 'data', 'pulls', today);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'wiki.json'), JSON.stringify({ what: 'English Wikipedia page views for each topic that names an article, from the Wikimedia page-views API (people, not bots)', read_at: today, articles }, null, 1));
console.log(`Saved ${articles.length} of ${wanted.size} articles to data/pulls/${today}/wiki.json`);

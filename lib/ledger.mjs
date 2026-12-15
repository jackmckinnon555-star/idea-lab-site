// The numbers ledger: every video number we have collected, by video id.
// A set may only quote a video's views or multiple if the same figure is in here,
// so no number in a published set is ever typed by hand.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(fileURLToPath(import.meta.url), '..', '..');
export const config = JSON.parse(readFileSync(join(ROOT, 'config.json'), 'utf8'));
export const sourceDir = (name) => resolve(ROOT, config.sources[name]);

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const list = (dir) => (existsSync(dir) ? readdirSync(dir).sort() : []);
const watch = (id) => `https://www.youtube.com/watch?v=${id}`;

function add(ledger, id, row) {
  if (!id || !(row.views > 0)) return;
  if (!ledger.has(id)) ledger.set(id, []);
  ledger.get(id).push(row);
}

/** Outlier Trends runs: ViewStats Outliers rows (views and ViewStats' own multiple). */
export function outlierRuns() {
  const dir = join(sourceDir('outlierTrends'), 'data');
  return list(dir).filter((run) => existsSync(join(dir, run, 'rows.json'))).map((run) => ({
    run,
    day: run.slice(0, 10),
    rows: readJson(join(dir, run, 'rows.json')),
    groups: existsSync(join(dir, run, 'groups.json')) ? readJson(join(dir, run, 'groups.json')) : null,
  }));
}

/** Idea Lab daily reports. */
export function dailyReports() {
  const dir = join(sourceDir('ideaLab'), 'data', 'reports');
  return list(dir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).map((f) => readJson(join(dir, f)));
}

/** Idea Lab competitor scans (public ViewStats channel pages). */
export function scans() {
  const dir = join(sourceDir('ideaLab'), 'data', 'scans');
  return list(dir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).map((f) => ({ day: f.slice(0, 10), ...readJson(join(dir, f)) }));
}

/** This project's own pulls: data/pulls/<day>/*.json, each { source, read_at, videos: [...] }. */
export function pulls() {
  const dir = join(ROOT, 'data', 'pulls');
  const out = [];
  for (const day of list(dir)) for (const f of list(join(dir, day)).filter((n) => n.endsWith('.json'))) out.push({ day, file: f, ...readJson(join(dir, day, f)) });
  return out;
}

/** Build the ledger. `since` (YYYY-MM-DD) keeps only numbers read on or after that day. */
export function buildLedger({ since = '0000-00-00' } = {}) {
  const ledger = new Map();
  for (const { day, rows } of outlierRuns()) {
    if (day < since) continue;
    for (const r of rows) add(ledger, r.id, { views: r.viewsNum, multiple: r.multipleNum ?? null, multiple_by: 'viewstats', subs: r.subsNum ?? null, age: r.age ?? null, title: r.title, channel: r.channel, source: watch(r.id), read_at: day, from: 'outliers' });
  }
  for (const rep of dailyReports()) {
    if (rep.id < since) continue;
    const vids = [...(rep.videos || []), ...(rep.ideas || []).flatMap((i) => i.proof_videos || []), ...((rep.analysis?.own) || []).flatMap((o) => o.videos || [])];
    for (const v of vids) add(ledger, v.video_id, { views: v.views, multiple: v.multiple ?? null, multiple_by: v.multiple_by ?? null, title: v.title, channel: v.channel, source: v.source, read_at: v.read_at || rep.id, from: 'daily report' });
  }
  for (const scan of scans()) {
    if (scan.day < since) continue;
    for (const page of scan.pages || []) for (const v of page.videos || []) add(ledger, v.id, { views: v.views, multiple: null, multiple_by: null, title: v.title, channel: page.name, age_days: v.age_days, source: page.url, read_at: scan.read_at || scan.day, from: 'scan' });
  }
  // His own last 12 months, from the channel study (one row per upload, read on the day of its newest upload).
  const study = join(sourceDir('ideaLab'), 'research', 'ssundee-channel', 'index.jsonl');
  if (existsSync(study)) {
    const rows = readFileSync(study, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
    const iso = (d) => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
    const readAt = iso(rows.map((r) => r.upload_date).sort().at(-1));
    if (readAt >= since) for (const r of rows) add(ledger, r.id, { views: r.views, multiple: null, multiple_by: null, title: r.title, channel: 'SSundee', published: iso(r.upload_date), source: watch(r.id), read_at: readAt, from: 'channel study' });
  }
  for (const pull of pulls()) {
    if (pull.day < since) continue;
    for (const v of pull.videos || []) add(ledger, v.video_id, { views: v.views, multiple: v.multiple ?? null, multiple_by: v.multiple_by ?? null, title: v.title, channel: v.channel, published: v.published ?? null, source: v.source || pull.source, read_at: v.read_at || pull.read_at || pull.day, from: `pull ${pull.file}` });
  }
  // The market read: channels found by searching for a week's topics, with each channel's newest videos.
  for (const pull of pulls()) {
    if (pull.day < since) continue;
    for (const page of pull.pages || []) for (const v of page.videos || []) add(ledger, v.id, { views: v.views, multiple: null, multiple_by: null, title: v.title, channel: page.name, published: v.published ?? null, age_days: v.age_days, source: page.url, read_at: page.read_at || pull.read_at || pull.day, from: `pull ${pull.file}` });
    // Dated searches: YouTube's own results page for a question, most-viewed first, each video with its age.
    for (const srch of pull.searches || []) for (const v of [...(srch.results || []), ...(srch.shorts || [])]) add(ledger, v.video_id, { views: v.views, multiple: null, multiple_by: null, title: v.title, channel: v.channel, age: v.age_text || null, source: srch.url, read_at: srch.read_at || pull.read_at || pull.day, from: `pull ${pull.file}` });
  }
  return ledger;
}

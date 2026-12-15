// Step one of the weekly run: refresh everything a set is written from, then say what is new.
//
//   node tools/gather.mjs [week]        week is the Monday (YYYY-MM-DD); left out, it is this week's Monday
//   node tools/gather.mjs --no-pull     skip the two channel reads (use what is already saved)
//
// It does four things, in order:
//   1. reads both channels' public feeds (what he has posted, with views)
//   2. copies any new research into this project's archive
//   3. refits the models on the newest data
//   4. writes data/briefs/<week>.json and prints it in plain words: how fresh each source is, what he
//      posted, how earlier ideas did, which title words are rising, and the strongest unused outliers.
//
// The brief is what the set is written from. It never contains an idea; that part is the writer's job.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, dailyReports, outlierRuns, pulls, scans } from '../lib/ledger.mjs';
import { followUps, scorecard, uploadsFrom } from '../lib/followup.mjs';
import { readRecord, setHash, status } from '../lib/record.mjs';
import { loadModel, outlierStrength } from '../lib/score.mjs';
import { mondayOf, prettyDay } from '../lib/set.mjs';

const args = process.argv.slice(2);
const today = new Date().toISOString().slice(0, 10);
const week = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)) || mondayOf(today);
const noPull = args.includes('--no-pull');
const run = (tool, list = []) => execFileSync(process.execPath, [join(ROOT, 'tools', tool), ...list], { stdio: 'inherit' });
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
const views = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(2).replace(/\.?0+$/, '')}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n));
const warnings = [];

// 1. His channels.
if (!noPull) {
  for (const key of ['ssundee', 'ssundee-plus']) {
    try { run('pull-channel.mjs', [key]); } catch { warnings.push(`Could not read the ${key} feed today; using the last saved read.`); }
  }
}
// 2. The research archive.
run('import-research.mjs');
// 3. The models.
run('fit-model.mjs');
const model = loadModel();

// 4. The brief.
const setsDir = join(ROOT, 'sets');
const sets = (existsSync(setsDir) ? readdirSync(setsDir) : []).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().map((f) => JSON.parse(readFileSync(join(setsDir, f), 'utf8')));
const earlier = sets.filter((s) => s.week < week);
const last = earlier.at(-1) || null;
const allPulls = pulls();
const uploads = uploadsFrom(allPulls);

// How fresh each source is. The set is only as current as its oldest input.
const runs = outlierRuns();
const newestScan = scans().at(-1);
const newestReport = dailyReports().at(-1);
const newestRunDay = runs.map((r) => r.day).sort().at(-1) || null;
// A source whose job is paused on purpose is a plain note, never a "!" line: there is nothing to do.
const fresh = (what, day, limit, fix, paused = '') => {
  const age = day ? daysBetween(day, today) : null;
  if (paused) return { what, day, age_days: age, stale: false, fix: null, note: `${what}: ${day ? `${age} day${age === 1 ? '' : 's'} old` : 'missing'} (${paused}).` };
  const stale = age == null || age > limit;
  if (stale) warnings.push(`${what}: ${day ? `${age} days old` : 'missing'}. ${fix}`);
  return { what, day, age_days: age, stale, fix: stale ? fix : null };
};
const freshness = [
  fresh('Channel scan (the trend test)', newestScan?.day || null, 2, 'Run "npm run scan" in ssundee-idea-lab (headless, no sign-in), then run this again.'),
  // The weekday trend-report task is paused on purpose (owner, 7 Dec 2026); its scan runs at the start of the weekly run.
  fresh('Daily trend report', newestReport?.id || null, 3, '', 'the weekday report task is paused; the scan runs at the start of the weekly run instead'),
  fresh('Outlier sweep (ViewStats)', newestRunDay, 7, 'Collect one first ("ViewStats first" in WEEKLY.md). If it cannot be collected (signed out or refused), say so in the set summary and write from the scan and his own numbers.'),
  fresh('SSundee uploads', allPulls.filter((p) => p.file === 'ssundee-uploads.json').at(-1)?.day || null, 1, 'Run "node tools/pull-channel.mjs ssundee".'),
  fresh('SSundee Plus uploads', allPulls.filter((p) => p.file === 'ssundee-plus-uploads.json').at(-1)?.day || null, 1, 'Run "node tools/pull-channel.mjs ssundee-plus".'),
];

// Where the last set stands: did it go online, and did the owner look at it and confirm it?
// This is for the message to the owner, never for the set's summary (which goes on the site).
const ownerNotes = [];
let signOff = null;
if (last) {
  const entry = readRecord()[last.week];
  const state = status(entry, setHash(last.week));
  signOff = { week: last.week, state, online_on: state === 'local' ? null : entry.online.on, confirmed_on: state === 'confirmed' ? entry.confirmed.on : null };
  if (state === 'local') ownerNotes.push(`The set for the week of ${prettyDay(last.week)} is not online as it now stands. Say so, and say why if the last run reported a failure.`);
  if (state === 'online') ownerNotes.push(`The set for the week of ${prettyDay(last.week)} has been online since ${entry.online.on} and the owner has not confirmed it. Ask them again to view it and confirm it.`);
}

// What he has posted since the last set was written (never suggest these again).
const since = last ? last.week : week;
const posted = uploads.filter((u) => u.published && u.published >= since).sort((a, b) => (a.published < b.published ? 1 : -1));

// The newest sweep's concept groups and its strongest outliers that no earlier set was built on.
const usedLeads = new Set(earlier.flatMap((s) => s.sections.flatMap((sec) => sec.ideas.flatMap((i) => [i.lead?.video_id, ...(i.proof || []).map((p) => p.video_id)]))).filter(Boolean));
const newestRuns = runs.filter((r) => r.day === newestRunDay);
const rowsById = new Map();
for (const r of newestRuns) for (const row of r.rows) rowsById.set(row.id, row);
const concepts = [];
for (const r of newestRuns) {
  const tab = r.groups?.ssundee || r.groups?.gaming;
  for (const g of tab?.groups || []) {
    const vids = g.videoIds.map((id) => rowsById.get(id)).filter(Boolean);
    if (!vids.length || concepts.some((c) => c.id === g.id)) continue;
    concepts.push({ id: g.id, run: r.run, lane: g.lane || null, kind: g.kind || null, title: g.title, videos: vids.length, channels: new Set(vids.map((v) => v.channel)).size, total_views: vids.reduce((s, v) => s + (v.viewsNum || 0), 0), video_ids: vids.slice(0, 8).map((v) => v.id) });
  }
}
concepts.sort((a, b) => b.total_views - a.total_views);
const strong = [...rowsById.values()]
  .filter((row) => (row.niches || []).includes('Gaming') && row.multipleNum && row.subsNum && !usedLeads.has(row.id))
  .map((row) => ({ video_id: row.id, title: row.title, channel: row.channel, views: row.viewsNum, multiple: row.multipleNum, subs: row.subsNum, age: row.age, beats_percent: outlierStrength(model, row.subsNum, row.multipleNum).percentile }))
  .sort((a, b) => b.beats_percent - a.beats_percent || b.views - a.views)
  .slice(0, 40);

const words = model.market.topics?.list || [];
// What his own record supports: the things about a video whose effect on his channel is settled
// (the whole range on one side of 1). The best-backed ideas are built on these.
const settled = (model.fit.effects || []).filter((e) => !e.free && Number.isFinite(e.lo) && Number.isFinite(e.hi) && (e.lo > 1 || e.hi < 1))
  .map(({ label, multiplier, lo, hi }) => ({ label, multiplier, lo, hi }));
const hisRecord = {
  runs_above: settled.filter((e) => e.multiplier > 1).sort((a, b) => b.multiplier - a.multiplier),
  runs_below: settled.filter((e) => e.multiplier < 1).sort((a, b) => a.multiplier - b.multiplier),
  catalogue: model.catalog ? { videos: model.catalog.videos, day: model.day } : null,
};
const brief = {
  week, gathered_on: today, warnings, owner_notes: ownerNotes, last_set: signOff, freshness,
  model: { day: model.day, videos: model.fit.n_videos, skill_r2: model.fit.cv.skill_r2, permutation_p: model.fit.cv.permutation_p },
  posted_since_last_set: posted,
  his_record: hisRecord,
  follow_ups: followUps(earlier, uploads),
  // How the estimates have done (no longer on the Past weeks page, which lists dates only: the owner, 7 Dec 2026).
  scorecard: scorecard(earlier, uploads),
  rising_words: words.filter((w) => w.lift > 1).sort((a, b) => b.lift - a.lift).map(({ words: w, n, channels, lift, lo, hi, q }) => ({ words: w, n, channels, lift, lo, hi, q })),
  falling_words: words.filter((w) => w.lift < 1).sort((a, b) => a.lift - b.lift).map(({ words: w, n, channels, lift, lo, hi, q }) => ({ words: w, n, channels, lift, lo, hi, q })),
  concepts,
  strong_unused_outliers: strong,
  already_used: { lead_videos: [...usedLeads], idea_titles: earlier.flatMap((s) => s.sections.flatMap((sec) => sec.ideas.map((i) => ({ week: s.week, section: sec.id, title: i.title, format: i.format })))) },
};
const dir = join(ROOT, 'data', 'briefs');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, `${week}.json`), JSON.stringify(brief, null, 1));

// The same thing in plain words.
const line = (s = '') => console.log(s);
line(`\nBrief for the week of ${prettyDay(week)}  (data/briefs/${week}.json)`);
line('\nHow fresh the inputs are');
for (const f of freshness) line(`  ${f.stale ? '!' : ' '} ${f.what.padEnd(34)} ${f.day ? `${f.day}  (${f.age_days} day${f.age_days === 1 ? '' : 's'} old)` : 'missing'}${f.note ? '  (paused on purpose, nothing to do)' : ''}`);
for (const f of freshness.filter((x) => x.note)) line(`    Note: ${f.note}`);
line(`\nHe has posted ${posted.length} video${posted.length === 1 ? '' : 's'} since ${prettyDay(since)}`);
for (const u of posted) line(`    ${u.published}  ${u.channel_key.padEnd(13)} ${views(u.views).padStart(6)}  ${u.title}`);
if (brief.follow_ups.length) {
  line('\nEarlier ideas he has since posted on');
  for (const f of brief.follow_ups) line(`    ${f.week}  ${f.idea_title}  ->  ${f.title} (${views(f.views)}, ${f.match})`);
}
line(brief.scorecard.n ? `\nHow the picks have done: ${brief.scorecard.hits} of ${brief.scorecard.n} calls right (a handful proves nothing either way)` : '\nHow the picks have done: no pick is old enough to score yet');
line('\nWhat his own record supports (build the "first" ideas on these)');
for (const e of hisRecord.runs_above) line(`    ${`${e.multiplier}x`.padEnd(7)} ${e.label}  (${e.lo} to ${e.hi})`);
if (!hisRecord.runs_above.length) line('    nothing settled this week');
for (const e of hisRecord.runs_below) line(`    ${`${e.multiplier}x`.padEnd(7)} ${e.label}  (${e.lo} to ${e.hi})   <- runs low`);
line(`\nTitle words beating their channels' normal (${brief.rising_words.length})`);
for (const w of brief.rising_words.slice(0, 12)) line(`    ${`${w.lift}x`.padEnd(7)} ${w.words.padEnd(24)} ${w.n} videos, ${w.channels} channels, q ${w.q}`);
line(`Title words running low (${brief.falling_words.length})`);
for (const w of brief.falling_words.slice(0, 8)) line(`    ${`${w.lift}x`.padEnd(7)} ${w.words.padEnd(24)} ${w.n} videos, ${w.channels} channels, q ${w.q}`);
line(`\nConcept groups in the newest sweep (${concepts.length}); the biggest:`);
for (const c of concepts.slice(0, 12)) line(`    ${views(c.total_views).padStart(6)}  ${(c.lane || '-').padEnd(5)} ${c.title}  (${c.videos} videos, ${c.channels} channels)`);
line(`\nStrongest gaming outliers no earlier set was built on (top 10 of ${strong.length})`);
for (const s of strong.slice(0, 10)) line(`    beats ${String(s.beats_percent).padStart(3)}%  ${`${s.multiple}x`.padEnd(6)} ${views(s.views).padStart(6)}  ${s.channel}: ${s.title}`);
if (warnings.length) { line('\nSay these in the set summary or fix them first:'); for (const w of warnings) line(`  ! ${w}`); }
if (signOff) {
  const words = { local: 'NOT online as it now stands', online: `online since ${signOff.online_on}, NOT yet confirmed by the owner`, confirmed: `online since ${signOff.online_on}, confirmed by the owner on ${signOff.confirmed_on}` };
  line(`\nThe last set (week of ${prettyDay(signOff.week)}): ${words[signOff.state]}`);
}
if (ownerNotes.length) { line('Tell the owner in your message to them (not in the set summary):'); for (const n of ownerNotes) line(`  ! ${n}`); }
line(`\nNext: write sets/drafts/${week}.json (see WEEKLY.md), then "npm run week:evidence" to gather the backing for its ideas, then "npm run week:check".`);

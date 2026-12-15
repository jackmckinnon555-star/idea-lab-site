// Check or publish a week's set.
//
//   node tools/week.mjs check [week]      compile the draft and list every problem; writes nothing
//   node tools/week.mjs publish [week]    compile, check, write sets/<week>.json, then rebuild the site
//
// `week` is the Monday (YYYY-MM-DD); left out, it is this week's Monday.
// A draft is sets/drafts/<week>.json: it names videos by id and carries no figures (see WEEKLY.md).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, buildLedger, pulls } from '../lib/ledger.mjs';
import { compileSet } from '../lib/compile.mjs';
import { loadModel } from '../lib/score.mjs';
import { checkSet, gtaProblems, mondayOf, shortSections, viewstatsProblems } from '../lib/set.mjs';
import { addressProblems } from '../lib/glance.mjs';
import { dailyByGame, readLog } from '../lib/playerlog.mjs';

const [action = 'check', weekArg] = process.argv.slice(2);
const week = weekArg || mondayOf(new Date().toISOString().slice(0, 10));
const draftFile = join(ROOT, 'sets', 'drafts', `${week}.json`);
if (!existsSync(draftFile)) { console.error(`No draft at sets/drafts/${week}.json`); process.exit(1); }

const model = loadModel();
if (!model) { console.error('No fitted model yet. Run: npm run model'); process.exit(1); }
const allPulls = pulls();
// Our own daily player log goes in as one more pull, so the popularity check can read a game's last month.
const logged = dailyByGame(readLog(join(ROOT, 'data', 'players-log')));
if (logged.size) allPulls.push({ day: new Date().toISOString().slice(0, 10), file: 'players-log', daily: Object.fromEntries(logged) });
const ledger = buildLedger();
const draft = JSON.parse(readFileSync(draftFile, 'utf8'));
// Measured thumbnails (tools/thumb-stats.py): figures only, used by a gallery section when one is in the set.
const readIf = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null);
const thumbs = { stats: readIf(join(ROOT, 'data', 'thumbs', 'stats.json')), local: readIf(join(ROOT, 'data', 'thumbs', 'local.json')) || {} };
// The newest radar read (tools/radar.mjs): the watchlist channels' recent titles, for each idea's connections.
const radarDir = join(ROOT, 'data', 'radar');
const radarFile = existsSync(radarDir) ? readdirSync(radarDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1) : null;
const radar = radarFile ? readIf(join(radarDir, radarFile)) : null;
const { set, problems } = compileSet(draft, { ledger, model, pulls: allPulls, thumbs, radar });

const setsDir = join(ROOT, 'sets');
const earlier = readdirSync(setsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f) && f.slice(0, 10) < week).map((f) => JSON.parse(readFileSync(join(setsDir, f), 'utf8')));
// What is already on his channels: every title in the newest upload pulls and the last 12 months of the main channel.
const posted = [];
const newest = new Map();
for (const p of allPulls) if (/-uploads\.json$/.test(p.file)) newest.set(p.file, p);
for (const p of newest.values()) for (const t of p.all_titles || p.videos || []) posted.push({ title: t.title, channel: p.what?.replace(/ uploads$/, '') || 'his channel' });
for (const [, rows] of ledger) for (const r of rows) if (r.from === 'channel study') posted.push({ title: r.title, channel: 'SSundee' });

problems.push(...checkSet(set, { ledger, earlier, posted }));
// ViewStats first: an idea citing fewer than two sweep outliers carries the flag, and only then (read on the draft).
problems.push(...viewstatsProblems(draft, ledger));
problems.push(...gtaProblems(draft, ledger));
// An id the build would refuse (it is a folder in a summary page's address) is named here, before
// the set is written, so an unattended run does not publish a set file and then fail to build it.
problems.push(...addressProblems(set));

for (const s of set.sections) {
  if (s.kind === 'gallery') {
    console.log(`\n${s.name}: ${s.picks.length} picks from ${s.searches.filter((q) => q.url).length} searches`);
    for (const t of s.takeaways) console.log(`  takeaway ${t.count != null ? `${t.count} of ${t.of}`.padEnd(9) : '-'.padEnd(9)} ${t.title}`);
    for (const p of s.picks) console.log(`    ${p.video.video_id} ${String(p.video.views).padStart(9)} views ${(p.score ? `${p.score.multiple}x ${p.score.by === 'viewstats' ? 'ViewStats' : /^his/.test(p.score.against) ? 'his normal' : 'channel normal'}` : 'no multiple').padEnd(22)} ${(p.age || '').padEnd(14)} [${p.traits.join(',')}] ${p.video.channel}: ${p.video.title.slice(0, 50)}`);
    continue;
  }
  if (s.kind === 'shorts') {
    console.log(`\n${s.name}: ${s.shorts.length} Shorts ideas, from ${s.sources.listed} listed Shorts on ${s.sources.questions} questions (${s.sources.exact} exact reads)`);
    for (const i of s.shorts) console.log(`  ${i.priority === 'first' ? '*' : ' '} ${String(i.id).padEnd(22)} ${String(i.big?.value || '-').padStart(7)}  ${(i.ladder || []).map((r) => r.n).join(' > ').padEnd(22)} ${i.title}`);
    for (const r of s.angles?.rows || []) console.log(`    angle ${String(r.past_1m).padStart(3)} past 1M of ${String(r.listed).padStart(3)} listed   ${r.label}`);
    continue;
  }
  console.log(`\n${s.name}: ${s.ideas.length} ideas`);
  for (const i of s.ideas) {
    const e = i.estimate;
    const mk = e?.market && e.market.videos ? `${e.market.multiple}x on ${e.market.videos} videos/${e.market.channels} ch` : 'none';
    const est = e ? `expect ${e.multiple}x (${e.lo}-${e.hi}), ${Math.round(e.chance_above * 100)}% above normal, info ${e.information} | ${e.his.videos ? `his record alone ${e.his.multiple}x (${e.his.videos} videos)` : 'nothing like it on his channel yet'} | market ${mk}${e.market_used ? ' (used)' : ''}` : 'no estimate';
    const h = i.history ? ` | history ${i.history.multiplier}x` : '';
    const l = i.lead?.strength ? ` | lead beats ${i.lead.strength.percentile}%` : '';
    console.log(`  ${i.priority === 'first' ? '*' : ' '} ${i.evidence.level.padEnd(8)} ${i.id.padEnd(20)} ${est}${h}${l}`);
    // How viral the topic is: what a video on it gets against its own channel's normal, and the views the wave has drawn.
    const vr = i.virality;
    if (vr) console.log(`      virality ${vr.level.toUpperCase()}: ${vr.lift.lift != null ? `${vr.lift.lift}x their channels' normal (${vr.lift.lo}-${vr.lift.hi}) on ${vr.lift.n} videos/${vr.lift.channels} ch, ${Math.round(vr.lift.share_above * 100)}% above normal` : `too few measured (${vr.lift.n} videos)`} | ${vr.breakouts.videos} at ${vr.breakouts.at}x+ | not found by search: ${vr.open.lift != null ? `${vr.open.lift}x (${vr.open.lo}-${vr.open.hi}) on ${vr.open.n}` : `too few (${vr.open.n})`} | 30 days ${vr.reach?.views30 ?? '-'} views, before ${vr.reach?.views_prev30 ?? '-'}, ${vr.reach?.million30 ?? 0} past 1M`);
    // Is the game still popular: the share of players and of the audience that is left, and what it did to the estimate.
    const pop = i.popularity;
    if (pop && (pop.share != null || pop.players?.now)) {
      const one = (r, name) => (r?.enough ? `${name} ${Math.round(r.share * 100)}% (${r.basis === 'his-window' ? 'of when he posted' : 'of its best'})` : null);
      console.log(`      popularity ${[one(pop.players, 'players'), one(pop.audience, 'new-video views')].filter(Boolean).join(', ') || 'one reading, nothing to set it against'}${pop.fall?.share != null ? ` | off its best: ${Math.round(pop.fall.share * 100)}%` : ''}${pop.direction?.players != null ? ` | players ${pop.direction.players > 0 ? '+' : ''}${Math.round(pop.direction.players * 100)}% in 30 days` : pop.direction?.audience != null ? ` | new-video views ${pop.direction.audience > 0 ? '+' : ''}${Math.round(pop.direction.audience * 100)}% on the month before` : ''}${pop.faded ? ' FADED' : pop.past_peak ? ' PAST ITS PEAK, STILL BIG' : pop.cooling ? ' cooling' : ''}${e?.faded ? ` | his record in full ${e.faded.before.multiple}x, left out ${e.faded.without.multiple}x, averaged at ${pop.discount} on the first -> ${e.multiple}x` : ''}`);
    }
    for (const row of i.backing || []) {
      const one = (t, unit) => (!t ? '-' : t.enough ? `${t.lift}x (${t.lo}-${t.hi}, p ${t.p}, n ${t.n}${t.channels ? `/${t.channels}ch` : ''})` : `n ${t.n}${unit}`);
      console.log(`      ${row.topic ? 'topic' : 'hook '} ${row.label.padEnd(38)} his ${one(row.his, '').padEnd(34)} others ${one(row.theirs, '')}${row.found ? `   found-by-search ${one(row.found, '')}` : ''}`);
    }
  }
}
// Twenty a section is the target, not a gate: a run whose sources are exhausted still publishes.
const short = shortSections(set);
if (short.length) {
  console.log(`\n${short.length} warning${short.length === 1 ? '' : 's'} (a section short of twenty ideas):`);
  for (const w of short) console.log(`  - ${w}`);
}
if (problems.length) {
  console.log(`\n${problems.length} problem${problems.length === 1 ? '' : 's'}:`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
console.log('\nNo problems.');
if (action !== 'publish') process.exit(0);

// A past week is the record of what was said at the time. It is never rewritten by accident.
const thisWeek = mondayOf(new Date().toISOString().slice(0, 10));
if (week < thisWeek && existsSync(join(setsDir, `${week}.json`)) && !process.argv.includes('--rewrite-past')) {
  console.error(`\nsets/${week}.json is a past week and is kept as it was published. To replace it anyway, add --rewrite-past.`);
  process.exit(1);
}

mkdirSync(setsDir, { recursive: true });
writeFileSync(join(setsDir, `${week}.json`), JSON.stringify(set, null, 1));
console.log(`Wrote sets/${week}.json`);
execFileSync(process.execPath, [join(ROOT, 'tools', 'build.mjs')], { stdio: 'inherit' });

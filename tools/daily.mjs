// The daily report, from a hand-written draft (reports/drafts/<day>.json).
//
//   node tools/daily.mjs candidates <day>   what was left out, then the kept rows grouped by how many channels share a title word
//   node tools/daily.mjs searches <day>     writes reports/drafts/<day>.search.json for: node tools/pull-search.mjs --only daily --extra <that file>
//   node tools/daily.mjs check <day>        every problem with the draft, or "No problems."
//   node tools/daily.mjs publish <day>      refuses on any problem; writes reports/<day>.json and
//                                           research_notes/Daily <day>/excluded.json, then runs the build
//   node tools/daily.mjs replay             the gates over the sweeps of 2 and 14 Dec 2026, one line per named subject
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { compileReport, loadContext, searchList } from '../lib/daily/compile.mjs';
import { rowIndex } from '../lib/daily/sweeps.mjs';
import { BEAT } from '../lib/daily/rules.mjs';
import { excluded, excludedList } from '../lib/daily/exclude.mjs';
import { gateItem, proofOf, risingOrOutside } from '../lib/daily/gates.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const draftsDir = join(root, 'reports', 'drafts');
const json = (o) => JSON.stringify(o, null, 1).replace(/\r/g, '') + '\n';

function readDraft(day) {
  const p = join(draftsDir, `${day}.json`);
  if (!existsSync(p)) throw new Error(`No draft at reports/drafts/${day}.json`);
  return JSON.parse(readFileSync(p, 'utf8'));
}

function runBuild() {
  execFileSync(process.execPath, [join(root, 'tools', 'build.mjs')], { stdio: 'inherit', cwd: root });
}

/** Compile and, only when there are no problems, write the report and the excluded list, then build. */
export function publish(draft, ctx, { reportsDir = join(root, 'reports'), notesDir = join(root, 'research_notes'), build = runBuild, log = console.log } = {}) {
  const { report, problems } = compileReport(draft, ctx);
  if (problems.length) {
    log(`Not published: ${problems.length} problem${problems.length === 1 ? '' : 's'}.`);
    for (const p of problems) log(`  ${p}`);
    return { ok: false, problems };
  }
  mkdirSync(reportsDir, { recursive: true });
  writeFileSync(join(reportsDir, `${report.day}.json`), json(report));
  const notes = join(notesDir, `Daily ${report.day}`);
  mkdirSync(notes, { recursive: true });
  writeFileSync(join(notes, 'excluded.json'), json(ctx.excluded || []));
  log(`Wrote reports/${report.day}.json and research_notes/Daily ${report.day}/excluded.json`);
  build();
  return { ok: true, report };
}

const STOP = new Set('a an the and or of in on to for with i we my me you your is it its this that at by from be are was vs new my all every get got how what who why when did do does not no can 1 2 3 roblox game games video part ep episode'.split(' '));
const CURLY = new RegExp('[' + String.fromCharCode(0x2018, 0x2019) + ']', 'g');
const termsOf = (title) => {
  const w = String(title || '').toLowerCase().replace(CURLY, "'").split(/[^a-z0-9']+/).filter((x) => x && !STOP.has(x));
  const out = new Set(w.filter((x) => x.length > 2));
  for (let i = 0; i + 1 < w.length; i += 1) out.add(`${w[i]} ${w[i + 1]}`);
  return out;
};

/** Kept rows grouped by a shared title word or pair, most channels beating their normal first. */
export function candidateGroups(rows, { min = 2, max = 40 } = {}) {
  const by = new Map();
  for (const r of rows) {
    if (!(Number(r.multipleNum) >= BEAT)) continue;
    for (const t of termsOf(r.title)) {
      if (!by.has(t)) by.set(t, []);
      by.get(t).push(r);
    }
  }
  const groups = [...by].map(([term, list]) => ({ term, rows: list, channels: new Set(list.map((r) => String(r.channel || '').toLowerCase())).size }))
    .filter((g) => g.channels >= min)
    .sort((a, b) => b.channels - a.channels || b.rows.length - a.rows.length || (a.term < b.term ? -1 : 1));
  return groups.slice(0, max);
}

const rowLine = (r) => `      ${r.id}  ${String(r.multipleNum).padStart(5)}x  ${r.posted || '?'}  ${r.channel}: ${r.title}`;

/**
 * What day:candidates prints, from ctx.fresh ({ runs, long, short }): what the filter left out for
 * every section, the music rows it keeps for trends only (listed on their own), then the kept rows grouped.
 */
export function candidateLines(ctx) {
  const lines = [];
  const all = [...ctx.fresh.long, ...ctx.fresh.short];
  const left = excludedList(all, { section: 'trends' });
  const music = excludedList(all).filter((e) => e.why === 'music');
  const why = {};
  for (const e of left) why[e.why] = (why[e.why] || 0) + 1;
  lines.push(`Sweeps of ${ctx.day}: ${ctx.fresh.runs.join(', ') || 'none'}`);
  lines.push(`Left out: ${left.length}${Object.keys(why).length ? ' (' + Object.entries(why).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') + ')' : ''}`);
  const byId = new Map(all.map((r) => [r.id, r]));
  lines.push(`Kept for trends only (music): ${music.length}`);
  for (const m of music) lines.push(rowLine(byId.get(m.id) || m));
  const out = new Set([...left, ...music].map((e) => e.id));
  for (const [kind, rows] of [['Long videos', ctx.fresh.long], ['Shorts', ctx.fresh.short]]) {
    const kept = [...rowIndex(rows).values()].filter((r) => !out.has(r.id));
    lines.push(``, `${kind}: ${kept.length} kept`);
    for (const g of candidateGroups(kept)) {
      lines.push(`  ${String(g.channels).padStart(2)} channels  "${g.term}"`);
      for (const r of g.rows.sort((a, b) => b.multipleNum - a.multipleNum).slice(0, 6)) lines.push(rowLine(r));
    }
  }
  return lines;
}

function candidates(day) {
  for (const l of candidateLines(loadContext(day))) console.log(l);
}

function check(day) {
  const draft = readDraft(day);
  const ctx = loadContext(day);
  const { problems, notes } = compileReport(draft, ctx);
  for (const w of ctx.warnings || []) console.log(`Warning: ${w}`);
  for (const n of notes) console.log(`Note: ${n}`);
  if (!problems.length) { console.log('No problems.'); return 0; }
  for (const p of problems) console.log(p);
  return 1;
}

function searches(day) {
  const list = searchList(readDraft(day));
  const p = join(draftsDir, `${day}.search.json`);
  writeFileSync(p, json(list));
  console.log(`Wrote reports/drafts/${day}.search.json (${list.length} queries). Next: node tools/pull-search.mjs --only daily --extra reports/drafts/${day}.search.json`);
}

// ---- replay: the acceptance run over real sweeps ----------------------------------------------
export const REPLAY_DAY = '2026-12-14';
export const REPLAY_RUNS = ['2026-12-02', '2026-12-02-ssundee', '2026-12-14-ssundee', '2026-12-14-month', '2026-12-14-topics'];
// Each subject: the section it would sit in, what it would ask of us, and the title words that name it.
export const REPLAY_SUBJECTS = [
  { subject: 'DONT SLIP', section: 'roblox', action: 'play', match: /\bdon.?t slip\b/i },
  { subject: 'Jupiter Incident', section: 'trends', action: 'build', match: /jupiter\b.*\bincident|incident\b.*\bjupiter|2011\s*jupiter|jupiter\s*2011/i },
  { subject: 'Untangle the Internet', section: 'games', action: 'play', match: /\buntangle the internet\b/i },
  { subject: 'Meccha Chameleon', section: 'games', action: 'play', match: /\bmeccha chameleon\b/i },
  { subject: 'Mario Kart World', section: 'games', action: 'play', match: /\bmario kart world\b/i },
  { subject: 'Bee Swarm Simulator', section: 'roblox', action: 'play', match: /\bbee swarm\b/i },
  { subject: 'Bloons TD 6', section: 'games', action: 'play', match: /\bbloons td ?6\b|\bbtd ?6\b/i },
  { subject: 'mobile ad puzzle', section: 'games', action: 'play', match: /\bmobile ads?\b|\bpull the pin\b|\bsave the dog\b/i },
  // Two kinds the filter must remove: an official publisher trailer, and GTA how-to guides.
  { subject: 'Ananta (publisher trailer)', section: 'games', action: 'play', match: /\bananta\b/i },
  { subject: 'GTA 6 guides', section: 'games', action: 'play', match: /\bgta ?6\b.*\b(guide|how to)\b|\b(guide|how to)\b.*\bgta ?6\b/i },
];
const sameName = (a, b) => String(a || '').toLowerCase().replace(/[^a-z0-9]/g, '') === String(b || '').toLowerCase().replace(/[^a-z0-9]/g, '');

// The game's Roblox place or Steam app, looked up by name in our pulls (none when we never pulled it).
function replayGame(subject, ctx) {
  const game = { name: subject };
  const chart = ((ctx.charts && ctx.charts.games) || []).find((g) => sameName(g.name, subject));
  if (chart) game.roblox = chart.place;
  for (const h of [...(ctx.history || [])].reverse()) {
    const e = ((h.players && h.players.games) || []).find((g) => sameName(g.name, subject));
    if (!e) continue;
    if (e.kind === 'steam' && game.steam == null) game.steam = e.id;
    if (e.kind === 'roblox' && game.roblox == null) game.roblox = e.id;
  }
  return game;
}

/**
 * The gates over the replay sweeps: for each named subject, an item whose proof is every row naming it
 * (rows the exclusion filter removes are left out, and listed). Rising is judged on the day's own sweeps.
 * Returns [{ subject, section, channels, rising, ok, reasons, counted, left }].
 */
export function replay({ day = REPLAY_DAY, runs = REPLAY_RUNS, subjects = REPLAY_SUBJECTS } = {}) {
  const ctx = loadContext(day, { sweepDays: 30 });
  const keep = new Set(runs);
  const inRuns = (m) => new Map([...m].filter(([, r]) => keep.has(r.run)));
  const index = inRuns(ctx.index);
  const freshIndex = inRuns(ctx.freshIndex);
  const gctx = { ...ctx, index, freshIndex };
  return subjects.map((s) => {
    const named = [...index.values()].filter((r) => s.match.test(String(r.title || '')));
    const counted = named.filter((r) => !excluded(r, { section: s.section }));
    const left = named.filter((r) => excluded(r, { section: s.section }));
    const item = { id: s.subject.toLowerCase().replace(/[^a-z0-9]+/g, '-'), section: s.section, subject: s.subject, headline: s.subject, action: s.action, proof: counted.map((r) => r.id), pitches: [] };
    if (s.section === 'roblox' || s.section === 'games') item.game = replayGame(s.subject, ctx);
    const at = `${s.section} / ${item.id}: `;
    const reasons = gateItem(item, gctx).map((p) => (p.startsWith(at) ? p.slice(at.length) : p));
    const fresh = proofOf(item.proof, freshIndex).rows;
    return {
      subject: s.subject, section: s.section, game: item.game || null,
      channels: proofOf(item.proof, index).channels,
      rising: risingOrOutside(item, fresh, day, s.section === 'shorts' ? 'short' : 'long'),
      ok: reasons.length === 0, reasons, counted, left,
    };
  });
}

/** One line per subject: section, channels at 2x or more, rising or not, verdict. */
export function replayLines(results) {
  const w = Math.max(...results.map((r) => r.subject.length));
  return results.map((r) => `${r.subject.padEnd(w)}  ${r.section.padEnd(6)}  ${String(r.channels).padStart(2)} ${(r.channels === 1 ? 'channel' : 'channels').padEnd(8)} at 2x+  ${(r.rising ? 'rising' : 'not rising').padEnd(10)}  ${r.ok ? 'passes' : 'fails: ' + r.reasons.join('; ')}`);
}

function printReplay() {
  const results = replay();
  console.log(`Replay over ${REPLAY_RUNS.join(', ')}; rising judged on the ${REPLAY_DAY} sweeps only.`);
  for (const l of replayLines(results)) console.log(l);
  const left = results.flatMap((r) => r.left.map((x) => `${r.subject}: ${x.id} (${excluded(x, { section: r.section })}) ${x.title}`));
  if (left.length) { console.log(`\nLeft out by the exclusion filter (${left.length}):`); for (const l of left) console.log(`  ${l}`); }
  return 0;
}

async function main() {
  const [cmd, day] = process.argv.slice(2);
  const needDay = ['candidates', 'check', 'publish', 'searches'];
  if (needDay.includes(cmd) && !/^\d{4}-\d{2}-\d{2}$/.test(day || '')) { console.error(`Usage: node tools/daily.mjs ${cmd} <YYYY-MM-DD>`); return 2; }
  if (cmd === 'candidates') { candidates(day); return 0; }
  if (cmd === 'check') return check(day);
  if (cmd === 'searches') { searches(day); return 0; }
  if (cmd === 'publish') return publish(readDraft(day), loadContext(day)).ok ? 0 : 1;
  if (cmd === 'replay') return printReplay();
  console.error('Usage: node tools/daily.mjs candidates|searches|check|publish <day> | replay');
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((code) => { process.exitCode = code; }, (e) => { console.error(e.message); process.exitCode = 1; });
}

// The riser list: Roblox chart games nobody has looked at for the main channel's page, each with the
// reason it is worth a look now. Read before SSundee ideas are written.
//
//   node tools/risers.mjs [YYYY-MM-DD]      (a day: the list as it stood on that day's chart read)
//
// It asks nobody anything. It reads what is already saved:
//   - every saved chart read (tools/pull-roblox-charts.mjs, which the daily IdeaLab-PlayerLog task runs)
//   - the newest draft: games in the set, and games dropped from it
//   - his titles (the catalogue read and both channels' upload lists)
//   - config/passed-games.json: games already looked at and turned down, kept off the list for 30 days
//   - the market panel (data/model/<day>/scan-residuals.json): who has posted the game lately
//   - the Idea Lab's saved list of Roblox games (read only): how many a server holds, for chart
//     reads made before the pull kept that itself
//
// A game is listed when it is open (no title of his, not in the set, not passed), Roblox labels it
// minimal or mild, a server holds four or more where that is known, and at least one of these holds:
// new to the saved charts; up 25 points more than the chart itself with 5,000 playing; over 10,000,
// 25,000 or 50,000 on the last two reads and under it before, the chart's own rise taken out; 60 days
// old or less with 10,000 playing; its name gained an update tag.
//
// The list finds candidates; it does not judge them. Names are matched loosely, so read each row.
// Output: data/radar/<chart day>-risers.json and a short printed list.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, pulls, sourceDir } from '../lib/ledger.mjs';
import { hisTitles, laneBook, laneStatus } from '../lib/lane.mjs';
import { risers, withServerSizes, MIN_SERVER } from '../lib/risers.mjs';

const asOf = process.argv.slice(2).find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)) || null;
const readIf = (file) => { try { return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null; } catch { return null; } };
const all = pulls();

const reads = all.filter((p) => p.file === 'roblox-charts.json' && (!asOf || p.day <= asOf)).sort((a, b) => a.day.localeCompare(b.day)).map((p) => ({ day: p.day, games: p.games || [] }));
// Reads made before the pull kept server sizes get them from the Idea Lab's saved list of Roblox games (read only).
const sizeList = readIf(join(sourceDir('ideaLab'), 'data', 'datasets', 'roblox_games.json'));
const sized = reads.length ? withServerSizes(reads.at(-1).games, sizeList?.rows) : { filled: 0 };
if (sized.filled) reads[reads.length - 1] = { ...reads.at(-1), games: sized.games };
const draftsDir = join(ROOT, 'sets', 'drafts');
const week = readdirSync(draftsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)?.slice(0, 10) || null;
const draft = week ? readIf(join(draftsDir, `${week}.json`)) : null;
const passedFile = join(ROOT, 'config', 'passed-games.json');
const passed = readIf(passedFile)?.games || [];
const today = reads.at(-1)?.day || new Date().toISOString().slice(0, 10);
const book = laneBook({ draft, titles: hisTitles(all), passed, today });
const modelDir = join(ROOT, 'data', 'model');
const modelDay = existsSync(modelDir) ? readdirSync(modelDir).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && existsSync(join(modelDir, d, 'scan-residuals.json'))).sort().at(-1) : null;
const panel = modelDay ? readIf(join(modelDir, modelDay, 'scan-residuals.json')) : null;

const out = risers({ reads, status: (game) => laneStatus(game, book), panel });
if (!out.day) { console.log(out.notes.join('\n')); process.exit(0); }
if (!panel) out.notes.push('No market panel is saved, so no row says who has posted the game (node tools/fit-model.mjs).');
const unsized = reads.at(-1).games.filter((g) => g.max_players == null).length;
if (sized.filled) out.notes.push(`This chart read does not say how many a server holds, so ${sized.filled} games took that from the Idea Lab's saved list of Roblox games (${sizeList.as_of || 'no date'}). Reads made after 4 Dec 2026 carry it themselves.`);
if (unsized) out.notes.push(`${unsized} of the ${reads.at(-1).games.length} games have no server size on record, so none of those was left out for being single-player: check the row's page.`);
if (out.small.length) out.notes.push(`Left out because a server holds fewer than ${MIN_SERVER} (playing, server size): ${out.small.map((g) => `${g.name.slice(0, 40)} (${Math.round(g.playing).toLocaleString('en-US')}, ${g.max_players})`).join('; ')}. A game here can still be a video if each friend plays alone and the scores are compared: overrule by hand.`);

const dir = join(ROOT, 'data', 'radar');
mkdirSync(dir, { recursive: true });
const file = `${out.day}-risers.json`;
writeFileSync(join(dir, file), JSON.stringify({
  what: 'Roblox chart games nobody has looked at for the main channel\'s page, each with why it is worth a look now. A working list for whoever writes the set: nothing here is checked for fit, and none of it is shown on the site.',
  read_at: out.day, against: out.before, saved_reads: reads.length, week, panel: modelDay,
  tide: out.tide, counts: out.counts, notes: out.notes, small_server: out.small, rows: out.rows,
}, null, 1));

const n = (x) => Math.round(x).toLocaleString('en-US');
const signed = (x) => `${x >= 0 ? '+' : '-'}${Math.round(Math.abs(x) * 100)}%`;
const c = out.counts;
console.log(`Riser list for the SSundee page: the chart read of ${out.day}${out.before ? ` against ${out.before}` : ''} (${reads.length} saved reads).`);
if (out.tide) console.log(`The chart itself moved ${signed(out.tide.change)} in a day (the middle of ${out.tide.games} games on both reads). "Up" below means up by more than that.`);
console.log(`${c.on_chart} games on the chart: ${c.posted} he has a title on, ${c.in_the_set} in the set, ${c.passed} passed, ${c.label} labelled past mild${c.small_server ? `, ${c.small_server} with servers under four` : ''}${c.theme ? `, ${c.theme} on a theme we do not build on` : ''}. Open: ${c.open}. Worth a look: ${c.flagged}.`);
let group = null;
for (const r of out.rows.slice(0, 40)) {
  if (r.rules.length !== group) { group = r.rules.length; console.log(`\n${group} ${group === 1 ? 'reason' : 'reasons'}`); }
  const move = r.change == null ? 'new' : signed(r.change);
  console.log(`  ${n(r.playing).padStart(8)} playing  ${move.padStart(5)}  ${String(r.age_days ?? '?').padStart(4)} days old  ${r.name.slice(0, 56)}`);
  console.log(`      ${r.why.join('; ')}`);
  if (r.videos?.videos) console.log(`      videos: ${r.videos.videos} on ${r.videos.channels} ${r.videos.channels === 1 ? 'channel' : 'channels'} in 30 days, middle one at ${r.videos.lift}x its channel's normal; biggest: ${r.videos.best.channel}, "${r.videos.best.title.slice(0, 60)}" (${n(r.videos.best.views)} views)`);
  if (r.videos?.loose) console.log(`      maybe: ${r.videos.loose} more ${r.videos.loose === 1 ? 'title has' : 'titles have'} the word "${r.key}" without saying Roblox; biggest: ${r.videos.maybe.channel}, "${r.videos.maybe.title.slice(0, 60)}" (${n(r.videos.maybe.views)} views)`);
  if (r.note) console.log(`      check: ${r.note}`);
  console.log(`      ${r.page}`);
}
if (out.rows.length > 40) console.log(`\n... and ${out.rows.length - 40} more in the file.`);
for (const note of out.notes) console.log(`\nNote: ${note}`);
console.log(`\nSaved to data/radar/${file}. When a game here is looked at and turned down, add it to config/passed-games.json (name, place, day, why) and it stays off the list for 30 days.`);

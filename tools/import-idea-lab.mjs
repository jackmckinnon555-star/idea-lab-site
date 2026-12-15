// The Idea Lab's saved lists, read as leads for the main channel's page.
//
//   node tools/import-idea-lab.mjs
//
// It asks nobody anything and writes nothing into the Idea Lab's folder. It reads four files there:
//   - data/datasets/outside_games.json    games outside Roblox, kept by hand
//   - data/ideas.json                     banked pitches
//   - data/signals.json                   what its daily job noticed (new and rising Roblox games, other channels' outliers)
//   - data/datasets/roblox_formats.json   Roblox formats and the stage each is at
// and marks every row with where its game stands for this site: a title of his, in the set, turned
// down (the draft's dropped lists and config/passed-games.json), or open.
//
// Left out: pitches for All Out and for Shorts (other pages), pitches on games that are not built
// (not a video for today), stories, games marked unsuitable, labels past mild, themes we do not build on.
//
// Leads only. Nothing here is checked for fit, for being playable today or for still being alive:
// each list says how old it is. Names are matched loosely, so read each row.
// Output: data/radar/<today>-idea-lab.json and a short printed list.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, pulls, sourceDir } from '../lib/ledger.mjs';
import { hisTitles, laneBook, laneStatus } from '../lib/lane.mjs';
import { ideaLabLeads, daysOld, STALE_DAYS } from '../lib/idealab.mjs';

const today = new Date().toISOString().slice(0, 10);
const readIf = (file) => { try { return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null; } catch { return null; } };
const lab = join(sourceDir('ideaLab'), 'data');
const files = {
  outside: join(lab, 'datasets', 'outside_games.json'),
  ideas: join(lab, 'ideas.json'),
  signals: join(lab, 'signals.json'),
  formats: join(lab, 'datasets', 'roblox_formats.json'),
};
const outside = readIf(files.outside);
const ideas = readIf(files.ideas) || [];
const signals = readIf(files.signals) || [];
const formats = readIf(files.formats);
const missing = Object.entries({ outside, ideas: ideas.length ? ideas : null, signals: signals.length ? signals : null, formats }).filter(([, v]) => !v).map(([k]) => files[k]);

const draftsDir = join(ROOT, 'sets', 'drafts');
const week = readdirSync(draftsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)?.slice(0, 10) || null;
const draft = week ? readIf(join(draftsDir, `${week}.json`)) : null;
const passed = readIf(join(ROOT, 'config', 'passed-games.json'))?.games || [];
const book = laneBook({ draft, titles: hisTitles(pulls()), passed, today });

const out = ideaLabLeads({ outside, ideas, signals, formats, status: (game) => laneStatus(game, book) });
const age = Object.fromEntries(Object.entries(out.as_of).map(([k, day]) => [k, daysOld(day, today)]));
const stale = Object.entries(age).filter(([, d]) => d != null && d > STALE_DAYS).map(([k]) => k);

const dir = join(ROOT, 'data', 'radar');
mkdirSync(dir, { recursive: true });
const file = `${today}-idea-lab.json`;
writeFileSync(join(dir, file), JSON.stringify({
  what: "The Idea Lab's saved lists, each row marked with where its game stands for the main channel's page. A working list for whoever writes the set: nothing here is checked for fit or for being playable today, and none of it is shown on the site.",
  read_at: today, week, as_of: out.as_of, days_old: age, stale, missing, counts: out.counts,
  games: out.games, pitches: out.pitches, signals: out.signals, outliers: out.outliers, falling: out.falling, formats: out.formats,
}, null, 1));

const n = (x) => Math.round(x).toLocaleString('en-US');
const old = (k) => (out.as_of[k] ? `${out.as_of[k]} (${age[k]} ${age[k] === 1 ? 'day' : 'days'} old${stale.includes(k) ? ', STALE' : ''})` : 'no date');
const cut = (s, len) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > len ? `${t.slice(0, len - 1)}…` : t; };
const rest = (c, keys) => keys.filter(([k]) => c[k]).map(([k, label]) => `${c[k]} ${label}`).join(', ');

console.log(`Idea Lab leads for the SSundee page, read ${today} from saved lists (nothing was asked of anyone).`);
for (const f of missing) console.log(`Missing or unreadable: ${f}`);

const g = out.counts.games;
console.log(`\nGames outside Roblox, list of ${old('games')}: ${g.open} open. Not listed below: ${rest(g, [['posted', 'he has a title on'], ['in_the_set', 'in the set'], ['passed', 'passed'], ['not_one_game', 'not one game'], ['unsuitable', 'marked unsuitable'], ['theme', 'on a theme we do not build on']]) || 'none'}.`);
for (const r of out.games.filter((x) => x.status === 'open')) {
  console.log(`  [${r.fit || '?'}${r.family === 'with care' ? ', with care' : ''}] ${r.name}  (${[r.platforms, r.released, r.players && `${r.players} players`].filter(Boolean).join('; ')})`);
  if (r.what_you_do) console.log(`      ${cut(r.what_you_do, 150)}`);
  if (r.evidence) console.log(`      seen: ${cut(r.evidence, 150)}`);
  if (r.sources[0]) console.log(`      ${r.sources[0]}`);
}
const lists = out.games.filter((x) => x.status === 'not one game');
if (lists.length) console.log(`  Rows that name a kind of video, to check by hand: ${lists.map((x) => cut(x.name, 50)).join('; ')}`);
// A name match can be wrong, so the title that matched is shown: a lead hidden by a false match can be seen and put back.
const matched = (rows, nameOf) => rows.filter((x) => x.status === 'posted').map((x) => `${nameOf(x)} (${x.his?.best ? `"${cut(x.his.best.title, 48)}"` : cut(x.why, 48)})`).join('; ');
if (g.posted) console.log(`  He has a title on these, by name match: ${matched(out.games, (x) => x.name)}`);

const p = out.counts.pitches;
console.log(`\nBanked pitches on games that exist, newest written ${old('pitches')}: ${p.open} open. Not listed below: ${rest(p, [['posted', 'on a game he has a title on'], ['in_the_set', 'on a game in the set'], ['passed', 'on a passed game'], ['not_one_game', 'not one game'], ['not_built', 'for games not built yet'], ['story', 'stories'], ['theme', 'on a theme we do not build on'], ['not_this_page', 'for All Out or Shorts']]) || 'none'}.`);
for (const r of out.pitches.filter((x) => x.status === 'open')) {
  console.log(`  ${r.game} (${r.platform || '?'}${r.format ? `, ${r.format}` : ''}): ${cut(r.name, 90)}`);
  if (r.pitch) console.log(`      ${cut(r.pitch, 170)}`);
  if (r.check) console.log(`      check: ${r.check}`);
  if (r.url) console.log(`      ${r.url}`);
}
if (p.posted) console.log(`  He has a title on these, by name match: ${matched(out.pitches, (x) => x.game)}`);

const s = out.counts.signals;
console.log(`\nNew and rising Roblox games the Idea Lab noticed, newest read ${old('signals')}: ${s.open} open. Not listed below: ${rest(s, [['posted', 'he has a title on'], ['in_the_set', 'in the set'], ['passed', 'passed'], ['label', 'labelled past mild'], ['theme', 'on a theme we do not build on'], ['falling', 'falling'], ['not_this_page', 'about All Out or his own channel']]) || 'none'}.`);
for (const r of out.signals.filter((x) => x.status === 'open')) {
  console.log(`  ${r.kind.padEnd(6)} ${cut(r.title, 56)}  (${r.subtitle || 'no numbers'}; read ${r.read_at || '?'})`);
  if (r.url) console.log(`      ${r.url}`);
}

console.log(`\nOther channels' outliers the Idea Lab noticed: ${out.outliers.length}.`);
for (const r of out.outliers) {
  console.log(`  ${r.multiple != null ? `${r.multiple}x` : '?'}  "${cut(r.title, 60)}"  game: ${r.game || 'none named'} (${r.status})`);
  if (r.subtitle) console.log(`      ${cut(r.subtitle, 150)}`);
  if (r.url) console.log(`      ${r.url}`);
}

console.log(`\nRoblox formats by stage, list of ${old('formats')}:`);
for (const stage of ['emerging', 'peaking', 'saturated', 'fading']) {
  const rows = out.formats.filter((f) => f.stage === stage);
  if (rows.length) console.log(`  ${stage.padEnd(9)} ${rows.map((f) => f.format).join('; ')}`);
}

if (stale.length) console.log(`\nNote: older than ${STALE_DAYS} days, so check before leaning on it: ${stale.join(', ')}.`);
console.log(`\nSaved to data/radar/${file} (${n(out.games.length + out.pitches.length + out.signals.length + out.outliers.length)} rows). When a game here is looked at and turned down, add it to config/passed-games.json (name, place, day, why).`);

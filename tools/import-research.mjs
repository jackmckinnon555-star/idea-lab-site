// Copy every research piece into this project's own archive (research/files/<id>/) and write research/index.json.
// The source folders are only ever read. Run again at any time: it adds what is new and refreshes what changed.
//
//   node tools/import-research.mjs
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { ROOT, sourceDir, dailyReports, outlierRuns, pulls } from '../lib/ledger.mjs';

const FILES = join(ROOT, 'research', 'files');
const slug = (s) => String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const stripLinks = (s) => String(s).replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
const firstSentence = (s) => { const t = stripLinks(s).trim(); const m = /^(.*?[.!?])(\s|$)/.exec(t); return (m ? m[1] : t).replace(/\.$/, ''); };

function resolveFrom(from) {
  const i = from.indexOf(':');
  return join(sourceDir(from.slice(0, i)), from.slice(i + 1));
}
function copyInto(id, src, name) {
  const dir = join(FILES, id);
  mkdirSync(dir, { recursive: true });
  const dest = join(dir, name);
  copyFileSync(src, dest);
  return { file: `${id}/${name}`, bytes: statSync(dest).size };
}

const index = [];
const missing = [];

// 1. The hand-kept list.
const { pieces } = JSON.parse(readFileSync(join(ROOT, 'research', 'pieces.json'), 'utf8'));
for (const piece of pieces) {
  const parts = [];
  for (const part of piece.parts) {
    const src = resolveFrom(part.from);
    if (!existsSync(src)) { missing.push(`${piece.id}: ${part.from}`); continue; }
    const ext = part.type === 'idea-bank' ? '.json' : extname(src).toLowerCase();
    parts.push({ label: part.label, type: part.type, ...copyInto(piece.id, src, `${slug(part.label)}${ext}`) });
  }
  if (parts.length) index.push({ id: piece.id, kind: piece.kind, date: piece.date, title: piece.title, finding: piece.finding, big: piece.big, parts });
}

// 2. Idea Lab daily reports, found automatically.
const pdfDir = join(sourceDir('reports'), 'Idea Lab');
const reportDir = join(sourceDir('ideaLab'), 'data', 'reports');
for (const rep of dailyReports()) {
  const id = `daily-${rep.id}`;
  const parts = [{ label: 'The report', type: 'daily', ...copyInto(id, join(reportDir, `${rep.id}.json`), 'report.json') }];
  const pdf = join(pdfDir, `Idea Lab trend report ${rep.id}.pdf`);
  if (existsSync(pdf)) parts.push({ label: 'As printed (PDF)', type: 'pdf', ...copyInto(id, pdf, 'report.pdf') });
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  index.push({
    id, kind: 'daily', date: rep.id,
    title: firstSentence(rep.summary),
    finding: [count(rep.ideas.length, 'idea', 'ideas'), count(rep.videos.length, 'trending video', 'trending videos'), count(rep.games.length, 'game', 'games'), count(rep.channels.length, 'channel', 'channels')].join(', ') + '.',
    big: rep.analysis?.pages_read ? { value: String(rep.analysis.pages_read), label: 'channel pages read' } : { value: String(rep.ideas.length), label: 'ideas' },
    parts,
  });
}

// 3. Outlier sweeps, found automatically, plus one copy of the page that shows them.
const otDir = sourceDir('outlierTrends');
for (const { run, day, rows, groups } of outlierRuns()) {
  const id = `outliers-${run}`;
  const parts = [];
  for (const f of ['rows.json', 'groups.json', 'slices.json']) {
    const src = join(otDir, 'data', run, f);
    if (existsSync(src)) parts.push({ label: f, type: 'outlier-data', ...copyInto(id, src, f) });
  }
  const n = (view) => groups?.[view]?.groups?.length ?? 0;
  const fits = n('ssundee') > 0;
  index.push({
    id, kind: 'sweep', date: day, run,
    title: fits ? 'Gaming this week, sorted by what fits SSundee' : 'Every niche: what is working on YouTube right now',
    finding: fits ? `${n('ssundee')} concepts that fit, in two lanes: main channel and SSundee Plus.` : `${n('all')} concepts across all niches, ${n('gaming')} in Gaming.`,
    big: { value: rows.length.toLocaleString('en-US'), label: 'videos read' },
    parts,
  });
}
for (const [dir, names] of [['site', ['index.html', 'app.js', 'style.css']], ['lib', readdirSync(join(otDir, 'lib')).filter((f) => f.endsWith('.mjs'))]]) {
  for (const f of names) if (existsSync(join(otDir, dir, f))) copyInto(`_outliers-app/${dir}`, join(otDir, dir, f), f);
}

// 4. Studies made from this project's own pulls (the newest pull of each kind).
const newest = new Map();
for (const p of pulls()) newest.set(p.file, p);
const pullPiece = (file, make) => { const p = newest.get(file); if (p) index.push({ ...make(p), parts: [{ label: 'The videos', type: 'uploads', file: `../../data/pulls/${p.day}/${p.file}`, bytes: 0 }] }); };
pullPiece('ssundee-plus-uploads.json', (p) => ({ id: 'ssundee-plus-uploads', kind: 'study', date: p.day, title: 'SSundee Plus so far', finding: 'Every video on the second channel, with views and dates.', big: { value: String(p.videos.length), label: 'uploads' } }));
pullPiece('ssundee-fortnite.json', (p) => ({ id: 'ssundee-fortnite-history', kind: 'study', date: p.day, title: "SSundee's Fortnite history", finding: 'Every Fortnite video on his channel with a view count, and which formats did best.', big: { value: String(p.videos.length), label: 'Fortnite videos' } }));

index.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.id.localeCompare(b.id)));
writeFileSync(join(ROOT, 'research', 'index.json'), JSON.stringify({ built_at: new Date().toISOString(), pieces: index }, null, 1));

console.log(`Research archive: ${index.length} pieces`);
for (const p of index) console.log(`  ${p.date}  ${p.kind.padEnd(6)} ${p.id}  (${p.parts.length} part${p.parts.length === 1 ? '' : 's'})`);
if (missing.length) { console.log('\nNot found, left out:'); for (const m of missing) console.log(`  ${m}`); }

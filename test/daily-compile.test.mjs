import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compileReport, faceWords, dayTitle, channelsSoFar, searchList, previousReport } from '../lib/daily/compile.mjs';
import { publish, candidateGroups } from '../tools/daily.mjs';
import { SECTIONS, EMPTY, LEGEND, FACE_WORDS } from '../lib/daily/rules.mjs';

const DAY = '2026-12-14';
const row = (id, channel, multipleNum, posted = '2026-12-13', title = 'Fun wall game wins') => ({ id, channel, multipleNum, posted, title, short: false, run: '2026-12-14-month' });
const idx = (...rows) => new Map(rows.map((r) => [r.id, r]));
const three = idx(row('a', 'one', 3.2), row('b', 'two', 2.5), row('c', 'three', 2));
const formats = [{ id: 'f', pattern: 'Last one on [hazard] wins', proof: [{ id: 'p1', source: 'https://www.youtube.com/watch?v=p1' }, { id: 'p2', source: 'https://www.youtube.com/watch?v=p2' }] }];
const item = (o = {}) => ({
  id: 'dont-slip', section: 'roblox', subject: 'Dont Slip', headline: 'Dont Slip is taking off', verdict: 'Video: he can play it today.',
  why: 'Three channels beat their normal on it this week.', action: 'play', search: ['dont slip roblox'],
  proof: ['a', 'b', 'c'], game: { roblox: 1, name: 'Dont Slip' },
  pitches: [{ audience: 'ssundee', title: 'Last one on the wall wins', line: 'Everyone climbs, the floor drops.', format: 'f' }], ...o,
});
const SEARCHED = [{ day: '2026-12-14', query: 'dont slip roblox', filter: 'month', url: 'https://www.youtube.com/results?search_query=dont+slip', read_at: '2026-12-14',
  // Five channels whose titles name the subject: a count at or above every fixture's beating channels.
  results: ['x', 'y', 'z', 'u', 'w'].map((c) => ({ video_id: 'v' + c, title: 'DONT SLIP but it is harder', channel: c, channel_id: 'UC' + c, age_lo: 2, age_hi: 3 })), shorts: [] }];
const ctxOf = (index, extra = {}) => ({
  index, day: DAY, prev: null, formats, searches: SEARCHED, excluded: [],
  notNew: [], notForUs: [], charts: { games: [{ universe: 1, name: 'Dont Slip', created: '2026-11-04' }] },
  players: { games: [] }, history: [], allout: { games: [] }, ...extra,
});
const draft = (...items) => ({ day: DAY, items });

test('dayTitle gives the right weekday from a UTC date', () => {
  assert.equal(dayTitle('2026-12-16'), 'Wed 16 Dec 2026');
  assert.equal(dayTitle('2026-12-14'), 'Mon 14 Dec 2026');
});

test('a clean draft compiles with no problems', () => {
  const { report, problems } = compileReport(draft(item()), ctxOf(three));
  assert.deepEqual(problems, []);
  assert.equal(report.day, DAY);
  assert.equal(report.title, 'Mon 14 Dec 2026');
  assert.equal(report.legend, LEGEND);
  assert.equal(report.headline, 'Dont Slip is taking off');
  const it = report.sections.find((s) => s.id === 'roblox').items[0];
  assert.equal(it.found, DAY);
  assert.equal(it.age, 1);
});

test('a draft with an unknown proof id gives a problem naming it', () => {
  const { problems } = compileReport(draft(item({ proof: ['a', 'b', 'c', 'zzTypo'] })), ctxOf(three));
  assert.ok(problems.some((p) => p.includes('zzTypo') && p.includes('dont-slip')), problems.join('\n'));
});

test('an item over 25 face words gives a problem', () => {
  const long = item({ verdict: 'Video: he can play it today and so can every other channel in the whole wide world right now, so be quick.' });
  assert.ok(faceWords(long) > FACE_WORDS);
  const { problems } = compileReport(draft(long), ctxOf(three));
  assert.ok(problems.some((p) => /face/.test(p) && p.includes('dont-slip')), problems.join('\n'));
});

test('four pitches for one audience give a problem', () => {
  const p = (t) => ({ audience: 'plus', title: t, line: 'One line.', format: 'f' });
  const a = item({ pitches: [p('Run up'), p('Hold on')], headline: 'Walls', verdict: 'Play it.' });
  const b = item({ id: 'b2', proof: ['a', 'b', 'c'], pitches: [p('Slide down'), p('Fall last')], headline: 'Walls two', verdict: 'Play it.' });
  const { problems } = compileReport(draft(a, b), ctxOf(three));
  assert.ok(problems.some((x) => /plus/.test(x) && /3/.test(x)), problems.join('\n'));
  const ok = compileReport(draft(a), ctxOf(three));
  assert.ok(!ok.problems.some((x) => /pitches for/.test(x)));
});

test('a draft with no items compiles to four empty sections with the EMPTY line', () => {
  const { report, problems } = compileReport(draft(), ctxOf(new Map()));
  assert.deepEqual(problems, []);
  assert.deepEqual(report.sections.map((s) => s.id), SECTIONS.map((s) => s.id));
  for (const s of report.sections) { assert.deepEqual(s.items, []); assert.equal(s.empty, EMPTY); }
  assert.equal(report.headline, EMPTY);
});

test('badge text reads "3.2x their normal"', () => {
  const { report } = compileReport(draft(item()), ctxOf(three));
  const rows = report.sections[0].items[0].proofRows;
  assert.equal(rows[0].badge, '3.2x their normal');
  assert.equal(rows[2].badge, '2.0x their normal');
  assert.equal(rows[0].url, 'https://www.youtube.com/watch?v=a');
  assert.equal(rows[0].thumbnail, 'https://i.ytimg.com/vi_webp/a/sddefault.webp');
  assert.equal(rows[0].posted, '2026-12-13');
});

test('channelsSoFar takes the newest month answer per query and counts distinct channels of the last 30 days, else the sweep', () => {
  const answer = (day, query, results, filter = 'month') => ({ day, query, filter, url: 'https://www.youtube.com/results?search_query=' + day + query.length, read_at: day, results, shorts: [] });
  const r = (ch, lo) => ({ video_id: 'v' + ch + lo, title: 'Dont Slip run', channel: ch, channel_id: 'UC' + ch, age_lo: lo, age_hi: lo + 1 });
  const searches = [
    answer('2026-12-10', 'dont slip roblox', [r('old', 1)]),
    answer('2026-12-13', 'dont slip roblox', [r('x', 1), r('x', 2), r('y', 3), r('z', 45)]),
    answer('2026-12-14', 'dont slip roblox', [r('yearonly', 1)], 'year'),
    answer('2026-12-11', 'dont slip obby', [r('w', 4)]),
  ];
  const got = channelsSoFar(item({ search: ['dont slip roblox', 'dont slip obby'] }), { searches, index: three });
  assert.equal(got.count, 3);
  assert.equal(got.label, 'have posted on it');
  assert.equal(got.url, searches[1].url);
  const none = channelsSoFar(item({ search: ['nothing asked'] }), { searches, index: three });
  assert.equal(none.count, 3);
  assert.equal(none.label, 'in the sweep');
});

test('searchList has the exact --extra shape, with its own kind "daily"', () => {
  const list = searchList(draft(item({ search: ['Dont Slip Roblox', 'dont slip obby'] })));
  assert.deepEqual(list, [
    { kind: 'daily', query: 'Dont Slip Roblox', filter: 'month', id: 'dont-slip' },
    { kind: 'daily', query: 'dont slip obby', filter: 'month', id: 'dont-slip' },
  ]);
});

test('an item with no search queries, or no answer for them, is a problem, and publish refuses it', () => {
  const noQ = compileReport(draft(item({ search: [] })), ctxOf(three));
  assert.ok(noQ.problems.some((p) => p.includes('dont-slip') && /search/.test(p)), noQ.problems.join('\n'));
  const noA = compileReport(draft(item({ search: ['never asked'] })), ctxOf(three));
  assert.ok(noA.problems.some((p) => p.includes('dont-slip') && /never asked/.test(p)), noA.problems.join('\n'));
  const dir = mkdtempSync(join(tmpdir(), 'daily-unsourced-'));
  const res = publish(draft(item({ search: ['never asked'] })), ctxOf(three), { reportsDir: dir, notesDir: dir, build: () => {}, log: () => {} });
  assert.equal(res.ok, false);
  assert.equal(existsSync(join(dir, DAY + '.json')), false);
});

test('rising is judged on the fresh index: proof only in a 4-day-old sweep fails, though posted recently', () => {
  const old = idx(row('a', 'one', 3.2, '2026-12-10'), row('b', 'two', 2.5, '2026-12-10'), row('c', 'three', 2, '2026-12-10'));
  const { report, problems } = compileReport(draft(item()), ctxOf(old, { freshIndex: new Map() }));
  assert.ok(problems.some((p) => p.includes('dont-slip') && /last 5 days/.test(p)), problems.join('\n'));
  assert.equal(report.sections[0].items[0].proofRows.length, 3);
});

test('a trends item with an outside source is flagged', () => {
  const trend = item({ id: 'jup', section: 'trends', game: undefined, proof: [], outside: [{ text: 'Searches up', url: 'https://trends.google.com/x', date: '2026-12-13' }] });
  const { report, problems } = compileReport(draft(trend), ctxOf(three));
  assert.deepEqual(problems, []);
  assert.equal(report.sections.find((s) => s.id === 'trends').items[0].flagged, true);
});

test('roblox cards are ordered by how many channels beat their normal', () => {
  const ix = idx(row('a', 'one', 3.2), row('b', 'two', 2.5), row('c', 'three', 2), row('d', 'four', 2.2), row('e', 'five', 4));
  const fewer = item({ id: 'fewer', headline: 'Fewer', proof: ['a', 'b', 'c'] });
  const more = item({ id: 'more', headline: 'More', proof: ['a', 'b', 'c', 'd', 'e'] });
  const { report, problems } = compileReport(draft(fewer, more), ctxOf(ix));
  assert.deepEqual(problems, []);
  assert.deepEqual(report.sections[0].items.map((x) => x.id), ['more', 'fewer']);
  assert.equal(report.headline, 'More');
});

test('the previous report is the newest one dated before the day', () => {
  const dir = mkdtempSync(join(tmpdir(), 'daily-prev-'));
  assert.equal(previousReport(DAY, dir), null);
  for (const d of ['2026-12-10', '2026-12-12', '2026-12-14', '2026-12-15']) writeFileSync(join(dir, `${d}.json`), JSON.stringify({ day: d, sections: [] }));
  assert.equal(previousReport(DAY, dir).day, '2026-12-12');
});

test('publish refuses on problems and writes nothing; a clean draft writes the report and the excluded list', () => {
  const dir = mkdtempSync(join(tmpdir(), 'daily-pub-'));
  let built = 0;
  const opts = { reportsDir: join(dir, 'reports'), notesDir: join(dir, 'notes'), build: () => { built += 1; }, log: () => {} };
  const bad = publish(draft(item({ proof: ['zzTypo'] })), ctxOf(three), opts);
  assert.equal(bad.ok, false);
  assert.equal(existsSync(join(dir, 'reports', `${DAY}.json`)), false);
  assert.equal(built, 0);
  const ex = [{ id: 'q', title: 'Big trailer', channel: 'x', why: 'trailer' }];
  const good = publish(draft(item()), ctxOf(three, { excluded: ex }), opts);
  assert.equal(good.ok, true);
  const saved = JSON.parse(readFileSync(join(dir, 'reports', `${DAY}.json`), 'utf8'));
  assert.equal(saved.headline, 'Dont Slip is taking off');
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'notes', `Daily ${DAY}`, 'excluded.json'), 'utf8')), ex);
  assert.equal(built, 1);
  assert.equal(readFileSync(join(dir, 'reports', `${DAY}.json`), 'utf8').includes('\r'), false);
});

test('candidates group kept rows by shared title words, most channels first, a channel counted once', () => {
  const rows = [row('a', 'one', 3, '2026-12-13', 'Dont Slip obby'), row('b', 'One', 3, '2026-12-13', 'Dont Slip again'), row('c', 'two', 2.5, '2026-12-13', 'dont slip run'), row('d', 'three', 1.5, '2026-12-13', 'dont slip low')];
  const g = candidateGroups(rows);
  const ds = g.find((x) => x.term === 'dont slip');
  assert.equal(ds.channels, 2);
  assert.equal(ds.rows.length, 3);
  assert.ok(!g.some((x) => x.channels < 2));
});

test('a search answer counts only when read within 3 days of the report day; only older answers are a problem', () => {
  const answer = (read) => [{ ...SEARCHED[0], day: read, read_at: read }];
  const fresh = compileReport(draft(item()), ctxOf(three, { searches: answer('2026-12-11') }));
  assert.ok(!fresh.problems.some((p) => /older than 3 days/.test(p)), fresh.problems.join('\n'));
  assert.equal(fresh.report.sections[0].items[0].channelsSoFar.label, 'have posted on it');
  const stale = compileReport(draft(item()), ctxOf(three, { searches: answer('2026-12-10') }));
  assert.ok(stale.problems.some((p) => p.includes('dont-slip') && p.includes('search answers are older than 3 days, re-run the daily searches')), stale.problems.join('\n'));
  // A fresh answer next to an old one is used, and is no problem.
  const both = compileReport(draft(item()), ctxOf(three, { searches: [...answer('2026-12-01'), ...answer('2026-12-14')] }));
  assert.ok(!both.problems.some((p) => /older than 3 days/.test(p)), both.problems.join('\n'));
  // channelsSoFar with a day ignores the stale answer.
  const got = channelsSoFar(item(), { searches: answer('2026-12-10'), index: three, day: DAY });
  assert.equal(got.label, 'in the sweep');
  assert.equal(got.stale, true);
});

test('an answer is dated by read_at first, for both freshness and the newest pick', () => {
  const r = (ch) => ({ video_id: 'v' + ch, title: 'Dont Slip run', channel: ch, channel_id: 'UC' + ch, age_lo: 1, age_hi: 2 });
  const a = { query: 'dont slip roblox', filter: 'month', url: 'https://www.youtube.com/results?search_query=a', day: '2026-12-14', read_at: '2026-12-12', results: [r('a')], shorts: [] };
  const b = { query: 'dont slip roblox', filter: 'month', url: 'https://www.youtube.com/results?search_query=b', day: '2026-12-13', read_at: '2026-12-13', results: [r('b'), r('c')], shorts: [] };
  const got = channelsSoFar(item(), { searches: [a, b], index: three, day: DAY });
  assert.equal(got.url, b.url);
  assert.equal(got.count, 2);
});

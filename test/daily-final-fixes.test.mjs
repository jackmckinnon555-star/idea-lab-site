// The final review's fix wave for the daily report (2026-12-14): date skew, "Already made", the
// channel count, corroboration, the All Out check, the format bank, music candidates and the minor fixes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compileReport, channelsSoFar, pullAsOf, loadSearches, loadUploads } from '../lib/daily/compile.mjs';
import { gateItem, notForUs, mentionsSubject } from '../lib/daily/gates.mjs';
import { checkPitch, loadFormats } from '../lib/daily/formats.mjs';
import { excludedList } from '../lib/daily/exclude.mjs';
import { candidateLines } from '../tools/daily.mjs';
import { reportPage } from '../lib/daily/render.mjs';
import { asofFor, setDailyMode } from '../lib/render.mjs';
import { SECTIONS, LEGEND, EMPTY } from '../lib/daily/rules.mjs';

// A one-card report in the shape compileReport gives.
const proofRow = (id, multiple) => ({ id, title: 'Video ' + id, channel: 'ch' + id, multiple, badge: multiple.toFixed(1) + 'x their normal',
  url: 'https://www.youtube.com/watch?v=' + id, thumbnail: 'https://i.ytimg.com/vi_webp/' + id + '/sddefault.webp', posted: '2026-12-13', run: '2026-12-14-month' });
function fixtureReport() {
  const card = { id: 'dont-slip', section: 'roblox', subject: 'Dont Slip', headline: 'Dont Slip is taking off', verdict: 'Video: he can play it today',
    why: 'Three channels beat their normal on it this week.', found: '2026-12-14', age: 1, flagged: false, beatingChannels: 2,
    pitches: [{ audience: 'ssundee', title: 'Last one on the wall wins', line: 'He plays it with friends.', format: 'f', formatPattern: 'Last one on [hazard] wins', formatProof: two }],
    proofRows: [proofRow('a', 3.2), proofRow('b', 2.4)],
    channelsSoFar: { count: 3, label: 'have posted on it', url: 'https://www.youtube.com/results?search_query=dont+slip', read_at: DAY } };
  return { day: DAY, title: 'Mon 14 Dec 2026', legend: LEGEND,
    sections: SECTIONS.map((s) => ({ id: s.id, title: s.title, items: s.id === 'roblox' ? [card] : [], empty: s.id === 'roblox' ? null : EMPTY })),
    alreadyMade: [], excluded: { total: 0, byReason: {} }, headline: card.headline };
}

const DAY = '2026-12-14';
const row = (id, channel, multipleNum, posted = '2026-12-13', title = 'Dont Slip obby run') => ({ id, channel, multipleNum, posted, title, short: false, run: '2026-12-14-month' });
const idx = (...rows) => new Map(rows.map((r) => [r.id, r]));
const three = idx(row('a', 'one', 3.2), row('b', 'two', 2.5), row('c', 'three', 2));
const two = [{ id: 'p1', source: 'https://www.youtube.com/watch?v=p1' }, { id: 'p2', source: 'https://www.youtube.com/watch?v=p2' }];
const formats = [{ id: 'f', pattern: 'Last one on [hazard] wins', proof: two }];
const res = (ch, title = 'DONT SLIP in Roblox', lo = 2) => ({ video_id: 'v' + ch, title, channel: ch, channel_id: 'UC' + ch, age_lo: lo, age_hi: lo + 1 });
const answer = (results, read = DAY) => [{ day: read, query: 'dont slip roblox', filter: 'month', url: 'https://www.youtube.com/results?search_query=dont+slip', read_at: read, results, shorts: [] }];
const SEARCHED = answer([res('x'), res('y'), res('z')]);
const item = (o = {}) => ({
  id: 'dont-slip', section: 'roblox', subject: 'Dont Slip', headline: 'Dont Slip is taking off', verdict: 'Video: he can play it today.',
  why: 'Three channels beat their normal on it this week.', action: 'play', search: ['dont slip roblox'],
  proof: ['a', 'b', 'c'], game: { roblox: 1, name: 'Dont Slip' },
  pitches: [{ audience: 'ssundee', title: 'Last one on the wall wins', line: 'Everyone climbs, the floor drops.', format: 'f' }], ...o,
});
const ctxOf = (index, extra = {}) => ({
  index, day: DAY, prev: null, formats, searches: SEARCHED, excluded: [], uploads: [],
  notNew: [], notForUs: [], charts: { games: [{ universe: 1, name: 'Dont Slip', created: '2026-11-04' }] },
  players: { games: [] }, history: [], allout: { games: [] }, ...extra,
});
const draft = (...items) => ({ day: DAY, items });
const has = (problems, re) => problems.some((p) => re.test(p));

// ---- 2. date skew -------------------------------------------------------------------------------
function pulls(days) {
  const dir = mkdtempSync(join(tmpdir(), 'daily-skew-'));
  for (const [d, files] of Object.entries(days)) {
    mkdirSync(join(dir, d), { recursive: true });
    for (const [f, body] of Object.entries(files)) writeFileSync(join(dir, d, f), JSON.stringify(body));
  }
  return dir;
}

test('pulls dated the day after (UTC) count for the local day; two days after do not', () => {
  const dir = pulls({ '2026-12-13': { 'x.json': { v: 'before' } }, '2026-12-15': { 'x.json': { v: 'utc' }, 'searches.json': { searches: [{ query: 'q', filter: 'month' }] } }, '2026-12-16': { 'y.json': { v: 'late' }, 'searches.json': { searches: [{ query: 'late', filter: 'month' }] } } });
  assert.deepEqual(pullAsOf('x.json', DAY, dir), { v: 'utc' });
  assert.equal(pullAsOf('y.json', DAY, dir), null);
  assert.deepEqual(loadSearches(DAY, dir).map((s) => s.query), ['q']);
});

test('a search answer read the day after counts; two days after does not', () => {
  assert.equal(channelsSoFar(item(), { searches: answer([res('x')], '2026-12-15'), index: three, day: DAY }).label, 'have posted on it');
  assert.equal(channelsSoFar(item(), { searches: answer([res('x')], '2026-12-16'), index: three, day: DAY }).label, 'in the sweep');
});

// ---- 5. already made ----------------------------------------------------------------------------
test('an item named in an SSundee or All Out upload of the last 60 days is a problem unless made or madeChecked', () => {
  const uploads = [{ channel: 'SSundee', title: 'I Played DONT SLIP With My Friends', published: '2026-12-01', video_id: 'u1' }];
  const flagged = compileReport(draft(item()), ctxOf(three, { uploads }));
  assert.ok(has(flagged.problems, /dont-slip.*DONT SLIP With My Friends.*made/), flagged.problems.join('\n'));
  assert.deepEqual(compileReport(draft(item({ madeChecked: 'that video is a different game' })), ctxOf(three, { uploads })).problems, []);
  const made = compileReport(draft(item({ made: true })), ctxOf(three, { uploads }));
  assert.deepEqual(made.problems, []);
  assert.equal(made.report.alreadyMade[0].id, 'dont-slip');
  const old = [{ ...uploads[0], published: '2026-10-01' }];
  assert.deepEqual(compileReport(draft(item()), ctxOf(three, { uploads: old })).problems, []);
  const other = [{ ...uploads[0], title: 'Slip and slide obby' }];
  assert.deepEqual(compileReport(draft(item()), ctxOf(three, { uploads: other })).problems, []);
});

test('loadUploads reads the SSundee and All Out uploads pulls', () => {
  const v = (title) => ({ videos: [{ video_id: 'v' + title, title, channel: 'c', published: '2026-12-10' }] });
  const dir = pulls({ '2026-12-14': { 'ssundee-uploads.json': v('one'), 'allout-uploads.json': v('two'), 'ssundee-plus-uploads.json': v('three') } });
  assert.deepEqual(loadUploads(DAY, dir, { history: join(dir, 'no-history.jsonl') }).map((u) => u.title).sort(), ['one', 'two']);
});

// ---- 6. channels that have posted on it ----------------------------------------------------------
test('mentionsSubject needs every significant subject word, case-insensitive, apostrophes ignored', () => {
  assert.equal(mentionsSubject("DON'T SLIP but harder", 'Dont Slip'), true);
  assert.equal(mentionsSubject('Slip and slide', 'Dont Slip'), false);
  assert.equal(mentionsSubject('The Jupiter incident explained', 'Jupiter Incident'), true);
});

test('only results whose title names the subject count; 0 or fewer than the beating channels is a problem', () => {
  const mixed = answer([res('x'), res('y', 'Unrelated obby'), res('z', 'dont slip again')]);
  assert.equal(channelsSoFar(item(), { searches: mixed, index: three, day: DAY }).count, 2);
  const few = compileReport(draft(item()), ctxOf(three, { searches: mixed }));
  assert.ok(has(few.problems, /dont-slip.*2 channels.*3 beating/), few.problems.join('\n'));
  const none = compileReport(draft(item()), ctxOf(three, { searches: answer([res('y', 'Unrelated obby')]) }));
  assert.ok(has(none.problems, /dont-slip.*0 channels/), none.problems.join('\n'));
  assert.deepEqual(compileReport(draft(item()), ctxOf(three)).problems, []);
});

// ---- 7. a single 5x outside game needs a before and after ----------------------------------------
test('a single 5x games video needs two dated values with a url that show a rise', () => {
  const players = { read_at: DAY, games: [{ key: 'steam:9', now: { players: 100 } }] };
  const history = [{ day: '2026-11-14', players: { games: [{ key: 'steam:9', now: { players: 40 } }] } }];
  const it = (corroboration) => item({ section: 'games', proof: ['a'], game: { steam: 9, name: 'Newgame' }, corroboration });
  const ix = idx(row('a', 'one', 6));
  const ctx = ctxOf(ix, { players, history });
  const url = 'https://steamcharts.com/app/9';
  assert.ok(has(gateItem(it({ pull: 'steam players', value: 100, url }), ctx), /before and after/));
  assert.ok(has(gateItem(it({ pull: 'steam players', url, before: { date: '2026-11-01', value: 900 }, after: { date: '2026-12-13', value: 100 } }), ctx), /before and after/));
  assert.ok(has(gateItem(it({ pull: 'steam players', before: { date: '2026-11-01', value: 40 }, after: { date: '2026-12-13', value: 100 } }), ctx), /before and after/));
  assert.deepEqual(gateItem(it({ pull: 'steam players', url, before: { date: '2026-11-01', value: 40 }, after: { date: '2026-12-13', value: 100 } }), ctx), []);
});

test('the tap view shows the before and after with its link in the "why now" line', () => {
  const report = fixtureReport();
  const g = { ...report.sections[0].items[0], id: 'newgame', section: 'games', corroboration: { pull: 'steam players', url: 'https://steamcharts.com/app/9', before: { date: '2026-11-01', value: 1200 }, after: { date: '2026-12-13', value: 9800 } } };
  report.sections = report.sections.map((s) => (s.id === 'games' ? { ...s, items: [g], empty: null } : s));
  const html = reportPage(report, { reports: [] });
  const why = html.match(/<details class="card" id="newgame">[\s\S]*?<p class="tap-why">([\s\S]*?)<\/p>/)[1];
  assert.match(why, /href="https:\/\/steamcharts\.com\/app\/9"/);
  assert.match(why, /1,200 on 1 Nov/);
  assert.match(why, /9,800 on 13 Dec/);
});

// ---- 8. onAllOut "none" is the drafter's word ----------------------------------------------------
test('onAllOut "none" needs onAllOutChecked: true', () => {
  const pitches = [{ audience: 'allout-game', title: 'Wall game', line: 'x', format: 'f' }];
  assert.ok(has(gateItem(item({ pitches, onAllOut: 'none' }), ctxOf(three)), /onAllOutChecked/));
  assert.deepEqual(gateItem(item({ pitches, onAllOut: 'none', onAllOutChecked: true }), ctxOf(three)), []);
});

// ---- 9. a format needs two proof videos -----------------------------------------------------------
test('a format with one proof video fails; the real bank has two or more on every format', () => {
  const good = { audience: 'ssundee', title: 'Last One On The Melting Floor Wins', line: 'Everyone starts on ice.', format: 'f' };
  assert.deepEqual(checkPitch(good, { formats, sourceTitles: [] }), []);
  assert.ok(checkPitch(good, { formats: [{ ...formats[0], proof: [two[0]] }], sourceTitles: [] }).some((m) => /2 proof videos/.test(m)));
  const bank = loadFormats();
  for (const f of bank) assert.ok(f.proof.length >= 2, f.id);
  assert.ok(!bank.some((f) => f.id === 'upgrade-into-a-god'));
});

// ---- 10. music rows are listed as kept for trends only --------------------------------------------
test('excludedList takes a section; candidates list music rows as kept for trends only', () => {
  const music = { id: 'mmmmmmmmmmm', title: 'Wobble (Official Music Video)', channel: 'band', multipleNum: 4, posted: '2026-12-13' };
  const trailer = { id: 'ttttttttttt', title: 'Big Game Trailer', channel: 'pub', multipleNum: 4, posted: '2026-12-13' };
  assert.deepEqual(excludedList([music, trailer], { section: 'trends' }).map((e) => e.id), ['ttttttttttt']);
  assert.deepEqual(excludedList([music, trailer]).map((e) => e.id), ['mmmmmmmmmmm', 'ttttttttttt']);
  const lines = candidateLines({ day: DAY, fresh: { runs: ['2026-12-14-daily'], long: [music, trailer, row('a', 'one', 3)], short: [] } });
  const text = lines.join('\n');
  assert.match(text, /Left out: 1 \(trailer 1\)/);
  assert.match(text, /Kept for trends only \(music\): 1[\s\S]*mmmmmmmmmmm/);
});

// ---- minor ---------------------------------------------------------------------------------------
test('not-for-us words match with an optional plural s', () => {
  const list = [{ label: 'mobile-ad puzzle games', words: ['mobile ad'] }];
  assert.equal(notForUs({ subject: 'Mobile ads puzzle' }, list), 'mobile-ad puzzle games');
  assert.equal(notForUs({ subject: 'Mobile adventure' }, list), null);
});

test('once daily reports exist, the weekly pages say nothing about a next set', () => {
  const latest = { week: '2026-12-14' };
  assert.match(asofFor(latest, latest), /next set/);
  setDailyMode(true);
  try { assert.doesNotMatch(asofFor(latest, latest), /next set/); } finally { setDailyMode(false); }
});

test('thumbnails fall back to hqdefault.jpg, and the tap view names the sweep a multiple came from', () => {
  const html = reportPage(fixtureReport(), { reports: [] });
  const imgs = [...html.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
  assert.ok(imgs.length > 0);
  for (const i of imgs) assert.match(i, /onerror="this\.onerror=null;this\.src='https:\/\/i\.ytimg\.com\/vi\/[\w-]+\/hqdefault\.jpg'"/);
  const tap = html.match(/<ul class="tap-proof">([\s\S]*?)<\/ul>/)[1];
  assert.match(tap, /<span class="sweep">from the ViewStats sweep of 14 Dec<\/span>/);
  const main = html.match(/<main[\s\S]*<\/main>/)[0];
  assert.ok(![...main].some((c) => c.charCodeAt(0) > 127));
});

// ---- re-review residuals (2026-12-14) -------------------------------------------------------------
import { corroborates } from '../lib/daily/gates.mjs';

test('steamcharts monthly points (YYYY-MM) count as a before and after, and render as "Nov 2026"', () => {
  const c = { pull: 'steam players', url: 'https://steamcharts.com/app/9', before: { date: '2026-10', value: 40 }, after: { date: '2026-11', value: 900 } };
  assert.equal(corroborates(c), true);
  assert.equal(corroborates({ ...c, after: { date: '2026-09', value: 900 } }), false);
  const report = fixtureReport();
  const g = { ...report.sections[0].items[0], id: 'monthly', section: 'games', corroboration: c };
  report.sections = report.sections.map((s) => (s.id === 'games' ? { ...s, items: [g], empty: null } : s));
  const why = reportPage(report, { reports: [] }).match(/<details class="card" id="monthly">[\s\S]*?<p class="tap-why">([\s\S]*?)<\/p>/)[1];
  assert.match(why, /40 in Oct 2026, 900 in Nov 2026/);
});

test('"Already made" reads the full SSundee history and every uploads pull in the 60-day window', () => {
  const dir = pulls({
    '2026-11-20': { 'allout-uploads.json': { videos: [{ video_id: 'a1', title: 'Old All Out video', channel: 'All Out', published: '2026-11-19' }] } },
    '2026-12-14': { 'ssundee-uploads.json': { videos: [{ video_id: 's2', title: 'New one', channel: 'SSundee', published: '2026-12-12' }] } },
  });
  const hist = join(mkdtempSync(join(tmpdir(), 'daily-hist-')), 'index.jsonl');
  writeFileSync(hist, [
    { id: 'h1', title: 'I Played DONT SLIP With Friends', upload_date: '20261102' },
    { id: 'h0', title: 'Way too old', upload_date: '20260901' },
  ].map((o) => JSON.stringify(o)).join('\n') + '\n');
  const got = loadUploads(DAY, dir, { history: hist });
  assert.deepEqual(got.map((u) => u.video_id).sort(), ['a1', 'h1', 's2']);
  assert.equal(got.find((u) => u.video_id === 'h1').published, '2026-11-02');
  // Six weeks ago, from the history only: still flagged.
  const flagged = compileReport(draft(item()), ctxOf(three, { uploads: got }));
  assert.ok(has(flagged.problems, /dont-slip.*DONT SLIP With Friends.*made/), flagged.problems.join('\n'));
});

test('a missing All Out uploads pull is a note, not silence', () => {
  const dir = pulls({ '2026-12-14': { 'ssundee-uploads.json': { videos: [] } } });
  const hist = join(mkdtempSync(join(tmpdir(), 'daily-hist-')), 'index.jsonl');
  writeFileSync(hist, '');
  const warnings = [];
  loadUploads(DAY, dir, { history: hist, warn: (w) => warnings.push(w) });
  assert.ok(warnings.some((w) => /allout-uploads\.json/.test(w)), warnings.join('\n'));
});

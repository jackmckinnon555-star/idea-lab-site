// Compile a hand-written daily draft into a report: fill every number from the sweeps and pulls, run every gate.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { SECTIONS, AUDIENCES, LEGEND, EMPTY, FACE_WORDS, TAP_LINE_WORDS, PITCHES_PER_AUDIENCE, CARRY_MAX, BEAT } from './rules.mjs';
import { sweepsFor, rowIndex } from './sweeps.mjs';
import { excludedList } from './exclude.mjs';
import { loadConfig, proofOf, gateReport, flagged, mentionsSubject } from './gates.mjs';
import { loadFormats, checkPitch } from './formats.mjs';
import { carryReport } from './carry.mjs';
import { sourceDir } from '../ledger.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const q = (s) => String(s ?? '').trim().toLowerCase();
const count = (s) => String(s ?? '').trim().split(/\s+/).filter(Boolean).length;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// "N channels have posted on it" counts uploads of the last month.
const POSTED_WINDOW = 30;
// A search answer counts only when it was read within this many days of the report day.
export const SEARCH_FRESH_DAYS = 3;
const DAY_MS = 86400000;
// "Already made": an SSundee or All Out upload of the last this-many days that names the subject.
export const MADE_WINDOW = 60;
// Pulls write UTC-dated folders while <day> is the local (Houston) date, so a pull made the same
// local evening is filed under the next day. Loaders accept folders, and answers read, up to day + 1.
const nextDay = (day) => new Date(Date.parse(day + 'T00:00:00Z') + DAY_MS).toISOString().slice(0, 10);

/** 'Wed 16 Dec 2026' from '2026-12-16', read as a UTC date so the weekday is always right. */
export function dayTitle(day) {
  const d = new Date(String(day).slice(0, 10) + 'T00:00:00Z');
  if (Number.isNaN(d.getTime())) return String(day);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Words on a card's face: headline, verdict and pitch titles. */
export function faceWords(item) {
  return count(item.headline) + count(item.verdict) + (item.pitches || []).reduce((n, p) => n + count(p.title), 0);
}

/** The <day>.search.json list, in the shape tools/pull-search.mjs --extra reads. */
export function searchList(draft) {
  const out = [];
  for (const it of (draft && draft.items) || []) for (const query of it.search || []) out.push({ kind: 'daily', query, filter: 'month', id: it.id });
  return out;
}

// An answer's date: when it was read, else the day of the pull that holds it.
const answerDay = (s) => String(s.read_at || s.day || '').slice(0, 10);
/** Read on `day` (or the day after, UTC skew) or up to SEARCH_FRESH_DAYS before it. Without a day, every answer counts. */
const freshFor = (day) => (s) => {
  if (!isDay(day)) return true;
  const age = (Date.parse(day + 'T00:00:00Z') - Date.parse(answerDay(s) + 'T00:00:00Z')) / DAY_MS;
  return age >= -1 && age <= SEARCH_FRESH_DAYS;
};

/** For each of an item's search queries, its newest last-month answer (queries never answered are left out). With a day, only answers fresh for it. */
function answersFor(item, searches, day) {
  const out = [];
  const fresh = freshFor(day);
  for (const query of new Set((item.search || []).map(q))) {
    const hits = (searches || []).filter((s) => s.filter === 'month' && q(s.query) === query && fresh(s));
    if (hits.length) out.push(hits.reduce((a, b) => (answerDay(b) > answerDay(a) ? b : a)));
  }
  return out;
}

/**
 * How many channels have posted on it: distinct channels with an upload in the last 30 days whose title
 * names the subject (mentionsSubject), in the newest search answer for the item's queries; with no answer, the proof's distinct channels, labelled "in the sweep".
 * With ctx.day, an answer read more than SEARCH_FRESH_DAYS before it does not count; `stale` says the
 * only answers there were are too old.
 */
export function channelsSoFar(item, ctx = {}) {
  const answers = answersFor(item, ctx.searches, ctx.day);
  if (answers.length) {
    const set = new Set();
    for (const a of answers) for (const r of [...(a.results || []), ...(a.shorts || [])]) {
      if (r.age_lo == null || Number(r.age_lo) >= POSTED_WINDOW) continue;
      if (!mentionsSubject(r.title, item.subject)) continue;
      const c = r.channel_id || norm(r.channel);
      if (c) set.add(c);
    }
    return { count: set.size, label: 'have posted on it', url: answers[0].url || null, read_at: answers[0].read_at || answers[0].day || null };
  }
  const pr = proofOf(item.proof, ctx.index);
  const n = new Set(pr.rows.map((r) => norm(r.channel)).filter(Boolean)).size;
  const stale = isDay(ctx.day) && answersFor(item, ctx.searches).length > 0;
  return { count: n, label: 'in the sweep', url: null, read_at: null, ...(stale ? { stale: true } : {}) };
}

function proofRow(r) {
  const m = Number(r.multipleNum);
  const short = r.short === true || String(r.run || '').endsWith('-shorts');
  return {
    id: r.id, title: r.title, channel: r.channel, multiple: m,
    badge: `${m.toFixed(1)}x their normal`,
    url: short ? `https://www.youtube.com/shorts/${r.id}` : `https://www.youtube.com/watch?v=${r.id}`,
    thumbnail: `https://i.ytimg.com/vi_webp/${r.id}/sddefault.webp`,
    posted: r.posted || null, run: r.run || null,
  };
}

/**
 * compileReport(draft, ctx) -> { report, problems, notes }.
 * ctx: { day?, index, prev, formats, searches, uploads, excluded, and the gate keys: notNew, notForUs, charts, players, history, allout }.
 */
export function compileReport(draft, ctx = {}) {
  const day = ctx.day || (draft && draft.day);
  const problems = [];
  const notes = [];
  if (!isDay(day)) problems.push(`report: day "${day}" is not a YYYY-MM-DD date`);
  if (draft && draft.day && draft.day !== day) problems.push(`report: the draft is dated ${draft.day}, not ${day}`);
  const gctx = { ...ctx, day };

  const carried = carryReport(ctx.prev || null, draft || { items: [] }, day, { index: ctx.index, freshIndex: ctx.freshIndex });
  problems.push(...carried.problems);
  problems.push(...gateReport(carried.items, gctx));

  const formats = ctx.formats || [];
  const perAudience = new Map();
  const items = [];
  for (const d of carried.items) {
    const at = `${d.section} / ${d.id}`;
    const pr = proofOf(d.proof, ctx.index);
    const words = faceWords(d);
    if (words > FACE_WORDS) problems.push(`${at}: the face has ${words} words, over ${FACE_WORDS}`);
    for (const k of ['headline', 'verdict', 'why']) if (typeof d[k] !== 'string' || !d[k].trim()) problems.push(`${at}: needs a ${k} line`);
    if (count(d.why) > TAP_LINE_WORDS) problems.push(`${at}: why is over ${TAP_LINE_WORDS} words`);
    if (!(d.pitches || []).length) problems.push(`${at}: has no pitch`);
    const sourceTitles = pr.rows.map((r) => r.title).filter(Boolean);
    const pitches = [];
    for (const p of d.pitches || []) {
      for (const m of checkPitch(p, { formats, sourceTitles, notNew: ctx.notNew })) problems.push(`${at}: pitch "${p.title}": ${m}`);
      perAudience.set(p.audience, (perAudience.get(p.audience) || 0) + 1);
      const fmt = formats.find((f) => f.id === p.format);
      pitches.push(fmt ? { ...p, formatPattern: fmt.pattern || null, formatProof: fmt.proof || [] } : { ...p });
    }
    const soFar = channelsSoFar(d, { ...ctx, day });
    const beating = new Set(pr.rows.filter((r) => Number(r.multipleNum) >= BEAT).map((r) => norm(r.channel)).filter(Boolean)).size;
    // A published count must come from a search answer; the sweep fallback is for drafting only.
    if (!(d.search || []).length) problems.push(`${at}: has no search queries, so "channels have posted on it" has no source`);
    else if (soFar.stale) problems.push(`${at}: search answers are older than ${SEARCH_FRESH_DAYS} days, re-run the daily searches`);
    else if (soFar.label === 'in the sweep') problems.push(`${at}: no searches.json answer yet for ${(d.search || []).map((s) => `"${s}"`).join(', ')} (run day:searches, then pull-search)`);
    else {
      const asked = new Set(answersFor(d, ctx.searches, day).map((a) => q(a.query)));
      const missing = (d.search || []).filter((s) => !asked.has(q(s)));
      if (missing.length) notes.push(`${at}: no answer yet for ${missing.map((s) => `"${s}"`).join(', ')}`);
      // The search count only stands when it is at least the channels the proof shows beating their normal.
      if (soFar.count === 0 || soFar.count < beating) problems.push(`${at}: the search answers show ${soFar.count} channels naming "${d.subject}" in a title, fewer than the ${beating} beating their normal in the proof (fix the search queries or the subject)`);
    }
    const madeHit = madeIn(d, ctx.uploads, day);
    if (madeHit && !(typeof d.madeChecked === 'string' && d.madeChecked.trim())) problems.push(`${at}: "${madeHit.title}" (${madeHit.channel}, ${madeHit.published}) names it; set made: true, or madeChecked: "<why it is not the same thing>"`);
    const proofRows = pr.rows.map(proofRow).sort((a, b) => b.multiple - a.multiple);
    items.push({ ...d, pitches, proofRows, channelsSoFar: soFar, flagged: flagged(d), beatingChannels: beating });
  }
  for (const a of AUDIENCES) {
    const n = perAudience.get(a) || 0;
    if (n > PITCHES_PER_AUDIENCE) problems.push(`report: ${n} pitches for ${a}, at most ${PITCHES_PER_AUDIENCE}`);
  }

  const sections = SECTIONS.map((s) => {
    const list = items.filter((it) => it.section === s.id);
    // Cards are ordered by how many channels beat their normal on them (stable for ties).
    list.sort((a, b) => b.beatingChannels - a.beatingChannels);
    return { id: s.id, title: s.title, items: list, empty: list.length ? null : EMPTY };
  });
  const first = sections.find((s) => s.items.length);
  const byReason = {};
  for (const e of ctx.excluded || []) byReason[e.why] = (byReason[e.why] || 0) + 1;
  const report = {
    day, title: dayTitle(day), legend: LEGEND, sections,
    alreadyMade: carried.alreadyMade.map((m) => ({ id: m.id, section: m.section, subject: m.subject, headline: m.headline, found: m.found })),
    excluded: { total: (ctx.excluded || []).length, byReason },
    headline: first ? first.items[0].headline : EMPTY,
  };
  return { report, problems, notes };
}

/** The first upload of the last MADE_WINDOW days (up to day + 1) whose title names the item's subject, or null. */
export function madeIn(item, uploads, day) {
  if (!isDay(day)) return null;
  const d0 = Date.parse(day + 'T00:00:00Z');
  return (uploads || []).find((u) => {
    const t = Date.parse(String(u.published || '').slice(0, 10) + 'T00:00:00Z');
    if (Number.isNaN(t)) return false;
    const age = (d0 - t) / DAY_MS;
    return age >= -1 && age <= MADE_WINDOW && mentionsSubject(u.title, item.subject);
  }) || null;
}

/** The newest reports/<d>.json dated before `day`, or null (first run). */
export function previousReport(day, reportsDir = join(root, 'reports')) {
  if (!existsSync(reportsDir)) return null;
  const f = readdirSync(reportsDir).filter((x) => /^\d{4}-\d{2}-\d{2}\.json$/.test(x) && x.slice(0, 10) < day).sort().at(-1);
  return f ? JSON.parse(readFileSync(join(reportsDir, f), 'utf8')) : null;
}

// Pull folders dated up to day + 1 (see nextDay).
const pullDays = (pullsDir, day) => (existsSync(pullsDir) && isDay(day) ? readdirSync(pullsDir).filter((d) => isDay(d) && d <= nextDay(day)).sort() : []);
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

/** Newest data/pulls/<d>/<file> with d on or before day + 1, or null. */
export function pullAsOf(file, day, pullsDir = join(root, 'data', 'pulls')) {
  for (const d of pullDays(pullsDir, day).reverse()) {
    const p = join(pullsDir, d, file);
    if (existsSync(p)) return readJson(p);
  }
  return null;
}

/** Every searches.json answer up to `day` + 1, each tagged with its pull day. */
export function loadSearches(day, pullsDir = join(root, 'data', 'pulls')) {
  const out = [];
  for (const d of pullDays(pullsDir, day)) {
    const p = join(pullsDir, d, 'searches.json');
    if (existsSync(p)) for (const s of readJson(p).searches || []) out.push({ ...s, day: d });
  }
  return out;
}

// SSundee's full dated upload history, kept by the Idea Lab app (read only).
export const SSUNDEE_HISTORY = join(sourceDir('ideaLab'), 'research', 'ssundee-channel', 'index.jsonl');

/**
 * SSundee's and the All Out channel's own uploads of the last MADE_WINDOW days (up to day + 1): SSundee's
 * full dated history (opts.history, index.jsonl) merged with every ssundee-uploads.json and
 * allout-uploads.json pull (tools/pull-channel.mjs) in that window, one entry per video.
 * opts.warn hears what is missing: the history file, or any All Out uploads pull.
 */
export function loadUploads(day, pullsDir = join(root, 'data', 'pulls'), { history = SSUNDEE_HISTORY, warn = () => {} } = {}) {
  const byId = new Map();
  if (!isDay(day)) return [];
  const d0 = Date.parse(day + 'T00:00:00Z');
  const inWindow = (published) => {
    const t = Date.parse(String(published || '').slice(0, 10) + 'T00:00:00Z');
    if (Number.isNaN(t)) return false;
    const age = (d0 - t) / DAY_MS;
    return age >= -1 && age <= MADE_WINDOW;
  };
  const add = (u) => { if (u.video_id && inWindow(u.published) && !byId.has(u.video_id)) byId.set(u.video_id, u); };
  if (existsSync(history)) {
    for (const line of readFileSync(history, 'utf8').split(/\r?\n/)) {
      if (!line.trim()) continue;
      let v;
      try { v = JSON.parse(line); } catch { continue; }
      const ud = String(v.upload_date || '');
      if (/^\d{8}$/.test(ud)) add({ video_id: v.id, title: v.title, channel: 'SSundee', published: `${ud.slice(0, 4)}-${ud.slice(4, 6)}-${ud.slice(6, 8)}` });
    }
  } else warn(`SSundee's upload history (${history}) is missing, so "Already made" sees only the uploads pulls`);
  const from = new Date(d0 - MADE_WINDOW * DAY_MS).toISOString().slice(0, 10);
  let allout = 0;
  for (const d of pullDays(pullsDir, day).filter((x) => x >= from)) {
    for (const f of ['ssundee-uploads.json', 'allout-uploads.json']) {
      const p = join(pullsDir, d, f);
      if (!existsSync(p)) continue;
      if (f === 'allout-uploads.json') allout += 1;
      for (const v of readJson(p).videos || []) add({ video_id: v.video_id, title: v.title, channel: v.channel, published: v.published || null });
    }
  }
  if (!allout) warn('no allout-uploads.json pull in the last 60 days (node tools/pull-channel.mjs allout), so "Already made" cannot see the All Out channel');
  return [...byId.values()];
}

/** Everything compileReport reads, from the real sweeps, pulls, configs and reports. */
export function loadContext(day, { pullsDir = join(root, 'data', 'pulls'), reportsDir = join(root, 'reports'), sweepDays = CARRY_MAX } = {}) {
  const warnings = [];
  // Proof ids resolve against any sweep of the last CARRY_MAX days (for the proof strip); rising uses freshIndex.
  const window = sweepsFor(day, { maxAgeDays: sweepDays });
  const fresh = sweepsFor(day, { maxAgeDays: 0 });
  const history = pullDays(pullsDir, day).filter((d) => existsSync(join(pullsDir, d, 'players.json')))
    .map((d) => ({ day: d, players: readJson(join(pullsDir, d, 'players.json')) }));
  return {
    day,
    index: rowIndex([...window.long, ...window.short]),
    // Rising is judged on the report day's sweeps only.
    freshIndex: rowIndex([...fresh.long, ...fresh.short]),
    fresh,
    excluded: excludedList([...fresh.long, ...fresh.short]),
    prev: previousReport(day, reportsDir),
    formats: loadFormats(),
    searches: loadSearches(day, pullsDir),
    uploads: loadUploads(day, pullsDir, { warn: (w) => warnings.push(w) }),
    warnings,
    notNew: loadConfig('not-new.json'),
    notForUs: loadConfig('not-for-us.json'),
    charts: pullAsOf('roblox-charts.json', day, pullsDir) || { games: [] },
    players: history.length ? history.at(-1).players : { games: [] },
    history,
    allout: pullAsOf('allout-games.json', day, pullsDir) || { games: [] },
  };
}

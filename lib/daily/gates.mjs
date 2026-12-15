import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { BEAT, MIN_CHANNELS, BIG_SINGLE, RISING_DAYS, NEW_DAYS } from './rules.mjs';
import { excluded } from './exclude.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DAY_MS = 86400000;
const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const dayNum = (d) => (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d) ? Date.parse(d.slice(0, 10) + 'T00:00:00Z') : NaN);
const GTA = /\bgta\b|grand theft auto/i;
const GTA_PLUS_MIN = 3;
const ACTIONS = ['play', 'build', 'channel'];

export function loadConfig(name) {
  return JSON.parse(readFileSync(join(root, 'config', name), 'utf8'));
}

/** Newest data/pulls/<day>/<file> parsed, or null. */
export function newestPull(file, pullsDir = join(root, 'data', 'pulls')) {
  if (!existsSync(pullsDir)) return null;
  const days = readdirSync(pullsDir).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().reverse();
  for (const d of days) {
    const p = join(pullsDir, d, file);
    if (existsSync(p)) return JSON.parse(readFileSync(p, 'utf8'));
  }
  return null;
}

/** The proof ids against the row index: rows found, distinct beating channels, beating rows, ids not found. */
export function proofOf(ids, index) {
  const rows = [];
  const missing = [];
  for (const id of ids || []) {
    const r = index && index.get(id);
    if (r) rows.push(r); else missing.push(id);
  }
  const beat = rows.filter((r) => Number(r.multipleNum) >= BEAT);
  const channels = new Set(beat.map((r) => norm(r.channel)).filter(Boolean)).size;
  return { rows, channels, beat, missing };
}

/** Any beating row posted within RISING_DAYS[kind] days of `day`. An unparsed age never counts. */
export function rising(rows, day, kind) {
  const limit = RISING_DAYS[kind];
  const d0 = dayNum(day);
  if (!limit || Number.isNaN(d0)) return false;
  return (rows || []).some((r) => {
    if (!(Number(r.multipleNum) >= BEAT)) return false;
    const p = dayNum(r.posted);
    if (Number.isNaN(p)) return false;
    const age = (d0 - p) / DAY_MS;
    return age >= 0 && age <= limit;
  });
}

/** Distinct channels with a beating row posted inside the rising window. */
export function risingChannels(rows, day, kind) {
  const limit = RISING_DAYS[kind];
  const d0 = dayNum(day);
  if (!limit || Number.isNaN(d0)) return 0;
  const set = new Set();
  for (const r of rows || []) {
    if (!(Number(r.multipleNum) >= BEAT)) continue;
    const p = dayNum(r.posted);
    const age = (d0 - p) / DAY_MS;
    if (Number.isNaN(p) || age < 0 || age > limit) continue;
    const c = norm(r.channel);
    if (c) set.add(c);
  }
  return set.size;
}

const hostOf = (u) => { try { return new URL(String(u)).hostname.toLowerCase(); } catch { return ''; } };
/** Hostnames of a trends item's outside entries dated within RISING_DAYS.long of day. */
export function freshOutsideHosts(item, day) {
  const d0 = dayNum(day);
  const hosts = new Set();
  for (const o of (item && item.outside) || []) {
    const t = dayNum(o && o.date);
    const age = (d0 - t) / DAY_MS;
    const h = hostOf(o && o.url);
    if (!Number.isNaN(t) && !Number.isNaN(d0) && age >= 0 && age <= RISING_DAYS.long && h) hosts.add(h);
  }
  return hosts.size;
}

/** Still rising: a beating row in the window, or (trends only) a fresh dated outside source. */
export function risingOrOutside(item, rows, day, kind) {
  if (rising(rows, day, kind)) return true;
  if (!item || item.section !== 'trends') return false;
  const d0 = dayNum(day);
  return (item.outside || []).some((o) => {
    const t = dayNum(o && o.date);
    const age = (d0 - t) / DAY_MS;
    return !Number.isNaN(t) && !Number.isNaN(d0) && age >= 0 && age <= RISING_DAYS.long;
  });
}

function within(date, day) {
  const a = dayNum(date);
  const b = dayNum(day);
  if (Number.isNaN(a) || Number.isNaN(b)) return false;
  return (b - a) / DAY_MS <= NEW_DAYS;
}

function loadHistory(pullsDir = join(root, 'data', 'pulls')) {
  if (!existsSync(pullsDir)) return [];
  return readdirSync(pullsDir).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && existsSync(join(pullsDir, d, 'players.json')))
    .sort().map((d) => ({ day: d, players: JSON.parse(readFileSync(join(pullsDir, d, 'players.json'), 'utf8')) }));
}

// Ids a game may be known by in players.json (Roblox place or universe, resolved through the charts).
function keysOf(g, charts) {
  const keys = new Set();
  if (g.steam != null) keys.add(`steam:${g.steam}`);
  if (g.roblox != null) {
    const id = String(g.roblox);
    keys.add(`roblox:${id}`);
    const c = ((charts && charts.games) || []).find((x) => String(x.universe) === id || String(x.place) === id);
    if (c) { keys.add(`roblox:${c.universe}`); keys.add(`roblox:${c.place}`); }
  }
  return keys;
}
const playersIn = (pl, keys) => {
  const e = ((pl && pl.games) || []).find((x) => keys.has(x.key));
  return e && e.now && Number(e.now.players) > 0 ? Number(e.now.players) : null;
};

// Players at least doubled between our oldest suitable read (25+ days back, 25-35 preferred) and the newest.
function doubled(g, ctx) {
  const keys = keysOf(g, ctx.charts);
  if (!keys.size) return null;
  const hist = ctx.history || (ctx.players ? [] : loadHistory());
  const newestPl = ctx.players || (hist.length ? hist[hist.length - 1].players : null);
  const nowDay = dayNum((newestPl && newestPl.read_at) || ctx.day);
  const now = playersIn(newestPl, keys);
  if (now == null || Number.isNaN(nowDay)) return null;
  const old = hist.map((h) => ({ age: (nowDay - dayNum(h.day)) / DAY_MS, v: playersIn(h.players, keys) }))
    .filter((h) => h.age >= 25 && h.v != null).sort((x, y) => y.age - x.age);
  const near = old.filter((h) => h.age <= 35);
  const base = (near.length ? near : old)[0];
  return base && now >= 2 * base.v ? { then: base.v, now } : null;
}

/** Is the game new enough for sections 1 and 4? */
export function isNew(game, ctx = {}) {
  const g = game || {};
  const day = ctx.day;
  const notNew = ctx.notNew || [];
  if (g.name && notNew.some((n) => norm(n) === norm(g.name))) return { ok: false, why: `${g.name} is on the not-new list` };
  const charts = ctx.charts || { games: [] };
  const players = ctx.players || { games: [] };
  // firstSeen counts only when the pulls hold no real date for the game (a creation or release date, or upcoming).
  let dated = false;
  if (g.roblox != null) {
    const id = String(g.roblox);
    const c = (charts.games || []).find((x) => String(x.universe) === id || String(x.place) === id);
    const p = (players.games || []).find((x) => x.key === `roblox:${id}`);
    const created = (c && c.created) || (p && p.created);
    if (created) dated = true;
    if (created && within(created, day)) return { ok: true, why: `created ${created}, within ${NEW_DAYS} days` };
  }
  if (g.steam != null) {
    const p = (players.games || []).find((x) => x.key === `steam:${g.steam}`);
    // Not released yet: a demo taking off is new.
    if (p && p.upcoming === true) return { ok: true, why: 'not released yet on Steam (upcoming)' };
    const rel = p && (p.released || p.release_date);
    if (rel) dated = true;
    if (rel && within(rel, day)) return { ok: true, why: `released ${rel}, within ${NEW_DAYS} days` };
  }
  if (!dated && g.firstSeen && within(g.firstSeen, day)) return { ok: true, why: `first seen ${g.firstSeen}, within ${NEW_DAYS} days` };
  const d = doubled(g, ctx);
  if (d) return { ok: true, why: `players at least doubled over 30 days of our reads (${d.then} to ${d.now})` };
  return { ok: false, why: `not created, released or first seen within ${NEW_DAYS} days, and players have not doubled` };
}

// Words a subject may carry that do not name it.
const FILLER = new Set(['a', 'an', 'the', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'and', 'game', 'games', 'play', 'roblox']);
const squash = (s) => String(s ?? '').toLowerCase().replace(/['\u2018\u2019]/g, '');
const escRe = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** True when the title holds every significant word of the subject (case-insensitive, apostrophes ignored, a plural s allowed). */
export function mentionsSubject(title, subject) {
  const words = squash(subject).split(/[^a-z0-9]+/).filter((w) => w && !FILLER.has(w));
  if (!words.length) return false;
  const t = squash(title);
  return words.every((w) => new RegExp('(^|[^a-z0-9])' + escRe(w) + 's?($|[^a-z0-9])').test(t));
}

/** The label of the first list entry whose words appear in the item's own text (a plural s allowed), or null. */
export function notForUs(item, list) {
  const text = [item?.subject, item?.headline, item?.verdict].filter(Boolean).join(' ').toLowerCase();
  for (const e of list || []) {
    if ((e.words || []).some((w) => new RegExp('(^|[^a-z0-9])' + escRe(String(w).toLowerCase()) + 's?($|[^a-z0-9])').test(text))) return e.label;
  }
  return null;
}

const itemText = (item) => [item.subject, item.headline, item.verdict].filter(Boolean).join(' ');
const pitchText = (p) => [p.title, p.line].filter(Boolean).join(' ');
// A single 5x outside game needs a rise read from a Steam or Twitch pull: two dated values (before, after)
// and the url they were read from, the later one higher.
// A point's date is a day (YYYY-MM-DD, our own reads) or a month (YYYY-MM, steamcharts' monthly record,
// taken as the month's first day).
const pointDay = (d) => (typeof d === 'string' && /^\d{4}-\d{2}$/.test(d) ? dayNum(d + '-01') : dayNum(d));
const point = (x) => x && Number.isFinite(Number(x.value)) && x.value !== null && x.value !== '' && !Number.isNaN(pointDay(x.date));
export function corroborates(c) {
  if (!c || !/steam|twitch/i.test(String(c.pull || '')) || !c.url) return false;
  if (!point(c.before) || !point(c.after)) return false;
  return pointDay(c.after.date) > pointDay(c.before.date) && Number(c.after.value) > Number(c.before.value);
}

/** True when a trends item leans on a source outside ViewStats (the page flags it). */
export function flagged(item) {
  return item.section === 'trends' && (item.outside || []).length > 0;
}

const plusGtaPitches = (item) => (item.pitches || []).filter((p) => p.audience === 'plus' && (GTA.test(pitchText(p)) || GTA.test(itemText(item))));

/** Problems with an item, in words. Empty when it passes. Stateless: the one-GTA-per-report rule is in gateReport. */
export function gateItem(item, ctx = {}) {
  const problems = [];
  const sec = item.section;
  const at = `${sec} / ${item.id}`;
  const add = (m) => problems.push(`${at}: ${m}`);
  if (!MIN_CHANNELS[sec]) { add(`unknown section "${sec}"`); return problems; }
  const all = proofOf(item.proof, ctx.index);
  for (const id of all.missing) add(`proof video ${id} is not in any sweep`);
  const kept = [];
  for (const r of all.rows) {
    const why = excluded(r, { section: sec });
    if (why) add(`proof video ${r.id} is excluded (${why})`); else kept.push(r.id);
  }
  // Excluded rows count for nothing below.
  const pr = proofOf(kept, ctx.index);
  const short = sec === 'shorts';

  const big = pr.beat.some((r) => Number(r.multipleNum) >= BIG_SINGLE);
  const outside = item.outside || [];
  if (sec === 'trends') {
    if (pr.beat.length < MIN_CHANNELS.trends && !outside.length) add(`needs ${MIN_CHANNELS.trends} outlier videos or a sourced rise elsewhere (has ${pr.beat.length})`);
    if (outside.some((o) => !o || !o.url)) add('every outside source needs a url');
  } else if (sec === 'roblox') {
    if (pr.channels < MIN_CHANNELS.roblox) add(`needs ${MIN_CHANNELS.roblox} channels beating their normal (has ${pr.channels})`);
  } else if (sec === 'shorts') {
    if (pr.channels < MIN_CHANNELS.shorts && !big) add(`needs ${MIN_CHANNELS.shorts} channels beating their normal, or one Short at ${BIG_SINGLE}x (has ${pr.channels})`);
  } else if (sec === 'games') {
    if (pr.channels < MIN_CHANNELS.games) {
      if (!big) add(`needs ${MIN_CHANNELS.games} channels beating their normal, or one video at ${BIG_SINGLE}x (has ${pr.channels})`);
      else if (!corroborates(item.corroboration)) add(`a single ${BIG_SINGLE}x video needs a corroboration from a Steam or Twitch pull: a before and after (two dated values with the url they came from) showing a rise`);
    }
  }

  if (sec === 'roblox' || sec === 'games') {
    const n = isNew({ ...(item.game || {}), name: (item.game && item.game.name) || item.subject }, ctx);
    if (!n.ok) add(`not new: ${n.why}`);
  }
  const kind = short ? 'short' : 'long';
  // Rising is judged on today's sweeps only when the caller gives them (ctx.freshIndex); older sweeps still resolve proof.
  const riseRows = ctx.freshIndex ? proofOf(kept, ctx.freshIndex).rows : pr.rows;
  const rises = risingOrOutside(item, riseRows, ctx.day, kind);
  if (!rises) add(`nothing beating their normal was posted in the last ${RISING_DAYS[kind]} days`);
  const nfu = notForUs(item, ctx.notForUs);
  if (nfu) add(`matches the not-for-us list: ${nfu}`);
  if (sec !== 'trends' && outside.length) add('uses a source outside ViewStats, which only trends may');
  if (!ACTIONS.includes(item.action)) add('has no action (play, build or channel)');

  const pitches = item.pitches || [];
  if (pitches.some((p) => p.audience === 'allout-game')) {
    if (item.onAllOut == null) add('an All Out game pitch needs onAllOut ("none" or an existing game)');
    else if (item.onAllOut === 'none') {
      if (item.onAllOutChecked !== true) add('onAllOut "none" needs onAllOutChecked: true, set only after reading allout-games.json and searching Roblox for it');
    } else {
      const names = ((ctx.allout && ctx.allout.games) || []).map((g) => g.name);
      if (!names.some((n) => norm(n) === norm(item.onAllOut))) add(`onAllOut names "${item.onAllOut}", which is not in the All Out games pull`);
      else if (!String(item.verdict || '').toLowerCase().includes(String(item.onAllOut).toLowerCase())) add(`the verdict must name the All Out game "${item.onAllOut}"`);
    }
  }
  for (const p of pitches) {
    if ((p.audience === 'ssundee' || p.audience === 'allout-game') && (GTA.test(pitchText(p)) || GTA.test(itemText(item)))) add(`GTA is never a ${p.audience} pitch`);
  }
  const plus = plusGtaPitches(item);
  if (plus.length > 1) add('at most one GTA pitch on SSundee Plus in a report');
  else if (plus.length === 1 && pr.beat.length < GTA_PLUS_MIN) add(`a GTA pitch on SSundee Plus needs ${GTA_PLUS_MIN} or more proof outliers (has ${pr.beat.length})`);
  return problems;
}

/** gateItem on each item, plus the report-level rule: at most one plus GTA pitch in the whole report. */
export function gateReport(items, ctx = {}) {
  const problems = [];
  let n = 0;
  for (const item of items || []) {
    problems.push(...gateItem(item, ctx));
    n += plusGtaPitches(item).length;
  }
  if (n > 1) problems.push(`report: at most one GTA pitch on SSundee Plus in a report (has ${n})`);
  return problems;
}

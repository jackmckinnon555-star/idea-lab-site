// Is the game still popular? Two readings, both set against the time his own videos on it were posted:
//
//   players    how many people are in the game now, against then (Steam or Roblox public counts)
//   audience   how many views new videos about the game are getting now, against then (the most-viewed
//              videos on the topic from the last year, each with its upload month)
//
// "Retained share" is now divided by then: 0.2 means a fifth of the players or the audience is left.
// His old videos on a game are evidence about the game as it was. When most of its audience has gone,
// they say little about a video posted next week. So lib/score.mjs ideaEstimate works the estimate
// out twice, with those videos counted in full and with them left out, and averages the two with the
// share that is left (`discount`) as the weight on the first. Nothing here reads the network.
import { quantile, rng } from './stats.mjs';

const DAY = 86400000;
export const dayNumber = (iso) => Math.floor(Date.parse(`${String(iso).slice(0, 10)}T00:00:00Z`) / DAY);
export const isoDay = (n) => new Date(n * DAY).toISOString().slice(0, 10);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthName = (n) => MONTHS[new Date(n * DAY).getUTCMonth()];
const round = (v, d = 2) => (Number.isFinite(v) ? Number(v.toFixed(d)) : null);
const geomean = (a) => Math.exp(a.reduce((s, v) => s + Math.log(v), 0) / a.length);

export const FRESH_DAYS = 60;   // his newest video on the game is younger than this: nothing to discount
export const MIN_AGE = 10;      // younger videos are still climbing and are left out
export const FLOOR = 0.05;      // his record never counts for less than a twentieth
export const COOLING = 0.5;     // "cooling": less than half the players or the audience is left
export const FADED = 0.25;      // "faded": less than a quarter is left. Such an idea comes out of the set, unless the game is still big
export const BIG_PLAYERS = 100000; // still very large: a game this size is warned as past its peak, never dropped
export const MOVING = 0.15;     // a 30-day change smaller than this reads as steady

/** "3mo ago", "4 months ago", "Streamed 2 weeks ago" -> { lo, hi } in days. */
export function ageRange(text) {
  const m = /(\d+)\s*(second|sec|minute|min|hour|hr|day|week|wk|month|mo|year|yr)s?\b/i.exec(String(text || ''));
  if (!m) return null;
  const n = Number(m[1]);
  const unit = m[2].toLowerCase();
  if (/sec|min|hour|hr/.test(unit)) return { lo: 0, hi: 1 };
  if (unit === 'day') return { lo: n, hi: n + 1 };
  if (/week|wk/.test(unit)) return { lo: 7 * n, hi: 7 * n + 7 };
  if (/month|mo/.test(unit)) return { lo: 30 * n, hi: 30 * n + 30 };
  return { lo: 365 * n, hi: 365 * n + 365 };
}

/**
 * Upload days for his catalogue rows (as day numbers): exact where a date was read, otherwise read off
 * the dated uploads on either side of it in upload order. Rows outside the dated stretch get none.
 */
export function uploadDays(rows) {
  const known = rows.filter((r) => r.published).map((r) => [r.rank, dayNumber(r.published)]).sort((a, b) => a[0] - b[0]);
  const out = new Map();
  for (const r of rows) {
    if (r.published) { out.set(r.id, dayNumber(r.published)); continue; }
    if (known.length < 2 || r.rank <= known[0][0] || r.rank >= known.at(-1)[0]) continue;
    let lo = 0; let hi = known.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (known[mid][0] <= r.rank) lo = mid; else hi = mid; }
    const [r0, d0] = known[lo]; const [r1, d1] = known[hi];
    out.set(r.id, Math.round(d0 + ((r.rank - r0) / (r1 - r0)) * (d1 - d0)));
  }
  return out;
}

/**
 * What a young video's views should be multiplied by to stand beside a settled one. `curve` is the
 * market model's age curve (a cubic in log(age + 1), fitted within channels); from 180 days a video
 * counts as settled.
 */
export function maturity(curve, age) {
  if (!Array.isArray(curve) || curve.length < 3 || !(age < 180)) return 1;
  const f = (a) => { const l = Math.log(a + 1); return curve[0] * l + curve[1] * l * l + curve[2] * l ** 3; };
  return Math.min(3, Math.max(1, Math.exp(f(180) - f(Math.max(age, 1)))));
}

/**
 * The year's most-viewed videos on a topic, by the month they were uploaded.
 * `results` are dated search rows ({ video_id, title, views, age_lo, age_hi }); `topic` keeps the ones
 * whose title names the game. Each video counts its views brought to a settled age, and no single
 * video counts past the list's 1-in-20 result, so one giant upload cannot be a month by itself.
 * Month 0 is the last 30 days (less the first MIN_AGE days, scaled up to a full month), month 1 is
 * 30 to 59 days ago, and so on back to month 12.
 */
export function audienceByMonth(results, { curve = null, topic = null } = {}) {
  const seen = new Set();
  const rows = [];
  for (const r of results) {
    if (seen.has(r.video_id) || !(r.views > 0) || r.age_lo == null || r.age_lo < MIN_AGE || r.age_lo >= 390) continue;
    if (topic && !topic.test(r.title)) continue;
    seen.add(r.video_id);
    rows.push({ id: r.video_id, month: Math.min(12, Math.floor(r.age_lo / 30)), v: r.views * maturity(curve, (r.age_lo + r.age_hi) / 2) });
  }
  const cap = rows.length >= 20 ? quantile(rows.map((r) => r.v), 0.95) : Infinity;
  for (const r of rows) r.v = Math.min(r.v, cap);
  return rows;
}
const monthSums = (rows) => {
  const sums = new Array(13).fill(0); const counts = new Array(13).fill(0);
  for (const r of rows) { sums[r.month] += r.v; counts[r.month] += 1; }
  sums[0] *= 30 / (30 - MIN_AGE); // the newest ten days are left out, so month 0 is scaled to a whole month
  return { sums, counts };
};
const nowRate = (sums) => (sums[0] * ((30 - MIN_AGE) / 30) + sums[1]) * (30 / (60 - MIN_AGE)); // days 10 to 59, per 30 days
const thenRate = (sums, from, to) => { let s = 0; for (let k = from; k <= to; k++) s += sums[k]; return s / (to - from + 1); };
const bestQuarter = (sums) => { let best = { rate: 0, from: 2, to: 4 }; for (let k = 2; k + 2 <= 12; k++) { const rate = thenRate(sums, k, k + 2); if (rate > best.rate) best = { rate, from: k, to: k + 2 }; } return best; };

/**
 * Views going to new videos on a topic now (the last two months) against then.
 * `then` is { from, to } in months ago (2 or more): the months his own videos on it were posted. Left
 * out, then is the topic's best three months in a row this year, which says whether it is past its
 * peak but is not used to discount anything.
 * The range comes from redrawing the list's videos 400 times.
 */
export function audienceShare(rows, { then = null, seed = 11 } = {}) {
  if (rows.length < 12) return { enough: false, n: rows.length };
  const { sums, counts } = monthSums(rows);
  const window = then || bestQuarter(sums);
  const was = thenRate(sums, window.from, window.to);
  const videosThen = counts.slice(window.from, window.to + 1).reduce((s, v) => s + v, 0);
  if (!(was > 0) || videosThen < 5) return { enough: false, n: rows.length, months: sums.map((v, k) => ({ ago: k, views: Math.round(v), videos: counts[k] })) };
  const is = nowRate(sums);
  const rand = rng(seed);
  const draws = [];
  for (let i = 0; i < 400; i++) {
    const s = monthSums(rows.map(() => rows[Math.floor(rand() * rows.length)])).sums;
    const w = thenRate(s, window.from, window.to);
    if (w > 0) draws.push(nowRate(s) / w);
  }
  return {
    enough: true, n: rows.length, basis: then ? 'his-window' : 'best-quarter', from: window.from, to: window.to,
    now: Math.round(is), then: Math.round(was), videos_now: counts[0] + counts[1], videos_then: videosThen,
    share: round(is / was, 3), lo: round(quantile(draws, 0.05), 3), hi: round(quantile(draws, 0.95), 3),
    months: sums.map((v, k) => ({ ago: k, views: Math.round(v), videos: counts[k] })),
  };
}

/**
 * Views on new videos in the last 30 days against the 30 before, as a fraction (-0.3 is down 30%),
 * with a range from redrawing the list 400 times. Null when either month has under five videos.
 * `clear` says the whole range is on one side of no change.
 */
export function audienceDirection(rows, { seed = 17 } = {}) {
  const { sums, counts } = monthSums(rows);
  if (counts[0] < 5 || counts[1] < 5 || !(sums[1] > 0)) return null;
  const rand = rng(seed);
  const draws = [];
  for (let i = 0; i < 400; i++) {
    const s = monthSums(rows.map(() => rows[Math.floor(rand() * rows.length)])).sums;
    if (s[1] > 0) draws.push(s[0] / s[1] - 1);
  }
  if (draws.length < 100) return null;
  const lo = quantile(draws, 0.05); const hi = quantile(draws, 0.95);
  return { change: round(sums[0] / sums[1] - 1, 3), lo: round(lo, 3), hi: round(hi, 3), clear: lo > 0 || hi < 0, videos: [counts[0], counts[1]] };
}

/**
 * A game's player counts as one dated series, oldest first: the tracker's monthly averages, numbers
 * read from a named page (`reads`, each with its source), our own earlier reads, and today's.
 */
export function playerSeries(reads = [], pullsOfGame = []) {
  const points = [];
  for (const r of reads) if (r.players > 0 && r.on) points.push({ day: dayNumber(/^\d{4}-\d{2}$/.test(r.on) ? `${r.on}-15` : r.on), players: r.players, what: r.what || 'read from the page', source: r.source, kind: r.kind === 'month' ? 'month' : 'read' });
  const latest = pullsOfGame.at(-1);
  if (latest) {
    const thisMonth = String(latest.read_at).slice(0, 7);
    for (const [month, players] of latest.monthly || []) if (month !== thisMonth && players > 0) points.push({ day: dayNumber(`${month}-15`), players, what: 'average players that month', source: latest.history_source, kind: 'month' });
  }
  for (const g of pullsOfGame) {
    const day = dayNumber(g.read_at);
    if (g.last30?.players > 0) points.push({ day: day - 15, players: g.last30.players, what: g.last30.what, source: g.history_source, kind: 'last30' });
    else if (g.now?.players > 0) points.push({ day, players: g.now.players, what: g.now.what, source: g.now.source || g.page, kind: 'live' });
  }
  return points.sort((a, b) => a.day - b.day);
}
/** The level on a day, on a straight line between the readings either side (on a log scale). None before the first reading. */
export function levelAt(series, day) {
  if (!series.length || day < series[0].day) return null;
  if (day >= series.at(-1).day) return series.at(-1).players;
  let i = 0;
  while (series[i + 1].day <= day) i += 1;
  const a = series[i]; const b = series[i + 1];
  const t = (day - a.day) / (b.day - a.day);
  return Math.exp(Math.log(a.players) + t * (Math.log(b.players) - Math.log(a.players)));
}
/** Players now against the days in `days` (his videos); with no days, against the series' own high point. */
export function playersShare(all, days = [], { since = null } = {}) {
  if (all.length < 2) return { enough: false, now: all.at(-1) || null };
  const now = all.at(-1);
  // Against his own videos the whole record is used; against "its high point", only the last year's.
  const series = days.length || since == null ? all : all.filter((p) => p.day >= since);
  const levels = days.map((d) => levelAt(series, d)).filter((v) => v > 0);
  if (days.length && levels.length) return { enough: true, basis: 'his-window', now, then: Math.round(geomean(levels)), share: round(now.players / geomean(levels), 4), points: series.length };
  if (days.length) return { enough: false, now };
  if (series.length < 2 || now.day - series[0].day < 14) return { enough: false, now };
  const peak = series.reduce((best, p) => (p.players > best.players ? p : best), series[0]);
  return { enough: true, basis: 'peak', now, then: peak.players, then_point: peak, share: round(now.players / peak.players, 4), points: series.length };
}

/**
 * Players now against the game's own best level in the last year, whatever months he posted in.
 * A month's average is preferred to a single high day, which on Roblox is usually a one-off event:
 * `baseline` says which was used ('best-month' or 'peak').
 */
export function bestLevelShare(all, { since = null } = {}) {
  const now = all.at(-1) || null;
  const series = since == null ? all : all.filter((p) => p.day >= since);
  const earlier = series.filter((p) => p !== now);
  if (!now || !earlier.length || now.day - earlier[0].day < 14) return { enough: false, now };
  const months = earlier.filter((p) => p.kind === 'month' || p.kind === 'last30');
  const pool = months.length ? months : earlier;
  const best = pool.reduce((b, p) => (p.players > b.players ? p : b), pool[0]);
  return { enough: true, baseline: months.length ? 'best-month' : 'peak', now, then: best.players, then_point: best, share: round(now.players / best.players, 4) };
}

/** The change in players over the last 30 days as a fraction (-0.42 is down 42%), or null when the readings do not reach back that far. */
export function change30(series) {
  const now = series.at(-1);
  if (!now) return null;
  const back = series.filter((p) => p.day <= now.day - 25 && p.day >= now.day - 45);
  if (!back.length) return null;
  const then = levelAt(series, now.day - 30) ?? back.at(-1).players;
  return then > 0 ? round(now.players / then - 1, 3) : null;
}

/** Everything the popularity check needs, indexed once per run. */
export function popularityContext(model, pulls) {
  const searchPulls = pulls.filter((p) => p.file === 'searches.json');
  const byQuery = new Map();
  for (const p of searchPulls) for (const s of p.searches || []) if (s.filter === 'year') byQuery.set(s.query, { ...s, read_at: s.read_at || p.read_at });
  const games = new Map();
  for (const p of pulls.filter((x) => x.file === 'players.json')) for (const g of p.games || []) { if (!games.has(g.key)) games.set(g.key, []); games.get(g.key).push({ ...g, read_at: g.read_at || p.read_at }); }
  const today = dayNumber(searchPulls.at(-1)?.read_at || model.day);
  // Our own daily player log (tools/log-players.mjs), handed in as one more pull: { 'roblox:<place>': [{ day, players }] }.
  const logged = pulls.filter((x) => x.file === 'players-log').at(-1)?.daily || {};
  const log = new Map(Object.entries(logged));
  return { byQuery, games, today, log, curve: model.market?.curves?.long?.age_curve || null, days: uploadDays(model.catalogRows || []), rows: model.catalogRows || [] };
}

/**
 * The popularity check for one idea.
 *   own      the idea's topic ({ match }), queries its `search` questions, players its counter
 *            ({ steam } or { roblox }, with optional `reads`)
 * Returns the two readings, the share that is left, and `discount`: what his old videos on the topic
 * should count for (1 when there is nothing to discount or nothing was measured).
 */
export function popularityFor(ctx, { own = null, queries = [], players = null } = {}) {
  const topic = own?.match ? new RegExp(own.match, 'i') : null;
  // When he posted it: his videos on the topic from the last year.
  const mine = topic ? ctx.rows.filter((r) => topic.test(r.title) && ctx.days.has(r.id)).map((r) => ctx.days.get(r.id)).filter((d) => ctx.today - d <= 365) : [];
  const newest = mine.length ? Math.max(...mine) : null;
  const old = mine.filter((d) => ctx.today - d >= FRESH_DAYS);
  const fresh = newest != null && ctx.today - newest < FRESH_DAYS;
  const his = mine.length ? { videos: mine.length, first: isoDay(Math.min(...mine)), last: isoDay(newest), label: Math.min(...mine) === newest || monthName(Math.min(...mine)) === monthName(newest) ? monthName(newest) : `${monthName(Math.min(...mine))} to ${monthName(newest)}` } : null;
  const window = old.length && !fresh ? { from: Math.max(2, Math.floor((ctx.today - Math.max(...old)) / 30)), to: Math.min(12, Math.floor((ctx.today - Math.min(...old)) / 30)) } : null;

  // Audience: the dated searches for this idea's questions, together.
  const found = queries.map((q) => ctx.byQuery.get(String(q).trim().toLowerCase())).filter(Boolean);
  let audience = null;
  let bestAudience = null;
  let audienceRows = null;
  if (found.length) {
    const rows = audienceByMonth(found.flatMap((s) => s.results), { curve: ctx.curve, topic });
    audienceRows = rows;
    const a = audienceShare(rows, { then: window });
    bestAudience = window ? audienceShare(rows, { then: null }) : a;
    const label = (k) => monthName(ctx.today - k * 30 - 15);
    audience = { ...a, sources: found.map((s) => ({ query: s.query, url: s.url, read_at: s.read_at })), ...(a.enough ? { then_label: a.from === a.to ? label(a.from) : `${label(a.to)} to ${label(a.from)}` } : {}), months: (a.months || []).map((m) => ({ ...m, label: label(m.ago) })) };
  }

  // Players.
  let people = null;
  let bestPeople = null;
  const direction = { players: null, audience: null, source: null };
  const key = players?.steam ? `steam:${players.steam}` : players?.roblox ? `roblox:${players.roblox}` : null;
  if (key) {
    const read = playerSeries(players.reads || [], ctx.games.get(key) || []);
    // Days from our own log fill in between the reads; a day that already has a read keeps it.
    const have = new Set(read.map((x) => x.day));
    const mine = (ctx.log?.get(key) || []).map((d) => ({ day: dayNumber(d.day), players: d.players, what: 'our own daily read', source: null, kind: 'live' })).filter((x) => x.players > 0 && !have.has(x.day) && x.day <= ctx.today);
    const series = [...read, ...mine].sort((a, b) => a.day - b.day);
    const p = playersShare(series, window ? old : [], { since: ctx.today - 365 });
    bestPeople = bestLevelShare(series, { since: ctx.today - 365 });
    // The direction over the last 30 days: a figure read from a tracker when one was saved, else our own readings.
    if (Number.isFinite(players.trend30?.change)) { direction.players = players.trend30.change; direction.source = players.trend30.source || null; }
    else { direction.players = change30(series); if (direction.players != null) direction.source = (ctx.games.get(key) || []).at(-1)?.history_source || (ctx.games.get(key) || []).at(-1)?.page || null; }
    const latest = (ctx.games.get(key) || []).at(-1);
    people = { ...p, key, page: latest?.page || null, history_source: latest?.history_source || null, series: series.slice(-14).map((x) => ({ day: isoDay(x.day), players: x.players, what: x.what, source: x.source || null })) };
    if (p.now) people.now = { day: isoDay(p.now.day), players: p.now.players, what: p.now.what, source: p.now.source || latest?.page || null };
    if (p.then_point) people.then_point = { day: isoDay(p.then_point.day), players: p.then_point.players, what: p.then_point.what, source: p.then_point.source || null };
  }

  const measured = [audience?.enough ? audience.share : null, people?.enough ? people.share : null].filter((v) => v > 0);
  const share = measured.length ? round(geomean(measured.map((v) => Math.min(v, 1))), 3) : null;
  const sinceHis = Boolean(window) && [audience, people].some((x) => x?.enough && x.basis === 'his-window');
  // Only readings set against his own videos discount his record; a reading against the game's peak is shown, not used.
  const againstHis = [audience, people].filter((x) => x?.enough && x.basis === 'his-window').map((x) => Math.min(x.share, 1));
  const discount = sinceHis ? round(Math.max(FLOOR, geomean(againstHis)), 3) : 1;

  // Is the game past its own best? This is a separate question from what his old videos are worth:
  // a game he covered a month after it launched can be "up on when he posted" and still far down.
  const fallen = [bestAudience?.enough ? bestAudience.share : null, bestPeople?.enough ? bestPeople.share : null].filter((v) => v > 0);
  const fallShare = fallen.length ? round(geomean(fallen.map((v) => Math.min(v, 1))), 3) : null;
  const slimBest = (b) => (b?.enough ? { enough: true, share: b.share, baseline: b.baseline || b.basis, then: b.then, then_point: b.then_point ? { day: isoDay(b.then_point.day), players: b.then_point.players, what: b.then_point.what, source: b.then_point.source || null } : undefined } : null);
  const fall = { players: slimBest(bestPeople), audience: slimBest(bestAudience), share: fallShare };
  // A month of search results is a small sample, so the audience's direction is only stated when the
  // whole likely range sits on one side of "no change".
  const drift = audienceRows ? audienceDirection(audienceRows) : null;
  if (drift) direction.audience_range = drift;
  if (drift?.clear) direction.audience = drift.change;
  if (direction.source == null && direction.audience != null) direction.source = audience?.sources?.[0]?.url || null;

  // The rule (owner, 2 Dec 2026): fall and size together. Under a quarter of its best is dropped,
  // unless the game is still very large, which is warned as past its peak and is never a first pick.
  const levels = [share, fallShare].filter((v) => v != null);
  const ruleShare = levels.length ? Math.min(...levels) : null;
  const big = (people?.now?.players ?? 0) >= BIG_PLAYERS;
  const low = ruleShare != null && ruleShare < FADED;
  return { his, fresh, window, audience, players: people, share, discount, fall, rule_share: ruleShare, big, direction, baseline: fall.players?.baseline || null, past_peak: low && big, cooling: ruleShare != null && ruleShare < COOLING, faded: low && !big };
}

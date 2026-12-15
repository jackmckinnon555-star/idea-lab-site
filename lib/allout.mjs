// What samples of All Out's public game list say about how games do there: how many plays a game
// gets a day, how long a play lasts, what a new game's first week looks like and what is left of it
// a month later. Pure functions; tools/pull-allout.mjs does the reading and the writing.
//
// A "play" is one count on the platform's own running total for a game. The collector samples about
// once an hour but not every hour of every day, so everything here is worked out from the time
// between two samples, never from a count of samples: plays a day is the change in the running total
// over the time that passed, and player-minutes is the area under the players-in-game line.
import { benjaminiHochberg, mean, median, quantile, rank, rng, shuffle } from './stats.mjs';

export const DAY = 86400e3;
export const WEEK_DAYS = 7;
export const LATER = [21, 28];    // "a month on": days 22 to 28 after a game went public
export const MIN_PLAYS = 200;     // plays needed before minutes per play is worked out
export const NEAR = 12 * 3600e3;  // how far a sample may sit from the moment asked for
export const SEEN_SOON = DAY;     // a launch counts as watched if we saw the game within a day of it going public
export const HOLD_MIN_PLAYS = 100; // plays a day before a game counts in "what holds a play longest"
export const HOLD_MIN_GAMES = 8;   // games a tag needs, with and without it, before it is tested

const round = (v, d = 0) => (v == null || !Number.isFinite(v) ? null : Number(v.toFixed(d)));
const isPublic = (r) => r.visibility == null || /public/i.test(String(r.visibility));

/** The point of a game's series nearest a moment, or null when none is within `within`. */
function nearest(points, t, within = NEAR) {
  let best = null;
  for (const p of points) { const gap = Math.abs(p.t - t); if (gap <= within && (!best || gap < best.gap)) best = { ...p, gap }; }
  return best;
}
/** Plays and player-minutes between two moments of a game's series (trapezoids between samples). */
function between(points, from, to) {
  const inside = points.filter((p) => p.t >= from - 1 && p.t <= to + 1);
  if (inside.length < 2) return null;
  let minutes = 0;
  for (let i = 1; i < inside.length; i++) minutes += ((inside[i].ccu + inside[i - 1].ccu) / 2) * ((inside[i].t - inside[i - 1].t) / 60e3);
  return { plays: Math.max(0, inside.at(-1).plays - inside[0].plays), minutes, days: (inside.at(-1).t - inside[0].t) / DAY };
}

/**
 * `rows` is every saved sample row, oldest first (one per game per sample, as the collector saved them).
 * Returns { games: Map(id -> figures), market }.
 */
export function alloutMarket(rows, { seed = 5, perms = 2000 } = {}) {
  const games = new Map();
  const stamps = new Map();
  for (const r of rows) {
    if (!isPublic(r)) continue;
    const t = Date.parse(r.ts);
    stamps.set(t, (stamps.get(t) || 0) + (r.ccu || 0));
    let g = games.get(r.id);
    if (!g) { g = { id: r.id, points: [] }; games.set(r.id, g); }
    Object.assign(g, { categories: r.categories || [], firstPublicAt: r.firstPublicAt || null, max: r.maxPlayersPerInstance ?? null, likes: r.likes ?? null, dislikes: r.dislikes ?? null, rec: r.rec_rank ?? null });
    g.points.push({ t, plays: r.totalPlays ?? 0, ccu: r.ccu || 0 });
  }
  const times = [...stamps.keys()].sort((a, b) => a - b);
  const first = times[0];
  const last = times.at(-1);
  const weekFrom = last - WEEK_DAYS * DAY;
  const platformOver = (from, to) => {
    let plays = 0;
    for (const g of games.values()) { const b = between(g.points, from, to); if (b) plays += b.plays; }
    const inside = times.filter((t) => t >= from && t <= to);
    let area = 0;
    for (let i = 1; i < inside.length; i++) area += ((stamps.get(inside[i]) + stamps.get(inside[i - 1])) / 2) * (inside[i] - inside[i - 1]);
    const span = inside.length > 1 ? inside.at(-1) - inside[0] : 0;
    return { plays_day: span ? round(plays / (span / DAY)) : null, players_avg: span ? round(area / span) : null, games: [...games.values()].filter((g) => g.points.some((p) => p.t >= from && p.t <= to)).length, from: new Date(inside[0] ?? from).toISOString(), to: new Date(inside.at(-1) ?? to).toISOString() };
  };

  const out = new Map();
  for (const g of games.values()) {
    const w = between(g.points, weekFrom, last);
    const t0 = g.points[0].t;
    const publicAt = g.firstPublicAt ? Date.parse(g.firstPublicAt) : null;
    // A launch we watched: the game appeared after the collector's first sample, within a day of going public.
    const watched = publicAt != null && t0 > first + 3600e3 && t0 - publicAt >= -3600e3 && t0 - publicAt <= SEEN_SOON;
    let week1 = null; let later = null; let month = null;
    if (watched) {
      const end = nearest(g.points, t0 + WEEK_DAYS * DAY);
      if (end) week1 = Math.max(0, end.plays - g.points[0].plays) * ((WEEK_DAYS * DAY) / (end.t - t0));
      const a = nearest(g.points, t0 + LATER[0] * DAY); const b = nearest(g.points, t0 + LATER[1] * DAY);
      if (a && b && b.t > a.t) later = Math.max(0, b.plays - a.plays) / ((b.t - a.t) / DAY);
      // Plays in the first four weeks, so the first week can be read as a share of the first month.
      if (b) month = Math.max(0, b.plays - g.points[0].plays);
    }
    const votes = (g.likes ?? 0) + (g.dislikes ?? 0);
    out.set(g.id, {
      on_now: g.points.at(-1).t === last,
      plays_day: w && w.days >= 1 ? round(w.plays / w.days) : null, days_counted: w ? round(w.days, 1) : 0,
      minutes_per_play: w && w.plays >= MIN_PLAYS ? round(w.minutes / w.plays, 1) : null,
      like_pct: votes >= 20 ? round((100 * g.likes) / votes) : null, votes,
      recommended: g.rec != null, max_players: g.max, categories: g.categories,
      public_since: g.firstPublicAt ? String(g.firstPublicAt).slice(0, 10) : null, watched_launch: watched,
      week1_plays: week1 == null ? null : round(week1), later_plays_day: later == null ? null : round(later),
      held: week1 > 0 && later != null ? round(later / (week1 / WEEK_DAYS), 3) : null,
      week1_share: week1 != null && month > 0 ? round(Math.min(1, week1 / month), 3) : null,
    });
  }

  const all = [...out.entries()].map(([id, g]) => ({ id, ...g }));
  const live = all.filter((g) => g.on_now && g.plays_day != null);
  const total = live.reduce((s, g) => s + g.plays_day, 0);
  const byPlays = [...live].sort((a, b) => b.plays_day - a.plays_day);
  const share = (list) => (total ? round(list.reduce((s, g) => s + g.plays_day, 0) / total, 3) : null);
  const fresh = all.filter((g) => g.week1_plays != null);
  const month = fresh.filter((g) => g.later_plays_day != null);
  const q = (list, p) => (list.length ? round(quantile(list, p)) : null);

  // Does a tag go with more plays? Games with it against games without, by rank, shuffled.
  const rand = rng(seed);
  const ranks = rank(live.map((g) => g.plays_day));
  const tags = [...new Set(live.flatMap((g) => g.categories))].sort();
  const tagRows = tags.map((tag) => {
    const has = live.map((g) => g.categories.includes(tag));
    const diff = (flags) => mean(ranks.filter((_, i) => flags[i])) - mean(ranks.filter((_, i) => !flags[i]));
    const observed = diff(has);
    let extreme = 0;
    for (let k = 0; k < perms; k++) if (Math.abs(diff(shuffle(has, rand))) >= Math.abs(observed) - 1e-12) extreme += 1;
    const mine = live.filter((_, i) => has[i]);
    const rest = live.filter((_, i) => !has[i]);
    const minutes = mine.map((g) => g.minutes_per_play).filter((v) => v != null);
    // What is left a month on, for the launches we watched: games with the tag against games without.
    const heldWith = month.filter((g) => g.categories.includes(tag)).map((g) => g.held).filter((v) => v != null);
    const heldRest = month.filter((g) => !g.categories.includes(tag)).map((g) => g.held).filter((v) => v != null);
    return { tag, games: mine.length, share: share(mine), median_plays_day: round(median(mine.map((g) => g.plays_day))), rest_median_plays_day: round(median(rest.map((g) => g.plays_day))), median_minutes: minutes.length >= 5 ? round(median(minutes), 1) : null, p: round((extreme + 1) / (perms + 1), 4), launches: heldWith.length, held_median: heldWith.length >= 5 ? round(median(heldWith), 3) : null, rest_held_median: heldRest.length >= 5 ? round(median(heldRest), 3) : null };
  });
  const qs = benjaminiHochberg(tagRows.map((t) => t.p));
  tagRows.forEach((t, i) => { t.q = round(qs[i], 4); });
  tagRows.sort((a, b) => (b.share ?? 0) - (a.share ?? 0));

  // What holds a play longest? Minutes per play by tag, among games busy enough for the figure to be
  // steady: games with the tag against games without it, on the logarithm, shuffled. A long play and a
  // busy game are different things (the busiest games are short rounds played again and again), so
  // this is read beside plays a day, never instead of it.
  const busy = live.filter((g) => g.minutes_per_play != null && g.plays_day >= HOLD_MIN_PLAYS);
  const logs = busy.map((g) => Math.log(g.minutes_per_play));
  const holdRows = tags.map((tag) => {
    const has = busy.map((g) => g.categories.includes(tag));
    const n = has.filter(Boolean).length;
    if (n < HOLD_MIN_GAMES || busy.length - n < HOLD_MIN_GAMES) return null;
    const diff = (flags) => mean(logs.filter((_, i) => flags[i])) - mean(logs.filter((_, i) => !flags[i]));
    const observed = diff(has);
    let extreme = 0;
    for (let k = 0; k < perms; k++) if (Math.abs(diff(shuffle(has, rand))) >= Math.abs(observed) - 1e-12) extreme += 1;
    return { tag, games: n, median_minutes: round(median(busy.filter((_, i) => has[i]).map((g) => g.minutes_per_play)), 1), against_rest: round(Math.exp(observed), 2), p: round((extreme + 1) / (perms + 1), 4) };
  }).filter(Boolean).sort((a, b) => b.median_minutes - a.median_minutes);
  const holds = busy.length >= 2 * HOLD_MIN_GAMES ? { min_plays_day: HOLD_MIN_PLAYS, games: busy.length, median_minutes: round(median(busy.map((g) => g.minutes_per_play)), 1), rows: holdRows } : null;

  const now = platformOver(weekFrom, last);
  const then = last - first >= 3 * WEEK_DAYS * DAY ? platformOver(first, first + WEEK_DAYS * DAY) : null;
  const market = {
    window: { from: new Date(first).toISOString(), to: new Date(last).toISOString(), days: round((last - first) / DAY), samples: times.length },
    week: { from: now.from, to: now.to },
    games: live.length, plays_day: now.plays_day, players_avg: now.players_avg, then,
    top: byPlays.slice(0, 3).map((g) => g.id),
    share_top1: share(byPlays.slice(0, 1)), share_top10: share(byPlays.slice(0, 10)),
    recommended: { games: live.filter((g) => g.recommended).length, share: share(live.filter((g) => g.recommended)) },
    plays_day_median: q(live.map((g) => g.plays_day), 0.5), plays_day_p90: q(live.map((g) => g.plays_day), 0.9),
    over_1000: live.filter((g) => g.plays_day >= 1000).length,
    minutes_median: round(median(live.map((g) => g.minutes_per_play).filter((v) => v != null)), 1),
    new_games: {
      n: fresh.length,
      week1: { p25: q(fresh.map((g) => g.week1_plays), 0.25), p50: q(fresh.map((g) => g.week1_plays), 0.5), p75: q(fresh.map((g) => g.week1_plays), 0.75), p90: q(fresh.map((g) => g.week1_plays), 0.9) },
      month: month.length >= 10 ? {
        n: month.length, plays_day_median: q(month.map((g) => g.later_plays_day), 0.5), plays_day_p90: q(month.map((g) => g.later_plays_day), 0.9),
        held_median: round(median(month.map((g) => g.held).filter((v) => v != null)), 3),
        held_p75: round(quantile(month.map((g) => g.held).filter((v) => v != null), 0.75), 3),
        held_p90: round(quantile(month.map((g) => g.held).filter((v) => v != null), 0.9), 3),
        week1_share_median: round(median(month.map((g) => g.week1_share).filter((v) => v != null)), 3),
        over_100: month.filter((g) => g.later_plays_day >= 100).length, over_1000: month.filter((g) => g.later_plays_day >= 1000).length,
      } : null,
    },
    tags: tagRows,
    holds,
  };
  return { games: out, market };
}

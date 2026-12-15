// What measured thumbnails say: do his brighter, more colourful or busier thumbnails go with more
// views, do the most-viewed monster videos in search lean one way, and where does a draft sit
// among them. Pure functions; tools/thumb-stats.py does the measuring and keeps only the figures.
//
// Three measures are used, each from the picture shrunk to 160 x 90:
//   luma    average brightness, 0 (black) to 1 (white)
//   colour  colourfulness (Hasler and Susstrunk 2003)
//   edges   average edge strength, a standard stand-in for clutter
// They describe the whole picture, not what is in it, so they can say "dark" or "busy" but never
// "the monster is hard to see". Nothing here feeds an idea's estimate.
import { mean, median, normalCdf, quantile, rng, sd, solveSpd } from './stats.mjs';

export const MEASURES = [
  { key: 'luma', label: 'Brightness', low: 'darker', high: 'brighter' },
  { key: 'colour', label: 'Colour', low: 'duller', high: 'more colourful' },
  { key: 'edges', label: 'Clutter', low: 'plainer', high: 'busier' },
];
export const CONTROLS = 40;     // his commonest title words and pairs, held fixed so a game's look is not read as the look's effect
export const RECENT = 600;      // "his recent uploads": about two and a half years of posting
const KEYS = MEASURES.map((m) => m.key);
const round = (v, d = 2) => (v == null || !Number.isFinite(v) ? null : Number(v.toFixed(d)));
const ok = (s) => s && !s.missing && KEYS.every((k) => Number.isFinite(s[k]));

/** Weighted least squares with an intercept. Returns the coefficients of X's columns. */
export function wls(X, y, w = null) {
  const n = X.length;
  const p = X[0].length;
  const W = w || new Array(n).fill(1);
  const sw = W.reduce((s, v) => s + v, 0);
  const mu = new Array(p).fill(0);
  let my = 0;
  for (let i = 0; i < n; i++) { my += W[i] * y[i]; for (let j = 0; j < p; j++) mu[j] += W[i] * X[i][j]; }
  my /= sw;
  for (let j = 0; j < p; j++) mu[j] /= sw;
  const A = Array.from({ length: p }, () => new Array(p).fill(0));
  const b = new Array(p).fill(0);
  for (let i = 0; i < n; i++) {
    const yi = y[i] - my;
    for (let j = 0; j < p; j++) {
      const xj = X[i][j] - mu[j];
      if (xj === 0) continue;
      b[j] += W[i] * xj * yi;
      for (let k = 0; k <= j; k++) A[j][k] += W[i] * xj * (X[i][k] - mu[k]);
    }
  }
  for (let j = 0; j < p; j++) { for (let k = 0; k < j; k++) A[k][j] = A[j][k]; A[j][j] += 1e-8 * (A[j][j] || 1) + 1e-10; }
  return solveSpd(A, b);
}

const clip = (values) => { const lo = quantile(values, 0.05); const hi = quantile(values, 0.95); return values.map((v) => Math.max(lo, Math.min(hi, v))); };
const zOf = (values) => { const m = mean(values); const s = sd(values) || 1; return { m, s, z: values.map((v) => (v - m) / s) }; };

/** Coefficients with a bootstrap range. `groups` (one label per row) resamples whole groups, so one channel cannot own the result. */
function effects(X, y, w, { reps = 300, seed = 21, groups = null } = {}) {
  const beta = wls(X, y, w);
  const rand = rng(seed);
  const n = X.length;
  const byGroup = groups ? [...groups.reduce((m, g, i) => m.set(g, [...(m.get(g) || []), i]), new Map()).values()] : null;
  const boots = [];
  for (let r = 0; r < reps; r++) {
    const idx = [];
    if (byGroup) while (idx.length < n) idx.push(...byGroup[Math.floor(rand() * byGroup.length)]);
    else for (let i = 0; i < n; i++) idx.push(Math.floor(rand() * n));
    try { boots.push(wls(idx.map((i) => X[i]), idx.map((i) => y[i]), w ? idx.map((i) => w[i]) : null)); } catch { /* a resample with a constant column: skip it */ }
  }
  return KEYS.map((key, j) => {
    const col = boots.map((b) => b[j]);
    const s = sd(col) || 1e-9;
    const z = beta[j] / s;
    return { key, per_sd: round(Math.exp(beta[j])), lo: round(Math.exp(quantile(col, 0.05))), hi: round(Math.exp(quantile(col, 0.95))), p: round(2 * (1 - normalCdf(Math.abs(z))), 4) };
  });
}

/**
 * His own uploads: does a brighter, more colourful or busier thumbnail go with running above his
 * normal at the time? Every measure is in standard deviations, his commonest title words are held
 * fixed, recent uploads count more, and the extreme tenth of results is pulled in so no one freak
 * video decides it.
 */
export function hisThumbs(rows, stats, { seed = 21, reps = 300 } = {}) {
  const have = rows.filter((r) => ok(stats[r.id]));
  if (have.length < 200) return null;
  const count = new Map();
  for (const r of have) for (const g of r.g || []) count.set(g, (count.get(g) || 0) + r.w);
  const controls = [...count].sort((a, b) => b[1] - a[1]).slice(0, CONTROLS).map(([g]) => g);
  const fit = (list, weighted) => {
    const zs = KEYS.map((k) => zOf(list.map((r) => stats[r.id][k])));
    const X = list.map((r, i) => [...zs.map((z) => z.z[i]), ...controls.map((g) => (r.g?.has(g) ? 1 : 0))]);
    const y = clip(list.map((r) => r.resid));
    return { effects: effects(X, y, weighted ? list.map((r) => r.w) : null, { seed, reps }), sd: Object.fromEntries(KEYS.map((k, j) => [k, round(zs[j].s, 4)])), mean: Object.fromEntries(KEYS.map((k, j) => [k, round(zs[j].m, 4)])) };
  };
  const all = fit(have, true);
  const recentRows = have.slice(-RECENT);
  const recent = recentRows.length >= 200 ? fit(recentRows, false) : null;
  // The plain cut behind the regression: his brightest third against his darkest third, recent uploads only.
  const thirds = KEYS.map((key) => {
    const sorted = [...recentRows].sort((a, b) => stats[a.id][key] - stats[b.id][key]);
    const k = Math.floor(sorted.length / 3);
    const low = sorted.slice(0, k); const high = sorted.slice(-k);
    return { key, low: round(Math.exp(median(low.map((r) => r.resid)))), high: round(Math.exp(median(high.map((r) => r.resid)))), n: k };
  });
  return { n: have.length, of: rows.length, controls: controls.length, ...all, recent: recent ? { n: recentRows.length, effects: recent.effects } : null, thirds };
}

/**
 * The most-viewed results of the gallery's searches: inside one search, with the video's age allowed
 * for, do the brighter, more colourful or busier thumbnails have more views? Each video counts once,
 * and the range resamples whole channels.
 */
export function poolThumbs(searches, stats, { seed = 22, reps = 300 } = {}) {
  const seen = new Set();
  const X = []; const y = []; const groups = []; const values = [];
  let queries = 0;
  for (const s of searches) {
    const list = (s.results || []).filter((r) => r.views > 0 && ok(stats[r.video_id]) && !seen.has(r.video_id) && (r.duration_sec ?? 600) > 61 && Number.isFinite((r.age_lo + r.age_hi) / 2) && (r.age_lo + r.age_hi) / 2 >= 7);
    if (list.length < 20) continue;
    queries += 1;
    for (const r of list) seen.add(r.video_id);
    // Views against age inside this search: older videos have had longer to collect them.
    const la = list.map((r) => Math.log((r.age_lo + r.age_hi) / 2));
    const lv = list.map((r) => Math.log(r.views));
    const [slope] = wls(la.map((v) => [v]), lv);
    const ma = mean(la); const mv = mean(lv);
    const resid = clip(lv.map((v, i) => v - mv - slope * (la[i] - ma)));
    const zs = KEYS.map((k) => zOf(list.map((r) => stats[r.video_id][k])));
    list.forEach((r, i) => { X.push(zs.map((z) => z.z[i])); y.push(resid[i]); groups.push(r.channel_id || r.channel || r.video_id); values.push(stats[r.video_id]); });
  }
  if (X.length < 100) return null;
  return { n: X.length, queries, channels: new Set(groups).size, effects: effects(X, y, null, { seed, reps, groups }), values };
}

/** Share of a list at or below a value, 0 to 1. */
export const shareBelow = (list, v) => (list.length ? list.filter((q) => q <= v).length / list.length : null);

/**
 * Where a measured draft sits among the picks, the search results and his recent uploads: for each
 * measure, the share of each group at or below the draft, and the group's middle half.
 */
export function placeDraft(draft, { picks = [], pool = [], his = [] } = {}) {
  if (!ok(draft)) return null;
  return MEASURES.map((m) => {
    const v = draft[m.key];
    const row = { ...m, value: round(v, 3), picks: picks.map((p) => ({ id: p.id, title: p.title, value: round(p.stats[m.key], 3) })) };
    const place = (list) => (list.length >= 5 ? { below: round(shareBelow(list, v)), p25: round(quantile(list, 0.25), 3), p50: round(median(list), 3), p75: round(quantile(list, 0.75), 3), lo: round(quantile(list, 0.02), 3), hi: round(quantile(list, 0.98), 3), n: list.length } : null);
    row.among_picks = place(picks.map((p) => p.stats[m.key]));
    row.among_pool = place(pool.map((s) => s[m.key]));
    row.among_his = place(his.map((s) => s[m.key]));
    if (draft.as_measured && Number.isFinite(draft.as_measured[m.key])) row.as_measured = round(draft.as_measured[m.key], 3);
    return row;
  });
}

/** Everything the gallery page shows about measured thumbnails, or null when none have been measured. */
export function thumbStudy({ stats, local = {}, rows = [], searches = [], picks = [], draftName = null }) {
  if (!stats || !Object.keys(stats).length) return null;
  const his = hisThumbs(rows, stats);
  const pool = poolThumbs(searches, stats);
  const measuredPicks = picks.filter((p) => ok(stats[p.id])).map((p) => ({ ...p, stats: stats[p.id] }));
  const recentHis = rows.slice(-RECENT).map((r) => stats[r.id]).filter(ok);
  const mine = draftName ? local[draftName] : null;
  const rowsOut = mine ? placeDraft(mine, { picks: measuredPicks, pool: pool?.values || [], his: recentHis }) : null;
  const { values: _v, ...poolOut } = pool || {};
  // `undim`: the draft was captured under a see-through dark layer and scaled back up by this much (tools/thumb-stats.py).
  return { measured: Object.values(stats).filter(ok).length, his, pool: pool ? poolOut : null, picks: measuredPicks.length, recent: recentHis.length, draft: rowsOut ? { rows: rowsOut, undim: mine.undim ?? null, measured_on: mine.measured_on ?? null } : null };
}

// How a Shorts format runs on the channels that use it, each Short against its own channel's normal
// Short (owner, 7 Dec 2026: "Format beats its channels"). The data is each channel's Shorts tab
// (tools/pull-short-tabs.mjs): its newest Shorts with the views YouTube shows. Inside every tab a
// Short's number is how far its views sit from the channel's average (on a log scale), so a big channel
// and a small one count alike. The format's Shorts are then tested against Shorts picked at random
// from the same tabs, as the trend test does for long videos (lib/score.mjs trendLift).
//
// The Shorts a search found are left out: they are why we read that channel at all, and they were
// found because they were big. What is left is every other Short in that format the channel made.
import { mean, normalCdf, quantile, rng, sum } from './stats.mjs';

const MIN_TAB = 8; // Shorts a channel needs before its normal means anything
const MIN_HITS = 5;
const MIN_CHANNELS = 3;
const CLIP = 2.5; // a single Short far off its channel's normal counts as this much at most (log scale)
const round = (v, d = 2) => (Number.isFinite(v) ? Number(v.toFixed(d)) : null);
const clip = (v) => Math.max(-CLIP, Math.min(CLIP, v));

/** The newest saved read of each channel's Shorts tab. */
export function latestTabs(pulls = []) {
  const by = new Map();
  for (const p of pulls) if (p.file === 'short-tabs.json') for (const t of p.channels || []) {
    const day = t.read_at || p.read_at || '';
    const was = by.get(t.channel_id);
    if (!was || day >= (was.read_at || '')) by.set(t.channel_id, { ...t, read_at: day });
  }
  return [...by.values()];
}

/** Every Short a Shorts search listed or opened (tools/pull-shorts.mjs). */
export function searchFound(pulls = []) {
  const ids = new Set();
  for (const p of pulls) if (p.file === 'shorts.json') {
    for (const a of p.asks || []) for (const r of a.rows || []) ids.add(r.video_id);
    for (const v of p.videos || []) ids.add(v.video_id);
  }
  return ids;
}

/**
 * The read of one format: `pattern` is what its titles carry. Returns the multiple on the channels'
 * normal Short with a range, the chance the format runs above it, and how many Shorts and channels
 * it rests on; `enough: false` and no chance when there are too few.
 */
export function formatRead(pattern, tabs = [], { exclude = new Set(), perms = 4000, seed = 7 } = {}) {
  const re = pattern instanceof RegExp ? pattern : new RegExp(pattern, 'i');
  const pages = [];
  for (const t of tabs) {
    const rows = (t.shorts || []).filter((s) => Number(s.views_shown) > 0);
    if (rows.length < MIN_TAB) continue;
    const logs = rows.map((s) => Math.log(Number(s.views_shown)));
    const centre = mean(logs);
    const all = logs.map((v) => clip(v - centre));
    const hit = rows.map((s, i) => [s, all[i]]).filter(([s]) => re.test(s.title || '') && !exclude.has(s.video_id)).map(([, v]) => v);
    if (hit.length) pages.push({ channel: t.channel_id, all, hit });
  }
  const n = sum(pages.map((p) => p.hit.length));
  const base = { pattern: re.source, n, channels: pages.length, chance_above: null };
  if (n < MIN_HITS || pages.length < MIN_CHANNELS) return { ...base, enough: false };
  const weights = pages.map((p) => Math.sqrt(p.hit.length));
  const total = sum(weights);
  const observed = sum(pages.map((p, i) => weights[i] * mean(p.hit))) / total;
  const rand = rng(seed);
  const nulls = [];
  let extreme = 0;
  for (let k = 0; k < perms; k++) {
    let s = 0;
    pages.forEach((p, i) => {
      const pool = [...p.all];
      let got = 0;
      for (let j = 0; j < p.hit.length; j++) { const r = j + Math.floor(rand() * (pool.length - j)); [pool[j], pool[r]] = [pool[r], pool[j]]; got += pool[j]; }
      s += (weights[i] * got) / p.hit.length;
    });
    nulls.push(s / total);
    if (Math.abs(s / total) >= Math.abs(observed) - 1e-12) extreme += 1;
  }
  const nullMean = mean(nulls);
  const nullSd = Math.sqrt(mean(nulls.map((v) => (v - nullMean) ** 2)));
  const z = nullSd > 0 ? (observed - nullMean) / nullSd : 0;
  return {
    ...base,
    enough: true,
    lift: round(Math.exp(observed - nullMean)),
    lo: round(Math.exp(observed - quantile(nulls, 0.95))),
    hi: round(Math.exp(observed - quantile(nulls, 0.05))),
    p: round((extreme + 1) / (perms + 1), 4),
    chance_above: round(normalCdf(z), 3),
  };
}

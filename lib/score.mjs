// Turn the fitted models into the evidence an idea card shows. Nothing here is typed by hand:
// every figure comes from data/model/<day>/model.json, which tools/fit-model.mjs writes.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './ledger.mjs';
import { COLUMNS, rowFrom } from './features.mjs';
import { bayesRegression, mean, normalCdf, pool, quantile, rng, sum } from './stats.mjs';
import { catalogTest, fitTitleModel, grams } from './catalog.mjs';
import { sequenceShift } from './sequence.mjs';

const round = (v, d = 2) => (Number.isFinite(v) ? Number(v.toFixed(d)) : null);

/** The newest fitted model on or before `day` (default: the newest there is). */
export function loadModel(day = '9999-12-31') {
  const dir = join(ROOT, 'data', 'model');
  const days = existsSync(dir) ? readdirSync(dir).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= day).sort() : [];
  if (!days.length) return null;
  const at = join(dir, days.at(-1));
  const catalogFile = join(at, 'catalog-residuals.json');
  // Old models have no catalogue; everything that uses it checks for that.
  const catalogRows = existsSync(catalogFile) ? JSON.parse(readFileSync(catalogFile, 'utf8')).map((r) => ({ ...r, g: grams(r.title) })) : [];
  return { ...JSON.parse(readFileSync(join(at, 'model.json'), 'utf8')), residuals: JSON.parse(readFileSync(join(at, 'scan-residuals.json'), 'utf8')), catalogRows };
}

const GROUPS = [
  ['platform', (k) => k.startsWith('platform:')],
  ['format', (k) => k.startsWith('format:')],
  ['session', (k) => k.startsWith('session:')],
  ['lobby', (k) => k === 'group_size' || k === 'big_lobby'],
];
const groupOf = (key) => (GROUPS.find(([, test]) => test(key)) || [key])[0];

function driverLabel(group, attrs, fit) {
  if (group === 'platform') return attrs.platform;
  if (group === 'format') return `${attrs.format.replace(/-/g, ' ')} format`;
  if (group === 'session') return attrs.session === 'series' ? 'part of a series' : attrs.session === 'grind' ? 'open-ended grind' : 'one sitting with a clear end';
  if (group === 'lobby') return `lobby of ${attrs.group_size}`;
  const col = fit.effects.find((e) => e.key === group);
  return col ? col.label : group;
}

/**
 * What the channel model expects from a video with these attributes, as a multiple of his normal.
 * attrs: { platform, format, session, group_size, title, spends_money, clear_winner, thumb_before_after, big_ip, duration_min? }
 */
export function fitEstimate(model, attrs, { game = null } = {}) {
  const fit = model.fit;
  const row = rowFrom(attrs, { ageDays: 60, weekend: 0 });
  // Things an idea cannot know yet (age, date, weekday, and length unless given) sit at his average, so they add nothing.
  COLUMNS.forEach((c, j) => { if (c.free || c.key === 'weekend' || (c.key === 'duration_log' && !attrs.duration_min)) row[j] = fit.typical[j]; });
  const delta = row.map((v, j) => (fit.free[j] ? 0 : v - fit.typical[j]));
  const total = (beta) => delta.reduce((s, d, j) => s + d * beta[j], 0);
  const draws = fit.boot.map(total);

  const byGroup = new Map();
  COLUMNS.forEach((c, j) => { if (fit.free[j] || delta[j] === 0) return; const g = groupOf(c.key); if (!byGroup.has(g)) byGroup.set(g, []); byGroup.get(g).push(j); });
  const drivers = [...byGroup].map(([g, cols]) => {
    const part = (beta) => cols.reduce((s, j) => s + delta[j] * beta[j], 0);
    const here = part(fit.beta);
    const d = fit.boot.map(part);
    return { label: driverLabel(g, attrs, fit), multiplier: round(Math.exp(here), 2), lo: round(Math.exp(quantile(d, 0.05)), 2), hi: round(Math.exp(quantile(d, 0.95)), 2), stable: d.filter((v) => Math.sign(v) === Math.sign(here)).length / d.length >= 0.9, present: cols.some((j) => row[j] > 0) };
  }).filter((d) => Math.abs(d.multiplier - 1) >= 0.03).sort((a, b) => Math.abs(Math.log(b.multiplier)) - Math.abs(Math.log(a.multiplier)));

  // His own videos the model treats as most alike: distance measured in the model's own units (effect on views).
  const want = String(game || '').toLowerCase();
  const near = fit.videos.map((v) => ({ v, same: want && String(v.game || '').toLowerCase().includes(want) ? 0 : 1, d: v.row.reduce((s, x, j) => (fit.free[j] || COLUMNS[j].key === 'weekend' || COLUMNS[j].key === 'duration_log' ? s : s + Math.abs(fit.beta[j]) * Math.abs(x - row[j])), 0) }))
    .sort((a, b) => a.same - b.same || a.d - b.d).slice(0, 3)
    .map(({ v, same }) => ({ video_id: v.id, title: v.title, views: v.views, published: v.published, multiple: v.multiple, same_game: same === 0 }));

  const here = total(fit.beta);
  const spread = Math.sqrt(mean(draws.map((d) => (d - mean(draws)) ** 2)));
  return {
    z: round(spread > 0 ? here / spread : 0, 2),
    expected: round(Math.exp(total(fit.beta)), 2), lo: round(Math.exp(quantile(draws, 0.05)), 2), hi: round(Math.exp(quantile(draws, 0.95)), 2),
    drivers: drivers.slice(0, 4), alike: near, alike_median: round(quantile(near.map((n) => n.multiple), 0.5), 2),
    model_day: model.day, n_videos: fit.n_videos,
  };
}

/** "Now" for a topic: videos up to this many days old count as the topic; older ones only set the channel's normal. */
export const RECENT_DAYS = 180;

/** Was this row's channel page found by a search for this very topic? Then it cannot give an unbiased read of it. */
const pickedFor = (row, re, own) => Array.isArray(row.sel) && row.sel.some((q) => re.test(q) || own.has(q));
const inPanel = (row, panel, re, own) => (panel === 'scan' ? row.panel !== 'found' : panel === 'found' ? pickedFor(row, re, own) : panel === 'unselected' ? !pickedFor(row, re, own) : true);

/**
 * One video never counts for more than the panel's own 1-in-20 result, either way (a winsorised
 * mean). Views are heavy-tailed: without this a single freak upload, or a re-upload nobody watched,
 * can make or break a topic by itself.
 */
const clips = new WeakMap();
function clipFor(model, kind) {
  if (!clips.has(model.residuals)) clips.set(model.residuals, new Map());
  const byKind = clips.get(model.residuals);
  const key = kind || 'all';
  if (!byKind.has(key)) {
    const v = model.residuals.filter((r) => !kind || r.kind === kind).map((r) => r.resid);
    byKind.set(key, v.length >= 200 ? [quantile(v, 0.05), quantile(v, 0.95)] : [-Infinity, Infinity]);
  }
  const [lo, hi] = byKind.get(key);
  return (x) => Math.max(lo, Math.min(hi, x));
}
/** A channel's fifth video on a topic says less than a new channel's first: a channel counts by the square root of its videos on the topic. */
const channelWeight = (videos) => Math.sqrt(videos);

/**
 * Is a topic running above each channel's own normal right now?
 * `pattern` is matched against video titles on channel pages. `panel` says which pages:
 *   'unselected' (default)  the scanned panel plus channels found by searches for OTHER topics
 *   'scan'                  the scanned panel only
 *   'found'                 only channels found by searching for this topic (flattering: say so)
 * `ownQueries` are the idea's own search questions, so their channels count as picked for it.
 */
export function trendLift(model, pattern, { kind = 'long', perms = 4000, seed = 5, panel = 'unselected', ownQueries = [], maxAge = RECENT_DAYS } = {}) {
  const re = pattern instanceof RegExp ? pattern : new RegExp(pattern, 'i');
  const own = new Set(ownQueries);
  const rows = model.residuals.filter((r) => (!kind || r.kind === kind) && inPanel(r, panel, re, own));
  const clip = clipFor(model, kind);
  const pages = new Map();
  for (const r of rows) { if (!pages.has(r.url)) pages.set(r.url, { all: [], hit: [], handle: r.handle }); const p = pages.get(r.url); p.all.push(clip(r.resid)); if (re.test(r.title) && (maxAge == null || r.age_days <= maxAge)) p.hit.push(r); }
  const matched = [...pages.values()].filter((p) => p.hit.length);
  const hits = matched.flatMap((p) => p.hit);
  const channels = new Set(matched.map((p) => p.handle)).size;
  const base = { pattern: re.source, n: hits.length, channels, scan_day: model.market.scan_day, kind: kind || 'all', panel, recent_days: maxAge };
  if (hits.length < 5 || channels < 3) return { ...base, enough: false };
  const weights = matched.map((p) => channelWeight(p.hit.length));
  const total = sum(weights);
  const observed = sum(matched.map((p, i) => weights[i] * mean(p.hit.map((h) => clip(h.resid))))) / total;
  // The test: inside each channel page, would the same number of videos picked at random have done this well?
  const rand = rng(seed);
  let extreme = 0;
  const nulls = [];
  for (let i = 0; i < perms; i++) {
    let s = 0;
    matched.forEach((p, pi) => {
      const pool = [...p.all];
      let own = 0;
      for (let k = 0; k < p.hit.length; k++) { const j = k + Math.floor(rand() * (pool.length - k)); [pool[k], pool[j]] = [pool[j], pool[k]]; own += pool[k]; }
      s += (weights[pi] * own) / p.hit.length;
    });
    nulls.push(s / total);
    if (Math.abs(s / total) >= Math.abs(observed) - 1e-12) extreme += 1;
  }
  // The range comes from the same shuffles as the p-value, so the two always agree.
  const draws = [observed - quantile(nulls, 0.95), observed - quantile(nulls, 0.05)];
  const nullMean = mean(nulls);
  const nullSd = Math.sqrt(mean(nulls.map((v) => (v - nullMean) ** 2)));
  const top = [...hits].sort((a, b) => b.resid - a.resid).slice(0, 3).map((h) => ({ video_id: h.id, title: h.title, channel: h.name, views: h.views, multiple: round(Math.exp(h.resid), 1), source: h.url }));
  return { ...base, enough: true, mean: round(observed, 4), se: round(nullSd, 4), z: round(nullSd > 0 ? (observed - nullMean) / nullSd : 0, 2), lift: round(Math.exp(observed), 2), lo: round(Math.exp(draws[0]), 2), hi: round(Math.exp(draws[1]), 2), p: round((extreme + 1) / (perms + 1), 4), share_above: round(hits.filter((h) => h.resid > 0).length / hits.length, 2), top };
}

/** Where an outlier's multiple sits among outliers from channels of about its size (0 to 100). */
export function outlierStrength(model, subs, multiple, { k = 150 } = {}) {
  if (!(subs > 0) || !(multiple > 0)) return null;
  const pts = model.outliers.points;
  const x = Math.log10(subs);
  const y = Math.log(multiple);
  const near = pts.map((p) => [Math.abs(p[0] - x), p[1]]).sort((a, b) => a[0] - b[0]).slice(0, Math.min(k, pts.length));
  const below = near.filter((p) => p[1] < y - 1e-9).length;
  return { percentile: Math.round((below / near.length) * 100), among: near.length };
}

// ---------------------------------------------------------------- the backing for an idea
//
// An idea is a title plus ingredients: its own game or format, and the hooks that make it different
// from the video it came from. The estimate is ONE model, read in this order:
//   1. Start from "most kinds of video land near his normal". How far "near" reaches is measured
//      (the real spread between kinds of his videos, lib/catalog.mjs topicSpread).
//   2. Move that starting point by how each ingredient is running on other channels right now, but
//      only as far as market lifts have been seen to carry over to his channel (tools/fit-model.mjs
//      part 5c). With no measured carry-over the market is shown but moves nothing.
//   3. Update with his own record: every upload in his back catalogue, recent ones counting more.
//   4. Blend in the labelled-uploads model with the weights that best predicted videos neither model
//      had seen.
// Nothing is counted twice: the market only ever sets the starting point his own videos then update.

const asRange = (m, variance) => ({ multiple: round(Math.exp(m), 2), lo: round(Math.exp(m - 1.645 * Math.sqrt(variance)), 2), hi: round(Math.exp(m + 1.645 * Math.sqrt(variance)), 2) });
const chanceAbove = (m, variance) => round(normalCdf(m / Math.sqrt(variance)), 3);

const titleModels = new WeakMap();
/** The title model on his whole catalogue, with a column for every ingredient this set's ideas name. Fitted once per run. */
export function titleModelFor(model, patterns = []) {
  if (!model.catalogRows?.length || !model.catalog) return null;
  const key = [...new Set(patterns.map((p) => p.match))].sort().join('\n');
  if (!titleModels.has(model)) titleModels.set(model, new Map());
  const byKey = titleModels.get(model);
  if (!byKey.has(key)) byKey.set(key, fitTitleModel(model.catalogRows, { patterns, strength: model.catalog.title_model.strength, patternVar: model.catalog.spread.tau ** 2 }));
  return byKey.get(key);
}

/** One ingredient, tested on both sides. These are the rows of the backing table on a card. */
export function ingredientTests(model, ingredient, { ownQueries = [], isTopic = false } = {}) {
  const his = model.catalogRows?.length ? catalogTest(model.catalogRows, ingredient.match, { noise: (model.catalog?.noise_sd ?? 0.6) ** 2 }) : null;
  const theirs = trendLift(model, ingredient.match, { ownQueries, perms: 2000 });
  // Channels found by searching for the topic itself: shown, and labelled as flattering, never mixed into the main test.
  const found = isTopic ? trendLift(model, ingredient.match, { ownQueries, perms: 2000, panel: 'found' }) : null;
  return { label: ingredient.label, match: ingredient.match, topic: isTopic, his, theirs, found: found && found.n ? found : null };
}

/**
 * The other channels' side for one idea: recent videos sharing its ingredients, on channels not
 * picked for it. A regression over the ingredients, each starting from "topics mostly run near a
 * channel's normal" with the spread measured on the scanned panel.
 */
export function marketSide(model, ingredients, { ownQueries = [], shares = null } = {}) {
  const spread = model.market.spread;
  if (!spread || !ingredients.length) return null;
  const res = ingredients.map((p) => new RegExp(p.match, 'i'));
  const own = new Set(ownQueries);
  const clip = clipFor(model, 'long');
  const pages = new Map();
  for (const r of model.residuals) {
    if (r.kind !== 'long' || r.age_days > RECENT_DAYS || res.some((re) => pickedFor(r, re, own))) continue;
    const x = res.map((re) => (re.test(r.title) ? 1 : 0));
    if (!x.some(Boolean)) continue;
    if (!pages.has(r.url)) pages.set(r.url, []);
    pages.get(r.url).push({ x, y: clip(r.resid) });
  }
  // Same two guards as the test above: no single video counts past the panel's 1-in-20 result, and a
  // channel counts by the square root of its videos, so one channel's series cannot carry a topic.
  const X = []; const y = []; const w = [];
  for (const list of pages.values()) for (const row of list) { X.push(row.x); y.push(row.y); w.push(channelWeight(list.length) / list.length); }
  // The topic starts from the market's measured spread between topics; a hook from a smaller one (see `sharesOf`).
  const tau2 = spread.tau ** 2;
  const part = shares || res.map((_, k) => (k === 0 ? 1 : 0.5));
  const fit = bayesRegression(X, y, { prior: res.map((_, k) => tau2 * part[k]), noise: spread.noise_sd ** 2, w });
  const all = fit.combine(res.map(() => 1));
  const parts = ingredients.map((p, j) => { const one = fit.combine(res.map((_, k) => (k === j ? 1 : 0))); return { match: p.match, mean: one.mean, variance: one.variance, videos: X.filter((x) => x[j]).length }; });
  return { mean: round(all.mean, 4), variance: round(all.variance, 6), ...asRange(all.mean, all.variance), chance_above: chanceAbove(all.mean, all.variance), videos: X.length, channels: pages.size, topic_videos: X.filter((x) => x[0]).length, parts };
}

/**
 * How much is unknown about each ingredient before any video is looked at, as a share of the measured
 * spread between kinds of his videos. The topic (the game or format itself) is the kind of video, so
 * it gets the whole spread. A hook is a way of framing it, and is treated like any other title word:
 * the spread the forward test found best for words.
 */
function sharesOf(model, tm, ingredients) {
  const tau2 = model.catalog.spread.tau ** 2;
  const word = Math.min(1, (tm.noise * tm.strength) / tau2);
  return ingredients.map((p, k) => ((p.topic ?? k === 0) ? 1 : word));
}

/** Has a lift on other channels been seen to carry over to his? Only then may the market move the estimate. */
export const marketCarries = (model) => Boolean(model.carry && model.market.spread && model.carry.slope > 0 && model.carry.p <= 0.1);

/** What is believed about an ingredient on his channel before his own videos are looked at, given how it runs elsewhere. */
function startFrom(model, part, own = null) {
  const c = model.carry.slope;
  const tau2 = model.catalog.spread.tau ** 2;
  const theirs2 = model.market.spread.tau ** 2;
  const share = Math.min(0.95, (c * c * theirs2) / tau2); // how much of the spread between his kinds the market can account for
  return { mean: c * part.mean, variance: c * c * Math.min(part.variance, theirs2) + part.mean ** 2 * model.carry.slope_sd ** 2 + (own ?? tau2) * (1 - share) };
}

const finish = (m, variance, priorVariance) => ({ mean: round(m, 4), sd: round(Math.sqrt(variance), 4), ...asRange(m, variance), chance_above: chanceAbove(m, variance), information: round(priorVariance / variance, 2) });

/**
 * The estimate for a main-channel idea, as a multiple of his normal.
 * `tm` is titleModelFor(...). `fit` is the labelled-uploads estimate when the idea has attrs.
 */
export function ideaEstimate(model, tmAll, opts = {}) {
  if (!tmAll) return null;
  const { ingredients = [], discount = 1, fadeMatch = null } = opts;
  // A game that has lost its audience since he played it (lib/popularity.mjs gives `discount`, the
  // share that is left). His videos on it show the game as it was, so the estimate is worked out
  // twice: once with them counted in full, and once with them left out, which is how a game he has
  // never played is read (the rest of the title, and other channels' newest uploads). The two are
  // averaged with the share that is left as the weight on the first, and the gap between them is
  // added to the uncertainty. So a drop moves the number however many old videos he has.
  // `fadeMatch` names the game when it is not the idea's own topic (a game idea built on a trend:
  // its hooks borrow from his videos of the trend's game, and those are what has faded).
  const topicOf = ingredients.find((p, k) => p.topic ?? k === 0);
  const fadeOn = fadeMatch || topicOf?.match;
  // A game he has already posted wears off (lib/sequence.mjs): his next video on it sits later in the
  // run than the average of the ones his record is made of. `gameVideos` is how many he has made. The
  // shift is applied only where the study's whole range is on one side of no effect, and only to the
  // reading that counts his videos on the game: a game he has never played has nothing to wear off.
  const seq = sequenceShift(model.sequence?.his, opts.gameVideos);
  const aged = (e) => (seq ? { ...e, b: { ...e.b, mean: e.b.mean + seq.shift, variance: e.b.variance + seq.variance }, titles: e.titles.map((t) => ({ ...t, mean: t.mean + seq.shift, variance: t.variance + seq.variance })) } : e);
  const noted = (p) => (seq ? { ...p, sequence: { videos: seq.videos, doublings: seq.doublings, multiple: round(Math.exp(seq.shift), 2), per_doubling: model.sequence.his.per_doubling, lo: model.sequence.his.lo, hi: model.sequence.his.hi } } : p);
  if (!(discount < 1) || !fadeOn) return noted(publish(aged(estimateOnce(model, tmAll, opts))));
  const fade = new RegExp(fadeOn, 'i');
  const isIt = (r) => fade.test(r.title);
  const was = aged(estimateOnce(model, tmAll, opts));
  const without = estimateOnce(model, { ...tmAll, ...tmAll.discounting(isIt, 0) }, opts);
  const w = Math.max(0, Math.min(1, discount));
  const videos = model.catalogRows.filter(isIt).length;
  const brief = (e) => { const p = publish(e); return { multiple: p.multiple, lo: p.lo, hi: p.hi, chance_above: p.chance_above }; };
  return noted({ ...publish(mixEstimates(was, without, w)), faded: { discount, videos, counts_as: round(videos * discount, 1), before: brief(was), without: brief(without) } });
}

/** Two readings averaged at weight w on the first; what they disagree by is added to the uncertainty. */
const mixMoments = (p, q, w) => ({ mean: w * p.mean + (1 - w) * q.mean, variance: w * p.variance + (1 - w) * q.variance + w * (1 - w) * (p.mean - q.mean) ** 2, prior: w * (p.prior ?? 0) + (1 - w) * (q.prior ?? 0) });
function mixEstimates(x, y, w) {
  const lead = w >= 0.5 ? x : y;
  const parts = new Map();
  for (const [e, k] of [[x, w], [y, 1 - w]]) for (const p of e.parts) { const row = parts.get(p.label) || { label: p.label, kind: p.kind, log: 0 }; row.log += k * p.log; parts.set(p.label, row); }
  const rest = mixMoments({ mean: x.rest.mean, variance: x.rest.sd ** 2 }, { mean: y.rest.mean, variance: y.rest.sd ** 2 }, w);
  const topic = mixMoments({ mean: x.topic.mean, variance: x.topic.variance }, { mean: y.topic.mean, variance: y.topic.variance }, w);
  return {
    b: mixMoments(x.b, y.b, w), a: mixMoments(x.a, y.a, w), used: lead.used,
    rest: { mean: rest.mean, sd: Math.sqrt(rest.variance) },
    topic: { mean: topic.mean, variance: topic.variance, adds: w * x.topic.adds + (1 - w) * y.topic.adds },
    videos: x.videos, videos_recent: x.videos_recent, market: lead.market, weights: lead.weights, labels: lead.labels,
    parts: [...parts.values()].sort((p, q) => Math.abs(q.log) - Math.abs(p.log)),
    titles: x.titles.map((t, k) => ({ title: t.title, ...mixMoments(t, y.titles[k], w) })),
  };
}

/** The raw working of one reading, turned into the rounded figures a card shows. */
function publish(e) {
  return {
    ...finish(e.b.mean, e.b.variance, e.b.prior), market_used: e.used,
    rest: { mean: round(e.rest.mean, 4), sd: round(e.rest.sd, 4), multiple: round(Math.exp(e.rest.mean), 2) },
    topic: { mean: round(e.topic.mean, 4), sd: round(Math.sqrt(e.topic.variance), 4), multiple: round(Math.exp(e.topic.mean), 2), market_adds: round(Math.exp(e.topic.adds), 3) },
    his: { ...finish(e.a.mean, e.a.variance, e.a.prior), videos: e.videos, videos_recent: e.videos_recent },
    market: e.market ? { multiple: e.market.multiple, lo: e.market.lo, hi: e.market.hi, chance_above: e.market.chance_above, videos: e.market.videos, channels: e.market.channels, topic_videos: e.market.topic_videos } : null,
    weights: e.weights,
    labels: e.labels,
    parts: e.parts.map((p) => ({ label: p.label, kind: p.kind, multiple: round(Math.exp(p.log), 2) })).slice(0, 6).filter((p) => p.multiple !== 1),
    titles: e.titles.map((t) => ({ title: t.title, ...asRange(t.mean, t.variance) })),
  };
}

/** One reading of an idea on one reading of his record (`tm`). Returns unrounded working for publish(). */
function estimateOnce(model, tm, { title, altTitles = [], ingredients = [], ownQueries = [], fit = null }) {
  const declared = ingredients.map((p) => p.match);
  const shares = sharesOf(model, tm, ingredients);
  const market = marketSide(model, ingredients, { ownQueries, shares });
  const used = Boolean(market && market.videos > 0 && marketCarries(model));
  const tau2 = model.catalog.spread.tau ** 2;
  const base = tm.startingFrom(new Map(declared.map((match, k) => [match, { mean: 0, variance: tau2 * shares[k] }])));
  const informed = used ? tm.startingFrom(new Map(market.parts.map((p, k) => [p.match, startFrom(model, p, tau2 * shares[k])]))) : base;

  const cal = model.catalog.title_model.calibration.slope;
  const st = fit && model.stack ? model.stack.weights : null;
  const labels = st ? { mean: Math.log(fit.expected), sd: (Math.log(fit.hi) - Math.log(fit.lo)) / 3.29 } : null;
  const wTitle = st ? st.title : 1;
  const wLabels = st ? st.attrs : 0;

  // One title, read in two parts.
  //   THE REST OF THE VIDEO: how the title is worded and, where the idea has labels, what kind of video
  //   it is. The calibrated title model and the labelled-uploads model, averaged at the weights that
  //   best predicted videos neither had seen. The two lean on many of the same videos, so their
  //   uncertainties are added in full, and the calibration cut is never applied to the uncertainty: a
  //   discounted estimate is not a surer one.
  //   THE INGREDIENTS: the idea's own topic and its hooks. His record on them, calibrated, plus what the
  //   market adds. The market part is already on his scale (the carry-over slope put it there), so it
  //   is not cut a second time. What is still unknown about the ingredients counts in full: a topic
  //   nobody has tested keeps the whole measured spread between kinds of video, however sure the rest is.
  const named = declared.map((d) => new RegExp(d, 'i'));
  const read = (text, withMarket) => {
    const plain = base.predict(text, declared);
    const now = withMarket ? informed.predict(text, declared) : plain;
    const restSd = wTitle * Math.sqrt(plain.words_variance) + wLabels * (labels ? labels.sd : 0);
    const rest = wTitle * cal * plain.words + wLabels * (labels ? labels.mean : 0);
    const topic = cal * plain.kinds + (now.mean - plain.mean);
    const before = new Map(plain.parts.map((p) => [p.label, p.effect]));
    // What moves the estimate, one line per ingredient: title words that name an ingredient are folded into it.
    const moved = new Map();
    for (const p of now.parts) {
      const was = before.get(p.label) ?? 0;
      const k = p.kind === 'ingredient' ? -1 : named.findIndex((re) => re.test(p.label.replace(/^"|"$/g, '')));
      if (p.kind === 'ingredient' || k >= 0) {
        const label = p.kind === 'ingredient' ? p.label : (ingredients[k].label || p.label);
        const e = moved.get(label) || { kind: 'ingredient', log: 0 };
        e.log += cal * was + (p.effect - was);
        moved.set(label, e);
      } else moved.set(p.label, { kind: p.kind, log: wTitle * cal * p.effect });
    }
    const parts = [...moved].map(([label, e]) => ({ label, kind: e.kind, log: e.log })).sort((p, q) => Math.abs(q.log) - Math.abs(p.log));
    return { mean: rest + topic, variance: restSd ** 2 + now.kinds_variance, prior: restSd ** 2 + plain.kinds_prior_variance, rest, restSd, topic, topicVariance: now.kinds_variance, parts };
  };
  const a = read(title, false);
  const b = read(title, used);
  const res = ingredients.map((p) => new RegExp(p.match, 'i'));
  const videos = model.catalogRows.filter((r) => res.some((re) => re.test(r.title)));
  const scored = (text) => { const p = read(text, used); return { title: text, mean: p.mean, variance: p.variance }; };
  return {
    b: { mean: b.mean, variance: b.variance, prior: b.prior }, a: { mean: a.mean, variance: a.variance, prior: a.prior }, used,
    rest: { mean: b.rest, sd: b.restSd },
    topic: { mean: b.topic, variance: b.topicVariance, adds: b.topic - a.topic },
    videos: videos.length, videos_recent: videos.filter((r) => r.w >= 0.5).length, market,
    weights: { title: round(cal * wTitle, 3), labels: round(wLabels, 3) },
    labels: labels ? asRange(labels.mean, labels.sd ** 2) : null,
    parts: b.parts,
    titles: [title, ...altTitles].map(scored),
  };
}

/**
 * May other channels move an SSundee Plus estimate? Whenever a carry-over slope has been measured and
 * points the right way, significant or not (owner, 14 Dec 2026: "let other channels count"). The
 * slope's own uncertainty goes into the range in full (`startFrom`), so an unsure slope moves the
 * centre by its measured value and widens the range; it never makes the estimate surer. The main
 * channel keeps its stricter rule (`marketCarries`): there his own record answers most ideas.
 */
export const plusMarketCarries = (model) => Boolean(model.carry && model.market?.spread && model.carry.slope > 0 && model.carry.slope_sd != null);

/**
 * How the spread between kinds of video on SSundee Plus is split between the kind of video (party
 * games, a series) and the game itself. 14 videos cannot split it, so it is a rule, not a fit: half
 * each. It only matters for a game he has not played there, where the kind's record moves the
 * centre and the game's own half stays unknown.
 */
export const PLUS_KIND_SHARE = 0.5;

/**
 * The estimate for an SSundee Plus idea. That channel has too few videos for a title model, so its
 * own record is one number: how this kind of video has run there (`group`: { mean, se, n }).
 *
 * `sameGame` says whether that record is this game's own (a series he runs there, such as Sky
 * Factory) or other games of the same kind (the mixed "party and co-op" group). The two are read
 * differently, as one two-level model: a game's result = its kind's level + the game's own
 * difference from its kind.
 *   - Own record: it is direct evidence on the game, pooled with the starting point (as before).
 *   - Other games of its kind: the record updates the kind's level only. The game's own difference
 *     starts from other channels (moved by the measured carry-over slope, `startFrom`) and keeps
 *     its share of the spread in full. So two games he has never played there differ by what other
 *     channels show for each, and neither is read as surer than it is.
 * With no record and no market reading the answer is "about the channel's normal, give or take the
 * whole measured spread".
 */
export function plusEstimate(model, { group = null, sameGame = false, ingredients = [], ownQueries = [] } = {}) {
  const tau2 = (model.catalog?.spread?.tau ?? 0.3) ** 2;
  const market = marketSide(model, ingredients, { ownQueries });
  const used = Boolean(market && market.videos > 0 && plusMarketCarries(model));
  const own = group && group.se > 0 ? { mean: group.mean, variance: group.se ** 2 } : null;
  const startWith = (spread) => (used ? startFrom(model, { mean: market.mean, variance: market.variance }, spread) : { mean: 0, variance: spread });
  let post; let alone;
  if (!own || sameGame) {
    post = pool([startWith(tau2), own]);
    alone = pool([{ mean: 0, variance: tau2 }, own]);
  } else {
    const kindVar = tau2 * PLUS_KIND_SHARE;
    const kind = pool([{ mean: 0, variance: kindVar }, own]); // the kind's level, after its record
    const game = startWith(tau2 - kindVar); // this game's own difference from its kind
    post = { mean: kind.mean + game.mean, variance: kind.variance + game.variance };
    alone = { mean: kind.mean, variance: kind.variance + (tau2 - kindVar) };
  }
  return {
    ...finish(post.mean, post.variance, tau2), market_used: used,
    his: { ...finish(alone.mean, alone.variance, tau2), videos: group?.n ?? 0, videos_recent: group?.n ?? 0, same_game: own ? Boolean(sameGame) : null },
    market: market ? { multiple: market.multiple, lo: market.lo, hi: market.hi, chance_above: market.chance_above, videos: market.videos, channels: market.channels, topic_videos: market.topic_videos } : null,
    carry: used ? { slope: model.carry.slope, slope_sd: model.carry.slope_sd, p: model.carry.p ?? null, significant: marketCarries(model) } : null,
    weights: null, labels: null, parts: [], titles: [],
  };
}

/**
 * The label on a card, read off one number: the chance the idea's expected result is above the
 * channel's normal. The range behind that chance already carries everything not yet known about the
 * idea, so an untested idea lands on "open" without a rule of its own.
 */
export function levelOf(p) {
  if (!p) return 'open';
  if (p.chance_above >= 0.9) return 'strong';
  if (p.chance_above >= 0.75) return 'good';
  if (p.chance_above >= 0.6) return 'some';
  if (p.chance_above <= 0.25) return 'against';
  return 'open';
}

/**
 * The chips on a card and its label. The label comes from the estimate alone; the chips say what
 * each source showed, so it is plain which one is doing the work.
 */
export function evidenceFor({ estimate = null, history = null, lead = null, channelName = 'His channel', normal = 'his normal' } = {}) {
  const x = (v) => `${Number(v).toFixed(2).replace(/0$/, '').replace(/\.0$/, '')}x`;
  const chips = [];
  if (estimate) {
    const h = estimate.his;
    const range = `${x(h.lo)} to ${x(h.hi)}`;
    // On SSundee Plus a record can be other games of the same kind: say so, so it is not read as this game's.
    const vids = h.same_game === false ? `${h.videos} videos, all other games` : `${h.videos} videos`;
    if (!h.videos) chips.push({ kind: 'channel', tone: 'none', text: `${channelName}: nothing like it yet`, detail: null });
    else if (h.chance_above >= 0.75) chips.push({ kind: 'channel', tone: h.chance_above >= 0.9 ? 'up' : 'lean', text: `${channelName}: ${x(h.multiple)} ${normal} (${vids})`, detail: range });
    else if (h.chance_above <= 0.25) chips.push({ kind: 'channel', tone: 'down', text: `${channelName}: ${x(h.multiple)} ${normal} (${vids})`, detail: range });
    else chips.push({ kind: 'channel', tone: 'flat', text: `${channelName}: about ${normal} (${x(h.multiple)}, ${vids})`, detail: range });
    const m = estimate.market;
    if (!m || m.videos < 5) chips.push({ kind: 'market', tone: 'none', text: `Other channels: ${m?.videos ? `only ${m.videos} video${m.videos === 1 ? '' : 's'} yet` : 'no videos to test yet'}`, detail: null });
    else {
      const mr = `${x(m.lo)} to ${x(m.hi)}`;
      const on = `${m.videos} videos, ${m.channels} channels`;
      if (m.chance_above >= 0.75) chips.push({ kind: 'market', tone: m.chance_above >= 0.9 ? 'up' : 'lean', text: `Other channels: ${x(m.multiple)} their normal (${on})`, detail: mr });
      else if (m.chance_above <= 0.25) chips.push({ kind: 'market', tone: 'down', text: `Other channels: ${x(m.multiple)} their normal (${on})`, detail: mr });
      else chips.push({ kind: 'market', tone: 'flat', text: `Other channels: about their normal (${x(m.multiple)}; ${on})`, detail: mr });
    }
  }
  if (history) {
    const sure = history.kind === 'plus' ? history.p <= 0.05 : (history.lo > 1 || history.hi < 1);
    const tone = sure ? (history.multiplier > 1 ? 'up' : 'down') : 'flat';
    chips.push({ kind: 'history', tone, text: sure ? `${history.label}: ${x(history.multiplier)}` : `${history.label}: about level (${x(history.multiplier)})`, detail: history.kind === 'plus' ? `p ${history.p}, ${history.n} videos` : `${x(history.lo)} to ${x(history.hi)}, ${history.n} videos` });
  }
  if (lead && lead.strength) chips.push({ kind: 'lead', tone: lead.strength.percentile >= 75 ? 'up' : 'flat', text: `Lead video beats ${lead.strength.percentile}% of outliers from channels its size`, detail: null });
  return { level: levelOf(estimate), chance_above: estimate?.chance_above ?? null, chips };
}

/** A verdict word for a trend result, so the card can colour it. */
export function trendVerdict(t) {
  if (!t || !t.enough) return 'thin';
  if (t.p <= 0.05 && t.lift > 1) return 'rising';
  if (t.p <= 0.05 && t.lift < 1) return 'falling';
  return 'unclear';
}

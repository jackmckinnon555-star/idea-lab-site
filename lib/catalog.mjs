// His back catalogue as evidence: every upload we could read, each compared with what he was
// posting around the same time, and a model of what in a title goes with running above that.
//
// Nothing here reads the network. The catalogue comes from tools/pull-catalog.mjs.
import { titleFeatures } from './features.mjs';
import { bayesSolve, bayesSystem, mean, median, pearson, rng, spearman, sum } from './stats.mjs';

export const HALF_LIFE = 500;   // uploads: about two years of his posting. A video this far back counts half.
export const WINDOW = 60;       // neighbours in upload order that define "his normal at the time"
export const MIN_AGE_DAYS = 14; // younger videos are still climbing and are left out

const FUNCTION_WORDS = new Set('the a an in of to and is on for with at as be are was by from or it its this that'.split(' '));
const STRUCTURE = ['title_number', 'title_money', 'title_caps_words', 'title_first_person', 'title_superlative', 'title_words'];
const STRUCTURE_LABEL = { title_number: 'a number in the title', title_money: 'a dollar figure', title_caps_words: 'ALL-CAPS words', title_first_person: 'starts with I / We / My', title_superlative: 'a MAX / BEST / EVERY style word', title_words: 'title length' };

/** Words and word pairs in a title, lower-case. */
export function grams(title) {
  const words = String(title || '').toLowerCase().replace(/[^a-z0-9+$' ]+/g, ' ').split(/\s+/).filter((w) => w.length > 1 || w === '$');
  const out = new Set();
  words.forEach((w, i) => {
    if (!FUNCTION_WORDS.has(w) && !/^\d+$/.test(w)) out.add(w);
    const next = words[i + 1];
    if (next && !(FUNCTION_WORDS.has(w) && FUNCTION_WORDS.has(next))) out.add(`${w} ${next}`);
  });
  return out;
}

/**
 * Catalogue rows ready for modelling, oldest first: each video's views against the median of its
 * neighbours in upload order (`resid`, a log: 0 is his normal at the time, 0.69 is double it), and a
 * weight that halves every HALF_LIFE uploads back from today.
 * `dates` maps video id to its upload day where that is known; it is only used to drop videos too new to judge.
 */
export function catalogRows(pull, { dates = new Map(), today = pull.read_at } = {}) {
  const day = (s) => Date.parse(`${s}T00:00:00Z`) / 86400000;
  let newestSettled = 0;
  let anyDate = false;
  for (const v of pull.videos) { const d = dates.get(v.video_id); if (!d) continue; anyDate = true; if (day(today) - day(d) >= MIN_AGE_DAYS) newestSettled = Math.max(newestSettled, v.upload_rank); }
  const cutoff = anyDate && newestSettled ? newestSettled : Infinity;
  const rows = pull.videos.filter((v) => v.views > 0 && v.upload_rank > 0 && v.upload_rank <= cutoff && (v.duration_sec ?? 600) > 61)
    .map((v) => ({ id: v.video_id, title: v.title, rank: v.upload_rank, views: v.views, published: dates.get(v.video_id) || null, y: Math.log(v.views), g: grams(v.title) }))
    .sort((a, b) => a.rank - b.rank);
  const n = rows.length;
  const top = rows.at(-1)?.rank ?? 0;
  rows.forEach((r, i) => {
    let lo = Math.max(0, i - WINDOW / 2);
    const hi = Math.min(n - 1, lo + WINDOW);
    lo = Math.max(0, hi - WINDOW);
    const near = [];
    for (let k = lo; k <= hi; k++) if (k !== i) near.push(rows[k].y);
    r.base = median(near);
    r.resid = r.y - r.base;
    r.w = 0.5 ** ((top - r.rank) / HALF_LIFE);
  });
  return rows;
}

const wmean = (rows, f = (r) => r.resid) => { const W = sum(rows.map((r) => r.w)); return W > 0 ? sum(rows.map((r) => r.w * f(r))) / W : 0; };
/** How many videos a weighted group is "worth": 10 old videos can count as 2. */
export const effectiveN = (rows) => { const W = sum(rows.map((r) => r.w)); const W2 = sum(rows.map((r) => r.w * r.w)); return W2 > 0 ? (W * W) / W2 : 0; };
export const noiseOf = (rows) => { const m = wmean(rows); return wmean(rows, (r) => (r.resid - m) ** 2); };

/**
 * How his videos matching a pattern ran against his normal at the time. Recent videos count more.
 * The p-value asks: would the same number of his videos, picked at random with the same recency, have done this well?
 */
export function catalogTest(rows, pattern, { perms = 2000, seed = 3, noise = null } = {}) {
  const re = pattern instanceof RegExp ? pattern : new RegExp(pattern, 'i');
  const hits = rows.filter((r) => re.test(r.title));
  const base = { pattern: re.source, n: hits.length, n_recent: hits.filter((r) => r.w >= 0.5).length };
  if (hits.length < 3) return { ...base, enough: false };
  const observed = wmean(hits);
  const eff = effectiveN(hits);
  const s2 = noise ?? noiseOf(rows);
  const se = Math.sqrt(s2 / eff);
  // Shuffle which of his videos carry these weights.
  const rand = rng(seed);
  const weights = hits.map((h) => h.w);
  const W = sum(weights);
  let extreme = 0;
  for (let i = 0; i < perms; i++) {
    let s = 0;
    for (const w of weights) s += w * rows[Math.floor(rand() * rows.length)].resid;
    if (Math.abs(s / W) >= Math.abs(observed) - 1e-12) extreme += 1;
  }
  const best = [...hits].sort((a, b) => b.rank - a.rank).slice(0, 3).map((h) => ({ video_id: h.id, title: h.title, views: h.views, multiple: Number(Math.exp(h.resid).toFixed(2)) }));
  return { ...base, enough: true, effective_n: Number(eff.toFixed(1)), mean: observed, se, lift: Number(Math.exp(observed).toFixed(2)), lo: Number(Math.exp(observed - 1.645 * se).toFixed(2)), hi: Number(Math.exp(observed + 1.645 * se).toFixed(2)), p: Number(((extreme + 1) / (perms + 1)).toFixed(4)), share_above: Number((hits.filter((h) => h.resid > 0).length / hits.length).toFixed(2)), newest: best };
}

/** The columns of the title model, chosen from the rows it will be fitted on (never from the rows it is tested on). */
export function titleColumns(rows, patterns = [], { minCount = 15, minRecent = 4, max = 450 } = {}) {
  const count = new Map();
  for (const r of rows) for (const g of (r.g ?? grams(r.title))) { if (!count.has(g)) count.set(g, { n: 0, w: 0 }); const c = count.get(g); c.n += 1; c.w += r.w; }
  const picked = [...count].filter(([, c]) => c.n >= minCount && c.w >= minRecent).sort((a, b) => b[1].w - a[1].w).slice(0, max).map(([g]) => g);
  const means = Object.fromEntries(STRUCTURE.map((k) => [k, wmean(rows, (r) => titleFeatures(r.title)[k])]));
  const seen = new Set();
  const pats = patterns.filter((p) => p && p.match && !seen.has(p.match) && seen.add(p.match)).map((p) => ({ label: p.label || p.match, match: p.match, re: new RegExp(p.match, 'i') }));
  return { structure: STRUCTURE, means, grams: picked, gramIndex: new Map(picked.map((g, j) => [g, STRUCTURE.length + j])), patterns: pats, p: STRUCTURE.length + picked.length + pats.length };
}
/** One title as a row of the model. `declared` names patterns to switch on whatever the title says (the writer says the video is that kind of video). */
export function titleRow(cols, title, declared = []) {
  const x = new Array(cols.p).fill(0);
  const t = titleFeatures(title);
  cols.structure.forEach((k, j) => { x[j] = t[k] - cols.means[k]; });
  for (const g of grams(title)) { const j = cols.gramIndex.get(g); if (j !== undefined) x[j] = 1; }
  const on = new Set(declared);
  cols.patterns.forEach((p, k) => { if (on.has(p.match) || p.re.test(title)) x[cols.structure.length + cols.grams.length + k] = 1; });
  return x;
}
const columnLabel = (cols, j) => {
  if (j < cols.structure.length) return STRUCTURE_LABEL[cols.structure[j]];
  if (j < cols.structure.length + cols.grams.length) return `"${cols.grams[j - cols.structure.length]}"`;
  return cols.patterns[j - cols.structure.length - cols.grams.length].label;
};

/**
 * Fit the title model on rows.
 *   strength    prior variance of one word's (or shape feature's) effect, as a share of the noise:
 *               smaller pulls harder toward "no effect". Chosen by the forward test.
 *   patternVar  prior variance of a declared ingredient's effect (a kind of video named by the writer).
 *               Kinds differ more than single words do, so this is the measured spread between kinds
 *               (topicSpread). Left out, ingredients are treated like any other word.
 */
export function fitTitleModel(rows, { patterns = [], strength = 0.01, cols = null, patternVar = null } = {}) {
  const columns = cols || titleColumns(rows, patterns);
  const noise = noiseOf(rows);
  const firstPattern = columns.structure.length + columns.grams.length;
  const prior = Array.from({ length: columns.p }, (_, j) => (j >= firstPattern && patternVar ? patternVar : noise * strength));
  const X = rows.map((r) => titleRow(columns, r.title));
  const y = rows.map((r) => r.resid);
  const patternAt = new Map(columns.patterns.map((p, k) => [p.match, firstPattern + k]));
  const build = (system) => {
  const solved = (priorNow, mu) => {
    const fit = bayesSolve(system, { prior: priorNow, noise, mean: mu });
    return {
      beta: fit.beta,
      /** What the model expects from a title, as a log multiple of his normal, with its variance, the variance before any data, and the parts that drive it. */
      predict(title, declared = []) {
        const x = titleRow(columns, title, declared);
        const { mean: m, variance } = fit.combine(x);
        const parts = x.map((v, j) => ({ label: columnLabel(columns, j), effect: v * fit.beta[j], kind: j < columns.structure.length ? 'shape' : j < firstPattern ? 'words' : 'ingredient' }))
          .filter((part, j) => x[j] !== 0 && Math.abs(part.effect) >= 0.01).sort((p, q) => Math.abs(q.effect) - Math.abs(p.effect));
        // Title words that name a declared ingredient ("card game" for a card-game idea) belong to the
        // ingredient, not to the wording: his record on the topic is spread across both kinds of column.
        const named = declared.map((d) => new RegExp(d, 'i'));
        const ofTopic = (j) => j >= firstPattern || (j >= columns.structure.length && named.some((re) => re.test(columns.grams[j - columns.structure.length])));
        let words = 0; let kinds = 0;
        x.forEach((v, j) => { if (v === 0) return; if (ofTopic(j)) kinds += v * fit.beta[j]; else words += v * fit.beta[j]; });
        // The uncertainty in two parts: the declared ingredients, and everything else in the title.
        const xi = x.map((v, j) => (ofTopic(j) ? v : 0));
        const xw = x.map((v, j) => (ofTopic(j) ? 0 : v));
        return {
          mean: m, words, kinds, variance, parts,
          words_variance: xw.some(Boolean) ? fit.combine(xw).variance : 0,
          kinds_variance: xi.some(Boolean) ? fit.combine(xi).variance : 0,
          kinds_prior_variance: sum(xi.map((v, j) => v * v * priorNow[j])),
          prior_variance: sum(x.map((v, j) => v * v * priorNow[j])),
        };
      },
    };
  };
  const plain = solved(prior, null);
  return {
    ...plain,
    /**
     * The same data read from a different starting point for some ingredients: `start` maps a
     * pattern's match to { mean, variance } (what is believed about that ingredient before his own
     * videos are looked at, for instance from how it is running on other channels).
     */
    startingFrom(start) {
      const priorNow = [...prior];
      const mu = new Array(columns.p).fill(0);
      for (const [match, st] of start) { const j = patternAt.get(match); if (j === undefined || !(st.variance > 0)) continue; priorNow[j] = st.variance; mu[j] = st.mean; }
      return solved(priorNow, mu);
    },
  };
  };
  const base = build(bayesSystem(X, y, { w: rows.map((r) => r.w), p: columns.p }));
  return {
    cols: columns, noise, strength, pattern_variance: patternVar, ...base,
    /**
     * The same model with some of his videos counting for less: every row `test` picks out has its
     * weight multiplied by `share` (0 to 1). Used when a game has lost its audience since he played
     * it: those videos are evidence about the game as it was, so they count for what is left of it.
     */
    discounting(test, share) {
      if (!(share < 1)) return base;
      return build(bayesSystem(X, y, { w: rows.map((r) => (test(r) ? r.w * Math.max(0, share) : r.w)), p: columns.p }));
    },
  };
}

/**
 * The honest test of the title model: predict his newest uploads using only what came before them.
 * Works back from the newest video in blocks; each block is predicted by a model that has never seen it.
 * Returns skill for each strength tried, and the out-of-sample prediction for every tested video.
 */
export function forwardTest(rows, { patterns = [], strengths = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2], blocks = 16, blockSize = 60 } = {}) {
  const n = rows.length;
  const start = Math.max(Math.floor(n / 2), n - blocks * blockSize);
  const out = strengths.map((strength) => ({ strength, pred: new Map() }));
  for (let b = start; b < n; b += blockSize) {
    const train = rows.slice(0, b);
    const top = train.at(-1).rank;
    const aged = train.map((r) => ({ ...r, w: 0.5 ** ((top - r.rank) / HALF_LIFE) }));
    const cols = titleColumns(aged, patterns);
    const patternVar = topicSpread(aged, cols).tau2;
    for (const o of out) {
      const model = fitTitleModel(aged, { strength: o.strength, cols, patternVar });
      for (const r of rows.slice(b, b + blockSize)) o.pred.set(r.id, model.predict(r.title).mean);
    }
  }
  const tested = rows.slice(start);
  const actual = tested.map((r) => r.resid);
  const zero = mean(actual.map((v) => v * v));
  return out.map((o) => {
    const pred = tested.map((r) => o.pred.get(r.id));
    return { strength: o.strength, n: tested.length, skill_r2: 1 - mean(pred.map((p, i) => (p - actual[i]) ** 2)) / zero, rank_correlation: spearman(pred, actual), correlation: pearson(pred, actual), calibration: calibrate(pred, actual), pred: o.pred };
  });
}

/**
 * Calibration: when the model says +10%, how much did his videos really move? Worked out on videos
 * the model had not seen. 1 means its lifts showed up in full; under 1 means it overstates and its
 * say is cut by that much. Never scaled up, never below zero.
 */
export function calibrate(pred, actual) {
  const pp = sum(pred.map((p) => p * p));
  const raw = pp > 0 ? sum(pred.map((p, i) => p * actual[i])) / pp : 0;
  const noise = mean(pred.map((p, i) => (actual[i] - raw * p) ** 2));
  return { slope: Math.max(0, Math.min(1, raw)), raw, se: pp > 0 ? Math.sqrt(noise / pp) : null };
}

/**
 * How much real difference there is between kinds of his videos, beyond luck: the spread of group
 * averages across title words, less the spread chance alone would give. This is the starting
 * assumption for any new idea: most land near his normal, and this says how far "near" reaches.
 */
export function topicSpread(rows, cols, { minEffective = 8 } = {}) {
  const noise = noiseOf(rows);
  const groups = [];
  for (const g of cols.grams) {
    const hits = rows.filter((r) => (r.g ?? grams(r.title)).has(g));
    const eff = effectiveN(hits);
    if (eff >= minEffective) groups.push({ gram: g, mean: wmean(hits), sampling: noise / eff, eff });
  }
  if (groups.length < 10) return { groups: groups.length, tau2: noise * 0.05, noise };
  const m = mean(groups.map((g) => g.mean));
  const observed = mean(groups.map((g) => (g.mean - m) ** 2));
  const chance = mean(groups.map((g) => g.sampling));
  return { groups: groups.length, tau2: Math.max(observed - chance, noise * 0.01), observed, chance, noise };
}

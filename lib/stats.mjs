// Small, dependency-free statistics used by the fit model and the trend test.
// Everything random takes a seeded generator so a run can be repeated exactly.

export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const sum = (a) => a.reduce((s, v) => s + v, 0);
export const mean = (a) => (a.length ? sum(a) / a.length : NaN);
export function sd(a) {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(sum(a.map((v) => (v - m) ** 2)) / (a.length - 1));
}
export function quantile(a, q) {
  const s = [...a].sort((x, y) => x - y);
  if (!s.length) return NaN;
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}
export const median = (a) => quantile(a, 0.5);

/** Ranks with ties given their average rank (1-based). */
export function rank(values) {
  const idx = values.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const out = new Array(values.length);
  for (let i = 0; i < idx.length;) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j += 1;
    const r = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) out[idx[k][1]] = r;
    i = j + 1;
  }
  return out;
}

export function pearson(x, y) {
  const mx = mean(x);
  const my = mean(y);
  let sxy = 0; let sxx = 0; let syy = 0;
  for (let i = 0; i < x.length; i++) { const dx = x[i] - mx; const dy = y[i] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
  return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
}
export const spearman = (x, y) => pearson(rank(x), rank(y));

export function shuffle(a, rand) {
  const s = [...a];
  for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; }
  return s;
}

/** Two-sided permutation p-value for a statistic of (x, y) under shuffling of y. Uses the +1 correction. */
export function permutationTest(x, y, stat, { perms = 5000, rand = rng(7) } = {}) {
  const observed = stat(x, y);
  let extreme = 0;
  for (let i = 0; i < perms; i++) if (Math.abs(stat(x, shuffle(y, rand))) >= Math.abs(observed) - 1e-12) extreme += 1;
  return { stat: observed, p: (extreme + 1) / (perms + 1) };
}

/** Kruskal-Wallis H (tie-corrected) for values split by label. */
export function kruskalH(values, labels) {
  const r = rank(values);
  const n = values.length;
  const groups = new Map();
  labels.forEach((l, i) => { if (!groups.has(l)) groups.set(l, []); groups.get(l).push(r[i]); });
  let h = 0;
  for (const g of groups.values()) h += (sum(g) ** 2) / g.length;
  h = (12 / (n * (n + 1))) * h - 3 * (n + 1);
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) || 0) + 1);
  let ties = 0;
  for (const c of counts.values()) ties += c ** 3 - c;
  const correction = 1 - ties / (n ** 3 - n);
  return correction > 0 ? h / correction : h;
}

/** Benjamini-Hochberg q-values (false discovery rate), same order as the input. */
export function benjaminiHochberg(pvalues) {
  const order = pvalues.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]);
  const q = new Array(pvalues.length);
  let prev = 1;
  for (let k = order.length - 1; k >= 0; k--) {
    const value = Math.min(prev, (order[k][0] * order.length) / (k + 1));
    q[order[k][1]] = value;
    prev = value;
  }
  return q;
}

/** Solve A x = b for a symmetric positive-definite A (Cholesky). Throws if A is not positive-definite. */
export function solveSpd(A, b) {
  const n = b.length;
  const L = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = A[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) { if (s <= 1e-12) throw new Error('matrix is not positive-definite'); L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j];
    }
  }
  const z = new Array(n).fill(0);
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * z[k]; z[i] = s / L[i][i]; }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = z[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; }
  return x;
}

/**
 * Ridge regression. X is rows of numbers WITHOUT an intercept column; `free` marks columns that are
 * not penalised (nuisance terms such as the time trend). Penalised columns are standardised inside,
 * so one lambda treats them alike; the returned coefficients are back on the original scale.
 * lambda = 0 gives ordinary least squares.
 */
export function ridge(X, y, lambda = 0, free = []) {
  const n = X.length;
  const p = X[0].length;
  const mu = new Array(p).fill(0);
  const scale = new Array(p).fill(1);
  for (let j = 0; j < p; j++) {
    const col = X.map((r) => r[j]);
    mu[j] = mean(col);
    const s = Math.sqrt(sum(col.map((v) => (v - mu[j]) ** 2)) / n);
    scale[j] = s > 1e-12 ? s : 1;
  }
  const my = mean(y);
  const Z = X.map((r) => r.map((v, j) => (v - mu[j]) / scale[j]));
  const A = Array.from({ length: p }, () => new Array(p).fill(0));
  const b = new Array(p).fill(0);
  for (let i = 0; i < n; i++) {
    const zi = Z[i];
    const yi = y[i] - my;
    for (let j = 0; j < p; j++) {
      b[j] += zi[j] * yi;
      for (let k = 0; k <= j; k++) A[j][k] += zi[j] * zi[k];
    }
  }
  for (let j = 0; j < p; j++) {
    for (let k = 0; k < j; k++) A[k][j] = A[j][k];
    A[j][j] += (free[j] ? 0 : lambda * n) + 1e-9;
  }
  const bz = solveSpd(A, b);
  const beta = bz.map((v, j) => v / scale[j]);
  const intercept = my - sum(beta.map((v, j) => v * mu[j]));
  return { intercept, beta, predict: (row) => intercept + sum(row.map((v, j) => v * beta[j])) };
}

/** Cholesky factor (lower triangle, as rows) of a symmetric positive-definite matrix. */
export function cholesky(A) {
  const n = A.length;
  const L = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) {
    const Li = L[i];
    for (let j = 0; j <= i; j++) {
      const Lj = L[j];
      let s = A[i][j];
      for (let k = 0; k < j; k++) s -= Li[k] * Lj[k];
      if (i === j) { if (s <= 1e-12) throw new Error('matrix is not positive-definite'); Li[i] = Math.sqrt(s); } else Li[j] = s / Lj[j];
    }
  }
  return L;
}
/** Solve A x = b given A's Cholesky factor. */
export function choleskySolve(L, b) {
  const n = b.length;
  const z = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = b[i]; const Li = L[i]; for (let k = 0; k < i; k++) s -= Li[k] * z[k]; z[i] = s / Li[i]; }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = z[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; }
  return x;
}
/** v' A^-1 v given A's Cholesky factor: the variance of a prediction, without forming the inverse. */
export function quadInv(L, v) {
  const n = v.length;
  let total = 0;
  const z = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = v[i]; const Li = L[i]; for (let k = 0; k < i; k++) s -= Li[k] * z[k]; z[i] = s / Li[i]; total += z[i] * z[i]; }
  return total;
}

/** Standard normal: chance of a value below z. */
export function normalCdf(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp((-z * z) / 2);
  const p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}

/**
 * The data half of a Bayesian linear regression (no intercept): X'WX and X'Wy, worked out once so the
 * same data can be solved again under different starting assumptions. `w[i]` is an observation's
 * weight (a weight of 0.5 counts as half a video).
 */
export function bayesSystem(X, y, { w = null, p = X[0]?.length ?? 0 } = {}) {
  const G = Array.from({ length: p }, () => new Float64Array(p));
  const h = new Float64Array(p);
  for (let i = 0; i < X.length; i++) {
    const wi = w ? w[i] : 1;
    if (!(wi > 0)) continue;
    const xi = X[i];
    const on = [];
    for (let j = 0; j < p; j++) if (xi[j] !== 0) on.push(j);
    for (const j of on) {
      h[j] += wi * xi[j] * y[i];
      const Gj = G[j];
      for (const k of on) { if (k > j) break; Gj[k] += wi * xi[j] * xi[k]; }
    }
  }
  for (let j = 0; j < p; j++) for (let k = 0; k < j; k++) G[k][j] = G[j][k];
  return { G, h, p };
}
/**
 * Solve a system from bayesSystem. Each coefficient starts from a prior with variance `prior[j]`
 * centred on `mean[j]` (zero when left out); `noise` is the variance of one observation of weight 1.
 * Returns the posterior mean of b and a function giving the mean and variance of any combination v'b.
 */
export function bayesSolve({ G, h, p }, { prior, noise, mean: mu = null }) {
  const A = Array.from({ length: p }, (_, j) => { const row = Array.from(G[j]); row[j] += noise / prior[j]; return row; });
  const b = Array.from(h, (v, j) => v + (mu && mu[j] ? (noise / prior[j]) * mu[j] : 0));
  const L = cholesky(A);
  const beta = Array.from(choleskySolve(L, b));
  return { beta, combine: (v) => ({ mean: sum(v.map((x, j) => x * beta[j])), variance: noise * quadInv(L, v) }) };
}
/**
 * Bayesian linear regression with no intercept: y = X b + noise. With equal zero-centred priors this
 * is ridge regression with lambda = noise / prior, plus honest error bars.
 */
export function bayesRegression(X, y, { prior, noise, w = null, mean: mu = null }) {
  return bayesSolve(bayesSystem(X, y, { w, p: prior.length }), { prior, noise, mean: mu });
}

/**
 * Combine independent normal estimates of the same thing: [{ mean, variance }]. Each counts in
 * proportion to how sure it is (1 / variance). Returns the combined mean and variance.
 */
export function pool(estimates) {
  const use = estimates.filter((e) => e && Number.isFinite(e.mean) && e.variance > 0);
  if (!use.length) return null;
  const precision = sum(use.map((e) => 1 / e.variance));
  return { mean: sum(use.map((e) => e.mean / e.variance)) / precision, variance: 1 / precision };
}

/** Split 0..n-1 into k shuffled folds. */
export function folds(n, k, rand) {
  const order = shuffle([...Array(n).keys()], rand);
  return Array.from({ length: k }, (_, f) => order.filter((_, i) => i % k === f));
}

/** Out-of-fold predictions for ridge at one lambda, averaged over `repeats` shuffles. */
export function crossValidate(X, y, lambda, free, { k = 10, repeats = 5, rand = rng(11) } = {}) {
  const n = X.length;
  const pred = new Array(n).fill(0);
  for (let r = 0; r < repeats; r++) {
    for (const test of folds(n, k, rand)) {
      const held = new Set(test);
      const trainX = X.filter((_, i) => !held.has(i));
      const trainY = y.filter((_, i) => !held.has(i));
      const fit = ridge(trainX, trainY, lambda, free);
      for (const i of test) pred[i] += fit.predict(X[i]) / repeats;
    }
  }
  const mse = mean(pred.map((v, i) => (v - y[i]) ** 2));
  return { pred, mse };
}

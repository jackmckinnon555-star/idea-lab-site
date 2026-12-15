import test from 'node:test';
import assert from 'node:assert/strict';
import { benjaminiHochberg, kruskalH, pearson, quantile, rank, ridge, rng, spearman, crossValidate } from '../lib/stats.mjs';

const close = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('rank averages ties', () => {
  assert.deepEqual(rank([10, 20, 20, 5]), [2, 3.5, 3.5, 1]);
});

test('pearson and spearman match values worked out with numpy/scipy', () => {
  const x = [1, 2, 3, 4, 5, 6, 7, 8];
  const y = [2.1, 3.9, 6.2, 7.8, 10.1, 11.7, 15.5, 15.9];
  close(pearson(x, y), 0.9941667, 1e-6); // numpy.corrcoef
  close(spearman([1, 2, 3, 4, 5], [5, 6, 7, 8, 7]), 0.8207827, 1e-6); // ranks with one tie
  close(spearman(x, [...x].reverse()), -1);
});

test('quantile interpolates like numpy', () => {
  close(quantile([1, 2, 3, 4], 0.5), 2.5);
  close(quantile([1, 2, 3, 4], 0.9), 3.7);
});

test('ordinary least squares recovers an exact line and a known fit', () => {
  const X = [[0], [1], [2], [3]];
  const exact = ridge(X, [1, 3, 5, 7], 0);
  close(exact.intercept, 1, 1e-6);
  close(exact.beta[0], 2, 1e-6);
  // numpy.linalg.lstsq on [[1,2],[2,1],[3,5],[4,3],[5,8]] -> y = [3,4,9,8,14]
  const fit = ridge([[1, 2], [2, 1], [3, 5], [4, 3], [5, 8]], [3, 4, 9, 8, 14], 0);
  close(fit.intercept, 0.1642857, 1e-5);
  close(fit.beta[0], 1.325, 1e-5);
  close(fit.beta[1], 0.9107143, 1e-5);
});

test('ridge shrinks penalised columns and leaves free ones alone', () => {
  const rand = rng(3);
  const X = Array.from({ length: 80 }, () => [rand(), rand()]);
  const y = X.map((r) => 2 * r[0] + 3 * r[1] + (rand() - 0.5) * 0.1);
  const ols = ridge(X, y, 0);
  const shrunk = ridge(X, y, 5);
  assert.ok(Math.abs(shrunk.beta[0]) < Math.abs(ols.beta[0]));
  const freeFirst = ridge(X, y, 5, [true, false]);
  assert.ok(Math.abs(freeFirst.beta[0]) > Math.abs(shrunk.beta[0]));
});

test('cross-validation finds signal and reports none where there is none', () => {
  const rand = rng(5);
  const X = Array.from({ length: 120 }, () => [rand(), rand(), rand()]);
  const signal = X.map((r) => 4 * r[0] + (rand() - 0.5));
  const noise = X.map(() => rand());
  const base = (y) => { const m = y.reduce((s, v) => s + v, 0) / y.length; return y.reduce((s, v) => s + (v - m) ** 2, 0) / y.length; };
  assert.ok(crossValidate(X, signal, 0.01, []).mse < 0.2 * base(signal));
  assert.ok(crossValidate(X, noise, 0.01, []).mse > 0.9 * base(noise));
});

test('kruskal-wallis H matches scipy.stats.kruskal', () => {
  // scipy.stats.kruskal([1,2,3,4],[2,4,6,8],[5,6,7,9]) -> H = 5.8984099
  const values = [1, 2, 3, 4, 2, 4, 6, 8, 5, 6, 7, 9];
  const labels = ['a', 'a', 'a', 'a', 'b', 'b', 'b', 'b', 'c', 'c', 'c', 'c'];
  close(kruskalH(values, labels), 5.8984099, 1e-5);
});

test('benjamini-hochberg q-values', () => {
  const q = benjaminiHochberg([0.01, 0.04, 0.03, 0.2]);
  close(q[0], 0.04); close(q[1], 0.0533333, 1e-6); close(q[2], 0.0533333, 1e-6); close(q[3], 0.2);
});

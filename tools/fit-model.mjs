// Fit every model the idea cards quote, from data already collected. No network, no AI.
//
//   node tools/fit-model.mjs            writes data/model/<today>/model.json and scan-residuals.json
//
// Four parts:
//   1. fit       what lifts a video on his own channel (ridge regression on his labelled uploads)
//   2. market    is a topic running above each channel's own normal right now (channel fixed effects on the scan)
//   3. outliers  how strong an outlier is once channel size, age and length are allowed for
//   4. fortnite / plus   era-adjusted format effects in his Fortnite history; small-sample tests on SSundee Plus
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, outlierRuns, pulls, scans } from '../lib/ledger.mjs';
import { COLUMNS, FREE, loadChannelStudy, rowFrom } from '../lib/features.mjs';
import { RECENT_DAYS, trendLift } from '../lib/score.mjs';
import { HALF_LIFE, WINDOW, catalogRows, forwardTest, grams, noiseOf, titleColumns, topicSpread } from '../lib/catalog.mjs';
import { gameKey, sequenceStudy } from '../lib/sequence.mjs';
import { bayesRegression, benjaminiHochberg, crossValidate, folds, kruskalH, mean, median, pearson, permutationTest, quantile, ridge, rng, sd, shuffle, spearman, sum } from '../lib/stats.mjs';

const today = new Date().toISOString().slice(0, 10);
const round = (v, d = 4) => (Number.isFinite(v) ? Number(v.toFixed(d)) : null);
const out = { built_at: new Date().toISOString(), day: today };

// ---------------------------------------------------------------- 1. his channel
const attrsOutOfFold = new Map(); // what the labelled-uploads model said about each video when it had not seen it
{
  const study = loadChannelStudy();
  const usable = study.videos.filter((v) => v.ageDays >= 14);
  const X = usable.map((v) => rowFrom(v.attrs, v));
  const y = usable.map((v) => Math.log(v.views));
  const n = X.length;
  const timeCols = COLUMNS.map((c, j) => (c.free ? j : -1)).filter((j) => j >= 0);
  const Xtime = X.map((r) => timeCols.map((j) => r[j]));

  // Skill is measured against a model that only knows the video's age and the date.
  const base = crossValidate(Xtime, y, 0, [], { rand: rng(21) });
  const grid = [0.003, 0.01, 0.03, 0.1, 0.3, 1, 3, 10];
  const tried = grid.map((lambda) => ({ lambda, mse: crossValidate(X, y, lambda, FREE, { rand: rng(21) }).mse }));
  const best = tried.reduce((a, b) => (b.mse < a.mse ? b : a));
  const cv = crossValidate(X, y, best.lambda, FREE, { rand: rng(21) });
  const skill = 1 - cv.mse / base.mse;
  const rankSkill = spearman(cv.pred.map((p, i) => p - base.pred[i]), y.map((v, i) => v - base.pred[i]));
  usable.forEach((v, i) => attrsOutOfFold.set(v.id, cv.pred[i] - base.pred[i]));

  // Is that skill more than luck? Break the link between features and views 300 times and refit.
  const rand = rng(33);
  const featCols = COLUMNS.map((c, j) => (c.free ? -1 : j)).filter((j) => j >= 0);
  let asGood = 0;
  const PERMS = 300;
  for (let p = 0; p < PERMS; p++) {
    const order = shuffle([...Array(n).keys()], rand);
    const Xp = X.map((r, i) => r.map((v, j) => (FREE[j] ? v : X[order[i]][j])));
    const s = 1 - crossValidate(Xp, y, best.lambda, FREE, { repeats: 1, rand: rng(100 + p) }).mse / base.mse;
    if (s >= skill) asGood += 1;
  }

  const fit = ridge(X, y, best.lambda, FREE);
  const timeFit = ridge(Xtime, y, 0, []);
  const resid = y.map((v, i) => v - timeFit.predict(Xtime[i])); // log of "times his normal for that date"
  const typical = COLUMNS.map((_, j) => mean(X.map((r) => r[j])));

  // Bootstrap: refit on 800 resamples of his videos to see how far each effect moves.
  const B = 800;
  const boot = [];
  const brand = rng(55);
  for (let b = 0; b < B; b++) {
    const pick = Array.from({ length: n }, () => Math.floor(brand() * n));
    boot.push(ridge(pick.map((i) => X[i]), pick.map((i) => y[i]), best.lambda, FREE).beta);
  }

  // One-at-a-time tests on the age-adjusted result, with a false-discovery correction across all of them.
  const tests = [];
  const group = (name, label) => {
    const labels = usable.map((v) => v.attrs[name]);
    const t = permutationTest(labels, resid, (l, r) => kruskalH(r, l), { perms: 4000, rand: rng(77) });
    const levels = [...new Set(labels)].map((l) => { const r = resid.filter((_, i) => labels[i] === l); return { level: l, n: r.length, median_multiple: round(Math.exp(median(r)), 3) }; }).sort((a, b) => b.median_multiple - a.median_multiple);
    tests.push({ variable: label, test: 'Kruskal-Wallis (permutation)', stat: round(t.stat, 3), p: round(t.p, 4), levels });
  };
  group('platform', 'Game platform');
  group('format', 'Format');
  group('session', 'Session shape');
  for (const j of featCols) {
    const c = COLUMNS[j];
    if (/^(platform|format|session):/.test(c.key)) continue;
    const col = X.map((r) => r[j]);
    if (sd(col) === 0) continue;
    const t = permutationTest(col, resid, spearman, { perms: 4000, rand: rng(78 + j) });
    tests.push({ variable: c.label, key: c.key, test: 'Spearman rank correlation (permutation)', stat: round(t.stat, 3), p: round(t.p, 4), n_with: col.filter((v) => v > 0).length });
  }
  const q = benjaminiHochberg(tests.map((t) => t.p));
  tests.forEach((t, i) => { t.q = round(q[i], 4); });

  // The same regression with no shrinkage at all, for the methods page: wider ranges, nothing pulled toward 1.0.
  const plainFit = ridge(X, y, 0, FREE);
  const plainBoot = [];
  for (let b = 0; b < 500; b++) {
    const pick = Array.from({ length: n }, () => Math.floor(brand() * n));
    plainBoot.push(ridge(pick.map((i) => X[i]), pick.map((i) => y[i]), 0, FREE).beta);
  }
  const plain = (j) => { const d = plainBoot.map((b) => b[j]); return { multiplier: round(Math.exp(plainFit.beta[j]), 3), lo: round(Math.exp(quantile(d, 0.05)), 3), hi: round(Math.exp(quantile(d, 0.95)), 3) }; };

  const effects = COLUMNS.map((c, j) => {
    const draws = boot.map((b) => b[j]);
    const same = draws.filter((d) => Math.sign(d) === Math.sign(fit.beta[j])).length / B;
    return { key: c.key, label: c.label, free: Boolean(c.free), beta: round(fit.beta[j], 5), multiplier: round(Math.exp(fit.beta[j]), 3), lo: round(Math.exp(quantile(draws, 0.05)), 3), hi: round(Math.exp(quantile(draws, 0.95)), 3), sign_stable: round(same, 3), n_with: X.filter((r) => r[j] > 0).length, plain: plain(j) };
  });

  out.fit = {
    what: 'Ridge regression of log(views) on what a video is, fitted to his labelled uploads from the last 12 months.',
    source: 'ssundee-idea-lab/research/ssundee-channel (watch notes joined to the upload index)',
    read_at: study.readAt,
    n_videos: n, n_left_out_too_new: study.videos.length - n, n_features: featCols.length,
    lambda: best.lambda, lambda_grid: tried.map((t) => ({ lambda: t.lambda, cv_mse: round(t.mse, 5) })),
    cv: { folds: 10, repeats: 5, skill_r2: round(skill, 4), rank_correlation: round(rankSkill, 3), permutation_p: round((asGood + 1) / (PERMS + 1), 4), baseline: 'a model that only knows the age of the video and the date', typical_miss: round(Math.exp(Math.sqrt(cv.mse)), 3) },
    columns: COLUMNS.map((c) => c.key), free: FREE, intercept: round(fit.intercept, 5), beta: fit.beta.map((b) => round(b, 6)), typical: typical.map((t) => round(t, 5)),
    boot: boot.map((b) => b.map((v) => round(v, 5))),
    effects, tests,
    videos: usable.map((v, i) => ({ id: v.id, title: v.title, game: v.game, views: v.views, published: v.published, multiple: round(Math.exp(resid[i]), 3), row: X[i] })),
  };
  console.log(`1. His channel: ${n} videos, ${featCols.length} features, lambda ${best.lambda}`);
  console.log(`   out-of-sample skill R2 ${round(skill, 3)} over an age-and-date baseline, rank correlation ${round(rankSkill, 3)}, permutation p ${out.fit.cv.permutation_p}; a single video typically misses by x${out.fit.cv.typical_miss}`);
  for (const e of effects.filter((e) => !e.free).sort((a, b) => Math.abs(b.beta) - Math.abs(a.beta)).slice(0, 12)) console.log(`   ${e.multiplier.toFixed(2)}x (${e.lo.toFixed(2)}-${e.hi.toFixed(2)}) sign ${Math.round(e.sign_stable * 100)}%  n=${String(e.n_with).padStart(3)}  ${e.label}`);
  console.log('   tests with q < 0.10: ' + (tests.filter((t) => t.q < 0.1).map((t) => `${t.variable} (p ${t.p}, q ${t.q})`).join('; ') || 'none'));
}

// ---------------------------------------------------------------- 2. the market (unselected channel pages)
const residuals = [];
{
  const scan = scans().at(-1);
  // Two kinds of channel page. The scanned panel is a fixed list, read whatever it posts. The found
  // pages are channels that a search for one of this week's topics turned up (tools/pull-market.mjs);
  // each remembers which searches found it, so a topic is never tested on channels picked for it.
  const found = pulls().filter((p) => p.file === 'market-found.json').at(-1);
  const pages = [
    ...(scan.pages || []).filter((p) => p.group !== 'own' && !/ssundee/i.test(p.handle || '')).map((p) => ({ ...p, panel: 'scan', sel: null })),
    ...(found?.pages || []).map((p) => ({ url: p.url, handle: p.channel_id, name: p.name, kind: 'long', videos: p.videos, panel: 'found', sel: p.found_by || [] })),
  ];
  const rows = [];
  pages.forEach((page, pi) => {
    const vids = (page.videos || []).filter((v) => v.views > 0 && v.age_days >= 3);
    if (vids.length < 8) return;
    for (const v of vids) rows.push({ page: pi, kind: /short/i.test(page.kind) ? 'shorts' : 'long', panel: page.panel, sel: page.sel, id: v.id, title: v.title, y: Math.log(v.views), l: Math.log(v.age_days + 1), handle: page.handle, name: page.name, url: page.url, views: v.views, age_days: v.age_days });
  });
  const curves = {};
  for (const kind of ['long', 'shorts']) {
    const part = rows.filter((r) => r.kind === kind);
    if (part.length < 50) continue;
    // Channel fixed effects by taking each page's own average out of everything first (exactly the same fit as one dummy per page).
    const byPage = new Map();
    for (const r of part) { if (!byPage.has(r.page)) byPage.set(r.page, []); byPage.get(r.page).push(r); }
    const Xd = []; const yd = [];
    for (const list of byPage.values()) {
      const my = mean(list.map((r) => r.y));
      const basis = list.map((r) => [r.l, r.l ** 2, r.l ** 3]);
      const mb = [0, 1, 2].map((k) => mean(basis.map((b) => b[k])));
      list.forEach((r, i) => { r.yd = r.y - my; r.xd = basis[i].map((v, k) => v - mb[k]); Xd.push(r.xd); yd.push(r.yd); });
    }
    const curve = ridge(Xd, yd, 0);
    for (const r of part) r.resid = r.yd - (curve.predict(r.xd) - curve.intercept);
    curves[kind] = { n: part.length, pages: byPage.size, age_curve: curve.beta.map((b) => round(b, 5)), resid_sd: round(sd(part.map((r) => r.resid)), 4) };
  }
  for (const r of rows) if (Number.isFinite(r.resid)) residuals.push({ id: r.id, title: r.title, handle: r.handle, name: r.name, url: r.url, kind: r.kind, panel: r.panel, ...(r.sel ? { sel: r.sel } : {}), views: r.views, age_days: r.age_days, resid: round(r.resid, 4) });
  const count = (panel) => ({ videos: residuals.filter((r) => r.panel === panel).length, pages: new Set(residuals.filter((r) => r.panel === panel).map((r) => r.url)).size });
  out.market = {
    what: 'log(views) = the channel page\'s own level + a curve in the video\'s age. What is left over is how far a video ran above or below that channel\'s normal.',
    source: 'ssundee-idea-lab/data/scans (public ViewStats channel pages; every recent upload, not picked for doing well), plus the public feeds of channels found posting this week\'s topics (data/pulls market-found.json)',
    read_at: scan.read_at || scan.day, scan_day: scan.day, videos: residuals.length, pages: new Set(residuals.map((r) => r.url)).size, curves,
    panels: { scan: count('scan'), found: { ...count('found'), read_at: found?.read_at || null, searches: found?.searches?.length || 0 } },
    recent_days: RECENT_DAYS,
  };
  console.log(`2. Market: ${residuals.length} videos on ${out.market.pages} channel pages (scan ${scan.day}: ${out.market.panels.scan.pages} pages; found by search: ${out.market.panels.found.pages} pages); leftover spread long x${round(Math.exp(curves.long?.resid_sd ?? 0), 2)}, shorts x${round(Math.exp(curves.shorts?.resid_sd ?? 0), 2)}`);

  // Which words and word pairs in titles go with videos running above (or below) their own channel's normal?
  // Every candidate is tested the same way, then corrected for how many were tried.
  const STOP = new Set('the a an in of to and but we i my our is on for with vs you your this that it its at as be are was by from or me so if not no do did got get how what why who when all new one can will just they them his her he she us out up into over than then have has had more most very i\'m don\'t ft feat official video part ep episode shorts short full game games gameplay roblox minecraft'.split(' '));
  const long = residuals.filter((r) => r.kind === 'long' && r.panel === 'scan'); // the word scan stays on the fixed panel: found channels were picked for this week's topics
  const grams = new Map();
  for (const r of long) {
    const words = r.title.toLowerCase().replace(/[^a-z0-9+$' ]+/g, ' ').split(/\s+/).filter((w) => w.length > 1);
    const seen = new Set();
    words.forEach((w, i) => {
      if (w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w)) seen.add(w);
      const next = words[i + 1];
      if (next && !(STOP.has(w) && STOP.has(next))) seen.add(`${w} ${next}`);
    });
    for (const g of seen) { if (!grams.has(g)) grams.set(g, { ids: new Set(), handles: new Set() }); const e = grams.get(g); e.ids.add(r.id); e.handles.add(r.handle); }
  }
  const candidates = [...grams].filter(([, e]) => e.ids.size >= 8 && e.handles.size >= 4);
  const holder = { residuals, market: { scan_day: scan.day } };
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tested = candidates.map(([gram, e]) => ({ gram, ids: e.ids, ...trendLift(holder, `(^|[^a-z0-9])${esc(gram)}([^a-z0-9]|$)`, { perms: 1000, seed: 9, panel: 'scan', maxAge: null }) })).filter((t) => t.enough);
  const qs = benjaminiHochberg(tested.map((t) => t.p));
  tested.forEach((t, i) => { t.q = round(qs[i], 4); });
  const keep = [];
  for (const t of tested.filter((x) => x.q <= 0.1).sort((a, b) => Math.abs(b.z) - Math.abs(a.z))) {
    const dup = keep.some((k) => { let same = 0; for (const id of t.ids) if (k.ids.has(id)) same += 1; return same / Math.min(t.ids.size, k.ids.size) >= 0.7; });
    if (!dup) keep.push(t);
  }
  out.market.topics = { all: tested.map((t) => ({ mean: t.mean, n: t.n })), candidates: candidates.length, tested: tested.length, rule: 'in at least 8 long videos on at least 4 channels; kept when the false-discovery rate q is 0.10 or lower', list: keep.map((t) => ({ words: t.gram, n: t.n, channels: t.channels, lift: t.lift, lo: t.lo, hi: t.hi, p: t.p, q: t.q, z: t.z, top: t.top })) };
  console.log(`   title words tested: ${tested.length}; passing q <= 0.10: ${keep.length}`);
  for (const t of keep.slice(0, 24)) console.log(`   ${String(t.lift.toFixed(2)).padStart(5)}x (${t.lo}-${t.hi}) q=${t.q} n=${t.n} ch=${t.channels}  "${t.gram}"`);
}

// ---------------------------------------------------------------- 3. outliers, allowing for channel size
{
  const ageDays = (s) => { const m = /(\d+)\s*(hour|day|week|month|year)/i.exec(String(s || '')); if (!m) return null; return Number(m[1]) * { hour: 1 / 24, day: 1, week: 7, month: 30, year: 365 }[m[2].toLowerCase()]; };
  const runs = outlierRuns();
  const byId = new Map();
  runs.forEach((run, ri) => { for (const r of run.rows) if (r.multipleNum > 0 && r.subsNum > 0 && ageDays(r.age) !== null) byId.set(r.id, { ...r, runIndex: ri, days: ageDays(r.age) }); });
  const rows = [...byId.values()];
  const feat = (r) => [Math.log10(r.subsNum), Math.log(r.days + 1), Math.log(Math.max(r.durationSec || 600, 10)), (r.durationSec || 600) <= 61 ? 1 : 0, ...runs.slice(1).map((_, k) => (r.runIndex === k + 1 ? 1 : 0))];
  const X = rows.map(feat);
  const y = rows.map((r) => Math.log(r.multipleNum));
  const fit = ridge(X, y, 0);
  const resid = y.map((v, i) => v - fit.predict(X[i]));
  const sorted = [...resid].sort((a, b) => a - b);
  const names = ['log10(subscribers)', 'log(age in days)', 'log(length in seconds)', 'is a Short', ...runs.slice(1).map((r) => `run ${r.run}`)];
  out.outliers = {
    what: 'log(ViewStats multiple) explained by channel size, age and length across every outlier collected. A small channel gets a big multiple from very few views, so the leftover is the fairer measure.',
    source: 'outlier-trends/data (ViewStats Outliers rows)', runs: runs.map((r) => r.run), n: rows.length,
    intercept: round(fit.intercept, 5), beta: fit.beta.map((b) => round(b, 5)), names,
    per_10x_subscribers: round(Math.exp(fit.beta[0]), 3), resid_sd: round(sd(resid), 4),
    resid_quantiles: Array.from({ length: 101 }, (_, k) => round(sorted[Math.min(sorted.length - 1, Math.floor((k / 100) * (sorted.length - 1)))], 4)),
    subs_rank_correlation: round(spearman(rows.map((r) => r.subsNum), rows.map((r) => r.multipleNum)), 3),
    // For "how strong is this next to outliers from channels its own size": every outlier as [log10(subscribers), log(multiple)].
    points: rows.map((r) => [round(Math.log10(r.subsNum), 3), round(Math.log(r.multipleNum), 3)]).sort((a, b) => a[0] - b[0]),
    spread_by_size: [[0, 1e5], [1e5, 1e6], [1e6, 1e7], [1e7, 1e12]].map(([lo, hi]) => { const m = rows.filter((r) => r.subsNum >= lo && r.subsNum < hi).map((r) => r.multipleNum); return { from: lo, to: hi, n: m.length, median: round(median(m), 2), top_tenth: round(quantile(m, 0.9), 2) }; }),
  };
  for (const s of out.outliers.spread_by_size) console.log(`   channels ${s.from.toLocaleString('en-US')} to ${s.to.toLocaleString('en-US')} subs: n=${s.n}, median multiple ${s.median}x, top tenth starts at ${s.top_tenth}x`);
  console.log(`3. Outliers: ${rows.length} videos; ten times the subscribers goes with x${out.outliers.per_10x_subscribers} the multiple (rank correlation ${out.outliers.subs_rank_correlation})`);
}

// ---------------------------------------------------------------- 4a. his Fortnite history
{
  const newest = new Map();
  for (const p of pulls()) newest.set(p.file, p);
  const pull = newest.get('ssundee-fortnite.json');
  if (pull) {
    const FORMATS = [
      ['loot', '"for LOOT" rule', /for (our |rare |the )?loot/i],
      ['deathrun', 'Deathrun', /death ?run/i],
      ['murder', 'Murder mystery / cops and robbers', /murder mystery|cops (and|&|n) robbers/i],
      ['hide', 'Hide and seek / prop hunt', /hide (and|&|n) seek|prop hunt/i],
      ['random', 'Random (loot, skins, bosses)', /random/i],
      ['newmode', 'NEW game mode / *NEW* item', /\*?new\*? /i],
      ['hacks', 'Hacks, mods or cheats', /hack|modded|\bmods?\b|cheat/i],
      ['versus', 'vs / 1v1', /\bvs\.?\b|1v1/i],
      ['challenge', 'Challenge', /challenge/i],
      ['launch', 'Chapter / season / update named', /chapter|season|update/i],
    ];
    const vids = pull.videos.filter((v) => v.views > 0 && v.upload_rank > 0);
    const maxRank = Math.max(...vids.map((v) => v.upload_rank));
    const X = vids.map((v) => { const r = v.upload_rank / maxRank; return [r, r ** 2, r ** 3, ...FORMATS.map(([, , re]) => (re.test(v.title) ? 1 : 0))]; });
    const y = vids.map((v) => Math.log(v.views));
    const free = [true, true, true, ...FORMATS.map(() => false)];
    const grid = [0.001, 0.003, 0.01, 0.03, 0.1, 0.3];
    const best = grid.map((lambda) => ({ lambda, mse: crossValidate(X, y, lambda, free, { rand: rng(41) }).mse })).reduce((a, b) => (b.mse < a.mse ? b : a));
    const eraOnly = crossValidate(X.map((r) => r.slice(0, 3)), y, 0, [], { rand: rng(41) }).mse;
    const fit = ridge(X, y, best.lambda, free);
    const brand = rng(43);
    const boot = [];
    for (let b = 0; b < 800; b++) { const pick = Array.from({ length: vids.length }, () => Math.floor(brand() * vids.length)); boot.push(ridge(pick.map((i) => X[i]), pick.map((i) => y[i]), best.lambda, free).beta); }
    out.fortnite = {
      what: 'log(views) of every Fortnite-titled video on his channel = a curve for when it was uploaded + the format in the title. Era matters most: his 2019 videos ran several times his 2024 ones, so formats are compared within the same era.',
      source: pull.source || 'data/pulls ssundee-fortnite.json', read_at: pull.read_at, n: vids.length, lambda: best.lambda,
      cv_skill_r2_over_era: round(1 - best.mse / eraOnly, 4),
      formats: FORMATS.map(([key, label], k) => { const j = 3 + k; const d = boot.map((b) => b[j]); return { key, label, n: X.filter((r) => r[j] === 1).length, multiplier: round(Math.exp(fit.beta[j]), 3), lo: round(Math.exp(quantile(d, 0.05)), 3), hi: round(Math.exp(quantile(d, 0.95)), 3), sign_stable: round(d.filter((v) => Math.sign(v) === Math.sign(fit.beta[j])).length / d.length, 3) }; }).sort((a, b) => b.multiplier - a.multiplier),
    };
    console.log(`4a. Fortnite: ${vids.length} videos; format skill over era alone R2 ${out.fortnite.cv_skill_r2_over_era}`);
    for (const f of out.fortnite.formats) console.log(`   ${f.multiplier.toFixed(2)}x (${f.lo.toFixed(2)}-${f.hi.toFixed(2)}) sign ${Math.round(f.sign_stable * 100)}%  n=${String(f.n).padStart(3)}  ${f.label}`);
  }

  // -------------------------------------------------------------- 4b. SSundee Plus (very few videos: tests only)
  const plus = newest.get('ssundee-plus-uploads.json');
  if (plus) {
    const day = (s) => Date.parse(`${s}T00:00:00Z`) / 86400000;
    const vids = plus.videos.filter((v) => v.published && v.views > 0).map((v) => ({ ...v, age: day(plus.read_at) - day(v.published) })).filter((v) => v.age >= 3);
    const kindOf = (t) => (/gta/i.test(t) ? 'GTA 6' : /sky ?factory/i.test(t) ? 'Sky Factory' : 'Party and co-op games');
    const X = vids.map((v) => [Math.log(v.age)]);
    const y = vids.map((v) => Math.log(v.views));
    const age = ridge(X, y, 0);
    const resid = y.map((v, i) => v - age.predict(X[i]));
    const groups = ['GTA 6', 'Sky Factory', 'Party and co-op games'].map((g) => {
      const inG = vids.map((v) => (kindOf(v.title) === g ? 1 : 0));
      const diff = (labels, r) => mean(r.filter((_, i) => labels[i] === 1)) - mean(r.filter((_, i) => labels[i] === 0));
      const t = permutationTest(inG, resid, diff, { perms: 20000, rand: rng(61) });
      const raw = permutationTest(inG, y, diff, { perms: 20000, rand: rng(62) });
      const mine = resid.filter((_, i) => inG[i] === 1);
      // GTA 6 and Sky Factory are one game each; the rest are many games of one kind (lib/score.mjs plusEstimate reads them differently).
      return { group: g, one_game: g !== 'Party and co-op games', n: inG.filter(Boolean).length, mean: round(mean(mine), 4), se: round(sd(resid) / Math.sqrt(Math.max(mine.length, 1)), 4), median_views: Math.round(median(vids.filter((_, i) => inG[i]).map((v) => v.views))), against_rest_age_adjusted: round(Math.exp(t.stat), 3), p_age_adjusted: round(t.p, 4), against_rest_raw: round(Math.exp(raw.stat), 3), p_raw: round(raw.p, 4) };
    });
    out.plus = {
      what: 'SSundee Plus has too few videos for a regression. Each kind of video is compared with the rest by a permutation test, with and without allowing for age.',
      source: plus.source, read_at: plus.read_at, n: vids.length, left_out_too_new: plus.videos.length - vids.length, median_views: Math.round(median(vids.map((v) => v.views))), groups,
      caution: `Only ${vids.length} videos: treat these as a first read, not a settled result.`,
    };
    console.log(`4b. Plus: ${vids.length} videos`);
    for (const g of groups) console.log(`   ${g.group}: n=${g.n}, median ${g.median_views.toLocaleString('en-US')}, x${g.against_rest_age_adjusted} the rest age-adjusted (p ${g.p_age_adjusted}); raw x${g.against_rest_raw} (p ${g.p_raw})`);
  }
}

// How far real differences between topics reach on other channels (the same idea as part 5's spread, on the scanned panel).
{
  const list = out.market.topics?.all || [];
  const noise = (out.market.curves.long?.resid_sd ?? 0.8) ** 2;
  if (list.length >= 20) {
    const m = mean(list.map((t) => t.mean));
    const observed = mean(list.map((t) => (t.mean - m) ** 2));
    const chance = mean(list.map((t) => noise / t.n));
    out.market.spread = { groups: list.length, tau: round(Math.sqrt(Math.max(observed - chance, noise * 0.01)), 4), noise_sd: round(Math.sqrt(noise), 4) };
    console.log(`   real spread between topics on other channels: x${round(Math.exp(out.market.spread.tau), 3)} (from ${list.length} word groups)`);
  }
  delete out.market.topics.all;
}

// ---------------------------------------------------------------- 5. his whole catalogue
// Every upload we could read with views, each compared with its neighbours in upload order. On top of
// that: a title model tested by predicting his newest uploads from older ones only; how the two
// channel-side models are best combined; how far real differences between kinds of video reach; and
// whether a word running hot on other channels has also run hot on his.
let catalog = [];
{
  const newest = new Map();
  for (const p of pulls()) newest.set(p.file, p);
  const cat = newest.get('ssundee-catalog.json');
  if (cat) {
    const dates = new Map();
    for (const v of loadChannelStudy().videos) dates.set(v.id, v.published);
    for (const p of pulls()) if (/-uploads\.json$/.test(p.file)) for (const v of p.videos || []) if (v.published) dates.set(v.video_id, v.published);
    const rows = catalogRows(cat, { dates, today });
    catalog = rows;

    // 5 (first). Does a game wear off as he keeps posting it? Each game's later videos against its own
    // earlier ones (lib/sequence.mjs). Other channels are read the same way from the scan, where only the
    // last year is seen, so a run there may have started before the first video we have.
    out.sequence = {
      what: 'For every game named at the end of a title with 3 to 60 videos: what each doubling of the count of videos on that game did to the result against normal at the time, comparing a game only with itself. The range re-draws whole games.',
      his: sequenceStudy(rows),
      market: sequenceStudy(residuals.filter((r) => r.kind === 'long'), { keyOf: (r) => { const g = gameKey(r.title); return g ? `${r.handle}|${g}` : null; }, order: (r) => -r.age_days }),
    };
    for (const [who, s] of [['his', out.sequence.his], ['other channels', out.sequence.market]]) console.log(s.enough ? `   game age, ${who}: x${s.per_doubling} per doubling of videos on a game (${s.lo} to ${s.hi}, p ${s.p}) from ${s.games} games, ${s.videos} videos${s.real ? '   <- applied' : '   (not clear: shown, not applied)'}` : `   game age, ${who}: too few games to say (${s.games})`);
    const patterns = draftPatterns();
    const noise = noiseOf(rows);

    // 5a. The title model, tested forward.
    const tests = forwardTest(rows, { patterns });
    const best = tests.reduce((a, b) => (b.skill_r2 > a.skill_r2 ? b : a));
    const cols = titleColumns(rows, patterns);
    const spread = topicSpread(rows, cols);
    out.catalog = {
      what: 'Every upload read with views, each against the median of its 60 neighbours in upload order (his normal at the time). Recent videos count more: a video 500 uploads back counts half.',
      source: cat.source, read_at: cat.read_at, videos: rows.length, uploads_on_channel: cat.uploads_on_channel, covered: round(rows.length / cat.uploads_on_channel, 3),
      half_life_uploads: HALF_LIFE, window: WINDOW, noise_sd: round(Math.sqrt(noise), 4), typical_miss: round(Math.exp(Math.sqrt(noise)), 3),
      title_model: {
        what: 'Bayesian ridge regression of that result on the words, word pairs and shape of the title, plus the ingredients this week\'s ideas name. Tested by predicting each block of his newest uploads from older uploads only.',
        columns: cols.p, words: cols.grams.length, ingredients: cols.patterns.length, strength: best.strength, calibration: { slope: round(best.calibration.slope, 3), raw: round(best.calibration.raw, 3), se: round(best.calibration.se, 3) },
        forward: tests.map((t) => ({ strength: t.strength, n: t.n, skill_r2: round(t.skill_r2, 4), rank_correlation: round(t.rank_correlation, 3) })),
        tested_on: best.n, skill_r2: round(best.skill_r2, 4), rank_correlation: round(best.rank_correlation, 3),
      },
      spread: { what: 'How far real differences between kinds of his videos reach, beyond luck (the spread of word-group averages less the spread chance alone gives).', groups: spread.groups, tau: round(Math.sqrt(spread.tau2), 4), typical_real_difference: round(Math.exp(Math.sqrt(spread.tau2)), 3) },
    };
    console.log(`5. Catalogue: ${rows.length} of ${cat.uploads_on_channel} uploads; a single video typically misses his normal by x${out.catalog.typical_miss}`);
    for (const t of tests) console.log(`   title model, strength ${t.strength}: forward skill R2 ${round(t.skill_r2, 3)}, rank correlation ${round(t.rank_correlation, 3)}, on his newest ${t.n}${t === best ? '   <- used' : ''}`);
    console.log(`   calibration on those videos: a lift the model predicted showed up at x${round(best.calibration.raw, 2)} (+-${round(best.calibration.se, 2)}); used: ${round(best.calibration.slope, 2)}`);
    console.log(`   real spread between kinds of video: x${out.catalog.spread.typical_real_difference} (from ${spread.groups} word groups)`);

    // 5b. Blending the two channel-side models. Every prediction here is for a video the model had not seen.
    // The blend is a weighted average (the two weights add to one), which is the steadiest way to
    // combine two predictors when single videos are this noisy.
    const byId = new Map(rows.map((r) => [r.id, r]));
    const both = [...attrsOutOfFold].filter(([id]) => byId.has(id) && best.pred.has(id)).map(([id, a]) => ({ attrs: a, title: best.calibration.slope * best.pred.get(id), actual: byId.get(id).resid }));
    if (both.length >= 60) {
      // The share given to the labelled model: least squares on actual = title + share x (attrs - title), kept between 0 and 1.
      const shareFor = (list) => { const den = sum(list.map((r) => (r.attrs - r.title) ** 2)); return den > 0 ? Math.max(0, Math.min(1, sum(list.map((r) => (r.actual - r.title) * (r.attrs - r.title))) / den)) : 0.5; };
      const zero = mean(both.map((r) => r.actual ** 2));
      const skill = (pred) => 1 - mean(pred.map((p, i) => (p - both[i].actual) ** 2)) / zero;
      // The blend's own skill: the share fitted on nine tenths, tried on the tenth left out, over five shuffles.
      const held = new Array(both.length).fill(0);
      const srand = rng(91);
      for (let again = 0; again < 5; again++) for (const test of folds(both.length, 10, srand)) { const leave = new Set(test); const a = shareFor(both.filter((_, i) => !leave.has(i))); for (const i of test) held[i] += (a * both[i].attrs + (1 - a) * both[i].title) / 5; }
      const share = shareFor(both);
      out.stack = {
        what: 'A weighted average of the calibrated title model and the labelled-uploads model, the weight chosen to best match what his videos went on to do. Every prediction used here was made without seeing the video.',
        n: both.length, weights: { title: round(1 - share, 3), attrs: round(share, 3) },
        skill_r2: round(skill(held), 4), rank_correlation: round(spearman(held, both.map((r) => r.actual)), 3),
        alone: { title: round(skill(both.map((r) => r.title)), 4), attrs: round(skill(both.map((r) => r.attrs)), 4) },
      };
      console.log(`   blend on ${both.length} labelled uploads: labels ${out.stack.weights.attrs} + title ${out.stack.weights.title}; held-out skill R2 ${out.stack.skill_r2} (labels alone ${out.stack.alone.attrs}, title alone ${out.stack.alone.title}), rank correlation ${out.stack.rank_correlation}`);
    }

    // 5c. Does the market carry over? For every title word with enough videos on both sides in the last
    // year, compare how it ran on other channels with how it ran on his.
    const top = rows.at(-1).rank;
    const hisRecent = rows.filter((r) => r.rank > top - 260);
    const theirs = residuals.filter((r) => r.kind === 'long' && r.panel === 'scan' && r.age_days <= 365).map((r) => ({ ...r, g: grams(r.title) }));
    const theirNoise = mean(theirs.map((r) => r.resid ** 2));
    const theirTau2 = (out.market.spread?.tau ?? 0.17) ** 2;
    const words = new Set();
    for (const r of hisRecent) for (const g of r.g) words.add(g);
    const pairs = [];
    for (const g of words) {
      const mine = hisRecent.filter((r) => r.g.has(g));
      if (mine.length < 4) continue;
      const out2 = theirs.filter((r) => r.g.has(g));
      if (out2.length < 8 || new Set(out2.map((r) => r.handle)).size < 4) continue;
      const rawMarket = mean(out2.map((r) => r.resid));
      const keep = theirTau2 / (theirTau2 + theirNoise / out2.length); // a lift seen in few videos is mostly luck
      pairs.push({ gram: g, his: mean(mine.map((r) => r.resid)), n_his: mine.length, market: rawMarket * keep, market_raw: rawMarket, n_market: out2.length, channels: new Set(out2.map((r) => r.handle)).size });
    }
    if (pairs.length >= 12) {
      const slope = (list) => sum(list.map((p) => p.n_his * p.his * p.market)) / sum(list.map((p) => p.n_his * p.market ** 2));
      const c = slope(pairs);
      const brand = rng(95);
      const draws = Array.from({ length: 2000 }, () => slope(Array.from({ length: pairs.length }, () => pairs[Math.floor(brand() * pairs.length)])));
      const r = pearson(pairs.map((p) => p.market), pairs.map((p) => p.his));
      const t = permutationTest(pairs.map((p) => p.market), pairs.map((p) => p.his), spearman, { perms: 5000, rand: rng(96) });
      const hisNoise = mean(hisRecent.map((x) => x.resid ** 2));
      // What is left of his word-level differences once the market line is taken out, less the luck in his own averages.
      const leftover = Math.max(mean(pairs.map((p) => (p.his - c * p.market) ** 2)) - mean(pairs.map((p) => hisNoise / p.n_his)), 0);
      const total = Math.max(mean(pairs.map((p) => p.his ** 2)) - mean(pairs.map((p) => hisNoise / p.n_his)), 1e-6);
      out.carry = {
        what: 'For title words used on both sides in the last year: how a word ran on other channels (pulled toward 1.0 when it rests on few videos) against how it ran on his. The slope says how much of a market lift has shown up on his channel.',
        words: pairs.length, slope: round(c, 3), slope_lo: round(quantile(draws, 0.05), 3), slope_hi: round(quantile(draws, 0.95), 3), slope_sd: round(sd(draws), 4),
        correlation: round(r, 3), rank_correlation: round(t.stat, 3), p: round(t.p, 4),
        explained: round(Math.max(0, Math.min(0.95, 1 - leftover / total)), 3), their_noise_sd: round(Math.sqrt(theirNoise), 4),
        examples: [...pairs].sort((a, b) => b.n_his * b.n_market - a.n_his * a.n_market).slice(0, 12).map((p) => ({ words: p.gram, his: round(Math.exp(p.his), 2), n_his: p.n_his, market: round(Math.exp(p.market_raw), 2), n_market: p.n_market })),
      };
      console.log(`   market carry-over on ${pairs.length} shared title words: slope ${out.carry.slope} (${out.carry.slope_lo} to ${out.carry.slope_hi}), rank correlation ${out.carry.rank_correlation} (p ${out.carry.p}), explains ${Math.round(out.carry.explained * 100)}% of his word-level differences`);
    }
  }
}

const dir = join(ROOT, 'data', 'model', today);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'model.json'), JSON.stringify(out));
writeFileSync(join(dir, 'scan-residuals.json'), JSON.stringify(residuals));
writeFileSync(join(dir, 'catalog-residuals.json'), JSON.stringify(catalog.map((r) => ({ id: r.id, title: r.title, rank: r.rank, views: r.views, published: r.published, resid: round(r.resid, 4), w: round(r.w, 5) }))));
console.log(`Saved data/model/${today}/model.json, scan-residuals.json and catalog-residuals.json`);

/** Every ingredient this week's ideas name (the idea's own game or format, and its hooks), from the newest draft. */
function draftPatterns() {
  const draftsDir = join(ROOT, 'sets', 'drafts');
  const newest = existsSync(draftsDir) ? readdirSync(draftsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1) : null;
  if (!newest) return [];
  return JSON.parse(readFileSync(join(draftsDir, newest), 'utf8')).sections.flatMap((s) => (s.ideas || []).flatMap((i) => [i.own, ...(i.hooks || [])])).filter((p) => p && p.match);
}

// The deeper evidence: his whole catalogue, the title model, the two sides and the pooled estimate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bayesRegression, normalCdf, pool, rng } from '../lib/stats.mjs';
import { calibrate, catalogRows, catalogTest, forwardTest, fitTitleModel, grams } from '../lib/catalog.mjs';
import { evidenceFor, ideaEstimate, levelOf, marketSide, plusEstimate, titleModelFor, trendLift } from '../lib/score.mjs';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('normal curve, pooling and the Bayesian regression match values worked out by hand', () => {
  near(normalCdf(0), 0.5, 1e-7);
  near(normalCdf(1.96), 0.975, 1e-4);
  near(normalCdf(-1.2815515), 0.1, 1e-4);
  const both = pool([{ mean: 0, variance: 1 }, { mean: 2, variance: 1 }, null]);
  near(both.mean, 1); near(both.variance, 0.5);
  // One column of ones: the posterior mean is sum(y) / (n + noise/prior), its variance noise / (n + noise/prior).
  const one = bayesRegression([[1], [1], [1], [1]], [1, 1, 1, 1], { prior: [1], noise: 1 });
  near(one.beta[0], 0.8); near(one.combine([1]).variance, 0.2);
  // Half weights make four videos count as two.
  const half = bayesRegression([[1], [1], [1], [1]], [1, 1, 1, 1], { prior: [1], noise: 1, w: [0.5, 0.5, 0.5, 0.5] });
  near(half.beta[0], 2 / 3); near(half.combine([1]).variance, 1 / 3);
  // Two overlapping columns against the normal equations solved by hand: (X'X + I) b = X'y.
  const two = bayesRegression([[1, 0], [1, 1], [0, 1]], [1, 3, 2], { prior: [1, 1], noise: 1 });
  near(two.beta[0], 7 / 8); near(two.beta[1], 11 / 8);
  near(two.combine([1, 1]).mean, 18 / 8);
  near(two.combine([1, 1]).variance, 4 / 8); // 1' (X'X + I)^-1 1 with (X'X + I) = [[3,1],[1,3]]
});

// A made-up channel: views double halfway through its history, and "GOLD" videos run at three times the rest.
function madeUpPull() {
  const rand = rng(4);
  const videos = [];
  for (let rank = 1; rank <= 600; rank++) {
    const gold = rank % 7 === 0;
    const era = rank > 300 ? 2 : 1;
    const wobble = Math.exp((rand() - 0.5) * 0.4);
    videos.push({ video_id: `v${String(rank).padStart(10, '0')}`, title: gold ? `Finding GOLD in world ${rank}` : `Exploring cave number ${rank}`, views: Math.round(100000 * era * (gold ? 3 : 1) * wobble), upload_rank: rank, duration_sec: 900 });
  }
  return { read_at: '2026-12-02', videos };
}

test('each catalogue video is measured against its neighbours in upload order, and the too-new are left out', () => {
  const pull = madeUpPull();
  const dates = new Map([[pull.videos[599].video_id, '2026-11-30'], [pull.videos[598].video_id, '2026-11-25'], [pull.videos[597].video_id, '2026-11-10']]);
  const rows = catalogRows(pull, { dates });
  assert.equal(rows.length, 598); // the two uploads under 14 days old are gone
  const plain = rows.filter((r) => !/GOLD/.test(r.title));
  // An ordinary video sits at its era's normal in both halves, although the second half has twice the views.
  near(plain.filter((r) => r.rank < 250).reduce((s, r) => s + r.resid, 0) / plain.filter((r) => r.rank < 250).length, 0, 0.05);
  near(plain.filter((r) => r.rank > 350).reduce((s, r) => s + r.resid, 0) / plain.filter((r) => r.rank > 350).length, 0, 0.05);
  const gold = catalogTest(rows, 'gold');
  assert.equal(gold.enough, true);
  assert.ok(gold.lift > 2.6 && gold.lift < 3.4, `gold lift ${gold.lift}`);
  assert.ok(gold.p < 0.01);
  assert.ok(rows.at(-1).w > rows[0].w); // recent uploads count more
  assert.equal(catalogTest(rows, 'no such words').enough, false);
});

test('the title model learns a word that matters, and the forward test confirms it on videos it never saw', () => {
  const rows = catalogRows(madeUpPull());
  const model = fitTitleModel(rows, { strength: 0.05 });
  // The made-up GOLD titles always share the same five words, so the effect is spread across them:
  // a title with all of them gets nearly the full 3x, a title with only "GOLD" gets part of it.
  assert.ok(Math.exp(model.predict('Finding GOLD in world 9000').mean) > 2.4);
  assert.ok(Math.exp(model.predict('I found GOLD again').mean) > 1.1);
  near(model.predict('Exploring cave number 9').mean, 0, 0.15);
  const [result] = forwardTest(rows, { strengths: [0.05], blocks: 5 });
  assert.ok(result.skill_r2 > 0.5, `forward skill ${result.skill_r2}`);
  assert.ok(grams('We Built a Wall').has('built') && grams('We Built a Wall').has('we built'));
});

// A tiny market: three scanned channels and one channel found by searching for "tsunami".
function madeUpMarket() {
  const residuals = [];
  const page = (url, panel, sel, lift) => {
    for (let i = 0; i < 12; i++) residuals.push({ id: `${url}-${i}`, title: i < 3 ? `Stop the TSUNAMI part ${i}` : `Some other video ${i}`, handle: url, name: url, url, kind: 'long', panel, ...(sel ? { sel } : {}), views: 1000, age_days: 20 + i, resid: i < 3 ? lift : -lift / 3 });
  };
  page('a', 'scan', null, 0.3); page('b', 'scan', null, 0.3); page('c', 'scan', null, 0.3);
  page('found-for-it', 'found', ['roblox tsunami'], 1.5);
  page('found-for-other', 'found', ['steal an egg roblox'], 0.3);
  return { residuals, market: { scan_day: '2026-12-02', spread: { tau: 0.2, noise_sd: 0.5 } } };
}

test('a topic is never tested on channels that were found by searching for it', () => {
  const market = madeUpMarket();
  const fair = trendLift(market, 'tsunami', { perms: 500 });
  assert.equal(fair.channels, 4); // three scanned plus the one found for another topic
  near(fair.mean, 0.3, 1e-9);
  const flattering = trendLift(market, 'tsunami', { perms: 500, panel: 'found' });
  assert.equal(flattering.enough, false); // one channel is not a test
  assert.equal(flattering.n, 3);
  // The idea's own questions count as picking a channel even when the words do not match the pattern.
  assert.equal(trendLift(market, 'tsunami', { perms: 500, ownQueries: ['steal an egg roblox'] }).channels, 3);
  // Old videos set a channel's normal but do not count as the topic "now".
  assert.equal(trendLift(market, 'tsunami', { perms: 500, maxAge: 20 }).n, 4);
  const side = marketSide(market, [{ label: 'Tsunami', match: 'tsunami' }]);
  assert.equal(side.videos, 12);
  assert.ok(side.multiple > 1.1 && side.multiple < Math.exp(0.3), `side ${side.multiple}`); // pulled toward 1.0, never past the raw average
  assert.equal(side.channels, 4);
});

test('one channel with a long series, or one freak video, cannot carry a market test', () => {
  // Three channels with one topic video each at +0.3, and one channel with nine at -0.3.
  const residuals = [];
  const page = (url, hits, lift) => { for (let i = 0; i < 12; i++) residuals.push({ id: `${url}-${i}`, title: i < hits ? `TOPIC video ${i}` : `Other video ${i}`, handle: url, name: url, url, kind: 'long', panel: 'scan', views: 1000, age_days: 30, resid: i < hits ? lift : 0 }); };
  page('a', 1, 0.3); page('b', 1, 0.3); page('c', 1, 0.3); page('series', 9, -0.3);
  const t = trendLift({ residuals, market: { scan_day: 'x' } }, 'topic', { perms: 300 });
  assert.equal(t.n, 12);
  // Counted per video it would be -0.15. Counted by the square root of each channel's videos it is level.
  near(t.mean, 0, 1e-9);

  // A panel big enough to know what a 1-in-20 video looks like: one video at 150x its channel's normal.
  const rand = rng(12);
  const many = [];
  for (let c = 0; c < 30; c++) for (let i = 0; i < 10; i++) {
    const hit = i === 0 && c < 5;
    many.push({ id: `${c}-${i}`, title: hit ? 'the TOPIC one' : `other ${i}`, handle: `ch${c}`, name: `ch${c}`, url: `ch${c}`, kind: 'long', panel: 'scan', views: 1000, age_days: 30, resid: hit ? (c === 0 ? 5 : 0.2) : rand() - 0.5 });
  }
  const freak = trendLift({ residuals: many, market: { scan_day: 'x' } }, 'topic', { perms: 300 });
  assert.equal(freak.n, 5);
  assert.ok(freak.mean < 0.3, `mean ${freak.mean}`); // raw average would be 1.16
  assert.ok(freak.mean > 0.2);
});

test('a starting point with a mean of its own moves the answer exactly as the algebra says', () => {
  // One column of ones, four videos at 1, prior N(2, 1), noise 1: posterior mean (4 + 2) / (4 + 1).
  const one = bayesRegression([[1], [1], [1], [1]], [1, 1, 1, 1], { prior: [1], noise: 1, mean: [2] });
  near(one.beta[0], 1.2); near(one.combine([1]).variance, 0.2);
  // No data at all: the answer is the starting point.
  const none = bayesRegression([], [], { prior: [0.04], noise: 1, mean: [0.3] });
  near(none.beta[0], 0.3); near(none.combine([1]).variance, 0.04);
});

test('calibration cuts the model by how much it overstated, never scales it up, and drops it if it pointed the wrong way', () => {
  const rand = rng(8);
  const pred = Array.from({ length: 400 }, () => rand() - 0.5);
  const half = calibrate(pred, pred.map((p) => 0.5 * p));
  near(half.slope, 0.5, 1e-9); near(half.raw, 0.5, 1e-9); near(half.se, 0, 1e-9);
  const under = calibrate(pred, pred.map((p) => 2 * p));
  assert.equal(under.slope, 1); near(under.raw, 2, 1e-9);
  assert.equal(calibrate(pred, pred.map((p) => -p)).slope, 0);
});

// The made-up channel and the made-up market together, as a fitted model would hold them.
function madeUpModel({ carry = { slope: 0.5, slope_sd: 0.1, p: 0.01 }, slope = 1, stack = null } = {}) {
  const market = madeUpMarket();
  return {
    ...market, carry, ...(stack ? { stack } : {}),
    catalogRows: catalogRows(madeUpPull()),
    catalog: { noise_sd: 0.15, title_model: { strength: 0.01, calibration: { slope } }, spread: { tau: 0.3 } },
  };
}

test('an ingredient he has never used starts from the market, discounted by the carry-over, and from nothing without it', () => {
  const tsunami = [{ label: 'Tsunami', match: 'tsunami' }];
  const model = madeUpModel();
  const est = ideaEstimate(model, titleModelFor(model, tsunami), { title: 'Exploring a TSUNAMI cave', ingredients: tsunami });
  assert.equal(est.his.videos, 0);
  assert.equal(est.market_used, true);
  assert.equal(est.market.videos, 12);
  // Other channels run it at about 1.3x; half of that carries over, so he starts a little above 1.0 and well short of 1.3x.
  assert.ok(est.multiple > 1.05 && est.multiple < 1.2, `together ${est.multiple}`);
  assert.ok(est.his.multiple < est.multiple);
  // No measured carry-over: the market is shown but moves nothing.
  const flat = madeUpModel({ carry: { slope: 0.5, slope_sd: 0.4, p: 0.4 } });
  const none = ideaEstimate(flat, titleModelFor(flat, tsunami), { title: 'Exploring a TSUNAMI cave', ingredients: tsunami });
  assert.equal(none.market_used, false);
  assert.equal(none.multiple, none.his.multiple);
  assert.equal(none.market.videos, 12);
  assert.equal(levelOf(none), 'open');
});

test('his own record decides: a proven ingredient is strong, and calibration scales it without making it surer', () => {
  const gold = [{ label: 'Gold videos', match: 'gold' }];
  const model = madeUpModel();
  const est = ideaEstimate(model, titleModelFor(model, gold), { title: 'The GOLD rush', altTitles: ['Exploring cave number 7'], ingredients: gold });
  assert.ok(est.his.videos > 80);
  assert.ok(est.multiple > 2 && est.multiple < 3.3, `gold ${est.multiple}`);
  assert.equal(levelOf(est), 'strong');
  assert.equal(est.titles.length, 2);
  // The word GOLD in the title names the ingredient, so its effect counts as the ingredient's, not as wording.
  assert.ok(est.topic.mean > 0.6 && Math.abs(est.rest.mean) < 0.25, `topic ${est.topic.mean}, rest ${est.rest.mean}`);
  assert.equal(est.parts.filter((p) => /gold/i.test(p.label)).length, 1);
  const chips = evidenceFor({ estimate: est });
  assert.equal(chips.level, 'strong');
  assert.equal(chips.chips[0].tone, 'up');
  assert.equal(chips.chips[1].tone, 'none'); // no gold videos on the made-up market
  // A model that overstated by half: the expected lift halves (on the log scale) and the range does not narrow.
  const halfModel = madeUpModel({ slope: 0.5 });
  const half = ideaEstimate(halfModel, titleModelFor(halfModel, gold), { title: 'The GOLD rush', ingredients: gold });
  assert.ok(half.multiple < est.multiple && half.multiple > 1.3);
  near(half.mean, est.mean / 2, 1e-3);
  near(half.sd, est.sd, 1e-9);
  // With labels, the two estimates are averaged at the blend's weights, and their uncertainties are added in full.
  const blended = madeUpModel({ stack: { weights: { title: 0.25, attrs: 0.75 } } });
  const fit = { expected: 1, lo: Math.exp(-0.1645), hi: Math.exp(0.1645) }; // the labelled model says 1.0x, sd 0.1
  const mix = ideaEstimate(blended, titleModelFor(blended, gold), { title: 'The GOLD rush', ingredients: gold, fit });
  // The blend is for the rest of the video (wording and labels). His record on the ingredient itself is not cut by it.
  near(mix.rest.mean, 0.25 * est.rest.mean, 1e-3);
  near(mix.topic.mean, est.topic.mean, 1e-3);
  near(mix.mean, 0.25 * est.rest.mean + est.topic.mean, 1e-3);
  near(mix.sd, Math.sqrt((0.25 * est.rest.sd + 0.75 * 0.1) ** 2 + est.topic.sd ** 2), 1e-3);
  assert.deepEqual(mix.weights, { title: 0.25, labels: 0.75 });
});

test('a topic nobody has tested stays open however sure the rest of the video is, and the market counts once', () => {
  const tsunami = [{ label: 'Tsunami', match: 'tsunami' }];
  // No carry-over and no videos of his: everything about the topic is still unknown, so the range keeps
  // the whole spread between kinds of video (0.3 in the made-up channel).
  const flat = madeUpModel({ carry: { slope: 0.5, slope_sd: 0.4, p: 0.4 } });
  const bare = ideaEstimate(flat, titleModelFor(flat, tsunami), { title: 'Exploring a TSUNAMI cave', ingredients: tsunami });
  near(bare.topic.sd, 0.3, 1e-3);
  assert.ok(bare.sd >= 0.3);
  // The topic carries the whole spread between kinds. A hook is one more title word: it adds only what a word can.
  const three = [{ label: 'Tsunami', match: 'tsunami', topic: true }, { label: 'Volcano', match: 'volcano', topic: false }, { label: 'Blizzard', match: 'blizzard', topic: false }];
  const tm3 = titleModelFor(flat, three);
  const trio = ideaEstimate(flat, tm3, { title: 'A TSUNAMI, a VOLCANO and a BLIZZARD', ingredients: three });
  const word = tm3.noise * tm3.strength;
  assert.ok(word < 0.09 / 4);
  near(trio.topic.sd, Math.sqrt(0.09 + 2 * word), 1e-3);
  // Labels that are very sure of 1.25x: the estimate moves up, the label cannot reach "strong".
  const sure = { expected: 1.25, lo: 1.2, hi: 1.3 };
  const stacked = madeUpModel({ carry: { slope: 0.5, slope_sd: 0.4, p: 0.4 }, stack: { weights: { title: 0.2, attrs: 0.8 } } });
  const labelled = ideaEstimate(stacked, titleModelFor(stacked, tsunami), { title: 'Exploring a TSUNAMI cave', ingredients: tsunami, fit: sure });
  assert.ok(labelled.multiple > 1.15);
  assert.ok(labelled.sd >= 0.3);
  assert.notEqual(levelOf(labelled), 'strong');
  assert.notEqual(levelOf(labelled), 'good');
  // With carry-over, the market moves the topic by the same amount whether or not there are labels to blend with.
  const plain = madeUpModel();
  const blended = madeUpModel({ stack: { weights: { title: 0.2, attrs: 0.8 } } });
  const one = ideaEstimate(plain, titleModelFor(plain, tsunami), { title: 'Exploring a TSUNAMI cave', ingredients: tsunami });
  const two = ideaEstimate(blended, titleModelFor(blended, tsunami), { title: 'Exploring a TSUNAMI cave', ingredients: tsunami, fit: { expected: 1, lo: 0.9, hi: 1.1 } });
  assert.ok(one.topic.mean > 0.05);
  near(two.topic.mean, one.topic.mean, 1e-3);
  assert.ok(one.topic.sd < 0.3); // the market has narrowed it a little
});

test('SSundee Plus: the channel record pools with the starting point, and a first idea cannot be one the numbers lean against', () => {
  const model = madeUpModel();
  const nothing = plusEstimate(model, {});
  assert.equal(nothing.multiple, 1); assert.equal(nothing.chance_above, 0.5); assert.equal(levelOf(nothing), 'open');
  // The group is the idea's own game (a series he runs there): his record on it is direct evidence.
  const low = plusEstimate(model, { group: { mean: -0.5, se: 0.1, n: 4 }, sameGame: true });
  assert.ok(low.multiple < 0.7);
  assert.equal(levelOf(low), 'against');
  // precision weighting by hand: prior N(0, 0.09), observation N(-0.5, 0.01)
  near(low.mean, (-0.5 / 0.01) / (1 / 0.09 + 1 / 0.01), 1e-3);
  const good = pool([{ mean: 0, variance: 0.09 }, { mean: 0.3, variance: 0.02 }]);
  near(plusEstimate(model, { group: { mean: 0.3, se: Math.sqrt(0.02), n: 5 }, sameGame: true }).mean, good.mean, 1e-3);
});

// A market with two topics: TSUNAMI videos run well above their channels' normal, VOLCANO videos below.
function twoTopicModel({ carry = { slope: 0.3, slope_sd: 0.77, p: 0.69 } } = {}) {
  const residuals = [];
  const page = (url, topic, lift) => {
    for (let i = 0; i < 12; i++) residuals.push({ id: `${url}-${i}`, title: i < 4 ? `Stop the ${topic} part ${i}` : `Some other video ${i}`, handle: url, name: url, url, kind: 'long', panel: 'scan', views: 1000, age_days: 20 + i, resid: i < 4 ? lift : -lift / 2 });
  };
  for (const c of ['a', 'b', 'c', 'd']) page(`up-${c}`, 'TSUNAMI', 0.6);
  for (const c of ['a', 'b', 'c', 'd']) page(`down-${c}`, 'VOLCANO', -0.6);
  return { residuals, market: { scan_day: '2026-12-14', spread: { tau: 0.2, noise_sd: 0.5 } }, carry, catalogRows: [], catalog: { noise_sd: 0.15, title_model: { strength: 0.01, calibration: { slope: 1 } }, spread: { tau: 0.3 } } };
}
// The record of a mixed group on SSundee Plus: seven videos, each a different party game, at about the channel's normal.
const PARTY = { mean: 0.03, se: 0.14, n: 7 };

test('SSundee Plus: two games he has not played there, with different market evidence, get different estimates', () => {
  // The real fit: the carry-over slope is measured (0.3) but far from sure (p 0.69). Other channels
  // still count on SSundee Plus, by that slope, and its uncertainty widens the range.
  const model = twoTopicModel();
  const up = plusEstimate(model, { group: PARTY, sameGame: false, ingredients: [{ label: 'Tsunami', match: 'tsunami' }] });
  const down = plusEstimate(model, { group: PARTY, sameGame: false, ingredients: [{ label: 'Volcano', match: 'volcano' }] });
  assert.equal(up.market_used, true);
  assert.equal(down.market_used, true);
  assert.ok(up.market.multiple > 1.1 && down.market.multiple < 0.9, `market ${up.market.multiple} / ${down.market.multiple}`);
  assert.notEqual(up.multiple, down.multiple);
  assert.ok(up.multiple > down.multiple, `${up.multiple} vs ${down.multiple}`);
  // Only as far as the slope carries: well short of the market's own reading.
  assert.ok(Math.log(up.multiple) < 0.5 * Math.log(up.market.multiple), `up ${up.multiple} vs market ${up.market.multiple}`);
  // The same market reading moves the estimate by the slope: a slope of zero moves nothing.
  const flat = twoTopicModel({ carry: { slope: 0, slope_sd: 0.5, p: 1 } });
  const still = plusEstimate(flat, { group: PARTY, sameGame: false, ingredients: [{ label: 'Tsunami', match: 'tsunami' }] });
  const none = plusEstimate(flat, { group: PARTY, sameGame: false, ingredients: [{ label: 'Volcano', match: 'volcano' }] });
  assert.equal(still.market_used, false);
  assert.equal(still.multiple, none.multiple);
  // The record says which kind of video it is on that channel, not how this game will do: it is not the game's own record.
  assert.equal(up.his.same_game, false);
  assert.equal(up.his.videos, 7);
});

test('SSundee Plus: an idea with no evidence keeps the whole spread, and a mixed group record does not narrow a new game below it', () => {
  const model = twoTopicModel();
  const tau = model.catalog.spread.tau;
  const nothing = plusEstimate(model, { ingredients: [{ label: 'Nobody makes this', match: 'zzz-nothing' }] });
  assert.equal(nothing.market_used, false);
  near(nothing.sd, tau, 1e-3);
  assert.equal(levelOf(nothing), 'open');
  assert.ok(nothing.lo <= 0.62 && nothing.hi >= 1.6, `range ${nothing.lo}-${nothing.hi}`);
  // A new game in a kind of video with a record of seven other games: the kind's record moves the centre
  // a little, but the game's own difference from its kind stays unknown.
  const newGame = plusEstimate(model, { group: PARTY, sameGame: false, ingredients: [{ label: 'Nobody makes this', match: 'zzz-nothing' }] });
  assert.ok(newGame.sd > 0.8 * tau, `sd ${newGame.sd}`);
  assert.ok(newGame.sd <= nothing.sd + 1e-9);
  // The same record as the game's own record (a series) narrows it far more.
  const ownGame = plusEstimate(model, { group: PARTY, sameGame: true, ingredients: [{ label: 'Nobody makes this', match: 'zzz-nothing' }] });
  assert.ok(ownGame.sd < newGame.sd - 0.03, `own ${ownGame.sd} vs new ${newGame.sd}`);
  assert.equal(levelOf(newGame), 'open');
});

test('SSundee Plus: a game with its own strong record there (a Sky Factory series) still leans on that record', () => {
  // The real figures: Sky Factory on Plus ran at about 1.39x the channel's normal over four videos.
  const sky = { mean: 0.3294, se: 0.1818, n: 4 };
  const model = twoTopicModel();
  // Even with other channels running the topic well below normal...
  const est = plusEstimate(model, { group: sky, sameGame: true, ingredients: [{ label: 'Volcano', match: 'volcano' }] });
  const recordOnly = plusEstimate(model, { group: sky, sameGame: true });
  assert.equal(est.market_used, true);
  assert.ok(est.multiple > 1.1, `estimate ${est.multiple}`);
  assert.ok(est.chance_above >= 0.75, `chance ${est.chance_above}`);
  // ...the estimate sits much nearer the record-led reading than the market's.
  assert.ok(Math.abs(Math.log(est.multiple / recordOnly.multiple)) < Math.abs(Math.log(est.multiple / est.market.multiple)));
  assert.equal(est.his.same_game, true);
});

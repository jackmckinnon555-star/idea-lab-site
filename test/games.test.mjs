// The case for a game as a game (what is already on All Out, outside facts with their sources) and
// what measured thumbnails say. Added 2 Dec 2026 with the game cards and the gallery's measurements.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY, alloutMarket } from '../lib/allout.mjs';
import { compileSet } from '../lib/compile.mjs';
import { checkSet } from '../lib/set.mjs';
import { hisThumbs, placeDraft, poolThumbs, shareBelow, thumbStudy, wls } from '../lib/thumbs.mjs';
import { rng } from '../lib/stats.mjs';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const T0 = Date.parse('2026-10-01T00:00:00Z');
const at = (days) => new Date(T0 + days * DAY).toISOString();

/** Samples of one game at the given days, with `perDay(day)` plays a day and a fixed head count. */
function series(id, days, perDay, { firstPublicAt = null, ccu = 4, categories = [], start = 0 } = {}) {
  let plays = start; let last = days[0];
  return days.map((d) => { for (let k = last; k < d; k += 0.25) plays += perDay(k) * 0.25; last = d; return { ts: at(d), id, name: id, totalPlays: Math.round(plays), ccu, categories, firstPublicAt, likes: 30, dislikes: 10 }; });
}

test('All Out: plays a day come from the time between samples, not from how many samples there are', () => {
  // An old game sampled every day, and the same pace sampled only now and then: both read 100 a day.
  const everyDay = Array.from({ length: 41 }, (_, i) => i);
  const patchy = [0, 3, 4, 11, 19, 20, 33, 34.5, 37, 40];
  const rows = [...series('steady', everyDay, () => 100, { firstPublicAt: '2025-01-01T00:00:00Z' }), ...series('patchy', patchy, () => 100, { firstPublicAt: '2025-01-01T00:00:00Z' })].sort((a, b) => (a.ts < b.ts ? -1 : 1));
  const { games, market } = alloutMarket(rows, { perms: 50 });
  near(games.get('steady').plays_day, 100, 1);
  near(games.get('patchy').plays_day, 100, 1);
  // Four players for a week is 4 * 7 * 1,440 player-minutes over 700 plays.
  near(games.get('steady').minutes_per_play, (4 * 1440) / 100, 0.2);
  assert.equal(games.get('steady').like_pct, 75);
  // Neither was watched from launch: both were public long before the first sample.
  assert.equal(games.get('steady').watched_launch, false);
  assert.equal(games.get('steady').week1_plays, null);
  assert.equal(market.games, 2);
  near(market.plays_day, 200, 2);
});

test('All Out: a launch we watched gets a first week, a month-on rate, what is left and the first week\'s share of the month', () => {
  // An old game so the collector has a first sample, then a launch on day 5: 1,000 a day for a week, 50 a day after.
  const days = Array.from({ length: 41 }, (_, i) => i);
  const launch = Array.from({ length: 36 }, (_, i) => 5 + i);
  const rows = [
    ...series('old', days, () => 10, { firstPublicAt: '2025-01-01T00:00:00Z' }),
    ...series('new', launch, (d) => (d < 12 ? 1000 : 50), { firstPublicAt: at(5) }),
  ].sort((a, b) => (a.ts < b.ts ? -1 : 1));
  const { games, market } = alloutMarket(rows, { perms: 50 });
  const g = games.get('new');
  assert.equal(g.watched_launch, true);
  near(g.week1_plays, 7000, 30);
  near(g.later_plays_day, 50, 1);
  near(g.held, 0.05, 0.002);            // 50 a day against 1,000 a day
  near(g.week1_share, 7000 / (7000 + 21 * 50), 0.01);
  assert.equal(market.new_games.n, 1);
  assert.equal(market.new_games.week1.p50, g.week1_plays);
});

test('All Out: what holds a play longest is read by tag, from busy games only, with a shuffle test', () => {
  // Sixteen busy games: eight "grow" games with twelve in them (a long play), eight "rounds" games with
  // four (a short one), all at 200 plays a day. Two quiet games are left out however long their plays run.
  const days = Array.from({ length: 15 }, (_, i) => i);
  const old = { firstPublicAt: '2025-01-01T00:00:00Z' };
  const rows = [
    ...Array.from({ length: 8 }, (_, i) => series(`grow${i}`, days, () => 200, { ...old, ccu: 12, categories: ['grow'] })).flat(),
    ...Array.from({ length: 8 }, (_, i) => series(`round${i}`, days, () => 200, { ...old, ccu: 4, categories: ['rounds'] })).flat(),
    ...series('quiet1', days, () => 40, { ...old, ccu: 30, categories: ['rounds'] }),
    ...series('quiet2', days, () => 40, { ...old, ccu: 30, categories: ['rounds'] }),
  ].sort((a, b) => (a.ts < b.ts ? -1 : 1));
  const h = alloutMarket(rows, { perms: 400 }).market.holds;
  assert.equal(h.games, 16);                       // the quiet games do not count
  assert.equal(h.rows[0].tag, 'grow');             // the longest-held kind comes first
  near(h.rows[0].median_minutes, (12 * 1440) / 200, 0.2);
  near(h.rows[0].against_rest, 3, 0.05);           // twelve in the game against four
  assert.ok(h.rows[0].p <= 0.01, `p was ${h.rows[0].p}`);
  const rounds = h.rows.find((r) => r.tag === 'rounds');
  near(rounds.against_rest, 1 / 3, 0.02);
});

// The least a compile needs: no fitted catalogue, so no estimates, only looked-up figures.
const bareModel = () => ({ day: '2026-12-02', fit: { effects: [], tests: [], cv: {} }, market: {}, outliers: { n: 0, runs: [] }, catalogRows: [] });
const A = 'a'.repeat(24); const B = 'b'.repeat(24); const C = 'c'.repeat(24);
const gamePulls = () => [{
  day: '2026-12-02', file: 'allout-games.json', read_at: '2026-12-02', source: 'https://allout.game/', sample_at: '2026-12-02T20:05:01+00:00', playing_total: 60,
  games: [
    { id: A, name: 'Old And Busy', playing: 50, plays: 9000000, plays_day: 5000, like_pct: 96, minutes_per_play: 6.1, public_since: '2025-01-10', week1_plays: null, held: null },
    { id: B, name: 'New And Busy', playing: 9, plays: 30000, plays_day: 4000, like_pct: 90, minutes_per_play: 5, public_since: '2026-11-25', week1_plays: 28000, held: null },
    { id: C, name: 'Old And Quiet', playing: 1, plays: 40000, plays_day: 30, like_pct: null, minutes_per_play: null, public_since: '2026-06-01', week1_plays: 9000, held: 0.02 },
  ],
}, {
  day: '2026-12-02', file: 'facts.json', read_at: '2026-12-02',
  facts: { 'flip-sold': { text: 'over 2 million copies sold', source: 'https://example.org/flip' }, 'no-link': { text: 'a figure with nowhere it was read' } },
}];
const lead = [{ views: 1000000, multiple: null, title: 'The trend video', channel: 'Some Channel', source: 'https://www.youtube.com/watch?v=leadVideo01', read_at: '2026-12-02', from: 'pull searches.json' }];
const gameIdea = (id, like, extra = {}) => ({
  id, title: `Game ${id}`, game: 'All Out', priority: 'first', format: `format ${id}`, tags: ['Party'], pitch: 'p', video_title: 'I Made a Game', thumbnail: 't', beats: ['1', '2', '3'],
  why_now: 'The trend.', on_all_out: 'What is there.', case: 'Why it works as a game.', holds: 'A reason to come back.', risk: 'What could go wrong.', build: { size: 'small', text: 'One room.' },
  outside: [{ text: 'A card game with the same rule has {f:flip-sold}.' }, { text: 'Another proof: {f:flip-sold}.' }], all_out_like: like, lead: 'leadVideo01', ...extra,
});
const gamesDraft = (ideas) => ({ week: '2026-11-30', summary: 's', sections: [{ id: 'all-out-games', kind: 'games', name: 'All Out games', title: 't', intro: 'i', ideas }] });

test('a game idea is judged on the like games already on All Out, and ordered by that', () => {
  const ledger = new Map([['leadVideo01', lead]]);
  const draft = gamesDraft([
    gameIdea('small', [{ id: C, why: 'the same rule' }]),
    gameIdea('open', []),
    gameIdea('young', [{ id: B, why: 'busy, but a week old' }]),
    gameIdea('proven', [{ id: C }, { id: A, why: 'the same kind' }]),
  ]);
  const { set, problems } = compileSet(draft, { ledger, model: bareModel(), pulls: gamePulls() });
  const ideas = set.sections[0].ideas;
  // A like game four weeks old and over 1,000 plays a day proves the kind; nothing like it is open space; quiet like games are "small".
  assert.deepEqual(ideas.map((i) => `${i.id}:${i.game_case.level}`), ['proven:proven', 'open:open', 'young:small', 'small:small']);
  const proven = ideas[0];
  assert.equal(proven.game_case.nearest.name, 'Old And Busy');   // the busiest like game leads
  assert.equal(proven.game_case.rank, 1);
  assert.equal(proven.big.value, '5,000');
  assert.match(proven.big.label, /plays a day for Old And Busy/);
  assert.match(proven.case_chips[0].text, /Nearest on All Out: Old And Busy, 5,000 plays a day, 96% liked/);
  assert.equal(ideas[1].big.value, '0');
  assert.match(ideas[1].case_chips[0].text, /No game like it found on All Out, going by names/);
  // A busy game that is a week old proves nothing yet: most new games fall away after launch week.
  assert.equal(ideas[2].game_case.level, 'small');
  // After the "build first" picks the rest are tests, so the smallest build leads, whatever its label.
  const later = compileSet(gamesDraft([
    gameIdea('pick', [{ id: A }]),
    gameIdea('big-proven', [{ id: A }], { priority: 'more', build: { size: 'large', text: 'b' } }),
    gameIdea('tiny-small', [{ id: C }], { priority: 'more', build: { size: 'small', text: 'b' } }),
    gameIdea('mid-open', [], { priority: 'more', build: { size: 'medium', text: 'b' } }),
  ]), { ledger, model: bareModel(), pulls: gamePulls() });
  assert.deepEqual(later.set.sections[0].ideas.map((i) => i.id), ['pick', 'tiny-small', 'mid-open', 'big-proven']);
  // An outside figure is quoted from the saved facts, with its link; one saved without a link is a problem.
  assert.equal(proven.outside[0].text, 'A card game with the same rule has [over 2 million copies sold](https://example.org/flip).');
  assert.ok(problems.some((p) => /"no-link" needs a text and a source link/.test(p)));
  // A fact that was never saved, or a like game that is not in the list, is a problem, not a blank.
  const bad = compileSet(gamesDraft([gameIdea('x', [{ id: 'd'.repeat(24) }], { risk: 'It sold {f:never-saved}.' })]), { ledger, model: bareModel(), pulls: gamePulls() });
  assert.ok(bad.problems.some((p) => /\{f:never-saved\} is not a saved outside fact/.test(p)));
  assert.ok(bad.problems.some((p) => /not a public All Out game/.test(p)));
});

test('a game All Out already has is flagged by name, unless the idea says how ours differs', () => {
  const ledger = new Map([['leadVideo01', lead]]);
  const { set } = compileSet(gamesDraft([
    gameIdea('dup', [], { exists_match: 'old and busy' }),
    gameIdea('ack', [{ id: A, why: 'the same kind', differs: 'Ours is a team heist in rounds, not a tycoon.' }], { exists_match: 'old and busy' }),
    gameIdea('same', [{ id: A, why: 'the same game', same: true }]),
    gameIdea('free', [{ id: C, why: 'near' }], { exists_match: 'nothing like this' }),
  ]), { ledger, model: bareModel(), pulls: gamePulls() });
  const by = Object.fromEntries(set.sections[0].ideas.map((i) => [i.id, i.game_case.exists]));
  assert.deepEqual(by.dup.map((g) => [g.name, g.plays_day, g.differs, g.same]), [['Old And Busy', 5000, null, false]]);
  assert.equal(by.ack[0].differs, 'Ours is a team heist in rounds, not a tycoon.');
  assert.equal(by.same[0].same, true);
  assert.deepEqual(by.free, []);
  const problems = checkSet({ ...set, created_at: 'now' });
  assert.ok(problems.some((p) => /dup: All Out already has "Old And Busy" \(5,000 plays a day\)/.test(p)));
  assert.ok(problems.some((p) => /same: marked as the same game as All Out's "Old And Busy"/.test(p)));
  assert.equal(problems.some((p) => /(ack|free): (All Out already has|marked as the same)/.test(p)), false);
  // A game taken out for this reason is named with the All Out game that is already there.
  const draft = gamesDraft([gameIdea('free', [])]);
  draft.sections[0].already = [{ trend: 'The hit everyone copied', all_out: [A], why: 'A second copy would arrive late.' }, { trend: 'Unknown', all_out: ['d'.repeat(24)] }];
  const out = compileSet(draft, { ledger, model: bareModel(), pulls: gamePulls() });
  assert.deepEqual(out.set.sections[0].already[0].games.map((g) => [g.name, g.plays_day]), [['Old And Busy', 5000]]);
  assert.ok(out.problems.some((p) => /already 2: .* is not a public All Out game/.test(p)));
});

test('a game idea needs its own case, and cannot be built first when the like games have stayed small', () => {
  const idea = (extra) => ({ id: 'g', title: 'G', game: 'All Out', thumbnail: 't', priority: 'first', tags: ['a'], beats: ['1', '2', '3'], format: 'f', pitch: 'p', video_title: 'v', why_now: 'w', on_all_out: 'o', evidence: { level: 'open' }, ...extra });
  const set = (i) => ({ week: '2026-11-30', created_at: 'now', summary: 's', sections: [{ id: 'all-out-games', kind: 'games', name: 'n', title: 't', intro: 'i', ideas: [i] }] });
  const bare = checkSet(set(idea({})));
  for (const k of ['case: missing', 'holds: missing', 'risk: missing', 'needs "build"', 'at least two "outside" proofs', 'no game case', 'no "contest"']) assert.ok(bare.some((p) => p.includes(k)), `expected a problem about ${k}`);
  assert.equal(checkSet(set(idea({ contest: 'Whoever holds the most eggs wins.' }))).some((p) => /contest|story or a roleplay/.test(p)), false);
  assert.ok(checkSet(set(idea({ contest: 'Whoever skips the most classes wins.', video_title: 'We Faked Being SICK To Skip School' }))).some((p) => /shaped as a story or a roleplay \(faked being\)/.test(p)));
  const full = { case: 'c', holds: 'h', risk: 'r', build: { size: 'small', text: 'b' }, outside: [{ text: '[a](https://example.org/a)' }, { text: '[b](https://example.org/b)' }] };
  assert.ok(checkSet(set(idea({ ...full, game_case: { level: 'small' } }))).some((p) => /have stayed small/.test(p)));
  assert.equal(checkSet(set(idea({ ...full, game_case: { level: 'proven' } }))).some((p) => /stayed small|game case|outside/.test(p)), false);
  // A figure in the case with no link to where it was read is refused, as everywhere else.
  assert.ok(checkSet(set(idea({ ...full, holds: 'It kept 80% of its players.', game_case: { level: 'proven' } }))).some((p) => /holds: has a number but no link/.test(p)));
  assert.ok(checkSet(set(idea({ ...full, outside: [{ text: 'no source' }, { text: '[b](https://example.org/b)' }], game_case: { level: 'proven' } }))).some((p) => /outside 1: no link/.test(p)));
});

test('weighted least squares recovers a known line, and weights decide between two groups', () => {
  const X = [[0, 1], [1, 0], [2, 1], [3, 0], [4, 1], [5, 3]];
  const y = X.map(([a, b]) => 2 + 3 * a - 0.5 * b);
  const [a, b] = wls(X, y);
  near(a, 3, 1e-4); near(b, -0.5, 1e-4);
  // Two points say the slope is 1, two say it is 3: the heavier pair wins.
  const [slope] = wls([[0], [1], [0], [1]], [0, 1, 0, 3], [100, 100, 1, 1]);
  near(slope, 1.02, 0.01);
});

/** A made-up catalogue: 600 uploads whose result depends on brightness and on nothing else measured. */
function fakeCatalogue(effect, seed = 4) {
  const rand = rng(seed);
  const gauss = () => Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
  const rows = []; const stats = {};
  for (let i = 0; i < 600; i++) {
    const luma = 0.45 + 0.1 * gauss(); const colour = 100 + 30 * gauss(); const edges = 0.17 + 0.04 * gauss();
    stats[`v${i}`] = { luma, colour, edges };
    rows.push({ id: `v${i}`, title: 't', rank: i + 1, w: 1, g: new Set(i % 3 ? ['minecraft'] : ['roblox']), resid: effect * ((luma - 0.45) / 0.1) + 0.3 * gauss() });
  }
  return { rows, stats };
}

test('his thumbnails: a planted brightness effect is found with its size, and no effect reads as not settled', () => {
  const planted = fakeCatalogue(Math.log(1.2));
  const found = hisThumbs(planted.rows, planted.stats, { reps: 120 });
  const luma = found.effects.find((e) => e.key === 'luma');
  // Pulling in the extreme tenth of results trims a real effect a little: 1.2 planted reads as about 1.16.
  near(luma.per_sd, 1.2, 0.06);
  assert.ok(luma.lo > 1.08 && luma.hi < 1.3, `range ${luma.lo} to ${luma.hi}`);
  for (const key of ['colour', 'edges']) { const e = found.effects.find((q) => q.key === key); assert.ok(e.lo < 1 && e.hi > 1, `${key} should not be settled: ${e.lo} to ${e.hi}`); }
  assert.equal(found.n, 600);
  // The plain cut agrees: his brightest third against his darkest third.
  const thirds = found.thirds.find((t) => t.key === 'luma');
  assert.ok(thirds.high > thirds.low * 1.3);
  const none = hisThumbs(fakeCatalogue(0, 9).rows, fakeCatalogue(0, 9).stats, { reps: 120 });
  // "Settled" on the page means the whole range sits on one side of 1.0 (a range that touches 1.0 is not).
  for (const e of none.effects) assert.ok(e.lo <= 1 && e.hi >= 1, `${e.key} should not be settled: ${e.lo} to ${e.hi}`);
  // Too few measured thumbnails: say nothing.
  assert.equal(hisThumbs(planted.rows.slice(0, 50), planted.stats), null);
});

test('search results are compared inside their own search, with age allowed for, and each video counts once', () => {
  const rand = rng(8);
  const stats = {};
  const make = (q, base) => ({ query: q, filter: 'year', results: Array.from({ length: 80 }, (_, i) => {
    const id = `${q}${i}`; const bright = rand(); const age = 30 + Math.floor(rand() * 300);
    stats[id] = { luma: 0.2 + 0.6 * bright, colour: 60 + 80 * rand(), edges: 0.1 + 0.1 * rand() };
    // Views grow with age and, in this made-up pool, with brightness; one search is ten times bigger than the other.
    return { video_id: id, channel_id: `ch${i % 40}${q}`, views: Math.round(base * age * Math.exp(0.8 * bright) * Math.exp(0.2 * (rand() - 0.5))), age_lo: age, age_hi: age + 30, duration_sec: 900 };
  }) });
  const searches = [make('worm', 1000), make('kraken', 10000)];
  searches[1].results.push({ ...searches[0].results[0] });   // the same video turns up in a second search
  const pool = poolThumbs(searches, stats, { reps: 120 });
  assert.equal(pool.n, 160);
  assert.equal(pool.queries, 2);
  const luma = pool.effects.find((e) => e.key === 'luma');
  assert.ok(luma.lo > 1.05, `brightness should read above 1: ${luma.per_sd} (${luma.lo} to ${luma.hi})`);
  // Fewer than 20 usable results in a search: it is left out. Fewer than 100 in all: nothing is said.
  assert.equal(poolThumbs([{ query: 'tiny', results: searches[0].results.slice(0, 10) }], stats), null);
});

test('the draft is placed among the picks by the share at or below it, and a gallery carries the study', () => {
  assert.equal(shareBelow([1, 2, 3, 4], 2), 0.5);
  const picks = [0.3, 0.4, 0.5, 0.6, 0.7].map((v, i) => ({ id: `p${i}`, title: `Pick ${i}`, stats: { luma: v, colour: 100, edges: 0.15 } }));
  const rows = placeDraft({ luma: 0.35, colour: 120, edges: 0.1, as_measured: { luma: 0.25, colour: 90, edges: 0.07 } }, { picks });
  const luma = rows.find((r) => r.key === 'luma');
  assert.equal(luma.among_picks.below, 0.2);       // one of five picks is as dark or darker
  assert.equal(luma.as_measured, 0.25);
  assert.equal(luma.picks.length, 5);
  assert.equal(rows.find((r) => r.key === 'colour').among_picks.below, 1);
  assert.equal(placeDraft({ luma: 0.3 }, { picks }), null);   // a draft missing a measure is not placed
  // Through a compile: the gallery section gets the study, and a named draft with no saved figures is a problem.
  const ledger = new Map(picks.map((p) => [`${p.id}video00`.slice(0, 11), [{ views: 1000, multiple: null, title: 'A video', channel: 'Ch', source: 'https://www.youtube.com/results?search_query=worm', read_at: '2026-12-02', from: 'pull searches.json' }]]));
  const ids = [...ledger.keys()];
  const stats = Object.fromEntries(ids.map((id, i) => [id, picks[i].stats]));
  const draft = { week: '2026-11-30', summary: 's', sections: [{ id: 'thumbs', kind: 'gallery', name: 'Thumbs', title: 't', intro: 'i', search: [], draft_measured: 'mine', picks: ids.map((video) => ({ video, group: 'g', note: 'n', traits: [] })), takeaways: [{ title: 'a', text: 'b', why: 'Because {f:flip-sold}.', sure: 'Not very.' }] }] };
  const model = { day: '2026-12-02', fit: { effects: [], tests: [], cv: {} }, market: {}, outliers: { n: 0, runs: [] }, catalogRows: [] };
  const { set } = compileSet(draft, { ledger, model, pulls: gamePulls(), thumbs: { stats, local: { mine: { luma: 0.35, colour: 120, edges: 0.1, undim: 0.72, measured_on: '2026-12-02' } } } });
  const g = set.sections[0];
  assert.equal(g.measures.picks, 5);
  assert.equal(g.measures.draft.undim, 0.72);
  assert.equal(g.measures.draft.rows[0].among_picks.below, 0.2);
  assert.equal(g.measures.his, null);              // no catalogue measured: nothing is claimed about his channel
  assert.match(g.takeaways[0].why, /\[over 2 million copies sold\]\(https:\/\/example\.org\/flip\)/);
  assert.equal(g.takeaways[0].sure, 'Not very.');
  const missing = compileSet(draft, { ledger, model, pulls: gamePulls(), thumbs: { stats, local: {} } });
  assert.ok(missing.problems.some((p) => /draft_measured "mine" has no saved figures/.test(p)));
  assert.equal(thumbStudy({ stats: {}, picks: [] }), null);
});

test('a multiple on one of his own older videos is his normal at the time, and still fails for anyone else', () => {
  const ledger = new Map([['leadVideo01', lead]]);
  const draft = gamesDraft([gameIdea('own', [], { risk: 'His old one ran {m:leadVideo01}.' })]);
  // No collected multiple and not his video: the check refuses the number.
  const stranger = compileSet(draft, { ledger, model: bareModel(), pulls: gamePulls() });
  assert.ok(stranger.problems.some((p) => /\{m:leadVideo01\} but that video has no collected multiple/.test(p)));
  // His own upload, twice his normal for its day in the catalogue model: that is what the text says.
  const model = { ...bareModel(), catalogRows: [{ id: 'leadVideo01', title: 'The trend video', views: 1000000, rank: 1, resid: Math.log(2) }] };
  const mine = compileSet(draft, { ledger, model, pulls: gamePulls() });
  assert.deepEqual(mine.problems.filter((p) => /\{m:/.test(p)), []);
  assert.match(mine.set.sections[0].ideas[0].risk, /\[2x\]\(https:\/\/www\.youtube\.com\/watch\?v=leadVideo01\)/);
});

// Is the game still popular, what that does to an estimate, and the two section kinds added with it
// (All Out game ideas and thumbnail galleries).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ageRange, audienceByMonth, audienceShare, dayNumber, isoDay, levelAt, playersShare, uploadDays } from '../lib/popularity.mjs';
import { catalogRows } from '../lib/catalog.mjs';
import { ideaEstimate, titleModelFor } from '../lib/score.mjs';
import { checkSet } from '../lib/set.mjs';
import { compileSet } from '../lib/compile.mjs';
import { followUps } from '../lib/followup.mjs';
import { rng } from '../lib/stats.mjs';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('"3mo ago" and "1 year ago" become a span of days, and nonsense becomes nothing', () => {
  assert.deepEqual(ageRange('3mo ago'), { lo: 90, hi: 120 });
  assert.deepEqual(ageRange('2 weeks ago'), { lo: 14, hi: 21 });
  assert.deepEqual(ageRange('Streamed 5 hours ago'), { lo: 0, hi: 1 });
  assert.deepEqual(ageRange('1 year ago'), { lo: 365, hi: 730 }); // "1 year ago" can mean almost two
  assert.equal(ageRange('2021'), null);
  assert.equal(ageRange(null), null);
});

test('an upload with no date is placed between the dated uploads either side of it, and never outside them', () => {
  const days = uploadDays([{ id: 'a', rank: 1, published: '2026-01-01' }, { id: 'b', rank: 2 }, { id: 'c', rank: 3, published: '2026-01-21' }, { id: 'd', rank: 4 }]);
  assert.equal(isoDay(days.get('a')), '2026-01-01');
  assert.equal(isoDay(days.get('b')), '2026-01-11');
  assert.equal(days.has('d'), false);
});

test('players: the days between two readings sit on a straight line, and "now" is set against the days he posted', () => {
  const series = [{ day: 0, players: 1000 }, { day: 100, players: 100 }];
  near(levelAt(series, 50), Math.sqrt(1000 * 100), 1e-6);
  assert.equal(levelAt(series, -1), null);
  const his = playersShare(series, [0]);
  assert.equal(his.basis, 'his-window');
  near(his.share, 0.1, 1e-4);
  // With no videos of his to set it against, it is read against its own high point, which is shown but not used.
  const peak = playersShare(series, [], { since: 0 });
  assert.equal(peak.basis, 'peak');
  near(peak.share, 0.1, 1e-4);
  assert.equal(playersShare([{ day: 0, players: 5 }], [0]).enough, false);
});

test('audience: views on new videos about a game now, against the months he posted', () => {
  const results = [];
  // Ten videos a month in months 5 to 7, a thousand views each; five videos in the last two months.
  for (let m = 5; m <= 7; m++) for (let i = 0; i < 10; i++) results.push({ video_id: `then-${m}-${i}`, title: 'Some game', views: 1000, age_lo: m * 30 + i, age_hi: m * 30 + i + 1 });
  for (let i = 0; i < 5; i++) results.push({ video_id: `now-${i}`, title: 'Some game', views: 1000, age_lo: 12 + i * 9, age_hi: 13 + i * 9 });
  results.push({ video_id: 'too-new', title: 'Some game', views: 999999, age_lo: 2, age_hi: 3 }); // still climbing: left out
  results.push({ video_id: 'off-topic', title: 'Another thing', views: 999999, age_lo: 40, age_hi: 41 });
  const rows = audienceByMonth(results, { topic: /some game/i });
  assert.equal(rows.length, 35);
  const a = audienceShare(rows, { then: { from: 5, to: 7 } });
  assert.equal(a.enough, true);
  assert.equal(a.basis, 'his-window');
  near(a.then, 10000, 1);
  near(a.now, 3000, 1); // five thousand views over days 10 to 59, brought to a 30-day month
  near(a.share, 0.3, 1e-3);
  assert.ok(a.lo < a.share && a.hi > a.share);
  assert.equal(audienceShare(rows.slice(0, 8)).enough, false);
});

// A made-up channel: "GOLD" videos run at three times the rest.
function madeUpModel() {
  const rand = rng(4);
  const videos = [];
  for (let rank = 1; rank <= 600; rank++) {
    const gold = rank % 7 === 0;
    videos.push({ video_id: `v${String(rank).padStart(10, '0')}`, title: gold ? `Finding GOLD in world ${rank}` : `Exploring cave number ${rank}`, views: Math.round(100000 * (gold ? 3 : 1) * Math.exp((rand() - 0.5) * 0.4)), upload_rank: rank, duration_sec: 900 });
  }
  return { residuals: [], market: { spread: null }, carry: null, catalogRows: catalogRows({ read_at: '2026-12-02', videos }), catalog: { noise_sd: 0.15, title_model: { strength: 0.01, calibration: { slope: 1 } }, spread: { tau: 0.3 } } };
}

test('a faded game is read twice, with his videos on it and without, and averaged by the share that is left', () => {
  const gold = [{ label: 'Gold videos', match: 'gold' }];
  const model = madeUpModel();
  const tm = titleModelFor(model, gold);
  const ask = (discount) => ideaEstimate(model, tm, { title: 'The GOLD rush', ingredients: gold, discount });
  const full = ask(1);
  const half = ask(0.5);
  const quarter = ask(0.25);
  const floor = ask(0.05);
  assert.equal(full.faded, undefined);
  assert.ok(full.multiple > 2, `his record in full ${full.multiple}`);
  // The card shows both readings: his record in full, and the game as if he had never played it.
  assert.equal(half.faded.before.multiple, full.multiple);
  assert.ok(half.faded.without.multiple < 1.5, `without his gold videos ${half.faded.without.multiple}`);
  assert.equal(half.faded.videos, model.catalogRows.filter((r) => /gold/i.test(r.title)).length);
  // The drop moves the number however many old videos he has, in step with the share that is left.
  assert.ok(floor.multiple < quarter.multiple && quarter.multiple < half.multiple && half.multiple < full.multiple);
  near((full.mean - quarter.mean) / (full.mean - half.mean), 1.5, 0.01);
  // The two readings disagree, and that disagreement is added to the range: a marked-down estimate is never a surer one.
  assert.ok(half.sd > full.sd, `sd ${half.sd} against ${full.sd}`);
  // A game idea names the faded game apart from its own topic: leaving out the gold videos hardly moves a cave idea.
  const cave = [{ label: 'Cave videos', match: 'cave' }];
  const tmCave = titleModelFor(model, cave);
  const plain = ideaEstimate(model, tmCave, { title: 'Exploring cave number 9', ingredients: cave });
  const other = ideaEstimate(model, tmCave, { title: 'Exploring cave number 9', ingredients: cave, discount: 0.5, fadeMatch: 'gold' });
  assert.equal(other.faded.videos, half.faded.videos);
  near(other.mean, plain.mean, 0.1);
});

test('a faded game is not an idea at all, and a cooling one is never a first pick', () => {
  const idea = (popularity, extra = {}) => ({ id: 'x', title: 'X', game: 'G', thumbnail: 't', priority: 'first', tags: ['a'], beats: ['1', '2', '3'], format: 'f', popularity, evidence: { level: 'good' }, ...extra });
  const set = (i, kind = 'lane') => ({ week: '2026-11-30', created_at: 'now', summary: 's', sections: [{ id: 'ssundee', kind, name: 'SSundee', title: 't', intro: 'i', ideas: [i] }] });
  // Faded: out of the set whatever the estimate says and wherever it sits.
  assert.ok(checkSet(set(idea({ faded: true, cooling: true, share: 0.01 }))).some((p) => /has faded \(1% .*Take the idea out/.test(p)));
  assert.ok(checkSet(set(idea({ faded: true, cooling: true, share: 0.2 }, { priority: 'more' }))).some((p) => /has faded/.test(p)));
  // Cooling: allowed lower down, never first.
  assert.ok(checkSet(set(idea({ faded: false, cooling: true, share: 0.4 }))).some((p) => /is cooling \(40% .*Move it to "more"/.test(p)));
  assert.equal(checkSet(set(idea({ faded: false, cooling: true, share: 0.4 }, { priority: 'more' }))).some((p) => /cooling|faded/.test(p)), false);
  // A game takes time to build, so a cooling wave is never a "build first" either; lower down it may stay.
  assert.ok(checkSet(set(idea({ faded: false, cooling: true, share: 0.4 }), 'games')).some((p) => /the wave is cooling \(40% .*takes time to build/.test(p)));
  assert.equal(checkSet(set(idea({ faded: false, cooling: true, share: 0.4 }, { priority: 'more' }), 'games')).some((p) => /cooling|faded/.test(p)), false);
  assert.ok(checkSet(set(idea({ faded: true, cooling: true, share: 0.1 }), 'games')).some((p) => /has faded/.test(p)));
  assert.equal(checkSet(set(idea({ faded: false, cooling: false, share: 0.9 }))).some((p) => /cooling|faded/.test(p)), false);
});

// The least a compile needs: no fitted catalogue, so no estimates, only looked-up figures.
const bareModel = () => ({ day: '2026-12-02', fit: { effects: [], tests: [], cv: {} }, market: {}, outliers: { n: 0, runs: [] }, catalogRows: [{ id: 'hisVideo001', rank: 5, resid: Math.log(2), title: 'I Caught a Monster', w: 1 }] });
const row = (views, extra = {}) => [{ views, multiple: null, title: 'A video', channel: 'Some Channel', source: 'https://www.youtube.com/results?search_query=worm', read_at: '2026-12-02', from: 'pull searches.json', ...extra }];

test('a gallery counts its own takeaways, and sets each video against a normal from about the same time', () => {
  const ledger = new Map([['newVideo001', row(900000)], ['oldVideo001', row(5000000)], ['hisVideo001', row(4000000, { channel: 'SSundee' })]]);
  const pulls = [{
    day: '2026-12-02', file: 'searches.json', read_at: '2026-12-02',
    searches: [{ query: 'giant worm', filter: 'year', url: 'https://www.youtube.com/results?search_query=giant%20worm', read_at: '2026-12-02', results: [
      { video_id: 'newVideo001', channel_id: 'UCa', age_text: '3 months ago', views: 900000, title: 'A video', channel: 'Some Channel' },
      { video_id: 'oldVideo001', channel_id: 'UCa', age_text: '2 years ago', views: 5000000, title: 'A video', channel: 'Some Channel' },
    ] }],
    pages: [{ channel_id: 'UCa', url: 'https://www.youtube.com/channel/UCa/videos', read_at: '2026-12-02', videos: [100000, 200000, 300000, 400000, 500000].map((views) => ({ views, age_days: 30 })) }],
  }, {
    day: '2026-12-02', file: 'allout-games.json', read_at: '2026-12-02', source: 'https://allout.game/', sample_at: '2026-12-02T20:05:01+00:00', playing_total: 30,
    games: [{ id: 'a'.repeat(24), name: 'Busy Game', playing: 30, plays: 2500000, plays_24h: 12345 }, { id: 'b'.repeat(24), name: 'Brand New', playing: 0, plays: 40, plays_24h: null }],
  }];
  const pick = (video, traits) => ({ video, group: 'Worms', note: 'what to take from it', traits });
  const draft = { week: '2026-11-30', summary: 's', sections: [{
    id: 'thumbs', kind: 'gallery', name: 'Thumbs', title: 't', search: ['giant worm'],
    intro: `On All Out: {ao:${'a'.repeat(24)}} and {ao:${'b'.repeat(24)}}, of {ao:all}.`,
    picks: [pick('newVideo001', ['mouth', 'plain']), pick('oldVideo001', ['mouth']), pick('hisVideo001', [])],
    takeaways: [{ title: 'The mouth', trait: 'mouth', text: '{n:mouth} show it; his ran {x:hisVideo001}.' }, { title: 'Nobody has this', trait: 'wings', text: 'x' }],
  }] };
  const { set, problems } = compileSet(draft, { ledger, model: bareModel(), pulls });
  const g = set.sections[0];
  // Three months old: its views over the middle of that channel's newest videos (300,000).
  assert.equal(g.picks[0].score.multiple, 3);
  // Two years old: a recent normal says nothing about it, so it keeps its views and gets no multiple.
  assert.equal(g.picks[1].score, null);
  // His own: his normal at the time, from the catalogue.
  assert.equal(g.picks[2].score.multiple, 2);
  // Counts come from the picks' own labels, never from the draft's prose.
  assert.equal(g.takeaways[0].count, 2);
  assert.equal(g.takeaways[0].of, 3);
  assert.match(g.takeaways[0].text, /^2 of the 3 show it; his ran \[2x\]\(https:\/\/www\.youtube\.com\/watch\?v=hisVideo001\)\.$/);
  assert.deepEqual(g.takeaways[0].examples, ['oldVideo001', 'newVideo001']); // the most-viewed that show it
  assert.ok(problems.some((p) => /no pick carries the trait "wings"/.test(p)));
  // All Out games are quoted from the saved list: plays in the last day where there is a day to compare.
  assert.match(g.intro, /Busy Game \(\[12,345 plays in the last day, 2\.5M so far\]\(https:\/\/allout\.game\/\)\)/);
  assert.match(g.intro, /Brand New \(\[0 in game, 40 plays so far\]/);
  assert.match(g.intro, /\[2 public games with 30 players in them\]/);
  assert.equal(g.searches[0].videos, 2);
  // A game that is not in the list is a problem, not a blank.
  const bad = compileSet({ ...draft, sections: [{ ...draft.sections[0], intro: `{ao:${'c'.repeat(24)}}` }] }, { ledger, model: bareModel(), pulls });
  assert.ok(bad.problems.some((p) => /not a public All Out game/.test(p)));
});

test('game ideas and thumbnail references are never followed up as videos he was asked to post', () => {
  const idea = { id: 'i', title: 'Dead Giveaway', game: 'All Out', alt_titles: [] };
  const sets = [{ week: '2026-11-30', sections: [{ id: 'all-out-games', kind: 'games', ideas: [idea] }, { id: 'thumbs', kind: 'gallery', ideas: [] }] }];
  const uploads = [{ channel_key: 'ssundee', video_id: 'x', title: 'Dead Giveaway', views: 1, published: '2026-12-03', read_at: '2026-12-04' }];
  assert.equal(followUps(sets, uploads).length, 0);
  // The same idea in a lane is followed up as before.
  assert.ok(followUps([{ week: '2026-11-30', sections: [{ id: 'ssundee', kind: 'lane', ideas: [idea] }] }], uploads).length >= 1);
});

test('day numbers and dates agree', () => {
  assert.equal(isoDay(dayNumber('2026-12-02')), '2026-12-02');
});

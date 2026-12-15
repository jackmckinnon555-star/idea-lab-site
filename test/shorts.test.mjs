// Shorts ideas: a count that climbs. The ladder is the idea, the card's one number is a fact (the
// views on the Short it borrows from), and "where the format is working" is counted, never typed.
// Added 3 Dec 2026 with the Shorts section kind.
import test from 'node:test';
import assert from 'node:assert/strict';
import { compileSet } from '../lib/compile.mjs';
import { checkSet } from '../lib/set.mjs';
import { sectionPage, shortCard } from '../lib/render.mjs';
import { angleRow, ladderProblems, rungCount, shortRow, shownNumber, shownViews } from '../lib/shorts.mjs';

test('a rounded count is read as YouTube shows it, and shown the same way', () => {
  assert.equal(shownNumber('3.6K views'), 3600);
  assert.equal(shownNumber('12M views'), 12000000);
  assert.equal(shownNumber('1.2B views'), 1200000000);
  assert.equal(shownNumber('847 views'), 847);
  assert.equal(shownNumber('1 view'), 1);
  assert.equal(shownNumber('No views'), 0);
  assert.equal(shownViews(19412345), '19.4M');
  assert.equal(shownViews(3600), '3.6K');
  assert.equal(shownViews(120000000), '120M');
});

test('a listed Short is read from YouTube\'s own data: id, title, rounded count and age', () => {
  const s = { accessibilityText: 'Lay\'s 1 vs 1000 SMASH, 17 million views, 1 month ago - play Short', onTap: { innertubeCommand: { reelWatchEndpoint: { videoId: 'W4UwJoocSm0' } } }, overlayMetadata: { primaryText: { content: 'Lay\'s 1 vs 1000 SMASH' }, secondaryText: { content: '17M views' } } };
  assert.deepEqual(shortRow(s), { video_id: 'W4UwJoocSm0', title: 'Lay\'s 1 vs 1000 SMASH', views_text: '17M views', views_shown: 17000000, age_text: '1 month ago' });
  assert.equal(shortRow({ accessibilityText: 'no id here' }), null);
});

const idea = (over = {}) => ({
  id: 'crush', title: 'Crushing 1 Dummy, Then 10, Then 1,000', priority: 'first', format: 'crusher count', tags: ['Count'], family_friendly: true,
  ladder: [{ n: '1', text: 'One dummy under the press. It folds flat.' }, { n: '10', text: 'Ten in a stack. The press slows.' }, { n: '1,000', text: 'A thousand. The press loses.' }],
  payoff: 'The press pops off its frame and the pile is still standing.', hook: 'One dummy, one press, a counter reading 1.',
  from: 'Borrowed from a cooking Short.', lead: 'leadShort01',
  // every Short says how it is shot and gives other ways to shoot it (owner, 4 Dec 2026)
  detail: ['One fixed camera, one cut per count.'], options: [{ name: 'Back down', text: 'Run the counts in reverse and end on the single dummy.' }, { name: 'Two presses', text: 'Race two presses side by side at each count.' }],
  ...over,
});

test('a ladder passes when its counts climb and it ends on a pay-off', () => {
  assert.deepEqual(ladderProblems(idea()), []);
  // Rungs that are sizes or names, with no number in them, are left alone.
  assert.deepEqual(ladderProblems(idea({ ladder: [{ n: 'Small', text: 'A pebble.' }, { n: 'Big', text: 'A boulder.' }, { n: 'Giant', text: 'A moon.' }] })), []);
});

test('a ladder is refused when it is short, does not climb, runs long or has no pay-off', () => {
  assert.match(ladderProblems(idea({ ladder: [{ n: '1', text: 'a' }, { n: '10', text: 'b' }] }))[0], /at least 3 rungs/);
  assert.ok(ladderProblems(idea({ ladder: [{ n: '1', text: 'a' }, { n: '100', text: 'b' }, { n: '10', text: 'c' }] })).some((p) => /do not grow/.test(p)));
  assert.ok(ladderProblems(idea({ ladder: [{ n: '1', text: 'x'.repeat(140) }, { n: '10', text: 'b' }, { n: '100', text: 'c' }] })).some((p) => /140 characters/.test(p)));
  assert.ok(ladderProblems(idea({ payoff: '' })).some((p) => /no pay-off/.test(p)));
  assert.ok(ladderProblems(idea({ ladder: [{ n: '1', text: 'a' }, { n: '', text: 'b' }, { n: '100', text: 'c' }] })).some((p) => /rung 2 has no count/.test(p)));
});

test('a ladder that reads as hurt or gore is refused: slapstick only', () => {
  assert.ok(ladderProblems(idea({ payoff: 'Blood everywhere.' })).some((p) => /hurt or gore/.test(p)));
  assert.ok(ladderProblems(idea({ ladder: [{ n: '1', text: 'The dummy begs.' }, { n: '10', text: 'b' }, { n: '100', text: 'c' }] })).some((p) => /hurt or gore/.test(p)));
  // Crash-test slapstick passes: flattened, launched, bounced.
  assert.deepEqual(ladderProblems(idea({ payoff: 'All 1,000 bounce back up and wave.' })), []);
});

test('a rung\'s count is read as its real number', () => {
  assert.equal(rungCount('1'), 1);
  assert.equal(rungCount('1,000'), 1000);
  assert.equal(rungCount('1K'), 1000);
  assert.equal(rungCount('1.5k'), 1500);
  assert.equal(rungCount('$1M'), 1000000);
  assert.equal(rungCount('$1 Million'), 1000000);
  assert.equal(rungCount('1 billion'), 1000000000);
  assert.equal(rungCount('100%'), 100);
  assert.equal(rungCount('1st'), 1);
  assert.equal(rungCount('10 Minutes'), 10);        // "M" here starts a word: it is not millions
  assert.equal(rungCount('Small'), null);            // a size or a name has no count
  assert.equal(rungCount(''), null);
});

test('a ladder written with K and M climbs, and one that only looks as if it climbs is refused', () => {
  const rungs = (...ns) => ns.map((n, k) => ({ n, text: `step ${k + 1}` }));
  assert.deepEqual(ladderProblems(idea({ ladder: rungs('1', '1K', '1M') })), []);
  assert.deepEqual(ladderProblems(idea({ ladder: rungs('$1', '$1,000', '$1M') })), []);
  // 900 then 1K then 2K climbs; 1K then 900 does not.
  assert.deepEqual(ladderProblems(idea({ ladder: rungs('900', '1K', '2K') })), []);
  assert.ok(ladderProblems(idea({ ladder: rungs('1K', '900', '2K') })).some((p) => /do not grow/.test(p)));
});

const asks = [{ query: '1 vs 1000 smash', filter: 'year', url: 'https://www.youtube.com/results?search_query=1+vs+1000+smash&sp=EgQIBRAJ', read_at: '2026-12-04', rows: [
  { video_id: 'leadShort01', title: 'Chicken 1 vs 1000 SMASH', views_text: '19M views', views_shown: 19000000 },
  { video_id: 'smallShort1', title: 'Snacks 1 vs 1000 smash', views_text: '8.6K views', views_shown: 8600 },
  { video_id: 'midShort001', title: 'Lays 1 vs 1000 SMASH', views_text: '1.2M views', views_shown: 1200000 },
  { video_id: 'offTopic001', title: 'My cat video', views_text: '90M views', views_shown: 90000000 },
] }];
const exactRead = { video_id: 'leadShort01', title: 'Chicken 1 vs 1000 SMASH', views: 19412345, channel: 'Cook', channel_id: 'UCcook', published: '2026-10-08', duration_sec: 81, source: 'https://www.youtube.com/shorts/leadShort01', read_at: '2026-12-04', short: true };

test('an angle is counted from the listed Shorts by title, with the exact read where there is one', () => {
  const r = angleRow({ label: 'Smash it once, then 1,000 times', match: 'smash' }, asks, new Map([[exactRead.video_id, exactRead]]));
  assert.equal(r.listed, 3);
  assert.equal(r.past_1m, 2);
  assert.equal(r.past_10m, 1);
  assert.equal(r.top.video_id, 'leadShort01');
  assert.equal(r.top.views, 19412345);          // the exact count, not the rounded 19M
  assert.equal(r.top.exact, true);
  // With no exact read the rounded figure stands, and says so.
  const rounded = angleRow({ label: 'Smash', match: 'smash' }, asks);
  assert.equal(rounded.top.views, 19000000);
  assert.equal(rounded.top.exact, false);
  assert.equal(angleRow({ label: 'Nothing', match: 'zebra' }, asks).listed, 0);
});

const bareModel = () => ({ day: '2026-12-04', fit: { effects: [], tests: [], cv: {} }, market: {}, outliers: { n: 0, runs: [] }, catalogRows: [] });
const ledgerRow = (v) => [v.video_id, [{ views: v.views, multiple: null, multiple_by: null, title: v.title, channel: v.channel, published: v.published, source: v.source, read_at: v.read_at, from: 'pull shorts.json' }]];
const pulls = () => [{ day: '2026-12-04', file: 'shorts.json', read_at: '2026-12-04', asks, videos: [exactRead] }];
const draftOf = (shorts, over = {}) => ({ week: '2026-11-30', created_at: '2026-12-04T00:00:00Z', summary: 's', sections: [{
  id: 'ragdoll-shorts', kind: 'shorts', name: 'Ragdoll Shorts', title: 'One, then ten, then a thousand', intro: 'Shorts ideas.',
  format: { name: 'How the format runs', steps: [{ n: '1', text: 'Show the thing once.' }, { n: '10', text: 'Same shot, more.' }, { n: '1,000', text: 'The pay-off.' }], notes: [{ title: 'Three steps', text: 'Most use three.', source: 'https://example.com/a' }] },
  angles: { rows: [{ label: 'Smash it once, then 1,000 times', asks: ['1 vs 1000 smash'], match: 'smash' }] },
  refs: [{ video: 'leadShort01', group: 'Not gaming', note: 'The counter stays on screen.' }],
  shorts, ...over,
}] });

test('a Shorts section compiles: the card\'s number is the views on its source, the angle is counted, nothing is estimated', () => {
  const ledger = new Map([ledgerRow(exactRead)]);
  const { set, problems } = compileSet(draftOf([idea(), idea({ id: 'launch', title: 'Launching 1 Dummy', format: 'launch count', priority: 'more' })]), { ledger, model: bareModel(), pulls: pulls() });
  assert.deepEqual(problems, []);
  const s = set.sections[0];
  assert.equal(s.shorts.length, 2);
  assert.deepEqual(s.ideas, []);                               // other tools walk `ideas`; a Shorts idea is not one of theirs
  assert.equal(s.shorts[0].big.value, '19.4M');
  assert.equal(s.shorts[0].big.label, 'views on the Short it borrows from');
  assert.equal(s.shorts[0].lead.url, 'https://www.youtube.com/shorts/leadShort01');
  assert.equal(s.shorts[0].estimate, undefined);
  assert.equal(s.angles.rows[0].past_1m, 2);
  assert.equal(s.angles.rows[0].top.views, 19412345);
  assert.deepEqual(s.sources, { questions: 1, listed: 4, exact: 1, read_at: '2026-12-04' });
  // The section check passes on its own terms (the two standing lanes are missing from this small set).
  const found = checkSet(set, { ledger }).filter((p) => /ragdoll-shorts|crush|launch/.test(p));
  assert.deepEqual(found, []);
  const html = sectionPage(set, s, { week: set.week });
  assert.ok(!html.includes('class="views"'));                    // no summary address given: no switch
  assert.match(sectionPage(set, s, { week: set.week }, { summary: '/summary/week/2026-11-30/' }), /<nav class="views"[^>]*><span class="lbl">View<\/span><a href="\/summary\/week\/2026-11-30\/">Summary<\/a><span aria-current="page">In-Depth<\/span><\/nav>/);
  assert.match(html, /Make these first/);
  assert.match(html, /<ol class="loop ladder" style="--rungs:3">/);
  assert.match(html, /vi_webp\/[\w-]{11}\/oar2\.webp/);         // a Short is drawn upright, from its lighter WebP frame
  assert.match(html, /Where the format is working/);
  assert.doesNotMatch(html, /his normal, expected/);
});

test('the check refuses a Shorts idea with no source video, a repeated format, or a ladder that does not climb', () => {
  const ledger = new Map([ledgerRow(exactRead)]);
  const compiled = (shorts, over) => { const { set } = compileSet(draftOf(shorts, over), { ledger, model: bareModel(), pulls: pulls() }); return checkSet(set, { ledger }); };
  assert.ok(compiled([idea({ lead: 'notCollect1' })]).some((p) => /crush lead: missing video/.test(p)));
  assert.ok(compiled([idea(), idea({ id: 'again' })]).some((p) => /are the same format \(crusher count\)/.test(p)));
  assert.ok(compiled([idea({ ladder: [{ n: '10', text: 'a' }, { n: '1', text: 'b' }, { n: '100', text: 'c' }] })]).some((p) => /do not grow/.test(p)));
  assert.ok(compiled([idea({ family_friendly: false })]).some((p) => /family-friendly/.test(p)));
  assert.ok(compiled([idea({ priority: 'more' })]).some((p) => /nothing is marked to make first/.test(p)));
  assert.ok(compiled([idea({ from: 'It drew 19 million views.' })]).some((p) => /has a number but no link/.test(p)));
  assert.ok(compiled([idea()], { angles: { rows: [{ label: 'Never asked', asks: ['nobody asked this'], match: 'x' }] } }).some((p) => /no saved Shorts list behind it/.test(p)));
  assert.ok(compiled([idea()], { angles: { rows: [{ label: 'Off', asks: ['1 vs 1000 smash'], match: 'zebra' }] } }).some((p) => /matches none of the listed Shorts/.test(p)));
});


test('a Short\'s full card reads as a pitch: the first second, the steps and the last shot are on the card, and the borrowed Short comes after the words', () => {
  const ledger = new Map([ledgerRow(exactRead)]);
  const { set } = compileSet(draftOf([idea({ alt_titles: ['One Press, 1,000 Dummies'] })]), { ledger, model: bareModel(), pulls: pulls() });
  const html = shortCard(set.sections[0].shorts[0]);
  const at = (piece) => { const k = html.indexOf(piece); assert.ok(k >= 0, piece); return k; };
  const order = [at('<h3>'), at('<b>First second.</b> One dummy, one press, a counter reading 1.'), at('<ol class="loop ladder"'), at('<b>Last shot.</b>'), at('Borrowed from:'), at('<details')];
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'the words, in order, then the Short it borrows from');
  // the first second is said once, on the card, not again behind the fold
  const fold = html.slice(at('<details'));
  assert.ok(!/first second/i.test(fold));
  assert.ok(fold.includes('One Press, 1,000 Dummies'));
  assert.ok(fold.includes('Where it comes from'));
  // a Short with no other titles has no empty box for them
  const bare = compileSet(draftOf([idea()]), { ledger, model: bareModel(), pulls: pulls() }).set.sections[0].shorts[0];
  assert.ok(!shortCard(bare).includes('Other titles'));
  assert.ok(!shortCard(bare).includes('<div></div>'));
});


// The format read (lib/format-read.mjs): each Short's format against its channels' own normal Short.
const tabOf = (ch, hitViews) => ({ channel_id: ch, channel: ch, read_at: '2026-12-07', shorts: [
  ...Array.from({ length: 20 }, (_, n) => ({ video_id: `${ch}-o${n}`, title: `Clip ${n}`, views_shown: 100000 + n * 5000 })),
  { video_id: `${ch}-h1`, title: 'Fish 1 vs 1000 SMASH', views_shown: hitViews },
  { video_id: `${ch}-h2`, title: 'Bread 1 vs 1000 smash', views_shown: hitViews },
] });
const tabsPull = (hitViews) => ({ day: '2026-12-07', file: 'short-tabs.json', read_at: '2026-12-07', channels: ['c1', 'c2', 'c3'].map((c) => tabOf(c, hitViews)) });

test('a Short that names what its format\'s titles carry gets a read of that format against its channels\' normal Short', () => {
  const ledger = new Map([ledgerRow(exactRead)]);
  const withTabs = [...pulls(), tabsPull(400000)];
  const { set } = compileSet(draftOf([idea({ format_match: 'smash' })]), { ledger, model: bareModel(), pulls: withTabs });
  const r = set.sections[0].shorts[0].format_read;
  assert.equal(r.enough, true);
  assert.equal(r.n, 6);
  assert.equal(r.channels, 3);
  assert.ok(r.chance_above > 0.9);
  // The Shorts a search found are left out of the read.
  const found = { ...tabsPull(400000) };
  found.channels = found.channels.map((t) => (t.channel_id === 'c1' ? { ...t, shorts: [...t.shorts, { video_id: 'leadShort01', title: 'Chicken 1 vs 1000 SMASH', views_shown: 19000000 }] } : t));
  const again = compileSet(draftOf([idea({ format_match: 'smash' })]), { ledger, model: bareModel(), pulls: [...pulls(), found] }).set.sections[0].shorts[0].format_read;
  assert.equal(again.n, 6);
  // No pattern, no read.
  const none = compileSet(draftOf([idea()]), { ledger, model: bareModel(), pulls: withTabs }).set.sections[0].shorts[0];
  assert.equal(none.format_read, undefined);
});

test('from the week of 7 Dec a Short marked to make first needs its format to read above its channels\' normal', () => {
  const ledger = new Map([ledgerRow(exactRead)]);
  const problemsFor = (week, hitViews) => {
    const draft = { ...draftOf([idea({ format_match: 'smash' })]), week };
    const { set } = compileSet(draft, { ledger, model: bareModel(), pulls: [...pulls(), tabsPull(hitViews)] });
    return checkSet(set, { ledger }).filter((p) => /ragdoll-shorts/.test(p));
  };
  assert.ok(problemsFor('2026-12-07', 30000).some((p) => /ragdoll-shorts \/ crush: marked to make first, but it has no clear read \(Its format runs at [\d.]+x its channels' normal Short: a \d+% chance it beats it\)/.test(p)));
  assert.deepEqual(problemsFor('2026-12-07', 400000).filter((p) => /no clear read/.test(p)), []);
  assert.deepEqual(problemsFor('2026-11-30', 30000).filter((p) => /no clear read/.test(p)), []);
  // When no Short clears the bar, none needs to be marked first.
  const none = { ...draftOf([idea({ format_match: 'smash', priority: 'more' })]), week: '2026-12-07' };
  const { set } = compileSet(none, { ledger, model: bareModel(), pulls: [...pulls(), tabsPull(30000)] });
  assert.deepEqual(checkSet(set, { ledger }).filter((p) => /nothing is marked to make first/.test(p)), []);
});


test('a Short\'s card says how its format runs against its channels\' normal Short, in numbers the code computed', () => {
  const base = { ...idea(), lead: null, big: { value: '19.4M', label: 'views' }, proof: [] };
  const html = shortCard({ ...base, format_label: 'Shorts with a count of 1,000 or more in the title', format_read: { enough: true, lift: 1.25, lo: 0.93, hi: 1.65, n: 72, channels: 15, chance_above: 0.897 } });
  assert.match(html, /<p class="read"><b>How the format runs\.<\/b> Shorts with a count of 1,000 or more in the title: 1\.25x their channels' normal Short \(likely 0\.93x to 1\.65x; 72 Shorts, 15 channels\): a 89% chance it beats it\.<\/p>/);
  // No read, no line.
  assert.doesNotMatch(shortCard({ ...base, format_read: { enough: false, n: 2, channels: 1, chance_above: null } }), /class="read"/);
  assert.doesNotMatch(shortCard(base), /class="read"/);
});

// A showcase: a spotlight about one of our own games. Every idea on it has to sell the game: the
// game's name in a title and in the opening, its real toys on screen, and a last line that sends the
// viewer to play. Added 3 Dec 2026 with the Ragdoll videos tab.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PLAY_IT, MAX_SHORT_SEC, showcaseProblems, showcaseToys } from '../lib/showcase.mjs';
import { checkSet, movedSections } from '../lib/set.mjs';
import { compileSet } from '../lib/compile.mjs';
import { climbBlock, overviewWords, sectionPage, sellsBlock } from '../lib/render.mjs';

const toy = (title, confirmed = true) => ({ group: 'The toys', title, text: 'What it does.', source: 'https://example.com/toy', confirmed });
const idea = (over = {}) => ({
  id: 'rv-fan', priority: 'more', game: 'Ragdoll Lab', family_friendly: true,
  title: '1 Fan vs 1,000 Fans in Ragdoll Lab', alt_titles: ['The Fan Got Out Of Hand'],
  beats: ['Open in Ragdoll Lab: one fan, one dummy each.', 'Ten fans. The floor is a trampoline now.', 'A wall of fans. Last dummy on the platform wins.'],
  ladder: [{ n: '1', text: 'One fan. The dummy leans.' }, { n: '10', text: 'Ten fans. He slides.' }, { n: '1,000', text: 'A wall of fans. He leaves the map.' }],
  payoff: 'The winner stands alone in an empty lab.',
  sells: { toys: ['Fan', 'Trampoline'], play_it: 'Ragdoll Lab is free on All Out: go and beat our score.' },
  lead: { video_id: 'aaaaaaaaaaa', short: false, duration_sec: 1260 },
  ...over,
});
const section = (ideas = [idea()], over = {}) => ({
  id: 'ragdoll-videos', kind: 'spotlight',
  showcase: { game: 'Ragdoll Lab', ao: '6b0c7b8c2745d86e702bf363', toys: 'The toys' },
  overview: { what: 'A lab.', whats_new: [toy('Fan'), toy('Trampoline'), toy('Cannon', false), { group: 'Updates', title: 'New map', text: 'x', source: 'https://example.com/u', confirmed: true }] },
  ideas, ...over,
});
const has = (problems, re) => problems.some((p) => re.test(p));

test('the toy list is the named group of the overview, and nothing else', () => {
  assert.deepEqual(showcaseToys(section()), [{ name: 'Fan', confirmed: true }, { name: 'Trampoline', confirmed: true }, { name: 'Cannon', confirmed: false }]);
  assert.deepEqual(showcaseToys({ id: 'x' }), []);
});

test('an idea that sells the game passes', () => {
  assert.deepEqual(showcaseProblems(section()), []);
});

test('a section that is not a showcase is left alone', () => {
  assert.deepEqual(showcaseProblems({ id: 'fortnite-infinite', kind: 'spotlight', ideas: [{ id: 'a' }] }), []);
});

test('a showcase with no toys says so once and does not crash', () => {
  const none = showcaseProblems(section([idea()], { overview: { what: 'A lab.', whats_new: [] } }));
  assert.equal(none.length, 1);
  assert.match(none[0], /lists the game's toys/);
  assert.equal(showcaseProblems(section([idea()], { overview: undefined })).length, 1);
});

test('a showcase that is not written as { game, ao, toys } is refused, not quietly skipped', () => {
  for (const bad of ['Ragdoll Lab', true, ['Ragdoll Lab'], 7]) {
    const found = showcaseProblems(section([idea({ sells: undefined, ladder: undefined })], { showcase: bad }));
    assert.equal(found.length, 1, JSON.stringify(bad));
    assert.match(found[0], /^ragdoll-videos: "showcase" must be \{ game, ao, toys \}/);
  }
  assert.ok(has(checkSet(setOf(named({ showcase: 'Ragdoll Lab' }))), /"showcase" must be \{ game, ao, toys \}/));
  // A section with no showcase at all is still simply not one.
  for (const none of [undefined, null, false]) assert.deepEqual(showcaseProblems(section([idea()], { showcase: none })), []);
});

test('a toy listed twice is reported, whatever the capitals or the spaces', () => {
  const twice = { what: 'A lab.', whats_new: [toy('Fan'), toy('fan '), toy('Trampoline')] };
  assert.ok(has(showcaseProblems(section([idea()], { overview: twice })), /ragdoll-videos: a toy is listed twice/));
  assert.ok(!has(showcaseProblems(section()), /listed twice/));
});

test('a theme we do not build on is refused in the last shot, the closing line and a rung', () => {
  assert.ok(has(showcaseProblems(section([idea({ payoff: 'The loser goes straight to hell.' })])), /rv-fan: uses a theme we do not build on/));
  assert.ok(has(showcaseProblems(section([idea({ sells: { toys: ['Fan', 'Trampoline'], play_it: 'Ragdoll Lab is free on All Out: go and summon a demon.' } })])), /uses a theme we do not build on/));
  assert.ok(has(showcaseProblems(section([idea({ ladder: [{ n: '1', text: 'One fan.' }, { n: '10', text: 'Ten fans and a pentagram.' }, { n: '100', text: 'A wall of fans.' }] })])), /uses a theme we do not build on/));
  assert.ok(!has(showcaseProblems(section()), /theme/));
});

test('a lead whose length is not on file, or that runs three minutes or less, is not shown to be a full-length video', () => {
  const lead = (l) => showcaseProblems(section([idea({ lead: l })])).filter((p) => /lead/.test(p));
  // No saved length (a lead known only from an outliers run or a channel feed): nothing shows it is full-length.
  assert.match(lead({ video_id: 'aaaaaaaaaaa' })[0], /rv-fan: its lead has no saved length/);
  assert.match(lead({ video_id: 'aaaaaaaaaaa', short: false })[0], /its lead has no saved length/);
  // A Short can run three minutes, so a length up to that proves nothing either.
  assert.match(lead({ video_id: 'aaaaaaaaaaa', duration_sec: 95 })[0], /its lead is a Short/);
  assert.match(lead({ video_id: 'aaaaaaaaaaa', duration_sec: MAX_SHORT_SEC })[0], /its lead is a Short/);
  assert.deepEqual(lead({ video_id: 'aaaaaaaaaaa', duration_sec: MAX_SHORT_SEC + 1 }), []);
  // One line a lead, never two.
  assert.equal(lead({ video_id: 'aaaaaaaaaaa', short: true }).length, 1);
  assert.equal(lead({ video_id: 'aaaaaaaaaaa', duration_sec: 41 }).length, 1);
  // An idea with no lead, or one still written as a bare id, is the ordinary check's to report.
  assert.deepEqual(lead(undefined), []);
  assert.deepEqual(lead('aaaaaaaaaaa'), []);
});

test('a showcase names its game and gives its All Out id', () => {
  assert.ok(has(showcaseProblems(section([idea()], { showcase: { game: '', ao: '6b0c7b8c2745d86e702bf363', toys: 'The toys' } })), /names its game/));
  assert.ok(has(showcaseProblems(section([idea()], { showcase: { game: 'Ragdoll Lab', ao: 'nope', toys: 'The toys' } })), /All Out id/));
});

test('toy names match whatever the capitals, and a toy that is not on the list is named', () => {
  assert.deepEqual(showcaseProblems(section([idea({ sells: { toys: ['fan', ' TRAMPOLINE '], play_it: 'Play Ragdoll Lab on All Out.' } })])), []);
  assert.ok(has(showcaseProblems(section([idea({ sells: { toys: ['Fan', 'Trampolene'], play_it: 'Play Ragdoll Lab on All Out.' } })])), /"Trampolene" is not on the game's toy list/));
  assert.ok(has(showcaseProblems(section([idea({ sells: { toys: ['Fan'], play_it: 'Play Ragdoll Lab on All Out.' } })])), /fewer than 2 of the game's toys/));
});

test('the game is named in a title, in the opening and in the closing line', () => {
  // The main title may leave the name out when another title carries it.
  assert.deepEqual(showcaseProblems(section([idea({ title: '1 Fan vs 1,000 Fans', alt_titles: ['RAGDOLL LAB: 1,000 Fans'] })])), []);
  assert.ok(has(showcaseProblems(section([idea({ title: '1 Fan vs 1,000 Fans', alt_titles: ['Too Many Fans'] })])), /no title names Ragdoll Lab/));
  assert.ok(has(showcaseProblems(section([idea({ beats: ['One fan, one dummy.', 'Ten fans.', 'A wall of fans.'] })])), /first beat does not name Ragdoll Lab/));
  assert.ok(has(showcaseProblems(section([idea({ sells: { toys: ['Fan', 'Trampoline'], play_it: '' } })])), /no closing line/));
  assert.ok(has(showcaseProblems(section([idea({ sells: { toys: ['Fan', 'Trampoline'], play_it: 'Go and beat our score.' } })])), /closing line does not name Ragdoll Lab/));
  assert.ok(has(showcaseProblems(section([idea({ sells: { toys: ['Fan', 'Trampoline'], play_it: `Ragdoll Lab ${'x'.repeat(MAX_PLAY_IT)}` } })])), /closing line is \d+ characters/));
});

test('a do-first idea uses only toys checked in the game, and any idea on an unchecked toy carries a caution', () => {
  const cannon = { toys: ['Fan', 'Cannon'], play_it: 'Play Ragdoll Lab on All Out.' };
  assert.ok(has(showcaseProblems(section([idea({ priority: 'first', sells: cannon, caution: 'Check the cannon is in the game.' })])), /do-first idea uses "Cannon", which has not been checked/));
  assert.ok(has(showcaseProblems(section([idea({ sells: cannon })])), /uses "Cannon", which has not been checked in the game, and has no caution/));
  assert.ok(!has(showcaseProblems(section([idea({ sells: cannon, caution: 'Check the cannon is in the game.' })])), /Cannon/));
});

test('until two of the game\'s toys are checked, a do-first idea may use unchecked ones, but only with a caution', () => {
  // An idea needs two toys, so with fewer than two checked nothing could be marked to do first at all.
  const unchecked = { what: 'A lab.', whats_new: [toy('Fan', false), toy('Trampoline', false), toy('Cannon', false)] };
  const first = (over = {}) => idea({ priority: 'first', ...over });
  assert.deepEqual(showcaseProblems(section([first({ caution: 'Check the fan and the trampoline are in the game.' })], { overview: unchecked })), []);
  assert.ok(has(showcaseProblems(section([first()], { overview: unchecked })), /uses "Fan", which has not been checked in the game, and has no caution/));
  // One checked toy is still not enough to build a do-first idea on.
  const one = { what: 'A lab.', whats_new: [toy('Fan'), toy('Trampoline', false)] };
  assert.ok(!has(showcaseProblems(section([first({ caution: 'Check the trampoline is in the game.' })], { overview: one })), /do-first/));
});

test('a video idea borrows from a full-length video, plays in the game, is family-friendly and climbs', () => {
  assert.ok(has(showcaseProblems(section([idea({ lead: { video_id: 'aaaaaaaaaaa', short: true } })])), /lead is a Short/));
  // A Short is known by its flag, by a /shorts/ address, or by running a minute or less.
  assert.ok(has(showcaseProblems(section([idea({ lead: { video_id: 'aaaaaaaaaaa', url: 'https://www.youtube.com/shorts/aaaaaaaaaaa' } })])), /lead is a Short/));
  assert.ok(has(showcaseProblems(section([idea({ lead: { video_id: 'aaaaaaaaaaa', duration_sec: 41 } })])), /lead is a Short/));
  assert.ok(!has(showcaseProblems(section([idea({ lead: { video_id: 'aaaaaaaaaaa', url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', duration_sec: 1260 } })])), /lead is a Short/));
  assert.ok(has(showcaseProblems(section([idea({ game: 'Roblox' })])), /is played in Ragdoll Lab/));
  assert.ok(has(showcaseProblems(section([idea({ family_friendly: false })])), /family-friendly/));
  assert.ok(has(showcaseProblems(section([idea({ ladder: [{ n: '1', text: 'a' }, { n: '10', text: 'b' }] })])), /at least 3 rungs/));
  assert.ok(has(showcaseProblems(section([idea({ payoff: 'Blood everywhere.' })])), /hurt or gore/));
});

test('between them the ideas show the game\'s checked toys, not the same two every time', () => {
  const three = [idea(), idea({ id: 'rv-b' }), idea({ id: 'rv-c' })];
  const wide = { what: 'A lab.', whats_new: [toy('Fan'), toy('Trampoline'), toy('Press')] };
  assert.ok(has(showcaseProblems(section(three, { overview: wide })), /use 2 of the game's 3 checked toys/));
  const spread = [idea(), idea({ id: 'rv-b', sells: { toys: ['Press', 'Fan'], play_it: 'Play Ragdoll Lab on All Out.' } }), idea({ id: 'rv-c' })];
  assert.ok(!has(showcaseProblems(section(spread, { overview: wide })), /checked toys/));
});

// checkSet on a one-section set also reports the missing lanes and other things: these tests look
// only for the lines this plan adds.
const setOf = (...sections) => ({ week: '2026-11-30', created_at: '2026-12-03T00:00:00Z', summary: 's', sections });
const named = (over = {}) => ({ ...section(), name: 'Ragdoll videos', title: 'Ragdoll videos', intro: 'Videos.', ...over });

test('the weekly check runs the showcase rules on a spotlight', () => {
  const bad = named({ ideas: [idea({ sells: { toys: ['Fan', 'Trampolene'], play_it: 'Play Ragdoll Lab on All Out.' } })] });
  assert.ok(has(checkSet(setOf(bad)), /"Trampolene" is not on the game's toy list/));
  assert.ok(!has(checkSet(setOf(named())), /toy list|closing line|checked toys/));
});

test('only a spotlight can be a showcase', () => {
  assert.ok(has(checkSet(setOf(named({ kind: 'lane' }))), /only a spotlight can be a showcase/));
});

test('a renamed section lists its old ids, and each is sent on', () => {
  assert.deepEqual(movedSections(setOf(named({ was: ['ragdoll-shorts'] }))), [{ from: 'ragdoll-shorts', to: 'ragdoll-videos' }]);
  assert.deepEqual(movedSections(setOf(named())), []);
  assert.deepEqual(movedSections(setOf(named({ was: 'ragdoll-shorts' }))), []);        // not a list: reported by the check, never sent on
  assert.ok(has(checkSet(setOf(named({ was: 'ragdoll-shorts' }))), /"was" lists the section's earlier ids/));
  assert.ok(has(checkSet(setOf(named({ was: ['Ragdoll Shorts'] }))), /"was" lists the section's earlier ids/));
  // An old id that is still a section this week would send a live page away.
  const other = { id: 'ragdoll-shorts', kind: 'lane', name: 'x', title: 'x', intro: 'x', ideas: [] };
  assert.ok(has(checkSet(setOf(named({ was: ['ragdoll-shorts'] }), other)), /"was" names ragdoll-shorts, which is a section this week/));
});

// The check reads the compiled idea. A collected video's newest row can be a search listing, whose
// address says nothing about its length, so the compiler stamps what was saved about the video.
const bareModel = () => ({ day: '2026-12-05', fit: { effects: [], tests: [], cv: {} }, market: {}, outliers: { n: 0, runs: [] }, catalogRows: [] });
const listed = (id) => [id, [{ views: 5000000, multiple: null, multiple_by: null, title: `Video ${id}`, channel: 'Someone', source: 'https://www.youtube.com/results?search_query=ragdoll', read_at: '2026-12-05', from: 'pull searches.json' }]];
const saved = () => [
  { day: '2026-12-04', file: 'shorts.json', read_at: '2026-12-04', asks: [], videos: [{ video_id: 'aShortLead1', views: 5000000, duration_sec: 81, source: 'https://www.youtube.com/shorts/aShortLead1', short: true }] },
  { day: '2026-12-05', file: 'searches.json', read_at: '2026-12-05', searches: [{ query: 'ragdoll', filter: 'year', url: 'https://www.youtube.com/results?search_query=ragdoll', results: [{ video_id: 'aLongLead01', views: 5000000, duration_sec: 1260 }, { video_id: 'longShort01', views: 5000000, duration_sec: 95 }], shorts: [{ video_id: 'shelfShort1', views: 5000000 }] }] },
];

test('a showcase idea\'s lead says whether it is a Short, from what was saved about the video', () => {
  const ledger = new Map([listed('aShortLead1'), listed('aLongLead01'), listed('shelfShort1'), listed('longShort01'), listed('noLength001')]);
  const compiled = (lead, over = {}) => compileSet(setOf(named({ ideas: [idea({ lead, format: 'fan count' })], ...over })), { ledger, model: bareModel(), pulls: saved() }).set;
  const short = compiled('aShortLead1');
  assert.equal(short.sections[0].ideas[0].lead.short, true);
  assert.ok(has(checkSet(short, { ledger }), /lead is a Short/));
  assert.ok(has(checkSet(compiled('shelfShort1'), { ledger }), /lead is a Short/));          // among a search's results of a minute or less
  const long = compiled('aLongLead01');
  assert.equal(long.sections[0].ideas[0].lead.duration_sec, 1260);
  assert.ok(!has(checkSet(long, { ledger }), /its lead/));
  // A Short of a minute and a half that a search listed among its ordinary results carries no flag, only its length.
  const longShort = compiled('longShort01');
  assert.deepEqual([longShort.sections[0].ideas[0].lead.short, longShort.sections[0].ideas[0].lead.duration_sec], [undefined, 95]);
  assert.ok(has(checkSet(longShort, { ledger }), /lead is a Short/));
  // A collected video no saved pull gives a length for cannot be shown to be full-length.
  assert.ok(has(checkSet(compiled('noLength001'), { ledger }), /lead has no saved length/));
  // A section that is not a showcase keeps its lead as it was.
  assert.equal(compiled('aShortLead1', { showcase: undefined }).sections[0].ideas[0].lead.short, undefined);
});

test('a showcase\'s built page draws each idea\'s ladder, says how it sells the game, and words its overview for a game', () => {
  const ledger = new Map([listed('aLongLead01')]);
  const draft = setOf(named({ ideas: [idea({ lead: 'aLongLead01', format: 'fan count' })] }));
  const { set } = compileSet(draft, { ledger, model: bareModel(), pulls: saved() });
  const html = sectionPage(set, set.sections[0], { week: set.week });
  assert.match(html, /<ol class="loop ladder" style="--rungs:3">/);
  assert.match(html, /<b>Last shot\.<\/b> The winner stands alone in an empty lab\./);
  assert.match(html, /<h4>How it sells Ragdoll Lab<\/h4>/);
  assert.match(html, /<h2>What the game has<\/h2>/);
  assert.match(html, /In the game/);
  assert.match(html, /Not yet checked in the game/);                    // the fixture's Cannon
  assert.doesNotMatch(html, /What is new|Teased or reported|What earlier relaunches showed/);
});

test('the card draws the ladder and the last shot, and nothing for an idea with no ladder', () => {
  const html = climbBlock(idea());
  assert.match(html, /<ol class="loop ladder" style="--rungs:3">/);
  assert.match(html, /<span>1,000<\/span>A wall of fans\. He leaves the map\./);
  assert.match(html, /<b>Last shot\.<\/b> The winner stands alone in an empty lab\./);
  assert.equal(climbBlock({ id: 'plain', title: 'No ladder' }), '');
  assert.equal(climbBlock({ ladder: [] }), '');
});

test('the card says how the idea sells the game, on a showcase only', () => {
  const html = sellsBlock(idea({ sells: { toys: ['Fan', '<b>Trampoline</b>'], play_it: 'Ragdoll Lab is free on All Out.' } }), section());
  assert.match(html, /<h4>How it sells Ragdoll Lab<\/h4>/);
  assert.match(html, /<li>Fan<\/li>/);
  assert.match(html, /&lt;b&gt;Trampoline&lt;\/b&gt;/);                 // typed text is never read as markup
  assert.match(html, /<b>Last line\.<\/b> Ragdoll Lab is free on All Out\./);
  assert.equal(sellsBlock(idea(), { id: 'fortnite-infinite', kind: 'spotlight' }), '');
  assert.equal(sellsBlock({ id: 'x' }, section()), '');
});

test('a showcase\'s overview is about what the game has, not about a release', () => {
  assert.deepEqual(overviewWords(section()), { news: 'What the game has', yes: 'In the game', no: 'Not yet checked in the game', lessons: 'What the format has shown' });
  assert.deepEqual(overviewWords({ id: 'fortnite-infinite' }), { news: 'What is new', yes: 'Confirmed', no: 'Teased or reported', lessons: 'What earlier relaunches showed' });
});

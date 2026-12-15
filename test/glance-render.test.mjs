// The Idea Lab's summary (once "at a glance"): the pages themselves. Getting around is two things
// only: the tabs (each its own page) and a card that opens its idea's own page, which has one way
// back. Nothing reaches a page that the model did not hand over, and every link on every page lands
// on something. Beside the logo, every page has the switch to the full version of the same thing.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUMMARY_ENV, buildEnv, forwardFiles, forwardTo, lostSwitches, sendProblem, summaryFirst, writeSummary } from '../lib/glance-build.mjs';
import { viewSwitch } from '../lib/views.mjs';
import { addressProblems, glanceModel, groupPath, homePath, ideaPath, mainLinks, unusableIds, weekPath } from '../lib/glance.mjs';
import { movedLines, sendPlan } from '../lib/glance-build.mjs';
import { glancePages, groupPage, ideaPage, tile, topPage } from '../lib/glance-render.mjs';
import { leaksIn } from '../lib/private.mjs';
import { without } from '../glance/app.js';

const W = '2026-11-30';
const video = (id, over = {}) => ({ video_id: id, title: `Video ${id}`, channel: 'Someone', views: 1234567, url: `https://www.youtube.com/watch?v=${id}`, ...over });
const set = () => ({
  week: W,
  sections: [
    { id: 'ssundee', kind: 'lane', name: 'SSundee', title: 'For the main channel', ideas: [
      { id: 'egg-heist', priority: 'more', title: 'Whoever STEALS The Most Eggs Wins', game: 'Steal An Egg', when: 'Thursday', contest: 'Friend against friend: the richest pen wins.', thumbnail: 'An avatar sprinting with a glowing egg.', alt_titles: ['The Egg Heist'],
        big: { value: '1.54M', label: 'views on the lead video, posted 6 days ago', tone: 'plain' }, evidence: { level: 'open', chips: [{ tone: 'down', text: 'Falling: players down 42% in 30 days' }] },
        lead: video('ddddddddddd'), proof: [video('eeeeeeeeeee')], caution: 'Check the servers are up (see the note below). And more.' },
      { id: 'mc-first', priority: 'first', title: 'Minecraft But <b>Only</b> "Villagers" & Us', game: 'Minecraft', contest: 'A race.', thumbnail: '', alt_titles: [],
        big: { value: '1.19x', label: 'his normal, expected (likely 0.9x to 1.5x)', tone: 'lean' }, evidence: { level: 'good', chips: [] }, lead: video('hhhhhhhhhhh') },
    ] },
    { id: 'fortnite-infinite', kind: 'spotlight', name: 'Fortnite Infinite', title: 'Fortnite Infinite: the relaunch', overview: { countdown: { to: '2026-12-05T19:00:00Z', when: 'Sat 5 Dec, 2:00 PM ET', label: 'the finale event', source: 'https://example.test/event' } }, ideas: [
      { id: 'fn-end', priority: 'more', title: 'The LAST 2 Hours', game: 'Fortnite', contest: 'Duo against duo.', big: { value: '1.14M', label: 'views on the lead video', tone: 'plain' }, lead: video('iiiiiiiiiii') },
    ] },
    { id: 'all-out-games', kind: 'games', name: 'All Out games', ideas: [
      { id: 'ao-bloop', priority: 'first', title: 'Deep Catch', video_title: 'I Caught The BLOOP!', pitch: 'Fish deeper each round. The biggest catch when the horn sounds wins the lake.', contest: 'The biggest catch wins.', thumbnail: 'A huge shadow under a tiny boat.', alt_titles: [],
        build: { size: 'small' }, latch_big: { value: '1.42x', label: "what a video on it gets against its own channel's normal (likely 1.22x to 1.54x)", tone: 'up' },
        virality: { reach: { views30: 34000000, views_prev30: 2700000, videos30: 102, growth: 12.6 } },
        topic: { name: 'The Bloop (giant sea creatures)', grade: 'strong', why: '69 channels posted it', reading: { staying: 'rising', thumbs: [video('aaaaaaaaaaa'), video('bbbbbbbbbbb'), video('ccccccccccc', { short: true })] } } },
      { id: 'ao-new', priority: 'more', title: 'Toy Box', video_title: 'The Toy Nobody Has Yet', pitch: 'A new toy.', contest: 'First to ten.', thumbnail: 'A box with a question mark.', alt_titles: [],
        big: { value: '26K', label: 'plays a day for the nearest game', tone: 'plain' }, topic: { name: 'A new toy', grade: 'unicorn', why: 'no videos yet', reading: { staying: 'unknown', thumbs: [] } } },
    ] },
    { id: 'monster-thumbnails', kind: 'gallery', name: 'Monster thumbnails', title: 'Monster thumbnails that did well', takeaways: [{ title: 'The mouth is the picture', count: 19, of: 29 }], picks: [
      { video: video('fffffffffff', { views: 3700000 }), group: 'Giant worms', note: 'One mouth, lit from inside.', score: { multiple: 2.2, by: 'own', against: "its channel's recent normal" } },
    ] },
  ],
});
const model = () => glanceModel(set(), { main: 'https://main.test' });
const find = (m, id) => m.groups.flatMap((g) => g.tiles).find((t) => t.id === id);
const group = (m, id) => m.groups.find((g) => g.id === id);
const count = (html, piece) => html.split(piece).length - 1;
const all = (m, opts) => glancePages(m, opts).map((p) => p.html).join('\n');

test('a card is one link to its idea\'s own page, with the picture, the title and the number', () => {
  const m = model();
  const t = find(m, 'egg-heist');
  const html = tile(t, { href: ideaPath(W, t) });
  assert.match(html, /^<a class="tile" href="\/summary\/week\/2026-11-30\/ssundee\/egg-heist\/">/);
  assert.equal(count(html, '<a '), 1);
  assert.ok(!html.includes('target='), 'a card inside the site opens in the same tab');
  assert.ok(!html.includes(' id='), 'a card carries its id only where it is the way back');
  assert.match(tile(t, { href: ideaPath(W, t), anchor: true }), /^<a class="tile" href="[^"]+" id="egg-heist">/);
  assert.equal(count(html, '<img '), 1);
  // a card's picture is offered the 320 file and the 640 one in the lighter format, never the 1280 one: a card is not drawn that wide
  assert.match(html, /src="https:\/\/i\.ytimg\.com\/vi\/ddddddddddd\/mqdefault\.jpg" srcset="https:\/\/i\.ytimg\.com\/vi\/ddddddddddd\/mqdefault\.jpg 320w, https:\/\/i\.ytimg\.com\/vi_webp\/ddddddddddd\/sddefault\.webp 640w" sizes="/);
  assert.ok(!html.includes('maxresdefault'));
  assert.match(html, /loading="lazy"/);
  assert.ok(!html.includes('fetchpriority'));
  assert.match(html, /<b>1\.54M<\/b> <i>views on the lead video<\/i>/);
  assert.match(html, /<span class="line">Friend against friend: the richest pen wins\.<\/span>/);
  // its warning sits between the number and the line; an idea without one has no such line
  assert.match(html, /<\/span>\s*<span class="warn">Falling: players down 42% in 30 days<\/span>\s*<span class="line">/);
  assert.ok(!tile(find(m, 'mc-first')).includes('class="warn"'));
});

test('a thumbnail reference has no page of its own: its card opens the video beside the site', () => {
  const m = model();
  const html = tile(find(m, 'v-fffffffffff'), { href: '/should/not/be/used/', anchor: true });
  assert.match(html, /^<a class="tile pick" href="https:\/\/www\.youtube\.com\/watch\?v=fffffffffff" target="_blank" rel="noopener" id="v-fffffffffff">/);
  assert.ok(!html.includes('/should/not/be/used/'));
  assert.ok(!glancePages(m).some((p) => p.path.includes('v-fffffffffff')));
});

test('three pictures make a mosaic, the first one fetched first at the top of the page; none makes a brief', () => {
  const m = model();
  const t = find(m, 'ao-bloop');
  const hero = tile(t, { href: ideaPath(W, t), mosaic: true, hero: true, lead: true });
  assert.match(hero, /^<a class="tile first hero" href="\/summary\/week\/2026-11-30\/ssundee\/ao-bloop\/">/); // an All Out idea lives on the main channel's tab
  assert.equal(count(hero, '<img '), 3);
  // one picture a page is fetched first: the large one. The two beside it load with it, unhurried, and none waits
  assert.equal(count(hero, 'fetchpriority="high"'), 1);
  assert.match(hero, /<span class="pic mosaic"><img [^>]*maxresdefault\.webp 1280w[^>]*fetchpriority="high"/);
  assert.ok(!hero.includes('loading="lazy"'));
  // the two small pictures are never drawn wider than the 320 file, so that is the only one they name
  assert.equal(count(hero, 'srcset='), 1);
  // further down a page the same card waits until it comes near the screen, and its large picture stops at 640
  const lower = tile(t, { href: ideaPath(W, t), mosaic: true });
  assert.equal(count(lower, 'loading="lazy"'), 3);
  assert.ok(!lower.includes('maxresdefault') && !lower.includes('fetchpriority'));
  assert.match(hero, /<span class="flag">Build first<\/span>/);
  // a game's card has one number only (14 Dec 2026): the size of the wave is on its own page
  assert.ok(!hero.includes('<em>') && !hero.includes('34M views in 30 days'));
  const none = tile(find(m, 'ao-new'), { mosaic: true });
  assert.equal(count(none, '<img '), 0);
  assert.match(none, /<b>No videos on it yet<\/b>A box with a question mark\./);
});

test('a lead card with one picture asks for the lead card\'s size, not a small card\'s', () => {
  const t = find(model(), 'mc-first');
  assert.match(tile(t, { hero: true, eager: true }), /sizes="\(max-width: 760px\) 100vw, \(max-width: 1280px\) 60vw, 780px"/);
  assert.match(tile(t), /sizes="\(max-width: 560px\) 100vw, \(max-width: 1000px\) 50vw, 420px"/);
});

test('text from the set is escaped wherever it lands', () => {
  const m = model();
  const t = find(m, 'mc-first');
  for (const html of [tile(t), ideaPage(m, group(m, 'ssundee'), t), topPage(m), groupPage(m, group(m, 'ssundee'))]) {
    assert.ok(!html.includes('<b>Only</b>'));
    assert.match(html, /Minecraft But &lt;b&gt;Only&lt;\/b&gt; &quot;Villagers&quot; &amp; Us/);
  }
});

test('markup typed into any field of the set reaches the pages as text', () => {
  const U = '<u>x</u> & "y"';
  const m = glanceModel({ week: W, sections: [
    { id: 'ssundee', kind: 'lane', name: `Lane ${U}`, title: `Title ${U}`, dropped: [{ trend: `Gone ${U}` }], ideas: [
      { id: 'a', priority: 'first', title: `T ${U}`, game: `G ${U}`, when: `W ${U}`, contest: `C ${U}`, thumbnail: `P ${U}`, alt_titles: [`A ${U}`],
        big: { value: `9 ${U}`, label: `L ${U}`, tone: 'plain' }, evidence: { level: 'open', chips: [{ tone: 'down', text: `D ${U}` }] },
        lead: video('lllllllllll', { title: `V ${U}`, channel: `Ch ${U}`, age: `Age ${U}` }) },
    ] },
    { id: 'fn', kind: 'spotlight', name: 'Spot', overview: { countdown: { to: '2026-12-05T19:00:00Z', when: `When ${U}`, label: `Event ${U}` } }, ideas: [{ id: 'b', title: 'B' }] },
    { id: 'refs', kind: 'gallery', name: 'Refs', takeaways: [{ title: `Lesson ${U}`, count: 1, of: 2 }], picks: [{ video: video('mmmmmmmmmmm'), group: `Grp ${U}`, note: `Note ${U}` }] },
  ] }, { main: 'https://main.test' });
  const html = all(m);
  assert.ok(!html.includes('<u>'), 'a typed tag reached a page as markup');
  // every place the text lands: tabs, section heading, left-out names, card, idea page, event, lesson, reference
  for (const word of ['Lane', 'Title', 'Gone', 'T', 'G', 'W', 'C', 'P', 'A', '9', 'L', 'D', 'V', 'Ch', 'Age', 'When', 'Event', 'Lesson', 'Grp', 'Note']) {
    assert.ok(html.includes(`${word} &lt;u&gt;x&lt;/u&gt; &amp; &quot;y&quot;`), `${word} is not on a page escaped`);
  }
});

const tabNames = (html) => [.../<nav class="tabs"[^>]*>([\s\S]*?)<\/nav>/.exec(html)[1].matchAll(/>([^<]+)<\/a>/g)].map((x) => x[1]);

test('the tabs read SSundee, SSundee Plus, Top picks, then the rest, and a week opens on its first tab', () => {
  const plus = { id: 'ssundee-plus', kind: 'lane', name: 'SSundee Plus', ideas: [{ id: 'plus-one', title: 'A Plus Idea' }] };
  // the set lists SSundee Plus last and the games before the channels: the tabs do not follow that
  const m = glanceModel({ week: W, sections: [...set().sections.slice(1), plus, set().sections[0]] }, { main: 'https://main.test' });
  // the All Out games are on the SSundee tab (they lead it), so they have no tab of their own
  const names = ['SSundee', 'SSundee Plus', 'Top picks', 'Fortnite Infinite', 'Monster thumbnails'];
  for (const p of glancePages(m)) assert.deepEqual(tabNames(p.html), names, p.path);
  assert.equal(homePath(m), '/summary/week/2026-11-30/ssundee/');
  assert.match(groupPage(m, group(m, 'ssundee')), /<nav class="tabs" aria-label="This week"><a class="l" href="\/summary\/week\/2026-11-30\/ssundee\/" aria-current="page">SSundee<\/a><a class="p" href="\/summary\/week\/2026-11-30\/ssundee-plus\/">SSundee Plus<\/a><a class="top" href="\/summary\/week\/2026-11-30\/">Top picks<\/a><a class="s" /);
  // the top picks and the doors under them follow the same order, All Out first
  const top = topPage(m);
  assert.ok(top.indexOf('/ssundee/ao-bloop/') < top.indexOf('/ssundee/mc-first/'));
  assert.deepEqual([...top.matchAll(/<a class="door [a-z]" href="\/summary\/week\/2026-11-30\/([^/]+)\/">/g)].map((x) => x[1]), ['ssundee', 'ssundee-plus', 'fortnite-infinite', 'monster-thumbnails']);
  // a week with neither channel in it has Top picks first, and opens there; its games keep their own tab
  const bare = glanceModel({ week: W, sections: set().sections.slice(1) }, { main: 'https://main.test' });
  assert.deepEqual(tabNames(topPage(bare)), ['Top picks', 'All Out games', 'Fortnite Infinite', 'Monster thumbnails']);
  assert.equal(homePath(bare), weekPath(W));
});

test('every page carries the same tabs, with the one it belongs to marked', () => {
  const m = model();
  const names = ['SSundee', 'Top picks', 'Fortnite Infinite', 'Monster thumbnails'];
  const current =(html) => /<a class="[a-z]+" href="[^"]+" aria-current="page">([^<]+)<\/a>/.exec(html)?.[1];
  for (const p of glancePages(m)) {
    assert.deepEqual(tabNames(p.html), names, p.path);
    assert.equal(count(/<nav class="tabs"[^>]*>([\s\S]*?)<\/nav>/.exec(p.html)[1], 'aria-current="page"'), 1, p.path);
    assert.equal(count(p.html, 'aria-current="page"'), 2, p.path);       // the tab, and the version on the switch
  }
  assert.equal(current(topPage(m)), 'Top picks');
  assert.equal(current(groupPage(m, group(m, 'fortnite-infinite'))), 'Fortnite Infinite');
  // an idea's page keeps its section's tab lit, so the reader always sees where they are
  assert.equal(current(ideaPage(m, group(m, 'ssundee'), find(m, 'egg-heist'))), 'SSundee');
  assert.equal(current(ideaPage(m, group(m, 'ssundee'), find(m, 'ao-bloop'))), 'SSundee');
  assert.match(topPage(m), /<a class="l" href="\/summary\/week\/2026-11-30\/ssundee\/">SSundee<\/a><a class="top" href="\/summary\/week\/2026-11-30\/" aria-current="page">Top picks<\/a><a class="s" href="\/summary\/week\/2026-11-30\/fortnite-infinite\/">Fortnite Infinite<\/a>/);
});

test('the top picks page is the first picks, each once, and a door to every section', () => {
  const m = model();
  const html = topPage(m, { weeks: [{ week: W, title: 'Week of 30 Nov 2026', home: '/summary/week/2026-11-30/ssundee/' }, { week: '2026-11-23', title: 'Week of 23 Nov 2026', home: '/summary/week/2026-11-23/ssundee/' }] });
  assert.equal(count(html, '<a class="tile'), m.first.length);
  assert.equal(m.first.length, 2);
  // All Out first: the game to build leads, and the lead card is the large one with its three pictures
  assert.match(html, /<a class="tile first hero" href="\/summary\/week\/2026-11-30\/ssundee\/ao-bloop\/">[\s\S]*<a class="tile first" href="\/summary\/week\/2026-11-30\/ssundee\/mc-first\/">/);
  assert.equal(count(/<a class="tile first hero"[\s\S]*?<\/a>/.exec(html)[0], '<img '), 3);
  // every pick says where it is from: a game to build says All Out games, not the tab it sits on
  assert.match(html, /<span class="kick">All Out games · The Bloop<\/span>/);
  assert.match(html, /<span class="kick">SSundee · Minecraft<\/span>/);
  assert.equal(count(html, '<a class="door '), m.groups.length);
  assert.equal(m.groups.length, 3);
  for (const g of m.groups) assert.equal(count(html, `<a class="door ${g.kind === 'gallery' ? 't' : g.kind === 'spotlight' ? 's' : 'l'}" href="${groupPath(W, g.id)}">`), 1, g.id);
  assert.match(html, /<b>SSundee<\/b><i>4 ideas<\/i>/);
  assert.match(html, /<b>Monster thumbnails<\/b><i>1 reference<\/i>/);
  assert.match(html, /<link rel="stylesheet" href="\/summary\/style\.css">/);
  assert.match(html, /<script type="module" src="\/summary\/app\.js"><\/script>/);
  // the build hands every page the two files' marked addresses, so a browser can keep them
  const marked = glancePages(m, { assets: { css: '/style.css?v=abc', js: '/app.js?v=def' } });
  for (const p of marked) {
    assert.match(p.html, /<link rel="stylesheet" href="\/style\.css\?v=abc">/, p.path);
    assert.match(p.html, /<script type="module" src="\/app\.js\?v=def"><\/script>/, p.path);
  }
  // one picture is fetched first on every page that has pictures at its top
  assert.equal(count(html, 'fetchpriority="high"'), 1);
  // a pick beside the large one says how narrow it is drawn, so a desktop takes the 320 file for it
  assert.match(/<a class="tile first" href="\/summary\/week\/2026-11-30\/ssundee\/mc-first\/">[\s\S]*?<\/a>/.exec(html)[0], /sizes="\(max-width: 1000px\) 50vw, 250px"/);
  // the next page is got ready ahead for the summary's own pages only, and the fonts' second server is opened early
  assert.match(html, /<script type="speculationrules">\{"prerender":\[\{"where":\{"href_matches":"\/summary\/\*"\},"eagerness":"moderate"\}\]\}<\/script>/);
  assert.match(html, /<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>/);
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /<a class="logo" href="\/">/);
  assert.match(html, /Earlier weeks: <a href="\/summary\/week\/2026-11-23\/ssundee\/">Week of 23 Nov 2026<\/a>/); // an earlier week opens on its first tab too
  assert.ok(!html.includes('an earlier week'));
  assert.ok(!/undefined|NaN|\[object Object\]/.test(html));
});

test('a section\'s page lists each of its cards once, each one the place its idea\'s page comes back to', () => {
  const m = model();
  for (const g of m.groups) {
    const html = groupPage(m, g);
    assert.equal(count(html, '<a class="tile'), g.tiles.length, g.id);
    for (const t of g.tiles) {
      assert.equal(count(html, ` id="${t.id}"`), 1, t.id);
      if (t.kind === 'idea') assert.equal(count(html, `href="${ideaPath(W, t)}"`), 1, t.id);
    }
    // the way to the full version of the section is a plain link: it is the same site
    for (const p of g.parts) assert.match(html, new RegExp(`<p class="leave"><a href="${p.href.replace(/[.]/g, '\\.')}">`), p.id);
  }
  // All Out first: the main channel's page opens on the games to build, each part under its own heading
  const main = groupPage(m, group(m, 'ssundee'));
  // its own heading is one small line (the name and the count): each part has a heading, so the pictures start sooner
  assert.match(main, /<header class="gh slim">\s*<h1 class="tab">SSundee <span>4 ideas<\/span><\/h1>\s*<\/header>/);
  assert.equal(count(main, '<h1'), 1);
  assert.ok(!main.includes('For the main channel'));
  assert.match(main, /<div class="part g">\s*<header class="ph"><h2>Build it on All Out, then play it <span>2 game ideas<\/span><\/h2><p class="sub">Games we could build[^<]*<\/p><\/header>\s*<div class="grid games">[\s\S]*<div class="part l">\s*<header class="ph"><h2>Videos on other people's games <span>2 ideas<\/span><\/h2><p class="sub">First picks lead[^<]*<\/p><\/header>\s*<div class="grid std">/);
  assert.deepEqual([...main.matchAll(/<a class="tile[^"]*" href="\/summary\/week\/2026-11-30\/ssundee\/([^/]+)\/"/g)].map((x) => x[1]), ['ao-bloop', 'ao-new', 'mc-first', 'egg-heist']);
  // only the cards at the top load at once (the first two games, one with a picture and one with none yet), and one picture is fetched first.
  // A game's card is one picture since 14 Dec 2026.
  assert.equal(count(main, 'fetchpriority="high"'), 1);
  assert.equal(count(main, '<img ') - count(main, 'loading="lazy"'), 1);
  // a tab with one part has no headings inside it, and keeps its title and its line
  const spot = groupPage(m, group(m, 'fortnite-infinite'));
  assert.match(spot, /<header class="gh">\s*<p class="tab">Fortnite Infinite <span>1 idea<\/span><\/p>\s*<h1>/);
  assert.match(spot, /<div class="part s">\s*<div class="grid std">/);
  assert.ok(!spot.includes('class="ph"'));
  const refs = groupPage(m, group(m, 'monster-thumbnails'));
  assert.match(refs, /<div class="grid picks">/);
  assert.match(refs, /Each picture opens its video\./);
});

test('an idea\'s page has one way back, says where it is, and steps to its neighbours in the section', () => {
  const m = model();
  const g = group(m, 'ssundee');
  const html = ideaPage(m, g, find(m, 'egg-heist'), { prev: find(m, 'mc-first'), next: null, at: 2, of: 2 });
  assert.match(html, /<p class="crumb"><a class="back" href="\/summary\/week\/2026-11-30\/ssundee\/#egg-heist">&#8592; SSundee<\/a> <span class="pos">2 of 2 · Other games<\/span> <a class="deep" href="https:\/\/main\.test\/week\/2026-11-30\/ssundee\/#egg-heist">In-depth &#8250;<\/a><\/p>/);
  assert.match(html, /<article class="idea l">/);
  assert.equal(count(html, 'class="back"'), 1);
  assert.match(html, /<a class="step prev" href="\/summary\/week\/2026-11-30\/ssundee\/mc-first\/" rel="prev"><span>&#8592; Previous<\/span><b>Minecraft But/);
  assert.match(html, /<span class="step none"><\/span>\s*<\/nav>/); // the last idea in its section has no next
  assert.ok(!html.includes('class="step next"'));
  assert.match(html, /<h1>Whoever STEALS The Most Eggs Wins<\/h1>/);
  assert.match(html, /<b>Our thumbnail<\/b><p>An avatar sprinting with a glowing egg\.<\/p>/);
  assert.match(html, /<b>When\.<\/b> Thursday/);
  assert.match(html, /<b>Check first\.<\/b> Check the servers are up\./); // the aside pointing at the full card is gone
  assert.match(html, /<a class="btn" href="https:\/\/main\.test\/week\/2026-11-30\/ssundee\/#egg-heist">The in-depth card/);
  assert.match(html, /href="https:\/\/www\.youtube\.com\/watch\?v=ddddddddddd" target="_blank" rel="noopener"/);
  assert.ok(!html.includes('role="dialog"'), 'an idea is a page, nothing opens over the page');
  // a topic idea also links to its case as a game
  // an All Out idea is on the main channel's tab: it goes back there, and says which part it is counted in
  const bloop = ideaPage(m, group(m, 'ssundee'), find(m, 'ao-bloop'), { next: find(m, 'ao-new'), at: 1, of: 2 });
  assert.match(bloop, /<article class="idea game g">\s*<p class="crumb"><a class="back" href="\/summary\/week\/2026-11-30\/ssundee\/#ao-bloop">&#8592; SSundee<\/a> <span class="pos">1 of 2 · All Out games<\/span> <a class="deep" href="https:\/\/main\.test\/week\/2026-11-30\/ssundee\/#latch-ao-bloop">In-depth &#8250;<\/a><\/p>/);
  assert.match(bloop, /Winning on it now\. Each picture opens its video\./);
  assert.match(html, /Where the idea comes from\. Each picture opens its video\./);
  assert.match(bloop, /href="https:\/\/main\.test\/week\/2026-11-30\/ssundee\/#latch-ao-bloop">The in-depth card/);
  assert.match(bloop, /href="https:\/\/main\.test\/week\/2026-11-30\/all-out-games\/#ao-bloop">The case for it as a game/);
  assert.match(bloop, /<a class="step next" href="\/summary\/week\/2026-11-30\/ssundee\/ao-new\/" rel="next"><span>Next &#8594;<\/span><b>The Toy Nobody Has Yet<\/b><\/a>/);
});

test('an idea where a number climbs shows the climb and the last shot on its page, between the contest and the thumbnail', () => {
  const U = '<u>x</u> & "y"';
  const m = glanceModel({ week: W, sections: [{ id: 'ragdoll-videos', kind: 'spotlight', name: 'Ragdoll videos', showcase: { game: 'Ragdoll Lab' }, ideas: [
    { id: 'rv-hide', priority: 'first', title: 'Find the Real Player', game: 'Ragdoll Lab', contest: 'The hider found last wins.', thumbnail: 'A pile of dummies.', caution: 'Check a player can lie down. And more.',
      ladder: [{ n: '1', text: 'One dummy and one of us.' }, { n: '10', text: `Ten ${U}` }, { n: `100 ${U}`, text: 'A pile to the roof.' }], payoff: `They all stand up ${U}`, lead: video('nnnnnnnnnnn') },
    { id: 'rv-plain', priority: 'more', title: 'No ladder here', game: 'Ragdoll Lab', contest: 'First to ten wins.', lead: video('ooooooooooo') },
  ] }] }, { main: 'https://main.test' });
  const g = group(m, 'ragdoll-videos');
  const html = ideaPage(m, g, find(m, 'rv-hide'), { at: 1, of: 2 });
  assert.match(html, /<ol class="climb"><li><b>1<\/b><span>One dummy and one of us\.<\/span><\/li><li><b>10<\/b><span>Ten &lt;u&gt;x&lt;\/u&gt; &amp; &quot;y&quot;<\/span><\/li><li><b>100 &lt;u&gt;x&lt;\/u&gt; &amp; &quot;y&quot;<\/b><span>A pile to the roof\.<\/span><\/li><\/ol>/);
  assert.match(html, /<p><b>Last shot\.<\/b> They all stand up &lt;u&gt;x&lt;\/u&gt; &amp; &quot;y&quot;<\/p>/);
  assert.ok(!html.includes('<u>'), 'a typed tag reached the page as markup');
  assert.match(html, /<b>Check first\.<\/b> Check a player can lie down\./);
  // in reading order: what the contest is, how it climbs, how it ends, then the picture to make
  const at = (piece) => html.indexOf(piece);
  assert.ok(at('<b>The contest.</b>') < at('<ol class="climb">') && at('<ol class="climb">') < at('<b>Last shot.</b>') && at('<b>Last shot.</b>') < at('<b>Our thumbnail</b>'));
  assert.equal(count(html, 'class="climb"'), 1);
  // an idea with no ladder has neither, and the section's cards stay as they are: the climb is on the idea's page only
  const plain = ideaPage(m, g, find(m, 'rv-plain'), { at: 2, of: 2 });
  assert.ok(!plain.includes('class="climb"') && !plain.includes('Last shot.'));
  assert.ok(!groupPage(m, g).includes('class="climb"'));
  assert.ok(!ideaPage(model(), group(model(), 'ssundee'), find(model(), 'egg-heist')).includes('class="climb"'));
});

test('a week is its top picks, a page per section and a page per idea, and stepping stays inside a section', () => {
  const m = model();
  const pages = glancePages(m);
  assert.deepEqual(pages.map((p) => p.path), [
    '/summary/week/2026-11-30/',
    '/summary/week/2026-11-30/ssundee/',
    '/summary/week/2026-11-30/ssundee/ao-bloop/', '/summary/week/2026-11-30/ssundee/ao-new/', // the All Out games, first
    '/summary/week/2026-11-30/ssundee/mc-first/', '/summary/week/2026-11-30/ssundee/egg-heist/', // then his videos on other people's games
    '/summary/week/2026-11-30/fortnite-infinite/', '/summary/week/2026-11-30/fortnite-infinite/fn-end/',
    '/summary/week/2026-11-30/monster-thumbnails/',
  ]);
  assert.equal(pages[0].path, weekPath(W));
  const page = (path) => pages.find((p) => p.path === path).html;
  // stepping stays inside a part: the last All Out game does not run on into the other games, nor the first of those back
  const lastGame = page('/summary/week/2026-11-30/ssundee/ao-new/');
  assert.match(lastGame, /<span class="pos">2 of 2 · All Out games<\/span>/);
  assert.match(lastGame, /class="step prev" href="\/summary\/week\/2026-11-30\/ssundee\/ao-bloop\/"/);
  assert.ok(!lastGame.includes('class="step next"'));
  const first = page('/summary/week/2026-11-30/ssundee/mc-first/');
  assert.match(first, /<span class="pos">1 of 2 · Other games<\/span>/);
  assert.ok(!first.includes('class="step prev"'));
  assert.match(first, /class="step next" href="\/summary\/week\/2026-11-30\/ssundee\/egg-heist\/"/);
  const last = page('/summary/week/2026-11-30/ssundee/egg-heist/');
  assert.match(last, /class="step prev" href="\/summary\/week\/2026-11-30\/ssundee\/mc-first\/"/);
  assert.ok(!last.includes('class="step next"'), 'the last idea of a section does not run on into the next section');
  const only = page('/summary/week/2026-11-30/fortnite-infinite/fn-end/');
  assert.match(only, /<span class="pos">1 of 1<\/span>/);
  assert.equal(count(only, 'class="step none"'), 2);
});

test('every link inside the site lands on a page that exists, at a card that is on it', () => {
  const m = model();
  const pages = new Map(glancePages(m, { weeks: [{ week: W, title: m.title }] }).map((p) => [p.path, p.html]));
  assert.ok(pages.has(homePath(m)));
  pages.set('/', pages.get(homePath(m))); // the build writes the newest week's first tab at the root too
  const files = new Set(['/summary/style.css', '/summary/app.js']);
  let links = 0;
  for (const [from, html] of pages) {
    for (const [, href] of html.matchAll(/href="(\/[^"]*)"/g)) {
      links += 1;
      const [path, anchor] = href.split('#');
      if (files.has(path)) continue;
      assert.ok(pages.has(path), `${from} links to ${path}, which is not a page`);
      if (anchor) assert.equal(count(pages.get(path), ` id="${anchor}"`), 1, `${from} links to ${href}, and no card there has that id`);
    }
    // nothing on a page is addressed relative to where the page happens to be
    assert.deepEqual([...html.matchAll(/(?:href|src)="(?!\/|https:\/\/|data:)([^"]*)"/g)].map((x) => x[1]), [], from);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((x) => x[1]);
    assert.equal(new Set(ids).size, ids.length, `${from} uses an id twice`);
  }
  assert.ok(links > 60);
});

test('the links printed into the main site are exactly the ones the build checks', () => {
  const m = model();
  const printed = new Set([...all(m).matchAll(/href="https:\/\/main\.test([^"]*)"/g)].map((x) => x[1]));
  const listed = new Set(mainLinks(m).map((l) => `${l.path}${l.anchor ? `#${l.anchor}` : ''}`));
  assert.deepEqual([...printed].filter((p) => !listed.has(p)), []);
  assert.deepEqual([...listed].filter((p) => !printed.has(p)), []);
  assert.ok(!printed.has('/'), 'the switch is the way to the full version: no link goes to the full site at large');
  const links = mainLinks(m);
  assert.deepEqual(links.find((l) => l.who === 'Top picks'), { who: 'Top picks', path: '/week/2026-11-30/', anchor: '' }); // where the top picks' switch goes
  assert.deepEqual(links.find((l) => l.who === 'ao-bloop'), { who: 'ao-bloop', path: '/week/2026-11-30/ssundee/', anchor: 'latch-ao-bloop' });
  assert.ok(links.some((l) => l.path === '/week/2026-11-30/all-out-games/' && l.anchor === 'ao-bloop')); // its case as a game
  assert.ok(links.some((l) => l.path === '/week/2026-11-30/monster-thumbnails/' && l.anchor === '')); // the study, as a section
  assert.ok(!links.some((l) => l.anchor === 'v-fffffffffff'), 'a reference opens its video, not the main site');
  // Every link is to a page of this week (Research and Past weeks left the navigation, 2026-12-14).
  assert.ok(links.every((l) => l.path.startsWith('/week/2026-11-30/')));
  // every link that leaves the site opens beside it and says so (as the site is built, the full pages are this site)
  const built = all(glanceModel(set(), { main: '' }));
  assert.ok(count(built, 'href="https://') > 5);
  for (const [tag] of built.matchAll(/<a [^>]*href="https:\/\/[^"]*"[^>]*>/g)) assert.match(tag, /target="_blank" rel="noopener"/, tag);
});

test('a dated event is said in words on its own section, with no running clock', () => {
  const m = model();
  const html = all(m);
  assert.match(groupPage(m, group(m, 'fortnite-infinite')), /<p class="event"><b>Sat 5 Dec, 2:00 PM ET<\/b> <a href="https:\/\/example\.test\/event" target="_blank" rel="noopener">the finale event/);
  assert.equal(count(html, 'class="event"'), 1);
  assert.ok(!html.includes('2026-12-05T19:00:00Z'));
  assert.ok(!/countdown/i.test(html));
});

test('every picture is a YouTube thumbnail and every lesson carries its count', () => {
  const html = all(model());
  const pictures = [...html.matchAll(/<img src="([^"]+)"/g)];
  assert.ok(pictures.length > 10);
  for (const [, src] of pictures) assert.match(src, /^https:\/\/i\.ytimg\.com\/vi\/[\w-]{11}\/mqdefault\.jpg$/);
  assert.match(html, /<li><b>19<\/b><span>of 29<\/span>The mouth is the picture<\/li>/);
});

test('a week with nothing in it still makes a page, and an earlier week says it is one', () => {
  const empty = glanceModel({ week: W, sections: [] }, { main: 'https://main.test' });
  const pages = glancePages(empty);
  assert.deepEqual(pages.map((p) => p.path), ['/summary/week/2026-11-30/']);
  assert.match(pages[0].html, /<main class="wrap">/);
  assert.match(pages[0].html, /Nothing is on this week's page yet\./);
  assert.ok(!pages[0].html.includes('<a class="tile'));
  assert.ok(!pages[0].html.includes('top picks</h1>'));
  const old = topPage(glanceModel({ ...set(), week: '2026-11-23' }, { main: 'https://main.test' }), { weeks: [{ week: W, title: 'Week of 30 Nov 2026' }, { week: '2026-11-23', title: 'Week of 23 Nov 2026' }] });
  assert.match(old, /<b>Week of 23 Nov 2026<\/b> · an earlier week · <a href="\/">see the latest<\/a>/);
  assert.match(old, /Earlier weeks: <a href="\/summary\/week\/2026-11-30\/">Week of 30 Nov 2026<\/a>/);
});

test('a thin set from an older week, or a section kind this site has not met, still prints cleanly', () => {
  const thin = {
    week: '2026-10-05',
    sections: [
      { id: 'ssundee', kind: 'lane', name: 'SSundee', ideas: [{ id: 'bare', title: 'Only A Title' }] },
      { id: 'all-out-games', kind: 'games', name: 'All Out games', ideas: [{ id: 'old-game', title: 'A Game With No Topic' }] },
      { id: 'radar', kind: 'something-new', name: 'Radar', ideas: [{ id: 'blip', title: 'A Blip', lead: video('jjjjjjjjjjj', { views: undefined, channel: undefined }) }] },
      { id: 'monster-thumbnails', kind: 'gallery', name: 'Refs', picks: [{ video: { video_id: 'kkkkkkkkkkk' } }] },
    ],
  };
  const m = glanceModel(thin, { main: 'https://main.test' });
  assert.deepEqual(m.order, ['old-game', 'bare', 'blip', 'v-kkkkkkkkkkk']);
  assert.deepEqual(m.first, []);
  assert.equal(find(m, 'bare').number, null);
  assert.deepEqual(find(m, 'bare').pictures, []);
  assert.equal(find(m, 'blip').pictures[0].caption, '');
  assert.deepEqual(unusableIds(m), []);
  const pages = glancePages(m);
  assert.deepEqual(m.groups.map((g) => g.id), ['ssundee', 'radar', 'monster-thumbnails']); // the games sit on the main channel's tab
  assert.equal(pages.length, 1 + 3 + 3);
  for (const p of pages) assert.ok(!/undefined|NaN|\[object Object\]|null/.test(p.html.replace(/<script>[\s\S]*?<\/script>/g, '')), p.path);
  assert.match(groupPage(m, group(m, 'radar')), /<section class="group l">/); // an unknown kind reads as a plain lane
  // with nothing marked to do first, the front page is the doors alone, under the week's name
  const front = pages[0].html;
  assert.ok(!front.includes('top picks</h1>'));
  assert.match(front, /<h2>Week of 5 Oct 2026<\/h2>/);
  assert.equal(count(front, '<a class="door '), 3);
  assert.match(pages.find((p) => p.path.endsWith('/ssundee/bare/')).html, /<b>No videos on it yet<\/b>/);
});

test('an id that cannot be an address, or is used twice in a week, is caught before a page is written', () => {
  assert.deepEqual(unusableIds(model()), []);
  const twice = { week: W, sections: [
    { id: 'ssundee', kind: 'lane', name: 'SSundee', ideas: [{ id: 'same', title: 'One' }] },
    { id: 'ssundee-plus', kind: 'lane', name: 'SSundee Plus', ideas: [{ id: 'same', title: 'Two' }, { id: 'other', title: 'Three' }] },
  ] };
  assert.deepEqual(unusableIds(glanceModel(twice)), ['same']);
  const odd = { week: W, sections: [
    { id: 'ssundee', kind: 'lane', name: 'SSundee', ideas: [{ id: 'has space', title: 'One' }, { id: 'up/../out', title: 'Two' }, { id: 'fine_one.2', title: 'Three' }, { id: '#hash', title: 'Four' }] },
    { id: 'bad section', kind: 'lane', name: 'Odd', ideas: [{ id: 'ok', title: 'Five' }] },
    { id: 'again', kind: 'lane', name: 'Again', ideas: [{ id: 'x', title: 'Six' }] },
    { id: 'again', kind: 'lane', name: 'Again 2', ideas: [{ id: 'y', title: 'Seven' }] },
  ] };
  assert.deepEqual(unusableIds(glanceModel(odd)).sort(), ['#hash', 'again', 'bad section', 'has space', 'up/../out']);
});

test('the shared gate finds a built file that names something private, and passes a clean folder', () => {
  const dir = mkdtempSync(join(tmpdir(), 'glance-gate-'));
  try {
    for (const p of glancePages(model())) {
      const file = join(dir, p.path, 'index.html');
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, p.html);
    }
    assert.deepEqual(leaksIn(dir), []);
    mkdirSync(join(dir, 'extra'));
    writeFileSync(join(dir, 'extra', 'index.html'), `<p>saved at ${'C:'}${'\\Users\\'}someone</p>`);
    writeFileSync(join(dir, 'picture.png'), `${'C:'}${'\\Users\\'}in-a-binary-is-not-read`);
    assert.deepEqual(leaksIn(dir).map((f) => f.slice(dir.length + 1).replace(/\\/g, '/')), ['extra/index.html']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a picture size a video does not have drops out of the list', () => {
  const three = 'x/mqdefault.jpg 320w, x/sddefault.webp 640w, x/maxresdefault.webp 1280w';
  assert.equal(without(three, 'maxresdefault'), 'x/mqdefault.jpg 320w, x/sddefault.webp 640w');
  assert.equal(without(without(three, 'maxresdefault'), 'sddefault'), 'x/mqdefault.jpg 320w');
  assert.equal(without('x/mqdefault.jpg 320w, x/sddefault.jpg 640w', 'sddefault'), 'x/mqdefault.jpg 320w'); // either format
  assert.equal(without('', 'sddefault'), '');
});

test('every summary page carries one switch, to the full version of the same thing', () => {
  const m = glanceModel(set(), { main: '' });          // one site: the full pages are at the root
  assert.match(topPage(m), /<nav class="views"[^>]*><span class="lbl">View<\/span><span aria-current="page">Summary<\/span><a href="\/week\/2026-11-30\/">In-Depth<\/a><\/nav>/);
  const g = m.groups.find((x) => x.id === 'ssundee');
  assert.match(groupPage(m, g), /<a href="\/week\/2026-11-30\/ssundee\/">In-Depth<\/a>/);
  const t = g.tiles.find((x) => x.id === 'egg-heist');
  assert.match(ideaPage(m, g, t), /<a href="\/week\/2026-11-30\/ssundee\/#egg-heist">In-Depth<\/a>/);
  for (const p of glancePages(m)) {
    assert.equal(count(p.html, '<nav class="views"'), 1, p.path);
    // the switch follows the logo, as on the full pages, and the logo goes to the site's front page: one way home
    assert.match(p.html, /<a class="logo" href="\/">Idea<span>Lab<\/span><\/a>\s*<nav class="views"/, p.path);
  }
});

test('a link from the summary to a full card stays in the same tab and does not say it leaves', () => {
  const m = glanceModel(set(), { main: '' });
  const g = m.groups.find((x) => x.id === 'ssundee');
  const t = g.tiles.find((x) => x.id === 'egg-heist');
  const idea = ideaPage(m, g, t);
  assert.match(idea, /<p class="go"><a class="btn" href="\/week\/2026-11-30\/ssundee\/#egg-heist">The in-depth card: beats, backing and sources<\/a>/);
  const grp = groupPage(m, g);
  for (const p of g.parts) assert.match(grp, new RegExp(`<p class="leave"><a href="${p.href}">`), p.id);
  for (const html of [idea, grp, topPage(m)]) {
    assert.ok(!html.includes('main Idea Lab site'));
    assert.ok(!html.includes('at a glance'));
    assert.ok(!html.includes('The full Idea Lab site'));       // the switch is the way to the full version: the foot does not repeat it
    assert.match(html, /<title>[^<]* · Idea Lab summary<\/title>/);
  }
  // A video still opens beside the site.
  assert.match(idea, /<a class="shot main" href="https:\/\/www\.youtube\.com\/[^"]+" target="_blank" rel="noopener"/);
});

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'glance');

test('the build writes the summary under /summary and as the site\'s front page: its pages, its two files, and old addresses sent on', () => {
  const dir = mkdtempSync(join(tmpdir(), 'summary-'));
  try {
    const m = glanceModel(set(), { main: '' });
    const out = writeSummary(dir, [m], SRC);
    const at = (p) => join(dir, p, 'index.html');
    for (const p of ['/summary/', '/summary/week/2026-11-30/', '/summary/week/2026-11-30/ssundee/', '/summary/week/2026-11-30/ssundee/ao-bloop/']) assert.ok(existsSync(at(p)), p);
    assert.ok(existsSync(join(dir, 'summary', 'style.css')) && existsSync(join(dir, 'summary', 'app.js')));
    // The site opens on the summary: the front page is the newest week's first tab, the same page as /summary/.
    assert.equal(readFileSync(at('/summary/'), 'utf8'), readFileSync(at(homePath(m)), 'utf8'));
    assert.equal(readFileSync(join(dir, 'index.html'), 'utf8'), readFileSync(at('/summary/'), 'utf8'));
    assert.match(readFileSync(join(dir, 'index.html'), 'utf8'), /href="\/summary\/style\.css\?v=[0-9a-f]{10}"/);
    assert.deepEqual(out.redirects, ['/summary/week/2026-11-30/all-out-games/* /summary/week/2026-11-30/ssundee/:splat 302']);
    assert.deepEqual(out.headers.filter((l) => l.startsWith('/')), ['/summary/style.css', '/summary/app.js']);
    assert.equal(out.pages, glancePages(m).length + 2);            // every page, and the front page at its two addresses
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('with two weeks the front page is the newest week\'s, and a week with no leading section opens on its top picks', () => {
  const dir = mkdtempSync(join(tmpdir(), 'summary-'));
  try {
    const older = glanceModel({ ...set(), week: '2026-11-23' }, { main: '' });
    const m = glanceModel({ week: W, sections: set().sections.slice(1) }, { main: '' });   // no SSundee tab this week
    writeSummary(dir, [older, m], SRC);
    const top = readFileSync(join(dir, weekPath(W), 'index.html'), 'utf8');
    assert.equal(readFileSync(join(dir, 'summary', 'index.html'), 'utf8'), top);
    assert.equal(readFileSync(join(dir, 'index.html'), 'utf8'), top);
    assert.ok(existsSync(join(dir, 'summary', 'week', '2026-11-23', 'ssundee', 'index.html')));
    assert.match(top, /Earlier weeks: <a href="\/summary\/week\/2026-11-23\/ssundee\/">/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a switch that points at nothing is found, and one that lands is not', () => {
  const dir = mkdtempSync(join(tmpdir(), 'switch-'));
  const put = (path, html) => { const f = join(dir, path, 'index.html'); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };
  try {
    put('/week/2026-11-30/ssundee/', `${viewSwitch('full', '/summary/week/2026-11-30/ssundee/')}<div id="egg-heist"></div>`);
    put('/summary/week/2026-11-30/ssundee/', viewSwitch('summary', '/week/2026-11-30/ssundee/'));
    put('/summary/week/2026-11-30/ssundee/egg-heist/', viewSwitch('summary', '/week/2026-11-30/ssundee/#egg-heist'));
    put('/', viewSwitch('summary', '/week/2026-11-30/ssundee/'));          // the front page is a summary page
    put('/research/', '<p>no switch here</p>');
    assert.deepEqual(lostSwitches(dir), []);
    put('/summary/week/2026-11-30/ssundee/gone/', viewSwitch('summary', '/week/2026-11-30/ssundee/#no-such-card'));
    put('/week/2026-11-30/ragdoll/', viewSwitch('full', '/summary/week/2026-11-30/ragdoll/'));
    assert.deepEqual(lostSwitches(dir).sort((a, b) => a.page.localeCompare(b.page)), [
      { page: '/summary/week/2026-11-30/ssundee/gone/', to: '/week/2026-11-30/ssundee/#no-such-card' },
      { page: '/week/2026-11-30/ragdoll/', to: '/summary/week/2026-11-30/ragdoll/' },
    ]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// Opening the site on the summary changes its front page for everyone, so it is a switch in
// config.json that is off until the owner says yes: "site": { "summary_first": true }.
test('the site opens on the summary only when the config says so, or for one build that asks', () => {
  assert.equal(summaryFirst({ site: { summary_first: true } }, []), true);
  assert.equal(summaryFirst({ site: { summary_first: false } }, []), false);
  assert.equal(summaryFirst({ site: {} }, []), false);
  assert.equal(summaryFirst({}, []), false);
  assert.equal(summaryFirst(null, []), false);
  // Only the word true switches it on: a slip of the hand in the file does not.
  assert.equal(summaryFirst({ site: { summary_first: 'true' } }, []), false);
  assert.equal(summaryFirst({ site: { summary_first: 1 } }, []), false);
  // One build for a preview, whatever the file says.
  assert.equal(summaryFirst({ site: {} }, ['--summary-first']), true);
  assert.equal(summaryFirst({ site: {} }, ['--prod']), false);
});

test('a build with the summary first is published only when the switch is on; a preview of it may always be sent', () => {
  assert.equal(sendProblem({ wanted: true, built: true, prod: true }), '');
  assert.equal(sendProblem({ wanted: true, built: true, prod: false }), '');
  assert.equal(sendProblem({ wanted: false, built: false, prod: true }), '');
  assert.equal(sendProblem({ wanted: false, built: false, prod: false }), '');
  // A preview for the owner, built with --summary-first while the switch is off.
  assert.equal(sendProblem({ wanted: false, built: true, prod: false }), '');
  assert.match(sendProblem({ wanted: false, built: true, prod: true }), /summary_first/);
  assert.match(sendProblem({ wanted: false, built: true, prod: true }), /nothing was published/);
  // The switch is on but the folder was built without the summary: stale, whichever way it is sent.
  assert.match(sendProblem({ wanted: true, built: false, prod: true }), /npm run build/);
  assert.match(sendProblem({ wanted: true, built: false, prod: false }), /npm run build/);
});

test('a deploy builds the site again, so it tells that build what the checked folder held', () => {
  // Netlify runs tools/build.mjs itself when a deploy is sent. The folder that was checked is thrown
  // away by it, so the one thing carried across is a mark in that build's environment.
  assert.equal(summaryFirst({ site: {} }, [], { [SUMMARY_ENV]: '1' }), true);
  assert.equal(summaryFirst({ site: {} }, [], {}), false);
  assert.equal(summaryFirst({ site: {} }, []), false);
  // Only the mark itself counts.
  assert.equal(summaryFirst({ site: {} }, [], { [SUMMARY_ENV]: 'true' }), false);
  assert.equal(summaryFirst({ site: {} }, [], { [SUMMARY_ENV]: '' }), false);

  // A folder built with the summary: the deploy's build is told to build it too.
  const kept = { PATH: '/bin', HOME: '/home/me' };
  assert.deepEqual(buildEnv(kept, true), { ...kept, [SUMMARY_ENV]: '1' });
  assert.deepEqual(kept, { PATH: '/bin', HOME: '/home/me' }, 'the environment handed in is not changed');
  // A folder built without it: the mark is taken off, even one left in the shell, however it is
  // spelled (Windows reads these names without regard to case), so a publish cannot pick it up.
  assert.deepEqual(buildEnv({ ...kept, [SUMMARY_ENV]: '1' }, false), kept);
  assert.deepEqual(buildEnv({ ...kept, [SUMMARY_ENV.toLowerCase()]: '1' }, false), kept);
  assert.deepEqual(buildEnv({ ...kept, [SUMMARY_ENV.toLowerCase()]: '0' }, true), { ...kept, [SUMMARY_ENV]: '1' });
  // What buildEnv hands on is exactly what summaryFirst reads.
  assert.equal(summaryFirst({ site: {} }, [], buildEnv(kept, true)), true);
  assert.equal(summaryFirst({ site: {} }, [], buildEnv({ [SUMMARY_ENV]: '1' }, false)), false);
});

test('the old summary address sends every page on to the same page under /summary on the main site', () => {
  const MAIN = 'https://the-idealab.netlify.app';
  // Where an old address lands: the same path, under /summary, on the main site.
  assert.equal(forwardTo(MAIN, '/'), `${MAIN}/summary/`);
  assert.equal(forwardTo(MAIN, '/style.css'), `${MAIN}/summary/style.css`);
  assert.equal(forwardTo(`${MAIN}/`, '/week/2026-11-30/ssundee/egg-heist/'), `${MAIN}/summary/week/2026-11-30/ssundee/egg-heist/`);

  // What is published to the old site: one rule for every address, forced (it wins over any file
  // there) and a 302 (it can be undone), the "do not list" header, and a plain link for a reader
  // whose browser does not follow.
  const files = forwardFiles(MAIN);
  assert.deepEqual(Object.keys(files).sort(), ['_headers', '_redirects', 'index.html']);
  assert.equal(files._redirects, `/* ${MAIN}/summary/:splat 302!\n`);
  assert.match(files._headers, /^\/\*\n {2}X-Robots-Tag: noindex, nofollow\n/);
  assert.ok(files['index.html'].includes(`href="${MAIN}/summary/"`));
  assert.match(files['index.html'], /name="robots" content="noindex, nofollow"/);
  // A slash at the end of the main site's address is not doubled.
  assert.deepEqual(forwardFiles(`${MAIN}/`), files);
});

// ---- the fresh review of the one site (4 Dec 2026) -------------------------------------------

test('no summary page links to Research or Past weeks, and the build no longer checks them', () => {
  // The daily report took the front page (2026-12-14): Research and Past weeks left the navigation.
  // Their pages stay up at their addresses.
  const m = model();
  for (const p of glancePages(m)) {
    assert.ok(!p.html.includes('href="https://main.test/research/"'), `${p.path} still links to Research`);
    assert.ok(!p.html.includes('href="https://main.test/weeks/"'), `${p.path} still links to Past weeks`);
  }
  const links = mainLinks(m);
  assert.equal(links.find((l) => l.who === 'Research'), undefined);
  assert.equal(links.find((l) => l.who === 'Past weeks'), undefined);
});

test('"Check first" is said once on an idea\'s page, also when the caution opens with those words', () => {
  const m = glanceModel({ week: W, sections: [{ id: 'ssundee', kind: 'lane', name: 'SSundee', ideas: [
    { id: 'said', title: 'One', caution: 'Check first that the launcher is in the game. More after.' },
    { id: 'plain', title: 'Two', caution: 'The launcher may not be in the game.' },
  ] }] });
  const page = (id) => glancePages(m).find((p) => p.path.endsWith(`/ssundee/${id}/`)).html;
  assert.equal(count(page('said'), 'Check first'), 1);
  assert.match(page('said'), /<p class="check"><b>Check first<\/b> that the launcher is in the game\.<\/p>/);
  assert.match(page('plain'), /<p class="check"><b>Check first\.<\/b> The launcher may not be in the game\.<\/p>/);
});

test('ids that would stop the build are named by the weekly check, in words, before a set is written', () => {
  assert.deepEqual(addressProblems(set()), []);
  // A section id with a leading dash, an idea used twice, and two ids that differ only by case
  // (one folder on Windows): each is a problem sentence naming the id.
  const bad = { week: W, sections: [
    { id: '-dash', kind: 'lane', name: 'Dash', ideas: [{ id: 'same', title: 'One' }, { id: 'Egg', title: 'Two' }] },
    { id: 'ssundee', kind: 'lane', name: 'SSundee', ideas: [{ id: 'same', title: 'Three' }, { id: 'egg', title: 'Four' }] },
  ] };
  const said = addressProblems(bad);
  assert.equal(said.length, 3);
  // Of the two that differ by capitals, whichever the page order meets second is the one named.
  for (const id of ['-dash', 'same', 'egg']) assert.ok(said.some((s) => s.toLowerCase().includes(`"${id}"`)), id);
  assert.ok(said.every((s) => /cannot be an address/.test(s)));
  assert.deepEqual(unusableIds(glanceModel(bad)).map((id) => id.toLowerCase()).sort(), ['-dash', 'egg', 'same']);
});

test('a week page with no switch at all is reported, not skipped', () => {
  const dir = mkdtempSync(join(tmpdir(), 'noswitch-'));
  const put = (path, html) => { const f = join(dir, path, 'index.html'); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };
  try {
    put('/week/2026-11-30/ssundee/', viewSwitch('full', '/summary/week/2026-11-30/ssundee/'));
    put('/summary/week/2026-11-30/ssundee/', viewSwitch('summary', '/week/2026-11-30/ssundee/'));
    put('/', viewSwitch('summary', '/week/2026-11-30/ssundee/'));
    put('/research/', '<p>one version only</p>');
    put('/weeks/', '<p>one version only</p>');
    assert.deepEqual(lostSwitches(dir), []);
    put('/week/2026-11-30/monster-thumbnails/', '<p>a week page that lost its switch</p>');
    put('/summary/week/2026-11-30/ssundee/egg/', '<p>so did this one</p>');
    assert.deepEqual(lostSwitches(dir).sort((a, b) => a.page.localeCompare(b.page)), [
      { page: '/summary/week/2026-11-30/ssundee/egg/', to: '' },
      { page: '/week/2026-11-30/monster-thumbnails/', to: '' },
    ]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('what a deploy may send is decided in one place, from the file alone', () => {
  const on = { site: { summary_first: true } };
  const off = { site: {} };
  const marked = { PATH: '/bin', [SUMMARY_ENV]: '1' };
  // The switch off: a mark left in the shell does not make it wanted, and a publish of a folder
  // that holds the summary is refused; the build it would have run is told nothing.
  assert.match(sendPlan({ config: off, built: true, prod: true, env: marked }).refused, /nothing was published/);
  assert.equal(sendPlan({ config: off, built: false, prod: true, env: marked }).refused, '');
  assert.deepEqual(sendPlan({ config: off, built: false, prod: true, env: marked }).env, { PATH: '/bin' });
  // A preview of a folder built with the summary carries the mark to the build.
  assert.deepEqual(sendPlan({ config: off, built: true, prod: false, env: { PATH: '/bin' } }), { refused: '', env: { PATH: '/bin', [SUMMARY_ENV]: '1' } });
  // The switch on: sent either way when built with it, refused as stale when not.
  assert.equal(sendPlan({ config: on, built: true, prod: true, env: {} }).refused, '');
  assert.match(sendPlan({ config: on, built: false, prod: true, env: {} }).refused, /npm run build/);
});

test('a section that changed its id sends its old pages on, in the full version and in the summary', () => {
  const moved = [{ from: 'ragdoll-shorts', to: 'ragdoll-videos' }];
  assert.deepEqual(movedLines(W, moved, { summary: false }), ['/week/2026-11-30/ragdoll-shorts/* /week/2026-11-30/ragdoll-videos/ 302']);
  assert.deepEqual(movedLines(W, moved, { summary: true }), [
    '/week/2026-11-30/ragdoll-shorts/* /week/2026-11-30/ragdoll-videos/ 302',
    '/summary/week/2026-11-30/ragdoll-shorts/* /summary/week/2026-11-30/ragdoll-videos/ 302',
  ]);
  // The same old id named twice gives one line, not two.
  assert.equal(movedLines(W, [...moved, ...moved], { summary: false }).length, 1);
  assert.deepEqual(movedLines(W, [], { summary: true }), []);
});

// ---- Shorts as pitches ------------------------------------------------------------------------
const shortIdea = (over = {}) => ({
  id: 'rs-fan', priority: 'more', title: '1% Fan vs 1000% Fan', alt_titles: ['The Fan Goes To 1000%'], format: 'a percent ladder on one tool', tags: ['Power'],
  hook: 'On screen: a dummy, a fan & a dial at 1%.',
  ladder: [{ n: '1%', text: 'The dummy sways.' }, { n: '100%', text: 'It slides across the floor.' }, { n: '1000%', text: 'It leaves through the wall.' }],
  payoff: 'My own feet leave the floor.', caution: 'Needs a fan whose strength can be set.',
  lead: video('sssssssssss', { short: true, channel: 'Blower Guy', views: 12000000 }), proof: [video('ttttttttttt')],
  big: { value: '12M', label: 'views on the Short it borrows from', tone: 'plain' },
  ...over,
});
const ragdoll = () => glanceModel({ week: W, sections: [...set().sections,
  { id: 'ragdoll-shorts', kind: 'shorts', name: 'Ragdoll Shorts', title: 'Ragdoll Shorts where a number climbs', tab: 'ragdoll-videos', tab_name: 'Ragdoll', ideas: [],
    shorts: [shortIdea({ id: 'rs-stack', priority: 'first', title: '1 Dummy vs 1,000 Dummies' }), shortIdea()] },
  { id: 'ragdoll-videos', kind: 'spotlight', name: 'Ragdoll videos', title: 'Ragdoll Lab: full videos', ideas: [
    { id: 'rv-one', priority: 'more', title: 'Last To Fall Wins', game: 'Ragdoll Lab', contest: 'Friend against friend.', big: { value: '2M', label: 'views on the lead video', tone: 'plain' }, lead: video('uuuuuuuuuuu') }] },
] }, { main: 'https://main.test' });

test('a Short\'s card is its pitch in words, in order, and carries no picture to work the idea out from', () => {
  const m = ragdoll();
  const t = find(m, 'rs-fan');
  const html = tile(t, { href: ideaPath(W, t), anchor: true });
  assert.equal(count(html, '<a '), 1, 'the card is one link');
  assert.match(html, /^<a class="tile pitch"/);
  assert.ok(html.includes('href="/summary/week/2026-11-30/ragdoll-videos/rs-fan/"'));
  assert.ok(html.includes('id="rs-fan"'));
  assert.ok(!html.includes('<img'), 'no thumbnail on a pitch card');
  const at = (piece) => { const k = html.indexOf(piece); assert.ok(k >= 0, piece); return k; };
  const order = [at('1% Fan vs 1000% Fan'), at('First second'), at('a dummy, a fan &amp; a dial at 1%.'), at('The dummy sways.'), at('It slides across the floor.'), at('It leaves through the wall.'), at('Last shot'), at('My own feet leave the floor.')];
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'title, first second, the steps, last shot');
  for (const n of ['1%', '100%', '1000%']) assert.ok(html.includes('<b>' + n + '</b>'), n);
  // what it borrows from is a line of words, with the figure
  assert.ok(html.includes('12M'));
  assert.ok(html.includes('views on the Short it borrows from'));
  // the one to make first says so
  const first = find(m, 'rs-stack');
  assert.match(tile(first, { href: ideaPath(W, first) }), /<span class="flag">Make first<\/span>/);
  // an ordinary idea's card is still its picture
  const video1 = find(m, 'rv-one');
  assert.ok(tile(video1, { href: ideaPath(W, video1) }).includes('<img'));
});

test('the Ragdoll tab opens on the Shorts pitches, then the full videos, each part with its own way to its full page', () => {
  const m = ragdoll();
  const g = group(m, 'ragdoll-videos');
  const html = groupPage(m, g);
  assert.ok(html.includes('<h1 class="tab">Ragdoll <span>3 ideas</span></h1>'));
  const shorts = html.indexOf('Ragdoll Shorts where a number climbs');
  const videos = html.indexOf('Ragdoll Lab: full videos');
  assert.ok(shorts > 0 && videos > shorts, 'Shorts first');
  assert.ok(html.includes('<div class="grid pitches">'));
  assert.ok(html.indexOf('id="rs-stack"') < html.indexOf('id="rs-fan"'));
  assert.ok(html.indexOf('id="rs-fan"') < html.indexOf('id="rv-one"'));
  assert.ok(html.includes('<a href="https://main.test/week/2026-11-30/ragdoll-shorts/">The in-depth Ragdoll Shorts page</a>'));
  assert.ok(html.includes('<a href="https://main.test/week/2026-11-30/ragdoll-videos/">The in-depth Ragdoll videos page</a>'));
  // the tab is named for both
  assert.ok(html.includes('aria-current="page">Ragdoll</a>'));
  // the main channel's tab still names its own full page
  assert.ok(groupPage(m, group(m, 'ssundee')).includes('The in-depth SSundee page'));
});

test('a Short\'s own page leads with the pitch, and the Short it borrows from comes after the words', () => {
  const m = ragdoll();
  const g = group(m, 'ragdoll-videos');
  const t = find(m, 'rs-fan');
  const html = ideaPage(m, g, t, { at: 2, of: 2 });
  const body = html.slice(html.indexOf('<article'));
  const at = (piece) => { const k = body.indexOf(piece); assert.ok(k >= 0, piece); return k; };
  const order = [at('<h1>1% Fan vs 1000% Fan</h1>'), at('First second.'), at('The dummy sways.'), at('Last shot.'), at('Check first.'), at('Borrowed from'), at('<img')];
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'the words, then the borrowed Short');
  assert.ok(body.includes('2 of 2 · Ragdoll Shorts'));
  assert.ok(body.includes('The Fan Goes To 1000%'), 'other titles');
  assert.ok(body.includes('href="/summary/week/2026-11-30/ragdoll-videos/#rs-fan"'), 'one way back, to its card');
  // an ordinary idea's page still opens on its pictures
  const v = find(m, 'rv-one');
  const page = ideaPage(m, g, v, { at: 1, of: 1 });
  const b2 = page.slice(page.indexOf('<article'));
  assert.ok(b2.indexOf('<img') < b2.indexOf('<h1>'));
});

test('a first pick among the Shorts is on the top picks page as its pitch, named for its own section', () => {
  const m = ragdoll();
  const html = topPage(m);
  assert.ok(html.includes('Ragdoll Shorts · Power'));
  const card = html.slice(html.indexOf('<a class="tile pitch'));
  assert.ok(card.includes('1 Dummy vs 1,000 Dummies'));
  assert.ok(card.slice(0, card.indexOf('</a>')).includes('Last shot'));
  // the door to the tab shows an ordinary video's picture, not a Short's upright frame squeezed flat
  const door = html.slice(html.indexOf('class="door'), html.length);
  const rag = door.slice(door.indexOf('ragdoll-videos/'));
  assert.ok(rag.slice(0, rag.indexOf('</a>')).includes('uuuuuuuuuuu'));
  // every page of the week is still written, a page per Short included
  const paths = glancePages(m).map((p) => p.path);
  assert.ok(paths.includes('/summary/week/2026-11-30/ragdoll-videos/rs-fan/'));
  assert.ok(paths.includes('/summary/week/2026-11-30/ragdoll-videos/rv-one/'));
  assert.ok(!paths.some((p) => p.startsWith('/summary/week/2026-11-30/ragdoll-shorts/')));
});


test('a Short\'s pitch card and its page say how its format runs against its channels\' normal Short', () => {
  const read = { enough: true, lift: 1.87, lo: 1.24, hi: 2.79, n: 49, channels: 3, chance_above: 0.991 };
  const m = glanceModel({ week: W, sections: [...set().sections,
    { id: 'ragdoll-shorts', kind: 'shorts', name: 'Ragdoll Shorts', title: 'Ragdoll Shorts', tab: 'ragdoll-videos', tab_name: 'Ragdoll', ideas: [],
      shorts: [shortIdea({ priority: 'first', format_label: 'Shorts with a percent ladder in the title', format_read: read })] },
    { id: 'ragdoll-videos', kind: 'spotlight', name: 'Ragdoll videos', title: 'Ragdoll Lab', ideas: [
      { id: 'rv-one', priority: 'more', title: 'Last To Fall Wins', game: 'Ragdoll Lab', contest: 'Friend against friend.', big: { value: '2M', label: 'views on the lead video', tone: 'plain' }, lead: video('uuuuuuuuuuu') }] },
  ] }, { main: 'https://main.test' });
  const t = find(m, 'rs-fan');
  const line = "Shorts with a percent ladder in the title: 1.87x their channels' normal Short (a 99% chance it beats it)";
  assert.ok(tile(t, { href: ideaPath(W, t) }).includes(line), 'on the card');
  const g = group(m, 'ragdoll-videos');
  assert.ok(ideaPage(m, g, t).includes(`<ul class="facts"><li class="up">${line}</li></ul>`), 'on its page');
});

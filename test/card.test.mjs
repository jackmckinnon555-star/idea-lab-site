// The video idea card (the owner, 7 Dec 2026): several angles on each idea, and fewer words. Closed,
// a card is pictures, a title, one line, meters and its angles; the argument ("why now"), the steps
// and the backing are one click away, in the opened part.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSet, optionsOf } from '../lib/set.mjs';
import { glanceModel } from '../lib/glance.mjs';
import { ideaPage } from '../lib/glance-render.mjs';
import { angleTiles, ideaCard, sectionPage, signalsBlock } from '../lib/render.mjs';

const W = '2026-12-07';
const U = '<u>x</u> & "y"';
const video = (id, over = {}) => ({ video_id: id, title: `Video ${id}`, channel: 'Someone', views: 1234567, url: `https://www.youtube.com/watch?v=${id}`, ...over });
const OPTIONS = [
  { name: 'Teams of two', title: '2v2 But One Of Us Is CHEATING', text: 'Pairs share one score. The best pair wins.' },
  { name: 'One long round', title: `One Round ${U}`, text: `No series ${U}: the most points wins.` },
  { name: 'A forfeit', title: 'The Loser Builds A Statue Of The Winner', text: 'Last place builds the winner a statue.' },
];
const ESTIMATE = { multiple: 1.11, lo: 0.8, hi: 1.5, chance_above: 0.64, his: { multiple: 1.2, lo: 1.04, hi: 1.6, videos: 70, videos_recent: 4 }, market: { multiple: 0.83, lo: 0.7, hi: 0.96, videos: 559, channels: 263 }, market_used: true };
const CHIPS = [
  { kind: 'channel', tone: 'lean', text: 'His channel: 1.2x his normal (70 videos)', detail: '1.04x to 1.6x' },
  { kind: 'market', tone: 'down', text: 'Other channels: 0.83x their normal (559 videos, 263 channels)', detail: '0.7x to 0.96x' },
  { kind: 'lead', tone: 'flat', text: 'Lead video beats 39% of outliers from channels its size', detail: null },
  { kind: 'popularity', tone: 'flat', text: 'Cooling: views on new videos at 48% of their best months this year', detail: null },
  { kind: 'direction', tone: 'down', text: 'Falling: players down 42% in 30 days', detail: null, source: 'https://example.test/players' },
];
const idea = (over = {}) => ({
  id: 'cheater', priority: 'first', title: 'One of Us is CHEATING', game: 'Minecraft', format: 'find the cheater', tags: ['Minecraft'], when: 'Play today',
  contest: `Whoever names the cheater wins ${U}.`, thumbnail: 'A build with one odd block.', alt_titles: [],
  why_now: 'It is working: [a video did well](https://example.test/v).',
  beats: ['Draw the cheater in secret.', 'Build for ten minutes.', 'Vote.'], detail: ['It opens on the draw.'], options: OPTIONS,
  big: { value: '1.11x', label: 'his normal, expected', tone: 'lean' }, evidence: { level: 'some', chips: CHIPS }, estimate: ESTIMATE, backing: [],
  lead: video('aaaaaaaaaaa'), proof: [video('bbbbbbbbbbb'), video('ccccccccccc', { multiple: 5.1, title: `Proof ${U}` })],
  ...over,
});
const section = (ideas = [idea()], over = {}) => ({ id: 'ssundee', kind: 'lane', name: 'SSundee', title: 'For the main channel', intro: 'The notes for the week, [with a link](https://example.test/n).', ideas, ...over });
const MODEL = { market: { videos: 22859, pages: 1519 }, fit: { n_videos: 247 }, outliers: { n: 1640 }, catalog: { videos: 3640 } };
const setOf = (sections) => ({ week: W, sections, model: MODEL });
const closed = (html) => html.slice(0, html.indexOf('<details class="fold"'));
const count = (html, piece) => html.split(piece).length - 1;

test('an option may carry the title of the video it would be, and is read with it', () => {
  assert.deepEqual(optionsOf({ options: [{ name: ' Pairs ', title: '  2v2 Chaos ', text: ' Two a side. ' }, { name: 'Solo', text: 'One each.' }, { name: 'Odd', title: 7, text: 'A title that is not words is left out.' }] }),
    [{ name: 'Pairs', title: '2v2 Chaos', text: 'Two a side.' }, { name: 'Solo', text: 'One each.' }, { name: 'Odd', text: 'A title that is not words is left out.' }]);
});

test('the weekly check asks a video idea for a title on every option, and holds the titles to plain, different words', () => {
  const draft = (extra = {}, kind = 'lane') => ({ week: W, created_at: 'now', summary: 's', sections: [{ id: 'ssundee', kind, name: 'SSundee', title: 't', intro: 'i', ideas: [
    { id: 'x', title: 'X Marks The Spot', game: 'G', thumbnail: 't', priority: 'more', tags: ['a'], beats: ['1', '2', '3'], format: 'f', contest: 'The most points wins.', evidence: { level: 'good' }, detail: ['It opens on the draw.'], options: OPTIONS, ...extra },
  ] }] });
  const said = (extra, kind) => checkSet(draft(extra, kind)).filter((p) => /angle|"options"|option "|plain words/.test(p));
  assert.deepEqual(said(), []);
  assert.deepEqual(said({}, 'spotlight'), []);
  const bare = OPTIONS.map(({ title, ...o }) => o);
  // a video idea: every way to run it is an angle, so each one names its video
  assert.ok(said({ options: [OPTIONS[0], bare[1], bare[2]] }).some((p) => /^ssundee \/ x: 2 of its options have no "title"/.test(p)));
  assert.ok(said({ options: bare }, 'spotlight').some((p) => /3 of its options have no "title"/.test(p)));
  // a game to build has ways to build it, not videos: no title is asked for
  assert.deepEqual(said({ options: bare }, 'games'), []);
  // no title twice, and none that is the idea's own
  assert.ok(said({ options: [OPTIONS[0], { ...OPTIONS[1], title: '2v2 but one of us is cheating' }] }).some((p) => /two angles share the title "2v2 but one of us is cheating"/.test(p)));
  assert.ok(said({ options: [OPTIONS[0], { ...OPTIONS[1], title: 'x marks the spot' }] }).some((p) => /an angle repeats the idea's own title/.test(p)));
  // plain words, like the rest of an option: no token, link or typed figure
  assert.ok(said({ options: [OPTIONS[0], { ...OPTIONS[1], title: 'It Got {v:abcdefghijk}' }] }).some((p) => /plain words/.test(p)));
  assert.ok(said({ options: [OPTIONS[0], { ...OPTIONS[1], title: 'This Got 3.2M Views' }] }).some((p) => /plain words/.test(p)));
});

test('the theme rule reads an angle\'s title too', () => {
  const draft = { week: W, created_at: 'now', summary: 's', sections: [{ id: 'ssundee', kind: 'lane', name: 'SSundee', title: 't', intro: 'i', ideas: [
    { id: 'x', title: 'X', game: 'G', thumbnail: 't', priority: 'more', tags: ['a'], beats: ['1', '2', '3'], format: 'f', contest: 'The most points wins.', evidence: { level: 'good' }, detail: ['It opens on the draw.'], options: [OPTIONS[0], { ...OPTIONS[1], title: 'Demon Mode Decides' }] },
  ] }] };
  assert.ok(checkSet(draft).some((p) => /uses a theme we do not build on \(demon\)/.test(p)));
});

test('closed, a video card shows its angles: one tile each, the title first, the rule one click away', () => {
  const html = ideaCard(idea(), section(), setOf([section()]));
  const top = closed(html);
  assert.ok(top.length > 0 && top.length < html.length, 'the card has an opened part with the class "fold"');
  assert.match(top, /<div class="angles"><h4>3 more angles<\/h4><div class="tiles">/);
  assert.equal(count(top, '<details class="angle">'), 3);
  assert.match(top, /<details class="angle"><summary><b>2v2 But One Of Us Is CHEATING<\/b><span>Teams of two<\/span><\/summary><p>Pairs share one score\. The best pair wins\.<\/p><\/details>/);
  // typed words stay words
  assert.match(top, /<summary><b>One Round &lt;u&gt;x&lt;\/u&gt; &amp; &quot;y&quot;<\/b>/);
  assert.ok(!html.includes('<u>'));
  // an option with no title (an earlier week's) is not an angle: it stays in the opened part's list
  const mixed = idea({ options: [OPTIONS[0], { name: 'Solo', text: 'One each.' }] });
  const m = ideaCard(mixed, section([mixed]), setOf([section([mixed])]));
  assert.match(closed(m), /<h4>1 more angle<\/h4>/);
  assert.equal(count(closed(m), '<details class="angle">'), 1);
  assert.match(m, /<h4>Other ways to run it<\/h4><ul><li><b>Solo\.<\/b> One each\.<\/li><\/ul>/);
  // an angle is shown once: when every option is an angle, the opened part has no second list
  assert.ok(!html.includes('Other ways to run it'));
  // none at all: no block
  assert.equal(angleTiles({ options: [{ name: 'Solo', text: 'One each.' }, { name: 'Pairs', text: 'Two a side.' }] }), '');
  assert.equal(angleTiles({}), '');
});

test('closed, a video card says one line, not the argument: "why now" is in the opened part, links kept', () => {
  const html = ideaCard(idea(), section(), setOf([section()]));
  const top = closed(html);
  assert.match(top, /<p class="line">Whoever names the cheater wins &lt;u&gt;x&lt;\/u&gt; &amp; &quot;y&quot;\.<\/p>/);
  assert.ok(!top.includes('It is working'), 'the argument is not on the closed card');
  const opened = html.slice(top.length);
  assert.match(opened, /<summary>Why now, how it runs and what backs it<\/summary>/);
  assert.match(opened, /<div class="wide whyb"><h4>Why now<\/h4><p class="why">It is working: <a href="https:\/\/example\.test\/v" target="_blank" rel="noopener">a video did well<\/a>\.<\/p><\/div>/);
  // the argument leads the opened part
  assert.ok(opened.indexOf('<h4>Why now</h4>') < opened.indexOf('How the session runs'));
  // the contest is the closed card's line, so the opened part does not say it again
  assert.equal(count(html, 'Whoever names the cheater wins'), 1);
  // an idea compiled without backing says so in the fold's label
  const { backing, estimate, ...old } = idea({ trend: { enough: false, n: 2, channels: 2 } });
  assert.match(ideaCard(old, section([old]), setOf([section([old])])), /<summary>Why now, how it runs and the numbers<\/summary>/);
});

test('the numbers are drawn, not written: a meter for his channel, one for other channels, and the chance', () => {
  const sec = section();
  const html = signalsBlock(idea(), sec);
  assert.equal(count(html, '<div class="m">'), 2);
  // his channel clearly above his normal, other channels clearly below theirs: the figure takes the colour
  assert.match(html, /<div class="m"><span class="k">His channel<\/span><div class="track"[^>]*title="1\.2x \(likely 1\.04x to 1\.6x\)">.*?<\/div><b class="up">1\.2x<\/b><small>70 videos<\/small><\/div>/s);
  assert.match(html, /<div class="m"><span class="k">Other channels<\/span><div class="track"[^>]*>.*?<\/div><b class="down">0\.83x<\/b><small>559 videos on 263 channels<\/small><\/div>/s);
  assert.match(html, /<div class="m chance"><span class="k">Chance it beats his normal<\/span><span class="fill"><i style="width:64%"><\/i><\/span><b>64%<\/b><\/div>/);
  // the game's state stays as its two chips, the source of the direction linked; the rest of the chips are the meters now
  assert.match(html, /<ul class="ev"><li class="flat">Cooling: views on new videos at 48% of their best months this year<\/li><li class="down"><a href="https:\/\/example\.test\/players" target="_blank" rel="noopener">Falling: players down 42% in 30 days<\/a><\/li><\/ul>/);
  assert.ok(!html.includes('Lead video beats') && !html.includes('His channel: 1.2x'));
  // a range that straddles 1 is not coloured, and the track is dimmed
  const unsure = signalsBlock(idea({ estimate: { ...ESTIMATE, his: { multiple: 1.05, lo: 0.75, hi: 1.46, videos: 1 } } }), sec);
  assert.match(unsure, /<div class="track dim"[^>]*>.*?<\/div><b>1\.05x<\/b><small>1 video<\/small>/s);
  // nothing of his, or nothing elsewhere: said in two words, with no meter
  const none = signalsBlock(idea({ estimate: { ...ESTIMATE, his: { videos: 0 }, market: null } }), sec);
  assert.match(none, /<div class="m"><span class="k">His channel<\/span><span class="none">no record yet<\/span><\/div>/);
  assert.match(none, /<div class="m"><span class="k">Other channels<\/span><span class="none">none found<\/span><\/div>/);
  // SSundee Plus is its own channel
  const plus = signalsBlock(idea(), { ...sec, id: 'ssundee-plus' });
  assert.match(plus, /<span class="k">SSundee Plus so far<\/span>/);
  assert.match(plus, /Chance it beats the channel's normal/);
  // an idea with no estimate (a set from before the backing) keeps its chips as they were
  const { estimate, ...old } = idea();
  assert.match(signalsBlock(old, sec), /^<ul class="ev"><li class="lean" title="Likely range 1\.04x to 1\.6x">His channel: 1\.2x his normal \(70 videos\)<\/li>/);
  assert.ok(!/NaN|undefined/.test(html + unsure + none + plus));
});

test('the videos an idea is built on are pictures under the lead video, each a link to the video', () => {
  const html = ideaCard(idea(), section(), setOf([section()]));
  const top = closed(html);
  assert.match(top, /<div class="also">/);
  assert.equal(count(top, '<a class="thumb sm"'), 2);
  assert.match(top, /<a class="thumb sm" href="https:\/\/www\.youtube\.com\/watch\?v=ccccccccccc" target="_blank" rel="noopener" title="Someone: Proof &lt;u&gt;x&lt;\/u&gt; &amp; &quot;y&quot;"><img src="[^"]+" alt="" loading="lazy"><span class="vw">1\.23M<\/span><span class="mult">5\.1x<\/span><\/a>/);
  // shown once: the opened part does not list them again
  assert.ok(!html.includes('More proof'));
  // none: no strip
  const lone = idea({ proof: [] });
  assert.ok(!ideaCard(lone, section([lone]), setOf([section([lone])])).includes('class="also"'));
});

test('a tab opens on its week in numbers, and the notes are one click away', () => {
  const kept = idea({ id: 'kept', carried: '2026-11-30', priority: 'more', evidence: { level: 'against', chips: [] } });
  const sec = section([idea(), kept, idea({ id: 'open-one', priority: 'more', evidence: { level: 'open', chips: [] } })], { id: 'weekly', dropped: [{ trend: 'A faded game', why: 'Gone.' }] }); // not 'ssundee': that tab closes on a read of his whole model, which this fixture does not carry
  const set = setOf([sec]);
  const html = sectionPage(set, sec, set);
  assert.match(html, /<div class="week-strip">/);
  assert.match(html, /<div class="st"><b>3<\/b><span>video ideas<\/span><\/div>/);
  assert.match(html, /<div class="st"><b>2<\/b><span>new this week<\/span><\/div>/);
  assert.match(html, /<div class="st"><b>1<\/b><span>carried over<\/span><\/div>/);
  assert.match(html, /<a class="st" href="#dropped"><b>1<\/b><span>dropped, still measured<\/span><\/a>/);
  assert.match(html, /<h2 id="dropped">Dropped: the players have gone<\/h2>/);
  // how sure the numbers are, as one bar: a piece per label that has ideas, widest first to last in order of strength
  assert.match(html, /<div class="st mix"><span class="bar"><i class="some" style="flex:1" title="Some evidence: 1"><\/i><i class="open" style="flex:1" title="No clear read yet: 1"><\/i><i class="against" style="flex:1" title="Numbers lean against: 1"><\/i><\/span><span>1 some · 1 open · 1 against<\/span><\/div>/);
  // the notes are whole, links kept, behind one click
  assert.match(html, /<details class="notes"><summary>Notes on this week's set<\/summary><p class="lane">The notes for the week, <a href="https:\/\/example\.test\/n" target="_blank" rel="noopener">with a link<\/a>\.<\/p>/);
  // a week that carries nothing has no new-against-carried to count
  const plain = section([idea(), idea({ id: 'b' })], { id: 'weekly' });
  const p = sectionPage(setOf([plain]), plain, setOf([plain]));
  // (the strip's own labels: a card's backing has the words "carried over" in a sentence of its own)
  assert.ok(!p.includes('<span>new this week</span>') && !p.includes('<span>carried over</span>') && !p.includes('<span>dropped, still measured</span>'));
  assert.match(p, /<div class="st"><b>2<\/b><span>video ideas<\/span><\/div>/);
  // a tab where every idea was carried says so, and does not count "0 new"
  const old = section([idea({ carried: '2026-11-30' }), idea({ id: 'b', carried: '2026-11-30' })], { id: 'weekly' });
  const o = sectionPage(setOf([old]), old, setOf([old]));
  assert.match(o, /<div class="st"><b>2<\/b><span>carried over<\/span><\/div>/);
  assert.ok(!o.includes('<span>new this week</span>'));
});

test('an idea\'s summary page names each angle by its title', () => {
  const m = glanceModel({ week: W, sections: [section()] }, { main: '' });
  const g = m.groups.find((x) => x.id === 'ssundee');
  const t = g.tiles.find((x) => x.id === 'cheater');
  assert.equal(t.options[0].title, '2v2 But One Of Us Is CHEATING');
  const html = ideaPage(m, g, t, { at: 1, of: 1 });
  assert.match(html, /<div class="ways"><h2>More angles<\/h2><ul><li><b>2v2 But One Of Us Is CHEATING<\/b><span><i>Teams of two\.<\/i> Pairs share one score\. The best pair wins\.<\/span><\/li>/);
});

// HTML for the Idea Lab's summary pages (the picture-led version of a week, under /summary, and the
// version the site opens on). Plain strings, no framework. It prints what lib/glance.mjs hands it
// and nothing else: no figure is worked out or typed here.
//
// The summary is a few plain pages a week, and getting around it is two things only:
//   - the tabs across the top: SSundee, SSundee Plus, Top picks, then the other sections. Each tab
//     is its own page, and a week opens on its first tab. All Out comes first: the SSundee tab
//     opens on the games we could build on All Out, then his videos on other people's games;
//   - a card opens that idea's own page, which has one way back (to its section) and the idea
//     before and after it in that section.
// Nothing opens over the page and no idea is listed twice on a page. Every link is a plain link,
// so the site works without its script. Beside the logo, every page has the switch to the full
// version of the same thing (lib/views.mjs).
import { GAME_FOLDS, NOTHING_BACKED, esc, md } from './render.mjs';
import { BASE, groupPath, ideaPath, shortName, weekPath } from './glance.mjs';
import { moreWords } from './set.mjs';
import { viewSwitch } from './views.mjs';

const YT = 'https://i.ytimg.com';
// The three sizes YouTube keeps for nearly every video: 320, 640 and 1280 wide. The two larger are
// asked for as WebP, which YouTube serves at about half the weight of its JPEG (read from the 114
// videos on the week of 30 Nov 2026: 44 KB against 80 KB at 640 wide, 118 KB against 222 KB at 1280;
// at 320 the JPEG is the smaller file). "sddefault" is 4:3 with bars above and below, which the 16:9
// frame crops away. A video with no 1280-wide picture is caught by the page script.
const FILES = [
  [320, (id) => `${YT}/vi/${id}/mqdefault.jpg`],
  [640, (id) => `${YT}/vi_webp/${id}/sddefault.webp`],
  [1280, (id) => `${YT}/vi_webp/${id}/maxresdefault.webp`],
];
const srcset = (id, top) => FILES.filter(([w]) => w <= top).map(([w, url]) => `${url(id)} ${w}w`).join(', ');

// A slot is where a picture is drawn: `sizes` says how wide, so the browser takes the file that
// fits; `top` is the widest file worth offering it. A card's picture is never drawn wider than about
// 420 px, so it is not offered the 1280 file: a phone would otherwise take that file for every card
// (a 350 px slot on a 3x screen asks for 1050 px), which is most of what a page weighed.
const SLOT = {
  hero: { top: 1280, sizes: '(max-width: 760px) 100vw, (max-width: 1280px) 60vw, 780px' },
  // the large picture of the top pick's three: two thirds of the hero card
  heroWide: { top: 1280, sizes: '(max-width: 1000px) 66vw, (max-width: 1320px) 40vw, 520px' },
  wide: { top: 640, sizes: '(max-width: 760px) 66vw, (max-width: 1280px) 32vw, 420px' },
  small: { top: 320 },
  tile: { top: 640, sizes: '(max-width: 560px) 100vw, (max-width: 1000px) 50vw, 420px' },
  // a top pick beside the large one: a fifth of the page on a desktop, half of it on anything narrower
  podium: { top: 640, sizes: '(max-width: 1000px) 50vw, 250px' },
  pick: { top: 640, sizes: '(max-width: 560px) 50vw, (max-width: 1000px) 33vw, 300px' },
  idea: { top: 1280, sizes: '(max-width: 900px) 100vw, 780px' },
  strip: { top: 640, sizes: '(max-width: 900px) 50vw, 390px' },
};
/**
 * One picture. `lead` marks the one picture a page should fetch first (its largest at the top);
 * `eager` is for the others that are on screen when the page opens. Every other picture waits
 * until it comes near the screen.
 */
function img(p, slot, { eager = false, lead = false, alt = '' } = {}) {
  const id = esc(p.id);
  const choice = slot.top > 320 ? ` srcset="${srcset(id, slot.top)}" sizes="${slot.sizes}"` : '';
  return `<img src="${FILES[0][1](id)}"${choice} width="1280" height="720" alt="${esc(alt)}"${lead ? ' fetchpriority="high"' : ''}${eager || lead ? '' : ' loading="lazy"'} decoding="async">`;
}
/** How many game cards a tab shows open; the rest are in one closed fold under them (owner, 14 Dec 2026). */
export const GAMES_OPEN = 4;
const CLASS = { games: 'g', lane: 'l', spotlight: 's', gallery: 't', shorts: 's' };
const groupClass = (g) => (g.id === 'ssundee-plus' ? 'p' : CLASS[g.kind] || 'l');
/** The part of its tab a tile sits in (the set section it came from). */
const partOf = (g, t) => g.parts.find((p) => p.id === t.part) || g.parts[0];
/** A part's colour: its own kind's where a tab holds more than one part, else its tab's. */
const partClass = (g, p) => (g.parts.length > 1 ? CLASS[p.kind] || 'l' : groupClass(g));
const few = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
/** What a section holds, in its own word: ideas, or (the thumbnail study) references. */
const holds = (g) => few(g.tiles.length, g.kind === 'gallery' ? 'reference' : 'idea');
/** A link that leaves this site says so, and opens beside it, so the reader's place here is kept. */
const out = (href, text, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${esc(href)}" target="_blank" rel="noopener">${text} <span class="away" aria-hidden="true">&#8599;</span></a>`;
/** A link to the full version of the same thing. It is this site, so it opens here and carries no "leaves" arrow. */
const fuller = (href, text, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${esc(href)}">${text}</a>`;

/** The quiet marks on a card: not from ViewStats, and no read on its channel yet. */
const VS_TAG = '<span class="vs">Not from ViewStats</span>';
const marks = (t) => `${t.not_viewstats ? VS_TAG : ''}${t.no_read ? `<span class="noread">${esc(t.no_read)}</span>` : ''}`;

/** The number and what it is, as one line: the figure first, the words after it. */
/** A video idea's place in its tab and its projection line (lib/rank.mjs). */
const rankLine = (t) => (t.rank || t.projection ? `<span class="rank">${t.rank ? `<b>${esc(t.rank)}</b>` : ''}${t.projection ? ` <i>${esc(t.projection)}</i>` : ''}</span>` : '');
const numberLine = (n, { full = false } = {}) => (n ? `<span class="num ${esc(n.tone)}"><b>${esc(n.value)}</b> <i>${esc(full ? n.full : n.label)}${!full && n.also ? `<em>${esc(n.also)}</em>` : ''}</i></span>` : '');

/** The picture area of a tile. Three pictures make one large and two small, which is exactly 8:3 with nothing cropped. */
function tilePictures(t, { mosaic, hero, eager, lead, slot }) {
  const flags = `${t.flag ? `<span class="flag">${esc(t.flag)}</span>` : ''}${t.fresh ? `<span class="fresh">${esc(t.fresh)}</span>` : ''}`;
  const p = t.pictures;
  if (!p.length) return `<span class="pic none${mosaic ? ' mosaic' : ''}"><span class="brief"><b>No videos on it yet</b>${t.thumbnail ? esc(t.thumbnail) : ''}</span>${flags}</span>`;
  const cap = `<span class="cap">${esc(p[0].caption)}</span>`;
  if (!mosaic) return `<span class="pic">${img(p[0], SLOT[slot] || (hero ? SLOT.hero : t.kind === 'pick' ? SLOT.pick : SLOT.tile), { eager, lead })}${cap}${flags}</span>`;
  const side = [1, 2].map((k) => (p[k] ? img(p[k], SLOT.small, { eager: eager || lead }) : '<span class="gap"></span>')).join('');
  return `<span class="pic mosaic">${img(p[0], hero ? SLOT.heroWide : SLOT.wide, { eager, lead })}${side}${cap}${flags}</span>`;
}

/**
 * One card: pictures, the viral thing or the game, the title, the number, one line. It is one link:
 * an idea's card opens the idea's own page (`href`); a thumbnail reference's card opens its video.
 * `anchor` gives the card the idea's id, so the idea's page can send the reader back to this very card.
 * `lead` is the page's first card (its picture is fetched first); `eager` the others at the top.
 * `slot` names where a single-picture card is drawn when that is not the usual grid (see SLOT).
 */
/** The one-click way from a summary card or page to the same idea's in-depth card (owner, 7 Dec 2026). */
// A thumbnail reference opens its own video, so it has none.
export const deepLink = (t) => (t.href && t.kind !== 'pick' ? `<a class="deep" href="${esc(t.href)}">In-depth &#8250;</a>` : '');
/** A card with its In-depth link under it. The wrapper takes the card's place in the grid. */
export const withDeep = (t, html, { hero = false } = {}) => (deepLink(t) ? `<div class="tw${hero ? ' hero' : ''}${t.layout === 'pitch' ? ' pitch' : ''}">${html}${deepLink(t)}</div>` : html);

export function tile(t, { href = '', anchor = false, mosaic = false, hero = false, eager = false, lead = false, slot = '' } = {}) {
  if (t.layout === 'pitch') return pitchTile(t, { href, anchor });
  const pick = t.kind === 'pick';
  // A game's card is the essentials only (owner, 14 Dec 2026): the picture, the viral thing, the title, one
  // number and one line. Its warning, its second figure and the rest are on its own page, behind a click.
  const game = Boolean(t.is_game);
  const to = pick ? `href="${esc(t.pictures[0]?.url || href)}" target="_blank" rel="noopener"` : `href="${esc(href)}"`;
  return `<a class="tile${t.first ? ' first' : ''}${hero ? ' hero' : ''}${pick ? ' pick' : ''}" ${to}${anchor ? ` id="${esc(t.id)}"` : ''}>
  ${tilePictures(t, { mosaic, hero, eager, lead, slot })}
  <span class="txt">
    ${t.kicker || t.shelf ? `<span class="kick">${t.shelf ? `<span class="cat">${esc(t.shelf)}</span>` : ''}${esc(t.kicker || '')}</span>` : ''}
    <span class="ttl">${esc(t.title)}</span>
    ${game ? numberLine(t.number && { ...t.number, also: '' }) : numberLine(t.number)}
    ${game ? '' : rankLine(t)}
    ${t.warn && !game ? `<span class="warn">${esc(t.warn)}</span>` : ''}
    ${marks(t) ? `<span class="marks">${marks(t)}</span>` : ''}
    ${t.line ? `<span class="line">${esc(t.line)}</span>` : ''}
  </span>
</a>`;
}

/**
 * A Short's card. It is the pitch itself, in words and in order: the title, the first second, each
 * step, the last shot, then one line saying what it borrows from. There is no picture on it: nobody
 * should have to look at someone else's thumbnail and work out what the Short would be. Like every
 * card it is one link, to the idea's own page.
 */
function pitchTile(t, { href = '', anchor = false } = {}) {
  const flags = `${t.flag ? `<span class="flag">${esc(t.flag)}</span>` : ''}${t.fresh ? `<span class="fresh">${esc(t.fresh)}</span>` : ''}`;
  return `<a class="tile pitch${t.first ? ' first' : ''}" href="${esc(href)}"${anchor ? ` id="${esc(t.id)}"` : ''}>
  <span class="txt">
    <span class="kick">${flags}${esc(t.kicker)}</span>
    <span class="ttl">${esc(t.title)}</span>
    ${t.hook ? `<span class="beat"><b>First second</b>${esc(t.hook)}</span>` : ''}
    ${t.ladder.length ? `<span class="rungs">${t.ladder.map((r) => `<span><b>${esc(r.n)}</b>${esc(r.text)}</span>`).join('')}</span>` : ''}
    ${t.payoff ? `<span class="beat end"><b>Last shot</b>${esc(t.payoff)}</span>` : ''}
    ${numberLine(t.number, { full: true })}
    ${marks(t) ? `<span class="marks">${marks(t)}</span>` : ''}
    ${t.facts.map((f) => `<span class="fact ${esc(f.tone)}">${esc(f.text)}</span>`).join('')}
  </span>
</a>`;
}

/**
 * The tab row: the leading sections (SSundee, SSundee Plus), then Top picks, then the other
 * sections. `active` is 'top' or a section's id.
 */
function tabs(model, active) {
  const tab = (href, name, cls, on) => `<a class="${cls}" href="${esc(href)}"${on ? ' aria-current="page"' : ''}>${esc(name)}</a>`;
  const sections = model.groups.map((g) => tab(groupPath(model.week, g.id), g.name, groupClass(g), active === g.id));
  const lead = model.lead || 0;
  return [...sections.slice(0, lead), tab(weekPath(model.week), 'Top picks', 'top', active === 'top'), ...sections.slice(lead)].join('');
}

/**
 * Where the style sheet and the script are served. The build adds a mark of each file's content to
 * its address ("/summary/style.css?v=1a2b3c"), so a browser can keep the file for a year and still
 * get a changed one at once: going from tab to tab then asks the server for the page alone.
 */
const ASSETS = { css: `${BASE}/style.css`, js: `${BASE}/app.js` };
// Chrome and Edge get the next page ready while the pointer rests on a link to it (or as a finger
// goes down on it), so a tab or a card opens at once. Other browsers ignore this. It names the
// summary's own pages only: a full page, or a link that leaves the site, is never fetched ahead.
const AHEAD = `<script type="speculationrules">{"prerender":[{"where":{"href_matches":"${BASE}/*"},"eagerness":"moderate"}]}</script>`;

/**
 * The frame every page shares: the bar with the logo, the switch and the tabs, the page's own
 * content, the foot. `full` is the address of the same thing in the full version. `assets.home` is the
 * summary's own front page: the site's, when the site opens on the summary, else /summary/.
 */
function shell(model, { title, active, body, weeks = [], assets = ASSETS, full = '' }) {
  const older = weeks.filter((w) => w.week !== model.week);
  const newest = weeks[0]?.week;
  const earlier = newest && newest !== model.week;
  const home = esc(assets.home || '/');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<title>${esc(title)} · Idea Lab summary</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='3' fill='%232f5bff'/%3E%3Cpath d='M8 3a3.2 3.2 0 0 0-1.6 6v1.2h3.2V9A3.2 3.2 0 0 0 8 3zM6.6 11.4h2.8v1.2H6.6z' fill='white'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://i.ytimg.com">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap">
<link rel="stylesheet" href="${esc(assets.css)}">
<script>try{var t=localStorage.getItem('glance-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t}catch(e){}</script>
${AHEAD}
</head>
<body>
<header class="bar"><div class="in">
  <a class="logo" href="${home}">Idea<span>Lab</span></a>
  ${viewSwitch('summary', full)}
  <nav class="tabs" aria-label="This week">${tabs(model, active)}</nav>
  <div class="asof"><b>${esc(model.title)}</b>${earlier ? ` · an earlier week · <a href="${home}">see the latest</a>` : ''}</div>
</div></header>
<main class="wrap">
${body}
<footer class="foot">
  <p>Every picture is a video's own thumbnail. Every figure here is on the idea's in-depth card, with where it was read.</p>
  <p><button class="theme" type="button" hidden>Dark mode</button></p>
  ${older.length ? `<p>Earlier weeks: ${older.map((w) => `<a href="${esc(w.home || weekPath(w.week))}">${esc(w.title)}</a>`).join(' · ')}</p>` : ''}
</footer>
</main>
<script type="module" src="${esc(assets.js)}"></script>
</body>
</html>
`;
}

/** The week's top picks: the ideas to do first, each saying which section it is from, then a door to each section. */
export function topPage(model, { weeks = [], assets } = {}) {
  const groupOf = (t) => model.groups.find((g) => g.id === t.group);
  // Where a pick is from, in its section's own name: "SSundee", "All Out games" for a game to build
  // (on the main channel's tab), "Ragdoll Shorts" for a Short on the Ragdoll tab.
  const from = (t) => { const g = groupOf(t); return partOf(g, t).own || g.name; };
  const picks = model.first.length ? `<section class="top">
  <h1>This week's top picks</h1>
  <p class="sub">The ideas marked to do first. Open one to see why.</p>
  <div class="podium">
${model.first.map((t, k) => withDeep(t, tile({ ...t, kicker: [from(t), t.kicker].filter(Boolean).join(' · ') }, { href: ideaPath(model.week, t), mosaic: k === 0 && t.pictures.length > 1, hero: k === 0, lead: k === 0, eager: k < 5, slot: k === 0 ? '' : 'podium' }), { hero: k === 0 })).join('\n')}
  </div>
</section>` : '';
  const door = (g) => {
    // A Short's frame is upright, so a tab's door shows an ordinary video's picture where it has one.
    const p = (g.tiles.find((t) => t.pictures.length && t.layout !== 'pitch') || g.tiles.find((t) => t.pictures.length))?.pictures[0];
    return `<a class="door ${groupClass(g)}" href="${esc(groupPath(model.week, g.id))}">
    <span class="pic">${p ? img(p, SLOT.pick) : ''}</span>
    <span class="txt"><b>${esc(g.name)}</b><i>${holds(g)}</i></span>
  </a>`;
  };
  const doors = model.groups.length ? `<section class="more">
  <h2>${model.first.length ? 'Everything this week' : esc(model.title)}</h2>
  <div class="doors">
  ${model.groups.map(door).join('\n  ')}
  </div>
</section>` : '<p class="sub">Nothing is on this week\'s page yet.</p>';
  return shell(model, { title: `${model.title}: top picks`, active: 'top', weeks, assets, full: `${model.main}/week/${model.week}/`, body: `${picks}\n${doors}` });
}

/**
 * One tab's page: its heading, then every card in it. A tab with one part is one grid. The main
 * channel's tab has two, each under its own heading: the All Out games first, then his videos on
 * other people's games.
 */
export function groupPage(model, g, { weeks = [], assets } = {}) {
  const split = g.parts.length > 1;
  const gallery = g.kind === 'gallery';
  const event = g.event ? `<p class="event"><b>${esc(g.event.when)}</b> ${g.event.source ? out(g.event.source, esc(g.event.label)) : esc(g.event.label)}</p>` : '';
  const partHtml = (p, at) => {
    // The games: each card one picture, four across, and only the first few open (see GAMES_OPEN).
    const games = p.kind === 'games';
    const refs = p.kind === 'gallery';
    const lessons = p.lessons.length ? `<ul class="lessons">${p.lessons.map((l) => `<li><b>${esc(l.count)}</b><span>of ${esc(l.of)}</span>${esc(l.title)}</li>`).join('')}</ul>` : '';
    const notes = p.notes.map((n) => `<p class="note"><b>${esc(n.label)}:</b> ${n.names.map(esc).join(' · ')}${n.more ? ` and ${n.more} more` : ''}</p>`).join('');
    // Only the cards at the top of the page load at once; the rest wait until they come near the screen.
    const eager = at === 0 ? (refs ? 5 : games ? GAMES_OPEN : 3) : 0;
    const leave = refs ? 'The full study'
      : split ? (games ? 'The case for each as a game' : `The in-depth ${esc(p.own || g.name)} page`)
        : `${notes ? 'Why, with the figures: the' : 'The'} in-depth section`;
    // A long part's cards sit on shelves: a row of links to each, then a heading and a grid for every shelf.
    const grid = games ? 'games' : refs ? 'picks' : p.kind === 'shorts' ? 'pitches' : 'std';
    const card = (t, k) => withDeep(t, tile(t, { href: ideaPath(model.week, t), anchor: true, eager: k < eager, lead: at === 0 && k === 0 }));
    const place = new Map(p.tiles.map((t, k) => [t.id, k]));
    const shelves = games ? [] : (p.shelves || []).map((s) => ({ ...s, ids: s.ids.filter((id) => place.has(id)) })).filter((s) => s.ids.length);
    const cards = shelves.length
      ? `<nav class="shelves" aria-label="Categories">${shelves.map((s) => `<a href="#${s.id}">${esc(s.name)} <b>${s.ids.length}</b></a>`).join('')}</nav>
${shelves.map((s) => `  <h3 class="shelf" id="${s.id}">${esc(s.name)} <span>${few(s.ids.length, 'idea')}</span></h3>
  <div class="grid ${grid}">
${s.ids.map((id) => card(p.tiles[place.get(id)], place.get(id))).join('\n')}
  </div>`).join('\n')}`
      : `<div class="grid ${grid}">
${(games ? p.tiles.slice(0, GAMES_OPEN) : p.tiles).map(card).join('\n')}
  </div>`;
    // What did not clear the bar sits in a closed fold at the part's foot; each card opens its in-depth card.
    // On a tab of two parts each fold is named after its part, so the two never read the same.
    const foldName = split ? (games ? 'Games not backed yet' : 'Videos not backed yet') : 'Not backed yet';
    const heldCard = (t) => `<div class="tw">${tile(t, { href: t.href })}${t.why ? `<span class="why-held">${esc(t.why)}</span>` : ''}</div>`;
    const heldAt = new Map((p.held || []).map((t) => [t.id, t]));
    // A long fold sits on the tab's shelves (lib/backed.mjs), each under its heading.
    const heldShelves = (p.held_shelves || []).map((s) => ({ ...s, ids: s.ids.filter((id) => heldAt.has(id)) })).filter((s) => s.ids.length);
    const heldCards = heldShelves.length
      ? heldShelves.map((s) => `  <h3 class="shelf" id="${esc(s.id)}">${esc(s.name)} <span>${few(s.ids.length, 'idea')}</span></h3>
  <div class="grid ${grid}">
${s.ids.map((id) => heldCard(heldAt.get(id))).join('\n')}
  </div>`).join('\n')
      : `  <div class="grid ${grid}">
${p.held.map(heldCard).join('\n')}
  </div>`;
    const held = p.held?.length ? `<details class="held"><summary>${foldName} <span>${few(p.held.length, 'idea')}</span></summary>
  <p class="fine">These did not reach a clear read, so they are not put forward this week. Each is read again every week.</p>
${heldCards}
  </details>` : '';
    const noteBlock = notes ? `<div class="notes">${notes}</div>` : '';
    // The games past the first few, backed or not, wait in one closed fold under them, still as cards,
    // with the names left out: the games part stays short and the videos are in reach (14 Dec 2026).
    // Its name counts every game inside it, backed cards and the nested not-backed ones, and says which.
    const rest = games ? p.tiles.slice(GAMES_OPEN) : [];
    const heldN = p.held?.length || 0;
    const restCount = rest.length + heldN;
    const inFold = [rest.length ? `${rest.length} backed` : '', heldN ? `${heldN} not backed yet` : ''].filter(Boolean).join(', ');
    const moreGames = games && restCount ? `<details class="moregames"><summary>${few(restCount, 'more game idea')} <span>${inFold}</span></summary>
${rest.length ? `  <div class="grid ${grid}">
${rest.map((t, k) => card(t, GAMES_OPEN + k)).join('\n')}
  </div>` : ''}
  ${held}
  ${noteBlock}
  </details>` : '';
    return `<div class="part ${partClass(g, p)}">
  ${split ? `<header class="ph"><h2>${esc(p.title)} <span>${games ? few(p.tiles.length + heldN, 'game idea') : few(p.tiles.length, 'idea')}</span></h2>${p.line ? `<p class="sub">${esc(p.line)}</p>` : ''}</header>` : ''}
  ${lessons}
  ${p.tiles.length ? cards : `<p class="none">${NOTHING_BACKED}</p>`}
  ${moreGames || `${held}
  ${noteBlock}`}
  <p class="leave">${fuller(p.href, leave)}</p>
</div>`;
  };
  // A tab with two parts has a heading on each, so its own is only its name and its count: the
  // first pictures then start a heading higher up the screen.
  const head = split ? `<h1 class="tab">${esc(g.name)} <span>${holds(g)}</span></h1>`
    : `<p class="tab">${esc(g.name)} <span>${holds(g)}</span></p>
    <h1>${esc(g.title)}</h1>
    ${g.line ? `<p class="sub">${esc(g.line)}${gallery ? ' Each picture opens its video.' : ''}</p>` : ''}`;
  const body = `<section class="group ${groupClass(g)}">
  <header class="gh${split ? ' slim' : ''}">
    ${head}${event}
  </header>
${g.parts.map(partHtml).join('\n')}
</section>`;
  return shell(model, { title: `${g.name}, ${model.title}`, active: g.id, weeks, assets, full: g.href, body });
}

/**
 * A game's own page (owner, 14 Dec 2026: "easier to view with maybe expandable stuff for the further
 * info for games"). At the top, one picture and the essentials: the viral thing, the title, the number,
 * the game, the contest and the loop as three short lines. Under them the rest, in named sections that
 * start closed, the same headings as on the in-depth card (GAME_FOLDS in lib/render.mjs).
 */
function gameBody(model, g, part, t, { back, place, steps, check }) {
  const [main, ...others] = t.pictures;
  const shot = (p, slot, opts) => `<a class="shot${slot === SLOT.idea ? ' main' : ''}" href="${esc(p.url)}" target="_blank" rel="noopener" title="${esc(p.title)}">${img(p, slot, { alt: p.title, ...opts })}<span class="cap">${esc(p.caption)}${p.multiple ? ` · ${esc(p.multiple)} its channel's normal` : ''}${p.short ? ' · Short' : ''}</span></a>`;
  const picture = main ? `<div class="shots n1">${shot(main, SLOT.idea, { lead: true })}</div>` : '<div class="shots n1"><div class="shot none"><b>No videos on it yet</b></div></div>';
  const loop = t.loop.length ? `<dl class="gloop">${t.loop.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.text)}</dd></div>`).join('')}</dl>` : '';
  const fold = (name, inner) => (inner ? `<details class="gfold"><summary>${esc(name)}</summary><div class="fb">${inner}</div></details>` : '');
  const para = (label, text) => (text ? `<p>${label ? `<b>${label}.</b> ` : ''}${md(text)}</p>` : '');
  const owned = t.owned ? `<p>${t.owned.by ? `<b>${esc(t.owned.name)}</b> belongs to ${esc(t.owned.by)}, so the game would be our own take${t.owned.takes.length ? `: ${t.owned.takes.map(esc).join(' · ')}` : ''}.` : `Other ways in: ${t.owned.takes.map(esc).join(' · ')}.`}</p>` : '';
  const sections = [
    fold(GAME_FOLDS.why, `${para('', t.why)}${para('', t.case)}${para('Why players come back', t.holds)}`),
    fold(GAME_FOLDS.round, `${t.detail.map((p) => `<p>${esc(p)}</p>`).join('')}${t.beats.length ? `<ol>${t.beats.map((b) => `<li>${esc(b)}</li>`).join('')}</ol>` : ''}${t.build ? `<p><b>What it takes to build${t.build_size ? ` (${esc(t.build_size.toLowerCase())})` : ''}.</b> ${md(t.build)}</p>` : ''}`),
    fold(GAME_FOLDS.ways, `${t.options.length ? `<ul class="list">${t.options.map((o) => `<li><b>${esc(o.name)}</b> ${esc(o.text)}</li>`).join('')}</ul>` : ''}${owned}`),
    fold(GAME_FOLDS.allout, `${para('', t.on_all_out)}${t.like.length ? `<ul class="list">${t.like.map((x) => `<li><b>${esc(x.name)}</b>${x.plays_day != null ? ` <small>${x.plays_day.toLocaleString('en-US')} plays a day</small>` : ''}${x.why ? ` ${esc(x.why)}.` : ''}${x.differs ? ` ${esc(x.differs)}` : ''}</li>`).join('')}</ul>` : ''}`),
    fold(GAME_FOLDS.risks, `${para('Biggest risk', t.risk)}${para('Stay clear of', t.too_close)}${check}`),
    fold(GAME_FOLDS.proof, `${others.length ? `<div class="shots n2">${others.map((p) => shot(p, SLOT.strip)).join('')}<p class="fine">Winning on it now. Each picture opens its video.</p></div>` : ''}${t.facts.length ? `<ul class="facts">${t.facts.map((f) => `<li class="${esc(f.tone)}">${esc(f.text)}</li>`).join('')}</ul>` : ''}${t.viral_html}${t.outside.length ? `<ul class="list">${t.outside.map((o) => `<li>${o.label ? `<b>${esc(o.label)}.</b> ` : ''}${md(o.text)}</li>`).join('')}</ul>` : ''}${t.ties_html.length ? `<ul class="facts ties">${t.ties_html.join('')}</ul>${t.ties_from_html}` : ''}`),
  ].filter(Boolean);
  return `<article class="idea game ${partClass(g, part)}">
  <p class="crumb"><a class="back" href="${esc(back)}">&#8592; ${esc(g.name)}</a> <span class="pos">${place}</span> ${deepLink(t)}</p>
  <div class="panel">
    ${picture}
    <div class="say">
      <p class="kick">${t.flag ? `<span class="flag">${esc(t.flag)}</span>` : ''}${t.fresh ? `<span class="fresh">${esc(t.fresh)}</span>` : ''}${t.not_viewstats ? VS_TAG : ''}${esc([t.topic ? shortName(t.topic) : t.kicker, t.carried].filter(Boolean).join(' · '))}</p>
      <h1>${esc(t.title)}</h1>
      ${t.number ? `<p class="big">${numberLine(t.number, { full: true })}</p>` : ''}
      ${t.pitch ? `<p><b>The game${t.game ? `: ${esc(t.game)}` : ''}.</b> ${esc(t.pitch)}</p>` : ''}
      ${t.contest ? `<p><b>The contest.</b> ${esc(t.contest)}</p>` : ''}
      ${loop}
      <p class="go">${fuller(t.href, 'The in-depth card: the numbers, backing and sources', 'btn')}${t.game_href ? ` ${fuller(t.game_href, 'The case for it as a game')}` : ''}</p>
    </div>
  </div>
  ${sections.length ? `<section class="folds">
    ${sections.join('\n    ')}
  </section>` : ''}
  ${steps}
</article>`;
}

/**
 * One idea's own page: the pictures large, then the few lines that matter, then the way to its full
 * card. `prev` and `next` are the ideas before and after it in its section (or null at the ends).
 */
export function ideaPage(model, g, t, { prev = null, next = null, at = 1, of = 1, weeks = [], assets } = {}) {
  const shots = t.pictures.map((p, k) => `<a class="shot${k === 0 ? ' main' : ''}" href="${esc(p.url)}" target="_blank" rel="noopener" title="${esc(p.title)}">${img(p, k === 0 ? SLOT.idea : SLOT.strip, { alt: p.title, lead: k === 0 })}<span class="cap">${esc(p.caption)}${p.multiple ? ` · ${esc(p.multiple)} its channel's normal` : ''}${p.short ? ' · Short' : ''}</span></a>`).join('');
  const ours = t.thumbnail ? `<div class="ours"><b>Our thumbnail</b><p>${esc(t.thumbnail)}</p></div>` : '';
  // Where a number climbs, the steps and the shot it ends on are the idea: they read straight after the contest.
  const climb = t.ladder?.length ? `<ol class="climb">${t.ladder.map((r) => `<li><b>${esc(r.n)}</b><span>${esc(r.text)}</span></li>`).join('')}</ol>${t.payoff ? `<p><b>Last shot.</b> ${esc(t.payoff)}</p>` : ''}` : '';
  const step = (other, cls, label) => (other ? `<a class="step ${cls}" href="${esc(ideaPath(model.week, other))}" rel="${cls}"><span>${label}</span><b>${esc(other.title)}</b></a>` : '<span class="step none"></span>');
  const back = `${groupPath(model.week, g.id)}#${t.id}`;
  const part = partOf(g, t);
  // Where a tab holds more than one part, the place says which: "3 of 13 · All Out games".
  const place = `${at} of ${of}${g.parts.length > 1 ? ` · ${esc(part.name)}` : ''}`;
  const check = t.caution ? (/^check first\b/i.test(t.caution)
    // A caution that opens with the words itself is not given them twice.
    ? `<p class="check"><b>Check first</b>${/^check first\s*[:.,;]/i.test(t.caution) ? '' : ' '}${md(t.caution.replace(/^check first\s*/i, ''))}</p>`
    : `<p class="check"><b>Check first.</b> ${md(t.caution)}</p>`) : '';
  const steps = `<nav class="steps" aria-label="More in ${esc(part.name)}">
    ${step(prev, 'prev', '&#8592; Previous')}
    ${step(next, 'next', 'Next &#8594;')}
  </nav>`;
  // Opened, an idea says more than its card: the argument for it, the video (or a game's first session, or
  // how a Short is shot) in a paragraph or two, how it runs step by step, and other ways to run it, so the
  // idea is a starting point and not one script. The headings are in the words of what the idea is (a video,
  // a game to build, a Short), and each block is there only if it has something.
  const words = moreWords(part.kind);
  const blocks = [
    t.why ? `<div class="why"><h2>${words.why}</h2><p>${md(t.why)}</p></div>` : '',
    t.detail?.length ? `<div class="depth"><h2>In depth</h2>${t.detail.map((p) => `<p>${esc(p)}</p>`).join('')}</div>` : '',
    t.beats?.length ? `<div class="runs"><h2>${words.runs}</h2><ol>${t.beats.map((b) => `<li>${esc(b)}</li>`).join('')}</ol></div>` : '',
    t.options?.length ? `<div class="ways"><h2>${t.options.every((o) => o.title) ? 'More angles' : words.ways}</h2><ul>${t.options.map((o) => (o.title ? `<li><b>${esc(o.title)}</b><span><i>${esc(o.name)}.</i> ${esc(o.text)}</span></li>` : `<li><b>${esc(o.name)}</b><span>${esc(o.text)}</span></li>`)).join('')}</ul></div>` : '',
  ].filter(Boolean);
  const more = blocks.length ? `<section class="more">
    ${blocks.join('\n    ')}
  </section>` : '';
  // A Short's page is its pitch: the words lead, and the Short it borrows from comes after them, small.
  if (t.layout === 'pitch') {
    const borrowed = t.pictures.map((p) => `<a class="shot" href="${esc(p.url)}" target="_blank" rel="noopener" title="${esc(p.title)}">${img(p, SLOT.strip, { alt: p.title })}<span class="cap">${esc(p.caption)}${p.short ? ' · Short' : ''}</span></a>`).join('');
    const pitch = `<article class="idea pitch ${partClass(g, part)}">
  <p class="crumb"><a class="back" href="${esc(back)}">&#8592; ${esc(g.name)}</a> <span class="pos">${place}</span> ${deepLink(t)}</p>
  <div class="say">
    <p class="kick">${t.flag ? `<span class="flag">${esc(t.flag)}</span>` : ''}${t.fresh ? `<span class="fresh">${esc(t.fresh)}</span>` : ''}${t.not_viewstats ? VS_TAG : ''}${esc([t.kicker, t.format, t.carried].filter(Boolean).join(' · '))}</p>
    <h1>${esc(t.title)}</h1>
    ${t.alt_titles.length ? `<p class="alts">Or: ${t.alt_titles.map((a) => `<span>${esc(a)}</span>`).join(' ')}</p>` : ''}
    ${t.facts.length ? `<ul class="facts">${t.facts.map((f) => `<li class="${esc(f.tone)}">${esc(f.text)}</li>`).join('')}</ul>` : ''}
    ${t.hook ? `<p><b>First second.</b> ${esc(t.hook)}</p>` : ''}
    ${climb}
    ${check}
    <p class="go">${fuller(t.href, t.why ? 'The in-depth card: more like it' : 'The in-depth card: where it comes from and more like it', 'btn')}</p>
  </div>
  ${more}
  ${t.pictures.length ? `<div class="from">
    <h2>Borrowed from</h2>
    ${t.number ? `<p class="big">${numberLine(t.number, { full: true })}</p>` : ''}
    <div class="shots n${Math.min(t.pictures.length, 3)}">${borrowed}</div>
    <p class="fine">Each picture opens its video. The Short itself is the pitch above, not these.</p>
  </div>` : ''}
  ${steps}
</article>`;
    return shell(model, { title: t.title, active: g.id, weeks, assets, full: t.href, body: pitch });
  }
  if (part.kind === 'games') return shell(model, { title: t.title, active: g.id, weeks, assets, full: t.href, body: gameBody(model, g, part, t, { back, place, steps, check }) });
  const body = `<article class="idea ${partClass(g, part)}">
  <p class="crumb"><a class="back" href="${esc(back)}">&#8592; ${esc(g.name)}</a> <span class="pos">${place}</span> ${deepLink(t)}</p>
  <div class="panel">
    <div class="shots n${Math.min(t.pictures.length, 3)}">${shots || '<div class="shot none"><b>No videos on it yet</b></div>'}${t.pictures.length ? `<p class="fine">${part.kind === 'games' ? 'Winning on it now. Each picture opens its video.' : 'Where the idea comes from. Each picture opens its video.'}</p>` : ''}</div>
    <div class="say">
      <p class="kick">${t.flag ? `<span class="flag">${esc(t.flag)}</span>` : ''}${t.fresh ? `<span class="fresh">${esc(t.fresh)}</span>` : ''}${t.not_viewstats ? VS_TAG : ''}${esc([t.topic || t.kicker, t.carried].filter(Boolean).join(' · '))}</p>
      <h1>${esc(t.title)}</h1>
      ${t.no_read ? `<p class="noread">${esc(t.no_read)}</p>` : ''}
      ${t.alt_titles.length ? `<p class="alts">Or: ${t.alt_titles.map((a) => `<span>${esc(a)}</span>`).join(' ')}</p>` : ''}
      ${t.number ? `<p class="big">${numberLine(t.number, { full: true })}</p>` : ''}
      ${rankLine(t) ? `<p class="ranked">${rankLine(t)}</p>` : ''}
      ${t.facts.length ? `<ul class="facts">${t.facts.map((f) => `<li class="${esc(f.tone)}">${esc(f.text)}</li>`).join('')}</ul>` : ''}
      ${t.pitch ? `<p><b>The game${t.game ? `: ${esc(t.game)}` : ''}.</b> ${esc(t.pitch)}</p>` : ''}
      ${t.contest ? `<p><b>The contest.</b> ${esc(t.contest)}</p>` : ''}
      ${climb}
      ${ours}
      ${t.when ? `<p><b>When.</b> ${esc(t.when)}</p>` : ''}
      ${check}
      <p class="go">${fuller(t.href, t.why ? 'The in-depth card: the numbers, backing and sources' : t.beats?.length ? 'The in-depth card: why now, backing and sources' : 'The in-depth card: beats, backing and sources', 'btn')}${t.game_href ? ` ${fuller(t.game_href, 'The case for it as a game')}` : ''}</p>
    </div>
  </div>
  ${more}
  ${steps}
</article>`;
  return shell(model, { title: t.title, active: g.id, weeks, assets, full: t.href, body });
}

/**
 * Every page of one week, as { path, html }. `path` is where it is served ("/week/<monday>/…");
 * the build writes each to "<path>index.html", and the newest week's first tab (homePath) again at "/".
 */
export function glancePages(model, { weeks = [], assets } = {}) {
  const pages = [{ path: weekPath(model.week), html: topPage(model, { weeks, assets }) }];
  for (const g of model.groups) {
    pages.push({ path: groupPath(model.week, g.id), html: groupPage(model, g, { weeks, assets }) });
    // Stepping from idea to idea stays inside a part, so "3 of 13" counts what the reader is looking through.
    for (const p of g.parts) {
      const ideas = p.tiles.filter((t) => t.kind === 'idea');
      ideas.forEach((t, k) => pages.push({ path: ideaPath(model.week, t), html: ideaPage(model, g, t, { prev: ideas[k - 1] || null, next: ideas[k + 1] || null, at: k + 1, of: ideas.length, weeks, assets }) }));
    }
  }
  return pages;
}

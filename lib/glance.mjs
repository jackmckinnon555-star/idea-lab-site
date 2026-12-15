// The Idea Lab's summary (once its own site, "at a glance"; since 4 Dec 2026 the version the one site
// opens on): the same weekly set, cut down to pictures, a title, one line and one number per idea.
// Everything here is read from a compiled set (sets/<week>.json): nothing is worked out and no
// figure is typed. The full card for every tile is one click away, on the full pages of the same
// site (called "the main site" in the notes below, from when they were another site).
import { times, views } from './compile.mjs';
import { shelfLabel, shelvesOf } from './shelves.mjs';
import { BUILD, LEVEL, reachFact, tieChips, tieSources, viralBlock, viralChips } from './render.mjs';
import { loopSteps } from './loop.mjs';
import { GRADE_NAME, STAYING_NAME } from './topics.mjs';
import { NOT_VIEWSTATS, SAFE_ID, detailOf, optionsOf, weekTitle } from './set.mjs';
import { carriedLabel, freshLabel } from './fresh.mjs';
import { chancePct, heldShelves } from './backed.mjs';

const GRADE_TONE = { strong: 'up', some: 'lean', unicorn: 'none', thin: 'flat' };
/** How many chips an idea's own page shows at most: the card is the summary, the idea's page is one step down, not the full card. */
export const MAX_FACTS = 4;
/** How many names a "left out" line spells out before it says "and N more". */
export const MAX_NAMES = 5;
/**
 * The sections that lead this site, in this order: their tabs come first, then Top picks, then the
 * rest (the owner, 2 Dec 2026: "SSundee is First, SSundee Plus is Second, and top picks are third").
 * This is this site's own order; the main site keeps its own.
 */
export const LEAD = ['ssundee', 'ssundee-plus'];
/**
 * All Out comes first. As on the main site, the main channel's tab opens on the games we could
 * build on All Out, and his videos on other people's games follow under this heading.
 */
export const OTHER = { name: 'Other games', title: "Videos on other people's games" };

/**
 * The first sentence of a paragraph: a tile's one line. A sentence ends only at a full stop followed by
 * a space and a capital letter, so a full stop inside a link's address, a figure ("1.02x") or a "!" in
 * a name ("Make The Logo! is...") does not end it.
 */
export function firstSentence(text) {
  const t = String(text ?? '').trim();
  const m = /^(.*?\.)(?=\s+[A-Z])/s.exec(t);
  return m ? m[1] : t;
}

/** A tile's one line from a longer paragraph: the first sentence, and the second too when the first is only a few words. */
export function opening(text, min = 60) {
  const t = String(text ?? '').trim();
  const one = firstSentence(t);
  if (one.length >= min || one.length === t.length) return one;
  return `${one} ${firstSentence(t.slice(one.length))}`.trim();
}

/** Does this idea's caution open on the flag that it is not from ViewStats (lib/set.mjs)? */
export const notViewstats = (idea) => typeof idea?.caution === 'string' && idea.caution.startsWith(NOT_VIEWSTATS);

/**
 * The one thing to check before recording, as the idea's page prints it: the first sentence, without an
 * aside that points at another part of the full card ("the backing below", "see the number"). A caution
 * that opens on the ViewStats flag gives its first sentence after the flag's own: the card's tag says the rest.
 */
export function checkFirst(caution) {
  let t = String(caution ?? '').trim();
  if (t.startsWith(NOT_VIEWSTATS)) t = t.slice(firstSentence(t).length).trim();
  return firstSentence(t).replace(/\s*\((?:[^()]*\b(?:above|below)\b[^()]*|see [^()]*)\)/gi, '');
}

/** A name without its trailing bracket: "Polar Bear 2026 (the animals from the future)" reads "Polar Bear 2026". */
export const shortName = (name) => String(name ?? '').replace(/\s*\([^)]*\)\s*$/, '').trim();

const ownChannel = (v) => /^ssundee/i.test(v.channel || '');
/** One picture: a video's thumbnail with the words that say whose it is and how it is doing. */
function picture(v) {
  const bits = [ownChannel(v) ? 'His own video' : (v.channel || '').trim(), v.views != null ? `${views(v.views)} views` : '', v.age_text || v.age || ''].filter(Boolean);
  return {
    id: v.video_id,
    url: v.url || `https://www.youtube.com/watch?v=${v.video_id}`,
    title: v.title || '',
    caption: bits.join(' · '),
    short: Boolean(v.short),
    multiple: v.multiple != null && v.multiple_by === 'viewstats' ? times(v.multiple) : '',
  };
}
/** The pictures an idea carries, best first, each video once: the thumbnails winning on its topic, else its lead and proof. */
function picturesOf(idea) {
  const seen = new Set();
  const out = [];
  const add = (v) => { if (v?.video_id && !seen.has(v.video_id)) { seen.add(v.video_id); out.push(picture(v)); } };
  const thumbs = idea.topic?.reading?.thumbs || [];
  for (const v of thumbs) add(v);
  if (!thumbs.length || !idea.topic?.grade) { add(idea.lead); for (const v of idea.proof || []) add(v); }
  return out;
}

/**
 * The one number on a tile. It is the same number the main site's card leads with, said in fewer
 * words: the range in brackets and the "posted N days ago" tail stay on the idea's page and the full card.
 */
function numberOf(idea, isTopic) {
  const b = isTopic ? (idea.latch_big || idea.video_big || idea.big) : idea.big;
  if (!b || b.value == null || b.value === '') return null;
  const full = String(b.label || '');
  // The topic's number is a lift against normal unless the lift could not be read: then it is the
  // topic's views in 30 days, or the first video's chance (lib/compile.mjs), and says so.
  const views30 = isTopic && b === idea.latch_big && /^views on it in 30 days/.test(full);
  const latch = isTopic && b === idea.latch_big && !views30 && !/^chance /.test(full);
  const label = latch ? "a video on it, against its channel's normal" : views30 ? 'views in 30 days' : shortName(full).replace(/, posted .*$/, '');
  // The topic tiles are ordered by how viral the topic is: above its channels' normal first, then about
  // normal, the bigger wave first in each. So the size of the wave is said beside the number.
  const r = latch ? idea.virality?.reach : null;
  const also = r?.views30 != null && r.videos30 ? `${views(r.views30)} views in 30 days` : '';
  return { value: String(b.value), label, full, tone: b.tone || 'plain', also };
}

/** Every short chip an idea could show, in reading order, each one wording the compiled set already carries. */
function factsOf(idea, section, isTopic) {
  const out = [];
  if (isTopic) {
    const t = idea.topic;
    // The same chips the main site's card shows, by the main site's own rules (lib/render.mjs).
    const reach = reachFact(idea.virality?.reach);
    if (reach) out.push(reach);
    out.push({ tone: GRADE_TONE[t.grade] || 'flat', text: `${GRADE_NAME[t.grade] || 'Not graded'}${t.why ? `: ${t.why}` : ''}` });
    if (idea.chance?.text && idea.virality) out.push({ tone: idea.chance.tone || 'flat', text: idea.chance.text });
    if (BUILD[idea.build?.size]) out.push({ tone: 'flat', text: BUILD[idea.build.size] });
    for (const word of STAYING_NAME[t.reading?.staying] || []) if (!(word === 'Rising now' && viralChips(idea.virality).length)) out.push({ tone: word === 'Rising now' ? 'up' : 'flat', text: word });
    if (t.date?.on) out.push({ tone: 'flat', text: `${t.date.what}` });
  } else if (section.kind === 'games') {
    for (const c of idea.case_chips || []) out.push({ tone: c.tone || 'flat', text: c.text });
    if (BUILD[idea.build?.size]) out.push({ tone: 'flat', text: BUILD[idea.build.size] });
  } else if (section.kind === 'shorts') {
    // How the Short's format runs against its channels' own normal Short (lib/format-read.mjs).
    const r = idea.format_read;
    if (r?.enough) out.push({ tone: r.chance_above >= 0.6 ? 'up' : r.chance_above <= 0.25 ? 'down' : 'flat', text: `${idea.format_label || 'Shorts like it'}: ${Number(r.lift).toFixed(2)}x their channels' normal Short (a ${chancePct(r.chance_above)} chance it beats it)` });
  } else {
    const chips = idea.evidence?.chips || [];
    if (LEVEL[idea.evidence?.level]) out.push({ tone: idea.evidence.level === 'against' ? 'down' : ['good', 'strong'].includes(idea.evidence.level) ? 'up' : 'flat', text: LEVEL[idea.evidence.level] });
    // A warning is never the chip that gets cut: anything pointing down comes before the rest.
    for (const c of [...chips.filter((c) => c.tone === 'down'), ...chips.filter((c) => c.tone !== 'down')]) out.push({ tone: c.tone || 'flat', text: c.text });
  }
  return out;
}

const pointsDown = (f) => f.tone === 'down';
/** The chips an idea's page shows: at most MAX_FACTS, in their order, and one that points down is never the one left out. */
function cut(all) {
  const down = all.filter(pointsDown).slice(0, MAX_FACTS);
  const rest = all.filter((f) => !pointsDown(f)).slice(0, MAX_FACTS - down.length);
  const kept = new Set([...down, ...rest]);
  return all.filter((f) => kept.has(f));
}

/** The steps of an idea where a number climbs (1, then 10, then 100): each one its count and its words, or it is not a step. */
function ladderOf(idea) {
  if (!Array.isArray(idea.ladder)) return [];
  return idea.ladder
    .filter((r) => r && r.n != null && String(r.n).trim() && typeof r.text === 'string' && r.text.trim())
    .map((r) => ({ n: String(r.n).trim(), text: r.text.trim() }));
}

/** A string field, trimmed, or '' when it is not a string. */
const str = (v) => (typeof v === 'string' ? v.trim() : '');

/**
 * What a game's own page holds behind its named sections (14 Dec 2026): the case, what brings players
 * back, the risks, what All Out already has, the proof from elsewhere and what the viral thing connects
 * to. The connections and the virality are worded by the full card's own rules (lib/render.mjs), so the
 * two versions say them the same way. Nothing for an idea that is not a game.
 */
function gameParts(idea) {
  const differs = new Map((idea.all_out_like || []).filter((l) => l?.id).map((l) => [l.id, str(l.differs)]));
  const t = idea.topic;
  const takes = (t?.alternatives || []).filter((a) => typeof a === 'string' && a.trim());
  return {
    is_game: true,
    loop: loopSteps(idea.loop).map((s) => ({ label: s.label, text: String(s.text).trim() })),
    case: str(idea.case),
    holds: str(idea.holds),
    risk: str(idea.risk),
    too_close: str(idea.too_close),
    owned: t?.owned_by ? { name: shortName(t.name), by: String(t.owned_by), takes } : takes.length ? { name: '', by: '', takes } : null,
    on_all_out: str(idea.on_all_out),
    like: (idea.game_case?.like || []).filter((g) => g?.name).map((g) => ({ name: g.name, why: str(g.why), plays_day: typeof g.plays_day === 'number' ? Math.round(g.plays_day) : null, differs: differs.get(g.id) || '' })),
    outside: (idea.outside || []).filter((o) => o && typeof o.text === 'string' && o.text.trim()).map((o) => ({ label: str(o.label), text: o.text.trim() })),
    build: str(idea.build?.text),
    build_size: BUILD[idea.build?.size] || '',
    ties_html: idea.connections ? tieChips(idea) : [],
    ties_from_html: idea.connections ? tieSources(idea) : '',
    viral_html: idea.virality?.lift && idea.virality.open ? viralBlock(idea.virality) : '',
  };
}
const NOT_A_GAME = { is_game: false, loop: [], case: '', holds: '', risk: '', too_close: '', owned: null, on_all_out: '', like: [], outside: [], build: '', build_size: '', ties_html: [], ties_from_html: '', viral_html: '' };

function ideaTile(idea, section, set, link) {
  const isGame = section.kind === 'games';
  // A Short is read as a pitch, in words: its card is the first second, the steps and the last shot,
  // not a borrowed thumbnail to work the idea out from.
  const isShort = section.kind === 'shorts';
  const ladder = ladderOf(idea);
  const isTopic = isGame && Boolean(idea.topic?.grade);
  const first = idea.priority === 'first';
  // A topic idea's full card sits on the main channel's page (where it leads); its case as a game is on the games tab.
  const lane = set.sections.find((s) => s.id === 'ssundee');
  const all = factsOf(idea, section, isTopic);
  return {
    id: idea.id,
    kind: 'idea',
    group: section.id,
    part: section.id,
    first,
    flag: first ? (isGame ? 'Build first' : isShort ? 'Make first' : 'Do first') : '',
    fresh: freshLabel(idea, set),
    carried: carriedLabel(idea),
    // On a lane tab, the shelf the idea sits on, as a small label: the tab itself is one ranked list (14 Dec 2026).
    shelf: shelfLabel(idea, section),
    kicker: isTopic ? shortName(idea.topic.name) : isGame ? (idea.tags?.[0] || 'All Out') : (idea.game || idea.tags?.[0] || ''),
    // 'pitch' marks a card drawn in words (a Short); every other card is its picture.
    layout: isShort ? 'pitch' : '',
    hook: isShort && typeof idea.hook === 'string' ? idea.hook.trim() : '',
    format: isShort && typeof idea.format === 'string' ? idea.format.trim() : '',
    topic: isTopic ? idea.topic.name : '',
    title: isGame ? (idea.video_title || idea.title) : idea.title,
    game: isGame ? idea.title : '',
    line: isGame ? opening(idea.pitch) : (idea.contest || ''),
    pitch: isGame ? (idea.pitch || '') : '',
    contest: idea.contest || '',
    // The climb and the shot it ends on are the idea's own page's: a card stays a picture, a title and a line.
    ladder,
    payoff: ladder.length && typeof idea.payoff === 'string' ? idea.payoff.trim() : '',
    number: numberOf(idea, isTopic),
    // Its place in its tab and its projection (lib/rank.mjs): on video ideas only.
    rank: typeof idea.rank?.label === 'string' ? idea.rank.label : '',
    projection: typeof idea.projection === 'string' ? idea.projection : '',
    pictures: picturesOf(idea),
    facts: cut(all),
    // What the set marks as pointing down is said on the tile itself, not only behind the click.
    warn: shortName(all.find(pointsDown)?.text || ''),
    // Two quiet marks: the idea is not from ViewStats (its caution opens on the flag), and it is shown
    // with no clear read on its channel yet (SSundee Plus, lib/backed.mjs).
    not_viewstats: notViewstats(idea),
    no_read: typeof idea.no_read === 'string' ? idea.no_read : '',
    thumbnail: idea.thumbnail || '',
    alt_titles: idea.alt_titles || [],
    when: idea.when && !/^play today$/i.test(idea.when) ? idea.when : '',
    caution: idea.caution ? checkFirst(idea.caution) : '',
    // What the idea's own page adds under its pictures: the argument for it (as written, links and all), the
    // video or the first session in a paragraph or two, how it runs step by step, and other ways to run it,
    // build it or shoot it. A Short's steps are the climb in its pitch, so it has none here.
    why: ((s) => (typeof s === 'string' ? s.trim() : ''))(isShort ? idea.from : idea.why_now),
    beats: isShort ? [] : (Array.isArray(idea.beats) ? idea.beats.filter((b) => typeof b === 'string' && b.trim()).map((b) => b.trim()) : []),
    detail: detailOf(idea),
    options: optionsOf(idea),
    href: isTopic && lane ? link(lane, `latch-${idea.id}`) : link(section, idea.id),
    game_href: isTopic ? link(section, idea.id) : '',
    // A game's further detail, for the named sections on its own page.
    ...(isGame ? gameParts(idea) : NOT_A_GAME),
  };
}

function pickTile(pick, section, link) {
  const v = pick.video;
  const s = pick.score;
  const against = !s ? '' : s.by === 'viewstats' ? "its channel's normal, per ViewStats" : /^his normal/.test(s.against || '') ? 'his normal at the time' : "its channel's recent normal";
  return {
    id: `v-${v.video_id}`,
    kind: 'pick',
    group: section.id,
    part: section.id,
    first: false,
    flag: '',
    fresh: '',
    kicker: pick.group || '',
    topic: '',
    title: v.title || '',
    game: '',
    line: pick.note || '',
    pitch: '',
    contest: '',
    ladder: [],
    payoff: '',
    number: s ? { value: times(s.multiple), label: against, full: s.against || against, tone: 'hot', also: '' } : v.views != null ? { value: views(v.views), label: 'views', full: 'views', tone: 'plain', also: '' } : null,
    pictures: [picture({ ...v, age: pick.age || v.age })],
    facts: [],
    warn: '',
    not_viewstats: false,
    no_read: '',
    thumbnail: '',
    alt_titles: [],
    when: '',
    caution: '',
    why: '',
    beats: [],
    detail: [],
    options: [],
    href: link(section, `v-${v.video_id}`),
    game_href: '',
    ...NOT_A_GAME,
  };
}

/** One muted line per list of things that are not on the page, names only: the reasons are on the main site. */
function notesOf(section) {
  const names = (rows) => [...new Set((rows || []).map((r) => shortName(r.trend)).filter(Boolean))];
  const isGames = section.kind === 'games';
  const lists = [
    [isGames ? 'Dropped, the wave has passed' : 'Dropped, the players have gone', names(section.dropped)],
    ['Left out, All Out already has the game', names(section.already)],
    ['Trending, but he has already posted it', names(section.already_posted)],
    ['Trends we left out', names(section.left_out)],
  ];
  return lists.filter(([, list]) => list.length).map(([label, list]) => ({ label, names: list.slice(0, MAX_NAMES), more: Math.max(0, list.length - MAX_NAMES) }));
}

// One short line under a heading. It does not explain the number: every card says what its own number is.
// `plain` is the line for a part with no first pick: it does not say first picks lead.
const HEADING = {
  games: { title: 'Build it on All Out, then play it', line: 'Games we could build around what is being watched right now. Build-first picks lead.', plain: 'Games we could build around what is being watched right now.' },
  lane: { title: '', line: 'First picks lead, then the ideas with the strongest backing.', plain: 'The ideas with the strongest backing lead.' },
  spotlight: { title: '', line: 'First picks lead, then the ideas with the strongest backing.', plain: 'The ideas with the strongest backing lead.' },
  gallery: { title: '', line: 'References, not ideas: thumbnails that did well, picked for what is in the picture.' },
  shorts: { title: '', line: 'Each one is written out as a pitch: the first second, what happens in order, and the last shot.' },
};

/**
 * The whole week as plain data: the first picks, then a group per tab with its tiles.
 * `main` is the address of the main site (no trailing slash), where every tile's full card lives.
 *
 * A group is one tab. It holds one or more parts, each a set section: a heading, its tiles, the
 * names left out and the way to that section on the main site. Every tab has one part except the
 * main channel's, which holds two when the week has games to build: the All Out games first, then
 * his videos on other people's games. That is the main site's own order for that page, and it
 * means an All Out idea is on one page of this site only (there is no separate All Out tab then).
 * A section may also name another section's tab (`tab`, with the name the two share in `tab_name`):
 * it is then a part of that tab, ahead of the tab's own ideas (the Ragdoll Shorts and the Ragdoll
 * videos are one tab, the Shorts first). A `tab` that names nothing shown is ignored, so no idea is lost.
 * A tile's `group` is the tab it is shown on (its address); its `part` is the section it came from.
 * A part's `own` is its section's own name, whatever the part is called on the tab.
 */
export function glanceModel(set, { main = '' } = {}) {
  const link = (section, anchor) => `${main}/week/${set.week}/${section.id}/${anchor ? `#${anchor}` : ''}`;
  // The two channels lead (LEAD), then the games we could build, then the other sections in the set's own order.
  const rest = set.sections.filter((s) => !LEAD.includes(s.id));
  const ordered = [...LEAD.map((id) => set.sections.find((s) => s.id === id)).filter(Boolean), ...rest.filter((s) => s.kind === 'games'), ...rest.filter((s) => s.kind !== 'games')];
  const sections = ordered.map((section) => {
    const h = HEADING[section.kind] || HEADING.lane;
    const ideas = section.kind === 'shorts' ? (section.shorts || []) : (section.ideas || []);
    // A long tab's ideas sit on shelves (lib/shelves.mjs): the tiles follow that order, so the page and "next" on an idea's page agree.
    const shelves = shelvesOf(section);
    const tiles = section.kind === 'gallery'
      ? (section.picks || []).map((p) => pickTile(p, section, link))
      : (shelves.length ? shelves.flatMap((s) => s.ideas) : [...ideas.filter((i) => i.priority === 'first'), ...ideas.filter((i) => i.priority !== 'first')]).map((i) => ideaTile(i, section, set, link));
    const c = section.kind === 'spotlight' ? section.overview?.countdown : null;
    // The ideas that did not clear the bar (lib/backed.mjs) sit in a fold at the foot of their tab. They
    // have no page of their own here: each opens its card in the in-depth version, where it is held too.
    const held = (section.held || []).map((i) => { const t = ideaTile(i, section, set, link); return { ...t, first: false, flag: '', href: t.game_href || t.href, why: typeof i.held_why === 'string' ? i.held_why : '' }; });
    return {
      held,
      // A long fold sits on the tab's own shelves (lib/backed.mjs).
      held_shelves: heldShelves(section),
      id: section.id,
      kind: section.kind,
      name: section.name,
      title: h.title || section.title || section.name,
      line: tiles.some((t) => t.first) || !h.plain ? h.line : h.plain,
      tab: typeof section.tab === 'string' ? section.tab : '',
      tab_name: typeof section.tab_name === 'string' ? section.tab_name.trim() : '',
      // A dated event is named in words, on its own group only. The running clock stays on the main site's tab.
      event: c?.when ? { when: c.when, label: c.label || '', source: c.source || '' } : null,
      lessons: section.kind === 'gallery' ? (section.takeaways || []).filter((t) => t.count != null).map((t) => ({ title: t.title, count: t.count, of: t.of })) : [],
      tiles,
      shelves: shelves.map((s) => ({ id: s.id, name: s.name, first: Boolean(s.first), ids: s.ideas.map((i) => i.id) })),
      notes: notesOf(section),
      href: link(section, ''),
    };
  }).filter((g) => g.tiles.length || g.held.length);
  const part = (g, over = {}) => ({ id: g.id, kind: g.kind, name: g.name, own: g.name, title: '', line: '', tiles: g.tiles, held: g.held || [], held_shelves: g.held_shelves || [], shelves: g.shelves || [], notes: g.notes, lessons: g.lessons, href: g.href, ...over });
  const lane = sections.find((g) => g.id === LEAD[0]);
  const games = lane ? sections.find((g) => g.kind === 'games') : null;
  // The tab a section asks to be shown on: another section that is shown, and is a tab of its own.
  const asksFor = (g) => (g.tab && g.tab !== g.id ? sections.find((x) => x.id === g.tab) : null);
  const hostOf = (g) => { const h = g === games ? null : asksFor(g); return h && h !== games && !asksFor(h) ? h : null; };
  const groups = sections.filter((g) => g !== games && !hostOf(g)).map((g) => {
    const guests = sections.filter((x) => hostOf(x) === g);
    // All Out first: the games lead the main channel's tab, and their pages are addressed under it.
    const ahead = [...(g === lane && games ? [games] : []), ...guests];
    if (!ahead.length) return { ...g, parts: [part(g)] };
    const parts = [
      ...ahead.map((x) => part(x, { title: x.title, line: x.line, tiles: x.tiles.map((t) => ({ ...t, group: g.id })) })),
      g === lane && games ? part(g, { name: OTHER.name, title: OTHER.title, line: g.line }) : part(g, { title: g.title, line: g.line }),
    ];
    return { ...g, name: guests.find((x) => x.tab_name)?.tab_name || g.name, tiles: parts.flatMap((p) => p.tiles), parts };
  });
  const tiles = groups.flatMap((g) => g.tiles);
  // The top picks, All Out first here too: the games to build lead, wherever their tab sits, then the rest in the tabs' order.
  const firstIn = (test) => groups.flatMap((g) => g.parts.filter(test).flatMap((p) => p.tiles.filter((t) => t.first)));
  return {
    week: set.week,
    title: weekTitle(set.week),
    main,
    groups,
    // How many of the groups are leading sections: their tabs sit before Top picks.
    lead: groups.filter((g) => LEAD.includes(g.id)).length,
    first: [...firstIn((p) => p.kind === 'games'), ...firstIn((p) => p.kind !== 'games')],
    order: tiles.map((t) => t.id),
  };
}

// ---- where each page lives --------------------------------------------------------------------
// The summary is part of the Idea Lab site (since 4 Dec 2026): a few plain pages a week under
// /summary, and its front page is the site's front page too. The full pages keep the root. Each week
// has its top picks, one page per section (the tabs) and one page per idea.
/** Where the summary lives on the site. Every address of a summary page starts here. */
export const BASE = '/summary';
/** The week's top picks. */
export const weekPath = (week) => `${BASE}/week/${week}/`;
/** One section of a week: a tab. */
export const groupPath = (week, groupId) => `${BASE}/week/${week}/${groupId}/`;
/** One idea's own page. A thumbnail reference has none: its tile opens the video itself. */
export const ideaPath = (week, t) => `${BASE}/week/${week}/${t.group}/${t.id}/`;
/** Where a week opens: its first tab. That is its first leading section, or its top picks in a week that has none. */
export const homePath = (model) => (model.lead ? groupPath(model.week, model.groups[0].id) : weekPath(model.week));
/**
 * The summary page that stands for a section of the full site: its own tab, or the tab its ideas are
 * shown on (the All Out games sit on the main channel's), or the week's top picks for a section the
 * summary does not show.
 */
export function summaryOf(model, sectionId) {
  const g = model.groups.find((x) => x.id === sectionId) || model.groups.find((x) => x.parts.some((p) => p.id === sectionId));
  return g ? groupPath(model.week, g.id) : weekPath(model.week);
}
/**
 * A section shown on another section's tab has no page of its own. It had one while it was a tab, so
 * its address (and its ideas' addresses under it) is sent on to the tab its ideas are on now.
 */
export const movedPaths = (model) => model.groups.flatMap((g) => g.parts.filter((p) => p.id !== g.id).map((p) => ({ from: groupPath(model.week, p.id), to: groupPath(model.week, g.id) })));

/**
 * Ids this site cannot use: a section's or an idea's id is a folder in its address and an anchor on
 * its section's page, so it must be plain (letters, digits, dot, dash, underscore) and used once in
 * the week. There must be none.
 */
export function unusableIds(model) {
  const bad = new Set();
  const check = (ids) => {
    const seen = new Set();
    // Two ids that differ only by capitals are one folder on Windows, so they count as one.
    for (const id of ids.map(String)) { const key = id.toLowerCase(); if (!SAFE_ID.test(id) || seen.has(key)) bad.add(id); seen.add(key); }
  };
  check(model.groups.map((g) => g.id));
  check(model.groups.flatMap((g) => g.tiles.map((t) => t.id)));
  return [...bad];
}

/**
 * Every link the pages print into the main site, as a page there and an anchor on it, so the build
 * can check each one still lands on a card. `who` is the idea's id, or the section's name.
 * (A thumbnail reference opens its video, not the main site, so it is not listed.)
 */
/**
 * The same check as a list of sentences for the weekly check (tools/week.mjs), so an id the build
 * would refuse is named before the set is written, not after.
 */
export function addressProblems(set) {
  return unusableIds(glanceModel(set, { main: '' })).map((id) => `"${id}" cannot be an address: a section's or an idea's id is a folder in its page's address, so it must be plain letters, digits, dots and dashes, start with a letter or a digit, and be used once in the week (two ids that differ only by capitals count as one)`);
}

export function mainLinks(model) {
  const out = [];
  const add = (who, href) => {
    if (!href) return;
    const [path, anchor = ''] = href.slice(model.main.length).split('#');
    out.push({ who, path, anchor });
  };
  // The top picks' switch goes to the week's own front page in the full version.
  add('Top picks', `${model.main}/week/${model.week}/`);
  for (const g of model.groups) {
    for (const p of g.parts) add(p.id === g.id ? g.name : p.name, p.href);
    for (const t of g.tiles) if (t.kind === 'idea') { add(t.id, t.href); add(t.id, t.game_href); }
  }
  return out;
}

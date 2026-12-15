// The shape of a weekly set and the checks every set must pass before it is published.
//
// A set is one JSON file, sets/<monday>.json. It holds sections: the two standing lanes
// (SSundee, SSundee Plus) and any one-off spotlight (a major release that gets its own tab
// for that week only). Nothing here reads the network; the checks compare a set against
// the numbers ledger (lib/ledger.mjs) and the earlier sets.

import { bannedTheme, contestProblem, ideaTheme, storyShape } from './themes.mjs';
import { listedShelves } from './shelves.mjs';
import { BAR_FROM, heldWhy, isBacked } from './backed.mjs';
import { countdownProblems } from './countdown.mjs';
import { loopProblems } from './loop.mjs';
import { ladderProblems, MIN_RUNGS } from './shorts.mjs';
import { showcaseProblems } from './showcase.mjs';
import { KINDS as TOPIC_KINDS, SOURCES as TOPIC_SOURCES } from './topics.mjs';

export const LANES = {
  ssundee: { name: 'SSundee', needsFamily: true },
  'ssundee-plus': { name: 'SSundee Plus', needsFamily: false },
};

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const URL = /^https?:\/\/\S+$/;
const LINK = /\[[^\]]+\]\((https?:\/\/[^)\s]+)\)/g;
/** An id is a folder in a page's address and an anchor on a page: plain letters, digits, dot, dash, underscore. */
export const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const unsafeId = (id) => `${id}: an id is part of the idea's address, so it is plain letters, digits, dots, dashes and underscores`;

/** Monday (UTC) of the week a day falls in, as YYYY-MM-DD. */
export function mondayOf(day) {
  const d = new Date(`${day}T00:00:00Z`);
  const shift = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - shift);
  return d.toISOString().slice(0, 10);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "30 Nov 2026" */
export function prettyDay(day) {
  const [y, m, d] = day.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
export const weekTitle = (week) => `Week of ${prettyDay(week)}`;

/** Lower-case words of a title, for comparing ideas across weeks. */
export function titleWords(title) {
  const stop = new Set(['the', 'a', 'an', 'in', 'of', 'to', 'and', 'but', 'we', 'i', 'my', 'our', 'is', 'on', 'for', 'with', 'vs']);
  return new Set(String(title).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((w) => w && !stop.has(w)));
}
/** Share of the smaller title's words that also appear in the other (0 to 1). */
export function titleOverlap(a, b) {
  const A = titleWords(a);
  const B = titleWords(b);
  if (!A.size || !B.size) return 0;
  let same = 0;
  for (const w of A) if (B.has(w)) same += 1;
  return same / Math.min(A.size, B.size);
}

function checkVideo(v, where, ledger, problems) {
  if (!v || typeof v !== 'object') return problems.push(`${where}: missing video`);
  for (const k of ['video_id', 'title', 'channel', 'source', 'read_at']) if (!v[k]) problems.push(`${where}: video has no ${k}`);
  if (v.source && !URL.test(v.source)) problems.push(`${where}: source is not a link`);
  if (v.read_at && !ISO_DAY.test(v.read_at)) problems.push(`${where}: read_at must be YYYY-MM-DD`);
  if (typeof v.views !== 'number' || !(v.views > 0)) problems.push(`${where}: views must be a number`);
  if (v.multiple != null) {
    if (typeof v.multiple !== 'number') problems.push(`${where}: multiple must be a number or null`);
    if (!['viewstats', 'own_count'].includes(v.multiple_by)) problems.push(`${where}: a multiple must say who worked it out (viewstats or own_count)`);
  }
  if (!ledger || !v.video_id) return;
  const known = ledger.get(v.video_id);
  if (!known) return problems.push(`${where}: video ${v.video_id} is not in the collected data, so its numbers cannot be checked`);
  if (!known.some((k) => k.views === v.views)) {
    problems.push(`${where}: views ${v.views} for ${v.video_id} do not match the collected data (${known.map((k) => k.views).join(', ')})`);
  }
  if (v.multiple != null && !known.some((k) => k.multiple === v.multiple)) {
    problems.push(`${where}: multiple ${v.multiple} for ${v.video_id} does not match the collected data (${known.map((k) => k.multiple).join(', ')})`);
  }
}

function checkLinkedText(text, where, problems, { needLink = false } = {}) {
  if (typeof text !== 'string' || !text.trim()) return problems.push(`${where}: missing`);
  const links = [...text.matchAll(LINK)];
  if (needLink && /\d/.test(text) && links.length === 0) problems.push(`${where}: has a number but no link to where it was read`);
}

/** What an idea says when it is opened: the video from start to finish, as short paragraphs of plain words. */
export const detailOf = (idea) => (Array.isArray(idea?.detail) ? idea.detail.filter((p) => typeof p === 'string' && p.trim()).map((p) => p.trim()) : []);
/**
 * Other ways to run an idea, each a name and a line, so the idea is a starting point and not one script.
 * On a video idea each one is an angle on it and carries a `title`: the video it would be (the owner,
 * 7 Dec 2026). A title that is not words is left out.
 */
export const optionsOf = (idea) => (Array.isArray(idea?.options)
  ? idea.options.filter((o) => o && typeof o.name === 'string' && o.name.trim() && typeof o.text === 'string' && o.text.trim()).map((o) => ({ name: o.name.trim(), ...(typeof o.title === 'string' && o.title.trim() ? { title: o.title.trim() } : {}), text: o.text.trim() }))
  : []);
// Nothing in the detail or the options is filled in or linked by the code, so they hold no token, no link
// and no typed view count or multiple: figures belong in why_now, where each one is read from collected data.
const NOT_PLAIN = /\{[a-z]+:[^}\s]+\}|\[[^\]]+\]\([^)]*\)|https?:\/\/|\b\d+(?:\.\d+)?x\b|\b\d[\d,.]*\s*(?:k|m|b|thousand|million|billion)?\s*views\b/i;

// What an opened idea's blocks are called, and what the check asks for, in the words of what the idea is:
// a video to record, a game to build, or a Short to shoot. `why` heads the argument for it.
const MORE = {
  video: { why: 'Why now', runs: 'How the session runs', ways: 'Other ways to run it', detail: 'how the video goes from the first minute to the last', options: 'other ways to run it' },
  games: { why: 'Why now', runs: 'How a round plays', ways: 'Other ways to build it', detail: 'how a first session plays, from joining to the last round', options: 'other ways to build it' },
  shorts: { why: 'Where it comes from', runs: '', ways: 'Other ways to shoot it', detail: 'how the Short is shot and cut, from the first second to the last', options: 'other ways to shoot it' },
};
export const moreWords = (kind) => MORE[kind] || MORE.video;

/** The detail and the options of one idea: asked for on every idea (owner, 4 Dec 2026), and held to their shape wherever they are given. */
function checkMore(idea, where, problems, { required, kind }) {
  const words = moreWords(kind);
  if (idea.detail == null) { if (required) problems.push(`${where}: no "detail" (${words.detail}, in one to three short paragraphs)`); }
  else if (!Array.isArray(idea.detail) || idea.detail.length < 1 || idea.detail.length > 3 || detailOf(idea).length !== idea.detail.length) problems.push(`${where}: "detail" is one to three short paragraphs, each a line of plain words`);
  if (idea.options == null) { if (required) problems.push(`${where}: no "options" (two to six ${words.options}, each a name and a text, so the idea is open-ended)`); }
  else if (!Array.isArray(idea.options) || idea.options.length < 2 || idea.options.length > 6 || optionsOf(idea).length !== idea.options.length) problems.push(`${where}: "options" is two to six other ways to run it, each with a name and a text`);
  else {
    const seen = new Set();
    for (const o of optionsOf(idea)) { const k = o.name.toLowerCase(); if (seen.has(k)) problems.push(`${where}: option "${o.name}" is there twice`); seen.add(k); }
    // A video idea's options are its angles, shown on the card: each names the video it would be.
    // A game's are ways to build it and a Short's ways to shoot it, which are not videos of their own.
    const bare = optionsOf(idea).filter((o) => !o.title).length;
    if (required && kind !== 'games' && kind !== 'shorts' && bare) problems.push(`${where}: ${bare} of its options ${bare === 1 ? 'has' : 'have'} no "title" (on a video idea each way to run it is an angle, shown on the card under the title of the video it would be)`);
    const flat = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const titles = new Set();
    for (const o of optionsOf(idea).filter((q) => q.title)) {
      const k = flat(o.title);
      if (k === flat(idea.title)) problems.push(`${where}: an angle repeats the idea's own title ("${o.title}")`);
      else if (titles.has(k)) problems.push(`${where}: two angles share the title "${o.title}"`);
      titles.add(k);
    }
  }
  if ([...detailOf(idea), ...optionsOf(idea).flatMap((o) => [o.name, o.title || '', o.text])].some((t) => NOT_PLAIN.test(t))) problems.push(`${where}: "detail" and "options" are plain words: no {tokens}, links or typed view counts and multiples (a figure belongs in why_now, where the code fills it)`);
}

function checkIdea(idea, section, ledger, problems) {
  const where = `${section.id} / ${idea.id || idea.title || 'idea'}`;
  for (const k of ['id', 'title', 'game', 'thumbnail']) if (!idea[k] || typeof idea[k] !== 'string') problems.push(`${where}: no ${k}`);
  if (!['first', 'more'].includes(idea.priority)) problems.push(`${where}: priority must be first or more`);
  // House rule: no idea is built on hell, demons, devils or the occult (lib/themes.mjs).
  const theme = ideaTheme(idea);
  if (theme) problems.push(`${where}: uses a theme we do not build on (${theme})`);
  // House rule: no idea is a story or a roleplay; every idea is a contest that says how it is won.
  const story = storyShape(idea);
  if (story) problems.push(`${where}: shaped as a story or a roleplay (${story}). Every idea is a contest: rewrite it as one or drop it`);
  const contest = contestProblem(idea);
  if (contest) problems.push(`${where}: ${contest}`);
  if (!Array.isArray(idea.tags) || idea.tags.length === 0) problems.push(`${where}: needs at least one tag (the format)`);
  if (!Array.isArray(idea.beats) || idea.beats.length < 3) problems.push(`${where}: needs at least three beats`);
  // Opened, an idea says more: the video (or, for a game to build, a first session) in a paragraph or two,
  // and other ways to run it or build it (owner, 4 Dec 2026).
  checkMore(idea, where, problems, { required: true, kind: section.kind });
  checkLinkedText(idea.why_now, `${where} why_now`, problems, { needLink: true });
  // The evidence is worked out by lib/compile.mjs from the fitted models; a set without it was not compiled.
  if (!idea.trend || typeof idea.trend !== 'object') problems.push(`${where}: no trend test (give the idea a trend_match and compile it)`);
  if (LANES[section.id]?.needsFamily && !idea.model) problems.push(`${where}: no channel-model estimate (give the idea attrs and compile it)`);
  if (!idea.evidence || !idea.evidence.level) problems.push(`${where}: no evidence level`);
  // The backing: what the idea is made of, tested on his channel and on other channels.
  if (!Array.isArray(idea.backing) || idea.backing.length === 0) problems.push(`${where}: no backing (give the idea "own" and "hooks" so its ingredients can be tested, and compile it)`);
  else if (!idea.backing[0].topic) problems.push(`${where}: no "own" (the pattern that finds his videos and other channels' videos of this game or format)`);
  if (!Array.isArray(idea.search) || idea.search.length === 0) problems.push(`${where}: no "search" (the YouTube questions that find who is posting this topic)`);
  // Clear reads only (owner, 7 Dec 2026): a first pick is something we put forward, so it clears the bar (lib/backed.mjs).
  if (idea.priority === 'first' && section.kind !== 'games' && !isBacked(idea, section)) problems.push(`${where}: marked to do first, but it has no clear read (${heldWhy(idea, section)}). It would sit in "Not backed yet": move it to "more", or replace it`);
  // A game that has lost its players is not an idea at all (owner, 2 Dec 2026): it comes out of the set,
  // however well his old videos on it did, and is named in the section's "dropped" list with the reading.
  const shareLeft = idea.popularity?.rule_share ?? idea.popularity?.share;
  const left = shareLeft != null ? `${Math.max(1, Math.round(shareLeft * 100))}% of its players or audience is left` : 'most of its players or audience is gone';
  if (idea.popularity?.faded) problems.push(`${where}: the game has faded (${left}). Take the idea out of the set and name it in the section's "dropped" list`);
  // Between releases (a linked date still to come): it stays in, but a bet on a date is never a first pick.
  else if (idea.priority === 'first' && idea.popularity?.ahead) problems.push(`${where}: marked to do first, but its topic is between releases (${left}; the next one is ${idea.popularity.ahead.days} days off). Move it to "more"`);
  // A game that has lost more than half is never a "do first". A game we could build is judged on All Out, not on the trend.
  else if (idea.priority === 'first' && idea.popularity?.cooling) problems.push(section.kind === 'games'
    ? `${where}: marked to build first, but the wave is cooling (${left}) and a game takes time to build. Move it to "more"`
    : `${where}: marked to do first, but the game is cooling (${left}). Move it to "more"`);
  if (!idea.big || !idea.big.value || !idea.big.label) problems.push(`${where}: no big number`);
  if (section.kind === 'spotlight' && !idea.when) problems.push(`${where}: a spotlight idea must say when it can be played (when)`);
  if (section.kind === 'games') {
    // A game idea is something to build, not something to play today. It needs the pitch and what is already on All Out.
    for (const k of ['pitch', 'video_title']) if (!idea[k] || typeof idea[k] !== 'string') problems.push(`${where}: a game idea needs a ${k}`);
    // How it plays comes before what it is about: the loop in three lines, with an action at its centre.
    for (const p of loopProblems(idea.loop)) problems.push(`${where}: ${p}`);
    if (!idea.build?.text || !['small', 'medium', 'large'].includes(idea.build?.size)) problems.push(`${where}: a game idea needs "build" (a size of small, medium or large, and what it takes)`);
    else checkLinkedText(idea.build.text, `${where} build`, problems, { needLink: true });
    // A game built around something viral says what the viral thing is. It is one of many options to
    // pick from, so the full case for it as a game is only asked of the ones marked to build first.
    const t = idea.topic;
    if (t) {
      if (!t.name || typeof t.name !== 'string') problems.push(`${where}: a topic needs a name (the viral thing itself)`);
      if (!TOPIC_KINDS.includes(t.kind)) problems.push(`${where}: topic kind must be one of ${TOPIC_KINDS.join(', ')}`);
      if (!TOPIC_SOURCES.includes(t.source)) problems.push(`${where}: topic source must be one of ${TOPIC_SOURCES.join(', ')}`);
      if (t.owned_by && !(Array.isArray(t.alternatives) && t.alternatives.length)) problems.push(`${where}: "${t.name}" is owned by ${t.owned_by}, so the idea needs "alternatives" (original takes we could build)`);
      for (const [n, s] of (t.seen || []).entries()) if (!s?.text || !URL.test(s.source || '')) problems.push(`${where}: topic sighting ${n + 1} needs text and a link`);
      if (t.date && (!ISO_DAY.test(t.date.on || '') || !t.date.what || !URL.test(t.date.source || ''))) problems.push(`${where}: a topic date needs "on" (YYYY-MM-DD), "what" and a source link`);
      if (!t.grade) problems.push(`${where}: no topic reading (compile it)`);
      else if (t.grade === 'thin' && !(t.reading?.videos > 0)) problems.push(`${where}: nothing shows "${t.name}" is being watched: no videos were found and no sighting is linked. Add a "seen" with its source, or drop it`);
      if (idea.added && !ISO_DAY.test(idea.added)) problems.push(`${where}: added must be YYYY-MM-DD`);
    }
    const full = !t || idea.priority === 'first';
    if (full || idea.on_all_out) checkLinkedText(idea.on_all_out, `${where} on_all_out`, problems, { needLink: true });
    // The case for it as a game, which is not the case for a video: why it works, what brings players
    // back, what it takes to build, the biggest risk, and proof from outside All Out with its sources.
    for (const k of ['case', 'holds', 'risk']) if (full || idea[k]) checkLinkedText(idea[k], `${where} ${k}`, problems, { needLink: true });
    if (full && (!Array.isArray(idea.outside) || idea.outside.length < 2)) problems.push(`${where}: a game idea ${t ? 'marked to build first ' : ''}needs at least two "outside" proofs (what the same idea has done elsewhere)`);
    for (const [n, o] of (idea.outside || []).entries()) { checkLinkedText(o.text, `${where} outside ${n + 1}`, problems); if (typeof o.text === 'string' && ![...o.text.matchAll(LINK)].length) problems.push(`${where} outside ${n + 1}: no link to where it was read`); }
    if (!idea.game_case?.level) problems.push(`${where}: no game case (compile it with a saved All Out game list)`);
    // A game All Out already has is not built again: by the time ours shipped it would be late.
    for (const g of idea.game_case?.exists || []) {
      const plays = g.plays_day != null ? ` (${Math.round(g.plays_day).toLocaleString('en-US')} plays a day)` : '';
      if (g.same) problems.push(`${where}: marked as the same game as All Out's "${g.name}"${plays}. Take the idea out and name it in the section's "already" list`);
      else if (!g.differs) problems.push(`${where}: All Out already has "${g.name}"${plays}, found by the name of this idea's viral thing. Take the idea out and name it in the section's "already" list, or give that game a "differs" line in all_out_like saying how ours is a different game`);
    }
    if (idea.priority === 'first' && idea.game_case?.level === 'small') problems.push(`${where}: marked to build first, but the like games on All Out have stayed small. Move it to "more" or drop it`);
  } else if (idea.ready_to_play !== true) problems.push(`${where}: every idea must be playable today (ready_to_play: true)`);
  if (LANES[section.id]?.needsFamily && idea.family_friendly !== true) problems.push(`${where}: main-channel ideas must be family-friendly (family_friendly: true)`);
  // A topic nobody has posted yet has no lead video to show; every other idea names one.
  if (idea.lead || !(section.kind === 'games' && idea.topic)) checkVideo(idea.lead, `${where} lead`, ledger, problems);
  for (const [n, v] of (idea.proof || []).entries()) checkVideo(v, `${where} proof ${n + 1}`, ledger, problems);
}

const SECTION_ID = /^[a-z0-9-]+$/;
/** Sections that changed their id inside a week, as [{ from, to }], so the old address can be sent on. */
export function movedSections(set) {
  return (set?.sections || []).flatMap((s) => (Array.isArray(s.was) ? s.was : []).filter((w) => typeof w === 'string' && SECTION_ID.test(w) && w !== s.id).map((w) => ({ from: w, to: s.id })));
}

/**
 * Check a set. Returns a list of problems; empty means it may be published.
 * @param set      the draft
 * @param opts.ledger     Map(video_id -> [{views, multiple, source}]) of collected numbers
 * @param opts.earlier    earlier published sets, for the no-repeat rule
 * @param opts.posted     [{title, channel}] videos already on his channels
 */
export function checkSet(set, { ledger = null, earlier = [], posted = [] } = {}) {
  const problems = [];
  if (!set || typeof set !== 'object') return ['not a set'];
  if (!ISO_DAY.test(set.week || '')) problems.push('week must be YYYY-MM-DD');
  else if (mondayOf(set.week) !== set.week) problems.push(`week ${set.week} is not a Monday`);
  if (!set.created_at) problems.push('no created_at');
  if (typeof set.summary !== 'string' || !set.summary.trim()) problems.push('no summary');
  if (!Array.isArray(set.sections) || set.sections.length === 0) return [...problems, 'no sections'];

  const ids = new Set();
  const sectionIds = set.sections.map((s) => s.id);
  for (const lane of Object.keys(LANES)) if (!sectionIds.includes(lane)) problems.push(`the ${LANES[lane].name} lane is missing`);

  for (const section of set.sections) {
    if (!section.id || !SECTION_ID.test(section.id)) { problems.push('a section has no id'); continue; }
    if (!['lane', 'spotlight', 'games', 'gallery', 'shorts'].includes(section.kind)) problems.push(`${section.id}: kind must be lane, spotlight, games, gallery or shorts`);
    for (const k of ['name', 'title', 'intro']) if (!section[k]) problems.push(`${section.id}: no ${k}`);
    // A section that was renamed inside the week says what it was called, so its old address is sent on.
    if (section.was != null) {
      if (!Array.isArray(section.was) || section.was.some((w) => typeof w !== 'string' || !SECTION_ID.test(w))) problems.push(`${section.id}: "was" lists the section's earlier ids (plain ids, in a list)`);
      else for (const w of section.was) if (sectionIds.includes(w)) problems.push(`${section.id}: "was" names ${w}, which is a section this week`);
    }
    // A section may be shown on another section's tab in the summary (the Ragdoll Shorts on the Ragdoll videos' tab).
    if (section.tab != null) {
      const host = set.sections.find((s) => s.id === section.tab);
      if (typeof section.tab !== 'string' || !host || host === section || host.tab != null || host.kind === 'games' || section.kind === 'games') problems.push(`${section.id}: its tab (${section.tab}) is not another section of this week with a tab of its own`);
    }
    if (section.showcase && section.kind !== 'spotlight') problems.push(`${section.id}: only a spotlight can be a showcase`);
    if (section.kind === 'gallery') { checkGallery(section, ledger, problems); continue; }
    if (section.kind === 'shorts') { checkShorts(section, ledger, problems, ids, set.week); continue; }
    if (!Array.isArray(section.ideas) || section.ideas.length === 0) { problems.push(`${section.id}: no ideas`); continue; }
    // A tab where nothing clears the bar puts nothing forward, so it needs no first pick.
    // A cooling game is never a first pick, so a tab whose backed ideas are all on cooling games needs none.
    if (section.ideas.some((i) => isBacked(i, section) && !i.popularity?.cooling) && !section.ideas.some((i) => i.priority === 'first')) problems.push(`${section.id}: nothing is marked to do first`);

    // A long tab's ideas sit on shelves (lib/shelves.mjs). A section that lists its shelves holds every idea to one of them.
    const shelfList = listedShelves(section);
    if (section.shelves != null && (!shelfList || shelfList.length < 2 || shelfList.some((n) => !n) || new Set(shelfList.map((n) => n.toLowerCase())).size !== shelfList.length)) problems.push(`${section.id}: "shelves" is two or more different names, in the order they are shown`);
    const formats = new Map();
    for (const idea of section.ideas) {
      checkIdea(idea, section, ledger, problems);
      if (shelfList) {
        const own = typeof idea.shelf === 'string' ? idea.shelf.trim() : '';
        if (!own) problems.push(`${section.id} / ${idea.id || idea.title || 'idea'}: no "shelf" (the section lists its shelves, so every idea names the one it sits on: ${shelfList.join(', ')})`);
        else if (!shelfList.includes(own)) problems.push(`${section.id} / ${idea.id || idea.title || 'idea'}: its shelf "${own}" is not one of the section's shelves (${shelfList.join(', ')})`);
      }
      if (idea.id) {
        if (ids.has(idea.id)) problems.push(`${idea.id}: used twice`);
        if (!SAFE_ID.test(String(idea.id))) problems.push(unsafeId(idea.id));
        ids.add(idea.id);
      }
      // Variety: no two ideas in a section may be the same format on a different game.
      const format = (idea.format || '').toLowerCase();
      if (!format) problems.push(`${section.id} / ${idea.id}: no format`);
      else if (formats.has(format)) problems.push(`${section.id}: "${idea.title}" and "${formats.get(format)}" are the same format (${format})`);
      else formats.set(format, idea.title);
      // No repeats of earlier weeks. The one exception (owner, 7 Dec 2026): an idea that still holds
      // may be carried over, with the same id and marked with the Monday it first appeared.
      const carried = idea.carried;
      if (carried != null) {
        const from = earlier.find((old) => old.week === carried);
        if (!ISO_DAY.test(String(carried)) || mondayOf(carried) !== carried) problems.push(`${idea.id}: carried must be the Monday (YYYY-MM-DD) of the week the idea first appeared`);
        else if (!(carried < set.week)) problems.push(`${idea.id}: carried names ${carried}, which is not an earlier week`);
        else if (!from || !(from.sections || []).some((s) => (s.ideas || []).some((o) => o.id === idea.id))) problems.push(`${idea.id}: carried from ${carried}, but that week's set has no idea with that id`);
      }
      for (const old of earlier) for (const s of old.sections || []) for (const o of s.ideas || []) {
        if (old.week === set.week) continue;
        if (carried && o.id === idea.id) continue;
        if (o.lead?.video_id && o.lead.video_id === idea.lead?.video_id) problems.push(`${idea.id}: built on the same video as "${o.title}" (${old.week})`);
        else if (titleOverlap(o.title, idea.title) >= 0.8) problems.push(`${idea.id}: too close to "${o.title}" (${old.week})`);
      }
      // No repeats of what he has posted.
      for (const p of posted) if (titleOverlap(p.title, idea.title) >= 0.8) problems.push(`${idea.id}: too close to "${p.title}", already on ${p.channel}`);
    }

    for (const [n, row] of (section.already_posted || []).entries()) {
      if (!row.trend || !row.video?.title || !URL.test(row.video?.source || '')) problems.push(`${section.id}: already-posted row ${n + 1} needs a trend, a video title and a link`);
    }
    if (section.kind === 'spotlight') checkOverview(section, problems);
    if (section.kind === 'spotlight' && section.showcase) problems.push(...showcaseProblems(section));
  }
  return problems;
}

/** A gallery: reference videos for a thumbnail. Every pick is a collected video with a note on what to take from it. */
function checkGallery(section, ledger, problems) {
  if (!Array.isArray(section.search) || section.search.length === 0) problems.push(`${section.id}: a gallery needs its "search" questions, so the picks can be traced`);
  if (!Array.isArray(section.picks) || section.picks.length < 6) problems.push(`${section.id}: a gallery needs at least six picks`);
  for (const [n, p] of (section.picks || []).entries()) {
    const where = `${section.id} pick ${n + 1}`;
    checkVideo(p.video, where, ledger, problems);
    if (!p.note || typeof p.note !== 'string') problems.push(`${where}: no note (what to take from this thumbnail)`);
    if (!p.group) problems.push(`${where}: no group`);
  }
  if (!Array.isArray(section.takeaways) || section.takeaways.length < 3) problems.push(`${section.id}: a gallery needs at least three takeaways`);
  for (const t of section.takeaways || []) if (!t.title || !t.text) problems.push(`${section.id}: a takeaway needs a title and text`);
}

/**
 * A Shorts section: ideas for Shorts in one format, where a count grows from rung to rung. Each idea
 * is its ladder, the first second, the last shot and the Short it borrows from. No estimate is made:
 * the channel models are fitted on long videos, so a card's one number is a fact, the views on its lead.
 */
function checkShorts(section, ledger, problems, ids = new Set(), week = '') {
  const list = section.shorts;
  if (!Array.isArray(list) || list.length === 0) return problems.push(`${section.id}: no Shorts ideas (shorts)`);
  // From the week the bar began, a Short is put first only when its format reads above its channels' normal Short.
  const bar = String(week) >= BAR_FROM;
  if ((!bar || list.some((i) => isBacked(i, section))) && !list.some((i) => i.priority === 'first')) problems.push(`${section.id}: nothing is marked to make first`);
  if (bar) for (const i of list) if (i.priority === 'first' && !isBacked(i, section)) problems.push(`${section.id} / ${i.id}: marked to make first, but it has no clear read (${heldWhy(i, section)}). It would sit in "Not backed yet": move it to "more", or replace it`);
  const f = section.format;
  if (!f?.name || !Array.isArray(f.steps) || f.steps.length < MIN_RUNGS) problems.push(`${section.id}: a Shorts section says how its format runs (format: a name and at least ${MIN_RUNGS} steps)`);
  for (const [n, st] of (f?.steps || []).entries()) if (!st?.n || !st?.text) problems.push(`${section.id}: format step ${n + 1} needs a count (n) and what happens (text)`);
  for (const [n, note] of (f?.notes || []).entries()) {
    if (!note.title || !note.text) problems.push(`${section.id}: format note ${n + 1} needs a title and text`);
    if (!URL.test(note.source || '')) problems.push(`${section.id}: format note "${note.title}" has no source link`);
  }
  const formats = new Map();
  for (const idea of list) {
    const where = `${section.id} / ${idea.id || idea.title || 'idea'}`;
    for (const k of ['id', 'title', 'hook']) if (!idea[k] || typeof idea[k] !== 'string') problems.push(`${where}: no ${k}`);
    if (!['first', 'more'].includes(idea.priority)) problems.push(`${where}: priority must be first or more`);
    if (idea.id) {
      if (ids.has(idea.id)) problems.push(`${idea.id}: used twice`);
      if (!SAFE_ID.test(String(idea.id))) problems.push(unsafeId(idea.id));
      ids.add(idea.id);
    }
    if (!Array.isArray(idea.tags) || idea.tags.length === 0) problems.push(`${where}: needs at least one tag (what grows: the count, the size, the height)`);
    const format = (idea.format || '').toLowerCase();
    if (!format) problems.push(`${where}: no format`);
    else if (formats.has(format)) problems.push(`${section.id}: "${idea.title}" and "${formats.get(format)}" are the same format (${format})`);
    else formats.set(format, idea.title);
    for (const p of ladderProblems(idea)) problems.push(`${where}: ${p}`);
    // Opened, a Short says more too: how it is shot and cut, and other ways to shoot it. Both are read for the theme rule.
    checkMore(idea, where, problems, { required: true, kind: 'shorts' });
    for (const t of [idea.title, idea.hook, idea.payoff, ...(idea.alt_titles || []), ...(idea.ladder || []).map((r) => r?.text), ...detailOf(idea), ...optionsOf(idea).flatMap((o) => [o.name, o.title, o.text])]) { const theme = bannedTheme(t); if (theme) { problems.push(`${where}: uses a theme we do not build on (${theme})`); break; } }
    checkLinkedText(idea.from, `${where} from`, problems, { needLink: true });
    if (idea.family_friendly !== true) problems.push(`${where}: every Shorts idea must be family-friendly (family_friendly: true)`);
    if (!idea.big || !idea.big.value || !idea.big.label) problems.push(`${where}: no big number (compile it)`);
    checkVideo(idea.lead, `${where} lead`, ledger, problems);
    for (const [n, v] of (idea.proof || []).entries()) checkVideo(v, `${where} proof ${n + 1}`, ledger, problems);
  }
  // Where the format is working: each angle is counted from saved lists, never typed.
  for (const [n, r] of (section.angles?.rows || []).entries()) {
    if (!r.label || !r.match) { problems.push(`${section.id}: angle ${n + 1} needs a label and a title pattern`); continue; }
    try { new RegExp(r.match, 'i'); } catch { problems.push(`${section.id}: angle "${r.label}" has a pattern that is not a valid expression`); }
    if (!Array.isArray(r.asked) || r.asked.length === 0) problems.push(`${section.id}: angle "${r.label}" has no saved Shorts list behind it (run: node tools/pull-shorts.mjs)`);
    else if (!(r.listed > 0)) problems.push(`${section.id}: angle "${r.label}" matches none of the listed Shorts. Fix its pattern or drop the row`);
  }
  for (const [n, p] of (section.refs || []).entries()) {
    const where = `${section.id} reference ${n + 1}`;
    checkVideo(p.video, where, ledger, problems);
    if (!p.note || typeof p.note !== 'string') problems.push(`${where}: no note (what to take from it)`);
    if (!p.group) problems.push(`${where}: no group`);
  }
}

export function checkOverview(section, problems) {
  const o = section.overview;
  if (!o) return problems.push(`${section.id}: a spotlight needs an overview`);
  if (!o.what) problems.push(`${section.id}: overview has no "what"`);
  // A dated event may carry a live countdown: the exact moment, the time in words, and where it was read.
  if (o.countdown) for (const p of countdownProblems(o.countdown)) problems.push(`${section.id}: ${p}`);
  for (const [n, f] of (o.facts || []).entries()) {
    if (!f.label || !f.value) problems.push(`${section.id}: fact ${n + 1} needs a label and a value`);
    if (!URL.test(f.source || '')) problems.push(`${section.id}: fact "${f.label}" has no source link`);
  }
  if (!Array.isArray(o.whats_new) || o.whats_new.length === 0) problems.push(`${section.id}: overview lists nothing new`);
  for (const [n, w] of (o.whats_new || []).entries()) {
    if (!w.title || !w.text) problems.push(`${section.id}: new item ${n + 1} needs a title and text`);
    if (!URL.test(w.source || '')) problems.push(`${section.id}: new item "${w.title}" has no source link`);
    if (typeof w.confirmed !== 'boolean') problems.push(`${section.id}: new item "${w.title}" must say whether it is confirmed`);
  }
  // Optional parts of a deeper overview. Each row is linked, and says whether it is confirmed where that matters.
  for (const [n, t] of (o.timeline || []).entries()) {
    if (!t.when || !t.what) problems.push(`${section.id}: timeline row ${n + 1} needs a "when" and a "what"`);
    if (!URL.test(t.source || '')) problems.push(`${section.id}: timeline row ${n + 1} has no source link`);
    if (typeof t.confirmed !== 'boolean') problems.push(`${section.id}: timeline row ${n + 1} must say whether it is confirmed`);
  }
  for (const [n, l] of (o.lessons || []).entries()) {
    if (!l.title || !l.text) problems.push(`${section.id}: lesson ${n + 1} needs a title and text`);
    if (!URL.test(l.source || '')) problems.push(`${section.id}: lesson "${l.title}" has no source link`);
  }
  if (o.posting) {
    if (!Array.isArray(o.posting.rows) || !o.posting.rows.length) problems.push(`${section.id}: "posting" lists no angles`);
    for (const [n, r] of (o.posting.rows || []).entries()) {
      if (!r.label || !r.search || !r.match) { problems.push(`${section.id}: posting row ${n + 1} needs a label, the search asked and a title pattern`); continue; }
      try { new RegExp(r.match, 'i'); } catch { problems.push(`${section.id}: posting row "${r.label}" has a pattern that is not a valid expression`); }
    }
  }
}

// ViewStats first (owner, 14 Dec 2026). An idea in a lane or the games section that cites fewer than two
// different ViewStats outliers ({m:ID} on a sweep video) says so: its caution starts with exactly this.
// One that cites two or more may still carry it when the writer judges its outliers off the idea's own
// game or too old: the code cannot tell. Read on the draft, where the {m:ID} tokens are still there.
export const NOT_VIEWSTATS = 'Not aligned with evidence from ViewStats: ';
const M_TOKEN = /\{m:([\w-]{11})\}/g;
const isSweep = (rows) => (rows || []).some((r) => r.from === 'outliers' && r.multiple != null);

// GTA (owner, 14 Dec 2026): the SSundee channel does not do GTA 6, and GTA on SSundee Plus is "notorious
// for slopping", so a GTA idea is allowed there only when it is truly special: at most one a week, citing
// three or more ViewStats outliers and not resting on other evidence. Refused everywhere else.
const GTA = /\bgta\b|grand theft auto/i;
const GTA_PLUS_MIN = 3;
export function gtaProblems(draft, ledger = new Map()) {
  const problems = [];
  for (const section of draft?.sections || []) {
    let onPlus = 0;
    for (const idea of [...(section.ideas || []), ...(section.shorts || [])]) {
      const where = [idea.title, idea.video_title, idea.game, idea.topic?.name, idea.format, ...(Array.isArray(idea.tags) ? idea.tags : [idea.tags]), idea.history?.key].filter((x) => typeof x === 'string');
      if (!where.some((x) => GTA.test(x))) continue;
      const at = `${section.id} / ${idea.id}: GTA`;
      if (section.id !== 'ssundee-plus') { problems.push(`${at} is never an idea here: SSundee does not do GTA`); continue; }
      onPlus++;
      if (onPlus > 1) { problems.push(`${at}: at most one GTA idea a week on SSundee Plus`); continue; }
      const texts = [idea.why_now, idea.case, ...(idea.outside || []).map((o) => o?.text)].filter((x) => typeof x === 'string');
      const n = new Set(texts.flatMap((x) => [...x.matchAll(/\{m:([\w-]{11})\}/g)].map((m) => m[1])).filter((id) => (ledger.get(id) || []).some((r) => r.from === 'outliers' && r.multiple != null))).size;
      if (n < GTA_PLUS_MIN || (idea.caution || '').startsWith(NOT_VIEWSTATS)) problems.push(`${at} has to be truly special on SSundee Plus: three or more ViewStats outliers and no "Not aligned" flag (it cites ${n})`);
    }
  }
  return problems;
}

export function viewstatsProblems(draft, ledger) {
  const problems = [];
  for (const section of draft?.sections || []) {
    if (!['lane', 'games'].includes(section.kind)) continue;
    for (const idea of section.ideas || []) {
      const texts = [idea.why_now, idea.case, ...(idea.outside || []).map((o) => o?.text)].filter((t) => typeof t === 'string');
      const n = new Set(texts.flatMap((t) => [...t.matchAll(M_TOKEN)].map((m) => m[1])).filter((id) => isSweep(ledger.get(id)))).size;
      const flagged = typeof idea.caution === 'string' && idea.caution.startsWith(NOT_VIEWSTATS);
      const where = `${section.id} / ${idea.id}: cites ${n} ViewStats outlier${n === 1 ? '' : 's'} ({m:ID} on a sweep video in why_now, case or outside)`;
      if (n < 2 && !flagged) problems.push(`${where}, so its caution must start with "${NOT_VIEWSTATS}" and say what it rests on instead`);
    }
  }
  return problems;
}

// Twenty ideas in each standing section (owner, 14 Dec 2026). A warning, not a problem: a run whose
// sources are exhausted may still publish, and the check says how far short each section is.
export const SECTION_TARGET = 20;
export function shortSections(set) {
  return (set?.sections || []).filter((s) => LANES[s.id] || s.kind === 'games').map((s) => [s.id, (s.ideas || []).length])
    .filter(([, n]) => n < SECTION_TARGET).map(([id, n]) => `${id}: ${n} idea${n === 1 ? '' : 's'}, short of ${SECTION_TARGET}`);
}

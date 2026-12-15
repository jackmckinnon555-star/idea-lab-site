// Turn a hand-written draft (sets/drafts/<week>.json) into a finished set (sets/<week>.json).
//
// A draft names videos by id only and never carries a figure. Compiling looks every id up in the
// numbers ledger, fills in views, multiples and links, and works out each idea's evidence from the
// fitted models. So a published number is always one that was collected, and a score is always one
// the code produced.
import { byConfidence, byPickThenConfidence } from './rank.mjs';
import { evidenceFor, fitEstimate, ideaEstimate, ingredientTests, marketCarries, outlierStrength, plusEstimate, titleModelFor, trendLift } from './score.mjs';
import { median } from './stats.mjs';
import { MOVING, ageRange, isoDay, popularityContext, popularityFor, uploadDays } from './popularity.mjs';
import { thumbStudy } from './thumbs.mjs';
import { GRADE_RANK, aheadOf, gradeTopic, topicReading } from './topics.mjs';
import { bannedTheme } from './themes.mjs';
import { connectionsFor } from './connections.mjs';
import { LEVEL_TONE, byVirality, viralityFor } from './virality.mjs';
import { MAX_PER_GAME, isPlatform } from './sequence.mjs';
import { angleRow } from './shorts.mjs';
import { formatRead, latestTabs, searchFound } from './format-read.mjs';

// A channel's recent normal is only set against videos about this young (13 months).
const NORMAL_HOLDS_DAYS = 400;
// A kind of game counts as proven on All Out when a like game is at least this old and still this busy.
export const PROVEN_DAYS = 28;
export const PROVEN_PLAYS = 1000;
const CASE_RANK = { proven: 0, open: 1, small: 2 };
const BUILD_RANK = { small: 0, medium: 1, large: 2 };
const watch = (id) => `https://www.youtube.com/watch?v=${id}`;
/**
 * An All Out game's name as we print it. Makers decorate names: a leading emoji, an update tag in
 * capitals ("[UPD 4]", "(UPD SOON)", "[TRADE]") and sometimes a bracket the name limit cut off before
 * it closed. Those come off; a leading "+" and a bracket that is part of the name ("(Not) a Tycoon") stay.
 */
export function aoName(name) {
  let s = String(name ?? '').replace(/^[^\p{L}\p{N}(\[+]+/u, '');
  for (let m; (m = /^[(\[]([^)\]]{0,24})[)\]]\s*/.exec(s)) && !/\p{Ll}/u.test(m[1]) && s.length > m[0].length;) s = s.slice(m[0].length).replace(/^[^\p{L}\p{N}(\[+]+/u, '');
  const cut = s.replace(/\s*[(\[][^)\]]*$/, '');
  return (cut || s).trim();
}
export const thumb = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
export function views(n) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2).replace(/\.?0+$/, '')}B`;
  if (n >= 1e7) return `${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2).replace(/\.?0+$/, '')}M`;
  if (n >= 1e3) return `${Math.round(n / 1e3)}K`;
  return String(n);
}
export const times = (x) => `${Number(x).toFixed(x >= 10 ? 0 : x >= 3 ? 1 : 2).replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1')}x`;

export function compileSet(draft, { ledger, model, pulls = [], thumbs = null, radar = null }) {
  const problems = [];
  const ref = (id, where) => {
    const rows = ledger.get(id);
    if (!rows) { problems.push(`${where}: video ${id} is not in the collected data`); return null; }
    const byNewest = [...rows].sort((a, b) => (a.read_at < b.read_at ? 1 : -1));
    const r = byNewest.find((x) => x.multiple != null) || byNewest[0];
    const out = { video_id: id, title: r.title, channel: r.channel, views: r.views, multiple: r.multiple ?? null, multiple_by: r.multiple != null ? (r.multiple_by || 'viewstats') : null, subs: r.subs ?? null, published: r.published ?? null, age: r.age ?? null, source: r.source && /^https?:/.test(r.source) ? r.source : watch(id), url: watch(id), read_at: r.read_at, from: r.from };
    if (out.multiple_by === 'viewstats' && out.subs) out.strength = outlierStrength(model, out.subs, out.multiple);
    return out;
  };
  // What the saved pulls say about a video's length: a Short's own page (tools/pull-shorts.mjs), a
  // search's `shorts` list (its results of about a minute or less: tools/pull-search.mjs keeps them
  // apart), or the length a search result listed. A longer Short among a search's ordinary results
  // carries no flag, only its length, which lib/showcase.mjs reads. A ledger row's address cannot say
  // any of it: the newest row is often a search listing. Read by a showcase, whose ideas must borrow
  // from full-length videos.
  const lengths = new Map();
  const noteLength = (id, short, sec) => { if (!id) return; const was = lengths.get(id) || {}; lengths.set(id, { short: Boolean(was.short || short), duration_sec: was.duration_sec || sec || null }); };
  for (const p of pulls) {
    if (p.file === 'shorts.json') for (const v of p.videos || []) noteLength(v.video_id, true, v.duration_sec);
    for (const srch of p.searches || []) {
      for (const v of srch.results || []) noteLength(v.video_id, false, v.duration_sec);
      for (const v of srch.shorts || []) noteLength(v.video_id, true, v.duration_sec);
    }
  }
  const withLength = (v) => { const k = v && lengths.get(v.video_id); return k ? { ...v, ...(k.short ? { short: true } : {}), ...(k.duration_sec ? { duration_sec: k.duration_sec } : {}) } : v; };
  // What is on All Out: the newest saved copy of its public game list (tools/pull-allout.mjs).
  const allOut = pulls.filter((p) => p.file === 'allout-games.json').at(-1) || null;
  const aoGames = new Map((allOut?.games || []).map((g) => [g.id, g]));
  const robloxCharts = pulls.filter((p) => p.file === 'roblox-charts.json').at(-1) || null;
  const count = (n) => Number(n).toLocaleString('en-US');
  // Outside facts: figures read from other people's pages during research, each saved with its link. Newest read wins.
  const facts = new Map();
  for (const p of pulls.filter((q) => q.file === 'facts.json')) for (const [id, f] of Object.entries(p.facts || {})) {
    if (!f?.text || !/^https?:\/\/\S+$/.test(f.source || '')) { problems.push(`facts.json (${p.day}): "${id}" needs a text and a source link`); continue; }
    facts.set(id, { ...f, read_at: f.read_at || p.read_at || p.day });
  }
  // Shorts opened for an exact read (tools/pull-shorts.mjs): {s:ID} is how long one runs.
  const shortReads = new Map();
  for (const p of pulls.filter((q) => q.file === 'shorts.json')) for (const v of p.videos || []) shortReads.set(v.video_id, v);
  // Popularity readings of the ideas compiled so far, so a later section can quote one ({pop:idea-id}).
  const popById = new Map();
  // His own back catalogue: an older upload of his has no collected multiple, but the catalogue model
  // knows what it did against his normal at the time it went up. The sentence around it says so.
  const hisOwn = new Map((model.catalogRows || []).filter((r) => Number.isFinite(r.resid)).map((r) => [r.id, r]));
  const fill = (text, where) => String(text ?? '').replace(/\{(v|m):([\w-]{11})\}/g, (_, kind, id) => {
    const v = ref(id, where);
    if (!v) return '?';
    if (kind === 'm' && v.multiple == null && hisOwn.has(id)) return `[${times(Math.exp(hisOwn.get(id).resid))}](${v.url})`;
    if (kind === 'm' && v.multiple == null) { problems.push(`${where}: {m:${id}} but that video has no collected multiple`); return '?'; }
    return kind === 'v' ? `[${views(v.views)} views](${v.url})` : `[${times(v.multiple)}](${v.url})`;
  }).replace(/\{ao:(all|top|minutes|[0-9a-f]{24})\}/g, (_, id) => {
    // {ao:<game id>}: an All Out game with how many are in it and its plays so far. {ao:all}: the whole platform.
    // {ao:minutes}: how long a play lasts in the middle game, from the collector's samples.
    if (!allOut) { problems.push(`${where}: {ao:${id}} but no All Out game list is saved (run: node tools/pull-allout.mjs)`); return '?'; }
    if (id === 'all') return `[${count(allOut.games.length)} public games with ${count(allOut.playing_total)} players in them](${allOut.source})`;
    if (id === 'minutes') { if (allOut.market?.minutes_median == null) { problems.push(`${where}: {ao:minutes} but the saved All Out list has no minutes per play`); return '?'; } return `[${allOut.market.minutes_median} minutes in the middle game](${allOut.source})`; }
    const g = id === 'top' ? allOut.games[0] : aoGames.get(id);
    if (!g) { problems.push(`${where}: {ao:${id}} is not a public All Out game in the saved list`); return '?'; }
    // Plays in the last day say more than the head count at one moment, which is often 0 for a small game.
    const busy = g.plays_24h != null ? `${count(g.plays_24h)} plays in the last day, ${views(g.plays)} so far` : `${count(g.playing)} in game, ${views(g.plays)} plays so far`;
    return `${aoName(g.name)} ([${busy}](${allOut.source}))`;
  }).replace(/\{pop:([a-z0-9-]+)\}/g, (_, id) => {
    const p = popById.get(id);
    if (!p?.text) { problems.push(`${where}: {pop:${id}} but that idea has no popularity reading (it must sit in an earlier section)`); return '?'; }
    return p.source ? `[${p.text}](${p.source})` : p.text;
  }).replace(/\{f:([a-z0-9-]+)\}/g, (_, id) => {
    // {f:<id>}: a figure or finding read from an outside source, saved with its link (data/pulls/<day>/facts.json).
    const f = facts.get(id);
    if (!f) { problems.push(`${where}: {f:${id}} is not a saved outside fact (add it to data/pulls/<day>/facts.json with its source link)`); return '?'; }
    return `[${f.text}](${f.source})`;
  }).replace(/\{s:([\w-]{11})\}/g, (_, id) => {
    // {s:<video id>}: the length of a Short that was opened for an exact read.
    const v = shortReads.get(id);
    if (!v?.duration_sec) { problems.push(`${where}: {s:${id}} but that Short has no saved length (run: node tools/pull-shorts.mjs <file> --ids ${id})`); return '?'; }
    return `[${v.duration_sec} seconds](${v.source})`;
  });
  const trendFor = (pattern, label) => {
    if (!pattern) return { enough: false, n: 0, channels: 0, label: label || null, pattern: null };
    const longOnly = trendLift(model, pattern, { kind: 'long' });
    if (longOnly.enough) {
      const all = trendLift(model, pattern, { kind: null });
      return { ...longOnly, label, with_shorts: all.enough && all.n > longOnly.n ? { lift: all.lift, lo: all.lo, hi: all.hi, p: all.p, n: all.n, channels: all.channels } : null };
    }
    const all = trendLift(model, pattern, { kind: null });
    return { ...(all.enough ? all : longOnly), label };
  };
  // Is an SSundee Plus group's record this idea's own game (a series he runs there, such as Sky
  // Factory or GTA 6), or other games of the same kind (the mixed party and co-op group)? A group is
  // one game when the fit says so (or, for older fits, when it is not the catch-all), and the
  // idea's game names it.
  const compact = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  const plusSameGame = (idea, h) => {
    if (h?.kind !== 'plus' || !h.group) return false;
    const one = h.one_game ?? !/party|co-?op/i.test(h.group);
    return Boolean(one && compact(h.group) && compact(`${idea.game || ''} ${idea.own?.label || ''}`).includes(compact(h.group)));
  };
  const historyFor = (h, where) => {
    if (!h) return null;
    if (h.kind === 'fortnite') {
      const f = model.fortnite?.formats.find((x) => x.key === h.key);
      if (!f) { problems.push(`${where}: no Fortnite format "${h.key}" in the model`); return null; }
      return { kind: 'fortnite', label: f.label, multiplier: f.multiplier, lo: f.lo, hi: f.hi, n: f.n, basis: `his ${model.fortnite.n} Fortnite videos, against other Fortnite videos from the same era` };
    }
    if (h.kind === 'plus') {
      const g = model.plus?.groups.find((x) => x.group === h.key);
      if (!g) { problems.push(`${where}: no SSundee Plus group "${h.key}" in the model`); return null; }
      return { kind: 'plus', group: g.group, one_game: g.one_game ?? null, label: `${g.group} on SSundee Plus`, multiplier: g.against_rest_age_adjusted, p: g.p_age_adjusted, n: g.n, mean: g.mean ?? null, se: g.se ?? null, basis: `${model.plus.n} SSundee Plus videos, age allowed for; a small sample` };
    }
    problems.push(`${where}: unknown history kind "${h.kind}"`);
    return null;
  };

  // Every ingredient the set's ideas name gets its own column in the title model, so each is judged
  // against his whole back catalogue with everything else in the title allowed for.
  const ingredientsOf = (idea) => [idea.own ? { ...idea.own, topic: true } : null, ...(idea.hooks || []).map((h) => ({ ...h, topic: false }))].filter((p) => p && p.match);
  const tm = titleModelFor(model, (draft.sections || []).flatMap((s) => (s.ideas || []).flatMap(ingredientsOf)));
  const slim = (t) => (t ? { n: t.n, channels: t.channels ?? null, n_recent: t.n_recent ?? null, enough: Boolean(t.enough), ...(t.enough ? { lift: t.lift, lo: t.lo, hi: t.hi, p: t.p, share_above: t.share_above ?? null, examples: (t.top || t.newest || []).filter((x) => !bannedTheme(x?.title)).slice(0, 3) } : {}) } : null);
  const pop = popularityContext(model, pulls);
  // Every saved search for a question, whatever its date filter (the newest read of each): a topic idea reads them all.
  const searchesFor = new Map();
  for (const p of pulls.filter((x) => x.file === 'searches.json' || x.file === 'topics.json')) for (const s of p.searches || []) {
    if (!searchesFor.has(s.query)) searchesFor.set(s.query, new Map());
    searchesFor.get(s.query).set(s.filter || 'year', { ...s, read_at: s.read_at || p.read_at });
  }
  const wikiPull = pulls.filter((x) => x.file === 'wiki.json').at(-1) || null;
  const topicFor = (idea, ownQueries) => {
    // The topic's own questions and pattern when it names them; otherwise the idea's.
    const questions = [...new Set([...(idea.topic.search || []).map((q) => String(q).trim().toLowerCase()), ...ownQueries])];
    const asked = questions.flatMap((q) => [...(searchesFor.get(q)?.values() || [])]);
    const reading = topicReading(asked.flatMap((s) => [...(s.results || []), ...(s.shorts || [])]), { match: idea.topic.match || idea.own?.match || null, hide: (title) => Boolean(bannedTheme(title)) });
    // Wikipedia page views for the topic's article, when it names one and the pull has it (tools/pull-wiki.mjs).
    const article = idea.topic.wiki ? String(idea.topic.wiki).trim().replace(/ /g, '_') : null;
    const w = article ? wikiPull?.articles?.find((a) => a.article === article) : null;
    if (w) reading.wiki = { article: w.article, last7: w.last7, prev7: w.prev7, last30: w.last30, prev30: w.prev30, ratio7: w.ratio7, ratio30: w.ratio30, peak: w.peak, url: w.url, source: w.source, read_at: w.read_at };
    const g = gradeTopic(reading, idea.topic);
    return {
      ...idea.topic, alternatives: idea.topic.alternatives || [], seen: idea.topic.seen || [],
      reading: { ...reading, thumbs: reading.thumbs.map((t) => ({ ...t, url: `https://www.youtube.com/watch?v=${t.video_id}` })) },
      grade: g.grade, why: g.why,
      asked: asked.map((s) => ({ query: s.query, filter: s.filter || 'year', label: s.filter_label || null, url: s.url, read_at: s.read_at, shorts_kept: Array.isArray(s.shorts) })),
    };
  };
  const pct = (share) => (share < 0.01 ? 'under 1%' : `${Math.round(share * 100)}%`);
  // One chip for the popularity check: what is left of the game's players and of the views on new videos about it.
  const popularityChip = (p) => {
    // A topic with a linked date still to come: say what is coming and when, then how far down it is.
    // The date itself, not "in N days": the page is built once and read for a week.
    if (p.ahead) {
      const on = new Date(`${p.ahead.on}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
      const bits = [`${p.ahead.what || 'its next release'} on ${on}`];
      if (p.rule_share != null) bits.push(`views on new videos at ${pct(p.rule_share)} of their best months this year`);
      return { kind: 'popularity', tone: 'flat', text: `Between releases: ${bits.join(', ')}`, phrase: bits.join(' and '), detail: null };
    }
    // When the game is further down on its own best than on the months he posted in, that is the reading to show.
    if (p.fall?.share != null && (p.share == null || p.fall.share < p.share)) {
      const bits = [];
      if (p.fall.players) bits.push(`players at ${pct(p.fall.players.share)} of its ${p.fall.players.baseline === 'best-month' ? 'best month' : 'highest day'}`);
      if (p.fall.audience) bits.push(p.fall.audience.share >= 1 ? 'views on new videos at their best this year' : `views on new videos at ${pct(p.fall.audience.share)} of their best months this year`);
      const word = p.faded ? 'Faded' : p.past_peak ? 'Past its peak, still big' : p.cooling ? 'Cooling' : 'Holding up';
      return { kind: 'popularity', tone: p.faded || p.past_peak ? 'down' : p.cooling ? 'flat' : 'up', text: `${word}: ${bits.join(', ')}`, phrase: bits.join(' and '), detail: null };
    }
    const parts = [];
    if (p.players?.enough) parts.push(`players at ${pct(p.players.share)}`);
    if (p.audience?.enough) parts.push(`views on new videos at ${pct(p.audience.share)}`);
    if (!parts.length) return null;
    const basis = [p.players, p.audience].find((x) => x?.enough)?.basis;
    const against = basis === 'his-window' ? `when he posted it (${p.his.label})` : 'its best months this year';
    const level = Math.min(...[p.players, p.audience].filter((x) => x?.enough).map((x) => x.share));
    const word = p.faded ? 'Faded' : p.cooling ? 'Cooling' : level >= 1.25 && basis === 'his-window' ? 'Growing' : level >= 0.9 ? 'Holding up' : 'Steady';
    const tone = p.faded ? 'down' : level >= 0.9 && !p.cooling ? 'up' : 'flat';
    // Set against its own best months, "more than 100%" only means the newest months are the best ones.
    if (basis !== 'his-window' && level >= 1) return { kind: 'popularity', tone, text: 'Holding up: its newest months are its best this year', phrase: 'its newest months are its best this year', detail: null };
    return { kind: 'popularity', tone, text: `${word}: ${parts.join(', ')} of ${against}`, phrase: `${parts.join(' and ')} of ${against}`, detail: null };
  };

  // The direction over the last 30 days, always stated beside the level (owner, 2 Dec 2026).
  const directionChip = (p) => {
    const d = p.direction || {};
    const say = (change, what, over) => {
      const n = `${Math.round(Math.abs(change) * 100)}%`;
      if (change <= -MOVING) return { kind: 'direction', tone: 'down', text: `Falling: ${what} down ${n} ${over}`, detail: null, source: d.source || null };
      if (change >= 1) return { kind: 'direction', tone: 'up', text: `Rising: ${what} at ${(1 + change).toFixed(1)} times the level ${over.replace(/^(in|on) /, 'of ')}`, detail: null, source: d.source || null };
      if (change >= MOVING) return { kind: 'direction', tone: 'up', text: `Rising: ${what} up ${n} ${over}`, detail: null, source: d.source || null };
      return { kind: 'direction', tone: 'flat', text: `Steady: ${what} about level ${over}`, detail: null, source: d.source || null };
    };
    if (d.players != null) return say(d.players, 'players', 'in 30 days');
    if (d.audience != null) return say(d.audience, 'views on new videos', 'on the month before');
    return { kind: 'direction', tone: 'flat', text: 'Direction not known yet: we have too few readings', detail: null, source: null };
  };

  // The case for a game as a game: the nearest things already on All Out, with how each is doing,
  // and one label read off them. The rule is ours, not fitted: "proven" needs a like game that has
  // been public for at least four weeks and still gets PROVEN_PLAYS plays a day.
  const gameCase = (idea, where) => {
    if (!allOut) { problems.push(`${where}: no All Out game list is saved (run: node tools/pull-allout.mjs)`); return null; }
    const today = Date.parse(allOut.sample_at);
    const like = (idea.all_out_like || []).map((row, n) => {
      const g = aoGames.get(row.id);
      if (!g) { problems.push(`${where} all_out_like ${n + 1}: ${row.id} is not a public All Out game in the saved list`); return null; }
      const days = g.public_since ? Math.round((today - Date.parse(`${g.public_since}T00:00:00Z`)) / 86400e3) : null;
      return { id: g.id, name: aoName(g.name), why: row.why || null, plays_day: g.plays_day, plays: g.plays, playing: g.playing, minutes_per_play: g.minutes_per_play, like_pct: g.like_pct, public_since: g.public_since, days_public: days, week1_plays: g.week1_plays, held: g.held, recommended: g.recommended };
    }).filter(Boolean).sort((a, b) => (b.plays_day ?? 0) - (a.plays_day ?? 0));
    const nearest = like[0] || null;
    const settled = like.filter((g) => (g.days_public ?? 0) >= PROVEN_DAYS && (g.plays_day ?? 0) >= PROVEN_PLAYS);
    const level = !like.length ? 'open' : settled.length ? 'proven' : 'small';
    // Where the nearest game stands among every public game, by plays a day.
    const ranked = allOut.games.filter((g) => g.plays_day != null).sort((a, b) => b.plays_day - a.plays_day);
    const rank = nearest ? ranked.findIndex((g) => g.id === nearest.id) + 1 : null;
    // Does All Out already have this game? Every public game whose name carries the viral thing's own
    // words (the topic's "match", or the idea's "exists_match"), plus any like game the draft marks as
    // the same. Each one has to be answered in the draft ("differs") or the idea comes out.
    const rows = new Map((idea.all_out_like || []).map((row) => [row.id, row]));
    let named = [];
    const pattern = idea.exists_match || idea.topic?.match || null;
    if (pattern) {
      try { const re = new RegExp(pattern, 'i'); named = allOut.games.filter((g) => re.test(g.name)); } catch { problems.push(`${where}: "${pattern}" is not a pattern that can be searched for among All Out's game names`); }
    }
    const marked = (idea.all_out_like || []).filter((row) => row.same).map((row) => aoGames.get(row.id)).filter(Boolean);
    const exists = [...new Map([...named, ...marked].map((g) => [g.id, g])).values()].sort((a, b) => (b.plays_day ?? 0) - (a.plays_day ?? 0))
      .map((g) => ({ id: g.id, name: aoName(g.name), plays_day: g.plays_day ?? null, public_since: g.public_since ?? null, same: Boolean(rows.get(g.id)?.same), differs: rows.get(g.id)?.differs || null }));
    return { level, like, nearest, rank: rank || null, of: ranked.length, proven_plays: PROVEN_PLAYS, proven_days: PROVEN_DAYS, source: allOut.source, exists, searched_by: pattern };
  };

  // How many videos he has already made on an idea's game, for the game-age reading (lib/sequence.mjs).
  // A platform (Among Us, Minecraft...) is where he plays, not a game that wears off, and a game that is
  // new to All Out is new: both count as none.
  const spaced = (s) => ` ${String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
  const gameVideosFor = (game) => {
    const g = spaced(game);
    if (g.trim().length < 4 || isPlatform(g.trim()) || g.trim() === 'all out') return 0;
    const k = (model.catalogRows || []).filter((r) => spaced(r.title).includes(g)).length;
    return k <= MAX_PER_GAME ? k : 0;
  };

  const sections = (draft.sections || []).map((section) => {
    if (section.kind === 'gallery') return compileGallery(section, { ref, fill, ledger, model, pulls, problems, thumbs });
    if (section.kind === 'shorts') return compileShorts(section, { ref, fill, pulls, problems });
    const isPlus = section.id === 'ssundee-plus';
    const isGames = section.kind === 'games';
    const ideas = (section.ideas || []).map((idea) => {
      const where = `${section.id} / ${idea.id}`;
      // A game built around a topic may have no lead video: the topic's own videos are its picture.
      const found = idea.lead || !idea.topic ? ref(idea.lead, `${where} lead`) : null;
      const lead = section.showcase ? withLength(found) : found;
      const proof = (idea.proof || []).map((id, n) => ref(id, `${where} proof ${n + 1}`)).filter(Boolean);
      const trend = trendFor(idea.trend_match, idea.trend_label);
      const fit = idea.attrs ? fitEstimate(model, { ...idea.attrs, title: idea.video_title || idea.title }, { game: idea.game }) : null;
      const history = historyFor(idea.history, where);

      // The backing: each ingredient tested on his channel and on other channels, then one estimate.
      const ingredients = ingredientsOf(idea);
      const ownQueries = (idea.search || []).map((q) => String(q).trim().toLowerCase());
      const backing = ingredients.map((ing, k) => { const t = ingredientTests(model, ing, { ownQueries, isTopic: k === 0 && Boolean(idea.own) }); return { label: t.label, topic: t.topic, his: slim(t.his), theirs: slim(t.theirs), found: slim(t.found) }; });
      // Is the game still popular? Players and the views on new videos about it, now against when he posted it.
      // A game idea is built on a trend, so the game that is checked is the trend's game (`trend_topic`),
      // and it is his videos of that game that count for less when it has faded.
      const popularity = popularityFor(pop, { own: idea.trend_topic ? { match: idea.trend_topic } : idea.own, queries: ownQueries, players: idea.players });
      // A topic with a linked date still to come (a new season, a film) sits between releases: its
      // videos are far below the last release's, which is not a trend that has faded. It stays in,
      // says so, and is never a first pick.
      const ahead = popularity.faded ? aheadOf(idea.topic?.date, isoDay(pop.today)) : null;
      if (ahead) { popularity.faded = false; popularity.ahead = ahead; }
      let estimate = null;
      if (model.catalog && ingredients.length) {
        estimate = isPlus
          ? plusEstimate(model, { group: history?.kind === 'plus' && history.se > 0 ? history : null, sameGame: plusSameGame(idea, history), ingredients, ownQueries })
          : ideaEstimate(model, tm, { title: idea.video_title || idea.title, altTitles: idea.alt_titles || [], ingredients, ownQueries, fit, discount: popularity.discount, fadeMatch: idea.trend_topic || null, gameVideos: isGames ? 0 : gameVideosFor(idea.game) });
      }
      // On SSundee Plus the channel's own record IS the history number, so it is not shown twice.
      const ev = evidenceFor({ estimate, history: isPlus ? null : history, lead, channelName: isPlus ? 'SSundee Plus so far' : 'His channel', normal: isPlus ? "the channel's normal" : 'his normal' });
      // "Good" and "Strong" are kept for ideas whose own topic has been tested on at least one side.
      // What a video is (platform, format, lobby) can favour an idea, but that alone only earns "Some".
      // On SSundee Plus the channel's record only tests the topic when it is that game's own record.
      const topicTested = isPlus ? Boolean((plusSameGame(idea, history) && history?.n) || backing[0]?.theirs?.enough) : Boolean(backing[0]?.his?.enough || backing[0]?.theirs?.enough);
      if (!topicTested && (ev.level === 'strong' || ev.level === 'good')) { ev.level = 'some'; ev.capped = true; }
      const chip = popularityChip(popularity);
      if (chip) {
        const { phrase, ...shown } = chip;
        ev.chips.push(shown);
        ev.chips.push(directionChip(popularity));
        // The link goes to the reading the phrase leads with: the player count when there is one, else the search.
        const from = popularity.players?.enough ? popularity.players.history_source || popularity.players.page : popularity.audience?.sources?.[0]?.url;
        if (idea.id) popById.set(idea.id, { text: phrase, source: from || null });
      }
      const expected = isGames ? 'his normal, expected for the first video on it' : `${isPlus ? "the channel's" : 'his'} normal, expected`;

      // The one big number on a card. When the data has moved the estimate, it is the estimate: what
      // a video like this is expected to do against his normal. When it has not, the card says so and
      // shows how the lead video has done, which is at least a fact.
      let big;
      // `big: "estimate"` on an idea asks for the estimate even when it leans neither way: for a card whose
      // lead is an old video of his, where the raw view count would read as a promise.
      if (estimate && ev.level === 'open' && idea.big === 'estimate') big = { value: times(estimate.multiple), label: `${expected} (likely ${times(estimate.lo)} to ${times(estimate.hi)})`, tone: 'flat' };
      else if (estimate && ev.level !== 'open') big = { value: times(estimate.multiple), label: `${expected} (likely ${times(estimate.lo)} to ${times(estimate.hi)})`, tone: ev.level === 'against' ? 'down' : ev.level === 'some' ? 'lean' : 'up' };
      else if (lead) big = { value: views(lead.views), label: isGames ? `views on the video that shows the trend${lead.age ? `, posted ${lead.age}` : ''}` : /^ssundee/i.test(lead.channel || '') ? 'views on his own video like this' : `views on the lead video${lead.age ? `, posted ${lead.age}` : ''}`, tone: 'plain' };
      else if (estimate) big = { value: times(estimate.multiple), label: `${expected} (likely ${times(estimate.lo)} to ${times(estimate.hi)})`, tone: 'flat' };
      // A game idea is judged as a game first. Its big number and its chips come from what is already
      // on All Out; the estimate for the first video on it is kept, one step down, as `video_big`.
      let game = null;
      if (isGames) {
        game = { game_case: gameCase(idea, where), video_big: big };
        // A game built around something viral carries what YouTube shows for that thing, and on the
        // SSundee page its one number is the chance the first video beats his normal.
        if (idea.topic) {
          game.topic = topicFor(idea, ownQueries);
          // What the viral thing connects to: his own record, the channels we watch, Roblox's charts.
          game.connections = connectionsFor({ pattern: idea.topic.match, backing, catalog: model.catalogRows || [], radar, charts: robloxCharts });
          // How viral it is: what a video on it gets against its own channel's normal, how many broke out, and
          // the views the wave has drawn. This leads the card and sets the order (owner, 2 Dec 2026: "The
          // virality is the single biggest factor for these SSundee All-out games").
          const topicPattern = idea.topic.match || idea.own?.match || null;
          const topicQueries = [...new Set([...ownQueries, ...(idea.topic.search || []).map((q) => String(q).trim().toLowerCase())])];
          if (topicPattern && model.residuals?.length) {
            const v = viralityFor(model, topicPattern, { reading: game.topic.reading, ownQueries: topicQueries });
            game.virality = v;
            game.latch_big = v.lift.lift != null
              ? { value: times(v.lift.lift), label: `what a video on it gets against its own channel's normal (likely ${times(v.lift.lo)} to ${times(v.lift.hi)}, from ${count(v.lift.n)} videos on ${count(v.lift.channels)} channels)`, tone: LEVEL_TONE[v.level] === 'flat' ? 'plain' : LEVEL_TONE[v.level] }
              : { value: views(v.reach?.views30 ?? 0), label: 'views on it in 30 days. Too few of its videos are on channels we can measure to say how they compare with normal', tone: 'plain' };
            if (idea.priority === 'first' && v.level !== 'up') problems.push(`${where}: marked "first", but the videos on its topic are not clearly above their channels' normal (${v.level === 'unread' ? 'too few could be measured' : `${times(v.lift.lift)}, likely ${times(v.lift.lo)} to ${times(v.lift.hi)}`}). Virality decides a first pick`);
          }
          if (estimate) { const c = estimate.chance_above; game.chance = { value: `${Math.round(c * 100)}%`, text: `${Math.round(c * 100)}% chance his first video on it beats his normal`, detail: `${times(estimate.multiple)} expected, likely ${times(estimate.lo)} to ${times(estimate.hi)}`, tone: c >= 0.6 ? 'up' : c >= 0.45 ? 'flat' : 'down' }; if (!game.latch_big) game.latch_big = { value: game.chance.value, label: `chance the first video beats his normal (${game.chance.detail})`, tone: c >= 0.6 ? 'up' : c >= 0.45 ? 'lean' : 'down' }; }
        }
        const c = game.game_case;
        if (c) {
          const near = c.nearest;
          big = near
            ? { value: near.plays_day != null ? (near.plays_day >= 10000 ? views(near.plays_day) : count(near.plays_day)) : views(near.plays), label: `${near.plays_day != null ? 'plays a day for' : 'plays so far for'} ${near.name}, the nearest game on All Out`, tone: c.level === 'proven' ? 'up' : 'plain' }
            : { value: '0', label: `games like it found by name among All Out's ${count(allOut.games.length)}`, tone: 'plain' };
          const chips = [];
          const vr = game.virality;
          if (vr?.lift?.lift != null) chips.push({ kind: 'viral', tone: LEVEL_TONE[vr.level], text: `Videos on it: ${times(vr.lift.lift)} their channels' normal${vr.reach?.views30 ? `, ${views(vr.reach.views30)} views in 30 days` : ''}`, detail: `${times(vr.lift.lo)} to ${times(vr.lift.hi)}` });
          else if (vr?.reach?.views30) chips.push({ kind: 'viral', tone: 'flat', text: `Videos on it: ${views(vr.reach.views30)} views in 30 days, too few measured against their channels' normal`, detail: null });
          if (near) chips.push({ kind: 'all-out', tone: c.level === 'proven' ? 'up' : 'flat', text: `Nearest on All Out: ${near.name}, ${near.plays_day != null ? `${count(near.plays_day)} plays a day` : `${views(near.plays)} plays so far`}${near.like_pct != null ? `, ${near.like_pct}% liked` : ''}`, detail: null });
          else chips.push({ kind: 'all-out', tone: 'flat', text: 'No game like it found on All Out, going by names', detail: null });
          if (c.like.length >= 2) { const busy = c.like.filter((g) => (g.plays_day ?? 0) >= PROVEN_PLAYS).length; chips.push({ kind: 'crowd', tone: 'flat', text: `${c.like.length} like games looked at: ${busy} over ${count(PROVEN_PLAYS)} plays a day`, detail: null }); }
          if (estimate && ev.level !== 'open') chips.push({ kind: 'video', tone: ev.level === 'against' ? 'down' : 'up', text: `First video: ${times(estimate.multiple)} his normal expected`, detail: `${times(estimate.lo)} to ${times(estimate.hi)}` });
          else if (estimate) chips.push({ kind: 'video', tone: 'flat', text: `First video: no clear read (${times(estimate.multiple)} his normal, could go either way)`, detail: `${times(estimate.lo)} to ${times(estimate.hi)}` });
          if (chip) { const [word, ...restOf] = chip.text.split(': '); chips.push({ kind: 'popularity', tone: chip.tone, text: `The trend behind it ${word === 'Faded' ? 'has faded' : `is ${word.toLowerCase()}`}: ${restOf.join(': ')}`, detail: null }); }
          game.case_chips = chips;
        }
        for (const k of ['case', 'holds', 'risk', 'too_close']) if (idea[k]) game[k] = fill(idea[k], `${where} ${k}`);
        if (idea.build) game.build = { ...idea.build, text: fill(idea.build.text, `${where} build`) };
        if (idea.outside) game.outside = idea.outside.map((o, n) => ({ ...o, text: fill(o.text, `${where} outside ${n + 1}`) }));
      }
      const { lead: _l, proof: _p, attrs, trend_match, trend_label, history: _h, own: _o, hooks: _k, search, ...rest } = idea;
      return { ...rest, why_now: fill(idea.why_now, `${where} why_now`), caution: idea.caution ? fill(idea.caution, `${where} caution`) : undefined, ...(idea.on_all_out ? { on_all_out: fill(idea.on_all_out, `${where} on_all_out`) } : {}), ...(game || {}), attrs, search: ownQueries, lead, proof, trend, model: fit, history, backing, estimate, popularity, evidence: ev, big };
    });
    // Within a lane, "first" ideas stay first; inside each group the better-backed idea leads.
    // Games are ordered by the case for the game (a proven kind, then open space, then a kind that has stayed small).
    const order = (i) => (i.priority === 'first' ? 0 : 1);
    // The games after the "build first" picks are tests, so the cheapest build to try leads there.
    const size = (i) => (order(i) === 1 ? BUILD_RANK[i.build?.size] ?? 3 : 0);
    // Games built around something viral lead, the most viral topic first (lib/virality.mjs), then the
    // better-proven one; the rest keep the order above.
    const latched = (i) => (i.topic?.grade ? 0 : 1);
    const byTopic = (a, b) => (latched(a) === 0 && latched(b) === 0 ? byVirality(a.virality, b.virality) || GRADE_RANK[a.topic.grade] - GRADE_RANK[b.topic.grade] || (b.estimate?.chance_above ?? 0.5) - (a.estimate?.chance_above ?? 0.5) : 0);
    if (isGames) ideas.sort((a, b) => order(a) - order(b) || latched(a) - latched(b) || byTopic(a, b) || size(a) - size(b) || (CASE_RANK[a.game_case?.level] ?? 3) - (CASE_RANK[b.game_case?.level] ?? 3) || (b.game_case?.nearest?.plays_day ?? 0) - (a.game_case?.nearest?.plays_day ?? 0) || byConfidence(a, b));
    // A video tab: by the chance it beats his normal, then the expected multiple (lib/rank.mjs).
    else ideas.sort(byPickThenConfidence);
    const already = (section.already_posted || []).map((row, n) => ({ trend: row.trend, note: row.note || null, video: ref(row.video, `${section.id} already posted ${n + 1}`) })).filter((r) => r.video);
    const out = { ...section, intro: fill(section.intro, `${section.id} intro`), ideas, already_posted: already };
    // Trends that were looked at for a game and passed over, each with the reading that decided it.
    if (section.left_out) out.left_out = section.left_out.map((row, n) => ({ trend: row.trend, why: fill(row.why, `${section.id} left out ${n + 1}`) }));
    // Games taken out of the set because their players or their audience have gone (owner, 2 Dec 2026).
    // Each is still measured, so the page can say what was read, and a later section can quote it ({pop:id}).
    if (section.dropped) out.dropped = section.dropped.map((row, n) => {
      const where = `${section.id} dropped ${n + 1}`;
      const queries = (row.search || []).map((q) => String(q).trim().toLowerCase());
      const p = popularityFor(pop, { own: row.trend_topic ? { match: row.trend_topic } : row.own, queries, players: row.players });
      const chip = popularityChip(p);
      const from = p.players?.enough ? p.players.history_source || p.players.page : p.audience?.sources?.[0]?.url;
      if (!chip) problems.push(`${where}: "${row.id}" has no popularity reading, so nothing shows it has faded`);
      else if (!p.faded) problems.push(`${where}: "${row.id}" has not faded (${Math.round((p.rule_share ?? p.share) * 100)}% is left${p.big ? ', and the game is still big' : ''}). It belongs with the ideas, not in "dropped"`);
      if (chip && row.id) popById.set(row.id, { text: chip.phrase, source: from || null });
      return { id: row.id, trend: row.trend, game: row.game || null, share: p.share ?? null, reading: chip ? { text: chip.phrase, source: from || null } : null, why: row.why ? fill(row.why, `${where} why`) : null };
    });
    // Viral things left out because All Out already has the game: each named with the game that is there.
    if (section.already) out.already = section.already.map((row, n) => {
      const where = `${section.id} already ${n + 1}`;
      const games = (row.all_out || []).map((id) => {
        const g = aoGames.get(id);
        if (!g) { problems.push(`${where}: ${id} is not a public All Out game in the saved list`); return null; }
        return { id: g.id, name: aoName(g.name), plays_day: g.plays_day ?? null, public_since: g.public_since ?? null };
      }).filter(Boolean);
      if (!games.length) problems.push(`${where}: "${row.trend}" names no All Out game that is already there`);
      return { trend: row.trend, games, why: row.why ? fill(row.why, `${where} why`) : null, source: allOut?.source || null };
    });
    if (section.market_note) out.market_note = fill(section.market_note, `${section.id} market_note`);
    if (isGames && allOut) {
      out.all_out = { games: allOut.games.length, playing: allOut.playing_total, sample_at: allOut.sample_at, source: allOut.source, collected_by: allOut.collected_by };
      // How games do on All Out as a whole (lib/allout.mjs): the page's tiles. Names only for the three busiest.
      if (allOut.market) out.all_out.market = { ...allOut.market, top: (allOut.market.top || []).map((id) => aoName(aoGames.get(id)?.name)).filter(Boolean), tags: (allOut.market.tags || []).filter((t) => t.q != null && t.q <= 0.05) };
    }
    if (section.kind === 'spotlight' && section.overview) out.overview = compileOverview(section, { ref, fill, model, pulls, problems, searchesFor });
    return out;
  });

  const fit = model.fit;
  const set = {
    week: draft.week, created_at: draft.created_at || new Date().toISOString(), summary: fill(draft.summary, 'summary'), sections,
    model: {
      day: model.day,
      fit: { n_videos: fit.n_videos, n_left_out_too_new: fit.n_left_out_too_new, n_features: fit.n_features, read_at: fit.read_at, lambda: fit.lambda, cv: fit.cv, effects: fit.effects.filter((e) => !e.free), tests: fit.tests },
      market: { ...model.market },
      outliers: { n: model.outliers.n, runs: model.outliers.runs, spread_by_size: model.outliers.spread_by_size, subs_rank_correlation: model.outliers.subs_rank_correlation },
      fortnite: model.fortnite || null,
      plus: model.plus || null,
      catalog: model.catalog || null,
      stack: model.stack || null,
      carry: model.carry ? { ...model.carry, used: marketCarries(model) } : null,
      sequence: model.sequence || null,
    },
  };
  return { set, problems };
}

/**
 * What is being posted about one angle of a release: the uploads of the last 30 days that a saved search
 * for it shows and whose title carries the angle's pattern. Counted the way a topic's proof is counted
 * (lib/topics.mjs), so a channel is one with a video past 10,000 views. A search shows only its
 * most-viewed results, so every count is a floor.
 */
export function postingRow(row, asked) {
  const rows = (asked || []).flatMap((s) => [...(s.results || []), ...(s.shorts || [])]);
  let re;
  try { re = new RegExp(row.match || '(?!)', 'i'); } catch { re = /(?!)/; } // a bad pattern is reported by the set check
  const r = topicReading(rows, { match: re.source, hide: (title) => Boolean(bannedTheme(title)) });
  const seen = new Set();
  const recent = rows.filter((v) => v && v.video_id && v.views > 0 && v.age_lo != null && v.age_lo < 30 && re.test(v.title || '') && !bannedTheme(v.title) && !seen.has(v.video_id) && seen.add(v.video_id)).sort((a, b) => b.views - a.views);
  const top = recent[0] ? { video_id: recent[0].video_id, title: recent[0].title, views: recent[0].views, channel: recent[0].channel || null, age_text: recent[0].age_text || null, url: `https://www.youtube.com/watch?v=${recent[0].video_id}` } : null;
  return { label: row.label, search: row.search, match: row.match, channels: r.channels30, videos: r.videos30, views: r.views30, million: r.million30, top, asked: (asked || []).map((s) => ({ url: s.url, read_at: s.read_at })) };
}

function compileOverview(section, { ref, fill, model, pulls, problems, searchesFor = new Map() }) {
  const o = section.overview;
  const where = `${section.id} overview`;
  const out = { ...o, what: fill(o.what, where), facts: (o.facts || []).map((f) => ({ ...f })), whats_new: (o.whats_new || []).map((w) => ({ ...w, text: fill(w.text, where) })) };
  // The order of the days around the release, and what earlier releases showed: prose with linked figures.
  if (o.timeline) out.timeline = o.timeline.map((t) => ({ ...t, what: fill(t.what, `${where} timeline`) }));
  if (o.lessons) out.lessons = o.lessons.map((l) => ({ ...l, text: fill(l.text, `${where} lesson "${l.title}"`) }));
  // What creators are posting about it, counted from our own saved searches, the biggest wave first.
  if (o.posting) {
    const rows = (o.posting.rows || []).map((row) => {
      const asked = [...(searchesFor.get(String(row.search || '').trim().toLowerCase())?.values() || [])];
      if (!asked.length) problems.push(`${where}: no saved search for "${row.search}" (run: node tools/screen.mjs or tools/pull-search.mjs)`);
      return postingRow(row, asked);
    }).sort((a, b) => b.views - a.views);
    const days = rows.flatMap((r) => r.asked.map((s) => s.read_at)).filter(Boolean).sort();
    out.posting = { note: o.posting.note ? fill(o.posting.note, `${where} posting`) : null, rows, read_at: days.at(-1) || null };
  }
  if (o.history) {
    const pull = pulls.filter((p) => p.file === o.history.pull).at(-1);
    if (!pull) problems.push(`${where}: pull ${o.history.pull} not found`);
    else {
      const vids = pull.videos.filter((v) => v.views > 0);
      out.history = {
        note: fill(o.history.note, where), source: pull.source || null, read_at: pull.read_at,
        videos: vids.length, total_views: vids.reduce((s, v) => s + v.views, 0), median_views: Math.round(median(vids.map((v) => v.views))),
        over_10m: vids.filter((v) => v.views >= 1e7).length,
        formats: model.fortnite?.formats || [],
        top: [...vids].sort((a, b) => b.views - a.views).slice(0, 6).map((v) => ref(v.video_id, where)).filter(Boolean),
        recent: (o.history.recent || []).map((id) => ref(id, where)).filter(Boolean),
      };
    }
  }
  return out;
}

/**
 * A Shorts section (lib/shorts.mjs): ideas for Shorts in one format, each with the ladder its count
 * climbs. A card's one number is the views on the Short it borrows from, read on that Short's own
 * page. No estimate against his normal is made: the channel models are fitted on long videos.
 * "Where the format is working" is counted from the saved Shorts lists (tools/pull-shorts.mjs).
 */
function compileShorts(section, { ref, fill, pulls, problems }) {
  const asks = new Map();
  const exact = new Map();
  for (const pull of pulls) if (pull.file === 'shorts.json') {
    for (const a of pull.asks || []) asks.set(`${a.query}|${a.filter}`, a);
    for (const v of pull.videos || []) exact.set(v.video_id, v);
  }
  const askedFor = (q) => [...asks.values()].filter((a) => a.query === String(q).trim().toLowerCase());
  // A Short links to its own page and is drawn upright; anything else is an ordinary video.
  const video = (id, where) => {
    const v = ref(id, where);
    if (!v) return null;
    const e = exact.get(id);
    return e ? { ...v, url: e.source, published: v.published || e.published || null, duration_sec: e.duration_sec ?? null, short: true } : v;
  };
  // Each format against its channels' own normal Short, leaving out what a search found (lib/format-read.mjs).
  const tabs = latestTabs(pulls);
  const found = searchFound(pulls);
  const shorts = (section.shorts || []).map((idea) => {
    const where = `${section.id} / ${idea.id}`;
    const lead = video(idea.lead, `${where} lead`);
    const proof = (idea.proof || []).map((id, n) => video(id, `${where} proof ${n + 1}`)).filter(Boolean);
    const big = lead ? { value: views(lead.views), label: `views on the ${lead.short ? 'Short' : 'video'} it borrows from`, tone: 'plain' } : null;
    return { ...idea, from: fill(idea.from, `${where} from`), ...(idea.caution ? { caution: fill(idea.caution, `${where} caution`) } : {}), lead, proof, big, ...(idea.format_match ? { format_read: formatRead(idea.format_match, tabs, { exclude: found }) } : {}) };
  });
  // "First" picks lead; inside each group the idea whose source drew the most views comes first.
  const order = (i) => (i.priority === 'first' ? 0 : 1);
  shorts.sort((a, b) => order(a) - order(b) || (b.lead?.views ?? 0) - (a.lead?.views ?? 0));

  let angles = null;
  const used = new Map();
  if (section.angles?.rows?.length) {
    const rows = section.angles.rows.map((row) => {
      const asked = (row.asks || []).flatMap(askedFor);
      for (const a of asked) used.set(`${a.query}|${a.filter}`, a);
      const r = angleRow(row, asked, exact);
      const top = r.top ? { video_id: r.top.video_id, title: r.top.title, views: r.top.views, exact: r.top.exact, channel: r.top.channel, url: `https://www.youtube.com/shorts/${r.top.video_id}` } : null;
      return { label: row.label, match: row.match, asked: asked.map((a) => ({ query: a.query, url: a.url, read_at: a.read_at, listed: (a.rows || []).length })), listed: r.listed, past_1m: r.past_1m, past_10m: r.past_10m, top };
    }).sort((a, b) => b.past_1m - a.past_1m || (b.top?.views ?? 0) - (a.top?.views ?? 0));
    const days = rows.flatMap((r) => r.asked.map((a) => a.read_at)).filter(Boolean).sort();
    angles = { note: section.angles.note ? fill(section.angles.note, `${section.id} angles`) : null, rows, read_at: days.at(-1) || null };
  }
  const refs = (section.refs || []).map((p, n) => {
    const v = video(p.video, `${section.id} reference ${n + 1}`);
    return v ? { ...p, video: v } : null;
  }).filter(Boolean);
  const format = section.format ? { ...section.format, notes: (section.format.notes || []).map((x, n) => ({ ...x, text: fill(x.text, `${section.id} format note ${n + 1}`) })) } : null;
  // What the page was built from: the questions behind its angles, the Shorts they listed, the exact reads.
  const behind = used.size ? [...used.values()] : [...asks.values()];
  const listed = new Set(behind.flatMap((a) => (a.rows || []).map((r) => r.video_id)));
  const sources = { questions: behind.length, listed: listed.size, exact: [...listed].filter((id) => exact.has(id)).length, read_at: behind.map((a) => a.read_at).filter(Boolean).sort().at(-1) || null };
  return { ...section, intro: fill(section.intro, `${section.id} intro`), ...(format ? { format } : {}), shorts, ...(angles ? { angles } : {}), refs, sources, ideas: [] };
}

/**
 * A gallery section: reference videos picked for what is on their thumbnail. Every pick is looked up in
 * the collected data and set against what its own channel's videos normally get, so "did really well"
 * is a number: ViewStats' own multiple where a sweep has it, his normal at the time for his own
 * uploads, otherwise the video's views over the middle of that channel's newest long videos.
 */
function compileGallery(section, { ref, fill, ledger, model, pulls, problems, thumbs = null }) {
  // Channel normals from every feed we have read (the market read and the gallery's own channels).
  const normals = new Map();
  for (const pull of pulls) for (const page of pull.pages || []) {
    const settled = (page.videos || []).filter((v) => v.views > 0 && v.age_days >= 7);
    if (settled.length >= 5) normals.set(page.channel_id, { normal: Math.round(median(settled.map((v) => v.views))), videos: settled.length, source: page.url, read_at: page.read_at || pull.read_at });
  }
  const channelOf = new Map();
  for (const pull of pulls) for (const srch of pull.searches || []) for (const r of srch.results || []) if (r.channel_id) channelOf.set(r.video_id, { channel_id: r.channel_id, age_text: r.age_text || null, found_by: srch.url });
  const his = new Map((model.catalogRows || []).map((r) => [r.id, r]));
  const hisDays = uploadDays(model.catalogRows || []);
  const picks = (section.picks || []).map((pick, n) => {
    const where = `${section.id} pick ${n + 1}`;
    const v = ref(pick.video, where);
    if (!v) return null;
    const out = { ...pick, traits: Array.isArray(pick.traits) ? pick.traits : [], video: v, thumb: thumb(v.video_id), big_thumb: `https://i.ytimg.com/vi/${v.video_id}/hqdefault.jpg` };
    const at = channelOf.get(v.video_id);
    const mine = his.get(v.video_id);
    // His own older uploads carry no "N months ago", so they show the year they went up.
    const age = at?.age_text || v.age || (mine && hisDays.has(v.video_id) ? isoDay(hisDays.get(v.video_id)).slice(0, 4) : null);
    if (age) out.age = age;
    // A channel's normal is read off its newest videos, so it only says something about a video from about
    // the same time. "1 year ago" can mean almost two, so anything that may be older than 13 months keeps
    // its view count and gets no multiple.
    const tooOld = (ageRange(age)?.hi ?? 0) > NORMAL_HOLDS_DAYS;
    if (v.multiple != null && v.multiple_by === 'viewstats') out.score = { multiple: v.multiple, against: "that channel's normal (ViewStats)", by: 'viewstats' };
    else if (mine) out.score = { multiple: Number(Math.exp(mine.resid).toFixed(2)), against: 'his normal at the time', by: 'own_count' };
    else if (at && normals.has(at.channel_id) && !tooOld) { const c = normals.get(at.channel_id); out.score = { multiple: Number((v.views / c.normal).toFixed(v.views / c.normal >= 10 ? 0 : 1)), against: `that channel's recent normal (${views(c.normal)} views, the middle of its newest ${c.videos} long videos)`, by: 'own_count', source: c.source }; }
    else out.score = null;
    return out;
  }).filter(Boolean);
  const byId = new Map(picks.map((p) => [p.video.video_id, p]));
  const withTrait = (t) => picks.filter((p) => p.traits.includes(t));
  // Counts are never typed: {n:trait} is "how many of the picks show it", {x:ID} a pick's multiple.
  const fillG = (text, where) => fill(String(text ?? '')
    .replace(/\{n:([a-z-]+)\}/g, (_, t) => { if (!withTrait(t).length) problems.push(`${where}: {n:${t}} but no pick carries the trait "${t}"`); return `${withTrait(t).length} of the ${picks.length}`; })
    .replace(/\{x:([\w-]{11})\}/g, (_, id) => { const p = byId.get(id); if (!p?.score) { problems.push(`${where}: {x:${id}} but that video is not a pick with a multiple`); return '?'; } return `[${times(p.score.multiple)}](${p.video.url})`; }), where);
  const takeaways = (section.takeaways || []).map((t) => {
    const where = `${section.id} takeaway "${t.title}"`;
    const has = t.trait ? withTrait(t.trait) : [];
    if (t.trait && !has.length) problems.push(`${where}: no pick carries the trait "${t.trait}"`);
    const named = (t.examples || []).filter((id) => { if (byId.has(id)) return true; problems.push(`${where} names ${id}, which is not one of the picks`); return false; });
    const examples = named.length ? named : [...has].sort((a, b) => b.video.views - a.video.views).slice(0, 4).map((p) => p.video.video_id);
    // `why` is the reason it should work and `sure` is how far the evidence goes; both may cite outside facts ({f:id}).
    return { ...t, text: fillG(t.text, where), ...(t.draft ? { draft: fillG(t.draft, where) } : {}), ...(t.why ? { why: fillG(t.why, `${where} why`) } : {}), ...(t.sure ? { sure: fillG(t.sure, `${where} sure`) } : {}), ...(t.trait ? { count: has.length, of: picks.length } : {}), examples };
  });
  // What the measured thumbnails say (lib/thumbs.mjs): his own uploads, the searches' results, and the draft among them.
  let measures = null;
  if (thumbs?.stats) {
    const yearSearches = new Map();
    for (const s of pulls.flatMap((p) => p.searches || [])) if ((section.search || []).map((q) => String(q).trim().toLowerCase()).includes(s.query) && (s.filter || 'year') === 'year') yearSearches.set(s.query, s);
    measures = thumbStudy({ stats: thumbs.stats, local: thumbs.local || {}, rows: model.catalogRows || [], searches: [...yearSearches.values()], picks: picks.map((p) => ({ id: p.video.video_id, title: p.video.title })), draftName: section.draft_measured || null });
    if (section.draft_measured && !measures?.draft) problems.push(`${section.id}: draft_measured "${section.draft_measured}" has no saved figures (run: py tools/thumb-stats.py --local ${section.draft_measured} <file>)`);
  } else if (section.draft_measured) problems.push(`${section.id}: no measured thumbnails are saved (run: py tools/thumb-stats.py)`);
  const changes = (section.changes || []).map((c, n) => ({ ...c, text: fillG(c.text, `${section.id} change ${n + 1}`) }));
  const tile = section.tile ? { ...section.tile, points: (section.tile.points || []).map((p, n) => fillG(p, `${section.id} tile point ${n + 1}`)) } : null;
  // One question can be asked twice (the last year, and all time): the newest read of each is listed.
  const searches = (section.search || []).flatMap((q) => {
    const newest = new Map();
    for (const s of pulls.flatMap((p) => p.searches || [])) if (s.query === String(q).trim().toLowerCase()) newest.set(s.filter || 'year', s);
    if (!newest.size) { problems.push(`${section.id}: no saved search for "${q}" (run: node tools/pull-search.mjs)`); return [{ query: q, url: null, videos: 0, read_at: null }]; }
    return [...newest.values()].map((s) => ({ query: s.query, url: s.url, videos: s.results.length, read_at: s.read_at, all_time: s.filter === 'all' }));
  });
  return { ...section, intro: fillG(section.intro, `${section.id} intro`), ...(section.draft ? { draft: fillG(section.draft, `${section.id} draft`) } : {}), picks, takeaways, searches, ...(measures ? { measures } : {}), ...(changes.length ? { changes } : {}), ...(tile ? { tile } : {}),
    // The same picture read for each place it could go (a video thumbnail, a game tile), side by side.
    ...(section.uses?.length ? { uses: section.uses.map((u, k) => ({ ...u, points: (u.points || []).map((p, n) => fillG(p, `${section.id} use ${k + 1} point ${n + 1}`)) })) } : {}), ideas: [] };
}

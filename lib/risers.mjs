// The riser list: Roblox chart games nobody has looked at for the main channel's page, and a reason
// to look now. It finds candidates; it does not judge them. Everything is plain arithmetic on saved
// chart reads (tools/pull-roblox-charts.mjs), so nothing here asks anyone anything.
//
// One day's chart rises and falls as a whole (a Friday, a school holiday), so "up" always means up
// by more than the chart itself: the tide.
import { gameKey, nameTag, norm, within } from './lane.mjs';
import { bannedTheme } from './themes.mjs';

export const TIDE_MARGIN = 0.25;           // "rising": this far above the chart's own change, as a share (0.25 is 25 points)
export const RISE_MIN_PLAYING = 5000;      // ... with at least this many playing
export const LINES = [10000, 25000, 50000]; // "crossed": went over one of these and was still over it on the next read
export const YOUNG_DAYS = 60;              // "young": made this recently
export const YOUNG_MIN_PLAYING = 10000;    // ... and already this full
export const MIN_SERVER = 4;               // a server has to hold a group
export const PANEL_DAYS = 30;              // videos this recent count as "posting it"
const SUITABLE = new Set(['minimal', 'mild']);
const RULES = ['new', 'rising', 'crossed', 'young', 'tag'];

const mid = (list) => { const s = [...list].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };
const idOf = (g) => String(g.universe ?? g.place);
const n = (x) => Math.round(x).toLocaleString('en-US');
const pct = (x) => `${Math.round(Math.abs(x) * 100)}%`;

export const ABOUT_CHARS = 600; // how much of a game's page text the chart pull keeps

/**
 * What the chart pull keeps from one row of Roblox's public games API. The pull already asks for
 * these rows (for the creation date), so server size, the maker and the page text cost no request.
 * A person's game keeps the name its page shows and nothing else about them.
 */
export function gameDetails(d) {
  const day = (t) => String(t || '').slice(0, 10) || null;
  const c = d?.creator?.name ? { name: d.creator.name, type: d.creator.type || null, ...(d.creator.type === 'Group' && d.creator.id != null ? { id: d.creator.id } : {}) } : null;
  const about = String(d?.description || '').replace(/\s+/g, ' ').trim().slice(0, ABOUT_CHARS) || null;
  return { created: day(d?.created), updated: day(d?.updated), visits: d?.visits ?? null, playing: d?.playing ?? null, max_players: d?.maxPlayers ?? null, creator: c, about };
}

/**
 * Chart reads made before the pull kept server sizes do not say how many a server holds. This fills
 * the gap from a saved list of rows ({ universe_id, max_players }); a size the read carries wins.
 * Returns new rows: the read itself is not changed.
 */
export function withServerSizes(games, sizes) {
  const known = new Map((sizes || []).filter((r) => r?.universe_id != null && r.max_players != null).map((r) => [String(r.universe_id), r.max_players]));
  if (!known.size) return { games, filled: 0 };
  let filled = 0;
  const out = (games || []).map((g) => {
    if (g.max_players != null || !known.has(String(g.universe))) return g;
    filled += 1;
    return { ...g, max_players: known.get(String(g.universe)) };
  });
  return { games: out, filled };
}

/** The chart's own day-on-day change: the middle change of the games on both reads. null without an earlier read. */
export function tide(now, before) {
  if (!now || !before) return null;
  const was = new Map((before.games || []).map((g) => [idOf(g), g.playing]));
  const changes = (now.games || []).filter((g) => was.get(idOf(g)) > 0 && g.playing != null).map((g) => g.playing / was.get(idOf(g)) - 1);
  return changes.length ? { change: mid(changes), games: changes.length } : null;
}

/** True when a chart name gained a tag or swapped it for another. A day counter ticking over ("DAY 3" to "DAY 4") is not a change, and losing a tag is not an update. */
export function tagChanged(beforeName, nowName) {
  const tick = (t) => (/\bday\b/.test(t) ? t.replace(/\d+/g, '').replace(/\s+/g, ' ').trim() : t);
  const was = tick(nameTag(beforeName));
  const is = tick(nameTag(nowName));
  return Boolean(is) && is !== was;
}

/**
 * The panel's recent long videos that name a game: how many, on how many channels, and the middle
 * multiple of their channels' normal. A one-word name has to sit beside "roblox"; titles with the
 * bare word are counted apart as `loose`, since the word may mean something else.
 * @param panel  rows of data/model/<day>/scan-residuals.json: { id, title, name, handle, kind, views, age_days, resid }
 */
export function videosNaming(panel, name, { maxAge = PANEL_DAYS, also = 'roblox' } = {}) {
  const key = gameKey(name);
  if (!key) return null;
  const one = !key.includes(' ');
  const hits = (panel || []).filter((v) => v.kind === 'long' && v.age_days <= maxAge && within(norm(v.title), key));
  if (!hits.length) return null;
  const sure = one ? hits.filter((v) => within(norm(v.title), also)) : hits;
  const unsure = hits.filter((v) => !sure.includes(v));
  const biggest = (list) => { const v = [...list].sort((a, b) => b.views - a.views)[0]; return v ? { id: v.id, title: v.title, channel: v.name, views: v.views } : null; };
  return {
    videos: sure.length,
    channels: new Set(sure.map((v) => v.handle || v.name)).size,
    lift: sure.length ? Number(mid(sure.map((v) => Math.exp(v.resid))).toFixed(2)) : null,
    best: biggest(sure),
    loose: unsure.length,
    maybe: biggest(unsure), // the biggest title with the bare word, for a person to read
  };
}

/**
 * @param reads   saved chart reads, oldest first: [{ day, games: [{ universe, place, name, playing, maturity, age_days, ranks, page, max_players?, creator? }] }]
 * @param status  (game) => lib/lane.mjs's laneStatus answer; only "open" games are listed
 * @param panel   the market panel's rows, or null
 * @returns { day, before, tide, rows, small, counts, notes }
 */
export function risers({ reads = [], status = () => ({ status: 'open', why: 'open', his: null, loose: 0 }), panel = null } = {}) {
  const now = reads.at(-1) || null;
  const before = reads.at(-2) || null;
  const third = reads.at(-3) || null;
  const counts = { on_chart: now?.games?.length || 0, open: 0, posted: 0, in_the_set: 0, passed: 0, label: 0, small_server: 0, theme: 0, flagged: 0 };
  const notes = [];
  const small = []; // left out because a server holds fewer than four: named, so the reader can overrule
  if (!now) return { day: null, before: null, tide: null, rows: [], small, counts, notes: ['No saved chart read yet (node tools/pull-roblox-charts.mjs).'] };
  if (!before) notes.push('There is only one saved chart, so only "young and full" can fire: the other rules compare it with an earlier read.');
  else if (!third) notes.push('The rule for a game that crossed a line and held it needs three reads; two are saved.');
  const sea = tide(now, before);
  const seaBefore = tide(before, third);
  const lift2 = Math.max(0.01, (1 + (sea?.change ?? 0)) * (1 + (seaBefore?.change ?? 0))); // how much the chart itself rose across the last two reads
  const seen = new Set(reads.slice(0, -1).flatMap((r) => (r.games || []).map(idOf)));
  const was = new Map((before?.games || []).map((g) => [idOf(g), g]));
  const earlier = new Map((third?.games || []).map((g) => [idOf(g), g]));

  const rows = [];
  for (const g of now.games || []) {
    if (!SUITABLE.has(g.maturity)) { counts.label += 1; continue; }
    if (g.max_players != null && g.max_players < MIN_SERVER) { counts.small_server += 1; small.push({ name: g.name, playing: g.playing, max_players: g.max_players }); continue; }
    if (bannedTheme(g.name)) { counts.theme += 1; continue; }
    const st = status({ name: g.name, place: g.place, also: 'roblox' });
    if (st.status !== 'open') { const k = st.status.replace(/ /g, '_'); if (k in counts) counts[k] += 1; continue; }
    counts.open += 1;

    const b = was.get(idOf(g)) || null;
    const change = b?.playing > 0 && g.playing != null ? g.playing / b.playing - 1 : null;
    const against = change != null && sea ? change - sea.change : null;
    const fired = new Map();
    if (before && !seen.has(idOf(g))) fired.set('new', `new to the saved charts on ${now.day}`);
    if (against != null && against >= TIDE_MARGIN && g.playing >= RISE_MIN_PLAYING) fired.set('rising', `up ${pct(change)} in a day, ${Math.round(against * 100)} points more than the chart`);
    // Over a line on the last two reads and under it the read before, and still over it once the
    // chart's own rise across those reads is taken out: a game carried over a line by the tide is not a riser.
    const a = earlier.get(idOf(g)) || null;
    const level = g.playing / lift2;
    const line = a && b ? [...LINES].reverse().find((l) => a.playing < l && b.playing >= l && g.playing >= l && level >= l) ?? null : null;
    if (line) fired.set('crossed', `crossed ${n(line)} and held it on the next read`);
    if (g.age_days != null && g.age_days <= YOUNG_DAYS && g.playing >= YOUNG_MIN_PLAYING) fired.set('young', `${g.age_days} days old with ${n(g.playing)} playing`);
    if (b && tagChanged(b.name, g.name)) fired.set('tag', `its name gained the tag "${nameTag(g.name)}" (an update landed)`);
    if (!fired.size) continue;

    const rules = RULES.filter((r) => fired.has(r));
    rows.push({
      name: g.name, key: gameKey(g.name), place: g.place ?? null, universe: g.universe ?? null,
      page: g.page || (g.place ? `https://www.roblox.com/games/${g.place}` : null),
      playing: g.playing, change, against_tide: against, age_days: g.age_days ?? null, ranks: g.ranks || {},
      maturity: g.maturity, max_players: g.max_players ?? null, creator: g.creator ?? null,
      tag: nameTag(g.name) || null, line,
      rules, why: rules.map((r) => fired.get(r)),
      videos: panel ? videosNaming(panel, g.name) : null,
      loose: st.loose || 0, note: st.loose ? st.why : null,
    });
  }
  const lowest = (x) => (x == null ? -Infinity : x);
  rows.sort((p, q) => q.rules.length - p.rules.length || lowest(q.against_tide) - lowest(p.against_tide) || q.playing - p.playing);
  counts.flagged = rows.length;
  small.sort((p, q) => (q.playing ?? 0) - (p.playing ?? 0));
  return { day: now.day, before: before?.day || null, tide: sea, rows, small, counts, notes };
}

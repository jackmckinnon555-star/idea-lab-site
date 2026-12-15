// The Idea Lab's saved lists, read as leads for the main channel's page: games outside Roblox,
// banked pitches, new and rising Roblox games, other channels' outliers, and the stage each Roblox
// format is at. Each row is marked with where its game stands (lib/lane.mjs), so what he has posted,
// what is in the set and what was turned down drop to the bottom and what is open leads.
//
// The lists were made by hand or by the Idea Lab's own daily job; nothing here refreshes them, and
// nothing here writes to that project. Leads only: nothing is checked for fit or for being playable today.
import { isFamily } from './lane.mjs';
import { bannedTheme, storyShape } from './themes.mjs';

export const STALE_DAYS = 14; // a hand-kept list older than this is called stale when it is printed

const ORDER = { open: 0, 'not one game': 1, 'in the set': 2, passed: 3, posted: 4 };
const FIT = { high: 0, medium: 1, low: 2 };
const STAGE = { emerging: 0, peaking: 1, saturated: 2, fading: 3 };
const SUITABLE = new Set(['minimal', 'mild']);
const NEEDS_OWNER = /\badmin\b|\bowner(?:'s|s)?\b/i;
const byStatus = (a, b) => (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9);
const stable = (list, ...cmps) => list.map((x, i) => [x, i]).sort(([a, i], [b, j]) => { for (const c of cmps) { const d = c(a, b); if (d) return d; } return i - j; }).map(([x]) => x);
const tally = (counts, status) => { const k = String(status).replace(/ /g, '_'); if (k in counts) counts[k] += 1; };
const placeOf = (url) => { const m = /roblox\.com\/games\/(\d+)/.exec(String(url || '')); return m ? Number(m[1]) : null; };
const newest = (days) => days.filter((d) => /^\d{4}-\d{2}-\d{2}/.test(String(d || ''))).map((d) => String(d).slice(0, 10)).sort().at(-1) || null;

/** Whole days from a YYYY-MM-DD day to `today`, or null. */
export function daysOld(day, today) {
  if (!day || !today) return null;
  return Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${String(day).slice(0, 10)}T00:00:00Z`)) / 86400000);
}

/**
 * @param outside  datasets/outside_games.json ({ as_of, rows })
 * @param ideas    ideas.json (an array of banked pitches)
 * @param signals  signals.json (an array)
 * @param formats  datasets/roblox_formats.json ({ as_of, rows })
 * @param status   (game) => lib/lane.mjs's laneStatus answer
 */
export function ideaLabLeads({ outside = null, ideas = [], signals = [], formats = null, status } = {}) {
  const counts = {
    games: { open: 0, posted: 0, in_the_set: 0, passed: 0, not_one_game: 0, unsuitable: 0, theme: 0 },
    pitches: { open: 0, posted: 0, in_the_set: 0, passed: 0, not_one_game: 0, not_built: 0, story: 0, theme: 0, not_this_page: 0 },
    signals: { open: 0, posted: 0, in_the_set: 0, passed: 0, label: 0, theme: 0, falling: 0, outliers: 0, not_this_page: 0 },
  };

  // ---- games outside Roblox ---------------------------------------------------------------------
  const games = [];
  for (const r of outside?.rows || []) {
    if (!r?.name) continue;
    if (r.fit === 'low' || r.family === 'no') { counts.games.unsuitable += 1; continue; }
    if (bannedTheme(`${r.name} ${r.what_you_do || ''}`)) { counts.games.theme += 1; continue; }
    const st = status({ name: r.name, family: isFamily(r.name) });
    tally(counts.games, st.status);
    games.push({ name: r.name, status: st.status, why: st.why, fit: r.fit ?? null, family: r.family ?? null, players: r.players ?? null, released: r.released ?? null, platforms: r.platforms ?? null, what_you_do: r.what_you_do ?? null, why_watchable: r.why_watchable ?? null, evidence: r.evidence_text ?? null, sources: r.sources || [], his: st.his ?? null });
  }

  // ---- banked pitches ---------------------------------------------------------------------------
  const pitches = [];
  for (const i of ideas || []) {
    if (/all ?out/i.test(i.platform || '') || /^allout|^short/i.test(i.kind || '')) { counts.pitches.not_this_page += 1; continue; }
    if (i.kind === 'roblox_new' || i.game?.exists === false || !i.game?.name) { counts.pitches.not_built += 1; continue; }
    if (bannedTheme(`${i.name} ${i.pitch || ''}`)) { counts.pitches.theme += 1; continue; }
    if (storyShape({ title: i.name, alt_titles: i.titles || [], pitch: i.pitch, beats: i.beats || [] })) { counts.pitches.story += 1; continue; }
    const roblox = /roblox/i.test(i.platform || i.game.platform || '');
    const st = status(roblox ? { name: i.game.name, place: placeOf(i.game.url), also: 'roblox' } : { name: i.game.name, family: isFamily(i.game.name) });
    tally(counts.pitches, st.status);
    pitches.push({
      id: i.id ?? null, name: i.name, platform: i.platform ?? null, game: i.game.name, url: i.game.url ?? null, format: i.format_tag ?? null,
      titles: (i.titles || []).slice(0, 2), pitch: i.pitch ?? null, status: st.status, why: st.why,
      check: NEEDS_OWNER.test(`${i.name} ${i.pitch || ''}`) ? "leans on the game's owner or an admin panel: against the play-today rule unless it can be done without" : null,
      his: st.his ?? null,
    });
  }

  // ---- signals ----------------------------------------------------------------------------------
  const rising = [];
  const falling = [];
  const outliers = [];
  for (const s of signals || []) {
    const tags = s.tags || [];
    if (s.type === 'roblox_new' || s.type === 'roblox_riser') {
      const label = (tags.map((t) => /^maturity:(.+)$/i.exec(t)?.[1]).find(Boolean) || '').toLowerCase();
      if (label && !SUITABLE.has(label)) { counts.signals.label += 1; continue; }
      if (bannedTheme(s.title)) { counts.signals.theme += 1; continue; }
      const place = placeOf(s.url);
      const st = status({ name: s.title, place, also: 'roblox' });
      tally(counts.signals, st.status);
      rising.push({ title: s.title, kind: s.type === 'roblox_new' ? 'new' : 'rising', status: st.status, why: st.why, place, url: s.url ?? null, subtitle: s.subtitle ?? null, value: s.value ?? null, unit: s.unit ?? null, read_at: s.read_at ?? null, tags });
    } else if (s.type === 'roblox_faller') {
      counts.signals.falling += 1;
      falling.push({ title: s.title, url: s.url ?? null, subtitle: s.subtitle ?? null, read_at: s.read_at ?? null });
    } else if (s.type === 'creator_outlier') {
      if (bannedTheme(s.title)) { counts.signals.theme += 1; continue; }
      const game = tags.map((t) => /^game:(.+)$/i.exec(t)?.[1]).find(Boolean) || null;
      const st = game ? status({ name: game }) : { status: 'open', why: 'no game named' };
      counts.signals.outliers += 1;
      outliers.push({ title: s.title, game, status: st.status, why: st.why, multiple: s.value ?? null, url: s.url ?? null, subtitle: s.subtitle ?? null, read_at: s.read_at ?? null });
    } else counts.signals.not_this_page += 1;
  }

  return {
    as_of: { games: outside?.as_of ?? null, pitches: newest((ideas || []).map((i) => i.created_at)), signals: newest((signals || []).map((s) => s.read_at)), formats: formats?.as_of ?? null },
    games: stable(games, byStatus, (a, b) => (FIT[a.fit] ?? 9) - (FIT[b.fit] ?? 9)),
    pitches: stable(pitches, byStatus),
    signals: stable(rising, byStatus),
    falling,
    outliers: stable(outliers, byStatus, (a, b) => (b.multiple ?? 0) - (a.multiple ?? 0)),
    formats: stable((formats?.rows || []).map((f) => ({ format: f.format, tag: f.tag ?? null, stage: f.stage ?? null, examples: f.examples ?? null, core_loop: f.core_loop ?? null, twist: f.twist ?? null, watchability: f.watchability ?? null })), (a, b) => (STAGE[a.stage] ?? 9) - (STAGE[b.stage] ?? 9)),
    counts,
  };
}

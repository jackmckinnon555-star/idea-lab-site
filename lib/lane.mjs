// Where a game stands for the main channel's page: he has posted on it, it is in this week's set,
// it was looked at and turned down, or it is open. The riser list (lib/risers.mjs) and the Idea Lab
// import (lib/idealab.mjs) both ask this, so a game is ruled on once and not shown again each pass.
//
// Everything here is matching on names, and names are loose: a game called by one common word turns
// up in titles that are about something else, and a game he played under another name is missed.
// So every answer carries what it matched, for whoever reads the list to check.

export const PASS_DAYS = 30; // a game turned down stays off the lists this long, then may be looked at again

const DAY = 86400000;
/** A title or a name as plain lower-case words. */
export const norm = (s) => String(s ?? '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
/** True when the words of `phrase` sit together, as whole words, in `text` (both already plain words). */
export const within = (text, phrase) => Boolean(phrase) && ` ${text} `.includes(` ${phrase} `);

/** A game's name as people say it: no tags in brackets, no emoji, no punctuation, lower case. */
export function gameKey(name) {
  return norm(String(name ?? '').replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')).replace(/ (rp|roleplay)$/, '');
}

/** What sits in a chart name's square brackets, lower case: the update or event tag. '' when there is none. */
export function nameTag(name) {
  return norm([...String(name ?? '').matchAll(/\[([^\]]*)\]/g)].map((m) => m[1]).join(' '));
}

/** True when a row names a kind of video on a platform ("Fortnite: party islands"), not one game. For hand-kept lists; a chart name is always one game. */
export function isFamily(name) {
  const bare = String(name ?? '').replace(/\([^)]*\)/g, ' ').trim();
  return bare.includes(':') || /^(among us|minecraft|fortnite|roblox|all out)\s+\S/i.test(bare);
}

/**
 * Every title of his we hold, from this project's saved pulls: the newest catalogue read (it has the
 * views), then both channels' upload lists for anything the catalogue lacks.
 * @param pulls  lib/ledger.mjs's pulls()
 * @returns [{ id, title, views }]
 */
export function hisTitles(pulls) {
  const out = new Map();
  const catalog = (pulls || []).filter((p) => p.file === 'ssundee-catalog.json').sort((a, b) => String(a.day).localeCompare(String(b.day))).at(-1);
  for (const v of catalog?.videos || []) if (v.title) out.set(v.video_id, { id: v.video_id, title: v.title, views: v.views ?? 0 });
  for (const p of pulls || []) {
    if (!/-uploads\.json$/.test(p.file || '')) continue;
    for (const v of p.all_titles || p.videos || []) if (v.title && !out.has(v.video_id)) out.set(v.video_id, { id: v.video_id, title: v.title, views: v.views ?? 0 });
  }
  return [...out.values()];
}

/**
 * What is already known, gathered once.
 * @param draft   the newest draft ({ sections }) or null
 * @param titles  his titles: [{ id, title, views }]
 * @param passed  config/passed-games.json's rows: [{ name, place?, on, why, for_good? }]
 * @param today   YYYY-MM-DD
 */
export function laneBook({ draft = null, titles = [], passed = [], today = new Date().toISOString().slice(0, 10), passDays = PASS_DAYS } = {}) {
  const setKeys = new Map();    // game key -> idea id
  const setPlaces = new Map();  // Roblox place -> idea id
  const dropped = [];
  const posted = [];
  for (const s of draft?.sections || []) {
    for (const i of [...(s.ideas || []), ...(s.shorts || [])]) {
      for (const name of [i.game, i.topic?.name]) { const k = gameKey(name); if (k && !setKeys.has(k)) setKeys.set(k, i.id); }
      for (const p of [i.players?.roblox, ...(i.topic?.roblox || [])]) if (p != null && !setPlaces.has(String(p))) setPlaces.set(String(p), i.id);
    }
    // Dropped ideas count on every page. A games page's "left out" and "already" lists do not: they are
    // about what to build, and a game not worth building may still be worth a video.
    for (const r of s.dropped || []) {
      dropped.push({
        keys: new Set([gameKey(r.game), gameKey(r.trend)].filter(Boolean)),
        places: new Set([r.players?.roblox, ...(r.topic?.roblox || [])].filter((p) => p != null).map(String)),
        why: `dropped from the set: ${String(r.why || '').trim() || 'no reason written'}`,
      });
    }
    for (const r of s.already_posted || []) { const k = gameKey(r.trend); if (k) posted.push({ key: k, note: String(r.note || '').trim() }); }
  }
  const now = Date.parse(`${today}T00:00:00Z`);
  // A row runs out after passDays, so a game can be looked at again. A row marked "for_good" does not:
  // it is for a game a standing rule excludes, where nothing about the game will change the answer.
  const live = (passed || []).filter((r) => r?.name && /^\d{4}-\d{2}-\d{2}$/.test(r.on || '') && (r.for_good === true || (now - Date.parse(`${r.on}T00:00:00Z`)) / DAY <= passDays))
    .map((r) => ({ key: gameKey(r.name), place: r.place != null ? String(r.place) : null, on: r.on, why: String(r.why || '').trim(), for_good: r.for_good === true }));
  return { setKeys, setPlaces, dropped, posted, passed: live, titles: (titles || []).filter((t) => t?.title).map((t) => ({ id: t.id ?? null, title: t.title, views: t.views ?? 0, norm: norm(t.title) })) };
}

/**
 * Where one game stands.
 * @param game  { name, place?, also?, family? }: `also` is a word a title must carry as well when the
 *              name is a single word ("roblox" for a chart game); `family` marks a row that is not one game
 * @returns { status: 'posted' | 'in the set' | 'passed' | 'open' | 'not one game', why, his, loose }
 *          his: { titles, best: { id, title, views } } or null; loose: titles with the bare word but not the `also` word
 */
export function laneStatus(game, book) {
  const answer = (status, why, his = null, loose = 0) => ({ status, why, his, loose });
  if (game?.family) return answer('not one game', 'a kind of video, not one game: check it by hand');
  const key = gameKey(game?.name);
  const place = game?.place != null ? String(game.place) : null;

  const idea = (place && book.setPlaces.get(place)) || (key && book.setKeys.get(key)) || null;
  if (idea) return answer('in the set', `in the set: ${idea}`);

  const drop = book.dropped.find((r) => (place && r.places.has(place)) || (key && r.keys.has(key)));
  if (drop) return answer('passed', drop.why);
  const pass = book.passed.find((r) => (place && r.place === place) || (key && r.key === key));
  if (pass) return answer('passed', `passed ${pass.for_good ? 'for good ' : ''}on ${pass.on}: ${pass.why || 'no reason written'}`);

  const said = book.posted.find((r) => r.key === key);
  if (said) return answer('posted', `already posted, as the set says${said.note ? `: ${said.note}` : ''}`);
  const hits = key ? book.titles.filter((t) => within(t.norm, key)) : [];
  const also = !key.includes(' ') && game?.also ? norm(game.also) : null;
  const sure = also ? hits.filter((t) => within(t.norm, also)) : hits;
  const loose = hits.length - sure.length;
  if (sure.length) {
    const best = [...sure].sort((a, b) => b.views - a.views)[0];
    return answer('posted', `${sure.length} of his titles name it`, { titles: sure.length, best: { id: best.id, title: best.title, views: best.views } }, loose);
  }
  return answer('open', loose ? `open; the word is in ${loose} of his titles, none of them saying ${game.also}` : 'open', null, loose);
}

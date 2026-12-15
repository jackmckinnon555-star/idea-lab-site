// A showcase: a spotlight whose subject is one of our own games. Each idea on it is a video that
// also sells the game: the game's name is in a title and in the opening, its toys are on screen, and
// the last line tells the viewer they can play it. The toys are listed once, on the section, and an
// idea may only use those: a video cannot promise something the game does not have.
import { ladderProblems } from './shorts.mjs';
import { bannedTheme } from './themes.mjs';

export const MIN_TOYS = 2;
export const MAX_PLAY_IT = 110;
/** A Short can run three minutes, so a lead has to be longer than this to count as a full-length video. */
export const MAX_SHORT_SEC = 180;
const AO_ID = /^[0-9a-f]{24}$/;
const norm = (s) => String(s ?? '').trim().toLowerCase();
// A Short, however the collected video says so: its own flag, a /shorts/ address, or a length a Short can have.
const isShort = (v) => v.short === true || /\/shorts\//.test(`${v.url || ''} ${v.source || ''}`) || (v.duration_sec > 0 && v.duration_sec <= MAX_SHORT_SEC);
/** What is wrong with a collected lead as the source of a full-length video idea, in one line, or '' when its saved length shows it is one. */
function leadProblem(v) {
  if (!v || typeof v !== 'object') return '';   // no lead, or a bare id not yet compiled: the ordinary check says so
  if (isShort(v)) return `its lead is a Short, or no longer than one can be (${MAX_SHORT_SEC} seconds). A video idea borrows from a full-length video`;
  if (!(v.duration_sec > 0)) return 'its lead has no saved length, so nothing shows it is a full-length video. Run a search that lists it (npm run week:evidence), or borrow from a video whose length is on file';
  return '';
}

/** The game's toys: the overview's news items in the group the showcase names. `confirmed` means checked in the game. */
export function showcaseToys(section) {
  const group = norm(section?.showcase?.toys);
  if (!group) return [];
  return (section.overview?.whats_new || []).filter((w) => w && norm(w.group) === group && w.title).map((w) => ({ name: String(w.title).trim(), confirmed: w.confirmed === true }));
}

/** What is wrong with a showcase section. Empty means every idea sells the game with toys the game has. */
export function showcaseProblems(section) {
  const out = [];
  const s = section?.showcase;
  if (!s) return out;
  const id = section.id;
  // Anything set here turns the page into a showcase, so a half-written one is said, not skipped with its rules.
  if (typeof s !== 'object' || Array.isArray(s)) return [`${id}: "showcase" must be { game, ao, toys }: the game's name, its All Out id and the name of the group that lists its toys`];
  const game = typeof s.game === 'string' ? s.game.trim() : '';
  if (!game) out.push(`${id}: a showcase names its game (showcase.game)`);
  if (!AO_ID.test(s.ao || '')) out.push(`${id}: a showcase gives the game's All Out id (showcase.ao, 24 characters)`);
  const toys = showcaseToys(section);
  if (!toys.length) { out.push(`${id}: a showcase lists the game's toys (overview.whats_new items in the group named by showcase.toys)`); return out; }
  const byName = new Map(toys.map((t) => [norm(t.name), t]));
  if (byName.size !== toys.length) out.push(`${id}: a toy is listed twice`);
  const named = (text) => Boolean(game) && norm(text).includes(norm(game));
  // A do-first idea uses only checked toys, once there are enough of them to build an idea on. Until
  // two are checked nothing could be marked to do first at all, so the strict rule waits and the
  // caution rule carries it: every idea on an unchecked toy says so on its card.
  const checked = toys.filter((t) => t.confirmed).length;
  const strict = checked >= MIN_TOYS;
  const shown = new Set();
  const ideas = section.ideas || [];
  for (const idea of ideas) {
    const where = `${id} / ${idea.id || idea.title || 'idea'}`;
    if (game && norm(idea.game) !== norm(game)) out.push(`${where}: a showcase idea is played in ${game} (game)`);
    if (game && ![idea.title, ...(idea.alt_titles || [])].some(named)) out.push(`${where}: no title names ${game}. Put the game's name in the title or in one of the other titles`);
    if (game && !named(idea.beats?.[0])) out.push(`${where}: the first beat does not name ${game}. The game is said and shown in the opening`);
    const picked = Array.isArray(idea.sells?.toys) ? idea.sells.toys : [];
    if (picked.length < MIN_TOYS) out.push(`${where}: uses fewer than ${MIN_TOYS} of the game's toys (sells.toys)`);
    for (const name of picked) {
      const t = byName.get(norm(name));
      if (!t) { out.push(`${where}: "${name}" is not on the game's toy list`); continue; }
      if (t.confirmed) shown.add(norm(t.name));
      else if (strict && idea.priority === 'first') out.push(`${where}: a do-first idea uses "${t.name}", which has not been checked in the game`);
      else if (!idea.caution) out.push(`${where}: uses "${t.name}", which has not been checked in the game, and has no caution saying so`);
    }
    const line = typeof idea.sells?.play_it === 'string' ? idea.sells.play_it.trim() : '';
    if (!line) out.push(`${where}: no closing line that tells the viewer they can play it (sells.play_it)`);
    else {
      if (line.length > MAX_PLAY_IT) out.push(`${where}: the closing line is ${line.length} characters (keep it under ${MAX_PLAY_IT}: it is said in one breath)`);
      if (!named(line)) out.push(`${where}: the closing line does not name ${game}`);
    }
    for (const p of ladderProblems(idea)) out.push(`${where}: ${p}`);
    for (const text of [idea.payoff, line, ...(idea.ladder || []).map((r) => r?.text)]) { const theme = bannedTheme(text); if (theme) { out.push(`${where}: uses a theme we do not build on (${theme})`); break; } }
    if (idea.family_friendly !== true) out.push(`${where}: every showcase idea must be family-friendly (family_friendly: true)`);
    const lead = leadProblem(idea.lead);
    if (lead) out.push(`${where}: ${lead}`);
  }
  // Selling the game means showing what it has: the ideas between them cover its checked toys.
  const need = Math.min(checked, ideas.length);
  if (shown.size < need) out.push(`${id}: the ideas use ${shown.size} of the game's ${checked} checked toys between them. Show at least ${need}`);
  return out;
}

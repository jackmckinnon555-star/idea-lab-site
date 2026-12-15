// Clear reads only (the owner, 7 Dec 2026): "We need clear reads on stuff we are trying to promote.
// There is no reason to add ideas you were against. These can sit on a different section as it lowers
// the quality of the deliverable." Asked, they set the bar and where the rest go:
//   - a video idea is promoted at "Some evidence" or better (a 60% chance or more that videos like it
//     beat his normal);
//   - a game to build on All Out, when its topic is trending (videos on it clearly above their
//     channels' normal right now);
//   - a Short, when its format runs above its channels' normal Short with a 60% chance or more;
//   - everything else sits in a closed "Not backed yet" fold at the foot of the tab it came from.
// The bar is read off the compiled set, so an idea moves in or out by itself when its read changes.
// Weeks published before the bar began are left as they were published.
//
// SSundee Plus is shown open (the owner, 14 Dec 2026): every idea there that passes the rules is on
// the tab, not folded, and one without a clear read says so on its card ("No read on this channel
// yet"). An idea the numbers lean against is still folded there. The bar itself (isBacked) is the
// same on every tab, so an idea without a clear read is still never a first pick.
import { listedShelves, shelvesOf } from './shelves.mjs';
import { chanceOf, chancePercent, ranked } from './rank.mjs';

/** The first week the bar applies to. */
export const BAR_FROM = '2026-12-07';
/** The labels that clear the bar for a video idea. */
export const BACKED_LEVELS = ['some', 'good', 'strong'];
/** The chance a Short's format needs. */
export const SHORT_BAR = 0.6;
/** The sections whose ideas are shown open whatever their read, unless the numbers lean against them. */
export const OPEN_SECTIONS = ['ssundee-plus'];
/** What a card says when it is shown without a clear read, and a held idea whose read is only the channel's default. */
export const NO_READ = 'No read on this channel yet';

const LABEL = { strong: 'Strong evidence', good: 'Good evidence', some: 'Some evidence', open: 'No clear read yet', against: 'Numbers lean against' };
const x = (v) => `${Number(Number(v).toFixed(2))}x`;
// A chance is shown rounded down, so one just under the bar never reads as the bar itself; the
// rounding is lib/rank.mjs chancePercent, the same one the projection line uses.
export const chancePct = (v) => `${chancePercent(v)}%`;
const pct = chancePct;

/** Does this idea clear the bar on its tab? */
export function isBacked(idea, section) {
  const kind = section?.kind;
  if (kind === 'gallery') return true;
  if (kind === 'games') return idea?.virality?.level === 'up';
  if (kind === 'shorts') return Number(idea?.format_read?.chance_above) >= SHORT_BAR;
  return BACKED_LEVELS.includes(idea?.evidence?.level);
}

/** Is this idea shown on its tab (not folded)? The bar, except on an open section, where only "against" is folded. */
export function isShown(idea, section) {
  if (OPEN_SECTIONS.includes(section?.id) && !['games', 'shorts', 'gallery'].includes(section?.kind)) return idea?.evidence?.level !== 'against';
  return isBacked(idea, section);
}

/**
 * Why an idea is held, in plain words, for its line in the fold. `channelDefault` marks a read that is
 * only the channel's default (see withBar): its percentage would repeat on card after card, so it is
 * said in words instead.
 */
export function heldWhy(idea, section, { channelDefault = false } = {}) {
  const kind = section?.kind;
  if (kind === 'games') {
    const lift = idea?.virality?.lift?.lift;
    return lift != null ? `Its topic is not clearly trending: videos on it run at ${x(lift)} their channels' normal` : 'Its topic is not clearly trending: too few videos on it could be measured';
  }
  if (kind === 'shorts') {
    const r = idea?.format_read;
    if (!r || r.chance_above == null) return 'No read yet on how its format does on Shorts';
    return `Its format runs at ${x(r.lift)} its channels' normal Short: a ${pct(r.chance_above)} chance it beats it`;
  }
  const level = idea?.evidence?.level;
  // The same chance the projection line reads (estimate first), so the two figures on a card agree.
  const chance = chanceOf(idea);
  const label = LABEL[level] || LABEL.open;
  if (channelDefault && level !== 'against') return NO_READ;
  return chance != null ? `${label}: a ${pct(chance)} chance it beats his normal` : label;
}

/**
 * The set as the pages show it: each tab keeps the ideas that clear the bar, in their own order, and
 * holds the rest in `held` (each carrying `held_why`). The set itself is not changed, and a week from
 * before the bar is given back as it is.
 */
export function withBar(set) {
  if (!set || !(set.week >= BAR_FROM)) return set;
  // Each video tab and its fold then go in ranked order, every video idea with its rank (lib/rank.mjs).
  return ranked({
    ...set,
    sections: set.sections.map((section) => {
      if (section.kind === 'gallery') return section;
      const key = section.kind === 'shorts' ? 'shorts' : 'ideas';
      const list = Array.isArray(section[key]) ? section[key] : [];
      const heldList = list.filter((i) => !isShown(i, section));
      // A read that is only the channel's default: no market counted, and the very same read (chance and
      // videos behind it) on another held idea of the tab. Every new game on SSundee Plus lands on it.
      const keyOf = (i) => (i.estimate && i.estimate.market_used === false && i.estimate.chance_above != null ? `${i.estimate.chance_above}|${i.estimate.his?.videos ?? ''}` : null);
      const count = new Map();
      for (const i of heldList) { const k = keyOf(i); if (k) count.set(k, (count.get(k) || 0) + 1); }
      const held = heldList.map((i) => ({ ...i, held_why: heldWhy(i, section, { channelDefault: (count.get(keyOf(i)) || 0) > 1 }) }));
      // Shown without a clear read: labelled, and never a first pick (a first pick must clear the bar).
      const open = OPEN_SECTIONS.includes(section.id);
      const shown = list.filter((i) => isShown(i, section)).map((i) => (open && !isBacked(i, section) ? { ...i, no_read: NO_READ, priority: i.priority === 'first' ? 'more' : i.priority } : i));
      return { ...section, [key]: shown, held };
    }),
  });
}

/**
 * A long fold's shelves: when more than SHELF_MIN video ideas are held and the section names its
 * shelves, the fold sits under the same headings as the tab ([{ id, name, ids }], each id prefixed
 * "held-" so it never meets the tab's own). Otherwise none, and the fold is one grid.
 */
export function heldShelves(section) {
  if (!listedShelves(section)?.some(Boolean)) return [];
  const held = (section.held || []).map((i) => ({ ...i, priority: 'more' }));
  return shelvesOf({ ...section, ideas: held }).map((s) => ({ id: `held-${s.id}`, name: s.name, ids: s.ideas.map((i) => i.id) }));
}

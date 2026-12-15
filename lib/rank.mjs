// Ranked by confidence (the owner, 14 Dec 2026: "rank videos by confidence and project outperforming").
// Inside a video tab, and so inside each of its shelves, the idea most likely to beat his normal leads
// (estimate.chance_above), a tie going to the bigger expected multiple (estimate.multiple). First picks
// still lead, each group ranked inside. The "Not backed yet" fold is ranked the same way. Each video
// idea carries its place in its tab (`rank`) and one projection line (`projection`), both computed from
// its estimate, never typed. The games tab keeps its own order (lib/compile.mjs) and uses byConfidence
// only to break its last ties. Both versions read the set through withBar (lib/backed.mjs), which ends
// here, so the summary and the in-depth pages show the same order. This file imports nothing.

/** The tabs that are not video ideas: each keeps the order it has. */
const OWN_ORDER = ['games', 'shorts', 'gallery'];
export const isVideoSection = (section) => Boolean(section) && !OWN_ORDER.includes(section.kind);

const num = (v) => (v == null || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null);
/** The chance an idea beats his normal, or null when it has no read. */
export const chanceOf = (idea) => num(idea?.estimate?.chance_above ?? idea?.evidence?.chance_above);
/**
 * A chance as the whole percentage every card shows, the one rounding on the site: the projection
 * line here, the held reason (lib/backed.mjs) and the chance meters (lib/render.mjs). Rounded down,
 * so a chance just under the bar never reads as the bar itself (0.5995 is 59, not 60).
 */
export const chancePercent = (v) => Math.floor(Number(v) * 100 + 1e-9);
/** The multiple of his normal an idea is expected to reach, or null. */
export const expectedOf = (idea) => num(idea?.estimate?.multiple);

const desc = (a, b) => (a == null && b == null ? 0 : a == null ? 1 : b == null ? -1 : b - a);
/** Higher chance first, then the higher expected multiple; an idea with no read goes last. */
export const byConfidence = (a, b) => desc(chanceOf(a), chanceOf(b)) || desc(expectedOf(a), expectedOf(b));
const firstOf = (i) => (i?.priority === 'first' ? 0 : 1);
/** First picks lead, then by confidence. Array sort is stable, so full ties keep their written order. */
export const byPickThenConfidence = (a, b) => firstOf(a) - firstOf(b) || byConfidence(a, b);

/** An idea's place in its tab, as shown. */
export const rankLabel = (n, of, { held = false } = {}) => `#${n} of ${of}${held ? ' not backed' : ''}`;

// The same wording of a multiple as the rest of the site (lib/compile.mjs `times`).
const x = (v) => `${Number(v).toFixed(v >= 10 ? 0 : v >= 3 ? 1 : 2).replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1')}x`;
/** The projection line, from the estimate: "Projected 1.2x his normal (0.8x to 1.9x), 74% chance to beat it". */
export function projectionText(estimate, { normal = 'his normal' } = {}) {
  const m = num(estimate?.multiple);
  if (m == null) return '';
  const lo = num(estimate.lo);
  const hi = num(estimate.hi);
  const c = num(estimate.chance_above);
  // One rounding for every chance on a card (chancePercent), so this line and the held reason agree.
  return `Projected ${x(m)} ${normal}${lo != null && hi != null ? ` (${x(lo)} to ${x(hi)})` : ''}${c != null ? `, ${chancePercent(c)}% chance to beat it` : ''}`;
}

function rankList(list, section, { held = false } = {}) {
  const normal = section.id === 'ssundee-plus' ? "the channel's normal" : 'his normal';
  const sorted = [...list].sort(held ? byConfidence : byPickThenConfidence);
  return sorted.map((idea, n) => ({ ...idea, rank: { n: n + 1, of: sorted.length, label: rankLabel(n + 1, sorted.length, { held }) }, projection: projectionText(idea.estimate, { normal }) }));
}

/** The set with each video tab, and its fold, in ranked order and every video idea carrying its rank and projection. */
export function ranked(set) {
  if (!set || !Array.isArray(set.sections)) return set;
  return {
    ...set,
    sections: set.sections.map((section) => {
      if (!isVideoSection(section) || !Array.isArray(section.ideas)) return section;
      const out = { ...section, ideas: rankList(section.ideas, section) };
      if (Array.isArray(section.held)) out.held = rankList(section.held, section, { held: true });
      return out;
    }),
  };
}

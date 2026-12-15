// Shelves: a long tab's video ideas under category headings (the owner, 7 Dec 2026: "categorize the
// 41 games better without the filter"). Both versions of a tab use this, so they show the same
// shelves in the same order: lib/render.mjs (the in-depth pages) and lib/glance.mjs (the summary).
//
// An idea says which shelf it sits on (`shelf`), and its section lists the shelves in the order
// they are shown (`shelves`). A week written before that, or an idea without one, falls back on
// what its game is played on, read from the idea's first tag. This file imports nothing.

/** A tab with this many video ideas or fewer is short enough to read as one list. */
export const SHELF_MIN = 12;
/** The shelf that leads: the ideas marked to do first. */
export const FIRST_SHELF = 'Do these first';
/** The fallback shelves, in the order they are shown. All Out leads, as it does everywhere on the site. */
const FAMILIES = ['On All Out', 'Minecraft', 'Roblox', 'Other games'];

function family(idea) {
  const tag = String(idea?.tags?.[0] || '').trim().toLowerCase();
  if (tag === 'all out') return FAMILIES[0];
  if (tag === 'minecraft') return FAMILIES[1];
  if (tag === 'roblox') return FAMILIES[2];
  return FAMILIES[3];
}

/** The shelf an idea sits on: the one it names, else what its game is played on. */
export const shelfName = (idea) => (typeof idea?.shelf === 'string' && idea.shelf.trim() ? idea.shelf.trim() : family(idea));

/**
 * The shelf named on a video channel's card (the owner, 14 Dec 2026: rank the videos). A lane tab
 * (SSundee, SSundee Plus) is one ranked list, so its shelves are no longer headings: each card says
 * its shelf in a small label instead. Empty off a lane tab, or where the section names no shelves.
 */
export const shelfLabel = (idea, section) => (section?.kind === 'lane' && listedShelves(section)?.some(Boolean) ? shelfName(idea) : '');

/** A shelf's address on its page. */
export const shelfId = (name) => `shelf-${String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`;

/** The shelves a section lists, as written: trimmed names, or null when it lists none. */
export const listedShelves = (section) => (Array.isArray(section?.shelves) ? section.shelves.map((s) => (typeof s === 'string' ? s.trim() : '')) : null);

/**
 * A section's video ideas on their shelves: [{ id, name, ideas, first? }]. The ideas marked to do
 * first lead on a shelf of their own, so nothing is shown twice; then the section's shelves in the
 * order it lists them, then any shelf an idea names that the list does not have. An idea keeps its
 * place among its shelf's ideas. Empty for a tab that is short (SHELF_MIN), that would be a single
 * shelf, or that is not video ideas (a game to build and a Short have their own pages). Empty too
 * on a lane tab (SSundee, SSundee Plus): since 14 Dec 2026 that is one list in rank order, its
 * shelf on each card (shelfLabel), so the ranks read #1, #2, #3 down the page.
 */
export function shelvesOf(section) {
  if (!section || ['games', 'shorts', 'gallery', 'lane'].includes(section.kind)) return [];
  const ideas = Array.isArray(section.ideas) ? section.ideas : [];
  if (ideas.length <= SHELF_MIN) return [];
  const by = new Map((listedShelves(section)?.filter(Boolean) || FAMILIES).map((name) => [name, []]));
  for (const idea of ideas.filter((i) => i.priority !== 'first')) {
    const name = shelfName(idea);
    if (!by.has(name)) by.set(name, []);
    by.get(name).push(idea);
  }
  const shelves = [...by].filter(([, list]) => list.length).map(([name, list]) => ({ id: shelfId(name), name, ideas: list }));
  if (shelves.length < 2) return [];
  const first = ideas.filter((i) => i.priority === 'first');
  return [...(first.length ? [{ id: shelfId('first'), name: FIRST_SHELF, first: true, ideas: first }] : []), ...shelves];
}

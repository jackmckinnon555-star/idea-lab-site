// How a card says an idea is new, or that it was carried over from an earlier week.
//
// A week normally holds only new ideas. Since 7 Dec 2026 (the owner's decision) a week may also carry
// over the ideas of an earlier week that still hold, each marked with the Monday it first appeared
// (`carried`). In such a week the ideas that were not carried are the ones tagged as new.

const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

const carries = (set) => (set?.sections || []).some((s) => [...(s.ideas || []), ...(s.shorts || [])].some((i) => i?.carried));

/** The tag on a new idea: its day when it was added after Monday; "New this week" in a week that carries ideas over. */
export function freshLabel(idea, set) {
  if (idea?.added && idea.added > set.week) return `New ${WEEKDAY[new Date(`${idea.added}T00:00:00Z`).getUTCDay()]}`;
  if (idea?.carried) return '';
  return carries(set) ? 'New this week' : '';
}

/** The quiet note on an idea carried over: "Carried over from 30 Nov". Empty for any other idea. */
export function carriedLabel(idea) {
  if (!ISO_DAY.test(idea?.carried || '')) return '';
  const [, month, day] = idea.carried.split('-').map(Number);
  return `Carried over from ${day} ${MONTH[month - 1]}`;
}

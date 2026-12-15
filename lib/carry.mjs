// Starting a new week from the week before (owner, 7 Dec 2026: "carry over + new").
//
// What still holds comes along; what he has posted, what has faded and what has had its moment is
// taken out by hand afterwards (WEEKLY.md, "Carrying last week over"). This is only the copy that
// starts the draft:
//   - an idea comes over from the report just before only (owner, 14 Dec 2026: "only one report
//     previous"): every idea and Short written that week is marked `carried` with its Monday and
//     loses its mid-week `added` mark, and one already carried once is left behind;
//   - a one-week tab with nothing left comes out (the two channel sections and the games stay);
//   - a gallery is left behind: one is only ever made when it is asked for;
//   - a countdown whose moment is behind the new week is taken out.
// Ideas written this week carry no mark, and the site then shows them as "New this week"
// (lib/fresh.mjs). The weekly check lets a carried idea past the no-repeat rule (lib/set.mjs).
import { mondayOf } from './set.mjs';

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export function carryOver(last, week) {
  if (!ISO_DAY.test(String(week)) || mondayOf(week) !== week || !(week > last.week)) throw new Error(`The new week must be a later Monday than ${last.week}: got ${week}`);
  const next = structuredClone(last);
  delete next.created_at;
  next.week = week;
  next.sections = next.sections.filter((s) => s.kind !== 'gallery');
  for (const s of next.sections) {
    for (const key of ['ideas', 'shorts']) {
      if (!s[key]) continue;
      s[key] = s[key].filter((i) => !i.carried);
      for (const i of s[key]) {
        delete i.added;
        i.carried = last.week;
      }
    }
    const to = s.overview?.countdown?.to;
    if (to && !(Date.parse(to) >= Date.parse(`${week}T00:00:00Z`))) delete s.overview.countdown;
  }
  const stays = (s) => ['ssundee', 'ssundee-plus'].includes(s.id) || s.kind === 'games';
  next.sections = next.sections.filter((s) => stays(s) || (s.ideas || s.shorts || []).length);
  return next;
}

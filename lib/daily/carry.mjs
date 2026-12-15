import { CARRY_NORMAL, CARRY_MAX, CARRY_MIN_CHANNELS } from './rules.mjs';
import { proofOf, risingOrOutside, risingChannels, freshOutsideHosts } from './gates.mjs';

const DAY_MS = 86400000;
const num = (d) => Date.parse(String(d).slice(0, 10) + 'T00:00:00Z');
const daysBetween = (a, b) => Math.round((num(b) - num(a)) / DAY_MS);

/**
 * Carry found dates from the previous report into today's draft and check the age limits.
 * Ages count from the first report that held the item, never from video post dates.
 * ctx: { index: Map<id,Row>, freshIndex?: Map<id,Row> (today's sweeps; rising is judged on these when given) }. Returns { items, alreadyMade, dropped, problems }.
 */
export function carryReport(prev, draft, day, ctx = {}) {
  const before = new Map();
  for (const s of (prev && prev.sections) || []) for (const it of s.items || []) before.set(it.id, it);
  const items = [];
  const alreadyMade = [];
  const dropped = [];
  const problems = [];
  const seen = new Set();
  for (const d of (draft && draft.items) || []) {
    const at = `${d.section} / ${d.id}`;
    if (seen.has(d.id)) { problems.push(`${at}: id appears twice in the draft`); continue; }
    seen.add(d.id);
    const old = before.get(d.id);
    const found = old && old.found ? old.found : day;
    const age = daysBetween(found, day) + 1;
    if (!Number.isFinite(age)) { problems.push(`${at}: age cannot be worked out (found ${found}, day ${day})`); continue; }
    const out = { ...d, found, age };
    if (d.made === true) { alreadyMade.push(out); continue; }
    if (age > CARRY_NORMAL) {
      const pr = proofOf(d.proof, ctx.freshIndex || ctx.index);
      const kind = d.section === 'shorts' ? 'short' : 'long';
      if (!risingOrOutside(d, pr.rows, day, kind)) problems.push(`${at}: day ${age} needs the item to still be rising, and it is not`);
      if (age > CARRY_MAX) {
        if (typeof d.keepReason !== 'string' || !d.keepReason.trim()) problems.push(`${at}: day ${age} is past ${CARRY_MAX} and needs a keepReason line`);
        let n = risingChannels(pr.rows, day, kind);
        if (d.section === 'trends') n = Math.max(n, freshOutsideHosts(d, day));
        if (n < CARRY_MIN_CHANNELS) problems.push(`${at}: day ${age} is past ${CARRY_MAX} and needs ${CARRY_MIN_CHANNELS} channels still beating their normal in the rising window (has ${n})`);
      }
    }
    items.push(out);
  }
  for (const [id] of before) if (!seen.has(id)) dropped.push({ id, why: "not in today's draft" });
  return { items, alreadyMade, dropped, problems };
}

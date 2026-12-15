// Start a new week's draft from the week before, under the carry-over rule (owner, 7 Dec 2026).
//
//   node tools/carry.mjs [YYYY-MM-DD]     the new week's Monday; this week's when left out
//
// It copies the newest earlier draft to sets/drafts/<monday>.json with every idea and Short marked
// `carried`, leaves a gallery behind and takes out a countdown that has passed (lib/carry.mjs).
// It never writes over a draft that is already there. The copy is only the start: WEEKLY.md,
// "Carrying last week over", says what to take out and re-read before anything new is written.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/ledger.mjs';
import { carryOver } from '../lib/carry.mjs';
import { mondayOf } from '../lib/set.mjs';

const week = process.argv[2] || mondayOf(new Date().toISOString().slice(0, 10));
const dir = join(ROOT, 'sets', 'drafts');
const out = join(dir, `${week}.json`);
if (existsSync(out)) { console.error(`sets/drafts/${week}.json is already there. Carry on from it; nothing was written.`); process.exit(1); }
const earlier = readdirSync(dir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f) && f.slice(0, 10) < week).sort();
if (!earlier.length) { console.error('There is no earlier draft to start from: write this one from scratch.'); process.exit(1); }
const from = earlier.at(-1);
const last = JSON.parse(readFileSync(join(dir, from), 'utf8'));
let next;
try { next = carryOver(last, week); } catch (err) { console.error(err.message); process.exit(1); }
writeFileSync(out, `${JSON.stringify(next, null, 1)}\n`);
console.log(`Started sets/drafts/${week}.json from ${from}.`);
for (const s of next.sections) console.log(`  ${s.id}: ${(s.ideas || s.shorts || []).length} carried`);
const left = last.sections.filter((s) => !next.sections.some((n) => n.id === s.id)).map((s) => s.id);
if (left.length) console.log(`  left with ${last.week}: ${left.join(', ')} (a gallery is only made when asked for)`);
console.log('Next: take out what he has posted, what has faded and what has had its moment, re-read the rest, then write this week\'s new ideas with no "carried" field.');

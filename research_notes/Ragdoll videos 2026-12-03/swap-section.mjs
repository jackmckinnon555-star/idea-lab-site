// One-off, 3 Dec 2026: put the Ragdoll videos section where the Ragdoll Shorts section was in this
// week's draft, and keep a copy of what came out. Run from the project folder:
//   node "research_notes/Ragdoll videos 2026-12-03/swap-section.mjs"
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const draftFile = join(root, 'sets', 'drafts', '2026-11-30.json');
const kept = join(here, 'removed-shorts-section.json');
const draft = JSON.parse(readFileSync(draftFile, 'utf8'));
const next = JSON.parse(readFileSync(join(here, 'section.json'), 'utf8'));

const at = draft.sections.findIndex((s) => s.id === 'ragdoll-shorts');
const already = draft.sections.findIndex((s) => s.id === next.id);
if (at === -1 && already === -1) throw new Error('The draft has neither a ragdoll-shorts nor a ragdoll-videos section. Nothing was changed.');
if (at !== -1) {
  if (!existsSync(kept)) writeFileSync(kept, `${JSON.stringify(draft.sections[at], null, 1)}\n`);
  draft.sections[at] = next;
} else draft.sections[already] = next;          // run again after editing section.json: it replaces itself

const OLD = 'New on Thursday: a Ragdoll Shorts tab, Shorts ideas where a number climbs (1, then 10, then 1,000), each borrowing a ladder that is already big outside gaming.';
const NEW = 'New on Thursday: a Ragdoll videos tab, full-length video ideas for Ragdoll Lab where a number climbs (1, then 10, then 100). Each is a contest between friends that names the game and ends by sending the viewer to play it. The toys in the game could not be checked from here, so each card says what to check first.';
if (draft.summary.includes(OLD)) draft.summary = draft.summary.replace(OLD, NEW);
else if (!draft.summary.includes(NEW)) console.warn('The summary did not hold the Ragdoll Shorts sentence. Edit the summary by hand so it describes the Ragdoll videos tab.');

writeFileSync(draftFile, `${JSON.stringify(draft, null, 1)}\n`);
console.log(`Section ${next.id} is in the draft (${next.ideas.length} ideas). The old section is kept in ${kept}.`);

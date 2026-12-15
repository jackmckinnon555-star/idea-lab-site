// Which weekly run is due, and the claim that keeps two runs off the same week.
//
//   node tools/run.mjs                  say which run is due (changes nothing)
//   node tools/run.mjs start [--by "who"]   say which run is due and, unless the answer is STOP, claim it
//   node tools/run.mjs done             give the claim up: the run is over, finished or not
//
// The first line printed starts with FULL, UPDATE or STOP. FULL is the whole set ("The steps" in
// WEEKLY.md), UPDATE is the lighter one ("The Thursday update"), STOP means do nothing at all.
// The claim is one small file, data/run-claim.json. It goes stale by itself (CLAIM_HOURS), so a run
// that died never blocks the next one for long.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/ledger.mjs';
import { readRecord, setHash, status } from '../lib/record.mjs';
import { CLAIM_HOURS, whichRun } from '../lib/run.mjs';
import { mondayOf } from '../lib/set.mjs';

const [action = 'which', ...rest] = process.argv.slice(2);
const CLAIM_FILE = join(ROOT, 'data', 'run-claim.json');
const readClaim = () => {
  if (!existsSync(CLAIM_FILE)) return null;
  try { return JSON.parse(readFileSync(CLAIM_FILE, 'utf8')); } catch { return { at: '', by: 'an unreadable claim file' }; }
};

if (action === 'done') {
  if (existsSync(CLAIM_FILE)) { rmSync(CLAIM_FILE); console.log('The claim is given up: this run is over.'); } else console.log('No claim was in place.');
  process.exit(0);
}
if (action !== 'which' && action !== 'start') { console.error(`Unknown action "${action}". Use start, done, or nothing.`); process.exit(1); }

const now = new Date();
const week = mondayOf(now.toISOString().slice(0, 10));
const entry = readRecord()[week];
// The week went online if the record has an online date for it, even when the set file has changed
// since (a later local publish, or a deploy that failed): that is still the update, never a second full set.
const online = entry?.online?.on || null;
const changed = Boolean(online) && status(entry, setHash(week)) === 'local';
const draft = existsSync(join(ROOT, 'sets', 'drafts', `${week}.json`));
const run = whichRun({ now, week, online, changed, draft, claim: readClaim() });

console.log(`${run.kind.toUpperCase()}: ${run.why}`);
if (run.stale_claim) console.log(`(An old claim was found and ignored: it was more than ${CLAIM_HOURS} hours old or unreadable.)`);
if (action === 'start' && run.kind !== 'stop') {
  const byAt = rest.indexOf('--by');
  const by = (byAt === -1 ? '' : rest[byAt + 1] || '').trim() || 'a run with no name';
  writeFileSync(CLAIM_FILE, `${JSON.stringify({ at: now.toISOString(), by, week, kind: run.kind }, null, 1)}\n`);
  console.log(`Claimed for ${by}. When the run is over, finished or not: npm run week:done`);
}

// Step three of the weekly run, after the draft is written: collect what its ideas need to be judged
// on, then refit the models so every ingredient the draft names is tested.
//
//   node tools/evidence.mjs [week]        week is the Monday (YYYY-MM-DD); left out, the newest draft
//   node tools/evidence.mjs --full        also re-read his whole back catalogue (about 25 minutes)
//   node tools/evidence.mjs --no-pull     refit only, from what is already saved
//
// It does these, in order, one at a time (never two YouTube reads at once):
//   1. his back catalogue with views, from his channel's public search (a light top-up unless --full)
//   2. who is posting each idea's topic this month (the draft's "search" questions on YouTube), and the
//      recent uploads of the channels behind those videos, from their public feeds
//   3. is each game still popular: the year's most-viewed videos for the same questions with their
//      upload months (tools/pull-search.mjs; also a gallery section's reference searches), and the
//      player count of every idea that names a counter (tools/pull-players.mjs)
//   4. what is on All Out, when the draft has a "games" section: copied from the allout-genres
//      collector's newest sample, no network (tools/pull-allout.mjs)
//   5. refits every model (tools/fit-model.mjs)
//
// The reads are public pages with no sign-in, paced, and stop by themselves if a site starts refusing.
// A read that fails is reported and the run carries on with what is already saved.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/ledger.mjs';

const args = process.argv.slice(2);
const draftsDir = join(ROOT, 'sets', 'drafts');
const week = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
const draftFile = join(draftsDir, `${week || readdirSync(draftsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)?.slice(0, 10)}.json`);
const draft = existsSync(draftFile) ? JSON.parse(readFileSync(draftFile, 'utf8')) : { sections: [] };
const run = (tool, list = []) => execFileSync(process.execPath, [join(ROOT, 'tools', tool), ...list], { stdio: 'inherit' });
const failed = [];
if (!args.includes('--no-pull')) {
  try { run('pull-catalog.mjs', ['ssundee', ...(args.includes('--full') ? ['--full'] : [])]); } catch { failed.push('his back catalogue'); }
  try { run('pull-market.mjs', week ? [week] : []); } catch { failed.push('the market read'); }
  try { run('pull-search.mjs', week ? [week] : []); } catch { failed.push('the dated searches (is each game still being watched)'); }
  try { run('pull-players.mjs', week ? [week] : []); } catch { failed.push('the player counts'); }
  if ((draft.sections || []).some((s) => s.kind === 'games')) { try { run('pull-allout.mjs'); } catch { failed.push('the All Out game list'); } }
}
run('fit-model.mjs');
if (failed.length) console.log(`\n! Could not refresh ${failed.join(' or ')} today; the models used the last saved read. Say so in the set summary.`);
console.log('\nNext: "npm run week:check" and read what each idea\'s backing says before settling the order.');

// The owner's sign-off on a week that is online.
//
//   node tools/confirm.mjs [week] [--note "what they said"]   record that the owner looked at the live set and confirmed it
//   node tools/confirm.mjs --status                           list every week: local only, online, or confirmed
//
// `week` is the Monday (YYYY-MM-DD); left out, it is the newest published set.
//
// This records a person's decision. Run it only when the owner has said, in their own words, that
// they have looked at the live page and it is right. Never run it on your own judgement.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/ledger.mjs';
import { markConfirmed, readRecord, setHash, status } from '../lib/record.mjs';
import { weekTitle } from '../lib/set.mjs';

const args = process.argv.slice(2);
const weeks = readdirSync(join(ROOT, 'sets')).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).map((f) => f.slice(0, 10)).sort();
const WORDS = { local: 'not online as it now stands', online: 'online, waiting for the owner to view and confirm it', confirmed: 'online and confirmed by the owner' };

if (args.includes('--status')) {
  const record = readRecord();
  for (const w of weeks) {
    const entry = record[w];
    const s = status(entry, setHash(w));
    const when = s === 'local' ? '' : `  (online ${entry.online.on}${s === 'confirmed' ? `, confirmed ${entry.confirmed.on}` : ''})`;
    console.log(`${w}  ${WORDS[s]}${when}`);
  }
  if (!weeks.length) console.log('No published sets yet.');
  process.exit(0);
}

const week = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)) || weeks.at(-1);
if (!week || !weeks.includes(week)) { console.error(`No published set${week ? ` for ${week}` : ''}.`); process.exit(1); }
const noteAt = args.indexOf('--note');
const note = noteAt === -1 ? '' : (args[noteAt + 1] || '').trim();
try {
  const entry = markConfirmed(week, { on: new Date().toISOString().slice(0, 10), hash: setHash(week), note });
  console.log(`Recorded: the owner confirmed the ${weekTitle(week)} set on ${entry.confirmed.on} (online since ${entry.online.on}).`);
} catch (err) {
  console.error(`${err.message}\nPut it online first: npm run deploy -- --prod`);
  process.exit(1);
}

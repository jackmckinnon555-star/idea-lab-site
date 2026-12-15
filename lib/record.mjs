// What happened to each published week after it was written: when it went online, and when the owner
// looked at the live page and confirmed it. Kept in sets/record.json.
//
// Both marks carry a fingerprint of the set file, so "online" and "confirmed" always mean this exact
// set. If a set is written again, it goes back to "local" until it is put online and confirmed again.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './ledger.mjs';

export const RECORD_FILE = join(ROOT, 'sets', 'record.json');

/** A short fingerprint of a published set file, or null when there is no such set. */
export function setHash(week, dir = join(ROOT, 'sets')) {
  const file = join(dir, `${week}.json`);
  return existsSync(file) ? createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 12) : null;
}
export const readRecord = (file = RECORD_FILE) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {});
const save = (record, file) => writeFileSync(file, `${JSON.stringify(record, null, 1)}\n`);

/** 'local' (not online as it now stands), 'online' (live, not yet confirmed) or 'confirmed'. */
export function status(entry, hash) {
  if (!hash || entry?.online?.set !== hash) return 'local';
  return entry.confirmed?.set === hash ? 'confirmed' : 'online';
}

/** Called by the deploy tool once the live address has passed its checks. Keeps the first day this exact set went online. */
export function markOnline(week, { on, hash }, file = RECORD_FILE) {
  const record = readRecord(file);
  const entry = record[week] || {};
  if (entry.online?.set !== hash) entry.online = { on, set: hash };
  record[week] = entry;
  save(record, file);
  return entry;
}

/** The owner's sign-off. Refused for a set that is not online as it now stands: there is nothing to have looked at. */
export function markConfirmed(week, { on, hash, note = '' }, file = RECORD_FILE) {
  const record = readRecord(file);
  const entry = record[week] || {};
  if (status(entry, hash) === 'local') throw new Error(`The set for ${week} is not online as it now stands, so there is nothing to confirm yet.`);
  entry.confirmed = { on, set: hash, ...(note ? { note } : {}) };
  record[week] = entry;
  save(record, file);
  return entry;
}

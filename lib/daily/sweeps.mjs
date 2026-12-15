import { outlierRuns } from '../ledger.mjs';

const DAY_MS = 86400000;
const UNIT_DAYS = { second: 0, minute: 0, hour: 0, day: 1, week: 7, month: 30, year: 365 };

function isDay(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));
}
function shift(day, back) {
  return new Date(Date.parse(day + 'T00:00:00Z') - back * DAY_MS).toISOString().slice(0, 10);
}

/** "3 days ago" -> the day it was posted, or null when the age is not of that plain form. */
export function postedDay(ageText, sweepDay) {
  if (typeof ageText !== 'string' || !isDay(sweepDay)) return null;
  const m = /^\s*(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago\s*$/i.exec(ageText);
  if (!m) return null;
  return shift(sweepDay, Number(m[1]) * UNIT_DAYS[m[2].toLowerCase()]);
}

/** Rows from Outlier Trends runs dated `day` (or up to maxAgeDays earlier), split long / Shorts. */
export function sweepsFor(day, { maxAgeDays = 0 } = {}) {
  const out = { long: [], short: [], runs: [] };
  if (!isDay(day)) return out;
  const from = shift(day, maxAgeDays);
  const runs = outlierRuns().filter((r) => r.day >= from && r.day <= day).sort((a, b) => (a.run < b.run ? -1 : a.run > b.run ? 1 : 0));
  for (const { run, day: runDay, rows } of runs) {
    out.runs.push(run);
    const shortRun = run.endsWith('-shorts');
    for (const r of rows || []) {
      const short = shortRun || r.short === true;
      (short ? out.short : out.long).push({ ...r, run, posted: postedDay(r.age, runDay) });
    }
  }
  return out;
}

/** id -> row; where an id repeats, the newest run wins. */
export function rowIndex(runsRows) {
  const m = new Map();
  for (const r of runsRows || []) {
    const had = m.get(r.id);
    if (!had || String(r.run || '') >= String(had.run || '')) m.set(r.id, r);
  }
  return m;
}

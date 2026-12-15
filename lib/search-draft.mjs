// Which weekly draft tools/pull-search.mjs reads its questions from.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The week's draft (named, or the newest in draftsDir). With --extra and no such draft, an empty one,
 * so only the extra questions are asked (the daily report has no weekly draft).
 */
export function weekDraft(draftsDir, week, { extra } = {}) {
  const w = week || (existsSync(draftsDir) ? readdirSync(draftsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)?.slice(0, 10) : undefined);
  const p = w ? join(draftsDir, `${w}.json`) : null;
  if (p && existsSync(p)) return { week: w, draft: JSON.parse(readFileSync(p, 'utf8')) };
  if (extra) return { week: w || null, draft: { sections: [] } };
  throw new Error(`No weekly draft ${p || 'in ' + draftsDir}`);
}

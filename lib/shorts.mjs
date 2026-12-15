// Shorts: reading what YouTube lists for a question, and the escalation ladder a Shorts idea carries.
//
// A Shorts idea here is a count that grows ("1, then 10, then 1,000"). The ladder is the idea: each
// rung says how many and what happens, and the last rung is the pay-off the whole Short is cut for.

/** "3.6K views" / "12M views" / "1.2B views" / "No views" as a number (YouTube's own rounding). */
export function shownNumber(text) {
  const m = /([\d.,]+)\s*([KMB])?\s*views?/i.exec(String(text || ''));
  if (!m) return 0;
  const n = Number(m[1].replace(/,/g, ''));
  const mult = { K: 1e3, M: 1e6, B: 1e9 }[String(m[2] || '').toUpperCase()] || 1;
  return Number.isFinite(n) ? Math.round(n * mult) : 0;
}

/** A count as YouTube would show it: 99.1M, 3.6K. */
export function shownViews(n) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(n >= 1e10 ? 0 : 1).replace(/\.0$/, '')}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e8 ? 0 : 1).replace(/\.0$/, '')}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '')}K`;
  return String(n);
}

/** One listed Short out of YouTube's results data, or null when it carries no video id. */
export function shortRow(s) {
  const id = s?.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId;
  if (!/^[\w-]{11}$/.test(id || '')) return null;
  const label = String(s.accessibilityText || '');
  const title = String(s.overlayMetadata?.primaryText?.content || label.replace(/,\s*[\d.,]+\s*(?:thousand|million|billion)?\s*views?.*$/i, '')).trim();
  const viewsText = String(s.overlayMetadata?.secondaryText?.content || '').trim();
  // The label reads "Title, 3.6 thousand views, 14 hours ago - play Short": the age is its last part.
  const age = /views?,\s*([^,]+?)\s*-\s*play Short\s*$/i.exec(label);
  return { video_id: id, title, views_text: viewsText || null, views_shown: shownNumber(viewsText), age_text: age ? age[1] : null };
}

/**
 * A rung's count as a number: "1" is 1, "1,000" and "1K" are 1000, "$1M" is 1000000, "100%" is 100.
 * Null when the rung has no number in it (a size, a name). A letter only multiplies when it ends the
 * word: "10 Minutes" is 10.
 */
export function rungCount(text) {
  const m = /(\d[\d,]*(?:\.\d+)?)(?:\s*(thousand|million|billion|[kmb])(?![a-z]))?/i.exec(String(text ?? ''));
  if (!m) return null;
  const value = Number(m[1].replace(/,/g, ''));
  const unit = String(m[2] || '').toLowerCase();
  const mult = { k: 1e3, thousand: 1e3, m: 1e6, million: 1e6, b: 1e9, billion: 1e9 }[unit] || 1;
  return Number.isFinite(value) ? value * mult : null;
}

export const MIN_RUNGS = 3;
export const MAX_RUNG_TEXT = 110;
// A Short is one gag: the ladder is read in seconds, so each rung is one short line.
const HURT = /\b(blood|bloody|gore|gory|guts|organs?|bones? (?:break|snap)|scream(?:s|ing)?|beg(?:s|ging)?|cry(?:ing)?|pain|corpse|dead bod|kill(?:s|ed|ing)?|murder|tortur\w*|dismember\w*|decapitat\w*)\b/i;

/**
 * What is wrong with an idea's ladder (a Short's, or a full-length video's). Empty means it may be shown.
 * A rung is { n, text }: the count as it reads on screen ("1", "10", "1,000") and what happens.
 */
export function ladderProblems(idea) {
  const out = [];
  const rungs = idea?.ladder;
  if (!Array.isArray(rungs) || rungs.length < MIN_RUNGS) return [`needs a ladder of at least ${MIN_RUNGS} rungs (each { n, text })`];
  const counts = [];
  for (const [k, r] of rungs.entries()) {
    if (!r || typeof r.n !== 'string' || !r.n.trim()) { out.push(`rung ${k + 1} has no count (n)`); continue; }
    if (typeof r.text !== 'string' || !r.text.trim()) out.push(`rung ${k + 1} does not say what happens`);
    else if (r.text.length > MAX_RUNG_TEXT) out.push(`rung ${k + 1} is ${r.text.length} characters (keep it under ${MAX_RUNG_TEXT}: one line on screen)`);
    counts.push(rungCount(r.n));
  }
  // The count has to grow, or it is not an escalation. Rungs with no number in them (a size, a name) are left alone.
  const numbered = counts.filter((c) => c != null);
  for (let k = 1; k < numbered.length; k += 1) if (numbered[k] <= numbered[k - 1]) { out.push('the ladder\'s counts do not grow from rung to rung'); break; }
  if (typeof idea.payoff !== 'string' || !idea.payoff.trim()) out.push('no pay-off (the last shot, in one line)');
  // House rule: slapstick only. A dummy that is hurt, or reacts as if it is, is not for this audience.
  const words = [idea.title, idea.payoff, ...(idea.alt_titles || []), ...rungs.map((r) => r?.text)].join(' ');
  const hurt = HURT.exec(words);
  if (hurt) out.push(`reads as hurt or gore ("${hurt[0]}"). Keep it crash-test slapstick: no blood, no pain`);
  return out;
}

/** How a listed set of Shorts on one angle reads: how many, how many are big, and the biggest. */
export function angleRow(row, asks, exactById = new Map()) {
  let re = null;
  try { re = row.match ? new RegExp(row.match, 'i') : null; } catch { re = null; }
  const seen = new Map();
  for (const a of asks) for (const r of a.rows || []) if ((!re || re.test(r.title || '')) && !seen.has(r.video_id)) seen.set(r.video_id, r);
  const on = [...seen.values()].map((r) => { const v = exactById.get(r.video_id); return { ...r, views: v ? v.views : r.views_shown, exact: Boolean(v), channel: v?.channel || null, published: v?.published || null, duration_sec: v?.duration_sec || null }; }).sort((a, b) => b.views - a.views);
  return { listed: on.length, past_1m: on.filter((r) => r.views >= 1e6).length, past_10m: on.filter((r) => r.views >= 1e7).length, top: on[0] || null };
}

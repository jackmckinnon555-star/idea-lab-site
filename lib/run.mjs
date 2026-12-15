// Which weekly run is due, and whether one is already under way.
//
// One scheduled task does both of the week's runs (the full set, and the lighter update), and a
// person can start either by hand in a session. So the run is chosen by where the week stands, not
// by the day, and a run in progress leaves a claim so a second one does not write the same week.

/** A claim older than this is a run that died: it no longer stops anything. */
export const CLAIM_HOURS = 8;

/**
 * @param now    the moment of asking
 * @param week   this week's Monday, YYYY-MM-DD
 * @param online the day this week's set went online (the record's online date); null when it never went online
 * @param changed whether the set file has changed since that version went online (a later local
 *               publish, or a deploy that failed): the week still went online, so it is an update, not a new set
 * @param draft  whether a draft for this week exists
 * @param claim  { at, by } left by a run that has started, or null
 * @returns { kind: 'full' | 'update' | 'stop', why, resume, stale_claim }
 */
export function whichRun({ now, week, online = null, changed = false, draft = false, claim = null }) {
  let stale = false;
  if (claim) {
    const began = Date.parse(claim.at);
    const hours = (now.getTime() - began) / 3600e3;
    if (Number.isFinite(began) && hours >= 0 && hours < CLAIM_HOURS) {
      return { kind: 'stop', resume: false, stale_claim: false, why: `another run of this week's set began at ${claim.at} (${claim.by || 'no name given'}) and has not finished. Do not start a second one.` };
    }
    stale = true;
  }
  const out = (kind, why, resume = false) => ({ kind, why, resume, stale_claim: stale });
  const today = now.toISOString().slice(0, 10);
  if (online) {
    if (online === today) return out('stop', `the set for the week of ${week} went online today. There is nothing to update yet.`);
    if (changed) return out('update', `an earlier version of the set for the week of ${week} went online on ${online}; the set has changed since and is not online as it now stands. Do the update, then publish and deploy.`);
    return out('update', `the set for the week of ${week} has been online since ${online}. Add what has risen since.`);
  }
  if (draft) return out('full', `no set for the week of ${week} is online, but a draft for it exists. Carry on from the draft; do not start it again.`, true);
  return out('full', `no set for the week of ${week} is online and no draft exists. Write the whole set.`);
}

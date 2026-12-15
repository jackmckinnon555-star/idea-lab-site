import test from 'node:test';
import assert from 'node:assert/strict';
import { CLAIM_HOURS, whichRun } from '../lib/run.mjs';

const at = (iso) => new Date(iso);
const base = { week: '2026-12-07', online: null, draft: false, claim: null };

test('a week with no set online gets the full run, on a Monday and on any later day', () => {
  const monday = whichRun({ ...base, now: at('2026-12-07T16:20:00Z') });
  assert.equal(monday.kind, 'full');
  assert.equal(monday.resume, false);
  const thursday = whichRun({ ...base, now: at('2026-12-10T16:20:00Z') });
  assert.equal(thursday.kind, 'full');
  assert.match(thursday.why, /no set for the week of 2026-12-07 is online/);
});

test('a draft with no set online means the full run carries on from the draft', () => {
  const r = whichRun({ ...base, draft: true, now: at('2026-12-08T16:20:00Z') });
  assert.equal(r.kind, 'full');
  assert.equal(r.resume, true);
  assert.match(r.why, /draft/);
});

test('a week whose set went online on an earlier day gets the lighter update', () => {
  const r = whichRun({ ...base, online: '2026-12-07', draft: true, now: at('2026-12-10T16:20:00Z') });
  assert.equal(r.kind, 'update');
  assert.match(r.why, /online since 2026-12-07/);
});

test('a set that went online today is left alone', () => {
  const r = whichRun({ ...base, online: '2026-12-07', draft: true, now: at('2026-12-07T23:00:00Z') });
  assert.equal(r.kind, 'stop');
  assert.match(r.why, /went online today/);
});

test('a run another session has begun is not started a second time', () => {
  const r = whichRun({ ...base, claim: { at: '2026-12-07T13:40:00Z', by: 'a session by hand' }, now: at('2026-12-07T16:20:00Z') });
  assert.equal(r.kind, 'stop');
  assert.match(r.why, /a session by hand/);
  assert.match(r.why, /2026-12-07T13:40:00Z/);
});

test('a claim older than its limit is stale and does not stop a run', () => {
  const old = new Date(at('2026-12-10T16:20:00Z').getTime() - (CLAIM_HOURS + 1) * 3600e3).toISOString();
  const r = whichRun({ ...base, online: '2026-12-07', draft: true, claim: { at: old, by: 'a run that died' }, now: at('2026-12-10T16:20:00Z') });
  assert.equal(r.kind, 'update');
  assert.equal(r.stale_claim, true);
});

test('a claim with no readable time is treated as stale, never as a block for ever', () => {
  const r = whichRun({ ...base, claim: { at: 'not a time', by: '?' }, now: at('2026-12-07T16:20:00Z') });
  assert.equal(r.kind, 'full');
  assert.equal(r.stale_claim, true);
});

// Thursday rehearsal, finding 4: a later local publish or a failed deploy changes the set file after it
// went online. The week still went online on an earlier day, so the run is the update, never a second full set.
test('a week that went online on an earlier day and has changed since still gets the update', () => {
  const r = whichRun({ ...base, online: '2026-12-07', changed: true, draft: true, now: at('2026-12-10T16:20:00Z') });
  assert.equal(r.kind, 'update');
  assert.match(r.why, /an earlier version of the set for the week of 2026-12-07 went online on 2026-12-07/);
  assert.match(r.why, /publish and deploy/);
});

test('a changed set that went online today is still left alone', () => {
  const r = whichRun({ ...base, online: '2026-12-07', changed: true, draft: true, now: at('2026-12-07T23:00:00Z') });
  assert.equal(r.kind, 'stop');
  assert.match(r.why, /went online today/);
});

test('a live claim still stops a changed set that went online earlier', () => {
  const r = whichRun({ ...base, online: '2026-12-07', changed: true, claim: { at: '2026-12-10T15:00:00Z', by: 'the Thursday run' }, now: at('2026-12-10T16:20:00Z') });
  assert.equal(r.kind, 'stop');
  assert.match(r.why, /the Thursday run/);
});

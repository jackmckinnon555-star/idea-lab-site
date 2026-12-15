// The replay (Task 10): the gates run over the real sweeps of 2 and 14 Dec 2026, with a candidate item
// built for each named subject from the sweep rows whose titles name it. Skipped when the Outlier
// Trends data folder (or one of its runs) is missing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { sourceDir } from '../lib/ledger.mjs';
import { excluded } from '../lib/daily/exclude.mjs';
import { REPLAY_RUNS, REPLAY_SUBJECTS, replay, replayLines } from '../tools/daily.mjs';

const dataDir = join(sourceDir('outlierTrends'), 'data');
const missing = !REPLAY_RUNS.every((r) => existsSync(join(dataDir, r, 'rows.json')));
const opts = { skip: missing ? 'Outlier Trends sweeps are not here' : false };
let cached = null;
const results = () => (cached ||= replay());

test('Mario Kart World, Bee Swarm Simulator, Bloons TD 6 and mobile ad puzzle all fail', opts, () => {
  for (const name of ['Mario Kart World', 'Bee Swarm Simulator', 'Bloons TD 6', 'mobile ad puzzle']) {
    const r = results().find((x) => x.subject === name);
    assert.ok(r, `${name} was replayed`);
    assert.equal(r.ok, false, `${name} must fail`);
    assert.ok(r.reasons.length > 0, `${name} says why`);
  }
});

test('every named subject gets a printed verdict', opts, () => {
  const lines = replayLines(results());
  assert.equal(REPLAY_SUBJECTS.length, 10);
  for (const s of REPLAY_SUBJECTS) {
    const line = lines.find((l) => l.startsWith(s.subject + ' '));
    assert.ok(line, `a line for ${s.subject}`);
    assert.match(line, new RegExp(`\\b${s.section}\\b`));
    assert.match(line, /\d+ channels?\s+at 2x\+/);
    assert.match(line, /\b(rising|not rising)\b/);
    assert.match(line, /(passes|fails: .+)$/);
  }
});

test('no excluded row (trailer, codes, tutorial) is counted toward any subject', opts, () => {
  for (const r of results()) {
    for (const row of r.counted) assert.equal(excluded(row, { section: r.section }), null, `${r.subject}: ${row.id} ${row.title}`);
    for (const row of r.left) assert.ok(excluded(row, { section: r.section }), `${r.subject}: ${row.id} was left out for a reason`);
  }
  // Steal an Egg's outliers are mostly codes and guide videos: the replay must leave those out.
  const [egg] = replay({ subjects: [{ subject: 'Steal an Egg', section: 'roblox', action: 'play', match: /steal an egg/i }] });
  assert.ok(egg.left.length > 0, 'some Steal an Egg rows are left out');
  assert.ok(egg.left.some((r) => /codes?\b/i.test(r.title)), 'a codes video is among them');
  for (const row of egg.counted) assert.equal(excluded(row, { section: 'roblox' }), null, row.title);
  assert.ok(!egg.reasons.some((p) => /is excluded/.test(p)), egg.reasons.join('; '));
});

test('the positive cases the design names: DONT SLIP in roblox and the Jupiter Incident in trends pass', opts, () => {
  const slip = results().find((x) => x.subject === 'DONT SLIP');
  assert.equal(slip.section, 'roblox');
  assert.ok(slip.channels >= 3, `DONT SLIP has ${slip.channels} channels`);
  assert.equal(slip.ok, true, slip.reasons.join('; '));
  const jup = results().find((x) => x.subject === 'Jupiter Incident');
  assert.equal(jup.section, 'trends');
  assert.equal(jup.ok, true, jup.reasons.join('; '));
});

test('a publisher trailer and a GTA guide fail, their trailer and guide videos left out', opts, () => {
  for (const name of ['Ananta (publisher trailer)', 'GTA 6 guides']) {
    const r = results().find((x) => x.subject === name);
    assert.ok(r, `${name} was replayed`);
    assert.equal(r.ok, false, `${name} must fail`);
    assert.ok(r.left.length > 0, `${name}: some rows are left out by the exclusion filter`);
  }
  const trailer = results().find((x) => x.subject === 'Ananta (publisher trailer)');
  assert.ok(trailer.left.some((row) => /trailer/i.test(row.title)), 'the trailer is left out');
  assert.ok(!trailer.counted.some((row) => /trailer/i.test(row.title)), 'no trailer is counted');
});

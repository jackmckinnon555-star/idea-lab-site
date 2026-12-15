import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BudgetError, RefusedError, isoSeconds, quotaDay, ytClient } from '../lib/youtube.mjs';
import { scrub } from '../lib/secret.mjs';

const KEY = `AIza${'x'.repeat(35)}`;
const answer = (status, body) => ({ status, json: async () => body });

test('the key travels in a header, never in the address, and nothing saved contains it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'yt-'));
  const seen = [];
  const yt = ytClient({ key: KEY, budgetDir: dir, fetchImpl: async (url, opts) => { seen.push({ url, opts }); return answer(200, { items: [{ id: 'abcdefghijk', snippet: { title: 'T', channelTitle: 'C', channelId: 'UC1', publishedAt: '2026-11-20T10:00:00Z' }, statistics: { viewCount: '1234' }, contentDetails: { duration: 'PT2M5S' }, status: { madeForKids: false } }] }); } });
  const [v] = await yt.videos(['abcdefghijk']);
  assert.equal(v.views, 1234);
  assert.equal(v.duration_sec, 125);
  assert.ok(!seen[0].url.includes(KEY));
  assert.equal(seen[0].opts.headers['x-goog-api-key'], KEY);
  for (const f of readdirSync(dir)) assert.ok(!readFileSync(join(dir, f), 'utf8').includes(KEY));
  assert.equal(yt.spent(), 1);
});

test('a call that would pass the daily budget is refused before it is sent', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'yt-'));
  let sent = 0;
  const yt = ytClient({ key: KEY, budgetDir: dir, cap: 150, fetchImpl: async () => { sent += 1; return answer(200, { items: [] }); } });
  await yt.search('bloop');
  await assert.rejects(() => yt.search('bloop again'), BudgetError);
  assert.equal(sent, 1);
  assert.equal(yt.spent(), 100);
});

test('a refusal is its own error and never carries the key', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'yt-'));
  const yt = ytClient({ key: KEY, budgetDir: dir, fetchImpl: async () => answer(403, { error: { errors: [{ reason: 'quotaExceeded' }] } }) });
  await assert.rejects(() => yt.videos(['abcdefghijk']), (e) => e instanceof RefusedError && /quotaExceeded/.test(e.message) && !e.message.includes(KEY));
  const down = ytClient({ key: KEY, budgetDir: dir, fetchImpl: async () => { throw new Error(`could not reach https://x.test/?key=${KEY}`); } });
  await assert.rejects(() => down.videos(['abcdefghijk']), (e) => !e.message.includes(KEY));
});

test('running out of quota closes the day; any other refusal writes a STOP file and nothing more is asked', async () => {
  const quota = mkdtempSync(join(tmpdir(), 'yt-'));
  let sent = 0;
  const spent = ytClient({ key: KEY, budgetDir: quota, fetchImpl: async () => { sent += 1; return answer(403, { error: { errors: [{ reason: 'quotaExceeded' }] } }); } });
  await assert.rejects(() => spent.videos(['abcdefghijk']), RefusedError);
  await assert.rejects(() => spent.videos(['abcdefghijk']), BudgetError);
  assert.equal(sent, 1);
  assert.ok(!readdirSync(quota).includes('STOP-youtube.txt'));

  const blocked = mkdtempSync(join(tmpdir(), 'yt-'));
  sent = 0;
  const bad = ytClient({ key: KEY, budgetDir: blocked, fetchImpl: async () => { sent += 1; return answer(403, { error: { errors: [{ reason: 'accessNotConfigured' }] } }); } });
  await assert.rejects(() => bad.videos(['abcdefghijk']), RefusedError);
  assert.ok(readdirSync(blocked).includes('STOP-youtube.txt'));
  assert.ok(!readFileSync(join(blocked, 'STOP-youtube.txt'), 'utf8').includes(KEY));
  // A fresh client in the same folder, with a working network, still asks nothing.
  const next = ytClient({ key: KEY, budgetDir: blocked, fetchImpl: async () => { sent += 1; return answer(200, { items: [] }); } });
  await assert.rejects(() => next.videos(['abcdefghijk']), (e) => e instanceof RefusedError && /STOP/.test(e.message));
  assert.equal(sent, 1);
});

test('durations, the quota day and scrubbing', () => {
  assert.equal(isoSeconds('PT1H2M3S'), 3723);
  assert.equal(isoSeconds('PT45S'), 45);
  assert.equal(isoSeconds('nonsense'), 0);
  assert.equal(quotaDay(new Date('2026-12-03T05:00:00Z')), '2026-12-02');
  assert.equal(scrub(`key=${KEY}&x=1`), 'key=[key]&x=1');
  assert.ok(!scrub(`header ${KEY}`).includes(KEY));
});

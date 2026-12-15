import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { markConfirmed, markOnline, readRecord, setHash, status } from '../lib/record.mjs';

const scratch = () => mkdtempSync(join(tmpdir(), 'idea-lab-record-'));

test('a set is local until it goes online, then waits for the owner, then is confirmed', () => {
  const dir = scratch();
  const file = join(dir, 'record.json');
  try {
    writeFileSync(join(dir, '2026-12-07.json'), '{"week":"2026-12-07"}');
    const hash = setHash('2026-12-07', dir);
    assert.match(hash, /^[0-9a-f]{12}$/);
    assert.equal(status(readRecord(file)['2026-12-07'], hash), 'local');
    markOnline('2026-12-07', { on: '2026-12-07', hash }, file);
    assert.equal(status(readRecord(file)['2026-12-07'], hash), 'online');
    markConfirmed('2026-12-07', { on: '2026-12-08', hash, note: 'looks right' }, file);
    const entry = readRecord(file)['2026-12-07'];
    assert.equal(status(entry, hash), 'confirmed');
    assert.deepEqual(entry.confirmed, { on: '2026-12-08', set: hash, note: 'looks right' });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a set that is not online cannot be confirmed', () => {
  const dir = scratch();
  try {
    assert.throws(() => markConfirmed('2026-12-07', { on: '2026-12-08', hash: 'abcabcabcabc' }, join(dir, 'record.json')), /not online/);
    assert.equal(setHash('2026-12-07', dir), null);
    assert.equal(status(undefined, null), 'local');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('writing a set again takes it back to local, and a second deploy of the same set keeps its first day', () => {
  const dir = scratch();
  const file = join(dir, 'record.json');
  try {
    markOnline('2026-12-07', { on: '2026-12-07', hash: 'aaaaaaaaaaaa' }, file);
    markConfirmed('2026-12-07', { on: '2026-12-07', hash: 'aaaaaaaaaaaa' }, file);
    markOnline('2026-12-07', { on: '2026-12-09', hash: 'aaaaaaaaaaaa' }, file);
    assert.equal(readRecord(file)['2026-12-07'].online.on, '2026-12-07');
    assert.equal(status(readRecord(file)['2026-12-07'], 'aaaaaaaaaaaa'), 'confirmed');
    // The set was rewritten: neither mark covers the new file.
    assert.equal(status(readRecord(file)['2026-12-07'], 'bbbbbbbbbbbb'), 'local');
    markOnline('2026-12-07', { on: '2026-12-10', hash: 'bbbbbbbbbbbb' }, file);
    assert.equal(status(readRecord(file)['2026-12-07'], 'bbbbbbbbbbbb'), 'online');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

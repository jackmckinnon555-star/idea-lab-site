import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { weekDraft } from '../lib/search-draft.mjs';

test('pull-search: the named or newest week draft is read as before', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sd-'));
  writeFileSync(join(dir, '2026-12-07.json'), JSON.stringify({ sections: [{ id: 'old' }] }));
  writeFileSync(join(dir, '2026-12-14.json'), JSON.stringify({ sections: [{ id: 'new' }] }));
  assert.equal(weekDraft(dir, null, {}).draft.sections[0].id, 'new');
  assert.equal(weekDraft(dir, '2026-12-07', {}).draft.sections[0].id, 'old');
});

test('pull-search: with --extra and no week draft, only the extras are asked', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sd-'));
  assert.deepEqual(weekDraft(dir, '2026-12-16', { extra: 'x.json' }).draft, { sections: [] });
  assert.deepEqual(weekDraft(join(dir, 'missing'), null, { extra: 'x.json' }).draft, { sections: [] });
  assert.throws(() => weekDraft(dir, '2026-12-16', {}), /2026-12-16/);
});

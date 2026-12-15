import test from 'node:test';
import assert from 'node:assert/strict';
import { loadFormats, checkPitch } from '../lib/daily/formats.mjs';

const formats = [{ id: 'f1', pattern: 'Last one standing on [hazard] wins', kind: 'game', proof: [{ id: 'abc', channel: 'one', multiple: 3.2, source: 'https://www.youtube.com/watch?v=abc' }, { id: 'def', channel: 'two', multiple: 2.4, source: 'https://www.youtube.com/watch?v=def' }] }];
const ctx = { formats, sourceTitles: ['I Turned Every Animal Into Candy'] };
const good = { audience: 'ssundee', title: 'Last One On The Melting Floor Wins', line: 'Everyone starts on ice and the floor melts.', format: 'f1' };

test('a valid pitch passes', () => {
  assert.deepEqual(checkPitch(good, ctx), []);
});

test('a pitch whose format is not in the bank fails', () => {
  assert.ok(checkPitch({ ...good, format: 'nope' }, ctx).some((p) => /format/.test(p)));
  const noProof = { formats: [{ ...formats[0], proof: [] }], sourceTitles: [] };
  assert.ok(checkPitch(good, noProof).some((p) => /proof/.test(p)));
});

test('an unknown audience fails', () => {
  assert.ok(checkPitch({ ...good, audience: 'nobody' }, ctx).some((p) => /audience/.test(p)));
});

test('"I Turned Every Brainrot Into Candy" against source "I Turned Every Animal Into Candy" fails as a one-word swap', () => {
  const p = { ...good, title: 'I Turned Every Brainrot Into Candy' };
  assert.ok(checkPitch(p, ctx).some((m) => /one-word swap/.test(m)));
  assert.deepEqual(checkPitch({ ...good, title: 'I Turned Every Brainrot Into Candy And Sold It' }, ctx), []);
});

test('a pitch for audience "allout-game" titled after an existing game\'s name fails', () => {
  const p = { ...good, audience: 'allout-game', title: 'Bloons TD 6 But In A Pool' };
  assert.ok(checkPitch(p, ctx).some((m) => /existing game/.test(m)));
  assert.deepEqual(checkPitch({ ...good, audience: 'allout-game', title: 'Wall Walkers' }, ctx), []);
});

test('title and line longer than the word limit fail', () => {
  const long = Array.from({ length: 31 }, (_, i) => 'w' + i).join(' ');
  assert.ok(checkPitch({ ...good, title: long }, ctx).some((m) => /title/.test(m)));
  assert.ok(checkPitch({ ...good, line: long }, ctx).some((m) => /line/.test(m)));
});

test('a banned theme word fails', () => {
  assert.ok(checkPitch({ ...good, title: 'Escape The Demon Floor' }, ctx).some((m) => /demon/.test(m)));
});

test('the seeded bank loads, each format with proof, real ids, multiples and sources', () => {
  const bank = loadFormats();
  assert.ok(bank.length >= 2);
  for (const f of bank) {
    assert.ok(['video', 'game', 'short'].includes(f.kind), f.id);
    assert.ok(f.proof.length >= 2, f.id);
    for (const p of f.proof) {
      assert.ok(p.id && p.channel && p.multiple >= 2 && /^https:\/\/www\.youtube\.com\/watch\?v=/.test(p.source) && /^\d{4}-\d{2}-\d{2}/.test(p.sweep), f.id + ' ' + p.id);
    }
  }
});

test('the game-name check matches whole words, not letters inside other words', () => {
  const c = { ...ctx, notNew: ['Bee', 'Bloons TD 6'] };
  const p = (title) => ({ ...good, audience: 'allout-game', title });
  assert.deepEqual(checkPitch(p('Beetle Derby'), c), []);
  assert.ok(checkPitch(p('Bee Hive Rush'), c).some((m) => /existing game/.test(m)));
});

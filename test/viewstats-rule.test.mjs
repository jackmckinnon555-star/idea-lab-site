// Two rules the owner set on 14 Dec 2026: an idea that cites fewer than two ViewStats outliers says so
// at the head of its caution, and the weekly check warns when a standing section is short of twenty.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NOT_VIEWSTATS, viewstatsProblems, shortSections } from '../lib/set.mjs';

const A = 'AAAAAAAAAAA', B = 'BBBBBBBBBBB', C = 'CCCCCCCCCCC';
// A and B are sweep rows (ViewStats multiples); C is only in a scan, so it is not a ViewStats outlier.
const ledger = new Map([
  [A, [{ views: 100, multiple: 5, multiple_by: 'viewstats', from: 'outliers' }]],
  [B, [{ views: 200, multiple: 3, multiple_by: 'viewstats', from: 'outliers' }]],
  [C, [{ views: 300, multiple: 4, multiple_by: 'own_count', from: 'pull x.json' }]],
]);
const draft = (sections) => ({ sections });
const lane = (ideas, id = 'ssundee') => ({ id, kind: 'lane', ideas });

test('two outliers across why_now, case and outside need no flag, and may still carry one by judgement', () => {
  const idea = { id: 'two', why_now: `{m:${A}} and {v:${A}}`, outside: [{ text: `{m:${B}}` }] };
  assert.deepEqual(viewstatsProblems(draft([lane([idea])]), ledger), []);
  // The code cannot tell whether an outlier is on the idea's own game or recent enough; the writer can.
  const flagged = { ...idea, caution: `${NOT_VIEWSTATS}its outliers are on other games` };
  assert.deepEqual(viewstatsProblems(draft([lane([flagged])]), ledger), []);
});

test('fewer than two outliers needs the flag; the same id twice and non-sweep ids do not count', () => {
  const idea = { id: 'one', why_now: `{m:${A}} again {m:${A}}`, case: `{m:${C}}` };
  const [p] = viewstatsProblems(draft([{ id: 'all-out-games', kind: 'games', ideas: [idea] }]), ledger);
  assert.match(p, /all-out-games \/ one: cites 1 ViewStats outlier\b/);
  assert.match(p, /Not aligned with evidence from ViewStats: /);
  assert.deepEqual(viewstatsProblems(draft([lane([{ ...idea, caution: `${NOT_VIEWSTATS}Roblox charts` }])]), ledger), []);
  // The flag must start the caution exactly.
  assert.equal(viewstatsProblems(draft([lane([{ ...idea, caution: `Note. ${NOT_VIEWSTATS}x` }])]), ledger).length, 1);
});

test('only lane and games sections are held to it', () => {
  const idea = { id: 'none', why_now: 'no outliers' };
  assert.deepEqual(viewstatsProblems(draft([{ id: 'spot', kind: 'spotlight', ideas: [idea] }, { id: 's', kind: 'shorts', shorts: [] }]), ledger), []);
  assert.equal(viewstatsProblems(draft([lane([idea], 'ssundee-plus')]), ledger).length, 1);
});

test('a standing section short of twenty is named with its count', () => {
  const ideas = (n) => Array.from({ length: n }, (_, k) => ({ id: `i${k}` }));
  const set = { sections: [lane(ideas(20)), lane(ideas(17), 'ssundee-plus'), { id: 'all-out-games', kind: 'games', ideas: ideas(3) }, { id: 'spot', kind: 'spotlight', ideas: ideas(1) }] };
  const out = shortSections(set);
  assert.equal(out.length, 2);
  assert.match(out[0], /ssundee-plus: 17 ideas, short of 20/);
  assert.match(out[1], /all-out-games: 3 ideas, short of 20/);
  assert.deepEqual(shortSections({ sections: [lane(ideas(20)), lane(ideas(21), 'ssundee-plus')] }), []);
});

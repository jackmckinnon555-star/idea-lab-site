import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSet } from '../lib/set.mjs';
import { carriedLabel, freshLabel } from '../lib/fresh.mjs';

const idea = (over = {}) => ({ id: 'egg-heist', title: 'Whoever STEALS The Most Eggs Wins in Roblox', format: 'steal the most', lead: { video_id: 'AAAAAAAAAAA' }, ...over });
const week = (w, ideas) => ({ week: w, summary: 's', created_at: 'now', sections: [{ id: 'ssundee', kind: 'lane', name: 'SSundee', title: 't', intro: 'i', ideas }] });
const lastWeek = [week('2026-11-30', [idea()])];
const said = (ideas, earlier = lastWeek) => checkSet(week('2026-12-07', ideas), { earlier }).filter((p) => /built on the same video|too close to|carried/.test(p));

test('an idea repeated from an earlier week is refused, by its lead video or by its title', () => {
  assert.ok(said([idea()]).some((p) => /egg-heist: built on the same video as/.test(p)));
  assert.ok(said([idea({ lead: { video_id: 'BBBBBBBBBBB' } })]).some((p) => /egg-heist: too close to/.test(p)));
});

test('an idea carried over, and marked with the week it first appeared, is allowed', () => {
  assert.deepEqual(said([idea({ carried: '2026-11-30' })]), []);
});

test('an idea carried for a third week is allowed against every week that held it', () => {
  const two = [...lastWeek, week('2026-12-07', [idea({ carried: '2026-11-30' })])];
  const problems = checkSet(week('2026-12-14', [idea({ carried: '2026-11-30' })]), { earlier: two }).filter((p) => /built on the same video|too close to|carried/.test(p));
  assert.deepEqual(problems, []);
});

test('carried has to name an earlier Monday whose set really holds the idea', () => {
  assert.ok(said([idea({ carried: 'last week' })]).some((p) => /carried must be the Monday/.test(p)));
  assert.ok(said([idea({ carried: '2026-12-01' })]).some((p) => /carried must be the Monday/.test(p)));
  assert.ok(said([idea({ carried: '2026-12-07' })]).some((p) => /not an earlier week/.test(p)));
  assert.ok(said([idea({ carried: '2026-11-23' })]).some((p) => /has no idea with that id/.test(p)));
  // a new id cannot borrow the mark to get an old idea past the rule
  const renamed = said([idea({ id: 'egg-heist-again', carried: '2026-11-30' })]);
  assert.ok(renamed.some((p) => /has no idea with that id/.test(p)));
  assert.ok(renamed.some((p) => /built on the same video as/.test(p)));
});

test('a carried idea is still refused when it copies a different idea of an earlier week', () => {
  const earlier = [week('2026-11-30', [idea(), idea({ id: 'other', title: 'Something Else Entirely In Minecraft', format: 'other', lead: { video_id: 'CCCCCCCCCCC' } })])];
  const problems = said([idea({ carried: '2026-11-30', lead: { video_id: 'CCCCCCCCCCC' } })], earlier);
  assert.ok(problems.some((p) => /built on the same video as "Something Else Entirely In Minecraft"/.test(p)));
});

test('the tag on a card: the day for an idea added after Monday, "New this week" only in a week that carries ideas over', () => {
  const plain = week('2026-12-07', [idea({ id: 'a' }), idea({ id: 'b', added: '2026-12-10' })]);
  assert.equal(freshLabel(plain.sections[0].ideas[0], plain), '');
  assert.equal(freshLabel(plain.sections[0].ideas[1], plain), 'New Thursday');
  const carrying = week('2026-12-07', [idea({ id: 'a', carried: '2026-11-30' }), idea({ id: 'b' }), idea({ id: 'c', added: '2026-12-10' })]);
  assert.equal(freshLabel(carrying.sections[0].ideas[0], carrying), '');
  assert.equal(freshLabel(carrying.sections[0].ideas[1], carrying), 'New this week');
  assert.equal(freshLabel(carrying.sections[0].ideas[2], carrying), 'New Thursday');
  // a carried Short counts as carrying too
  const shorts = { week: '2026-12-07', sections: [{ id: 's', kind: 'shorts', shorts: [{ id: 'x', carried: '2026-11-30' }, { id: 'y' }] }] };
  assert.equal(freshLabel(shorts.sections[0].shorts[1], shorts), 'New this week');
});

test('the quiet note on a carried idea says the week it comes from', () => {
  assert.equal(carriedLabel({ carried: '2026-11-30' }), 'Carried over from 30 Nov');
  assert.equal(carriedLabel({ carried: '2026-12-07' }), 'Carried over from 7 Dec');
  assert.equal(carriedLabel({}), '');
  assert.equal(carriedLabel({ carried: 'nonsense' }), '');
});

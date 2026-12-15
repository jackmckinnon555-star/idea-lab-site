// A new week starts from the week before (owner, 7 Dec 2026): what still holds comes along, marked
// with the Monday it first appeared. This is the copy that starts the draft; the weekly check
// (test/carried.test.mjs) is what lets a carried idea past the no-repeat rule.
import test from 'node:test';
import assert from 'node:assert/strict';
import { carryOver } from '../lib/carry.mjs';

const last = () => ({ week: '2026-11-30', created_at: 'then', summary: 'Last week.', sections: [
  { id: 'ssundee', kind: 'lane', name: 'SSundee', ideas: [{ id: 'a', title: 'A', added: '2026-12-04' }, { id: 'b', title: 'B', carried: '2026-11-23' }] },
  { id: 'event', kind: 'spotlight', name: 'Event', overview: { what: 'An event.', countdown: { to: '2026-12-05T19:00:00Z', label: 'The event' } }, ideas: [{ id: 'e', title: 'E', when: 'Sat 5 Dec' }] },
  { id: 'ragdoll-shorts', kind: 'shorts', name: 'Shorts', shorts: [{ id: 's1', title: 'S' }] },
  { id: 'monster-thumbnails', kind: 'gallery', name: 'Thumbnails', picks: [{ video_id: 'x' }] },
] });

test('an idea comes along from the report just before, marked with that Monday, and loses its mid-week mark', () => {
  const next = carryOver(last(), '2026-12-07');
  assert.equal(next.week, '2026-12-07');
  assert.ok(!('created_at' in next));
  const lane = next.sections.find((s) => s.id === 'ssundee');
  assert.deepEqual(lane.ideas.map((i) => [i.id, i.carried, 'added' in i]), [['a', '2026-11-30', false]]);
  assert.equal(next.sections.find((s) => s.id === 'ragdoll-shorts').shorts[0].carried, '2026-11-30');
  assert.equal(next.sections.find((s) => s.id === 'event').ideas[0].carried, '2026-11-30');
});

test('an idea already carried once is left behind: one report back only (owner, 14 Dec 2026)', () => {
  const lane = carryOver(last(), '2026-12-07').sections.find((s) => s.id === 'ssundee');
  assert.ok(!lane.ideas.some((i) => i.id === 'b'));
});

test('a one-week tab with nothing left comes out; the two channel sections and the games section stay', () => {
  const from = last();
  from.sections[1].ideas[0].carried = '2026-11-23';
  from.sections[2].shorts[0].carried = '2026-11-23';
  from.sections.push({ id: 'all-out-games', kind: 'games', name: 'All Out games', ideas: [{ id: 'g', carried: '2026-11-23' }] });
  from.sections.push({ id: 'ssundee-plus', kind: 'lane', name: 'SSundee Plus', ideas: [{ id: 'p', carried: '2026-11-23' }] });
  assert.deepEqual(carryOver(from, '2026-12-07').sections.map((s) => s.id), ['ssundee', 'all-out-games', 'ssundee-plus']);
});

test('a gallery is not carried: it is only ever made when asked for', () => {
  assert.deepEqual(carryOver(last(), '2026-12-07').sections.map((s) => s.id), ['ssundee', 'event', 'ragdoll-shorts']);
});

test('a countdown whose moment is behind the new week comes out, and one still ahead stays', () => {
  assert.ok(!('countdown' in carryOver(last(), '2026-12-07').sections.find((s) => s.id === 'event').overview));
  const ahead = last();
  ahead.sections[1].overview.countdown.to = '2026-12-12T19:00:00Z';
  assert.equal(carryOver(ahead, '2026-12-07').sections.find((s) => s.id === 'event').overview.countdown.to, '2026-12-12T19:00:00Z');
});

test('the new week has to be a Monday after the week it starts from', () => {
  assert.throws(() => carryOver(last(), '2026-11-30'), /later Monday/);
  assert.throws(() => carryOver(last(), '2026-12-08'), /later Monday/);
  assert.throws(() => carryOver(last(), 'next week'), /later Monday/);
});

test('the week it starts from is left exactly as it was', () => {
  const from = last();
  const before = JSON.stringify(from);
  carryOver(from, '2026-12-07');
  assert.equal(JSON.stringify(from), before);
});

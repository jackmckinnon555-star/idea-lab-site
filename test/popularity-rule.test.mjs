// The "lost its players" rule: how far a game is off its own best, how big it still is, and which way it is going.

import test from 'node:test';
import assert from 'node:assert/strict';
import { BIG_PLAYERS, bestLevelShare, change30, dayNumber, popularityFor } from '../lib/popularity.mjs';

const today = dayNumber('2026-12-02');
const ctxWith = (key, now) => ({
  byQuery: new Map(),
  games: new Map([[key, [{ key, read_at: '2026-12-02', page: 'https://example.test/game', now: { players: now, what: 'playing now' } }]]]),
  today,
  curve: null,
  days: new Map(),
  rows: [],
});

test('a game far below its best but still very large is past its peak, not dropped, and its direction is stated', () => {
  const ctx = ctxWith('roblox:1', 400000);
  const p = popularityFor(ctx, {
    players: {
      roblox: '1',
      reads: [{ on: '2026-09-19', players: 14300000, what: 'highest day', source: 'https://example.test/peak' }],
      trend30: { change: -0.42, source: 'https://example.test/trend' },
    },
  });
  assert.ok(400000 >= BIG_PLAYERS);
  assert.equal(p.big, true);
  assert.equal(p.faded, false);
  assert.equal(p.past_peak, true);
  assert.equal(p.cooling, true);
  assert.equal(p.baseline, 'peak');
  assert.ok(p.rule_share < 0.05);
  assert.equal(p.direction.players, -0.42);
  assert.equal(p.direction.source, 'https://example.test/trend');
});

test('a small game far below its best month has lost its players', () => {
  const ctx = ctxWith('roblox:2', 3000);
  const p = popularityFor(ctx, { players: { roblox: '2', reads: [{ on: '2026-08', players: 300000, kind: 'month', what: 'average players that month', source: 'https://example.test/m' }] } });
  assert.equal(p.big, false);
  assert.equal(p.faded, true);
  assert.equal(p.past_peak, false);
  assert.equal(p.baseline, 'best-month');
  assert.equal(p.fall.players.then, 300000);
});

test('one reading says nothing about the fall or the direction', () => {
  const ctx = ctxWith('roblox:3', 50000);
  const p = popularityFor(ctx, { players: { roblox: '3' } });
  assert.equal(p.faded, false);
  assert.equal(p.cooling, false);
  assert.equal(p.past_peak, false);
  assert.equal(p.rule_share, null);
  assert.equal(p.direction.players, null);
});

test('a month average is preferred to a single high day, and the 30-day change needs a reading about a month back', () => {
  const series = [
    { day: 0, players: 900000, kind: 'read' },
    { day: 40, players: 200000, kind: 'month' },
    { day: 70, players: 100000, kind: 'live' },
  ];
  const best = bestLevelShare(series);
  assert.equal(best.baseline, 'best-month');
  assert.equal(best.then, 200000);
  assert.equal(best.share, 0.5);
  assert.equal(change30(series), -0.5);
  assert.equal(change30([{ day: 0, players: 5 }, { day: 5, players: 4 }]), null);
});

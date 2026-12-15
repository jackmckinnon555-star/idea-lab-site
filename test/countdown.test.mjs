// A live countdown to a dated event, on its own spotlight tab only.

import test from 'node:test';
import assert from 'node:assert/strict';
import { countdownBlock, countdownProblems } from '../lib/countdown.mjs';
import { clockText } from '../site/countdown.js';

const c = { to: '2026-12-05T19:00:00Z', label: 'Out of Time, the Chapter 7 finale', when: 'Sat 5 Dec, 2:00 PM ET', note: 'Doors 1:20 PM ET. One time only.', source: 'https://www.fortnite.com/news/x', live_minutes: 60 };

test('a countdown prints the time in words and carries the exact moment for the page script', () => {
  const html = countdownBlock(c);
  assert.match(html, /data-countdown="2026-12-05T19:00:00Z"/);
  assert.match(html, /data-live="60"/);
  assert.match(html, /Sat 5 Dec, 2:00 PM ET/); // what a reader sees before the script runs, or without it
  assert.match(html, /Out of Time, the Chapter 7 finale/);
  assert.match(html, /href="https:\/\/www\.fortnite\.com\/news\/x"/);
  assert.equal(countdownBlock(null), '');
});

test('a countdown shows on its own tab only: there is no strip for other pages', async () => {
  const mod = await import('../lib/countdown.mjs');
  assert.equal(mod.countdownStrip, undefined);
  const { readFileSync } = await import('node:fs');
  const render = readFileSync(new URL('../lib/render.mjs', import.meta.url), 'utf8');
  assert.equal(render.match(/countdownBlock\(/g).length, 1); // drawn once, on the spotlight tab
});

test('a countdown needs an exact moment, a label, the time in words and a source', () => {
  assert.deepEqual(countdownProblems(c), []);
  const bad = countdownProblems({ to: '5 Dec 2pm', label: '', when: '', source: 'nope' });
  for (const k of ['"to"', '"label"', '"when"', 'source']) assert.ok(bad.some((p) => p.includes(k)), `expected a problem about ${k}`);
});

test('the clock counts days down to seconds, says when it is on, then that it has happened', () => {
  const to = Date.parse('2026-12-05T19:00:00Z');
  assert.equal(clockText(to, to - (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000), '2d 03h 04m 05s');
  assert.equal(clockText(to, to - 65 * 1000), '0d 00h 01m 05s');
  assert.equal(clockText(to, to + 60 * 1000, 60), 'On now');
  assert.equal(clockText(to, to + 61 * 60 * 1000, 60), 'It has happened');
  assert.equal(clockText(NaN, to), '');
});

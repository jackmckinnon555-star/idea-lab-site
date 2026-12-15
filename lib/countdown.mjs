// A live countdown to a dated event. The page is built once, so the HTML prints the time in words
// (what a reader sees without scripts) and carries the exact moment; site/app.js turns it into a clock.

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MOMENT = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?Z$/;

/** What is wrong with a countdown in a draft: { to, label, when, source, note?, live_minutes? }. */
export function countdownProblems(c) {
  const problems = [];
  if (!MOMENT.test(c?.to || '') || Number.isNaN(Date.parse(c.to))) problems.push('a countdown needs "to": the exact moment in UTC, like 2026-12-05T19:00:00Z');
  if (!c?.label) problems.push('a countdown needs a "label" (what happens then)');
  if (!c?.when) problems.push('a countdown needs "when": the time in words, as its source gives it');
  if (!/^https?:\/\//.test(c?.source || '')) problems.push('a countdown needs a source link for its time');
  return problems;
}

/** The block at the top of a spotlight tab. */
export function countdownBlock(c) {
  if (!c) return '';
  return `<div class="count" data-countdown="${esc(c.to)}" data-live="${Number(c.live_minutes) || 60}">
<span class="kind">Countdown</span>
<b class="clock">${esc(c.when)}</b>
<span class="count-what">${esc(c.label)} · <span class="count-when">${esc(c.when)}</span><span class="count-local"></span></span>
<small>${c.note ? `${esc(c.note)} ` : ''}<a href="${esc(c.source)}" target="_blank" rel="noopener">Source for the time</a></small>
</div>`;
}
// A countdown shows on its own tab only: no strip on any other page (owner, 2 Dec 2026).

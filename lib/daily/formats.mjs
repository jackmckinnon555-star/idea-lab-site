// The format bank: formats that have worked, each with the proof videos that show it.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { AUDIENCES, TAP_LINE_WORDS } from './rules.mjs';
import { loadConfig } from './gates.mjs';
import { bannedTheme } from '../themes.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const words = (s) => String(s ?? '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
export const MIN_FORMAT_PROOF = 2;
const count = (s) => String(s ?? '').trim().split(/\s+/).filter(Boolean).length;

export function loadFormats() {
  return JSON.parse(readFileSync(join(root, 'data', 'formats.json'), 'utf8'));
}

/** True when two titles differ by one word or fewer (a swap, an add or a drop). */
function oneWordApart(a, b) {
  const A = new Set(words(a));
  const B = new Set(words(b));
  if (!A.size || !B.size) return false;
  const onlyA = [...A].filter((w) => !B.has(w)).length;
  const onlyB = [...B].filter((w) => !A.has(w)).length;
  return Math.max(onlyA, onlyB) <= 1;
}

/** What is wrong with a pitch, as a list of plain problems (empty when it is fine). */
export function checkPitch(pitch, ctx = {}) {
  const problems = [];
  const formats = ctx.formats || [];
  const fmt = formats.find((f) => f.id === pitch.format);
  if (!fmt) problems.push(`format "${pitch.format}" is not in the format bank`);
  else {
    // A format is proven by two or more sourced videos; one hit is not a pattern.
    const n = (Array.isArray(fmt.proof) ? fmt.proof : []).filter((x) => x && x.id && x.source).length;
    if (n < MIN_FORMAT_PROOF) problems.push(`format "${pitch.format}" has ${n} sourced proof video${n === 1 ? '' : 's'}; a format needs ${MIN_FORMAT_PROOF} proof videos`);
  }
  if (!AUDIENCES.includes(pitch.audience)) problems.push(`audience "${pitch.audience}" is not one of ${AUDIENCES.join(', ')}`);
  if (count(pitch.title) > TAP_LINE_WORDS) problems.push(`title is over ${TAP_LINE_WORDS} words`);
  if (count(pitch.line) > TAP_LINE_WORDS) problems.push(`line is over ${TAP_LINE_WORDS} words`);
  for (const src of ctx.sourceTitles || []) {
    if (oneWordApart(pitch.title, src)) { problems.push(`title "${pitch.title}" is a one-word swap of the source title "${src}"`); break; }
  }
  if (pitch.audience === 'allout-game') {
    const notNew = ctx.notNew || loadConfig('not-new.json');
    const t = ' ' + words(pitch.title).join(' ') + ' ';
    const hit = notNew.find((n) => words(n).length && t.includes(' ' + words(n).join(' ') + ' '));
    if (hit) problems.push(`title is named after an existing game (${hit})`);
  }
  for (const [k, text] of [['title', pitch.title], ['line', pitch.line]]) {
    const w = bannedTheme(text);
    if (w) problems.push(`${k} uses a banned theme word: ${w}`);
  }
  return problems;
}

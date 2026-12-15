// Our own record of how many people are in each Roblox game, one line per read (tools/log-players.mjs).
// Roblox publishes no history, so this is the only way to say where a game stood a month ago.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Every saved read: [{ t, universe, place, name, playing, visits }], oldest first. */
export function readLog(dir) {
  if (!existsSync(dir)) return [];
  const rows = [];
  for (const f of readdirSync(dir).filter((x) => /^\d{4}-\d{2}\.jsonl$/.test(x)).sort()) {
    for (const line of readFileSync(join(dir, f), 'utf8').split('\n')) {
      if (!line.trim()) continue;
      try { const r = JSON.parse(line); if (r.t && r.place && r.playing >= 0) rows.push(r); } catch { /* a half-written line is skipped */ }
    }
  }
  return rows.sort((a, b) => (a.t < b.t ? -1 : 1));
}

const median = (list) => { const s = [...list].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** One figure a day for each game (the middle read of that day): Map('roblox:<place>' -> [{ day, players }]). */
export function dailyByGame(rows) {
  const byGame = new Map();
  for (const r of rows) {
    const key = `roblox:${r.place}`;
    const day = String(r.t).slice(0, 10);
    if (!byGame.has(key)) byGame.set(key, new Map());
    const days = byGame.get(key);
    if (!days.has(day)) days.set(day, []);
    days.get(day).push(r.playing);
  }
  const out = new Map();
  for (const [key, days] of byGame) out.set(key, [...days].sort().map(([day, list]) => ({ day, players: Math.round(median(list)) })));
  return out;
}

/** The best calendar month in a daily series (needs ten days in the month): { month, players } or null. */
export function bestMonth(daily) {
  const months = new Map();
  for (const d of daily) { const m = d.day.slice(0, 7); if (!months.has(m)) months.set(m, []); months.get(m).push(d.players); }
  let best = null;
  for (const [month, list] of months) {
    if (list.length < 10) continue;
    const players = Math.round(list.reduce((s, v) => s + v, 0) / list.length);
    if (!best || players > best.players) best = { month, players, days: list.length };
  }
  return best;
}

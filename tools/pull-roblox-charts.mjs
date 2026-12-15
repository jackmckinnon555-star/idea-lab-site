// What is on Roblox's own charts right now: the games with the most players and the ones rising.
//
//   node tools/pull-roblox-charts.mjs
//
// Reads Roblox's public charts (the same lists its Charts page shows, no sign-in), then each game's
// creation date from the public games API, so a game that is new and already large stands out.
// The same answer carries how many a server holds, who made the game and its page text; those are
// kept too (lib/risers.mjs's gameDetails), at no extra request, for the riser list.
// A handful of requests, paced. A refusal (403 or 429) stops the run.
// Output: data/pulls/<today>/roblox-charts.json.
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/ledger.mjs';
import { gameDetails } from '../lib/risers.mjs';

const today = new Date().toISOString().slice(0, 10);
const UA = 'idea-lab-site/0.1 (research tool)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SORTS = [['top-playing-now', 'Top playing now'], ['top-trending', 'Top trending'], ['up-and-coming', 'Up and coming']];
const session = randomUUID();
class Refused extends Error {}
const getJson = async (url) => {
  const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/json' } });
  if (res.status === 403 || res.status === 429) throw new Refused(`${new URL(url).host} answered ${res.status}`);
  if (res.status !== 200) throw new Error(`${url} answered ${res.status}`);
  return res.json();
};

const games = new Map();
const sorts = [];
try {
  for (const [id, label] of SORTS) {
    const url = `https://apis.roblox.com/explore-api/v1/get-sort-content?sessionId=${session}&sortId=${id}&device=all&country=all`;
    let list = [];
    try { list = (await getJson(url)).games || []; } catch (e) { if (e instanceof Refused) throw e; console.error(`  ${label}: ${e.message}`); }
    sorts.push({ id, label, page: `https://www.roblox.com/charts#/sortName/${id}`, games: list.length });
    list.forEach((g, k) => {
      if (g.isSponsored) return;
      if (!games.has(g.universeId)) games.set(g.universeId, { universe: g.universeId, place: g.rootPlaceId, name: g.name, playing: g.playerCount, up: g.totalUpVotes, down: g.totalDownVotes, genre: g.genreL1 || null, maturity: g.contentMaturity || null, ranks: {} });
      games.get(g.universeId).ranks[id] = k + 1;
    });
    console.log(`  ${String(list.length).padStart(3)} games   ${label}`);
    await sleep(900);
  }
  // Creation date and visits, 50 games a request.
  const ids = [...games.keys()];
  for (let i = 0; i < ids.length; i += 50) {
    const data = (await getJson(`https://games.roblox.com/v1/games?universeIds=${ids.slice(i, i + 50).join(',')}`)).data || [];
    for (const d of data) { const g = games.get(d.id); if (g) { const kept = gameDetails(d); Object.assign(g, kept, { playing: kept.playing ?? g.playing }); } }
    await sleep(900);
  }
} catch (e) {
  if (!(e instanceof Refused)) throw e;
  console.error(`${e.message}: stopping here. Nothing more is asked today.`);
}
const now = Date.parse(`${today}T00:00:00Z`);
const list = [...games.values()].map((g) => ({ ...g, page: `https://www.roblox.com/games/${g.place}`, age_days: g.created ? Math.round((now - Date.parse(`${g.created}T00:00:00Z`)) / 86400000) : null })).sort((a, b) => (b.playing ?? 0) - (a.playing ?? 0));
const dir = join(ROOT, 'data', 'pulls', today);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'roblox-charts.json'), JSON.stringify({ what: "Roblox's public charts at the moment of the read, with each game's creation date", read_at: today, at: new Date().toISOString(), source: 'https://www.roblox.com/charts', sorts, games: list }, null, 1));
const young = list.filter((g) => g.age_days != null && g.age_days <= 60);
console.log(`Saved ${list.length} games to data/pulls/${today}/roblox-charts.json. Under 60 days old: ${young.length}.`);
for (const g of young.slice(0, 15)) console.log(`  ${String(g.playing).padStart(8)} playing, ${String(g.age_days).padStart(3)} days old   ${g.name}`);

// What an idea's viral thing connects to, counted from what we already hold: his own channel, the
// channels on the watchlist, and Roblox's charts. Nothing here is fetched; every count comes from a
// saved pull, so each can be traced back to where it was read.
import { watchlistHits } from './radar.mjs';

const tidy = (name) => String(name || '').replace(/\[[^\]]*\]/g, ' ').replace(/[^\p{L}\p{N}\s'&:!?+.-]/gu, ' ').replace(/\s+/g, ' ').trim();

/**
 * @param pattern   the viral thing's own words, as a pattern over titles and names (a topic's "match")
 * @param backing   the idea's backing rows; the first one marked `topic` is his record on this kind of video
 * @param catalog   his catalogue rows ({ id, title, views })
 * @param radar     the newest radar file ({ read_at, pages }) or null
 * @param charts    the newest Roblox chart read ({ read_at, games }) or null
 */
export function connectionsFor({ pattern = null, backing = [], catalog = [], radar = null, charts = null } = {}) {
  let re = null;
  try { re = pattern ? new RegExp(pattern, 'i') : null; } catch { re = null; }
  const kind = (backing || []).find((b) => b.topic && b.his) || null;
  const named = re ? (catalog || []).filter((r) => re.test(r.title || '')).sort((a, b) => b.views - a.views) : [];
  return {
    his: {
      kind: kind ? { label: kind.label, n: kind.his.n ?? 0, lift: kind.his.enough ? kind.his.lift : null } : null,
      named: named.length,
      best: named[0] ? { title: named[0].title, views: named[0].views, url: `https://www.youtube.com/watch?v=${named[0].id}` } : null,
    },
    watchlist: re && radar?.pages?.length ? { ...watchlistHits(radar.pages, re), read_at: radar.read_at || null } : null,
    roblox: re && charts?.games ? charts.games.filter((g) => re.test(g.name || '')).sort((a, b) => (b.playing ?? 0) - (a.playing ?? 0)).slice(0, 3)
      .map((g) => ({ name: tidy(g.name), playing: g.playing ?? null, age_days: g.age_days ?? null, url: g.page || null, read_at: charts.read_at || null })) : [],
  };
}

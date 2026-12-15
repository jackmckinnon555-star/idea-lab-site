// The pieces of tools/pull-players.mjs, with the network handed in (getJson, sleep) so tests never touch it.
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const pad = (n) => String(n).padStart(2, '0');
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;

/** Steam's release_date.date ("4 Dec, 2026" or "Dec 4, 2026") as YYYY-MM-DD; null when it names no single day. */
export function steamDate(text) {
  const s = String(text ?? '').trim().replace(/\./g, '');
  let d; let m; let y;
  let x = /^(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*,?\s+(\d{4})$/.exec(s);
  if (x) [, d, m, y] = x;
  else if ((x = /^([A-Za-z]{3})[A-Za-z]*\s+(\d{1,2}),?\s+(\d{4})$/.exec(s))) [, m, d, y] = x;
  else return null;
  const mo = MONTHS[m.toLowerCase()];
  const day = Number(d);
  if (!mo || day < 1 || day > 31) return null;
  const iso = `${y}-${pad(mo)}-${pad(day)}`;
  const t = new Date(iso + 'T00:00:00Z');
  return !Number.isNaN(t.getTime()) && t.getUTCDate() === day ? iso : null;
}

/** From an appdetails answer: { released, upcoming }. */
export function steamRelease(answer, id) {
  const rd = answer?.[String(id)]?.success ? answer[String(id)].data?.release_date : null;
  if (!rd) return { released: null, upcoming: false };
  return { released: steamDate(rd.date), upcoming: rd.coming_soon === true };
}

const keyOf = (p) => (p?.steam ? `steam:${p.steam}` : p?.roblox ? `roblox:${p.roblox}` : null);
function addWanted(wanted, counter, name, id) {
  const key = keyOf(counter);
  if (!key) return;
  if (!wanted.has(key)) wanted.set(key, { key, kind: key.split(':')[0], id: String(counter.steam || counter.roblox), name, ideas: [] });
  if (id && !wanted.get(key).ideas.includes(id)) wanted.get(key).ideas.push(id);
}

/** The games a weekly draft names in its ideas' `players` fields. */
export function wantedWeekly(draft) {
  const wanted = new Map();
  for (const section of draft?.sections || []) for (const idea of [...(section.ideas || []), ...(section.dropped || [])]) addWanted(wanted, idea.players, idea.game, idea.id);
  return wanted;
}

/**
 * The games a daily draft names (items' game.steam / game.roblox), plus every game of the earlier
 * players.json (`earlier`), so each is read again today and its record keeps growing.
 */
export function wantedDaily(draft, earlier) {
  const wanted = new Map();
  for (const it of draft?.items || []) {
    const g = it.game || {};
    if (g.steam != null) addWanted(wanted, { steam: g.steam }, g.name || it.subject, it.id);
    if (g.roblox != null) addWanted(wanted, { roblox: g.roblox }, g.name || it.subject, it.id);
  }
  for (const e of earlier?.games || []) {
    if (!e?.key || wanted.has(e.key)) continue;
    wanted.set(e.key, { key: e.key, kind: e.kind || e.key.split(':')[0], id: String(e.id ?? e.key.split(':')[1]), name: e.name, ideas: [...(e.ideas || [])] });
  }
  return wanted;
}

/** Today's file: the fresh reads, plus any entry already in today's file that was not read again. */
export function mergeToday(existing, fresh) {
  const got = new Set(fresh.map((g) => g.key));
  return [...fresh, ...((existing?.games) || []).filter((g) => g?.key && !got.has(g.key))];
}

/** One game read: live count, history, and for Steam the release date. Errors are kept on the entry. */
export async function readGame(g, { getJson, sleep = async () => {}, today, nowIso = () => new Date().toISOString(), nowMs = () => Date.now() }) {
  const out = { ...g, read_at: today, now: null, monthly: [], last30: null, history_source: null };
  try {
    if (g.kind === 'steam') {
      out.page = `https://store.steampowered.com/app/${g.id}/`;
      const live = await getJson(`https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${g.id}`);
      if (live?.response?.result === 1) out.now = { players: live.response.player_count, at: nowIso(), source: out.page, what: 'playing on Steam at the moment of the read' };
      await sleep(600);
      const rel = steamRelease(await getJson(`https://store.steampowered.com/api/appdetails?appids=${g.id}&filters=release_date`).catch(() => null), g.id);
      out.released = rel.released;
      if (rel.upcoming) out.upcoming = true;
      out.release_source = `https://store.steampowered.com/app/${g.id}/`;
      await sleep(600);
      // steamcharts: [[ms, players], ...] monthly for the past, daily then hourly for the last weeks. Empty when it does not track the game.
      const points = await getJson(`https://steamcharts.com/app/${g.id}/chart-data.json`).catch(() => []);
      if (Array.isArray(points) && points.length) {
        out.history_source = `https://steamcharts.com/app/${g.id}`;
        const byMonth = new Map();
        for (const [ms, n] of points) { const m = new Date(ms).toISOString().slice(0, 7); if (!byMonth.has(m)) byMonth.set(m, []); byMonth.get(m).push(n); }
        out.monthly = [...byMonth].sort().map(([month, list]) => [month, Math.round(mean(list))]);
        const cut = nowMs() - 30 * 86400000;
        const recent = points.filter(([ms]) => ms >= cut).map(([, n]) => n);
        if (recent.length >= 5) out.last30 = { players: Math.round(mean(recent)), points: recent.length, what: 'average players on Steam over the last 30 days' };
      }
    } else {
      out.page = `https://www.roblox.com/games/${g.id}`;
      const u = await getJson(`https://apis.roblox.com/universes/v1/places/${g.id}/universe`);
      await sleep(600);
      const d = (await getJson(`https://games.roblox.com/v1/games?universeIds=${u.universeId}`)).data?.[0];
      if (d) {
        out.name = d.name || out.name;
        out.now = { players: d.playing, at: nowIso(), source: out.page, what: 'playing on Roblox at the moment of the read' };
        out.visits = d.visits; out.created = (d.created || '').slice(0, 10); out.updated = (d.updated || '').slice(0, 10);
      }
    }
  } catch (e) {
    out.error = e.message;
  }
  return out;
}

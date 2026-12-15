// Does a game wear off? How his videos on one game run as he keeps making them.
//
// For every game with a handful of videos, each video gets its place in that game's run (1st, 2nd,
// 3rd...) and its result against his normal at the time. The study asks what each doubling of the
// count does to the result, comparing a game's later videos only with its own earlier ones, so a game
// that simply does well or badly throughout does not count as an age effect.
//
// The range comes from re-drawing whole games (not single videos), because one long series is one
// piece of evidence, not thirty. Nothing here reads the network.
import { quantile, rng, sum } from './stats.mjs';

export const MIN_PER_GAME = 3;   // a game needs this many videos to say anything about order
export const MAX_PER_GAME = 60;  // past this it is a platform (Among Us, Minecraft), and "his normal" is mostly made of it
export const MIN_GAMES = 8;

/** The game a title ends on ("... in Sky Factory 4"), lower-case, or null when the title does not say. */
export function gameOf(title) {
  const m = /\b(?:in|on) ((?:[A-Z0-9][\w'.:-]*)(?: (?:[A-Z0-9&][\w'.:-]*|of|the|a|an|and)){0,4})\s*[!?.]*\s*$/.exec(String(title || ''));
  return m ? m[1].toLowerCase().replace(/[!?.:]+$/, '') : null;
}

/** Among Us, Minecraft, Roblox and Fortnite are where he plays, not a game that can wear off: most of his normal is made of them. */
export const isPlatform = (name) => /^(?:modded |hardcore |ranked )?(?:among us|minecraft|roblox|fortnite(?: battle royale| arena)?|gta ?(?:5|v)?)$/.test(String(name || ''));
/** The game a title names, when it is a game and not a platform. */
export const gameKey = (title) => { const g = gameOf(title); return g && !isPlatform(g) ? g : null; };

const slopeOf = (games) => {
  let num = 0; let den = 0;
  for (const g of games) { num += g.num; den += g.den; }
  return den > 0 ? num / den : 0;
};

/**
 * @param rows    [{ title, resid, rank?, w? }]: `resid` is a log multiple of normal, `w` a weight (1 when absent)
 * @param opts.keyOf  row -> the game it belongs to (default: the game its title ends on)
 * @param opts.order  row -> a number that grows with time (default: upload rank)
 * @returns { enough, games, videos, per_doubling, lo, hi, p, real, slope, slope_sd }
 */
export function sequenceStudy(rows, { keyOf = (r) => gameKey(r.title), order = (r) => r.rank, minPerGame = MIN_PER_GAME, maxPerGame = MAX_PER_GAME, draws = 2000, seed = 31 } = {}) {
  const byGame = new Map();
  for (const r of rows) {
    if (!Number.isFinite(r.resid)) continue;
    const key = keyOf(r);
    if (!key) continue;
    if (!byGame.has(key)) byGame.set(key, []);
    byGame.get(key).push(r);
  }
  const games = [];
  for (const [key, list] of byGame) {
    if (list.length < minPerGame || list.length > maxPerGame) continue;
    list.sort((a, b) => order(a) - order(b));
    const pts = list.map((r, i) => ({ x: Math.log2(i + 1), y: r.resid, w: r.w ?? 1 }));
    const W = sum(pts.map((p) => p.w));
    if (!(W > 0)) continue;
    const mx = sum(pts.map((p) => p.w * p.x)) / W;
    const my = sum(pts.map((p) => p.w * p.y)) / W;
    games.push({ key, n: list.length, num: sum(pts.map((p) => p.w * (p.x - mx) * (p.y - my))), den: sum(pts.map((p) => p.w * (p.x - mx) ** 2)) });
  }
  const videos = sum(games.map((g) => g.n));
  if (games.length < MIN_GAMES) return { enough: false, games: games.length, videos };
  const slope = slopeOf(games);
  const rand = rng(seed);
  const boot = Array.from({ length: draws }, () => slopeOf(Array.from({ length: games.length }, () => games[Math.floor(rand() * games.length)])));
  const lo = quantile(boot, 0.05);
  const hi = quantile(boot, 0.95);
  const below = boot.filter((b) => b <= 0).length / draws;
  const m = sum(boot) / draws;
  const round = (v, d = 3) => Number(v.toFixed(d));
  return {
    enough: true, games: games.length, videos,
    per_doubling: round(Math.exp(slope)), lo: round(Math.exp(lo)), hi: round(Math.exp(hi)),
    p: round(Math.min(1, 2 * Math.min(below, 1 - below) + 1 / draws), 4),
    // "Real" means the whole likely range sits on one side of no effect.
    real: lo > 0 || hi < 0,
    slope: round(slope, 5), slope_sd: round(Math.sqrt(sum(boot.map((b) => (b - m) ** 2)) / draws), 5),
    longest: [...games].sort((a, b) => b.n - a.n).slice(0, 5).map((g) => ({ game: g.key, videos: g.n })),
  };
}

/**
 * What the study moves an estimate by, in logs, for his next video on a game he has made `k` videos on.
 * His record on the game is the average of videos 1..k; the next one sits later in the run than that
 * average, by this many doublings. Null when there is no real effect or no earlier video.
 */
export function sequenceShift(study, k) {
  if (!study?.enough || !study.real || !(k >= 1)) return null;
  let meanPlace = 0;
  for (let j = 1; j <= k; j++) meanPlace += Math.log2(j) / k;
  const doublings = Math.log2(k + 1) - meanPlace;
  return { shift: study.slope * doublings, variance: (study.slope_sd * doublings) ** 2, doublings: Number(doublings.toFixed(2)), videos: k };
}

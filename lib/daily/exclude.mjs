import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const PUBLISHERS = new Set(
  JSON.parse(readFileSync(join(here, '..', '..', 'config', 'publishers.json'), 'utf8')).map((s) => norm(s)),
);

// Order matters: the first match names the reason.
const NICHE_GAMES = JSON.parse(readFileSync(join(here, '..', '..', 'config', 'niche-games.json'), 'utf8')).map((g) => g.toLowerCase());
const cleanTitle = (row) => String(row?.title ?? '').toLowerCase().replace(/[\u2018\u2019]/g, "'");
// Games SSundee plays: a title naming one is never a niche mod video.
const PLAYED = /\b(minecraft|roblox|among us|garry'?s mod|gmod|fortnite|gta)\b/;
// "Mod" inside a game's own name is not a mod.
const GAME_NAMED_MOD = /\bgarry'?s mod\b/g;
// A mod video is left out only when its title names one of these and no game he plays.
const namesNicheGame = (row) => {
  const t = cleanTitle(row);
  return NICHE_GAMES.some((g) => new RegExp('(^|[^a-z0-9])' + g.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9])').test(t));
};
// "guide" counts only in a guide's shapes: "<qualifier> guide", "guide to/for/on", a title that starts with
// "guide", or "guide" closing a clause (before a separator or at the end). A role or a game is gameplay:
// "a tour guide", "the guide NPC", "spirit guide", and so are a "worst guide" challenge and a gift guide.
const TUTORIAL_WORDS = /\bhow to (get|unlock|beat|make|farm|level|rob|build|claim|install|find|fix|steal|raid|solve|download|complete|trigger|romance|sell|buy|set ?up|max|play (as|on))\b|\bhow to (do|start) (the|it)\b|\bhow to play\b.*\bon (pc|ps[45]|xbox|switch|mobile|any)\b|\b(full|complete|ultimate|beginner'?s?|best|quick|easy|money|robbery|heist|100%|starter|survival|farming|leveling|settings|locations?|quest)\s+guide\b|\bguide (to|for|on)\b|^\W*guide\b|(?<!\b(the|a|an|tour|spirit|worst|gift) )\bguide\s*([-:|(),!]|$)|\btips and tricks\b|\btutorial\b/;
const RULES = [
  ['trailer', /\b(trailer|teaser|gameplay reveal)\b/, /\b(remade|remake|recreated|recreating)\b/],
  ['announcement', /\b(announcement|announced|announces|reveal event|developer update)\b/],
  ['codes', /\bcodes\b|\b(new|working|all|promo|redeem)\s+code\b|\bcode\s+(new|working|all|promo|redeem)\b/],
  // A walkthrough of a Roblox or Minecraft game is gameplay he can play.
  ['tutorial', /\bwalkthrough\b/, null, (row) => /\b(minecraft|roblox)\b/.test(cleanTitle(row)) && !TUTORIAL_WORDS.test(cleanTitle(row))],
  ['tutorial', TUTORIAL_WORDS],
  ['mod', /\b(mods?|modded|modpack|mod pack)\b/, null, (row) => !namesNicheGame(row) || PLAYED.test(cleanTitle(row))],
  ['review', /\b(review|unboxing|first impressions)\b/],
  ['news', /\bbreaking news\b|^\s*breaking\s*[:\-]|\b(?!(?:with|the|of|in|on|to|about|for|and|a|an|from|by)\b)[a-z0-9]+\s+news\b|\bnews\s+(wave|roundup|update)\b|\bleaks?\b|\brumou?rs?\b|\bpatch notes\b/],
  ['music', /\b(music video|official video|lyric video|lyrics|official audio|soundtrack|ost)\b/],
];

/** null when the row may be used, otherwise the reason it is left out. */
export function excluded(row, { section } = {}) {
  const channel = norm(row?.channel);
  const title = cleanTitle(row);
  for (const [why, re, not, keep] of RULES) {
    if (why === 'music' && section === 'trends') continue;
    const t = why === 'mod' ? title.replace(GAME_NAMED_MOD, ' ') : title;
    if (re.test(t) && !(not && not.test(t)) && !(keep && keep(row))) return why;
  }
  if (channel && PUBLISHERS.has(channel)) return 'publisher';
  return null;
}

/** Every row the filter removes, with why. With { section: 'trends' } music rows stay (trends keep them). */
export function excludedList(rows, { section } = {}) {
  const out = [];
  for (const r of rows || []) {
    const why = excluded(r, { section });
    if (why) out.push({ id: r.id, title: r.title, channel: r.channel, why });
  }
  return out;
}

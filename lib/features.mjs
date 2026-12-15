// What the fit model knows about a video: one row of numbers per video, built the same way
// for his past uploads (from the watch notes) and for a new idea (from the attributes its author gives).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sourceDir } from './ledger.mjs';

const lines = (file) => readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));

export const PLATFORMS = ['Roblox', 'Minecraft', 'Among Us', 'All Out', 'Other game'];
export const FORMATS = ['race-or-challenge', 'versus', 'modded-or-custom-rules', 'noob-to-pro', 'social-deduction', 'collection-hunt', 'hide-and-seek', 'other'];
export const SESSIONS = ['one-sitting', 'series', 'grind'];

const platformOf = (p) => (PLATFORMS.includes(p) ? p : 'Other game');
const formatOf = (f) => { const s = String(f || '').replace(' progression', ''); return FORMATS.includes(s) ? s : 'other'; };
const sessionOf = (s) => (/series/i.test(s) ? 'series' : /grind/i.test(s) ? 'grind' : 'one-sitting');

/** Things read straight off a title. */
export function titleFeatures(title) {
  const t = String(title || '');
  const words = t.split(/\s+/).filter(Boolean);
  const caps = words.filter((w) => /^[^a-z]*[A-Z]{3,}[^a-z]*$/.test(w.replace(/[^A-Za-z]/g, '').length >= 3 ? w : '')).length;
  return {
    title_number: /\d/.test(t) ? 1 : 0,
    title_money: /\$\s?\d/.test(t) ? 1 : 0,
    title_caps_words: Math.min(caps, 6),
    title_first_person: /^(i|we|my|our)\b/i.test(t) ? 1 : 0,
    title_noob_pro: /\bnoob\b|\bpro\b/i.test(t) ? 1 : 0,
    title_superlative: /\b(max|strongest|best|biggest|world'?s|ultimate|every|#1|op|god)\b/i.test(t) ? 1 : 0,
    title_new: /\bnew\b|\bupdate\b/i.test(t) ? 1 : 0,
    title_words: Math.min(words.length, 16),
  };
}

/** The columns of the model, in order. `free` columns are never shrunk (time and age). */
export const COLUMNS = [
  { key: 'age_log', free: true, label: 'age of the video' },
  { key: 'age_years', free: true, label: 'time trend' },
  { key: 'age_years2', free: true, label: 'time trend (curve)' },
  ...PLATFORMS.slice(1).map((p) => ({ key: `platform:${p}`, label: `${p} (against Roblox)` })),
  ...FORMATS.slice(1).map((f) => ({ key: `format:${f}`, label: `${f} (against race-or-challenge)` })),
  { key: 'session:series', label: 'part of a series (against one sitting)' },
  { key: 'session:grind', label: 'open-ended grind (against one sitting)' },
  { key: 'group_size', label: 'each extra player in the lobby' },
  { key: 'big_lobby', label: 'lobby of 7 or more' },
  { key: 'duration_log', label: 'longer video (per doubling)' },
  { key: 'spends_money', label: 'spends Robux or money on camera' },
  { key: 'clear_winner', label: 'ends on a clear winner' },
  { key: 'thumb_before_after', label: 'before-and-after thumbnail' },
  { key: 'big_ip', label: 'well-known character or brand in the title' },
  { key: 'weekend', label: 'posted on a weekend' },
  { key: 'title_number', label: 'a number in the title' },
  { key: 'title_money', label: 'a dollar figure in the title' },
  { key: 'title_caps_words', label: 'each ALL-CAPS word in the title' },
  { key: 'title_first_person', label: 'title starts with I / We / My' },
  { key: 'title_noob_pro', label: 'NOOB or PRO in the title' },
  { key: 'title_superlative', label: 'MAX / STRONGEST / BEST style word' },
  { key: 'title_new', label: 'NEW or UPDATE in the title' },
  { key: 'title_words', label: 'each extra word in the title' },
];
export const FREE = COLUMNS.map((c) => Boolean(c.free));

const IP = /godzilla|kong|poppy|squid game|venom|spider|pok[eé]mon|mario|sonic|fnaf|freddy|minecraft|among us|gta|fortnite|marvel|avengers|thanos|titan|skibidi|sprunki|brainrot|zombie|dragon|titanic|lucky block|skyfactory|sky factory/i;

/** A plain attribute record (what an idea's author fills in, and what we derive for a past video). */
export function attrsFromNote(note, video) {
  const money = String(note.money_or_perks || '');
  const ending = String(note.ending || '');
  const thumb = String(note.thumbnail || '');
  const platform = platformOf(note.platform);
  // "in Minecraft" on a Minecraft video is not a borrowed brand, so drop the home game's own name first.
  const titleNoHome = String(video.title || '').replace(/\bin (roblox|minecraft|among us|all out)\b/ig, '').replace(new RegExp(platform, 'ig'), '');
  return {
    platform,
    format: formatOf(note.format),
    session: sessionOf(note.session_shape),
    group_size: Number(note.group_size) || 4,
    duration_min: Math.max(1, (video.duration || 900) / 60),
    spends_money: /(spen[dt]s?|bought|buys?|purchas|paid|pays)\b/i.test(money) && /robux|\$|money|v-?bucks/i.test(money) ? 1 : 0,
    clear_winner: /\b(wins?|won|winner|champion)\b/i.test(ending) && !/no (formal |clear )?winner|not sure/i.test(ending) ? 1 : 0,
    thumb_before_after: /before.{0,6}after|hour 1|day 1|split (image|picture)|left side|three-stage|noob.{0,20}pro/i.test(thumb) ? 1 : 0,
    big_ip: IP.test(titleNoHome) ? 1 : 0,
    title: video.title,
  };
}

/** Turn attributes (+ age and weekday) into the model's row. */
export function rowFrom(attrs, { ageDays, weekend = 0 }) {
  const t = titleFeatures(attrs.title);
  const v = {
    age_log: Math.log(Math.max(ageDays, 1)),
    age_years: ageDays / 365,
    age_years2: (ageDays / 365) ** 2,
    group_size: Math.min(attrs.group_size ?? 4, 10),
    big_lobby: (attrs.group_size ?? 4) >= 7 ? 1 : 0,
    duration_log: Math.log2(Math.max(attrs.duration_min ?? 20, 1)),
    spends_money: attrs.spends_money ? 1 : 0,
    clear_winner: attrs.clear_winner ? 1 : 0,
    thumb_before_after: attrs.thumb_before_after ? 1 : 0,
    big_ip: attrs.big_ip ? 1 : 0,
    weekend: weekend ? 1 : 0,
    ...t,
  };
  return COLUMNS.map((c) => {
    if (c.key.startsWith('platform:')) return attrs.platform === c.key.slice(9) ? 1 : 0;
    if (c.key.startsWith('format:')) return attrs.format === c.key.slice(7) ? 1 : 0;
    if (c.key.startsWith('session:')) return attrs.session === c.key.slice(8) ? 1 : 0;
    return v[c.key] ?? 0;
  });
}

const dayNumber = (s) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(4, 6)) - 1, Number(s.slice(6, 8))) / 86400000;

/** His labelled videos from the channel study: watch notes joined to the upload index. */
export function loadChannelStudy() {
  const base = join(sourceDir('ideaLab'), 'research', 'ssundee-channel');
  const indexFile = join(base, 'index.jsonl');
  if (!existsSync(indexFile)) return { videos: [], readAt: null, source: indexFile };
  const index = new Map(lines(indexFile).map((v) => [v.id, v]));
  const notesDir = join(base, 'analysis', 'notes');
  const notes = readdirSync(notesDir).filter((f) => f.endsWith('.jsonl')).flatMap((f) => lines(join(notesDir, f)));
  const newest = Math.max(...[...index.values()].map((v) => dayNumber(v.upload_date)));
  const videos = [];
  for (const note of notes) {
    const video = index.get(note.id);
    if (!video || !note.platform || !(video.views > 0)) continue;
    const day = dayNumber(video.upload_date);
    const attrs = attrsFromNote(note, video);
    videos.push({
      id: note.id, title: video.title, game: note.game || null, views: video.views,
      published: `${video.upload_date.slice(0, 4)}-${video.upload_date.slice(4, 6)}-${video.upload_date.slice(6, 8)}`,
      ageDays: newest - day + 1, weekend: [0, 6].includes(new Date(day * 86400000).getUTCDay()) ? 1 : 0,
      attrs,
    });
  }
  const d = new Date(newest * 86400000).toISOString().slice(0, 10);
  return { videos, readAt: d, source: indexFile };
}

// After a set is published: which of its ideas did he go on to post, and how did they do?
//
// A set keeps every estimate it made, so this is the check on them. It only reads; the numbers come
// from the channel pulls (data/pulls/<day>/<channel>-uploads.json).
import { titleOverlap } from './set.mjs';

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** Which channel a section's ideas were written for. A spotlight can land on either. */
const channelsFor = (section) => (section.id === 'ssundee' ? ['ssundee'] : section.id === 'ssundee-plus' ? ['ssundee-plus'] : ['ssundee', 'ssundee-plus']);

/**
 * @param sets     published sets
 * @param uploads  [{ channel_key, video_id, title, views, published, read_at }], newest read of each video
 * @returns one row per (idea, upload) match, newest set first
 */
export function followUps(sets, uploads) {
  const out = [];
  for (const set of [...sets].sort((a, b) => (a.week < b.week ? 1 : -1))) {
    for (const section of set.sections || []) {
      // Thumbnail references are not videos to post, so nothing follows them up.
      if (section.kind === 'gallery') continue;
      // A game idea is followed up by its first video: only a title close to the one we wrote counts,
      // because the game itself does not exist yet and "All Out" in a title says nothing.
      const isGames = section.kind === 'games';
      const keys = isGames ? ['ssundee'] : channelsFor(section);
      for (const idea of section.ideas || []) {
        if (isGames && !idea.video_title) continue;
        const game = isGames ? '' : norm(idea.game);
        const written = isGames ? idea.video_title : idea.title;
        for (const u of uploads) {
          if (!keys.includes(u.channel_key) || !u.published || u.published < set.week) continue;
          // His own video that the idea was built on is not a follow-up to it.
          if (u.video_id === idea.lead?.video_id || (idea.proof || []).some((p) => p.video_id === u.video_id)) continue;
          const close = Math.max(titleOverlap(written, u.title), ...(idea.alt_titles || []).map((t) => titleOverlap(t, u.title)));
          const sameGame = game.length >= 4 && ` ${norm(u.title)} `.includes(` ${game} `);
          if (close < 0.6 && !sameGame) continue;
          out.push({
            week: set.week, section: section.id, idea_id: idea.id, idea_title: idea.title,
            match: close >= 0.6 ? 'close title' : 'same game',
            video_id: u.video_id, title: u.title, views: u.views, published: u.published, read_at: u.read_at, channel_key: u.channel_key,
            level: idea.evidence?.level || null, expected: idea.model?.expected ?? null,
          });
        }
      }
    }
  }
  return out;
}

export const SCORE_AFTER_DAYS = 14; // a video younger than this is still climbing, as in the catalogue model
const dayNum = (s) => Date.parse(`${String(s).slice(0, 10)}T00:00:00Z`) / 86400000;
const middle = (list) => { const s = [...list].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/**
 * How the estimates have done: for each idea he went on to post, what the set said against what the
 * video did. One row per idea (its first matching upload), scored once the video has been up for
 * SCORE_AFTER_DAYS. "His normal" here is the middle of his other settled uploads nearest to it in time.
 * A call is right when the set gave it a 50% chance or better of beating his normal and it did, or
 * gave it less and it did not.
 *
 * @returns { rows: [{ week, section, idea_id, title, video_id, video_title, views, published, days, predicted, lo, hi, chance, actual, normal_views, normal_videos, in_range, hit }], n, hits, hit_rate, waiting }
 */
export function scorecard(sets, uploads, { today = new Date().toISOString().slice(0, 10) } = {}) {
  const ageOf = (u) => Math.floor(dayNum(u.read_at || today) - dayNum(u.published));
  const settled = uploads.filter((u) => u.published && u.views > 0 && ageOf(u) >= SCORE_AFTER_DAYS);
  const normalFor = (u) => {
    const near = settled.filter((o) => o.channel_key === u.channel_key && o.video_id !== u.video_id)
      .sort((a, b) => Math.abs(dayNum(a.published) - dayNum(u.published)) - Math.abs(dayNum(b.published) - dayNum(u.published))).slice(0, 60);
    return near.length >= 5 ? { views: middle(near.map((o) => o.views)), videos: near.length } : null;
  };
  const ideas = new Map();
  for (const set of sets) for (const section of set.sections || []) for (const idea of section.ideas || []) ideas.set(`${set.week}|${section.id}|${idea.id}`, idea);
  const byId = new Map(uploads.map((u) => [u.video_id, u]));
  const first = new Map();
  for (const f of followUps(sets, uploads)) {
    const key = `${f.week}|${f.section}|${f.idea_id}`;
    const had = first.get(key);
    if (!had || f.published < had.published) first.set(key, f);
  }
  const rows = [];
  let waiting = 0;
  for (const [key, f] of first) {
    const idea = ideas.get(key);
    const e = idea?.estimate;
    const u = byId.get(f.video_id);
    if (!e || !u || !(e.multiple > 0)) continue;
    const normal = ageOf(u) >= SCORE_AFTER_DAYS ? normalFor(u) : null;
    if (!normal) { waiting += 1; continue; }
    const actual = u.views / normal.views;
    rows.push({
      week: f.week, section: f.section, idea_id: f.idea_id, title: idea.video_title || idea.title,
      video_id: u.video_id, video_title: u.title, views: u.views, published: u.published, read_at: u.read_at, days: ageOf(u),
      predicted: e.multiple, lo: e.lo, hi: e.hi, chance: e.chance_above,
      actual: Number(actual.toFixed(2)), normal_views: Math.round(normal.views), normal_videos: normal.videos,
      in_range: actual >= e.lo && actual <= e.hi,
      hit: e.chance_above >= 0.5 ? actual >= 1 : actual < 1,
    });
  }
  rows.sort((a, b) => (a.week === b.week ? (a.published < b.published ? 1 : -1) : a.week < b.week ? 1 : -1));
  const hits = rows.filter((r) => r.hit).length;
  return { rows, n: rows.length, hits, hit_rate: rows.length ? Number((hits / rows.length).toFixed(3)) : null, waiting };
}

/** The newest read of every upload across all channel pulls. */
export function uploadsFrom(pulls) {
  const byId = new Map();
  for (const p of pulls) {
    const m = /^(ssundee(?:-plus)?)-uploads\.json$/.exec(p.file);
    if (!m) continue;
    for (const v of p.videos || []) {
      const row = { channel_key: m[1], video_id: v.video_id, title: v.title, views: v.views, published: v.published || null, read_at: v.read_at || p.read_at || p.day };
      const had = byId.get(v.video_id);
      if (!had || had.read_at <= row.read_at) byId.set(v.video_id, row);
    }
  }
  return [...byId.values()];
}

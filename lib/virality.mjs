// How viral a topic is: not how many channels posted it, but how the videos on it are doing.
//
// Three things are read, and none is typed by hand:
//   lift      what a recent video on the topic gets against its own channel's normal, on every channel
//             page we hold (lib/score.mjs trendLift: each channel counted by the square root of its
//             videos, one freak video capped, the range and p-value from shuffles inside each channel)
//   breakouts how many of those videos ran at three times their channel's normal or more, and the biggest
//   reach     the views YouTube shows on the topic's uploads of the last 30 days, against the 30 before
//             (lib/topics.mjs topicReading), with how many passed a million
//
// Channels found by searching for the topic are in the lift (they are where most of its videos are),
// and search shows winners, so the same test on channels that were NOT found by searching for it is
// kept beside it as the check (`open`).
import { trendLift } from './score.mjs';

export const WINDOW_DAYS = 30;   // "now": uploads this recent
export const BREAKOUT = 3;       // a video at this many times its channel's normal has broken out
export const TOP_MIN_VIEWS = 50000; // the "biggest" video named on a card has at least this many views

// up: even the low end of the range is above the channels' normal. down: even the high end is below it.
export const LEVEL_NAME = { up: 'Above normal', level: 'About normal', down: 'Below normal', unread: 'Not measured yet' };
export const LEVEL_TONE = { up: 'up', level: 'flat', down: 'down', unread: 'flat' };
const LEVEL_RANK = { up: 0, level: 1, unread: 2, down: 3 };

const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
const slim = (t) => (t?.enough ? { n: t.n, channels: t.channels, lift: t.lift, lo: t.lo, hi: t.hi, p: t.p, share_above: t.share_above } : { n: t?.n ?? 0, channels: t?.channels ?? 0, enough: false });

/**
 * @param model       the fitted model (its `residuals`: every upload on the channel pages we hold, as the
 *                    log of its views against what that channel normally gets at that age)
 * @param pattern     the topic's own title pattern, the one its proof count uses
 * @param reading     the topic's reading from the dated searches (views30, views_prev30, videos30, million30, median30)
 * @param ownQueries  the questions asked for this topic, so the channels they found count as found for it
 */
export function viralityFor(model, pattern, { reading = null, ownQueries = [] } = {}) {
  const re = pattern instanceof RegExp ? pattern : new RegExp(pattern, 'i');
  const lift = trendLift(model, re, { panel: 'every', maxAge: WINDOW_DAYS, ownQueries, perms: 2000 });
  const open = trendLift(model, re, { panel: 'unselected', maxAge: WINDOW_DAYS, ownQueries, perms: 2000 });
  const hits = (model.residuals || []).filter((r) => r.kind === 'long' && r.age_days <= WINDOW_DAYS && re.test(r.title || ''))
    .map((r) => ({ video_id: r.id, title: r.title, channel: r.name, channel_id: r.handle, views: r.views, age_days: r.age_days, multiple: Math.exp(r.resid) }));
  const broke = hits.filter((h) => h.multiple >= BREAKOUT);
  // The video to name: a big one that is also far above its channel's normal, not a tiny channel's fluke.
  const floor = Math.max(TOP_MIN_VIEWS, 0.1 * Math.max(0, ...hits.map((h) => h.views)));
  const named = hits.filter((h) => h.views >= floor);
  const best = (named.length ? named : hits).sort((a, b) => b.multiple - a.multiple)[0] || null;
  const level = !lift.enough ? 'unread' : lift.lo > 1 ? 'up' : lift.hi < 1 ? 'down' : 'level';
  const v30 = reading?.views30 ?? null;
  const p30 = reading?.views_prev30 ?? null;
  return {
    window_days: WINDOW_DAYS,
    level,
    lift: slim(lift),
    open: slim(open),
    breakouts: { at: BREAKOUT, videos: broke.length, channels: new Set(broke.map((h) => h.channel_id)).size, of: hits.length },
    top: best ? { video_id: best.video_id, title: best.title, channel: best.channel, views: best.views, multiple: round(best.multiple, 1), url: `https://www.youtube.com/watch?v=${best.video_id}` } : null,
    reach: reading ? { views30: v30, views_prev30: p30, videos30: reading.videos30 ?? null, million30: reading.million30 ?? null, median30: reading.median30 ?? null, growth: p30 > 0 && v30 != null ? round(v30 / p30, 1) : null } : null,
  };
}

/**
 * The order of two topics by how viral they are. First, whether the videos on it clearly beat their
 * channels' normal (the whole range above 1), then about normal, then not measured, then below. Inside
 * each group the bigger wave leads: the views its uploads of the last 30 days have drawn. A lift on a
 * handful of small videos therefore never outranks a wave tens of millions are watching.
 */
export function byVirality(a, b) {
  const la = LEVEL_RANK[a?.level ?? 'unread'];
  const lb = LEVEL_RANK[b?.level ?? 'unread'];
  if (la !== lb) return la - lb;
  return (b?.reach?.views30 ?? 0) - (a?.reach?.views30 ?? 0) || (b?.lift?.lo ?? 0) - (a?.lift?.lo ?? 0);
}

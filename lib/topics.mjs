// A topic is the viral thing an All Out game idea is built around: a creature, a character, a trend
// game, a film, a meme. The reading is counted from dated YouTube searches for the idea's own
// questions (tools/pull-search.mjs), and the grade is a fixed rule on that count. Nothing is typed by hand.

export const KINDS = ['creature', 'character', 'game-trend', 'film-show-toy', 'meme'];
export const SOURCES = ['kids-youtube', 'roblox', 'films-shows-toys', 'memes-shorts'];
export const SOURCE_NAME = { 'kids-youtube': "Kids' YouTube", roblox: 'Roblox trend games', 'films-shows-toys': 'Films, shows and toys', 'memes-shorts': 'Memes and Shorts' };

export const STRONG_CHANNELS = 5;  // "strong": this many channels posted it in the last 30 days
export const SOME_CHANNELS = 2;    // "some": at least this many
export const MIN_VIEWS = 10000;    // a video under this is not counted as a channel "posting it"
export const SHORT_SECONDS = 180;  // a Short is three minutes or less
export const WIKI_JUMP = 2;        // a Wikipedia page read twice as much this week as last counts as a sighting
export const MILLION = 1000000;   // a video past this inside its first 30 days is counted on the card
export const RISING = 1.5;      // "rising": the last 30 days' uploads already have 1.5 times the views of the 30 before
export const GRADE_RANK = { strong: 0, some: 1, unicorn: 2, thin: 3 };

const QUARTERS = [[0, 90], [90, 180], [180, 270], [270, 400]];

/**
 * What YouTube shows for a topic.
 *   rows   dated search results ({ video_id, title, views, age_lo, age_text, duration_sec, channel, channel_id }),
 *          from every question asked about the topic, long videos and Shorts together
 *   match  a pattern the title must contain to count (the idea's own `own.match`)
 *   hide   a test on a title: a video it picks out is counted but never shown as one of the pictures
 * A video's age is the low end of what YouTube prints ("3 weeks ago" is 21 days), so "the last 30
 * days" is everything printed as under a month.
 */
export function topicReading(rows, { match = null, hide = null } = {}) {
  const re = match ? new RegExp(match, 'i') : null;
  const seen = new Set();
  const on = [];
  for (const r of rows || []) {
    if (!r || !r.video_id || seen.has(r.video_id) || !(r.views > 0) || r.age_lo == null) continue;
    if (re && !re.test(r.title || '')) continue;
    seen.add(r.video_id);
    on.push({ video_id: r.video_id, title: r.title, views: r.views, age_lo: r.age_lo, age_text: r.age_text || null, channel: r.channel || null, channel_id: r.channel_id || r.channel || null, short: (r.duration_sec ?? 600) <= SHORT_SECONDS });
  }
  const sum = (list) => list.reduce((s, r) => s + r.views, 0);
  const channels = (list) => new Set(list.filter((r) => r.views >= MIN_VIEWS).map((r) => r.channel_id)).size;
  const in30 = (r) => r.age_lo < 30;
  const prev30 = (r) => r.age_lo >= 30 && r.age_lo < 60;
  const long = on.filter((r) => !r.short);
  const shorts = on.filter((r) => r.short);
  const part = (list) => ({ videos: list.filter(in30).length, channels: channels(list.filter(in30)), views30: sum(list.filter(in30)), views_prev30: sum(list.filter(prev30)), videos_year: list.length });
  const recent = on.filter(in30);
  const before = on.filter(prev30);
  const byViews = (a, b) => b.views - a.views;
  // In how many quarters of the last year was it posted? A topic present in an old quarter and a new one keeps coming back.
  const quarters = QUARTERS.map(([from, to]) => on.filter((r) => r.age_lo >= from && r.age_lo < to && r.views >= MIN_VIEWS).length);
  const active = quarters.map((c) => c >= 2);
  const recurring = active.filter(Boolean).length >= 3 && (active[2] || active[3]) && (active[0] || active[1]);
  // Videos from the last 30 days have had less time than the 30 before, so passing them at all is a clear rise.
  const rising = recent.length >= 3 && sum(recent) > RISING * sum(before);
  const old = long.filter((r) => r.age_lo >= 180);
  const fresh = on.filter((r) => r.age_lo < 60).sort(byViews);
  const rest = on.filter((r) => r.age_lo >= 60).sort(byViews);
  // `hide` keeps a video out of the pictures (the house rule on themes); it is still counted above.
  const thumbs = [...fresh, ...rest].filter((r) => !hide || !hide(r.title || '')).slice(0, 3).map(({ video_id, title, views, channel, age_text, short }) => ({ video_id, title, views, channel, age_text, short }));
  return {
    videos: on.length,
    videos30: recent.length,
    channels30: channels(recent),
    views30: sum(recent),
    views_prev30: sum(before),
    // How the recent videos did one by one: how many passed a million views, and the middle one.
    million30: recent.filter((r) => r.views >= MILLION).length,
    median30: recent.length ? [...recent].sort(byViews)[Math.floor((recent.length - 1) / 2)].views : null,
    long: part(long),
    shorts: part(shorts),
    quarters,
    old_share: long.length ? Math.round((old.length / long.length) * 1000) / 1000 : null,
    staying: rising && recurring ? 'both' : rising ? 'rising' : recurring ? 'recurring' : 'unknown',
    thumbs,
  };
}

/**
 * The grade: how much of the topic's pull we could count ourselves.
 *   strong   five or more channels posted it in the last 30 days (each with a video over MIN_VIEWS)
 *   some     two to four
 *   unicorn  under two, but it was seen somewhere we can link (a release date, a chart, a report):
 *            listed anyway, because being first is the point
 *   thin     under two and nothing else to show
 */
export function gradeTopic(reading, topic = {}) {
  const ch = reading?.channels30 ?? 0;
  const said = (n) => `${n} ${n === 1 ? 'channel' : 'channels'} posted it in the last 30 days`;
  if (ch >= STRONG_CHANNELS) return { grade: 'strong', why: said(ch) };
  if (ch >= SOME_CHANNELS) return { grade: 'some', why: said(ch) };
  // Seen somewhere we can link: a sighting, a dated event, or its Wikipedia page read twice as much this week as last.
  const elsewhere = (topic.seen || []).filter((s) => s?.text && /^https?:\/\//.test(s.source || '')).length > 0 || Boolean(topic.date?.on && topic.date?.source) || (reading?.wiki?.ratio7 ?? 0) >= WIKI_JUMP;
  if (elsewhere) return { grade: 'unicorn', why: reading?.videos30 ? `${said(ch)}; it shows elsewhere first` : 'no videos on it in the last 30 days yet; it shows elsewhere first' };
  return { grade: 'thin', why: reading?.videos ? `${said(ch)}, and nothing else to show for it` : 'no videos found and nothing else to show for it' };
}

export const AHEAD_DAYS = 60;     // a linked date this close ahead is something to build for now

/**
 * A topic's linked date that is still to come (a new season, a film, a holiday): { on, what, source, days }.
 * Null when there is no date, no link, the day has passed, or it is more than AHEAD_DAYS away.
 * Such a topic sits between releases: the views on its videos are far below the last release's, and
 * that is not the same thing as a trend that has faded.
 */
export function aheadOf(date, today) {
  if (!date?.on || !/^https?:\/\//.test(date.source || '')) return null;
  const days = Math.round((Date.parse(date.on) - Date.parse(today)) / 86400000);
  return days >= 0 && days <= AHEAD_DAYS ? { on: date.on, what: date.what || null, source: date.source, days } : null;
}

export const GRADE_NAME = { strong: 'Strong proof', some: 'Some proof', unicorn: 'Early: few videos yet', thin: 'Thin proof' };
export const STAYING_NAME = { rising: ['Rising now'], recurring: ['Keeps coming back'], both: ['Rising now', 'Keeps coming back'], unknown: [] };

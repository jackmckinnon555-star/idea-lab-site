// The radar: things that may be worth an All Out idea, pulled together before a set is written.
//
// It finds candidates; it does not judge them. Whoever writes the set reads the list, drops what does
// not suit the channel (politics, news, anything on the themes we do not build on) and checks the rest.
// Everything here is plain arithmetic on saved reads. tools/radar.mjs does the reading.

const mid = (list) => { const s = [...list].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };

export const YOUNG_DAYS = 45;      // a Roblox game this new that is already full is a trend game
export const MIN_PLAYING = 5000;
export const WIKI_MIN_VIEWS = 50000;
export const WIKI_MIN_RATIO = 3;
export const FEED_MIN_RATIO = 2;
export const FEED_MAX_AGE = 21;

/**
 * Roblox games worth a look: on the charts now and not on the earlier read, or young and already full.
 * @param now     { read_at, games: [{ place, name, playing, age_days, page, genre }] }
 * @param before  the read before it, or null
 * @param known   places already on the newest set, which are not repeated
 */
export function chartNewcomers(now, before = null, { known = new Set(), youngDays = YOUNG_DAYS, minPlaying = MIN_PLAYING } = {}) {
  const had = before ? new Set((before.games || []).map((g) => String(g.place))) : null;
  const out = [];
  for (const g of now?.games || []) {
    if (known.has(String(g.place)) || !(g.playing >= minPlaying)) continue;
    const fresh = Boolean(had && !had.has(String(g.place)));
    const young = g.age_days != null && g.age_days <= youngDays;
    if (!fresh && !young) continue;
    const why = [fresh ? `new to the charts since ${before.read_at}` : null, young ? `${g.age_days} days old` : null].filter(Boolean).join(', ');
    out.push({ name: g.name, place: g.place, playing: g.playing, age_days: g.age_days ?? null, genre: g.genre || null, new_to_charts: fresh, why, url: g.page || `https://www.roblox.com/games/${g.place}` });
  }
  return out.sort((a, b) => b.playing - a.playing);
}

const NOT_AN_ARTICLE = /^(Main_Page$|Special:|Wikipedia:|Portal:|File:|Help:|Category:|Template:|User:|Talk:)/;

/**
 * Wikipedia articles whose views jumped: one day's top list against the same list a week earlier.
 * An article missing from the earlier list had fewer views than its last place, so its jump is "at least".
 * @param top, earlier  [{ article, views }]
 */
export function wikiMovers(top, earlier, { minViews = WIKI_MIN_VIEWS, minRatio = WIKI_MIN_RATIO, max = 40 } = {}) {
  const was = new Map((earlier || []).map((a) => [a.article, a.views]));
  const floor = earlier?.length ? Math.min(...earlier.map((a) => a.views)) : null;
  const out = [];
  for (const a of top || []) {
    if (NOT_AN_ARTICLE.test(a.article) || !(a.views >= minViews)) continue;
    const before = was.get(a.article) ?? null;
    const against = before ?? floor;
    if (!against) continue;
    const ratio = a.views / against;
    if (ratio < minRatio) continue;
    out.push({ article: a.article, name: a.article.replace(/_/g, ' '), views: a.views, before, at_least: before == null, ratio: Number(ratio.toFixed(1)), url: `https://en.wikipedia.org/wiki/${encodeURIComponent(a.article)}` });
  }
  return out.sort((a, b) => b.views - a.views).slice(0, max);
}

/**
 * Watchlist uploads running well above the same channel's other recent uploads.
 * @param pages  [{ channel_id, name, videos: [{ id, title, views, published, age_days }] }], from the channels' public feeds
 */
export function feedStandouts(pages, { minRatio = FEED_MIN_RATIO, maxAge = FEED_MAX_AGE } = {}) {
  const out = [];
  for (const p of pages || []) {
    for (const v of p.videos || []) {
      if (!(v.age_days <= maxAge)) continue;
      // Set against the channel's other videos that have had at least a week: a newer one beating those has done it in less time.
      const others = (p.videos || []).filter((o) => o.id !== v.id && o.age_days >= 7).map((o) => o.views);
      if (others.length < 4) continue;
      const normal = mid(others);
      const ratio = v.views / normal;
      if (ratio >= minRatio) out.push({ channel: p.name, channel_id: p.channel_id, video_id: v.id, title: v.title, views: v.views, age_days: v.age_days, ratio: Number(ratio.toFixed(1)), against: others.length, url: `https://www.youtube.com/watch?v=${v.id}` });
    }
  }
  return out.sort((a, b) => b.ratio - a.ratio);
}

/**
 * How many watchlist channels posted a named thing lately: the channels, videos and views of feed
 * videos whose title matches, and the most viewed of them.
 * @param pages  the feed pages feedStandouts takes
 * @param re     a pattern over titles
 */
export function watchlistHits(pages, re, { maxAge = SHARED_MAX_AGE } = {}) {
  const hits = [];
  for (const p of pages || []) for (const v of p.videos || []) if (v.age_days <= maxAge && re.test(v.title || '')) hits.push({ channel_id: p.channel_id, channel: p.name, title: v.title, views: v.views, age_days: v.age_days, url: `https://www.youtube.com/watch?v=${v.id}` });
  hits.sort((a, b) => b.views - a.views);
  const top = hits[0] ? { channel: hits[0].channel, title: hits[0].title, views: hits[0].views, age_days: hits[0].age_days, url: hits[0].url } : null;
  return { channels: new Set(hits.map((h) => h.channel_id)).size, videos: hits.length, views: hits.reduce((a, h) => a + h.views, 0), of: (pages || []).length, top };
}

export const SHARED_MIN_CHANNELS = 3;
export const SHARED_MAX_AGE = 30;
// Words that can sit inside a phrase but cannot start or end one.
const JOIN = new Set('a an the in on of to for with and or but vs at by from as is it its be my our your his her their we i me you he she they this that these those so if not no im'.split(' '));
// Words nearly every gaming title has: a phrase made only of these names nothing.
const GENERIC = new Set('roblox minecraft fortnite game games gaming new part episode video videos update challenge funny best worst every only never ever most insane crazy secret full gameplay live stream shorts short official mod mods minute minutes hour hours day days world play played playing made make found got get become became'.split(' '));

/**
 * What several watchlist channels have all posted on lately: every run of one to four words from a
 * title, counted by how many different channels used it. One channel repeating itself is not a
 * shared topic. A shorter phrase is left out when a longer one covers nearly all the same channels.
 * @param pages  the same feed pages feedStandouts takes
 */
export function sharedTopics(pages, { minChannels = SHARED_MIN_CHANNELS, maxAge = SHARED_MAX_AGE, max = 80 } = {}) {
  const by = new Map(); // phrase -> Map(channel_id -> [video])
  for (const p of pages || []) {
    for (const v of p.videos || []) {
      if (!(v.age_days <= maxAge)) continue;
      const words = String(v.title || '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9+]+/g, ' ').trim().split(' ').filter(Boolean);
      const seen = new Set();
      for (let n = 1; n <= 4; n += 1) {
        for (let i = 0; i + n <= words.length; i += 1) {
          const run = words.slice(i, i + n);
          if (JOIN.has(run[0]) || JOIN.has(run[n - 1])) continue;
          if (!run.some((w) => w.length >= (n === 1 ? 4 : 3) && !JOIN.has(w) && !GENERIC.has(w) && !/^\d+$/.test(w))) continue;
          seen.add(run.join(' '));
        }
      }
      for (const phrase of seen) {
        if (!by.has(phrase)) by.set(phrase, new Map());
        const ch = by.get(phrase);
        if (!ch.has(p.channel_id)) ch.set(p.channel_id, []);
        ch.get(p.channel_id).push({ channel: p.name, title: v.title, views: v.views, age_days: v.age_days, url: `https://www.youtube.com/watch?v=${v.id}` });
      }
    }
  }
  const rows = [...by.entries()].filter(([, ch]) => ch.size >= minChannels).map(([phrase, ch]) => {
    const vids = [...ch.values()].flat().sort((a, b) => b.views - a.views);
    return { phrase, words: phrase.split(' ').length, channels: ch.size, videos: vids.length, views: vids.reduce((a, b) => a + b.views, 0), examples: vids.slice(0, 3) };
  }).sort((a, b) => b.words - a.words || b.channels - a.channels);
  const kept = [];
  for (const r of rows) {
    const inside = (q) => ` ${q.phrase} `.includes(` ${r.phrase} `);
    if (kept.some((q) => q.words > r.words && inside(q) && q.channels >= r.channels * 0.75)) continue;
    kept.push(r);
  }
  return kept.sort((a, b) => b.channels - a.channels || b.views - a.views).slice(0, max).map(({ words, ...r }) => r);
}

/**
 * A first watchlist: the channels behind the videos found for this week's topics, by how many
 * different topics each posted on in the last 30 days. A draft for the owner to edit, nothing more.
 * @param searches  the saved search records ({ query, results, shorts })
 */
export function watchlistDraft(searches, { minTopics = 2, minViews = 10000, max = 30 } = {}) {
  const by = new Map();
  for (const s of searches || []) {
    for (const r of [...(s.results || []), ...(s.shorts || [])]) {
      if (!r.channel_id || !(r.age_lo < 30) || !(r.views >= minViews)) continue;
      if (!by.has(r.channel_id)) by.set(r.channel_id, { id: r.channel_id, name: r.channel, topics: new Set(), videos: new Map() });
      const c = by.get(r.channel_id);
      c.topics.add(s.query);
      c.videos.set(r.video_id, r.views);
    }
  }
  return [...by.values()].filter((c) => c.topics.size >= minTopics)
    .map((c) => { const views = [...c.videos.values()].reduce((a, b) => a + b, 0); return { id: c.id, name: c.name, topics: c.topics.size, videos: c.videos.size, views, why: `posted on ${c.topics.size} of the topics searched in the last 30 days (${c.videos.size} videos)` }; })
    .sort((a, b) => b.topics - a.topics || b.views - a.views).slice(0, max);
}

/** One list from every source, each candidate with the signals that put it there. */
export function radarList({ roblox = [], wiki = [], feeds = [], popular = [], films = [], twitch = [] } = {}) {
  const out = [];
  for (const g of roblox) out.push({ name: g.name, source: 'roblox', signals: [{ what: `${g.playing.toLocaleString('en-US')} playing, ${g.why}`, value: g.playing, url: g.url }] });
  for (const v of feeds) out.push({ name: v.title, source: 'kids-youtube', signals: [{ what: `${v.channel}: ${v.ratio} times its other recent uploads at ${v.age_days} days old (${v.views.toLocaleString('en-US')} views)`, value: v.ratio, url: v.url }] });
  for (const v of popular) out.push({ name: v.title, source: 'kids-youtube', signals: [{ what: `on YouTube's most-popular Gaming list: ${v.channel}, ${v.views.toLocaleString('en-US')} views`, value: v.views, url: v.url }] });
  for (const a of wiki) out.push({ name: a.name, source: 'films-shows-toys', signals: [{ what: `${a.views.toLocaleString('en-US')} Wikipedia views in a day, ${a.at_least ? 'at least ' : ''}${a.ratio} times the same day a week before`, value: a.views, url: a.url }] });
  for (const f of films) out.push({ name: f.title, source: 'films-shows-toys', signals: [{ what: `out ${f.date}${f.kind ? ` (${f.kind})` : ''}`, value: f.popularity ?? null, url: f.url }] });
  for (const t of twitch) out.push({ name: t.name, source: 'memes-shorts', signals: [{ what: `number ${t.rank} on Twitch's most-watched games`, value: t.rank, url: t.url }] });
  return out;
}

// What Wikidata says a page is ("instance of"). Enough to tell a person in the news from a film, a
// show or a game; anything not listed here is "other".
const WIKIDATA_KINDS = [
  ['person', ['Q5']],
  ['film', ['Q11424', 'Q24856', 'Q202866', 'Q24869', 'Q506240']],
  ['show', ['Q5398426', 'Q581714', 'Q63952888', 'Q15416', 'Q1259759', 'Q3464665', 'Q21191270']],
  ['game', ['Q7889', 'Q7058673', 'Q131436']],
  ['toy', ['Q11422']],
  ['character', ['Q95074', 'Q15632617', 'Q15773347', 'Q1114461']],
  ['franchise', ['Q196600']],
];

/**
 * Wikidata's answer for a batch of English Wikipedia titles (the `entities` of a wbgetentities call
 * with sites=enwiki) as a map: article (underscores) -> 'person' | 'film' | 'show' | 'game' | 'toy' |
 * 'character' | 'franchise' | 'other'. A title Wikidata does not know is left out.
 */
export function wikiKinds(entities) {
  const out = new Map();
  for (const e of Object.values(entities || {})) {
    const title = e?.sitelinks?.enwiki?.title;
    if (!title) continue;
    const ids = new Set((e.claims?.P31 || []).map((c) => c?.mainsnak?.datavalue?.value?.id).filter(Boolean));
    const kind = WIKIDATA_KINDS.find(([, list]) => list.some((id) => ids.has(id)))?.[0] || 'other';
    out.set(title.replace(/ /g, '_'), kind);
  }
  return out;
}

/** Movers without the people (news, sport, obituaries), each with its kind; films, shows and games lead. */
export function keepPopCulture(movers, kinds) {
  const named = (k) => (k && k !== 'other' ? 0 : 1);
  return (movers || [])
    .map((a) => ({ ...a, kind: kinds.get(a.article) ?? null }))
    .filter((a) => a.kind !== 'person')
    .map((a, i) => [a, i])
    .sort(([a, i], [b, j]) => named(a.kind) - named(b.kind) || i - j)
    .map(([a]) => a);
}

// HTML for every page. Plain strings, no framework. Every figure shown comes from a compiled set
// (sets/<week>.json) or the research index; nothing is worked out or typed here.
import { NOT_VIEWSTATS, detailOf, moreWords, optionsOf, prettyDay, weekTitle } from './set.mjs';
import { thumb, times, views } from './compile.mjs';
import { BIG_PLAYERS, FADED, FLOOR, FRESH_DAYS, MIN_AGE } from './popularity.mjs';
import { MAX_PER_GAME, MIN_PER_GAME } from './sequence.mjs';
import { AHEAD_DAYS, GRADE_NAME, MIN_VIEWS as MIN_TOPIC_VIEWS, SOURCE_NAME, STAYING_NAME } from './topics.mjs';
import { countdownBlock } from './countdown.mjs';
import { loopSteps } from './loop.mjs';
import { viewSwitch } from './views.mjs';
import { carriedLabel, freshLabel } from './fresh.mjs';
import { listedShelves, shelfLabel, shelvesOf } from './shelves.mjs';
import { chancePct, heldShelves } from './backed.mjs';
import { chancePercent } from './rank.mjs';

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Markdown-lite: only [text](link). Everything else is escaped. */
export const md = (s) => esc(s).replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
const x = (v) => `${Number(v).toFixed(2).replace(/0$/, '').replace(/\.0$/, '')}x`;
const n = (v) => Number(v).toLocaleString('en-US');
const shortDay = (day) => prettyDay(day).replace(/ \d{4}$/, '');
const laneClass = (section) => (section.id === 'ssundee-plus' ? 'plus' : section.kind === 'spotlight' ? 'spot' : section.kind === 'games' ? 'games' : section.kind === 'gallery' ? 'gal' : section.kind === 'shorts' ? 'shorts' : '');
const tabClass = (section) => (section.id === 'ssundee-plus' ? 'p' : section.kind === 'spotlight' ? 's' : section.kind === 'games' ? 'g' : section.kind === 'gallery' ? 't' : section.kind === 'shorts' ? 'h' : '');
/** How many things a section holds: ideas, picks for a gallery, or Shorts ideas. */
export const sectionHref = (week, section) => `/week/${week}/${section.id}/`;
const METHODS = '/research/how-the-scores-work/';

// `views` is the switch between the two versions of a week's pages (lib/views.mjs), already printed;
// it is called `sw` in this file, where `views` is the helper that prints a view count.
export function page({ title, body, nav, asof = '', script = false, views: sw = '', head = '' }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)} · Idea Lab</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='3' fill='%232f5bff'/%3E%3Cpath d='M8 3a3.2 3.2 0 0 0-1.6 6v1.2h3.2V9A3.2 3.2 0 0 0 8 3zM6.6 11.4h2.8v1.2H6.6z' fill='white'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap">
<link rel="stylesheet" href="/style.css">
${head}</head>
<body>
<div class="bar"><div class="in">
  <a class="logo" href="/">Idea<span>Lab</span></a>
  ${sw}
  <nav class="tabs">${nav}</nav>
  <div class="asof">${asof}</div>
</div></div>
<div class="wrap">
${body}
</div>
${script ? '<script type="module" src="/app.js"></script>' : ''}
</body>
</html>
`;
}

/**
 * The tab row: this week's sections. Research and Past weeks left the navigation when the daily
 * report took the front page (2026-12-14); their pages stay up at their addresses.
 */
export function navFor(set, active) {
  return set.sections.map((s) => `<a class="${tabClass(s)}" href="${sectionHref(set.week, s)}"${active === s.id ? ' aria-current="page"' : ''}>${esc(s.name)}</a>`).join('');
}
// Set by the build when daily reports exist: weekly sets have stopped, so no page promises a next one.
let dailyMode = false;
export function setDailyMode(on) { dailyMode = Boolean(on); }
export function asofFor(set, latest) {
  if (set.week === latest.week && dailyMode) return `<b>${esc(weekTitle(set.week))}</b>`;
  if (set.week === latest.week) {
    const next = new Date(`${set.week}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 7);
    return `<b>${esc(weekTitle(set.week))}</b> · next set Monday ${esc(shortDay(next.toISOString().slice(0, 10)))}`;
  }
  // The site's front page is the summary; from a full page, "the latest" is the newest week's full pages.
  return `<b>${esc(weekTitle(set.week))}</b> · an earlier week · <a href="/week/${esc(latest.week)}/">see the latest</a>`;
}

function videoCap(v) {
  if (!v) return '';
  const own = /^ssundee/i.test(v.channel || '');
  const bits = [own ? `His own video${v.published ? `, ${shortDay(v.published)} ${v.published.slice(0, 4)}` : ''}` : esc(v.channel), `${views(v.views)} views${!own && v.age ? `, posted ${esc(v.age)}` : ''}`];
  return bits.join(' · ');
}
const thumbLink = (v, badge = true) => `<a class="thumb" href="${v.url}" target="_blank" rel="noopener"><img src="${thumb(v.video_id)}" alt="" loading="lazy">${badge && v.multiple != null ? `<span class="mult">${times(v.multiple)}</span>` : ''}</a>`;

function numbersBlock(idea, set) {
  const out = [];
  const t = idea.trend;
  if (t.enough) {
    out.push(`<p><b>Trend test.</b> ${esc(t.label || 'Videos like this')} are running <b>${x(t.lift)}</b> their own channels' normal (likely ${x(t.lo)} to ${x(t.hi)}): ${n(t.n)} videos on ${n(t.channels)} channels in the ${esc(shortDay(t.scan_day))} scan${t.kind === 'all' ? ', Shorts included' : ''}. <small>p = ${t.p}</small>${t.with_shorts ? `<br><small>With Shorts counted too: ${x(t.with_shorts.lift)} (${n(t.with_shorts.n)} videos, p = ${t.with_shorts.p}).</small>` : ''}</p>`);
    if (t.top?.length) out.push(`<p><small>Furthest above normal: ${t.top.map((v) => `<a href="https://www.youtube.com/watch?v=${v.video_id}" target="_blank" rel="noopener">${esc(v.channel)}</a> (${views(v.views)})`).join(', ')}.</small></p>`);
  } else {
    out.push(`<p><b>Trend test.</b> Only ${n(t.n)} matching video${t.n === 1 ? '' : 's'} on ${n(t.channels)} channel${t.channels === 1 ? '' : 's'} in the scan, too few to test. It needs at least 5 videos on 3 channels.</p>`);
  }
  const m = idea.model;
  if (m) {
    out.push(`<p><b>His channel.</b> The model expects a video like this at <b>${x(m.expected)}</b> his normal (estimate ${x(m.lo)} to ${x(m.hi)}). Any single video typically lands within x${set.model.fit.cv.typical_miss} of that either way.${m.drivers.length ? `<br><small>What moves it: ${m.drivers.map((d) => `${esc(d.label)} ${x(d.multiplier)}${d.stable ? '' : ' (unsure)'}`).join(' · ')}.</small>` : ''}</p>`);
    if (m.alike?.length) out.push(`<p><small>His most similar videos: ${m.alike.map((v) => `<a href="https://www.youtube.com/watch?v=${v.video_id}" target="_blank" rel="noopener">${esc(v.title)}</a> (${views(v.views)}, ${x(v.multiple)} his normal for its date)`).join('; ')}.</small></p>`);
  }
  const h = idea.history;
  if (h) out.push(`<p><b>${esc(h.label)}.</b> <b>${x(h.multiplier)}</b>${h.kind === 'plus' ? ` the rest of the channel's videos (p = ${h.p}, ${h.n} videos)` : ` against same-era videos (likely ${x(h.lo)} to ${x(h.hi)}, ${h.n} videos)`}. <small>${esc(h.basis)}.</small></p>`);
  if (idea.lead?.strength) out.push(`<p><b>The lead video.</b> ${idea.lead.multiple != null ? `${times(idea.lead.multiple)} its channel's normal per ViewStats, which` : 'It'} beats ${idea.lead.strength.percentile}% of the outliers collected from channels of about its size.</p>`);
  out.push(`<p><small><a href="${METHODS}">How these are worked out</a></small></p>`);
  return out.join('');
}

const yt = (id) => `https://www.youtube.com/watch?v=${id}`;
const plural = (count, word) => `${n(count)} ${word}${count === 1 ? '' : 's'}`;

/** One cell of the backing table: how an ingredient has run on one side. */
function backCell(t, side) {
  if (!t || !t.n) return `<span class="thin">${side === 'his' ? 'none yet' : 'none in the last 6 months'}</span>`;
  const on = side === 'his' ? `${plural(t.n, 'video')}${t.n_recent != null && t.n_recent < t.n ? `, ${n(t.n_recent)} recent` : ''}` : `${plural(t.n, 'video')} on ${plural(t.channels, 'channel')}`;
  if (!t.enough) return `<span class="thin">${on}: too few to test</span>`;
  const sure = t.p <= 0.05;
  return `<b class="${sure ? (t.lift > 1 ? 'up' : 'down') : ''}">${x(t.lift)}</b> <small>${x(t.lo)} to ${x(t.hi)} · ${on}${sure ? '' : ' · not settled'}</small>`;
}

/** The fold's evidence block for a set compiled with backing (Dec 2026 onward). */
function backingBlock(idea, section, set) {
  const e = idea.estimate;
  const isPlus = section.id === 'ssundee-plus';
  const whose = isPlus ? "the channel's" : 'his';
  const out = [];
  if (e) {
    const pct = chancePercent(e.chance_above);
    const miss = set.model.catalog?.typical_miss;
    out.push(idea.evidence.level === 'open'
      ? `<p class="est"><b>${x(e.multiple)}</b> ${whose} normal is the best estimate, likely ${x(e.lo)} to ${x(e.hi)}. That is too close to call: the data has not moved this idea clearly either way. <small>${pct}% chance videos like it run above ${whose} normal.</small></p>`
      : `<p class="est ${idea.evidence.level === 'against' ? 'down' : 'up'}"><b>${x(e.multiple)}</b> ${whose} normal is what videos like this are expected to average, likely ${x(e.lo)} to ${x(e.hi)}. <small>${pct}% chance they run above ${whose} normal.${miss ? ` Any one video still typically lands within x${Number(miss).toFixed(1)} of its estimate either way.` : ''}</small></p>`);
  }
  const rows = idea.backing || [];
  if (rows.length) {
    out.push(`<div class="scroll"><table class="back"><thead><tr><th>What the idea is made of</th><th>On his ${isPlus ? 'main ' : ''}channel</th><th>On other channels, last 6 months</th></tr></thead><tbody>
${rows.map((r) => `<tr><td>${esc(r.label)}${r.topic ? ' <span class="tag topic">the topic</span>' : ''}</td><td>${backCell(r.his, 'his')}</td><td>${backCell(r.theirs, 'theirs')}</td></tr>`).join('\n')}
</tbody></table></div>`);
    out.push(`<p class="fine">Each row is every matching video, good or bad, against its own channel's normal at the time: his back catalogue on the left (recent uploads count more), other channels' recent uploads on the right. The range is where the true figure plausibly sits.</p>`);
    const topic = rows.find((r) => r.topic) || rows[0];
    const hisEx = topic.his?.examples || [];
    const theirEx = topic.theirs?.examples || [];
    const bits = [];
    if (hisEx.length) bits.push(`His newest: ${hisEx.map((v) => `<a href="${yt(v.video_id)}" target="_blank" rel="noopener">${esc(v.title)}</a> (${views(v.views)}, ${x(v.multiple)} his normal then)`).join('; ')}.`);
    if (theirEx.length) bits.push(`Furthest above their own normal: ${theirEx.map((v) => `<a href="${yt(v.video_id)}" target="_blank" rel="noopener">${esc(v.channel)}</a> (${views(v.views)})`).join(', ')}.`);
    if (topic.found?.n) bits.push(topic.found.enough
      ? `On the channels a search for it turned up: ${x(topic.found.lift)} (${plural(topic.found.n, 'video')}, ${plural(topic.found.channels, 'channel')}). Search shows the videos that did well, so this flatters the topic and is kept out of the estimate.`
      : `A search for it turned up ${plural(topic.found.n, 'video')} on ${plural(topic.found.channels, 'channel')} with a readable history: too few to test, and kept out of the estimate.`);
    if (bits.length) out.push(`<p><small>${bits.join(' ')}</small></p>`);
  }
  if (e) {
    const how = [];
    if (isPlus) how.push(e.his.videos ? `${plural(e.his.videos, 'video')} of this kind on SSundee Plus so far (${x(e.his.multiple)} the channel's normal on their own)` : 'no videos of this kind on SSundee Plus yet');
    else how.push(e.his.videos ? `${plural(e.his.videos, 'video')} of his sharing an ingredient (${n(e.his.videos_recent)} recent)` : 'none of his videos share an ingredient yet');
    if (e.market && e.market.videos) how.push(e.market_used ? `${plural(e.market.videos, 'video')} on ${plural(e.market.channels, 'channel')} elsewhere (${x(e.market.multiple)} their normal), counted only as far as lifts elsewhere have carried over to him` : `${plural(e.market.videos, 'video')} on ${plural(e.market.channels, 'channel')} elsewhere (${x(e.market.multiple)} their normal), shown but not counted: lifts elsewhere have not reliably carried over to him`);
    if (e.labels) how.push(`what his last 12 months say about this platform, format and lobby (${x(e.labels.multiple)})`);
    if (e.topic && e.rest) out.push(`<p><small><b>In two parts.</b> The ingredients above give ${x(e.topic.multiple)}; the rest of the video (the wording of the title${e.labels ? ', and its platform, format and lobby' : ''}) gives ${x(e.rest.multiple)}.${idea.evidence.capped ? ' The label is held at "Some evidence" because the topic itself has not been tested on his channel or on others.' : ''}</small></p>`);
    out.push(`<p><small><b>Built from</b> ${how.join('; ')}.${e.parts?.length ? ` What moves it most: ${e.parts.slice(0, 4).map((p) => `${esc(p.label)} ${x(p.multiple)}`).join(' · ')}.` : ''}</small></p>`);
    const sq = e.sequence;
    if (sq) out.push(`<p><small><b>Not his first on this game.</b> He has made ${plural(sq.videos, 'video')} on it. In his back catalogue a game's later videos have run ${chg(sq.per_doubling)} each time the count doubled (likely between ${chg(sq.hi)} and ${chg(sq.lo)}), so the estimate is ${x(sq.multiple)} what his record on the game alone would say, and its range is wider for it. <a href="${METHODS}#game-age">How that is measured</a></small></p>`);
  }
  const h = idea.history;
  if (h) out.push(`<p><small><b>${esc(h.label)}.</b> ${x(h.multiplier)}${h.kind === 'plus' ? ` the rest of the channel's videos (p = ${h.p}, ${h.n} videos)` : ` against same-era videos (likely ${x(h.lo)} to ${x(h.hi)}, ${h.n} videos)`}. ${esc(h.basis)}.</small></p>`);
  if (idea.lead?.strength) out.push(`<p><small><b>The lead video.</b> ${idea.lead.multiple != null ? `${times(idea.lead.multiple)} its channel's normal per ViewStats, which` : 'It'} beats ${idea.lead.strength.percentile}% of the outliers collected from channels of about its size.</small></p>`);
  out.push(`<p><small><a href="${METHODS}">How these are worked out</a></small></p>`);
  return out.join('');
}

const pctOf = (share) => (share < 0.01 ? 'under 1%' : `${Math.round(share * 100)}%`);
/** A multiple as the change it stands for: 0.85 reads "15% lower", 1.08 "8% higher". */
const chg = (multiple) => (multiple < 1 ? `${Math.round((1 - multiple) * 100)}% lower` : `${Math.round((multiple - 1) * 100)}% higher`);
const link = (href, text) => (href ? `<a href="${esc(href)}" target="_blank" rel="noopener">${text}</a>` : text);

/** Views on the year's most-viewed videos about a game, one bar per upload month, oldest on the left. */
function monthBars(a) {
  const months = [...(a.months || [])].sort((p, q) => q.ago - p.ago);
  if (!months.length) return '';
  const top = Math.max(...months.map((m) => m.views), 1);
  const cls = (m) => (m.ago <= 1 ? ' now' : a.enough && m.ago >= a.from && m.ago <= a.to ? ' then' : '');
  return `<div class="mbars" role="img" aria-label="Views on the year's most-viewed videos about it, by the month they were uploaded">${months.map((m) => `<div class="mb${cls(m)}" title="${esc(m.label)}${m.ago === 0 ? ' (the last 30 days)' : ''}: ${views(m.views)} views on ${plural(m.videos, 'video')}"><i style="height:${m.views ? Math.max(4, Math.round((m.views / top) * 100)) : 0}%"></i><span>${esc(m.label.slice(0, 1))}</span></div>`).join('')}</div>
<p class="fine key"><span class="sw now"></span>the last two months${a.enough ? ` <span class="sw then"></span>${a.basis === 'his-window' ? 'when he posted his' : 'its best three months'}` : ''} · one bar per upload month, oldest on the left; hover a bar for its figures</p>`;
}

/**
 * The fold's popularity block: is the game still being played and watched? Two readings, each "now
 * against then", their sources, and what they did to the estimate. Worked out in lib/popularity.mjs.
 */
function popularityBlock(idea, section) {
  const p = idea.popularity;
  if (!p || (!p.players?.now && !p.audience)) return '';
  const isPlus = section.id === 'ssundee-plus';
  const out = [];
  const pl = p.players;
  if (pl?.now) {
    const now = `<b>${n(pl.now.players)}</b> ${esc(pl.now.what || 'playing now')} (${link(pl.now.source, `read ${esc(shortDay(pl.now.day))}`)})`;
    const few = (pl.series || []).length <= 4 ? ` <small>Readings: ${(pl.series || []).map((s) => `${n(s.players)} on ${esc(shortDay(s.day))} (${link(s.source, esc(s.what))})`).join('; ')}. The days between are read off a straight line.</small>` : pl.history_source ? ` <small>${link(pl.history_source, 'Monthly player history')}.</small>` : '';
    if (pl.enough && pl.basis === 'his-window') out.push(`<p><b>Players.</b> ${now}, against about <b>${n(pl.then)}</b> when he posted his videos on it (${esc(p.his.label)}): ${pl.share > 1 ? `it now has <b>${pctOf(pl.share)}</b> of the players it had then` : `<b>${pctOf(pl.share)}</b> of the players are left`}.${few}</p>`);
    else if (pl.enough) out.push(`<p><b>Players.</b> ${now}, against <b>${n(pl.then)}</b> at its highest in the last year${pl.then_point ? ` (${esc(pl.then_point.what)}, ${esc(shortDay(pl.then_point.day))})` : ''}: <b>${pctOf(pl.share)}</b> of that is left.${few}</p>`);
    else out.push(`<p><b>Players.</b> ${now}. ${/^roblox/.test(pl.key || '') ? 'Roblox publishes no player history, so there is no earlier count to set this against; ours starts with this read.' : 'No earlier count to set this against yet.'}</p>`);
    if (idea.players?.note) out.push(`<p><small>${esc(idea.players.note)}</small></p>`);
    // The game against its own best, when the reading above was set against something else (or could not be made).
    const fp = p.fall?.players;
    if (fp?.enough && !(pl.enough && pl.basis !== 'his-window')) {
      const when = fp.then_point ? ` (${link(fp.then_point.source, esc(fp.then_point.what))}, ${esc(shortDay(fp.then_point.day))})` : '';
      out.push(`<p><b>Against its own best.</b> ${n(pl.now.players)} now against <b>${n(fp.then)}</b> at its ${fp.baseline === 'best-month' ? 'best month' : 'highest'} in the last year${when}: <b>${pctOf(fp.share)}</b> of that is left.${p.past_peak ? ' It is far below its best but still one of the larger games, so it stays in the set and is never a first pick.' : ''}</p>`);
    }
  }
  const d = p.direction || {};
  const pc = (v) => `${Math.round(Math.abs(v) * 100)}%`;
  if (d.players != null) out.push(`<p><b>Direction.</b> Players are ${Math.abs(d.players) < 0.15 ? `about level over the last 30 days (${d.players > 0 ? 'up' : 'down'} ${pc(d.players)})` : `<b>${d.players > 0 ? 'up' : 'down'} ${pc(d.players)}</b> over the last 30 days`}${d.source ? ` (${link(d.source, 'source')})` : ''}.</p>`);
  else if (d.audience != null) out.push(`<p><b>Direction.</b> Views on new videos are <b>${d.audience > 0 ? 'up' : 'down'} ${pc(d.audience)}</b> on the month before${d.audience_range ? ` (likely between ${d.audience_range.lo > 0 ? 'up' : 'down'} ${pc(d.audience_range.lo)} and ${d.audience_range.hi > 0 ? 'up' : 'down'} ${pc(d.audience_range.hi)}, from ${n(d.audience_range.videos[0])} and ${n(d.audience_range.videos[1])} videos)` : ''}${d.source ? ` (${link(d.source, 'source')})` : ''}.</p>`);
  else out.push('<p><b>Direction.</b> Not known yet: there are too few readings a month apart to say which way it is going.</p>');
  const a = p.audience;
  if (a) {
    const from = (a.sources || []).map((s) => link(s.url, `"${esc(s.query)}"`)).join(', ');
    if (a.enough) out.push(`<p><b>New videos.</b> Of the year's most-viewed videos about it (${n(a.n)} on topic, from YouTube's results for ${from}), those uploaded in the last two months add up to <b>${views(a.now)}</b> views a month, against <b>${views(a.then)}</b> a month ${a.basis === 'his-window' ? `in ${esc(a.then_label)}, when he posted his` : `in its best three months (${esc(a.then_label)})`}: ${a.share > 1 ? `the audience is now <b>${pctOf(a.share)}</b> of what it was then` : `<b>${pctOf(a.share)}</b> of that audience is left`} <small>(likely ${pctOf(a.lo)} to ${pctOf(a.hi)})</small>.</p>${monthBars(a)}`);
    else out.push(`<p><b>New videos.</b> Only ${n(a.n)} on-topic videos in the year's most-viewed results for ${from}: too few to read.</p>`);
  }
  const e = idea.estimate;
  const f = e?.faded;
  let effect;
  if (f) effect = `His ${plural(f.videos, 'video')} ${section.kind === 'games' ? 'of that game' : 'on it'} show the game as it was. So the estimate is worked out twice: with them counted in full it is <b>${x(f.before.multiple)}</b> (${Math.round(f.before.chance_above * 100)}% chance of beating his normal), and with them left out${section.kind === 'games' ? '' : ', as if he had never played it,'} it is <b>${x(f.without.multiple)}</b> (${Math.round(f.without.chance_above * 100)}%). The two are averaged with the share that is left, ${pctOf(f.discount)}, as the weight on the first, and the gap between them widens the range: <b>${x(e.multiple)}</b> (${Math.round(e.chance_above * 100)}%).`;
  else if (isPlus) effect = `An SSundee Plus estimate rests on that channel's own record for this kind of video and on other channels' newest uploads, not on old videos of the game, so there is nothing of his to re-weigh.${p.faded ? ' The drop still counts: a faded game cannot go in "do these first" unless its estimate reads Good.' : ''}`;
  else if (!p.his) effect = `He has not posted it in the last year, so there is no record of his to re-weigh: the estimate comes from other channels' newest uploads, which already show the game as it is now.${p.faded ? ' The drop still counts: a faded game cannot go in "do these first" unless its estimate reads Good.' : ''}`;
  else if (p.fresh) effect = 'His newest video on it is under two months old, so his record is current and counts in full.';
  else if (p.discount >= 1 && p.share != null) effect = 'It has held its audience since he posted, so his videos on it count in full.';
  else effect = 'There is not enough to set against his own videos, so they count in full.';
  out.push(`<p><b>What it does to the estimate.</b> ${effect}</p>`);
  return out.join('');
}

export const LEVEL = { strong: 'Strong evidence', good: 'Good evidence', some: 'Some evidence', open: 'No clear read yet', against: 'Numbers lean against' };

/** An idea that climbs: its rungs under the title, then the last shot. Nothing for an idea with no ladder. */
export const climbBlock = (idea) => (Array.isArray(idea.ladder) && idea.ladder.length ? `${ladderStrip(idea.ladder)}${idea.payoff ? `<p class="why"><b>Last shot.</b> ${esc(idea.payoff)}</p>` : ''}` : '');
/** On a showcase: which of the game's toys are on screen, and the line that sends the viewer to play. */
export const sellsBlock = (idea, section) => (section.showcase && idea.sells ? `<div class="wide sells"><h4>How it sells ${esc(section.showcase.game)}</h4><ul class="toys">${(idea.sells.toys || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul><p><b>Last line.</b> ${esc(idea.sells.play_it)}</p></div>` : '');
/** The words an overview uses. A showcase is about what a game of ours has; any other spotlight is about a release. */
export const overviewWords = (section) => (section.showcase
  ? { news: 'What the game has', yes: 'In the game', no: 'Not yet checked in the game', lessons: 'What the format has shown' }
  : { news: 'What is new', yes: 'Confirmed', no: 'Teased or reported', lessons: 'What earlier relaunches showed' });

/**
 * What an idea says when it is opened: the video (a game's first session, how a Short is shot) in a paragraph or
 * two, and other ways to run it, build it or shoot it. `kind` is the section's kind and picks the words.
 * Nothing for an idea with neither.
 */
export function moreBlock(idea, kind) {
  const detail = detailOf(idea);
  const options = optionsOf(idea);
  const words = moreWords(kind);
  return `${detail.length ? `<div class="wide depth"><h4>In depth</h4>${detail.map((p) => `<p>${esc(p)}</p>`).join('')}</div>` : ''}${options.length ? `<div class="wide ways"><h4>${words.ways}</h4><ul>${options.map((o) => `<li><b>${esc(o.name)}.</b> ${esc(o.text)}</li>`).join('')}</ul></div>` : ''}`;
}

/** One chip: what one source showed, its range on hover, and the reading linked where it has an address. */
const chipLi = (c) => `<li class="${c.tone}"${c.detail ? ` title="Likely range ${esc(c.detail)}"` : ''}>${c.source ? link(c.source, esc(c.text)) : esc(c.text)}</li>`;

/**
 * The numbers of a video idea, drawn and not written (the owner, 7 Dec 2026: fewer words, more to look
 * at): a meter for what videos like it did on his channel, one for other channels, and the chance it
 * beats his normal. On a meter the line is a normal video (1x), the dot the estimate and the bar its
 * likely range; the figure takes a colour only when the whole range sits on one side of 1x. The state
 * of the game stays as its two chips. An idea compiled before the estimates keeps its row of chips.
 */
export function signalsBlock(idea, section) {
  const chips = idea.evidence?.chips || [];
  const e = idea.estimate;
  if (!e) return `<ul class="ev">${chips.map(chipLi).join('')}</ul>`;
  const plus = section?.id === 'ssundee-plus';
  const read = (r) => Boolean(r) && [r.multiple, r.lo, r.hi].every((v) => Number.isFinite(v));
  const meter = (label, r, count, none) => {
    if (none) return `<div class="m"><span class="k">${label}</span><span class="none">${none}</span></div>`;
    const tone = r.lo > 1 ? 'up' : r.hi < 1 ? 'down' : '';
    return `<div class="m"><span class="k">${label}</span>${track(r.multiple, r.lo, r.hi, { dim: !tone })}<b${tone ? ` class="${tone}"` : ''}>${x(r.multiple)}</b><small>${count}</small></div>`;
  };
  const his = e.his;
  const mk = e.market;
  const chance = Number.isFinite(e.chance_above) ? chancePercent(e.chance_above) : null;
  const rows = [
    meter(plus ? 'SSundee Plus so far' : 'His channel', his, his?.videos ? plural(his.videos, 'video') : '', his?.videos && read(his) ? '' : 'no record yet'),
    meter('Other channels', mk, mk?.videos ? `${plural(mk.videos, 'video')}${mk.channels ? ` on ${plural(mk.channels, 'channel')}` : ''}` : '', read(mk) && mk.videos >= 5 ? '' : mk?.videos ? `only ${plural(mk.videos, 'video')} yet` : 'none found'),
    chance == null ? '' : `<div class="m chance"><span class="k">Chance it beats ${plus ? "the channel's" : 'his'} normal</span><span class="fill"><i style="width:${chance}%"></i></span><b>${chance}%</b></div>`,
  ];
  const state = chips.filter((c) => c.kind === 'popularity' || c.kind === 'direction');
  return `<div class="meters">${rows.join('')}</div>${state.length ? `<ul class="ev">${state.map(chipLi).join('')}</ul>` : ''}`;
}

/**
 * The angles of a video idea: each other way to run it that names the video it would be, as a tile on
 * the closed card. The title is what is read; the rule opens on a click. Nothing for an idea with none.
 */
export function angleTiles(idea) {
  const angles = optionsOf(idea).filter((o) => o.title);
  if (!angles.length) return '';
  return `<div class="angles"><h4>${angles.length} more angle${angles.length === 1 ? '' : 's'}</h4><div class="tiles">${angles.map((o) => `<details class="angle"><summary><b>${esc(o.title)}</b><span>${esc(o.name)}</span></summary><p>${esc(o.text)}</p></details>`).join('')}</div></div>`;
}

/** The other videos an idea is built on, as small pictures under the lead video: views on each, and its multiple where one was read. */
const proofStrip = (idea) => (idea.proof?.length ? `<div class="also">${idea.proof.map((v) => `<a class="thumb sm" href="${esc(v.url)}" target="_blank" rel="noopener" title="${esc(`${v.channel}: ${v.title}`)}"><img src="${thumb(v.video_id)}" alt="" loading="lazy">${v.views != null ? `<span class="vw">${views(v.views)}</span>` : ''}${v.multiple != null ? `<span class="mult">${times(v.multiple)}</span>` : ''}</a>`).join('')}</div>` : '');

/**
 * A video idea's card. Closed, it is pictures, a title, one line (the contest), the numbers as meters
 * and its angles; the argument for it, the steps and the backing are in the opened part (the owner,
 * 7 Dec 2026: several angles on each idea, fewer words). A game to build has its own card.
 */
/** A quiet tag in a card's head when its caution opens on the flag that it is not from ViewStats (lib/set.mjs). */
export const vsTag = (idea) => (typeof idea?.caution === 'string' && idea.caution.startsWith(NOT_VIEWSTATS) ? '<span class="tag vs">Not from ViewStats</span>' : '');
/** The plain label on a card shown with no clear read on its channel yet (SSundee Plus, lib/backed.mjs). */
/** A video idea's place in its tab and its projection, both computed from its estimate (lib/rank.mjs). */
export const rankLine = (idea) => (idea?.rank?.label || idea?.projection ? `<p class="rank">${idea.rank?.label ? `<b>${esc(idea.rank.label)}</b>` : ''}${idea.projection ? ` <span>${esc(idea.projection)}</span>` : ''}</p>` : '');
const noReadLine = (idea) => (typeof idea?.no_read === 'string' && idea.no_read ? `<p class="noread">${esc(idea.no_read)}</p>` : '');

export function ideaCard(idea, section, set, { compact = false } = {}) {
  if (section.kind === 'games') return gameCard(idea, section, set, { compact });
  const lead = idea.lead;
  const tag = idea.tags?.[0];
  // In a week that carries ideas over, the top line says which this one is: carried, or new this week.
  const mark = carriedLabel(idea) || freshLabel(idea, set);
  const kind = [tag && tag.toLowerCase() !== String(idea.game).toLowerCase() ? tag : null, idea.game, idea.format, mark].filter(Boolean).map(esc).join(' · ');
  const popular = popularityBlock(idea, section);
  // The big number is only coloured when the test behind it came out clearly one way.
  const bigTone = idea.big.tone || 'plain';
  // An option that names its video is an angle, on the closed card. One that does not (an earlier
  // week's) stays in the opened part's list, so nothing is shown twice.
  const rest = optionsOf(idea).filter((o) => !o.title);
  const titles = idea.alt_titles?.length ? `<h4>Other titles</h4><ul>${idea.alt_titles.map((t) => { const sc = idea.estimate?.titles?.find((q) => q.title === t); return `<li>${esc(t)}${sc ? ` <small class="sc" title="What the same video is expected to do under this title">${x(sc.multiple)}</small>` : ''}</li>`; }).join('')}</ul>${idea.estimate?.titles?.length ? `<p class="fine">The figure after each title is the estimate with that wording (${x(idea.estimate.titles[0].multiple)} as titled above).</p>` : ''}` : '';
  return `<div class="card idea vid${compact ? ' compact' : ''}" data-tag="${esc(idea.tags?.[0] || '')}" data-group="${idea.priority}" id="${esc(idea.id)}">
  <div class="pics">${lead ? thumbLink(lead) : ''}<div class="cap">${videoCap(lead)}</div>${proofStrip(idea)}</div>
  <div>
    <div class="kind">${shelfLabel(idea, section) ? `<span class="cat">${esc(shelfLabel(idea, section))}</span>` : ''}${kind}${idea.when ? `<span class="when">${esc(idea.when)}</span>` : ''}${vsTag(idea)}</div>
    <h3>${esc(idea.title)}</h3>
    ${noReadLine(idea)}
    ${climbBlock(idea)}
    ${idea.contest ? `<p class="line">${esc(idea.contest)}</p>` : ''}
    ${rankLine(idea)}
    ${signalsBlock(idea, section)}
  </div>
  <div class="big ${bigTone}"><b>${esc(idea.big.value)}</b><span>${esc(idea.big.label)}</span><span class="level ${idea.evidence.level}">${LEVEL[idea.evidence.level]}</span></div>
  ${angleTiles(idea)}
  <details class="fold"><summary>Why now, how it runs and ${idea.backing ? 'what backs it' : 'the numbers'}</summary>
    <div class="open">
      ${idea.why_now ? `<div class="wide whyb"><h4>Why now</h4><p class="why">${md(idea.why_now)}</p></div>` : ''}
      <div><h4>How the session runs</h4><ol>${idea.beats.map((b) => `<li>${esc(b)}</li>`).join('')}</ol></div>
      <div><h4>Thumbnail</h4><p>${esc(idea.thumbnail)}</p>${titles}</div>
      ${moreBlock({ ...idea, options: rest }, section.kind)}
      ${sellsBlock(idea, section)}
      ${idea.backing ? `<div class="nums wide"><h4>What backs it</h4>${backingBlock(idea, section, set)}</div>` : `<div class="nums"><h4>The numbers</h4>${numbersBlock(idea, set)}</div>`}
      ${popular ? `<div class="nums wide pop"><h4>Is the game still popular?</h4>${popular}</div>` : ''}
      ${idea.caution ? `<div class="caution"><b>Check first.</b> ${md(idea.caution)}</div>` : ''}
    </div>
  </details>
</div>`;
}

const CASE = { proven: 'Proven kind on All Out', open: 'Open space on All Out', small: 'Small on All Out so far' };
const CASE_CLASS = { proven: 'good', open: 'some', small: '' };
export const BUILD = { small: 'Small build', medium: 'Medium build', large: 'Large build' };
const monthYear = (day) => (day ? prettyDay(day).replace(/^\d+ /, '') : '');

/** The like games already on All Out, each with how it is doing. Figures from the collector (lib/allout.mjs). */
export function likeTable(c) {
  if (!c?.like?.length) return '';
  const held = (g) => (g.held != null ? `${g.held >= 0.1 ? Math.round(g.held * 100) : (g.held * 100).toFixed(1).replace(/\.0$/, '')}% of its first-week pace` : g.week1_plays == null ? '<span class="thin">launched before we could watch it</span>' : '<span class="thin">not a month old</span>');
  return `<div class="scroll"><table class="back like"><thead><tr><th>Already on All Out</th><th>Plays a day</th><th>Minutes a play</th><th>Liked</th><th>Public since</th><th>A month after launch</th></tr></thead><tbody>
${c.like.map((g) => `<tr><td>${esc(g.name)}${g.why ? `<small class="whyl">${esc(g.why)}</small>` : ''}</td><td><b class="${(g.plays_day ?? 0) >= c.proven_plays ? 'up' : ''}">${g.plays_day != null ? n(g.plays_day) : '–'}</b></td><td>${g.minutes_per_play != null ? g.minutes_per_play : '<span class="thin">too few plays</span>'}</td><td>${g.like_pct != null ? `${g.like_pct}%` : '<span class="thin">too few votes</span>'}</td><td>${g.public_since ? esc(monthYear(g.public_since)) : '–'}</td><td><small>${held(g)}</small></td></tr>`).join('\n')}
</tbody></table></div>
<p class="fine">Plays a day is the last seven days. "A month after launch" is the game's plays a day in days 22 to 28 against its first week, for launches our collector saw from the first day. All from ${link(c.source, "All Out's public game list")}.${c.nearest && c.rank ? ` ${esc(c.nearest.name)} is number ${n(c.rank)} of ${n(c.of)} public games by plays a day.` : ''}</p>`;
}

/**
 * A game idea. The card is the case for the game as a game: what is already on All Out, why the idea
 * works elsewhere, what brings players back and what it takes to build. The first video on it, with
 * its own estimate and backing, sits one step down.
 */
const GRADE_TONE = { strong: 'up', some: 'lean', unicorn: 'none', thin: 'flat' };

/**
 * A game built around something viral, as it shows at the top of the SSundee page. The viral thing is
 * named first, with the thumbnails already winning on it; then the video he would make on our game.
 */
/** What an idea's viral thing connects to, as chips: his channel, All Out, the channels we watch, Roblox. */
export function tieChips(idea) {
  const c = idea.connections;
  const g = idea.game_case;
  const out = [];
  const k = c?.his?.kind;
  if (k) out.push(`<li class="${k.n && k.lift != null && k.lift >= 1.1 ? 'lean' : 'flat'}">${k.n ? `His channel: ${esc(k.label)}, ${n(k.n)} so far${k.lift != null ? ` at ${x(k.lift)} his normal` : ' (too few to read)'}` : 'His channel: nothing like it yet'}</li>`);
  if (c?.his?.named && c.his.best) out.push(`<li class="flat">He has posted it ${n(c.his.named)} ${c.his.named === 1 ? 'time' : 'times'}, best: ${link(c.his.best.url, esc(c.his.best.title))} (${views(c.his.best.views)} views)</li>`);
  const here = (g?.exists || []).find((e) => e.differs);
  if (here) out.push(`<li class="flat">All Out has ${esc(here.name)}${here.plays_day != null ? ` (${n(Math.round(here.plays_day))} plays a day).` : /[.!?]$/.test(here.name) ? '' : '.'} Ours differs: ${esc(here.differs)}</li>`);
  else if (g?.nearest) out.push(`<li class="${g.level === 'proven' ? 'lean' : 'flat'}">All Out: nearest is ${esc(g.nearest.name)}${g.nearest.plays_day != null ? `, ${n(Math.round(g.nearest.plays_day))} plays a day` : ''}</li>`);
  else if (g) out.push('<li class="none">All Out: nothing like it found by name</li>');
  const w = c?.watchlist;
  if (w?.channels && w.top) out.push(`<li class="${w.channels >= 3 ? 'up' : 'flat'}">${link(w.top.url, `${n(w.channels)} of the ${n(w.of)} channels we watch posted it in the last 30 days`)}</li>`);
  for (const r of (c?.roblox || []).slice(0, 1)) out.push(`<li class="flat">Roblox: ${r.url ? link(r.url, esc(r.name)) : esc(r.name)}${r.playing != null ? `, ${n(r.playing)} playing now` : ''}${r.age_days != null && r.age_days < 365 ? `, ${n(r.age_days)} days old` : ''}</li>`);
  return out;
}
/** Where the connection chips were read, for the fine print. */
export function tieSources(idea) {
  const c = idea.connections;
  if (!c) return '';
  const bits = ['his channel from his own upload list'];
  if (c.watchlist) bits.push(`the channels we watch from their public upload feeds${c.watchlist.read_at ? `, read ${esc(shortDay(c.watchlist.read_at))}` : ''}`);
  if (c.roblox?.length) bits.push(`Roblox from its public charts${c.roblox[0].read_at ? `, read ${esc(shortDay(c.roblox[0].read_at))}` : ''}`);
  if (idea.game_case) bits.push("All Out from its public game list, searched by name");
  return `<p class="fine">Connections: ${bits.join('; ')}.</p>`;
}

/**
 * A topic's views in the last 30 days against the 30 before: which way it points, and the words.
 * One rule and one wording, for every page that says it (this site and the picture-led one).
 */
export function reachFact(r) {
  if (!(r?.views30 != null && r.videos30)) return null;
  const g = r.growth;
  const tone = r.views_prev30 > 0 ? (g >= 1.5 ? 'up' : g <= 0.67 ? 'down' : 'flat') : 'up';
  return { tone, text: `${views(r.views30)} views in 30 days${r.views_prev30 > 0 ? `, ${views(r.views_prev30)} the 30 before` : ', none found the 30 before'}` };
}
/**
 * How viral a topic is, as chips: the views its uploads of the last 30 days have drawn against the 30
 * before, how many passed a million, and how many ran at three times their channel's normal or more.
 * (The lift itself is the card's big number.)
 */
export function viralChips(v) {
  if (!v) return [];
  const out = [];
  const r = v.reach;
  const reach = reachFact(r);
  if (reach) out.push(`<li class="${reach.tone}">${reach.text}</li>`);
  if (r?.million30) out.push(`<li class="up">${n(r.million30)} ${r.million30 === 1 ? 'video' : 'videos'} past 1M views</li>`);
  const b = v.breakouts;
  if (b?.videos) out.push(`<li class="up">${n(b.videos)} ${b.videos === 1 ? 'video' : 'videos'} at ${b.at}x their channel's normal or more</li>`);
  return out;
}
/** The same reading in words, for inside the fold: the lift with its range, the breakouts, the biggest video and the check. */
export function viralBlock(v) {
  if (!v) return '';
  const L = v.lift;
  const O = v.open;
  const bits = [];
  if (L.lift != null) bits.push(`A video on it gets <b>${x(L.lift)}</b> its own channel's normal (likely ${x(L.lo)} to ${x(L.hi)}): ${n(L.n)} uploads of the last ${v.window_days} days on ${n(L.channels)} channels, ${Math.round(L.share_above * 100)}% of them above their channel's normal.`);
  else bits.push(`Only ${n(L.n)} of its videos from the last ${v.window_days} days ${L.n === 1 ? 'is' : 'are'} on a channel whose other uploads we hold, too few to say how they compare with normal.`);
  if (v.breakouts?.videos) bits.push(`${n(v.breakouts.videos)} ran at ${v.breakouts.at}x or more, on ${n(v.breakouts.channels)} ${v.breakouts.channels === 1 ? 'channel' : 'channels'}.`);
  if (v.top && v.top.multiple >= 1.5) bits.push(`The biggest: ${link(v.top.url, esc(v.top.title))} (${esc(v.top.channel || '')}), ${views(v.top.views)} views, ${x(v.top.multiple)} that channel's normal.`);
  if (O.lift != null && O.n !== L.n) bits.push(`On channels that were not found by searching for it: ${x(O.lift)} on ${n(O.n)} videos (likely ${x(O.lo)} to ${x(O.hi)})${O.lo > 1 ? ', so it lifts channels beyond the ones riding it' : O.hi < 1 ? ', so outside the channels riding it, it runs below normal' : ', which is too close to normal to call'}.`);
  const r = v.reach;
  if (r?.median30 != null) bits.push(`The middle video of the month has ${views(r.median30)} views.`);
  return `<p><b>How viral.</b> ${bits.join(' ')}</p><p class="fine">Each video is set against what its own channel's other recent uploads got at the same age. Channels found by searching for the topic are in the first figure, and search shows winners, so it flatters a little; the figure for channels not found that way is the check.</p>`;
}

/** Viral things left out because All Out already has the game, each with the game that is there. `brief` is the one-line form. */
export function alreadyBlock(section, { brief = false, href = null } = {}) {
  const rows = section?.already || [];
  if (!rows.length) return '';
  const game = (g) => `${esc(g.name)}${g.plays_day != null ? ` (${n(Math.round(g.plays_day))} plays a day)` : ''}`;
  // The short form names the viral things only: the games that are there sit in the full list.
  if (brief) return `<p class="fine">Left out because All Out already has the game: ${rows.map((r) => `<b>${esc(r.trend.replace(/\s*\([^)]*\)\s*$/, ''))}</b>`).join(' \u00b7 ')}.${href ? ` <a href="${esc(href)}#already">Which games are there</a>` : ''}</p>`;
  const source = rows.find((r) => r.source)?.source || null;
  return `<h2 id="already">Left out: All Out already has it</h2><div class="skip"><ul>${rows.map((r) => `<li><b>${esc(r.trend)}</b>: already on All Out as ${r.games.map(game).join(', ')}${r.why ? `. ${md(r.why).replace(/^<p>|<\/p>\s*$/g, '')}` : ''}</li>`).join('')}</ul><p class="fine">A game All Out already has is not put forward again: a second copy would arrive after the wave. Each was found by searching ${link(source, "All Out's public game list")} for the viral thing's own name.</p></div>`;
}

/**
 * How the game plays, as three short labelled lines in one block: what you do, what it gets you, why
 * one more go. Each line takes the full width (14 Dec 2026: as three columns they wrapped to a word a line).
 */
export function loopBlock(loop) {
  const steps = loopSteps(loop);
  return steps.length ? `<dl class="gloop">${steps.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.text)}</dd></div>`).join('')}</dl>` : '';
}

/**
 * Where a game's further detail sits, on both versions, each section closed until it is clicked (the
 * owner, 14 Dec 2026: "make these easier to view with maybe expandable stuff for the further info for
 * games"). A game shows its essentials; these hold the rest, under the same plain headings everywhere.
 */
export const GAME_FOLDS = {
  why: 'Why it could work',
  round: 'How a round plays',
  ways: 'Other ways to build it',
  allout: 'What All Out already has',
  risks: 'Risks',
  proof: 'Proof and connections',
  video: 'The first video on it',
};
/** One closed section with its heading, or nothing when it has nothing to hold. */
export const gameFold = (name, inner) => (inner ? `<details class="gfold"><summary>${esc(name)}</summary>${inner}</details>` : '');
/** The build-size tag a game's head carries. */
const sizeTag = (idea) => (BUILD[idea.build?.size] ? `<span class="tag size ${esc(idea.build.size)}">${BUILD[idea.build.size]}</span>` : '');
/** "Topic belongs to X, so the game would be our own take", or the other ways in. */
function ownedLine(idea) {
  const t = idea.topic;
  if (!t) return '';
  const takes = (t.alternatives || []).map(esc).join(' · ');
  return t.owned_by ? `<p class="owned"><b>${esc(t.name)}</b> belongs to ${esc(t.owned_by)}, so the game would be our own take${takes ? `: ${takes}` : ''}.</p>` : takes ? `<p class="owned">Other ways in: ${takes}.</p>` : '';
}

/**
 * A game's sections on its in-depth card, in order, each closed. `proof` is what the card shows as
 * its proof (the virality and the grade on the SSundee page, the case chips on the games tab) and
 * `video` the first video on it, with its estimate and backing.
 */
function gameFolds(idea, { proof = '', video = '', ties: always = false } = {}) {
  const box = (inner) => (inner ? `<div class="open"><div class="wide">${inner}</div></div>` : '');
  const detail = detailOf(idea);
  const options = optionsOf(idea);
  const c = idea.game_case;
  // The SSundee page's card always says what the viral thing connects to; the games tab's only once it was read.
  const ties = always || idea.connections ? tieChips(idea) : [];
  const why = `${idea.why_now ? `<p>${md(idea.why_now)}</p>` : ''}${idea.case ? `<p>${md(idea.case)}</p>` : ''}${idea.holds ? `<h4>Why players would come back</h4><p>${md(idea.holds)}</p>` : ''}`;
  const round = `${detail.map((p) => `<p>${esc(p)}</p>`).join('')}${idea.beats?.length ? `<ol>${idea.beats.map((b) => `<li>${esc(b)}</li>`).join('')}</ol>` : ''}${idea.build?.text ? `<h4>What it takes to build</h4><p>${sizeTag(idea)}${md(idea.build.text)}</p>` : ''}`;
  const ways = `${options.length ? `<ul>${options.map((o) => `<li><b>${esc(o.name)}.</b> ${esc(o.text)}</li>`).join('')}</ul>` : ''}${ownedLine(idea)}`;
  const allout = `${idea.on_all_out ? `<p>${md(idea.on_all_out)}</p>` : ''}${likeTable(c)}`;
  const risks = `${idea.risk ? `<p><b>Biggest risk.</b> ${md(idea.risk)}</p>` : ''}${idea.too_close ? `<p><b>Stay clear of.</b> ${md(idea.too_close)}</p>` : ''}${idea.caution ? `<p class="vcaution"><b>Check first.</b> ${md(idea.caution)}</p>` : ''}`;
  const proofs = `${proof}${ties.length ? `<h4>What it connects to</h4><ul class="ev tie">${ties.join('')}</ul>${tieSources(idea)}` : ''}${idea.outside?.length ? `<h4>Proof the idea works elsewhere</h4><ul class="outside">${idea.outside.map((o) => `<li>${o.label ? `<b>${esc(o.label)}.</b> ` : ''}${md(o.text)}</li>`).join('')}</ul>` : ''}`;
  return `<div class="gfolds">
    ${[
    gameFold(GAME_FOLDS.why, box(why)),
    gameFold(GAME_FOLDS.round, box(round)),
    gameFold(GAME_FOLDS.ways, box(ways)),
    gameFold(GAME_FOLDS.allout, box(allout)),
    gameFold(GAME_FOLDS.risks, box(risks)),
    gameFold(GAME_FOLDS.proof, box(proofs)),
    gameFold(GAME_FOLDS.video, video ? `<div class="open">${video}</div>` : ''),
  ].filter(Boolean).join('\n    ')}
  </div>`;
}

/** The first video on a game: its title and estimate, the thumbnail, other titles and what backs the estimate. */
function firstVideo(idea, section, set, { popular = '', after = '' } = {}) {
  const e = idea.estimate;
  return `<div class="wide vid">
        <p><b>${esc(idea.video_title)}</b>${e ? ` <span class="vest">${x(e.multiple)} his normal expected, likely ${x(e.lo)} to ${x(e.hi)} · ${chancePercent(e.chance_above)}% chance of beating his normal · ${LEVEL[idea.evidence?.level] || ''}</span>` : ''}</p>
        ${idea.thumbnail ? `<p><b>Thumbnail.</b> ${esc(idea.thumbnail)}</p>` : ''}
        ${idea.alt_titles?.length ? `<p><b>Other titles.</b> ${idea.alt_titles.map((a) => { const sc = e?.titles?.find((q) => q.title === a); return `${esc(a)}${sc ? ` <small class="sc">${x(sc.multiple)}</small>` : ''}`; }).join(' · ')}</p>` : ''}
        <details class="sub"><summary>What backs the video estimate</summary>
          <div class="nums"><p class="fine" style="margin:8px 0">The estimate is for the first video he would make on the game, under the title above. A game that does not exist yet has no record of its own, so these figures are for what the video is made of.</p>${backingBlock(idea, section, set)}</div>
          ${popular ? `<div class="nums pop"><h4 style="margin-top:12px">Is the trend behind it still popular?</h4>${popular}</div>` : ''}
        </details>
        ${after}
      </div>`;
}

/**
 * A game built around something viral, as it shows at the top of the SSundee page. The head is the
 * essentials: the viral thing named first, the game's first video, the number, the pitch, the contest
 * and the loop. Everything else is in the named sections under it, closed (14 Dec 2026).
 */
export function latchCard(idea, gamesSection, set, { compact = false } = {}) {
  const t = idea.topic;
  const r = t.reading || {};
  const bigN = idea.latch_big || idea.video_big || idea.big;
  const thumbs = r.thumbs || [];
  const capOf = (v) => `${v.channel ? `${esc(v.channel)} · ` : ''}${views(v.views)} views${v.age_text ? `, posted ${esc(v.age_text)}` : ''}${v.short ? ' · Short' : ''}`;
  const strip = thumbs.length
    ? `<a class="thumb" href="${esc(thumbs[0].url)}" target="_blank" rel="noopener"><img src="${thumb(thumbs[0].video_id)}" alt="" loading="lazy"></a><div class="cap">Winning on it now: ${capOf(thumbs[0])}</div>`
    : '<div class="nothumb">No videos on it yet</div>';
  const more = thumbs.length > 1 ? `<div class="mini">${thumbs.slice(1).map((v) => `<a class="thumb" href="${esc(v.url)}" target="_blank" rel="noopener" title="${esc(v.title || '')}"><img src="${thumb(v.video_id)}" alt="" loading="lazy"></a>`).join('')}</div>` : '';
  // How viral it is comes before how many posted it: the views it has drawn, then the videos that broke out.
  const viral = viralChips(idea.virality);
  const chips = [...viral, `<li class="${GRADE_TONE[t.grade] || 'flat'}">${esc(GRADE_NAME[t.grade] || 'Not graded')}: ${esc(t.why || '')}</li>`];
  // "Rising now" is said by the views chip when there is one (this month against the month before).
  for (const word of STAYING_NAME[r.staying] || []) if (!(word === 'Rising now' && viral.length)) chips.push(`<li class="${word === 'Rising now' ? 'up' : 'flat'}">${esc(word)}</li>`);
  if (idea.chance && idea.virality) chips.push(`<li class="${idea.chance.tone}" title="${esc(idea.chance.detail)}">${esc(idea.chance.text)}</li>`);
  if (t.date?.on) chips.push(`<li class="flat">${esc(shortDay(t.date.on))}: ${esc(t.date.what)}</li>`);
  const marks = [freshLabel(idea, set), carriedLabel(idea)].filter(Boolean).map((w) => ` · ${esc(w)}`).join('');
  // What YouTube shows for the topic: long videos and Shorts apart, each question linked to the results it was read from.
  const part = (label, p) => `<p><b>${label}.</b> ${n(p?.videos ?? 0)} uploaded in the last 30 days on ${n(p?.channels ?? 0)} ${(p?.channels ?? 0) === 1 ? 'channel' : 'channels'}, with ${views(p?.views30 ?? 0)} views so far. The 30 days before: ${views(p?.views_prev30 ?? 0)} views.</p>`;
  const asked = t.asked || [];
  const shortsKept = asked.some((a) => a.shorts_kept);
  const from = asked.length ? `<p class="fine">Counted from YouTube's own results for ${asked.map((a) => link(a.url, `"${esc(a.query)}" (${a.filter === 'month' ? 'last month' : a.filter === 'year' ? 'last year' : 'any date'})`)).join(', ')}, most viewed first, read ${esc(shortDay(asked.at(-1).read_at))}. Only videos that name it in the title are counted, and a channel counts once it has a video past ${n(MIN_TOPIC_VIEWS)} views.</p>` : '<p class="fine">No searches are saved for this topic yet.</p>';
  const seen = (t.seen || []).length ? `<ul class="outside">${t.seen.map((s) => `<li>${link(s.source, esc(s.text))}</li>`).join('')}</ul>` : '';
  const dated = t.date?.on ? `<p><b>${esc(shortDay(t.date.on))}.</b> ${link(t.date.source, esc(t.date.what))}</p>` : '';
  const wk = r.wiki;
  const looked = wk ? `<p><b>Looked up.</b> ${link(wk.source || wk.url, `${n(wk.last7)} Wikipedia page views in the last 7 days`)}, against ${n(wk.prev7)} in the 7 before${wk.peak ? ` (highest day: ${n(wk.peak.views)} on ${esc(shortDay(wk.peak.day))})` : ''}.</p>` : '';
  const proof = `<ul class="ev">${chips.join('')}</ul>${more}<h4>What is being watched</h4>${viralBlock(idea.virality)}${part('Long videos', r.long)}${shortsKept ? part('Shorts', r.shorts) : '<p><b>Shorts.</b> Not counted in this read.</p>'}${looked}${dated}${seen}${from}`;
  const video = firstVideo(idea, gamesSection, set, { after: `<p class="fine"><a href="${sectionHref(set.week, gamesSection)}#${esc(idea.id)}">The case for it as a game is on the ${esc(gamesSection.name)} tab</a></p>` });
  return `<div class="card idea latch${compact ? ' compact' : ''}" id="latch-${esc(idea.id)}">
  <div>${strip}</div>
  <div>
    <div class="kind">Trending · ${esc(SOURCE_NAME[t.source] || '')}${marks}${vsTag(idea)}</div>
    <p class="topic">${esc(t.name)}</p>
    <h3>${esc(idea.video_title)}</h3>
    <p class="pitch">${sizeTag(idea)}${esc(idea.pitch)}</p>
    ${idea.contest ? `<p class="contest"><b>The contest.</b> ${esc(idea.contest)}</p>` : ''}
    ${loopBlock(idea.loop)}
  </div>
  <div class="big ${bigN?.tone || 'plain'}"><b>${esc(bigN?.value ?? '')}</b><span>${esc(bigN?.label ?? '')}</span></div>
  ${gameFolds(idea, { proof, video, ties: true })}
</div>`;
}

/**
 * A game idea on the games tab: the case for the game as a game. The head is the essentials (the game,
 * the viral thing, the number with how much room there is on All Out, the pitch, the contest, the loop
 * and the build size); what is already on All Out, why it works elsewhere, what brings players back,
 * the risks and the first video on it are in the named sections under it, closed (14 Dec 2026).
 */
export function gameCard(idea, section, set, { compact = false } = {}) {
  const lead = idea.lead;
  const topThumb = idea.topic?.reading?.thumbs?.[0];
  const c = idea.game_case;
  const popular = popularityBlock(idea, section);
  const kind = [idea.tags?.[0], idea.tags?.[1], 'All Out game idea'].filter(Boolean).map(esc).join(' · ');
  const marks = [freshLabel(idea, set), carriedLabel(idea)].filter(Boolean).map((w) => ` · ${esc(w)}`).join('');
  const level = c?.level || 'small';
  const proof = (idea.case_chips || []).length ? `<ul class="ev">${idea.case_chips.map((ch) => `<li class="${ch.tone}"${ch.detail ? ` title="Likely range ${esc(ch.detail)}"` : ''}>${esc(ch.text)}</li>`).join('')}</ul>` : '';
  return `<div class="card idea game${compact ? ' compact' : ''}" data-tag="${esc(idea.tags?.[0] || '')}" data-group="${idea.priority}" id="${esc(idea.id)}">
  <div>${lead ? thumbLink(lead) : topThumb ? `<a class="thumb" href="${esc(topThumb.url)}" target="_blank" rel="noopener"><img src="${thumb(topThumb.video_id)}" alt="" loading="lazy"></a>` : idea.topic ? '<div class="nothumb">No videos on it yet</div>' : ''}<div class="cap">${lead ? `The trend it borrows from: ${videoCap(lead)}` : idea.topic ? `Built around: ${esc(idea.topic.name)}` : ''}</div></div>
  <div>
    <div class="kind">${kind}${marks}${vsTag(idea)}</div>
    <h3>${esc(idea.title)}</h3>
    ${idea.topic?.name ? `<p class="viral">${esc(idea.topic.name)}</p>` : ''}
    <p class="pitch">${sizeTag(idea)}${esc(idea.pitch)}</p>
    ${idea.contest ? `<p class="contest"><b>The contest.</b> ${esc(idea.contest)}</p>` : ''}
    ${loopBlock(idea.loop)}
  </div>
  <div class="big ${idea.big.tone || 'plain'}"><b>${esc(idea.big.value)}</b><span>${esc(idea.big.label)}</span><span class="level ${CASE_CLASS[level]}">${CASE[level]}</span></div>
  ${gameFolds(idea, { proof, video: firstVideo(idea, section, set, { popular }) })}
</div>`;
}

/** How games do on All Out as a whole: four figures above the game ideas, from the collector's samples. */
function allOutRead(section) {
  const ao = section.all_out;
  const m = ao?.market;
  if (!m) return '';
  const pc = (v, d = 0) => `${(v * 100).toFixed(d).replace(/\.0$/, '')}%`;
  const week = `${shortDay(m.week.from.slice(0, 10))} to ${shortDay(m.week.to.slice(0, 10))}`;
  const ng = m.new_games;
  const mo = ng?.month;
  const tiles = [
    `<div class="tile"><b>${views(m.plays_day)}</b><span>plays a day across ${n(m.games)} games</span><small>${esc(week)}${m.then?.plays_day ? ` · it was ${views(m.then.plays_day)} a day in the collector's first week (${esc(shortDay(m.then.from.slice(0, 10)))})` : ''}</small></div>`,
    `<div class="tile"><b>${pc(m.share_top10)}</b><span>of plays go to the ten biggest games</span><small>the biggest alone takes ${pc(m.share_top1)}; a game in the middle gets ${n(m.plays_day_median)} plays a day, and ${n(m.over_1000)} get over 1,000</small></div>`,
    ng?.n ? `<div class="tile"><b>${n(ng.week1.p50)}</b><span>plays in a new game's first week</span><small>the middle of the ${n(ng.n)} launches we watched; the top tenth passed ${n(ng.week1.p90)}</small></div>` : '',
    mo?.week1_share_median != null ? `<div class="tile"><b>${pc(mo.week1_share_median)}</b><span>of a new game's first-month plays come in week one</span><small>a month on, the middle game runs at ${pc(mo.held_median, 1)} of its first-week pace; ${n(mo.over_1000)} of ${n(mo.n)} were still over 1,000 a day</small></div>` : '',
    holdTile(m.holds),
  ].filter(Boolean).join('\n');
  // The tiles stand alone, under the game cards (owner, 2 Dec 2026): no paragraph beneath them. Where
  // the figures come from is said once, in the note at the foot of the page.
  return `<h2>How games do on All Out</h2>
<div class="tiles">${tiles}</div>`;
}

const TAG_NAME = { 'plus-1-per-click': 'grow-by-clicking (+1)', tycoon: 'tycoon', multiplayer: 'multiplayer', action: 'action', social: 'social', survival: 'survival', scary: 'scary' };
/**
 * What holds a play longest on All Out: the tag whose games run longest, with how sure that is, and
 * any tag whose games clearly run shorter. From lib/allout.mjs (games with enough plays a day only).
 */
export function holdTile(h) {
  const top = h?.rows?.[0];
  if (!top) return '';
  const name = (tag) => TAG_NAME[tag] || tag;
  const short = h.rows.filter((r) => r.against_rest < 1 && r.p <= 0.05).sort((a, b) => a.p - b.p)[0];
  const sure = top.p <= 0.05 ? 'a clear gap' : 'a lean, not a settled gap';
  return `<div class="tile"><b>${top.median_minutes} min</b><span>a play of a ${esc(name(top.tag))} game, the longest-held kind</span><small>the middle of ${n(top.games)} such games, against ${h.median_minutes} across all ${n(h.games)} games with ${n(h.min_plays_day)} or more plays a day: ${sure} (p = ${top.p})${short ? `; ${esc(name(short.tag))} games clearly run shorter at ${short.median_minutes} (p = ${short.p})` : ''}</small></div>`;
}

/** One dot-and-range row. The scale is logarithmic so 0.5x and 2x sit the same distance from 1.0. */
function track(est, lo, hi, { min = 0.5, max = 2, dim = false } = {}) {
  const pos = (v) => Math.max(0, Math.min(100, ((Math.log(v) - Math.log(min)) / (Math.log(max) - Math.log(min))) * 100));
  return `<div class="track${dim ? ' dim' : ''}" title="${x(est)} (likely ${x(lo)} to ${x(hi)})"><span class="one" style="left:${pos(1)}%"></span><span class="rng" style="left:${pos(lo)}%;width:${Math.max(pos(hi) - pos(lo), 0.5)}%"></span><span class="dot" style="left:${pos(est)}%"></span></div>`;
}
const axis = (min, max) => `<div class="axis"><span>${x(min)}</span><span>1x</span><span>${x(max)}</span></div>`;

function fortniteFormats(f) {
  return `<div class="scroll"><table class="rp"><thead><tr><th>Format in the title</th><th>Videos</th><th>Against same-era videos</th><th class="plot">${axis(0.5, 2)}</th></tr></thead><tbody>
${f.formats.map((r) => `<tr><td>${esc(r.label)}</td><td class="num">${n(r.n)}</td><td class="num"><b>${x(r.multiplier)}</b> <small>${x(r.lo)} to ${x(r.hi)}</small></td><td class="plot">${track(r.multiplier, r.lo, r.hi, { dim: !(r.lo > 1 || r.hi < 1) })}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="fine">Each row compares videos with that format in the title against his other Fortnite videos from the same period, so 2019 is never compared with 2024. The line is the range the estimate could plausibly sit in; grey rows cross 1.0 and are not settled. From the ${n(f.n)} of his Fortnite videos whose place in his upload order is known, read ${esc(shortDay(f.read_at))}.</p>`;
}

/** The news list of an overview. Items that name a `group` are gathered under it, in the order the groups first appear. */
function newsList(items, words) {
  const item = (w) => `<li><b><span class="tag ${w.confirmed ? 'yes' : 'no'}">${w.confirmed ? words.yes : words.no}</span>${esc(w.title)}</b>${md(w.text)} <a href="${esc(w.source)}" target="_blank" rel="noopener">Source</a></li>`;
  if (!items.some((w) => w.group)) return `<ul class="news">${items.map(item).join('')}</ul>`;
  const groups = new Map();
  for (const w of items) { const g = w.group || 'Also'; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(w); }
  return [...groups].map(([g, list]) => `<h4 class="grp">${esc(g)}</h4><ul class="news">${list.map(item).join('')}</ul>`).join('\n');
}

/** What happens when: the days around a release in order, each row linked and marked confirmed or not. */
function timelineBlock(rows) {
  if (!rows?.length) return '';
  return `<h2>What happens when</h2>
<div class="panel"><ol class="when">${rows.map((t) => `<li><time>${esc(t.when)}</time><div>${md(t.what)} <span class="tag ${t.confirmed ? 'yes' : 'no'}">${t.confirmed ? 'Confirmed' : 'Reported'}</span> <a href="${esc(t.source)}" target="_blank" rel="noopener">Source</a></div></li>`).join('')}</ol></div>`;
}

/** What creators are posting about it: one row an angle, counted from our own searches, the biggest wave first. */
function postingBlock(p) {
  if (!p?.rows?.length) return '';
  const top = (v) => (v ? `<a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.title)}</a> <small>${esc([v.channel, `${views(v.views)} views`, v.age_text].filter(Boolean).join(' · '))}</small>` : '<small>nothing past 10,000 views yet</small>');
  return `<h2>What creators are posting about it</h2>
<div class="panel"><div class="scroll"><table class="rp post"><thead><tr><th>Angle</th><th>Views</th><th>Channels</th><th>Videos</th><th>Biggest so far</th></tr></thead><tbody>
${p.rows.map((r) => `<tr><td><b>${esc(r.label)}</b></td><td class="num"><b>${views(r.views)}</b></td><td class="num">${n(r.channels)}</td><td class="num">${n(r.videos)}</td><td>${top(r.top)}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="fine">Uploads of the last 30 days that a YouTube search for each angle shows${p.read_at ? `, read ${esc(shortDay(p.read_at))}` : ''}. A channel counts once it has a video past 10,000 views. A search shows only its most-viewed results, so every figure is a floor.${p.note ? ` ${md(p.note)}` : ''}</p></div>`;
}

function lessonsBlock(rows, heading) {
  if (!rows?.length) return '';
  return `<h2>${esc(heading)}</h2>
<div class="panel"><ul class="news">${rows.map((l) => `<li><b>${esc(l.title)}</b>${md(l.text)} <a href="${esc(l.source)}" target="_blank" rel="noopener">Source</a></li>`).join('')}</ul></div>`;
}

function overviewBlock(section, set) {
  const o = section.overview;
  if (!o) return '';
  const h = o.history;
  const words = overviewWords(section);
  return `<h2>What it is</h2>
<div class="panel"><p>${md(o.what)}</p>
<div class="tiles">${o.facts.map((f) => `<div class="tile"><span>${esc(f.label)}</span><small>${esc(f.value)} · <a href="${esc(f.source)}" target="_blank" rel="noopener">source</a></small></div>`).join('')}</div></div>
${timelineBlock(o.timeline)}
<h2>${esc(words.news)}</h2>
<div class="panel">${newsList(o.whats_new, words)}</div>
${postingBlock(o.posting)}
${lessonsBlock(o.lessons, words.lessons)}
${h ? `<h2>What he has done in Fortnite</h2>
<div class="tiles">
  <div class="tile"><b>${n(h.videos)}</b><span>Fortnite videos with a view count</span><small>on his channel, read ${esc(shortDay(h.read_at))}</small></div>
  <div class="tile"><b>${views(h.total_views)}</b><span>views across them</span><small>median ${views(h.median_views)} a video</small></div>
  <div class="tile"><b>${n(h.over_10m)}</b><span>passed 10M views</span><small>almost all from 2018 to 2020</small></div>
</div>
<div class="panel"><p>${md(h.note)}</p>
<h4>His biggest</h4><div class="strip">${h.top.map((v) => `<a href="${v.url}" target="_blank" rel="noopener"><span class="thumb"><img src="${thumb(v.video_id)}" alt="" loading="lazy"></span>${esc(v.title)}<small>${views(v.views)} views${v.published ? ` · ${v.published.slice(0, 4)}` : ''}</small></a>`).join('')}</div>
<h4 style="margin-top:16px">Since he came back in 2023</h4><div class="strip">${h.recent.map((v) => `<a href="${v.url}" target="_blank" rel="noopener"><span class="thumb"><img src="${thumb(v.video_id)}" alt="" loading="lazy"></span>${esc(v.title)}<small>${views(v.views)} views${v.published ? ` · ${shortDay(v.published)} ${v.published.slice(0, 4)}` : ''}</small></a>`).join('')}</div></div>
<h2>What worked: formats, with the era taken out</h2>
<div class="panel">${fortniteFormats(set.model.fortnite)}</div>` : ''}`;
}

function laneRead(section, set) {
  if (section.id === 'ssundee-plus' && set.model.plus) {
    const p = set.model.plus;
    return `<h2>What the channel's own numbers say</h2>
<div class="tiles">${p.groups.map((g) => `<div class="tile"><b>${x(g.against_rest_age_adjusted)}</b><span>${esc(g.group)}</span><small>against the rest of the channel, age allowed for · ${g.n} videos · p = ${g.p_age_adjusted}</small></div>`).join('')}</div>
<p class="fine">${esc(p.caution)} Read from the channel's public feed on ${esc(shortDay(p.read_at))}. <a href="${METHODS}">How this is worked out</a></p>`;
  }
  if (section.id === 'ssundee') {
    const f = set.model.fit;
    // Lobby size is left off the tiles: it is two terms that pull against each other (see the methods page).
    const top = f.effects.filter((e) => e.sign_stable >= 0.95 && e.n_with >= 15 && !/doubling|extra|each /.test(e.label) && e.key !== 'big_lobby' && (e.plain.lo > 1 || e.plain.hi < 1)).sort((a, b) => Math.abs(Math.log(b.plain.multiplier)) - Math.abs(Math.log(a.plain.multiplier))).slice(0, 4);
    return `<h2>What his last 12 months say</h2>
<div class="tiles">${top.map((e) => `<div class="tile"><b>${x(e.plain.multiplier)}</b><span>${esc(e.label.replace(/ \(against .*\)$/, ''))}</span><small>${/\(against (.*)\)$/.test(e.label) ? `against ${esc(/\(against (.*)\)$/.exec(e.label)[1])} · ` : ''}likely ${x(e.plain.lo)} to ${x(e.plain.hi)} · ${e.n_with} videos</small></div>`).join('')}</div>
<p class="fine">From a regression on his ${n(f.n_videos)} labelled uploads with ${f.n_features} things measured about each one, every effect holding the others fixed. What a video is explains about ${Math.round(f.cv.skill_r2 * 100)}% of how it does; the title, thumbnail and timing do the rest. The cards use a more cautious version of these numbers, pulled toward 1.0. <a href="${METHODS}">How the scores work</a></p>`;
  }
  return '';
}

/** "9 in 10", "about half": a share of a group in words a reader can picture. */
function shareWords(share, of) {
  if (of != null && of <= 40) return `${n(Math.round(share * of))} of the ${n(of)}`;
  const pct = Math.round(share * 100);
  return pct >= 99 ? 'nearly all' : pct <= 1 ? 'almost none' : `${pct}%`;
}

/**
 * What the measured thumbnails say (lib/thumbs.mjs): where the draft sits among the picks on each
 * measure, as a strip, and whether each measure has gone with more views. Everything is worked out
 * from the saved figures; the sentences are written from the results, never typed.
 */
function measuresBlock(section) {
  const m = section.measures;
  if (!m) return '';
  const d = m.draft;
  const strips = d ? d.rows.map((row) => {
    const values = [row.value, ...row.picks.map((p) => p.value), row.among_pool?.lo, row.among_pool?.hi].filter((v) => v != null);
    const min = Math.min(...values); const max = Math.max(...values);
    const pad = (max - min) * 0.04 || 0.01;
    const pos = (v) => (((v - (min - pad)) / (max - min + 2 * pad)) * 100).toFixed(1);
    const band = row.among_pool ? `<span class="band" style="left:${pos(row.among_pool.p25)}%;width:${(pos(row.among_pool.p75) - pos(row.among_pool.p25)).toFixed(1)}%" title="The middle half of the ${n(row.among_pool.n)} search results"></span><span class="mid" style="left:${pos(row.among_pool.p50)}%"></span>` : '';
    const dots = row.picks.map((p) => `<a class="pd" href="#v-${esc(p.id)}" style="left:${pos(p.value)}%" title="${esc(p.title)}"></a>`).join('');
    const above = (place) => (place ? 1 - place.below : null);
    // Which way the draft leans on this measure, said against each group.
    const side = row.among_picks && row.among_picks.below <= 0.5 ? row.low : row.high;
    const frac = (place) => (side === row.low ? above(place) : place.below);
    const bits = [];
    if (row.among_picks) bits.push(`${shareWords(frac(row.among_picks), row.among_picks.n)} picks`);
    if (row.among_pool) bits.push(`${shareWords(frac(row.among_pool))} of the ${n(row.among_pool.n)} search results`);
    if (row.among_his) bits.push(`${shareWords(frac(row.among_his))} of his last ${n(row.among_his.n)} thumbnails`);
    const cap = side.charAt(0).toUpperCase() + side.slice(1);
    return `<div class="srow"><div class="sl"><b>${esc(row.label)}</b><span>${esc(row.low)} to ${esc(row.high)}</span></div>
  <div class="sstrip" role="img" aria-label="${esc(row.label)}: the draft against the picks">${band}${dots}<span class="dm" style="left:${pos(row.value)}%"><i></i><em>the draft</em></span></div>
  <p class="sread">${cap} than ${bits.join(', ')}.</p></div>`;
  }).join('\n') : '';
  const cell = (e) => {
    if (!e) return '<span class="thin">not measured</span>';
    const sure = e.lo > 1 || e.hi < 1;
    return `<b class="${sure ? (e.per_sd > 1 ? 'up' : 'down') : ''}">${x(e.per_sd)}</b> <small>${x(e.lo)} to ${x(e.hi)}${sure ? '' : ' · not settled'}</small>`;
  };
  const eff = (group, key) => group?.effects?.find((q) => q.key === key);
  const WORD = { luma: 'A brighter thumbnail', colour: 'A more colourful thumbnail', edges: 'A busier thumbnail' };
  const table = m.his || m.pool ? `<div class="scroll"><table class="back"><thead><tr><th>Does it go with more views?</th>${m.his ? `<th>On his channel (${n(m.his.n)} uploads)</th>` : ''}${m.his?.recent ? `<th>His last ${n(m.his.recent.n)} only</th>` : ''}${m.pool ? `<th>In the searches (${n(m.pool.n)} videos)</th>` : ''}</tr></thead><tbody>
${['luma', 'colour', 'edges'].map((key) => `<tr><td>${WORD[key]}</td>${m.his ? `<td>${cell(eff(m.his, key))}</td>` : ''}${m.his?.recent ? `<td>${cell(eff(m.his.recent, key))}</td>` : ''}${m.pool ? `<td>${cell(eff(m.pool, key))}</td>` : ''}</tr>`).join('\n')}
</tbody></table></div>` : '';
  // The reading under the table is written from the results.
  const read = [];
  for (const [key, plain] of [['luma', 'brightness'], ['colour', 'colour'], ['edges', 'clutter']]) {
    const h = eff(m.his, key); const p = eff(m.pool, key);
    const say = (e) => (!e ? null : e.lo > 1 ? 'more' : e.hi < 1 ? 'fewer' : null);
    const hs = say(h); const ps = say(p);
    if (hs && ps && hs === ps) read.push(`more ${plain} goes with ${hs} views in both`);
    else if (hs) read.push(`more ${plain} goes with ${hs} views on his channel (${x(h.per_sd)} a step)${p ? ' and shows no settled difference in the searches' : ''}`);
    else if (ps) read.push(`more ${plain} goes with ${ps} views in the searches (${x(p.per_sd)} a step) and shows no settled difference on his channel`);
    else read.push(`${plain} shows no settled difference in either`);
  }
  return `<h2>What the measurements say</h2>
<div class="panel">
<p>We measured ${n(m.measured)} thumbnails for brightness, colour and clutter: ${m.his ? `all ${n(m.his.n)} of his uploads, ` : ''}${m.pool ? `the ${n(m.pool.n)} search results, ` : ''}the ${n(m.picks)} picks${d ? ' and the draft' : ''}. ${d ? 'Each strip shows where the draft sits.' : ''}</p>
${d ? `<div class="strips">${strips}</div>
<p class="fine key"><span class="sw kp"></span>one of the ${n(m.picks)} picks (hover for its title, click to jump to it) <span class="sw kd"></span>the draft <span class="sw kb"></span>the middle half of the search results, with a line at their middle</p>` : ''}
${table}
<p><b>What that says.</b> ${read.map((s, i) => (i === 0 ? s.charAt(0).toUpperCase() + s.slice(1) : s)).join('; ')}. ${section.measures_read ? md(section.measures_read) : ''}</p>
<p class="fine">Each figure is the change in views that goes with one step up on that measure (one standard deviation, about the gap between a typical thumbnail and one clearly ${'brighter, more colourful or busier'}), with the range it plausibly sits in. On his channel a video is set against his normal at the time, recent uploads count more, and his ${m.his ? n(m.his.controls) : ''} commonest title words are held fixed so one game's look is not read as the look's effect. In the searches a video is compared inside its own search with its age allowed for, and the range resamples whole channels. The measures describe the whole picture: they can say dark or busy, never whether the monster is easy to see. "Clutter" is edge strength, which also rises with crisp outlines and fine detail, so read it as detail as much as mess.${d?.undim ? ` The draft was measured from a screenshot taken with All Out's hover layer over it; its whites read ${Math.round(d.undim * 100)}% of pure white, so every pixel was scaled back up by that much first. The Play button is still in the measured picture.` : ''} Nothing here feeds an estimate.</p>
</div>`;
}

/**
 * A gallery section: reference thumbnails that did well, grouped, each with what to take from it.
 * The big thumbnail is the point; the figure beside it says how far the video ran past its channel's normal.
 */
function galleryPage(set, section, latest, sw = '') {
  const groups = [];
  for (const p of section.picks || []) { let g = groups.find((q) => q.name === p.group); if (!g) { g = { name: p.group, picks: [] }; groups.push(g); } g.picks.push(p); }
  const byId = new Map((section.picks || []).map((p) => [p.video.video_id, p]));
  const chips = groups.length > 1 ? `<div class="chips"><button class="chip" data-tag="*" aria-pressed="true">All ${section.picks.length}</button>${groups.map((g) => `<button class="chip" data-tag="${esc(g.name)}" aria-pressed="false">${esc(g.name)} ${g.picks.length}</button>`).join('')}</div>` : '';
  const scoreLine = (p) => {
    const s = p.score;
    if (!s) return '';
    const short = s.by === 'viewstats' ? "its channel's normal, per ViewStats" : /^his normal/.test(s.against) ? 'his normal at the time' : "its channel's recent normal";
    return ` · <span title="${esc(s.against)}">${times(s.multiple)} ${s.source ? link(s.source, short) : short}</span>`;
  };
  const pick = (p) => {
    const v = p.video;
    const own = /^ssundee/i.test(v.channel || '');
    return `<div class="pick" data-tag="${esc(p.group)}" data-group="${esc(p.group)}" id="v-${esc(v.video_id)}">
  <a class="thumb" href="${v.url}" target="_blank" rel="noopener"><img src="${esc(p.big_thumb)}" alt="${esc(v.title)}" loading="lazy">${p.score ? `<span class="mult">${times(p.score.multiple)}</span>` : ''}</a>
  <div class="pv"><b>${views(v.views)}</b> <a href="${esc(v.source)}" target="_blank" rel="noopener">views</a>${p.age ? ` · ${esc(p.age)}` : v.published ? ` · ${esc(shortDay(v.published))} ${v.published.slice(0, 4)}` : ''}</div>
  <a class="pt" href="${v.url}" target="_blank" rel="noopener">${esc(v.title)}</a>
  <small>${own ? 'His own video' : esc(v.channel)}${scoreLine(p)}</small>
  <p class="take">${esc(p.note)}</p>
</div>`;
  };
  // A takeaway's big figure is how many of the picks show the thing, counted from the picks' own labels.
  const takes = (section.takeaways || []).map((t, k) => `<div class="takeaway"><div class="tn${t.count != null ? ' count' : ''}">${t.count != null ? `<b>${n(t.count)}</b><span>of ${n(t.of)}</span>` : k + 1}</div><div><h3>${esc(t.title)}</h3><p>${md(t.text)}</p>${t.why ? `<p><b>Why it should work.</b> ${md(t.why)}</p>` : ''}${t.sure ? `<p class="sure"><b>How sure.</b> ${md(t.sure)}</p>` : ''}${t.draft ? `<p class="ondraft"><b>On the draft.</b> ${md(t.draft)}</p>` : ''}${t.examples?.length ? `<div class="mini">${t.examples.map((id) => `<a href="#v-${esc(id)}" title="${esc(byId.get(id)?.video.title || '')}"><img src="${thumb(id)}" alt="" loading="lazy"></a>`).join('')}</div>` : ''}</div></div>`).join('\n');
  const changes = section.changes?.length ? `<h2>What we would change on the draft, in order</h2>
<div class="panel"><ol class="changes">${section.changes.map((c) => `<li><b>${esc(c.title)}${c.for ? ` <span class="tag size">${esc(c.for)}</span>` : ''}</b>${md(c.text)}</li>`).join('')}</ol></div>` : '';
  const tile = section.tile ? `<h2>${esc(section.tile.title)}</h2>
<div class="panel"><ul class="tilepts">${section.tile.points.map((p) => `<li>${md(p)}</li>`).join('')}</ul></div>` : '';
  // When it is not settled where the picture will go, each place gets its own short list, side by side.
  const uses = section.uses?.length ? `<h2>${esc(section.uses_title || 'Two places it could go, and what changes')}</h2>
<div class="uses">${section.uses.map((u) => `<div class="panel"><h3>${esc(u.title)}</h3><ul class="tilepts">${u.points.map((p) => `<li>${md(p)}</li>`).join('')}</ul></div>`).join('\n')}</div>` : '';
  const asked = (section.searches || []).filter((q) => q.url);
  const total = asked.reduce((s, q) => s + q.videos, 0);
  const body = `<div class="${laneClass(section)}">
<h1>${esc(section.title)}</h1>
<p class="lane">${md(section.intro)}</p>
<p class="built">${n(section.picks.length)} picked from ${n(total)} videos: the most-viewed results for ${n(asked.length)} YouTube searches, his own back catalogue and the outlier sweeps. Each thumbnail was looked at, and each video is set against what its own channel normally gets. Every figure links to where it was read.</p>
${section.draft ? `<div class="skip draftnote"><b>The draft this is for.</b> ${md(section.draft)}</div>` : ''}
${changes}
<h2>What the ones that worked have in common</h2>
<div class="takes">${takes}</div>
${measuresBlock(section)}
${uses}
${tile}
<h2>The references</h2>
${chips}
${groups.map((g) => `<h2 data-group="${esc(g.name)}">${esc(g.name)}</h2>\n<div class="picks">${g.picks.map(pick).join('\n')}</div>`).join('\n')}
<h2>Where these came from</h2>
<div class="panel"><p>YouTube's own results for each search, most-viewed first, limited to the last year unless marked: ${asked.map((q) => `${link(q.url, `"${esc(q.query)}"`)} (${n(q.videos)}${q.all_time ? ', all time' : ''})`).join(', ')}.</p>
<p class="fine">The figure on each thumbnail is how far that video ran past its channel's normal: ViewStats' own multiple where a sweep collected one, his normal at the time for his own uploads, otherwise the video's views over the middle of that channel's newest long videos (read from its public feed). A video with no figure is here for its views alone. Search results are the videos that did well, so this page is a set of references, not a test: nothing here feeds an estimate.</p></div>
</div>`;
  return page({ title: `${section.name}, ${weekTitle(set.week)}`, body, nav: navFor(set, section.id), asof: asofFor(set, latest), script: true, views: sw });
}

// ---- Shorts ideas: a count that climbs --------------------------------------------------------------
// A Short's card is its pitch in words, in order: the first second, each step, the last shot. The
// Short it borrows from sits after the words, small: nobody should have to work the idea out from
// someone else's thumbnail.
// A Short is drawn upright from its own frame; an ordinary video keeps its thumbnail.
// A Short's upright frame. The WebP is about half the weight of the JPEG at the same address.
const shortThumb = (v) => (v.short ? `https://i.ytimg.com/vi_webp/${v.video_id}/oar2.webp` : thumb(v.video_id));
const shortCap = (v) => [esc(v.channel), `<a href="${esc(v.source)}" target="_blank" rel="noopener">${views(v.views)} views</a>`, v.published ? `${esc(shortDay(v.published))} ${v.published.slice(0, 4)}` : v.age ? `posted ${esc(v.age)}` : null, v.duration_sec ? `${n(v.duration_sec)} seconds` : null].filter(Boolean).join(' · ');
const ladderStrip = (rungs) => `<ol class="loop ladder" style="--rungs:${rungs.length}">${rungs.map((r) => `<li><span>${esc(r.n)}</span>${esc(r.text)}</li>`).join('')}</ol>`;
// What a Short's fold holds, as one list in the order it shows them, with one "and".
function shortFoldLabel(idea) {
  const parts = [
    ...(detailOf(idea).length || optionsOf(idea).length ? ['in depth', 'other ways to shoot it'] : []),
    ...(idea.alt_titles?.length ? ['other titles'] : []),
    'where it comes from',
  ];
  const said = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
  return said[0].toUpperCase() + said.slice(1);
}

/** How a Short's format runs against its channels' own normal Short (lib/format-read.mjs), when there is a read. */
function formatReadLine(idea) {
  const r = idea.format_read;
  if (!r?.enough) return '';
  const x = (v) => `${Number(v).toFixed(2)}x`;
  return `<p class="read"><b>How the format runs.</b> ${esc(idea.format_label || 'Shorts like it')}: ${x(r.lift)} their channels' normal Short (likely ${x(r.lo)} to ${x(r.hi)}; ${r.n} Shorts, ${r.channels} channels): a ${chancePct(r.chance_above)} chance it beats it.</p>`;
}

export function shortCard(idea, { compact = false } = {}) {
  const lead = idea.lead;
  return `<div class="card idea short${compact ? ' compact' : ''}" data-group="${idea.priority}" id="${esc(idea.id)}">
  <div>
    <div class="kind">${[idea.tags?.[0], idea.format].filter(Boolean).map(esc).join(' · ')}</div>
    <h3>${esc(idea.title)}</h3>
    ${idea.hook ? `<p class="why"><b>First second.</b> ${esc(idea.hook)}</p>` : ''}
    ${ladderStrip(idea.ladder)}
    <p class="why"><b>Last shot.</b> ${esc(idea.payoff)}</p>
  </div>
  <div>${lead ? `<a class="thumb${lead.short ? ' tall' : ''}" href="${esc(lead.url)}" target="_blank" rel="noopener"><img src="${shortThumb(lead)}" alt="${esc(lead.title)}" loading="lazy"></a><div class="cap">Borrowed from: ${shortCap(lead)}</div>` : ''}</div>
  <div class="big plain"><b>${esc(idea.big.value)}</b><span>${esc(idea.big.label)}</span></div>
  ${formatReadLine(idea)}
  <details><summary>${shortFoldLabel(idea)}</summary>
    <div class="open">
      ${moreBlock(idea, 'shorts')}
      ${idea.alt_titles?.length ? `<div><h4>Other titles</h4><ul>${idea.alt_titles.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
      <div><h4>Where it comes from</h4><p>${md(idea.from)}</p></div>
      ${idea.proof?.length ? `<div class="wide"><h4>More like it</h4><div class="proof">${idea.proof.map((v) => `<div><a href="${esc(v.url)}" target="_blank" rel="noopener"><span class="thumb"><img src="${thumb(v.video_id)}" alt="" loading="lazy"></span>${esc(v.title)}</a><small>${shortCap(v)}</small></div>`).join('')}</div></div>` : ''}
      ${idea.caution ? `<div class="caution"><b>Check first.</b> ${md(idea.caution)}</div>` : ''}
    </div>
  </details>
</div>`;
}

function anglesBlock(a) {
  if (!a?.rows?.length) return '';
  const top = (v) => (v ? `<a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.title)}</a> <small>${esc([v.channel, `${v.exact ? '' : 'about '}${views(v.views)} views`].filter(Boolean).join(' · '))}</small>` : '<small>nothing listed</small>');
  const asked = (r) => r.asked.map((q) => link(q.url, `"${esc(q.query)}"`)).join(', ');
  return `<h2>Where the format is working</h2>
<div class="panel"><div class="scroll"><table class="rp post"><thead><tr><th>What grows</th><th>Past 1M views</th><th>Past 10M</th><th>Shorts listed</th><th>Biggest found</th></tr></thead><tbody>
${a.rows.map((r) => `<tr><td><b>${esc(r.label)}</b><small>${asked(r)}</small></td><td class="num"><b>${n(r.past_1m)}</b></td><td class="num">${n(r.past_10m)}</td><td class="num">${n(r.listed)}</td><td>${top(r.top)}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="fine">Shorts that YouTube lists when asked for Shorts on each question${a.read_at ? `, read ${esc(shortDay(a.read_at))}` : ''}, counted when the title is on the angle. YouTube shows these in its own order with rounded counts, and lists only some of what exists, so every figure is a floor. The biggest in each row was opened and its count read exactly, unless it says "about".${a.note ? ` ${md(a.note)}` : ''}</p></div>`;
}

function shortsPage(set, section, latest, sw = '') {
  const list = section.shorts || [];
  const first = list.filter((i) => i.priority === 'first');
  const more = list.filter((i) => i.priority !== 'first');
  const f = section.format;
  const formatBlock = f ? `<h2>${esc(f.name)}</h2>
<div class="panel">${ladderStrip(f.steps)}${f.notes?.length ? `<ul class="news">${f.notes.map((x) => `<li><b>${esc(x.title)}</b>${md(x.text)} <a href="${esc(x.source)}" target="_blank" rel="noopener">Source</a></li>`).join('')}</ul>` : ''}</div>` : '';
  const groups = [];
  for (const p of section.refs || []) { let g = groups.find((q) => q.name === p.group); if (!g) { g = { name: p.group, picks: [] }; groups.push(g); } g.picks.push(p); }
  const pick = (p) => {
    const v = p.video;
    return `<div class="pick${v.short ? ' tallpick' : ''}" id="v-${esc(v.video_id)}">
  <a class="thumb${v.short ? ' tall' : ''}" href="${esc(v.url)}" target="_blank" rel="noopener"><img src="${shortThumb(v)}" alt="${esc(v.title)}" loading="lazy"></a>
  <div><div class="pv"><b>${views(v.views)}</b> <a href="${esc(v.source)}" target="_blank" rel="noopener">views</a>${v.published ? ` · ${esc(shortDay(v.published))} ${v.published.slice(0, 4)}` : v.age ? ` · ${esc(v.age)}` : ''}${v.duration_sec ? ` · ${n(v.duration_sec)}s` : ''}</div>
  <a class="pt" href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.title)}</a>
  <small>${esc(v.channel)}</small>
  <p class="take">${esc(p.note)}</p></div>
</div>`;
  };
  const src = section.sources;
  const built = `${n(list.length)} ideas, each one a count that climbs. ${src?.listed ? `Built from ${n(src.listed)} Shorts that YouTube listed for ${n(src.questions)} questions${src.read_at ? `, read ${esc(shortDay(src.read_at))}` : ''}; ${n(src.exact)} of them were opened for an exact count. ` : ''}The big number on a card is the views on the Short it borrows from, not a forecast: our estimates are fitted on long videos and are not used here. Every figure links to where it was read.`;
  const body = `<div class="${laneClass(section)}">
<h1>${esc(section.title)}</h1>
<p class="lane">${md(section.intro)}</p>
<p class="built">${built}</p>
${formatBlock}
${!list.length ? `<p class="lane none">${NOTHING_BACKED}</p>` : ''}${first.length ? `<h2 data-group="first">Make these first</h2>
${first.map((i) => shortCard(i)).join('\n')}` : ''}
${more.length ? `<h2 data-group="more">More to pick from</h2>\n${more.map((i) => shortCard(i, { compact: true })).join('\n')}` : ''}
${heldBlock(section, (i) => shortCard(i, { compact: true }))}
${anglesBlock(section.angles)}
${groups.length ? `<h2>Shorts to watch before filming</h2>\n${groups.map((g) => `<h3 class="grp">${esc(g.name)}</h3>\n<div class="picks refs">${g.picks.map(pick).join('\n')}</div>`).join('\n')}` : ''}
</div>`;
  return page({ title: `${section.name}, ${weekTitle(set.week)}`, body, nav: navFor(set, section.id), asof: asofFor(set, latest), script: true, views: sw });
}

const LEVELS = ['strong', 'good', 'some', 'open', 'against'];
/**
 * A tab's week in numbers, in place of a paragraph (the owner, 7 Dec 2026): how many ideas, how many
 * are new against carried over in a week that carries, how many games came out, and how sure the
 * numbers are as one bar with a piece per evidence label. `games` is how many All Out games lead the tab.
 */
function weekStrip(section, games = 0) {
  const ideas = section.ideas || [];
  const st = (count, label, href = '') => (href ? `<a class="st" href="${href}"><b>${n(count)}</b><span>${label}</span></a>` : `<div class="st"><b>${n(count)}</b><span>${label}</span></div>`);
  const carried = ideas.filter((i) => carriedLabel(i)).length;
  const levels = LEVELS.map((k) => [k, ideas.filter((i) => i.evidence?.level === k).length]).filter(([, c]) => c);
  return `<div class="week-strip">${[
    games ? st(games, `All Out game${games === 1 ? '' : 's'} to build`, '#all-out-first') : '',
    st(ideas.length, `video idea${ideas.length === 1 ? '' : 's'}`, games ? '#other-games' : ''),
    carried && ideas.length > carried ? st(ideas.length - carried, 'new this week') : '',
    carried ? st(carried, 'carried over') : '',
    section.held?.length ? st(section.held.length, 'not backed yet', '#not-backed') : '',
    section.dropped?.length ? st(section.dropped.length, 'dropped, still measured', '#dropped') : '',
    levels.length ? `<div class="st mix"><span class="bar">${levels.map(([k, c]) => `<i class="${k}" style="flex:${c}" title="${LEVEL[k]}: ${c}"></i>`).join('')}</span><span>${levels.map(([k, c]) => `${c} ${k}`).join(' · ')}</span></div>` : '',
  ].join('')}</div>
<p class="key">On a card, the line on a meter is a normal video (1x), the dot is the estimate and the bar is its likely range. A grey meter has a range that crosses 1x.</p>`;
}

/** Said on a tab where nothing clears the bar this week (lib/backed.mjs). */
export const NOTHING_BACKED = 'Nothing on this tab has a clear read this week.';
/**
 * The ideas that did not clear the bar, in a closed fold at the foot of their tab (the owner, 7 Dec
 * 2026): each as its compact card, under the one line that says why it is held.
 */
function heldBlock(section, render) {
  const held = section.held || [];
  if (!held.length) return '';
  const one = (i) => `<p class="why-held">${esc(i.held_why || '')}</p>\n${render(i)}`;
  // A long fold sits on the tab's own shelves, each under its heading (lib/backed.mjs).
  const at = new Map(held.map((i) => [i.id, i]));
  const shelves = heldShelves(section);
  const body = shelves.length
    ? shelves.map((s) => `<h3 class="shelf" id="${esc(s.id)}">${esc(s.name)} <span>${plural(s.ids.length, 'idea')}</span></h3>\n${s.ids.map((id) => one(at.get(id))).join('\n')}`).join('\n')
    : held.map(one).join('\n');
  return `<details class="held" id="not-backed"><summary>Not backed yet <span>${plural(held.length, 'idea')}</span></summary>
<p class="fine">These did not reach a clear read, so they are not put forward this week. Each is read again every week and comes back up when it clears.</p>
${body}
</details>`;
}

/** One section's full page. `summary` is the address of the same section in the summary: with it, the page carries the switch. */
export function sectionPage(set, section, latest, { summary = '' } = {}) {
  const sw = viewSwitch('full', summary);
  if (section.kind === 'gallery') return galleryPage(set, section, latest, sw);
  if (section.kind === 'shorts') return shortsPage(set, section, latest, sw);
  const isGames = section.kind === 'games';
  const first = section.ideas.filter((i) => i.priority === 'first');
  const more = section.ideas.filter((i) => i.priority !== 'first');
  const tags = new Map();
  for (const i of section.ideas) tags.set(i.tags?.[0], (tags.get(i.tags?.[0]) || 0) + 1);
  // A long tab's video ideas sit on shelves, with a row of links to each in place of the filter (the owner, 7 Dec 2026).
  // A lane tab that names its shelves is one ranked list with each card's shelf on it (14 Dec 2026): no headings, no filter.
  const shelves = isGames ? [] : shelvesOf(section);
  const laneRanked = section.kind === 'lane' && Boolean(listedShelves(section)?.some(Boolean));
  const chips = laneRanked ? '' : shelves.length ? `<nav class="shelves" aria-label="Categories">${shelves.map((s) => `<a href="#${s.id}">${esc(s.name)} <b>${n(s.ideas.length)}</b></a>`).join('')}</nav>` : tags.size > 1 ? `<div class="chips"><button class="chip" data-tag="*" aria-pressed="true">All ${section.ideas.length}</button>${[...tags].map(([t, c]) => `<button class="chip" data-tag="${esc(t)}" aria-pressed="false">${esc(t)} ${c}</button>`).join('')}</div>` : '';
  const m = set.model;
  const ao = section.all_out;
  const built = isGames
    ? `Each game is judged as a game first: what is already on All Out${ao ? ` (${n(ao.games)} public games, read hourly)` : ''}, what the same idea has done on other platforms, what would bring players back and what it takes to build. The estimate for the first video on it sits inside each card. Every figure links to where it was read.${section.report ? ` <a href="${esc(section.report.href)}">${esc(section.report.label)}</a>` : ''}`
    : `Built from ${m.catalog ? `${n(m.catalog.videos)} of his own uploads, ` : ''}${n(m.market.videos)} recent videos on ${n(m.market.pages)} other channels, ${n(m.outliers.n)} outlier videos and his ${n(m.fit.n_videos)} labelled uploads. Every figure links to where it was read. <a href="${METHODS}">How the scores work</a> · <a href="/research/">See the research</a>`;
  const card = isGames ? gameCard : ideaCard;
  const leftOut = section.left_out?.length ? `<h2>Trends we left out, and why</h2><div class="skip"><ul>${section.left_out.map((r) => `<li><b>${esc(r.trend)}</b>: ${md(r.why)}</li>`).join('')}</ul></div>` : '';
  const aoNote = ao ? `<p class="fine">All Out figures are from its public game list, read hourly by our own collector: this is the sample of ${esc(shortDay(ao.sample_at.slice(0, 10)))}, ${esc(ao.sample_at.slice(11, 16))} UTC (${link(ao.source, `${n(ao.games)} public games, ${n(ao.playing)} players in them`)}). "Plays in the last day" is a game's running total at that sample less its total at the sample 24 hours earlier. The label on each card is our own rule, not a fitted one: a kind is "proven" when a like game has been public for at least four weeks and still gets 1,000 plays a day, "open space" when we found nothing like it, and "small so far" when the like games have stayed under that. The games under "Build first" are our pick; the rest are tests, in order of how small the build is.</p>` : '';
  // Games that came out of the set because their players or audience have gone: named, with the reading, and no card.
  const dropped = section.dropped?.length ? `<h2 id="dropped">${section.kind === 'games' ? 'Dropped: the wave has passed' : 'Dropped: the players have gone'}</h2><div class="skip"><ul>${section.dropped.map((r) => `<li><b>${esc(r.trend)}</b>${r.reading ? `: ${r.reading.source ? link(r.reading.source, r.reading.text) : esc(r.reading.text)}` : ''}${r.why ? `. ${md(r.why).replace(/^<p>|<\/p>\s*$/g, '')}` : ''}</li>`).join('')}</ul><p class="fine">${section.kind === 'games' ? 'A trend with under a quarter of the views on new videos left is not built on. It is still measured each week and can come back.' : 'A game with under a quarter of its players or of the views on new videos left is not put forward as a video, however well his old videos on it did. It is still measured each week and can come back.'}</p></div>` : '';
  const posted = section.already_posted?.length ? `<h2>Trending, but he has already posted it</h2><div class="skip"><ul>${section.already_posted.map((r) => `<li><b>${esc(r.trend)}</b>: <a href="${r.video.url}" target="_blank" rel="noopener">${esc(r.video.title)}</a> (${views(r.video.views)} views)${r.note ? `. ${esc(r.note)}` : ''}</li>`).join('')}</ul></div>` : '';
  // The main channel's page opens on games we could build on All Out around what is being watched
  // now. The first picks and the next five get full cards; the rest are compact.
  const gamesSection = section.id === 'ssundee' ? set.sections.find((s) => s.kind === 'games') : null;
  const latch = gamesSection ? gamesSection.ideas.filter((i) => i.topic?.grade) : [];
  const fullCards = latch.filter((i) => i.priority === 'first').length + 5;
  const latchBlock = latch.length ? `<h2 id="all-out-first">Build it on All Out, then play it</h2>
<p class="lane">Each one starts from something people are watching right now, named first. The game would be ours to build; the title is the first video on it. There are ${n(latch.length)} to pick from. ${latch.some((i) => i.priority === 'first') ? 'The build-first picks lead; then the' : 'The'} topics clearly above their channels' normal come before the rest, the biggest wave (views on it in the last 30 days) first. The big number is what a video on it gets against its own channel's normal, where that could be measured.</p>
${latch.map((i, k) => latchCard(i, gamesSection, set, { compact: k >= fullCards })).join('\n')}
${alreadyBlock(gamesSection, { brief: true, href: sectionHref(set.week, gamesSection) })}
<h2 id="other-games">Videos on other people's games</h2>` : '';
  const body = `<div class="${laneClass(section)}">
<h1>${esc(section.title)}</h1>
${isGames ? `<p class="lane">${md(section.intro)}</p>
<p class="built">${built}</p>` : `${weekStrip(section, latch.length)}
<details class="notes"><summary>Notes on this week's set</summary><p class="lane">${md(section.intro)}</p><p class="built">${built}</p></details>`}
${section.kind === 'spotlight' ? countdownBlock(section.overview?.countdown) : ''}${section.kind === 'spotlight' ? overviewBlock(section, set) : ''}
${section.kind === 'spotlight' ? '<h2>Videos to make around it</h2>' : ''}
${latchBlock}
${chips}
${!section.ideas.length ? `<p class="lane none">${NOTHING_BACKED}</p>` : shelves.length ? shelves.map((s) => `<h2 class="shelf" id="${s.id}"${s.first ? ' data-group="first"' : ''}>${esc(s.name)} <span>${plural(s.ideas.length, 'idea')}</span></h2>\n${s.ideas.map((i) => card(i, section, set, s.first ? {} : { compact: true })).join('\n')}`).join('\n') : `${first.length ? `<h2 data-group="first">${isGames ? 'Build these first' : 'Do these first'}</h2>
${first.map((i) => card(i, section, set)).join('\n')}` : ''}
${more.length ? `<h2 data-group="more">${isGames ? 'More game ideas' : 'More for this week'}</h2>\n${more.map((i) => card(i, section, set, { compact: true })).join('\n')}` : ''}`}
${heldBlock(section, (i) => card(i, section, set, { compact: true }))}
${isGames ? allOutRead(section) : ''}
${posted}
${alreadyBlock(section)}
${dropped}
${leftOut}
${aoNote}
${section.kind === 'spotlight' ? '' : laneRead(section, set)}
</div>`;
  return page({ title: `${section.name}, ${weekTitle(set.week)}`, body, nav: navFor(set, section.id), asof: asofFor(set, latest), script: true, views: sw });
}

/**
 * Past weeks (the owner, 7 Dec 2026: "just say the date and let you fully open the archived
 * document"): one line per week, newest first, its date linked to the whole week as published.
 * @param open  where a week opens (the build passes the version the site opens on); default its full pages
 */
export function weeksPage(sets, latest, { open = (set) => `/week/${set.week}/` } = {}) {
  const rows = [...sets].sort((a, b) => (a.week < b.week ? 1 : -1)).map((set) => `<li><a href="${esc(open(set))}">${esc(prettyDay(set.week))}</a></li>`).join('\n');
  const body = `<h1>Past weeks</h1>
<ul class="weeks">
${rows}
</ul>`;
  return page({ title: 'Past weeks', body, nav: navFor(latest, 'weeks'), asof: asofFor(latest, latest) });
}

const KINDS = [['methods', 'How it works'], ['daily', 'Daily trend reports'], ['sweep', 'Outlier sweeps'], ['study', 'Channel studies'], ['games', 'Games and platforms'], ['ideas', 'Earlier idea sets']];

export function researchIndex(pieces, latest) {
  const groups = KINDS.map(([kind, label]) => {
    const list = pieces.filter((p) => p.kind === kind);
    if (!list.length) return '';
    return `<h2>${label}</h2><div class="lib">${list.map((p) => `<a class="doc" href="${p.href || `/research/${p.id}/`}">
  <div class="d">${esc(prettyDay(p.date))}</div><div class="n"><b>${esc(p.big.value)}</b><span>${esc(p.big.label)}</span></div>
  <h3>${esc(p.title)}</h3><p>${esc(p.finding)}</p><div class="go">Open</div></a>`).join('')}</div>`;
  }).join('\n');
  const body = `<h1>Research</h1>
<p class="lane">Everything the weekly sets are built on, in one place: the daily reports, the outlier sweeps, the channel studies and the earlier idea work.</p>
${groups}`;
  return page({ title: 'Research', body, nav: navFor(latest, 'research'), asof: asofFor(latest, latest) });
}

export function researchPage({ piece, part, partIndex, content, latest }) {
  const parts = piece.parts.length > 1 ? `<div class="parts">${piece.parts.map((p, i) => `<a href="${p.href}"${i === partIndex ? ' aria-current="page"' : ''}${p.external ? ' target="_blank" rel="noopener"' : ''}>${esc(p.label)}</a>`).join('')}</div>` : '';
  const body = `<p class="crumb"><a href="/research/">Research</a> / ${esc(prettyDay(piece.date))}</p>
<h1>${esc(piece.title)}</h1>
<p class="lane">${esc(piece.finding)}</p>
${parts}
${content}`;
  return page({ title: part?.label && piece.parts.length > 1 ? `${piece.title}: ${part.label}` : piece.title, body, nav: navFor(latest, 'research'), asof: asofFor(latest, latest) });
}

export function dailyReport(rep) {
  const vid = (v) => `<a href="https://www.youtube.com/watch?v=${v.video_id}" target="_blank" rel="noopener"><span class="thumb"><img src="${thumb(v.video_id)}" alt="" loading="lazy">${v.multiple != null ? `<span class="mult">${times(v.multiple)}</span>` : ''}</span>${esc(v.title)}<small>${esc(v.channel)} · ${views(v.views)} views</small></a>`;
  return `<div class="panel"><p>${md(rep.summary)}</p></div>
<h2>Ideas in this report</h2>
${rep.ideas.map((i) => `<div class="panel"><div class="kind">${esc(i.label || '')}</div><h3>${esc(i.title)}</h3><p>${md(i.why_now)}</p>${i.beats?.length ? `<ol>${i.beats.map((b) => `<li>${esc(b)}</li>`).join('')}</ol>` : ''}${i.proof_videos?.length ? `<div class="strip">${i.proof_videos.map(vid).join('')}</div>` : ''}</div>`).join('\n')}
<h2>Trending videos</h2>
<div class="panel"><div class="strip">${rep.videos.map(vid).join('')}</div></div>
<h2>Games</h2>
<div class="panel scroll"><table class="plain"><thead><tr><th>Game</th><th>Platform</th><th>Number</th><th>Change</th><th>Source</th></tr></thead><tbody>${rep.games.map((g) => `<tr><td>${esc(g.name)}</td><td>${esc(g.platform)}</td><td class="num">${n(g.value)} ${esc(g.unit)}</td><td>${esc(g.change || '')}</td><td><a href="${esc(g.source)}" target="_blank" rel="noopener">source</a></td></tr>`).join('')}</tbody></table></div>
<h2>Channels</h2>
<div class="panel scroll"><table class="plain"><thead><tr><th>Channel</th><th>Number</th><th>Change</th><th>Source</th></tr></thead><tbody>${rep.channels.map((c) => `<tr><td>${esc(c.name)}</td><td class="num">${n(c.value)} ${esc(c.unit)}</td><td>${esc(c.change || '')}</td><td><a href="${esc(c.source)}" target="_blank" rel="noopener">source</a></td></tr>`).join('')}</tbody></table></div>`;
}

export function ideaBank(ideas) {
  return `<p class="fine">${n(ideas.length)} stored ideas. These were written before the play-now rule, so some need an owner deal or a custom mod.</p>
${ideas.map((i) => `<div class="panel"><div class="kind">${esc([i.platform, i.game, i.format_tag].filter(Boolean).join(' · '))}</div><h3>${esc((i.titles && i.titles[0]) || i.name)}</h3><p>${esc(i.pitch || i.hook || '')}</p>${i.beats?.length ? `<details style="border:0;padding:0"><summary>Beats</summary><ol>${i.beats.map((b) => `<li>${esc(typeof b === 'string' ? b : b.text || JSON.stringify(b))}</li>`).join('')}</ol></details>` : ''}</div>`).join('\n')}`;
}

export function uploadsTable(pull) {
  const rows = [...pull.videos].sort((a, b) => (a.published && b.published ? (a.published < b.published ? 1 : -1) : b.views - a.views));
  return `<p class="fine">${n(rows.length)} videos, read ${esc(prettyDay(pull.read_at))} from <a href="${esc(pull.source || pull.channel_url || '#')}" target="_blank" rel="noopener">YouTube's public pages</a>.${pull.complete === false ? ' Older uploads are listed by title only on YouTube without a view count, so they are not shown.' : ''}</p>
<div class="panel scroll"><table class="plain"><thead><tr><th></th><th>Video</th><th>Views</th><th>Posted</th></tr></thead><tbody>${rows.map((v) => `<tr><td style="width:120px"><a class="thumb" href="https://www.youtube.com/watch?v=${v.video_id}" target="_blank" rel="noopener"><img src="${thumb(v.video_id)}" alt="" loading="lazy"></a></td><td><a href="https://www.youtube.com/watch?v=${v.video_id}" target="_blank" rel="noopener">${esc(v.title)}</a></td><td class="num">${n(v.views)}</td><td class="num">${esc(v.published || '')}</td></tr>`).join('')}</tbody></table></div>`;
}

/** The top of the methods page for sets scored with the whole-catalogue model (Dec 2026 onward). */
function estimateWorkings(m, { popularity = false } = {}) {
  const c = m.catalog;
  const tm = c.title_model;
  const cal = tm.calibration;
  const carry = m.carry;
  const st = m.stack;
  const pct = (v) => `${Math.round(v * 100)}%`;
  const found = m.market.panels?.found;
  const scan = m.market.panels?.scan;
  const carryLine = !carry ? 'There were too few title words used on both sides to measure whether a lift elsewhere carries over to him, so the market is shown on each card but does not move the estimate.'
    : carry.used ? `That lift moves his starting point, but only as far as lifts elsewhere have carried over to him: about ${pct(carry.slope)} of the way (plausibly ${pct(Math.max(carry.slope_lo, 0))} to ${pct(carry.slope_hi)}), measured on ${n(carry.words)} title words used on both sides in the last year (rank correlation ${carry.rank_correlation}, p = ${carry.p}).`
      : `This week a lift elsewhere did not reliably carry over to his channel (${n(carry.words)} shared title words, rank correlation ${carry.rank_correlation}, p = ${carry.p}), so the market is shown on each card but does not move the estimate.`;
  const blendLine = !st ? '' : `The two are averaged, ${pct(st.weights.attrs)} labelled model and ${pct(st.weights.title)} catalogue model: the weights that best matched his ${n(st.n)} labelled uploads when each prediction was made without seeing the video. Held out, that average explains ${(st.skill_r2 * 100).toFixed(1)}% of how those videos did, against ${(st.alone.attrs * 100).toFixed(1)}% for the labelled model alone and ${(st.alone.title * 100).toFixed(1)}% for the catalogue model alone. Those differences are within the noise of ${n(st.n)} videos; the average is kept so the wording of a title still counts for something.`;
  const sq = m.sequence;
  const seqLine = !sq?.his?.enough ? '' : `<li id="game-age"><b>Allow for a game wearing off.</b> For every game named at the end of his titles with ${MIN_PER_GAME} to ${MAX_PER_GAME} videos (${n(sq.his.games)} games, ${n(sq.his.videos)} videos), each video's result against his normal at the time is set against its place in that game's run: first, second, third. A game is only ever compared with itself, so one that does well throughout does not count. Each time his count on a game doubled, the result ran ${chg(sq.his.per_doubling)} (likely between ${chg(sq.his.hi)} and ${chg(sq.his.lo)}, p = ${sq.his.p}; the range comes from re-drawing whole games, since a long series is one piece of evidence, not thirty).${sq.market?.enough ? ` Other channels, read the same way from the last year's scan: ${chg(sq.market.per_doubling)} (likely between ${chg(sq.market.hi)} and ${chg(sq.market.lo)}), from ${n(sq.market.games)} runs of one channel on one game. That is a cross-check and is not applied a second time.` : ''} ${sq.his.real ? `The whole range is on one side of no change, so it is applied: an idea on a game he has already posted is marked down by how much later his next video sits than the average of the ones his record is made of, and the study's own range is added to the estimate's. A game he has never played, a platform he plays all the time (Among Us, Minecraft, Roblox, Fortnite) and a game that would be new on All Out are left alone.` : 'The range includes no change at all, so it is shown here and not applied to any estimate.'} Part of the drop is selection and not wearing off: he makes a second video because the first did well, and a run often ends on a weak one. For judging his next video on a game, that is the right reading either way.</li>`;
  return `<p class="crumb"><a href="/research/">Research</a> / fitted ${esc(prettyDay(m.day))}</p>
<h1>How the scores work</h1>
<p class="lane">Each idea card carries one estimate, a label, and the evidence behind them. None of it is typed by hand: a program works it out from the collected data every week, and this page shows that week's workings.</p>

<h2>What a card shows</h2>
<div class="panel prose">
<p><b>The big number</b> is what videos like this are expected to average against his normal (1x is a normal video for him at the time), with the range it plausibly sits in. When the data has not moved an idea clearly either way, the card shows the lead video's views instead and says "No clear read yet".</p>
<p><b>The label</b> is how sure the data is that videos like this run above his normal: Strong evidence at 90% or more, Good at 75%, Some at 60%, and "Numbers lean against" at 25% or less. Anything in between is "No clear read yet". Good and Strong are kept for ideas whose own topic has been tested, on his channel or on other channels: an idea that only looks right on paper tops out at Some.</p>
<p><b>The chips</b> say what each source showed by itself: his own channel, other channels, a format's own record, and how strong the lead video is.</p>
<p><b>The fold</b> breaks the idea into what it is made of (its game or format, and the hooks that make it different from the video it came from) and shows how each has run on his channel and on other channels, counting every matching video, good or bad. An idea can be new while its ingredients each have a record.</p>
<p>Keeping "is it working out there" apart from "does it suit this channel" is borrowed from TrendScout, our real-estate content tool, which scores every trend twice in the same way.</p>
</div>

<h2>How the estimate is built</h2>
<div class="tiles">
  <div class="tile"><b>${n(c.videos)}</b><span>of his uploads read with views</span><small>${pct(c.covered)} of the channel, each against the ${c.window} uploads around it</small></div>
  <div class="tile"><b>x${c.spread.typical_real_difference}</b><span>real difference between kinds of his videos</span><small>beyond luck, from ${n(c.spread.groups)} groups. Every idea starts inside this</small></div>
  <div class="tile"><b>${pct(cal.raw)}</b><span>of a lift the model predicted showed up on his next videos</span><small>forward test on his newest ${n(tm.tested_on)} uploads, give or take ${pct(cal.se)}</small></div>
  ${carry ? `<div class="tile"><b>${pct(Math.max(carry.slope, 0))}</b><span>of a lift on other channels has shown up on his</span><small>${n(carry.words)} shared title words, p = ${carry.p}${carry.used ? '' : '. Not counted this week'}</small></div>` : ''}
</div>
<div class="panel prose"><ol>
<li><b>Start at his normal.</b> Most kinds of video land near it. How far "near" reaches is measured, not assumed: across ${n(c.spread.groups)} groups of his videos, the real difference between kinds, once luck is taken out, is about x${c.spread.typical_real_difference} either way. An idea whose topic has never been tested sits at 1x with that much room, and each untested hook adds a little more, as any unfamiliar title word does.</li>
<li><b>Look at other channels.</b> For each ingredient, every long video from the last ${m.market.recent_days ?? 180} days that has it, against that channel's own normal: ${n(scan?.pages ?? m.market.pages)} scanned channel pages${found?.pages ? `, plus ${n(found.pages)} channels found posting this week's topics (${n(found.searches)} YouTube searches, read ${esc(shortDay(found.read_at))})` : ''}. A topic is never tested on the channels a search for it turned up, because search shows the videos that did well; those are shown on the card separately and marked as flattering. Views are heavy-tailed, so two guards apply: no single video counts for more than a 1-in-20 result either way, and a channel counts by the square root of its videos on the topic. One freak upload, or one channel's long series, cannot carry a topic by itself. ${carryLine}</li>
<li><b>Update with his own record.</b> Every upload of his that shares an ingredient, each measured against the ${c.window} uploads around it in time, so 2016 is never compared with 2026. Recent uploads count more: one ${c.half_life_uploads} uploads back counts half. This is one regression over the title's words, its shape and the idea's ingredients (${n(tm.columns)} columns), so two ingredients that overlap are not counted twice.</li>
<li><b>Discount his record by the forward test.</b> The model is tested by predicting each block of his newest uploads from older uploads only. On those videos a lift it predicted showed up at ${pct(cal.raw)} of its size, so its say is ${cal.slope < 1 ? `cut to ${pct(cal.slope)}` : 'taken as it stands (never scaled up)'}. The range is not narrowed with it, so a discounted estimate is never a surer one. What other channels added in step 2 is already on his scale, so it is not cut a second time.</li>
${st ? `<li><b>Add what the rest of the video says</b> (main-channel ideas). Steps 1 to 4 are about the idea's ingredients. The rest is the wording of the title and the things a title cannot show: platform, format, lobby size, spending, thumbnail style, from the regression further down this page. ${blendLine}</li>` : ''}
${popularity ? `<li><b>Check the game is still popular.</b> His old videos on a game show the game as it was. Two readings say what is left of it. Players: the count now against the count in the months he posted his videos on it (Steam's live count and monthly history; Roblox shows only a live count, so its history starts with our own reads). Audience: of the year's most-viewed YouTube videos for the idea's searches, the views on those uploaded in the last two months against those uploaded in the months he posted, each allowed for how long it has had to collect views and nothing under ${MIN_AGE} days old counted. The share that is left is the two combined (their geometric mean). When it is under 100%, the estimate is worked out twice, once with his videos on that game counted in full and once with them left out, as if he had never played it, and the two are averaged with the share that is left as the weight on the first. The gap between the two readings is added to the range, so a marked-down estimate is never a surer one. His record never gets less than ${Math.round(FLOOR * 100)}% of the say. A game whose newest video of his is under ${FRESH_DAYS} days old is left alone, and a game he has never played has nothing to re-weigh: its estimate already rests on other channels' newest uploads, which show the game as it is now. Separately, a game is read against its own best: the players now against its best month, or against its highest day where that is all a tracker shows. A game under ${Math.round(FADED * 100)}% of the level it is read against is taken out of the set, unless ${n(BIG_PLAYERS)} or more are still playing it: that one stays with a "past its peak" note and is never a first pick. One more case is kept: a topic with a linked date still to come within ${AHEAD_DAYS} days (a new season, a film). Its videos are far below the last release's because it sits between releases, so it stays with a "between releases" note and is never a first pick; once the day has passed it is read like anything else. Which way its players moved over the last 30 days is stated on the card whenever there are readings to work it out from. The share is a measurement; using it as the weight is our rule, not something fitted, and the audience reading comes from search results, so treat it as an indicator.</li>` : ''}
${seqLine}
<li><b>Keep what is not known in the range.</b> Whatever is still unknown about the ingredients counts in full, however sure the rest is. That is why a new game with no record on either side reads "No clear read yet" even when its format suits him, and why the ranges are wide.</li>
</ol>
<p>One video is still one video: any single upload typically lands within x${c.typical_miss} of his normal either way, whatever the estimate says. The estimate is about the average of videos like this, which is the part an idea can change.</p>
</div>

<h2>The forward test</h2>
<div class="panel"><div class="scroll"><table class="plain"><thead><tr><th>How hard wording is pulled toward "no effect"</th><th>Videos predicted</th><th>Variation explained</th><th>Rank correlation</th><th></th></tr></thead><tbody>
${tm.forward.map((t) => `<tr><td>${t.strength}</td><td class="num">${n(t.n)}</td><td class="num">${(t.skill_r2 * 100).toFixed(1)}%</td><td class="num">${t.rank_correlation}</td><td>${t.strength === tm.strength ? '<b>used</b>' : ''}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="fine">Each row is the same model with a different setting, predicting his newest ${n(tm.tested_on)} uploads in blocks of 60 using only uploads older than each block. A title explains only a few percent of how a video does, which is why the ranges on the cards are wide. Calibration on those videos: ${cal.raw} (give or take ${cal.se}), where 1 means the model's lifts showed up in full. It is capped at 1 and never goes below 0. An ingredient is found by words in a title, so its record and the wording are one model and are tested together.</p></div>

${carry ? `<h2>Does a lift on other channels carry over to his?</h2>
<div class="panel"><div class="scroll"><table class="plain"><thead><tr><th>Word in the title</th><th>On his channel, last year</th><th>On other channels, last year</th></tr></thead><tbody>
${carry.examples.map((e) => `<tr><td>${esc(e.words)}</td><td class="num"><b>${x(e.his)}</b> <small>${n(e.n_his)} videos</small></td><td class="num"><b>${x(e.market)}</b> <small>${n(e.n_market)} videos</small></td></tr>`).join('\n')}
</tbody></table></div>
<p class="fine">The ${carry.examples.length} most-used of ${n(carry.words)} title words that appear on both sides (at least 4 of his videos, and 8 videos on 4 other channels). Across all of them the slope is ${carry.slope} (plausibly ${carry.slope_lo} to ${carry.slope_hi}): a word running 50% above other channels' normal has gone with about ${Math.round((Math.exp(carry.slope * Math.log(1.5)) - 1) * 100)}% on his. Rank correlation ${carry.rank_correlation}, p = ${carry.p} from 5,000 shuffles. The market side of each word is first pulled toward 1.0 by how few videos it rests on. ${carry.used ? 'The link is weak and not certain, so a trend elsewhere moves an idea a little and never decides it.' : 'The link is too weak to count this week.'}</p></div>` : ''}

`;
}

export function methodsPage(set, latest) {
  const m = set.model;
  const f = m.fit;
  const eff = [...f.effects].sort((a, b) => Math.log(b.plain.multiplier) - Math.log(a.plain.multiplier));
  const topics = m.market.topics?.list || [];
  // Lobby size is in the model twice (a per-player slope and a step at seven), so the two rows only mean something together.
  const perPlayer = f.effects.find((e) => e.key === 'group_size');
  const bigLobby = f.effects.find((e) => e.key === 'big_lobby');
  const lobbyNote = perPlayer && bigLobby ? ` Lobby size is in the model twice, as a per-player slope and as a step at seven players, so read those two rows together: in the scoring model a ten-player lobby comes out at ${x(perPlayer.multiplier ** 6 * bigLobby.multiplier)} a four-player one.` : '';
  const oldTop = `<p class="crumb"><a href="/research/">Research</a> / fitted ${esc(prettyDay(m.day))}</p>
<h1>How the scores work</h1>
<p class="lane">Each idea card carries up to four checks. None of them is typed by hand: a program works them out from the collected data every week, and this page shows that week's workings.</p>

<h2>The four checks on a card</h2>
<div class="panel prose">
<p><b>1. Trend test.</b> Is this topic beating channels' own normal right now? Uses every recent upload on ${n(m.market.pages)} channel pages, not just the ones that did well.</p>
<p><b>2. His channel.</b> What a regression on his own last 12 months expects from a video with this platform, format, lobby size, thumbnail style and title wording.</p>
<p><b>3. A format's own record.</b> For Fortnite ideas, how that format did against his other Fortnite videos of the same era. For SSundee Plus, how that kind of video has done on the channel so far.</p>
<p><b>4. The lead video.</b> How strong the outlier behind the idea is next to outliers from channels of about its size.</p>
<p>The label on each card (Strong, Good, Some, Untested, Leans against) counts these: a rising trend or a proven format adds two, a channel estimate above his normal or a strong lead video adds one, and a falling trend or a format that has run low takes two away.</p>
<p>Keeping "is it working out there" apart from "does it suit this channel" is borrowed from TrendScout, our real-estate content tool, which scores every trend twice in the same way. The checks are never added into one score, because they measure different things on different samples.</p>
</div>

`;
  const body = `${m.catalog ? estimateWorkings(m, { popularity: set.sections.some((s) => (s.ideas || []).some((i) => i.popularity)) }) : oldTop}
<h2>${m.catalog ? 'His labelled last 12 months: what lifts a video' : 'His channel: what lifts a video'}</h2>
<div class="panel">
<p>A regression on his ${n(f.n_videos)} labelled uploads (the ${f.n_left_out_too_new} newest are left out because their views are still climbing). The outcome is the logarithm of views. The age of the video and the date are always in the model, so a January video is never compared unfairly with a November one. Each row is the effect of one thing with the other ${f.n_features - 1} held fixed.</p>
<div class="tiles">
  <div class="tile"><b>${Math.round(f.cv.skill_r2 * 100)}%</b><span>of the variation it explains on videos it has not seen</span><small>10-fold cross-validation, repeated 5 times, over a model that only knows age and date</small></div>
  <div class="tile"><b>p = ${f.cv.permutation_p}</b><span>that this skill is luck</span><small>from refitting on shuffled data 300 times</small></div>
  <div class="tile"><b>x${f.cv.typical_miss}</b><span>typical miss on one video</span><small>so an estimate of 1.1x can easily land at 0.8x or 1.5x</small></div>
</div>
<div class="scroll"><table class="rp"><thead><tr><th>What the video has</th><th>Videos</th><th>Plain regression</th><th class="plot">${axis(0.5, 2)}</th><th>Used for scoring</th></tr></thead><tbody>
${eff.map((e) => `<tr><td>${esc(e.label)}</td><td class="num">${n(e.n_with)}</td><td class="num"><b>${x(e.plain.multiplier)}</b> <small>${x(e.plain.lo)} to ${x(e.plain.hi)}</small></td><td class="plot">${track(e.plain.multiplier, e.plain.lo, e.plain.hi, { dim: !(e.plain.lo > 1 || e.plain.hi < 1) })}</td><td class="num">${x(e.multiplier)}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="fine">The dot is the estimate and the line is its 90% range from 500 bootstrap refits; grey rows cross 1.0 and are not settled. "Used for scoring" is the same model with every effect pulled toward 1.0 (ridge regression, strength chosen by cross-validation), which predicts unseen videos better than the plain estimates do. Numbers on idea cards use that column.${lobbyNote}</p>
</div>

<h2>One at a time: which things are linked to views at all</h2>
<div class="panel scroll"><table class="plain"><thead><tr><th>Measured</th><th>Test</th><th>p</th><th>After correcting for ${f.tests.length} tests (q)</th></tr></thead><tbody>
${[...f.tests].sort((a, b) => a.p - b.p).map((t) => `<tr><td>${esc(t.variable)}${t.levels ? `<br><small>${t.levels.map((l) => `${esc(l.level)} ${x(l.median_multiple)} (${l.n})`).join(' · ')}</small>` : ''}</td><td>${esc(t.test)}${t.test.startsWith('Spearman') ? ` <small>r = ${t.stat}</small>` : ''}</td><td class="num">${t.p}</td><td class="num">${t.q <= 0.1 ? `<b>${t.q}</b>` : t.q}</td></tr>`).join('\n')}
</tbody></table>
<p class="fine">Each row tests one thing against age-adjusted views, on its own. Group differences use a Kruskal-Wallis test and yes/no or counted things use Spearman's rank correlation, both with p-values from 4,000 shuffles. q is the Benjamini-Hochberg false-discovery rate: bold rows hold up after allowing for how many things were tried.</p></div>

<h2>${m.catalog ? 'Other channels: the trend test' : 'The trend test'}</h2>
<div class="panel prose">
<p>For every video in the ${esc(shortDay(m.market.scan_day))} scan (${n(m.market.videos)} videos on ${n(m.market.pages)} channel pages), the model takes out the channel's own level and a curve for how old the video is. What is left is how far that video ran above or below its channel's normal. A topic's lift is the average of that leftover across the videos whose titles match.</p>
<p>The p-value asks: inside each of those channels, would the same number of videos picked at random have done as well? It shuffles the videos within each channel thousands of times.${m.catalog ? ' The average being tested is a guarded one: no single video counts for more than a 1-in-20 result either way, and a channel counts by the square root of its videos on the topic.' : ''} A topic needs at least 5 videos on 3 channels to be tested at all${m.catalog ? `, and only videos from the last ${m.market.recent_days ?? 180} days count as the topic "now"` : ''}.</p>
<p>This matters because an outlier list only contains winners. GTA 6 fills this week's outlier list, yet across every GTA 6 video on the scanned channels the lift is not distinguishable from 1.0.</p>
<p><b>How viral a topic is</b> (the big number on an All Out game card) is this same test, on the topic's uploads of the last 30 days, across every channel page we hold: what a video on it gets against its own channel's normal, with the range the shuffles give. Beside it the card counts the videos that ran at three times their channel's normal or more, the views YouTube shows on the topic's uploads of the last 30 days against the 30 before, and how many passed a million. The channels found by searching for the topic are in that figure, and search shows winners, so the same test on channels not found that way is printed next to it as the check. The All Out cards are in this order: topics whose whole range is above 1.0 first, then about normal, then the ones too thin to measure, with the bigger wave leading inside each group. A count of how many channels posted a topic says it is common. This says whether it is working.</p>
</div>
${topics.length ? `<div class="panel"><h4>Title words that passed this week</h4>
<div class="scroll"><table class="rp"><thead><tr><th>Words in the title</th><th>Videos</th><th>Channels</th><th>Against channels' normal</th><th class="plot">${axis(0.25, 4)}</th><th>q</th></tr></thead><tbody>
${[...topics].sort((a, b) => b.lift - a.lift).map((t) => `<tr><td>${esc(t.words)}</td><td class="num">${n(t.n)}</td><td class="num">${n(t.channels)}</td><td class="num"><b>${x(t.lift)}</b> <small>${x(t.lo)} to ${x(t.hi)}</small></td><td class="plot">${track(t.lift, t.lo, t.hi, { min: 0.25, max: 4 })}</td><td class="num">${t.q}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="fine">${n(m.market.topics.tested)} words and word pairs were tested (${esc(m.market.topics.rule)}). These are long videos only. Words in other languages show up because the scan includes non-English channels.</p></div>` : ''}

<h2>How strong an outlier really is</h2>
<div class="panel">
<p>A multiple says how far a video ran above its channel's normal. Small channels throw up huge multiples from few views, so the same number means different things at different sizes. Each lead video is ranked against the 150 collected outliers from channels closest to its size.</p>
<div class="scroll"><table class="plain"><thead><tr><th>Channel size (subscribers)</th><th>Outliers collected</th><th>Median multiple</th><th>Top tenth starts at</th></tr></thead><tbody>
${m.outliers.spread_by_size.map((s) => `<tr><td>${s.from === 0 ? 'Under' : `${views(s.from)} to`} ${s.to > 1e11 ? 'and over' : views(s.to)}${s.to > 1e11 ? '' : ''}</td><td class="num">${n(s.n)}</td><td class="num">${x(s.median)}</td><td class="num"><b>${x(s.top_tenth)}</b></td></tr>`).join('\n').replace(/10M to and over/, '10M and over')}
</tbody></table></div>
<p class="fine">From ${n(m.outliers.n)} ViewStats outliers in ${m.outliers.runs.length} collection runs.</p></div>

${m.fortnite ? `<h2>His Fortnite formats</h2><div class="panel">${fortniteFormats(m.fortnite)}</div>` : ''}

${m.plus ? `<h2>SSundee Plus so far</h2>
<div class="panel scroll"><table class="plain"><thead><tr><th>Kind of video</th><th>Videos</th><th>Median views</th><th>Against the rest, age allowed for</th><th>p</th><th>Against the rest, raw</th><th>p</th></tr></thead><tbody>
${m.plus.groups.map((g) => `<tr><td>${esc(g.group)}</td><td class="num">${g.n}</td><td class="num">${n(g.median_views)}</td><td class="num"><b>${x(g.against_rest_age_adjusted)}</b></td><td class="num">${g.p_age_adjusted}</td><td class="num">${x(g.against_rest_raw)}</td><td class="num">${g.p_raw}</td></tr>`).join('\n')}
</tbody></table>
<p class="fine">${esc(m.plus.caution)} With so few videos a regression would be noise, so each kind is compared with the rest by a permutation test (20,000 shuffles).${m.catalog ? ' An SSundee Plus idea starts from the same place as a main-channel one, and its own record is this table\'s row for its kind; his main-channel history is shown on the card for reference but not counted, because the audience is different.' : ''} ${m.plus.left_out_too_new} video was under three days old and is left out.</p></div>` : ''}

<h2>What these numbers cannot tell you</h2>
<div class="panel prose"><ul>
<li>They describe what went with more views, not what caused them. He chose which videos to make, and that choice is tangled up in every effect.</li>
<li>${n(f.n_videos)} videos is a small sample. Effects seen in fewer than about 15 videos are especially loose, and their ranges show it.</li>
<li>The model cannot see how good the title, thumbnail or the first 30 seconds were. That is most of what decides a video.</li>
<li>The scanned channels lean toward Roblox and family gaming. ${m.catalog ? 'Channels found by search fill some of the gap, but each gives only its 15 newest long videos, so its normal is a rough one.' : 'Party games, Rust and most SSundee Plus topics are thin there and show as untested.'}</li>
<li>A new game has no history. "No clear read yet" means exactly that, not "bad".</li>${m.catalog ? '\n<li>Views on his older videos are read today, not at the time. Comparing each video with the uploads around it removes most of that, but a video that kept being found for years still looks better than it did in its first month.</li>\n<li>An ingredient is found by words in a title. A video that fits the idea but never names it in the title is missed, and a title that uses the word for something else is counted.</li>' : ''}
<li>Each week's estimates are saved with the set, so later they can be checked against what he actually posted.</li>
</ul></div>`;
  return page({ title: 'How the scores work', body, nav: navFor(latest, 'research'), asof: asofFor(latest, latest) });
}

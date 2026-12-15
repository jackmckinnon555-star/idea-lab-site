// A small client for the YouTube Data API v3, for the few calls the Idea Lab needs.
//
// The key goes in a request header (X-Goog-Api-Key), never in the address, so it cannot end up in a
// saved link, a log line or an error. Every call's cost is counted against a daily budget kept in
// data/api/youtube-<day>.json (the day turns over at midnight Pacific, when Google resets the quota),
// and a call that would pass the cap is refused before it is sent.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { scrub } from './secret.mjs';

export const COST = { search: 100, videos: 1, channels: 1, playlistItems: 1 };
const API = 'https://www.googleapis.com/youtube/v3';
const UA = 'idea-lab-site/0.1 (research tool)';

export class BudgetError extends Error {}
export class RefusedError extends Error {}

/** The quota day: the date in Los Angeles. */
export const quotaDay = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

/** "PT1H2M3S" as seconds. */
export const isoSeconds = (text) => { const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(String(text || '')); return m ? (Number(m[1] || 0) * 86400) + (Number(m[2] || 0) * 3600) + (Number(m[3] || 0) * 60) + Number(m[4] || 0) : 0; };

export function ytClient({ key, fetchImpl = fetch, budgetDir, cap = 9000, now = () => new Date() }) {
  if (!key) throw new Error('no YouTube key');
  const file = () => join(budgetDir, `youtube-${quotaDay(now())}.json`);
  const read = () => (budgetDir && existsSync(file()) ? JSON.parse(readFileSync(file(), 'utf8')) : { units: 0, calls: {} });
  const spend = (kind) => {
    const b = read();
    if (b.units + COST[kind] > cap) throw new BudgetError(`today's YouTube budget is spent (${b.units} of ${cap} units used); ${kind} was not asked`);
    b.units += COST[kind]; b.calls[kind] = (b.calls[kind] || 0) + 1;
    if (budgetDir) { mkdirSync(budgetDir, { recursive: true }); writeFileSync(file(), JSON.stringify(b)); }
  };
  // A refusal that is not about today's quota (a bad key, the API switched off, a block) writes a STOP
  // file, and nothing more is asked until the owner has looked and removed it. Running out of quota
  // only closes the day: the budget is marked spent and tomorrow starts fresh.
  const stopFile = () => join(budgetDir, 'STOP-youtube.txt');
  const call = async (kind, path, params) => {
    if (budgetDir && existsSync(stopFile())) throw new RefusedError(`a STOP file is in place (${readFileSync(stopFile(), 'utf8').trim()}); ${kind} was not asked`);
    spend(kind);
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '')).toString();
    let res;
    try { res = await fetchImpl(`${API}/${path}?${qs}`, { headers: { 'x-goog-api-key': key, 'user-agent': UA, accept: 'application/json' } }); } catch (e) { throw new Error(`YouTube ${kind}: no answer (${scrub(e.message)})`); }
    if (res.status === 403 || res.status === 429) {
      let reason = '';
      try { reason = (await res.json())?.error?.errors?.[0]?.reason || ''; } catch { /* no body */ }
      const said = `YouTube ${kind} was refused (${res.status}${reason ? `, ${scrub(reason)}` : ''})`;
      if (budgetDir) {
        mkdirSync(budgetDir, { recursive: true });
        if (/quota|dailyLimit|rateLimit/i.test(reason)) { const b = read(); b.units = Math.max(b.units, cap); b.closed = said; writeFileSync(file(), JSON.stringify(b)); }
        else writeFileSync(stopFile(), `${now().toISOString()} ${said}\n`);
      }
      throw new RefusedError(said);
    }
    if (res.status !== 200) throw new Error(`YouTube ${kind} answered ${res.status}`);
    return res.json();
  };
  const chunks = (list, size = 50) => { const out = []; for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size)); return out; };
  const video = (v) => ({
    video_id: v.id, title: v.snippet?.title || '', channel: v.snippet?.channelTitle || null, channel_id: v.snippet?.channelId || null,
    published: v.snippet?.publishedAt || null, views: Number(v.statistics?.viewCount || 0), likes: v.statistics?.likeCount != null ? Number(v.statistics.likeCount) : null,
    duration_sec: isoSeconds(v.contentDetails?.duration), made_for_kids: v.status?.madeForKids ?? null, description: v.snippet?.description || '',
  });
  return {
    spent: () => read().units,
    /** Full details for up to any number of video ids, 50 a call (1 unit each call). */
    async videos(ids) {
      const out = [];
      for (const part of chunks([...new Set(ids)])) out.push(...((await call('videos', 'videos', { part: 'snippet,statistics,contentDetails,status', id: part.join(','), maxResults: 50 })).items || []).map(video));
      return out;
    },
    /** One search: the ids of up to 50 videos (100 units). `after` is an ISO date. */
    async search(q, { after = null, order = 'viewCount', max = 50, region = 'US' } = {}) {
      const data = await call('search', 'search', { part: 'id', type: 'video', q, order, maxResults: Math.min(50, max), publishedAfter: after, regionCode: region, relevanceLanguage: 'en', safeSearch: 'none' });
      return (data.items || []).map((i) => i.id?.videoId).filter(Boolean);
    },
    /** A channel's newest uploads: video ids, newest first (1 unit a page of 50). */
    async uploads(channelId, { max = 50 } = {}) {
      const playlistId = `UU${String(channelId).slice(2)}`;
      const ids = []; let pageToken = null;
      do {
        const data = await call('playlistItems', 'playlistItems', { part: 'contentDetails', playlistId, maxResults: 50, pageToken });
        ids.push(...(data.items || []).map((i) => i.contentDetails?.videoId).filter(Boolean));
        pageToken = data.nextPageToken || null;
      } while (pageToken && ids.length < max);
      return ids.slice(0, max);
    },
    async channels(ids) {
      const out = [];
      for (const part of chunks([...new Set(ids)])) out.push(...((await call('channels', 'channels', { part: 'snippet,statistics', id: part.join(','), maxResults: 50 })).items || []).map((c) => ({ channel_id: c.id, name: c.snippet?.title || '', subscribers: Number(c.statistics?.subscriberCount || 0), videos: Number(c.statistics?.videoCount || 0) })));
      return out;
    },
    /** What YouTube lists as most popular in a region and category (20 is Gaming). 1 unit. */
    async mostPopular({ region = 'US', category = '20', max = 50 } = {}) {
      return ((await call('videos', 'videos', { part: 'snippet,statistics,contentDetails,status', chart: 'mostPopular', regionCode: region, videoCategoryId: category, maxResults: Math.min(50, max) })).items || []).map(video);
    },
  };
}

// View model for the report page. Pure functions so they can be tested without a browser.
import { isGaming, totals } from "./data.mjs";

/** 4860000 -> "4.86M", 10900000 -> "10.9M", 364000 -> "364K": three significant figures. */
export function formatCount(n) {
  if (n == null || Number.isNaN(n)) return "?";
  const unit = (v, s) => (v >= 100 ? Math.round(v) : v >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100) + s;
  if (n >= 1e9) return unit(n / 1e9, "B");
  if (n >= 1e6) return unit(n / 1e6, "M");
  if (n >= 1e3) return unit(n / 1e3, "K");
  return String(n);
}

/** The niche most of the group's videos share, for the small label above its title. */
export function groupKind(members) {
  const counts = new Map();
  for (const r of members) for (const n of r.niches) counts.set(n, (counts.get(n) ?? 0) + 1);
  let best = null;
  for (const [n, c] of counts) if (!best || c > best[1]) best = [n, c];
  return best ? best[0] : "Videos";
}

const byViews = (a, b) => (b.viewsNum ?? 0) - (a.viewsNum ?? 0);

/** 3 -> "3x", 7.84 -> "7.8x", 143.2 -> "143x", 1300 -> "1.3Kx" */
export function formatMultiple(n) {
  if (n == null) return "?";
  if (n >= 1000) return formatCount(n) + "x";
  return (n >= 100 ? String(Math.round(n)) : String(Math.round(n * 10) / 10)) + "x";
}

const TOKEN = /\{([a-zA-Z]+)(?::([\w-]+))?\}/g;

/** Replaces {name} (or {name:groupId}) with values from `tokens`; an unknown token stays as written so `check` can flag it. */
export function fillTemplate(text, tokens) {
  return typeof text === "string" ? text.replace(TOKEN, (whole, name, id) => tokens[id ? `${name}:${id}` : name] ?? whole) : text;
}

/** Any {token} still in the text after filling. */
export const unfilledTokens = (text) => (typeof text === "string" ? [...text.matchAll(TOKEN)].map((m) => m[0]) : []);

function groupTokens(members) {
  const mult = members.map((r) => r.multipleNum).filter((x) => x != null);
  const subs = members.map((r) => r.subsNum).filter((x) => x != null);
  return {
    n: String(members.length),
    views: formatCount(totals(members).views),
    multLow: formatMultiple(Math.min(...mult)),
    multHigh: formatMultiple(Math.max(...mult)),
    subsLow: formatCount(Math.min(...subs)),
    subsHigh: formatCount(Math.max(...subs)),
    channels: String(new Set(members.map((r) => r.channel)).size),
  };
}

const rowTokens = (r) => ({ mult: r.multiple, views: formatCount(r.viewsNum), subs: r.subs, age: r.age });

/**
 * Everything one tab of the page shows. `groups` is groups.json (or null when it is missing, in
 * which case every video lands in "everything else"). `name` is "all" or "gaming".
 */
export function buildView(rows, groups, name) {
  // The SSundee fit view is the videos its groups name, nothing else; it has no "everything else".
  const fitIds = new Set((groups?.ssundee?.groups ?? []).flatMap((g) => g.videoIds ?? []));
  const pool = name === "gaming" ? rows.filter(isGaming) : name === "ssundee" ? rows.filter((r) => fitIds.has(r.id)) : rows;
  const byId = new Map(pool.map((r) => [r.id, r]));
  const v = groups?.[name] ?? { groups: [], ungrouped: name === "ssundee" ? [] : pool.map((r) => r.id) };
  // Numbers in the written text come from tokens, never from typing: {n} {views} {multLow} {multHigh}
  // {subsLow} {subsHigh} {channels} inside a group; {n:groupId} {views:groupId} {multHigh:groupId} ... in takeaways.
  const viewTokens = {};
  const grouped = (v.groups ?? [])
    .map((g) => {
      const members = (g.videoIds ?? []).map((id) => byId.get(id)).filter(Boolean).sort(byViews);
      if (!members.length) return null;
      const t = groupTokens(members);
      for (const [k, val] of Object.entries(t)) viewTokens[`${k}:${g.id}`] = val;
      return { id: g.id, title: fillTemplate(g.title, t), read: fillTemplate(g.read, t), kind: g.kind ?? groupKind(members), lane: g.lane ?? "main", members, ...totals(members) };
    })
    .filter(Boolean)
    .sort((a, b) => b.views - a.views);
  // The fit view shows its groups under two lanes: the family-friendly main channel and SSundee Plus.
  const lanes = { main: grouped.filter((g) => g.lane === "main"), plus: grouped.filter((g) => g.lane === "plus") };
  const ungrouped = (v.ungrouped ?? []).map((id) => byId.get(id)).filter(Boolean).sort(byViews);
  const top = pool.filter((r) => r.multipleNum != null).sort((a, b) => b.multipleNum - a.multipleNum).slice(0, 8);
  const notes = {};
  for (const [id, text] of Object.entries(v.notes ?? {})) notes[id] = byId.has(id) ? fillTemplate(text, rowTokens(byId.get(id))) : text;
  const takeaways = (v.summary ?? []).map((t) => fillTemplate(t, viewTokens));
  return { pool, groups: grouped, lanes, laneText: v.lanes ?? {}, source: v.source ?? null, ungrouped, takeaways, notes, top };
}

/** "7d" -> "7 days", "30d" -> "30 days", anything else is shown as written. */
const rangeText = (r) => (/^(\d+)d$/.test(r) ? `${parseInt(r, 10)} ${parseInt(r, 10) === 1 ? "day" : "days"}` : String(r));
const minutes = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

/**
 * The chips naming the filter a run used, read from slices.json's `filter`. A run collected before the
 * filter was recorded (no `filter`) used the owner's original one.
 */
export function filterChips(filter) {
  const f = filter ?? { range: "7d", views: 50000, score: 2.8, subs: 1000, duration: 279, niches: null };
  const chips = ["Long videos", `Uploaded in the last ${rangeText(f.range)}`, `${formatCount(f.views)}+ views`, `Outlier score ${f.score}+`, `${minutes(f.duration)}+ long`];
  chips.push(f.subs > 0 ? `${formatCount(f.subs)}+ subscribers` : "Any subscriber count");
  chips.push(Array.isArray(f.niches) && f.niches.length ? `${f.niches.join(" and ")} niche only` : "All niches, plus Gaming on its own");
  if (f.keywords?.length) chips.push(`Keyword check: ${f.keywords.join(", ")}`);
  return chips;
}

export const watchUrl = (id) => `https://www.youtube.com/watch?v=${id}`;
export const viewstatsUrl = (id) => `https://www.viewstats.com/pro/outliers/${id}`;
export const thumbUrl = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

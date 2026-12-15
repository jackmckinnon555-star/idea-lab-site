// Data model for Outlier Trends: parse ViewStats text into numbers once, and check
// that every collected video lands in exactly one place in each view.

const SUFFIX = { K: 1e3, M: 1e6, B: 1e9 };

/** "364K" -> 364000, "1.04M" -> 1040000, "2.1M subs" -> 2100000, junk -> null */
export function parseCount(text) {
  const m = /^\s*([\d][\d,]*(?:\.\d+)?)\s*([KMB])?\b/i.exec(String(text ?? ""));
  if (!m) return null;
  const base = Number(m[1].replace(/,/g, ""));
  if (!Number.isFinite(base)) return null;
  return Math.round(base * (m[2] ? SUFFIX[m[2].toUpperCase()] : 1));
}

/** "22:29" -> 1349, "04:31:09" -> 16269, "" -> null */
export function parseDuration(text) {
  const m = /^\s*(?:(\d+):)?(\d{1,2}):(\d{2})\s*$/.exec(String(text ?? ""));
  if (!m) return null;
  return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

/** "3.3x" -> 3.3, "1.3Kx" -> 1300, "143x" -> 143, "?" -> null */
export function parseMultiple(text) {
  const m = /^\s*([\d][\d,]*(?:\.\d+)?)\s*([KMB])?\s*x\s*$/i.exec(String(text ?? ""));
  if (!m) return null;
  const base = Number(m[1].replace(/,/g, ""));
  return Number.isFinite(base) ? base * (m[2] ? SUFFIX[m[2].toUpperCase()] : 1) : null;
}

/** Keeps the text fields exactly as collected and adds the numbers the page needs. */
export function normalizeRow(raw) {
  return {
    id: raw.id,
    title: raw.title,
    channel: raw.channel,
    multiple: raw.multiple,
    subs: raw.subs,
    views: raw.views,
    age: raw.age,
    duration: raw.duration,
    niches: Array.isArray(raw.niches) ? raw.niches.slice() : [],
    viewsNum: parseCount(raw.views),
    multipleNum: parseMultiple(raw.multiple),
    subsNum: parseCount(raw.subs),
    durationSec: parseDuration(raw.duration),
  };
}

export const isGaming = (row) => row.niches.includes("Gaming");

/**
 * Every collected video must sit in exactly one group or in `ungrouped`, per view.
 * The "all" view covers every row; the "gaming" view covers only Gaming rows.
 * Returns a list of readable problems; an empty list means the grouping is valid.
 */
export function validateGroups(rows, groups) {
  const errors = [];
  const byId = new Map(rows.map((r) => [r.id, r]));
  // The Gaming view is the same set as All when every collected video is a Gaming video, so such a run has no Gaming tab.
  const views = [["all", rows]];
  if (groups?.gaming || rows.some((r) => !isGaming(r))) views.push(["gaming", rows.filter(isGaming)]);
  errors.push(...validateFit(rows, groups?.ssundee));
  for (const [name, expected] of views) {
    const view = groups?.[name] ?? { groups: [], ungrouped: [] };
    const seen = new Map();
    const place = (id) => seen.set(id, (seen.get(id) ?? 0) + 1);
    const groupIds = new Set();
    for (const g of view.groups ?? []) {
      if (!g.id || !g.title || !g.read || !Array.isArray(g.videoIds)) {
        errors.push(`${name}: group ${JSON.stringify(g?.id ?? g?.title ?? "?")} needs id, title, read and videoIds`);
        continue;
      }
      if (groupIds.has(g.id)) errors.push(`${name}: group id ${g.id} is used twice`);
      groupIds.add(g.id);
      g.videoIds.forEach(place);
    }
    (view.ungrouped ?? []).forEach(place);
    for (const [id, count] of seen) {
      if (!byId.has(id)) errors.push(`${name}: ${id} is unknown (not in rows.json)`);
      else if (name === "gaming" && !isGaming(byId.get(id))) errors.push(`${name}: ${id} is not a Gaming video`);
      else if (count > 1) errors.push(`${name}: ${id} appears more than once`);
    }
    for (const row of expected) {
      if (!seen.has(row.id)) errors.push(`${name}: ${row.id} is missing from groups and ungrouped ("${row.title}")`);
    }
  }
  return errors;
}

export const LANES = ["main", "plus"];

/**
 * The SSundee fit view holds only the videos that would work for him, so it does not have to cover every
 * row. Each group names a lane ("main" for the family-friendly channel, "plus" for SSundee Plus), every id
 * must be a collected video, and a video sits in at most one group.
 */
export function validateFit(rows, fit) {
  const errors = [];
  if (!fit) return errors;
  const known = new Set(rows.map((r) => r.id));
  const seen = new Set();
  const groupIds = new Set();
  for (const g of fit.groups ?? []) {
    if (!g.id || !g.title || !g.read || !Array.isArray(g.videoIds)) {
      errors.push(`ssundee: group ${JSON.stringify(g?.id ?? g?.title ?? "?")} needs id, title, read and videoIds`);
      continue;
    }
    if (!LANES.includes(g.lane)) errors.push(`ssundee: group ${g.id} has lane ${JSON.stringify(g.lane)}, expected one of ${LANES.join(", ")}`);
    if (groupIds.has(g.id)) errors.push(`ssundee: group id ${g.id} is used twice`);
    groupIds.add(g.id);
    for (const id of g.videoIds) {
      if (!known.has(id)) errors.push(`ssundee: ${id} is unknown (not in rows.json)`);
      else if (seen.has(id)) errors.push(`ssundee: ${id} appears more than once`);
      seen.add(id);
    }
  }
  return errors;
}

/** Sums views from the numeric field, never from the display text. */
export function totals(rows) {
  return { views: rows.reduce((sum, r) => sum + (r.viewsNum ?? 0), 0), count: rows.length };
}

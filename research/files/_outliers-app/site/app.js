// Renders one run (data/<day>/) as the report. Every piece of collected text goes in through
// textContent (the h() helper appends strings as text nodes), never innerHTML.
import { totals } from "/lib/data.mjs";
import { buildView, filterChips, formatCount, watchUrl, viewstatsUrl, thumbUrl } from "/lib/view.mjs";

const ID = /^[\w-]{11}$/;
const SAFE_URL = /^https:\/\/[\w.-]+\/[\w\-./?=&%@]*$/;
const VIEWS = ["all", "gaming", "ssundee"];
const app = document.getElementById("app");

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : String(kid));
  return el;
}

async function getJson(path, optional = false) {
  const res = await fetch(path, { cache: "no-store" });
  if (!res.ok) {
    if (optional) return null;
    throw new Error(`${path}: ${res.status}`);
  }
  return res.json();
}

function route(runs) {
  const m = /^#(\d{4}-\d{2}-\d{2}(?:-[a-z0-9]+)?)?(?:\/(gaming|ssundee))?$/.exec(location.hash) ?? [];
  return { day: runs.includes(m[1]) ? m[1] : runs[0], view: VIEWS.includes(m[2]) ? m[2] : "all" };
}
const go = (day, view) => { location.hash = view === "all" ? `#${day}` : `#${day}/${view}`; };

// A run folder is a date, plus a label when there was a second run that day: "2026-12-02-ssundee" shows as "Dec 2, 2026 (ssundee)".
const longDay = (day) => {
  const [, date, label] = /^(\d{4}-\d{2}-\d{2})(?:-(.+))?$/.exec(day) ?? [, day, ""];
  return new Date(date + "T12:00:00").toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }) + (label ? ` (${label})` : "");
};

function thumb(row, { mult = true } = {}) {
  if (!ID.test(row.id)) return h("div", { class: "thumb" });
  const img = h("img", { loading: "lazy", src: thumbUrl(row.id), alt: "" });
  img.addEventListener("error", () => img.remove());
  return h("a", { class: "thumb", href: watchUrl(row.id), target: "_blank", rel: "noopener" }, img, mult && h("span", { class: "mult" }, row.multiple), h("span", { class: "dur" }, row.duration));
}

const meLine = (r) => `${r.channel} · ${formatCount(r.viewsNum)} views · ${r.age}`;
const videoTile = (r) => h("div", { class: "v" }, thumb(r), h("div", { class: "ti" }, r.title), h("div", { class: "me" }, meLine(r)));

function row(r, note) {
  const ok = ID.test(r.id);
  return h("div", { class: "row" },
    h("div", { class: "ti" }, r.title),
    h("div", { class: "nums" }, `${r.multiple} · ${formatCount(r.viewsNum)} views · ${r.subs} · ${r.duration}`),
    note && h("div", { class: "nt" }, note),
    ok && h("div", { class: "links" }, h("a", { href: watchUrl(r.id), target: "_blank", rel: "noopener" }, "Watch"), " · ", h("a", { href: viewstatsUrl(r.id), target: "_blank", rel: "noopener" }, "ViewStats")));
}

function groupCard(g, notes) {
  const word = g.count === 1 ? "video" : "videos";
  return h("section", { class: "card" },
    h("div", { class: "head" },
      h("div", { class: "t" }, h("div", { class: "kind" }, `${g.kind} · ${g.count} ${word}`), h("h3", null, g.title), h("p", { class: "read" }, g.read)),
      h("div", { class: "big" }, h("b", null, formatCount(g.views)), h("span", null, "combined views"))),
    h("div", { class: "strip" }, g.members.slice(0, 4).map(videoTile)),
    h("details", null, h("summary", null, `Show all ${g.count} ${word} with links`), h("div", { class: "rows" }, g.members.map((r) => row(r, notes[r.id])))));
}

function coverage(rows, slices, v, view) {
  const n = (num, label) => h("div", { class: "n" }, h("b", null, String(num)), label);
  const poolLabel = view === "ssundee" ? `videos that fit (of ${rows.length} read)` : v.pool.length === rows.length ? "videos read" : `Gaming videos (of ${rows.length} read)`;
  const el = h("div", { class: "cover" },
    n(v.pool.length, poolLabel),
    n(slices?.searches ?? "?", "searches run"),
    view === "ssundee" ? [n(v.lanes.main.length, "main-channel groups"), n(v.lanes.plus.length, "SSundee Plus groups")] : [n(v.groups.length, "groups found"), n(v.ungrouped.length, "still ungrouped")]);
  if (slices) {
    const unresolved = slices.unresolved ?? [];
    el.append(h("p", { class: "say" },
      `Each ViewStats search shows at most 40 videos, so any search that filled up was split into narrower ones until it ended on its own: ${slices.complete} of ${slices.searches} searches ended by themselves and ${slices.splitIntoNarrower} were split.` +
        (unresolved.length || !["done", "keywords-stopped"].includes(slices.crawlState) ? "" : slices.crawlState === "keywords-stopped" ? " Nothing in the niche sweep was cut off; only the keyword check was stopped early (below)." : " Nothing was cut off.")));
    if (unresolved.length) el.append(h("div", { class: "warn" }, `${unresolved.length} ${unresolved.length === 1 ? "search" : "searches"} never reached its end, so some videos in ${unresolved.length === 1 ? "it" : "them"} may be missing:`, h("ul", null, unresolved.map((s) => h("li", null, `${s.label} (${s.n} read)`)))));
    if (slices.keywords?.length) {
      const sweep = slices.filter?.niches?.length ? `${slices.filter.niches.join(" and ")} sweep` : "niche sweep";
      const fmt = (k) => (k.videos ? `“${k.q}” (${k.videos} related, ${k.notInSweep} outside the ${sweep})` : `“${k.q}”`);
      const done = slices.keywords.filter((k) => k.complete !== false), stopped = slices.keywords.filter((k) => k.complete === false);
      el.append(h("p", { class: "say" }, `Keyword check, to see what the ${sweep} could miss. Searched to the end: ${done.map(fmt).join(", ") || "none"}.` +
        (stopped.length ? ` Stopped early because their results turned to unrelated videos: ${stopped.map(fmt).join(", ")}.` : "") +
        (slices.unrelatedSetAside ? ` ${slices.unrelatedSetAside} unrelated results were set aside.` : "")));
    }
    if (slices.onlyInAllSearch > 0) el.append(h("div", { class: "warn" }, `${slices.onlyInAllSearch} videos showed up only in the All-niches search and in no niche search, so a niche may not have been searched.`));
    if (slices.crawlState && !["done", "keywords-stopped"].includes(slices.crawlState)) el.append(h("div", { class: "warn" }, `The collection did not finish (state: ${slices.crawlState}).`));
  }
  return el;
}

const LANE_TITLES = { main: "Main channel", plus: "SSundee Plus" };

/** The SSundee fit tab: the concepts that would work for him, under the lane each belongs to. */
function fitSections(v) {
  const out = [];
  if (v.takeaways.length) out.push(h("h2", null, "What stands out"), h("section", { class: "card takeaways" }, h("ul", null, v.takeaways.map((t) => h("li", null, t)))));
  for (const lane of ["main", "plus"]) {
    const groups = v.lanes[lane];
    if (!groups.length) continue;
    const text = v.laneText[lane] ?? {};
    out.push(h("h2", null, text.title ?? LANE_TITLES[lane]), text.intro && h("p", { class: "lane" }, text.intro), groups.map((g) => groupCard({ ...g, count: g.members.length }, v.notes)));
  }
  if (v.source && SAFE_URL.test(v.source.url ?? "")) out.push(h("p", { class: "foot" }, "How this was chosen: ", h("a", { href: v.source.url, target: "_blank", rel: "noopener" }, v.source.label ?? v.source.url), "."));
  return out;
}

function render(day, view, runs, rows, slices, groups) {
  const v = buildView(rows, groups, view);
  const gamingCount = rows.filter((r) => r.niches.includes("Gaming")).length;
  const all = totals(rows);
  const picker = runs.length > 1
    ? h("select", { "aria-label": "Run", onchange: (e) => go(e.target.value, view) }, runs.map((d) => h("option", { value: d, selected: d === day }, longDay(d))))
    : longDay(day);
  // Tabs: everything collected; Gaming when some videos are outside it; the SSundee fit when the run has one.
  const tabs = [["all", slices?.filter?.niches?.length ? `Everything collected (${rows.length})` : `All niches (${rows.length})`]];
  if (rows.some((r) => !r.niches.includes("Gaming"))) tabs.push(["gaming", `Gaming (${gamingCount})`]);
  if (groups?.ssundee) tabs.push(["ssundee", `Fits SSundee (${buildView(rows, groups, "ssundee").pool.length})`]);
  const shown = tabs.some(([name]) => name === view) ? view : "all";
  const sv = shown === view ? v : buildView(rows, groups, shown);

  const page = [
    h("h1", null, "Outlier Trends"),
    h("p", { class: "sub" }, "What is working right now, grouped by idea. ViewStats Outliers, read on ", picker, ` · ${formatCount(all.views)} views across ${all.count} videos.`),
    h("ul", { class: "chips", "aria-label": "The filter this report ran" }, filterChips(slices?.filter).map((c) => h("li", { class: "chip" }, c))),
    coverage(rows, slices, sv, shown),
    tabs.length > 1 && h("div", { class: "tabs", role: "group", "aria-label": "Which videos" }, tabs.map(([name, label]) => h("button", { "aria-pressed": String(shown === name), onclick: () => go(day, name) }, label))),
  ];

  if (!groups) page.push(h("div", { class: "cover" }, h("p", { class: "warn" }, "groups.json is missing for this run, so nothing is grouped yet. Every video is listed under Everything else.")));
  if (!sv.pool.length) {
    page.push(h("p", { class: "empty" }, shown === "gaming" ? "No Gaming videos in this run." : shown === "ssundee" ? "No videos matched SSundee's fit in this run." : "No videos in this run."));
  } else if (shown === "ssundee") {
    page.push(fitSections(sv));
  } else {
    if (sv.takeaways.length) page.push(h("h2", null, "What stands out"), h("section", { class: "card takeaways" }, h("ul", null, sv.takeaways.map((t) => h("li", null, t)))));
    if (sv.groups.length) page.push(h("h2", null, "Groups that all did well"), sv.groups.map((g) => groupCard({ ...g, count: g.members.length }, sv.notes)));
    page.push(h("h2", null, "Biggest multiples"), h("div", { class: "top" }, sv.top.map((r) => h("div", { class: "v" }, h("div", { class: "x" }, r.multiple), thumb(r, { mult: false }), h("div", { class: "ti" }, r.title), h("div", { class: "me" }, meLine(r))))));
    if (sv.ungrouped.length) page.push(h("h2", null, "Everything else"), h("section", { class: "card" }, h("details", null, h("summary", null, `Show the ${sv.ungrouped.length} videos that did not fit a group`), h("div", { class: "rows" }, sv.ungrouped.map((r) => row(r, sv.notes[r.id]))))));
  }
  const floor = slices?.filter?.score ?? 2.8;
  page.push(h("p", { class: "foot" }, `Multiples are ViewStats’ own, as shown on each video. They can sit below the filter’s ${floor} minimum because ViewStats computes the filter and the number on the card separately. Views are as ViewStats showed them when read, and totals are summed from those numbers. Thumbnails load from YouTube.`));
  document.title = `Outlier Trends · ${longDay(day)}`;
  app.replaceChildren(...page.flat(Infinity).filter(Boolean));
}

async function main() {
  try {
    const runs = await getJson("/api/runs");
    if (!runs.length) {
      app.replaceChildren(h("h1", null, "Outlier Trends"), h("p", { class: "empty" }, "No runs yet. Collect one by following COLLECT.md, then reload this page."));
      return;
    }
    const { day, view } = route(runs);
    const [rows, slices, groups] = await Promise.all([getJson(`/data/${day}/rows.json`), getJson(`/data/${day}/slices.json`, true), getJson(`/data/${day}/groups.json`, true)]);
    render(day, view, runs, rows, slices, groups);
  } catch (e) {
    app.replaceChildren(h("h1", null, "Outlier Trends"), h("p", { class: "empty" }, `The report could not load (${e.message}). Is node server.mjs running?`));
  }
}

window.addEventListener("hashchange", main);
main();

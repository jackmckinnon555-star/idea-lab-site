// HTML for the daily report and the past reports list. Every figure comes from the compiled report
// (lib/daily/compile.mjs); nothing is worked out here beyond picking what to show.
import { esc, page } from '../render.mjs';
import { SECTIONS, FLAG, FLAG_TAG, TAP_PROOF_MAX } from './rules.mjs';
import { dayTitle } from './compile.mjs';

const FACE_PROOF_MAX = 4;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOT = ' &middot; ';
const HEAD = '<link rel="stylesheet" href="/daily.css">\n';
const AUDIENCE = { ssundee: 'SSundee', plus: 'SSundee Plus', 'allout-game': 'All Out game', 'allout-channel': 'All Out channel' };
const out = (url, inner, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${esc(url)}" target="_blank" rel="noopener">${inner}</a>`;

/** '9 Dec' from '2026-12-09'. */
function dayMonth(day) {
  const d = new Date(String(day).slice(0, 10) + 'T00:00:00Z');
  return Number.isNaN(d.getTime()) ? esc(day) : `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}
/** "Found 9 Dec &middot; day 6", or "New today" on the first report that holds it. */
function foundLine(item) {
  if (!item.found || !(Number(item.age) > 1)) return 'New today';
  return `Found ${dayMonth(item.found)}${DOT}day ${Number(item.age)}`;
}
function channelLine(c) {
  if (!c) return '';
  const words = `${Number(c.count)} ${Number(c.count) === 1 ? 'channel' : 'channels'} ${Number(c.count) === 1 ? c.label.replace(/^have /, 'has ') : c.label}`;
  return c.url ? out(c.url, esc(words)) : esc(words);
}
const badge = (r) => out(r.url, esc(r.badge), 'badge');
// The webp thumbnail is missing for some videos: the plain JPEG always exists.
const fallback = (r) => ` onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${esc(r.id)}/hqdefault.jpg'"`;
const img = (r, w, h) => `<img src="${esc(r.thumbnail)}" alt="" loading="lazy" width="${w}" height="${h}"${fallback(r)}>`;
/** "from the ViewStats sweep of 14 Dec": the sweep a row's multiple was read in (its run folder starts with the day). */
const sweepNote = (r) => (/^\d{4}-\d{2}-\d{2}/.test(String(r.run || '')) ? ` <span class="sweep">from the ViewStats sweep of ${dayMonth(r.run.slice(0, 10))}</span>` : '');
const audienceTag = (a) => `<span class="aud aud-${esc(a)}">${esc(AUDIENCE[a] || a)}</span>`;

/** A small picture of a proof video with its badge on it, linked to the video. */
const faceThumb = (r) => out(r.url, `${img(r, 160, 90)}<span class="mult badge">${esc(r.badge)}</span>`, 'thumb sm');

// The face sits inside <summary>, so it holds spans (shown as blocks) and the h3 only.
function face(item) {
  const meta = [foundLine(item), channelLine(item.channelsSoFar)].filter(Boolean).join(DOT);
  const strip = (item.proofRows || []).slice(0, FACE_PROOF_MAX).map(faceThumb).join('');
  const pitches = (item.pitches || []).map((p) => `<span class="pl">${audienceTag(p.audience)} ${esc(p.title)}</span>`).join('');
  return `<summary>
${item.flagged ? `<span class="tag-outside">${esc(FLAG_TAG)}</span>\n` : ''}<h3>${esc(item.headline)}</h3>
<span class="meta">${meta}</span>
<span class="face-strip">${strip}</span>
<span class="verdict">${esc(item.verdict)}</span>
<span class="pitch-lines">${pitches}</span>
</summary>`;
}

function proofVideo(r) {
  return `<li>${out(r.url, img(r, 320, 180), 'thumb')}
<span class="vt">${out(r.url, esc(r.title))}</span>
<span class="vc">${esc(r.channel)}</span> ${badge(r)}${sweepNote(r)}</li>`;
}

function formatsOf(item) {
  const seen = new Map();
  for (const p of item.pitches || []) if (p.formatPattern && !seen.has(p.format)) seen.set(p.format, p);
  return [...seen.values()];
}

function carryLine(item) {
  const base = !(Number(item.age) > 1) ? 'First report to hold it is today.' : `In the reports since ${dayMonth(item.found)}, day ${Number(item.age)}.`;
  return item.keepReason ? `${base} Kept because ${esc(item.keepReason)}` : base;
}

const num = (v) => Number(v).toLocaleString('en-US');
/** "on 13 Dec" for a day, "in Nov 2026" for a steamcharts month (YYYY-MM). */
function whenOf(date) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(date || ''));
  return m && Number(m[2]) >= 1 && Number(m[2]) <= 12 ? `in ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : `on ${dayMonth(date)}`;
}
/** A games card's corroboration as one linked phrase: "Steam players 1,200 on 1 Nov, 9,800 on 13 Dec". */
function riseLine(c) {
  if (!c || !c.url || !c.before || !c.after) return '';
  const label = String(c.pull || 'players');
  const words = `${label.charAt(0).toUpperCase()}${label.slice(1)} ${num(c.before.value)} ${whenOf(c.before.date)}, ${num(c.after.value)} ${whenOf(c.after.date)}`;
  return ` ${out(c.url, esc(words))}`;
}

function tap(item) {
  const proof = (item.proofRows || []).slice(0, TAP_PROOF_MAX).map(proofVideo).join('\n');
  const formats = formatsOf(item).map((p) => {
    const links = (p.formatProof || []).filter((x) => x && x.source).map((x) => out(x.source, 'watch')).join(', ');
    return `<li>${esc(p.formatPattern)}${links ? `: ${links}` : ''}</li>`;
  }).join('');
  const pitches = (item.pitches || []).map((p) => `<li>${audienceTag(p.audience)} <b>${esc(p.title)}</b> ${esc(p.line)}</li>`).join('');
  const flag = item.flagged
    ? `\n<p class="tap-flag">${esc(FLAG)}${(item.outside || []).filter((o) => o && o.url).map((o) => out(o.url, esc(o.text || o.url))).join(', ')}</p>`
    : '';
  return `<div class="tap">
<ul class="tap-proof">${proof}</ul>
<p class="tap-why"><b>Why now</b> ${esc(item.why)}${riseLine(item.corroboration)}</p>
<ul class="tap-format">${formats}</ul>
<ul class="tap-pitches">${pitches}</ul>
<p class="tap-carry">${carryLine(item)}</p>${flag}
</div>`;
}

function card(item) {
  return `<details class="card" id="${esc(item.id)}">
${face(item)}
${tap(item)}
</details>`;
}

function sectionBlock(s) {
  const def = SECTIONS.find((x) => x.id === s.id) || s;
  const inner = (s.items || []).length ? (s.items || []).map((it) => card(it)).join('\n') : `<p class="empty">${esc(s.empty)}</p>`;
  return `<section class="sec sec-${esc(s.id)}" data-section="${esc(s.id)}">
<h2>${esc(def.title)}</h2>
${inner}
</section>`;
}

const nav = '<a href="/reports/">Past reports</a>';

/** The day's report: the front page and /summary/. */
// `reports` (every report) is accepted for the build's call; the page links the full list at /reports/.
export function reportPage(report, { reports = [] } = {}) {
  const byId = new Map((report.sections || []).map((s) => [s.id, s]));
  const secs = SECTIONS.map((s) => byId.get(s.id) || { id: s.id, title: s.title, items: [], empty: '' }).map(sectionBlock).join('\n');
  const made = (report.alreadyMade || []).length
    ? `\n<p class="made">Already made: ${report.alreadyMade.map((m) => esc(m.subject || m.headline || m.id)).join(', ')}</p>`
    : '';
  const body = `<main class="daily" data-daily-report>
<p class="legend">${esc(report.legend)}</p>
${secs}${made}
</main>`;
  return page({ title: report.title || dayTitle(report.day), body, nav, asof: `<b>${esc(report.title || dayTitle(report.day))}</b>`, head: HEAD });
}

/** Every daily report, newest first, each with its day and the day's best find. */
export function pastReportsPage(reports) {
  const list = [...(reports || [])].sort((a, b) => String(b.day).localeCompare(String(a.day)));
  const rows = list.map((r) => `<li><a href="/reports/${esc(r.day)}/">${esc(r.title || dayTitle(r.day))}</a> <span class="hl">${esc(r.headline)}</span></li>`).join('\n');
  const body = `<main class="daily past">
<h1>Past reports</h1>
<ul class="reports">
${rows}
</ul>
</main>`;
  return page({ title: 'Past reports', body, nav: '<a href="/reports/" aria-current="page">Past reports</a>', head: HEAD });
}

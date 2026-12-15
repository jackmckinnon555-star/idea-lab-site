// One site, two versions of a week's pages: the summary (pictures, a title and one number), which is
// the version the site opens on, and the full one (every card, every figure). This is the switch
// between them. It is the same two words in the same place on every page that has both, so it does
// not move when it is used: the version you are on is marked, the other is a plain link to the same
// thing there.
//
// This file imports nothing, so both page writers (lib/render.mjs, lib/glance-render.mjs) can use it.

/** What the switch calls each version. The full pages are "In-Depth" (the owner, 7 Dec 2026; "Full" before). */
export const SUMMARY_LABEL = 'Summary';
export const FULL_LABEL = 'In-Depth';
/** Where the summary's addresses start. lib/glance.mjs owns the value (BASE); this is the same string, kept here so this file imports nothing. */
const SUMMARY = '/summary/';
const attr = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const text = (s) => String(s ?? '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
/** A summary page's address: anything under /summary/, and the site's front page, which is the summary's front page too. */
const isSummary = (to) => to.startsWith(SUMMARY) || to.split(/[?#]/)[0] === '/';

/**
 * The switch. `on` is the version this page is ('summary' or 'full'); `other` is the address of the
 * same thing in the other version. A page with no other version gets nothing.
 */
export function viewSwitch(on, other) {
  if (!other) return '';
  const part = (key, label) => (key === on ? `<span aria-current="page">${label}</span>` : `<a href="${attr(other)}">${label}</a>`);
  return `<nav class="views" aria-label="Version of this page"><span class="lbl">View</span>${part('summary', SUMMARY_LABEL)}${part('full', FULL_LABEL)}</nav>`;
}

/** A page's switch, read back: where it goes and which version the link names. Null for a page with none. */
export function switchTo(html) {
  const nav = /<nav class="views"[^>]*>(?:(?!<\/nav>)[^])*<\/nav>/.exec(String(html || ''));
  const a = nav && new RegExp(`<a href="([^"]*)">(${FULL_LABEL}|${SUMMARY_LABEL})</a>`).exec(nav[0]);
  return a ? { to: text(a[1]), label: a[2] } : null;
}

/** What is wrong with a full page and a summary page that should point at each other. Empty means nothing. */
export function switchProblems(fullHtml, summaryHtml) {
  const problems = [];
  const there = switchTo(fullHtml);
  if (!there || there.label !== SUMMARY_LABEL || !there.to.startsWith(SUMMARY)) problems.push('the full page has no switch to the summary');
  const back = switchTo(summaryHtml);
  if (!back || back.label !== FULL_LABEL || isSummary(back.to)) problems.push('the summary page has no switch to the full version');
  return problems;
}

/**
 * The check a deploy makes on the address it has just sent the site to. The front page is the
 * summary, so this follows its "In-Depth" link and then that page's "Summary" link, as a visitor would.
 * When the site opens on the full pages (`front: 'full'`, the owner, 7 Dec 2026) it goes the other
 * way round: the front page's "Summary" link, then that page's "In-Depth" link.
 * @param frontHtml  the front page as it was answered
 * @param load       reads a page of the same site: async (path) => ({ status, html })
 * @param front      which version the front page should be: 'summary' (default) or 'full'
 * @returns what is wrong, in words. Empty means nothing.
 */
export async function pairProblems(frontHtml, load, { front = 'summary' } = {}) {
  if (front === 'full') {
    const to = switchTo(frontHtml);
    if (!to || to.label !== SUMMARY_LABEL || !to.to.startsWith(SUMMARY)) return ['the front page has no switch to the summary'];
    const sum = await load(to.to);
    if (sum.status !== 200) return [`${to.to} answered ${sum.status} (expected 200): the front page's "Summary" link lands on nothing`];
    const wrong = switchProblems(frontHtml, sum.html);
    if (wrong.length) return wrong;
    const home = switchTo(sum.html).to;
    const full = await load(home);
    return full.status === 200 ? [] : [`${home} answered ${full.status} (expected 200): the summary page's "${FULL_LABEL}" link lands on nothing`];
  }
  const there = switchTo(frontHtml);
  if (!there || there.label !== FULL_LABEL || isSummary(there.to)) return ['the front page has no switch to the full version'];
  const full = await load(there.to);
  if (full.status !== 200) return [`${there.to} answered ${full.status} (expected 200): the front page's "${FULL_LABEL}" link lands on nothing`];
  const problems = switchProblems(full.html, frontHtml);
  if (problems.length) return problems;
  const back = switchTo(full.html).to;
  const sum = await load(back);
  return sum.status === 200 ? [] : [`${back} answered ${sum.status} (expected 200): the full page's "Summary" link lands on nothing`];
}

import { clockText } from './countdown.js';

// Countdowns: the page prints the time in words; this turns it into a running clock and adds the
// reader's own local time next to it.
const clocks = [...document.querySelectorAll('[data-countdown]')];
if (clocks.length) {
  const local = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
  for (const el of clocks) {
    const at = Date.parse(el.dataset.countdown);
    const slot = el.querySelector('.count-local');
    if (slot && Number.isFinite(at)) slot.textContent = ` (${local.format(new Date(at))} for you)`;
  }
  const tick = () => {
    for (const el of clocks) {
      const text = clockText(Date.parse(el.dataset.countdown), Date.now(), Number(el.dataset.live) || 60);
      const clock = el.querySelector('.clock');
      if (clock && text) clock.textContent = text;
    }
  };
  tick();
  setInterval(tick, 1000);
}

// Filter chips: show only the ideas (or thumbnail picks) with the chosen tag. Everything else on the site is plain HTML.
const chips = [...document.querySelectorAll('.chip[data-tag]')];
const cards = [...document.querySelectorAll('.idea[data-tag], .pick[data-tag]')];
function pick(tag) {
  for (const c of chips) c.setAttribute('aria-pressed', String(c.dataset.tag === tag));
  for (const card of cards) card.hidden = tag !== '*' && card.dataset.tag !== tag;
  for (const h of document.querySelectorAll('h2[data-group]')) {
    h.hidden = !cards.some((c) => c.dataset.group === h.dataset.group && !c.hidden);
  }
  try { localStorage.setItem(`tag:${location.pathname}`, tag); } catch { /* private window: fine */ }
}
for (const c of chips) c.addEventListener('click', () => pick(c.dataset.tag));
// On a phone the tab row scrolls sideways: bring the open tab into view.
const tabs = document.querySelector('.tabs');
const open = tabs?.querySelector('a[aria-current="page"]');
if (tabs && open && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = open.offsetLeft - (tabs.clientWidth - open.offsetWidth) / 2;
try {
  const saved = localStorage.getItem(`tag:${location.pathname}`);
  if (saved && chips.some((c) => c.dataset.tag === saved)) pick(saved);
} catch { /* nothing saved */ }
// A card inside a closed fold ("Not backed yet") opens the fold when a link lands on it.
function reveal() {
  const el = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  const fold = el?.closest('details');
  if (fold && !fold.open) { fold.open = true; el.scrollIntoView(); }
}
reveal();
addEventListener('hashchange', reveal);

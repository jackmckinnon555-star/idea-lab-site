// Idea Lab at a glance. Every page works without this file: the tabs, the cards and the way back
// are plain links. This adds small comforts only: the tab you are on is scrolled into view on a
// narrow screen, the left and right keys step between ideas on an idea's page, the light and dark
// switch, and a smaller picture where a video has no large one.

/** A picture list without one of its sizes ("maxresdefault", "sddefault"), for a video that does not have that file. */
export const without = (srcset, size) => String(srcset || '').split(',').map((s) => s.trim()).filter((s) => s && !s.includes(`/${size}.`)).join(', ');

if (typeof document !== 'undefined') {
  // On a phone the tabs scroll sideways: start with the current one in view.
  document.querySelector('.tabs [aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });

  // On an idea's page the arrow keys go to the idea before or after it, the same as the two links at the foot.
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
    const to = e.key === 'ArrowRight' ? document.querySelector('a.step.next') : e.key === 'ArrowLeft' ? document.querySelector('a.step.prev') : null;
    if (to) { e.preventDefault(); location.href = to.href; }
  });

  // A card inside a closed fold ("More game ideas", and "Not backed yet" inside it) opens every fold
  // around it when a link lands on it, so the way back from an idea's page finds its card.
  const reveal = () => {
    const el = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    let opened = false;
    for (let fold = el?.closest('details'); fold; fold = fold.parentElement?.closest('details')) if (!fold.open) { fold.open = true; opened = true; }
    if (opened) el.scrollIntoView();
  };
  reveal();
  addEventListener('hashchange', reveal);

  // Light or dark: the reader's choice, kept on this device.
  const button = document.querySelector('.theme');
  if (button) {
    const root = document.documentElement;
    // The button names what a click gives, so it carries no pressed state to contradict its label.
    const show = () => { button.textContent = root.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode'; };
    button.hidden = false;
    show();
    button.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('glance-theme', next); } catch { /* private window: fine */ }
      show();
    });
  }

  // YouTube answers a missing size with a small grey placeholder (120 wide) instead of an error.
  // When the picture the browser chose is that placeholder, take that size off the list: the
  // browser then picks the next one down, and the 320-wide file exists for every video.
  const check = (img) => {
    const size = /\/(maxresdefault|sddefault)\.(?:webp|jpg)/.exec(img.currentSrc || '')?.[1];
    if (!size) return;
    const probe = new Image();
    probe.onload = () => { if (probe.naturalWidth <= 120) img.srcset = without(img.srcset, size); };
    probe.src = img.currentSrc;
  };
  for (const img of document.querySelectorAll('img[srcset]')) {
    if (img.complete && img.naturalWidth) check(img);
    img.addEventListener('load', () => check(img));
  }
}

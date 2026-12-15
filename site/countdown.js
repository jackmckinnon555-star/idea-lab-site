// The text of a countdown clock. Shared by the page script and the tests.
const two = (n) => String(n).padStart(2, '0');

/** "2d 03h 04m 05s" until the moment, "On now" for liveMinutes after it, then "It has happened". Times are epoch milliseconds. */
export function clockText(to, now, liveMinutes = 60) {
  if (!Number.isFinite(to) || !Number.isFinite(now)) return '';
  const left = Math.floor((to - now) / 1000);
  if (left <= 0) return now - to <= liveMinutes * 60000 ? 'On now' : 'It has happened';
  return `${Math.floor(left / 86400)}d ${two(Math.floor((left % 86400) / 3600))}h ${two(Math.floor((left % 3600) / 60))}m ${two(left % 60)}s`;
}

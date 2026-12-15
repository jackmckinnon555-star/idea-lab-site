// The deeper parts of a spotlight overview: the days in order, what is being posted, and what earlier
// releases showed. Every row is linked, and a count is never typed: it comes from our own searches.

import test from 'node:test';
import assert from 'node:assert/strict';
import { postingRow } from '../lib/compile.mjs';
import { checkOverview } from '../lib/set.mjs';

const hit = (video_id, title, views, age_lo, channel, extra = {}) => ({ video_id, title, views, age_lo, age_text: `${age_lo} days ago`, channel, channel_id: channel, duration_sec: 600, ...extra });
const search = { url: 'https://www.youtube.com/results?search_query=fortnite+infinite', read_at: '2026-12-03', results: [
  hit('aaaaaaaaaaa', 'Fortnite Infinite changes everything', 500000, 1, 'One'),
  hit('bbbbbbbbbbb', 'Fortnite INFINITE first look', 90000, 3, 'Two'),
  hit('ccccccccccc', 'Fortnite Infinite tiny upload', 900, 2, 'Three'),      // under 10,000 views: a video, not a channel
  hit('ddddddddddd', 'Fortnite Infinite from last month', 800000, 40, 'Four'), // older than 30 days: not counted, never the biggest
  hit('eeeeeeeeeee', 'My cat video', 9000000, 1, 'Five'),                      // the title does not name it
  hit('aaaaaaaaaaa', 'Fortnite Infinite changes everything', 500000, 1, 'One'), // the same video shown twice
] };

test('a posting row counts the last 30 days by title, and names the biggest of them', () => {
  const r = postingRow({ label: 'The new game by name', search: 'fortnite infinite', match: 'infinite' }, [search]);
  assert.equal(r.videos, 3);
  assert.equal(r.channels, 2);
  assert.equal(r.views, 500000 + 90000 + 900);
  assert.equal(r.top.video_id, 'aaaaaaaaaaa');
  assert.equal(r.top.url, 'https://www.youtube.com/watch?v=aaaaaaaaaaa');
  assert.deepEqual(r.asked, [{ url: search.url, read_at: '2026-12-03' }]);
});

test('an angle nobody posts reads as zero with no biggest video', () => {
  const r = postingRow({ label: 'Goodbye', search: 'goodbye fortnite', match: 'goodbye' }, [search]);
  assert.equal(r.videos, 0);
  assert.equal(r.channels, 0);
  assert.equal(r.top, null);
  assert.equal(postingRow({ label: 'Never asked', search: 'x', match: 'x' }, []).videos, 0);
});

const base = () => ({ id: 'spot', overview: { what: 'A release.', facts: [], whats_new: [{ title: 'New', text: 'A thing.', source: 'https://example.com/a', confirmed: true }] } });
const problemsOf = (section) => { const p = []; checkOverview(section, p); return p; };

test('the optional overview parts pass when every row is linked and marked', () => {
  const s = base();
  s.overview.timeline = [{ when: 'Sat 5 Dec, 2:00 PM ET', what: 'The event starts.', source: 'https://example.com/t', confirmed: true }];
  s.overview.lessons = [{ title: 'Day one wins', text: 'Most views land in the first days.', source: 'https://example.com/l' }];
  s.overview.posting = { rows: [{ label: 'By name', search: 'fortnite infinite', match: 'infinite' }] };
  assert.deepEqual(problemsOf(s), []);
});

test('a timeline row with no link or no confirmed mark, an unlinked lesson and a broken pattern are refused', () => {
  const s = base();
  s.overview.timeline = [{ when: 'Soon', what: 'Something.', source: 'nowhere' }];
  s.overview.lessons = [{ title: 'A claim', text: 'With nothing behind it.' }];
  s.overview.posting = { rows: [{ label: 'Broken', search: 'q', match: '(' }, { label: 'No pattern', search: 'q' }] };
  const p = problemsOf(s).join('\n');
  assert.match(p, /timeline row 1 has no source link/);
  assert.match(p, /timeline row 1 must say whether it is confirmed/);
  assert.match(p, /lesson "A claim" has no source link/);
  assert.match(p, /posting row "Broken" has a pattern that is not a valid expression/);
  assert.match(p, /posting row 2 needs a label, the search asked and a title pattern/);
});

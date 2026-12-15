// Past weeks (the owner, 7 Dec 2026): "The past weeks should just say the date and let you fully open
// the archived document." One line per week, newest first: its date, linked to that week as it was
// published, in the version the site opens on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { weeksPage } from '../lib/render.mjs';

const week = (w) => ({ week: w, summary: `Summary of ${w}.`, model: { day: w }, sections: [{ id: 'ssundee', kind: 'lane', name: 'SSundee', intro: 'i', ideas: [{ id: 'a', priority: 'first', title: 'An idea', lead: { video_id: 'aaaaaaaaaaa' } }] }] });
const sets = [week('2026-11-23'), week('2026-12-07'), week('2026-11-30')];
const latest = sets[1];
const open = (set) => `/summary/week/${set.week}/ssundee/`;

test('each week is its date, linked to the whole week, newest first', () => {
  const html = weeksPage(sets, latest, { open });
  const links = [...html.matchAll(/<li><a href="([^"]+)">([^<]+)<\/a><\/li>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(links, [
    ['/summary/week/2026-12-07/ssundee/', '7 Dec 2026'],
    ['/summary/week/2026-11-30/ssundee/', '30 Nov 2026'],
    ['/summary/week/2026-11-23/ssundee/', '23 Nov 2026'],
  ]);
});

test('nothing but the dates: no summaries, picks, section links, scorecard or "not written yet" card', () => {
  const html = weeksPage(sets, latest, { open });
  const main = html.slice(html.indexOf('<h1>Past weeks</h1>'));
  for (const gone of ['Summary of', 'An idea', 'img.youtube', 'How the picks have done', 'Not written yet', 'SSundee (']) assert.ok(!main.includes(gone), gone);
});

test('without a chooser a week opens on its full pages', () => {
  assert.match(weeksPage(sets, latest), /<li><a href="\/week\/2026-12-07\/">7 Dec 2026<\/a><\/li>/);
});

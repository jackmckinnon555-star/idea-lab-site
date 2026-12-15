import test from 'node:test';
import assert from 'node:assert/strict';
import { reportPage, pastReportsPage } from '../lib/daily/render.mjs';
import { SECTIONS, LEGEND, EMPTY, FLAG, FLAG_TAG, TAP_PROOF_MAX } from '../lib/daily/rules.mjs';
import { dayTitle } from '../lib/daily/compile.mjs';

// A report in exactly the shape compileReport gives.
const proofRow = (id, channel, multiple, short = false) => ({
  id, title: `Video ${id} by ${channel}`, channel, multiple,
  badge: `${multiple.toFixed(1)}x their normal`,
  url: short ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
  thumbnail: `https://i.ytimg.com/vi_webp/${id}/sddefault.webp`,
  posted: '2026-12-13', run: '2026-12-14-month',
});
const fmt = { formatPattern: 'Last one on [hazard] wins', formatProof: [{ id: 'p1', source: 'https://www.youtube.com/watch?v=p1' }, { id: 'p2', source: 'https://www.youtube.com/watch?v=p2' }] };
export function fixtureReport() {
  const slip = {
    id: 'dont-slip', section: 'roblox', subject: 'Dont Slip', headline: 'Dont Slip is taking off', verdict: 'Build it: nothing like it on All Out yet',
    why: 'Three channels beat their normal on it this week.', search: ['dont slip roblox'], proof: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    found: '2026-12-09', age: 6, flagged: false, beatingChannels: 7,
    pitches: [
      { audience: 'allout-game', title: 'Wall Walkers, last one on the pool walls wins', line: 'Everyone climbs, the floor drops.', format: 'f', ...fmt },
      { audience: 'ssundee', title: 'Last one standing on the slippery tower', line: 'He plays it with friends.', format: 'f', ...fmt },
    ],
    proofRows: [proofRow('a', 'one', 3.2), proofRow('b', 'two', 2.6), proofRow('c', 'three', 2.1), proofRow('d', 'four', 2.0), proofRow('e', 'five', 2.0), proofRow('f', 'six', 1.9), proofRow('g', 'seven', 1.5)],
    channelsSoFar: { count: 9, label: 'have posted on it', url: 'https://www.youtube.com/results?search_query=dont+slip+roblox', read_at: '2026-12-14' },
  };
  const animal = {
    id: 'every-animal', section: 'shorts', subject: 'Every animal', headline: 'I turned every animal into a thing', verdict: 'Video: fits his Steal run',
    why: 'Two Shorts channels doubled their normal on it.', search: ['every animal roblox'], proof: ['s1', 's2'],
    found: '2026-12-14', age: 1, flagged: false, beatingChannels: 2,
    pitches: [{ audience: 'plus', title: 'Turning every pet into gold', line: 'One short, one twist.', format: 'f', ...fmt }],
    proofRows: [proofRow('s1', 'eight', 5.1, true), proofRow('s2', 'nine', 3.4, true)],
    channelsSoFar: { count: 3, label: 'have posted on it', url: 'https://www.youtube.com/results?search_query=every+animal', read_at: '2026-12-14' },
  };
  const meme = {
    id: 'wobble-meme', section: 'trends', subject: 'Wobble meme', headline: 'The wobble meme is spreading', verdict: 'Build it: a wobble round',
    why: 'It rose on search this week.', search: ['wobble meme'], proof: ['t1'],
    outside: [{ text: 'Google Trends rise', url: 'https://trends.google.com/trends/explore?q=wobble', date: '2026-12-13' }],
    found: '2026-12-12', age: 3, flagged: true, beatingChannels: 1,
    pitches: [{ audience: 'allout-channel', title: 'Wobble until you drop', line: 'A quick wobble contest.', format: 'f', ...fmt }],
    proofRows: [proofRow('t1', 'ten', 2.4)],
    channelsSoFar: { count: 2, label: 'have posted on it', url: 'https://www.youtube.com/results?search_query=wobble', read_at: '2026-12-14' },
  };
  const items = { roblox: [slip], shorts: [animal], trends: [meme], games: [] };
  return {
    day: '2026-12-14', title: dayTitle('2026-12-14'), legend: LEGEND,
    sections: SECTIONS.map((s) => ({ id: s.id, title: s.title, items: items[s.id], empty: items[s.id].length ? null : EMPTY })),
    alreadyMade: [{ id: 'old-one', section: 'roblox', subject: 'Old Tower', headline: 'Old Tower', found: '2026-12-01' }],
    excluded: { total: 0, byReason: {} },
    headline: 'Dont Slip is taking off',
  };
}
const emptyReport = (day) => ({
  day, title: dayTitle(day), legend: LEGEND,
  sections: SECTIONS.map((s) => ({ id: s.id, title: s.title, items: [], empty: EMPTY })),
  alreadyMade: [], excluded: { total: 0, byReason: {} }, headline: EMPTY,
});

const decode = (s) => s.replace(/&middot;/g, '.').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const text = (html) => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const summaries = (html) => [...html.matchAll(/<summary[^>]*>([\s\S]*?)<\/summary>/g)].map((m) => m[1]);
const bodies = (html) => [...html.matchAll(/<\/summary>([\s\S]*?)<\/details>/g)].map((m) => m[1]);
const mainOf = (html) => html.match(/<main[\s\S]*<\/main>/)[0];

test('the face holds no number except badges and the channel count', () => {
  const html = reportPage(fixtureReport(), { reports: [] });
  const faces = summaries(html);
  assert.equal(faces.length, 3);
  for (const f of faces) {
    let t = text(f);
    t = t.replace(/\d+\.\dx their normal/g, '')
      .replace(/\d+ channels? (have|has) posted on it/g, '')
      .replace(/Found \d{1,2} [A-Z][a-z]{2} \. day \d+/g, '');
    assert.doesNotMatch(t, /\d/, t);
  }
  assert.match(text(faces[0]), /Found 9 Dec \. day 6/);
  assert.match(text(faces[0]), /9 channels have posted on it/);
  assert.match(text(faces[1]), /New today/);
  assert.doesNotMatch(text(faces[1]), /Found/);
});

test('every badge reads "x their normal"', () => {
  const html = reportPage(fixtureReport(), { reports: [] });
  const badges = [...html.matchAll(/<(?:a|span)[^>]*class="[^"]*\bbadge\b[^"]*"[^>]*>([^<]*)<\/(?:a|span)>/g)].map((m) => text(m[1]));
  assert.ok(badges.length >= 4);
  for (const b of badges) assert.match(b, /^\d+\.\dx their normal$/);
  // Up to 4 on a face, up to TAP_PROOF_MAX in the tap view.
  const face = summaries(html)[0];
  assert.equal((face.match(/class="[^"]*\bbadge\b/g) || []).length, 4);
  assert.equal((bodies(html)[0].match(/class="[^"]*\bbadge\b/g) || []).length, TAP_PROOF_MAX);
});

test('the legend appears once', () => {
  const html = reportPage(fixtureReport(), { reports: [] });
  assert.equal(html.split(LEGEND).length - 1, 1);
});

test('an empty section shows exactly "Nothing new worth chasing today."', () => {
  const html = reportPage(fixtureReport(), { reports: [] });
  const games = html.match(/<section[^>]*data-section="games"[\s\S]*?<\/section>/)[0];
  assert.match(games, new RegExp(`<p class="empty">${EMPTY.replace('.', '\\.')}</p>`));
  assert.doesNotMatch(games, /<details/);
  const all = reportPage(emptyReport('2026-12-15'), { reports: [] });
  assert.equal(all.split(`<p class="empty">${EMPTY}</p>`).length - 1, 4);
  assert.match(all, /<main[^>]*data-daily-report/);
});

test('no "!" and no em dash anywhere in the page', () => {
  for (const html of [reportPage(fixtureReport(), { reports: [] }), pastReportsPage([fixtureReport(), emptyReport('2026-12-15')])]) {
    const m = mainOf(html);
    assert.doesNotMatch(text(m), /!/);
    assert.ok(!html.includes(String.fromCharCode(0x2014)) && !/&mdash;|&#8212;/.test(html));
  }
});

test('the report page has the header parts and data-daily-report on main', () => {
  const html = reportPage(fixtureReport(), { reports: [] });
  assert.match(html, /<main[^>]*data-daily-report/);
  assert.match(html, /href="\/reports\/"[^>]*>Past reports</);
  assert.match(html, /Mon 14 Dec 2026/);
  assert.match(html, /href="\/daily\.css"/);
  const order = SECTIONS.map((s) => html.indexOf(`data-section="${s.id}"`));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.ok(order.every((i) => i > 0));
  assert.match(text(mainOf(html)), /Already made: Old Tower/);
});

test('the tap view holds the five parts', () => {
  const body = bodies(reportPage(fixtureReport(), { reports: [] }))[0];
  for (const part of ['proof', 'why', 'format', 'pitches', 'carry']) assert.match(body, new RegExp(`class="tap-${part}"`), part);
  assert.match(body, /Three channels beat their normal on it this week\./);
  assert.match(body, /Last one on \[hazard\] wins/);
  assert.match(body, /href="https:\/\/www\.youtube\.com\/watch\?v=p1"/);
  assert.match(body, /Everyone climbs, the floor drops\./);
  assert.match(body, /i\.ytimg\.com\/vi_webp\/a\/sddefault\.webp/);
});

test('past reports list newest first', () => {
  const html = pastReportsPage([emptyReport('2026-12-12'), fixtureReport(), emptyReport('2026-12-15')]);
  const days = [...html.matchAll(/href="\/reports\/(\d{4}-\d{2}-\d{2})\/"/g)].map((m) => m[1]);
  assert.deepEqual(days, ['2026-12-15', '2026-12-14', '2026-12-12']);
  assert.match(html, /Dont Slip is taking off/);
  assert.match(html, /Tue 15 Dec 2026/);
});

test('a flagged trends card shows "Outside ViewStats" on the face and the full flag line only inside', () => {
  const html = reportPage(fixtureReport(), { reports: [] });
  const i = fixtureReport().sections.flatMap((s) => s.items).findIndex((it) => it.flagged);
  const face = summaries(html)[i];
  const body = bodies(html)[i];
  assert.match(text(face), new RegExp(FLAG_TAG));
  assert.ok(!text(face).includes(FLAG.trim()));
  assert.ok(text(body).includes(FLAG.trim()));
  assert.match(body, /href="https:\/\/trends\.google\.com\/trends\/explore\?q=wobble"/);
  for (const f of summaries(html).filter((_, k) => k !== i)) assert.ok(!text(f).includes(FLAG_TAG));
  assert.equal(html.split(FLAG.trim()).length - 1, 1);
});

test('the face is picture-led: one linked thumbnail per badge', () => {
  const report = fixtureReport();
  const html = reportPage(report, { reports: [] });
  const face = summaries(html)[0];
  const rows = report.sections[0].items[0].proofRows.slice(0, 4);
  const links = [...face.matchAll(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].filter((m) => /<img/.test(m[2]));
  assert.equal((face.match(/<img/g) || []).length, 4);
  assert.equal(links.length, 4);
  links.forEach((m, k) => {
    assert.equal(m[1], rows[k].url);
    assert.match(m[2], new RegExp(`src="${rows[k].thumbnail.replace(/[.?]/g, '\\$&')}"`));
    assert.match(m[2], new RegExp(`>${rows[k].badge.replace('.', '\\.')}<`));
  });
});

test('a card face holds only phrasing and heading content, and no section label', () => {
  const html = reportPage(fixtureReport(), { reports: [] });
  for (const f of summaries(html)) {
    assert.doesNotMatch(f, /<(p|ul|ol|li|div)[\s>]/);
    for (const s of SECTIONS) assert.ok(!text(f).includes(s.title), s.title);
  }
});

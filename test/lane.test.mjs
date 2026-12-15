import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameKey, nameTag, isFamily, laneBook, laneStatus, hisTitles, PASS_DAYS } from '../lib/lane.mjs';

test('his titles come from the newest catalogue read, with the upload lists filling in what it lacks', () => {
  const pulls = [
    { day: '2026-12-02', file: 'ssundee-catalog.json', videos: [{ video_id: 'a', title: 'Old read', views: 5 }] },
    { day: '2026-12-04', file: 'ssundee-catalog.json', videos: [{ video_id: 'a', title: 'A in Roblox', views: 10 }, { video_id: 'b', title: 'B', views: 20 }] },
    { day: '2026-12-02', file: 'ssundee-uploads.json', all_titles: [{ video_id: 'a', title: 'A in Roblox' }, { video_id: 'c', title: 'C, not in the catalogue' }] },
    { day: '2026-12-02', file: 'ssundee-plus-uploads.json', all_titles: [{ video_id: 'p', title: 'On the second channel' }] },
    { day: '2026-12-04', file: 'searches.json', videos: [{ video_id: 'x', title: 'Someone else', views: 1 }] },
  ];
  assert.deepEqual(hisTitles(pulls), [
    { id: 'a', title: 'A in Roblox', views: 10 },
    { id: 'b', title: 'B', views: 20 },
    { id: 'c', title: 'C, not in the catalogue', views: 0 },
    { id: 'p', title: 'On the second channel', views: 0 },
  ]);
  assert.deepEqual(hisTitles([]), []);
});

test('a game\'s name is read as people say it: no tags in brackets, no emoji, no punctuation', () => {
  assert.equal(gameKey('[DAY 4 🎁] Adopt Me!'), 'adopt me');
  assert.equal(gameKey('🧸 [SQUISHY] Pet Simulator 99! 🍡'), 'pet simulator 99');
  assert.equal(gameKey('Fisch ❄️ [ADVENT]'), 'fisch');
  assert.equal(gameKey("Sol's RNG"), 'sols rng');
  assert.equal(gameKey('Keep It Up! (demo)'), 'keep it up');
  assert.equal(gameKey('Brookhaven 🏡RP'), 'brookhaven'); // "RP" on the end is a label, not the name
  assert.equal(gameKey('+1 Speed Keyboard Escape'), '1 speed keyboard escape');
  assert.equal(gameKey(''), '');
  assert.equal(gameKey(null), '');
});

test('the tag is what sits in a chart name\'s brackets', () => {
  assert.equal(nameTag('[DAY 4 🎁] Adopt Me!'), 'day 4');
  assert.equal(nameTag('Fisch ❄️ [ADVENT]'), 'advent');
  assert.equal(nameTag('[🩸UPD 11👹] Anime Crusaders X'), 'upd 11');
  assert.equal(nameTag('RIVALS'), '');
});

test('a row that names a kind of video on a platform is not one game', () => {
  assert.equal(isFamily('Fortnite: Pillars (and Super / Duo / Infinite variants)'), true);
  assert.equal(isFamily('Among Us with official new roles'), true);
  assert.equal(isFamily('Minecraft "But..." single-rule mods'), true);
  assert.equal(isFamily("Garry's Mod: Prop Hunt"), true);
  assert.equal(isFamily('Finals Week'), false);
  assert.equal(isFamily('Among Us'), false);
  assert.equal(isFamily('Human Fall Flat (Workshop levels)'), false);
});

const title = (id, t, views = 100000) => ({ id, title: t, views });
const draft = {
  week: '2026-11-30',
  sections: [
    {
      id: 'ssundee', kind: 'lane',
      ideas: [
        { id: 'egg-race', game: 'Steal An Egg', players: { roblox: 111 } },
        { id: 'world-rule', game: 'All Out', topic: { name: 'In This World', roblox: [222] } },
      ],
      dropped: [{ id: 'tsunami-run', game: 'Stop The Tsunami!', trend: 'Stop The Tsunami!', players: { roblox: 333 }, why: 'The players have gone.' }],
      already_posted: [{ trend: 'Volley Bomb', video: 'vvvvvvvvvvv', note: 'Posted on 30 Nov.' }],
    },
    { id: 'all-out-games', kind: 'games', ideas: [], left_out: [{ trend: 'Paint yourself and hide (Meccha Chameleon)', why: 'It has faded.' }], already: [{ trend: 'Fishing games', why: 'Already here.' }] },
    { id: 'ragdoll-shorts', kind: 'shorts', shorts: [{ id: 'rs-1', title: 'A Short' }] },
  ],
};
const titles = [
  title('a1', 'I Became The #1 Player in Roblox Ragdoll Soccer', 900000),
  title('a2', 'Ragdoll Soccer but every goal is a trap', 400000),
  title('a3', 'Building a SECRET HIDEOUT in Minecraft', 2000000),
  title('a4', 'We Played DOORS in Roblox', 700000),
];
const passed = [
  { name: 'Clean The Ballpit!', place: 444, on: '2026-12-04', why: 'Cleaning-game videos run under normal.' },
  { name: 'Old Pass', on: '2026-10-01', why: 'Looked thin in October.' },
  { name: 'Fake Sick!', place: 555, on: '2026-10-01', for_good: true, why: 'Not his kind of video: a standing rule.' },
];
const book = laneBook({ draft, titles, passed, today: '2026-12-05' });
const status = (name, extra = {}) => laneStatus({ name, ...extra }, book);

test('a game he has a title on is posted, with the count and his biggest title', () => {
  const s = status('⚽ Ragdoll Soccer [UPD]', { also: 'roblox' });
  assert.equal(s.status, 'posted');
  assert.deepEqual(s.his, { titles: 2, best: { id: 'a1', title: 'I Became The #1 Player in Roblox Ragdoll Soccer', views: 900000 } });
  assert.match(s.why, /2 of his titles name it/);
  // a trend the set already lists as posted counts too
  assert.equal(status('Volley Bomb').status, 'posted');
  assert.match(status('Volley Bomb').why, /already posted/);
});

test('a one-word name needs the platform\'s word beside it, and says how often the bare word turned up', () => {
  const hideout = status('[🚂] Hideout', { also: 'roblox' });
  assert.equal(hideout.status, 'open');
  assert.equal(hideout.loose, 1); // "hideout" is in a Minecraft title of his, which is not this game
  const doors = status('DOORS 👁️', { also: 'roblox' });
  assert.equal(doors.status, 'posted');
  assert.equal(doors.his.titles, 1);
  // with no platform word to ask for, the bare word is all there is to go on
  assert.equal(status('Hideout').status, 'posted');
});

test('a game in this week\'s set is not open: by name or by its Roblox place', () => {
  assert.equal(status('Steal An Egg').status, 'in the set');
  assert.match(status('Steal An Egg').why, /egg-race/);
  assert.equal(status('Some Renamed Egg Game', { place: 111 }).status, 'in the set');
  assert.equal(status('[NEW] In This World').status, 'in the set'); // a topic's own name
  assert.equal(status('Anything', { place: 222 }).status, 'in the set'); // a topic's place
});

test('a game dropped from the set, left out of it, or passed in the last thirty days is not shown again', () => {
  assert.equal(status('Stop The Tsunami!').status, 'passed');
  assert.match(status('Stop The Tsunami!').why, /dropped from the set: The players have gone\./);
  assert.equal(status('Renamed Wave Game', { place: 333 }).status, 'passed');
  assert.equal(status('The Tsunami').status, 'open'); // part of a dropped name is not the name
  // a games page's "left out" and "already" lists are about what to build, not what to film
  assert.equal(status('Meccha Chameleon').status, 'open');
  assert.equal(status('Fishing games').status, 'open');
  assert.equal(status('Clean The Ballpit! 🎄').status, 'passed');
  assert.match(status('Clean The Ballpit! 🎄').why, /passed on 2026-12-04: Cleaning-game videos run under normal\./);
  assert.equal(status('Ballpit Renamed', { place: 444 }).status, 'passed');
  // an old pass runs out, so the game can be looked at again
  assert.equal(PASS_DAYS, 30);
  assert.equal(status('Old Pass').status, 'open');
  // ... unless a standing rule turned it down: that row is marked for good and never runs out
  assert.equal(status('Fake Sick!').status, 'passed');
  assert.match(status('Fake Sick!').why, /passed for good on 2026-10-01: Not his kind of video: a standing rule\./);
  assert.equal(status('Fake Sick Renamed', { place: 555 }).status, 'passed');
});

test('anything else is open, and a kind of video is marked as not one game', () => {
  const s = status('Draw My Avatar', { also: 'roblox' });
  assert.deepEqual([s.status, s.his, s.loose], ['open', null, 0]);
  const pillars = 'Fortnite: Pillars (and Super / Duo / Infinite variants)';
  assert.equal(status(pillars, { family: isFamily(pillars) }).status, 'not one game');
  // a chart name with a colon in it is still one game
  assert.equal(status('RISK: Global Domination', { also: 'roblox' }).status, 'open');
  // a book with nothing in it still answers
  assert.equal(laneStatus({ name: 'Anything' }, laneBook()).status, 'open');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ideaLabLeads, daysOld, STALE_DAYS } from '../lib/idealab.mjs';
import { isFamily } from '../lib/lane.mjs';

// A stand-in for lib/lane.mjs's laneStatus: a few names are known, everything else is open.
const KNOWN = { 'Posted Game': 'posted', 'Snipe For Animals': 'in the set', Mimic: 'passed', 'Volley Bomb': 'posted' };
const asked = [];
const status = (game) => {
  asked.push(game);
  if (game.family) return { status: 'not one game', why: 'a kind of video, not one game: check it by hand', his: null, loose: 0 };
  const s = KNOWN[game.name] || 'open';
  return { status: s, why: s === 'open' ? 'open' : `${s}: because`, his: null, loose: 0 };
};

const outside = {
  as_of: '2026-12-01',
  rows: [
    { name: 'Monkey Bizniz', platforms: 'PC (Steam)', released: '2026-11-02', players: '2–6', what_you_do: 'Run a banana stand.', why_watchable: 'Friends rob each other.', evidence_text: '120 live', family: 'yes', fit: 'medium', sources: ['https://store.steampowered.com/app/2/'] },
    { name: 'Finals Week', platforms: 'PC (Steam)', released: '2026-10-29', players: '1–4', what_you_do: 'Cheat in an exam.', why_watchable: 'One friend is the teacher.', evidence_text: '239 live; a 3.80M video on 23 Nov', family: 'with care', fit: 'high', sources: ['https://store.steampowered.com/app/1/'] },
    { name: 'Posted Game', family: 'yes', fit: 'high' },
    { name: 'ROB RUN', family: 'no', fit: 'low' },
    { name: 'Fortnite: party islands (Mega Red vs Blue, Prop Hunt)', family: 'yes', fit: 'medium' },
    { name: 'Demon Party', family: 'yes', fit: 'high' },
  ],
};
const idea = (id, kind, platform, name, game, more = {}) => ({ id, kind, platform, name, pitch: `${name}. A contest between friends.`, titles: ['Title One', 'Title Two', 'Title Three'], format_tag: 'party', game, ...more });
const ideas = [
  idea('i1', 'roblox_existing', 'Roblox', 'Backseat Offroad: never let Crainer navigate', { name: 'Backseat Offroad', platform: 'Roblox', url: 'https://www.roblox.com/games/92623405941973', exists: true }),
  idea('i2', 'roblox_existing', 'Roblox', "Snipe For Animals: the owner's admin, kept secret", { name: 'Snipe For Animals', platform: 'Roblox', url: 'https://www.roblox.com/games/134649509355224', exists: true }),
  idea('i3', 'roblox_new', 'Roblox', 'Blind Crane: the operator cannot see', { name: 'Blind Crane', platform: 'Roblox', url: null, exists: false }),
  idea('i4', 'allout_new', 'All Out', 'A game for All Out', { name: 'Something', exists: false }),
  idea('i5', 'short', 'All Out', 'A Short', null),
  idea('i6', 'other_existing', 'Steam', 'Moo Who: keep the animal voice', { name: 'Moo Who?', platform: 'Steam', url: 'https://store.steampowered.com/app/3/', exists: true }),
  idea('i7', 'roblox_existing', 'Roblox', 'Brookhaven: our life as a family', { name: 'Brookhaven RP', platform: 'Roblox', url: 'https://www.roblox.com/games/4924922222', exists: true }),
  idea('i8', 'roblox_existing', 'Roblox', 'Throw Food For Animals: fresh accounts at the admin event', { name: 'Throw Food For Animals', platform: 'Roblox', url: 'https://www.roblox.com/games/7', exists: true }, { pitch: 'They join the admin event the owner runs on Saturdays.' }),
  idea('i9', 'other_existing', 'Among Us', 'Back to normal Among Us', { name: 'Among Us with official new roles', platform: 'Among Us', url: null, exists: true }),
];
const sig = (type, title, more = {}) => ({ type, title, read_at: '2026-12-02', id: `${type}:${title}`, tags: [], ...more });
const signals = [
  sig('roblox_new', 'Fish for Secret Animals!', { url: 'https://www.roblox.com/games/555', subtitle: '37,555 playing · created 2026-11-20', value: 37555, unit: 'playing', tags: ['launch-to-collect', 'maturity:Mild'] }),
  sig('roblox_riser', 'Shadow Legends', { url: 'https://www.roblox.com/games/666', subtitle: '11,800 playing · up 141% since 2026-12-01', value: 141, unit: '% change', tags: ['maturity:Moderate'] }),
  sig('roblox_riser', 'Build a Bakery', { url: 'https://www.roblox.com/games/777', subtitle: '9,000 playing · up 95% since 2026-12-01', value: 95, unit: '% change', tags: ['maturity:Minimal'] }),
  sig('roblox_faller', 'Murderers VS Sheriffs', { url: 'https://www.roblox.com/games/888', subtitle: '21,328 playing · down 50% since 2026-12-01', value: -50, unit: '% change' }),
  sig('creator_outlier', 'Trolling Foltyn As The MIMIC..', { url: 'https://www.youtube.com/watch?v=TzQSKilJgHI', subtitle: "CaylusBlox · 3,618,543 views · 5.78x the channel's normal · Mimic", value: 5.78, unit: 'x normal', tags: ['social-deduction', 'game:Mimic'], read_at: '2026-12-01' }),
  sig('creator_outlier', 'We Played FINALS WEEK', { url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', subtitle: "Someone · 3,800,000 views · 4.1x the channel's normal", value: 4.1, unit: 'x normal', tags: ['game:Finals Week'], read_at: '2026-12-01' }),
  sig('allout_new', '[SPACE MAP] Grilla', { url: 'https://allout.game/games/abc' }),
  sig('own_channel', 'His own video', { url: 'https://www.youtube.com/watch?v=bbbbbbbbbbb' }),
];
const formats = { as_of: '2026-12-01', rows: [{ format: 'Obby variants', tag: 'obby', stage: 'fading', examples: 'Tower of Hell' }, { format: 'Ragdoll sandbox', tag: 'ragdoll', stage: 'emerging', examples: 'Crash Engine' }, { format: 'Fishing', tag: 'fishing', stage: 'saturated', examples: 'Fisch' }, { format: 'Dice idle', tag: 'rng', stage: 'peaking', examples: 'Anime Dice' }] };

const out = ideaLabLeads({ outside, ideas, signals, formats, status });

test('outside games: each is marked, the unsuitable and the excluded themes are left out, open ones lead by fit', () => {
  assert.deepEqual(out.games.map((g) => [g.name, g.status]), [
    ['Finals Week', 'open'],
    ['Monkey Bizniz', 'open'],
    ['Fortnite: party islands (Mega Red vs Blue, Prop Hunt)', 'not one game'],
    ['Posted Game', 'posted'],
  ]);
  const finals = out.games[0];
  assert.deepEqual([finals.fit, finals.family, finals.players, finals.released, finals.evidence], ['high', 'with care', '1–4', '2026-10-29', '239 live; a 3.80M video on 23 Nov']);
  assert.deepEqual(finals.sources, ['https://store.steampowered.com/app/1/']);
  assert.deepEqual(out.counts.games, { open: 2, posted: 1, in_the_set: 0, passed: 0, not_one_game: 1, unsuitable: 1, theme: 1 });
  // a row that names a kind of video is handed to the status reader as such
  assert.equal(asked.find((g) => g.name.startsWith('Fortnite:')).family, isFamily('Fortnite: party islands (Mega Red vs Blue, Prop Hunt)'));
});

test('banked pitches: only ones on a game that exists and is not All Out or a Short, each marked by its game', () => {
  assert.deepEqual(out.pitches.map((p) => [p.id, p.game, p.status]), [
    ['i1', 'Backseat Offroad', 'open'],
    ['i6', 'Moo Who?', 'open'],
    ['i8', 'Throw Food For Animals', 'open'],
    ['i9', 'Among Us with official new roles', 'not one game'],
    ['i2', 'Snipe For Animals', 'in the set'],
  ]);
  const p = out.pitches[0];
  assert.deepEqual([p.name, p.platform, p.url, p.format], ['Backseat Offroad: never let Crainer navigate', 'Roblox', 'https://www.roblox.com/games/92623405941973', 'party']);
  assert.deepEqual(p.titles, ['Title One', 'Title Two']);
  assert.match(p.pitch, /A contest between friends\./);
  assert.equal(p.check, null);
  // a Roblox game with a one-word name is asked about with the platform's word
  assert.equal(asked.find((g) => g.name === 'Backseat Offroad').also, 'roblox');
  assert.equal(asked.find((g) => g.name === 'Moo Who?').also, undefined);
  // a pitch that leans on the game's owner or an admin panel says so: it breaks the play-today rule as written
  assert.match(out.pitches.find((x) => x.id === 'i8').check, /owner|admin/);
  assert.match(out.pitches.find((x) => x.id === 'i2').check, /owner|admin/);
  // a game to be built is not a video to film today; a story is not a contest
  assert.deepEqual(out.counts.pitches, { open: 3, posted: 0, in_the_set: 1, passed: 0, not_one_game: 1, not_built: 1, story: 1, theme: 0, not_this_page: 2 });
});

test('signals: new and rising Roblox games marked by status, labels past mild left out, falling games and other channels\' outliers apart', () => {
  assert.deepEqual(out.signals.map((s) => [s.title, s.kind, s.status, s.place]), [
    ['Fish for Secret Animals!', 'new', 'open', 555],
    ['Build a Bakery', 'rising', 'open', 777],
  ]);
  assert.equal(out.signals[0].subtitle, '37,555 playing · created 2026-11-20');
  assert.deepEqual(out.falling.map((s) => s.title), ['Murderers VS Sheriffs']);
  assert.deepEqual(out.outliers.map((s) => [s.title, s.game, s.status, s.multiple]), [
    ['We Played FINALS WEEK', 'Finals Week', 'open', 4.1],
    ['Trolling Foltyn As The MIMIC..', 'Mimic', 'passed', 5.78],
  ]);
  assert.deepEqual(out.counts.signals, { open: 2, posted: 0, in_the_set: 0, passed: 0, label: 1, theme: 0, falling: 1, outliers: 2, not_this_page: 2 });
});

test('formats come over with their stage, the newest waves first', () => {
  assert.deepEqual(out.formats.map((f) => [f.format, f.stage]), [['Ragdoll sandbox', 'emerging'], ['Dice idle', 'peaking'], ['Fishing', 'saturated'], ['Obby variants', 'fading']]);
});

test('each list says how old it is, and a hand-kept list past two weeks is called stale', () => {
  assert.deepEqual(out.as_of, { games: '2026-12-01', pitches: null, signals: '2026-12-02', formats: '2026-12-01' });
  assert.equal(daysOld('2026-12-01', '2026-12-04'), 3);
  assert.equal(daysOld(null, '2026-12-04'), null);
  assert.equal(STALE_DAYS, 14);
  // nothing saved is not a crash
  const empty = ideaLabLeads({ status });
  assert.deepEqual([empty.games, empty.pitches, empty.signals, empty.formats], [[], [], [], []]);
});

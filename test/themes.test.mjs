import test from 'node:test';
import assert from 'node:assert/strict';
import { bannedTheme, contestProblem, ideaTheme, storyShape } from '../lib/themes.mjs';

test('a title shaped as a story or a roleplay is caught, a contest is not', () => {
  assert.equal(storyShape({ title: 'Fine', video_title: 'We Faked Being SICK To Skip School' }), 'faked being');
  assert.equal(storyShape({ title: 'Millionaire City RP' }), 'rp');
  assert.equal(storyShape({ title: 'Fine', format: 'family roleplay' }), 'roleplay');
  assert.equal(storyShape({ title: 'A Day As A Lifeguard' }), 'a day as');
  assert.equal(storyShape({ title: 'Fine', alt_titles: ['I Got ADOPTED By A Billionaire'] }), 'adopted by');
  assert.equal(storyShape({ title: 'Fine', pitch: 'A storyline about a lost dog.' }), 'storyline');
  assert.equal(storyShape({ title: 'Fine', beats: ['Role-play as shopkeepers.'] }), 'role-play');
  // Pretending is how a deduction game is played, so only a title is held to that word.
  assert.equal(storyShape({ title: 'One Of Us Is A MIMIC', pitch: 'The mimic pretends to be one of the players.' }), null);
  assert.equal(storyShape({ title: 'We Pretended To Be Statues' }), 'pretended');
  // The viral thing may itself be a roleplay game: the idea built on it is what is checked.
  assert.equal(storyShape({ title: 'Whoever STEALS The Most Eggs Wins', topic: { name: 'Millionaire City RP' } }), null);
  assert.equal(storyShape({ title: 'Toy Story trivia: last one on the floor wins', pitch: 'Sharp corners, harp music.' }), null);
});

test('every idea says who is up against whom and how it is won', () => {
  assert.match(contestProblem({}), /no "contest"/);
  assert.match(contestProblem({ contest: '   ' }), /no "contest"/);
  assert.match(contestProblem({ contest: 'Everyone explores the town together and sees what happens.' }), /does not say how it is won/);
  assert.equal(contestProblem({ contest: 'Two teams of three: the team holding the most eggs after round three wins.' }), null);
  assert.equal(contestProblem({ contest: 'Last player standing.' }), null);
  assert.equal(contestProblem({ contest: 'First to ten points.' }), null);
});

test('the theme gate catches whole words only', () => {
  assert.equal(bannedTheme('Tower of Hell'), 'hell');
  assert.equal(bannedTheme('Demon Slayer obby'), 'demon');
  assert.equal(bannedTheme('Devil fruit simulator'), 'devil');
  assert.equal(bannedTheme('The DEMONS are coming'), 'demons');
  assert.equal(bannedTheme('hello shell Michelle'), null);
  assert.equal(bannedTheme('Seek and Figure in DOORS'), null);
  assert.equal(bannedTheme('Ghosts can send one clue'), null);
  assert.equal(bannedTheme(null), null);
});

test('an idea is checked on everything that names it', () => {
  assert.equal(ideaTheme({ title: 'Fine', alt_titles: ['Also fine'], beats: ['Climb the tower of hell'] }), 'hell');
  assert.equal(ideaTheme({ title: 'Fine', topic: { name: 'A demon cat', alternatives: [] } }), 'demon');
  assert.equal(ideaTheme({ title: 'Fine', topic: { name: 'A cat', alternatives: ['Our own devil cat'] } }), 'devil');
  assert.equal(ideaTheme({ title: 'Catch the Bloop', thumbnail: 'A huge fish', beats: ['Say hello'] }), null);
});

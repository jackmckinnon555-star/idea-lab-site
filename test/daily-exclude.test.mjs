import test from 'node:test';
import assert from 'node:assert/strict';
import { excluded, excludedList } from '../lib/daily/exclude.mjs';

test('excluded names the reason', () => {
  assert.equal(excluded({ title: 'Mario Kart World - Knockout Tour Trailer', channel: 'Nintendo Nederland' }), 'trailer');
  assert.equal(excluded({ title: 'ALL NEW Steal an Egg CODES (Christmas update)' }), 'codes');
  assert.equal(excluded({ title: 'How to rob the bank in GTA 6 (guide)' }), 'tutorial');
  assert.equal(excluded({ title: 'Last One On The Walls WINS (DONT SLIP)' }), null);
});

test('music is excluded except for trends', () => {
  const r = { title: 'Huss Huss Huss (Official Music Video)' };
  assert.equal(excluded(r), 'music');
  assert.equal(excluded(r, { section: 'trends' }), null);
  assert.equal(excluded(r, { section: 'roblox' }), 'music');
});

test('other reasons', () => {
  assert.equal(excluded({ title: 'Big news: Roblox bans something', channel: 'Someone' }), 'news');
  assert.equal(excluded({ title: 'Brookhaven announcement', channel: 'x' }), 'announcement');
  assert.equal(excluded({ title: 'Fun obby', channel: 'Roblox' }), 'publisher');
  assert.equal(excluded({ title: 'Fun obby', channel: 'roblox ' }), 'publisher');
  assert.equal(excluded({ title: 'Best Skyrim mod pack ever', channel: 'x' }), 'mod');
  assert.equal(excluded({ title: 'Honest game review', channel: 'x' }), 'review');
  assert.equal(excluded({ title: 'Fun obby', channel: 'Robloxian Kid' }), null);
  assert.equal(excluded({}), null);
  assert.equal(excluded({ title: null, channel: null }), null);
});

test('excludedList keeps only excluded rows with why', () => {
  const l = excludedList([
    { id: 'a', title: 'Cool Trailer', channel: 'c', extra: 1 },
    { id: 'b', title: 'Fun obby', channel: 'c' },
  ]);
  assert.deepEqual(l, [{ id: 'a', title: 'Cool Trailer', channel: 'c', why: 'trailer' }]);
});

test('mods: kept unless the title names a niche game (real rows carry niches Gaming)', () => {
  const g = ['Gaming'];
  assert.equal(excluded({ title: 'ISLAND with Every Giant Horror Mod', channel: 'maizenofficial', niches: g }), null);
  assert.equal(excluded({ title: "Fine. I'll Try 1000 Days of Create Mod.", channel: 'cringygull', niches: g }), null);
  assert.equal(excluded({ title: 'Mojang Just DELETED a 100+ Million Download Mod', channel: 'kasaisora', niches: g }), null);
  assert.equal(excluded({ title: 'EVERY HORROR MOD in ONE BLOCK Minecraft!', channel: 'x', niches: g }), null);
  assert.equal(excluded({ title: 'Pokemon Mod in Minecraft Hardcore', channel: 'x', niches: g }), null);
  assert.equal(excluded({ title: 'Minecraft but with the Mario Mod', channel: 'x', niches: g }), null);
  assert.equal(excluded({ title: 'Can I Survive My First Day With The Crossed Mod In Project Zomboid?', channel: 'pr1vatelime', niches: g }), 'mod');
  assert.equal(excluded({ title: 'The Greatest Tekken Mod Ever...', channel: 'x', niches: g }), 'mod');
});

test('news: bare NEWS after a preposition is kept', () => {
  assert.equal(excluded({ title: 'We Controled a Village with NEWS..', channel: 'blockrat' }), null);
  assert.equal(excluded({ title: 'Players are VERY EXCITED... (Roblox Rivals News)', channel: 'mudplayz' }), 'news');
  assert.equal(excluded({ title: 'Blox Fruits BIGGEST NEWS!', channel: 'kittgaming' }), 'news');
});

test('false positives from the 14 Dec sweeps stay in', () => {
  for (const title of [
    'We Survived 100 Days as DUO DRAGON TAMERS in HOW TO TRAIN YOUR DRAGON Minecraft Hardcore!',
    'I Taught A Fly How To Play Gilla... (Seriously)',
    "Baldur's Gate 3 But I Use The WORST GUIDE (IGN Approved)",
    'Breaking Minecraft Features by Changing One Word',
    'Playing GTA 6 Without Breaking Any Laws!',
    'Opening The Safe Code',
    'Learn To Code',
    'How we remade the Minecraft Trailer 15 years later',
  ]) assert.equal(excluded({ title, channel: 'someone' }), null, title);
});

test('true positives from the sample stay out', () => {
  assert.equal(excluded({ title: 'GTA 6 Gameplay Walkthrough Part 1 FULL GAME', channel: 'x' }), 'tutorial');
  assert.equal(excluded({ title: 'How to get Rich Fast in ROB RUN!', channel: 'x' }), 'tutorial');
  assert.equal(excluded({ title: 'The ULTIMATE BANK ROBBERY GUIDE In GTA 6', channel: 'x' }), 'tutorial');
  assert.equal(excluded({ title: 'A Dawn of War 4 Beginner\'s Guide.', channel: 'x' }), 'tutorial');
  assert.equal(excluded({ title: '5 WORKING CODES in Steal an Egg', channel: 'x' }), 'codes');
  assert.equal(excluded({ title: 'New code for Steal an Egg', channel: 'x' }), 'codes');
  assert.equal(excluded({ title: 'Roblox Rivals News', channel: 'x' }), 'news');
  assert.equal(excluded({ title: 'BREAKING: Roblox update', channel: 'x' }), 'news');
  assert.equal(excluded({ title: 'GTA 6 Leaks are wild', channel: 'x' }), 'news');
  assert.equal(excluded({ title: 'Big Game Official Trailer', channel: 'x' }), 'trailer');
});

test('publisher matches the normalised handle exactly', () => {
  assert.equal(excluded({ title: 'Fun obby', channel: 'nintendonederland' }), 'publisher');
  assert.equal(excluded({ title: 'Fun obby', channel: 'thegameawards' }), 'publisher');
  assert.equal(excluded({ title: 'Fun obby', channel: 'xboxahoy' }), null);
  assert.equal(excluded({ title: 'Fun obby', channel: 'playstation' }), 'publisher');
});

test('games SSundee plays are never niche: Garry\'s Mod, Among Us', () => {
  assert.equal(excluded({ title: "Garry's Mod Prop Hunt But...", channel: 'x' }), null);
  assert.equal(excluded({ title: 'Among Us But With 100 Mods', channel: 'x' }), null);
  assert.equal(excluded({ title: 'GMOD Hide and Seek Funny Moments', channel: 'x' }), null);
  assert.equal(excluded({ title: 'Skyrim Map in Garrys Mod', channel: 'x' }), null);
  assert.equal(excluded({ title: '*NEW* BALDI Mod in Among Us', channel: 'x' }), null);
});

test('a walkthrough naming Roblox or Minecraft is gameplay', () => {
  assert.equal(excluded({ title: 'ROBLOX - Horror Stories - THE SLEEPOVER - [Full Walkthrough]', channel: 'x' }), null);
  assert.equal(excluded({ title: 'GTA 6 Gameplay Walkthrough Part 1 FULL GAME', channel: 'x' }), 'tutorial');
  assert.equal(excluded({ title: 'How to get Rich Fast in Roblox Walkthrough', channel: 'x' }), 'tutorial');
});

test('guide titles with "guide" anywhere, and more how-to forms, are tutorials; a challenge with a bad guide is not', () => {
  for (const title of [
    'GTA 6 Cartel Heist Guide - Perfect Run, Save Nicole & Get $11 Million Max Money',
    'GTA 6 - All Kitty Litter Lab Locations Guide (Take Out Kitty Litter)',
    'How to BUY, STEAL, & SELL Any Car in GTA 6! (Full Car Guide)',
    'HOW TO PLAY GTA 6 ON PS4!',
    'How To Play GTA 6 on ANY Mobile Phone! (EASY STEPS) Android & iPhone',
    'How to MAX ALL STATS FAST in GTA 6!',
    'How to do The Cartel Heist for the MOST Money',
    'GTA 6 Secret Mission: Capri Cops Lock You in a Cage (How to Start It + Hidden Gold Shotgun)',
    'How to Sell STOLEN Cars in GTA 6!',
    'How To Setup Grand Theft Auto VI 60 FPS & DLSS 5 EASY GUIDE!',
  ]) assert.equal(excluded({ title, channel: 'x' }), 'tutorial', title);
  for (const title of [
    "Baldur's Gate 3 But I Use The WORST GUIDE",
    'Nobody Knows how to Brake in GTA 6',
    'I Taught A Fly How To Play Gilla... (Seriously)',
  ]) assert.equal(excluded({ title, channel: 'x' }), null, title);
});

test('"guide" in a game or a role is gameplay, not a guide', () => {
  for (const title of [
    'I Became a Tour Guide in Roblox',
    'Terraria but I am the Guide NPC',
    'Minecraft but the Guide is Evil',
    'Roblox Guide Simulator Obby',
    'Roblox Tower Guide Gets Revenge',
    'Spirit Guide Horror Game',
  ]) assert.equal(excluded({ title, channel: 'x' }), null, title);
  for (const title of [
    'Guide: every secret in Doors floor 3',
    'Doors Floor 3 - Guide',
    'Doors Floor 3 | guide',
    'Doors Floor 3 (Guide)',
    'Quick Guide to the new Fisch event',
    'Fisch Money Guide in 5 minutes',
    'Best Guide on Anime Pixel Legends',
    '100% Guide Doors Floor 3',
  ]) assert.equal(excluded({ title, channel: 'x' }), 'tutorial', title);
});

// How an All Out game's name is printed: the makers' decorations come off, the name itself stays.

import test from 'node:test';
import assert from 'node:assert/strict';
import { aoName } from '../lib/compile.mjs';

test('update tags, leading symbols and a bracket cut off by the name limit are dropped', () => {
  assert.equal(aoName('[UPD 4] 3D Steal an Eggy'), '3D Steal an Eggy');
  assert.equal(aoName('(UPD SOON) Throw a Seed'), 'Throw a Seed');
  assert.equal(aoName('[TRADE]Throw Food For Animals'), 'Throw Food For Animals');
  assert.equal(aoName('[NEW] [UPD] Speed Draw!'), 'Speed Draw!');
  assert.equal(aoName('Throw food for Robots (CHRISTMAS'), 'Throw food for Robots');
  assert.equal(aoName('* ~ Fishermon'), 'Fishermon');
});

test('what belongs to the name is kept', () => {
  assert.equal(aoName('+1 Spider Arm'), '+1 Spider Arm');
  assert.equal(aoName('(Not) a Tycoon'), '(Not) a Tycoon');
  assert.equal(aoName('Obby (Easy)'), 'Obby (Easy)');
  assert.equal(aoName('99 Nights in the Forest'), '99 Nights in the Forest');
  assert.equal(aoName('[UPD]'), '[UPD]');
  assert.equal(aoName(undefined), '');
});

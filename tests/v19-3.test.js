// v19.3: the fixes from the third review (29 November 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createWorld } from '../src/world/world.js';
import { beginCampaign, campaignObjectives, goalWithinReach, harvestWouldFinish } from '../src/progression/campaign.js';
import { bandSize } from '../src/military/battle.js';
import { CHAPTERS } from '../src/progression/campaign.js';

const campaign = () => {
  const w = createWorld('campaign');
  delete w.sight;
  beginCampaign(w);
  return w;
};
const built = (w, kind, extra = {}) => {
  w.buildings.push({ id: 90000 + w.buildings.length, kind, x: 190.5, y: 160.5, progress: 0, buildProgress: 1, stored: 0, orientation: 0, ...extra });
  w.placements++;
  return w.buildings.at(-1);
};

test('Skip ahead knows when a harvest waiting in a building would finish a "Collect" goal', () => {
  const w = campaign();
  w.story.chapter = 1; // Put down roots: collect 40 timber
  const saw = built(w, 'sawmill', { stored: 12 });
  assert.equal(harvestWouldFinish(w), 0, '12 timber waiting is not enough');
  saw.stored = 45;
  assert.equal(harvestWouldFinish(w), 1);
  w.autoCollect = true; // with Auto-collect on, nothing waits
  assert.equal(harvestWouldFinish(w), 0);
  w.autoCollect = false;
  w.story.collected.timber = 40; // already done: nothing to stop for
  assert.equal(harvestWouldFinish(w), 0);
});

test('a building goal left ten days although the stores can pay for it is named, once the stores can pay', () => {
  const w = campaign();
  Object.assign(w.story, { settled: true, chapter: 4, levelStarted: 20 });
  w.time = 25;
  w.wallet = { gold: 2000, food: 500, timber: 500, stone: 500 };
  assert.equal(goalWithinReach(w), null, 'only five days into the chapter');
  w.time = 31;
  assert.equal(goalWithinReach(w)?.id, 'granary');
  w.wallet.stone = 10;
  assert.notEqual(goalWithinReach(w)?.id, 'granary', 'not while the stone is short');
});

test('chapter 5 asks for a guard hall before the first raid, and its story no longer counts twelve settlers', () => {
  const five = CHAPTERS[4];
  assert.ok(five.goals.some((g) => g.metric === 'guardhall' && g.target === 1));
  assert.doesNotMatch(five.text, /Twelve settlers/);
  const w = campaign();
  Object.assign(w.story, { settled: true, chapter: 4 });
  assert.ok(campaignObjectives(w).some((o) => o.label === 'Build a guard hall' && !o.done));
  built(w, 'guardhall');
  assert.ok(campaignObjectives(w).find((o) => o.label === 'Build a guard hall').done);
});

test('the Army sheet’s raider count comes from the same rule as the landing', () => {
  assert.equal(bandSize(13), 4);
  assert.equal(bandSize(1), 3);
  assert.equal(bandSize(90), 14);
  const panel = readFileSync(new URL('../src/ui/frontier-panel.js', import.meta.url), 'utf8');
  assert.match(panel, /their strength \\xB7 \$\{bandSize\(u\.strength\)\} raiders/);
});

test('full stores stop a skip with one notice a season, not two', () => {
  const home = readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8');
  assert.doesNotMatch(home, /fullTold/);
  assert.match(home, /Stores are full: food is spoiling and timber or stone work has stopped/);
});

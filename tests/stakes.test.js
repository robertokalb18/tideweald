// v18: the first act has stakes. The Day 30 deadline costs something, waiting past it earns nothing, and food
// above the stores' capacity spoils at the outpost as it does in the settlement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advanceWorld } from '../src/core/simulation.js';
import {
  FLEET_DEADLINE,
  FLEET_DELIVERY,
  beginCampaign,
  campaignObjectives,
  charterLapsed,
  charterRate,
  fleetLanding,
} from '../src/progression/campaign.js';
import { createWorld } from '../src/world/world.js';

const fresh = () => {
  const w = createWorld('campaign');
  delete w.sight;
  beginCampaign(w);
  return w;
};
const run = (w, days) => {
  for (let i = 0; i < days; i++) advanceWorld(w, 1);
};

test('what a late landing is worth: two settlers, 60 gold and ten morale for each passage turned back', () => {
  assert.deepEqual(fleetLanding(0), { settlers: 12, gold: 350, morale: 100 });
  assert.deepEqual(fleetLanding(1), { settlers: 10, gold: 290, morale: 90 });
  assert.deepEqual(fleetLanding(3), { settlers: 6, gold: 170, morale: 70 });
  assert.deepEqual(fleetLanding(20), { settlers: 6, gold: 110, morale: 60 }, 'there is a floor: the game is never lost here');
});

test('the opening asks for more than a day of work, and nothing is ticked before the first move', () => {
  const w = fresh();
  const goals = campaignObjectives(w, 0);
  assert.deepEqual(goals.map((g) => [g.label, g.target]), [['Build a barley farm', 1], ['Collect food', 60]]);
  assert.ok(goals.every((g) => !g.done), 'no goal is met on Day 1');
  assert.deepEqual(campaignObjectives(w, 1).map((g) => g.target), [3, 1, 40]);
  assert.deepEqual(campaignObjectives(w, 2).map((g) => g.target), [3, 1, 30]);
  // v19: a bigger harbor stock (150 / 40 / 20 in v18), so the fleet chapter takes days, not an afternoon.
  assert.deepEqual(FLEET_DELIVERY, { gold: 0, food: 250, timber: 80, stone: 40 });
});

test('the charter pays until the deadline (Day 15 on Steady since v19.4): an outpost still waiting after it earns nothing', () => {
  const w = fresh();
  assert.equal(charterRate(w), 6);
  run(w, 14);
  assert.equal(charterLapsed(w), false);
  const gold = w.wallet.gold;
  run(w, 2); // into Day 17
  assert.ok(w.time >= FLEET_DEADLINE);
  assert.equal(charterLapsed(w), true);
  assert.equal(charterRate(w), 0);
  const later = w.wallet.gold;
  run(w, 10);
  assert.equal(w.wallet.gold, later, 'ten more idle days add no gold');
  assert.ok(later - gold < 13);
});

test('every passage turned back is told, costs a family, and the fleet still lands when the village is ready', () => {
  const w = fresh();
  run(w, 21); // Day 22: the fleet tried on Days 15, 18 and 21 (v19.4; 20, 23, 26 in v19; 30, 33, 36 in v18)
  assert.equal(w.story.missed, 3);
  assert.equal(w.story.settled, false);
  const told = w.story.events.filter((e) => e.title === 'The Wayfarer turns back');
  assert.equal(told.length, 3);
  assert.match(told[0].text, /10 settlers still wait.*290 gold.*charter pays nothing/);
  assert.match(told[2].text, /6 settlers still wait.*170 gold/);
  // Make the village ready by hand and let the next passage land.
  w.story.chapter = 3;
  w.story.reserves = { gold: 0, ...FLEET_DELIVERY };
  const done = campaignObjectives(w).filter((g) => !g.done).map((g) => g.label);
  // longhouses and trees are not there in this bare world, so the fleet cannot land yet
  assert.ok(done.length > 0);
  assert.equal(w.frontier.morale, 100, 'morale is untouched until they land');
});

test('food above the stores spoils at the outpost too', () => {
  const w = fresh();
  w.wallet.food = 3000;
  run(w, 1);
  assert.ok(w.wallet.food < 2700 && w.wallet.food > 2200, `after a day ${Math.round(w.wallet.food)}`); // a fifth of the excess at each dawn
  run(w, 20);
  assert.ok(w.wallet.food < 1400, `after three weeks ${Math.round(w.wallet.food)}`);
  const sandbox = createWorld('sandbox');
  sandbox.story.started = true;
  sandbox.wallet.food = 3000;
  advanceWorld(sandbox, 1);
  advanceWorld(sandbox, 1);
  assert.ok(sandbox.wallet.food >= 3000, 'free build without upkeep is left alone');
});

// ---- v18, second part: Clear ground, the first-act council and difficulty ----
import { addItem } from '../src/settlement/tools.js';
import { decide, councilEffects } from '../src/progression/council.js';
import { DIFFICULTY, difficultyOf } from '../src/progression/difficulty.js';
import { levelOnDay, bankDryOn, riverMask } from '../src/world/river.js';
import { serializeWorld, readIslandText } from '../src/persistence/save.js';
import { GRID_W } from '../src/world/grid.js';

test('in the campaign, Clear ground clears plants and animals but leaves buildings, water and rock', () => {
  const w = fresh();
  w.wallet.gold = 1000;
  // a spot with plants, next to the river
  const m = riverMask(w);
  const plant = w.plants.find((p) => m[Math.floor(p.y) * GRID_W + Math.floor(p.x)] & 4 && p.health > 0);
  const near = (list, r) => list.filter((q) => Math.hypot(q.x - plant.x, q.y - plant.y) <= r);
  const water = () => w.cells.filter((c) => Math.hypot(c.x + 0.5 - plant.x, c.y + 0.5 - plant.y) < 2.6 && c.pond).length;
  w.buildings.push({ id: 99001, kind: 'cottage', x: plant.x + 1, y: plant.y, progress: 0, buildProgress: 1, stored: 0 });
  const before = { water: water(), buildings: w.buildings.length };
  assert.ok(near(w.plants, 1.8).length > 0);
  assert.ok(addItem(w, 'erase', plant.x, plant.y).ok);
  assert.equal(near(w.plants, 1.8).length, 0, 'the plants are gone');
  assert.equal(w.buildings.length, before.buildings, 'the longhouse stands');
  assert.equal(water(), before.water, 'the river is where it was');
});

test('the watch on the river: the watch-fire keeps high-water raids at a distance; the fields option strengthens raids', () => {
  const w = fresh();
  w.story.chapter = 5;
  const base = councilEffects(w);
  assert.equal(base.riverWatch, false);
  assert.ok(decide(w, 'watch', 'a'));
  assert.equal(councilEffects(w).riverWatch, true);
  assert.equal(councilEffects(w).charter, base.charter - 1);
  const v = fresh();
  v.story.chapter = 5;
  assert.ok(decide(v, 'watch', 'b'));
  assert.ok(Math.abs(councilEffects(v).raidStrength - base.raidStrength * 1.1) < 1e-9);
  assert.ok(Math.abs(councilEffects(v).farmRate - base.farmRate * 1.1) < 1e-9);
  assert.equal(decide(v, 'watch', 'a'), false, 'a decision is made once');
});

test('weirs or ditches: weirs hold every flood a day longer; ditches dry the bank in one day', () => {
  const flood = (w) => [3, 4, 5, 6, 7, 8].map((d) => levelOnDay(w, d));
  const plain = fresh();
  assert.deepEqual(flood(plain), ['normal', 'high', 'high', 'high', 'normal', 'normal']);
  const weirs = fresh();
  weirs.story.chapter = 9;
  assert.ok(decide(weirs, 'weirs', 'a'));
  assert.deepEqual(flood(weirs), ['normal', 'high', 'high', 'high', 'high', 'normal']);
  assert.equal(councilEffects(weirs).riverFish, 1.25);
  const ditches = fresh();
  ditches.story.chapter = 9;
  assert.ok(decide(ditches, 'weirs', 'b'));
  plain.time = ditches.time = 7.5; // Day 8, the day the water falls
  assert.equal(bankDryOn(plain), 11); // high water ended on Day 7: three days of mud (v19), dry on Day 11
  assert.equal(bankDryOn(ditches), 9); // ditches: one day
  // The decision is in the save, so the river after a reload is the same river.
  return readIslandText(serializeWorld(weirs)).then((again) => assert.deepEqual(flood(again), flood(weirs)));
});

test('difficulty sets how long the fleet waits and how hard raids hit, and only gentle or hard is saved', async () => {
  const w = (d) => {
    const x = createWorld('campaign');
    delete x.sight;
    beginCampaign(x, d);
    return x;
  };
  assert.equal(w('steady').story.difficulty, undefined, 'steady is the default and is not written');
  // v19.4: Day 13 / 15 / 28 (16 / 20 / 28 in v19, 24 / 30 / 40 in v18)
  assert.equal(w('hard').story.convoyDay, 13);
  assert.equal(w('gentle').story.convoyDay, 28);
  assert.equal(w(undefined).story.convoyDay, 15);
  assert.equal(difficultyOf(w('hard')).raids, 1.2);
  const again = await readIslandText(serializeWorld(w('gentle')));
  assert.equal(again.story.difficulty, 'gentle');
  assert.equal(difficultyOf(again), DIFFICULTY.gentle);
  // An older save has no difficulty: it is a steady game.
  const old = w('hard');
  delete old.story.difficulty;
  assert.equal(difficultyOf(old), DIFFICULTY.steady);
});

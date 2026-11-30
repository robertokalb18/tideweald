// v19: the fixes from the review of 29 November 2026. Stores have limits, an undefended raid costs a real share,
// the first raid gives time to answer it, nothing is built in a flood, and threats say where the village stands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advanceWorld } from '../src/core/simulation.js';
import { production } from '../src/economy/production.js';
import { createWorld } from '../src/world/world.js';
import { beginCampaign, placementPreview } from '../src/progression/campaign.js';
import { storeCapacity, stepFrontier, threatReadiness } from '../src/military/frontier.js';
import { riverEffect, riverMask, riverForecast } from '../src/world/river.js';
import { GRID_W } from '../src/world/grid.js';
import { raidWorld, fight } from './raid-helpers.js';
import { loadFixtureWorld } from './helpers.js';

let base;
async function island(time = 1.5) {
  base ??= await loadFixtureWorld();
  const w = structuredClone(base);
  Object.assign(w.story, { mode: 'campaign', started: true, settled: true });
  w.time = time;
  w.buildings = [];
  w.wallet = { gold: 2000, food: 300, timber: 100, stone: 100 };
  w.placements++;
  return w;
}
const at = (w, kind, x, y) => {
  w.buildings.push({ id: 80000 + w.buildings.length, kind, x, y, progress: 0, buildProgress: 1, stored: 0, orientation: 0 });
  w.placements++;
  return w.buildings.at(-1);
};
/** A sawpit next to mature trees and a quarry next to rock, both working. */
async function workingSites(w) {
  for (let r = 3; r < 40; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const x = 192.5 + dx, y = 163.5 + dy;
        for (const kind of ['sawmill', 'quarry']) {
          if (w.buildings.some((b) => b.kind === kind)) continue;
          const b = at(w, kind, x, y);
          if (!(production(w, b).rate > 0)) w.buildings.pop();
        }
        if (w.buildings.length === 2) return w.buildings;
      }
  return w.buildings;
}

test('timber and stone have a limit in the campaign: at it, sawpits and quarries stop, and a storehouse makes room', async () => {
  const w = await island();
  const [saw, quarry] = await workingSites(w);
  assert.ok(production(w, saw).rate > 0 && production(w, quarry).rate > 0);
  assert.equal(storeCapacity(w, 'timber'), 400);
  assert.equal(storeCapacity(w, 'stone'), 300);
  w.wallet.timber = 400;
  w.wallet.stone = 300;
  w.placements++;
  for (const b of [saw, quarry]) {
    const p = production(w, b);
    assert.equal(p.rate, 0, b.kind);
    assert.match(p.reason, /stores are full .* storehouse/);
  }
  at(w, 'storehouse', saw.x + 3, saw.y + 3);
  assert.equal(storeCapacity(w, 'timber'), 1000);
  assert.ok(production(w, saw).rate > 0, 'a storehouse makes room');
  // Free build has no limits.
  const f = structuredClone(w);
  f.story.mode = 'sandbox';
  f.buildings.pop();
  f.placements++;
  assert.ok(production(f, f.buildings[0]).rate > 0);
});

test('an undefended raid takes about a quarter of a rich village’s stores (it took under a tenth in v18)', async () => {
  const wallet = { gold: 1200, food: 1400, timber: 480, stone: 320 };
  const w = await raidWorld({ guards: 0, strength: 13, wallet });
  const { report } = fight(w);
  assert.ok(report, 'the raid ended');
  const lost = report.losses;
  assert.ok(lost.gold >= 200 && lost.food >= 300 && lost.timber >= 100, JSON.stringify(lost));
  // A defended village loses far less.
  const d = await raidWorld({ guards: 8, towers: [[4, 0], [-4, 0]], strength: 13, wallet });
  const held = fight(d).report.losses;
  assert.ok(held.food < lost.food / 2, `defended ${JSON.stringify(held)} against undefended ${JSON.stringify(lost)}`);
});

test('the first raid is sighted six days out, and a village with no defense is told what to build', async () => {
  const w = createWorld('campaign');
  delete w.sight;
  beginCampaign(w);
  Object.assign(w.story, { settled: true, population: 12, chapter: 4 });
  w.frontier.initialized = true;
  w.frontier.eventNumber = 1; // the next threat is the first raid
  w.frontier.lastDay = 20;
  w.frontier.nextEventDay = 22;
  w.time = 18.6; // Day 19
  stepFrontier(w, 0.025);
  const p = w.frontier.pending;
  assert.equal(p?.kind, 'raid');
  assert.ok(p.dueDay - 19 >= 6, `due Day ${p.dueDay}`);
  const told = w.story.events.at(-1);
  // v19.5: the warning says how many guards the forecast needs, in which formation (the first raid is a scouting party).
  // v19.6: the advice names the formation that does best at the fewest guards (a patrol here), not the first found.
  assert.match(told.text, /To drive them off: 2 guards in a (patrol|shield line|marching column) \(the forecast\)\. Nothing guards the village yet: build a Guard hall now/);
  assert.equal(p.title, 'Red Sail scouts');
});

test('nothing but a waterside building goes up on the low bank while it is under water', async () => {
  const w = createWorld('campaign');
  delete w.sight;
  beginCampaign(w);
  const m = riverMask(w);
  let site;
  for (let y = 150; y < 180 && !site; y++)
    for (let x = 180; x < 210 && !site; x++)
      if (m[y * GRID_W + x] & 2) {
        const p = placementPreview(w, 'farm', x + 0.5, y + 0.5);
        if (p?.ok !== false && !p?.blocked) site = [x + 0.5, y + 0.5];
      }
  assert.ok(site, 'a bank site that takes a farm on a dry day');
  w.time = 5.5; // Day 6: under water until Day 8
  const p = placementPreview(w, 'farm', ...site);
  assert.equal(p.ok, false);
  assert.match(p.reason, /under water until Day 8/);
  // the note never says the next flood is today
  w.time = 1.5;
  assert.match(riverEffect(w, 'farm', ...site, true).note, /next: Day 5/);
  w.time = 4.5;
  assert.equal(riverForecast(w).level, 'high');
  assert.match(riverEffect(w, 'farm', ...site, true).note, /next: Day (5[3-6])/);
});

test('a threat says where the village stands in numbers it can change', async () => {
  const w = await island();
  const fire = { kind: 'wildfire', dueDay: 30 };
  const n = w.cells.filter((c) => c.land && c.pond && c.toxicity < 0.2).length;
  assert.match(threatReadiness(w, fire), n >= 25 ? /clean freshwater tiles: the fires will be checked/ : new RegExp(`${n} of the 25`));
  assert.match(threatReadiness(w, { kind: 'flood' }), /0 granaries/);
  w.story.population = 16;
  w.wallet.timber = 2;
  assert.match(threatReadiness(w, { kind: 'blizzard' }), /Keep 6 timber as firewood \(you have 2\)/);
});

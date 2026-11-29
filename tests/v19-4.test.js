// v19.4: the fixes from the fourth review (29 November 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createWorld } from '../src/world/world.js';
import { beginCampaign, campaignObjectives, deliveryReady, FLEET_DEADLINE, FLEET_DELIVERY, goalWithinReach, nextGoal } from '../src/progression/campaign.js';
import { DIFFICULTY } from '../src/progression/difficulty.js';

const chapterFive = () => {
  const w = createWorld('campaign');
  delete w.sight;
  beginCampaign(w);
  Object.assign(w.story, { settled: true, chapter: 4, levelStarted: 12 });
  w.time = 24;
  return w;
};

test('the fleet waits until Day 15 on Steady and Day 13 on Hard; Gentle keeps Day 28', () => {
  assert.equal(FLEET_DEADLINE, 15);
  assert.deepEqual([DIFFICULTY.gentle.deadline, DIFFICULTY.steady.deadline, DIFFICULTY.hard.deadline], [28, 15, 13]);
  assert.match(DIFFICULTY.steady.text, /Day 15/);
});

test('with raiders on the way, the quest card and the nudge put the guard hall first', () => {
  const w = chapterFive();
  assert.equal(nextGoal(w).label, 'Complete a great granary', 'no raid: the first goal, as before');
  w.frontier.pending = { id: 7, kind: 'raid', dueDay: 30, strength: 13 };
  assert.equal(nextGoal(w).label, 'Build a guard hall');
  w.wallet = { gold: 3000, food: 600, timber: 600, stone: 600 };
  assert.equal(goalWithinReach(w)?.id, 'guardhall');
  w.frontier.pending = { id: 8, kind: 'gale', dueDay: 30 };
  assert.equal(nextGoal(w).label, 'Complete a great granary', 'a gale is not a raid');
  assert.ok(campaignObjectives(w).some((o) => o.label === 'Build a guard hall'));
});

test('the Army sheet shows its numbers before the advice; orders and the raid warning are quieter and clearer', () => {
  const panel = readFileSync(new URL('../src/ui/frontier-panel.js', import.meta.url), 'utf8');
  assert.ok(panel.indexOf("className: 'watch-metrics'") < panel.indexOf("e.frontier.battle ? 'Landed Day '"));
  const home = readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8');
  assert.match(home, /ae\.orders > 0 && B\.orders === 0 && S\.time - \(ordersTold\.current/);
  assert.match(home, /build the guard hall this chapter asks for/);
  assert.match(home, /spend it on defenses or great works/);
});

test('Skip ahead knows when the stores can pay the whole harbor stock (it used to run on until the fleet turned back)', () => {
  const w = createWorld('campaign');
  delete w.sight;
  beginCampaign(w);
  w.story.chapter = 3;
  w.wallet = { gold: 500, food: 300, timber: 100, stone: 30 };
  assert.equal(deliveryReady(w), false, '30 of 40 stone');
  w.wallet.stone = 40;
  assert.equal(deliveryReady(w), true);
  w.story.reserves = { gold: 0, ...FLEET_DELIVERY };
  assert.equal(deliveryReady(w), false, 'nothing left to deliver');
});

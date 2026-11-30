// v19.6: fixes from the sixth review (advice that picks the best formation, road cards, fewer store pauses, weather
// that comes harder or milder) and buttons on paused notices.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bestFormation, formationForecasts, holdingAdvice, holdingPlan, projectedLoss } from '../src/military/frontier.js';
import { raidWorld } from './raid-helpers.js';

const home = readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8');

test('with enough guards, the advice names the formation that does best, and the forecast agrees', async () => {
  const w = await raidWorld({ strength: 7, guards: 2, formation: 'line' });
  const t = w.frontier.pending;
  const fc = formationForecasts(w, t);
  const best = bestFormation(w, t);
  assert.ok(fc[best].repelled);
  for (const f of Object.keys(fc)) if (fc[f].repelled) assert.ok(fc[best].fell >= fc[f].fell, `${best} vs ${f}`);
  const label = { patrol: 'patrol', line: 'shield line', column: 'marching column' }[best];
  assert.match(holdingAdvice(w, t), new RegExp(`Best: ${label}`));
});

test('the fewest guards that hold are named with the best formation at that number', async () => {
  const w = await raidWorld({ strength: 7, guards: 0 });
  const h = holdingPlan(w, w.frontier.pending);
  const more = await raidWorld({ strength: 7, guards: h.guards });
  const fc = formationForecasts(more, more.frontier.pending);
  for (const f of Object.keys(fc)) if (fc[f].repelled) assert.ok(fc[h.formation].fell >= fc[f].fell, `${h.formation} vs ${f}`);
});

test('the road cards say what sets them apart', () => {
  for (const line of ['+5% to buildings near it', '+15% to buildings near it', '+25% to buildings near it'])
    assert.ok(home.includes(line), line);
  assert.match(home, /ROAD_WHY\[S\.id\] &&/);
});

test('full stores stop a skip once in three seasons, not once a season', () => {
  assert.match(home, /S\.time - \(spoilTold\.current \?\? -1e9\) >= 36/);
});

test('a paused notice that names a place has a button that goes there', () => {
  assert.match(home, /className: 'notice-action'/);
  for (const k of ['works', 'defense', 'army', 'journal', 'orders', 'trade', 'collect', 'build']) assert.match(home, new RegExp(`key === '${k}'`));
});

test('two frosts in a row do not cost the same, and each kind of weather takes what it would', async () => {
  const w = await raidWorld({ wallet: { gold: 900, food: 1400, timber: 400, stone: 300 } });
  const frost = (id) => projectedLoss(w, { id, kind: 'blizzard', strength: 20, dueDay: 40 });
  const seen = new Set([4, 5, 6, 7].map((id) => JSON.stringify(frost(id))));
  assert.ok(seen.size > 1, [...seen].join(' / '));
  const f = frost(5),
    flood = projectedLoss(w, { id: 5, kind: 'flood', strength: 20, dueDay: 40 });
  assert.ok(f.timber / Math.max(1, f.food) > flood.timber / Math.max(1, flood.food), 'frost burns timber, flood soaks food');
  assert.deepEqual(frost(5), frost(5), 'fixed by the threat, so the forecast and the loss agree');
});

test('where only plants stand in the way, the campaign offers Clear & build; a storm or raid ends with its result', () => {
  assert.match(home, /'Clear & build'/);
  assert.match(home, /t\.current\.story\.mode === 'campaign' && \/\^Clear the plants first\//);
  const campaign = readFileSync(new URL('../src/progression/campaign.js', import.meta.url), 'utf8');
  assert.match(campaign, /Clear & build fells them for 2 gold/);
  assert.match(home, /raiders fell\$\{silver \? `, \+\$\{silver\} gold` : ''\}/);
});

test('when only the delivery is left and the stores can pay it, Skip ahead says so instead of running on', () => {
  assert.match(home, /onlyDelivery:\n\s+deliveryReady\(S\) &&/);
  assert.match(home, /if \(S\.onlyDelivery && t\.current\.story\.chapter !== 3\)/);
  assert.match(home, /deliver the goods to close the chapter\. Time paused: open the journal/);
});

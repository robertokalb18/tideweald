// v19.5: raids you can win by following the advice, and formations that each have a situation (fifth review).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FORMATIONS } from '../src/military/battle.js';
import { formationForecasts, holdingAdvice, holdingPlan } from '../src/military/frontier.js';
import { fight, raidWorld } from './raid-helpers.js';

const holds = (r) => r.title === 'The harbor holds';

test('the first raid is a scouting party that the two guards the warning asks for can drive off', async () => {
  for (const formation of ['patrol', 'line', 'column']) {
    const r = fight(await raidWorld({ strength: 7, guards: 2, formation })).report;
    assert.ok(holds(r), `${formation}: ${r.text}`);
  }
  assert.ok(!holds(fight(await raidWorld({ strength: 7, guards: 0 })).report), 'but not with nobody');
});

test('the advice names the guards and formation the forecast needs, and the forecast agrees', async () => {
  const w = await raidWorld({ strength: 13, guards: 2 });
  const t = w.frontier.pending;
  const h = holdingPlan(w, t);
  assert.ok(h && h.guards > 2, JSON.stringify(h));
  assert.match(holdingAdvice(w, t), new RegExp(`To drive them off: ${h.guards} guards in a`));
  const more = await raidWorld({ strength: 13, guards: h.guards, formation: h.formation });
  assert.ok(holds(fight(more).report), 'doing what it says holds them');
});

test('each formation is forecast separately, and they differ', async () => {
  const w = await raidWorld({ strength: 13, guards: 4 });
  const f = formationForecasts(w, w.frontier.pending);
  assert.deepEqual(Object.keys(f).sort(), ['column', 'line', 'patrol']);
  assert.ok(new Set(Object.values(f).map((o) => `${o.fell}/${o.guardsDown}/${o.repelled}`)).size > 1, JSON.stringify(f));
  assert.ok(FORMATIONS.patrol.home && FORMATIONS.line.brace && FORMATIONS.column.surf);
});

test('a raid that kills a guard says the bed stands empty; one guard "leaves his hall"', async () => {
  const w = await raidWorld({ strength: 13, guards: 1 });
  const { report } = fight(w);
  if (/guard fell/.test(report.text)) assert.match(report.text, /beds? stands? empty in the guard hall: train new guards under Army/);
  const landing = w.story.events.find((e) => /land$/.test(e.title));
  assert.match(landing.text, /One guard leaves his hall/);
});

test('a fight plays fast while nobody strikes, and the camera closes in on the first blow', () => {
  const home = readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8');
  assert.match(home, /function battlePace\(w\)/);
  assert.match(home, /a\.current\?\.watch\(/);
  assert.match(home, /className: 'battle-hud'/);
});

test('the placement bar can name the raiders’ target for a defense (it once crashed the app)', () => {
  const home = readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8');
  const imports = home.slice(0, home.indexOf('\n// v18: the campaign'));
  assert.match(imports, /\n  CATALOG,\n/);
});

test('the fallen carry silver: cutting the band down pays, sparing guards does not', async () => {
  const w = await raidWorld({ strength: 13, guards: 5, formation: 'patrol' });
  const gold = w.wallet.gold;
  const { report } = fight(w);
  assert.ok(report.battle.fell > 0);
  const silver = Number(report.text.match(/The fallen carried (\d+) gold in hacksilver/)?.[1]);
  assert.equal(silver, report.battle.fell * Math.round(6 + 13 * 0.7));
  assert.ok(w.wallet.gold >= gold + silver - 1, 'nothing was taken, so the silver is all gain');
});

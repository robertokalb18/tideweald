// v19.7: orders during a fight (the horn, falling back), nudges for roads and the council, news that does not pause,
// cartoon portraits from public-domain drawings, and sounds for the fight and the weather.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { ORDERS } from '../src/military/battle.js';
import { orderForecasts } from '../src/military/frontier.js';
import { advanceWorld } from '../src/core/simulation.js';
import { fight, raidWorld } from './raid-helpers.js';

const home = readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8');

/** Lands the raid, runs until the first blow (or `until` days into the fight), then gives `order`. */
async function withOrder(order, opts = {}, until = null) {
  const w = await raidWorld({ strength: 13, guards: 3, formation: 'patrol', ...opts });
  for (let i = 0; i < 400 && !w.frontier.battle; i++) advanceWorld(w, 0.01);
  const b = w.frontier.battle;
  for (let i = 0; i < 400 && w.frontier.battle; i++) {
    if (until != null ? b.t >= until : b.raiders.some((u) => u.hit != null)) break;
    advanceWorld(w, 0.005);
  }
  const forecast = order ? orderForecasts(w)[order] : orderForecasts(w).now;
  if (order === 'horn') w.frontier.horn = true;
  if (order === 'fallBack') w.frontier.fallBack = true;
  const { report } = fight(w);
  return { w, report, forecast };
}

test('the horn and falling back change the fight, and the forecast for each matches what happens', async () => {
  const none = await withOrder(null),
    horn = await withOrder('horn'),
    back = await withOrder('fallBack');
  for (const r of [none, horn, back]) assert.equal(r.report.battle.fell, r.forecast.fell, JSON.stringify(r.report.battle));
  const key = (r) => `${r.report.battle.fell}/${r.report.battle.guardsDown}/${JSON.stringify(r.report.losses)}`;
  assert.ok(new Set([key(none), key(horn), key(back)]).size > 1, [key(none), key(horn), key(back)].join(' | '));
  assert.ok(ORDERS.horn.days > 0 && ORDERS.fallBack.loot < 1);
});

test('the horn is heard once per fight, and the orders do not outlive it', async () => {
  const { w } = await withOrder('horn');
  assert.equal(w.frontier.horn, undefined);
  assert.equal(w.frontier.fallBack, undefined);
});

test('against a big band, falling back to the stores at the first blow loses less than staying out', async () => {
  const opts = { strength: 20, guards: 4 };
  const out = await withOrder(null, opts),
    back = await withOrder('fallBack', opts);
  const lost = (r) => Object.values(r.report.losses ?? {}).reduce((a, b) => a + b, 0);
  assert.ok(lost(back) < lost(out), `fell back: ${lost(back)}, stayed out: ${lost(out)}`);
});

test('the battle bar has both orders with their forecasts; the notices name Roads and the council', () => {
  assert.match(home, /className: 'battle-orders'/);
  assert.match(home, /'Sound the horn'/);
  assert.match(home, /'Fall back to the stores'/);
  assert.match(home, /\[\/Build \\u2192 Roads\|Build → Roads\/, 'Open Roads', 'roads'\]/);
  assert.match(home, /The council is waiting for your decision/);
  assert.match(home, /threatProtection\(S, S\.frontier\.pending\) >= 0\.6/);
});

test('the three portraits are cartoons of public-domain drawings, with their credits', () => {
  const credits = readFileSync(new URL('../public/art/credits.txt', import.meta.url), 'utf8');
  for (const s of ['Werenskiold', 'Wetlesen', 'Project Gutenberg ebook #22093', 'public domain']) assert.ok(credits.includes(s), s);
  for (const f of ['p075-image.jpg', 'p161-image.jpg', 'cartoon.py'])
    assert.ok(existsSync(new URL(`../tools/portraits/${f}`, import.meta.url)), f);
});

test('the fight and the weather have their own sounds', () => {
  const sfx = readFileSync(new URL('../src/audio/sfx.js', import.meta.url), 'utf8');
  for (const k of ['clash', 'arrow', 'fall', 'shields', 'march', 'victory', 'defeat', 'water', 'wind', 'crack', 'fire', 'bell'])
    assert.match(sfx, new RegExp(`\\n    ${k}\\(\\) \\{`), k);
  assert.match(home, /lastHit\(b\) > \(Kt\.hit \?\? -1\) && Nt\.clash\(\)/);
});

test('the river market: boats at the flood, a dry summer, sledges on the ice; the price follows and Trade says when', async () => {
  const { riverMarket, riverMarketCalendar } = await import('../src/world/river.js');
  const { saleValue } = await import('../src/economy/production.js');
  const w = await raidWorld();
  const at = (day) => ((w.time = day - 1 + 0.5), w);
  assert.equal(riverMarket(at(5), 'timber'), 1.3); // thaw flood, days 5-7
  const high = saleValue(at(5), 'timber', 50);
  assert.equal(riverMarket(at(15), 'food'), 1);
  const plain = saleValue(at(15), 'timber', 50);
  assert.ok(high > plain, `${high} vs ${plain}`);
  assert.equal(riverMarket(at(23), 'food'), 1.35); // low water
  assert.equal(riverMarket(at(42), 'timber'), 1.4); // ice
  const cal = riverMarketCalendar(at(15));
  assert.equal(cal.now, null);
  assert.equal(cal.next.level, 'low');
  assert.match(home, /className: `river-market \$\{cal\.now \? 'open' : ''\}`/);
});

test('every building a chapter goal needs is unlocked by that chapter (the hof was not, in chapter 17)', async () => {
  const { CHAPTERS } = await import('../src/progression/campaign.js');
  const { CATALOG } = await import('../src/world/catalog.js');
  const needs = { servedHomes: ['well', 'market', 'chapel'], riverDocks: ['fishery'], housing: ['cottage'], dryHomes: ['cottage'], defense: ['watchtower'], guards: ['guardhall'] };
  const late = [];
  CHAPTERS.forEach((ch, i) => {
    for (const g of ch.goals ?? [])
      for (const id of needs[g.metric] ?? (CATALOG[g.metric] ? [g.metric] : []))
        if ((CATALOG[id]?.unlock ?? 0) > i) late.push(`chapter ${i + 1} needs ${id} (unlocks in ${CATALOG[id].unlock + 1})`);
  });
  assert.deepEqual(late, []);
});

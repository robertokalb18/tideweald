import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../src/progression/campaign.js';
import { COMMISSIONS } from '../src/progression/chapters.js';
import { COUNCIL_DECISIONS } from '../src/progression/council.js';
import { CATALOG } from '../src/world/catalog.js';
import { fixture } from './helpers.js';

const golden = JSON.parse(fixture('v16.11-campaign.json'));
// Milestone 1b rewrote the words (Norse setting, 985). Everything that drives play must still match v16.11.
const WORDS = new Set(['title', 'text', 'hint', 'voice', 'name', 'description', 'prompt', 'effect', 'period', 'label', 'subtitle']);
const mechanics = (v) => JSON.parse(JSON.stringify(v), (k, x) => (WORDS.has(k) && typeof x === 'string' ? undefined : x));

// Milestone 5 removed one rule on purpose: v16.11 also required up to 3 days in every chapter (a 'days' goal).
const withoutDayFloor = (chapters) =>
  chapters.map((c) => (c.goals ? { ...c, goals: c.goals.filter((g) => g.metric !== 'days') } : c));

// v18 changed one goal in each of five chapters on purpose, from a count to something about the river's year
// (chapter number: [v16.11 metric and target, v18 metric and target]). Nothing else in the 48 chapters moved.
const V18_GOALS = {
  10: [['freshwater', 25], ['riverDocks', 2]],
  16: [['housing', 40], ['dryHomes', 10]],
  22: [['housing', 56], ['dryFloods', 1]],
  32: [['housing', 96], ['iceStores', 900]],
  44: [['housing', 144], ['raids', 1]],
};
// v19 changed one count goal in each of eight more chapters to a situation (review of 29 November 2026).
const V19_GOALS = {
  8: [['housing', 24], ['events', 1]],
  13: [['orchards', 6], ['steadyFood', 90]],
  17: [['paved', 30], ['servedHomes', 4]],
  18: [['farm', 3], ['calmDays', 4]],
  23: [['roads', 80], ['events', 1]],
  26: [['cottage', 18], ['dryHomes', 18]],
  27: [['farm', 5], ['steadyFood', 120]],
};
// v18 also added a council decision as a goal in chapters 6 and 10 (the two new decisions); v19 added three
// days without a shortage to chapter 5.
const V18_ADDED = {
  5: ['calmDays', 3, 'Days without a shortage'],
  6: ['decision', 1, 'Council decision: the watch on the river'],
  10: ['decision', 1, 'Council decision: weirs or ditches'],
};
// v19.3 added a guard hall to chapter 5, so a village faces its first raid with a defense (third review).
const V19_3_ADDED = {
  5: ['guardhall', 1, 'Build a guard hall'],
};
// v20: two chapters closed the moment they opened, because earlier ones had already met every goal; each gained one
// more. And chapter 32 no longer waits for the river to freeze again (up to forty days): the larder is what counts.
const V20_ADDED = {
  11: ['foodReserve', 320, 'Food kept in reserve'],
  14: ['orchards', 6, 'Mature orchard plants'],
};
const V20_GOALS = {
  32: [['iceStores', 900], ['foodReserve', 1200]],
};
const withV18Goals = (chapters) =>
  chapters.map((c, i) => {
    for (const added of [V18_ADDED, V19_3_ADDED, V20_ADDED])
      if (added[i + 1]) {
        const [metric, target, label] = added[i + 1];
        c = { ...c, goals: [...c.goals, { metric, target, label }] };
      }
    const change = V18_GOALS[i + 1] ?? V19_GOALS[i + 1];
    if (!change) return c;
    const [[was, wasTarget], [now, target]] = change;
    assert.ok(c.goals.some((g) => g.metric === was && g.target === wasTarget), `chapter ${i + 1} asked for ${was} ${wasTarget} in v16.11`);
    c = { ...c, goals: c.goals.map((g) => (g.metric === was ? { ...g, metric: now, target } : g)) };
    const [[from], [to, more]] = V20_GOALS[i + 1] ?? [[null], [null, 0]];
    return from ? { ...c, goals: c.goals.map((g) => (g.metric === from ? { ...g, metric: to, target: more } : g)) } : c;
  });

test('all 48 chapters keep the v16.11 goals, rewards and deliveries, apart from the day floor and five river goals', () => {
  assert.equal(CHAPTERS.length, 48);
  assert.deepEqual(mechanics(CHAPTERS), mechanics(withV18Goals(withoutDayFloor(golden.chapters))));
  const floors = (list) => list.filter((c) => c.goals?.some((g) => g.metric === 'days')).length;
  assert.equal(floors(golden.chapters), 44, 'v16.11 had the floor in 44 chapters');
  assert.equal(floors(CHAPTERS), 0, 'no chapter waits for days now');
});

test('the 8 council decisions keep their v16.11 effects', () => {
  // v18 added two decisions in the first act ('watch' in chapter 6 and 'weirs' in chapter 10); the eight of
  // v16.11 are unchanged.
  const V18_COUNCIL = ['watch', 'weirs'];
  assert.equal(COUNCIL_DECISIONS.length, 10);
  assert.deepEqual(COUNCIL_DECISIONS.filter((d) => V18_COUNCIL.includes(d.id)).map((d) => d.chapter), [5, 9]);
  assert.deepEqual(mechanics(COUNCIL_DECISIONS.filter((d) => !V18_COUNCIL.includes(d.id))), mechanics(golden.council));
});

// v18 lowered the prices of the sixteen animals on purpose: a family of rabbits cost 75 gold, the price of a
// longhouse. Everything else in the catalog still matches v16.11.
const V18_ANIMAL_COSTS = {
  rabbit: [75, 30], boar: [70, 50], squirrel: [40, 20], hedgehog: [35, 15], stork: [90, 45], heron: [80, 40],
  otter: [85, 45], cow: [120, 110], goose: [60, 35], deer: [55, 45], fox: [65, 40], sheep: [85, 60],
  duck: [70, 30], fish: [50, 25], butterfly: [45, 15], bee: [60, 30],
};
// v19.7: an unlock moved so that a chapter's goal can be met (found by tools/autoplay.mjs).
const V19_7_UNLOCKS = { chapel: [20, 16] };
const withV18AnimalCosts = (catalog) =>
  Object.fromEntries(
    Object.entries(catalog).map(([id, item]) => {
      const change = V18_ANIMAL_COSTS[id];
      if (!change) return [id, item];
      assert.equal(item.cost, change[0], `${id} cost ${change[0]} in v16.11`);
      return [id, { ...item, cost: change[1] }];
    }),
  );

test('the build catalog keeps its v16.11 costs and stats (36 building types), apart from cheaper animals', () => {
  // v19.7: the hof unlocks in chapter 17, whose goal (v19) needs one; it unlocked in chapter 21 (V19_7_UNLOCKS).
  const golden197 = withV18AnimalCosts(golden.catalog);
  for (const [id, [was, now]] of Object.entries(V19_7_UNLOCKS)) {
    assert.equal(golden197[id].unlock, was, `${id} unlocked at ${was} in v16.11`);
    golden197[id] = { ...golden197[id], unlock: now };
  }
  assert.deepEqual(mechanics(CATALOG), mechanics(golden197));
  for (const id of Object.keys(V18_ANIMAL_COSTS)) assert.ok(CATALOG[id].cost < CATALOG.cottage.cost + 40, id);
  const buildings = Object.values(CATALOG).filter((c) => c.category === 'buildings' || c.category === 'landmarks');
  assert.equal(buildings.length, 36);
});

test('no 13th-century North Sea wording is left in the story or catalog (Landfall 985)', () => {
  const texts = [];
  JSON.parse(JSON.stringify([CHAPTERS, COMMISSIONS, COUNCIL_DECISIONS, CATALOG]), (k, x) => (WORDS.has(k) && typeof x === 'string' && texts.push(x), x));
  const words = texts.join(' | ');
  // v19.5.1: 'obble' removed from this list on purpose. The owner asked for the Cobblestone road back by name.
  for (const old of ['year 1250', 'Weser', 'Frisian', 'Martinmas', 'scriptorium', 'cloister', 'chapel', 'bishop', ' cog', 'cottage ']) {
    assert.ok(!words.includes(old), `found "${old}"`);
  }
  assert.match(CHAPTERS[0].text, /985/);
});

test('v18: no later-medieval buildings or names are left in the story, the catalog or the orders', async () => {
  const { PATRONS } = await import('../src/progression/orders.js').catch(() => ({}));
  const texts = [];
  JSON.parse(JSON.stringify([CHAPTERS, COMMISSIONS, COUNCIL_DECISIONS, CATALOG, PATRONS ?? []]), (k, x) => (typeof x === 'string' && x.includes(' ') && texts.push(x), x));
  for (const c of [...CHAPTERS, ...COMMISSIONS]) texts.push(c.title, c.voice ?? '');
  for (const c of Object.values(CATALOG)) texts.push(c.name);
  const words = texts.join(' | ');
  for (const old of ['guild', 'Guild', 'lighthouse', 'Lighthouse', 'observatory', 'windmill', 'Windmill', 'sanctuary', 'Sanctuary', 'walled garden', 'erchant harbor', 'Mara', 'Ivo ', 'Elin'])
    assert.ok(!words.includes(old), `found "${old}"`);
  assert.match(words, /Thing hall/);
  assert.match(words, /fire-tower/);
});

// Recovered from the Tideweald v16.11 build. Module: progression/campaign
import { production, servicesNear } from '../economy/production.js';
import { WORKSHOPS } from '../economy/workshops.js';
import { defenseStrength } from '../military/frontier.js';
import { COMMISSIONS, STORY_CHAPTERS } from './chapters.js';
import { choiceOf, councilEffects, decisionForChapter } from './council.js';
import { isBridge } from '../settlement/bridge-catalog.js';
import { bridgeAt, bridgePlan, bridgeTiles } from '../settlement/bridges.js';
import { landCells } from '../world/actors.js';
import {
  BUILDING_SIZES,
  Br,
  CATALOG,
  MAX_POPULATION,
  U6,
  fs,
  isBuildingItem,
  isBuilt,
  jp,
  supplyBlocked,
  wn,
} from '../world/catalog.js';
import { canStand, habitatOk, isWater, productionContext } from '../world/ecosystem.js';
import { seasonAt, seasonalWeather } from '../world/seasons.js';
import { Qd, is } from '../world/spatial-index.js';
import { df } from '../world/wildlife.js';
import { announce, cellAt, nearby } from '../world/world.js';
import { isExplored } from '../world/fog.js';
import { knows } from './lore.js';
import { DIFFICULTY, difficultyOf } from './difficulty.js';
import { makeTruce } from '../military/rival.js';
import { RIVER, WATERSIDE, fishesRiver, levelOnDay, onFloodplain, riverForecast, riverLevel } from '../world/river.js';

var CHAPTERS = [
    {
      title: 'A foothold',
      period: 'The island crossing',
      voice: 'Thora \xB7 expedition leader',
      text: 'Around 985, twenty-five ships followed Erik the Red west from Iceland. A gale broke the fleet and drove us onto a wooded island no saga names. My husband Orm had the Sea-Stag, and nobody has seen her since. Astrid is out there in the Wayfarer with six families. Get barley in the ground, and light their way home.',
      hint: 'Build a farm near fresh water and collect 60 food. The river\u2019s low bank is the best farmland on the island, but the thaw floods it on Day 5 and takes whatever is still waiting in the farm.',
      reward: 80,
    },
    {
      title: 'Put down roots',
      period: 'The first woodland',
      voice: 'Ivar \xB7 island forester',
      text: 'Thora carried my brother’s roof beam across the sea, half carved. It will want a hall, and a hall wants a wood that is still standing. I plant before I cut.',
      hint: 'Prepare rich soil, plant three trees, and water them. Most trees need about two wet days to mature. Collect 40 timber from a nearby sawpit.',
      reward: 120,
    },
    {
      title: 'A place to belong',
      period: 'Before the fleet returns',
      voice: 'Thora \xB7 expedition leader',
      text: 'Hild has put a lamp on the river bank for her son, who rowed with Orm. Astrid’s sail is in sight, and she is keeping her distance. Homes and a trading place will tell her we mean to stay.',
      hint: 'Build three longhouses and a trading place (it is in the Build menu). A quarry near boulders or a mountain will provide the 30 stone we need.',
      reward: 160,
    },
    {
      title: 'The lost fleet returns',
      period: 'Fleet \xB7 the last wait',
      voice: 'Skipper Astrid \xB7 the Wayfarer',
      text: 'I can hold six families at sea until the day on the fleet clock. After it I lose one every time I turn back. Let them see smoke from their own hearths, and food enough to believe in it.',
      hint: 'Stock the harbor with 250 food, 80 timber, and 40 stone. Keep three safe longhouses and three healthy mature trees. The fleet lands as soon as everything is ready, from Day 12. After the day on the fleet clock the charter gold stops, and each missed passage costs a family (two settlers), 60 gold of the landing gift and some of the arrivals\u2019 spirit.',
      reward: 350,
    },
    ...STORY_CHAPTERS,
  ],
  // v18: the opening asks for more than a single day's output (60/20/15 before), and the deadline now costs.
  // v19: the harbor stock and the deadline are set so that a player who reads the goals lands the fleet with a
  // few days to spare, not three weeks (Steady: Day 15 since v19.4; the fleet cannot land before Day 12).
  FLEET_DELIVERY = { gold: 0, food: 250, timber: 80, stone: 40 },
  FLEET_DEADLINE = 15, // v19.4 (20 in v19): the steady deadline, as in difficulty.js
  /** What the landing is worth after `missed` passages turned back: settlers, gold and the arrivals' morale. */
  fleetLanding = (missed) => ({
    settlers: Math.max(6, 12 - 2 * missed),
    gold: Math.max(110, 350 - 60 * missed),
    morale: Math.max(60, 100 - 10 * missed),
  });
/** Floods that have come and gone since this chapter began (or since the last one that swept goods away). */
function floodsWeathered(e) {
  let t = Math.floor(e.time + 1e-8),
    a = Math.max(Math.floor(e.story.levelStarted + 1e-8), e.frontier.sweptDay ?? 0, t - 400),
    n = 0;
  for (let r = a + 1; r <= t; r++) levelOnDay(e, r - 1) === 'high' && levelOnDay(e, r) !== 'high' && n++;
  return n;
}
function safeCottages(e, where = () => !0) {
  return e.buildings.filter(
    (t) =>
      t.kind === 'cottage' &&
      where(t) &&
      production(e, t).rate > 0 &&
      (() => {
        let a = cellAt(e, t.x, t.y);
        return a.toxicity + a.radiation < 0.3;
      })(),
  ).length;
}
function matureTrees(e) {
  return e.plants.filter((t) => t.growth >= 0.7 && t.health > 0.5 && CATALOG[t.kind]?.tree).length;
}
function steadyHarvest(e, t) {
  let a = e.story.dawn ?? [];
  if (a.length < 4) return 0;
  let n = 1 / 0;
  for (let r = 1; r < a.length; r++) n = Math.min(n, a[r][t] - a[r - 1][t]);
  return Math.max(0, Math.floor(n));
}
function servedHomes(e) {
  let t = 0;
  for (let a of e.buildings) a.kind === 'cottage' && isBuilt(a) && servicesNear(e, a) >= 3 && t++;
  return t;
}
function workshopKinds(e) {
  let t = new Set();
  for (let a of e.buildings)
    isBuilt(a) &&
      (WORKSHOPS[a.kind]?.rate ?? 0) > 0 &&
      !t.has(a.kind) &&
      production(e, a).rate > 0 &&
      t.add(a.kind);
  return t.size;
}
/** v19.3: how many of the chapter's "Collect …" goals the harvests already waiting in buildings would finish.
 * Skip ahead stops on it, so a goal that only needs a tap is never skipped past (review of 29 November 2026). */
function harvestWouldFinish(e) {
  if (e.story.mode !== 'campaign' || e.autoCollect) return 0;
  let waiting = { food: 0, timber: 0, stone: 0 };
  for (let b of e.buildings) {
    let r = buildingResource(b.kind);
    r in waiting && (waiting[r] += Math.floor(b.stored ?? 0));
  }
  return campaignObjectives(e).filter((o) => {
    let m = /^Collect (food|timber|stone)$/.exec(o.label);
    return m && !o.done && e.story.collected[m[1]] + waiting[m[1]] >= o.target;
  }).length;
}
/** v19.3: a chapter goal to build something that has waited ten days or more although the stores already hold
 * what it costs. Returns that building's catalog entry, or null. Skip ahead stops on it once, with a nudge. */
function goalWithinReach(e) {
  if (e.story.mode !== 'campaign' || !e.story.settled || e.time - (e.story.levelStarted ?? e.time) < 10) return null;
  let goals = [...(currentChapter(e)?.goals ?? [])];
  // v19.4: with raiders on the way, the guard hall comes before anything else the chapter asks for.
  raidNear(e) && goals.sort((a, b) => (b.metric === 'guardhall') - (a.metric === 'guardhall'));
  for (let g of goals) {
    // v19.7: a road goal is within reach when the gold pays for the tiles still missing (a fifth more for mistakes).
    if (g.metric === 'roads' || g.metric === 'paved') {
      let have = landCells(e).filter((c) => (g.metric === 'paved' ? c.road === 'paved' : c.road)).length,
        left = g.target - have,
        kind = g.metric === 'paved' ? 'paved' : 'path';
      if (left > 0 && e.wallet.gold >= left * CATALOG[kind].cost * 1.2)
        return { ...CATALOG[kind], roads: left, phrase: `${left} ${g.metric === 'paved' ? 'cobblestone' : 'road'} tiles` };
      continue;
    }
    let item = CATALOG[g.metric];
    if (!item?.cost) continue;
    let built = e.buildings.filter((b) => b.kind === g.metric && isBuilt(b)).length;
    if (built >= g.target || e.buildings.some((b) => b.kind === g.metric && !isBuilt(b))) continue;
    if (e.wallet.gold < item.cost * 1.25) continue;
    if (Object.entries(item.materials ?? {}).some(([r, n]) => (e.wallet[r] ?? 0) < n)) continue;
    return item;
  }
  return null;
}
/** v20: what holds the chapter up: the building goal (or the delivery) that lacks most, the store it lacks and how many
 * days that takes at `rates` (a day's change per store). Skip ahead says it when twelve days have passed for nothing. */
function goalBottleneck(e, rates) {
  if (e.story.mode !== 'campaign' || !rates) return null;
  let worst = null,
    ask = (name, need) => {
      for (let [r, n] of Object.entries(need)) {
        let missing = Math.ceil(n - (e.wallet[r] ?? 0));
        if (missing <= 0) continue;
        let days = rates[r] > 0.05 ? Math.ceil(missing / rates[r]) : 999;
        if (!worst || days > worst.days) worst = { name, resource: r, missing, days, rate: rates[r] ?? 0 };
      }
    };
  for (let g of currentChapter(e)?.goals ?? []) {
    let item = CATALOG[g.metric];
    if (!item?.cost || e.buildings.filter((b) => b.kind === g.metric).length >= g.target) continue;
    ask(`the ${item.name.toLowerCase()}`, { gold: item.cost, ...item.materials });
  }
  worst || ask('the delivery', Object.fromEntries(Object.entries(chapterDelivery(e)).map(([r, n]) => [r, n - (e.story.reserves[r] ?? 0)])));
  return worst;
}
/** v19.4: raiders sighted or ashore. */
const raidNear = (e) => e.frontier?.pending?.kind === 'raid' || !!e.frontier?.battle;
/** v19.4: the goal the quest card shows: the first unfinished one, except that with raiders on the way an unfinished
 * guard hall comes first (the fourth review saw a raid land while the card still said "Complete a great granary"). */
function nextGoal(e, objectives = campaignObjectives(e)) {
  let open = objectives.filter((o) => !o.done);
  return (raidNear(e) && open.find((o) => o.label === 'Build a guard hall')) || open[0];
}
function campaignObjectives(e, t = e.story.chapter) {
  let a = (u) => e.buildings.filter((d) => d.kind === u && isBuilt(d)).length,
    n = (u, d, m) => ({ label: u, value: Math.min(m, Math.floor(d)), target: m, done: d >= m });
  if (t === 0)
    return [
      n('Build a barley farm', a('farm'), 1),
      // v18: "Freshwater tiles 6" was met before the first move on this island, so it is gone; 30 food became 60.
      n('Collect food', e.story.collected.food, 60),
    ];
  if (t === 1)
    return [
      n('Healthy mature trees', matureTrees(e), 3),
      n('Build a sawpit', a('sawmill'), 1),
      n('Collect timber', e.story.collected.timber, 40),
    ];
  if (t === 2)
    return [
      n('Build longhouses', a('cottage'), 3),
      n('Build a trading place', a('market'), 1),
      n('Collect stone', e.story.collected.stone, 30),
    ];
  if (t === 3)
    return [
      n('Food set aside', e.story.reserves.food, FLEET_DELIVERY.food),
      n('Timber set aside', e.story.reserves.timber, FLEET_DELIVERY.timber),
      n('Stone set aside', e.story.reserves.stone, FLEET_DELIVERY.stone),
      n('Safe longhouses', safeCottages(e), 3),
      n('Healthy mature trees', matureTrees(e), 3),
    ];
  let r = currentChapter(e),
    o = e.plants.filter((u) => u.health > 0.5 && u.growth >= 0.7),
    l = e.story.incident,
    s = {
      morale: e.frontier.morale,
      foodReserve: e.wallet.food,
      timberReserve: e.wallet.timber,
      stoneReserve: e.wallet.stone,
      goldReserve: e.wallet.gold,
      localTrade: e.story.tradeGold - (e.story.chapterTrade ?? 0),
      newFood: e.story.collected.food - (e.story.chapterCollected?.food ?? 0),
      newTimber: e.story.collected.timber - (e.story.chapterCollected?.timber ?? 0),
      newStone: e.story.collected.stone - (e.story.chapterCollected?.stone ?? 0),
      events: e.frontier.resolved - (e.story.chapterEvents ?? 0),
      raids: e.frontier.raidsRepelled - (e.story.chapterRaids ?? 0),
      districts: new Set(
        e.buildings.filter(isBuilt).map((u) => `${Math.floor(u.x / 24)},${Math.floor(u.y / 24)}`),
      ).size,
      days: Math.floor(e.time - e.story.levelStarted + 1e-8),
      roads: landCells(e).filter((u) => u.road).length,
      paved: landCells(e).filter((u) => u.road === 'paved').length,
      trees: matureTrees(e),
      species: new Set(o.filter((u) => CATALOG[u.kind]?.tree).map((u) => u.kind)).size,
      orchards: o.filter((u) => is.has(u.kind)).length,
      flowers: o.filter((u) => Qd.has(u.kind)).length,
      animals: e.animals.filter((u) => u.health > 0.5).length,
      animalSpecies: new Set(e.animals.filter((u) => u.health > 0.5).map((u) => u.kind)).size,
      pollinators: e.animals.filter((u) => ['bee', 'butterfly'].includes(u.kind) && u.health > 0.5).length,
      freshwater: landCells(e).filter((u) => u.pond && u.toxicity < 0.2).length,
      housing: safeCottages(e) * 4,
      // v18: four goals about the river's year (world/river.js), so that not every chapter is a count of buildings.
      riverDocks: e.buildings.filter(
        (u) => (u.kind === 'fishery' || u.kind === 'pier') && isBuilt(u) && fishesRiver(e, u.x, u.y) && production(e, u).rate > 0,
      ).length,
      dryHomes: safeCottages(e, (u) => !onFloodplain(e, u.x, u.y)),
      dryFloods: floodsWeathered(e),
      iceStores: riverLevel(e) === 'ice' ? Math.floor(e.wallet.food) : 0,
      trade: e.story.tradeGold,
      steadyFood: steadyHarvest(e, 'food'),
      calmDays: Math.max(
        0,
        Math.floor(e.time + 1e-8) +
          1 -
          Math.max(Math.floor(e.story.levelStarted + 1e-8) + 1, e.frontier.lastShortageDay ?? 0),
      ),
      servedHomes: servedHomes(e),
      workshopKinds: workshopKinds(e),
      decision: (() => {
        let u = decisionForChapter(t);
        return u && choiceOf(e, u.id) ? 1 : 0;
      })(),
      defense: defenseStrength(e),
      guards: e.frontier.garrison,
      clean: l
        ? nearby(e, l.x, l.y, 2.8).filter((u) => u.toxicity < 0.15 && u.radiation < 0.15 && u.oil < 0.05)
            .length
        : 0,
    };
  for (let u of e.buildings) isBuilt(u) && (s[u.kind] = (s[u.kind] ?? 0) + 1);
  let c = () => {
    let u = [...new Set(e.animals.filter((d) => d.health > 0.5).map((d) => d.kind))].map(
      (d) => CATALOG[d]?.name.toLowerCase() ?? d,
    );
    return u.length ? ` (now: ${u.join(', ')})` : '';
  };
  return [
    ...(r.goals ?? []).map((u) =>
      n(
        u.label + (u.metric === 'animalSpecies' && (s[u.metric] ?? 0) < u.target ? c() : ''),
        s[u.metric] ?? 0,
        u.target,
      ),
    ),
    ...Object.entries(r.shipment ?? {}).map(([u, d]) =>
      n(`${u[0].toUpperCase() + u.slice(1)} delivered`, e.story.reserves[u], d),
    ),
  ];
}
function storyEvent(e, t, a) {
  (e.story.events.length >= 60 && e.story.events.shift(),
    e.story.events.push({ day: Math.floor(e.time + 1e-8) + 1, title: t, text: a }),
    announce(e, `${t}. ${a}`));
}
function beginCampaign(e, difficulty = 'steady') {
  e.story.started ||
    ((e.story.started = !0),
    // v20: the scenes of the story (progression/story.js): how many have been played.
    (e.story.told = 0),
    // v18: the chosen difficulty sets how long the fleet can wait (steady is not written, as in older saves).
    DIFFICULTY[difficulty] && difficulty !== 'steady' && (e.story.difficulty = difficulty),
    (e.story.convoyDay = difficultyOf(e).deadline),
    storyEvent(
      e,
      'Landfall',
      `The Wayfarer lands as soon as your harbor is ready. Astrid can hold the six families at sea until Day ${difficultyOf(e).deadline}; after that they begin to give up. Give them a home.`,
    ),
    updateCampaign(e));
}
function currentChapter(e) {
  if (e.story.chapter < CHAPTERS.length) return CHAPTERS[e.story.chapter];
  let t = e.story.chapter - CHAPTERS.length,
    a = COMMISSIONS[t % COMMISSIONS.length],
    n = 1 + Math.min(5, Math.floor(t / COMMISSIONS.length)) * 0.2;
  return {
    ...a,
    title: `Commission ${t + 1} \xB7 ${a.title}`,
    shipment: Object.fromEntries(Object.entries(a.shipment ?? {}).map(([r, o]) => [r, Math.round(o * n)])),
    reward: Math.round(a.reward * n),
  };
}
function chapterDelivery(e) {
  return e.story.chapter === 3 ? FLEET_DELIVERY : (currentChapter(e).shipment ?? {});
}
function enterChapter(e) {
  let t = e.story;
  ((t.levelStarted = e.time),
    (t.chapterTrade = t.tradeGold),
    (t.chapterCollected = { ...t.collected }),
    (t.chapterEvents = e.frontier.resolved),
    (t.chapterRaids = e.frontier.raidsRepelled),
    (t.reserves = { gold: 0, food: 0, timber: 0, stone: 0 }),
    (t.incident = void 0));
  let a = {
    34: { title: 'The Red Sail fleet', factor: 1.1 },
    43: { title: 'Red Sails at every shore', factor: 1.1 },
    47: { title: 'The last Red Sail assault', factor: 1.15 },
  }[t.chapter];
  if (
    (a &&
      e.frontier.initialized &&
      ((e.frontier.scripted = a),
      e.frontier.pending ||
        (e.frontier.nextEventDay = Math.min(e.frontier.nextEventDay, Math.floor(e.time + 1e-8) + 1 + 4)),
      storyEvent(
        e,
        `${a.title} gathers`,
        'Scouts report the rivals\u2019 full fleet. It will strike as the next threat. Muster the watch and form a shield line.',
      )),
    // v20: the peace of chapter 36 shows on the water.
    t.chapter === 36 &&
      makeTruce(e) &&
      storyEvent(e, 'Hallvard keeps his ships at home', `The jarl\u2019s strength falls to ${e.frontier.rival.strength}. His captains still raid, but in smaller bands for a time.`),
    // v18: the great storm tide (chapter 22) pushes the river over its low bank two days after it begins.
    t.chapter === 21 &&
      (() => {
        let n = Math.floor(e.time + 1e-8) + 1;
        ((e.frontier.surge = { from: n + 2, until: n + 2 + RIVER.surgeDays }),
          storyEvent(
            e,
            'The storm tide is coming',
            `On Day ${n + 2} the storm tide will push the river over its low bank for ${RIVER.surgeDays} days. Collect what waits there before it does.`,
          ));
      })(),
    t.chapter === 14)
  ) {
    let n = e.cells.filter(
        (o) =>
          o.land &&
          !o.pond &&
          !o.rock &&
          o.x > 168 &&
          o.x < 213 &&
          o.y > 144 &&
          o.y < 176 &&
          !e.buildings.some((l) => Math.hypot(l.x - o.x, l.y - o.y) < 5) &&
          !e.plants.some((l) => Math.hypot(l.x - o.x, l.y - o.y) < 4),
      ),
      r = n[Math.floor(n.length / 3)] ?? cellAt(e, 177.5, 156.5);
    t.incident = { x: r.x + 0.5, y: r.y + 0.5 };
    for (let o of nearby(e, t.incident.x, t.incident.y, 2.8)) ((o.oil = 0.8), (o.toxicity = 0.65));
    (e.revision++,
      storyEvent(
        e,
        'Casks from the wreck',
        'Casks of whale oil and tar from the wrecked knarr have burst on an open meadow. Find the patch from your journal and clear the ground.',
      ));
  }
}
function completeChapter(e) {
  let t = e.story;
  if (t.mode !== 'campaign' || !t.started || t.chapter === 3 || !campaignObjectives(e).every((n) => n.done))
    return !1;
  let a = currentChapter(e);
  return (
    (e.wallet.gold += a.reward * (knows(e, 'runes') ? 1.1 : 1)),
    (e.earned += a.reward * (knows(e, 'runes') ? 1.1 : 1)),
    t.completed.push(t.chapter),
    (t.population = Math.max(t.population, a.settlers ?? 0)),
    t.chapter++,
    enterChapter(e),
    storyEvent(
      e,
      `${a.title} completed`,
      `+${a.reward} gold. ${t.chapter === CHAPTERS.length ? 'The Haven charter is complete. New commissions are now available.' : `Next: ${currentChapter(e).title}.`}`,
    ),
    t.chapter === CHAPTERS.length && !t.finale && covenantFinale(e),
    !0
  );
}
// Milestone 5: the campaign ends with the covenant. The record is kept in the save, the journal tells the
// epilogue, and the player chooses to keep taking commissions or to carry the island into free build.
var FINALE_TEXT =
  'Fourteen ships reached Greenland, and ours reached Haven. The people who came ashore here with nothing keep a hall, a hof and a harbor, and a lamp on the river bank. Tonight they swear the covenant again at the Thing stone, with the Red Isle beside them on the bench: to keep the stores full, the watch awake and the island green, and never to let a fire on a headland go unanswered.';
function covenantFinale(e) {
  let t = e.story;
  ((t.finale = {
    day: Math.floor(e.time + 1e-8) + 1,
    raids: e.frontier.raidsRepelled,
    winters: e.frontier.winters,
    population: t.population,
    buildings: e.buildings.filter(isBuilt).length,
    species: new Set(e.animals.filter((a) => a.health > 0.5).map((a) => a.kind)).size,
    decisions: (t.decisions ?? []).length,
  }),
    storyEvent(e, 'The covenant holds', FINALE_TEXT));
}
/** After the finale: the same island in free build, with threats and upkeep on until the player changes them. */
function openFreeBuild(e) {
  let t = e.story;
  return t.mode !== 'campaign' || !t.finale
    ? !1
    : (continueFreebuild(e),
      (t.rules = { threats: !0, upkeep: !0 }),
      e.revision++,
      storyEvent(
        e,
        'Free build',
        'Haven is yours to shape. Raids, weather and daily upkeep continue; change them in Settings under Free build rules.',
      ),
      !0);
}
/** v19.4: the stores hold everything this chapter's delivery still needs (the harbor stock in chapter 4). Skip ahead
 * stops on it once, so the delivery is not left waiting until the fleet turns back. */
function deliveryReady(e) {
  if (e.story.mode !== 'campaign' || e.story.chapter >= CHAPTERS.length) return !1;
  let t = chapterDelivery(e),
    owed = ['gold', 'food', 'timber', 'stone'].map((n) => [n, Math.max(0, (t[n] ?? 0) - (e.story.reserves[n] ?? 0))]);
  return owed.some(([, r]) => r > 0) && owed.every(([n, r]) => Math.floor(e.wallet[n]) >= r);
}
function stockHarbor(e) {
  if (e.story.mode !== 'campaign') return 0;
  let t = chapterDelivery(e),
    a = 0;
  for (let n of ['gold', 'food', 'timber', 'stone']) {
    let r = Math.max(0, Math.min(Math.floor(e.wallet[n]), (t[n] ?? 0) - e.story.reserves[n]));
    ((e.wallet[n] -= r), (e.story.reserves[n] += r), (a += r));
  }
  return (
    announce(
      e,
      a
        ? 'Supplies delivered to this chapter. Delivered goods are protected and cannot be sold.'
        : 'Collect more supplies first. Only the remaining delivery is taken.',
    ),
    a
  );
}
var hasLandmark = (e, t) => productionContext(e).landmarks.has(t),
  constructionRate = (e) => (hasLandmark(e, 'guildhall') ? 1.25 : 1) * councilEffects(e).construction,
  // v18: the outpost's charter pays for thirty days. If the fleet has not landed by then the gold stops, so
  // waiting is no longer a way to get rich.
  charterLapsed = (e) =>
    e.story.mode === 'campaign' && e.story.started && !e.story.settled && e.time + 1e-8 >= difficultyOf(e).deadline,
  charterRate = (e) =>
    charterLapsed(e)
      ? 0
      : Math.max(
          0,
          (e.story.settled ? 8 : 6) + (hasLandmark(e, 'observatory') ? 4 : 0) + councilEffects(e).charter,
        ),
  tradeMultiplier = (e) => (hasLandmark(e, 'harbor') ? 1.25 : 1) * councilEffects(e).salePrice,
  buildingResource = (e) =>
    WORKSHOPS[e]?.resource ??
    (['farm', 'fishery', 'granary', 'windmill', 'glasshouse'].includes(e)
      ? 'food'
      : ['sawmill', 'watermill'].includes(e)
        ? 'timber'
        : e === 'quarry'
          ? 'stone'
          : 'gold');
function continueFreebuild(e) {
  ((e.story.mode = 'sandbox'),
    (e.story.started = !0),
    (e.frontier.pending = void 0),
    (e.frontier.battle = void 0),
    (e.autoWeather = !1),
    (e.weather = 'sun'),
    announce(e, 'Free build. Your island is preserved; time and weather are yours to control.'));
}
var COMMISSION_START = 12;
function updateCampaign(e) {
  let t = e.story;
  if (t.mode !== 'campaign' || !t.started) return;
  let a = Math.floor(e.time + 1e-8) + 1,
    n = seasonAt(e.time),
    r = `${n.year}-${n.name}`;
  ((e.autoWeather = !1),
    t.ledgerDay !== a &&
      ((t.ledgerDay = a),
      (t.dawn = [
        ...(t.dawn ?? []),
        { food: t.collected.food, timber: t.collected.timber, stone: t.collected.stone },
      ].slice(-4))),
    (e.weather = seasonalWeather(e.time)),
    (t.chapter === 17 || t.chapter === 40) &&
      e.time - t.levelStarted < (t.chapter === 40 ? 6 : 4) &&
      (e.weather = 'drought'),
    (t.chapter === 21 || t.chapter === 41) &&
      e.time - t.levelStarted < (t.chapter === 41 ? 5 : 4) &&
      (e.weather = 'storm'),
    r !== t.lastSeason &&
      ((t.lastSeason = r),
      storyEvent(
        e,
        `${n.name} \xB7 Year ${n.year}`,
        // v20: the first words of the game were cut off on a phone; the river comes first and the rest can wait.
        n.index === 0 && n.year === 1
          ? 'The river\u2019s low bank is the richest ground here, but on Day 5 the thaw floods it for three days.'
          : [
          'Rain wakes the island. Fields and trees begin growing again.',
          'Warm days bring dry spells. Rivers keep the fields alive.',
          'Leaves turn and orchards yield 30% more. Store food and timber before winter.',
          'Snow settles on the island. Fields and orchards produce less; settlers burn timber for warmth.',
        ][n.index],
      )));
  let o =
    !t.settled && t.chapter === 3 && a >= COMMISSION_START && campaignObjectives(e).every((l) => l.done);
  if (!t.settled && (a >= t.convoyDay || o))
    if (o) {
      let l = a < t.convoyDay && !t.missed,
        land = fleetLanding(t.missed);
      ((t.settled = !0),
        t.completed.push(3),
        (t.chapter = 4),
        (t.population = land.settlers),
        (e.frontier.morale = Math.min(e.frontier.morale, land.morale)),
        enterChapter(e),
        (e.wallet.gold += land.gold),
        (e.earned += land.gold),
        storyEvent(
          e,
          l ? 'The Wayfarer arrives early' : 'The Wayfarer has arrived',
          t.missed
            ? `${land.settlers} settlers come ashore, weary: ${t.missed === 1 ? 'one family' : `${t.missed} families`} gave up the wait and sailed east. +${land.gold} gold; the charter pays again, 8 gold per day. Feed them well and their spirit will mend.`
            : `${l ? 'Astrid saw your harbor fires and sailed at once. ' : ''}Twelve settlers have a new home. +350 gold; charter income is now 8 gold per day. Keep building.`,
        ));
    } else {
      t.missed++;
      t.convoyDay = a + 3;
      let land = fleetLanding(t.missed),
        was = fleetLanding(t.missed - 1);
      storyEvent(
        e,
        'The Wayfarer turns back',
        `The village was not ready on Day ${a}. ${was.settlers > land.settlers ? 'One family has given up and sailed east: ' + land.settlers + ' settlers still wait.' : 'The families that remain will not leave, but their patience is spent.'} The landing gift is down to ${land.gold} gold, and the charter pays nothing until they land. Astrid tries again on Day ${t.convoyDay}.`,
      );
    }
}
function placementPreview(e, t, a, n, r = 0) {
  let o = CATALOG[t],
    l = cellAt(e, a, n),
    s = o?.cost ?? 0,
    c = (m) => ({ ok: !1, cost: s, reason: m });
  if (!o || !l || !Number.isFinite(a) || !Number.isFinite(n)) return c('Choose a tile inside the map');
  if (!isExplored(e, a, n))
    return c('Uncharted land. Build nearer the settlement, lay roads outward, or raise a watchtower to see further.');
  if (isBridge(t)) return bridgePlan(e, t, a, n, r);
  if (t === 'remove_bridge')
    return {
      ok: !!bridgeAt(e, a, n),
      cost: 0,
      reason: bridgeAt(e, a, n) ? 'Remove this whole crossing' : 'Tap an existing bridge',
    };
  if (bridgeAt(e, a, n) && (isBuildingItem(o) || o.category === 'roads'))
    return c('Keep the bridge approach clear. Use Remove bridge to dismantle it.');
  if (o.category === 'roads') {
    if (t === 'remove_road') {
      if (!l.road) return c('There is no road on this tile');
    } else {
      if (!l.land || l.pond || l.rock || l.elevation > 12) return c('Roads need dry, flat ground');
      if (
        e.buildings.some(
          (m) =>
            Math.hypot(m.x - (l.x + 0.5), m.y - (l.y + 0.5)) < (BUILDING_SIZES[m.kind]?.radius ?? 1.2) * 0.72,
        )
      )
        return c('Route the road around this building');
      if (e.plants.some((m) => m.health > 0 && Math.hypot(m.x - l.x - 0.5, m.y - l.y - 0.5) < 0.55))
        return c('Clear this plant before laying a road');
      if (l.road && ((s = Math.max(0, o.cost - (U6[l.road] ?? 0))), s === 0))
        return c('Already has this road or better \xB7 no gold spent');
    }
    return e.wallet.gold < s
      ? c(`Need ${s} gold`)
      : {
          ok: !0,
          cost: s,
          reason:
            t === 'remove_road'
              ? 'Remove this road tile'
              : `Nearby production +${Math.round(jp[t] * 100)}% \xB7 drag to paint`,
        };
  }
  if (e.wallet.gold < s) return c(`Need ${s} gold`);
  let u = supplyBlocked(e, o);
  if (u) return c(u);
  if (o.category === 'animals')
    return e.animals.length >= wn
      ? c(`The island has room for ${wn} animals`)
      : e.animals.filter((m) => m.kind === t).length >= Br
        ? c(`At most ${Br} ${o.name.toLowerCase()} \xB7 try another species`)
        : canStand(t, l)
          ? habitatOk(e, t, a, n)
            ? {
                ok: !0,
                cost: s,
                reason: `Good habitat here${(fs[t] ?? 1) > 1 ? ` \xB7 a family of ${fs[t]}` : ''}`,
              }
            : c(df[t] ?? 'This spot cannot support this animal')
          : c(t === 'fish' ? df.fish : 'Needs dry land beside the water');
  if (!isBuildingItem(o)) return { ok: !0, cost: s, reason: o.description };
  if (!l.land || l.pond || l.rock || l.elevation > 12) return c('Needs flat, dry ground');
  if (e.buildings.length >= MAX_POPULATION) return c('Settlement limit: 960 buildings');
  if (
    (e.bridges ?? []).some((m) =>
      bridgeTiles(m).some((h) => Math.hypot(h.x + 0.5 - a, h.y + 0.5 - n) < BUILDING_SIZES[t].radius + 0.45),
    )
  )
    return c('Leave room for the bridge and its approaches');
  if (
    e.buildings.some(
      (m) => Math.hypot(m.x - a, m.y - n) < BUILDING_SIZES[m.kind].radius + BUILDING_SIZES[t].radius,
    )
  )
    return c('Leave room between buildings');
  // v19: nothing but a building made for the water goes up on the low bank while it is under water.
  if (isBuildingItem(o) && !WATERSIDE.has(t) && riverLevel(e) === 'high' && onFloodplain(e, a, n))
    return c(`The low bank is under water until Day ${riverForecast(e).until}`);
  if (e.plants.some((m) => m.health > 0 && Math.hypot(m.x - a, m.y - n) < 1.1))
    // v19.6: in the campaign the placement bar has a Clear & build button (home.js); elsewhere Clear patch also
    // levels the ground, so it stays a separate step.
    return c(e.story?.mode === 'campaign' ? 'Clear the plants first: Clear & build fells them for 2 gold' : 'Clear the plants first (Mending \u2192 Clear ground)');
  if (
    ['fishery', 'harbor', 'watermill', 'shipyard', 'pier'].includes(t) &&
    !nearby(e, a, n, 4, !1).some((m) => isWater(m) && (t !== 'watermill' || (m.land && m.pond)))
  )
    return c(t === 'watermill' ? 'Needs fresh water within four tiles' : 'Needs water within four tiles');
  let d = production(e, { id: 0, kind: t, x: a, y: n, progress: 0, buildProgress: 1, stored: 0 }, !0);
  return {
    ok: !0,
    cost: s,
    rate: d.rate,
    resource: d.resource,
    reason: d.reason,
    plain: d.plain,
    riverNote: d.riverNote,
  };
}
function cancelConstruction(e, t) {
  let a = e.buildings.find((r) => r.id === t);
  if (!a || isBuilt(a)) return 0;
  let n = Math.floor((CATALOG[a.kind]?.cost ?? 0) * 0.5);
  ((e.buildings = e.buildings.filter((r) => r.id !== t)), (e.wallet.gold += n), (e.spent -= n));
  for (let [r, o] of Object.entries(CATALOG[a.kind]?.materials ?? {})) e.wallet[r] += Math.floor(o * 0.5);
  return (
    e.revision++,
    announce(e, `Construction cancelled. ${n} gold and 50% of each material recovered.`),
    n
  );
}

export { CHAPTERS, FLEET_DEADLINE, deliveryReady, goalBottleneck, goalWithinReach, nextGoal, harvestWouldFinish, FLEET_DELIVERY, charterLapsed, fleetLanding, enterChapter, beginCampaign, buildingResource, campaignObjectives, cancelConstruction, chapterDelivery, charterRate, completeChapter, constructionRate, continueFreebuild, currentChapter, hasLandmark, placementPreview, stockHarbor, tradeMultiplier, updateCampaign,
  FINALE_TEXT,
  covenantFinale,
  openFreeBuild,
};

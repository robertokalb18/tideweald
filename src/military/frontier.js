// Recovered from the Tideweald v16.11 build. Module: military/frontier
import { difficultyOf } from '../progression/difficulty.js';
import { WORKSHOPS } from '../economy/workshops.js';
import { councilEffects } from '../progression/council.js';
import { seasonAt } from '../world/seasons.js';
import { battleOutcome, forecastBattle, planRaid, startBattle, stepBattle } from './battle.js';
import { knows, loreSignature } from '../progression/lore.js';
import { atPeace, rivalFactor, silverDraw, stepRival } from './rival.js';
import { RIVER, nearThaw, raidPossible, raidWater } from '../world/river.js';

var DEFENSE_ITEMS = [
    {
      id: 'watchtower',
      name: 'Watchtower',
      category: 'buildings',
      icon: 'shield',
      atlas: 'norse',
      sprite: 0,
      color: '#238ba3',
      cost: 130,
      materials: { timber: 25, stone: 15 },
      unlock: 4,
      description:
        'Archers shoot raiders within 7 tiles. The watch spots raiders\u2019 sails as soon as a raid is sighted, and you get four days of warning instead of three. Counts 6 toward defense.',
    },
    {
      id: 'palisade',
      name: 'Palisade gate',
      category: 'buildings',
      icon: 'shield',
      atlas: 'norse',
      sprite: 1,
      color: '#ac8045',
      cost: 90,
      materials: { timber: 35, stone: 5 },
      unlock: 4,
      description:
        'Raiders within 5 tiles move at half speed, and they must break the gate before they can loot stores behind it or set them alight. Guards fighting near it take less harm. Counts 4 toward defense.',
    },
    {
      id: 'guardhall',
      name: 'Guard hall',
      category: 'buildings',
      icon: 'shield',
      atlas: 'norse',
      sprite: 2,
      color: '#207d94',
      cost: 200,
      materials: { food: 20, timber: 40, stone: 25 },
      unlock: 4,
      description:
        'Room for six guards. Train pairs in Army. When raiders land, guards leave the hall and fight by their formation. Each needs food and gold daily.',
    },
  ],
  empty = () => ({ gold: 0, food: 0, timber: 0, stone: 0 }),
  createFrontier = () => ({
    initialized: !1,
    lastDay: 0,
    nextEventDay: 0,
    eventNumber: 0,
    garrison: 0,
    training: 0,
    trainingReady: 0,
    lastReliefDay: 0,
    morale: 100,
    raidsRepelled: 0,
    resolved: 0,
    winters: 0,
    spoiledFood: 0,
    losses: empty(),
    upkeep: empty(),
  }),
  completed = (e, t) => e.buildings.filter((a) => a.kind === t && a.buildProgress >= 1 - 1e-8).length,
  // Milestone 5: free build can switch on threats and daily upkeep (story.rules); the campaign always has both.
  threatsOn = (e) =>
    e.story.started && (e.story.mode === 'campaign' ? !!e.story.settled : !!e.story.rules?.threats),
  upkeepOn = (e) =>
    e.story.started && (e.story.mode === 'campaign' ? !!e.story.settled : !!e.story.rules?.upkeep),
  frontierActive = (e) => threatsOn(e) || upkeepOn(e),
  guardCapacity = (e) => Math.min(18, completed(e, 'guardhall') * 6),
  defenseStrength = (e) =>
    Math.round(
      (completed(e, 'watchtower') * 6 + completed(e, 'palisade') * 4 + completed(e, 'beacon') * 8) *
        councilEffects(e).structureDefense,
    ) +
    e.frontier.garrison * 3,
  moraleMultiplier = (e) =>
    frontierActive(e) ? Math.max(0.65, councilEffects(e).moraleFloor / 100, e.frontier.morale / 100) : 1,
  foodCapacity = (e) => 1e3 + completed(e, 'granary') * 1500 + completed(e, 'storehouse') * 800,
  // v19: timber and stone have a limit too, in the campaign. Food above its limit spoils; timber and stone above
  // theirs have nowhere to go, so sawpits and quarries stand idle until there is room (a storehouse, a sale, a
  // delivery). Before this the stores grew without end and a raid's losses meant nothing.
  storeCapacity = (e, r) =>
    r === 'food'
      ? foodCapacity(e)
      : r === 'timber'
        ? 400 + completed(e, 'storehouse') * 600
        : r === 'stone'
          ? 300 + completed(e, 'storehouse') * 500
          : Infinity,
  // v18: food above the stores' capacity also spoils at the outpost, before the fleet lands (it used to pile up
  // without limit while the ledger said capacity 1,000).
  outpost = (e) => e.story.started && e.story.mode === 'campaign' && !e.story.settled,
  foodSpoilage = (e) =>
    upkeepOn(e) || outpost(e)
      ? Math.floor(
          Math.max(0, e.wallet.food - foodCapacity(e)) * 0.2 * councilEffects(e).spoilage * (knows(e, 'smoke') ? 0.5 : 1),
        )
      : 0;
function dailyNeeds(e) {
  if (!upkeepOn(e)) return empty();
  let t = e.story.population,
    a = e.frontier.garrison,
    n = councilEffects(e),
    r = e.buildings.filter((l) => l.buildProgress >= 1 - 1e-8),
    o = n.workshopDues ? r.filter((l) => (WORKSHOPS[l.kind]?.rate ?? 0) > 0).length * n.workshopDues : 0;
  return {
    gold: a + Math.floor(r.length / 2) + o,
    food: Math.ceil((t * 0.45 + a * 0.75) * n.foodUpkeep) + foodSpoilage(e),
    timber:
      (seasonAt(e.time).index === 3 ? Math.ceil((t / 8) * n.winterFuel * (knows(e, 'turf') ? 0.6 : 1)) : 0) +
      Math.floor(r.length / 4),
    stone: 0,
  };
}
function log(e, t, a) {
  let n = Math.floor(e.time + 1e-8) + 1;
  (e.story.events.push({ day: n, title: t, text: a }),
    e.story.events.length > 60 && e.story.events.shift(),
    (e.message = t + '. ' + a),
    e.noticeId++);
}
var THREAT_ADVICE = {
    raid: 'They land on the shore and march on the stores. Towers shoot raiders within 7 tiles, a palisade gate shields stores within 5 tiles, and guards fight by formation. If half the band reaches unguarded stores, they set them alight.',
    flood: 'The river will cover its low bank for two days: buildings there stop work. Granaries keep stores dry: each prevents 30% of the losses, up to 80%.',
    wildfire:
      'Lightning lights the dry ground. Open fresh water across the island checks the fires: with 25 or more clean freshwater tiles (rivers, ponds, ditches) the losses fall by two thirds. Dig a pond under Build \u2192 Land.',
    gale: 'A fire-tower prevents 65% of gale losses. Each granary adds 15%, up to 85% total protection.',
    blizzard:
      'Keep at least three days of firewood in your stores for 65% protection. A walled garth adds 20%.',
  },
  RAID_CURVE = [
    [0, 10],
    [11, 20],
    [19, 32],
    [23, 40],
    [32, 70],
    [34, 90],
    [35, 100],
    [43, 140],
    [47, 160],
  ];
function raidStrength(e, t) {
  let a = e.story.mode === 'campaign' ? Math.min(47, e.story.chapter) : Math.min(47, Math.floor(e.time / 20)),
    n = 0;
  for (; n < RAID_CURVE.length - 2 && RAID_CURVE[n + 1][0] <= a; ) n++;
  let [r, o] = RAID_CURVE[n],
    [l, s] = RAID_CURVE[n + 1],
    c = o + (s - o) * Math.min(1, Math.max(0, (a - r) / (l - r)));
  return Math.round((Math.max(10 + Math.min(t, 4) * 2, c * 0.9) + (t % 3)) * councilEffects(e).raidStrength);
}
// Raids are fought on the map (battle.js). Everything below is how the frontier rules start a
// battle, forecast it for the Army panel, and settle it.
var battleOpts = (e) => ({
    structure: councilEffects(e).structureDefense,
    morale: e.frontier.morale,
    lore: { shieldwall: knows(e, 'shieldwall'), bows: knows(e, 'bows'), ditch: knows(e, 'ditch') },
  }),
  peekPlans = new WeakMap();
/** The raid's landing, target and route: saved on the threat, or worked out (and not saved) for a peek. */
function raidPlan(e, t, save = !1) {
  if (t.route) return t;
  let a = peekPlans.get(e);
  // v17: the river on the day they land decides how far upstream the ships get.
  let w = t.tide ?? raidWater(e, t.dueDay);
  if (a?.id !== t.id || a.tide !== w)
    peekPlans.set(
        e,
        (a = {
          id: t.id,
          tide: w,
          // v18: with the council's watch-fire (progression/council.js) the flood brings them no closer.
          plan: { ...planRaid(e, t.id, RIVER.landing[w === 'high' && councilEffects(e).riverWatch ? 'normal' : w]), tide: w },
        }),
      );
  return save && Object.assign(t, a.plan), a.plan;
}
var forecasts = new WeakMap();
/** Plays the coming (or current) raid to its end on a copy, with the island as it is now. */
function raidForecast(e, t) {
  let a = e.frontier,
    n = [
      t.id,
      a.formation ?? 'patrol',
      a.garrison,
      e.placements,
      e.buildings.reduce((o, l) => o + (l.buildProgress >= 1 - 1e-8 ? 1 : 0), 0),
      Math.round(a.morale / 5),
      councilEffects(e).structureDefense,
      loreSignature(e),
      a.battle ? Math.floor(a.battle.t * 10) : -1,
    ].join('|'),
    r = forecasts.get(e);
  if (r?.key === n) return r.value;
  let o = a.battle ?? startBattle(e, t, raidPlan(e, t), battleOpts(e)),
    l = forecastBattle(e, o, battleOpts(e));
  return (forecasts.set(e, { key: n, value: l }), l);
}
/** v19.5: the coming raid forecast under each formation, with the guards there are now. Same code as the fight. */
const FORMATION_NAMES = ['patrol', 'line', 'column'];
var formationCache = new WeakMap();
function formationForecasts(e, t) {
  let key = [t.id, e.frontier.garrison, e.placements, e.frontier.battle ? Math.floor(e.frontier.battle.t * 10) : -1, Math.round(e.frontier.morale / 5)].join('|'),
    c = formationCache.get(e);
  if (c?.key === key) return c.value;
  let value = {};
  for (let f of FORMATION_NAMES) {
    let w = { ...e, frontier: { ...e.frontier, formation: f } },
      b = e.frontier.battle ? { ...e.frontier.battle } : startBattle(w, t, raidPlan(e, t), battleOpts(e));
    value[f] = forecastBattle(w, b, battleOpts(e));
  }
  return (formationCache.set(e, { key, value }), value);
}
/** v19.7: the fight as it stands, played on three ways: as it is, with the horn sounded now, and with the guards
 * falling back to the stores (or going out again, if they already have). Same code as the fight. */
var orderCache = new WeakMap();
function orderForecasts(e) {
  let b = e.frontier.battle;
  if (!b) return null;
  let key = [b.id, Math.floor(b.t * 20), e.frontier.formation, e.frontier.fallBack, b.hornAt ?? -1].join('|'),
    c = orderCache.get(e);
  if (c?.key === key) return c.value;
  let play = (fr) => forecastBattle({ ...e, frontier: { ...e.frontier, ...fr } }, b, battleOpts(e)),
    value = {
      now: play({}),
      horn: b.hornAt == null ? play({ horn: !0 }) : null,
      fallBack: play({ fallBack: !e.frontier.fallBack }),
    };
  return (orderCache.set(e, { key, value }), value);
}
/** v19.5: the fewest guards (and the formation) the forecast says would drive this raid off; null if none up to
 * twelve more than there are now. The answer to "is two guards enough?" (fifth review). */
var holdingCache = new WeakMap();
function holdingPlan(e, t) {
  let key = [t.id, e.frontier.garrison, e.placements, Math.round(e.frontier.morale / 5)].join('|'),
    c = holdingCache.get(e);
  if (c?.key === key) return c.value;
  let value = null,
    plan = raidPlan(e, t);
  for (let g = 0; g <= (e.frontier.garrison ?? 0) + 12 && !value; g++)
    // v19.6: of the formations that hold with the fewest guards, the one that does best (sixth review: the advice
    // named a shield line that let two raiders row away while a patrol, with the same two guards, felled all three).
    for (let f of ['line', 'patrol', 'column']) {
      let w = { ...e, frontier: { ...e.frontier, formation: f, garrison: g } },
        o = forecastBattle(w, startBattle(w, t, plan, battleOpts(e)), battleOpts(e));
      if (o.repelled && (!value || forecastValue(o, t.strength) > forecastValue(value.outcome, t.strength)))
        value = { guards: g, formation: f, outcome: o };
    }
  return (holdingCache.set(e, { key, value }), value);
}
/** v19.6: what a forecast is worth in gold, to compare formations: the silver of the fallen, less about what a
 * guard costs to train for each one lost, less a heavy charge for stores taken. Not holding is worth nothing. */
function forecastValue(o, strength) {
  if (!o?.repelled) return -Infinity;
  return raiderSilver(strength, o.fell) - 45 * guardsLost(o) - 300 * o.lost;
}
/** v19.6: the formation that does best with the guards there are now, among those that hold; null if none hold. */
function bestFormation(e, t) {
  if ((e.frontier.garrison ?? 0) === 0) return null;
  let fc = formationForecasts(e, t),
    best = null;
  for (let f of ['line', 'patrol', 'column'])
    if (fc[f].repelled && (!best || forecastValue(fc[f], t.strength) > forecastValue(fc[best], t.strength))) best = f;
  return best;
}
const FORMATION_LABEL = { patrol: 'patrol', line: 'shield line', column: 'marching column' };
/** v19.5: one sentence: what would hold the coming raid, in guards and formation, against what there is now. */
function holdingAdvice(e, t) {
  if (t.kind !== 'raid') return '';
  let h = holdingPlan(e, t),
    have = e.frontier.garrison ?? 0,
    beds = guardCapacity(e);
  if (!h) {
    // v20: and the craft that helps, when it is not learned yet (on Hard, chapter 44 is not held without them).
    let craft = !knows(e, 'bows') ? 'Yew bows' : !knows(e, 'shieldwall') ? 'Shield-wall drill' : !knows(e, 'ditch') ? 'Ditch and bank' : '';
    return `No number of guards alone would hold them: add a watchtower or a palisade gate beside the stores${craft ? `, and learn ${craft} (Trade \u2192 Lore)` : ''}.`;
  }
  if (h.guards === 0) return 'Your towers and gates can hold them without guards (the forecast).';
  if (h.guards <= have) {
    // v19.6: with enough guards, name the formation that does best with all of them, and why.
    let b = bestFormation(e, t) ?? h.formation,
      o = formationForecasts(e, t)[b],
      silver = raiderSilver(t.strength, o.fell),
      why = o.fell === o.raiders ? `all ${o.raiders} fall` : o.fell ? `${o.fell} of ${o.raiders} fall` : 'none fall, but nothing is taken';
    return `Your ${have} guard${have === 1 ? '' : 's'} can drive them off. Best: ${FORMATION_LABEL[b]} (${why}${silver ? `, +${silver} gold from the fallen` : ''}${guardsLost(o) ? `, ${guardsLost(o)} guard${guardsLost(o) === 1 ? '' : 's'} lost` : ''}). The forecast.`;
  }
  let more = h.guards - have,
    need = `To drive them off: ${h.guards} guard${h.guards === 1 ? '' : 's'} in a ${FORMATION_LABEL[h.formation]} (the forecast).`;
  if (beds === 0)
    return `${need} Nothing guards the village yet: build a Guard hall now (Build \u2192 Defense; about a day), then train ${h.guards} soldier${h.guards === 1 ? '' : 's'} in it under Army (two at a time, a day each).`;
  if (beds < h.guards)
    return `${need} You have ${have}, and a Guard hall sleeps six: build another, then train ${more} more under Army.`;
  return `${need} You have ${have}: train ${more} more under Army (two at a time, a day each).`;
}
/** v19.5: the silver a fallen raider carried (arm rings, hacksilver). Killing raiders pays, so a patrol or a column
 * that cuts the band down earns something a shield line, which spares guards and lets them row away, does not. */
const raiderSilver = (strength, fell) => fell * Math.round(6 + strength * 0.7);
function guardsLost(e) {
  return e.repelled ? Math.floor(e.guardsDown / 2) : Math.ceil(e.guardsDown / 2);
}
function landRaid(e, t, a) {
  let n = e.frontier,
    r = raidPlan(e, t, !0);
  // v19.7: the orders of the last fight do not carry over.
  (delete n.horn, delete n.fallBack, (n.battle = startBattle(e, t, r, battleOpts(e))),
    (n.battle.plunder = lossCaps(e, t, councilEffects(e).threatLoss)),
    log(
      e,
      `${t.title} land`,
      n.garrison
        ? `${n.battle.raiders.length} raiders are coming ashore. ${n.garrison === 1 ? 'One guard leaves his hall' : `${n.garrison} guards leave their halls`} (${FORMATION_LABEL[n.formation ?? 'patrol']}). You can change formation while they fight.`
        : `${n.battle.raiders.length} raiders are coming ashore, and no guards stand in their way.`,
    ));
}
function resolveRaid(e, t, a) {
  let n = e.frontier,
    r = battleOutcome(a),
    o = {};
  for (let d of Object.keys(a.plunder))
    ((o[d] = Math.min(e.wallet[d], Math.ceil(a.plunder[d] * r.lost))), (e.wallet[d] -= o[d]), (n.losses[d] += o[d]));
  let l = Math.min(n.garrison, guardsLost(r)),
    silver = raiderSilver(a.strength, r.fell);
  silver && ((e.wallet.gold += silver), (e.earned += silver));
  ((n.garrison -= l), r.repelled && n.raidsRepelled++);
  let s = Object.values(o).reduce((d, m) => d + m, 0);
  ((n.morale = Math.max(50, n.morale - (s || l ? 6 : 0))), n.resolved++);
  let c = e.buildings.find((d) => d.id === r.burned),
    u = [
      `${r.fell} of ${r.raiders} raiders fell${r.fled ? `; ${r.fled} rowed away` : ''}.`,
      silver ? `The fallen carried ${silver} gold in hacksilver.` : '',
      r.arrows ? `The towers loosed ${r.arrows} volleys.` : '',
      r.gateHeld ? 'The palisade gate held.' : '',
      r.guardsDown
        ? l
          ? `${l} guard${l === 1 ? '' : 's'} fell${r.guardsDown > l ? `; ${r.guardsDown - l} wounded will recover` : ''}.`
          : `${r.guardsDown} guard${r.guardsDown === 1 ? ' was' : 's were'} wounded and will recover.`
        : r.guards
          ? 'Every guard came home.'
          : '',
      s
        ? `They carried off ${Object.entries(o)
            .filter(([, d]) => d > 0)
            .map(([d, m]) => `${m} ${d}`)
            .join(', ')}.`
        : 'No stores were taken.',
      c ? `They set fire to the ${c.kind.replace(/_/g, ' ')}; builders are repairing it.` : '',
      // v19.5: say when beds stand empty, so the fallen are replaced before the next band (fifth review).
      l && guardCapacity(e) > n.garrison
        ? `${guardCapacity(e) - n.garrison} bed${guardCapacity(e) - n.garrison === 1 ? '' : 's'} stand${guardCapacity(e) - n.garrison === 1 ? 's' : ''} empty in the guard hall: train new guards under Army.`
        : '',
    ]
      .filter(Boolean)
      .join(' '),
    d = r.repelled ? 'The harbor holds' : 'Raiders take supplies';
  ((n.lastReport = {
    day: Math.floor(e.time + 1e-8) + 1,
    kind: 'raid',
    title: d,
    text: u,
    losses: o,
    battle: { fell: r.fell, fled: r.fled, raiders: r.raiders, guardsDown: r.guardsDown, guardsLost: l },
  }),
    log(e, d, u),
    (n.pending = void 0),
    (n.battle = void 0),
    delete n.horn,
    delete n.fallBack,
    (n.nextEventDay = Math.floor(e.time + 1e-8) + 1 + 8 + (n.resolved % 3)));
}
/** v19: where the village stands against a coming threat, in words the player can act on. */
function threatReadiness(e, t) {
  if (t.kind === 'wildfire') {
    let a = e.cells.filter((n) => n.land && n.pond && n.toxicity < 0.2).length;
    return a >= 25
      ? `You have ${a} clean freshwater tiles: the fires will be checked.`
      : `You have ${a} of the 25 clean freshwater tiles that check the fires. Dig ${Math.ceil((25 - a) / 4)} more pond${Math.ceil((25 - a) / 4) === 1 ? '' : 's'} before Day ${t.dueDay}.`;
  }
  if (t.kind === 'flood') return `You have ${completed(e, 'granary')} granar${completed(e, 'granary') === 1 ? 'y' : 'ies'}: each keeps 30% of the stores dry.`;
  if (t.kind === 'gale')
    return `${completed(e, 'lighthouse') ? 'The fire-tower stands' : 'No fire-tower yet'}, and ${completed(e, 'granary')} granar${completed(e, 'granary') === 1 ? 'y' : 'ies'} add 15% each.`;
  if (t.kind === 'blizzard') {
    let a = Math.ceil(e.story.population / 8) * 3;
    return e.wallet.timber >= a ? `You have the ${a} timber of firewood the frost asks for.` : `Keep ${a} timber as firewood (you have ${Math.floor(e.wallet.timber)}).`;
  }
  return '';
}
function threatProtection(e, t) {
  return t.kind === 'raid'
    ? 1 - raidForecast(e, t).lost
    : t.kind === 'flood'
      ? Math.min(0.8, completed(e, 'granary') * 0.3)
      : t.kind === 'gale'
        ? Math.min(0.85, (completed(e, 'lighthouse') ? 0.65 : 0) + completed(e, 'granary') * 0.15)
        : t.kind === 'wildfire'
          ? e.cells.filter((a) => a.land && a.pond && a.toxicity < 0.2).length >= 25
            ? 0.65
            : 0.1
          : Math.min(
              0.85,
              (e.wallet.timber >= Math.ceil(e.story.population / 8) * 3 ? 0.65 : 0) +
                (completed(e, 'glasshouse') ? 0.2 : 0),
            );
}
function projectedLoss(e, t) {
  return lossCaps(e, t, (1 - threatProtection(e, t)) * councilEffects(e).threatLoss);
}
function lossCaps(e, t, a) {
  let n = t.kind === 'raid';
  // v19: a raid that reaches the stores takes a real share of them. The old caps (at most 113 food, 75 timber)
  // meant a rich village lost almost nothing; now an undefended raid takes about a quarter.
  return n
    ? {
        gold: Math.ceil(Math.min(e.wallet.gold * 0.25, 150 + t.strength * 10) * a),
        food: Math.ceil(Math.min(e.wallet.food * 0.3, 200 + t.strength * 12) * a),
        timber: Math.ceil(Math.min(e.wallet.timber * 0.25, 160 + t.strength * 6) * a),
        stone: Math.ceil(Math.min(e.wallet.stone * 0.15, 80 + t.strength * 3) * a),
      }
    : (() => {
        // v19.6: each kind of weather takes most of what it would take, and each one comes harder or milder (sixth
        // review: two frosts eight days apart cost exactly the same). Fixed by the threat's number, so the forecast
        // and the loss agree and a replay gives the same result.
        let k = WEATHER_TAKES[t.kind] ?? WEATHER_TAKES.gale,
          v = a * weatherSeverity(t);
        return {
          gold: Math.ceil(Math.min(e.wallet.gold * 0.07, 50) * v * k.gold),
          food: Math.ceil(Math.min(e.wallet.food * 0.26, 100 + t.strength) * v * k.food),
          timber: Math.ceil(Math.min(e.wallet.timber * 0.2, 75) * v * k.timber),
          stone: Math.ceil(Math.min(e.wallet.stone * 0.03, 30) * v * k.stone),
        };
      })();
}
/** v19.6: what each kind of weather takes more or less of: frost burns timber, flood soaks food, fire takes wood
 * and fields, a gale scatters a little of everything. */
const WEATHER_TAKES = {
  blizzard: { gold: 0.6, food: 0.8, timber: 1.5, stone: 0.5 },
  flood: { gold: 0.8, food: 1.4, timber: 0.9, stone: 1.3 },
  wildfire: { gold: 0.7, food: 1.1, timber: 1.5, stone: 0.3 },
  gale: { gold: 1, food: 1, timber: 1, stone: 1 },
};
/** v19.6: from 0.7 (mild) to 1.3 (hard), fixed by the threat's number. */
function weatherSeverity(t) {
  let x = Math.sin((t.id ?? 0) * 12.9898 + (t.strength ?? 0) * 78.233) * 43758.5453;
  return 0.7 + 0.6 * (x - Math.floor(x));
}
var trainingPairs = (e) => {
    let t = e.frontier;
    return t.training
      ? t.trainingQueue?.length
        ? t.trainingQueue
        : Array.from({ length: Math.ceil(t.training / 2) }, () => t.trainingReady)
      : [];
  },
  trainingSlots = (e) => Math.min(completed(e, 'guardhall'), Math.ceil(guardCapacity(e) / 2));
function trainingBlock(e) {
  let t = e.frontier,
    a = guardCapacity(e),
    n = trainingPairs(e).length;
  return e.story.started
    ? a === 0
      ? 'Soldiers live and train in a Guard hall: build one first. It has six beds and trains two at a time.'
      : // v20: one free bed is enough. Guards train in pairs, so after a loss at full strength (17 of 18) the last bed
        // could never be filled again, and chapter 44, which asks for all eighteen, could not be finished.
        t.garrison + t.training + 1 > a
        ? 'Every bed is taken. Add another Guard hall for six more, up to 18 soldiers.'
        : n >= trainingSlots(e)
          ? n === 1
            ? 'This Guard hall is already training a pair. Each hall trains two at a time.'
            : `All ${n} Guard halls are training. Each hall trains two at a time.`
          : e.wallet.gold < 80 || e.wallet.food < 12 || e.wallet.timber < 10
            ? 'Training two guards costs 80 gold, 12 food and 10 timber.'
            : ''
    : 'Begin the expedition first.';
}
function trainGuards(e) {
  let t = e.frontier,
    a = trainingBlock(e);
  if (a) return (log(e, 'Training unavailable', a), !1);
  ((e.wallet.gold -= 80), (e.wallet.food -= 12), (e.wallet.timber -= 10), (e.spent += 80));
  let n = [...trainingPairs(e), e.time + 1];
  return (
    (t.trainingQueue = n),
    (t.training = n.length * 2),
    (t.trainingReady = Math.min(...n)),
    e.revision++,
    log(
      e,
      'The watch begins',
      n.length > 1
        ? `Two more volunteers begin training. ${n.length} pairs are in training across your Guard halls.`
        : t.garrison + 2 > guardCapacity(e)
          ? 'One volunteer takes the last bed, and will finish training in one day.'
          : 'Two volunteers will finish training in one day.',
    ),
    !0
  );
}
function dismissGuards(e) {
  let t = e.frontier;
  if (t.battle) return (log(e, 'Not now', 'Raiders are ashore. Guards stand down after the fight.'), !1);
  return t.garrison
    ? ((t.garrison = Math.max(0, t.garrison - 2)),
      e.revision++,
      log(e, 'Home from the watch', 'Up to two guards return to their trades. Their daily upkeep ends.'),
      !0)
    : !1;
}
function reliefAvailable(e) {
  return (
    frontierActive(e) &&
    e.wallet.gold < 80 &&
    e.wallet.food < 25 &&
    Math.floor(e.time + 1e-8) + 1 >= e.frontier.lastReliefDay + 12
  );
}
function requestRelief(e) {
  if (!reliefAvailable(e)) return !1;
  let t = { gold: 200, food: 60, timber: 25, stone: 10 };
  for (let a of Object.keys(t)) e.wallet[a] += t[a];
  return (
    (e.frontier.lastReliefDay = Math.floor(e.time + 1e-8) + 1),
    e.revision++,
    log(
      e,
      'The covenant answers',
      'A neighboring crew sends 200 gold, 60 food, 25 timber and 10 stone. Rebuild, then return the kindness.',
    ),
    !0
  );
}
function resolveThreat(e, t) {
  let a = e.frontier,
    n = projectedLoss(e, t);
  for (let u of Object.keys(n))
    ((n[u] = Math.min(e.wallet[u], n[u])), (e.wallet[u] -= n[u]), (a.losses[u] += n[u]));
  // Raids are fought on the map and settled by resolveRaid; this handles the weather threats.
  let r = !1,
    o = '';
  // v17: a river flood is high water out of season: the floodplain is under water for two days (world/river.js).
  if (t.kind === 'flood') {
    let u = Math.floor(e.time + 1e-8) + 1;
    a.surge = { from: u, until: u + RIVER.surgeDays };
  }
  if (t.kind === 'wildfire' && threatProtection(e, t) < 0.5) {
    let u = e.plants.find((d) => d.health > 0.5 && d.growth > 0.7);
    if (u) {
      for (let d of e.plants)
        Math.hypot(d.x - u.x, d.y - u.y) < 3 && (d.health = Math.max(0.15, d.health - 0.25));
      for (let d of e.cells) Math.hypot(d.x + 0.5 - u.x, d.y + 0.5 - u.y) < 2.2 && (d.fire = 0.5);
    }
  }
  let l = Object.values(n).reduce((u, d) => u + d, 0);
  ((a.morale = Math.max(50, a.morale - (l ? 6 : 0))), a.resolved++);
  let sev = t.kind === 'raid' ? 1 : weatherSeverity(t),
    s = r ? 'The harbor holds' : t.kind === 'raid' ? 'Raiders take supplies' : `${t.title} passes`,
    c = l
      ? `${sev > 1.12 ? 'It came hard. ' : sev < 0.88 ? 'It came milder than feared. ' : ''}Lost ${Object.entries(n)
          .filter(([, u]) => u > 0)
          .map(([u, d]) => `${Math.ceil(d)} ${u}`)
          .join(
            ', ',
          )}. ${o ? `They set fire to a ${o.replace(/_/g, ' ')}; builders are repairing it.` : 'Homes and delivered cargo are safe.'} ${t.kind === 'raid' ? 'Strengthen the watch before their next return.' : 'Your preparations reduced the damage.'}`
      : r
        ? 'Your preparations kept every stored supply safe.'
        : 'No stored supplies were lost. Check the daily needs before continuing.';
  ((a.lastReport = { day: Math.floor(e.time + 1e-8) + 1, kind: t.kind, title: s, text: c, losses: n }),
    log(e, s, c),
    (a.pending = void 0),
    (a.nextEventDay = Math.floor(e.time + 1e-8) + 1 + 8 + (a.resolved % 3)));
}
function stepFrontier(e, dt = 0.025) {
  let t = e.frontier,
    a = Math.floor(e.time + 1e-8) + 1;
  if (t.training && e.time + 1e-8 >= t.trainingReady) {
    let r = [];
    for (let o of trainingPairs(e)) {
      if (e.time + 1e-8 < o) {
        r.push(o);
        continue;
      }
      let room = Math.min(2, guardCapacity(e) - t.garrison);
      room > 0
        ? ((t.garrison += room),
          log(e, 'Guards ready', room === 1 ? 'One trained guard has joined the harbor watch.' : 'Two trained guards have joined the harbor watch.'))
        : ((e.wallet.gold += 80),
          (e.wallet.food += 12),
          (e.wallet.timber += 10),
          (e.spent = Math.max(0, e.spent - 80)),
          log(
            e,
            'Training refunded',
            'The guard hall no longer has room. All training supplies were returned.',
          ));
    }
    ((t.training = r.length * 2),
      (t.trainingQueue = r.length ? r : void 0),
      (t.trainingReady = r.length ? Math.min(...r) : 0));
  }
  if (!frontierActive(e)) {
    if (outpost(e) && a > t.lastDay) {
      t.lastDay = a;
      let r = Math.min(e.wallet.food, foodSpoilage(e));
      r > 0 && ((e.wallet.food -= r), (t.spoiledFood += r), (t.upkeep.food += r));
    }
    return;
  }
  if (!t.initialized) {
    ((t.initialized = !0),
      (t.lastDay = a),
      (t.nextEventDay = a + 6),
      log(
        e,
        'The northern covenant',
        'Settlers now need daily food, and buildings need timber for repairs; winter needs firewood too. Your first threat is at least six days away, and the Red Sails will come after it: raise a Guard hall (Build \u2192 Defense) and train soldiers before they do.',
      ));
    return;
  }
  if (a > t.lastDay && !upkeepOn(e)) t.lastDay = a;
  if (a > t.lastDay) {
    t.lastDay = a;
    let r = dailyNeeds(e);
    t.spoiledFood += foodSpoilage(e);
    let o = !1;
    for (let c of Object.keys(r)) {
      let u = Math.min(e.wallet[c], r[c]);
      ((e.wallet[c] -= u), (t.upkeep[c] += u), u + 1e-8 < r[c] && (o = !0));
    }
    let l = t.morale,
      s = councilEffects(e);
    (o && (t.lastShortageDay = a),
      (t.morale = Math.max(
        50,
        s.moraleFloor,
        Math.min(
          100,
          t.morale +
            (o ? -8 : Math.max(0, (4 + (completed(e, 'chapel') ? 2 : 0)) * s.moraleGainScale + s.moraleGain)),
        ),
      )),
      o &&
        l > 65 &&
        t.morale <= 65 &&
        log(
          e,
          'The hearths are struggling',
          'Food, guard pay or winter timber ran short. Production slows with morale. Collect supplies to recover; the charter still pays daily gold.',
        ),
      seasonAt(e.time).index === 0 &&
        seasonAt(e.time).day === 1 &&
        (t.winters++, log(e, 'Spring returns', 'Another winter behind us. The covenant has held.')));
  }
  // Milestone 7: the Red Sail jarl moves on his own schedule once threats are on.
  threatsOn(e) && stepRival(e, (r, o) => log(e, r, o));
  if (t.pending?.kind === 'raid') {
    // A raid sighted before v16.13 has no landing yet: decide it now, inside the step.
    (t.pending.route || raidPlan(e, t.pending, !0),
      !t.battle && a >= t.pending.dueDay && landRaid(e, t.pending, a),
      t.battle && stepBattle(e, t.battle, dt, battleOpts(e)) && resolveRaid(e, t.pending, t.battle));
  } else t.pending && a >= t.pending.dueDay && resolveThreat(e, t.pending);
  let n = (completed(e, 'watchtower') || completed(e, 'beacon') ? 4 : 3) + (knows(e, 'sunstone') ? 1 : 0);
  if (!t.pending && threatsOn(e) && a >= t.nextEventDay - n) {
    let r = t.eventNumber++,
      o = seasonAt(t.nextEventDay - 1).index,
      l = t.scripted,
      s =
        // No longship can row a frozen river: a raid that would land on the ice gives way to the weather.
        l || (r % 2 === 1 && !atPeace(e) && raidPossible(e, Math.max(a + n, t.nextEventDay)))
          ? 'raid'
          : // v19: a "River flood" threat is not sent within four days of the thaw flood (the two piled up into a
            // five-day flood, with warnings that disagreed); a spring gale comes instead.
            o === 0 && nearThaw(e, Math.max(a + n, t.nextEventDay))
            ? 'gale'
            : ['flood', 'wildfire', 'gale', 'blizzard'][o],
      c =
        l?.title ??
        {
          raid: 'Red Sail raiders',
          flood: 'River flood',
          wildfire: 'Dry lightning',
          gale: 'Atlantic gale',
          blizzard: 'Deep frost',
        }[s];
    ((t.pending = {
      id: r + 1,
      kind: s,
      // v19: the first raid is seen six days out, so a village with no defense has time to raise one.
      dueDay: Math.max(a + (s === 'raid' && r === 1 ? Math.max(n, 6) : n), t.nextEventDay),
      strength: Math.round(raidStrength(e, r) * (l?.factor ?? 1) * rivalFactor(e) * silverDraw(e) * difficultyOf(e).raids),
      title: c,
    }),
      // v19.5: the first raid is a scouting party, small enough that the two guards the warning asks for (or a
      // watchtower) can drive it off; the bands grow from the second raid (fifth review: following the advice lost).
      s === 'raid' &&
        r === 1 &&
        !l &&
        ((t.pending.strength = Math.min(t.pending.strength, Math.round(7 * difficultyOf(e).raids))),
        (t.pending.title = c = 'Red Sail scouts')),
      s === 'raid' && raidPlan(e, t.pending, !0),
      (t.scripted = void 0),
      log(
        e,
        `${c} approaching`,
        `Due Day ${t.pending.dueDay}. ${THREAT_ADVICE[s]}${
          s === 'raid' ? ' ' + holdingAdvice(e, t.pending) : ''
        }${
          // v20: silver draws oars (rival.js), and the warning says so while there is time to spend it.
          s === 'raid' && silverDraw(e) > 1.03 ? ` Word of your silver has brought a bigger band (+${Math.round((silverDraw(e) - 1) * 100)}%): what is spent on works, or on peace with the jarl, cannot be stolen.` : ''
        }`,
      ));
  }
}

export {
  storeCapacity,
  threatReadiness,
  threatsOn,
  upkeepOn,
  raidForecast,
  raidPlan,
  formationForecasts,
  holdingPlan,
  holdingAdvice,
  bestFormation,
  orderForecasts,
  raiderSilver,
  DEFENSE_ITEMS,
  THREAT_ADVICE,
  createFrontier,
  dailyNeeds,
  defenseStrength,
  dismissGuards,
  foodCapacity,
  foodSpoilage,
  frontierActive,
  guardCapacity,
  moraleMultiplier,
  projectedLoss,
  reliefAvailable,
  requestRelief,
  stepFrontier,
  threatProtection,
  trainGuards,
  trainingBlock,
  trainingPairs,
  trainingSlots,
};

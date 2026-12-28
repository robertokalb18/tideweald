// A headless player for the whole campaign (v19.7): it plays the game's own rules, day by day, with a simple
// policy for each kind of chapter goal, and reports how long each chapter took and where it got stuck.
//
//   node tools/autoplay.mjs [maxDays=1500] [difficulty=steady] [--quiet]
//
// It is not a test of skill: it builds what each goal names, near the haven, on the first good ground it finds;
// sells surplus when the stores are full (in a river market when one is on); trains the guards the raid advice
// asks for and takes the best formation; takes option A in every council decision. A chapter it cannot finish in
// 120 days is reported as stuck with its open goals, and the run stops there.
import { writeFileSync } from 'node:fs';
import { encodeStoredSave } from '../src/persistence/compression.js';
import { serializeWorld } from '../src/persistence/save.js';
import { cellAt, createWorld, nearby } from '../src/world/world.js';
const cellAtW = (x, y) => cellAt(w, x, y);
import {
  CHAPTERS,
  beginCampaign,
  campaignObjectives,
  chapterDelivery,
  completeChapter,
  currentChapter,
  deliveryReady,
  placementPreview,
  stockHarbor,
} from '../src/progression/campaign.js';
import { addItem } from '../src/settlement/tools.js';
import { advanceWorld } from '../src/core/simulation.js';
import { collectGoods, tradeGoods, saleValue } from '../src/economy/production.js';
import { decide, decisionForChapter, choiceOf } from '../src/progression/council.js';
import { bestFormation, guardCapacity, holdingPlan, storeCapacity, trainGuards } from '../src/military/frontier.js';
import { CATALOG, CATALOG_ITEMS, isBuilt } from '../src/world/catalog.js';
import { WORKSHOPS } from '../src/economy/workshops.js';
import { HAVEN } from '../src/world/grid.js';
import { riverMarket } from '../src/world/river.js';

import { LORE, learnLore, loreStatus } from '../src/progression/lore.js';
import { TALES, answerTale, taleDue, taleShort } from '../src/progression/tales.js';

const args = process.argv.slice(2);
const MAX_DAYS = Number(args.find((a) => /^\d+$/.test(a)) ?? 1500);
const DIFF = args.find((a) => /^(gentle|steady|hard)$/.test(a)) ?? 'steady';
const QUIET = args.includes('--quiet');
// --open: every ten days in a chapter, what is still open and what is in the stores (to see why one takes long)
const OPEN = args.includes('--open');
// --snap=<dir>: writes a loadable save at the start of every chapter named in SNAP_AT (for looking at the late game).
const SNAP = args.find((a) => a.startsWith('--snap='))?.slice(7);
const SNAP_AT = (process.env.SNAP_AT ?? '2,4,7,12,18,25,34,48').split(',').map(Number);
async function snapshot(n) {
  if (!SNAP || !SNAP_AT.includes(n)) return;
  const packed = await encodeStoredSave(serializeWorld(w));
  writeFileSync(`${SNAP}/ch${String(n).padStart(2, '0')}.json`, JSON.stringify([{ savedAt: 1, day: day(), chapter: n, mode: w.story.mode, packed, islandId: w.islandId }]));
}

let seed = 7;
Math.random = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

const w = createWorld('campaign');
beginCampaign(w, DIFF);
const day = () => Math.floor(w.time + 1e-8) + 1;
const log = (...a) => QUIET || console.log(`D${day()}`, ...a);

// ---- placing things --------------------------------------------------------------------------------------------
const RING = [];
for (let r = 1; r <= 60; r++)
  for (let a = 0; a < Math.max(8, r * 6); a++) {
    const t = (a / Math.max(8, r * 6)) * Math.PI * 2;
    RING.push([Math.round(Math.cos(t) * r), Math.round(Math.sin(t) * r)]);
  }
const seen = new Set();
const ringCells = RING.filter(([x, y]) => (seen.has(`${x},${y}`) ? false : (seen.add(`${x},${y}`), true)));

function affordable(id) {
  const it = CATALOG[id];
  if (!it) return false;
  if (w.wallet.gold < (it.cost ?? 0)) return false;
  return Object.entries(it.materials ?? {}).every(([k, v]) => (w.wallet[k] ?? 0) >= v);
}
/** Places `id` on the best of the first good sites around `at` (the haven by default). */
function place(id, { at = HAVEN, want = 'rate', tries = 4000, where = () => true } = {}) {
  if (!affordable(id)) return false;
  if (want === 'near') {
    // the first site the game accepts (a plant's preview does not check everything addItem does)
    let tried = 0;
    for (const [dx, dy] of ringCells.slice(0, tries)) {
      const x = Math.floor(at.x + dx) + 0.5,
        y = Math.floor(at.y + dy) + 0.5;
      if (!where(x, y) || !placementPreview(w, id, x, y, 0).ok) continue;
      const r = addItem(w, id, x, y, 0);
      // a tree is watered when it is planted, as the second chapter teaches
      if (r.ok && CATALOG[id].tree && cellAtW(x, y)?.moisture < 0.45) addItem(w, 'water', x, y, 0);
      if (r.ok) return (log(`placed ${id} at ${x},${y}`), true);
      if (++tried > 600) break;
    }
    return false;
  }
  let best = null,
    found = 0;
  for (const [dx, dy] of ringCells.slice(0, tries)) {
    const x = Math.floor(at.x + dx) + 0.5,
      y = Math.floor(at.y + dy) + 0.5;
    if (!where(x, y)) continue;
    const p = placementPreview(w, id, x, y, 0);
    if (!p.ok) continue;
    const score = want === 'rate' ? (p.rate ?? 0) - Math.hypot(dx, dy) * 0.02 : -Math.hypot(dx, dy);
    if (!best || score > best.score) best = { x, y, score };
    if ((want !== 'rate' || (p.rate ?? 0) > 0) && ++found >= (want === 'rate' ? 25 : 1)) break;
  }
  if (!best) return false;
  const r = addItem(w, id, best.x, best.y, 0);
  if (r.ok) log(`placed ${id} at ${best.x},${best.y}`);
  return r.ok;
}
/** The same, looking further out when the near ground is taken (a third harbor found no water within 35 tiles). */
function placeFar(id) {
  if (place(id)) return true;
  if (!affordable(id)) return false;
  if (place(id, { tries: 1e5 })) return true;
  // the game's own "Clear & build": fell what stands on an otherwise good site
  for (const [dx, dy] of ringCells) {
    const x = Math.floor(HAVEN.x + dx) + 0.5, y = Math.floor(HAVEN.y + dy) + 0.5;
    if (/^Clear the plants first/.test(placementPreview(w, id, x, y, 0).reason ?? '') && addItem(w, 'erase', x, y, 0).ok && addItem(w, id, x, y, 0).ok) return (log(`cleared for ${id} at ${x},${y}`), true);
  }
  return false;
}
const count = (kind) => w.buildings.filter((b) => b.kind === kind).length;
const rising = (kind) => w.buildings.some((b) => b.kind === kind && !isBuilt(b));
function ensure(kind, n) {
  if (count(kind) >= n || rising(kind)) return;
  placeFar(kind);
}
/** Lays `n` tiles of a road kind in a cross out from the haven. */
function roads(kind, n) {
  let laid = 0;
  for (const [dx, dy] of [...ringCells.slice(0, 3000).filter(([x, y]) => x === 0 || y === 0 || Math.abs(x) === Math.abs(y)), ...ringCells.slice(0, 3000)]) {
    if (laid >= n || w.wallet.gold < CATALOG[kind].cost * 2) break;
    const x = Math.floor(HAVEN.x + dx) + 0.5,
      y = Math.floor(HAVEN.y + dy) + 0.5;
    if (placementPreview(w, kind, x, y, 0).ok && addItem(w, kind, x, y, 0).ok) laid++;
  }
  laid && log(`laid ${laid} ${kind}`);
}
const TREES = CATALOG_ITEMS.filter((i) => i.category === 'plants' && i.tree).map((i) => i.id);
const ORCHARD = ['apple', 'pear', 'plum', 'cherry_tree'];
const FLOWERS = ['flowers', 'lupine', 'bluebells', 'heather', 'clover'];
const ANIMALS = ['rabbit', 'deer', 'sheep', 'duck', 'bee', 'butterfly', 'fox', 'goose', 'cow', 'hedgehog'];
function plant(list, n, far = 6) {
  // (a crowded centre turns most taps away; the search goes further out)
  let done = 0;
  for (const id of list) {
    if (done >= n) break;
    if (place(id, { want: 'near', tries: 6000, where: (x, y) => Math.hypot(x - HAVEN.x, y - HAVEN.y) > far })) done++;
  }
}

// ---- the policy per goal metric ----------------------------------------------------------------------------------
let quarter = null;
let seenRaid = -1;
const SOLD = {};
const quarters = [];
const metricOf = (o) => (currentChapter(w).goals ?? []).find((g) => g.label === o.label)?.metric;
function act(o) {
  const m = metricOf(o) ?? '';
  const need = o.target - o.value;
  if (CATALOG[m] && (CATALOG[m].category === 'buildings' || CATALOG[m].category === 'landmarks')) {
    // a great work that asks for more than the stores hold needs a storehouse first (the game says so)
    for (const [k, n] of Object.entries(CATALOG[m].materials ?? {}))
      if (n > storeCapacity(w, k) && !rising('storehouse')) return place('storehouse');
    return ensure(m, o.target);
  }
  switch (m) {
    case 'roads': return roads('path', need);
    case 'paved': return roads('paved', need);
    case 'housing': case 'dryHomes': return ensure('cottage', count('cottage') + 1);
    case 'defense': return place('watchtower', { want: 'near' }) || place('palisade', { want: 'near' });
    case 'guards':
      if (guardCapacity(w) < o.target && !rising('guardhall')) place('guardhall', { want: 'near' });
      return trainGuards(w);
    case 'trees': case 'species': return plant(TREES.slice(m === 'species' ? o.value : 0), Math.min(4, need));
    case 'orchards': return plant(ORCHARD, Math.min(4, need));
    case 'flowers': return plant(FLOWERS, Math.min(4, need));
    case 'animals': case 'animalSpecies': case 'pollinators':
      return plant(m === 'pollinators' ? ['bee', 'butterfly'] : ANIMALS.slice(m === 'animalSpecies' ? o.value : 0), Math.min(3, need), 4);
    case 'freshwater': return plant(['pond'], 3, 5);
    case 'riverDocks': return ensure('fishery', count('fishery') + 1);
    case 'workshopKinds': {
      const kinds = Object.keys(WORKSHOPS).filter((k) => CATALOG[k] && !count(k));
      for (const k of kinds) if (place(k)) return;
      return;
    }
    case 'servedHomes': {
      // a new knot of homes: a hof, a well and a trading place on open ground, then longhouses around them
      if (!quarter) {
        for (const [dx, dy] of ringCells) {
          const x = Math.floor(HAVEN.x + dx) + 0.5, y = Math.floor(HAVEN.y + dy) + 0.5;
          if (Math.hypot(dx, dy) >= 12 && quarters.every((q) => Math.hypot(q.x - x, q.y - y) > 11) && placementPreview(w, 'chapel', x, y, 0).ok) {
            quarter = { x, y };
            quarters.push(quarter);
            break;
          }
        }
        if (!quarter) return;
      }
      for (const k of ['chapel', 'well', 'market'])
        if (!w.buildings.some((b) => b.kind === k && Math.hypot(b.x - quarter.x, b.y - quarter.y) < 4)) {
          if (!place(k, { at: quarter, want: 'near', where: (x, y) => Math.hypot(x - quarter.x, y - quarter.y) < 4 }) && affordable(k)) quarter = null;
          return;
        }
      if (!place('cottage', { at: quarter, want: 'near', where: (x, y) => Math.hypot(x - quarter.x, y - quarter.y) < 4.5 }) && affordable('cottage')) quarter = null;
      return;
    }
    case 'districts': return place(['farm', 'sawmill', 'quarry'][o.value % 3], { at: { x: HAVEN.x + 26 * o.value, y: HAVEN.y }, want: 'rate' });
    case 'steadyFood': case 'newFood': case 'foodReserve': case 'iceStores':
      return ensure('farm', count('farm') + 1);
    case 'newTimber': case 'timberReserve': return ensure('sawmill', count('sawmill') + 1);
    case 'newStone': case 'stoneReserve': return ensure('quarry', count('quarry') + 1);
    case 'trade': case 'localTrade': return sell(0.2);
    case 'clean': {
      const l = w.story.incident;
      if (!l) return;
      const dirty = nearby(w, l.x, l.y, 2.8).filter((c) => !(c.toxicity < 0.15 && c.radiation < 0.15 && c.oil < 0.05));
      for (const c of dirty.slice(0, 4)) addItem(w, 'cleanup', c.x + 0.5, c.y + 0.5, 0);
      return;
    }
    case 'decision': return council();
    default: return; // calmDays, events, raids, days, dryFloods: wait
  }
}
function council() {
  const d = decisionForChapter(w.story.chapter);
  if (d && !choiceOf(w, d.id)) decide(w, d.id, 'a') && log(`council: ${d.id} a`);
}
function owedNow() {
  const d = chapterDelivery(w),
    out = {};
  for (const k of ['gold', 'food', 'timber', 'stone']) out[k] = Math.max(0, (d[k] ?? 0) - (w.story.reserves[k] ?? 0));
  return out;
}
/** Sells what is above `keep` of each store (more of it in a river market), but nothing the chapter still owes. */
function sell(keep = 0.6) {
  const owed = owedNow();
  for (const g of ['food', 'timber', 'stone']) {
    if (owed[g] > 0) continue;
    const cap = storeCapacity(w, g) ?? 1e9,
      mk = riverMarket(w, g),
      floor = Math.max(150, cap * (mk > 1 ? keep * 0.6 : keep)),
      n = Math.floor(w.wallet[g] - floor);
    if (n >= 20 && saleValue(w, g, n) > 0) { SOLD[g] = (SOLD[g] ?? 0) + saleValue(w, g, n); SOLD[g + '_n'] = (SOLD[g + '_n'] ?? 0) + n; tradeGoods(w, g, n); }
  }
}
const placeNear = (id, t) => !rising(id) && place(id, { at: { x: t.tx, y: t.ty }, want: 'near', tries: 260 });
function defend() {
  const t = w.frontier.pending;
  if (t?.kind === 'raid') {
    const h = holdingPlan(w, t);
    if (OPEN && t.id !== seenRaid) (seenRaid = t.id), console.log(`D${day()} ch ${w.story.chapter + 1} raid ${t.id}: strength ${t.strength} due ${t.dueDay}, jarl ${w.frontier.rival?.strength}, guards ${w.frontier.garrison}, plan ${JSON.stringify(h)}, best ${bestFormation(w, t)}, towers near ${w.buildings.filter((b) => ['watchtower', 'beacon'].includes(b.kind) && Math.hypot(b.x - t.tx, b.y - t.ty) <= 7).length}, gates ${w.buildings.filter((b) => b.kind === 'palisade' && Math.hypot(b.x - t.tx, b.y - t.ty) <= 5).length}, morale ${Math.round(w.frontier.morale)}, lore ${(w.story.lore ?? []).length}, silver ${Math.round(w.wallet.gold)}, last: ${w.frontier.lastReport?.title}`);
    if (h && h.guards > w.frontier.garrison) {
      if (guardCapacity(w) < h.guards && !rising('guardhall')) place('guardhall', { want: 'near' });
      trainGuards(w);
    }
    // "No number of guards alone would hold them: add a watchtower or a palisade gate beside the stores."
    if (!h && t.tx != null) placeNear('watchtower', t) || placeNear('palisade', t);
    const b = bestFormation(w, t) ?? h?.formation;
    if (b) w.frontier.formation = b;
  }
  const b = w.frontier.battle;
  if (b && b.hornAt == null && b.raiders.some((u) => u.hit != null)) w.frontier.horn = true; // at the first blow
}

// ---- the run -----------------------------------------------------------------------------------------------------
const report = [];
const tales = [];
let enteredAt = 0,
  chapter = -1,
  stuck = false;
while (day() < MAX_DAYS && w.story.chapter < CHAPTERS.length && !stuck) {
  if (w.story.chapter !== chapter) {
    chapter = w.story.chapter;
    enteredAt = day();
    log(`== chapter ${chapter + 1}: ${currentChapter(w).title}`);
    await snapshot(chapter + 1);
  }
  w.autoCollect || collectGoods(w, true);
  defend();
  // deliver what there is, every day (the journal's "Deliver available supplies")
  const owed = owedNow();
  if (Object.values(owed).some((v) => v > 0) && Object.entries(owed).some(([k, v]) => v > 0 && w.wallet[k] >= 1)) stockHarbor(w);
  for (const [k, v] of Object.entries(owed)) if (v > storeCapacity(w, k) && !rising('storehouse')) place('storehouse');
  const objs = campaignObjectives(w);
  if (objs.every((o) => o.done) && completeChapter(w)) {
    report.push({ chapter: chapter + 1, title: CHAPTERS[chapter].title, days: day() - enteredAt, day: day() });
    continue;
  }
  if (w.story.chapter === 0) ensure('farm', 1);
  if (w.story.chapter === 1) ensure('sawmill', 1);
  if (w.story.chapter === 2) (ensure('cottage', 3), ensure('market', 1), ensure('quarry', 1));
  // crafts, once there is silver to spare: the ones the watch needs first
  if (w.wallet.gold > 2500) for (const l of [...LORE].sort((a, b) => ['bows', 'shieldwall', 'ditch'].includes(b.id) - ['bows', 'shieldwall', 'ditch'].includes(a.id))) if (loreStatus(w, l.id).ok) { learnLore(w, l.id); break; }
  // v20: the village tales, answered as they come (the first answer, or the second when the first is too dear)
  w.story.told = w.story.chapter + 1;
  const tale = taleDue(w);
  if (tale && answerTale(w, tale.id, taleShort(w, tale, 'a') ? 'b' : 'a')) tales.push(`${tale.id} D${day()} ch${chapter + 1}`);
  for (const o of objs) if (!o.done) act(o);
  // keep the village fed and paid
  if (w.wallet.food < 60) ensure('farm', count('farm') + 1);
  sell(0.75);
  if (OPEN && day() > enteredAt && (day() - enteredAt) % 10 === 0)
    console.log(`D${day()} ch ${chapter + 1}: ${objs.filter((o) => !o.done).map((o) => `${o.label} ${o.value}/${o.target}`).join(' | ')} [${Object.values(w.wallet).map(Math.round).join(' ')}] ${w.frontier.pending?.kind ?? "-"} sold ${JSON.stringify(SOLD)}`);
  if (day() - enteredAt > 120) {
    stuck = true;
    // why the buildings it still needs cannot be placed: the commonest reasons on the ground around the haven
    for (const o of objs.filter((x) => !x.done && CATALOG[metricOf(x)]?.cost)) {
      const id = metricOf(o), why = {};
      for (const [dx, dy] of ringCells) {
        const p = placementPreview(w, id, Math.floor(HAVEN.x + dx) + 0.5, Math.floor(HAVEN.y + dy) + 0.5, 0);
        const k = p.ok ? `ok (rate ${p.rate})` : p.reason;
        why[k] = (why[k] ?? 0) + 1;
      }
      console.log(id, 'rising:', rising(id), JSON.stringify(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 7)));
    }
    report.push({ chapter: chapter + 1, title: currentChapter(w).title, stuck: objs.filter((o) => !o.done).map((o) => `${o.label} ${o.value}/${o.target}`) });
  }
  advanceWorld(w, 1);
}
console.log(JSON.stringify({ difficulty: DIFF, day: day(), chapter: w.story.chapter + 1, of: CHAPTERS.length, raids: w.frontier.raidsRepelled, wallet: Object.fromEntries(Object.entries(w.wallet).map(([k, v]) => [k, Math.round(v)])), buildings: w.buildings.length }));
for (const r of report) console.log(r.stuck ? `STUCK ch ${r.chapter} ${r.title}: ${r.stuck.join(' | ')}` : `ch ${String(r.chapter).padStart(2)} ${r.title.padEnd(34)} ${String(r.days).padStart(3)} days (to Day ${r.day})`);
console.log(`tales ${tales.length} of ${TALES.length}: ${tales.join(', ')}`);

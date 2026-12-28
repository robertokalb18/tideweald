// v20: the landing camp and what the story leaves on the map. Thora's ship, the Gannet, hauled up on the bank, the tents of the first
// night, the carved roof beam on its trestles, and Old Hild with her lamp. Everything here is read from the story, so
// nothing is saved: the tents go as homes rise, the beam waits until the Thing hall is built and takes it, the ship
// lies on the bank until there is a harbor for her, and Hild's place by the river outlives her.
import { HAVEN } from '../world/grid.js';
import { BUILDING_SIZES, GRID_W, isBuilt } from '../world/catalog.js';

export const CAMP = { SHIP: 0, TENT_RED: 1, TENT_BLUE: 2, FIRE: 3, BEAM: 4, STORES: 5, HILD: 6, MENDER: 7, THORA: 8, UNA: 9, WAYFARER: 10, DRIFT: 11 };
const at = (dx, dy) => ({ x: HAVEN.x + dx, y: HAVEN.y + dy });
const roomAt = (w, p, more) => !w.buildings.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < (BUILDING_SIZES[b.kind]?.radius ?? 1.2) + more);
const SEAT = at(1.5, 1.7),
  seats = new WeakMap();
/** Hild's seat: on the west bank, looking down the river. When the village is built over it, she (and later her lamp)
 * moves to the nearest open spot at the water's edge. */
export function hildSeat(w) {
  const key = `${w.buildings.length}|${w.placements}`,
    old = seats.get(w);
  if (old?.key === key) return old.p;
  const wet = (x, y) => w.cells[y * GRID_W + x]?.pond;
  let p = SEAT;
  if (!roomAt(w, SEAT, 0.5) && w.cells?.length) {
    let best = 1e9;
    for (let y = Math.floor(HAVEN.y) - 16; y <= HAVEN.y + 16; y++)
      for (let x = Math.floor(HAVEN.x) - 16; x <= HAVEN.x + 16; x++) {
        const c = w.cells[y * GRID_W + x],
          d = Math.hypot(x + 0.5 - SEAT.x, y + 0.5 - SEAT.y);
        if (d >= best || !c?.land || c.pond || c.rock) continue;
        if (!(wet(x + 1, y) || wet(x - 1, y) || wet(x, y + 1) || wet(x, y - 1))) continue;
        if (roomAt(w, { x: x + 0.5, y: y + 0.5 }, 0.5)) (best = d), (p = { x: x + 0.5, y: y + 0.5 });
      }
  }
  seats.set(w, { key, p });
  return p;
}
export const HILD_DIES = 23; // chapter 24 (story.chapter counts from 0): she dies as it opens

const BEAM_SPOTS = [at(0.6, 2.9), at(-2.5, 3.4), at(3.2, 4.6), at(-5, 4), at(0, 6.5), at(-7, 0), at(5.5, 6.5), at(-4, 8)];
const cache = new WeakMap();
/** What stands in the camp now: [{ id, spr, x, y, s (px at 100% zoom), flip }]. */
export function campThings(w) {
  if (w.story?.mode !== 'campaign' || !w.cells?.length) return [];
  const homes = w.buildings.reduce((n, b) => n + (b.kind === 'cottage' && isBuilt(b) ? 1 : 0), 0),
    has = (k) => w.buildings.some((b) => b.kind === k && isBuilt(b)),
    key = `${w.placements}|${w.buildings.length}|${homes}|${w.story.chapter}|${w.story.settled}|${w.buildings.filter(isBuilt).length}`,
    old = cache.get(w);
  if (old?.key === key) return old.list;
  const ch = w.story.chapter,
    list = [],
    add = (id, spr, p, s, flip = 1) => list.push({ id, spr, ...p, s, flip });
  // the ship, until a harbor launches her
  if (!has('harbor')) add('ship', CAMP.SHIP, at(0.7, -3.7), 128);
  if (!w.story.settled) {
    if (homes < 3) add('tent1', CAMP.TENT_RED, at(-3.6, -1.6), 78);
    if (homes < 2) add('tent2', CAMP.TENT_BLUE, at(-3.9, 1.7), 78, -1);
    if (homes < 1) add('tent3', CAMP.TENT_BLUE, at(-2.2, -4.6), 74);
    if (homes < 3) {
      add('fire', CAMP.FIRE, at(-1.4, 0.2), 50);
      add('mender', CAMP.MENDER, at(-2.5, 0.8), 33);
      add('thora', CAMP.THORA, at(-0.4, -0.9), 36);
      add('una', CAMP.UNA, at(-0.9, 1.4), 28);
    }
    add('stores', CAMP.STORES, at(-1.7, -2.2), 46);
  } else if (ch < 8 && !has('harbor')) add('wayfarer', CAMP.WAYFARER, at(4.9, -1.9), 112);
  const clear = (p) => roomAt(w, p, 0.9);
  // the beam, until the Thing hall takes it (chapter 20): carried to another spot when the ground is wanted
  if (!has('guildhall')) add('beam', CAMP.BEAM, BEAM_SPOTS.find(clear) ?? BEAM_SPOTS[0], 62);
  if (ch < HILD_DIES) add('hild', CAMP.HILD, hildSeat(w), 34);
  // whatever a building has been raised on is gone
  const free = list.filter((t) => t.id === 'wayfarer' || t.id === 'hild' || clear(t));
  cache.set(w, { key, list: free });
  return free;
}
/** Fires and lamps of the camp, for the light after dark: [{ x, y, r (glow, px) }]. */
export function campFires(w) {
  const out = [];
  for (const t of campThings(w)) {
    if (t.id === 'fire') out.push({ x: t.x, y: t.y, r: 128 });
    if (t.id === 'hild') out.push({ x: t.x, y: t.y, r: 44 });
  }
  // after Hild, her lamp is kept burning on the bank
  if (w.story?.mode === 'campaign' && w.story.chapter >= HILD_DIES) out.push({ ...hildSeat(w), r: 60 });
  return out;
}
/** Whether her memorial stone stands on the bank. */
export const hildStone = (w) => w.story?.mode === 'campaign' && w.story.chapter >= HILD_DIES;

/** Draws one thing of the camp at (x, y) in map px. `now` is 0 when motion is reduced. */
export function drawCampThing(e, img, t, x, y, now) {
  const w = t.s,
    bob = t.id === 'una' && now ? Math.abs(Math.sin(now * 0.004)) * 2.4 : t.id === 'wayfarer' && now ? Math.sin(now * 0.0016) * 1.1 : 0;
  e.save();
  e.translate(x, y - bob);
  t.flip < 0 && e.scale(-1, 1);
  // cells are 320 px square with the ground at about 5/6 of the height
  e.drawImage(img, (t.spr % 4) * 320, Math.floor(t.spr / 4) * 320, 320, 320, -w / 2, -w * 0.8, w, w);
  e.restore();
  if (t.id === 'fire') {
    for (let k = 0; k < 4; k++) {
      const c = now ? (now * 0.0011 + k * 0.27) % 1 : 0.35 + k * 0.1,
        fx = x + Math.sin(k * 2.4 + c * 5) * 3.4;
      e.fillStyle = `rgba(${246},${128 + k * 26},${46 + k * 10},${(1 - c) * 0.9})`;
      e.beginPath();
      e.ellipse(fx, y - 4 - c * 13, 4.2 * (1 - c) + 0.8, 7 * (1 - c) + 1.4, 0, 0, Math.PI * 2);
      e.fill();
    }
    for (let k = 0; k < 3; k++) {
      const c = now ? (now * 1.5e-4 + k / 3) % 1 : k / 3;
      e.globalAlpha = (1 - c) * 0.34;
      e.fillStyle = '#8a8378';
      e.beginPath();
      e.arc(x + 3 + c * 16 + Math.sin(c * 6) * 2, y - 40 - c * 40, 3 + c * 8, 0, Math.PI * 2);
      e.fill();
    }
    e.globalAlpha = 1;
  }
}

// Recovered from the Tideweald v16.11 build. Module: render/scene
import { production } from '../economy/production.js';
import { buildingResource, placementPreview } from '../progression/campaign.js';
import { PALETTES, cartouche, compassRose, drawSerpent, drawShip, drawWhale } from './chart.js';
import { tw11Ambient, tw11DrawAmbient, tw11DrawDecor, tw11Kraken, tw11Maelstrom } from './folio.js';
import { villageWalkers } from './roads-villagers.js';
import { SPRITE_BANDS } from './sprite-bands.js';
import { CAMP_SIZE, LONGSHIP, ANIMAL_SIZES } from './scale.js';
import { plantLook, spriteCacheInfo, spriteRect } from './sprites.js';
import { artStyle } from './tile-cache.js';
import {
  TILE_H,
  TILE_W,
  buildingSprite,
  cellRange,
  diamond,
  drawBridge,
  drawBuildingStatic,
  drawFeature,
  drawObject,
  drawPlant,
  i2,
  isWaterCell,
  isWet,
  progressBar,
  project,
  ready,
  refreshField,
  scene,
  shoreOf,
  shown,
  sprite,
  staticsFor,
} from './world-draw.js';
import { isBridge } from '../settlement/bridge-catalog.js';
import { bridgeAt, bridgePlan, bridgeTiles } from '../settlement/bridges.js';
import { animalPose, militaryActors, raidLocation } from '../world/actors.js';
import { stepProgress } from '../core/step-clock.js';
import { SITE_KINDS, exploredMap } from '../world/fog.js';
import { riverActive, riverAmounts, riverMask } from '../world/river.js';
import { BUILDING_SIZES, CATALOG, GRID_H, GRID_W, Ia, clamp, isBuildingItem, isBuilt } from '../world/catalog.js';
import { lightAt, stage } from '../world/light.js';
import { campFires, campThings, drawCampThing, hildSeat, hildStone } from './camp.js';
import { seasonAt } from '../world/seasons.js';
import { cellAt } from '../world/world.js';

function drawStatic(e, t, a, n) {
  a.kind === 'decor'
    ? tw11DrawDecor(e, t, a.value, n)
    : a.kind === 'plant'
      ? drawPlant(e, a.value, t.images, t.world, n, t.season, t.wet, a)
      : a.kind === 'building'
        ? drawBuildingStatic(e, a.value, t.images, t.world, n, t.pal, a.yard, t.season, a.tier, a.craft, a.foot)
        : a.kind === 'feature'
          ? drawFeature(e, a.value, t.images, n)
          : drawObject(e, a.value);
}
var spriteBands = SPRITE_BANDS;
spriteBands.folio = [
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [
    [0.036, 0.275, 0.344],
    [0.071, 0.248, 0.427],
    [0.107, 0.229, 0.459],
    [0.143, 0.211, 0.472],
    [0.179, 0.193, 0.528],
    [0.214, 0.17, 0.606],
    [0.25, 0.151, 0.615],
    [0.286, 0.133, 0.661],
    [0.321, 0.115, 0.706],
    [0.357, 0.115, 0.752],
    [0.393, 0.147, 0.798],
    [0.429, 0.147, 0.853],
    [0.464, 0.11, 0.885],
    [0.5, 0.064, 0.885],
    [0.536, 0.018, 0.844],
    [0.571, 0.028, 0.858],
    [0.607, 0.083, 0.913],
    [0.643, 0.128, 0.959],
    [0.679, 0.174, 0.982],
    [0.714, 0.22, 0.936],
    [0.75, 0.266, 0.94],
    [0.786, 0.312, 0.94],
    [0.821, 0.367, 0.945],
    [0.857, 0.413, 0.743],
    [0.893, 0.459, 0.697],
    [0.929, 0.505, 0.651],
    [0.964, 0.55, 0.606],
  ],
  [
    [0.036, 0.234, 0.276],
    [0.071, 0.215, 0.322],
    [0.107, 0.201, 0.369],
    [0.143, 0.187, 0.416],
    [0.179, 0.173, 0.463],
    [0.214, 0.159, 0.509],
    [0.25, 0.14, 0.556],
    [0.286, 0.126, 0.603],
    [0.321, 0.112, 0.65],
    [0.357, 0.098, 0.696],
    [0.393, 0.136, 0.743],
    [0.429, 0.117, 0.785],
    [0.464, 0.07, 0.832],
    [0.5, 0.023, 0.874],
    [0.536, 0.023, 0.897],
    [0.571, 0.07, 0.893],
    [0.607, 0.117, 0.888],
    [0.643, 0.164, 0.935],
    [0.679, 0.21, 0.981],
    [0.714, 0.257, 0.963],
    [0.75, 0.304, 0.916],
    [0.786, 0.35, 0.869],
    [0.821, 0.397, 0.822],
    [0.857, 0.444, 0.776],
    [0.893, 0.491, 0.762],
    [0.929, 0.537, 0.799],
    [0.964, 0.584, 0.636],
  ],
  [
    [0.036, 0.222, 0.242],
    [0.071, 0.247, 0.268],
    [0.107, 0.273, 0.325],
    [0.143, 0.263, 0.433],
    [0.179, 0.242, 0.51],
    [0.214, 0.216, 0.572],
    [0.25, 0.191, 0.634],
    [0.286, 0.17, 0.778],
    [0.321, 0.144, 0.758],
    [0.357, 0.124, 0.809],
    [0.393, 0.139, 0.871],
    [0.429, 0.17, 0.881],
    [0.464, 0.17, 0.825],
    [0.5, 0.17, 0.825],
    [0.536, 0.17, 0.825],
    [0.571, 0.18, 0.825],
    [0.607, 0.129, 0.814],
    [0.643, 0.067, 0.876],
    [0.679, 0.015, 0.928],
    [0.714, 0.052, 0.985],
    [0.75, 0.113, 0.938],
    [0.786, 0.175, 0.876],
    [0.821, 0.201, 0.814],
    [0.857, 0.299, 0.753],
    [0.893, 0.361, 0.691],
    [0.929, 0.423, 0.629],
    [0.964, 0.485, 0.567],
  ],
  [
    [0.036, 0.294, 0.353],
    [0.071, 0.275, 0.372],
    [0.107, 0.261, 0.372],
    [0.143, 0.243, 0.394],
    [0.179, 0.225, 0.459],
    [0.214, 0.206, 0.505],
    [0.25, 0.188, 0.56],
    [0.286, 0.17, 0.702],
    [0.321, 0.151, 0.748],
    [0.357, 0.138, 0.748],
    [0.393, 0.119, 0.761],
    [0.429, 0.156, 0.807],
    [0.464, 0.165, 0.862],
    [0.5, 0.124, 0.881],
    [0.536, 0.078, 0.876],
    [0.571, 0.023, 0.844],
    [0.607, 0.028, 0.89],
    [0.643, 0.083, 0.945],
    [0.679, 0.128, 0.986],
    [0.714, 0.183, 0.945],
    [0.75, 0.229, 0.899],
    [0.786, 0.284, 0.844],
    [0.821, 0.33, 0.95],
    [0.857, 0.234, 0.986],
    [0.893, 0.229, 0.794],
    [0.929, 0.486, 0.647],
    [0.964, 0.532, 0.601],
  ],
];
function bands(e, t, a, n) {
  let r = spriteBands[t]?.[a];
  if (!r?.length) return !1;
  for (let o = 0; o < r.length; o++) {
    let [l, s, c] = r[o],
      u = o ? (r[o - 1][0] + l) / 2 : Math.max(0, l - 0.02),
      d = o < r.length - 1 ? (r[o + 1][0] + l) / 2 : Math.min(1, l + 0.02),
      m = n(s, u),
      h = n(c, d);
    e.push(Math.min(m.x, h.x), Math.min(m.y, h.y), Math.max(m.x, h.x), Math.max(m.y, h.y));
  }
  return !0;
}
function silhouette(e, t) {
  if (t.poly !== void 0) return t.poly;
  if (t.kind === 'decor') return (t.poly = null);
  let a = e.world,
    n = [],
    r = !1;
  if (t.kind === 'plant') {
    let o = shown(t.value),
      l = plantLook(o),
      s = project(o.x, o.y);
    s.y -= cellAt(a, o.x, o.y)?.elevation ?? 0;
    let c = spriteRect(l.atlas, l.index),
      u = 168 / Math.max(c.w, c.h),
      d = c.w * u,
      m = c.h * u,
      h = l.size / 168,
      p = h * l.wide;
    r = bands(n, l.atlas, l.index, (g, v) => ({
      x: s.x - 96 * p + (96 + l.flip * (-d / 2 + g * d)) * p,
      y: s.y - 178 * h + (178 - m * 0.94 + v * m) * h,
    }));
  } else if (t.kind === 'building') {
    let o = t.value,
      l = project(o.x, o.y);
    l.y -= cellAt(a, o.x, o.y)?.elevation ?? 0;
    let s = BUILDING_SIZES[o.kind]?.size ?? 132,
      c = buildingSprite(o),
      u = s,
      d = o.orientation ? -1 : 1,
      m = spriteRect(c.atlas, c.index),
      h = u / Math.max(m.w, m.h),
      p = m.w * h,
      g = m.h * h,
      v = l.y + s * 0.15;
    r = bands(n, c.atlas, c.index, (M, w) => ({ x: l.x + d * (-p / 2 + M * p), y: v - g * 0.94 + w * g }));
  } else if (t.kind === 'feature') {
    let o = t.value,
      l = project(o.x, o.y),
      s = o.kind === 'snowpeak' ? 7 : 6,
      c = spriteRect('settlement', s),
      u = 230 / Math.max(c.w, c.h),
      d = c.w * u,
      m = c.h * u;
    r = bands(n, 'settlement', s, (h, p) => ({ x: l.x - d / 2 + h * d, y: l.y + 30 - m * 0.94 + p * m }));
  } else {
    let o = t.value,
      l = project(o.x, o.y);
    (n.push(l.x - 10, l.y - 24, l.x + 10, l.y), (r = !0));
  }
  return ((t.poly = r ? new Float32Array(n) : null), t.poly);
}
var V8 = new WeakMap();
function drawAnimal(e, t, a, n, r, o, l) {
  let s = CATALOG[t.kind],
    c = s?.atlas === 'fauna' ? 'fauna' : 'animals',
    u = a[c],
    d = project(r.x, r.y),
    m = t.kind === 'butterfly' || t.kind === 'bee',
    h = o === PALETTES.carta,
    p = ANIMAL_SIZES[t.kind] ?? 14,
    g = n * 0.006 + t.id;
  if (t.kind === 'fish') {
    let w = project(t.tx, t.ty),
      y =
        Math.hypot(w.x - d.x, w.y - d.y) > 0.5
          ? Math.atan2((w.y - d.y) / 0.62, w.x - d.x)
          : t.direction > 0
            ? 0.68
            : Math.PI - 0.68,
      k = V8.get(t) ?? y,
      x = Math.atan2(Math.sin(y - k), Math.cos(y - k));
    ((k += Math.max(-0.08, Math.min(0.08, x))),
      V8.set(t, k),
      e.save(),
      e.translate(d.x, d.y),
      e.scale(1, 0.62),
      e.rotate(k + Math.PI / 2 + Math.sin(g * 1.7) * 0.12),
      ready(a.folio)
        ? sprite(
            e,
            a.folio,
            29 + (t.id % 4),
            0,
            p * 0.55,
            p * 1.15,
            0.66,
            1,
            'folio',
            0,
            'brightness(.62) saturate(.85)',
          )
        : sprite(
            e,
            u,
            CATALOG.fish?.sprite ?? 5,
            0,
            p * 0.47,
            p,
            0.62,
            1,
            'animals',
            0,
            'brightness(.58) saturate(.8)',
          ),
      e.restore(),
      (e.fillStyle = h ? 'rgba(118,160,160,.22)' : 'rgba(70,150,170,.2)'),
      e.beginPath(),
      e.ellipse(d.x, d.y, p * 0.42, p * 0.22, 0, 0, Math.PI * 2),
      e.fill(),
      (e.strokeStyle = h ? 'rgba(250,244,222,.45)' : 'rgba(225,252,248,.45)'),
      (e.lineWidth = 0.6),
      e.beginPath(),
      e.ellipse(d.x + Math.sin(g * 0.5) * 1.5, d.y - 1, p * 0.32, p * 0.1, 0, 3.6, 5.6),
      e.stroke());
    return;
  }
  ((e.fillStyle = 'rgba(42,50,40,.16)'),
    e.beginPath(),
    e.ellipse(d.x, d.y + 2, p * 0.3, p * 0.09, 0, 0, Math.PI * 2),
    e.fill());
  let v = Math.hypot(t.tx - t.x, t.ty - t.y) > 0.2,
    M = m
      ? Math.sin(g) * 2.3
      : t.kind === 'duck' || t.kind === 'goose'
        ? Math.sin(g * 0.45) * 0.25
        : v
          ? t.kind === 'rabbit'
            ? Math.max(0, Math.sin(g)) * 1.6
            : Math.abs(Math.sin(g)) * 0.45
          : 0;
  (sprite(
    e,
    u,
    s?.sprite ?? 0,
    d.x,
    d.y - M - (m ? 24 : 0),
    p,
    1,
    t.direction,
    c,
    0,
    t.health < 0.45 ? 'saturate(.3) brightness(.92)' : 'none',
  ),
    (t.kind === 'duck' || t.kind === 'goose' || t.kind === 'otter') &&
      isWaterCell(l, t.x, t.y) &&
      ((e.strokeStyle = h ? 'rgba(43,60,58,.4)' : 'rgba(215,252,245,.35)'),
      (e.lineWidth = 0.65),
      e.beginPath(),
      e.ellipse(d.x, d.y + 2, 8 + Math.sin(n * 0.002 + t.id), 2.2, 0, 0.2, 2.5),
      e.stroke()));
}
function drawWalker(e, t, a, n) {
  let r = project(t.x, t.y);
  r.y -= bridgeAt(n, t.x, t.y)?.buildProgress === 1 ? 7 : (cellAt(n, t.x, t.y)?.elevation ?? 0);
  let o = t.dx + t.dy < 0,
    l = t.dx - t.dy < 0 ? -1 : 1,
    s = (t.id % 2) * 2 + (o ? 1 : 0),
    c = t.walking ? Math.floor(t.phase) % 4 : 1,
    u = t.walking ? Math.sin((t.phase * Math.PI) / 2) : 0;
  ((e.fillStyle = 'rgba(20,36,28,.18)'),
    e.beginPath(),
    e.ellipse(r.x, r.y + 1, 5.7, 2.1, 0, 0, Math.PI * 2),
    e.fill(),
    ready(a.villagers)
      ? (e.save(),
        e.translate(r.x, r.y - Math.abs(u) * 0.65),
        e.rotate(u * 0.018),
        sprite(e, a.villagers, s * 4 + c, 0, 0, 24, 1, l, 'villagers'),
        e.restore())
      : sprite(e, a.characters, t.id % 2 ? 4 : 5, r.x, r.y - Math.abs(u), 24, 1, l, 'characters'));
}
// Milestone 2: the raiders' route from the beach to the stores, a ring on their target, and the
// towers' arrows in flight. Drawn each frame over the terrain, so not part of any tile cache.
function drawRaidRoute(e, t, a, n, r, o, q = 1) {
  let l = a.route;
  if (!l?.length) return;
  let f = 1 / Math.max(0.35, Math.min(1.5, q)); // keep strokes readable when zoomed out
  (e.save(),
    e.setLineDash([4 * f, 6 * f]),
    (e.lineDashOffset = r ? 0 : -n * 0.006 * f),
    (e.lineWidth = (o ? 3 : 2.2) * f),
    (e.strokeStyle = 'rgba(176,58,40,.8)'),
    e.beginPath());
  for (let c = 0; c < l.length; c += 2) {
    let u = project(l[c] + 0.5, l[c + 1] + 0.5);
    c ? e.lineTo(u.x, u.y) : e.moveTo(u.x, u.y);
  }
  (e.stroke(), e.setLineDash([]));
  let s = project(a.target.x, a.target.y);
  ((e.lineWidth = 2.2 * f),
    e.beginPath(),
    e.ellipse(s.x, s.y, 76, 38, 0, 0, Math.PI * 2),
    e.stroke(),
    (e.fillStyle = 'rgba(176,58,40,.92)'),
    (e.font = `600 ${Math.round(10 * f)}px system-ui, sans-serif`),
    (e.textAlign = 'center'),
    e.fillText(a.battle ? 'RAIDERS ASHORE' : 'RAID TARGET', s.x, s.y + 38 + 12 * f));
  let c = a.battle?.shots;
  if (c?.length && !r) {
    let u = stepProgress(t);
    ((e.strokeStyle = 'rgba(40,30,24,.85)'), (e.lineWidth = 1.2));
    for (let [d, m, h, p] of c) {
      let g = project(d, m),
        v = project(h, p),
        M = Math.min(1, u * 1.6),
        w = g.x + (v.x - g.x) * M,
        y = g.y - 34 + (v.y - 10 - (g.y - 34)) * M - Math.sin(M * Math.PI) * 18,
        k = Math.atan2(v.y - 10 - (g.y - 34), v.x - g.x);
      M < 1 && (e.beginPath(), e.moveTo(w - Math.cos(k) * 6, y - Math.sin(k) * 6), e.lineTo(w, y), e.stroke());
    }
  }
  e.restore();
}
function drawMilitary(e, t, a, n, r, o) {
  let l = project(t.x, t.y);
  if (t.down) {
    // The fallen lie where they fell until the fight ends.
    ((l.y -= cellAt(n, t.x, t.y)?.elevation ?? 0), e.save(), (e.globalAlpha = 0.5), e.translate(l.x, l.y));
    (e.rotate(t.enemy ? 1.35 : -1.35),
      ready(a.units)
        ? sprite(e, a.units, (t.enemy ? 2 : 0) * 4, 0, 0, 22, 1, 1, 'units')
        : sprite(e, a.norse, 6 + (t.id % 2), 0, 0, 22, 1, 1, 'norse'),
      e.restore());
    return;
  }
  ((l.y -= bridgeAt(n, t.x, t.y)?.buildProgress === 1 ? 7 : (cellAt(n, t.x, t.y)?.elevation ?? 0)),
    (e.fillStyle = t.enemy ? r.enemy : r.friendly),
    (e.strokeStyle = t.enemy ? r.enemy : r.friendly),
    (e.lineWidth = 1.4),
    t.enemy
      ? (e.beginPath(),
        e.moveTo(l.x - 5.5, l.y + 3),
        e.lineTo(l.x + 5.5, l.y + 3),
        e.lineTo(l.x, l.y - 1.5),
        e.closePath(),
        e.fill(),
        o &&
          (e.beginPath(),
          e.moveTo(l.x, l.y - 30),
          e.lineTo(l.x, l.y - 38),
          e.lineTo(l.x + 7, l.y - 35),
          e.closePath(),
          e.fill()))
      : (e.beginPath(),
        e.ellipse(l.x, l.y + 1, 5.5, 2.2, 0, 0, Math.PI * 2),
        e.stroke(),
        o && (e.beginPath(), e.arc(l.x, l.y - 33, 3, 0, Math.PI * 2), e.fill())));
  let s = (t.enemy ? 2 : 0) + (t.dx + t.dy < 0 ? 1 : 0),
    c = t.walking ? Math.floor(t.phase) % 4 : 0,
    u = t.walking ? Math.sin((t.phase * Math.PI) / 2) : 0;
  // Milestone 3: in melee a soldier lunges toward his foe and back, leaning into the blow.
  let f = t.fighting ? Math.max(0, Math.sin(t.phase * 1.7)) : 0,
    q = Math.hypot(t.dx, t.dy) || 1,
    W = project(t.dx / q, t.dy / q),
    Z = project(0, 0),
    lx = ((W.x - Z.x) / 32) * f * 4,
    ly = ((W.y - Z.y) / 16) * f * 2;
  (e.save(),
    e.translate(l.x + lx, l.y + ly - Math.abs(u) * 0.55),
    e.rotate(u * 0.018 + (t.fighting ? f * 0.12 * (t.dx - t.dy < 0 ? -1 : 1) : 0)),
    ready(a.units)
      ? sprite(e, a.units, s * 4 + c, 0, 0, 26, 1, t.dx - t.dy < 0 ? -1 : 1, 'units')
      : sprite(e, a.norse, 6 + (t.id % 2), 0, 0, 26, 1, 1, 'norse'),
    e.restore(),
    // v19.5: a shield in front of each guard in a shield line; a sack on the back of a raider who carries plunder;
    // a flash where a blow lands (fifth review: the fight was not fun to watch).
    !t.enemy && t.form === 'line' &&
      ((e.fillStyle = r.friendly),
      (e.strokeStyle = 'rgba(30,24,18,.8)'),
      (e.lineWidth = 1.2),
      e.beginPath(),
      e.ellipse(l.x + (t.dx - t.dy < 0 ? -6 : 6), l.y - 12, 4.2, 5.6, 0, 0, Math.PI * 2),
      e.fill(),
      e.stroke(),
      (e.fillStyle = 'rgba(255,240,210,.9)'),
      e.beginPath(),
      e.arc(l.x + (t.dx - t.dy < 0 ? -6 : 6), l.y - 12, 1.3, 0, Math.PI * 2),
      e.fill()),
    t.enemy && t.loot > 0.02 &&
      ((e.fillStyle = '#8a6a3c'),
      (e.strokeStyle = 'rgba(40,28,16,.85)'),
      (e.lineWidth = 1),
      e.beginPath(),
      e.ellipse(l.x + (t.dx - t.dy < 0 ? 5 : -5), l.y - 19, 3.2 + Math.min(3, t.loot * 8), 3 + Math.min(2.5, t.loot * 6), 0, 0, Math.PI * 2),
      e.fill(),
      e.stroke()),
    // v19.7: the horn: a gold ring round each guard who heard it.
    t.horn &&
      (e.save(),
      (e.strokeStyle = 'rgba(240,178,58,.9)'),
      (e.lineWidth = 2),
      e.beginPath(),
      e.ellipse(l.x, l.y - 2, 9 + Math.sin(t.phase * 0.7) * 1.5, 4.5, 0, 0, Math.PI * 2),
      e.stroke(),
      e.restore()),
    t.flash &&
      (e.save(),
      (e.strokeStyle = t.enemy ? 'rgba(255,236,170,.95)' : 'rgba(255,120,90,.95)'),
      (e.lineWidth = 1.6),
      e.beginPath(),
      [0, 1, 2, 3, 4, 5].forEach((i) => {
        let a = (i / 6) * Math.PI * 2 + (t.id % 3),
          r0 = 3,
          r1 = 8;
        (e.moveTo(l.x + Math.cos(a) * r0, l.y - 16 + Math.sin(a) * r0), e.lineTo(l.x + Math.cos(a) * r1, l.y - 16 + Math.sin(a) * r1));
      }),
      e.stroke(),
      e.restore()),
    t.hp < 0.999 &&
      ((e.fillStyle = 'rgba(20,16,12,.55)'),
      e.fillRect(l.x - 7, l.y - 33, 14, 3),
      (e.fillStyle = t.enemy ? r.enemy : r.friendly),
      e.fillRect(l.x - 7, l.y - 33, 14 * Math.max(0, t.hp), 3)));
}
function drawMover(e, t, a, n, r) {
  if (a.ambient) return tw11DrawAmbient(e, t, a);
  if (a.stageShip) {
    let o = project(a.x, a.y),
      l = o.y + (n ? Math.sin(n * 0.0018 + a.x * 2) * 1.2 : 0);
    a.stageShip.what === 'red'
      ? ready(t.images.norse) && sprite(e, t.images.norse, 4, o.x, l, a.stageShip.s, 1, 1, 'norse')
      : a.stageShip.what === 'skiff'
        ? ready(t.images.folio) && sprite(e, t.images.folio, 0, o.x, l, a.stageShip.s, 1, 1, 'folio')
        : ready(t.images.camp) && drawCampThing(e, t.images.camp, { id: 'wayfarer', spr: 10, flip: 1, s: a.stageShip.s }, o.x, o.y, n);
    return;
  }
  if (a.camp) {
    let o = project(a.x, a.y);
    if (((o.y -= cellAt(t.world, a.x, a.y)?.elevation ?? 0), a.camp.id === 'stone')) {
      ready(t.images.folio) && sprite(e, t.images.folio, 5, o.x, o.y, a.camp.s, 1, 1, 'folio', 0, 'none');
      e.fillStyle = '#ffd46b';
      e.strokeStyle = '#2b2118';
      e.lineWidth = 0.8;
      (e.beginPath(), e.ellipse(o.x + 9, o.y - 3, 1.7, 2.8, 0, 0, Math.PI * 2), e.fill(), e.stroke());
    } else ready(t.images.camp) && drawCampThing(e, t.images.camp, a.camp, o.x, o.y, n);
    return;
  }
  a.animal
    ? (a.animal.kind !== 'fish' || !bridgeAt(t.world, a.x, a.y)) &&
      drawAnimal(e, a.animal, t.images, n, a, t.pal, t.world)
    : a.soldier
      ? drawMilitary(e, a.soldier, t.images, t.world, t.pal, r)
      : drawWalker(e, a.walker, t.images, t.world);
}
function waterCells(e) {
  let t = e.world;
  if ((shoreOf(e), e.water.rev !== (t.terrainRevision ?? 0) + t.placements * 0)) {
    ((e.water.rev = t.terrainRevision ?? 0), (e.water.grid = new Map()));
    for (let a of t.cells)
      if (a.land && a.pond && a.texture >= 0.52) {
        let n = Math.floor(a.x / 16) * 64 + Math.floor(a.y / 16),
          r = e.water.grid.get(n);
        (r || e.water.grid.set(n, (r = [])), r.push(a));
      }
  }
  return e.water.grid;
}
function fireCells(e, t) {
  let a = e.world;
  return (
    e.fire.rev !== a.revision &&
      t - e.fire.at > 900 &&
      ((e.fire.rev = a.revision), (e.fire.at = t), (e.fire.cells = a.cells.filter((n) => n.fire > 0.02))),
    e.fire.cells
  );
}
var q8 = new WeakMap();
function renderIsland(e, t, a, n, r, o, l, s, c, u, d = !1, m = 0, h = {}) {
  let p = { pending: !1, animating: !1 };
  if (n <= 0 || r <= 0) return p;
  let g = performance.now(),
    v = h.style ?? artStyle(),
    M = scene(e, t, l, v),
    w = v === 'carta',
    y = e.getTransform(),
    k = y.a || 1;
  ((M.season = seasonAt(t.time).index), (M.wet = isWet(t)));
  let x = (P) => (ready(P) ? (P.src.includes('/carta/') ? 'c' : 'p') : '-'),
    T = '';
  for (let P of Object.values(l)) T += x(P);
  let C = `${v}|${M.season}|${M.wet}|${x(l.shore)}${x(l.bridges)}`;
  C !== M.terrainStamp && (M.terrainStamp && M.terrain.invalidate(), (M.terrainStamp = C));
  let R = `${v}|${M.season}|${M.wet}|${T}`;
  R !== M.entityStamp && (M.entityStamp && M.entities.invalidate(), (M.entityStamp = R));
  let b = `${t.placements}|${t.plants.length}|${t.buildings.length}|${t.objects.length}|${t.features.length}|${t.plants[0]?.id}|${t.plants[t.plants.length - 1]?.id}|${t.terrainRevision ?? 0}`,
    A = b + R !== M.staticsStamp,
    E = !!M.statics && !A && M.staticsRevision !== t.revision;
  ((!M.statics || A || (E && g - M.staticsAt > 900)) &&
    ((M.statics = new i2(staticsFor(t, M.season))),
    (M.staticsStamp = b + R),
    (M.staticsAt = g),
    (M.staticsRevision = t.revision),
    M.entities.recheck(),
    M.terrain.recheck()),
    refreshField(M, g) && M.terrain.recheck(),
    (M.fieldRow < GRID_H ||
      M.fieldRevision !== t.revision ||
      (E && M.staticsRevision !== t.revision) ||
      M.status.todo > 0) &&
      (p.pending = !0));
  let V = -a.x / a.zoom,
    Z = -a.y / a.zoom,
    L = n / a.zoom,
    N = r / a.zoom,
    O = q8.get(t);
  (O || ((O = { last: o, clock: 0 }), q8.set(t, O)),
    !d && o && (O.clock += Math.min(100, Math.max(0, o - O.last))),
    (O.last = o));
  let z = (P, Re, J) =>
    P * a.zoom + a.x > -J && P * a.zoom + a.x < n + J && Re * a.zoom + a.y > -J && Re * a.zoom + a.y < r + J;
  a.zoom !== M.zoom && ((M.zoom = a.zoom), (M.zoomAt = g));
  let U = g - M.zoomAt < 140;
  U && (p.pending = !0);
  let Y = { camX: a.x, camY: a.y, zoom: a.zoom, dpr: k, width: n, height: r, zooming: U },
    W = U ? 0 : (h.budgetMs ?? 7);
  if (
    ((p.pending = M.terrain.draw(e, Y, g + W * 0.55, g) || p.pending),
    e.save(),
    e.setTransform(y),
    e.translate(a.x, a.y),
    e.scale(a.zoom, a.zoom),
    w && drawOrnaments(e, t, o, O.clock, z, a.zoom),
    M.season !== 3 && a.zoom > 0.22)
  ) {
    let P = waterCells(M),
      Re = cellRange({ x: V, y: Z, w: L, h: N }, 40);
    ((e.lineWidth = 0.8),
      (e.strokeStyle = w ? 'rgba(40,64,68,.45)' : 'rgba(211,255,242,.42)'),
      e.beginPath());
    for (let J = Math.floor(Re.x0 / 16); J <= Math.floor(Re.x1 / 16); J++)
      for (let X = Math.floor(Re.y0 / 16); X <= Math.floor(Re.y1 / 16); X++)
        for (let be of P.get(J * 64 + X) ?? []) {
          let je = (O.clock * 17e-5 + be.texture) % 1,
            zt = project(be.x + 0.5, be.y + 0.5);
          if (!z(zt.x, zt.y, 30)) continue;
          let vt = (je - 0.5) * 14;
          (e.moveTo(zt.x - 7 + vt, zt.y + vt * 0.35),
            e.quadraticCurveTo(zt.x + vt, zt.y - 1 + vt * 0.35, zt.x + 8 + vt, zt.y + 1 + vt * 0.35));
        }
    (e.stroke(), (p.animating = p.animating || !d));
  }
  drawRiver(e, M, c);
  drawFleet(e, t, o, l, d);
  let j = raidLocation(t);
  if (j?.spotted) {
    let P = project(j.water.x, j.water.y);
    (drawRaidRoute(e, t, j, o, d, h.accessibleMarkers, a.zoom),
      z(P.x, P.y, 180) &&
        sprite(e, l.norse, 4, P.x, P.y + (d ? 0 : Math.sin(o * 0.002) * 1.2), LONGSHIP, 1, 1, 'norse'));
  }
  e.restore();
  let Ae = [],
    Xe = (P, Re, J, X, be) => {
      let je = project(P, Re);
      ((je.y -= cellAt(t, P, Re)?.elevation ?? 0),
        z(je.x, je.y, 80) &&
          Ae.push({
            x: P,
            y: Re,
            depth: P + Re,
            x0: je.x - J * 0.62,
            x1: je.x + J * 0.62,
            y0: je.y - J - X - 4,
            y1: je.y + 5,
            ...be,
          }));
    };
  for (let P of villageWalkers(t, o, d || o === 0)) Xe(P.x, P.y, 24, 2, { walker: P });
  for (let P of t.animals) {
    let Re = animalPose(P, o, d),
      J = P.kind === 'butterfly' || P.kind === 'bee';
    Xe(Re.x, Re.y, ANIMAL_SIZES[P.kind] ?? 16, J ? 28 : 3, { animal: P });
  }
  // v20: the landing camp and Hild's place by the river (render/camp.js)
  for (let P of campThings(t)) Xe(P.x, P.y, P.s, P.id === 'fire' ? 30 : 2, { camp: P });
  if (hildStone(t)) {
    let P = hildSeat(t);
    Xe(P.x, P.y, CAMP_SIZE.lampStone, 2, { camp: { id: 'stone', ...P, s: CAMP_SIZE.lampStone } });
  }
  for (let P of stage.ships) Xe(P.x, P.y, P.s, 4, { stageShip: P });
  for (let P of militaryActors(t, o, d)) Xe(P.x, P.y, 26, h.accessibleMarkers ? 16 : 3, { soldier: P });
  if (a.zoom > 0.16)
    for (let P of tw11Ambient(t, M.season, o, d)) Xe(P.x, P.y, P.s, P.lift + 4, { ambient: P });
  (Ae.length && !d && (p.animating = !0),
    Ae.sort((P, Re) => P.depth - Re.depth),
    (p.pending = M.entities.draw(e, Y, g + W, g) || p.pending),
    e.save(),
    e.setTransform(y),
    e.translate(a.x, a.y),
    e.scale(a.zoom, a.zoom));
  let Fe = !!h.accessibleMarkers,
    ct = a.zoom * k,
    at = 0,
    qe = [],
    le = 0,
    de = 0,
    re = 0,
    Ue = 2048;
  for (let P of Ae) {
    let Re =
      M.statics && ct > 0.3
        ? M.statics.inRect(P.x0, P.y0, P.x1, P.y1).filter((Pe) => {
            if (Pe.depth <= P.depth) return !1;
            let ut = silhouette(M, Pe);
            if (!ut) return !1;
            for (let et = 0; et < ut.length; et += 4)
              if (!(ut[et + 2] < P.x0 || ut[et] > P.x1 || ut[et + 3] < P.y0 || ut[et + 1] > P.y1)) return !0;
            return !1;
          })
        : [];
    if (!Re.length) {
      qe.push({ m: P, x0: 0, y0: 0, w: 0, h: 0, sx: -1, sy: -1, front: Re });
      continue;
    }
    let J = (P.x0 + P.x1) / 2,
      X = (Pe) =>
        Re.some((ut) => {
          let et = silhouette(M, ut);
          for (let Mn = 0; Mn < et.length; Mn += 4)
            if (J >= et[Mn] && J <= et[Mn + 2] && Pe >= et[Mn + 1] && Pe <= et[Mn + 3]) return !0;
          return !1;
        }),
      be = (X(P.y1 - 6) ? 1 : 0) + (X((P.y0 + P.y1) / 2) ? 1 : 0) + (X(P.y0 + (P.y1 - P.y0) * 0.2) ? 1 : 0);
    if (be === 3) {
      // v20: someone wholly behind a building is out of sight, as in life. Only in a fight are the guards and raiders
      // still drawn faintly through it (villagers seemed to walk on the roofs).
      P.soldier && t.frontier.battle && qe.push({ m: P, x0: 0, y0: 0, w: 0, h: 0, sx: -1, sy: -1, front: [], ghost: !0 });
      continue;
    }
    if (
      be === 0 &&
      Re.every((Pe) => {
        let ut = silhouette(M, Pe);
        for (let et = 0; et < ut.length; et += 4)
          if (
            ut[et] <= P.x1 - 2 &&
            ut[et + 2] >= P.x0 + 2 &&
            ut[et + 1] <= P.y1 - 2 &&
            ut[et + 3] >= P.y0 + 4
          )
            return !1;
        return !0;
      })
    ) {
      qe.push({ m: P, x0: 0, y0: 0, w: 0, h: 0, sx: -1, sy: -1, front: [] });
      continue;
    }
    let je = Math.floor((P.x0 * a.zoom + a.x) * k) - 1,
      zt = Math.floor((P.y0 * a.zoom + a.y) * k) - 1,
      vt = Math.ceil((P.x1 * a.zoom + a.x) * k) + 1 - je,
      nt = Math.ceil((P.y1 * a.zoom + a.y) * k) + 1 - zt;
    if (vt <= 0 || nt <= 0 || vt > 400 || nt > 400) {
      qe.push({ m: P, x0: je, y0: zt, w: vt, h: nt, sx: -1, sy: -1, front: [] });
      continue;
    }
    if ((le + vt > Ue && ((le = 0), (de += re + 1), (re = 0)), de + nt > Ue)) {
      qe.push({ m: P, x0: je, y0: zt, w: vt, h: nt, sx: -1, sy: -1, front: [] });
      continue;
    }
    (qe.push({ m: P, x0: je, y0: zt, w: vt, h: nt, sx: le, sy: de, front: Re }),
      (le += vt + 1),
      (re = Math.max(re, nt)),
      at++);
  }
  if (at) {
    let P = M.scratch,
      Re = Math.min(Ue, de + re + 2),
      J = de > 0 ? Ue : Math.max(64, le + 2);
    (P.width < J || P.height < Re) &&
      ((P.width = Math.max(P.width, J)), (P.height = Math.max(P.height, Re, 64)));
    let X = P.getContext('2d');
    (X.setTransform(1, 0, 0, 1, 0, 0),
      (X.globalCompositeOperation = 'source-over'),
      X.clearRect(0, 0, P.width, Math.min(P.height, Re + 2)));
    for (let be of qe)
      be.sx < 0 ||
        !be.front.length ||
        (X.setTransform(ct, 0, 0, ct, a.x * k - be.x0 + be.sx, a.y * k - be.y0 + be.sy),
        drawMover(X, M, be.m, o, Fe));
    (X.setTransform(1, 0, 0, 1, 0, 0),
      (X.globalCompositeOperation = 'destination-out'),
      (X.fillStyle = '#000'));
    for (let be of qe) {
      if (be.sx < 0 || !be.front.length) continue;
      let je = a.x * k - be.x0 + be.sx,
        zt = a.y * k - be.y0 + be.sy;
      for (let vt of be.front) {
        if (be.m.animal && vt.kind === 'plant') {
          (X.save(),
            X.beginPath(),
            X.rect(be.sx, be.sy, be.w, be.h),
            X.clip(),
            X.setTransform(ct, 0, 0, ct, je, zt),
            drawPlant(X, vt.value, M.images, M.world, ct, M.season, M.wet, vt, !0),
            X.restore(),
            (X.globalCompositeOperation = 'destination-out'));
          continue;
        }
        let nt = silhouette(M, vt);
        if (nt)
          for (let Pe = 0; Pe < nt.length; Pe += 4) {
            let ut = Math.max(be.sx, nt[Pe] * ct + je),
              et = Math.max(be.sy, nt[Pe + 1] * ct + zt),
              Mn = Math.min(be.sx + be.w, nt[Pe + 2] * ct + je),
              Tn = Math.min(be.sy + be.h, nt[Pe + 3] * ct + zt);
            Mn > ut && Tn > et && X.fillRect(ut, et, Mn - ut, Tn - et);
          }
      }
    }
    X.globalCompositeOperation = 'source-over';
  }
  for (let P of qe) {
    if (P.ghost) {
      let Re = e.globalAlpha;
      ((e.globalAlpha = Re * 0.42), drawMover(e, M, P.m, o, Fe), (e.globalAlpha = Re));
      continue;
    }
    if (P.sx < 0 || !P.front.length) {
      drawMover(e, M, P.m, o, Fe);
      continue;
    }
    (e.save(),
      e.setTransform(1, 0, 0, 1, 0, 0),
      e.drawImage(M.scratch, P.sx, P.sy, P.w, P.h, P.x0, P.y0, P.w, P.h),
      e.restore());
  }
  let Be = t.arrival,
    Je = Be ? Date.now() - Be.at : 1e9;
  if (Be && Je < 1800) {
    p.pending = !0;
    let P = project(Be.x, Be.y),
      Re = Je / 1800;
    (e.save(), (e.strokeStyle = w ? '#b8452f' : '#f6e3a5'));
    for (let J of o ? [0, 0.25] : [-1]) {
      let X = J < 0 ? 0.45 : Math.max(0, Math.min(1, (Re - J) / (1 - J)));
      X <= 0 ||
        ((e.globalAlpha = J < 0 ? 0.75 : (1 - X) * 0.85),
        (e.lineWidth = 2 / a.zoom),
        e.beginPath(),
        e.ellipse(P.x, P.y + 2, 10 + X * 34, (10 + X * 34) * 0.5, 0, 0, Math.PI * 2),
        e.stroke());
    }
    e.restore();
  }
  (drawFog(e, M, a.zoom),
    drawOverlays(e, M, a, o, n, r, s, c, u, m, z, d, g, h),
    e.restore(),
    drawLamps(e, M, a, o, z, y, drawAtmosphere(e, M, t, a, o, n, r, d, w, h.timeScale ?? 1)),
    (t.weather === 'rain' || t.weather === 'storm' || t.weather === 'snow') &&
      (p.animating = p.animating || !d || !!o));
  let Ft = globalThis;
  return (
    Ft.__twDebug &&
      (Ft.__twStats = {
        zoom: a.zoom,
        zooming: U,
        terrain: M.terrain.stats,
        entities: M.entities.stats,
        cache: spriteCacheInfo(),
      }),
    p
  );
}
function buildingStatus(e, t) {
  if (!isBuilt(t)) return { icon: null, text: '' };
  if (['watchtower', 'palisade', 'guardhall', 'beacon'].includes(t.kind)) return { icon: null, text: '' };
  let a = production(e, t);
  if (!a || a.rate === void 0) return { icon: null, text: '' };
  let n = a.capacity ?? 0;
  return n > 0 && t.stored >= n - 0.5
    ? { icon: 'full', text: 'Storage full \u2014 collect to resume' }
    : a.rate <= 0 && buildingResource(t.kind) !== 'gold'
      ? { icon: 'idle', text: a.reason ?? 'Not producing' }
      : (a.supply ?? 1) < 1
        ? { icon: 'short', text: a.reason ?? 'Short of supplies' }
      : t.stored >= 20
        ? { icon: 'ready', text: `${Math.floor(t.stored)} ready` }
        : { icon: null, text: '' };
}
function drawStatusSign(e, t, a, n, r, o) {
  let l = Math.max(0.9, 0.8 / r);
  (e.save(), e.translate(t, a), e.scale(l, l));
  // 'short' (Milestone 4): a chain workshop at half rate for want of a supplier. Amber triangle.
  let short = n === 'short';
  short && (n = 'idle');
  let s = short
    ? o
      ? '#c89b3c'
      : '#e4b24c'
    : n === 'idle'
      ? o
        ? '#b8452f'
        : '#d86a4f'
      : n === 'full'
        ? o
          ? '#c89b3c'
          : '#e4b24c'
        : o
          ? '#5f7f4a'
          : '#6fae5a';
  ((e.fillStyle = o ? '#efe4c8' : '#fff8e4'),
    (e.strokeStyle = o ? '#2b2118' : '#1d3530'),
    (e.lineWidth = 1.6),
    e.beginPath(),
    e.moveTo(0, 12),
    e.lineTo(0, 4),
    e.stroke(),
    n === 'idle'
      ? (e.beginPath(),
        e.moveTo(-9, 4),
        e.lineTo(9, 4),
        e.lineTo(0, -12),
        e.closePath(),
        (e.fillStyle = s),
        e.fill(),
        e.stroke(),
        (e.fillStyle = '#fff'),
        e.fillRect(-1, -7, 2, 6),
        e.fillRect(-1, 0, 2, 2))
      : n === 'full'
        ? (e.beginPath(),
          e.rect(-8, -10, 16, 14),
          (e.fillStyle = s),
          e.fill(),
          e.stroke(),
          (e.strokeStyle = '#2b2118'),
          (e.lineWidth = 1.2),
          e.beginPath(),
          e.moveTo(-5, -5),
          e.lineTo(5, -5),
          e.moveTo(-5, -1),
          e.lineTo(5, -1),
          e.stroke())
        : (e.beginPath(),
          e.arc(0, -4, 8, 0, Math.PI * 2),
          (e.fillStyle = s),
          e.fill(),
          e.stroke(),
          (e.strokeStyle = '#fff'),
          (e.lineWidth = 1.8),
          e.beginPath(),
          e.moveTo(-3.5, -4),
          e.lineTo(-1, -1.5),
          e.lineTo(4, -7),
          e.stroke()),
    e.restore());
}
// v17, the river's year on the map. Four one-pixel-per-cell layers, rebuilt only when the terrain changes and
// drawn each frame over the terrain and under the buildings (so not part of any tile cache):
//   flood  water over the floodplain at high water      ice   the frozen river in winter
//   low    mud along the banks at low water             hint  the floodplain, shown while placing a building
function riverLayers(e) {
  let t = e.world,
    a = `${e.style}|${t.terrainRevision ?? 0}`;
  if (e.river?.key === a && e.river.cells === t.cells) return e.river;
  // One vector path per layer, in grid units: the outline of the masked cells, traced into loops and drawn
  // through the middle of each edge so corners and stair-steps come out round. A path costs only the pixels
  // it covers; a scaled image of the whole island cost a frame on a large window.
  let n = riverMask(t),
    r = e.style === 'carta',
    o = (l) => {
      let s = (g, v) => g >= 0 && v >= 0 && g < GRID_W && v < GRID_H && (n[v * GRID_W + g] & l) !== 0,
        c = new Map(), // start corner -> edges leaving it, each [x0, y0, x1, y1], clockwise round the cells
        u = (g, v, f, y) => {
          let b = v * (GRID_W + 1) + g,
            k = c.get(b);
          k ? k.push([g, v, f, y]) : c.set(b, [[g, v, f, y]]);
        };
      for (let g = 0; g < GRID_H; g++)
        for (let v = 0; v < GRID_W; v++)
          s(v, g) &&
            (s(v, g - 1) || u(v, g, v + 1, g),
            s(v + 1, g) || u(v + 1, g, v + 1, g + 1),
            s(v, g + 1) || u(v + 1, g + 1, v, g + 1),
            s(v - 1, g) || u(v, g + 1, v, g));
      let d = new Path2D();
      for (let g of c.values())
        for (; g.length; ) {
          let v = [],
            f = g.pop();
          for (; f; ) {
            v.push(f);
            let y = c.get(f[3] * (GRID_W + 1) + f[2]);
            f = y?.length ? y.pop() : null;
          }
          if (v.length < 4) continue;
          let y = v.length,
            b = (k) => v[((k % y) + y) % y];
          d.moveTo((b(0)[0] + b(0)[2]) / 2, (b(0)[1] + b(0)[3]) / 2);
          for (let k = 0; k < y; k++) {
            let E = b(k),
              M = b(k + 1);
            d.quadraticCurveTo(E[2], E[3], (M[0] + M[2]) / 2, (M[1] + M[3]) / 2);
          }
          d.closePath();
        }
      return d;
    };
  return (e.river = {
    key: a,
    cells: t.cells,
    flood: [o(2), r ? 'rgba(126,178,198,0.94)' : 'rgba(44,140,152,0.92)'],
    ice: [o(1), r ? 'rgba(238,240,234,0.88)' : 'rgba(226,240,246,0.88)'],
    low: [o(8), r ? 'rgba(168,146,104,0.78)' : 'rgba(150,124,84,0.78)'],
    hint: [o(2), r ? 'rgba(47,93,145,0.33)' : 'rgba(120,210,235,0.35)'],
    // v18: the mud the flood leaves, and where the flood water gets its ripples (one bank cell in four).
    // v19: darker, so the drying bank reads at normal zoom (the v18 tint was barely visible).
    mud: [o(2), r ? 'rgba(112,84,50,0.66)' : 'rgba(96,70,44,0.68)'],
    ripples: (() => {
      let l = [];
      for (let s = 0; s < GRID_H; s++)
        for (let c = 0; c < GRID_W; c++) n[s * GRID_W + c] & 2 && (c * 7 + s * 13) % 4 === 0 && l.push([c + 0.5, s + 0.5]);
      return l;
    })(),
  });
}
function drawRiver(e, t, a) {
  let n = t.world;
  if (!riverActive(n)) return;
  let r = riverAmounts(n),
    o = !!a && !!CATALOG[a] && isBuildingItem(CATALOG[a]);
  if (!r.high && !r.ice && !r.low && !r.mud && !o) return;
  let l = riverLayers(t),
    s = project(0, 0),
    c = ([u, d], m) => ((e.globalAlpha = m), (e.fillStyle = d), e.fill(u));
  (e.save(),
    e.transform(TILE_W / 2, TILE_H / 2, -TILE_W / 2, TILE_H / 2, s.x, s.y),
    o && r.high < 0.5 && c(l.hint, 1),
    r.high > 0 &&
      (c(l.flood, r.high),
      // an inked waterline, like the map's other outlines
      (e.lineWidth = 0.07),
      (e.strokeStyle = t.style === 'carta' ? 'rgba(52,96,128,0.6)' : 'rgba(16,86,98,0.6)'),
      e.stroke(l.flood[0])),
    r.mud > 0 &&
      (c(l.mud, r.mud),
      // a dashed, inked edge: wet ground, not shade
      e.setLineDash([0.22, 0.16]),
      (e.lineWidth = 0.06),
      (e.strokeStyle = t.style === 'carta' ? 'rgba(70,48,26,0.7)' : 'rgba(60,40,22,0.7)'),
      (e.globalAlpha = r.mud),
      e.stroke(l.mud[0]),
      e.setLineDash([])),
    r.low > 0 && c(l.low, r.low),
    r.ice > 0 && c(l.ice, r.ice),
    e.restore());
  if (r.high > 0) {
    // v18: ripples on the flood, so it reads as moving water and not a flat sheet. One stroke for all of them;
    // they drift with island time, so they stand still when the game is paused.
    let u = e.getTransform().inverse(),
      d = [
        [0, 0],
        [e.canvas.width, 0],
        [0, e.canvas.height],
        [e.canvas.width, e.canvas.height],
      ].map(([g, v]) => u.transformPoint(new DOMPoint(g, v))),
      m = Math.min(...d.map((g) => g.x)) - 8,
      h = Math.max(...d.map((g) => g.x)) + 8,
      p = Math.min(...d.map((g) => g.y)) - 4,
      f = Math.max(...d.map((g) => g.y)) + 4;
    e.beginPath();
    for (let g = 0; g < l.ripples.length; g++) {
      let v = project(l.ripples[g][0], l.ripples[g][1]);
      if (v.x < m || v.x > h || v.y < p || v.y > f) continue;
      let y = v.x + Math.sin(n.time * 40 + g * 1.7) * 2.2,
        b = v.y + ((g % 3) - 1) * 2;
      (e.moveTo(y - 5, b), e.quadraticCurveTo(y - 2.5, b - 1.8, y, b), e.quadraticCurveTo(y + 2.5, b + 1.8, y + 5, b));
    }
    ((e.globalAlpha = 0.55 * r.high),
      (e.lineWidth = 1),
      (e.lineCap = 'round'),
      (e.strokeStyle = t.style === 'carta' ? '#f1f6f4' : '#d9f3f5'),
      e.stroke(),
      (e.globalAlpha = 1));
  }
}
// Milestone 7: knarrs leaving on and coming home from trade voyages, and longships sailing against the jarl,
// are drawn for the first and last half day of each trip, moving out from (or in to) their harbor or yard.
var fleetWater = new WeakMap();
function shoreWater(e, t) {
  let a = fleetWater.get(e);
  a || fleetWater.set(e, (a = new Map()));
  let n = `${t.id}|${e.terrainRevision ?? 0}`;
  if (a.has(n)) return a.get(n);
  let r = null,
    o = 1e9;
  for (let l = -7; l <= 7; l++)
    for (let s = -7; s <= 7; s++) {
      let c = cellAt(e, t.x + s, t.y + l);
      if (!c || c.land) continue;
      let u = s * s + l * l;
      u < o && ((o = u), (r = { x: c.x + 0.5, y: c.y + 0.5, dx: s, dy: l }));
    }
  return (a.set(n, r), r);
}
function drawFleet(e, t, a, n, r) {
  let o = t,
    l = o.time,
    s = [];
  for (let c of o.story.voyages ?? []) s.push([c.depart, c.back, 'harbor', 'hue-rotate(170deg) saturate(.55)']);
  let c = o.frontier.rival?.expedition;
  c && s.push([c.back - 6, c.back, 'shipyard', 'hue-rotate(200deg) saturate(.8)']);
  for (let [u, d, m, h] of s) {
    let p = l + 1 - u,
      g = d - (l + 1),
      v = p < 0.6 ? p / 0.6 : g < 0.6 ? g / 0.6 : -1;
    if (v < 0 || v > 1) continue;
    let M = o.buildings.find((I) => I.kind === m && isBuilt(I)),
      w = M && shoreWater(o, M);
    if (!w) continue;
    let y = Math.hypot(w.dx, w.dy) || 1,
      k = project(w.x + (w.dx / y) * v * 9, w.y + (w.dy / y) * v * 9);
    (e.save(),
      (e.globalAlpha = Math.min(1, (1 - v) * 3)),
      r || (e.filter = h),
      sprite(e, n.norse, 4, k.x, k.y + (r ? 0 : Math.sin(a * 0.002) * 1.2), 90, 1, w.dx < 0 ? -1 : 1, 'norse'),
      e.restore());
  }
}
// Milestone 6: uncharted land lies under blank chart paper, faint enough that mountains and coasts still show.
// The paper image is one pixel per cell with a soft edge, rebuilt only when the charted land grows, and drawn
// each frame over the map (so it is not part of any tile cache). Found discoveries get an ink mark and a name.
function fogImage(e) {
  let t = e.world,
    a = exploredMap(t);
  if (!a) return null;
  let n = `${e.style}|${t.sight.length}`;
  if (e.fog?.key === n) return e.fog.canvas;
  let r = e.fog?.canvas ?? document.createElement('canvas');
  ((r.width = GRID_W), (r.height = GRID_H));
  let o = r.getContext('2d'),
    l = o.createImageData(GRID_W, GRID_H),
    s = new Uint8Array(GRID_W * GRID_H).fill(4),
    c = [],
    [u, d, m] = e.style === 'carta' ? [233, 220, 186] : [34, 70, 78];
  for (let h = 0; h < a.length; h++) a[h] && ((s[h] = 0), c.push(h));
  for (let h = 0; h < c.length; h++) {
    let p = c[h],
      g = p % GRID_W,
      v = (p - g) / GRID_W;
    if (s[p] >= 3) continue;
    for (let [M, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let y = g + M,
        k = v + w;
      if (y < 0 || k < 0 || y >= GRID_W || k >= GRID_H) continue;
      let x = k * GRID_W + y;
      s[x] > s[p] + 1 && ((s[x] = s[p] + 1), c.push(x));
    }
  }
  for (let h = 0; h < s.length; h++)
    ((l.data[h * 4] = u), (l.data[h * 4 + 1] = d), (l.data[h * 4 + 2] = m), (l.data[h * 4 + 3] = [0, 110, 180, 205, 214][s[h]]));
  return (o.putImageData(l, 0, 0), (e.fog = { key: n, canvas: r }), r);
}
function drawFog(e, t, a) {
  let n = fogImage(t);
  if (!n) return;
  let r = project(0, 0);
  (e.save(),
    e.transform(TILE_W / 2, TILE_H / 2, -TILE_W / 2, TILE_H / 2, r.x, r.y),
    (e.imageSmoothingEnabled = !0),
    e.drawImage(n, 0, 0),
    e.restore());
  let o = t.world.sites;
  if (!o) return;
  let l = 1 / Math.max(0.35, Math.min(1.5, a)),
    s = t.style === 'carta' ? '#2b2118' : '#f5e5aa';
  (e.save(), (e.textAlign = 'center'));
  for (let c of o) {
    if (!c.found) continue;
    let u = project(c.x, c.y);
    ((u.y -= cellAt(t.world, c.x, c.y)?.elevation ?? 0),
      (e.strokeStyle = s),
      (e.fillStyle = s),
      (e.lineWidth = 1.6 * l),
      e.beginPath(),
      e.moveTo(u.x - 6 * l, u.y - 6 * l),
      e.lineTo(u.x + 6 * l, u.y + 6 * l),
      e.moveTo(u.x + 6 * l, u.y - 6 * l),
      e.lineTo(u.x - 6 * l, u.y + 6 * l),
      e.stroke(),
      a > 0.3 &&
        ((e.font = `italic 600 ${Math.round(11 * l)}px Georgia, serif`), e.fillText(SITE_KINDS[c.kind].name, u.x, u.y - 10 * l)));
  }
  e.restore();
}
// Milestone 4: when a chain workshop is selected, dotted lines run to the buildings that supply it.
function drawSupplyLinks(e, t, a, n, r, o) {
  let l = production(t, a).links ?? [];
  if (!l.length) return;
  e.save();
  ((e.strokeStyle = o ? 'rgba(47,93,145,.85)' : 'rgba(150,220,240,.9)'),
    (e.lineWidth = 2 / Math.max(0.35, r)),
    e.setLineDash([5 / Math.max(0.35, r), 5 / Math.max(0.35, r)]));
  for (let s of l) {
    let c = t.buildings.find((d) => d.id === s);
    if (!c) continue;
    let u = project(c.x, c.y);
    ((u.y -= cellAt(t, c.x, c.y)?.elevation ?? 0),
      e.beginPath(),
      e.moveTo(n.x, n.y),
      e.lineTo(u.x, u.y),
      e.stroke(),
      e.beginPath(),
      e.arc(u.x, u.y, 4 / Math.max(0.35, r), 0, Math.PI * 2),
      e.stroke());
  }
  e.restore();
}
function drawOverlays(e, t, a, n, r, o, l, s, c, u, d, m, h, p) {
  let g = t.world,
    v = t.style === 'carta',
    M = t.pal;
  if (
    (t.status.rev !== g.revision && ((t.status.rev = g.revision), (t.status.todo = g.buildings.length)),
    p.statusIcons !== !1 && g.buildings.length && t.status.todo > 0)
  ) {
    let k = t.status,
      x = Math.min(12, k.todo);
    k.todo -= x;
    for (let T = 0; T < x; T++) {
      k.cursor = (k.cursor + 1) % g.buildings.length;
      let C = g.buildings[k.cursor];
      k.map.set(C.id, buildingStatus(g, C));
    }
    k.map.size > g.buildings.length * 2 && k.map.clear();
  }
  for (let k of g.buildings) {
    let x = project(k.x, k.y);
    if (((x.y -= cellAt(g, k.x, k.y)?.elevation ?? 0), !d(x.x, x.y, 160))) continue;
    let T = BUILDING_SIZES[k.kind]?.size ?? 132,
      C = !!c && Math.hypot(c.x - k.x, c.y - k.y) < 1.8;
    C && isBuilt(k) && drawSupplyLinks(e, g, k, x, a.zoom, v);
    if (
      (C &&
        ((e.strokeStyle = v ? '#b8452f' : '#f6e3a5'),
        (e.lineWidth = 2 / a.zoom),
        e.beginPath(),
        e.ellipse(x.x, x.y + 3, T * 0.43, T * 0.18, 0, 0, Math.PI * 2),
        e.stroke()),
      !isBuilt(k) &&
        a.zoom > 0.4 &&
        ((e.fillStyle = v ? 'rgba(43,33,24,.75)' : '#18343dcc'),
        e.fillRect(x.x - 26, x.y + T * 0.15 + 6, 52, 5),
        (e.fillStyle = v ? '#c89b3c' : '#e4c77f'),
        e.fillRect(x.x - 25, x.y + T * 0.15 + 7, 50 * k.buildProgress, 3)),
      p.statusIcons !== !1 && isBuilt(k) && a.zoom > 0.3)
    ) {
      let R = t.status.map.get(k.id);
      R &&
        R.icon &&
        R.icon !== 'ready' &&
        drawStatusSign(e, x.x + T * 0.28, x.y - T * 0.55, R.icon, a.zoom, v);
    }
    // v19: a site under construction shows only its progress bar; the "x% built" label appears on the one under
    // the pointer or selected (several labels side by side stacked into an unreadable heap).
    if (a.zoom >= 0.65 && ((l && Math.hypot(l.x - k.x, l.y - k.y) < 2) || C)) {
      let R = buildingResource(k.kind),
        b = x.y + T * 0.15 + (isBuilt(k) ? 8 : 19),
        A = Math.max(1, 0.8 / a.zoom);
      (e.save(),
        e.translate(x.x, b),
        e.scale(A, A),
        (e.fillStyle = v ? 'rgba(239,228,200,.95)' : '#142a2bec'),
        e.beginPath(),
        e.roundRect(-44, 0, 88, 21, 3),
        e.fill(),
        (e.strokeStyle = v ? '#2b2118' : '#ac9a6870'),
        (e.lineWidth = v ? 1 : 0.6),
        e.stroke(),
        (e.font = v ? 'italic 12px Georgia, serif' : '12px Arial'),
        (e.textAlign = 'center'),
        (e.fillStyle = v ? '#2b2118' : k.stored >= 1 ? '#e7cf91' : '#c4cdb6'),
        e.fillText(
          isBuilt(k)
            ? k.stored >= 1
              ? `${Math.floor(k.stored)} ${R}`
              : ['watchtower', 'palisade', 'guardhall'].includes(k.kind)
                ? 'On watch'
                : production(g, k).rate > 0
                  ? 'Working'
                  : 'Check site'
            : `${Math.round(k.buildProgress * 100)}% built`,
          0,
          15,
        ),
        e.restore());
    }
  }
  for (let k of g.bridges ?? [])
    if (k.buildProgress < 1 && a.zoom > 0.35) {
      let x = bridgeTiles(k),
        T = x[Math.floor(x.length / 2)],
        C = project(T.x, T.y);
      d(C.x, C.y, 80) && progressBar(e, T, k.buildProgress);
    }
  for (let k of fireCells(t, h)) {
    let x = project(k.x + 0.5, k.y + 0.5);
    if (d(x.x, x.y, 60))
      for (let T = 0; T < 3; T++) {
        let C = (n * 0.0013 + T * 0.33 + k.texture) % 1;
        ((e.fillStyle = `rgba(242,${133 + T * 26},59,${(1 - C) * k.fire})`),
          e.beginPath(),
          e.ellipse(x.x + (T - 1) * 8, x.y - C * 44, 7 * (1 - C) + 2, 12 * (1 - C) + 3, 0, 0, Math.PI * 2),
          e.fill());
      }
  }
  if (a.zoom <= 0.55)
    for (let k of [
      { x: 136, y: 78, label: 'NORTHWATCH RIDGE' },
      { x: 83, y: 143, label: 'WESTERN WEALD' },
      { x: 299, y: 213, label: 'EASTWATER' },
      { x: 159, y: 252, label: 'SOUTHERN MEADOWS' },
      { x: 268, y: 95, label: 'BIRCH REACH' },
    ]) {
      let x = project(k.x, k.y);
      if (
        (e.save(),
        e.translate(x.x, x.y),
        e.scale(1 / a.zoom, 1 / a.zoom),
        (e.font = v ? 'italic 600 13px Georgia, serif' : '12px Georgia'),
        (e.textAlign = 'center'),
        (e.fillStyle = M.label),
        v)
      ) {
        ((e.letterSpacing = '3px'),
          e.fillText(k.label, 0, 0),
          (e.strokeStyle = 'rgba(43,33,24,.45)'),
          (e.lineWidth = 0.8));
        let T = e.measureText(k.label).width / 2;
        (e.beginPath(), e.moveTo(-T, 5), e.lineTo(T, 5), e.stroke());
      } else e.fillText(k.label, 0, 0);
      e.restore();
    }
  if (g.story.incident) {
    let k = project(g.story.incident.x, g.story.incident.y);
    ((e.strokeStyle = v ? '#b8452f' : '#f4b078'),
      (e.lineWidth = 2 / a.zoom),
      e.setLineDash([6 / a.zoom, 4 / a.zoom]),
      e.beginPath(),
      e.ellipse(k.x, k.y, (2.8 * TILE_W) / 1.25, (2.8 * TILE_H) / 1.25, 0, 0, Math.PI * 2),
      e.stroke(),
      e.setLineDash([]),
      (e.font = `italic ${14 / a.zoom}px Georgia, serif`),
      (e.textAlign = 'center'),
      (e.fillStyle = v ? '#8e2f22' : '#ffe1ad'),
      e.fillText('Tar from the wreck', k.x, k.y - (2.8 * TILE_H) / 1.25 - 12 / a.zoom));
  }
  if (l) {
    let k = cellAt(g, l.x, l.y),
      x = project(Math.floor(l.x), Math.floor(l.y));
    if (((x.y -= k?.elevation ?? 0), s && k?.land)) {
      ((e.strokeStyle = v ? 'rgba(43,33,24,.22)' : 'rgba(49,56,29,.18)'),
        (e.lineWidth = 0.8 / a.zoom),
        e.beginPath());
      for (let T = -4; T <= 4; T++)
        for (let C = -4; C <= 4; C++) {
          if (C * C + T * T > 18) continue;
          let R = cellAt(g, Math.floor(l.x) + C, Math.floor(l.y) + T);
          if (!R?.land) continue;
          let b = project(R.x, R.y);
          ((b.y -= R.elevation),
            e.moveTo(b.x, b.y),
            e.lineTo(b.x + TILE_W / 2, b.y + TILE_H / 2),
            e.lineTo(b.x, b.y + TILE_H),
            e.lineTo(b.x - TILE_W / 2, b.y + TILE_H / 2),
            e.closePath());
        }
      e.stroke();
    }
    if (
      ((e.strokeStyle = k?.land ? (v ? '#2b2118' : '#fffdf1') : v ? '#b8452f' : '#c77e69'),
      (e.lineWidth = 2 / a.zoom),
      diamond(e, x.x, x.y),
      (e.fillStyle = k?.land
        ? v
          ? 'rgba(239,228,200,.35)'
          : 'rgba(255,255,255,.18)'
        : 'rgba(181,68,52,.12)'),
      e.fill(),
      e.stroke(),
      s && k?.land)
    ) {
      let T = project(l.x, l.y);
      (e.setLineDash([4, 5]),
        e.beginPath(),
        e.ellipse(
          T.x,
          T.y,
          CATALOG[s]?.category === 'ground' ? 80 : 25,
          CATALOG[s]?.category === 'ground' ? 40 : 13,
          0,
          0,
          Math.PI * 2,
        ),
        e.stroke(),
        e.setLineDash([]));
    }
  }
  if (l && s) {
    let k = CATALOG[s];
    if (k && (isBuildingItem(k) || k.category === 'roads')) {
      let x = placementPreview(g, s, l.x, l.y, u),
        T = project(l.x, l.y);
      if (isBridge(s)) {
        let R = bridgePlan(g, s, l.x, l.y, u);
        R.bridge &&
          (e.save(),
          (e.globalAlpha = R.ok ? 0.65 : 0.3),
          drawBridge(e, { ...R.bridge, buildProgress: 1 }, t.images.bridges, a.zoom),
          e.restore());
      }
      if (isBuildingItem(k)) {
        let R = k.atlas ?? 'settlement';
        sprite(
          e,
          t.images[R],
          k.sprite ?? 0,
          T.x,
          T.y + (BUILDING_SIZES[s]?.size ?? 132) * 0.15,
          BUILDING_SIZES[s]?.size ?? 132,
          x.ok ? 0.68 : 0.35,
          u ? -1 : 1,
          R,
        );
      }
      (e.save(),
        e.translate(T.x, T.y),
        (e.strokeStyle = x.ok ? (v ? '#3f6b3a' : '#dbefb4') : v ? '#b8452f' : '#ef957d'),
        (e.fillStyle = x.ok ? '#aed07d26' : '#f27b6429'),
        (e.lineWidth = 2 / a.zoom));
      let C = BUILDING_SIZES[s]?.radius ?? 0.55;
      if (
        (e.beginPath(),
        e.ellipse(0, 0, (C * TILE_W) / 1.25, (C * TILE_H) / 1.25, 0, 0, Math.PI * 2),
        e.fill(),
        e.stroke(),
        r > 1e3 && o > 600)
      ) {
        e.scale(1 / a.zoom, 1 / a.zoom);
        let R = Math.min(0, r - (T.x * a.zoom + a.x) - 136),
          b = T.y * a.zoom + a.y < 250 ? 45 : -85;
        ((e.fillStyle = v ? 'rgba(239,228,200,.97)' : '#132e3ef2'),
          e.beginPath(),
          e.roundRect(R - 137, b, 274, 62, 4),
          e.fill(),
          (e.strokeStyle = x.ok ? (v ? '#2b2118' : '#9fb794') : '#df8f7b'),
          (e.lineWidth = 1),
          e.stroke(),
          (e.textAlign = 'center'),
          (e.font = v ? '13px Georgia, serif' : '13px Arial'),
          (e.fillStyle = v ? (x.ok ? '#2b2118' : '#8e2f22') : x.ok ? '#edddb0' : '#ffbaa4'),
          e.fillText(
            `${x.ok ? k.name : 'Cannot place here'} \xB7 ${k.materials ? 'mixed resources' : x.cost + ' gold'}`,
            R,
            b + 19,
          ),
          (e.font = '12px Arial'),
          (e.fillStyle = v ? '#4a3a2a' : '#d3dfd1'),
          e.fillText(x.reason, R, b + 37, 255),
          isBuildingItem(k) &&
            x.ok &&
            e.fillText(
              `${Ia[s]}d construction \xB7 est. ${Math.round(x.rate ?? 0)} ${x.resource}/day at this site`,
              R,
              b + 53,
              255,
            ));
      }
      e.restore();
    }
  }
}
function drawOrnaments(e, t, a, n, r, o) {
  let l = { x: -5250, y: 2520 };
  r(l.x, l.y, 600 * o + 50) &&
    (e.save(),
    (e.globalAlpha = 0.92),
    e.drawImage(compassRose(), l.x - 500, l.y - 500, 1e3, 1e3),
    e.restore());
  let s = { x: 4900, y: -2780 };
  if (
    (r(s.x, s.y, 760 * o + 50) &&
      e.drawImage(
        cartouche('TIDEWEALD', 'A true description of the northern haven'),
        s.x - 700,
        s.y - 242,
        1400,
        485,
      ),
    o < 0.05)
  )
    return;
  let c = [
      { x: -6700, y: -350, kind: 'serpent' },
      { x: 6600, y: 420, kind: 'whale' },
      { x: -900, y: -3780, kind: 'ship' },
      { x: 1600, y: 3560, kind: 'ship' },
      { x: 3900, y: 2950, kind: 'whale' },
      { x: -3600, y: -2700, kind: 'ship' },
      { x: -6200, y: 1500, kind: 'maelstrom' },
      { x: 6300, y: -2000, kind: 'kraken' },
    ],
    u = Math.max(1.3, 0.3 / o);
  c.forEach((d, m) => {
    if (r(d.x, d.y, 260 * u * o + 40))
      if (d.kind === 'serpent') drawSerpent(e, d.x, d.y, n + m * 4e4, u * 1.4);
      else if (d.kind === 'whale') drawWhale(e, d.x, d.y, n + m * 23e3, u * 1.2);
      else if (d.kind === 'maelstrom') tw11Maelstrom(e, d.x, d.y, n, u * 1.3);
      else if (d.kind === 'kraken') tw11Kraken(e, d.x, d.y, n + m * 17e3, u * 1.2);
      else {
        let h = ((n * 2e-5 + m * 0.37) % 1) * 2 - 1;
        drawShip(e, d.x + h * 420, d.y + h * 90, n + m * 999, u, m % 2 ? -1 : 1);
      }
  });
}
// v20: what glows after dark, and how far (map px). Hearth light is added over the night, so homes stay warm
// while the land around them turns blue.
var LAMPS = {
  cottage: 50, market: 66, guardhall: 74, watchtower: 60, tavern: 74, chapel: 66, bakery: 62, smithy: 74, harbor: 84,
  lighthouse: 190, guildhall: 96, sanctuary: 96, observatory: 70, beacon: 90, bathhouse: 60, smokehouse: 56, shipyard: 64,
  windmill: 60, watermill: 60, granary: 54, farm: 40, sawmill: 40, fishery: 44,
};
function drawLamps(e, t, a, n, r, o, l) {
  if (!(l > 0.04) || a.zoom <= 0.12) return;
  let s = t.world;
  (e.save(),
    e.setTransform(o),
    e.translate(a.x, a.y),
    e.scale(a.zoom, a.zoom),
    (e.globalCompositeOperation = 'lighter'));
  let c = (d, m, h, p, g = 1) => {
    let v = e.createRadialGradient(d, m, 1, d, m, h);
    (v.addColorStop(0, `rgba(255,176,66,${0.6 * l * g})`),
      v.addColorStop(0.22, `rgba(250,150,44,${0.32 * l * g})`),
      v.addColorStop(0.6, `rgba(226,112,30,${0.1 * l * g})`),
      v.addColorStop(1, 'rgba(226,122,46,0)'),
      (e.fillStyle = v),
      e.save(),
      e.translate(0, m * (1 - p)),
      e.scale(1, p),
      e.fillRect(d - h, m - h, h * 2, h * 2),
      e.restore());
  };
  for (let d of s.buildings) {
    let m = LAMPS[d.kind];
    if (!m || !isBuilt(d)) continue;
    let h = project(d.x, d.y);
    if (((h.y -= cellAt(s, d.x, d.y)?.elevation ?? 0), !r(h.x, h.y, m + 40))) continue;
    let p = n ? 0.92 + 0.08 * Math.sin(n * 0.009 + d.id * 1.7) : 1;
    c(h.x, h.y - (d.kind === 'lighthouse' ? 92 : 6), m * p, 0.72);
  }
  for (let d of campFires(s)) {
    let m = project(d.x, d.y);
    r(m.x, m.y, 160) && c(m.x, m.y - 6, d.r * (n ? 0.93 + 0.07 * Math.sin(n * 0.013 + d.x) : 1), 0.68, 1.15);
  }
  e.restore();
}
function drawAtmosphere(e, t, a, n, r, o, l, s, c, u = 1) {
  if (a.weather === 'rain' || a.weather === 'storm') {
    (      (e.strokeStyle = c ? 'rgba(52,74,92,.34)' : 'rgba(245,253,255,.50)'),
      (e.lineWidth = 1),
      e.beginPath());
    for (let v = 0; v < (a.weather === 'storm' ? 135 : 70); v++) {
      let M = ((v * 147.21 + r * 0.045) % (o + 50)) - 25,
        w = ((v * 83.71 + r * 0.43) % (l + 50)) - 25;
      (e.moveTo(M, w), e.lineTo(M - 5, w + 16));
    }
    e.stroke();
  }
  if (a.weather === 'snow') {
    ((e.fillStyle = 'rgba(255,255,255,.85)'), e.beginPath());
    for (let v = 0; v < 85; v++) {
      let M = (v * 137.1 + r * 0.017 + Math.sin(r * 5e-4 + v) * 20) % (o + 20),
        w = (v * 73.7 + r * 0.04) % (l + 20);
      (e.moveTo(M + 1.4 + (v % 3) * 0.5, w), e.arc(M, w, 1.4 + (v % 3) * 0.5, 0, Math.PI * 2));
    }
    (e.fill(), c && ((e.strokeStyle = 'rgba(43,33,24,.25)'), (e.lineWidth = 0.6), e.stroke()));
  }
  // v20: the light (world/light.js), multiplied over the finished map.
  let d = lightAt(a.time, t.season, a.weather, u >= 50 ? 0 : u >= 10 ? 0.22 : u >= 3 ? 0.6 : 1);
  (d.r < 254 || d.g < 254 || d.b < 254) &&
    (e.save(),
    (e.globalCompositeOperation = 'multiply'),
    (e.fillStyle = `rgb(${d.r},${d.g},${d.b})`),
    e.fillRect(0, 0, o, l),
    e.restore());
  return d.lamps;
}

export { drawStatic, renderIsland };

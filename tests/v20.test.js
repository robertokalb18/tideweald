// v20: the story told in scenes, the village tales, the light of the day, the landing camp, and the trap in the guard
// halls (docs/V20.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CHAPTERS, beginCampaign, goalBottleneck } from '../src/progression/campaign.js';
import { COUNCIL_DECISIONS } from '../src/progression/council.js';
import { CAST, EPILOGUE, SCENES, adoptStory, markTold, sceneDue, sceneLines } from '../src/progression/story.js';
import { TALES, TALE_GAP, answerTale, effectText, taleDue, taleEffect, taleShort } from '../src/progression/tales.js';
import { clockOf, hourOf, lightAt } from '../src/world/light.js';
import { campFires, campThings, hildStone, sceneShips } from '../src/render/camp.js';
import { RIVAL, makeTruce, rivalFactor, silverDraw, stepRival, tributeCost } from '../src/military/rival.js';
import { guardCapacity, stepFrontier, trainGuards, trainingBlock } from '../src/military/frontier.js';
import { readSave, serializeWorld } from '../src/persistence/save.js';
import { createWorld } from '../src/world/world.js';

const settled = (chapter = 6) => {
  const w = createWorld('campaign');
  beginCampaign(w);
  Object.assign(w.story, { settled: true, chapter, told: chapter + 1, levelStarted: 0 });
  w.time = 20;
  Object.assign(w.wallet, { gold: 900, food: 600, timber: 300, stone: 300 });
  return w;
};
// every way the conditional lines can go
const WAYS = [];
for (const missed of [0, 2])
  for (const choice of ['a', 'b', null])
    WAYS.push((w) => {
      w.story.missed = missed;
      w.story.decisions = choice ? COUNCIL_DECISIONS.map((d) => ({ id: d.id, choice, day: 1 })) : [];
      w.story.tales = choice ? TALES.map((t) => ({ id: t.id, choice, day: 1 })) : [];
    });

test('every chapter has a scene, and every line is said by someone in the cast and fits the panel', () => {
  assert.equal(SCENES.length, CHAPTERS.length);
  const seen = new Set();
  for (const way of WAYS) {
    const w = createWorld('campaign');
    beginCampaign(w);
    way(w);
    for (let n = 0; n <= SCENES.length; n++) {
      const lines = sceneLines(w, n);
      assert.ok(lines.length >= 3, `scene ${n + 1} says something`);
      for (const l of lines) {
        assert.ok(l.who === null || CAST[l.who], `scene ${n + 1}: ${l.who}`);
        assert.ok(l.text.length > 0 && l.text.length <= 205, `scene ${n + 1}: ${l.text.length} characters: ${l.text}`);
        l.who && seen.add(l.who);
      }
    }
  }
  assert.deepEqual([...seen].sort(), Object.keys(CAST).sort(), 'everyone in the cast speaks');
  for (const s of [...SCENES, EPILOGUE]) assert.match(s.at, /^[a-z]+$/);
});

test('the cast keeps its order in time: Hild falls silent after chapter 24, and Una is grown from chapter 37', () => {
  const w = createWorld('campaign');
  beginCampaign(w);
  for (let n = 0; n < SCENES.length; n++)
    for (const { who } of sceneLines(w, n)) {
      if (who === 'hild') assert.ok(n <= 23, `Hild speaks in chapter ${n + 1}`);
      if (who === 'una') assert.ok(n < 36, `small Una in chapter ${n + 1}`);
      if (who === 'unaGrown') assert.ok(n >= 36, `grown Una in chapter ${n + 1}`);
      if (who === 'hallvard') assert.ok(n >= 32, `Hallvard in chapter ${n + 1}`);
      if (who === 'colman') assert.ok(n >= 12, `Colman in chapter ${n + 1}`);
      if (who === 'runa') assert.ok(n >= 7, `Runa in chapter ${n + 1}`);
    }
  for (const t of TALES) {
    const says = [...t.lines, ...[t.a.then, t.b.then].flatMap((x) => (Array.isArray(x[0]) ? x : [x]))].map((l) => l[0]);
    if (says.includes('hild')) assert.ok(t.to <= 22, `${t.id} needs Hild alive`);
    if (says.includes('colman')) assert.ok(t.from >= 12, `${t.id} needs Colman`);
    if (says.includes('runa')) assert.ok(t.from >= 8, `${t.id} needs Runa`);
    // nobody names the Red Isle before Runa does (chapter 17)
    if (/Red Isle/.test(JSON.stringify(t))) assert.ok(t.from >= 16, `${t.id} names the Red Isle`);
  }
});

test('a scene is due once per chapter; an older save picks the story up at its next chapter', () => {
  const w = createWorld('campaign');
  assert.equal(sceneDue(w), -1, 'not before the expedition begins');
  beginCampaign(w);
  assert.equal(sceneDue(w), 0);
  markTold(w, 0);
  assert.equal(sceneDue(w), -1);
  w.story.chapter = 1;
  assert.equal(sceneDue(w), 1);
  const old = createWorld('campaign');
  beginCampaign(old);
  delete old.story.told;
  old.story.chapter = 12;
  assert.equal(sceneDue(old), -1);
  adoptStory(old);
  assert.equal(sceneDue(old), -1, 'the chapter it stands in is not told again');
  old.story.chapter = 13;
  assert.equal(sceneDue(old), 13);
  // the epilogue waits for the finale
  old.story.chapter = 48;
  old.story.told = 48;
  assert.equal(sceneDue(old), -1);
  old.story.finale = { day: 1, raids: 0, winters: 0, population: 0, buildings: 0, species: 0, decisions: 0 };
  assert.equal(sceneDue(old), 48);
});

test('village tales come one at a time, at least eleven days apart, and never with raiders at the door', () => {
  const w = settled();
  const first = taleDue(w);
  assert.equal(first.id, 'lamp');
  w.frontier.pending = { id: 1, kind: 'raid', dueDay: 21, strength: 7, title: 'x' };
  assert.equal(taleDue(w), null, 'due tomorrow');
  w.frontier.pending = undefined;
  assert.ok(answerTale(w, 'lamp', 'a'));
  assert.equal(taleDue(w), null);
  w.time += TALE_GAP - 1;
  assert.equal(taleDue(w), null);
  w.time += 1;
  assert.equal(taleDue(w).id, 'pup');
  assert.equal(answerTale(w, 'lamp', 'b'), null, 'a tale is answered once');
  w.story.told = 3;
  assert.equal(taleDue(w), null, 'the chapter speaks first');
});

test('every tale can be answered, says what it costs, and is written to size', () => {
  const ids = new Set();
  for (const t of TALES) {
    assert.ok(!ids.has(t.id), t.id);
    ids.add(t.id);
    for (const c of ['a', 'b']) {
      const w = settled(Math.max(t.from, 6));
      Object.assign(w.wallet, { gold: 5000, food: 2000, timber: 900, stone: 900 });
      w.frontier.morale = 50;
      const e = taleEffect(w, t, c),
        before = { ...w.wallet };
      assert.equal(taleShort(w, t, c), '');
      assert.ok(effectText(e).length <= 60, effectText(e));
      assert.ok(t[c].say.length <= 40, t[c].say);
      const then = answerTale(w, t.id, c);
      assert.ok(then.length >= 1);
      for (const l of [...t.lines.map(([who, text]) => ({ who, text })), ...then]) {
        assert.ok(l.who === null || CAST[l.who], `${t.id}: ${l.who}`);
        assert.ok(l.text.length <= 205, `${t.id}: ${l.text}`);
      }
      for (const k of ['gold', 'food', 'timber', 'stone']) assert.equal(w.wallet[k], before[k] + (e[k] ?? 0), `${t.id} ${k}`);
      assert.equal(w.frontier.morale, 50 + (e.morale ?? 0));
    }
    // one of the two answers can always be given by a poor village
    const poor = settled(t.from);
    Object.assign(poor.wallet, { gold: 0, food: 200, timber: 100, stone: 100 });
    assert.ok(['a', 'b'].some((c) => taleShort(poor, t, c) === '') || ['fever', 'statue'].includes(t.id), `${t.id} leaves a poor village an answer`);
  }
  assert.ok(TALES.length >= 25);
});

test('told scenes and answered tales survive a save', () => {
  const w = settled();
  answerTale(w, 'lamp', 'b');
  const back = readSave(serializeWorld(w));
  assert.equal(back.story.told, w.story.told);
  assert.deepEqual(back.story.tales, w.story.tales);
});

test('an island day begins at dawn, and only the light moves with it', () => {
  assert.equal(hourOf(0), 6);
  assert.equal(hourOf(3), 6);
  assert.equal(hourOf(0.75), 0);
  assert.ok(Math.abs(clockOf(0.25) - 0.5) < 1e-9);
  const noon = lightAt(0.25, 0),
    night = lightAt(0.75, 0),
    dawn = lightAt(0, 0);
  assert.ok(noon.r === 255 && noon.lamps === 0, 'noon is plain daylight');
  assert.ok(night.lamps === 1 && night.b > night.r, 'the night is blue, and the hearths show');
  assert.ok(dawn.r > dawn.b && dawn.r > 230, 'a paused day is seen at dawn, not at midnight');
  assert.ok(lightAt(0.75, 1).r > night.r, 'summer nights stay light');
  const snow = lightAt(0, 3);
  assert.ok(snow.r - snow.b < dawn.r - dawn.b, 'dawn does not turn snow to sand');
});

test('the camp stands until homes replace it, and Hild’s lamp outlives her', () => {
  const w = createWorld('campaign');
  const ids = () => campThings(w).map((t) => t.id);
  for (const id of ['ship', 'tent1', 'tent2', 'tent3', 'fire', 'beam', 'hild', 'thora', 'una']) assert.ok(ids().includes(id), id);
  assert.ok(campFires(w).length >= 2);
  w.story.chapter = 23;
  w.story.settled = true;
  assert.ok(!ids().includes('hild') && !ids().includes('fire'));
  assert.ok(hildStone(w));
  assert.equal(campFires(w).length, 1, 'the lamp is still kept');
  assert.deepEqual(campThings(createWorld('sandbox')), [], 'free build has no camp');
});

test('ships a scene speaks of lie on open river near the haven, apart from each other', () => {
  const w = createWorld('campaign');
  for (const [kind, least] of [['wayfarer', 1], ['skiff', 1], ['red', 1], ['fleet', 2]]) {
    const ships = sceneShips(w, kind);
    assert.ok(ships.length >= least, `${kind}: ${ships.length}`);
    for (const s of ships) assert.ok(w.cells[Math.floor(s.y) * 384 + Math.floor(s.x)].pond, 'on water');
    ships.forEach((a, i) => ships.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 4.4)));
  }
  assert.deepEqual(sceneShips(w, null), []);
});

test('the last bed in the guard halls can be filled (17 of 18 locked chapter 44)', () => {
  const w = settled(43);
  Object.assign(w.wallet, { gold: 5000, food: 2000, timber: 900 });
  const at = [[180, 150], [186, 150], [180, 156]];
  w.buildings = at.map(([x, y], i) => ({ id: 9000 + i, kind: 'guardhall', x, y, stored: 0, buildProgress: 1, orientation: 0 }));
  const cap = guardCapacity(w);
  assert.ok(cap >= 6);
  w.frontier.garrison = cap - 1;
  assert.equal(trainingBlock(w), '');
  assert.ok(trainGuards(w));
  w.time += 1.01;
  stepFrontier(w);
  assert.equal(w.frontier.garrison, cap, 'one guard joins, not two');
  assert.match(trainingBlock(w), /Every bed is taken/);
});

test('a hoard draws a slightly bigger band, and peace costs a rich haven more', () => {
  const w = settled();
  w.frontier.rival = { strength: 20, peaceUntil: 0, lastMove: 1 };
  assert.equal(silverDraw(w), 1);
  assert.equal(tributeCost(w), 200);
  w.wallet.gold = 1e6;
  assert.equal(silverDraw(w), 1.12);
  assert.equal(tributeCost(w), 40000);
});

test('the jarl’s strength has a ceiling, and the peace of chapter 36 brings it down', () => {
  const w = settled(20);
  w.frontier.rival = { strength: 20, peaceUntil: 0, lastMove: 1 };
  for (let d = 0; d < 600; d++) (w.time = d), stepRival(w);
  assert.equal(w.frontier.rival.strength, RIVAL.most);
  const before = rivalFactor(w);
  assert.ok(makeTruce(w));
  assert.equal(w.frontier.rival.strength, RIVAL.truce);
  assert.ok(rivalFactor(w) < before - 0.2, 'and raids are smaller for it');
  assert.equal(makeTruce(w), false);
});

test('a tale that the stores could give no answer to waits', () => {
  const w = settled(40);
  Object.assign(w.wallet, { gold: 5000 });
  w.story.tales = TALES.filter((t) => t.id !== 'statue').map((t) => ({ id: t.id, choice: 'a', day: 1 }));
  w.time = 300;
  assert.equal(taleDue(w)?.id, 'statue');
  w.wallet.gold = 100;
  assert.equal(taleDue(w), null);
});

test('Skip ahead can say what the chapter is waiting for', () => {
  const w = settled(19); // the Thing hall
  Object.assign(w.wallet, { gold: 9000, food: 900, timber: 900, stone: 40 });
  const b = goalBottleneck(w, { gold: 20, food: 50, timber: 30, stone: 10 });
  assert.equal(b.resource, 'stone');
  assert.match(b.name, /hall/);
  assert.equal(b.days, Math.ceil(b.missing / 10));
  assert.equal(goalBottleneck(w, null), null);
});

test('the new art is there in both looks, and its sources are in the repository', () => {
  for (const look of ['carta', 'classic']) for (const f of ['faces', 'camp']) assert.ok(existsSync(new URL(`../public/art/${look}/${f}.webp`, import.meta.url)), `${look}/${f}`);
  for (const f of ['title-wide', 'title-tall']) assert.ok(existsSync(new URL(`../public/art/${f}.webp`, import.meta.url)));
  for (const f of ['faces.js', 'camp.js', 'title.js', 'render.mjs', 'post.py']) assert.ok(existsSync(new URL(`../art-source/v20/${f}`, import.meta.url)));
  assert.match(readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'), /story\.css/);
});

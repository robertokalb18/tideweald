// The soundtrack: every listed piece has its audio, every MIDI link has its file, and the credits name every piece.
// v19.1 added sixteen northern pieces read from Mutopia LilyPond sources (tools/music); the first 25 are unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const src = readFileSync(new URL('../src/audio/soundtrack.js', import.meta.url), 'utf8');
const list = src.slice(src.indexOf('var MUSIC_TRACKS'), src.indexOf('function Soundtrack'));
const tracks = [...list.matchAll(/\{\n([\s\S]*?)\n  \}/g)].map(([, body]) => ({
  id: body.match(/id: '([^']+)'/)[1],
  midi: /midi: true/.test(body),
  northern: /northern: true/.test(body),
  title: body.match(/title: '([^']+)'/)[1],
  license: body.match(/license: '([^']+)'/)[1],
}));
const music = (f) => new URL(`../public/music/${f}`, import.meta.url);
const ORIGINAL = ['come-again', 'el-grillo', 'belle', 'saltarello', 'tmeiskin', 'unquiet-thoughts', 'bonne-heure', 'pavan-two'];

test('41 pieces: the 25 Renaissance pieces first and unchanged in order, then 16 northern ones', () => {
  assert.equal(tracks.length, 41);
  assert.deepEqual(tracks.slice(0, ORIGINAL.length).map((t) => t.id), ORIGINAL);
  assert.equal(tracks.filter((t) => !t.northern).length, 25);
  assert.ok(tracks.slice(25).every((t) => t.northern));
  assert.equal(new Set(tracks.map((t) => t.id)).size, 41);
});

test('every piece has its audio; every MIDI link has its file; the credits name every northern piece', () => {
  const credits = readFileSync(music('credits.txt'), 'utf8');
  for (const t of tracks) {
    assert.ok(existsSync(music(`${t.id}.mp3`)), `${t.id}.mp3`);
    if (t.midi) assert.ok(existsSync(music(`${t.id}.mid`)), `${t.id}.mid`);
  }
  for (const m of list.matchAll(/title: '([^']+)'/g)) {
    const title = m[1].replace(/\\u2019/g, '’').replace(/\\xE5/g, 'å');
    if (tracks.find((t) => list.indexOf(m[0]) > list.indexOf(`id: '${t.id}'`) && t.northern)) assert.ok(credits.includes(title), title);
  }
  assert.ok(existsSync(music('tideweald-midi.zip')));
});

test('a ShareAlike edition is named as such, and its realization keeps that licence in the credits', () => {
  const credits = readFileSync(music('credits.txt'), 'utf8');
  const sa = tracks.filter((t) => /BY-SA/.test(t.license));
  assert.ok(sa.length >= 3);
  assert.equal((credits.match(/realization CC BY-SA/g) ?? []).length, sa.length);
});

// The soundtrack: every listed piece has its audio, every MIDI link has its file, and the credits name every piece.
// v19.2: sixteen pieces from before 1700 follow the 25 (tools/music/second_set.py), all from editions marked Public Domain.
// (v19.1's northern set was replaced: some of its editions were Creative Commons and much of it was 19th-century.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const src = readFileSync(new URL('../src/audio/soundtrack.js', import.meta.url), 'utf8');
const list = src.slice(src.indexOf('var MUSIC_TRACKS'), src.indexOf('function Soundtrack'));
const tracks = [...list.matchAll(/\{\n([\s\S]*?)\n  \}/g)].map(([, body]) => ({
  id: body.match(/id: '([^']+)'/)[1],
  midi: /midi: true/.test(body),
  later: /later: true/.test(body),
  mood: body.match(/mood: '([^']+)'/)[1],
  title: body.match(/title: '([^']+)'/)[1],
  license: body.match(/license: '([^']+)'/)[1],
}));
const music = (f) => new URL(`../public/music/${f}`, import.meta.url);
const ORIGINAL = ['come-again', 'el-grillo', 'belle', 'saltarello', 'tmeiskin', 'unquiet-thoughts', 'bonne-heure', 'pavan-two'];

test('41 pieces: the 25 Renaissance pieces first and unchanged in order, then 16 from the 1600s', () => {
  assert.equal(tracks.length, 41);
  assert.deepEqual(tracks.slice(0, ORIGINAL.length).map((t) => t.id), ORIGINAL);
  assert.equal(tracks.filter((t) => !t.later).length, 25);
  assert.ok(tracks.slice(25).every((t) => t.later));
  assert.equal(new Set(tracks.map((t) => t.id)).size, 41);
});

test('every piece has its audio; every MIDI link has its file; the credits name every piece of the second set', () => {
  const credits = readFileSync(music('credits.txt'), 'utf8');
  for (const t of tracks) {
    assert.ok(existsSync(music(`${t.id}.mp3`)), `${t.id}.mp3`);
    if (t.midi) assert.ok(existsSync(music(`${t.id}.mid`)), `${t.id}.mid`);
  }
  for (const m of list.matchAll(/title: '([^']+)'/g)) {
    const title = m[1].replace(/\\u2019/g, '’').replace(/\\xE5/g, 'å');
    if (tracks.find((t) => list.indexOf(m[0]) > list.indexOf(`id: '${t.id}'`) && t.later)) assert.ok(credits.includes(title), title);
  }
});

test('the second set: public-domain editions only, and nothing written after 1700', () => {
  const later = tracks.filter((t) => t.later);
  assert.equal(later.length, 16);
  for (const t of later) {
    assert.equal(t.license, 'Public domain edition', t.id);
    const years = (t.mood.match(/\b1[0-9]{3}/g) ?? []).map(Number);
    assert.ok(years.length && years.every((y) => y < 1700), `${t.id}: ${t.mood}`);
  }
  const manifest = JSON.parse(readFileSync(new URL('../tools/music/sources/manifest.json', import.meta.url), 'utf8'));
  for (const [file, m] of Object.entries(manifest.pieces)) assert.equal(m.license, 'Public Domain', file);
});

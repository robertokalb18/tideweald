# The soundtrack (v19.2)

Forty-one pieces in two sets. Both play only notes written in a published score: nothing is composed, no harmony
or bass line is added, and no sampled recording is used. Tempo, instruments, balance and exact whole-piece
repeats are the interpretive choices. Full provenance is in `public/music/credits.txt`.

**The Renaissance consort (25 pieces, unchanged since v16.11).** Dowland, Josquin, Arbeau, Tallis, de Monte and
others, c. 1470–1612. Fifteen of them have their MIDI in `public/music/*.mid` again (restored from the v14
realizations whose audio is byte-identical to the current files); the other ten never had MIDI in this repository,
so only pieces with a file carry `midi: true` in `MUSIC_TRACKS`. The hosted artifact serves audio only (it refuses
.mid and .zip), so the dialog points to the repository for MIDI and sources instead of offering download links.

**The second set (16 pieces, v19.2).** Music written before 1700, from editions Mutopia marks Public Domain only:
*Old Simon the King*, Mr Powlwheel's *Division on a Ground* and Thomas Baltzar's *Prelude* from Playford's *Division
Violin* (1685); Gaspar Sanz's *Preludio* (1674); two sonatas from Johann Pezel's *Hora decima* (1670) and Daniel
Speer's brass sonata (1685); Banchieri's *Suonate* 3–6 from *L'organo suonarino* (1605, after the two already in
the consort); Scheidemann's *Praeambula* 4 and 5, Weckmann's *Fantasia*, Buxtehude's *Toccata* BuxWV 155 and Muffat's
*Toccata prima* (1690). Realizations are CC BY 4.0. In v19.3 three of the keyboard pieces moved from the organ to
consort instruments (the third review found the set leaned on the organ); Buxtehude and Muffat stay on the organ.

v19.1 briefly had a northern set (Swedish polskas of 1814, Halvorsen, Grieg). The owner asked for public domain and
old: several of those editions were Creative Commons and the music was 19th-century, so v19.2 replaced all sixteen.
`tests/music.test.js` now holds the second set to public-domain editions and pre-1700 dates.

## How the second set is made

    python3 tools/music/verify.py <dir of Renaissance .ly + publisher .mid>   # checks the reader
    python3 tools/music/second_set.py [id ...]                                # reads, arranges, renders

- `tools/music/sources/` holds unmodified copies of the LilyPond files and `manifest.json` (Mutopia commit,
  piece numbers, licences, maintainers).
- `tools/music/ly2notes.py` reads the LilyPond subset these editions use. Against the fifteen Renaissance
  editions that ship publisher MIDI it reproduces ten note for note; five more differ only where two voices of a
  staff share a note (now merged, as LilyPond does) and one where a guitar harmonic is notated. Things that took
  care: Italian note names; `\relative` is resolved in written order before repeats unfold; grace notes take no time but move the
  relative reference; pitched rests move it too; `\transposition`, `\partcombine`, German note names.
- `tools/music/second_set.py` gives ensemble parts one instrument each; on a keyboard staff the highest note at each
  moment goes to the melody instrument and the rest of the staff to another, the lower (and pedal) staff to the bass.
  In the two Division Violin grounds the bass, printed once in the book, is played under each division. An assertion
  makes sure every written note lands in exactly one part, and that every edition is marked Public Domain. Short
  pieces repeat whole until they last at least 95 seconds.
- Audio is numpy additive synthesis at 32 kHz, 112 kbit/s MP3, loudness matched to the consort (about −17.5 LUFS).

`tests/music.test.js` checks that every listed piece has its MP3, every MIDI link has its file and the credits name
every piece of the second set.

No one has listened to these renders on a device yet; the notes were checked against the scores by reading
(first bars of several pieces), not by ear.

## v19.4: richer instruments, same size

All 41 pieces were re-rendered with `tools/music/synth.py` (`consort.py` for the first 25, `second_set.py` for the
rest). The MP3s keep their length and bit rate, so the download and the memory in play are unchanged (85.8 MB of
audio before, 86.0 after: each render's tail is half a second longer); only the rendering takes longer (about four
and a half minutes for all of them). The models: Karplus-Strong plucked strings (a harpsichord sounds two unison
strings a few cents apart), bowed strings through fixed body resonances with bow noise and a delayed vibrato, breath
noise around the note for recorder and flute, a lip-up and growing brightness for cornett and sackbut, a chiff for
the organ, a computed small-hall reverberation, and a few milliseconds and per cent of seeded humanising. A soft
knee above 0.55 keeps plucked attacks from setting a solo piece's level (it peaked first and left lute and harp
pieces 2 dB quiet).

The first 25 scores are frozen in `tools/music/consort/*.json`: fifteen from the v14 arrangement of the publishers'
MIDI, ten read once from the Mutopia LilyPond sources in `tools/music/consort-sources/` with the tempo recovered from
each v16 MP3's length (every new render is the old length plus half a second). `ly2notes.py` gained two things for
them: a voice outside any staff gets a staff of its own (the de Monte editions), and a Scheme music function's
arguments are skipped unless it hands its music back (the incipits). It now reproduces 16 of the 17 publisher MIDI
files note for note (the 17th notates guitar harmonics).

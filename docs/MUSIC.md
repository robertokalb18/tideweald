# The soundtrack (v19.1)

Forty-one pieces in two sets. Both play only notes written in a published score: nothing is composed, no harmony
or bass line is added, and no sampled recording is used. Tempo, instruments, balance and exact whole-piece
repeats are the interpretive choices. Full provenance is in `public/music/credits.txt`.

**The Renaissance consort (25 pieces, unchanged since v16.11).** Dowland, Josquin, Arbeau, Tallis, de Monte and
others, c. 1470–1612. Fifteen of them have their MIDI in `public/music/*.mid` again (restored from the v14
realizations whose audio is byte-identical to the current files); the other ten never had MIDI in this repository,
so only pieces with a file carry `midi: true` in `MUSIC_TRACKS`. The hosted artifact serves audio only (it refuses
.mid and .zip), so the dialog points to the repository for MIDI and sources instead of offering download links.

**The northern set (16 pieces, new).** Chosen for an island of Norse settlers: ten Swedish polskas and a gånglåt
from *Traditioner af Swenska Folk-Dansar* (1814–15), the ballad *Lindormen* (*Svenska fornsånger*, 1837), the
Norwegian *Halling* and *Bruralåt* in Johan Halvorsen's 1895 settings, and Grieg's *Lualåt*, *Åse's Death* and
*In the Hall of the Mountain King*. All are Mutopia editions; licences are per piece (public domain, CC BY 2.5,
CC BY-SA 2.5, CC BY-SA 3.0). A realization of a ShareAlike edition carries that licence.

## How the northern set is made

    python3 tools/music/verify.py <dir of Renaissance .ly + publisher .mid>   # checks the reader
    python3 tools/music/nordic.py [id ...]                                    # reads, arranges, renders

- `tools/music/sources/` holds unmodified copies of the LilyPond files and `manifest.json` (Mutopia commit,
  piece numbers, licences, maintainers).
- `tools/music/ly2notes.py` reads the LilyPond subset these editions use. Against the fifteen Renaissance
  editions that ship publisher MIDI it reproduces ten note for note; five more differ only where two voices of a
  staff share a note (now merged, as LilyPond does) and one where a guitar harmonic is notated. Things that took
  care: `\relative` is resolved in written order before repeats unfold; grace notes take no time but move the
  relative reference; pitched rests move it too; `\transposition`, `\partcombine`, German note names.
- `tools/music/nordic.py` splits each piano staff: the highest note at each moment goes to the melody instrument,
  the other notes of the staff to a plucked one, the lower staff to low strings. A test inside makes sure every
  written note lands in exactly one part. Short pieces repeat whole until they last at least 95 seconds.
- Audio is numpy additive synthesis at 32 kHz, 112 kbit/s MP3, loudness matched to the consort (about −17.5 LUFS).

`tests/music.test.js` checks that every listed piece has its MP3, every MIDI link has its file, the credits name
every northern piece and ShareAlike licences are carried through.

No one has listened to these renders on a device yet; the notes were checked against the scores by reading
(first bars of several pieces), not by ear.

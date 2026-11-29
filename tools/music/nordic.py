"""The northern pieces (v19.1): Scandinavian folk dances and songs, and Grieg, realized from Mutopia LilyPond editions.

    python3 tools/music/nordic.py            reads, arranges and renders every piece
    python3 tools/music/nordic.py polska-1-1 renders one

Sources: tools/music/sources/*.ly, unmodified copies from github.com/MutopiaProject/MutopiaProject (commit in
sources/manifest.json). ly2notes.py reads them (it reproduces the publisher MIDI of ten Renaissance editions
note for note; see verify.py). Every written note is played and nothing is added: no harmony, no bass line, no
drone, no ornament. What is chosen here: tempo, which instrument plays which staff, balance, and exact repeats
of the whole piece. On a piano staff the highest note at each moment is given to the melody instrument and the
other notes of that staff to a plucked instrument; that only splits the written notes between two players.

Writes public/music/<id>.mp3 and public/music/<id>.mid, and prints the soundtrack entries.
"""
import json
import math
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from ly2notes import read_score  # noqa: E402
import midi  # noqa: E402

ROOT = HERE.parents[1]
OUT = ROOT / 'public/music'
SRC = HERE / 'sources'
SR = 32000
MIN_SECONDS = 95

NAMES = {'fiddle': 'Fiddle', 'flute': 'Willow flute', 'lyre': 'Lyre', 'harp': 'Harp', 'bass': 'Low bowed strings',
         'horn': 'Horn', 'viol': 'Viol'}
PROGRAM = {'fiddle': 40, 'flute': 73, 'lyre': 46, 'harp': 46, 'bass': 42, 'horn': 69, 'viol': 41}
PARTIALS = {
    'fiddle': [1, .52, .34, .24, .16, .11, .08, .05],
    'viol': [1, .38, .22, .15, .09, .06],
    'flute': [1, .06, .045, .012],
    'lyre': [1, .36, .16, .07, .03, .015],
    'harp': [1, .29, .12, .045, .02],
    'bass': [1, .3, .17, .08],
    'horn': [1, .62, .38, .2, .11, .05],
}
PLUCKED = {'lyre': .85, 'harp': .78}
# role -> (velocity, gain, pan)
ROLE = {'melody': (78, .40, .46), 'inner': (56, .20, .70), 'bass': (64, .30, .30), 'second': (66, .30, .62)}

SWEDISH = 'Traditioner af Swenska Folk-Dansar'
# id, source, title, mood, bpm, layout, instruments per role, mutopia piece number, licence of the edition
#   layout 'piano': [treble staff, bass staff] -> melody (skyline of the treble), inner (rest of the treble), bass
#   layout 'staves': each part is one role in order
PIECES = [
    ('polska-norrbotten', 'traditioner_af_swenska_folk_dansar.1.1.ly', 'Polska from Norrbotten',
     f'Swedish folk dance · {SWEDISH}, 1814', 104, 'piano', {'melody': 'fiddle', 'inner': 'lyre', 'bass': 'bass'}, 815),
    ('polska-dalarna', 'traditioner_af_swenska_folk_dansar.1.9.ly', 'Polska from Dalarna',
     f'Swedish folk dance · {SWEDISH}, 1814', 100, 'piano', {'melody': 'flute', 'inner': 'harp', 'bass': 'bass'}, 831),
    ('polska-uppland', 'traditioner_af_swenska_folk_dansar.1.17.ly', 'Polska from Uppland',
     f'Swedish folk dance · {SWEDISH}, 1814', 104, 'piano', {'melody': 'fiddle', 'inner': 'harp', 'bass': 'bass'}, 858),
    ('polska-ostergotland', 'traditioner_af_swenska_folk_dansar.1.31.ly', 'Polska from Östergötland',
     f'Swedish folk dance · {SWEDISH}, 1814', 92, 'piano', {'melody': 'flute', 'inner': 'lyre', 'bass': 'bass'}, 824),
    ('polska-bright', 'traditioner_af_swenska_folk_dansar.2.30.ly', 'Polska in D',
     f'Östergötland · {SWEDISH}, 1814', 104, 'piano', {'melody': 'fiddle', 'inner': 'lyre', 'bass': 'bass'}, 839),
    ('ganglat-dalarna', 'traditioner_af_swenska_folk_dansar.3.8.ly', 'Gånglåt from Dalarna',
     f'Swedish walking tune · {SWEDISH}, 1815', 76, 'piano', {'melody': 'flute', 'inner': 'lyre', 'bass': 'bass'}, 881),
    ('polska-halsingland', 'traditioner_af_swenska_folk_dansar.3.12.ly', 'Polska from Hälsingland',
     f'Swedish folk dance · {SWEDISH}, 1815', 100, 'piano', {'melody': 'fiddle', 'inner': 'harp', 'bass': 'bass'}, 870),
    ('polska-lappland', 'traditioner_af_swenska_folk_dansar.3.13.ly', 'Polska from Lappland',
     f'Swedish folk dance · {SWEDISH}, 1815', 96, 'piano', {'melody': 'flute', 'inner': 'harp', 'bass': 'bass'}, 871),
    ('polska-varmland', 'traditioner_af_swenska_folk_dansar.3.16.ly', 'Polska from Värmland',
     f'Swedish folk dance · {SWEDISH}, 1815', 100, 'piano', {'melody': 'fiddle', 'inner': 'lyre', 'bass': 'bass'}, 873),
    ('polska-smaland', 'traditioner_af_swenska_folk_dansar.3.18.ly', 'Polska from Småland',
     f'Swedish folk dance · {SWEDISH}, 1815', 100, 'piano', {'melody': 'flute', 'inner': 'lyre', 'bass': 'bass'}, 842),
    ('lindormen', 'lindormen.ly', 'Lindormen',
     'Swedish ballad · Svenska fornsånger, 1837', 84, 'piano', {'melody': 'viol', 'inner': 'harp', 'bass': 'bass'}, 885),
    ('halling', 'no1Halling.ly', 'Halling',
     'Norwegian folk dance · arr. Johan Halvorsen, 1895', 92, 'staves', {'melody': 'fiddle', 'inner': 'lyre', 'bass': 'bass'}, 1889),
    ('bruralaat', 'no2Bruralaat.ly', 'Bruralåt (bridal march)',
     'Norwegian folk tune · arr. Johan Halvorsen, 1895', 84, 'staves', {'melody': 'fiddle', 'inner': 'harp', 'bass': 'bass'}, 1890),
    ('lualat', '7-MountaineersSong.ly', 'Lualåt (The Mountaineer’s Song)',
     'Edvard Grieg · Moods, Op. 73 No. 7, 1905', 120, 'piano', {'melody': 'horn', 'inner': 'harp', 'bass': 'bass'}, 1628),
    ('ase', '02-lamortdase.ly', 'Åse’s Death',
     'Edvard Grieg · Peer Gynt, 1875 · Op. 46 No. 2', 50, 'piano3', {'melody': 'viol', 'inner': 'harp', 'bass': 'bass'}, 246),
    ('mountain-king', 'Dans_l_antre_du_roi_de_la_montagne.ly', 'In the Hall of the Mountain King',
     'Edvard Grieg · Peer Gynt, 1875 · Op. 46 No. 4', 126, 'piano', {'melody': 'viol', 'inner': 'lyre', 'bass': 'bass'}, 1888),
]


def arrange(parts, layout):
    """Returns {role: [(start, dur, pitch)]}. Every note of every part lands in exactly one role."""
    if layout == 'staves':  # violin, piano upper, piano lower
        roles = {'melody': parts[0], 'inner': parts[1] if len(parts) > 1 else [], 'bass': [n for p in parts[2:] for n in p]}
    else:
        treble = parts[0]
        lower = [n for p in parts[1:] for n in p]
        # skyline: a note is melody if no other treble note sounds above it when it starts
        by_start = {}
        for n in treble:
            by_start.setdefault(n[0], []).append(n)
        melody, inner = [], []
        sounding = []  # treble notes still sounding
        for s in sorted(by_start):
            sounding = [n for n in sounding if n[0] + n[1] > s + 1e-6]
            group = sorted(by_start[s], key=lambda n: -n[2])
            top = group[0]
            held_above = any(n[2] > top[2] for n in sounding)
            if held_above:
                inner.extend(group)
            else:
                melody.append(top)
                inner.extend(group[1:])
            sounding.extend(group)
        roles = {'melody': melody, 'inner': inner, 'bass': lower}
    total = sum(len(p) for p in parts)
    assert sum(len(v) for v in roles.values()) == total, 'a note was lost or doubled'
    return roles


def render(score, path_mp3):
    beat = 60 / score['bpm']
    data = np.zeros((int((score['beats'] * beat + 2.5) * SR), 2))
    for role, ins, notes in score['voices']:
        vel, gain, pan = ROLE[role]
        partials = PARTIALS[ins]
        pluck = ins in PLUCKED
        for b, d, p in notes:
            dur = d * beat
            release = .6 if pluck else .14
            n = int((dur + release) * SR)
            t = np.arange(n) / SR
            f = 440 * 2 ** ((p - 69) / 12)
            vib = .022 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(t * 2.5, 1) if ins in ('fiddle', 'viol', 'bass') else 0
            ph = 2 * np.pi * f * t + vib
            sig = sum(a * np.sin((k + 1) * ph + .05 * k) for k, a in enumerate(partials)) / sum(partials)
            if ins == 'lyre':
                sig = .85 * sig + .15 * np.sin(ph * 1.003) * np.exp(-t * 3)
            if ins == 'flute':
                sig = sig + .012 * np.sin(2 * np.pi * 1.7 * t) * sig  # a little breath movement, no added pitch
            attack = .004 if pluck else (.06 if ins == 'horn' else .035)
            env = np.minimum(t / attack, 1) * np.clip((dur + release - t) / release, 0, 1)
            if pluck:
                env *= np.exp(-t / PLUCKED[ins])
            else:
                env *= .86 + .14 * np.exp(-t * 5)
            sig *= env * (vel / 100) * gain
            start = int(b * beat * SR)
            end = min(len(data), start + n)
            sig = sig[:end - start]
            data[start:end, 0] += sig * math.sqrt(1 - pan)
            data[start:end, 1] += sig * math.sqrt(pan)
    for delay, g in [(.061, .08), (.127, .05), (.211, .03), (.34, .016), (.52, .008)]:
        n = int(delay * SR)
        data[n:] += data[:-n].copy()[:, ::-1] * g
    peak = np.max(np.abs(data))
    rms = np.sqrt(np.mean(data ** 2))
    data *= min(.85 / max(.001, peak), .105 / max(.001, rms))
    n = int(SR * .1); data[:n] *= np.linspace(0, 1, n)[:, None]
    n = int(SR * .8); data[-n:] *= np.linspace(1, 0, n)[:, None]
    with tempfile.TemporaryDirectory() as td:
        wav_path = Path(td) / 'r.wav'
        with wave.open(str(wav_path), 'wb') as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((np.clip(data, -1, 1) * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(wav_path), '-codec:a', 'libmp3lame', '-b:a', '112k',
                        '-metadata', 'title=' + score['title'], '-metadata', 'artist=Tideweald Consort', str(path_mp3)],
                       check=True)
    return len(data) / SR


def main(only):
    manifest = json.loads((SRC / 'manifest.json').read_text())
    entries = []
    for pid, src, title, mood, bpm, layout, ins, number in PIECES:
        meta = manifest['pieces'][src]
        parts, _ = read_score(SRC / src, unfold=True)
        if layout == 'piano3':  # piano staves plus a rhythmic staff that only marks the pedal: not played
            parts, layout = parts[:2], 'piano'
        roles = arrange(parts, layout)
        length = max(s + d for p in parts for s, d, _ in p)
        loops = max(1, math.ceil(MIN_SECONDS / (length * 60 / bpm)))
        voices = []
        for role in ('bass', 'inner', 'melody'):
            notes = [(s + k * length, d, p) for k in range(loops) for s, d, p in roles[role]]
            if notes:
                voices.append((role, ins[role], sorted(notes)))
        score = {'title': title, 'bpm': bpm, 'beats': length * loops, 'voices': voices}
        written = sum(len(p) for p in parts)
        independent = len([r for r in roles.values() if r])
        entries.append({
            'id': pid, 'title': title, 'mood': mood,
            'instruments': ' · '.join(NAMES[ins[r]] for r in ('melody', 'inner', 'bass') if roles[r]),
            'scoring': f'Written melody and accompaniment · {written} notes, played {loops}×' if loops > 1 else f'Written melody and accompaniment · {written} notes',
            'scoreUrl': f"https://www.mutopiaproject.org/cgibin/piece-info.cgi?id={meta['mutopiaId']}",
            'license': meta['license'],
            'midi': True,
        })
        if only and pid not in only:
            continue
        midi.write(OUT / f'{pid}.mid', 480, bpm, [[(s, d, p, ROLE[r][0]) for s, d, p in n] for r, _, n in voices],
                   names=[NAMES[i] for _, i, _ in voices], programs=[PROGRAM[i] for _, i, _ in voices])
        secs = render(score, OUT / f'{pid}.mp3')
        print(f'{pid}: {written} written notes, {independent} players, {loops}x, {secs:.0f} s', flush=True)
    (HERE / 'nordic-tracks.json').write_text(json.dumps(entries, ensure_ascii=False, indent=2) + '\n')
    write_credits(entries, manifest)
    write_zip()


MARK = 'THE NORTHERN SET'
REALIZED = {'Public Domain': 'CC BY 4.0', 'Creative Commons Attribution 2.5': 'CC BY 4.0',
            'Creative Commons Attribution-ShareAlike 2.5': 'CC BY-SA 2.5 (as the edition)',
            'Creative Commons Attribution-ShareAlike 3.0': 'CC BY-SA 3.0 (as the edition)'}


def write_credits(entries, manifest):
    path = OUT / 'credits.txt'
    text = path.read_text()
    if MARK in text:
        text = text[:text.index('=' * 8 + '\n' + MARK)].rstrip() + '\n'
    head = f'''
{'=' * 8}
{MARK} · added 29 November 2026 · {len(entries)} pieces

Scandinavian folk dances and songs, and three pieces by Edvard Grieg, from Mutopia
LilyPond editions. The tunes and Grieg's music are in the public domain. The notes,
melody and accompaniment alike, are the editions' own; nothing is added. Each piece
is played from a piano or violin-and-piano score: on a piano staff the highest note
at each moment goes to the melody instrument and the other notes of that staff to a
plucked one. Tempo, instruments, balance and exact whole-piece repeats are ours.

The LilyPond sources are unmodified copies from {manifest['repository']}
(commit {manifest['commit']}), kept in tools/music/sources/ with a manifest. They
were read by tools/music/ly2notes.py, which reproduces the publisher MIDI of ten of
the Renaissance editions above note for note (tools/music/verify.py). LilyPond's own
MIDI files could not be downloaded here.

Licences: the realization of a ShareAlike edition carries that edition's licence;
the others are CC BY 4.0. Changes: instrumental timbres, tempo, velocity, the split
of each piano staff between two instruments, whole-piece repetition and synthesis.

'''
    body = ''
    for e, (pid, src, *_rest) in zip(entries, PIECES):
        m = manifest['pieces'][src]
        body += (f"{e['title']} — {e['mood']}\n"
                 f"Edition: {m['license']} · {m['maintainer']} · source: {m['source']}\n"
                 f"{e['scoreUrl']}\n"
                 f"LilyPond: tools/music/sources/{src}\n"
                 f"{e['instruments']} · realization {REALIZED[m['license']]}\n\n")
    path.write_text(text.rstrip() + '\n' + head + body.rstrip() + '\n')


def write_zip():
    import zipfile
    with zipfile.ZipFile(OUT / 'tideweald-midi.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(OUT.glob('*.mid')):
            z.write(f, f.name)
        for f in sorted(SRC.iterdir()):
            z.write(f, 'northern-sources/' + f.name)
        for f in ('ly2notes.py', 'midi.py', 'verify.py', 'nordic.py'):
            z.write(HERE / f, 'tools/' + f)
        z.write(OUT / 'credits.txt', 'credits.txt')


if __name__ == '__main__':
    main(sys.argv[1:])

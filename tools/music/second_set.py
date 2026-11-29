"""The second set (v19.2): sixteen 17th-century and earlier pieces from public-domain Mutopia editions.

    python3 tools/music/second_set.py           reads, arranges and renders every piece
    python3 tools/music/second_set.py pezel-21  renders one

Only editions Mutopia marks Public Domain, of music composed before 1700. Sources: tools/music/sources/*.ly,
unmodified copies from github.com/MutopiaProject/MutopiaProject (commit in sources/manifest.json). ly2notes.py
reads them (it reproduces the publisher MIDI of ten Renaissance editions note for note; see verify.py).

Every written note is played and nothing is added: no harmony, no bass line, no drone, no ornament. Chosen here:
tempo, which instrument plays which staff, balance, and exact repeats of the whole piece. Two splits only divide
written notes between players: on a keyboard staff the highest note at each moment goes to the melody instrument
and the rest of that staff to another; a Division Violin ground, printed once in the book to be played under every
division, is played under every division.

Writes public/music/<id>.mp3 and <id>.mid, tools/music/second-set-tracks.json and the credits section.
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
import synth  # noqa: E402

ROOT = HERE.parents[1]
OUT = ROOT / 'public/music'
SRC = HERE / 'sources'
SR = 32000
MIN_SECONDS = 95

NAMES = {'fiddle': 'Fiddle', 'viol': 'Viol', 'bass': 'Bass viol', 'recorder': 'Recorder', 'flute': 'Flute',
         'harp': 'Harp', 'lute': 'Lute-like plucked strings', 'psaltery': 'Psaltery', 'cornett': 'Cornett',
         'sackbut': 'Sackbut', 'organ': 'Chamber organ', 'pedal': 'Organ pedal'}
PROGRAM = {'fiddle': 40, 'viol': 41, 'bass': 42, 'recorder': 74, 'flute': 73, 'harp': 46, 'lute': 24,
           'psaltery': 15, 'cornett': 56, 'sackbut': 57, 'organ': 19, 'pedal': 19}
PARTIALS = {
    'fiddle': [1, .52, .34, .24, .16, .11, .08, .05],
    'viol': [1, .38, .22, .15, .09, .06],
    'bass': [1, .3, .17, .08],
    'recorder': [1, .04, .14, .015, .035],
    'flute': [1, .045, .035, .012],
    'harp': [1, .29, .12, .045, .02],
    'lute': [1, .42, .2, .10, .045],
    'psaltery': [1, .42, .26, .12, .05],
    'cornett': [1, .55, .32, .16, .08, .04],
    'sackbut': [1, .7, .5, .32, .2, .12, .07],
    'organ': [1, .5, .28, .0, .12, .0, .06, .05],
    'pedal': [1, .55, .3, .1, .08],
}
PLUCKED = {'harp': .78, 'lute': .45, 'psaltery': .56}
BOWED = {'fiddle', 'viol', 'bass'}
# role -> (velocity, gain, pan)
ROLE = {'melody': (78, .38, .44), 'second': (70, .30, .64), 'inner': (60, .24, .72), 'bass': (66, .30, .28)}

DIV = 'The Division Violin (Playford, 1685)'
# id, source file, title, mood, bpm, layout, instruments per role
#   'keyboard'  [upper staff, lower staff(s)]: melody = highest note of the upper staff, inner = the rest of it,
#               bass = the lower staves. 'organ3' is the same with a pedal staff: inner also takes the middle staff.
#   'parts'     one part per role, in the order of the roles given
#   'solo'      everything to the melody instrument
#   'ground'    score 1 is the violin, score 2 the ground, played under each division
# v19.3: three keyboard pieces moved from the organ to the consort, so only two of the sixteen are organ (the third
# review found the set leaned on the organ).
PIECES = [
    ('old-simon', 'division-violin-04.ly', 'Old Simon the King', f'Anonymous · {DIV}', 132, 'ground',
     {'melody': 'fiddle', 'bass': 'bass'}),
    ('powlwheel', 'division-violin-03.ly', 'Division on a Ground', f'Mr Powlwheel · {DIV}', 104, 'ground',
     {'melody': 'fiddle', 'bass': 'bass'}),
    ('baltzar-prelude', 'division-violin-13.ly', 'A Prelude for the Violin', 'Thomas Baltzar · 1650s', 88, 'solo',
     {'melody': 'fiddle'}),
    ('sanz-preludio', 'sanz-1.ly', 'Preludio', 'Gaspar Sanz · 1674', 104, 'solo', {'melody': 'lute'}),
    ('pezel-21', 'PezeliusJ-sonata21.ly', 'Sonata 21', 'Johann Pezel · Hora decima, 1670', 168, 'parts',
     {'melody': 'cornett', 'second': 'cornett', 'bass': 'sackbut'}),
    ('pezel-24', 'PezeliusJ-sonata24.ly', 'Sonata 24', 'Johann Pezel · Hora decima, 1670', 96, 'parts',
     {'melody': 'cornett', 'second': 'sackbut', 'bass': 'sackbut'}),
    ('speer-sonata', 'sonata-speer.ly', 'Sonata in A minor', 'Daniel Speer · 1685', 108, 'parts',
     {'melody': 'cornett', 'second': 'cornett', 'inner': 'sackbut', 'bass': 'sackbut'}),
    ('suonata-terza', 'Reg1_Suon3.ly', 'Suonata terza, fuga grave', 'Adriano Banchieri · 1605', 126, 'keyboard',
     {'melody': 'recorder', 'inner': 'viol', 'bass': 'bass'}),
    ('suonata-quarta', 'Reg1_Suon4.ly', 'Suonata quarta, fuga cromatica', 'Adriano Banchieri · 1605', 120, 'keyboard',
     {'melody': 'flute', 'inner': 'harp', 'bass': 'bass'}),
    ('suonata-quinta', 'Reg1_Suon5.ly', 'Suonata quinta, fuga harmonica', 'Adriano Banchieri · 1605', 126, 'keyboard',
     {'melody': 'flute', 'inner': 'harp', 'bass': 'bass'}),
    ('suonata-sesta', 'Reg1_Suon6.ly', 'Suonata sesta, fuga triplicata', 'Adriano Banchieri · 1605', 132, 'keyboard',
     {'melody': 'recorder', 'inner': 'psaltery', 'bass': 'bass'}),
    ('scheidemann-4', 'HSpre4.ly', 'Praeambulum in D minor', 'Heinrich Scheidemann · c. 1630', 84, 'organ3',
     {'melody': 'recorder', 'inner': 'viol', 'bass': 'bass'}),
    ('scheidemann-5', 'HSpre5.ly', 'Praeambulum in D minor (no. 5)', 'Heinrich Scheidemann · c. 1630', 96, 'keyboard',
     {'melody': 'flute', 'inner': 'viol', 'bass': 'bass'}),
    ('weckmann-fantasia', 'MWfan.ly', 'Fantasia in D minor', 'Matthias Weckmann · c. 1650', 96, 'organ3',
     {'melody': 'viol', 'inner': 'lute', 'bass': 'bass'}),
    ('buxtehude-toccata', 'BuxWv155.ly', 'Toccata in D minor', 'Dieterich Buxtehude · BuxWV 155, c. 1680', 108, 'organ3',
     {'melody': 'organ', 'inner': 'organ', 'bass': 'pedal'}),
    ('muffat-toccata', 'GMT1.ly', 'Toccata prima', 'Georg Muffat · 1690', 92, 'keyboard',
     {'melody': 'organ', 'inner': 'organ', 'bass': 'pedal'}),
]


def skyline(staff):
    """Splits one staff: a note is melody if it is the highest to start at its moment and no note of the staff
    already sounding is above it. Returns (melody, rest)."""
    by_start = {}
    for n in staff:
        by_start.setdefault(n[0], []).append(n)
    melody, rest, sounding = [], [], []
    for s in sorted(by_start):
        sounding = [n for n in sounding if n[0] + n[1] > s + 1e-6]
        group = sorted(by_start[s], key=lambda n: -n[2])
        if any(n[2] > group[0][2] for n in sounding):
            rest.extend(group)
        else:
            melody.append(group[0])
            rest.extend(group[1:])
        sounding.extend(group)
    return melody, rest


def arrange(path, layout, roles_wanted):
    """Returns ({role: [(start, dur, pitch)]}, written note count, length in beats)."""
    if layout == 'ground':
        violin, _ = read_score(path, unfold=True, which=0)
        ground, _ = read_score(path, unfold=False, which=1)
        violin = [n for p in violin for n in p]
        ground = [n for p in ground for n in p]
        length = max(s + d for s, d, _ in violin)
        g = max(s + d for s, d, _ in ground)
        times = int(length // g)
        lead = length - times * g  # the violin's upbeat
        assert times >= 2 and lead < 4, (path, length, g)
        bass = [(lead + k * g + s, d, p) for k in range(times) for s, d, p in ground]
        return {'melody': violin, 'bass': bass}, len(violin) + len(ground), length
    parts, _ = read_score(path, unfold=True)
    written = sum(len(p) for p in parts)
    length = max(s + d for p in parts for s, d, _ in p)
    if layout == 'solo':
        roles = {'melody': [n for p in parts for n in p]}
    elif layout == 'parts':
        order = [r for r in ('melody', 'second', 'inner', 'bass') if r in roles_wanted]
        assert len(order) == len(parts), (path, len(parts), order)
        roles = dict(zip(order, parts))
    else:
        melody, rest = skyline(parts[0])
        if layout == 'organ3':
            assert len(parts) == 3, path
            roles = {'melody': melody, 'inner': rest + parts[1], 'bass': parts[2]}
        else:
            roles = {'melody': melody, 'inner': rest, 'bass': [n for p in parts[1:] for n in p]}
    assert sum(len(v) for v in roles.values()) == written, 'a note was lost or doubled'
    return roles, written, length


def render(score, path_mp3):
    beat = 60 / score['bpm']
    data = np.zeros((int((score['beats'] * beat + 2.5) * SR), 2))
    for role, ins, notes in score['voices']:
        vel, gain, pan = ROLE[role]
        partials = PARTIALS[ins]
        pluck = ins in PLUCKED
        for b, d, p in notes:
            dur = d * beat
            release = .6 if ins == 'harp' else .3 if pluck else .09 if ins in ('organ', 'pedal') else .14
            n = int((dur + release) * SR)
            t = np.arange(n) / SR
            f = 440 * 2 ** ((p - 69) / 12)
            vib = .022 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(t * 2.5, 1) if ins in BOWED else 0
            ph = 2 * np.pi * f * t + vib
            sig = sum(a * np.sin((k + 1) * ph + .05 * k) for k, a in enumerate(partials)) / sum(partials)
            if ins in ('organ', 'pedal'):  # a short chiff at the start of each pipe note
                sig = sig + .05 * np.sin(ph * 2.01) * np.exp(-t * 40)
            if ins in ('cornett', 'sackbut'):  # the brightness of a lip-blown note grows as it sounds
                bright = np.minimum(t / .08, 1)
                sig = sig * (.8 + .2 * bright)
            attack = .004 if pluck else .02 if ins in ('organ', 'pedal') else .04
            env = np.minimum(t / attack, 1) * np.clip((dur + release - t) / release, 0, 1)
            if pluck:
                env *= np.exp(-t / PLUCKED[ins])
            elif ins not in ('organ', 'pedal'):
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
    for pid, src, title, mood, bpm, layout, ins in PIECES:
        meta = manifest['pieces'][src]
        assert meta['license'] == 'Public Domain', (src, meta['license'])
        roles, written, length = arrange(SRC / src, layout, ins)
        loops = max(1, math.ceil(MIN_SECONDS / (length * 60 / bpm)))
        voices = []
        for role in ('bass', 'inner', 'second', 'melody'):
            notes = [(s + k * length, d, p) for k in range(loops) for s, d, p in roles.get(role, [])]
            if notes:
                voices.append((role, ins[role], sorted(notes)))
        played = [ins[r] for r in ('melody', 'second', 'inner', 'bass') if roles.get(r)]
        names = list(dict.fromkeys(NAMES[i] for i in played))
        entries.append({
            'id': pid, 'title': title, 'mood': mood, 'instruments': ' · '.join(names),
            'scoring': {'ground': 'Divisions over the printed ground', 'solo': 'Original solo writing',
                        'parts': f'Original harmony · {len(roles)} independent parts'}.get(
                layout, 'Original keyboard writing, shared between players'),
            'scoreUrl': f"https://www.mutopiaproject.org/cgibin/piece-info.cgi?id={meta['mutopiaId']}",
            'license': 'Public domain edition', 'midi': True,
        })
        if only and pid not in only:
            continue
        score = {'title': title, 'bpm': bpm, 'beats': length * loops, 'voices': voices}
        midi.write(OUT / f'{pid}.mid', 480, bpm, [[(s, d, p, ROLE[r][0]) for s, d, p in n] for r, _, n in voices],
                   names=[NAMES[i] for _, i, _ in voices], programs=[PROGRAM[i] for _, i, _ in voices])
        # v19.4: the instrument models in synth.py (the additive render() below is kept for comparison only)
        secs = synth.render(
            [{'ins': i, 'notes': [(s, d, p, ROLE[r][0]) for s, d, p in n], 'gain': ROLE[r][1], 'pan': ROLE[r][2]}
             for r, i, n in voices],
            bpm, length * loops, OUT / f'{pid}.mp3', title, seed=sum(map(ord, pid)))
        print(f'{pid}: {written} written notes, {loops}x, {secs:.0f} s', flush=True)
    (HERE / 'second-set-tracks.json').write_text(json.dumps(entries, ensure_ascii=False, indent=2) + '\n')
    write_credits(entries, manifest)


MARK = 'THE SECOND SET'


def write_credits(entries, manifest):
    path = OUT / 'credits.txt'
    text = path.read_text()
    if MARK in text:
        text = text[:text.index('=' * 8 + '\n' + MARK)].rstrip() + '\n'
    head = f'''
{'=' * 8}
{MARK} · added 29 November 2026 · {len(entries)} pieces

Seventeenth-century and earlier music (1605–1690): divisions from Playford's Division
Violin, brass sonatas by Pezel and Speer, Banchieri's organ fugues, North German organ
music by Scheidemann, Weckmann and Buxtehude, Muffat, and Sanz. Every edition is marked
Public Domain by Mutopia; every composition is centuries out of copyright. The notes,
melody and accompaniment alike, are the editions' own; nothing is added. Where one
keyboard staff is shared between two instruments, the highest note at each moment goes
to one and the rest of the staff to the other. In the two Division Violin grounds, the
bass printed once in the book is played under each division, as the book intends.
Tempo, instruments, balance and exact whole-piece repeats are ours.

The LilyPond sources are unmodified copies from {manifest['repository']}
(commit {manifest['commit']}), kept in tools/music/sources/ with a manifest. They
were read by tools/music/ly2notes.py, which reproduces the publisher MIDI of ten of
the Renaissance editions above note for note (tools/music/verify.py). LilyPond's own
MIDI files could not be downloaded here.

Tideweald's synthetic realizations of these pieces are released under CC BY 4.0.
Changes: instrumental timbres, tempo, velocity, the split of keyboard staves between
instruments, whole-piece repetition and synthesis.

'''
    body = ''
    for e, (pid, src, *_rest) in zip(entries, PIECES):
        m = manifest['pieces'][src]
        body += (f"{e['title']} — {e['mood']}\n"
                 f"Edition: {m['license']} · {m['maintainer']} · source: {m['source'] or 'not stated'}\n"
                 f"{e['scoreUrl']}\n"
                 f"LilyPond: tools/music/sources/{src}\n"
                 f"{e['instruments']}\n\n")
    path.write_text(text.rstrip() + '\n' + head + body.rstrip() + '\n')


if __name__ == '__main__':
    main(sys.argv[1:])

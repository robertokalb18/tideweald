"""The Renaissance consort (the first 25 pieces), re-rendered with the v19.4 instrument models in synth.py.

    python3 tools/music/consort.py            all 25
    python3 tools/music/consort.py belle      one

The notes do not change. Fifteen pieces come from the scores frozen in tools/music/consort/*.json (the v14
arrangement of the publishers' own MIDI files; those renders are byte-identical to the MP3s shipped since). The
other ten are read from their unmodified Mutopia LilyPond sources in tools/music/consort-sources/ by ly2notes.py,
with the parts, instruments, tempo and repeats of the v16 renders (tempo recovered from each MP3's length), and
are frozen the same way the first time this runs.
"""
import json
import math
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from ly2notes import read_score  # noqa: E402
import midi  # noqa: E402
import synth  # noqa: E402

ROOT = HERE.parents[1]
OUT = ROOT / 'public/music'
SCORES = HERE / 'consort'
SOURCES = HERE / 'consort-sources'
VELOCITY = [73, 66, 64, 61, 60]
GAIN = [.38, .28, .34, .23, .3]
PAN = [.42, .73, .50, .25, .6]
PROGRAM = {'recorder': 74, 'flute': 73, 'harpsichord': 6, 'harp': 46, 'viol': 41, 'bass': 42, 'lute': 24,
           'psaltery': 15, 'drum': 116}

# The ten pieces added on 29 September 2026: source, title, tempo, instruments per staff (as in soundtrack.js).
TEN = {
    'chiari-lumi': ('01-3-04.ly', 'Chi non sà come altrui duo chiari lumi', 100, ['recorder', 'lute', 'bass']),
    'vostro-fui': ('01-3-05.ly', 'Vostro fui, vostro son, e sarò vostro', 96, ['flute', 'psaltery', 'viol']),
    'lieta-ventura': ('01-3-09.ly', 'O mia lieta ventura, hor quale stella', 96, ['recorder', 'harp', 'viol']),
    'lieto-amante': ('01-3-14.ly', 'S’io odo alcun felice, e lieto amante', 104, ['flute', 'lute', 'bass']),
    'olmo': ('01-3-24.ly', 'Così d’un olmo sospirando a l’ombra', 84, ['recorder', 'psaltery', 'bass']),
    'silver-swan': ('SilverSwan.ly', 'The Silver Swan', 80, ['flute', 'recorder', 'viol', 'lute', 'bass']),
    'es-ist-ein-ros': ('es_ist_ein_ros_entsprungen.ly', 'Es ist ein Ros’ entsprungen', 84,
                       ['recorder', 'psaltery', 'viol', 'bass']),
    'suonata-prima': ('Reg1_Suon1.ly', 'Suonata prima, fuga plagale', 92, ['harpsichord', 'bass']),
    'suonata-seconda': ('Reg1_Suon2.ly', 'Suonata seconda, fuga triplicata', 96, ['psaltery', 'viol']),
    'old-hundredth': ('Old100.ly', 'Old Hundredth', 88, ['flute', 'viol']),
}


def freeze(pid):
    src, title, bpm, instruments = TEN[pid]
    parts, _ = read_score(SOURCES / src)
    assert len(parts) == len(instruments), (pid, len(parts))
    end = max(s + d for p in parts for s, d, _ in p)
    loops = max(1, math.ceil(95 / (end * 60 / bpm)))
    notes = sorted([s + k * end, d, p, part, 32 if instruments[part] == 'drum' else VELOCITY[part]]
                   for k in range(loops) for part, voice in enumerate(parts) for s, d, p in voice)
    score = {'id': pid, 'title': title, 'bpm': bpm, 'beats': end * loops, 'instruments': instruments, 'notes': notes,
             'from': f'tools/music/consort-sources/{src}, read by ly2notes.py; {loops} whole-score playing(s)'}
    (SCORES / f'{pid}.json').write_text(json.dumps(score, separators=(',', ':'), ensure_ascii=False))
    return score


def main(only):
    ids = sorted({p.stem for p in SCORES.glob('*.json')} | set(TEN))
    for pid in ids:
        if only and pid not in only:
            continue
        path = SCORES / f'{pid}.json'
        score = json.loads(path.read_text()) if path.exists() else freeze(pid)
        ins = score['instruments']
        voices = []
        for part, name in enumerate(ins):
            notes = [(b, d, p, v) for b, d, p, pt, *rest in score['notes'] if pt == part
                     for v in [rest[0] if rest else VELOCITY[part]]]
            voices.append({'ins': name, 'notes': notes, 'gain': GAIN[part], 'pan': PAN[part]})
        secs = synth.render(voices, score['bpm'], score['beats'], OUT / f'{pid}.mp3', score['title'],
                            seed=sum(map(ord, pid)))
        if not (OUT / f'{pid}.mid').exists():
            midi.write(OUT / f'{pid}.mid', 480, score['bpm'], [[(b, d, p, v) for b, d, p, v in x['notes']] for x in voices],
                       names=[x['ins'] for x in voices], programs=[PROGRAM[x['ins']] for x in voices])
        print(f"{pid}: {len(score['notes'])} notes, {secs:.0f} s", flush=True)


if __name__ == '__main__':
    main(sys.argv[1:])

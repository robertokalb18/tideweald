"""Compares ly2notes with the publisher MIDI files kept beside the Renaissance editions: same notes, same times.

    python3 tools/music/verify.py <renaissance-sources dir>
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from ly2notes import read_score
import midi

src = Path(sys.argv[1])
pairs = []
for ly in sorted(src.glob('*.ly')):
    if ly.name.endswith('.orig.ly'):
        continue
    stem = ly.name[:-3].replace('.mod', '')
    mid = src / f'{stem}.mid'
    if mid.exists():
        pairs.append((ly, mid))
ok = 0
for ly, mid in pairs:
    try:
        parts, bpm = read_score(ly)
    except Exception as e:
        print(f'FAIL {ly.name}: {e}')
        continue
    mine = sorted((round(s, 4), p, round(d, 4)) for part in parts for s, d, p in part)
    ref = sorted((round(s, 4), p, round(d, 4)) for _, s, d, p in midi.notes(mid))
    on_mine = sorted((s, p) for s, p, _ in mine)
    on_ref = sorted((s, p) for s, p, _ in ref)
    same_on = on_mine == on_ref
    same_all = mine == ref
    extra = len(set(on_mine) - set(on_ref)); missing = len(set(on_ref) - set(on_mine))
    ok += same_all
    print(f"{'OK  ' if same_all else 'ONS ' if same_on else 'DIFF'} {ly.name}: mine {len(mine)}, publisher {len(ref)}, missing {missing}, extra {extra}")
print(f'{ok} of {len(pairs)} identical')

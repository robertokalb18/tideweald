"""A minimal standard MIDI file reader and writer (format 0/1), so the music tools need no packages."""
import struct


def _varlen(data, i):
    v = 0
    while True:
        b = data[i]; i += 1
        v = (v << 7) | (b & 0x7F)
        if not b & 0x80:
            return v, i


def read(path):
    """Returns (ticks_per_beat, tracks); each track is a list of (tick, kind, data) events, kind in
    'on', 'off', 'tempo'. Note events carry (channel, pitch, velocity)."""
    data = open(path, 'rb').read()
    assert data[:4] == b'MThd'
    _, fmt, ntrk, division = struct.unpack('>IHHH', data[4:14])
    i = 8 + struct.unpack('>I', data[4:8])[0]
    tracks = []
    for _ in range(ntrk):
        assert data[i:i + 4] == b'MTrk', path
        size = struct.unpack('>I', data[i + 4:i + 8])[0]
        j, end, tick, status, events = i + 8, i + 8 + size, 0, 0, []
        while j < end:
            dt, j = _varlen(data, j); tick += dt
            b = data[j]
            if b == 0xFF:
                kind, j = data[j + 1], j + 2
                n, j = _varlen(data, j)
                if kind == 0x51:
                    events.append((tick, 'tempo', int.from_bytes(data[j:j + 3], 'big')))
                j += n
                continue
            if b in (0xF0, 0xF7):
                n, j = _varlen(data, j + 1); j += n
                continue
            if b & 0x80:
                status, j = b, j + 1
            hi, ch = status & 0xF0, status & 0x0F
            if hi in (0xC0, 0xD0):
                j += 1
                continue
            a, v = data[j], data[j + 1]; j += 2
            if hi == 0x90 and v:
                events.append((tick, 'on', (ch, a, v)))
            elif hi in (0x80, 0x90):
                events.append((tick, 'off', (ch, a, 0)))
        tracks.append(events)
        i = end
    return division, tracks


def notes(path):
    """[(track, start_beat, duration_beats, pitch)] for every note in the file."""
    ppq, tracks = read(path)
    out = []
    for t, events in enumerate(tracks):
        held = {}
        for tick, kind, d in events:
            if kind == 'on':
                held.setdefault((d[0], d[1]), []).append(tick)
            elif kind == 'off' and held.get((d[0], d[1])):
                at = held[(d[0], d[1])].pop(0)
                out.append((t, at / ppq, (tick - at) / ppq, d[1]))
    return out


def _vl(n):
    b = [n & 0x7F]
    n >>= 7
    while n:
        b.insert(0, (n & 0x7F) | 0x80); n >>= 7
    return bytes(b)


def write(path, ppq, bpm, parts, names=(), programs=()):
    """parts: list of lists of (start_beat, dur_beats, pitch, velocity). One track per part, channel = index."""
    def track(events):
        out, last = b'', 0
        for tick, msg in sorted(events, key=lambda e: (e[0], e[1][0] != 0x80 and e[1][0] & 0xF0 != 0x80)):
            out += _vl(tick - last) + msg; last = tick
        out += b'\x00\xff\x2f\x00'
        return b'MTrk' + struct.pack('>I', len(out)) + out
    tempo = int(round(60_000_000 / bpm))
    head = [(0, b'\xff\x51\x03' + tempo.to_bytes(3, 'big'))]
    chunks = [track(head)]
    for i, part in enumerate(parts):
        ch = i % 16
        ev = []
        if i < len(names):
            nm = names[i].encode('utf-8')
            ev.append((0, b'\xff\x03' + _vl(len(nm)) + nm))
        if i < len(programs):
            ev.append((0, bytes([0xC0 | ch, programs[i]])))
        for at, dur, pitch, vel in part:
            a, b = round(at * ppq), round((at + dur) * ppq)
            ev.append((a, bytes([0x90 | ch, pitch, vel])))
            ev.append((max(a + 1, b), bytes([0x80 | ch, pitch, 0])))
        chunks.append(track(ev))
    data = b'MThd' + struct.pack('>IHHH', 6, 1, len(chunks), ppq) + b''.join(chunks)
    open(path, 'wb').write(data)

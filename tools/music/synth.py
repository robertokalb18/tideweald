"""The soundtrack's instruments (v19.4). Sample-free: every sound is computed here from a model, so nothing is
downloaded and the game ships only the rendered MP3 (same length and bit rate as before, so the same size).

    from synth import render
    render(voices, bpm, beats, out_mp3, title, seed)

voices: [{'ins': name, 'notes': [(start_beat, dur_beats, pitch, velocity)], 'gain': g, 'pan': p}]

What makes them less plain than the v19 additive tones:
- plucked strings (harp, lute, psaltery, harpsichord, lyre) are Karplus-Strong strings: a burst of noise shaped by
  where the string is plucked, circulating in a damped delay line, so the bright attack dies into a round tone as
  a real string does. A harpsichord sounds two unison strings a few cents apart.
- bowed strings (fiddle, viol, bass viol) are a bowed sawtooth spectrum with a little bow noise at the start and a
  vibrato that only begins once the note is held, played through a wooden body (a few fixed resonances).
- the recorder and flute have breath: a little noise around the note's own pitch, strongest at the attack.
- cornett and sackbut start a few cents flat and lip up to pitch, and grow brighter as they swell.
- the chamber organ has a short chiff of wind at each pipe's start.
- everything plays in one small timber hall: a computed reverberation (no recorded impulse response).
- timing and loudness are humanised a little (a few milliseconds, a few per cent), from a fixed seed, so a piece
  renders the same every time. No note is added, removed or changed in pitch.
"""
import math
import subprocess
import tempfile
import wave
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy.signal import fftconvolve, sosfilt, butter

SR = 32000
PLUCKED = {'harp': (0.9965, 0.35, 0.42, 2.6), 'lute': (0.990, 0.55, 0.25, 1.5), 'psaltery': (0.9975, 0.25, 0.12, 2.2),
           'harpsichord': (0.9955, 0.15, 0.09, 1.9), 'lyre': (0.9940, 0.45, 0.30, 2.0)}
#           loss per period, low-pass blend (higher = darker), pluck position (fraction), longest ring (s)
BOWED = {'fiddle': (14, 0.32, [(290, 9, 0.5), (480, 7, 0.4), (1050, 5, 0.3), (2700, 4, 0.35)]),
         'viol': (9, 0.28, [(240, 9, 0.5), (420, 7, 0.45), (900, 5, 0.3), (2200, 4, 0.25)]),
         'bass': (6, 0.22, [(110, 10, 0.5), (230, 8, 0.45), (520, 6, 0.3), (1300, 5, 0.15)])}
#          vibrato depth (cents), bow-noise level, body resonances (Hz, Q, gain)
WINDS = {'recorder': ([1, .04, .14, .015, .035], 0.035, 4), 'flute': ([1, .045, .035, .012], 0.05, 9)}
#         partials, breath level, vibrato (cents)
BRASS = {'cornett': [1, .55, .32, .16, .08, .04], 'sackbut': [1, .7, .5, .32, .2, .12, .07]}
ORGAN = {'organ': [1, .5, .28, .0, .12, .0, .06, .05], 'pedal': [1, .55, .3, .1, .08]}


def _freq(p):
    return 440.0 * 2 ** ((p - 69) / 12)


@lru_cache(maxsize=4096)
def _string(ins, pitch, variant):
    """A long Karplus-Strong tone for this instrument and pitch (cached; notes take a slice of it)."""
    loss, dark, pos, ring = PLUCKED[ins]
    f = _freq(pitch)
    n = max(16, int(round(SR / f)))  # an integer delay line; the result is resampled to the exact pitch
    f0 = SR / (n + dark / 2)  # the averaging filter delays the loop by half a sample, scaled by the blend
    length = int(ring * SR * f / f0) + n
    rng = np.random.default_rng(pitch * 31 + variant * 7 + len(ins))
    burst = rng.uniform(-1, 1, n)
    # the pluck position: a comb that removes the harmonics with a node where the string is plucked
    k = max(1, int(n * pos))
    burst = burst - np.roll(burst, k)
    burst -= burst.mean()
    out = np.empty(length)
    prev = burst
    i = 0
    # lower strings lose energy more slowly per period; keep ring time similar across the range
    g = loss ** (n / 120)
    while i < length:
        m = min(n, length - i)
        out[i:i + m] = prev[:m]
        smooth = 0.5 * (prev + np.roll(prev, 1))
        prev = g * ((1 - dark) * prev + dark * smooth)
        i += n
    # resample to the true pitch
    t = np.arange(int(length * f0 / f)) * (f / f0)
    tone = np.interp(t, np.arange(length), out)
    return tone / (np.max(np.abs(tone[: int(0.05 * SR)])) + 1e-9)


@lru_cache(maxsize=2048)
def _breath(pitch, seconds):
    """Noise filtered to a band around the note (the air in a recorder or flute)."""
    n = int(seconds * SR)
    rng = np.random.default_rng(pitch)
    spec = np.fft.rfft(rng.standard_normal(n))
    fr = np.fft.rfftfreq(n, 1 / SR)
    f = _freq(pitch)
    spec *= np.exp(-0.5 * ((fr - 1.5 * f) / (0.9 * f)) ** 2) + 0.15 * np.exp(-0.5 * ((fr - 6000) / 2500) ** 2)
    out = np.fft.irfft(spec, n)
    return out / (np.std(out) + 1e-9)


def _env(n, attack, release_n, total_n):
    t = np.arange(total_n)
    a = np.minimum(t / max(1, attack), 1.0)
    r = np.clip((total_n - t) / max(1, release_n), 0, 1)
    return a * r


def note(ins, pitch, dur_s, vel, rng):
    """One note as a mono signal (before the instrument's body and the hall)."""
    f = _freq(pitch)
    v = vel / 100
    if ins in PLUCKED:
        tone = _string(ins, pitch, int(rng.integers(0, 3)))
        ring = PLUCKED[ins][3]
        n = min(len(tone), int((min(dur_s, ring) + (0.6 if ins == 'harp' else 0.25)) * SR))
        sig = tone[:n].copy()
        if ins == 'harpsichord':  # the second 8-foot string, a few cents sharp
            other = _string(ins, pitch, 3)
            t2 = np.interp(np.arange(n) * 1.0012, np.arange(len(other)), other)
            sig = 0.6 * sig + 0.4 * t2
        rel = int(0.08 * SR)
        if dur_s * SR < n:  # damped when the written note ends (the harp rings on a little)
            end = int(dur_s * SR)
            tail = np.exp(-np.arange(n - end) / (0.25 * SR if ins == 'harp' else 0.06 * SR))
            sig[end:] *= tail
        sig *= np.minimum(np.arange(n) / 30, 1) * np.clip((n - np.arange(n)) / rel, 0, 1)
        # a softer pluck is darker
        if v < 0.7:
            sig = 0.6 * sig + 0.4 * np.convolve(sig, np.ones(4) / 4, mode='same')
        return sig * v
    n = int((dur_s + 0.15) * SR)
    t = np.arange(n) / SR
    if ins in BOWED:
        depth, noise, _ = BOWED[ins]
        onset = np.clip((t - 0.22) / 0.35, 0, 1)
        vib = depth / 1200 * np.log(2) * np.sin(2 * np.pi * (5.1 + 0.4 * rng.random()) * t + rng.random() * 6) * onset
        phase = 2 * np.pi * f * np.cumsum(1 + vib) / SR
        kmax = max(1, min(24, int(SR / 2.4 / f)))
        sig = sum(((-1) ** (k + 1)) / k * np.sin(k * phase) for k in range(1, kmax + 1))
        sig /= 1.6
        bow = rng.standard_normal(n) * np.exp(-t / 0.05) * noise
        env = _env(n, int(0.05 * SR), int(0.12 * SR), n) * (0.85 + 0.15 * np.minimum(t / 0.4, 1))
        return (sig + bow) * env * v
    if ins in WINDS:
        partials, breath, cents = WINDS[ins]
        onset = np.clip((t - 0.3) / 0.4, 0, 1)
        vib = cents / 1200 * np.log(2) * np.sin(2 * np.pi * 4.8 * t) * onset
        phase = 2 * np.pi * f * np.cumsum(1 + vib) / SR
        sig = sum(a * np.sin((k + 1) * phase) for k, a in enumerate(partials)) / sum(partials)
        b = _breath(pitch, 4.0)
        reps = int(np.ceil(n / len(b)))
        air = np.tile(b, reps)[:n] * breath * (0.5 + 1.5 * np.exp(-t / 0.06))
        env = _env(n, int(0.03 * SR), int(0.1 * SR), n)
        return (sig + air) * env * v
    if ins in BRASS:
        partials = BRASS[ins]
        scoop = -25 / 1200 * np.log(2) * np.exp(-t / 0.035)  # lipped up to pitch
        phase = 2 * np.pi * f * np.cumsum(1 + scoop) / SR
        env = _env(n, int(0.045 * SR), int(0.1 * SR), n) * (0.9 + 0.1 * np.minimum(t / 0.3, 1))
        kmax = max(1, min(len(partials), int(SR / 2.4 / f)))
        sig = sum(partials[k] * env ** (0.4 + 0.35 * k * (1.2 - v)) * np.sin((k + 1) * phase) for k in range(kmax))
        return sig / sum(partials) * v
    if ins in ORGAN:
        partials = ORGAN[ins]
        phase = 2 * np.pi * f * t * (1 + (rng.random() - 0.5) * 0.0006)
        kmax = max(1, min(len(partials), int(SR / 2.4 / f)))
        sig = sum(partials[k] * np.sin((k + 1) * phase + 0.3 * k) for k in range(kmax)) / sum(partials)
        chiff = rng.standard_normal(n) * np.exp(-t / 0.025) * 0.08
        chiff = np.convolve(chiff, np.ones(3) / 3, mode='same')
        env = _env(n, int(0.02 * SR), int(0.07 * SR), n)
        return (sig + chiff) * env * v
    if ins == 'drum':
        sig = np.sin(2 * np.pi * 85 * t + 4 * (1 - np.exp(-t * 25))) + 0.12 * np.sin(2 * np.pi * 167 * t)
        sig += rng.standard_normal(n) * 0.15 * np.exp(-t / 0.02)
        return sig * np.exp(-t / 0.065) * v * 0.9
    raise ValueError('unknown instrument ' + ins)


def _body(ins, sig):
    """The wooden body of a bowed instrument: a few fixed resonances added to the string."""
    if ins not in BOWED:
        return sig
    out = sig * 0.55
    for f, q, g in BOWED[ins][2]:
        lo, hi = f * (1 - 0.5 / q), f * (1 + 0.5 / q)
        sos = butter(2, [lo, min(hi, SR / 2 - 100)], btype='band', fs=SR, output='sos')
        out = out + g * sosfilt(sos, sig) * 2.2
    return out


@lru_cache(maxsize=1)
def _hall():
    """A small timber hall: early reflections and a tail whose highs die sooner than its lows. Stereo."""
    n = int(1.9 * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(985)
    irs = []
    for ch in range(2):
        noise = rng.standard_normal(n)
        low = sosfilt(butter(2, 1800, fs=SR, output='sos'), noise) * np.exp(-t / 0.36)
        high = sosfilt(butter(2, 1800, btype='high', fs=SR, output='sos'), noise) * np.exp(-t / 0.16)
        ir = (low + 0.6 * high) * np.clip((t - 0.012) / 0.01, 0, 1)
        for d, g in [(0.011, 0.5), (0.019, 0.35), (0.027 + 0.004 * ch, 0.3), (0.041 - 0.003 * ch, 0.2)]:
            ir[int(d * SR)] += g * 6
        irs.append(ir / np.sqrt(np.sum(ir ** 2)))
    return irs


def render(voices, bpm, beats, out_mp3, title, seed=0, wet=0.2):
    beat = 60 / bpm
    total = int((beats * beat + 2.5) * SR)
    dry = np.zeros((total, 2))
    rng = np.random.default_rng(seed)
    for v in voices:
        bus = np.zeros(total)
        for b, d, p, vel in v['notes']:
            jitter = 0 if b == 0 else rng.normal(0, 0.004)
            start = max(0, int((b * beat + jitter) * SR))
            sig = note(v['ins'], p, d * beat, vel * (1 + rng.normal(0, 0.04)), rng)
            end = min(total, start + len(sig))
            bus[start:end] += sig[: end - start]
        bus = _body(v['ins'], bus) * v['gain']
        pan = v['pan']
        dry[:, 0] += bus * math.sqrt(1 - pan)
        dry[:, 1] += bus * math.sqrt(pan)
    ir = _hall()
    wetsig = np.stack([fftconvolve(dry[:, 0], ir[0])[:total], fftconvolve(dry[:, 1], ir[1])[:total]], axis=1)
    data = (1 - wet) * dry + wet * wetsig * 1.4
    # level: the consort's loudness (about -17.5 LUFS); a soft knee above 0.6 keeps plucked attacks from setting the
    # level of a whole solo piece (they peaked first and left lute and harp pieces 2 dB quiet)
    rms = np.sqrt(np.mean(data ** 2))
    peak = np.max(np.abs(data))
    data *= min(0.105 / max(0.001, rms), 1.0 / max(0.001, peak))
    k, ceiling = 0.55, 0.8  # headroom: MP3 encoding overshoots the peaks by about a decibel
    over = np.abs(data) > k
    data[over] = np.sign(data[over]) * (k + (ceiling - k) * np.tanh((np.abs(data[over]) - k) / (ceiling - k)))
    n = int(SR * 0.1); data[:n] *= np.linspace(0, 1, n)[:, None]
    n = int(SR * 0.8); data[-n:] *= np.linspace(1, 0, n)[:, None]
    with tempfile.TemporaryDirectory() as td:
        wav_path = Path(td) / 'r.wav'
        with wave.open(str(wav_path), 'wb') as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((np.clip(data, -1, 1) * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(wav_path), '-codec:a', 'libmp3lame', '-b:a', '112k',
                        '-metadata', 'title=' + title, '-metadata', 'artist=Tideweald Consort', str(out_mp3)],
                       check=True)
    return total / SR

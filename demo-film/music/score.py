"""Original score for SAARTHI — read timing.json, write music/score.wav (48 kHz stereo).

Stick-figure Explainer palette: kalimba, marimba, glockenspiel, pizzicato bass,
soft shaker/rim/kick, warm pad. 100 BPM in D; D minor for the problem, D major
for SAARTHI. No samples, no third-party audio.
"""
import json
import os
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
T = json.load(open('timing.json', encoding='utf-8'))
DUR = T['dur']
N = int(DUR * SR) + SR
L = np.zeros(N)
R = np.zeros(N)

S = T['scenes']

# note frequencies
NN = {
    'G1': 49.00, 'A1': 55.00, 'Bb1': 58.27, 'B1': 61.74,
    'C2': 65.41, 'C#2': 69.30, 'D2': 73.42, 'E2': 82.41, 'F2': 87.31, 'F#2': 92.50, 'G2': 98.00,
    'A2': 110.00, 'Bb2': 116.54, 'B2': 123.47, 'C3': 130.81, 'C#3': 138.59, 'D3': 146.83,
    'E3': 164.81, 'F3': 174.61, 'F#3': 185.00, 'G3': 196.00, 'G#3': 207.65, 'A3': 220.00,
    'Bb3': 233.08, 'B3': 246.94, 'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'E4': 329.63,
    'F4': 349.23, 'F#4': 369.99, 'G4': 392.00, 'A4': 440.00, 'Bb4': 466.16, 'B4': 493.88,
    'C5': 523.25, 'C#5': 554.37, 'D5': 587.33, 'E5': 659.25, 'F5': 698.46, 'F#5': 739.99,
    'G5': 783.99, 'A5': 880.00, 'B5': 987.77, 'C6': 1046.50, 'C#6': 1108.73, 'D6': 1174.66,
    'E6': 1318.51, 'F#6': 1479.98, 'G6': 1567.98, 'A6': 1760.00,
}


def nf(n):
    return NN[n] if isinstance(n, str) else float(n)


def t_(d):
    return np.arange(int(max(1, round(d * SR)))) / SR


def add(x, at, gain, pan=0.0):
    s = int(round(at * SR))
    if s >= N or s + len(x) <= 0:
        return
    if s < 0:
        x = x[-s:]
        s = 0
    e = min(N, s + len(x))
    a = (pan + 1) * np.pi / 4
    L[s:e] += x[:e - s] * gain * np.cos(a) * 1.414
    R[s:e] += x[:e - s] * gain * np.sin(a) * 1.414


def fade(x, a=0.004, r=0.04):
    n = len(x)
    na = min(n // 2, int(a * SR))
    nr = min(n // 2, int(r * SR))
    env = np.ones(n)
    if na > 0:
        env[:na] = np.linspace(0, 1, na)
    if nr > 0:
        env[-nr:] *= np.linspace(1, 0, nr)
    return x * env


def kalimba(f, d=1.0):
    t = t_(d)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.42)
    x += 0.32 * np.sin(2 * np.pi * 2.0 * f * t + 0.4) * np.exp(-t / 0.16)
    x += 0.16 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t / 0.045)
    x *= 1 - np.exp(-t / 0.003)
    return fade(x / (np.abs(x).max() or 1))


def marimba(f, d=0.8):
    t = t_(d)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.26)
    x += 0.34 * np.sin(2 * np.pi * 3.9 * f * t + 0.3) * np.exp(-t / 0.075)
    x += 0.10 * np.sin(2 * np.pi * 9.2 * f * t) * np.exp(-t / 0.03)
    x *= 1 - np.exp(-t / 0.003)
    return fade(x / (np.abs(x).max() or 1))


def glock(f, d=1.4):
    t = t_(d)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.55)
    x += 0.28 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t / 0.22)
    x += 0.12 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t / 0.08)
    x *= 1 - np.exp(-t / 0.0025)
    return fade(x / (np.abs(x).max() or 1))


def pluck(f, d=0.6):
    t = t_(d)
    x = np.zeros_like(t)
    for k in range(1, 9):
        x += (1.0 / k ** 1.25) * np.sin(2 * np.pi * k * f * t + k * 0.2) * np.exp(-t * (3.2 + k * 2.4))
    x *= 1 - np.exp(-t / 0.003)
    x = sosfilt(butter(2, min(6500, 5.0 * f), 'low', fs=SR, output='sos'), x)
    return fade(x / (np.abs(x).max() or 1))


def pizz(f, d=0.5):
    t = t_(d)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.17)
    x += 0.42 * np.sin(2 * np.pi * 2 * f * t + 0.2) * np.exp(-t / 0.10)
    x += 0.16 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t / 0.06)
    x *= 1 - np.exp(-t / 0.004)
    x = sosfilt(butter(2, 900, 'low', fs=SR, output='sos'), x)
    return fade(x / (np.abs(x).max() or 1))


def sub(f=73.42, d=2.2):
    t = t_(d)
    x = np.sin(2 * np.pi * f * t) + 0.22 * np.sin(2 * np.pi * 2 * f * t)
    x *= (1 - np.exp(-t / 0.03)) * np.exp(-t / (d * 0.72))
    return fade(x / (np.abs(x).max() or 1))


def pad(freqs, d, attack=1.2, release=2.0, detune=0.0016):
    t = t_(d)
    x = np.zeros_like(t)
    for i, f in enumerate(freqs):
        for k, det in enumerate((-detune, 0.0, detune)):
            w = 0.62 if k == 1 else 0.30
            x += w * np.sin(2 * np.pi * f * (1 + det) * t + i * 1.3 + k * 0.8)
        x += 0.12 * np.sin(2 * np.pi * 2 * f * t + i * 0.7) * np.exp(-t / (d * 0.5))
    env = np.minimum(t / max(attack, 1e-3), 1.0) * np.minimum(np.maximum((d - t) / max(release, 1e-3), 0), 1.0)
    x *= env
    x = sosfilt(butter(2, 1500, 'low', fs=SR, output='sos'), x)
    return x / (np.abs(x).max() or 1)


def kick(d=0.30, f0=115, f1=46):
    t = t_(d)
    f = f1 + (f0 - f1) * np.exp(-t / 0.035)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.09)
    x += 0.25 * np.sin(2 * np.pi * 1400 * t) * np.exp(-t / 0.004)
    x *= 1 - np.exp(-t / 0.002)
    return fade(x / (np.abs(x).max() or 1), 0.001, 0.03)


def shaker(d=0.10, lo=5200, hi=10500):
    rng = np.random.default_rng(41)
    t = t_(d)
    x = sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), rng.standard_normal(len(t)))
    env = np.sin(np.pi * np.clip(t / 0.04, 0, 1)) ** 2 * np.exp(-t / 0.035)
    x *= env
    return fade(x / (np.abs(x).max() or 1), 0.001, 0.02)


def rim(d=0.09):
    rng = np.random.default_rng(43)
    t = t_(d)
    n = sosfilt(butter(2, [1400, 3400], 'band', fs=SR, output='sos'), rng.standard_normal(len(t)))
    x = 0.6 * n * np.exp(-t / 0.02) + 0.5 * np.sin(2 * np.pi * 820 * t) * np.exp(-t / 0.018)
    return fade(x / (np.abs(x).max() or 1), 0.001, 0.02)


def air(d=8.0, f=650):
    rng = np.random.default_rng(17)
    x = sosfilt(butter(2, f, 'low', fs=SR, output='sos'), rng.standard_normal(t_(d).shape))
    return x / (np.abs(x).max() or 1)


def sidechain(profile, depth=0.0, tau=0.13):
    """Not used on the bus; kept for simple accents."""
    return 1.0


def chord(freqs, at, d, gain=0.075, pan=0.0, attack=1.2, release=2.0):
    add(pad([nf(f) for f in freqs], d, attack=attack, release=release), at, gain, pan)


def arp(notes, t0, step, count, voice='kalimba', gain=0.085, d=0.9, pan_alt=0.18, skip=None, accent=None):
    for i in range(count):
        if skip and i in skip:
            continue
        x = kalimba(nf(notes[i % len(notes)]), d) if voice == 'kalimba' else marimba(nf(notes[i % len(notes)]), d)
        g = gain * (1.25 if (accent and i in accent) else 1.0)
        add(x, t0 + i * step, g, pan_alt * (1 if i % 2 else -1))


def groove(t0, t1, kick_on=1.0, shaker_on=1.0, rim_on=1.0, bass_on=1.0, beat=0.6, off=0.0):
    """Lay a soft 100 BPM kit between t0 and t1."""
    t = t0 + off
    i = 0
    while t < t1 - 0.02:
        b = i % 4
        if kick_on > 0 and b in (0, 2):
            add(kick(0.28, 110 if b == 0 else 96), t, 0.30 * kick_on, 0.0)
        if kick_on > 0 and b == 3 and i % 8 == 7:
            add(kick(0.18, 90, 52), t + beat * 0.5, 0.14 * kick_on, 0.0)
        if shaker_on > 0:
            add(shaker(0.085), t, 0.075 * shaker_on, 0.28)
            add(shaker(0.06), t + beat * 0.5, 0.045 * shaker_on, -0.24)
        if rim_on > 0 and b in (1, 3):
            add(rim(0.075), t, 0.115 * rim_on, -0.12)
        t += beat
        i += 1


def bassline(t0, t1, roots, step=0.6, gain=0.22, pattern=(0, 0, 2, 0, 3, 0, 2, 1)):
    """Walking pizzicato bass. roots = list of note names cycled by bar (each bar = 4*step)."""
    t = t0
    i = 0
    bar = 4
    while t < t1 - 0.02:
        root = nf(roots[(i // bar) % len(roots)])
        deg = pattern[i % len(pattern)]
        mult = [1.0, 1.5, 2.0, 1.0][deg] if deg else 1.0
        add(pizz(root * mult, 0.46), t, gain * (1.0 if i % bar == 0 else 0.82), 0.0)
        t += step
        i += 1


# ---------------------------------------------------------------------------
# INTRO / EVENING 0 – 12.5  (sparse, curious, warm)
# ---------------------------------------------------------------------------
ev0, ev1 = S['evening']['t0'], S['evening']['t1']
add(air(ev1 + 2.0, 520), 0.0, 0.05, 0.0)
add(sub(nf('D2'), 12.5), 0.0, 0.11)
chord(['D3', 'A3'], 0.0, 12.6, 0.07, attack=3.5, release=3.5)
for nm, at, p in [('D4', 1.25, -0.2), ('A4', 2.8, 0.18), ('F#4', 4.4, -0.15), ('E4', 6.2, 0.12), ('D4', 7.8, -0.2), ('A4', 8.4, 0.2)]:
    add(kalimba(nf(nm), 1.4), at, 0.095, p)
for k in range(8):
    add(marimba(nf('D4'), 0.5), 1.8 + k * 1.2, 0.035, 0.25 if k % 2 else -0.25)

# ---------------------------------------------------------------------------
# PROBLEM 12.5 – 34.84  (D minor: wary marimba pulse; strips bare at the statement)
# ---------------------------------------------------------------------------
p0, p1 = S['problem']['t0'], S['problem']['t1']
b1, b2, b3 = p0 + 4.78, p0 + 11.55, p0 + 17.35  # reply, admin, cod-returns beats
chord(['D2', 'D3', 'F3', 'A3'], p0, 17.2, 0.085, attack=1.0, release=2.0)
t = p0 + 0.25
i = 0
while t < b3 - 0.1:
    nm = ['D4', 'F4', 'A4', 'E4', 'D4', 'C4', 'A3', 'F4'][i % 8]
    g = 0.070 if t < b2 else 0.078
    add(marimba(nf(nm), 0.7), t, g, 0.16 if i % 2 else -0.16)
    if i % 4 == 0:
        add(pizz(nf('D2') * (2.0 if (i // 4) % 4 == 3 else 1.0), 0.5), t, 0.17, 0.0)
    if i % 2 == 0 and t >= b1:
        add(shaker(0.07), t, 0.04, 0.25)
    t += 0.6 if t < b1 else 0.3
    i += 1
# heavier pulse for admin & COD beats
for k in range(int((b3 - b2) / 0.6)):
    add(kick(0.22, 80, 48), b2 + k * 0.6, 0.17, 0.0)
# statement: strips bare
add(sub(nf('D2'), 4.4), b3 + 0.05, 0.16)
add(marimba(nf('D4'), 1.2), b3 + 0.45, 0.075, -0.15)
add(marimba(nf('F4'), 1.2), b3 + 1.15, 0.065, 0.15)
add(marimba(nf('A3'), 1.2), b3 + 2.05, 0.060, -0.1)

# ---------------------------------------------------------------------------
# TURN 34.84 – 43.65  (air, pulse orb, then the SAARTHI chord)
# ---------------------------------------------------------------------------
t0, t1 = S['turn']['t0'], S['turn']['t1']
add(air(t1 - t0 + 1.0, 450), t0, 0.04, 0.0)
add(sub(nf('D2'), 8.8), t0, 0.10)
# scan blips as the orange pulse travels (timing: 1.15–2.85 local pulse)
for k in range(8):
    at = t0 + 1.25 + k * 0.2
    add(glock(nf('A5') * (1.0 + 0.03 * k), 0.5), at, 0.035 + 0.004 * k, -0.4 + 0.1 * k)
# title lands near local 3.02 -> 37.86
land = 37.85
add(kick(0.35, 120, 44), land, 0.36, 0.0)
add(sub(nf('D2'), 5.8), land, 0.20)
chord(['D3', 'A3', 'D4', 'F#4', 'E4'], land, t1 - land + 1.2, 0.16, attack=0.12, release=2.0)
for nm, at, p in [('A5', land + 0.03, 0.2), ('D5', land + 0.25, -0.2), ('F#5', land + 0.48, 0.15), ('A5', land + 0.75, -0.1)]:
    add(glock(nf(nm), 1.6), at, 0.10, p)
for nm, at, p in [('D4', land + 1.0, -0.2), ('F#4', land + 1.5, 0.2), ('A4', land + 2.0, -0.15), ('D5', land + 2.5, 0.2)]:
    add(kalimba(nf(nm), 1.2), at, 0.085, p)

# ---------------------------------------------------------------------------
# GROOVE sections 43.65 – 160.02
# ---------------------------------------------------------------------------
def section_clock(name):
    return S[name]['t0'], S[name]['t1']


# 04 LOOP 43.65 – 52.07
a, b = section_clock('loop')
chord(['D3', 'A3', 'F#4'], a, b - a + 1.0, 0.085, attack=0.8, release=1.6)
groove(a + 0.2, b, kick_on=0.85, shaker_on=0.55, rim_on=0.0)
add(rim(0.08), a + 1.35, 0.10, -0.15)
bassline(a + 0.65, b, ['D2', 'D2', 'B1', 'B1'], step=0.6, gain=0.18)
arp(['D4', 'A4', 'F#4', 'A4', 'D4', 'A4', 'E4', 'A4'], a + 0.75, 0.3, 14, gain=0.070, d=0.8)

# 05 ORDER 52.07 – 60.17 (kalimba ostinato, light)
a, b = section_clock('order')
chord(['B2', 'F#3', 'D4', 'A3'], a, b - a + 1.0, 0.085, attack=0.8, release=1.6)
groove(a, b, 1.0, 0.85, 0.9)
bassline(a, b, ['B1', 'B1', 'G2', 'A2'], step=0.6, gain=0.20)
arp(['B4', 'F#4', 'A4', 'F#4', 'D4', 'F#4', 'A4', 'F#4'], a + 0.3, 0.3, 26, gain=0.072, d=0.7)
for k in range(3):
    add(glock(nf(['F#5', 'A5', 'D6'][k]), 1.2), a + 2.0 + k * 2.4, 0.065, 0.25 if k % 2 else -0.25)

# 06 QUOTE 60.17 – 69.22
a, b = section_clock('quote')
chord(['G2', 'D3', 'B3', 'F#4'], a, b - a + 1.0, 0.09, attack=0.8, release=1.6)
groove(a, b, 1.0, 0.9, 1.0)
bassline(a, b, ['G2', 'G2', 'D2', 'A2'], step=0.6, gain=0.21)
arp(['G4', 'D5', 'B4', 'D5', 'B4', 'G4', 'A4', 'D5', 'C#5', 'A4', 'E4', 'A4'], a + 0.3, 0.3, 29, gain=0.075, d=0.75)
for k in range(4):
    add(glock(nf(['B5', 'D6', 'A5', 'E6'][k]), 1.1), a + 1.2 + k * 2.4, 0.055, -0.3 if k % 2 else 0.3)

# 07 INVOICE 69.22 – 78.04 (bright: PAID / invoice / dispatch)
a, b = section_clock('invoice')
chord(['A2', 'E3', 'C#4', 'A3'], a, b - a + 1.0, 0.09, attack=0.8, release=1.6)
groove(a, b, 1.0, 0.95, 1.0)
bassline(a, b, ['A1', 'A1', 'E2', 'D2'], step=0.6, gain=0.21)
arp(['A4', 'E5', 'C#5', 'E5', 'A4', 'E5', 'B4', 'E5', 'D5', 'A4', 'F#4', 'A4'], a + 0.3, 0.3, 29, gain=0.08, d=0.75)
for k in range(4):
    add(glock(nf(['E6', 'C#6', 'A5', 'C#6'][k]), 1.2), a + 0.9 + k * 2.4, 0.065, 0.25 if k % 2 else -0.25)

# 08 TOOLS 78.04 – 86.17 (ticking 11 modules; lighter)
a, b = section_clock('tools')
chord(['D3', 'A3', 'E4'], a, b - a + 0.8, 0.075, attack=0.8, release=1.4)
groove(a, b, 0.75, 1.0, 0.7, off=0.3)
bassline(a + 0.3, b, ['D2', 'D2'], step=0.6, gain=0.17, pattern=(0, 2, 0, 2, 3, 2, 0, 2))
arp(['A5', 'D5', 'F#5', 'A5', 'E5', 'A5', 'D6', 'A5'], a + 0.35, 0.3, 26, voice='kalimba', gain=0.060, d=0.55)

# 09 APPROVE 86.17 – 92.52 (thins; resolution on the approval)
a, b = section_clock('approve')
chord(['G2', 'D3', 'B3'], a, b - a + 0.8, 0.085, attack=0.8, release=1.4)
add(kick(0.28, 100, 46), a + 0.05, 0.22, 0.0)
add(shaker(0.08), a + 0.35, 0.05, 0.25)
for k in range(4):
    add(pizz(nf('G2') * (1.0 if k % 2 == 0 else 1.5), 0.5), a + 0.1 + k * 0.9, 0.16, 0.0)
add(rim(0.08), a + 1.35, 0.10, -0.15)
add(rim(0.08), a + 2.05, 0.10, -0.15)
# approval lands at local 4.05 (90.22)
land = a + 4.05
add(kick(0.3, 105, 46), land, 0.24, 0.0)
chord(['D3', 'A3', 'D4', 'F#4'], land, 2.8, 0.13, attack=0.1, release=1.2)
for nm, at in [('D5', land + 0.04), ('F#5', land + 0.28), ('A5', land + 0.52)]:
    add(glock(nf(nm), 1.3), at, 0.085, 0.15)

# 10 BRIEF 92.52 – 100.0 (warm, settled)
a, b = section_clock('brief')
chord(['D3', 'A3', 'F#4', 'E4'], a, b - a + 1.2, 0.10, attack=0.7, release=1.8)
groove(a + 0.1, b, 0.8, 0.65, 0.5)
bassline(a + 0.1, b, ['D2', 'D2', 'B1', 'B1'], step=0.6, gain=0.17)
arp(['D5', 'A4', 'F#4', 'A4', 'B4', 'F#4', 'D4', 'F#4'], a + 0.35, 0.3, 20, voice='kalimba', gain=0.068, d=0.9)
add(glock(nf('A5'), 1.8), a + 6.8, 0.07, 0.1)

# 11 INDIA BASE 100.0 – 111.82 (opens up: D / Bm / G / A)
a, b = section_clock('india_base')
harmonic = ['D2', 'B1', 'G2', 'A1']
chords4 = [['D3', 'A3', 'F#4'], ['B2', 'F#3', 'D4'], ['G2', 'D3', 'B3'], ['A2', 'E3', 'C#4']]
for k in range(5):
    at = a + k * 2.4
    chord(chords4[k % 4], at, 2.8, 0.095, attack=0.5, release=1.2)
groove(a, b, 1.0, 1.0, 1.0)
bassline(a, b, harmonic, step=0.6, gain=0.21)
arp(['D4', 'A4', 'D5', 'F#5', 'A5', 'F#5', 'D5', 'A4'], a + 0.3, 0.3, 38, gain=0.070, d=0.8)
for k, nm in enumerate(['A5', 'F#5', 'D5', 'A5', 'E5']):
    add(glock(nf(nm), 1.6), a + 0.4 + k * 2.4, 0.075, 0.22 if k % 2 else -0.22)

# 12 INDIA UPI 111.82 – 117.29 (driving 16ths)
a, b = section_clock('india_upi')
chord(['B2', 'F#3', 'D4'], a, b - a + 0.8, 0.09, attack=0.4, release=1.0)
groove(a, b, 1.0, 1.0, 1.0)
bassline(a, b, ['B1', 'B1'], step=0.3, gain=0.16, pattern=(0, 2, 0, 2, 3, 2, 0, 2))
arp(['B4', 'D5', 'F#5', 'D5'], a + 0.15, 0.15, 36, voice='kalimba', gain=0.055, d=0.5)
add(glock(nf('F#6'), 1.6), a + 0.08, 0.08, 0.1)

# 13 INDIA MSG 117.29 – 124.65 (lighter; comparison tick-tock)
a, b = section_clock('india_msg')
chord(['G2', 'D3', 'B3', 'F#4'], a, b - a + 0.8, 0.085, attack=0.6, release=1.2)
groove(a, b, 0.65, 0.8, 0.55)
bassline(a, b, ['G2', 'G2', 'D2', 'D2'], step=0.6, gain=0.17)
for k in range(int((b - a) / 0.6) + 1):
    nm = 'B4' if k % 2 == 0 else 'D5'
    add(kalimba(nf(nm), 0.7), a + 0.25 + k * 0.6, 0.062, -0.15 if k % 2 else 0.15)
add(glock(nf('B5'), 1.4), a + 4.0, 0.06, 0.1)

# 14 MARKET 124.65 – 133.69 (the prize: big G → A → D arrival)
a, b = section_clock('market')
chord(['G2', 'D3', 'B3', 'D4'], a, 2.6, 0.095, attack=0.4, release=1.0)
chord(['A2', 'E3', 'C#4', 'E4'], a + 2.4, 2.6, 0.10, attack=0.4, release=1.0)
chord(['D3', 'A3', 'D4', 'F#4', 'A4'], a + 4.8, 4.4, 0.12, attack=0.3, release=2.0)
groove(a, b, 1.0, 1.0, 1.0)
bassline(a, b, ['G2', 'G2', 'A2', 'A2', 'D2', 'D2'], step=0.6, gain=0.22)
arp(['D4', 'A4', 'D5', 'F#5', 'A5', 'F#5', 'D5', 'A4'], a + 0.3, 0.3, 30, gain=0.078, d=0.85)
for k, nm in enumerate(['B5', 'C#6', 'D6', 'F#6', 'A6']):
    add(glock(nf(nm), 2.0), a + 4.85 + k * 0.6, 0.07, 0.25 if k % 2 else -0.25)

# 15 PILOT 133.69 – 142.86 (warm groove, grounded)
a, b = section_clock('pilot')
chord(['D3', 'A3', 'F#4'], a, b - a + 1.0, 0.085, attack=0.6, release=1.4)
groove(a, b, 0.9, 0.8, 0.7)
bassline(a, b, ['D2', 'D2', 'G2', 'A2'], step=0.6, gain=0.19)
arp(['D4', 'F#4', 'A4', 'F#4', 'D4', 'A4', 'B4', 'A4'], a + 0.3, 0.3, 28, voice='marimba', gain=0.068, d=0.7)
add(glock(nf('D6'), 1.8), a + 0.4, 0.06, 0.15)

# 16 IMPACT 142.86 – 160.02 (full confident groove, D / Bm / G / A)
a, b = section_clock('impact')
harmonic = ['D2', 'B1', 'G2', 'A1']
chords4 = [['D3', 'A3', 'F#4'], ['B2', 'F#3', 'D4'], ['G2', 'D3', 'B3'], ['A2', 'E3', 'C#4']]
for k in range(8):
    at = a + k * 2.4
    if at < b - 0.3:
        chord(chords4[k % 4], at, 2.8, 0.095, attack=0.45, release=1.2)
groove(a, b, 1.0, 1.0, 1.0)
bassline(a, b, harmonic, step=0.6, gain=0.215)
arp(['D4', 'A4', 'F#4', 'A4', 'B4', 'F#4', 'D4', 'F#4'], a + 0.3, 0.3, 56, gain=0.072, d=0.75)
for k, nm in enumerate(['A5', 'D6', 'F#5', 'B5', 'D6', 'A5', 'B5', 'C#6']):
    at = a + 0.6 + k * 2.4
    if at < b:
        add(glock(nf(nm), 1.6), at, 0.07, 0.25 if k % 2 else -0.25)
# resolve upward near the end of impact
add(glock(nf('D6'), 2.4), b - 1.2, 0.08, 0.0)

# 17 CLOSE 160.02 – 165.0 (drums drop; warm Dadd9; closing line), end card lands ~168.1
a, b = section_clock('close')
end_card = a + 8.1
add(air(10.0, 600), a, 0.035, 0.0)
add(sub(nf('D2'), 12.6), a + 0.2, 0.14)
chord(['D3', 'A3', 'D4', 'E4', 'F#4'], a + 0.15, 7.8, 0.135, attack=1.6, release=2.2)
for nm, at, p in [('A4', 0.95, -0.2), ('F#4', 1.55, 0.2), ('E4', 2.2, -0.15), ('D4', 2.85, 0.12), ('A4', 3.5, -0.15), ('F#4', 4.2, 0.15), ('D5', 5.2, -0.1), ('A4', 6.3, 0.15)]:
    add(kalimba(nf(nm), 1.8), a + at, 0.082, p)
# end card
add(sub(nf('D2'), 7.0), end_card - 0.2, 0.15)
add(kick(0.4, 100, 42), end_card, 0.26, 0.0)
chord(['D3', 'A3', 'D4', 'F#4', 'E4', 'A4'], end_card, 6.8, 0.15, attack=0.25, release=3.6)
for nm, at, p in [('A5', end_card + 0.02, 0.2), ('D6', end_card + 0.3, -0.15), ('F#5', end_card + 0.62, 0.15), ('A5', end_card + 0.95, -0.1), ('D5', end_card + 1.5, 0.1)]:
    add(glock(nf(nm), 2.6), at, 0.085, p)
for nm, at, p in [('F#4', end_card + 2.3, -0.15), ('A4', end_card + 2.9, 0.15), ('D5', end_card + 3.6, -0.1)]:
    add(kalimba(nf(nm), 2.2), at, 0.07, p)

# ---------------------------------------------------------------------------
# Master: gentle low cut, trim, normalise to -3 dBFS peak, fade tail
# ---------------------------------------------------------------------------
n_end = int(DUR * SR) + int(0.8 * SR)
out = np.stack([L[:n_end], R[:n_end]], axis=1)
sos = butter(2, 28, 'high', fs=SR, output='sos')
out = np.stack([sosfilt(sos, out[:, 0]), sosfilt(sos, out[:, 1])], axis=1)
# global smooth fade-out over the last 2.6 s of the picture
fo = int(2.6 * SR)
env = np.ones(len(out))
env[-fo:] = np.linspace(1, 0, fo) ** 1.4
out *= env[:, None]
pk = np.abs(out).max() or 1
out = out / pk * 0.86
os.makedirs('music', exist_ok=True)
sf.write('music/score.wav', out.astype(np.float32), SR, subtype='PCM_24')
print(f'score.wav  {len(out) / SR:.2f}s  peak {np.abs(out).max():.3f}  rms {np.sqrt((out ** 2).mean()):.4f}')

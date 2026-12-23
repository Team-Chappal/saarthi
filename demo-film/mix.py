"""Voice, original score, procedural foley and room tone for SAARTHI.

Reads timing.json, events.json and voices/; writes out/mix.wav (48 kHz stereo, 24-bit).
Music and foley duck under the voice; leaves headroom for mux.sh's -14 LUFS pass.
"""
import json
import os
import sys
import numpy as np
import soundfile as sf
import soxr
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, sosfilt

LIB = os.environ.get('LIB', r'C:/Users/13725/lemo-opuscar')
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
import sfx

SR = 48000
T = json.load(open('timing.json', encoding='utf-8'))
DUR = T['dur']
N = int(DUR * SR) + SR

# ---------------- voice ----------------
voice = np.zeros((N, 2), dtype=np.float64)
for lid, info in T['lines'].items():
    path = os.path.join('voices', lid + '.wav')
    x, sr = sf.read(path, dtype='float64')
    if x.ndim > 1:
        x = x.mean(axis=1)
    if sr != SR:
        x = soxr.resample(x, sr, SR, quality='HQ')
    s = int(info['t0'] * SR)
    e = min(N, s + len(x))
    voice[s:e, 0] += x[:e - s]
    voice[s:e, 1] += x[:e - s]

# vectorised smooth compressor on the voice bus
mono = voice.mean(axis=1)
env = uniform_filter1d(np.abs(mono), size=int(0.008 * SR), mode='nearest')
thr, ratio = 0.16, 2.6
gain = np.where(env > thr, (thr + (env - thr) / ratio) / np.maximum(env, 1e-9), 1.0)
gain = uniform_filter1d(gain, size=int(0.02 * SR), mode='nearest')
voice *= gain[:, None]

# ---------------- music ----------------
music, msr = sf.read('music/score.wav', dtype='float64')
if msr != SR:
    raise SystemExit(f'score.wav is {msr} Hz, expected {SR}')
if music.ndim == 1:
    music = np.stack([music, music], axis=1)
if len(music) < N:
    music = np.pad(music, ((0, N - len(music)), (0, 0)))
music = music[:N]


# ---------------- foley sounds ----------------
def tt(d):
    return np.arange(int(max(1, round(d * SR)))) / SR


def norm(x, p=1.0):
    m = np.abs(x).max()
    return x * (p / m) if m > 0 else x


def lpf(x, f, o=2):
    return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)


def bpf(x, lo, hi, o=2):
    return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)


def fade_io(x, a=0.004, r=0.03):
    n = len(x)
    na, nr = min(n // 2, int(a * SR)), min(n // 2, int(r * SR))
    e = np.ones(n)
    if na:
        e[:na] = np.linspace(0, 1, na)
    if nr:
        e[-nr:] *= np.linspace(1, 0, nr)
    return x * e


def f_clasp():
    t = tt(0.14)
    rng = np.random.default_rng(7)
    x = 0.62 * np.sin(2 * np.pi * 185 * t) * np.exp(-t / 0.022)
    x += 0.38 * bpf(rng.standard_normal(len(t)), 420, 1700) * np.exp(-t / 0.012)
    return fade_io(norm(x), 0.002, 0.03)


def f_stamp():
    t = tt(0.32)
    rng = np.random.default_rng(9)
    x = 0.75 * np.sin(2 * np.pi * 92 * t) * np.exp(-t / 0.055)
    x += 0.4 * bpf(rng.standard_normal(len(t)), 900, 3000) * np.exp(-t / 0.014)
    x += 0.18 * np.sin(2 * np.pi * 1400 * t) * np.exp(-t / 0.008)
    return fade_io(norm(x), 0.0015, 0.05)


def f_page():
    d = 0.30
    t = tt(d)
    rng = np.random.default_rng(13)
    x = bpf(rng.standard_normal(len(t)), 1200, 4600) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.8 * np.exp(-t / 0.16)
    return fade_io(norm(x), 0.01, 0.05)


def f_swipe():
    d = 0.20
    t = tt(d)
    rng = np.random.default_rng(15)
    n = rng.standard_normal(len(t))
    out = np.zeros_like(n)
    blk = 240
    for i in range(0, len(n), blk):
        u = i / len(n)
        lo = 900 + 2600 * u
        hi = lo * 2.2
        seg = bpf(n[max(0, i - 1200):min(len(n), i + blk)], lo, hi)[-(min(len(n), i + blk) - i):]
        out[i:i + len(seg)] = seg
    out *= np.sin(np.pi * t / d) ** 1.2
    return fade_io(norm(out), 0.01, 0.04)


def f_coin():
    t = tt(0.9)
    x = np.sin(2 * np.pi * 1760 * t) * np.exp(-t / 0.22)
    x += 0.5 * np.sin(2 * np.pi * 2637 * t) * np.exp(-t / 0.13)
    x += 0.25 * np.sin(2 * np.pi * 3520 * t) * np.exp(-t / 0.07)
    x *= 1 - np.exp(-t / 0.002)
    return fade_io(norm(x), 0.001, 0.08)


def f_chime():
    d = 1.8
    x = np.zeros(int(d * SR))
    for at, f, a in [(0.0, 1174.66, 1.0), (0.16, 880.0, 0.75), (0.32, 1479.98, 0.5)]:
        t = tt(1.4)
        y = a * (np.sin(2 * np.pi * f * t) * np.exp(-t / 0.55) + 0.3 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t / 0.18))
        y *= 1 - np.exp(-t / 0.003)
        s = int(at * SR)
        x[s:s + len(y)] += y[:len(x) - s]
    return fade_io(norm(x), 0.002, 0.2)


def f_pulse(d):
    d = max(0.25, min(2.0, d))
    t = tt(d)
    rng = np.random.default_rng(21)
    n = rng.standard_normal(len(t))
    out = np.zeros_like(n)
    blk = 360
    for i in range(0, len(n), blk):
        u = i / len(n)
        f = 750 + 2400 * np.sin(np.pi * u)
        seg = bpf(n[max(0, i - 1800):min(len(n), i + blk)], f * 0.72, f * 1.3, 2)
        seg = seg[-(min(len(n), i + blk) - i):]
        out[i:i + len(seg)] = seg
    envn = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5
    # gentle glockenspiel glissando with the sweep
    gl = np.sin(2 * np.pi * np.cumsum(988 + 330 * np.sin(np.pi * t / d)) / SR) * 0.35
    return fade_io(norm(out * envn + gl * envn), 0.015, 0.06)


def f_swell(d):
    d = max(0.2, min(0.8, d))
    t = tt(d)
    rng = np.random.default_rng(27)
    n = bpf(rng.standard_normal(len(t)), 500, 3200)
    env = (t / d) ** 2.2
    return fade_io(norm(n * env), 0.01, 0.02)


def add_moving(buf, x, at, gain, pan0, pan1):
    s = int(round(at * SR))
    if s >= len(buf) or s + len(x) <= 0:
        return
    n = len(x)
    blk = 240
    for i in range(0, n, blk):
        j = min(n, i + blk)
        u = (i + j) / (2 * max(1, n - 1))
        pan = pan0 + (pan1 - pan0) * u
        a = (pan + 1) * np.pi / 4
        s0, s1 = s + i, s + j
        if s0 >= len(buf):
            break
        e = min(len(buf), s1)
        seg = x[i:i + (e - s0)]
        buf[s0:e, 0] += seg * gain * np.cos(a) * 1.414
        buf[s0:e, 1] += seg * gain * np.sin(a) * 1.414


# ---------------- foley from the picture events ----------------
foley = np.zeros((N, 2), dtype=np.float64)
ev = json.load(open('events.json', encoding='utf-8'))['ev']
for e in ev:
    kind = e['type']
    t = float(e['t'])
    pan = float(e.get('pan', 0.0))
    d = float(e.get('d', 0.45))
    g = float(e.get('gain', 1.0))
    if kind == 'tick':
        x = sfx.click(pitch=2.0, v=0.28)
        sfx.add(foley, x, t, 0.30 * g, pan * 0.8)
    elif kind == 'pop':
        x = sfx.pop(v=1.0)
        sfx.add(foley, x, t, 0.20 * g, pan * 0.8)
    elif kind == 'whoosh':
        x = sfx.whoosh(min(0.9, max(0.25, d)), v=0.6)
        sfx.add(foley, x, t, 0.24 * g, pan * 0.6)
    elif kind == 'page':
        sfx.add(foley, f_page(), t, 0.26 * g, pan * 0.7)
    elif kind == 'clasp':
        sfx.add(foley, f_clasp(), t, 0.42 * g, pan * 0.7)
    elif kind == 'coin':
        sfx.add(foley, f_coin(), t, 0.32 * g, pan * 0.6)
    elif kind == 'stamp':
        sfx.add(foley, f_stamp(), t, 0.48 * g, pan * 0.4)
    elif kind == 'swipe':
        sfx.add(foley, f_swipe(), t, 0.30 * g, pan * 0.7)
    elif kind == 'chime':
        sfx.add(foley, f_chime(), t, 0.30 * g, 0.0)
    elif kind == 'swell':
        sfx.add(foley, f_swell(d), t, 0.28 * g, 0.0)
    elif kind == 'pulse':
        x = f_pulse(d)
        add_moving(foley, x, t, 0.22 * g, 0.0 if pan == 0 else pan - 0.55, 0.0 if pan == 0 else pan + 0.55)

# ---------------- room tone & quiet air ----------------
rng = np.random.default_rng(11)
room = lpf(rng.standard_normal(N), 240)
room = room / (np.abs(room).max() or 1)
room_gain = np.full(N, 0.0045)
p = T['scenes']['problem']
room_gain[int(p['t0'] * SR):int(p['t1'] * SR)] = 0.009
cl = T['scenes']['close']
room_gain[int(cl['t0'] * SR):] = 0.0055
room = np.stack([room, np.roll(room, 977)], axis=1) * room_gain[:, None]

# ---------------- duck music and foley under the voice ----------------
envv = np.abs(voice).max(axis=1)
envv = uniform_filter1d(envv, size=int(0.09 * SR), mode='nearest')
envv = np.clip(envv / 0.055, 0, 1)
music_gain = (1 - 0.72 * envv)[:, None]
foley_gain = (1 - 0.46 * envv)[:, None]

vp = np.abs(voice).max() or 1
voice = voice / vp * 0.90

mix = voice + music * 0.46 * music_gain + foley * 0.85 * foley_gain + room * 0.9
mix = mix[:int(DUR * SR)]
# gentle master limiter (vectorised, per channel)
for ch in range(2):
    mix[:, ch] = sfx.limit(mix[:, ch], ceil=0.93, look=0.004)
pk = np.abs(mix).max() or 1
if pk > 0.95:
    mix = mix / pk * 0.95

os.makedirs('out', exist_ok=True)
sf.write('out/mix.wav', mix.astype(np.float32), SR, subtype='PCM_24')

# stem levels for the report
mv = voice[:len(mix)]
mm = music[:len(mix)] * 0.46 * music_gain[:len(mix)]
mf = foley[:len(mix)] * 0.85 * foley_gain[:len(mix)]
rms = lambda a: float(np.sqrt((a ** 2).mean()))
print(f'out/mix.wav  {DUR:.2f}s  peak {np.abs(mix).max():.3f}  rms {rms(mix):.4f}')
print(f'voice rms {rms(mv):.4f} peak {np.abs(mv).max():.3f} | music rms {rms(mm):.4f} | foley rms {rms(mf):.4f} peak {np.abs(mf).max():.3f}')

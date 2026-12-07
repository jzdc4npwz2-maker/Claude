# Sound for "André na Idade Média — Ep. 1" (49.5 s): narration (voice.wav, untouched) + a quiet original medieval tune
# (lute + recorder over a drone, D dorian) ~18 dB under the voice, a low whoosh on every cut, dings on the cards.
# Shot times mirror src/videos/medieval/Medieval.tsx (SHOTS[].a). Run from audio/medieval -> mix.wav + stems.
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, colored, fades, place, pan, widen, make_ir, convolve_st, integrated, true_peak, write_wav, dbg
import instruments as I
from sfx_gen import whoosh, oof, rattle, babble, clink

DUR = 1485 / 30
N = ns(DUR)
F = I.m2f
R = rng(31)
CUTS = [1.22, 1.86, 3.9, 6.25, 8.06, 9.4, 10.3, 12.4, 14.32, 15.4, 17.36, 18.32, 19.66, 21.08, 23.24, 24.58, 26.92, 29.13, 31.3,
        33.3, 34.76, 36.18, 37.38, 39.66, 41.46, 43.32, 44.62, 47.12, 47.62, 48.6]
CARDS = [1.86, 3.9, 26.92, 29.13, 33.3]
# ---------------------------------------------------------------- small instruments
def kick(vel=0.9, dur=0.45):
    t = tt(dur); f = 48 + 90 * np.exp(-t / 0.035)
    y = np.sin(np.cumsum(TAU * f / SR)) * np.exp(-t / 0.16) + 0.4 * lp(R.standard_normal(len(t)), 900) * np.exp(-t / 0.01)
    return fades(y * vel, 0.0005, 0.03)
def hat(vel=0.3, dur=0.06):
    t = tt(dur); return fades(hp(R.standard_normal(len(t)), 7000) * np.exp(-t / 0.015) * vel, 0.0002, 0.01)
def blip(f0, f1, dur=0.09, vel=0.4):
    t = tt(dur); f = f0 * (f1 / f0) ** (t / dur); ph = np.cumsum(TAU * f / SR)
    return fades(lp(np.sign(np.sin(ph)) * 0.5 + np.sin(ph), 6000) * np.exp(-t / (dur * 0.6)) * vel, 0.001, 0.01)
def chime(notes, gap=0.07, vel=0.5):
    out = np.zeros(ns(gap * len(notes) + 1.6))
    for i, m in enumerate(notes):
        g = I.glock(F(m), vel, R, 1.4); out[ns(i * gap): ns(i * gap) + len(g)] += g
    return out
def sweep(f0, f1, dur, vel=0.3):
    t = tt(dur); f = f0 * (f1 / f0) ** (t / dur)
    return fades(np.sin(np.cumsum(TAU * f / SR)) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7 * vel, 0.005, 0.05)
def thud(vel=1.0, f=55, dur=0.7):
    t = tt(dur)
    y = np.sin(np.cumsum(TAU * (f + 60 * np.exp(-t / 0.03)) / SR)) * np.exp(-t / 0.18) + lp(R.standard_normal(len(t)), 500) * np.exp(-t / 0.04) * 0.8
    return fades(y * vel, 0.0005, 0.05)
def clang(vel=0.8, dur=1.4, k=1.0):
    from dsp import modal
    modes = [(612 * k, 1.0, 0.6), (1393 * k, 0.6, 0.35), (2211 * k, 0.45, 0.25), (3170 * k, 0.3, 0.18), (4380 * k, 0.2, 0.1)]
    y = modal(dur, modes, R); t = tt(dur)
    y += hp(R.standard_normal(len(t)), 2000) * np.exp(-t / 0.01) * 0.6
    return fades(y * vel, 0.0003, 0.1)
def armour_step(vel=0.7):  # heavy plate footstep: thump + short metal jingle
    a = thud(vel, 42, 0.35); b = clang(0.12 * vel, 0.25, 1.6 + 0.2 * R.random())
    out = np.zeros(max(len(a), len(b))); out[: len(a)] += a; out[: len(b)] += b
    return out
def step(vel=0.35):
    t = tt(0.1); return fades(lp(R.standard_normal(len(t)), 1400) * np.exp(-t / 0.02) * vel, 0.0003, 0.02)
def rubble(vel=0.7, dur=1.6):
    return rattle(dur, R, density=45.0, heavy=True) * vel
def crack(vel=0.9):  # stone cracking: sharp noise burst + low body
    t = tt(0.5)
    y = hp(R.standard_normal(len(t)), 1500) * np.exp(-t / 0.02) * 1.2 + bp(R.standard_normal(len(t)), 200, 1200) * np.exp(-t / 0.12)
    return fades(y * vel, 0.0002, 0.05)
def breath(vel=0.35, dur=0.5, rise=True):  # heavy panting through the visor
    t = tt(dur); e = np.sin(np.pi * t / dur) ** (0.6 if rise else 1.2)
    y = bp(colored(len(t), R, 0.6), 400, 2600, 2) * e
    return fades(y * vel, 0.01, 0.05)
def hum(dur, f=55, vel=0.3):
    t = tt(dur); y = np.sin(TAU * f * t) + 0.5 * np.sin(TAU * 2.01 * f * t) + 0.25 * np.sin(TAU * 3.0 * f * t)
    return fades(lp(y, 900) * vel, 0.3, 0.6)
def tweet(vel=0.2):
    return I.glock(F([96, 100, 103][R.integers(3)]), vel, R, 0.5)
def bonk(vel=0.6):
    t = tt(0.35); f = 320 * np.exp(-t / 0.12) + 120
    return fades(np.sin(np.cumsum(TAU * f / SR)) * np.exp(-t / 0.1) * vel, 0.001, 0.03)
def growl(vel=0.6, dur=1.6):
    t = tt(dur); f = 55 + 8 * np.sin(TAU * 1.3 * t)
    y = np.sign(np.sin(np.cumsum(TAU * f / SR))) * (0.6 + 0.4 * lp(np.abs(R.standard_normal(len(t))), 30))
    return fades(lp(y, 420) * np.sin(np.pi * t / dur) ** 0.5 * vel, 0.05, 0.3)


def rain(dur, vel=0.3, dark=False):
    n = ns(dur); x = bp(colored(n, R, 0.3), 900 if dark else 1500, 7000 if not dark else 4000, 2)
    drops = np.zeros(n); idx = R.integers(0, n - 200, int(dur * 70))
    for i in idx: drops[i:i + 160] += hp(R.standard_normal(160), 3000) * np.exp(-np.arange(160) / 25) * R.random() * 0.5
    y = (x * 0.6 + drops) * vel
    return fades(widen(y, R, 9.0, 0.7) if False else y, 0.4, 0.4)
def thunder(vel=1.0, dur=4.0, crack_=True):
    t = tt(dur); env = np.exp(-t / 1.1) * (0.6 + 0.4 * np.abs(np.sin(TAU * 1.7 * t + R.random())))
    y = lp(colored(len(t), R, 1.4), 220) * env * 2.5
    if crack_: y[: ns(0.25)] += hp(R.standard_normal(ns(0.25)), 1200) * np.exp(-tt(0.25) / 0.05) * 0.7
    return fades(y * vel, 0.01, 0.5)
def zap(vel=0.6, dur=0.5):
    t = tt(dur); y = np.sign(np.sin(TAU * 120 * t)) * (R.random(len(t)) < 0.3) * np.exp(-t / 0.15)
    return fades(bp(y, 200, 5000) * vel, 0.001, 0.05)
def powerdown(vel=0.6, dur=1.2):
    t = tt(dur); f = 180 * np.exp(-t / 0.35) + 25
    y = np.sin(np.cumsum(TAU * f / SR)) + 0.4 * np.sign(np.sin(np.cumsum(TAU * 2 * f / SR)))
    return fades(lp(y, 1500) * np.exp(-t / 0.5) * vel, 0.002, 0.2)
def crow(vel=0.4):
    out = np.zeros(ns(1.3))
    for k in range(2):
        t = tt(0.32); f = 520 - 140 * t / 0.32
        y = np.sign(np.sin(np.cumsum(TAU * f / SR))) * np.sin(np.pi * t / 0.32) ** 0.6
        y = bp(y + 0.3 * R.standard_normal(len(t)), 600, 2600)
        out[ns(k * 0.45): ns(k * 0.45) + len(y)] += y * vel
    return out
def click(vel=0.3):
    t = tt(0.03); return fades(hp(R.standard_normal(len(t)), 2500) * np.exp(-t / 0.004) * vel, 0.0002, 0.005)
def glitch(vel=0.4, dur=0.3):
    t = tt(dur); y = np.sign(np.sin(TAU * (300 + 2000 * (R.random(len(t)) > 0.97).cumsum() % 1700) * t)) * (np.floor(t * 40) % 2)
    return fades(bp(y, 300, 6000) * vel, 0.001, 0.03)

# ---------------------------------------------------------------- the score (E minor, a diary on a rainy night)
music = np.zeros((2, N))
def put_m(x, t, g=1.0, p=0.0):
    place(music, pan(x, p) if np.ndim(x) == 1 else x, t, g)
sfx = np.zeros((2, N))
def put_s(x, t, g=1.0, p=0.0):
    place(sfx, pan(x, p) if np.ndim(x) == 1 else x, t, g)

# ---------------------------------------------------------------- music: a little dance in D dorian, 100 bpm, from the wake-up on
beat = 0.6
put_m(I.pad([F(m) for m in [38, 45, 50]], 9.0, 0.10, R, att=1.5, rel=1.2, warm=400), 0.0)        # bedroom: soft pad only
MEL = [62, 64, 65, 67, 69, 67, 65, 64, 62, 60, 62, 64, 65, 64, 62, 57,
       69, 72, 71, 69, 67, 65, 67, 69, 65, 64, 62, 64, 60, 62, 62, None]
BASS = [38, 38, 36, 36, 41, 41, 36, 38]
t0 = 1.86; i = 0
while t0 + i * beat < 47.0:
    t = t0 + i * beat
    dark = 12.4 <= t < 14.3 or 19.6 <= t < 21.0           # the cradle and the executioner: drone only
    if i % 2 == 0: put_m(I.pluck(F(BASS[(i // 4) % 8]), 0.5, R, 1.0, bright=0.25), t, 0.9, -0.15)
    if not dark:
        put_m(I.pluck(F([62, 65, 69, 65][i % 4]), 0.22, R, 0.5, bright=0.55), t + beat / 2, 0.7, 0.3)
        m = MEL[i % len(MEL)]
        if m and (i // 32) % 2 == 1 or (m and i >= 64):
            put_m(I.fife(F(m), beat * 0.9, 0.35, R), t, 0.5, 0.15)
    if i % 8 == 0: put_m(I.pad([F(m) for m in [38, 45]], beat * 8, 0.08, R, att=0.4, rel=0.6, warm=350), t)
    i += 1
# the ending sting and the end card
put_m(I.pad([F(m) for m in [38, 44, 50, 53]], 1.6, 0.25, R, att=0.02, rel=0.8, warm=900), 47.12)
put_m(I.timpani(F(38), 0.6, R, 1.6), 47.62); put_m(I.timpani(F(33), 0.7, R, 2.0), 47.62)
for k, m in enumerate([62, 66, 69, 74]): put_m(I.glock(F(m + 12), 0.35, R, 1.5), 48.65 + k * 0.09, 0.8)

# ---------------------------------------------------------------- effects
for c in CUTS: put_s(whoosh(0.35, R, 0.25, 500, 3500), c - 0.12, 0.22, (-1) ** int(c * 3) * 0.3)
for c in CARDS: put_s(chime([88, 95], 0.06, 0.35), c + 0.05, 0.55)
put_s(sweep(400, 5000, 0.5, 0.15), 0.85, 0.7)                            # pulled through time
put_s(thud(0.8, 50, 0.8), 1.22, 0.7)
for k in range(12): put_s(click(0.25), 2.0 + k * 0.085, 0.35)             # year counter ticking back
put_s(chime([93, 100], 0.05, 0.4), 5.45, 0.6)                             # Falaise pin
for a, b in [(6.25, 8.06), (14.32, 15.4), (24.58, 26.92)]:                # crowd murmur in the square
    for k in range(5):
        put_s(babble(b - a, R, 140 + 50 * k, 1.0 + 0.1 * k) * 0.5, a, 0.10, -0.6 + 0.3 * k)
for a, b in [(15.4, 17.36), (37.38, 39.66), (43.32, 44.62)]:
    for k in range(3): put_s(babble(b - a, R, 160 + 40 * k, 1.0) * 0.5, a, 0.07, -0.4 + 0.4 * k)
put_s(oof(R, "oof", base=120, scale=1.3) * 0.25, 9.55, 0.5)              # the sow (a low grunt)
put_s(thud(1.0, 60, 0.5), 11.45, 0.8)                                     # FATO REAL stamp
put_s(thud(0.9, 70, 0.5), 18.6, 0.8)                                      # wax seal
put_s(I.timpani(F(31), 0.5, R, 1.5), 19.7, 0.6)                           # executioner
put_s(blip(900, 1300, 0.1, 0.3), 21.9, 0.5)                               # camera app
for k in range(3): put_s(blip(420, 300, 0.12, 0.35), 23.3 + k * 0.22, 0.6)   # no signal
for k in range(5): put_s(clink(R, 2600 + 300 * k), 31.55 + k * 0.28 + 0.38, 0.5)  # coins land
put_s(chime([84, 88, 91, 96], 0.05, 0.4), 33.35, 0.6)                     # new item
for k in range(4): put_s(I.glock(F(98 + 3 * (k % 2)), 0.12, R, 0.3), 37.5 + k * 0.16, 0.4, 0.5)   # squeaks
put_s(oof(R, "oh", base=200, scale=1.0) * 0.3, 42.0, 0.4)
put_s(thud(1.2, 45, 1.0), 47.62, 0.9)

# ---------------------------------------------------------------- voice
v, vsr = sf.read(os.path.join(os.path.dirname(os.path.abspath(__file__)), "voice.wav"), always_2d=False)
if vsr != SR: v = resample_poly(v, SR, vsr)
voice = np.zeros(N); voice[: min(N, len(v))] = v[: min(N, len(v))]

# ---------------------------------------------------------------- mix
ir = make_ir(1.1, 3, hf=0.5)                        # stone hall
music_w = music + 0.2 * convolve_st(music, ir)[:, :N]
sfx_w = sfx + 0.14 * convolve_st(sfx, ir)[:, :N]
# duck music under the voice (envelope of the narration, 120 ms attack / 350 ms release)
env = np.abs(voice); win = ns(0.05)
env = np.convolve(env, np.ones(win) / win, mode="same")
on = (env > 0.01).astype(float)
k_a, k_r = 1 - np.exp(-1 / (0.12 * SR)), 1 - np.exp(-1 / (0.35 * SR))
g = np.empty(N); y = 0.0
for i in range(0, N, 64):  # block-wise for speed
    target = on[i]; y += (target - y) * (1 - (1 - (k_a if target > y else k_r)) ** 64); g[i:i + 64] = y
duck = 1 - 0.55 * g
music_w *= duck[None, :]
sfx_w *= (1 - 0.25 * g)[None, :]
fadeout = np.ones(N); fo = ns(0.8); fadeout[-fo:] = np.linspace(1, 0, fo) ** 2
music_w *= fadeout[None, :]; sfx_w *= fadeout[None, :]
voice_st = np.stack([voice, voice])
# balance: voice reference, music about -16 dB below it in loudness when ducked, effects in between
lv = integrated(voice_st)
mg = dbg(lv - 18.0 - integrated(music_w)); sg = dbg(lv - 11.0 - integrated(sfx_w))
music_w *= mg; sfx_w *= sg
mix = voice_st + music_w + sfx_w
lu = integrated(mix); G = dbg(-14.0 - lu)
mix *= G; music_w *= G; sfx_w *= G; voice_st = voice_st * G
th = dbg(-3.0)
def soft(x):
    a = np.abs(x); return np.where(a > th, np.sign(x) * (th + (1 - th) * np.tanh((a - th) / (1 - th))), x)
mix = soft(mix)
tp = true_peak(mix)
if tp > -1.0:
    lim = dbg(-1.0 - tp); mix *= lim; music_w *= lim; sfx_w *= lim; voice_st *= lim
print(f"integrated {integrated(mix):.1f} LUFS, true peak {true_peak(mix):.1f} dBTP, {mix.shape[1]/SR:.3f} s")
write_wav("mix.wav", mix); write_wav("music.wav", music_w); write_wav("sfx.wav", sfx_w); write_wav("voice_st.wav", voice_st)

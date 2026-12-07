# Sound for "O Livro -1 — Ep. 1" (61.8 s): narration (voice.wav, untouched) + a quiet original medieval tune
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

DUR = 1854 / 30
N = ns(DUR)
F = I.m2f
R = rng(41)
CUTS = [1.76, 2.91, 4.62, 6.31, 8.45, 11.38, 13.2, 14.89, 16.01, 19.02, 20.73, 22.6, 24.4, 25.7, 26.59, 28.3, 30.04, 31.95, 33.95,
        35.69, 36.95, 39.36, 40.17, 41.6, 43.78, 46.19, 48.75, 50.62, 54.84, 56.49, 57.64, 60.35]
CARDS = [11.38, 16.01, 19.02, 30.04, 31.95, 46.19, 48.75, 50.62]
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

# ---------------------------------------------------------------- music: a gentle adventure theme in D major, 96 bpm
beat = 0.625
put_m(I.pad([F(m) for m in [62, 69, 74, 78]], 1.9, 0.12, R, att=0.6, rel=0.8, warm=2400), 0.0)       # the white place
CH = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]]                         # D Bm G A
NIGHT = 39.3
t0 = 1.76; i = 0
while t0 + i * beat < 60.2:
    t = t0 + i * beat; ch = CH[(i // 8) % 4]; night = t >= NIGHT
    if i % 8 == 0: put_m(I.pad([F(m) for m in ch[1:]], beat * 8, 0.07 if night else 0.09, R, att=0.5, rel=0.6, warm=600 if night else 1000), t)
    if i % 2 == 0: put_m(I.pluck(F(ch[0] - 12), 0.45, R, 1.0, bright=0.25), t, 0.85, -0.15)
    arp = [ch[1], ch[2], ch[3], ch[2] + 12][i % 4] + 12
    if not night: put_m(I.pluck(F(arp), 0.2, R, 0.5, bright=0.6), t + beat / 2, 0.6, 0.3)
    else: put_m(I.musicbox(F(arp), 0.18, R, 1.2), t, 0.5, 0.25)
    i += 1
put_m(I.pad([F(m) for m in [62, 66, 69, 74]], 1.6, 0.2, R, att=0.02, rel=0.9, warm=1800), 60.35)
for k, m in enumerate([74, 78, 81, 86]): put_m(I.glock(F(m), 0.3, R, 1.5), 60.4 + k * 0.09, 0.7)

# ---------------------------------------------------------------- effects
for c in CUTS: put_s(whoosh(0.35, R, 0.25, 500, 3500), c - 0.12, 0.2, (-1) ** int(c * 3) * 0.3)
for c in CARDS: put_s(chime([88, 95], 0.06, 0.35), c + 0.05, 0.5)
put_s(I.timpani(F(33), 0.4, R, 2.0), 0.3, 0.5)                              # death: one low drum
put_s(sweep(5000, 300, 1.0, 0.12), 0.9, 0.6)
put_s(thud(0.6, 55, 0.6), 1.76, 0.5)                                        # landing in the grass
put_s(chime([86, 93, 98], 0.07, 0.35), 7.5, 0.7)                            # -1 glows
for k in range(10): put_s(I.glock(F(84 + k), 0.18, R, 0.6), 11.6 + k * 0.1, 0.5)   # the numbers light up
put_s(thud(0.7, 45, 0.9), 13.95, 0.6)                                       # "...menos um" sting
put_s(sweep(300, 4000, 0.6, 0.12), 14.95, 0.6)                              # book opens
put_s(chime([84, 88, 91, 96, 100], 0.06, 0.45), 17.95, 0.8)                 # skill unlocked
put_s(chime([93, 100, 105], 0.05, 0.4), 21.05, 0.7)                         # bag appears
put_s(sweep(3000, 500, 0.4, 0.12), 22.85, 0.6); put_s(chime([96, 91], 0.05, 0.3), 22.9, 0.5)   # bag vanishes
for k in range(6): put_s(click(0.2), 24.5 + k * 0.28, 0.3, (-1) ** k * 0.2)    # footsteps in grass
put_s(blip(1400, 2400, 0.15, 0.2), 27.6, 0.4)                              # dagger glint
put_s(sweep(800, 3000, 0.25, 0.15), 28.75, 0.6)                            # dagger pulled
put_s(blip(800, 1200, 0.1, 0.35), 31.2, 0.7)                                # SIM
put_s(chime([88, 95], 0.05, 0.4), 32.05, 0.6); put_s(chime([91, 98], 0.05, 0.4), 32.95, 0.6)
put_s(sweep(4000, 400, 0.6, 0.12), 34.2, 0.6); put_s(thud(0.4, 70, 0.4), 34.8, 0.5)   # into the bag
put_s(chime([86, 90, 93], 0.06, 0.4), 36.95, 0.6)                           # scout badge
put_s(thud(0.6, 60, 0.7), 39.4, 0.5)
fire = lp(colored(ns(17.0), R, -1.0), 1800) * 0.25
for k in range(60): fire[ns(R.uniform(0, 16.8)):][:ns(0.01)] += R.uniform(0.3, 0.8) * np.exp(-np.arange(min(ns(0.01), len(fire))) / 60)
put_s(fades(fire, 0.4, 1.5), 39.4, 0.35)                                    # the fire crackling till the end
for k in range(4): put_s(I.glock(F(100 + 2 * (k % 2)), 0.06, R, 0.4), 57.8 + k * 0.7, 0.4, 0.4)   # crickets-ish
for k, at in enumerate([51.65, 52.75, 53.75]): put_s(clink(R, 2200 + 500 * k, 0.2), at, 0.6); put_s(thud(0.3, 80, 0.3), at, 0.4)
put_s(thud(0.5, 60, 0.4), 55.3, 0.5)                                         # book shuts

# ---------------------------------------------------------------- voice
v, vsr = sf.read(os.path.join(os.path.dirname(os.path.abspath(__file__)), "voice.wav"), always_2d=False)
if vsr != SR: v = resample_poly(v, SR, vsr)
voice = np.zeros(N); voice[: min(N, len(v))] = v[: min(N, len(v))]

# ---------------------------------------------------------------- mix
ir = make_ir(0.9, 5, hf=0.6)                        # open air, a little room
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

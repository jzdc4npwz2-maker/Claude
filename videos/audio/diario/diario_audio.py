# Sound for "Diário do Fim — Dia 1" (60 s): narration (voice.wav, untouched) + an original score and every effect,
# synthesized with the skill's DSP kit. Event times mirror src/videos/diario/story.ts (T.*). Run from audio/diario:
#   python3 diario_audio.py   ->  mix.wav (48 kHz, exactly 60 s), voice / music / sfx stems
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, colored, fades, place, pan, widen, make_ir, convolve_st, integrated, true_peak, write_wav, dbg
import instruments as I
from sfx_gen import whoosh, oof, rattle, breeze, stroll_step

DUR = 60.0
N = ns(DUR)
F = I.m2f
R = rng(23)
T = dict(flash1=4.75, flash2=7.35, flash2b=13.6, walkIn=8.75, atTable=10.1, headset=18.55, bip=19.3, white=19.75, logo=19.9, creator=22.4,
         hair=27.2, shirt=27.9, hoodie=28.55, name=29.3, prize=31.1, face=35.9, confirm=37.95, city=38.8, land=39.75, stand=40.9,
         reveal=42.0, mine=43.3, ruinIn=45.0, bills=45.9, real=48.4, flicker=49.35, dark=49.95, flash3=51.9, endCard=54.0)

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
CH = {"Em": [52, 55, 59], "C": [48, 52, 55], "G": [43, 47, 50], "D": [50, 54, 57], "Am": [45, 48, 52], "B": [47, 51, 54], "Cm": [48, 51, 55]}
def chords(t0, prog, dur, vel=0.2, warm=700, bass=True):
    for i, c in enumerate(prog):
        put_m(I.pad([F(m) for m in CH[c]], dur, vel, R, att=0.4, rel=0.8, warm=warm), t0 + i * dur)
        if bass: put_m(I.pluck(F(CH[c][0] - 12), 0.4, R, 1.6, bright=0.25), t0 + i * dur, 0.8, -0.1)
# 0-17.5 the apartment: music box melody over a slow pad
chords(0.3, ["Em", "C", "G", "D", "Em", "C", "Am", "B"], 2.15, 0.17, 600)
MEL = [71, 67, 64, 67, 72, 71, 67, 64, 74, 71, 67, 71, 69, 67, 66, 64, 71, 67, 64, 67, 72, 71, 67, 64, 69, 67, 64, 66, 63, 66, 71, 71]
for i, m in enumerate(MEL): put_m(I.musicbox(F(m + 12), 0.3, R, 1.4), 0.3 + i * 0.5375, 0.7, 0.25 * np.sin(i * 0.9))
# 15.4-19.9 "but it came with a game": curious rising arp, then the build into the logo
for i in range(16): put_m(I.pluck(F([64, 67, 71, 74][i % 4] + 12 * (i // 8)), 0.22, R, 0.5, bright=0.6), 15.5 + i * 0.25, 0.8, 0.3 * (-1) ** i)
put_m(I.pad([F(m) for m in [52, 59, 64, 66]], 2.6, 0.22, R, att=1.5, rel=0.1, warm=1600), 17.3)
put_m(sweep(200, 3000, 1.4, 0.12), 18.5, 0.8)
# 19.9 the logo: a deep hit + bright shimmer
put_m(I.timpani(F(28), 1.0, R, 2.6), T["logo"], 1.0); put_m(I.cymbal(0.6, R, 2.6, bright=1.2), T["logo"], 0.5)
put_m(I.pad([F(m) for m in [40, 47, 52, 59, 64]], 2.4, 0.3, R, att=0.02, rel=1.2, warm=2000), T["logo"])
# 22.4-31 the character creator: light menu loop in G (110 bpm)
bt = 60 / 110
chords(22.4, ["G", "D", "Em", "C"] * 2, 4 * bt / 2 * 2, 0.15, 1200, bass=False)
MENU = [79, 83, 86, 83, 81, 79, 78, 81, 79, 83, 86, 88, 86, 83, 81, 83]
for i in range(int((31.0 - 22.4) / (bt / 2))):
    t = 22.4 + i * bt / 2
    put_m(blip(F(MENU[i % 16]), F(MENU[i % 16]) * 1.01, 0.12, 0.12), t, 0.7, 0.3 * np.sin(i))
    if i % 2 == 0: put_m(I.pluck(F([43, 50, 40, 48][(i // 8) % 4]), 0.35, R, 0.4, bright=0.3), t, 0.8)
    if i % 4 == 0: put_m(kick(0.35), t, 0.6)
    if i % 4 == 2: put_m(hat(0.15), t, 0.5, 0.3)
# 31-35.9 the prize: everything drops to a low drone and a heartbeat
put_m(I.pad([F(m) for m in [28, 35, 40, 41]], 4.9, 0.36, R, att=0.02, rel=0.6, warm=350), T["prize"])
put_m(I.timpani(F(28), 1.0, R, 2.4), T["prize"], 1.0)
for k in range(6): put_m(kick(0.55), 31.9 + k * 0.72, 0.8); put_m(kick(0.35), 32.1 + k * 0.72, 0.8)
# 35.9-38.8 his face: a hopeful-greedy rise
put_m(I.pad([F(m) for m in [52, 59, 64, 67, 71]], 3.0, 0.24, R, att=1.2, rel=0.3, warm=1400), 35.95)
for i in range(10): put_m(I.glock(F([76, 79, 83, 88][i % 4]), 0.2, R, 0.8), 36.2 + i * 0.2, 0.6)
# 38.8-48.4 the ruined city: eerie drone + sparse low piano
put_m(I.pad([F(m) for m in [40, 47, 50, 53]], 9.8, 0.26, R, att=1.0, rel=1.2, warm=380), 38.9)
for k, m in enumerate([52, 55, 51, 52, 59, 58]): put_m(I.pluck(F(m), 0.3, R, 2.2, bright=0.2), 40.2 + k * 1.3, 0.8, 0.2 * (-1) ** k)
put_m(I.timpani(F(28), 0.9, R, 2.4), T["mine"], 1.0); put_m(I.pad([F(m) for m in [40, 41, 47]], 2.0, 0.3, R, att=0.02, rel=1.0, warm=500), T["mine"])
put_m(I.pad([F(m) for m in [40, 46, 52]], 3.4, 0.22, R, att=0.5, rel=0.6, warm=450), 45.0)
put_m(I.timpani(F(29), 0.8, R, 2.0), T["bills"], 0.9)
# 48.4-54 real world: one low note, then the cut, then a single bell for the headset
put_m(I.pad([F(m) for m in [40, 47]], 1.6, 0.2, R, att=0.3, rel=0.5, warm=400), 48.4)
put_m(I.pluck(F(40), 0.5, R, 3.0, bright=0.2), 51.4, 0.9)
put_m(I.pad([F(m) for m in [28, 40, 46]], 2.6, 0.3, R, att=0.8, rel=0.3, warm=300), 51.5)
# 54-60 end card
put_m(I.timpani(F(28), 1.0, R, 3.0), T["endCard"], 1.0); put_m(I.cymbal(0.55, R, 3.0), T["endCard"], 0.5)
put_m(I.pad([F(m) for m in [40, 47, 52, 55]], 5.6, 0.3, R, att=0.05, rel=1.5, warm=600), T["endCard"])
for k in range(5): put_m(I.musicbox(F([83, 79, 76, 79, 71][k]), 0.28, R, 1.4), 55.0 + k * 0.55, 0.7)

# ---------------------------------------------------------------- effects
sfx = np.zeros((2, N))
def put_s(x, t, g=1.0, p=0.0):
    place(sfx, pan(x, p) if np.ndim(x) == 1 else x, t, g)
# rain on the window wherever we are in the real apartment
for a, b, v in [(0, 19.85, 0.3), (35.9, 38.8, 0.22), (48.4, 54.0, 0.32)]:
    r = rain(b - a, v); put_s(np.stack([r, np.roll(r, 900)]), a, 1.0)
for tf, d in [(T["flash1"], 0.5), (T["flash2"], 0.8), (T["flash2b"], 1.2), (T["flash3"], 0.25)]:
    put_s(thunder(1.0 if tf != T["flash3"] else 1.2, 4.0), tf + d, 0.9, -0.2)
# walking into the kitchen holding the game
for k in range(5): put_s(stroll_step(R, 0.4), T["walkIn"] + 0.1 + k * 0.28, 0.6, 0.2)
put_s(hum(2.9, 60, 0.18), 12.5, 0.7)                                             # the fridge
# sits, headset on, bip
put_s(whoosh(0.35, R, 0.2, 500, 3000), 17.6, 0.5)
put_s(I.pluck(F(40), 0.3, R, 0.3, bright=0.1), 17.9, 0.6)                         # chair creak-thump
put_s(whoosh(0.4, R, 0.25, 700, 5000), T["headset"], 0.6)
put_s(blip(880, 880, 0.12, 0.5), T["bip"], 0.9); put_s(blip(1320, 1320, 0.2, 0.45), T["bip"] + 0.18, 0.9)
put_s(sweep(300, 6000, 0.6, 0.12), T["white"] - 0.45, 0.9)
# game entry
put_s(chime([88, 91, 95, 100], 0.05, 0.4), T["logo"] + 0.25, 0.8)
put_s(whoosh(0.5, R, 0.3, 400, 4000), T["creator"] - 0.25, 0.6)
# creator: a plim per piece, name typing
for tp in [T["hair"], T["shirt"], T["hoodie"]]: put_s(chime([93, 100], 0.05, 0.45), tp, 0.9)
for k in range(5): put_s(click(0.35), T["name"] + k / 14, 0.9)
# the prize pop-up
put_s(glitch(0.5, 0.35), T["prize"], 0.8); put_s(thud(1.0, 40, 1.2), T["prize"], 0.9)
# confirm + pulled into the game
put_s(blip(700, 1400, 0.12, 0.4), T["confirm"], 0.9); put_s(chime([84, 88, 91], 0.05, 0.4), T["confirm"] + 0.05, 0.8)
for k in range(3): put_s(whoosh(0.6, R, 0.3, 600, 5000), 38.35 + k * 0.2, 0.55, (-1) ** k * 0.5)
put_s(whoosh(1.0, R, 0.5, 250, 2500), T["city"], 0.7)
put_s(thud(1.2, 45, 1.0), T["land"], 1.0); put_s(oof(R, "oof", base=170, scale=1.0) * 0.5, T["land"] + 0.05, 0.6)
put_s(rattle(0.8, R, density=30.0, heavy=True) * 0.4, T["land"] + 0.05, 0.6)
# the dead city
w = breeze(9.8, R, level=1.0, gust=0.3, bright=700); put_s(w * 0.6, 38.8, 1.0)
put_s(crow(0.35), 40.6, 0.7, 0.6); put_s(crow(0.25), 44.0, 0.6, -0.5)
put_s(rattle(1.2, R, density=12.0) * 0.25, 42.6, 0.5, -0.4)
# the ruined kitchen: dripping, a creak
for k in range(6): put_s(I.glock(F(96 + (k % 2) * 3), 0.08, R, 0.3), 45.2 + k * 0.55, 0.6, 0.3)
put_s(I.timpani(F(36), 0.3, R, 0.6), 46.5, 0.4)
# back to reality: glitch, the lamps' hum, flicker, power cut
put_s(glitch(0.5, 0.2), T["real"], 0.8)
put_s(hum(T["flicker"] - T["real"] + 0.2, 100, 0.12), T["real"], 0.6)
for k in range(5): put_s(zap(0.35, 0.12), T["flicker"] + k * 0.12, 0.7)
put_s(powerdown(0.7, 1.4), T["dark"], 0.9); put_s(thud(0.6, 50, 0.6), T["dark"], 0.7)
# the headset keeps beeping in the dark
for k in range(4): put_s(blip(1320, 1320, 0.08, 0.22), 52.6 + k * 0.9, 0.7)
# end card
put_s(thud(1.0, 40, 1.4), T["endCard"], 0.8)

# ---------------------------------------------------------------- voice
v, vsr = sf.read(os.path.join(os.path.dirname(os.path.abspath(__file__)), "voice.wav"), always_2d=False)
if vsr != SR: v = resample_poly(v, SR, vsr)
voice = np.zeros(N); voice[: min(N, len(v))] = v[: min(N, len(v))]

# ---------------------------------------------------------------- mix
ir = make_ir(0.6, 3, hf=0.6)                        # small apartment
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
mg = dbg(lv - 13.0 - integrated(music_w)); sg = dbg(lv - 9.0 - integrated(sfx_w))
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

# Sound for "Coroa de Ferro — Parte 2" (80 s): narration (voice.wav, untouched) + an original score and every effect,
# synthesized with the skill's DSP kit. Event times mirror src/videos/coroa2/story.ts (T.*). Run from audio/coroa2:
#   python3 coroa2_audio.py   ->  mix.wav (48 kHz, exactly 80 s), voice / music / sfx stems
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, colored, fades, place, pan, widen, make_ir, convolve_st, integrated, true_peak, write_wav, dbg
import instruments as I
from sfx_gen import whoosh, oof, rattle

DUR = 80.0
N = ns(DUR)
F = I.m2f
R = rng(23)
T = dict(enter=4.2, inHole=7.4, eyes=13.75, bossCard=15.0, leap1=17.75, hit1=18.3, hpDrop=19.7, leap2=22.25, dive=22.6, swipe=24.45,
         pass3=24.8, notice=26.6, shine=27.95, wait=53.9, stalk=55.05, shut=56.85, ignite=57.9, blind=59.95, timer=60.5, lunge=63.25,
         stab=63.6, crit=64.55, poof=65.75, lvl=66.8, door=70.7, knock1=74.75, knock2=75.15, knock3=75.55, end=76.4)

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

# ---------------------------------------------------------------- the score (D minor, medieval-heroic)
music = np.zeros((2, N))
def put_m(x, t, g=1.0, p=0.0):
    place(music, pan(x, p) if np.ndim(x) == 1 else x, t, g)
CH = {"Dm": [50, 53, 57], "Bb": [46, 50, 53], "F": [45, 48, 53], "C": [48, 52, 55], "Gm": [43, 46, 50], "A": [45, 49, 52], "D": [50, 54, 57], "G": [43, 47, 50]}
def chords(t0, prog, dur, vel=0.3, warm=800, bass=True):
    for i, c in enumerate(prog):
        put_m(I.pad([F(m) for m in CH[c]], dur, vel, R, att=0.2, rel=0.6, warm=warm), t0 + i * dur)
        if bass: put_m(I.pluck(F(CH[c][0] - 12), 0.5, R, 1.2, bright=0.3), t0 + i * dur, 0.9, -0.1)
def arp(t0, t1, prog, step=0.25, vel=0.2, octave=12, per=2.0):
    t = t0; k = 0
    while t < t1 - 0.05:
        c = prog[int((t - t0) / per) % len(prog)]; notes = CH[c] + [CH[c][0] + 12]
        put_m(I.pluck(F(notes[[0, 1, 2, 3, 2, 1][k % 6]] + octave), vel, R, 0.6, bright=0.6), t, 1.0, 0.3 * np.sin(k)); t += step; k += 1
def drums(t0, t1, beat=0.43, vel=1.0, kick_b=(0, 2.5), snare_b=(1, 3), hats=True):
    b = 0.0; t = t0
    while t < t1 - 0.01:
        pos = b % 4
        if pos in kick_b: put_m(kick(0.8 * vel), t, 0.9)
        if pos in snare_b: put_m(I.snare(0.45 * vel, R, 0.25, tune=1.2), t, 0.55, 0.1)
        if hats: put_m(hat(0.22 * vel), t, 0.5, -0.3)
        b += 0.5; t += beat / 2
def timp_ost(t0, t1, step=0.3, base=38, v0=0.5, v1=0.8):
    t = t0; k = 0
    while t < t1 - 0.05:
        put_m(I.timpani(F(base + (7 if k % 4 == 3 else 0)), v0 + (v1 - v0) * (t - t0) / max(0.1, t1 - t0), R, 0.8), t, 0.8); t += step; k += 1
def science(t0, t1):
    k = 0; t = t0
    while t < t1 - 0.05:
        put_m(I.glock(F([69, 72, 76, 74][k % 4] + (12 if k % 8 > 5 else 0)), 0.28, R, 1.0), t, 0.6, 0.4 * np.sin(k * 1.7))
        if k % 4 == 0: put_m(I.pad([F(m) for m in CH[["Dm", "Bb", "F", "C"][(k // 4) % 4]]], 4 * 0.45, 0.2, R, att=0.4, rel=0.6, warm=500), t)
        if k % 2 == 0: put_m(kick(0.3), t, 0.6)
        t += 0.45; k += 1
def stab(t, notes, vel=0.5, dur=1.4):
    put_m(I.pad([F(m) for m in notes], dur, vel, R, att=0.01, rel=0.9, warm=1600), t)
    put_m(I.timpani(F(notes[0] - 12 if notes[0] > 40 else notes[0]), 0.9, R, 1.8), t, 1.0)

def drip(vel=0.2):
    t = tt(0.25); f = 1400 + 900 * np.exp(-t / 0.02)
    return fades(np.sin(np.cumsum(TAU * f / SR)) * np.exp(-t / 0.05) * vel, 0.0005, 0.02)
def crackle(dur, vel=0.25, dens=18.0):
    out = np.zeros(ns(dur)); n = int(dur * dens)
    for _ in range(n):
        i = int(R.random() * (len(out) - 600)); L = 200 + int(R.random() * 400)
        out[i:i + L] += hp(R.standard_normal(L), 2500) * np.exp(-np.arange(L) / (L * 0.2)) * (0.3 + R.random())
    return fades(out * vel, 0.05, 0.1)
def roar(vel=0.8, dur=1.4):  # fire flaring up: filtered noise swell + body
    t = tt(dur); e = np.minimum(1, t / 0.06) * np.exp(-t / 0.5)
    y = bp(colored(len(t), R, 0.9), 120, 2200, 2) * e + lp(R.standard_normal(len(t)), 300) * e * 0.8
    return fades(y * vel, 0.002, 0.2)
def screech(vel=0.6, dur=1.0):  # the panther yowl: rising-falling nasal tone
    t = tt(dur); f = 380 + 420 * np.sin(np.pi * t / dur) ** 0.6
    ph = np.cumsum(TAU * f / SR); y = np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.4 * np.sin(3 * ph)
    y = bp(y * (1 + 0.3 * np.sin(TAU * 23 * t)), 300, 3000) + 0.3 * bp(R.standard_normal(len(t)), 800, 3000)
    return fades(y * np.sin(np.pi * t / dur) ** 0.4 * vel, 0.02, 0.15)
def paw(vel=0.3):
    t = tt(0.14); return fades(lp(R.standard_normal(len(t)), 500) * np.exp(-t / 0.03) * vel, 0.001, 0.03)
def knock(vel=1.0):
    a = thud(vel, 70, 0.6); b = clang(0.25 * vel, 0.5, 0.45)
    out = np.zeros(max(len(a), len(b))); out[: len(a)] += a; out[: len(b)] += b
    return out

# ---------------------------------------------------------------- the score (D minor, dark-heroic)
music = np.zeros((2, N))
def put_m(x, t, g=1.0, p=0.0):
    place(music, pan(x, p) if np.ndim(x) == 1 else x, t, g)
CH = {"Dm": [50, 53, 57], "Bb": [46, 50, 53], "F": [45, 48, 53], "C": [48, 52, 55], "Gm": [43, 46, 50], "A": [45, 49, 52], "D": [50, 54, 57], "G": [43, 47, 50]}
def chords(t0, prog, dur, vel=0.3, warm=800, bass=True):
    for i, c in enumerate(prog):
        put_m(I.pad([F(m) for m in CH[c]], dur, vel, R, att=0.2, rel=0.6, warm=warm), t0 + i * dur)
        if bass: put_m(I.pluck(F(CH[c][0] - 12), 0.5, R, 1.2, bright=0.3), t0 + i * dur, 0.9, -0.1)
def drums(t0, t1, beat=0.43, vel=1.0, kick_b=(0, 2.5), snare_b=(1, 3), hats=True):
    b = 0.0; t = t0
    while t < t1 - 0.01:
        pos = b % 4
        if pos in kick_b: put_m(kick(0.8 * vel), t, 0.9)
        if pos in snare_b: put_m(I.snare(0.45 * vel, R, 0.25, tune=1.2), t, 0.55, 0.1)
        if hats: put_m(hat(0.22 * vel), t, 0.5, -0.3)
        b += 0.5; t += beat / 2
def timp_ost(t0, t1, step=0.3, base=38, v0=0.5, v1=0.8):
    t = t0; k = 0
    while t < t1 - 0.05:
        put_m(I.timpani(F(base + (7 if k % 4 == 3 else 0)), v0 + (v1 - v0) * (t - t0) / max(0.1, t1 - t0), R, 0.8), t, 0.8); t += step; k += 1
def science(t0, t1):
    k = 0; t = t0
    while t < t1 - 0.05:
        put_m(I.glock(F([69, 72, 76, 74][k % 4] + (12 if k % 8 > 5 else 0)), 0.28, R, 1.0), t, 0.6, 0.4 * np.sin(k * 1.7))
        if k % 4 == 0: put_m(I.pad([F(m) for m in CH[["Dm", "Bb", "F", "C"][(k // 4) % 4]]], 4 * 0.45, 0.2, R, att=0.4, rel=0.6, warm=500), t)
        if k % 2 == 0: put_m(kick(0.3), t, 0.6)
        t += 0.45; k += 1
def stab(t, notes, vel=0.5, dur=1.4):
    put_m(I.pad([F(m) for m in notes], dur, vel, R, att=0.01, rel=0.9, warm=1600), t)
    put_m(I.timpani(F(notes[0] - 12 if notes[0] > 40 else notes[0]), 0.9, R, 1.8), t, 1.0)

# 0-3.75 hook
stab(0.3, [38, 45, 50, 53], 0.5, 3.3); put_m(I.cymbal(0.6, R, 3.0), 0.3, 0.5); put_m(I.brass(F(38), 3.0, 0.45, R, kind="tuba"), 0.35, 0.6)
# 3.75-7.95 the hall: a nervous motif over a low pad
put_m(I.pad([F(m) for m in [38, 45, 50]], 4.2, 0.22, R, att=0.4, rel=0.8, warm=500), 3.8)
for i, m in enumerate([62, 61, 62, 64, 65, 64]): put_m(I.pluck(F(m), 0.25, R, 0.6, bright=0.3), 4.2 + i * 0.55, 0.8, 0.3)
# 7.95-12.3 the cave: drone and drips
put_m(I.pad([F(m) for m in [26, 33, 38]], 4.6, 0.26, R, att=1.0, rel=1.2, warm=300), 7.95)
put_m(hum(4.4, 41, 0.25), 7.95, 0.8)
# 12.3-17.4 eyes + the boss
put_m(I.pad([F(m) for m in [26, 33, 38, 39]], 5.0, 0.3, R, att=0.05, rel=1.0, warm=300), T["eyes"])
put_m(I.timpani(F(33), 1.0, R, 2.6), T["eyes"], 1.0)
for tb in [T["bossCard"], 16.1, 16.6]: put_m(I.timpani(F(38), 0.95, R, 1.8), tb, 1.0)
put_m(I.brass(F(38), 1.6, 0.55, R, kind="tuba"), T["bossCard"], 0.8); put_m(I.cymbal(0.5, R, 2.4), T["bossCard"], 0.45)
# 17.4-26.2 the fight
chords(17.4, ["Dm", "Bb", "Gm", "A"] * 2, 1.1, 0.26, 900)
timp_ost(17.4, 26.0, 0.3, 38, 0.45, 0.75)
drums(17.75, 26.0, 0.35, 0.85)
stab(T["hit1"], [38, 45, 50], 0.45, 1.0)
# 26.2-29.5: he notices: heartbeat pulse
put_m(I.pad([F(m) for m in [50, 53, 57, 60]], 3.3, 0.2, R, att=0.2, rel=0.8, warm=600), 26.25)
for k in range(5): put_m(kick(0.5), 26.4 + k * 0.62, 0.7); put_m(kick(0.35), 26.6 + k * 0.62, 0.6)
# 29.5-51.15 science
science(29.6, 51.0)
# 51.15-57.9: the plan: sneaky pizzicato, then a snare roll into the flare
SNEAK = [62, 65, 69, 67, 65, 64, 62, 64, 65, 69, 72, 74]
for i, m in enumerate(SNEAK * 2): put_m(I.pluck(F(m), 0.3, R, 0.35, bright=0.5), 51.4 + i * 0.29, 0.9, 0.2 * np.sin(i))
chords(51.3, ["Dm", "Gm", "C", "A"], 1.6, 0.18, 700, bass=True)
put_m(I.pad([F(m) for m in [38, 45, 50, 51]], 2.9, 0.3, R, att=0.3, rel=0.2, warm=500), 55.0)
for i in range(22): put_m(I.snare(0.18 + 0.03 * i, R, 0.1, tune=1.4), 56.0 + i * 0.086, 0.5)
# 57.9 the flare: big hit, then driving action until the crit
stab(T["ignite"], [50, 57, 62, 65], 0.6, 1.8); put_m(I.cymbal(0.9, R, 3.0), T["ignite"], 0.8)
chords(59.9, ["Dm", "C", "Bb", "A"], 1.15, 0.24, 1000)
timp_ost(59.9, 64.4, 0.22, 38, 0.55, 0.95)
drums(59.9, 64.4, 0.31, 0.8)
stab(T["crit"], [50, 57, 62, 66], 0.55, 1.4); put_m(I.cymbal(0.8, R, 2.6), T["crit"], 0.7)
FAN = [(0, 0.5, 62), (0.5, 0.25, 66), (0.75, 0.25, 69), (1.0, 1.0, 74), (2.2, 0.4, 71), (2.6, 1.2, 74)]
for b, d, m in FAN:
    put_m(I.brass(F(m - 12), d + 0.2, 0.55, R, kind="tuba"), T["poof"] + 0.1 + b * 0.5, 0.35)
    put_m(I.pluck(F(m), 0.45, R, max(0.5, d), bright=0.7), T["poof"] + 0.1 + b * 0.5, 1.0, 0.15)
    put_m(I.glock(F(m + 12), 0.2, R, 0.9), T["poof"] + 0.1 + b * 0.5, 0.6, -0.2)
chords(65.8, ["D", "G", "D", "A"], 0.76, 0.26, 1400)
drums(65.8, 68.8, 0.38, 0.6)
# 68.85-80: the door: low drone, silence before the knocks, end sting
put_m(I.pad([F(m) for m in [38, 39, 45]], 5.5, 0.28, R, att=1.2, rel=1.0, warm=400), 68.9)
put_m(I.pad([F(m) for m in [26, 33, 38]], 3.0, 0.2, R, att=0.5, rel=1.5, warm=300), 72.6)
stab(T["end"], [38, 45, 50, 53], 0.5, 3.0); put_m(I.cymbal(0.7, R, 3.0), T["end"], 0.6)

# ---------------------------------------------------------------- effects
sfx = np.zeros((2, N))
def put_s(x, t, g=1.0, p=0.0):
    place(sfx, pan(x, p) if np.ndim(x) == 1 else x, t, g)
# hook: the torch flares, the panther yowls
put_s(roar(0.9, 1.6), 0.2, 0.9); put_s(screech(0.6, 1.1), 0.45, 0.7, 0.3); put_s(crackle(3.4, 0.25), 0.3, 0.6)
# the hall: steps into the hole
put_s(whoosh(0.5, R, 0.25, 500, 4000), 3.7, 0.6)
for k in range(13): put_s(step(0.3), T["enter"] + k * 0.25, 0.7, -0.2)
put_s(rubble(0.25, 0.8), 6.9, 0.5)
# the cave: steps, drips, the dagger and the dead torch
for k in range(16): put_s(step(0.28), 8.0 + k * 0.245, 0.7, 0.1 * np.sin(k))
for td in [8.6, 9.9, 11.0, 12.6, 13.2, 52.1, 53.4, 69.4, 71.2, 73.5]: put_s(drip(0.18), td, 0.6, 0.6 * np.sin(td))
put_s(clang(0.12, 0.3, 2.4), 9.15, 0.6, 0.3); put_s(thud(0.25, 140, 0.15), 10.0, 0.6, -0.3)
# the eyes open + the panther appears
put_s(hum(1.8, 60, 0.25), T["eyes"], 0.8); put_s(growl(0.7, 2.2), T["eyes"] + 0.15, 0.9)
put_s(thud(0.9, 40, 1.4), T["bossCard"], 0.8)
for k in range(6): put_s(paw(0.3), 14.9 + k * 0.4, 0.7, 0.2)
# attack 1
put_s(growl(0.4, 0.6), T["leap1"] - 0.2, 0.7); put_s(whoosh(0.8, R, 0.4, 300, 3000), T["leap1"], 0.9, 0.4)
put_s(whoosh(0.35, R, 0.12, 700, 6000), T["hit1"] - 0.05, 1.0); put_s(thud(1.1, 50, 0.8), T["hit1"], 1.0)
put_s(oof(R, "oof", base=180, scale=1.0) * 0.6, T["hit1"] + 0.05, 0.8); put_s(blip(900, 300, 0.25, 0.35), T["hit1"] + 0.1, 0.7)
put_s(thud(0.6, 60, 0.5), T["hit1"] + 0.5, 0.8)
# attack 2: the dive
put_s(whoosh(0.7, R, 0.35, 300, 3000), T["leap2"], 0.9, -0.4); put_s(whoosh(0.4, R, 0.25, 400, 3000), T["dive"], 0.7)
put_s(thud(0.5, 60, 0.4), T["dive"] + 0.35, 0.8); put_s(blip(1200, 1800, 0.1, 0.25), T["dive"] + 0.2, 0.5)
for k in range(4): put_s(paw(0.3), T["leap2"] + 0.75 + k * 0.2, 0.6, 0.5)
# attack 3: the claws
for k in range(4): put_s(paw(0.3), 23.7 + k * 0.2, 0.6, 0.4)
put_s(growl(0.35, 0.5), T["swipe"] - 0.3, 0.6); put_s(whoosh(0.35, R, 0.12, 900, 7000), T["swipe"] + 0.2, 1.0, -0.3)
put_s(blip(1200, 1800, 0.1, 0.25), T["pass3"], 0.5)
# he notices the eyes
put_s(hum(2.0, 52, 0.2), 26.4, 0.6); put_s(chime([88, 93], 0.07, 0.35), T["shine"], 0.8)
# science
for tw in [29.3, 51.0]: put_s(whoosh(0.5, R, 0.25, 500, 4000), tw, 0.6)
for tp in [30.42, 30.84, 31.2]: put_s(blip(900, 1400, 0.08, 0.3), tp, 0.6)
put_s(chime([84, 88], 0.06, 0.3), 34.42, 0.7); put_s(chime([86, 91], 0.06, 0.35), 35.0, 0.8)
put_s(blip(300, 120, 0.08, 0.5), 37.9, 0.8); put_s(sweep(200, 900, 0.5, 0.15), 37.95, 0.6); put_s(chime([93, 98], 0.05, 0.3), 38.2, 0.6)
for k in range(14): put_s(blip(1500 + 60 * k, 1900 + 60 * k, 0.04, 0.12), 41.17 + k * 0.1, 0.5)
for k in range(6): put_s(blip(1100, 1400, 0.04, 0.12), 43.13 + k * 0.12, 0.5)
for k in range(6): put_s(drip(0.15), 46.5 + k * 0.22, 0.6, 0.3 * np.sin(k))
put_s(whoosh(0.4, R, 0.25, 400, 3000), 47.9, 0.6)
for k in range(8): put_s(blip(800 + 120 * k, 900 + 120 * k, 0.05, 0.14), 48.9 + k * 0.09, 0.5)
put_s(sweep(300, 3500, 0.8, 0.18), 50.3, 0.7)
# the plan + the stalk
put_s(chime([81, 85, 88, 93], 0.06, 0.35), 51.6, 0.7)
for k in range(10): put_s(paw(0.25 + 0.02 * k), 55.1 + k * 0.27, 0.7, 0.1)
put_s(growl(0.45, 1.4), 56.1, 0.8)
# the flare
put_s(roar(1.0, 1.8), T["ignite"], 1.0); put_s(screech(0.8, 1.2), T["ignite"] + 0.12, 0.9, 0.2)
put_s(crackle(72.4 - T["ignite"], 0.22, 14.0), T["ignite"] + 0.2, 0.55, -0.2)
# blind: stars + the 3 s timer ticks
for k in range(10): put_s(tweet(0.16), 60.0 + k * 0.35, 0.5, 0.4)
for k in range(4): put_s(blip(1000, 1000, 0.06, 0.3), T["timer"] + k, 0.7)
# the dagger + crit
put_s(whoosh(0.4, R, 0.2, 500, 4000), T["lunge"], 0.8)
put_s(whoosh(0.35, R, 0.12, 900, 7000), T["stab"] - 0.05, 1.0); put_s(thud(1.2, 48, 0.9), T["stab"], 1.0); put_s(clang(0.25, 0.6, 2.0), T["stab"], 0.6)
put_s(screech(0.5, 0.6), T["stab"] + 0.1, 0.7)
put_s(thud(1.1, 50, 0.8), T["crit"], 0.9); put_s(blip(1800, 2600, 0.15, 0.35), T["crit"], 0.7)
# victory
put_s(sweep(400, 3000, 0.6, 0.15), T["poof"] + 0.3, 0.7); put_s(chime([86, 90, 93, 98, 102], 0.05, 0.45), T["poof"] + 0.3, 0.9)
put_s(chime([79, 83, 86, 91, 95, 98], 0.07, 0.5), T["lvl"], 1.0)
# the door + three knocks
put_s(thud(0.6, 45, 1.2), T["door"], 0.7)
for tk in [T["knock1"], T["knock2"], T["knock3"]]: put_s(knock(1.1), tk, 1.0)
put_s(thud(1.2, 40, 1.5), T["end"], 0.9)

# ---------------------------------------------------------------- voice
v, vsr = sf.read(os.path.join(os.path.dirname(os.path.abspath(__file__)), "voice.wav"), always_2d=False)
if vsr != SR: v = resample_poly(v, SR, vsr)
voice = np.zeros(N); voice[: min(N, len(v))] = v[: min(N, len(v))]

# ---------------------------------------------------------------- mix
ir = make_ir(2.4, 3, hf=0.5)                        # cave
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
fadeout = np.ones(N); fo = ns(1.5); fadeout[-fo:] = np.linspace(1, 0, fo) ** 2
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

import numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
from kokoro_onnx import Kokoro
from feat import feats
k = Kokoro("/home/user/tts_models/kokoro-v1.0.int8.onnx", "/home/user/tts_models/voices-v1.0.bin")
g = k.get_voice_style
T = feats("../esc/full.wav")
txt = "André morreu. E acordou num campo... na época dos cavaleiros. Do lado dele, um livro. Na capa, um número: menos um."
opts = {"A_alex_fenrir": 0.5 * g("pm_alex") + 0.5 * g("am_fenrir"), "B_alex_santa": 0.5 * g("pm_alex") + 0.5 * g("am_santa"), "C_santa_pt": g("pm_santa")}
for n, st in opts.items():
    a, sr = k.create(txt, voice=st, speed=1.1, lang="pt-br"); sf.write(f"raw_{n}.wav", a, sr)
    d = feats(f"raw_{n}.wav")
    fr = float(np.exp(np.log(T["F"] / d["F"]).mean())); rng_ = min(1.8, T["f0sd"] / d["f0sd"])
    s = parselmouth.Sound(a.astype(np.float64), sr)
    o = call(s, "Change gender", 70, 400, fr, T["f0med"], rng_, 1.0)
    y = o.values[0]; y = y / np.abs(y).max() * 0.89
    sf.write(f"out_{n}.wav", y, sr); e = feats(f"out_{n}.wav")
    print(n, "formant x%.3f range x%.2f" % (fr, rng_), "->", round(e["f0med"]), round(e["f0sd"], 1), np.round(e["F"]))
print("target", round(T["f0med"]), round(T["f0sd"], 1), np.round(T["F"]))

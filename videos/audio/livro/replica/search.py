import numpy as np, soundfile as sf, json
from kokoro_onnx import Kokoro
from feat import feats
k = Kokoro("/home/user/tts_models/kokoro-v1.0.int8.onnx", "/home/user/tts_models/voices-v1.0.bin")
names = [n for n in k.get_voices() if n[1] == "m"]
txt = "O André não recuou. Ele levantou o escudo, respirou fundo e esperou o golpe chegar. Habilidade oculta desbloqueada!"
T = feats("../esc/full.wav")
res = []
for n in names:
    a, sr = k.create(txt, voice=n, speed=1.05, lang="pt-br"); sf.write(f"c_{n}.wav", a, sr)
    d = feats(f"c_{n}.wav")
    score = abs(np.log2(d["f0med"] / T["f0med"])) * 12 / 3 + abs(d["f0sd"] - T["f0sd"]) / 2 + np.abs(np.log(d["F"] / T["F"])).sum() * 5 + np.linalg.norm(d["mfcc"][1:13] - T["mfcc"][1:13]) / 20
    res.append((round(float(score), 2), n, round(d["f0med"]), round(d["f0sd"], 1), np.round(d["F"]).tolist()))
for r in sorted(res): print(r)

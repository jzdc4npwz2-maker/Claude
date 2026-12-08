# Cuts the user's narration (one line per sentence, long pauses between) into its 32 sentences and fits each into the
# slot that sentence has in words.json (pitch-kept atempo), so the cuts and captions of the video stay in sync.
import json, re, subprocess, sys, tempfile, os, numpy as np, soundfile as sf
SR = 48000
src, words, out = sys.argv[1], sys.argv[2], sys.argv[3]
x, sr = sf.read(src); assert sr == SR
log = subprocess.run(["ffmpeg", "-i", src, "-af", "silencedetect=n=-38dB:d=0.18", "-f", "null", "-"], capture_output=True, text=True).stderr
st = [float(v) for v in re.findall(r"silence_start: ([0-9.]+)", log)]; en = [float(v) for v in re.findall(r"silence_end: ([0-9.]+)", log)]
sil = [(a, b) for a, b in zip(st, en)]
long_ = [(a, b) for a, b in sil if b - a >= 0.8]
edges = [0.0] + [v for p in long_ for v in p] + [len(x) / SR]
chunks = [(edges[k], edges[k + 1]) for k in range(0, len(edges) - 1, 2) if edges[k + 1] - edges[k] > 0.1]
ref = json.load(open(words))["sentences"]
assert len(chunks) == len(ref) + 1, len(chunks)
groups = [[c] for c in chunks[:17]] + [[chunks[17], chunks[18]]] + [[c] for c in chunks[19:]]
def piece(a, b): return x[max(0, int((a - 0.04) * SR)): int((b + 0.06) * SR)]
def stretch(a, ratio):
    with tempfile.TemporaryDirectory() as d:
        i, o = os.path.join(d, "i.wav"), os.path.join(d, "o.wav"); sf.write(i, a, SR)
        tempo = 1 / ratio; f = []
        while tempo > 2: f.append("atempo=2"); tempo /= 2
        while tempo < 0.5: f.append("atempo=0.5"); tempo /= 0.5
        f.append(f"atempo={tempo:.5f}")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", i, "-filter:a", ",".join(f), o], check=True)
        b, _ = sf.read(o); return b
v = np.zeros(int(json.load(open(words))["duration"] * SR))
W = json.load(open(words)); new_words = []
for k, (g, s) in enumerate(zip(groups, ref)):
    a = piece(*g[0]) if len(g) == 1 else np.concatenate([piece(*g[0]), np.zeros(int(0.22 * SR)), piece(*g[1])])
    # natural speed when it fits; may run into the pause before the next sentence; only faster when it must
    room = (ref[k + 1]["s"] if k + 1 < len(ref) else W["duration"]) - s["s"] - 0.1
    want = min(len(a) / SR, room); r = want / (len(a) / SR)
    # captions: this sentence's words spread over the real speech length
    ws = [w for w in W["words"] if s["s"] - 1e-3 <= w["s"] < s["e"] + 1e-3]; k0 = s["e"] - s["s"]
    for w in ws: new_words.append({"w": w["w"], "s": round(s["s"] + (w["s"] - s["s"]) * want / k0, 3), "e": round(s["s"] + (w["e"] - s["s"]) * want / k0, 3)})
    b = stretch(a, r) if abs(r - 1) > 0.01 else a
    fade = int(0.01 * SR); b[:fade] *= np.linspace(0, 1, fade); b[-fade:] *= np.linspace(1, 0, fade)
    i0 = int(s["s"] * SR); n = min(len(b), len(v) - i0); v[i0:i0 + n] += b[:n]
    print(f'{s["s"]:6.2f}  {len(a)/SR:4.2f}s -> {want:4.2f}s  x{1/r:4.2f}  {s["text"]}')
v = v / (np.abs(v).max() + 1e-9) * 0.89
sf.write(out, v.astype(np.float32), SR)
assert len(new_words) == len(W["words"])
json.dump({**W, "words": new_words}, open(out.replace(".wav", "_words.json"), "w"), ensure_ascii=False, indent=1)

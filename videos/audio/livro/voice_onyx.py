# Re-voices the narration with a deeper blend (70 % pm_alex + 30 % am_onyx), sentence by sentence, and fits each
# sentence to the slot it had in words.json (pitch-kept time stretch), so cuts and captions stay in sync.
import json, subprocess, tempfile, os, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from kokoro_onnx import Kokoro
k = Kokoro("/home/user/tts_models/kokoro-v1.0.int8.onnx", "/home/user/tts_models/voices-v1.0.bin")
style = 0.7 * k.get_voice_style("pm_alex") + 0.3 * k.get_voice_style("am_onyx")
SR = 48000
ref = json.load(open("words.json"))
def trim(x, sr):
    e = np.abs(x) > 0.01; i = np.argmax(e); j = len(x) - np.argmax(e[::-1])
    return x[max(0, i - int(.02 * sr)): min(len(x), j + int(.04 * sr))]
def stretch(a, ratio):  # ratio = new duration / old duration
    with tempfile.TemporaryDirectory() as d:
        i, o = os.path.join(d, "i.wav"), os.path.join(d, "o.wav"); sf.write(i, a, SR)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", i, "-filter:a", f"atempo={1/ratio:.5f}", o], check=True)
        b, _ = sf.read(o); return b.astype(np.float32)
v = np.zeros(int(ref["duration"] * SR), np.float32)
for s in ref["sentences"]:
    a, sr = k.create(s["text"], voice=style, speed=1.04, lang="pt-br")
    a = resample_poly(trim(np.asarray(a, np.float32), sr), SR, sr).astype(np.float32)
    want = s["e"] - s["s"]; r = want / (len(a) / SR)
    b = stretch(a, r)[: int(want * SR)]
    i0 = int(s["s"] * SR); v[i0: i0 + len(b)] += b
    print(f'{s["s"]:6.2f} x{1/r:4.2f} {s["text"]}')
v = v / (np.abs(v).max() + 1e-9) * 0.89
sf.write("voice.wav", v, SR)

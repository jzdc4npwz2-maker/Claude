# voice features: F0 stats, mean formants on voiced frames, MFCC mean (timbre), speech rate proxy
import sys, numpy as np, parselmouth, librosa
def feats(path, t0=0, t1=None):
    y, sr = librosa.load(path, sr=24000, offset=t0, duration=None if t1 is None else t1 - t0)
    snd = parselmouth.Sound(y, sr)
    p = snd.to_pitch(time_step=0.01, pitch_floor=60, pitch_ceiling=400); f0 = p.selected_array["frequency"]; v = f0[f0 > 0]
    fm = snd.to_formant_burg(time_step=0.01, max_number_of_formants=5, maximum_formant=5000)
    ts = p.xs()[f0 > 0]
    F = np.array([[fm.get_value_at_time(k, t) for k in (1, 2, 3)] for t in ts]); F = np.nanmedian(F, 0)
    S = np.abs(librosa.stft(y, n_fft=1024, hop_length=240)) ** 2
    mel = librosa.feature.melspectrogram(S=S, sr=sr, n_mels=40); e = mel.sum(0); act = e > np.percentile(e, 40)
    ltas = 10 * np.log10(mel[:, act].mean(1) + 1e-12); ltas -= ltas.mean()
    mf = librosa.feature.mfcc(S=librosa.power_to_db(mel), n_mfcc=20)[:, act].mean(1)
    return dict(f0med=float(np.median(v)), f0sd=float(np.std(12 * np.log2(v / np.median(v)))), F=F, ltas=ltas, mfcc=mf, voiced=len(v) / len(f0))
if __name__ == "__main__":
    d = feats(sys.argv[1]); print({k: (np.round(v, 2) if not isinstance(v, float) else round(v, 2)) for k, v in d.items() if k not in ("ltas", "mfcc")})

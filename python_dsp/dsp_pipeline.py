import argparse
import json
import sys
import numpy as np
import soundfile as sf
import noisereduce as nr
from scipy.signal import butter, sosfiltfilt

# CALIBRATION CONSTANTS
BASELINE_RMS = 0.0500               
BASELINE_SEC_PER_SYLLABLE = 0.3000  

# HARDWARE BOUNDARIES
MIN_RVOL, MAX_RVOL = 0.5, 1.5
BASE_FEEDRATE = 1500
MIN_FEEDRATE, MAX_FEEDRATE = 1000, 2500

def load_audio(filepath):
    audio, sr = sf.read(filepath, dtype="float32")
    if audio.ndim > 1:
        audio = np.mean(audio, axis=1)
    return audio, sr

# Noise Reduction
def apply_spectral_gating(audio, sr):
    noise_samples = int(sr * 0.15)
    if len(audio) <= noise_samples: return audio
    noise_profile = audio[:noise_samples]
    return nr.reduce_noise(y=audio, sr=sr, y_noise=noise_profile, stationary=True)

# Butterworth Bandpass Filter
def apply_bandpass(audio, sr, lowcut=300.0, highcut=3400.0):
    nyquist = 0.5 * sr
    high = min(highcut, nyquist - 100.0)
    sos = butter(4, [lowcut, high], btype="bandpass", fs=sr, output="sos")
    return sosfiltfilt(sos, audio)

# VAD
def trim_silence(audio, sr, frame_ms=20, threshold_db=-35.0):
    frame_len = int(sr * (frame_ms / 1000.0))
    if len(audio) < frame_len: return audio
    
    num_frames = len(audio) // frame_len
    frames = audio[:num_frames * frame_len].reshape(num_frames, frame_len)
    frame_rms = np.sqrt(np.mean(frames ** 2, axis=1)) + 1e-10
    
    peak_rms = np.max(frame_rms)
    frame_db = 20.0 * np.log10(frame_rms / peak_rms)
    
    active_indices = np.where(frame_db > threshold_db)[0]
    if len(active_indices) == 0: return audio
    
    start = active_indices[0] * frame_len
    end = (active_indices[-1] + 1) * frame_len
    return audio[start:end]

def analyze(filepath, syllables):
    audio, sr = load_audio(filepath)
    
    # Execute 3-Stage Pipeline
    gated = apply_spectral_gating(audio, sr)
    filtered = apply_bandpass(gated, sr)
    clean_audio = trim_silence(filtered, sr)
    
    # Calculate R_vol
    rms_user = float(np.sqrt(np.mean(clean_audio ** 2)))
    r_vol_raw = rms_user / BASELINE_RMS
    r_vol = round(max(MIN_RVOL, min(r_vol_raw, MAX_RVOL)), 2)
    
    # Calculate R_speed and Feedrate
    duration = len(clean_audio) / float(sr)
    sec_per_syllable = max(duration / max(1, syllables), 1e-4)
    r_speed_raw = BASELINE_SEC_PER_SYLLABLE / sec_per_syllable
    feedrate = int(max(MIN_FEEDRATE, min(round(BASE_FEEDRATE * r_speed_raw), MAX_FEEDRATE)))
    r_speed = round(feedrate / float(BASE_FEEDRATE), 2)
    
    return {
        "status": "success",
        "metrics": {
            "r_vol": r_vol,
            "r_speed": r_speed,
            "feedrate": feedrate,
            "duration": round(duration, 3),
            "raw_rms": round(rms_user, 5),
            "raw_sec_per_syllable": round(sec_per_syllable, 4)
        }
    }

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--audio", required=True)
    parser.add_argument("--syllables", type=int, required=True)
    args = parser.parse_args()

    try:
        result = analyze(args.audio, args.syllables)
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"status": "error", "message": str(e)}), file=sys.stderr)
        sys.exit(1)
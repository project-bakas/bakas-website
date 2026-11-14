import numpy as np
import soundfile as sf
import noisereduce as nr
from scipy.signal import butter, sosfiltfilt

def load_audio(filepath):
    audio, sr = sf.read(filepath, dtype="float32")
    if audio.ndim > 1:
        audio = np.mean(audio, axis=1) # Convert stereo to mono
    return audio, sr

def apply_spectral_gating(audio, sr):
    noise_samples = int(sr * 0.15)
    if len(audio) <= noise_samples: 
        return audio
    noise_profile = audio[:noise_samples]
    return nr.reduce_noise(y=audio, sr=sr, y_noise=noise_profile, stationary=True)

def apply_bandpass(audio, sr, lowcut=300.0, highcut=3400.0):
    nyquist = 0.5 * sr
    high = min(highcut, nyquist - 100.0)
    sos = butter(4, [lowcut, high], btype="bandpass", fs=sr, output="sos")
    return sosfiltfilt(sos, audio)

def trim_silence(audio, sr, frame_ms=20, threshold_db=-35.0):
    frame_len = int(sr * (frame_ms / 1000.0))
    if len(audio) < frame_len: 
        return audio
    
    num_frames = len(audio) // frame_len
    frames = audio[:num_frames * frame_len].reshape(num_frames, frame_len)
    frame_rms = np.sqrt(np.mean(frames ** 2, axis=1)) + 1e-10
    
    peak_rms = np.max(frame_rms)
    frame_db = 20.0 * np.log10(frame_rms / peak_rms)
    
    active_indices = np.where(frame_db > threshold_db)[0]
    if len(active_indices) == 0: 
        return audio
    
    start = active_indices[0] * frame_len
    end = (active_indices[-1] + 1) * frame_len
    return audio[start:end]